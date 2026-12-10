import express from 'express';
import crypto from 'node:crypto';
import { IotDevice, IotReading } from '../models/index.js';
import { mongoAvailable } from '../config/db.js';
import {
  IOT_DEVICE_SECRET,
  IOT_DEVICE_TOKENS,
  IOT_STALE_TIMEOUT_MS,
  IOT_OFFLINE_TIMEOUT_MS
} from '../config/index.js';
import { requireAuth } from '../middlewares/auth.js';
import { apiSuccess, apiError, readLocalDb, writeLocalDb } from '../utils/helpers.js';
import { emitIotReading, emitIotError } from '../socket.js';

const router = express.Router();

const MAX_LOCAL_READINGS = 500;
const DEVICE_ID_REGEX = /^[a-zA-Z0-9_-]{2,64}$/;

function safeTokenCompare(a, b) {
  if (!a || !b || typeof a !== 'string' || typeof b !== 'string') return false;
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function parseConfiguredDeviceTokens() {
  const map = new Map();
  if (!IOT_DEVICE_TOKENS) return map;
  for (const pair of IOT_DEVICE_TOKENS.split(',')) {
    const idx = pair.indexOf(':');
    if (idx > 0) {
      const id = pair.slice(0, idx).trim();
      const tok = pair.slice(idx + 1).trim();
      if (id && tok) map.set(id, tok);
    }
  }
  return map;
}

function extractDeviceToken(req) {
  const headerToken = String(req.headers['x-device-token'] || '').trim();
  if (headerToken) return headerToken;
  const auth = String(req.headers['authorization'] || '').trim();
  if (auth.startsWith('Bearer ')) return auth.slice(7).trim();
  return '';
}

async function findDeviceRecord(deviceId) {
  if (mongoAvailable()) {
    return IotDevice.findOne({ deviceId }).lean();
  }
  const db = await readLocalDb();
  return (db.iotDevices || []).find((d) => d.deviceId === deviceId) || null;
}

async function verifyDeviceToken(deviceId, token, registeredDevice) {
  if (!token) return false;
  if (registeredDevice?.deviceToken && safeTokenCompare(token, registeredDevice.deviceToken)) {
    return true;
  }
  const tokenMap = parseConfiguredDeviceTokens();
  const mappedToken = tokenMap.get(deviceId);
  if (mappedToken && safeTokenCompare(token, mappedToken)) {
    return true;
  }
  if (IOT_DEVICE_SECRET && safeTokenCompare(token, IOT_DEVICE_SECRET)) {
    return true;
  }
  return false;
}

function sanitizeDiagnostics(rawDiag) {
  if (!rawDiag || typeof rawDiag !== 'object' || Array.isArray(rawDiag)) {
    return {};
  }
  const diag = {};
  if (typeof rawDiag.wifiConnected === 'boolean') diag.wifiConnected = rawDiag.wifiConnected;
  if (rawDiag.rssi !== undefined && rawDiag.rssi !== null) {
    const rssi = Number(rawDiag.rssi);
    if (Number.isFinite(rssi) && rssi >= -120 && rssi <= 0) diag.rssi = Math.round(rssi);
  }
  if (typeof rawDiag.ip === 'string') diag.ip = rawDiag.ip.trim().slice(0, 45);
  if (rawDiag.uptimeSeconds !== undefined && rawDiag.uptimeSeconds !== null) {
    const up = Number(rawDiag.uptimeSeconds);
    if (Number.isFinite(up) && up >= 0) diag.uptimeSeconds = Math.floor(up);
  }
  if (rawDiag.freeMemoryBytes !== undefined && rawDiag.freeMemoryBytes !== null) {
    const mem = Number(rawDiag.freeMemoryBytes);
    if (Number.isFinite(mem) && mem >= 0) diag.freeMemoryBytes = Math.floor(mem);
  }
  if (typeof rawDiag.sensorValid === 'boolean') diag.sensorValid = rawDiag.sensorValid;
  if (rawDiag.pumpRuntimeSeconds !== undefined && rawDiag.pumpRuntimeSeconds !== null) {
    const pr = Number(rawDiag.pumpRuntimeSeconds);
    if (Number.isFinite(pr) && pr >= 0 && pr <= 3600) diag.pumpRuntimeSeconds = Math.round(pr * 10) / 10;
  }
  if (rawDiag.cooldownRemainingSeconds !== undefined && rawDiag.cooldownRemainingSeconds !== null) {
    const cd = Number(rawDiag.cooldownRemainingSeconds);
    if (Number.isFinite(cd) && cd >= 0 && cd <= 86400) diag.cooldownRemainingSeconds = Math.round(cd);
  }
  if (rawDiag.httpFailCount !== undefined && rawDiag.httpFailCount !== null) {
    const fc = Number(rawDiag.httpFailCount);
    if (Number.isFinite(fc) && fc >= 0) diag.httpFailCount = Math.floor(fc);
  }
  if (typeof rawDiag.lastError === 'string') diag.lastError = rawDiag.lastError.trim().slice(0, 200);
  if (typeof rawDiag.firmwareVersion === 'string') diag.firmwareVersion = rawDiag.firmwareVersion.trim().slice(0, 32);
  return diag;
}

function validateAndNormalizeReading(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Request body must be a JSON object.' };
  }

  const deviceId = String(body.deviceId || '').trim();
  if (!deviceId || !DEVICE_ID_REGEX.test(deviceId)) {
    return { error: 'Valid deviceId (2-64 alphanumeric, hyphen, underscore chars) is required.' };
  }

  // Validate optional legacy environmental telemetry ranges
  const optionalRanges = {
    soilTemperature: [-10, 80],
    airTemperature: [-40, 60],
    humidity: [0, 100],
    soilPh: [0, 14],
    rainfall: [0, 500],
    waterTankLevel: [0, 100],
    batteryLevel: [0, 100]
  };
  for (const [field, [min, max]] of Object.entries(optionalRanges)) {
    if (body[field] !== undefined && body[field] !== null) {
      const val = Number(body[field]);
      if (!Number.isFinite(val) || val < min || val > max) {
        return { error: `${field} reading must be between ${min} and ${max}.` };
      }
    }
  }

  let rawADC = null;
  if (body.rawADC !== undefined && body.rawADC !== null) {
    const adc = Number(body.rawADC);
    if (!Number.isFinite(adc) || adc < 0 || adc > 4095) {
      return { error: 'rawADC must be a valid 12-bit ADC value between 0 and 4095.' };
    }
    rawADC = Math.round(adc);
  }

  const rawMoistureInput = body.moisturePercentage ?? body.soilMoisture;
  let moisturePercentage = null;
  if (rawMoistureInput !== undefined && rawMoistureInput !== null) {
    const m = Number(rawMoistureInput);
    if (!Number.isFinite(m) || m < 0 || m > 100) {
      return { error: 'moisturePercentage must be between 0 and 100.' };
    }
    moisturePercentage = Math.round(m * 10) / 10;
  }

  const deviceDiagnostics = sanitizeDiagnostics(body.deviceDiagnostics);
  const sensorFaultReported = deviceDiagnostics.sensorValid === false;

  if (rawADC === null && moisturePercentage === null && !sensorFaultReported) {
    return { error: 'Reading must include moisturePercentage (or rawADC) unless reporting a sensor fault.' };
  }

  let soilStatus = 'UNKNOWN';
  if (body.soilStatus !== undefined && body.soilStatus !== null && String(body.soilStatus).trim() !== '') {
    const normalizedSoil = String(body.soilStatus).trim().toUpperCase();
    if (!['DRY', 'HEALTHY', 'UNKNOWN'].includes(normalizedSoil)) {
      return { error: 'soilStatus must be DRY, HEALTHY, or UNKNOWN.' };
    }
    soilStatus = normalizedSoil;
  } else if (!sensorFaultReported && moisturePercentage !== null) {
    soilStatus = moisturePercentage <= 35 ? 'DRY' : 'HEALTHY';
  }

  let reportedPumpStatus = 'UNKNOWN';
  const rawPumpInput = body.reportedPumpStatus ?? body.pumpStatus ?? body.pumpActive;
  if (typeof rawPumpInput === 'boolean') {
    reportedPumpStatus = rawPumpInput ? 'ON' : 'OFF';
  } else if (rawPumpInput !== undefined && rawPumpInput !== null && String(rawPumpInput).trim() !== '') {
    const normalizedPump = String(rawPumpInput).trim().toUpperCase();
    if (!['ON', 'OFF', 'UNKNOWN'].includes(normalizedPump)) {
      return { error: 'reportedPumpStatus must be ON, OFF, or UNKNOWN.' };
    }
    reportedPumpStatus = normalizedPump;
  }

  let timestamp = new Date();
  if (body.timestamp !== undefined && body.timestamp !== null) {
    const parsedTs = new Date(body.timestamp);
    if (Number.isNaN(parsedTs.getTime())) {
      return { error: 'Invalid timestamp format.' };
    }
    // Reject timestamps unrealistically far in the future (> 5 minutes)
    if (parsedTs.getTime() - Date.now() > 5 * 60 * 1000) {
      return { error: 'Timestamp cannot be in the future.' };
    }
    timestamp = parsedTs;
  }

  const normalized = {
    deviceId,
    rawADC,
    moisturePercentage,
    soilMoisture: moisturePercentage,
    soilStatus,
    reportedPumpStatus,
    pumpStatus: reportedPumpStatus === 'ON' ? true : reportedPumpStatus === 'OFF' ? false : undefined,
    deviceDiagnostics,
    online: true,
    timestamp
  };

  for (const field of Object.keys(optionalRanges)) {
    if (body[field] !== undefined && body[field] !== null) {
      normalized[field] = Number(body[field]);
    }
  }

  return { value: normalized };
}

