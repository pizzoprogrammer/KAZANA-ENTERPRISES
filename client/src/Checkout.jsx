import { useContext, useState } from 'react';
import { Ctx, K, wa } from './lib.jsx';
import { api } from './api.js';

export default function Checkout() {
  const { lines, sub, cfg, setCart, notify } = useContext(Ctx);
  const [zone, setZone] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const fee = !zone ? 0 : sub >= cfg.freeDeliveryOver && !zone.startsWith('Countrywide') ? 0 : cfg.zones[zone];

  if (done) {
    const { order, phone } = done;
    const pay = order.payment;
    const retry = () => api(`/orders/${order.orderNo}/retry-payment`, { method: 'POST', body: { phone } })
      .then((r) => { setDone({ ...done, order: { ...order, payment: r } }); notify(r.message); }).catch((e) => notify(e.message));
    return (
      <section className="wrap" style={{ maxWidth: 560, textAlign: 'center' }}>
        <h2>Thank you!</h2><p className="sub">Order <b>{order.orderNo}</b> received. Total {K(order.total)}.</p>
        <div className="box" style={{ textAlign: 'left' }}>{pay.message}
          {pay.method === 'mpesa' && <><br /><br /><button className="btn2 sm" onClick={retry}>{pay.started ? 'Didn’t get the prompt? Send again' : 'Retry M-PESA payment'}</button></>}</div><br />
        <a className="btn wa" target="_blank" rel="noopener" href={wa('Hi Kazana, I placed order ' + order.orderNo + '.')}>Confirm on WhatsApp</a>{' '}
        <a className="btn2" href="#top">Keep shopping</a>
      </section>
    );
  }
  if (!lines.length) return <section className="wrap"><div className="empty">Your cart is empty.<br /><br /><a className="btn" href="#shop">Shop beddings</a></div></section>;

  const submit = (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    setBusy(true);
    api('/orders', { method: 'POST', body: { ...f, items: lines.map((l) => ({ id: l.id, s: l.s, q: l.q })) } })
      .then((order) => { setCart([]); setDone({ order, phone: f.phone }); scrollTo(0, 0); })
      .catch((er) => notify(er.message)).finally(() => setBusy(false));
  };

  return (
    <section className="wrap"><h2>Checkout</h2><p className="sub">One page, no account needed.</p>
      <div className="two co">
        <form className="box fl" onSubmit={submit}>
          <input name="name" placeholder="Full name" required autoComplete="name" />
          <input name="phone" type="tel" placeholder="M-PESA phone, e.g. 0712 345 678" required autoComplete="tel" />
          <input name="email" type="email" placeholder="Email (optional)" />
          <select name="zone" required value={zone} onChange={(e) => setZone(e.target.value)}><option value="">Delivery zone…</option>{Object.keys(cfg.zones).map((z) => <option key={z}>{z}</option>)}</select>
          <textarea name="addr" rows="2" placeholder="Building, street, landmark" required />
          <label>Payment</label>
          <div className="pay"><label><input type="radio" name="pay" value="mpesa" defaultChecked /> M-PESA</label><label><input type="radio" name="pay" value="cod" /> Cash on Delivery</label></div>
          <label>Get Hot Deal alerts?</label>
          <select name="alert" defaultValue=""><option value="">No thanks</option><option>WhatsApp</option><option>Email</option></select>
          <button className="btn" disabled={busy}>{busy ? 'Placing order…' : 'Place order'}</button>
        </form>
        <div className="box">
          {lines.map((l) => <div key={l.id + l.s} style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><span>{l.q}× {l.p.name} ({l.s})</span><span>{K(l.u * l.q)}</span></div>)}
          <hr style={{ border: 0, borderTop: '1px solid var(--bd)', margin: '10px 0' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Subtotal</span><span>{K(sub)}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Delivery</span><span>{zone ? (fee ? K(fee) : 'Free') : 'Select zone'}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, marginTop: 6 }}><b>Total</b><b>{K(sub + fee)}</b></div>
        </div>
      </div>
    </section>
  );
}
