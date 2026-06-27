const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { verifyToken, requireRole } = require('../middleware/auth');

// Public: org list for signup/user-check dropdowns
router.get('/public', (req, res) => {
  const orgs = db.prepare('SELECT id, name FROM organizations ORDER BY name ASC').all();
  res.json(orgs);
});

// Super admin: full org list
router.get('/', verifyToken, requireRole('super_admin'), (req, res) => {
  const orgs = db.prepare('SELECT * FROM organizations ORDER BY created_at DESC').all();
  res.json(orgs);
});

// Super admin: create org
router.post('/', verifyToken, requireRole('super_admin'), (req, res) => {
  const name = (req.body.name || '').trim();
  if (!name) {
    return res.status(400).json({ error: 'Organization name is required' });
  }

  try {
    const result = db.prepare('INSERT INTO organizations (name) VALUES (?)').run(name);
    const org = db.prepare('SELECT * FROM organizations WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(org);
  } catch (err) {
    if (err.message && err.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: 'Organization name already exists' });
    }
    throw err;
  }
});

module.exports = router;
