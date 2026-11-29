import express from 'express';
import crypto from 'node:crypto';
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
      const filter = req.user?.role === 'admin' ? {} : { farmerId };
      const devices = await IotDevice.find(filter).lean();
      return apiSuccess(res, devices, 'IoT devices fetched');
    }
    return apiSuccess(res, [], 'No IoT devices found (local mode)');
  } catch (err) {
    return apiError(res, 'iot_fetch_failed', 'Failed to fetch IoT devices.', 500, err?.message);
  }
});

// POST /api/iot/devices - Register a new IoT device (requires auth)
router.post('/devices', requireAuth(['seller', 'admin']), async (req, res) => {
  const { deviceId, name, location, type } = req.body || {};
  if (!deviceId || typeof deviceId !== 'string' || !deviceId.trim()) {
    return apiError(res, 'missing_device_id', 'Valid Device ID is required.', 400);
  }

  const farmerId = req.user?.id;
  try {
    if (mongoAvailable()) {
      const existing = await IotDevice.findOne({ deviceId: deviceId.trim() });
      if (existing) {
        return apiError(res, 'device_exists', 'A device with this ID is already registered.', 409);
      }

      const deviceToken = crypto.randomBytes(24).toString('hex');
      const device = await IotDevice.create({
        farmerId,
        deviceId: deviceId.trim(),
        name: name ? String(name).trim() : `Device ${deviceId}`,
        location: location ? String(location).trim() : '',
        type: type || 'soil_weather',
        deviceToken
      });

      return apiSuccess(res, { ...device.toObject(), deviceToken }, 'Device registered successfully', 201);
    }
    return apiError(res, 'db_unavailable', 'MongoDB is required for device registration.', 503);
  } catch (err) {
    return apiError(res, 'device_registration_failed', err.message, 500);
  }
});

// POST /api/iot/readings - Save device telemetry reading
router.post('/readings', async (req, res) => {
  const body = req.body || {};
  const deviceId = String(body.deviceId || '').trim();
  if (!deviceId) return apiError(res, 'missing_device_id', 'Device ID is required.', 400);

  // Validate sensor reading ranges to prevent telemetry poisoning
  const validRanges = {
    soilMoisture: [0, 100],
    soilTemperature: [-10, 80],
    airTemperature: [-40, 60],
    humidity: [0, 100],
    soilPh: [0, 14],
    rainfall: [0, 500],
    waterTankLevel: [0, 100],
    batteryLevel: [0, 100]
  };

  for (const [field, [min, max]] of Object.entries(validRanges)) {
    if (body[field] !== undefined && body[field] !== null) {
      const val = Number(body[field]);
      if (!Number.isFinite(val) || val < min || val > max) {
        return apiError(res, 'invalid_reading', `${field} reading must be between ${min} and ${max}.`, 400);
      }
    }
  }

  // Device authentication: verify x-device-token header if device is registered with token
  const deviceTokenHeader = req.headers['x-device-token'];

  try {
    if (mongoAvailable()) {
      const registeredDevice = await IotDevice.findOne({ deviceId }).lean();
      if (registeredDevice?.deviceToken && registeredDevice.deviceToken !== deviceTokenHeader) {
        return apiError(res, 'unauthorized_device', 'Invalid or missing x-device-token header for registered device.', 401);
      }

      const farmerId = registeredDevice?.farmerId || body.farmerId;
      const reading = await IotReading.create({ ...body, deviceId, farmerId, timestamp: new Date() });
      await IotDevice.findOneAndUpdate(
        { deviceId },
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
router.get('/readings/:deviceId', requireAuth(['seller', 'buyer', 'admin']), async (req, res) => {
  const { deviceId } = req.params;
  try {
    if (mongoAvailable()) {
      // Check device ownership for non-admin sellers
      const device = await IotDevice.findOne({ deviceId }).lean();
      if (device && req.user.role !== 'admin' && String(device.farmerId) !== String(req.user.id)) {
        return apiError(res, 'forbidden', 'You do not have permission to view readings for this device.', 403);
      }

      const reading = await IotReading.findOne({ deviceId }).sort({ timestamp: -1 }).lean();
      if (!reading) return apiError(res, 'no_readings', 'No readings found for this device.', 404);
      return apiSuccess(res, reading, 'Latest reading fetched');
    }
    return apiError(res, 'no_readings', 'MongoDB database not available.', 503);
  } catch (err) {
    return apiError(res, 'iot_fetch_failed', 'Failed to fetch IoT reading.', 500, err?.message);
  }
});

// GET /api/iot/readings/:deviceId/history - Fetch reading history
router.get('/readings/:deviceId/history', requireAuth(['seller', 'admin']), async (req, res) => {
  const { deviceId } = req.params;
  const safePage = Math.max(1, Math.floor(Number(req.query.page)) || 1);
  const safeLimit = Math.min(100, Math.max(1, Math.floor(Number(req.query.limit)) || 50));
  try {
    if (!mongoAvailable()) return apiError(res, 'db_unavailable', 'MongoDB required.', 503);
    
    // Verify device ownership
    const device = await IotDevice.findOne({ deviceId }).lean();
    if (!device) return apiError(res, 'device_not_found', 'Device not found.', 404);
    if (req.user.role !== 'admin' && String(device.farmerId) !== String(req.user.id)) {
      return apiError(res, 'forbidden', 'You do not own this device.', 403);
    }
    
    const skip = (safePage - 1) * safeLimit;
    const readings = await IotReading.find({ deviceId })
      .sort({ timestamp: -1 }).skip(skip).limit(safeLimit).lean();
    const total = await IotReading.countDocuments({ deviceId });
    return apiSuccess(res, readings, 'Reading history fetched', 200, {
      total, page: safePage, limit: safeLimit
    });
  } catch (err) {
    return apiError(res, 'history_fetch_failed', err.message, 500);
  }
});

// GET /api/iot/config - Get irrigation thresholds and safety config
router.get('/config', requireAuth(['seller', 'admin']), (_req, res) => {
  return apiSuccess(res, {
    irrigationThresholds: {
      soilMoistureLow: 35,
      soilMoistureHigh: 75,
      hysteresis: 5,
      maxPumpRuntimeMinutes: 60,
      pumpCooldownMinutes: 15
    },
    alertThresholds: {
      soilTempHigh: 35,
      phLow: 6.0,
      phHigh: 7.5,
      batteryLow: 20,
      waterTankLow: 25
    },
    failSafe: {
      pumpOffOnDisconnect: true,
      pumpOffOnLowTank: true,
      maxDailyPumpMinutes: 240
    }
  }, 'IoT configuration fetched');
});

export default router;
