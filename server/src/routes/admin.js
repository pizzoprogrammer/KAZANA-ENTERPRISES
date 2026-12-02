import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { q } from '../db.js';
import { signToken } from '../auth.js';
import { ORDER_STATUSES } from '../config.js';
import { HttpError } from '../util.js';
import { listProducts, saveProduct, ProductIn } from './products.js';
import { ORDERS_SQL, toOrder } from './orders.js';

const DUMMY = bcrypt.hashSync('not-a-real-password', 10); // keeps login timing similar for unknown emails

export const authRouter = Router();
authRouter.post('/login', async (req, res) => {
  const d = z.object({ email: z.string().email(), password: z.string().min(1).max(200) }).parse(req.body);
  const a = (await q('SELECT * FROM admins WHERE email = $1', [d.email.toLowerCase()])).rows[0];
  const ok = await bcrypt.compare(d.password, a?.password_hash || DUMMY);
  if (!a || !ok) throw new HttpError(401, 'Wrong email or password');
  res.json({ token: signToken(a), email: a.email });
});

// Everything below requires a valid admin token (applied in index.js)
const r = Router();
const id = (req) => Number(req.params.id);

r.get('/products', async (_req, res) => res.json(await listProducts(true)));
r.post('/products', async (req, res) => res.status(201).json({ id: await saveProduct(null, ProductIn.parse(req.body)) }));
r.put('/products/:id', async (req, res) => { await saveProduct(id(req), ProductIn.parse(req.body)); res.json({ ok: true }); });
r.patch('/products/:id/hot', async (req, res) => {
  const d = z.object({ hot: z.boolean(), off: z.number().int().min(0).max(80).optional() }).parse(req.body);
  const x = await q('UPDATE products SET hot = $1, discount_pct = COALESCE($2, discount_pct) WHERE id = $3', [d.hot, d.off ?? null, id(req)]);
  if (!x.rowCount) throw new HttpError(404, 'Product not found');
  res.json({ ok: true });
});
r.delete('/products/:id', async (req, res) => {
  await q('DELETE FROM products WHERE id = $1', [id(req)]);
  res.json({ ok: true });
});

r.get('/orders', async (_req, res) =>
  res.json((await q(`${ORDERS_SQL} GROUP BY o.id ORDER BY o.created_at DESC LIMIT 300`)).rows.map(toOrder)));
r.patch('/orders/:id/status', async (req, res) => {
  const { status } = z.object({ status: z.enum(ORDER_STATUSES) }).parse(req.body);
  const x = await q(
    `UPDATE orders SET status = $1,
       payment_status = CASE WHEN $1 = 'Delivered' AND payment_method = 'cod' THEN 'paid' ELSE payment_status END
     WHERE id = $2`, [status, id(req)]);
  if (!x.rowCount) throw new HttpError(404, 'Order not found');
  res.json({ ok: true });
});

r.get('/inquiries', async (_req, res) => res.json((await q('SELECT * FROM inquiries ORDER BY created_at DESC LIMIT 300')).rows));
r.get('/alerts', async (_req, res) => res.json((await q('SELECT * FROM alert_subscribers ORDER BY created_at DESC LIMIT 1000')).rows));

r.get('/stats', async (_req, res) => {
  const s = (await q(`SELECT
    COUNT(*) FILTER (WHERE status = 'New') AS new_orders,
    COALESCE(SUM(total) FILTER (WHERE payment_status = 'paid'), 0) AS paid_total,
    COUNT(*) AS orders FROM orders`)).rows[0];
  res.json({ newOrders: +s.new_orders, orders: +s.orders, paidTotal: +s.paid_total });
});

export default r;
