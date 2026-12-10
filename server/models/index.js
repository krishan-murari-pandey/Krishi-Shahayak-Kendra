import mongoose from 'mongoose';

// ============================================================
// Schemas
// ============================================================

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['seller', 'buyer', 'admin'], default: 'buyer' },
  mobile: { type: String, trim: true },
  whatsapp: { type: String, trim: true },
  language: { type: String, default: 'en' },
  state: { type: String, trim: true },
  district: { type: String, trim: true },
  village: { type: String, trim: true },
  landSize: { type: String, trim: true },
  cropType: { type: String, trim: true },
  soilType: { type: String, trim: true },
  createdAt: { type: Date, default: Date.now }
});

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ role: 1 });
userSchema.index({ state: 1, district: 1 });

const productSchema = new mongoose.Schema({
  sellerId: { type: String, required: true, index: true },
  sellerName: String,
  sellerPhone: String,
  sellerWhatsapp: String,
  sellerLocation: String,
  sellerLatitude: Number,
  sellerLongitude: Number,
  name: { type: String, required: true, trim: true, index: true },
  category: { type: String, index: true },
  quantity: String,
  unit: String,
  price: String,
  description: String,
  location: String,
  availableDate: String,
  image: String,
  isSoldOut: { type: Boolean, default: false, index: true },
  createdAt: { type: Date, default: Date.now, index: -1 }
});

const purchaseSchema = new mongoose.Schema({
  buyerId: { type: String, required: true, index: true },
  buyerName: String,
  buyerPhone: String,
  buyerLocation: String,
  buyerLatitude: Number,
  buyerLongitude: Number,
  sellerId: { type: String, required: true, index: true },
  sellerName: String,
  sellerLocation: String,
  sellerLatitude: Number,
  sellerLongitude: Number,
  productId: { type: String, required: true, index: true },
  productName: String,
  category: String,
  unit: String,
  quantityBought: { type: Number, required: true },
  pricePerUnit: Number,
  totalPrice: Number,
  status: { type: String, default: 'confirmed', index: true },
  transportRoute: String,
  createdAt: { type: Date, default: Date.now, index: -1 }
});

const iotDeviceSchema = new mongoose.Schema({
  farmerId: { type: String, required: true, index: true },
  deviceId: { type: String, required: true, unique: true, index: true },
  name: String,
  location: String,
  type: { type: String, default: 'esp32_soil_irrigation' },
  deviceToken: { type: String, index: true },
  online: { type: Boolean, default: false },
  lastStatus: { type: String, enum: ['ONLINE', 'OFFLINE'], default: 'OFFLINE' },
  lastSeen: Date,
  lastReadingAt: Date,
  lastDiagnostics: { type: mongoose.Schema.Types.Mixed, default: {} },
  firmwareVersion: String,
  calibration: { type: mongoose.Schema.Types.Mixed, default: {} },
  installedAt: { type: Date, default: Date.now }
});

iotDeviceSchema.index({ farmerId: 1, deviceId: 1 });

const iotReadingSchema = new mongoose.Schema({
  deviceId: { type: String, required: true, index: true },
  farmerId: { type: String, index: true },
  rawADC: { type: Number, min: 0, max: 4095 },
  moisturePercentage: { type: Number, min: 0, max: 100 },
  soilStatus: { type: String, enum: ['DRY', 'HEALTHY', 'UNKNOWN'], default: 'UNKNOWN' },
  reportedPumpStatus: { type: String, enum: ['ON', 'OFF', 'UNKNOWN'], default: 'UNKNOWN' },
  deviceDiagnostics: { type: mongoose.Schema.Types.Mixed, default: {} },
  // Legacy / optional environmental fields kept for backward compatibility
  soilMoisture: Number,
  soilTemperature: Number,
  airTemperature: Number,
  humidity: Number,
  soilPh: Number,
  rainfall: Number,
  waterTankLevel: Number,
  pumpStatus: Boolean,
  batteryLevel: Number,
  online: Boolean,
  timestamp: { type: Date, default: Date.now, index: -1 }
});

// Compound indexes for fast per-device & per-farmer latest/history queries
iotReadingSchema.index({ deviceId: 1, timestamp: -1 });
iotReadingSchema.index({ farmerId: 1, timestamp: -1 });
// TTL index to automatically prune raw telemetry older than 90 days
iotReadingSchema.index({ timestamp: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

const expertRequestSchema = new mongoose.Schema({
  farmerId: { type: String, required: true, index: true },
  farmerName: String,
  farmerPhone: String,
  problem: { type: String, required: true },
  cropType: String,
  image: String,
  status: { type: String, default: 'pending', index: true },
  response: String,
  respondedBy: String,
  createdAt: { type: Date, default: Date.now, index: -1 }
});

export const User = mongoose.models.User || mongoose.model('User', userSchema);
export const Product = mongoose.models.Product || mongoose.model('Product', productSchema);
export const Purchase = mongoose.models.Purchase || mongoose.model('Purchase', purchaseSchema);
export const IotDevice = mongoose.models.IotDevice || mongoose.model('IotDevice', iotDeviceSchema);
export const IotReading = mongoose.models.IotReading || mongoose.model('IotReading', iotReadingSchema);
export const ExpertRequest = mongoose.models.ExpertRequest || mongoose.model('ExpertRequest', expertRequestSchema);