function computeConnectionState(lastTimestamp) {
  if (!lastTimestamp) {
    return { status: 'OFFLINE', connectionState: 'NO_DATA', online: false, stale: false, ageMs: null };
  }
  const tsMs = new Date(lastTimestamp).getTime();
  if (Number.isNaN(tsMs)) {
    return { status: 'OFFLINE', connectionState: 'NO_DATA', online: false, stale: false, ageMs: null };
  }
  const ageMs = Math.max(0, Date.now() - tsMs);
  if (ageMs <= IOT_STALE_TIMEOUT_MS) {
    return { status: 'ONLINE', connectionState: 'LIVE', online: true, stale: false, ageMs };
  }
  if (ageMs <= IOT_OFFLINE_TIMEOUT_MS) {
    return { status: 'ONLINE', connectionState: 'STALE', online: true, stale: true, ageMs };
  }
  return { status: 'OFFLINE', connectionState: 'OFFLINE', online: false, stale: true, ageMs };
}

function canUserAccessDevice(user, device) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (!device || !device.farmerId) return true;
  return String(device.farmerId) === String(user.id);
}

async function resolveTargetDeviceId(user, requestedDeviceId) {
  if (requestedDeviceId && String(requestedDeviceId).trim()) {
    return String(requestedDeviceId).trim();
  }
  if (mongoAvailable()) {
    const filter = user.role === 'admin' ? {} : { $or: [{ farmerId: user.id }, { farmerId: null }] };
    const dev = await IotDevice.findOne(filter).sort({ lastSeen: -1, installedAt: -1 }).lean();
    if (dev?.deviceId) return dev.deviceId;
    const latestReading = await IotReading.findOne(user.role === 'admin' ? {} : { $or: [{ farmerId: user.id }, { farmerId: null }] })
      .sort({ timestamp: -1 })
      .lean();
    return latestReading?.deviceId || 'esp32-soil-01';
  }

  const db = await readLocalDb();
  const userDevices = (db.iotDevices || []).filter((d) => canUserAccessDevice(user, d));
  if (userDevices.length > 0) {
    userDevices.sort((a, b) => new Date(b.lastSeen || 0) - new Date(a.lastSeen || 0));
    return userDevices[0].deviceId;
  }
  const readings = (db.iotReadings || []).filter((r) => !r.farmerId || String(r.farmerId) === String(user.id) || user.role === 'admin');
  if (readings.length > 0) {
    return readings[readings.length - 1].deviceId;
  }
  return 'esp32-soil-01';
}

