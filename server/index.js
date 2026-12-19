import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import db, { initDatabase } from './db.js';
import { authenticate } from './middleware/auth.js';
import { apiRateLimit } from './middleware/security.js';
import { audit } from './audit.js';
import { seedDatabase } from './seed.js';
import { ensureTtiProgrammes } from './ttiProgrammes.js';
import { ensureServiceSchema } from './serviceSetup.js';
import { ensureDemoMode } from './demoSetup.js';
import authRoutes from './routes/auth.js';
import postsRoutes from './routes/posts.js';
import pagesRoutes from './routes/pages.js';
import categoriesRoutes from './routes/categories.js';
import usersRoutes from './routes/users.js';
import commentsRoutes from './routes/comments.js';
import dashboardRoutes from './routes/dashboard.js';
import admissionsRoutes from './routes/admissions.js';
import bookingsRoutes from './routes/bookings.js';
import portfoliosRoutes from './routes/portfolios.js';
import jobsRoutes from './routes/jobs.js';
import crmRoutes from './routes/crm.js';
import ticketsRoutes from './routes/tickets.js';
import paymentsRoutes from './routes/payments.js';
import auditRoutes from './routes/audit.js';
import academicRoutes from './routes/academic.js';
import servicesRoutes from './routes/services.js';
import careerRoutes from './routes/career.js';
import productsRoutes from './routes/products.js';
import studioRoutes from './routes/studio.js';
import campusRoutes from './routes/campus.js';
import { startBackgroundJobs } from './campus.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

initDatabase();
seedDatabase();
ensureTtiProgrammes();
ensureServiceSchema();
ensureDemoMode();

const app = express();
const PORT = process.env.PORT || 3001;
const isProduction = process.env.NODE_ENV === 'production';

app.disable('x-powered-by');
app.set('trust proxy', process.env.TRUST_PROXY === 'true' ? 1 : false);
app.use(helmet({
  contentSecurityPolicy: false, // SPA uses inline styles from Tailwind/Framer; enable with a tuned policy behind a proxy
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));
// In production the site and API share one origin, so without an explicit allow-list no cross-origin access is granted.
app.use(cors({ origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map((v) => v.trim()) : (isProduction ? false : true) }));
// Upload endpoint gets a larger body limit; must be registered before the global parser.
app.use('/api/upload', express.json({ limit: '8mb' }));
app.use(express.json({ limit: '2mb' }));
app.use(apiRateLimit);

// Authenticated JSON must never be cached by the browser or an intermediate proxy.
// Without this, GET /api/auth/me (and other /api responses) can be revalidated from
// the HTTP cache (304) and surface a previous, higher-privilege session after logout.
app.use('/api', (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', message: 'TTI Portal API', environment: isProduction ? 'production' : 'development' });
});

app.use('/api/auth', authRoutes);
app.use('/api/posts', postsRoutes);
app.use('/api/pages', pagesRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/comments', commentsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admissions', admissionsRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/portfolios', portfoliosRoutes);
app.use('/api/jobs', jobsRoutes);
app.use('/api/crm', crmRoutes);
app.use('/api/tickets', ticketsRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/academic', academicRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/career', careerRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/studio', studioRoutes);
app.use('/api/campus', campusRoutes);

// Kept compatible with the current frontend's base64 image uploader, but now
// authenticated, size-limited, type-restricted, uniquely named and audited.
app.post('/api/upload', authenticate, (req, res) => {
  const originalName = String(req.body?.name || '').trim();
  const declaredType = String(req.body?.type || '').toLowerCase().trim();
  const data = String(req.body?.data || '');
  const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

  if (!originalName || !data || !allowedTypes.has(declaredType)) {
    return res.status(400).json({ error: 'A filename, supported image type and image data are required' });
  }
  if (originalName.length > 180) return res.status(400).json({ error: 'Filename is too long' });

  const match = data.match(/^data:(image\/(?:jpeg|png|webp|gif));base64,(.+)$/i);
  if (!match || match[1].toLowerCase() !== declaredType) {
    return res.status(400).json({ error: 'Invalid image payload' });
  }

  try {
    const buffer = Buffer.from(match[2], 'base64');
    if (!buffer.length || buffer.length > 5 * 1024 * 1024) {
      return res.status(413).json({ error: 'Image must be smaller than 5MB' });
    }

    const magicOk =
      (declaredType === 'image/jpeg' && buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) ||
      (declaredType === 'image/png' && buffer.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) ||
      (declaredType === 'image/gif' && (buffer.subarray(0, 6).toString() === 'GIF87a' || buffer.subarray(0, 6).toString() === 'GIF89a')) ||
      (declaredType === 'image/webp' && buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP');
    if (!magicOk) return res.status(400).json({ error: 'Image content does not match its declared type' });

    const uploadsDir = path.join(__dirname, '../public/uploads');
    fs.mkdirSync(uploadsDir, { recursive: true });
    const extension = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }[declaredType];
    const storageName = `${crypto.randomUUID()}.${extension}`;
    const filePath = path.join(uploadsDir, storageName);
    fs.writeFileSync(filePath, buffer, { flag: 'wx', mode: 0o640 });

    const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
    const result = db.prepare(`
      INSERT INTO files (owner_id, original_name, storage_name, mime_type, size_bytes, sha256, visibility)
      VALUES (?, ?, ?, ?, ?, ?, 'private')
    `).run(req.user.id, originalName, storageName, declaredType, buffer.length, sha256);

    audit({ actorAccountId: req.user.id, action: 'file.uploaded', entityType: 'file', entityId: result.lastInsertRowid, newValues: { originalName, mimeType: declaredType, sizeBytes: buffer.length }, req });

    // Existing public CMS image fields expect a URL. We retain the path shape for compatibility;
    // private document storage will be introduced separately rather than exposing it accidentally.
    res.status(201).json({ url: `/uploads/${storageName}`, fileId: result.lastInsertRowid });
  } catch (err) {
    res.status(500).json({ error: 'Upload failed' });
  }
});

// Uploaded images and the built single-page app (production).
const uploadsRoot = path.join(__dirname, '../public/uploads');
fs.mkdirSync(uploadsRoot, { recursive: true });
app.use('/uploads', express.static(uploadsRoot, { maxAge: '7d', setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff') }));

app.use('/api', (_req, res) => res.status(404).json({ error: 'Endpoint not found' }));

const distDir = path.join(__dirname, '../dist');
if (fs.existsSync(path.join(distDir, 'index.html'))) {
  app.use(express.static(distDir, { index: false, maxAge: '1h' }));
  app.get(/^(?!\/api\/|\/uploads\/).*/, (_req, res) => res.sendFile(path.join(distDir, 'index.html')));
}

app.use((err, _req, res, _next) => {
  console.error(err);
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Request payload is too large' });
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  startBackgroundJobs();
  console.log(`CMS API running on http://localhost:${PORT}`);
  if (!isProduction && !process.env.JWT_SECRET) console.warn('JWT_SECRET is not set; using a development-only secret. Set JWT_SECRET before production.');
});
