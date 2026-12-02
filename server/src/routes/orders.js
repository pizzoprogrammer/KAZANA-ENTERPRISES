import { Router } from 'express';
import { z } from 'zod';
import { q, tx } from '../db.js';
import { ZONES, deliveryFee, unitPrice } from '../config.js';
import { HttpError, normPhone } from '../util.js';
import { stkPush } from '../mpesa.js';

export const toOrder = (o) => ({
  id: o.id, no: o.order_no, date: o.created_at, name: o.customer_name, phone: o.phone, email: o.email,
  zone: o.zone, addr: o.address, pay: o.payment_method, payStatus: o.payment_status, receipt: o.mpesa_receipt,
  sub: o.subtotal, fee: o.delivery_fee, total: o.total, status: o.status, items: o.items,
});

export const ORDERS_SQL = `SELECT o.*, COALESCE(json_agg(json_build_object('n', i.product_name, 's', i.size, 'q', i.qty, 'u', i.unit_price)) FILTER (WHERE i.id IS NOT NULL), '[]'::json) AS items
  FROM orders o LEFT JOIN order_items i ON i.order_id = o.id`;

const OrderIn = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().max(20),
  email: z.string().email().max(120).optional().or(z.literal('')),
  zone: z.enum(Object.keys(ZONES)),
  addr: z.string().trim().min(3).max(300),
  pay: z.enum(['mpesa', 'cod']),
  alert: z.enum(['WhatsApp', 'Email', '']).optional(),
  items: z.array(z.object({ id: z.number().int(), s: z.string().max(20), q: z.number().int().min(1).max(20) })).min(1).max(30),
});

async function startPayment(order) {
  try {
    const checkoutId = await stkPush({ phone: order.phone, amount: order.total, ref: order.order_no });
    await q('UPDATE orders SET mpesa_checkout_id = $1 WHERE id = $2', [checkoutId, order.id]);
    return { method: 'mpesa', started: true, message: `Check ${order.phone} for the M-PESA prompt and enter your PIN.` };
  } catch (e) {
    console.error('STK push failed:', e.message);
    return { method: 'mpesa', started: false, message: 'We could not send the M-PESA prompt. Retry payment or contact us on WhatsApp.' };
  }
}

const r = Router();

r.post('/', async (req, res) => {
  const d = OrderIn.parse(req.body);
  const phone = normPhone(d.phone);
  if (!phone) throw new HttpError(400, 'Enter a valid Kenyan phone number');

  // Prices always come from the database, never from the browser
  const ids = [...new Set(d.items.map((i) => i.id))];
  const { rows } = await q(
    `SELECT p.id, p.name, p.hot, p.discount_pct, s.size, s.price
     FROM products p JOIN product_sizes s ON s.product_id = p.id WHERE p.active AND p.id = ANY($1)`, [ids]);
  const catalog = new Map(rows.map((x) => [`${x.id}|${x.size}`, x]));
  const lines = d.items.map((i) => {
    const x = catalog.get(`${i.id}|${i.s}`);
    if (!x) throw new HttpError(400, `Item no longer available (product ${i.id}, size ${i.s})`);
    return { product_id: x.id, name: x.name, size: x.size, qty: i.q, unit: unitPrice(x.price, x.hot, x.discount_pct) };
  });
  const subtotal = lines.reduce((a, l) => a + l.unit * l.qty, 0);
  const fee = deliveryFee(d.zone, subtotal);

  const order = await tx(async (c) => {
    const no = 'KZ-' + (await c.query(`SELECT nextval('order_no_seq') AS n`)).rows[0].n;
    const o = (await c.query(
      `INSERT INTO orders (order_no, customer_name, phone, email, zone, address, payment_method, subtotal, delivery_fee, total)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [no, d.name, phone, d.email || null, d.zone, d.addr, d.pay, subtotal, fee, subtotal + fee])).rows[0];
    for (const l of lines)
      await c.query(
        `INSERT INTO order_items (order_id, product_id, product_name, size, qty, unit_price) VALUES ($1,$2,$3,$4,$5,$6)`,
        [o.id, l.product_id, l.name, l.size, l.qty, l.unit]);
    if (d.alert) await c.query(`INSERT INTO alert_subscribers (name, contact, channel) VALUES ($1,$2,$3)`, [d.name, d.alert === 'Email' && d.email ? d.email : phone, d.alert]);
    return o;
  });

  const payment = d.pay === 'mpesa'
    ? await startPayment(order)
    : { method: 'cod', started: false, message: 'Pay our rider in cash when your order arrives.' };
  res.status(201).json({ orderNo: order.order_no, subtotal, fee, total: order.total, payment });
});

// Customer retries a failed/expired STK prompt
r.post('/:no/retry-payment', async (req, res) => {
  const phone = normPhone(req.body?.phone || '');
  const o = (await q(`SELECT * FROM orders WHERE order_no = $1`, [req.params.no])).rows[0];
  if (!o || o.phone !== phone) throw new HttpError(404, 'Order not found');
  if (o.payment_method !== 'mpesa' || o.payment_status === 'paid') throw new HttpError(400, 'Nothing to pay for this order');
  res.json(await startPayment(o));
});

// Tracking needs order number + phone, so strangers can't browse orders
r.get('/track', async (req, res) => {
  const phone = normPhone(String(req.query.phone || ''));
  const o = (await q(`${ORDERS_SQL} WHERE o.order_no = $1 AND o.phone = $2 GROUP BY o.id`, [String(req.query.no || '').toUpperCase(), phone])).rows[0];
  if (!o) throw new HttpError(404, 'No order found with those details');
  const x = toOrder(o);
  res.json({ no: x.no, status: x.status, payStatus: x.payStatus, total: x.total, items: x.items });
});

export default r;
