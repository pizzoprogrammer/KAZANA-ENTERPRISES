import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { ZodError } from 'zod';
import { q } from './db.js';
import { requireAdmin } from './auth.js';
import productsRouter from './routes/products.js';
import ordersRouter from './routes/orders.js';
import mpesaRouter from './routes/mpesa.js';
import publicRouter from './routes/public.js';
import adminRouter, { authRouter } from './routes/admin.js';

if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set (copy .env.example to .env)');

const app = express();
app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: (process.env.CLIENT_ORIGIN || '').split(',').map((s) => s.trim()).filter(Boolean) }));
app.use(express.json({ limit: '50kb' }));

const limit = (max, windowMs = 15 * 60 * 1000) => rateLimit({ windowMs, max, standardHeaders: true, legacyHeaders: false });
app.use('/api', limit(300));

app.get('/api/health', async (_req, res) => {
  await q('SELECT 1');
  res.json({ ok: true });
});
app.use('/api/products', productsRouter);
app.use('/api/orders', limit(30, 60 * 60 * 1000), ordersRouter);
app.use('/api/mpesa', mpesaRouter);
app.use('/api', limit(30, 60 * 60 * 1000), publicRouter);
app.use('/api/auth', limit(10), authRouter);
app.use('/api/admin', requireAdmin, adminRouter);

app.use((_req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, _req, res, _next) => {
  if (err instanceof ZodError)
    return res.status(400).json({ error: 'Invalid data', issues: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) });
  if (err.status) return res.status(err.status).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});

const port = process.env.PORT || 4000;
app.listen(port, () => console.log(`Kazana API running on http://localhost:${port}`));
