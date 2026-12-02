import { useContext, useEffect, useState } from 'react';
import { Ctx, K, Art, pr, wa, ld, sv, useHash } from './lib.jsx';
import { api } from './api.js';
import Home from './Home.jsx';
import Checkout from './Checkout.jsx';
import Admin from './Admin.jsx';

function Modal() {
  const { products, modal, setModal, add, cfg } = useContext(Ctx);
  const p = products.find((x) => x.id === modal);
  const [s, setS] = useState(null);
  const [img, setImg] = useState(0);
  useEffect(() => { if (p) { setS(Object.keys(p.sizes)[0]); setImg(0); } }, [modal]);
  if (!p || !s || !p.sizes[s]) return null;
  const h = p.hot && p.off > 0;
  return (
    <div className="modal on" onClick={(e) => e.target === e.currentTarget && setModal(null)}>
      <div className="mb">
        <button className="x" aria-label="Close" onClick={() => setModal(null)}>×</button>
        <div className="pd">
          <div>
            <div className="img" style={{ cursor: 'default' }}><Art p={p} i={img} />{h && <span className="badge">Hot Deal −{p.off}%</span>}</div>
            <div className="th">{[0, 1, 2].map((i) => <button key={i} className={i === img ? 'on' : ''} aria-label={`Photo ${i + 1}`} onClick={() => setImg(i)}><Art p={p} i={i} /></button>)}</div>
          </div>
          <div className="info">
            <small>{p.cat}</small><h2>{p.name}</h2>
            <div className="big">{K(pr(p, s))} {h && <s>{K(p.sizes[s])}</s>}</div>
            <p>{p.d}</p>
            <div><label>Size</label><div className="szs">{Object.keys(p.sizes).map((k) => <button key={k} className={'sz ' + (k === s ? 'on' : '')} onClick={() => setS(k)}>{k}</button>)}</div></div>
            <dl><dt>Material</dt><dd>{p.spec[0]}</dd><dt>Thickness / density</dt><dd>{p.spec[1]}</dd><dt>Warranty</dt><dd>{p.spec[2]}</dd></dl>
            <button className="btn" onClick={() => add(p, s)}>Add to Cart · {K(pr(p, s))}</button>
            <a className="btn wa" target="_blank" rel="noopener" href={wa(`Hi Kazana, I’m interested in the ${p.name} (${s}) at ${K(pr(p, s))}. Is it available?`)}>Ask on WhatsApp</a>
            <small style={{ color: 'var(--mut)' }}>Free Nairobi delivery over {K(cfg.freeDeliveryOver)} · M-PESA or Cash on Delivery</small>
          </div>
        </div>
      </div>
    </div>
  );
}

function Drawer() {
  const { drawer, setDrawer, lines, sub, cfg, setQty } = useContext(Ctx);
  const left = cfg.freeDeliveryOver - sub;
  return (
    <aside id="drawer" className={drawer ? 'on' : ''} aria-label="Cart">
      <div className="dh"><h3>Your cart</h3><button className="chip" onClick={() => setDrawer(false)}>Close</button></div>
      <div className="dl">
        {lines.length ? <>
          <div className="sub" style={{ margin: 0 }}>{left > 0 ? <>Add <b>{K(left)}</b> more for free Nairobi delivery</> : <span className="ok">You’ve unlocked free Nairobi delivery</span>}
            <div className="prog"><i style={{ width: Math.min(100, (sub / cfg.freeDeliveryOver) * 100) + '%' }} /></div></div>
          {lines.map((l) => (
            <div className="ln" key={l.id + l.s}><div style={{ width: 64, height: 52, borderRadius: 8, overflow: 'hidden' }}><Art p={l.p} /></div>
              <div><b>{l.p.name}</b><br /><small style={{ color: 'var(--mut)' }}>Size {l.s} · {K(l.u)}</small><br />
                <span className="qty"><button aria-label="Less" onClick={() => setQty(l.id, l.s, -1)}>−</button><span style={{ padding: '0 6px' }}>{l.q}</span><button aria-label="More" onClick={() => setQty(l.id, l.s, 1)}>+</button></span>{' '}
                <button className="lk" onClick={() => setQty(l.id, l.s, -99)}>Remove</button></div></div>
          ))}
        </> : <div className="empty">Your cart is empty.<br /><br /><a className="btn2 sm" href="#shop" onClick={() => setDrawer(false)}>Browse bedding</a></div>}
      </div>
      {lines.length > 0 && <div className="df">
        <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Subtotal</span><b>{K(sub)}</b></div>
        <a className="btn" href="#checkout" onClick={() => setDrawer(false)}>Checkout</a>
        <a className="btn2 wa" target="_blank" rel="noopener" href={wa('Hi Kazana, I’d like to order:\n' + lines.map((l) => `• ${l.q}× ${l.p.name} (${l.s}) – ${K(l.u * l.q)}`).join('\n') + `\nSubtotal: ${K(sub)}`)}>Order via WhatsApp</a>
      </div>}
    </aside>
  );
}

