import { Server as SocketIOServer } from 'socket.io';
import jwt from 'jsonwebtoken';
import { JWT_SECRET, IOT_OFFLINE_TIMEOUT_MS } from './config/index.js';
import { mongoAvailable } from './config/db.js';
import { IotDevice } from './models/index.js';
import { readLocalDb, writeLocalDb } from './utils/helpers.js';

let ioInstance = null;
let watchdogTimer = null;

function normalizeDeviceId(deviceId) {
  return String(deviceId || '').trim();
}

async function canAccessDevice(user, deviceId) {
  if (!user || !deviceId) return false;
  if (user.role === 'admin') return true;

  if (mongoAvailable()) {
    const dev = await IotDevice.findOne({ deviceId }).lean();
    if (!dev || !dev.farmerId) return true;
    return String(dev.farmerId) === String(user.id);
  }

  const db = await readLocalDb();
  const dev = (db.iotDevices || []).find((d) => d.deviceId === deviceId);
  if (!dev || !dev.farmerId) return true;
  return String(dev.farmerId) === String(user.id);
}

export function initSocketIO(httpServer, allowedOrigins = []) {
  if (ioInstance) return ioInstance;

  ioInstance = new SocketIOServer(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
          return callback(null, true);
        }
        return callback(new Error('Socket CORS origin policy violation'));
      },
      credentials: true
    },
    pingTimeout: 20000,
    pingInterval: 25000
  });

  ioInstance.use((socket, next) => {
    try {
      const authToken = socket.handshake.auth?.token;
      const headerAuth = socket.handshake.headers?.authorization || '';
      const rawToken = authToken || (headerAuth.startsWith('Bearer ') ? headerAuth.slice(7) : null);

      if (!rawToken) {
        return next(new Error('unauthorized'));
      }

      const decoded = jwt.verify(rawToken, JWT_SECRET);
      socket.user = decoded;
      return next();
    } catch {
      return next(new Error('invalid_token'));
    }
  });

  ioInstance.on('connection', async (socket) => {
    const user = socket.user;
    if (user?.id) {
      socket.join(`farmer:${user.id}`);
    }
    if (user?.role === 'admin') {
      socket.join('role:admin');
    }

    socket.on('device:subscribe', async (payload = {}, ack) => {
      const deviceId = normalizeDeviceId(payload.deviceId);
      if (!deviceId) {
        if (typeof ack === 'function') ack({ ok: false, error: 'missing_device_id' });
        return;
      }

      const allowed = await canAccessDevice(user, deviceId);
      if (!allowed) {
        if (typeof ack === 'function') ack({ ok: false, error: 'forbidden' });
        return;
      }

      socket.join(`device:${deviceId}`);
      if (typeof ack === 'function') ack({ ok: true, deviceId });
    });

    socket.on('device:unsubscribe', (payload = {}) => {
      const deviceId = normalizeDeviceId(payload.deviceId);
      if (deviceId) socket.leave(`device:${deviceId}`);
    });
  });

  startDeviceOfflineWatchdog();
  return ioInstance;
}

export function getSocketIO() {
  return ioInstance;
}

export function broadcastToAuthorized(eventName, payload, deviceId, farmerId = null) {
  if (!ioInstance) return;
  const targets = [`device:${deviceId}`, 'role:admin'];
  if (farmerId) targets.push(`farmer:${farmerId}`);

  let emitter = ioInstance;
  for (const room of targets) {
    emitter = emitter.to(room);
  }
  emitter.emit(eventName, payload);
}

export function emitIotReading(reading, device = null) {
  const deviceId = reading?.deviceId || device?.deviceId;
  if (!deviceId) return;
  const farmerId = reading?.farmerId || device?.farmerId || null;

  broadcastToAuthorized('iot:reading', reading, deviceId, farmerId);
  broadcastToAuthorized('iot:device-status', {
    deviceId,
    online: true,
    status: 'ONLINE',
    lastSeen: reading.timestamp || new Date().toISOString(),
    reportedPumpStatus: reading.reportedPumpStatus || 'UNKNOWN',
    soilStatus: reading.soilStatus || 'UNKNOWN',
    deviceDiagnostics: reading.deviceDiagnostics || {}
  }, deviceId, farmerId);
}

export function emitIotError(errorPayload, deviceId, farmerId = null) {
  if (!deviceId) return;
  broadcastToAuthorized('iot:error', {
    deviceId,
    timestamp: new Date().toISOString(),
    ...errorPayload
  }, deviceId, farmerId);
}

function startDeviceOfflineWatchdog() {
  if (watchdogTimer) return;
  watchdogTimer = setInterval(async () => {
    try {
      const cutoff = new Date(Date.now() - IOT_OFFLINE_TIMEOUT_MS);

      if (mongoAvailable()) {
        const staleDevices = await IotDevice.find({
          online: true,
          lastSeen: { $lt: cutoff }
        }).lean();

        for (const dev of staleDevices) {
          await IotDevice.updateOne(
            { _id: dev._id },
            { online: false, lastStatus: 'OFFLINE' }
          );
          broadcastToAuthorized('iot:device-status', {
            deviceId: dev.deviceId,
            online: false,
            status: 'OFFLINE',
            lastSeen: dev.lastSeen ? new Date(dev.lastSeen).toISOString() : null,
            reason: 'heartbeat_timeout'
          }, dev.deviceId, dev.farmerId);
        }
        return;
      }

      const db = await readLocalDb();
      let changed = false;
      const nowMs = Date.now();
      for (const dev of db.iotDevices || []) {
        const lastMs = dev.lastSeen ? new Date(dev.lastSeen).getTime() : 0;
        if (dev.online && lastMs && (nowMs - lastMs > IOT_OFFLINE_TIMEOUT_MS)) {
          dev.online = false;
          dev.lastStatus = 'OFFLINE';
          changed = true;
          broadcastToAuthorized('iot:device-status', {
            deviceId: dev.deviceId,
            online: false,
            status: 'OFFLINE',
            lastSeen: dev.lastSeen,
            reason: 'heartbeat_timeout'
          }, dev.deviceId, dev.farmerId);
        }
      }
      if (changed) {
        await writeLocalDb(db);
      }
    } catch (err) {
      console.warn('[iot-watchdog] Check error:', err?.message);
    }
  }, 15000);

  if (typeof watchdogTimer.unref === 'function') {
    watchdogTimer.unref();
  }
}
