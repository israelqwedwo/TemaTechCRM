import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDatabase } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import { seedDatabase } from './seed.js';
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

initDatabase();
seedDatabase();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', message: 'ContentHub CMS API' });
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

app.post('/api/upload', express.json({ limit: '10mb' }), (req, res) => {
  const { name, data } = req.body;
  if (!name || !data) {
    return res.status(400).json({ error: 'Filename and data are required' });
  }

  try {
    const base64Data = data.replace(/^data:image\/\w+;base64,/, '');
    const buffer = Buffer.from(base64Data, 'base64');
    
    const uploadsDir = path.join(__dirname, '../public/uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const filename = `${Date.now()}-${name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const filePath = path.join(uploadsDir, filename);
    
    fs.writeFileSync(filePath, buffer);
    
    const fileUrl = `/uploads/${filename}`;
    res.status(201).json({ url: fileUrl });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`CMS API running on http://localhost:${PORT}`);
});
