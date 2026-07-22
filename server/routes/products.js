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

  try {
    if (!mongoAvailable()) {
      const db = await readLocalDb();
      let products = [...db.products];

      // Filtering
      if (sellerId) products = products.filter(p => String(p.sellerId) === String(sellerId));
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
      const startIdx = (Number(page) - 1) * Number(limit);
      const paginatedProducts = products.slice(startIdx, startIdx + Number(limit));

      return apiSuccess(res, paginatedProducts, 'Products fetched (local mode)', 200, {
        total,
        page: Number(page),
        limit: Number(limit),
        totalPages: Math.ceil(total / Number(limit))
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

    const skip = (Number(page) - 1) * Number(limit);
    const products = await Product.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(Number(limit))
      .lean();

    const total = await Product.countDocuments(filter);
    const mapped = products.map(p => ({ ...p, id: p._id.toString() }));

    return apiSuccess(res, mapped, 'Products fetched successfully', 200, {
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit))
    });
  } catch (err) {
    return apiError(res, 'products_fetch_failed', err.message, 500);
  }
});

// POST /api/products - create product listing (requires auth)
router.post('/', requireAuth(['seller', 'admin']), async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.name || !body.sellerId) {
      return apiError(res, 'missing_fields', 'Product name and seller ID are required.', 400);
    }

    // Verify authenticated seller identity matches request
    if (req.user && req.user.role !== 'admin' && String(req.user.id) !== String(body.sellerId)) {
      return apiError(res, 'forbidden', 'You can only create product listings under your own account.', 403);
    }

    if (!mongoAvailable()) {
      const db = await readLocalDb();
      const product = {
        ...body,
        id: createLocalId(),
        isSoldOut: Boolean(body.isSoldOut),
        createdAt: new Date().toISOString()
      };
      db.products.push(product);
      await writeLocalDb(db);
      return apiSuccess(res, product, 'Product listed (local mode)', 201);
    }

    const product = await Product.create(body);
    return apiSuccess(res, { ...product.toObject(), id: product._id.toString() }, 'Product listed successfully', 201);
  } catch (err) {
    return apiError(res, 'product_creation_failed', err.message, 500);
  }
});

// DELETE /api/products/:id - delete product listing (requires auth & ownership/admin check)
router.delete('/:id', requireAuth(['seller', 'admin']), async (req, res) => {
  const { id } = req.params;
  try {
    if (!mongoAvailable()) {
      const db = await readLocalDb();
      const existing = db.products.find(p => String(p.id) === String(id));
      if (existing && req.user.role !== 'admin' && String(existing.sellerId) !== String(req.user.id)) {
        return apiError(res, 'forbidden', 'You do not have permission to delete this listing.', 403);
      }
      db.products = db.products.filter((product) => String(product.id) !== String(id));
      await writeLocalDb(db);
      return apiSuccess(res, null, 'Product deleted (local mode)');
    }

    const existing = await Product.findById(id);
    if (!existing) {
      return apiError(res, 'not_found', 'Product listing not found.', 404);
    }

    if (req.user.role !== 'admin' && String(existing.sellerId) !== String(req.user.id)) {
      return apiError(res, 'forbidden', 'You do not have permission to delete this listing.', 403);
    }

    await Product.findByIdAndDelete(id);
    return apiSuccess(res, null, 'Product deleted successfully');
  } catch (err) {
    return apiError(res, 'product_deletion_failed', err.message, 500);
  }
});

export default router;
