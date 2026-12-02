const BASE = import.meta.env.VITE_API_URL || '/api';
let token = sessionStorage.getItem('kz_t') || '';

export const getToken = () => token;
export const setToken = (t) => {
  token = t;
  t ? sessionStorage.setItem('kz_t', t) : sessionStorage.removeItem('kz_t');
};

export async function api(path, { method = 'GET', body, auth } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(auth && token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const first = data.issues?.[0];
    const err = new Error(first ? `${first.path}: ${first.message}` : data.error || 'Request failed');
    err.status = res.status;
    throw err;
  }
  return data;
}