function formatReadingForClient(reading) {
  if (!reading) return null;
  const conn = computeConnectionState(reading.timestamp);
  const moisture = reading.moisturePercentage ?? reading.soilMoisture ?? null;
  const pump = reading.reportedPumpStatus || (typeof reading.pumpStatus === 'boolean' ? (reading.pumpStatus ? 'ON' : 'OFF') : 'UNKNOWN');
  const soil = reading.soilStatus || (moisture !== null ? (moisture <= 35 ? 'DRY' : 'HEALTHY') : 'UNKNOWN');

  return {
    ...reading,
    id: reading.id || (reading._id ? String(reading._id) : undefined),
    rawADC: reading.rawADC ?? null,
    moisturePercentage: moisture,
    soilMoisture: moisture,
    soilStatus: soil,
    reportedPumpStatus: pump,
    pumpStatus: pump === 'ON' ? true : pump === 'OFF' ? false : reading.pumpStatus,
    deviceDiagnostics: reading.deviceDiagnostics || {},
    online: conn.online,
    stale: conn.stale,
    connectionState: conn.connectionState,
    ageMs: conn.ageMs
  };
}

// ============================================================
// GET /api/iot/devices - Fetch IoT devices for authenticated user
// ============================================================
router.get('/devices', requireAuth(['seller', 'buyer', 'admin']), async (req, res) => {
  const farmerId = req.user?.id;
  try {
    if (mongoAvailable()) {
      const filter = req.user?.role === 'admin' ? {} : { $or: [{ farmerId }, { farmerId: null }] };
      const devices = await IotDevice.find(filter).sort({ lastSeen: -1, installedAt: -1 }).lean();
      const enriched = devices.map(({ deviceToken, ...d }) => {
        const conn = computeConnectionState(d.lastSeen || d.lastReadingAt);
        return { ...d, online: conn.online, lastStatus: conn.status, connectionState: conn.connectionState };
      });
      return apiSuccess(res, enriched, 'IoT devices fetched');
    }

    const db = await readLocalDb();
    const devices = (db.iotDevices || [])
      .filter((d) => canUserAccessDevice(req.user, d))
      .map(({ deviceToken, ...d }) => {
        const conn = computeConnectionState(d.lastSeen || d.lastReadingAt);
        return { ...d, online: conn.online, lastStatus: conn.status, connectionState: conn.connectionState };
      });
    return apiSuccess(res, devices, 'IoT devices fetched (local mode)');
  } catch (err) {
    return apiError(res, 'iot_fetch_failed', 'Failed to fetch IoT devices.', 500, err?.message);
  }
});

