import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const port = process.env.PORT || 8787;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
app.use(express.json());

const epoch = value => {
  if (typeof value === 'number') return value > 1e12 ? Math.round(value / 1000) : Math.round(value);
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? Math.round(parsed / 1000) : null;
};
const point = p => {
  const dt = epoch(p.time ?? p.timestamp ?? p.datetime ?? p.date ?? p.t);
  const height = Number(p.height ?? p.value ?? p.waterLevel ?? p.level);
  return dt !== null && Number.isFinite(height) ? { dt, height } : null;
};
const extreme = p => {
  const dt = epoch(p.time ?? p.timestamp ?? p.datetime ?? p.date ?? p.t);
  const raw = String(p.type ?? p.event ?? p.kind ?? '').toLowerCase();
  const type = raw.includes('high') || raw === 'h' ? 'high' : raw.includes('low') || raw === 'l' ? 'low' : null;
  const height = Number(p.height ?? p.value ?? p.waterLevel ?? p.level);
  return dt !== null && type ? { dt, type, ...(Number.isFinite(height) ? { height } : {}) } : null;
};

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'Dive Guru API', tideProvider: 'Open Waters (free, no key)' }));
app.get('/api/tides', async (req, res) => {
  const lat = Number(req.query.lat), lon = Number(req.query.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return res.status(400).json({ error: 'Valid lat and lon are required.' });
  const now = new Date(), end = new Date(now.getTime() + 48 * 60 * 60 * 1000);
  const params = new URLSearchParams({ latitude: String(lat), longitude: String(lon), start: now.toISOString(), end: end.toISOString(), units: 'meters' });
  const headers = { 'User-Agent': 'DiveGuru/1.0 (global marine conditions dashboard)' };
  try {
    const base = 'https://api.openwaters.io/tides';
    const [tr, er] = await Promise.all([fetch(`${base}/timeline?${params}`, { headers }), fetch(`${base}/extremes?${params}`, { headers })]);
    if (!tr.ok && !er.ok) return res.status(502).json({ configured: false, message: `Open Waters tide service unavailable (${tr.status}).` });
    const td = tr.ok ? await tr.json() : {}, ed = er.ok ? await er.json() : {};
    const timeline = td.timeline ?? td.predictions ?? td.data ?? [], events = ed.extremes ?? ed.events ?? ed.predictions ?? [];
    const heights = Array.isArray(timeline) ? timeline.map(point).filter(Boolean) : [];
    const extremes = Array.isArray(events) ? events.map(extreme).filter(Boolean) : [];
    if (!heights.length && !extremes.length) return res.json({ configured: false, message: 'No tide prediction available for this location.' });
    res.set('Cache-Control', 'public, max-age=300, s-maxage=900');
    res.json({ configured: true, source: 'Open Waters · Slackwater tide predictions', station: td.station?.name ?? ed.station?.name ?? null, distance_km: td.distance ?? ed.distance ?? null, datum: td.datum ?? ed.datum ?? null, attribution: td.station?.attribution ?? ed.station?.attribution ?? 'Open Waters tide predictions · not for navigation', heights, extremes });
  } catch (error) { res.status(502).json({ configured: false, message: `Unable to retrieve tide predictions: ${error.message}` }); }
});

const dist = path.resolve(__dirname, '../dist');
app.use(express.static(dist));
app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
app.listen(port, () => console.log(`Dive Guru API listening on http://localhost:${port}`));
