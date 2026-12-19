import { Router } from 'express';
import db from '../db.js';
import { authenticate, authorize, ROLES } from '../middleware/auth.js';
import { audit } from '../audit.js';
import { cleanText, cleanImageUrl } from '../sanitize.js';

// The Tema Tech shop: students and alumni list things they have made. A manager approves each
// listing before it shows publicly. Buyers contact the seller directly (no payments here).
db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    seller_account_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    price_ghs REAL,
    image TEXT,
    contact TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    review_note TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
`);

const router = Router();
const SELLERS = [ROLES.STUDENT, ROLES.GRADUATE, ROLES.PAST_STUDENT];
const MANAGERS = [ROLES.SUPER_ADMIN, ROLES.PRINCIPAL, ROLES.REGISTRAR];
const SELECT = `SELECT p.*, pe.display_name AS seller_name, pf.trade AS seller_trade
  FROM products p JOIN accounts a ON a.id = p.seller_account_id JOIN people pe ON pe.id = a.person_id
  LEFT JOIN portfolios pf ON pf.user_id = p.seller_account_id`;

function read(req) {
  const b = req.body || {};
  const title = cleanText(b.title, 100), description = cleanText(b.description, 1000), contact = cleanText(b.contact, 60);
  const image = cleanImageUrl(b.image);
  const raw = b.price_ghs === '' || b.price_ghs == null ? null : Number(b.price_ghs);
  if (!title) return { error: 'Give your product a name' };
  if (!description) return { error: 'Write a short description' };
  if (!contact || !/[0-9]{7,}/.test(contact.replace(/[\s+()-]/g, ''))) return { error: 'Add a phone or WhatsApp number buyers can reach you on' };
  if (image === undefined) return { error: 'The picture must be uploaded here or be an https link' };
  if (raw !== null && (!Number.isFinite(raw) || raw < 0 || raw > 10000000)) return { error: 'Enter a price in cedis, or leave it empty to let buyers ask' };
  return { title, description, contact, image, price_ghs: raw };
}

// Public shop
router.get('/', (_req, res) => {
  const rows = db.prepare(`${SELECT} WHERE p.status IN ('approved','sold') ORDER BY p.status = 'sold', p.id DESC LIMIT 200`).all();
  res.json({ products: rows.map(({ review_note, seller_account_id, ...p }) => p) });
});

router.get('/mine', authenticate, authorize(...SELLERS), (req, res) => {
  res.json({ products: db.prepare(`${SELECT} WHERE p.seller_account_id = ? ORDER BY p.id DESC`).all(req.user.id) });
});

router.get('/review', authenticate, authorize(...MANAGERS), (_req, res) => {
  res.json({ products: db.prepare(`${SELECT} WHERE p.status = 'pending' ORDER BY p.id`).all() });
});

router.post('/', authenticate, authorize(...SELLERS), (req, res) => {
  const d = read(req); if (d.error) return res.status(400).json({ error: d.error });
  if (db.prepare("SELECT COUNT(*) c FROM products WHERE seller_account_id = ? AND status = 'pending'").get(req.user.id).c >= 10) return res.status(400).json({ error: 'You already have 10 products waiting for review. Wait for them to be checked first.' });
  const r = db.prepare('INSERT INTO products (seller_account_id, title, description, price_ghs, image, contact) VALUES (?, ?, ?, ?, ?, ?)').run(req.user.id, d.title, d.description, d.price_ghs, d.image, d.contact);
  audit({ actorAccountId: req.user.id, action: 'product.submitted', entityType: 'product', entityId: r.lastInsertRowid, req });
  res.status(201).json({ id: Number(r.lastInsertRowid) });
});

function own(req, res) {
  const p = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!p || Number(p.seller_account_id) !== Number(req.user.id)) { res.status(404).json({ error: 'Product not found' }); return null; }
  return p;
}

// Editing sends the listing back for review, so approved content cannot be swapped afterwards.
router.put('/:id', authenticate, authorize(...SELLERS), (req, res) => {
  const p = own(req, res); if (!p) return;
  const d = read(req); if (d.error) return res.status(400).json({ error: d.error });
  db.prepare("UPDATE products SET title=?, description=?, price_ghs=?, image=?, contact=?, status='pending', review_note=NULL, updated_at=CURRENT_TIMESTAMP WHERE id=?").run(d.title, d.description, d.price_ghs, d.image, d.contact, p.id);
  audit({ actorAccountId: req.user.id, action: 'product.edited', entityType: 'product', entityId: p.id, req });
  res.json({ success: true });
});

router.post('/:id/sold', authenticate, authorize(...SELLERS), (req, res) => {
  const p = own(req, res); if (!p) return;
  if (p.status !== 'approved') return res.status(400).json({ error: 'Only live products can be marked as sold' });
  db.prepare("UPDATE products SET status='sold', updated_at=CURRENT_TIMESTAMP WHERE id=?").run(p.id);
  res.json({ success: true });
});

router.delete('/:id', authenticate, (req, res) => {
  const p = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Product not found' });
  const mine = Number(p.seller_account_id) === Number(req.user.id);
  if (!mine && !MANAGERS.includes(req.user.role)) return res.status(404).json({ error: 'Product not found' });
  db.prepare('DELETE FROM products WHERE id = ?').run(p.id);
  audit({ actorAccountId: req.user.id, action: 'product.removed', entityType: 'product', entityId: p.id, req });
  res.json({ success: true });
});

router.post('/:id/review', authenticate, authorize(...MANAGERS), (req, res) => {
  const p = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'Product not found' });
  const decision = req.body?.decision, note = cleanText(req.body?.note, 300);
  if (!['approved', 'rejected'].includes(decision)) return res.status(400).json({ error: 'Choose approve or decline' });
  if (decision === 'rejected' && !note) return res.status(400).json({ error: 'Tell the seller why it was declined' });
  db.prepare('UPDATE products SET status=?, review_note=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(decision, note || null, p.id);
  audit({ actorAccountId: req.user.id, action: `product.${decision}`, entityType: 'product', entityId: p.id, newValues: { note }, req });
  res.json({ success: true });
});

export default router;
