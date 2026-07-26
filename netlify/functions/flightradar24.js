const REGION = {
  lat: Number(process.env.FR24_LAT || 20),
  lon: Number(process.env.FR24_LON || 78),
  radius: Number(process.env.FR24_RADIUS || 250),
};

function normalizeAircraft(a) {
  return {
    callsign: a.callsign || a.flight || a.ident || "",
    aircraft: a.model?.text || a.aircraft || a.type || a.squawk || "",
    origin: a.origin?.code || a.origin || a.dep || "",
    destination: a.destination?.code || a.destination || a.arr || "",
    altitude: a.alt || a.altitude || "",
    speed: a.gs || a.speed || "",
    heading: a.track || a.heading || "",
    lat: a.lat,
    lon: a.lon,
    registration: a.reg || a.registration || "",
    airline: a.airline?.text || a.airline || "",
    updateTime: a.timestamp || a.time || null,
  };
}

async function fetchJSON(url, headers = {}) {
  const r = await fetch(url, { headers, cache: "no-store" });
  const data = await r.json().catch(() => null);
  if (!r.ok) throw new Error(data?.error || `Request failed ${r.status}`);
  return data;
}

exports.handler = async () => {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Content-Type": "application/json",
    "Cache-Control": "no-store, max-age=0",
  };

  try {
    const lat = REGION.lat;
    const lon = REGION.lon;
    const radius = REGION.radius;

    const candidates = [
      `https://api.flightradar24.com/common/v1/flight/list.json?lat=${lat}&lon=${lon}&radius=${radius}&limit=200`,
      `https://www.flightradar24.com/v1/search/web/find?query=${lat},${lon},${radius}`,
    ];

    let raw = null;
    let source = null;
    let lastError = null;
    for (const url of candidates) {
      try {
        raw = await fetchJSON(url, { "User-Agent": "Mozilla/5.0" });
        source = url;
        break;
      } catch (e) {
        lastError = e;
      }
    }

    if (!raw) {
      return {
        statusCode: 502,
        headers,
        body: JSON.stringify({ error: lastError?.message || "FlightRadar24 upstream unavailable", aircraft: [], meta: { updatedAt: new Date().toISOString(), region: REGION, source: null } }),
      };
    }

    const items = [];
    const pushFrom = (arr) => {
      if (!Array.isArray(arr)) return;
      for (const a of arr) items.push(normalizeAircraft(a));
    };

    if (Array.isArray(raw.aircraft)) pushFrom(raw.aircraft);
    else if (Array.isArray(raw.result)) pushFrom(raw.result);
    else if (Array.isArray(raw?.data?.aircraft)) pushFrom(raw.data.aircraft);
    else if (Array.isArray(raw?.rows)) pushFrom(raw.rows);
    else if (Array.isArray(raw?.results)) pushFrom(raw.results);

    const uniq = [];
    const seen = new Set();
    for (const a of items) {
      const key = `${a.callsign}|${a.registration}|${a.lat}|${a.lon}`;
      if (seen.has(key)) continue;
      seen.add(key);
      uniq.push(a);
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        aircraft: uniq,
        meta: {
          updatedAt: new Date().toISOString(),
          region: REGION,
          source,
          count: uniq.length,
        },
      }),
    };
  } catch (e) {
    return {
      statusCode: 502,
      headers,
      body: JSON.stringify({ error: e.message, aircraft: [], meta: { updatedAt: new Date().toISOString(), region: REGION } }),
    };
  }
};
