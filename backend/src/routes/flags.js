const express = require('express');
const router = express.Router();
const db = require('../db/database');
const { verifyToken, requireRole } = require('../middleware/auth');

const FLAG_KEY_PATTERN = /^[a-z0-9_-]+$/i;

// Public: check whether a flag is enabled for an org
// Kept public so end users need no account
router.post('/check', (req, res) => {
  const { organizationId, featureKey } = req.body;

  if (!organizationId || !featureKey) {
    return res.status(400).json({ error: 'organizationId and featureKey are required' });
  }

  const flag = db.prepare(
    'SELECT enabled FROM feature_flags WHERE key = ? AND organization_id = ?'
  ).get(String(featureKey).toLowerCase().trim(), organizationId);

  if (!flag) {
    return res.json({ found: false, enabled: false, featureKey });
  }

  res.json({ found: true, enabled: flag.enabled === 1, featureKey });
});

// Org admin: list flags for their org
router.get('/', verifyToken, requireRole('org_admin'), (req, res) => {
  const flags = db.prepare(
    'SELECT * FROM feature_flags WHERE organization_id = ? ORDER BY created_at DESC'
  ).all(req.user.orgId);

  res.json(flags.map(f => ({ ...f, enabled: f.enabled === 1 })));
});

// Org admin: create flag
router.post('/', verifyToken, requireRole('org_admin'), (req, res) => {
  const key = (req.body.key || '').trim().toLowerCase();
  const name = (req.body.name || '').trim() || null;
  const enabled = req.body.enabled ? 1 : 0;

  if (!key) {
    return res.status(400).json({ error: 'Feature key is required' });
  }
  if (!FLAG_KEY_PATTERN.test(key)) {
    return res.status(400).json({ error: 'Feature key may only contain letters, numbers, hyphens, and underscores' });
  }

  try {
    const result = db.prepare(
      'INSERT INTO feature_flags (key, name, enabled, organization_id) VALUES (?, ?, ?, ?)'
    ).run(key, name, enabled, req.user.orgId);

    const flag = db.prepare('SELECT * FROM feature_flags WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ ...flag, enabled: flag.enabled === 1 });
  } catch (err) {
    if (err.message && err.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: 'A flag with that key already exists for your organization' });
    }
    throw err;
  }
});

// Org admin: update flag (toggle enabled, rename)
router.put('/:id', verifyToken, requireRole('org_admin'), (req, res) => {
  const flag = db.prepare(
    'SELECT * FROM feature_flags WHERE id = ? AND organization_id = ?'
  ).get(req.params.id, req.user.orgId);

  if (!flag) {
    return res.status(404).json({ error: 'Feature flag not found' });
  }

  const enabled = req.body.enabled !== undefined ? (req.body.enabled ? 1 : 0) : flag.enabled;
  const name = req.body.name !== undefined ? ((req.body.name || '').trim() || null) : flag.name;

  db.prepare(
    'UPDATE feature_flags SET enabled = ?, name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
  ).run(enabled, name, flag.id);

  const updated = db.prepare('SELECT * FROM feature_flags WHERE id = ?').get(flag.id);
  res.json({ ...updated, enabled: updated.enabled === 1 });
});

// Org admin: delete flag
router.delete('/:id', verifyToken, requireRole('org_admin'), (req, res) => {
  const flag = db.prepare(
    'SELECT id FROM feature_flags WHERE id = ? AND organization_id = ?'
  ).get(req.params.id, req.user.orgId);

  if (!flag) {
    return res.status(404).json({ error: 'Feature flag not found' });
  }

  db.prepare('DELETE FROM feature_flags WHERE id = ?').run(flag.id);
  res.json({ message: 'Feature flag deleted' });
});

module.exports = router;