export default function App() {
  const hash = useHash();
  const view = hash === 'checkout' ? 'checkout' : hash === 'admin' ? 'admin' : 'home';
  const [products, setProducts] = useState(null);
  const [error, setError] = useState('');
  const [cfg, setCfg] = useState({ zones: {}, freeDeliveryOver: 15000 });
  const [cart, setCart] = useState(() => ld('kz_c', []));
  const [wish, setWish] = useState(() => ld('kz_w', []));
  const [drawer, setDrawer] = useState(false);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState('');
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');

  const reload = () => api('/products').then((d) => { setProducts(d); setError(''); }).catch((e) => setError(e.message));
  useEffect(() => { reload(); api('/zones').then(setCfg).catch(() => {}); }, []);
  useEffect(() => sv('kz_c', cart), [cart]);
  useEffect(() => sv('kz_w', wish), [wish]);

  const notify = (m) => { setToast(m); clearTimeout(notify.t); notify.t = setTimeout(() => setToast(''), 2400); };
  const lines = (products ? cart.map((c) => { const p = products.find((x) => x.id === c.id); return p && p.sizes[c.s] ? { ...c, p, u: pr(p, c.s) } : null; }).filter(Boolean) : []);
  const sub = lines.reduce((a, l) => a + l.u * l.q, 0);
  const count = lines.reduce((a, l) => a + l.q, 0);
  const add = (p, s) => { setCart((c) => c.some((x) => x.id === p.id && x.s === s) ? c.map((x) => x.id === p.id && x.s === s ? { ...x, q: x.q + 1 } : x) : [...c, { id: p.id, s, q: 1 }]); setModal(null); setDrawer(true); notify('Added to cart'); };
  const quick = (p) => { const s = Object.keys(p.sizes).sort((a, b) => p.sizes[a] - p.sizes[b])[0]; setCart((c) => c.some((x) => x.id === p.id && x.s === s) ? c.map((x) => x.id === p.id && x.s === s ? { ...x, q: x.q + 1 } : x) : [...c, { id: p.id, s, q: 1 }]); notify(`Added ${p.name} (${s})`); };
  const setQty = (id, s, d) => setCart((c) => c.map((x) => x.id === id && x.s === s ? { ...x, q: x.q + d } : x).filter((x) => x.q > 0));
  const toggleWish = (id) => setWish((w) => w.includes(id) ? w.filter((x) => x !== id) : [...w, id]);
  const search = (v) => { setQ(v); if (view !== 'home') location.hash = 'shop'; };

  const ctx = { products, cfg, cart, setCart, lines, sub, wish, toggleWish, drawer, setDrawer, modal, setModal, add, quick, setQty, notify, cat, setCat, q, reload };
  const footerAlert = (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); api('/alerts', { method: 'POST', body: { name: f.name, phone: f.phone, channel: 'WhatsApp' } }).then(() => { e.target.reset(); notify('You’re on the Hot Deals list'); }).catch((er) => notify(er.message)); };

  return (
    <Ctx.Provider value={ctx}>
      <div className="ann">Hot Deals on 6x6 Mattresses &amp; Duvet Bundles — Fast Delivery Across Nairobi</div>
      <header><div className="wrap">
        <div className="hd">
          <a className="logo" href="#top">KAZANA<small>ENTERPRISES</small></a>
          <input className="q" type="search" placeholder="Search mattresses, duvets, nets…" aria-label="Search" value={q} onChange={(e) => search(e.target.value)} />
          <button className="btn sm" onClick={() => setDrawer(true)}>Cart ({count})</button>
        </div>
        <nav>
          {['Mattresses', 'Duvets', 'Nets', 'Pillows'].map((c) => <a key={c} href="#shop" onClick={() => setCat(c)}>{c}</a>)}
          <a href="#deals" style={{ color: 'var(--hot)', fontWeight: 600 }}>Hot Deals</a>
          <a href="#shop" onClick={() => setCat('All')}>All Products</a>
          <a href="#contact">Contact</a>
        </nav>
      </div></header>
      <main>
        {view === 'admin' ? <Admin />
          : error ? <section className="wrap"><div className="empty">We couldn’t load products: {error}<br /><br /><button className="btn sm" onClick={reload}>Try again</button><br /><small>Is the server running on port 4000?</small></div></section>
          : !products ? <section className="wrap"><div className="empty">Loading…</div></section>
          : view === 'checkout' ? <Checkout /> : <Home />}
      </main>
      <footer><div className="wrap two">
        <div><b>KAZANA ENTERPRISES</b><br />Nairobi, Kenya · Mon–Sat 8am–7pm<br />Mattresses · Duvets · Nets · Pillows · Bedsheets · Carpets · Blankets · Accessories<br /><a href="#admin">Staff login</a></div>
        <form className="fl" onSubmit={footerAlert}><b>Get Hot Deal alerts</b><input name="name" placeholder="Your name" required /><input name="phone" placeholder="WhatsApp number, e.g. 0712 345 678" required /><button className="btn sm">Notify me</button></form>
      </div></footer>
      <a className="wf" href={wa('Hi Kazana, I’d like some help choosing bedding.')} target="_blank" rel="noopener" aria-label="Chat on WhatsApp">WA</a>
      <div className={'ov ' + (drawer ? 'on' : '')} onClick={() => setDrawer(false)} />
      {products && <Drawer />}
      {products && modal && <Modal />}
      <div id="toast" className={toast ? 'on' : ''}>{toast}</div>
    </Ctx.Provider>
  );
}
