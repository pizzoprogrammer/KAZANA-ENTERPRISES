// Safaricom Daraja: M-PESA Express (STK push)
const base = () => (process.env.MPESA_ENV === 'production' ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke');
let cached = { value: null, exp: 0 };

async function getToken() {
  if (cached.value && Date.now() < cached.exp) return cached.value;
  const { MPESA_CONSUMER_KEY: key, MPESA_CONSUMER_SECRET: secret } = process.env;
  if (!key || !secret) throw new Error('M-PESA credentials are not configured');
  const auth = Buffer.from(`${key}:${secret}`).toString('base64');
  const r = await fetch(`${base()}/oauth/v1/generate?grant_type=client_credentials`, { headers: { Authorization: `Basic ${auth}` } });
  if (!r.ok) throw new Error(`M-PESA auth failed (${r.status})`);
  const j = await r.json();
  cached = { value: j.access_token, exp: Date.now() + (Number(j.expires_in) - 60) * 1000 };
  return cached.value;
}

export async function stkPush({ phone, amount, ref }) {
  const { MPESA_SHORTCODE: code, MPESA_PASSKEY: passkey, PUBLIC_URL, MPESA_CALLBACK_SECRET } = process.env;
  if (!code || !passkey || !PUBLIC_URL) throw new Error('M-PESA shortcode, passkey or PUBLIC_URL missing');
  // Daraja timestamp: YYYYMMDDHHmmss in East Africa Time
  const timestamp = new Date(Date.now() + 3 * 3600e3).toISOString().replace(/\D/g, '').slice(0, 14);
  const body = {
    BusinessShortCode: code,
    Password: Buffer.from(code + passkey + timestamp).toString('base64'),
    Timestamp: timestamp,
    TransactionType: process.env.MPESA_TXN_TYPE || 'CustomerPayBillOnline',
    Amount: amount,
    PartyA: phone,
    PartyB: code,
    PhoneNumber: phone,
    CallBackURL: `${PUBLIC_URL}/api/mpesa/callback/${MPESA_CALLBACK_SECRET}`,
    AccountReference: ref,
    TransactionDesc: `Kazana ${ref}`,
  };
  const r = await fetch(`${base()}/mpesa/stkpush/v1/processrequest`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await getToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.ResponseCode !== '0') throw new Error(j.errorMessage || j.ResponseDescription || 'STK push failed');
  return j.CheckoutRequestID;
}
