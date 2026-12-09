// Public, read-only club timetable feed. Timetable fields only (no members/private data).
// Source of truth: public.public_timetable() in Supabase, edited via the coaches console.
const SB = 'https://tzrkpkyftrylsxuvwbps.supabase.co';
const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InR6cmtwa3lmdHJ5bHN4dXZ3YnBzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU2Mzc4NTUsImV4cCI6MjExMTIxMzg1NX0.UwmV7cpJWsjp9e81ADmNqYyRmdMIuTrjY3jzI8Hum6M';
const ALLOW = ['https://fkbc.club', 'https://www.fkbc.club', 'https://fkbc-landing.vercel.app'];

module.exports = async function handler(req, res) {
  const origin = req.headers.origin;
  if (origin && ALLOW.includes(origin)) res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Access-Control-Max-Age', '86400');
  if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.statusCode = 405; return res.end(); }
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  try {
    const r = await fetch(SB + '/rest/v1/rpc/public_timetable', {
      method: 'POST',
      headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: '{}'
    });
    if (!r.ok) throw new Error('upstream ' + r.status);
    const data = await r.json();
    res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=300');
    res.statusCode = 200;
    res.end(JSON.stringify(data));
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    res.statusCode = 503;
    res.end(JSON.stringify({ error: 'timetable unavailable' }));
  }
};
