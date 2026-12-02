import { Router } from 'express';
import { z } from 'zod';
import { q } from '../db.js';
import { ZONES, FREE_DELIVERY_OVER } from '../config.js';
import { normPhone, HttpError } from '../util.js';

const r = Router();

r.get('/zones', (_req, res) => res.json({ zones: ZONES, freeDeliveryOver: FREE_DELIVERY_OVER }));

r.post('/inquiries', async (req, res) => {
  const d = z.object({ name: z.string().trim().min(2).max(100), phone: z.string().max(40), msg: z.string().trim().min(3).max(1000) }).parse(req.body);
  await q('INSERT INTO inquiries (name, phone, message) VALUES ($1,$2,$3)', [d.name, d.phone, d.msg]);
  res.status(201).json({ ok: true });
});

r.post('/alerts', async (req, res) => {
  const d = z.object({ name: z.string().trim().min(2).max(100), phone: z.string().trim().min(5).max(120), channel: z.enum(['WhatsApp', 'Email']).default('WhatsApp') }).parse(req.body);
  const contact = d.channel === 'WhatsApp' ? normPhone(d.phone) : d.phone;
  if (!contact) throw new HttpError(400, 'Enter a valid phone number');
  await q('INSERT INTO alert_subscribers (name, contact, channel) VALUES ($1,$2,$3)', [d.name, contact, d.channel]);
  res.status(201).json({ ok: true });
});

export default r;