// ============================================================
// POST /api/iot/devices - Register a new IoT device
// ============================================================
router.post('/devices', requireAuth(['seller', 'admin']), async (req, res) => {
  const { deviceId, name, location, type } = req.body || {};
  const cleanId = String(deviceId || '').trim();
  if (!cleanId || !DEVICE_ID_REGEX.test(cleanId)) {
    return apiError(res, 'missing_device_id', 'Valid Device ID (2-64 alphanumeric, hyphen, underscore chars) is required.', 400);
  }

  const farmerId = req.user?.id;
  const deviceToken = crypto.randomBytes(24).toString('hex');

  try {
    if (mongoAvailable()) {
      const existing = await IotDevice.findOne({ deviceId: cleanId });
      if (existing) {
        return apiError(res, 'device_exists', 'A device with this ID is already registered.', 409);
      }

      const device = await IotDevice.create({
        farmerId,
        deviceId: cleanId,
        name: name ? String(name).trim() : `ESP32 Node ${cleanId}`,
        location: location ? String(location).trim() : '',
        type: type || 'esp32_soil_irrigation',
        deviceToken
      });

      return apiSuccess(res, { ...device.toObject(), deviceToken }, 'Device registered successfully', 201);
    }

    const db = await readLocalDb();
    db.iotDevices = db.iotDevices || [];
    if (db.iotDevices.some((d) => d.deviceId === cleanId)) {
      return apiError(res, 'device_exists', 'A device with this ID is already registered.', 409);
    }

    const newDevice = {
      id: crypto.randomUUID(),
      farmerId,
      deviceId: cleanId,
      name: name ? String(name).trim() : `ESP32 Node ${cleanId}`,
      location: location ? String(location).trim() : '',
      type: type || 'esp32_soil_irrigation',
      deviceToken,
      online: false,
      lastStatus: 'OFFLINE',
      lastSeen: null,
      lastReadingAt: null,
      lastDiagnostics: {},
      installedAt: new Date().toISOString()
    };
    db.iotDevices.push(newDevice);
    await writeLocalDb(db);

    return apiSuccess(res, newDevice, 'Device registered successfully (local mode)', 201);
  } catch (err) {
    return apiError(res, 'device_registration_failed', err.message, 500);
  }
});

