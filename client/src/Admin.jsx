import { useContext, useEffect, useState } from 'react';
import { Ctx, CATS, K, from } from './lib.jsx';
import { api, getToken, setToken } from './api.js';

const STATUSES = ['New', 'Confirmed', 'Dispatched', 'Delivered', 'Cancelled'];

export default function Admin() {
  const { notify, reload } = useContext(Ctx);
  const [authed, setAuthed] = useState(!!getToken());
  const [tab, setTab] = useState('products');
  const [rows, setRows] = useState([]);
  const [ed, setEd] = useState(null);

  const logout = () => { setToken(''); setAuthed(false); };
  const fail = (e) => (e.status === 401 ? logout() : notify(e.message));
  const load = () => api('/admin/' + tab, { auth: 1 }).then(setRows).catch(fail);
  useEffect(() => { if (authed) { setRows([]); load(); } }, [authed, tab]);

  const login = (e) => {
    e.preventDefault();
    api('/auth/login', { method: 'POST', body: Object.fromEntries(new FormData(e.target)) })
      .then((r) => { setToken(r.token); setAuthed(true); }).catch((er) => notify(er.message));
  };
  const act = (p, msg) => p.then(() => { notify(msg); load(); reload(); }).catch(fail);

  const save = (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.target));
    const sizes = Object.fromEntries(f.sizes.split(',').map((x) => x.split(':').map((y) => y.trim())).filter(([k, v]) => k && +v > 0).map(([k, v]) => [k, +v]));
    if (!Object.keys(sizes).length) return notify('Enter sizes like 3x6:8500, 4x6:11000');
    const body = { name: f.name, cat: f.cat, d: f.d, col: ed.col || '#d6dccf', hot: f.hot === 'on', off: +f.off || 0, spec: [f.s0, f.s1, f.s2], sizes };
    api(ed.id ? '/admin/products/' + ed.id : '/admin/products', { method: ed.id ? 'PUT' : 'POST', body, auth: 1 })
      .then(() => { setEd(null); notify('Product saved'); load(); reload(); }).catch(fail);
  };

  if (!authed) return (
    <section className="wrap" style={{ maxWidth: 380 }}><h2>Staff login</h2>
      <form className="box fl" onSubmit={login}><input name="email" type="email" placeholder="Email" required /><input name="password" type="password" placeholder="Password" required /><button className="btn">Sign in</button></form></section>
  );

  const Tab = ({ k, children }) => <button className={'chip ' + (tab === k ? 'on' : '')} onClick={() => { setTab(k); setEd(null); }}>{children}</button>;
  return (
    <section className="wrap"><h2>Admin dashboard</h2>
      <div className="bar tabs"><Tab k="products">Products</Tab><Tab k="orders">Orders</Tab><Tab k="inquiries">Inquiries</Tab><Tab k="alerts">Alerts</Tab><button className="chip" onClick={logout}>Log out</button></div>

      {tab === 'products' && <>
        {ed ? (
          <form className="box fl" key={ed.id || 'new'} onSubmit={save} style={{ marginBottom: 16 }}><b>{ed.id ? 'Edit' : 'Add'} product</b>
            <input name="name" defaultValue={ed.name} placeholder="Name" required />
            <select name="cat" defaultValue={ed.cat}>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
            <label>Sizes &amp; base prices (KES)</label>
            <input name="sizes" defaultValue={Object.entries(ed.sizes).map(([k, v]) => k + ':' + v).join(', ')} placeholder="3x6:8500, 4x6:11000" required />
            <textarea name="d" rows="2" defaultValue={ed.d} placeholder="Description" />
            <input name="s0" defaultValue={ed.spec[0]} placeholder="Material" /><input name="s1" defaultValue={ed.spec[1]} placeholder="Thickness / density" /><input name="s2" defaultValue={ed.spec[2]} placeholder="Warranty" />
            <label><input type="checkbox" name="hot" style={{ width: 'auto' }} defaultChecked={ed.hot} /> Hot Deal</label>
            <input name="off" type="number" min="0" max="80" defaultValue={ed.off} placeholder="Discount %" />
            <div className="cta"><button className="btn">Save</button><button type="button" className="btn2" onClick={() => setEd(null)}>Cancel</button></div>
          </form>
        ) : <button className="btn sm" style={{ marginBottom: 12 }} onClick={() => setEd({ name: '', cat: 'Mattresses', d: '', sizes: {}, spec: ['', '', ''], hot: false, off: 0 })}>+ Add product</button>}
        <div className="tw"><table><thead><tr><th>Product</th><th>From</th><th>Hot</th><th /></tr></thead><tbody>
          {rows.map((p) => <tr key={p.id}><td>{p.name}<br /><small>{p.cat}</small></td><td>{K(from(p))}</td>
            <td><button className={'chip ' + (p.hot ? 'on' : '')} onClick={() => act(api(`/admin/products/${p.id}/hot`, { method: 'PATCH', auth: 1, body: { hot: !p.hot, ...(!p.hot && !p.off ? { off: 10 } : {}) } }), 'Updated')}>{p.hot ? `On · ${p.off}%` : 'Off'}</button></td>
            <td><button className="lk" onClick={() => setEd(p)}>Edit</button> <button className="lk" onClick={() => confirm('Delete this product?') && act(api('/admin/products/' + p.id, { method: 'DELETE', auth: 1 }), 'Deleted')}>Delete</button></td></tr>)}
        </tbody></table></div>
      </>}

      {tab === 'orders' && (rows.length ? <div className="tw"><table><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th></tr></thead><tbody>
        {rows.map((o) => <tr key={o.id}><td>{o.no}<br /><small>{new Date(o.date).toLocaleString('en-KE')}</small></td>
          <td>{o.name}<br />{o.phone}<br /><small>{o.zone} · {o.addr}</small></td>
          <td>{o.items.map((t, i) => <div key={i}>{t.q}× {t.n} ({t.s})</div>)}</td>
          <td>{K(o.total)}<br /><small>{o.pay === 'mpesa' ? 'M-PESA' : 'COD'} · {o.payStatus}{o.receipt ? ' · ' + o.receipt : ''}</small></td>
          <td><select value={o.status} onChange={(e) => act(api(`/admin/orders/${o.id}/status`, { method: 'PATCH', auth: 1, body: { status: e.target.value } }), 'Status updated')}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></td></tr>)}
      </tbody></table></div> : <div className="empty">No orders yet.</div>)}

      {tab === 'inquiries' && (rows.length ? rows.map((x) => <div className="box" key={x.id} style={{ marginBottom: 8 }}><b>{x.name}</b> · {x.phone}<br />{x.message}</div>) : <div className="empty">No inquiries yet.</div>)}

      {tab === 'alerts' && (rows.length ? <div className="tw"><table><thead><tr><th>Name</th><th>Contact</th><th>Channel</th></tr></thead><tbody>{rows.map((x) => <tr key={x.id}><td>{x.name}</td><td>{x.contact}</td><td>{x.channel}</td></tr>)}</tbody></table></div> : <div className="empty">No subscribers yet.</div>)}
    </section>
  );
}
