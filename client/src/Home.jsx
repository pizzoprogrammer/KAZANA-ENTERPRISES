import { useContext, useEffect, useState } from 'react';
import { Ctx, CATS, K, Art, from, was, wa } from './lib.jsx';
import { api } from './api.js';

export function Card({ p }) {
  const { setModal, quick, wish, toggleWish } = useContext(Ctx);
  const h = p.hot && p.off > 0;
  return (
    <article className="card">
      <div className="img" onClick={() => setModal(p.id)}>
        <Art p={p} />{h && <span className="badge">Hot Deal −{p.off}%</span>}
        <button className="heart" aria-label="Save" onClick={(e) => { e.stopPropagation(); toggleWish(p.id); }}>{wish.includes(p.id) ? '♥' : '♡'}</button>
      </div>
      <div className="cb"><small>{p.cat}</small><h3>{p.name}</h3>
        <div className="pr">From <b>{K(from(p))}</b> {h && <s>{K(was(p))}</s>}</div>
        <div className="acts"><button className="btn2 sm" onClick={() => setModal(p.id)}>Quick view</button><button className="btn sm" onClick={() => quick(p)}>Add</button></div>
      </div>
    </article>
  );
}

const RANGES = { a: [0, 2000], b: [2000, 5000], c: [5000, 15000], d: [15000, 1e9] };

export default function Home() {
  const { products, cat, setCat, q, wish, cfg, notify, setQ } = useContext(Ctx);
  const [size, setSize] = useState('');
  const [price, setPrice] = useState('');
  const [sort, setSort] = useState('');
  const [track, setTrack] = useState('');
  useEffect(() => { document.getElementById(location.hash.slice(1))?.scrollIntoView(); }, []);

  const list = products.filter((p) =>
    (cat === 'All' || (cat === 'Saved' ? wish.includes(p.id) : p.cat === cat)) && (!size || p.sizes[size]) &&
    (!q || (p.name + p.cat).toLowerCase().includes(q.toLowerCase())) && (!price || (from(p) >= RANGES[price][0] && from(p) < RANGES[price][1])));
  if (sort === 'lo') list.sort((a, b) => from(a) - from(b));
  if (sort === 'hi') list.sort((a, b) => from(b) - from(a));
  if (sort === 'hot') list.sort((a, b) => b.hot - a.hot);
  const hot = products.filter((p) => p.hot && p.off > 0);
  const max = Math.max(0, ...hot.map((p) => p.off));

  const send = (path, done) => (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    api(path, { method: 'POST', body: f }).then(() => { e.target.reset(); notify(done); }).catch((er) => notify(er.message));
  };
  const doTrack = (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    api(`/orders/track?no=${encodeURIComponent(f.no)}&phone=${encodeURIComponent(f.phone)}`)
      .then((o) => setTrack(`${o.no}: ${o.status} (payment ${o.payStatus})`)).catch((er) => setTrack(er.message));
  };

  return <>
    <section className="wrap hero" id="top">
      <div><span className="eyebrow">Nairobi’s sleep specialists</span><h1>Sleep deeper.<br />Wake up lighter.</h1>
        <p>Genuine mattresses, duvets, nets and bedroom essentials — delivered fast across Nairobi and countrywide.</p>
        <div className="cta"><a className="btn" href="#shop">Shop All Beddings</a><a className="btn2" href="#deals">View Hot Deals</a></div></div>
      <div className="heroart"><Art p={{ col: '#cfd9d0', cat: 'Bundles', name: 'Bedding' }} /></div>
    </section>

    <section className="wrap" id="shop"><h2>Shop bedding</h2><p className="sub">Filter by category, size or price.</p>
      <div className="bar">{['All', ...CATS, 'Saved'].map((c) => <button key={c} className={'chip ' + (cat === c ? 'on' : '')} onClick={() => setCat(c)}>{c === 'Saved' ? '♥ Saved' : c}</button>)}</div>
      <div className="sel">
        <select aria-label="Size" value={size} onChange={(e) => setSize(e.target.value)}><option value="">Any size</option>{['3x6', '4x6', '5x6', '6x6'].map((s) => <option key={s}>{s}</option>)}</select>
        <select aria-label="Price" value={price} onChange={(e) => setPrice(e.target.value)}><option value="">Any price</option><option value="a">Under 2,000</option><option value="b">2,000 – 5,000</option><option value="c">5,000 – 15,000</option><option value="d">Over 15,000</option></select>
        <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)}><option value="">Featured</option><option value="hot">Hot deals first</option><option value="lo">Price: low–high</option><option value="hi">Price: high–low</option></select>
      </div>
      {list.length ? <div className="grid">{list.map((p) => <Card key={p.id} p={p} />)}</div>
        : <div className="empty">No products match. <button className="lk" onClick={() => { setCat('All'); setSize(''); setPrice(''); setQ(''); }}>Clear filters</button> or <a href={wa('Hi Kazana, I’m looking for: ' + q)} target="_blank" rel="noopener">ask us on WhatsApp</a>.</div>}
    </section>

    <section className="wrap" id="deals"><div className="deals">
      <h2 style={{ color: 'var(--tx)' }}>Hot Deals{max ? ` · up to ${max}% off` : ''}</h2><p className="sub">Limited-time bundles and 6x6 mattress offers.</p>
      {hot.length ? <div className="grid">{hot.map((p) => <Card key={p.id} p={p} />)}</div> : <p className="empty">New deals coming soon.</p>}
    </div></section>

    <section className="wrap"><h2>Why choose Kazana Enterprises</h2><p className="sub">Family-run, Nairobi-based, and proud of what we sell.</p>
      <div className="trust"><div><b>Genuine quality</b><span>Inspected stock with real warranties.</span></div><div><b>Delivery everywhere</b><span>Same-day in Nairobi, countrywide by courier.</span></div><div><b>Pay your way</b><span>M-PESA or Cash on Delivery.</span></div><div><b>Free Nairobi delivery</b><span>On orders above {K(cfg.freeDeliveryOver)}.</span></div></div></section>

    <section className="wrap" id="contact"><h2>Contact &amp; order help</h2>
      <p className="sub">Not sure about size? Our <a href={wa('Hi Kazana, which mattress size do I need?')} target="_blank" rel="noopener">WhatsApp team</a> will help. Tip: 3x6 single, 4x6 &amp; 5x6 double, 6x6 king.</p>
      <div className="two">
        <form className="box fl" onSubmit={send('/inquiries', 'Thanks! We’ll reply shortly')}><b>Send an inquiry</b><input name="name" placeholder="Your name" required /><input name="phone" placeholder="Phone / WhatsApp" required /><textarea name="msg" rows="3" placeholder="How can we help?" required /><button className="btn">Send inquiry</button></form>
        <form className="box fl" onSubmit={doTrack}><b>Track your order</b><input name="no" placeholder="Order number, e.g. KZ-1001" required /><input name="phone" placeholder="Phone used for the order" required /><button className="btn2">Check status</button><div className="sub">{track}</div></form>
      </div>
    </section>
  </>;
}