// ============================================================
// POST /api/iot/reading (and /api/iot/readings) - Ingest ESP32 telemetry
// ============================================================
async function handleIngestReading(req, res) {
  const { error, value } = validateAndNormalizeReading(req.body);
  if (error) {
    return apiError(res, 'invalid_reading', error, 400);
  }

  const deviceId = value.deviceId;
  const token = extractDeviceToken(req);

  try {
    const registeredDevice = await findDeviceRecord(deviceId);
    const authorized = await verifyDeviceToken(deviceId, token, registeredDevice);
    if (!authorized) {
      return apiError(
        res,
        'unauthorized_device',
        'Invalid or missing x-device-token header for IoT device.',
        401
      );
    }

    const farmerId = registeredDevice?.farmerId || null;

    if (mongoAvailable()) {
      const readingDoc = await IotReading.create({
        ...value,
        farmerId
      });
      const updatedDevice = await IotDevice.findOneAndUpdate(
        { deviceId },
        {
          $set: {
            online: true,
            lastStatus: 'ONLINE',
            lastSeen: new Date(),
            lastReadingAt: value.timestamp,
            lastDiagnostics: value.deviceDiagnostics || {},
            firmwareVersion: value.deviceDiagnostics?.firmwareVersion || registeredDevice?.firmwareVersion || 'micropython-v1'
          },
          $setOnInsert: {
            farmerId: farmerId || undefined,
            name: `ESP32 Node ${deviceId}`,
            type: 'esp32_soil_irrigation',
            installedAt: new Date()
          }
        },
        { upsert: true, new: true }
      ).lean();

      const payloadForClient = formatReadingForClient(readingDoc.toObject());
      emitIotReading(payloadForClient, updatedDevice);

      if (value.deviceDiagnostics?.sensorValid === false || value.deviceDiagnostics?.lastError) {
        emitIotError(
          {
            error: value.deviceDiagnostics.sensorValid === false ? 'sensor_fault' : 'device_warning',
            message: value.deviceDiagnostics.lastError || 'Soil sensor reading outside valid calibration range.',
            diagnostics: value.deviceDiagnostics
          },
          deviceId,
          updatedDevice?.farmerId || farmerId
        );
      }

      return apiSuccess(res, payloadForClient, 'Reading saved successfully');
    }

    // Local JSON fallback mode
    const db = await readLocalDb();
    db.iotDevices = db.iotDevices || [];
    db.iotReadings = db.iotReadings || [];

    const nowIso = new Date().toISOString();
    let device = db.iotDevices.find((d) => d.deviceId === deviceId);
    if (!device) {
      device = {
        id: crypto.randomUUID(),
        farmerId,
        deviceId,
        name: `ESP32 Node ${deviceId}`,
        location: '',
        type: 'esp32_soil_irrigation',
        online: true,
        lastStatus: 'ONLINE',
        lastSeen: nowIso,
        lastReadingAt: value.timestamp.toISOString(),
        lastDiagnostics: value.deviceDiagnostics || {},
        installedAt: nowIso
      };
      db.iotDevices.push(device);
    } else {
      device.online = true;
      device.lastStatus = 'ONLINE';
      device.lastSeen = nowIso;
      device.lastReadingAt = value.timestamp.toISOString();
      device.lastDiagnostics = value.deviceDiagnostics || {};
    }

    const savedReading = {
      id: crypto.randomUUID(),
      ...value,
      farmerId: device.farmerId || farmerId,
      timestamp: value.timestamp.toISOString()
    };

    db.iotReadings.push(savedReading);
    if (db.iotReadings.length > MAX_LOCAL_READINGS) {
      db.iotReadings = db.iotReadings.slice(-MAX_LOCAL_READINGS);
    }
    await writeLocalDb(db);

    const payloadForClient = formatReadingForClient(savedReading);
    emitIotReading(payloadForClient, device);

    if (value.deviceDiagnostics?.sensorValid === false || value.deviceDiagnostics?.lastError) {
      emitIotError(
        {
          error: value.deviceDiagnostics.sensorValid === false ? 'sensor_fault' : 'device_warning',
          message: value.deviceDiagnostics.lastError || 'Soil sensor reading outside valid calibration range.',
          diagnostics: value.deviceDiagnostics
        },
        deviceId,
        device.farmerId
      );
    }

    return apiSuccess(res, payloadForClient, 'Reading saved successfully (local mode)');
  } catch (err) {
    return apiError(res, 'iot_reading_failed', 'Failed to save IoT reading.', 500, err?.message);
  }
}

