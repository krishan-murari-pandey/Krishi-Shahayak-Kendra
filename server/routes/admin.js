import express from 'express';
import { User, Product, Purchase, ExpertRequest } from '../models/index.js';
import { mongoAvailable } from '../config/db.js';
import { requireAuth } from '../middlewares/auth.js';
import { apiSuccess, apiError, readLocalDb } from '../utils/helpers.js';

const router = express.Router();

// GET /api/admin/stats - Admin panel aggregate stats dashboard
router.get('/stats', requireAuth(['admin']), async (req, res) => {
  try {
    if (mongoAvailable()) {
      const [totalFarmers, totalBuyers, totalProducts, totalOrders, pendingExpert] = await Promise.all([
        User.countDocuments({ role: 'seller' }),
        User.countDocuments({ role: 'buyer' }),
        Product.countDocuments(),
        Purchase.countDocuments(),
        ExpertRequest.countDocuments({ status: 'pending' })
      ]);
      const revenueAgg = await Purchase.aggregate([{ $group: { _id: null, total: { $sum: '$totalPrice' } } }]);
      const totalRevenue = revenueAgg[0]?.total || 0;
      return apiSuccess(res, {
        totalFarmers, totalBuyers, totalProducts, totalOrders, totalRevenue,
        pendingExpertRequests: pendingExpert,
        activeIotDevices: 0 // Placeholder/TBD from telemetry database
      }, 'Admin statistics fetched successfully');
    }

    const db = await readLocalDb();
    const users = db.users || [];
    const products = db.products || [];
    const purchases = db.purchases || [];
    const expertRequests = db.expertRequests || [];

    return apiSuccess(res, {
      totalFarmers: users.filter(u => u?.role === 'seller').length,
      totalBuyers: users.filter(u => u?.role === 'buyer').length,
      totalProducts: products.length,
      totalOrders: purchases.length,
      totalRevenue: purchases.reduce((s, p) => s + (Number(p?.totalPrice) || 0), 0),
      pendingExpertRequests: expertRequests.filter(r => r?.status === 'pending').length
    }, 'Admin stats fetched (local mode)');
  } catch (err) {
    return apiError(res, 'admin_stats_failed', 'Failed to fetch admin stats.', 500, err?.message);
  }
});

// GET /api/admin/farmers - Admin panel farmers directory
router.get('/farmers', requireAuth(['admin']), async (req, res) => {
  const { state, district, page = 1, limit = 50 } = req.query;
  const safePage = Math.max(1, Math.floor(Number(page)) || 1);
  const safeLimit = Math.min(100, Math.max(1, Math.floor(Number(limit)) || 50));
  try {
    if (mongoAvailable()) {
      const filter = {};
      if (state) filter.state = state;
      if (district) filter.district = district;

      const farmers = await User.find({ role: 'seller', ...filter })
        .select('-password')
        .sort({ createdAt: -1 })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit)
        .lean();

      const total = await User.countDocuments({ role: 'seller', ...filter });
      return apiSuccess(res, farmers, 'Farmers fetched successfully', 200, {
        total, page: safePage, limit: safeLimit
      });
    }

    const db = await readLocalDb();
    let farmers = db.users.filter(u => u.role === 'seller').map(u => {
      const { password, ...rest } = u;
      return rest;
    });

    if (state) farmers = farmers.filter(f => f.state === state);
    if (district) farmers = farmers.filter(f => f.district === district);

    const total = farmers.length;
    const paginated = farmers.slice((safePage - 1) * safeLimit, safePage * safeLimit);

    return apiSuccess(res, paginated, 'Farmers fetched (local mode)', 200, {
      total, page: safePage, limit: safeLimit
    });
  } catch (err) {
    return apiError(res, 'fetch_failed', 'Failed to fetch farmers.', 500, err?.message);
  }
});

export default router;
