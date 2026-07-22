import express from 'express';
import { Purchase, Product } from '../models/index.js';
import { mongoAvailable } from '../config/db.js';
import { requireAuth } from '../middlewares/auth.js';
import {
  apiSuccess, apiError, readLocalDb, writeLocalDb, createLocalId
} from '../utils/helpers.js';

const router = express.Router();

// POST /api/purchases - record purchase order (requires auth)
router.post('/', requireAuth(['buyer', 'admin']), async (req, res) => {
  try {
    const body = req.body || {};
    const { buyerId, productId, quantityBought } = body;
    if (!buyerId || !productId || !quantityBought) {
      return apiError(res, 'missing_fields', 'Buyer ID, product ID, and quantity bought are required.', 400);
    }

    if (req.user && req.user.role !== 'admin' && String(req.user.id) !== String(buyerId)) {
      return apiError(res, 'forbidden', 'You can only create purchase orders under your own account.', 403);
    }

    if (!mongoAvailable()) {
      const db = await readLocalDb();
      const purchase = {
        ...body,
        id: createLocalId(),
        status: body.status || 'confirmed',
        createdAt: new Date().toISOString()
      };
      db.purchases = db.purchases || [];
      db.purchases.push(purchase);
      db.products = (db.products || []).map((product) =>
        String(product?.id || product?._id) === String(productId) ? { ...product, isSoldOut: true } : product
      );
      await writeLocalDb(db);
      return apiSuccess(res, purchase, 'Purchase recorded (local mode)', 201);
    }

    const purchase = await Purchase.create(body);
    await Product.findByIdAndUpdate(productId, { isSoldOut: true });

    return apiSuccess(res, { ...purchase.toObject(), id: purchase._id.toString() }, 'Purchase recorded successfully', 201);
  } catch (err) {
    return apiError(res, 'purchase_recording_failed', err.message, 500);
  }
});

// GET /api/purchases/buyer/:buyerId - fetch purchases for a buyer (requires auth)
router.get('/buyer/:buyerId', requireAuth(['buyer', 'seller', 'admin']), async (req, res) => {
  const { buyerId } = req.params;
  const { page = 1, limit = 50 } = req.query;

  if (req.user && req.user.role !== 'admin' && String(req.user.id) !== String(buyerId)) {
    return apiError(res, 'forbidden', 'You are not authorized to view these purchase records.', 403);
  }

  try {
    if (!mongoAvailable()) {
      const db = await readLocalDb();
      const purchases = db.purchases
        .filter((p) => String(p.buyerId) === String(buyerId))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      const total = purchases.length;
      const paginated = purchases.slice((Number(page) - 1) * Number(limit), Number(page) * Number(limit));

      return apiSuccess(res, paginated, 'Buyer purchases fetched (local mode)', 200, {
        total, page: Number(page), limit: Number(limit)
      });
    }

    const filter = { buyerId: String(buyerId) };
    const skip = (Number(page) - 1) * Number(limit);
    const purchases = await Purchase.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .lean();

    const total = await Purchase.countDocuments(filter);
    const mapped = purchases.map(p => ({ ...p, id: p._id.toString() }));

    return apiSuccess(res, mapped, 'Buyer purchases fetched successfully', 200, {
      total, page: Number(page), limit: Number(limit)
    });
  } catch (err) {
    return apiError(res, 'purchases_fetch_failed', err.message, 500);
  }
});

// GET /api/purchases/seller/:sellerId - fetch purchases for a seller (requires auth)
router.get('/seller/:sellerId', requireAuth(['seller', 'admin']), async (req, res) => {
  const { sellerId } = req.params;
  const { page = 1, limit = 50 } = req.query;

  if (req.user && req.user.role !== 'admin' && String(req.user.id) !== String(sellerId)) {
    return apiError(res, 'forbidden', 'You are not authorized to view these order records.', 403);
  }

  try {
    if (!mongoAvailable()) {
      const db = await readLocalDb();
      const purchases = db.purchases
        .filter((p) => String(p.sellerId) === String(sellerId))
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      const total = purchases.length;
      const paginated = purchases.slice((Number(page) - 1) * Number(limit), Number(page) * Number(limit));

      return apiSuccess(res, paginated, 'Seller orders fetched (local mode)', 200, {
        total, page: Number(page), limit: Number(limit)
      });
    }

    const filter = { sellerId: String(sellerId) };
    const skip = (Number(page) - 1) * Number(limit);
    const purchases = await Purchase.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .lean();

    const total = await Purchase.countDocuments(filter);
    const mapped = purchases.map(p => ({ ...p, id: p._id.toString() }));

    return apiSuccess(res, mapped, 'Seller orders fetched successfully', 200, {
      total, page: Number(page), limit: Number(limit)
    });
  } catch (err) {
    return apiError(res, 'purchases_fetch_failed', err.message, 500);
  }
});

export default router;
