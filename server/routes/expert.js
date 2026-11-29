import express from 'express';
import { ExpertRequest } from '../models/index.js';
import { mongoAvailable } from '../config/db.js';
import { requireAuth } from '../middlewares/auth.js';
import {
  apiSuccess, apiError, readLocalDb, writeLocalDb, createLocalId
} from '../utils/helpers.js';

const router = express.Router();

// POST /api/expert/request - Create a new consultation request (requires auth)
router.post('/request', requireAuth(['seller', 'buyer', 'admin']), async (req, res) => {
  const { farmerId, farmerName, farmerPhone, problem, cropType, image } = req.body || {};
  if (!farmerId || !problem) {
    return apiError(res, 'missing_fields', 'Farmer ID and problem description are required.', 400);
  }

  if (req.user && req.user.role !== 'admin' && String(req.user.id) !== String(farmerId)) {
    return apiError(res, 'forbidden', 'You can only submit consultation requests for your own profile.', 403);
  }

  try {
    if (mongoAvailable()) {
      const request = await ExpertRequest.create({ farmerId, farmerName, farmerPhone, problem, cropType, image });
      return apiSuccess(res, request, 'Consultation request submitted successfully', 201);
    }

    const db = await readLocalDb();
    if (!db.expertRequests) db.expertRequests = [];
    const request = {
      id: createLocalId(), farmerId, farmerName, farmerPhone, problem, cropType, image,
      status: 'pending', createdAt: new Date().toISOString()
    };
    db.expertRequests.push(request);
    await writeLocalDb(db);
    return apiSuccess(res, request, 'Consultation request submitted (local mode)', 201);
  } catch (err) {
    return apiError(res, 'expert_request_failed', 'Failed to submit consultation request.', 500, err?.message);
  }
});

// GET /api/expert/requests - Fetch requests for admin panel (requires admin auth)
router.get('/requests', requireAuth(['admin']), async (req, res) => {
  const { page = 1, limit = 50 } = req.query;
  const safePage = Math.max(1, Math.floor(Number(page)) || 1);
  const safeLimit = Math.min(100, Math.max(1, Math.floor(Number(limit)) || 50));
  try {
    if (mongoAvailable()) {
      const skip = (safePage - 1) * safeLimit;
      const requests = await ExpertRequest.find()
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .lean();
      const total = await ExpertRequest.countDocuments();
      return apiSuccess(res, requests, 'Expert requests fetched successfully', 200, {
        total, page: safePage, limit: safeLimit
      });
    }

    const db = await readLocalDb();
    const requests = db.expertRequests || [];
    const total = requests.length;
    const paginated = requests.slice((safePage - 1) * safeLimit, safePage * safeLimit);
    return apiSuccess(res, paginated, 'Expert requests fetched (local mode)', 200, {
      total, page: safePage, limit: safeLimit
    });
  } catch (err) {
    return apiError(res, 'fetch_failed', 'Failed to fetch expert requests.', 500, err?.message);
  }
});

export default router;