router.post('/reading', handleIngestReading);
router.post('/readings', handleIngestReading);

// ============================================================
// GET /api/iot/latest - Fetch latest reading for dashboard
// ============================================================
async function handleGetLatest(req, res, explicitDeviceId = null) {
  try {
    const deviceId = await resolveTargetDeviceId(req.user, explicitDeviceId || req.query.deviceId);
    const device = await findDeviceRecord(deviceId);
    if (device && !canUserAccessDevice(req.user, device)) {
      return apiError(res, 'forbidden', 'You do not have permission to view readings for this device.', 403);
    }

    let latest = null;
    if (mongoAvailable()) {
      latest = await IotReading.findOne({ deviceId }).sort({ timestamp: -1 }).lean();
    } else {
      const db = await readLocalDb();
      const matching = (db.iotReadings || []).filter((r) => r.deviceId === deviceId);
      latest = matching.length ? matching[matching.length - 1] : null;
    }

    if (!latest) {
      return apiError(res, 'no_readings', 'No readings found for this device.', 404);
    }

    return apiSuccess(res, formatReadingForClient(latest), 'Latest reading fetched');
  } catch (err) {
    return apiError(res, 'iot_fetch_failed', 'Failed to fetch latest IoT reading.', 500, err?.message);
  }
}

router.get('/latest', requireAuth(['seller', 'buyer', 'admin']), (req, res) => handleGetLatest(req, res));
router.get('/readings/:deviceId', requireAuth(['seller', 'buyer', 'admin']), (req, res) => handleGetLatest(req, res, req.params.deviceId));

// ============================================================
// GET /api/iot/history - Fetch historical telemetry readings
// ============================================================
async function handleGetHistory(req, res, explicitDeviceId = null) {
  const safePage = Math.max(1, Math.floor(Number(req.query.page)) || 1);
  const safeLimit = Math.min(200, Math.max(1, Math.floor(Number(req.query.limit)) || 50));
  const hours = Number(req.query.hours);

  try {
    const deviceId = await resolveTargetDeviceId(req.user, explicitDeviceId || req.query.deviceId);
    const device = await findDeviceRecord(deviceId);
    if (device && !canUserAccessDevice(req.user, device)) {
      return apiError(res, 'forbidden', 'You do not own this device.', 403);
    }

    const sinceDate = Number.isFinite(hours) && hours > 0
      ? new Date(Date.now() - hours * 60 * 60 * 1000)
      : null;

    if (mongoAvailable()) {
      const query = { deviceId };
      if (sinceDate) query.timestamp = { $gte: sinceDate };
      const skip = (safePage - 1) * safeLimit;
      const [readings, total] = await Promise.all([
        IotReading.find(query).sort({ timestamp: -1 }).skip(skip).limit(safeLimit).lean(),
        IotReading.countDocuments(query)
      ]);
      return apiSuccess(
        res,
        readings.map(formatReadingForClient),
        'Reading history fetched',
        200,
        { total, page: safePage, limit: safeLimit, deviceId }
      );
    }

    const db = await readLocalDb();
    let matching = (db.iotReadings || []).filter((r) => r.deviceId === deviceId);
    if (sinceDate) {
      const cutoffMs = sinceDate.getTime();
      matching = matching.filter((r) => new Date(r.timestamp).getTime() >= cutoffMs);
    }
    matching.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    const total = matching.length;
    const skip = (safePage - 1) * safeLimit;
    const pageRows = matching.slice(skip, skip + safeLimit).map(formatReadingForClient);

    return apiSuccess(
      res,
      pageRows,
      'Reading history fetched (local mode)',
      200,
      { total, page: safePage, limit: safeLimit, deviceId }
    );
  } catch (err) {
    return apiError(res, 'history_fetch_failed', err.message, 500);
  }
}

