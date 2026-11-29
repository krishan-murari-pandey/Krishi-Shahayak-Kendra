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
  type: { type: String, default: 'soil_weather' },
  deviceToken: { type: String, index: true },
  online: { type: Boolean, default: false },
  lastSeen: Date,
  installedAt: { type: Date, default: Date.now }
});

const iotReadingSchema = new mongoose.Schema({
  deviceId: { type: String, required: true, index: true },
  farmerId: { type: String, index: true },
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
