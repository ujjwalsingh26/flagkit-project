const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db/database');
const { JWT_SECRET } = require('../middleware/auth');

const SUPER_ADMIN_EMAIL = process.env.SUPER_ADMIN_EMAIL || 'superadmin@system.com';
const SUPER_ADMIN_PASSWORD = process.env.SUPER_ADMIN_PASSWORD || 'superadmin123';

// Super admin login — credentials are config-based, not stored in DB
router.post('/super-admin/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  if (email !== SUPER_ADMIN_EMAIL || password !== SUPER_ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign({ role: 'super_admin' }, JWT_SECRET, { expiresIn: '24h' });
  res.json({ token });
});

// Org admin signup
router.post('/admin/signup', (req, res) => {
  const { email, password, organizationId } = req.body;

  if (!email || !password || !organizationId) {
    return res.status(400).json({ error: 'Email, password, and organizationId are required' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  const org = db.prepare('SELECT id FROM organizations WHERE id = ?').get(organizationId);
  if (!org) {
    return res.status(400).json({ error: 'Organization not found' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    return res.status(409).json({ error: 'Email already registered' });
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const result = db.prepare(
    'INSERT INTO users (email, password_hash, role, organization_id) VALUES (?, ?, ?, ?)'
  ).run(email.toLowerCase().trim(), passwordHash, 'org_admin', organizationId);

  const token = jwt.sign(
    { role: 'org_admin', userId: result.lastInsertRowid, orgId: organizationId },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
  res.status(201).json({ token });
});

// Org admin login
router.post('/admin/login', (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const user = db.prepare('SELECT * FROM users WHERE email = ? AND role = ?')
    .get(email.toLowerCase().trim(), 'org_admin');

  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign(
    { role: 'org_admin', userId: user.id, orgId: user.organization_id },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
  res.json({ token });
});

module.exports = router;
