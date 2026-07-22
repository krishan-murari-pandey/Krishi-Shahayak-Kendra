import express from 'express';
import { IotDevice, IotReading } from '../models/index.js';
import { mongoAvailable } from '../config/db.js';
import { requireAuth } from '../middlewares/auth.js';
import { apiSuccess, apiError } from '../utils/helpers.js';

const router = express.Router();

// GET /api/iot/devices - Fetch IoT devices for the authenticated farmer
router.get('/devices', requireAuth(['seller', 'admin']), async (req, res) => {
  const farmerId = req.user?.id;
  try {
    if (mongoAvailable()) {
      const devices = await IotDevice.find({ farmerId }).lean();
      return apiSuccess(res, devices, 'IoT devices fetched');
    }
    return apiSuccess(res, [], 'No IoT devices found (local mode)');
  } catch (err) {
    return apiError(res, 'iot_fetch_failed', 'Failed to fetch IoT devices.', 500, err?.message);
  }
});

// POST /api/iot/readings - Save device telemetry reading
router.post('/readings', async (req, res) => {
  const body = req.body || {};
  if (!body.deviceId) return apiError(res, 'missing_device_id', 'Device ID is required.', 400);

  try {
    if (mongoAvailable()) {
      const reading = await IotReading.create({ ...body, timestamp: new Date() });
      await IotDevice.findOneAndUpdate(
        { deviceId: body.deviceId },
        { online: true, lastSeen: new Date() },
        { upsert: true }
      );
      return apiSuccess(res, reading, 'Reading saved successfully');
    }
    return apiSuccess(res, body, 'Reading received (local mode)');
  } catch (err) {
    return apiError(res, 'iot_reading_failed', 'Failed to save IoT reading.', 500, err?.message);
  }
});

// GET /api/iot/readings/:deviceId - Fetch latest telemetry reading for a device
router.get('/readings/:deviceId', async (req, res) => {
  const { deviceId } = req.params;
  try {
    if (mongoAvailable()) {
      const reading = await IotReading.findOne({ deviceId }).sort({ timestamp: -1 }).lean();
      if (!reading) return apiError(res, 'no_readings', 'No readings found for this device.', 404);
      return apiSuccess(res, reading, 'Latest reading fetched');
    }
    return apiError(res, 'no_readings', 'MongoDB database not available.', 503);
  } catch (err) {
    return apiError(res, 'iot_fetch_failed', 'Failed to fetch IoT reading.', 500, err?.message);
  }
});

export default router;
