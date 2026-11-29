import express from 'express';
import { Product } from '../models/index.js';
import { mongoAvailable } from '../config/db.js';
import { requireAuth } from '../middlewares/auth.js';
import {
  apiSuccess, apiError, readLocalDb, writeLocalDb, createLocalId
} from '../utils/helpers.js';

const router = express.Router();

// Helper to escape regex special characters for safe NoSQL regex querying
function escapeRegex(text) {
  return String(text || '').replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&');
}

// GET /api/products - fetch product listings (supports search, filter, pagination, sort)
router.get('/', async (req, res) => {
  const { sellerId, category, location, isSoldOut, q, page = 1, limit = 50, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
  const safePage = Math.max(1, Math.floor(Number(page)) || 1);
  const safeLimit = Math.min(100, Math.max(1, Math.floor(Number(limit)) || 50));

  try {
    if (!mongoAvailable()) {
      const db = await readLocalDb();
      let products = (db.products || []).map(p => ({ ...p, id: String(p.id || p._id || '') }));

      // Filtering
      if (sellerId) products = products.filter(p => String(p.sellerId).toLowerCase() === String(sellerId).toLowerCase());
      if (category) products = products.filter(p => String(p.category).toLowerCase() === String(category).toLowerCase());
      if (location) products = products.filter(p => String(p.location).toLowerCase().includes(String(location).toLowerCase()));
      if (isSoldOut !== undefined) products = products.filter(p => String(p.isSoldOut) === String(isSoldOut));
      if (q) {
        const queryStr = String(q).toLowerCase();
        products = products.filter(p =>
          String(p.name).toLowerCase().includes(queryStr) ||
          String(p.description || '').toLowerCase().includes(queryStr)
        );
      }

      // Sorting
      products.sort((a, b) => {
        const valA = a[sortBy] || '';
        const valB = b[sortBy] || '';
        return sortOrder === 'asc' ? (valA > valB ? 1 : -1) : (valA < valB ? 1 : -1);
      });

      const total = products.length;
      const startIdx = (safePage - 1) * safeLimit;
      const paginatedProducts = products.slice(startIdx, startIdx + safeLimit);

      return apiSuccess(res, paginatedProducts, 'Products fetched (local mode)', 200, {
        total,
        page: safePage,
        limit: safeLimit,
        totalPages: Math.ceil(total / safeLimit)
      });
    }

    const filter = {};
    if (sellerId) filter.sellerId = String(sellerId);
    if (category) filter.category = String(category);
    if (isSoldOut !== undefined) filter.isSoldOut = String(isSoldOut) === 'true';
    if (location) filter.location = { $regex: escapeRegex(location), $options: 'i' };
    if (q) {
      const escapedQ = escapeRegex(q);
      filter.$or = [
        { name: { $regex: escapedQ, $options: 'i' } },
        { description: { $regex: escapedQ, $options: 'i' } }
      ];
    }

    const sort = {};
    sort[String(sortBy)] = sortOrder === 'asc' ? 1 : -1;

    const skip = (safePage - 1) * safeLimit;
    const mongoProducts = await Product.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(safeLimit)
      .lean();

    const total = await Product.countDocuments(filter);

    // Merge with local fallback DB products if any exist
    const db = await readLocalDb();
    let localProducts = (db.products || []).map(p => ({ ...p, id: String(p.id || p._id || '') }));
    if (sellerId) localProducts = localProducts.filter(p => String(p.sellerId).toLowerCase() === String(sellerId).toLowerCase());

    const combined = [...mongoProducts.map(p => ({ ...p, id: String(p._id || p.id) })), ...localProducts];
    const uniqueMap = new Map();
    combined.forEach(p => { if (p.id) uniqueMap.set(p.id, p); });
    const finalProducts = Array.from(uniqueMap.values());

    return apiSuccess(res, finalProducts, 'Products fetched successfully', 200, {
      total: Math.max(total, finalProducts.length),
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(Math.max(total, finalProducts.length) / safeLimit)
    });
  } catch (err) {
    return apiError(res, 'products_fetch_failed', err.message, 500);
  }
});

// POST /api/products - create single or multiple product listings (requires auth)
router.post('/', requireAuth(['seller', 'admin']), async (req, res) => {
  try {
    const rawBody = req.body;
    const isArray = Array.isArray(rawBody);
    const items = isArray ? rawBody : [rawBody];

    if (!items.length) {
      return apiError(res, 'missing_fields', 'Product data is required.', 400);
    }

    const sellerId = String(req.user?.id || req.user?._id || req.user?.email || '');

    const preparedItems = items.map(body => ({
      ...body,
      id: body.id || createLocalId(),
      sellerId: sellerId || body.sellerId,
      sellerName: body.sellerName || req.user?.name || 'Seller',
      sellerPhone: body.sellerPhone || req.user?.mobile || '',
      isSoldOut: Boolean(body.isSoldOut),
      createdAt: new Date().toISOString()
    }));

    // Always sync to Local DB so it is permanently saved and available
    try {
      const db = await readLocalDb();
      db.products = db.products || [];
      db.products.push(...preparedItems);
      await writeLocalDb(db);
    } catch {
      // ignore
    }

    if (mongoAvailable()) {
      try {
        const createdDocs = await Product.insertMany(preparedItems);
        const formatted = createdDocs.map(doc => ({ ...doc.toObject(), id: doc._id.toString() }));
        return apiSuccess(res, isArray ? formatted : formatted[0], 'Product(s) listed successfully', 201);
      } catch {
        // Fallback to preparedItems if Mongo insert fails
      }
    }

    return apiSuccess(res, isArray ? preparedItems : preparedItems[0], 'Product(s) listed successfully', 201);
  } catch (err) {
    return apiError(res, 'product_creation_failed', err.message, 500);
  }
});

// DELETE /api/products/:id - delete product listing (requires auth & ownership/admin check)
router.delete('/:id', requireAuth(['seller', 'admin']), async (req, res) => {
  const { id } = req.params;
  const userId = String(req.user?.id || req.user?._id || '');
  const isAdmin = req.user?.role === 'admin';

  try {
    // Check product ownership in MongoDB if available
    if (mongoAvailable()) {
      let product = null;
      if (id.match(/^[0-9a-fA-F]{24}$/)) {
        product = await Product.findById(id).lean();
      } else {
        product = await Product.findOne({ id }).lean();
      }

      if (product && !isAdmin && String(product.sellerId) !== userId) {
        return apiError(res, 'forbidden', 'You do not have permission to delete this product listing.', 403);
      }
    }

    // Check ownership in local DB fallback
    const db = await readLocalDb();
    const localProduct = (db.products || []).find(p => String(p.id) === String(id) || String(p._id || '') === String(id));
    if (localProduct && !isAdmin && String(localProduct.sellerId) !== userId) {
      return apiError(res, 'forbidden', 'You do not have permission to delete this product listing.', 403);
    }

    // Remove from Local DB fallback
    try {
      db.products = (db.products || []).filter((p) => String(p.id) !== String(id) && String(p._id || '') !== String(id));
      await writeLocalDb(db);
    } catch {
      // ignore
    }

    if (mongoAvailable()) {
      try {
        if (id.match(/^[0-9a-fA-F]{24}$/)) {
          await Product.findByIdAndDelete(id);
        } else {
          await Product.deleteMany({ id: id });
        }
      } catch {
        // ignore
      }
    }

    return apiSuccess(res, null, 'Product deleted successfully');
  } catch (err) {
    return apiError(res, 'product_deletion_failed', err.message, 500);
  }
});

export default router;
