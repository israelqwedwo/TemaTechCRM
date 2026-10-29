import { Router } from 'express';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { audit } from '../audit.js';
import db from '../db.js';
import { loadSampleData, clearSampleData, sampleStatus } from '../sampleData.js';

const router = Router();
const LEADERS = [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL];

router.get('/sample', authenticate, authorize(...LEADERS), (_req, res) => res.json(sampleStatus()));

router.post('/sample/load', authenticate, authorize(ROLES.SUPER_ADMIN), (req, res) => {
  try {
    const status = loadSampleData(req.user.id);
    audit({ actorAccountId: req.user.id, action: 'studio.sample_loaded', entityType: 'site', req });
    res.json({ message: 'Sample content added', status });
  } catch (e) { res.status(e.message?.includes('already') ? 409 : 500).json({ error: e.message || 'Unable to load sample content' }); }
});

router.post('/sample/clear', authenticate, authorize(ROLES.SUPER_ADMIN), (req, res) => {
  try {
    const result = clearSampleData();
    audit({ actorAccountId: req.user.id, action: 'studio.sample_cleared', entityType: 'site', newValues: { removed: result.removed }, req });
    res.json({ message: 'Sample content removed', ...result, status: sampleStatus() });
  } catch (e) { res.status(500).json({ error: e.message || 'Unable to remove sample content' }); }
});

router.put('/sample/banner', authenticate, authorize(...LEADERS), (req, res) => {
  const on = req.body?.on ? '1' : '0';
  db.prepare("INSERT INTO site_settings (key, value) VALUES ('sample_mode', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(on);
  res.json({ banner: on === '1' });
});

export default router;
