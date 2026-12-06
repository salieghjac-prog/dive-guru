// Cloudflare Pages Function: keyless tide predictions via Open Waters.
// Open Waters requires an identifying User-Agent; keeping this request server-side
// avoids browser restrictions and allows edge caching.
const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300, s-maxage=900', ...headers }
});

function epoch(value) {
  if (typeof value === 'number') return value > 1e12 ? Math.round(value / 1000) : Math.round(value);
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? Math.round(parsed / 1000) : null;
}
function normalizePoint(point) {
  const dt = epoch(point.time ?? point.timestamp ?? point.datetime ?? point.date ?? point.t);
  const height = Number(point.height ?? point.value ?? point.waterLevel ?? point.level);
  return dt !== null && Number.isFinite(height) ? { dt, height } : null;
}
function normalizeExtreme(point) {
  const dt = epoch(point.time ?? point.timestamp ?? point.datetime ?? point.date ?? point.t);
  const rawType = String(point.type ?? point.event ?? point.kind ?? '').toLowerCase();
  const type = rawType.includes('high') || rawType === 'h' ? 'high' : rawType.includes('low') || rawType === 'l' ? 'low' : null;
  const height = Number(point.height ?? point.value ?? point.waterLevel ?? point.level);
  return dt !== null && type ? { dt, type, ...(Number.isFinite(height) ? { height } : {}) } : null;
}

export async function onRequestGet({ request }) {
  const incoming = new URL(request.url);
  const lat = Number(incoming.searchParams.get('lat'));
  const lon = Number(incoming.searchParams.get('lon'));
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return json({ error: 'Valid lat and lon are required.' }, 400);
  }
  const now = new Date();
  const end = new Date(now.getTime() + 48 * 60 * 60 * 1000);
  const params = new URLSearchParams({ latitude: String(lat), longitude: String(lon), start: now.toISOString(), end: end.toISOString(), units: 'meters' });
  const headers = { 'User-Agent': 'DiveGuru/1.0 (global marine conditions dashboard)' };
  try {
    const base = 'https://api.openwaters.io/tides';
    const [timelineResponse, extremesResponse] = await Promise.all([
      fetch(`${base}/timeline?${params}`, { headers, cf: { cacheTtl: 900, cacheEverything: true } }),
      fetch(`${base}/extremes?${params}`, { headers, cf: { cacheTtl: 900, cacheEverything: true } })
    ]);
    if (!timelineResponse.ok && !extremesResponse.ok) {
      const detail = await timelineResponse.text().catch(() => '');
      return json({ configured: false, message: `Open Waters tide service unavailable (${timelineResponse.status}). ${detail.slice(0, 180)}` }, 502);
    }
    const timelineData = timelineResponse.ok ? await timelineResponse.json() : {};
    const extremesData = extremesResponse.ok ? await extremesResponse.json() : {};
    const timeline = timelineData.timeline ?? timelineData.predictions ?? timelineData.data ?? [];
    const extremes = extremesData.extremes ?? extremesData.events ?? extremesData.predictions ?? [];
    const heights = Array.isArray(timeline) ? timeline.map(normalizePoint).filter(Boolean) : [];
    const highLow = Array.isArray(extremes) ? extremes.map(normalizeExtreme).filter(Boolean) : [];
    if (!heights.length && !highLow.length) {
      return json({ configured: false, message: 'No supported tide station or prediction was returned for this location. Modelled sea-level tendency will be shown instead.' });
    }
    return json({
      configured: true,
      source: 'Open Waters · Slackwater tide predictions',
      station: timelineData.station?.name ?? extremesData.station?.name ?? null,
      distance_km: timelineData.distance ?? extremesData.distance ?? null,
      datum: timelineData.datum ?? extremesData.datum ?? null,
      attribution: timelineData.station?.attribution ?? extremesData.station?.attribution ?? 'Open Waters tide predictions · predictions are not for navigation',
      heights,
      extremes: highLow
    });
  } catch (error) {
    return json({ configured: false, message: `Unable to retrieve tide predictions: ${error.message}` }, 502);
  }
}
