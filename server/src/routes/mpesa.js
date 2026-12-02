import { Router } from 'express';
import { q } from '../db.js';

const r = Router();

// Safaricom posts the payment result here. The secret in the path stops random callers.
r.post('/callback/:secret', async (req, res) => {
  if (!process.env.MPESA_CALLBACK_SECRET || req.params.secret !== process.env.MPESA_CALLBACK_SECRET) return res.sendStatus(403);
  res.json({ ResultCode: 0, ResultDesc: 'Accepted' }); // answer fast, then do the work
  try {
    const cb = req.body?.Body?.stkCallback;
    if (!cb?.CheckoutRequestID) return;
    const order = (await q('SELECT * FROM orders WHERE mpesa_checkout_id = $1', [cb.CheckoutRequestID])).rows[0];
    if (!order) return;
    if (cb.ResultCode !== 0) {
      await q(`UPDATE orders SET payment_status = 'failed' WHERE id = $1 AND payment_status <> 'paid'`, [order.id]);
      return;
    }
    const meta = Object.fromEntries((cb.CallbackMetadata?.Item || []).map((i) => [i.Name, i.Value]));
    const exact = Number(meta.Amount) === order.total;
    await q(
      `UPDATE orders SET payment_status = $1, mpesa_receipt = $2,
         status = CASE WHEN $1 = 'paid' AND status = 'New' THEN 'Confirmed' ELSE status END
       WHERE id = $3`,
      [exact ? 'paid' : 'review', meta.MpesaReceiptNumber || null, order.id]); // 'review' = amount mismatch, check manually
  } catch (e) {
    console.error('M-PESA callback error:', e);
  }
});

export default r;
