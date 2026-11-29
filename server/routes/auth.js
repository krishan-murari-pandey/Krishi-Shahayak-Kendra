import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { mongoAvailable } from '../config/db.js';
import { JWT_SECRET } from '../config/index.js';
import {
  apiSuccess, apiError, normalizeEmail, publicUser,
  readLocalDb, writeLocalDb, createLocalId
} from '../utils/helpers.js';

const router = express.Router();

// ============================================================
// Auth v1 Routes (MongoDB + Local JSON DB fallback)
// ============================================================

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, mobile, whatsapp, state, district, village, language } = req.body || {};
    if (!name || !email || !password) return apiError(res, 'missing_fields', 'Name, email and password are required.', 400);
    const safeEmail = normalizeEmail(email);
    const safeRole = ['buyer', 'seller'].includes(role) ? role : 'buyer';

    if (!mongoAvailable()) {
      const db = await readLocalDb();
      const existing = db.users.find((u) => normalizeEmail(u.email) === safeEmail);
      if (existing) return apiError(res, 'email_taken', 'Email is already registered.', 409);
      const hashed = await bcrypt.hash(String(password), 10);
      const user = {
        id: createLocalId(), name, email: safeEmail, password: hashed,
        role: safeRole, mobile, whatsapp, state, district, village,
        language: language || 'en', createdAt: new Date().toISOString()
      };
      db.users.push(user);
      await writeLocalDb(db);
      const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
      return res.status(201).json({
        success: true,
        ok: true,
        user: publicUser(user),
        token,
        storage: 'local-json',
        message: 'Registration successful (local mode)'
      });
    }

    const existing = await User.findOne({ email: safeEmail });
    if (existing) return apiError(res, 'email_taken', 'Email is already registered.', 409);
    const hashed = await bcrypt.hash(String(password), 10);
    const user = await User.create({ name, email: safeEmail, password: hashed, role: safeRole, mobile, whatsapp, state, district, village, language: language || 'en' });
    const token = jwt.sign({ id: user._id.toString(), email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
    return res.status(201).json({
      success: true,
      ok: true,
      user: publicUser(user),
      token,
      message: 'Registration successful'
    });
  } catch (err) {
    return apiError(res, 'registration_failed', err.message, 500);
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return apiError(res, 'missing_fields', 'Email and password are required.', 400);
    const safeEmail = normalizeEmail(email);

    if (!mongoAvailable()) {
      const db = await readLocalDb();
      const user = db.users.find((item) => normalizeEmail(item.email) === safeEmail);
      if (!user) return apiError(res, 'invalid_credentials', 'Invalid email or password.', 401);
      const match = await bcrypt.compare(String(password), user.password);
      if (!match) return apiError(res, 'invalid_credentials', 'Invalid email or password.', 401);
      const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
      return res.status(200).json({
        success: true,
        ok: true,
        user: publicUser(user),
        token,
        storage: 'local-json',
        message: 'Login successful (local mode)'
      });
    }

    const user = await User.findOne({ email: safeEmail });
    if (!user) return apiError(res, 'invalid_credentials', 'Invalid email or password.', 401);
    const match = await bcrypt.compare(String(password), user.password);
    if (!match) return apiError(res, 'invalid_credentials', 'Invalid email or password.', 401);
    const token = jwt.sign({ id: user._id.toString(), email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
    return res.status(200).json({
      success: true,
      ok: true,
      user: publicUser(user),
      token,
      message: 'Login successful'
    });
  } catch (err) {
    return apiError(res, 'login_failed', err.message, 500);
  }
});

// ============================================================
// Auth v2 Routes (With JWT Session Support)
// ============================================================

router.post('/v2/register', async (req, res) => {
  try {
    const { name, email, password, role, mobile, whatsapp, state, district, village, language, landSize, cropType, soilType } = req.body || {};
    if (!name || !email || !password) return apiError(res, 'missing_fields', 'Name, email and password are required.', 400);
    if (password.length < 6) return apiError(res, 'password_too_short', 'Password must be at least 6 characters.', 400);
    const safeEmail = normalizeEmail(email);
    const safeRole = ['buyer', 'seller'].includes(role) ? role : 'buyer';

    if (!mongoAvailable()) {
      const db = await readLocalDb();
      const existing = db.users.find(u => normalizeEmail(u.email) === safeEmail);
      if (existing) return apiError(res, 'email_taken', 'This email is already registered.', 409);
      const hashed = await bcrypt.hash(String(password), 10);
      const user = {
        id: createLocalId(), name, email: safeEmail, password: hashed,
        role: safeRole, mobile, whatsapp, state, district, village,
        language: language || 'en', landSize, cropType, soilType, createdAt: new Date().toISOString()
      };
      db.users.push(user);
      await writeLocalDb(db);
      const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
      return res.status(201).json({
        success: true,
        ok: true,
        user: publicUser(user),
        token,
        message: 'Registration successful (local mode)'
      });
    }

    const existing = await User.findOne({ email: safeEmail });
    if (existing) return apiError(res, 'email_taken', 'This email is already registered.', 409);
    const hashed = await bcrypt.hash(String(password), 10);
    const user = await User.create({ name, email: safeEmail, password: hashed, role: safeRole, mobile, whatsapp, state, district, village, language: language || 'en', landSize, cropType, soilType });
    const token = jwt.sign({ id: user._id.toString(), email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
    return res.status(201).json({
      success: true,
      ok: true,
      user: publicUser(user),
      token,
      message: 'Registration successful'
    });
  } catch (err) {
    return apiError(res, 'registration_failed', err.message, 500);
  }
});

router.post('/v2/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) return apiError(res, 'missing_fields', 'Email and password are required.', 400);
    const safeEmail = normalizeEmail(email);

    if (!mongoAvailable()) {
      const db = await readLocalDb();
      const user = db.users.find(u => normalizeEmail(u.email) === safeEmail);
      if (!user) return apiError(res, 'invalid_credentials', 'Invalid email or password.', 401);
      const match = await bcrypt.compare(String(password), user.password);
      if (!match) return apiError(res, 'invalid_credentials', 'Invalid email or password.', 401);
      const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
      return res.status(200).json({
        success: true,
        ok: true,
        user: publicUser(user),
        token,
        message: 'Login successful (local mode)'
      });
    }

    const user = await User.findOne({ email: safeEmail });
    if (!user) return apiError(res, 'invalid_credentials', 'Invalid email or password.', 401);
    const match = await bcrypt.compare(String(password), user.password);
    if (!match) return apiError(res, 'invalid_credentials', 'Invalid email or password.', 401);
    const token = jwt.sign({ id: user._id.toString(), email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '7d' });
    return res.status(200).json({
      success: true,
      ok: true,
      user: publicUser(user),
      token,
      message: 'Login successful'
    });
  } catch (err) {
    return apiError(res, 'login_failed', err.message, 500);
  }
});

export default router;