router.get('/history', requireAuth(['seller', 'buyer', 'admin']), (req, res) => handleGetHistory(req, res));
router.get('/readings/:deviceId/history', requireAuth(['seller', 'buyer', 'admin']), (req, res) => handleGetHistory(req, res, req.params.deviceId));

// ============================================================
// GET /api/iot/device-status - Get live/stale/offline status for ESP32
// ============================================================
router.get('/device-status', requireAuth(['seller', 'buyer', 'admin']), async (req, res) => {
  try {
    const deviceId = await resolveTargetDeviceId(req.user, req.query.deviceId);
    const device = await findDeviceRecord(deviceId);
    if (device && !canUserAccessDevice(req.user, device)) {
      return apiError(res, 'forbidden', 'You do not have permission to view this device.', 403);
    }

    let latest = null;
    if (mongoAvailable()) {
      latest = await IotReading.findOne({ deviceId }).sort({ timestamp: -1 }).lean();
    } else {
      const db = await readLocalDb();
      const matching = (db.iotReadings || []).filter((r) => r.deviceId === deviceId);
      latest = matching.length ? matching[matching.length - 1] : null;
    }

    const referenceTime = latest?.timestamp || device?.lastSeen || device?.lastReadingAt || null;
    const conn = computeConnectionState(referenceTime);

    return apiSuccess(res, {
      deviceId,
      name: device?.name || `ESP32 Node ${deviceId}`,
      status: conn.status,
      connectionState: conn.connectionState,
      online: conn.online,
      stale: conn.stale,
      ageMs: conn.ageMs,
      lastSeen: referenceTime ? new Date(referenceTime).toISOString() : null,
      reportedPumpStatus: latest?.reportedPumpStatus || 'UNKNOWN',
      soilStatus: latest?.soilStatus || 'UNKNOWN',
      deviceDiagnostics: latest?.deviceDiagnostics || device?.lastDiagnostics || {},
      thresholds: {
        staleTimeoutMs: IOT_STALE_TIMEOUT_MS,
        offlineTimeoutMs: IOT_OFFLINE_TIMEOUT_MS
      }
    }, 'Device status fetched');
  } catch (err) {
    return apiError(res, 'device_status_failed', 'Failed to fetch device status.', 500, err?.message);
  }
});

// ============================================================
// GET /api/iot/config - Irrigation thresholds & calibration safety config
// ============================================================
router.get('/config', requireAuth(['seller', 'admin']), (_req, res) => {
  return apiSuccess(res, {
    calibration: {
      dryRawADC: 3000,
      wetRawADC: 1400,
      adcBits: 12,
      adcMax: 4095
    },
    irrigationThresholds: {
      soilMoistureLow: 35,
      soilMoistureHigh: 60,
      hysteresisMargin: 25,
      maxPumpRuntimeSeconds: 10,
      pumpCooldownSeconds: 15,
      relayActiveLow: true
    },
    telemetryStatusThresholds: {
      staleAfterMs: IOT_STALE_TIMEOUT_MS,
      offlineAfterMs: IOT_OFFLINE_TIMEOUT_MS
    },
    failSafe: {
      localAutonomousIrrigationOnNetworkLoss: true,
      pumpOffOnSensorFault: true,
      pumpOffOnMaxRuntime: true,
      pumpOffOnException: true
    }
  }, 'IoT configuration fetched');
});

export default router;
