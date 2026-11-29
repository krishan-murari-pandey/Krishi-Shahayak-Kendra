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

    const qty = Number(quantityBought);
    if (!Number.isFinite(qty) || qty <= 0) {
      return apiError(res, 'invalid_quantity', 'Quantity must be a positive number.', 400);
    }

    if (body.pricePerUnit !== undefined) {
      const ppu = Number(body.pricePerUnit);
      if (!Number.isFinite(ppu) || ppu < 0) {
        return apiError(res, 'invalid_price', 'Price per unit must be a non-negative number.', 400);
      }
    }

    if (body.totalPrice !== undefined) {
      const tp = Number(body.totalPrice);
      if (!Number.isFinite(tp) || tp < 0) {
        return apiError(res, 'invalid_total', 'Total price must be a non-negative number.', 400);
      }
    }

    if (req.user && req.user.role !== 'admin' && String(req.user.id) !== String(buyerId)) {
      return apiError(res, 'forbidden', 'You can only create purchase orders under your own account.', 403);
    }

    if (!mongoAvailable()) {
      const db = await readLocalDb();
      const existingProduct = (db.products || []).find(p => String(p.id || p._id) === String(productId));
      if (existingProduct && existingProduct.isSoldOut) {
        return apiError(res, 'sold_out', 'This product listing is already sold out.', 400);
      }

      const purchase = {
        ...body,
        id: createLocalId(),
        quantityBought: qty,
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

    // Check MongoDB stock
    let existingProduct = null;
    if (String(productId).match(/^[0-9a-fA-F]{24}$/)) {
      existingProduct = await Product.findById(productId);
    } else {
      existingProduct = await Product.findOne({ id: productId });
    }

    if (existingProduct && existingProduct.isSoldOut) {
      return apiError(res, 'sold_out', 'This product listing is already sold out.', 400);
    }

    const purchase = await Purchase.create({ ...body, quantityBought: qty });
    if (existingProduct) {
      existingProduct.isSoldOut = true;
      await existingProduct.save();
    }

    return apiSuccess(res, { ...purchase.toObject(), id: purchase._id.toString() }, 'Purchase recorded successfully', 201);
  } catch (err) {
    return apiError(res, 'purchase_recording_failed', err.message, 500);
  }
});

// GET /api/purchases/buyer/:buyerId - fetch purchases for a buyer (requires auth)
router.get('/buyer/:buyerId', requireAuth(['buyer', 'seller', 'admin']), async (req, res) => {
  const { buyerId } = req.params;
  const { page = 1, limit = 50 } = req.query;
  const safePage = Math.max(1, Math.floor(Number(page)) || 1);
  const safeLimit = Math.min(100, Math.max(1, Math.floor(Number(limit)) || 50));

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
      const paginated = purchases.slice((safePage - 1) * safeLimit, safePage * safeLimit);

      return apiSuccess(res, paginated, 'Buyer purchases fetched (local mode)', 200, {
        total, page: safePage, limit: safeLimit
      });
    }

    const filter = { buyerId: String(buyerId) };
    const skip = (safePage - 1) * safeLimit;
    const purchases = await Purchase.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .lean();

    const total = await Purchase.countDocuments(filter);
    const mapped = purchases.map(p => ({ ...p, id: p._id.toString() }));

    return apiSuccess(res, mapped, 'Buyer purchases fetched successfully', 200, {
      total, page: safePage, limit: safeLimit
    });
  } catch (err) {
    return apiError(res, 'purchases_fetch_failed', err.message, 500);
  }
});

// GET /api/purchases/seller/:sellerId - fetch purchases for a seller (requires auth)
router.get('/seller/:sellerId', requireAuth(['seller', 'admin']), async (req, res) => {
  const { sellerId } = req.params;
  const { page = 1, limit = 50 } = req.query;
  const safePage = Math.max(1, Math.floor(Number(page)) || 1);
  const safeLimit = Math.min(100, Math.max(1, Math.floor(Number(limit)) || 50));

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
      const paginated = purchases.slice((safePage - 1) * safeLimit, safePage * safeLimit);

      return apiSuccess(res, paginated, 'Seller orders fetched (local mode)', 200, {
        total, page: safePage, limit: safeLimit
      });
    }

    const filter = { sellerId: String(sellerId) };
    const skip = (safePage - 1) * safeLimit;
    const purchases = await Purchase.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .lean();

    const total = await Purchase.countDocuments(filter);
    const mapped = purchases.map(p => ({ ...p, id: p._id.toString() }));

    return apiSuccess(res, mapped, 'Seller orders fetched successfully', 200, {
      total, page: safePage, limit: safeLimit
    });
  } catch (err) {
    return apiError(res, 'purchases_fetch_failed', err.message, 500);
  }
});

export default router;
