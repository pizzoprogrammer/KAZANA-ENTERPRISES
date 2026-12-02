import { createContext, useEffect, useState } from 'react';

export const Ctx = createContext(null);
export const WA = '254700000000'; // change to your WhatsApp number
export const CATS = ['Mattresses', 'Duvets', 'Nets', 'Pillows', 'Bedsheets', 'Blankets', 'Carpets', 'Accessories', 'Bundles'];
export const K = (n) => 'KES ' + Number(n).toLocaleString('en-KE');
export const wa = (t) => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;
// Same rounding as the server, so the price shown is the price charged
export const pr = (p, s) => Math.round((p.sizes[s] * (1 - (p.hot ? p.off : 0) / 100)) / 10) * 10;
export const from = (p) => Math.min(...Object.keys(p.sizes).map((s) => pr(p, s)));
export const was = (p) => Math.min(...Object.values(p.sizes));
export const ld = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
export const sv = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

export function useHash() {
  const get = () => location.hash.slice(1);
  const [h, setH] = useState(get);
  useEffect(() => {
    const f = () => setH(get());
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  return h;
}

const ART = {
  Mattresses: `<rect x="28" y="84" width="144" height="30" rx="8" fill="#fffd"/><rect x="28" y="70" width="144" height="18" rx="8" fill="#fff9"/><path d="M50 79h100" stroke="#0002"/><rect x="38" y="114" width="10" height="12" fill="#0003"/><rect x="152" y="114" width="10" height="12" fill="#0003"/>`,
  Duvets: `<rect x="35" y="35" width="130" height="90" rx="14" fill="#fffd"/><path d="M35 65h130M35 95h130M78 35v90M122 35v90" stroke="#0002" fill="none"/>`,
  Nets: `<path d="M100 20L40 125h120z" fill="#fff8" stroke="#fffd"/><path d="M100 20v105M70 72l-8 53M130 72l8 53" stroke="#0002"/>`,
  Pillows: `<rect x="40" y="55" width="120" height="60" rx="26" fill="#fffd"/><path d="M62 85h76" stroke="#0002"/>`,
  Bedsheets: `<rect x="35" y="35" width="130" height="90" rx="6" fill="#fffd"/><path d="M60 35v90M85 35v90M110 35v90M135 35v90" stroke="#0001" stroke-width="8"/>`,
  Blankets: `<rect x="35" y="35" width="130" height="90" rx="6" fill="#fffd"/><path d="M60 35v90M110 35v90M35 60h130M35 100h130" stroke="#0002" stroke-width="6"/>`,
  Carpets: `<rect x="30" y="45" width="140" height="70" rx="4" fill="#fffd"/><rect x="42" y="55" width="116" height="50" fill="none" stroke="#0003" stroke-dasharray="4 3"/><circle cx="100" cy="80" r="14" fill="#0002"/>`,
  Accessories: `<circle cx="100" cy="80" r="38" fill="#fffd"/><path d="M82 80h36M100 62v36" stroke="#0003" stroke-width="3"/>`,
};
ART.Bundles = ART.Mattresses + `<rect x="48" y="40" width="104" height="32" rx="12" fill="#fffd"/><path d="M82 40v32M118 40v32" stroke="#0002"/>`;

// Shows the product photo when one exists (p.img), otherwise a placeholder illustration
export function Art({ p, i = 0 }) {
  if (p.img) return <img src={p.img} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />;
  return (
    <svg viewBox="0 0 200 160" preserveAspectRatio="xMidYMid slice" role="img" aria-label={p.name || 'Bedding'}>
      <rect width="200" height="160" fill={p.col} />
      {i > 0 && <circle cx={i * 80} cy="26" r={34 + i * 12} fill="#fff3" />}
      <g dangerouslySetInnerHTML={{ __html: ART[p.cat] || ART.Accessories }} />
    </svg>
  );
}
