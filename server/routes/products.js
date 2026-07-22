import express from 'express';
import { Product } from '../models/index.js';
import { mongoAvailable } from '../config/db.js';
import {
  apiSuccess, apiError, readLocalDb, writeLocalDb, createLocalId
} from '../utils/helpers.js';

const router = express.Router();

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
        if (sortOrder === 'asc') {
          return valA > valB ? 1 : -1;
        } else {
          return valA < valB ? 1 : -1;
        }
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
    if (sellerId) filter.sellerId = sellerId;
    if (category) filter.category = category;
    if (isSoldOut !== undefined) filter.isSoldOut = isSoldOut === 'true';
    if (location) filter.location = { $regex: location, $options: 'i' };
    if (q) {
      filter.$or = [
        { name: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } }
      ];
    }

    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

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

// POST /api/products - create product listing
router.post('/', async (req, res) => {
  try {
    const body = req.body || {};
    if (!body.name || !body.sellerId) {
      return apiError(res, 'missing_fields', 'Product name and seller ID are required.', 400);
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

// DELETE /api/products/:id - delete product listing
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    if (!mongoAvailable()) {
      const db = await readLocalDb();
      db.products = db.products.filter((product) => String(product.id) !== String(id));
      await writeLocalDb(db);
      return apiSuccess(res, null, 'Product deleted (local mode)');
    }

    await Product.findByIdAndDelete(id);
    return apiSuccess(res, null, 'Product deleted successfully');
  } catch (err) {
    return apiError(res, 'product_deletion_failed', err.message, 500);
  }
});

export default router;
