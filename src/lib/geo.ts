import type { GeoSuggestion } from '../types';

const GEO_VIEW = '112.48,-7.80,112.82,-8.12';
const geoCache: Record<string, GeoSuggestion[]> = {};

async function geoFetch(queryText: string, bounded: boolean): Promise<GeoSuggestion[]> {
  const url =
    'https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=7&accept-language=id&countrycodes=id' +
    (bounded ? `&viewbox=${GEO_VIEW}&bounded=1` : '') +
    `&q=${encodeURIComponent(queryText)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`geo ${res.status}`);
  return res.json();
}

export async function searchLocations(rawQuery: string): Promise<GeoSuggestion[]> {
  const q = rawQuery.trim();
  if (q.length < 2) return [];
  const key = q.toLowerCase();
  if (geoCache[key]) return geoCache[key];

  let results = await geoFetch(q, true).catch(() => [] as GeoSuggestion[]);
  if (results.length < 4) {
    try {
      const more = await geoFetch(`${q} Malang`, true);
      const seen = new Set(results.map((r) => r.place_id));
      more.forEach((item) => {
        if (!seen.has(item.place_id)) results.push(item);
      });
    } catch {
      // ignore fallback error
    }
  }
  if (results.length === 0) {
    results = await geoFetch(`${q} Malang`, false).catch(() => [] as GeoSuggestion[]);
  }

  const trimmed = results.slice(0, 6);
  geoCache[key] = trimmed;
  return trimmed;
}

export function getSuggestionTitle(item: GeoSuggestion): string {
  return (item.name || String(item.display_name || '').split(',')[0] || '').trim();
}

export function getSuggestionSubtitle(item: GeoSuggestion): string {
  const a = item.address || {};
  const title = getSuggestionTitle(item);
  return [a.road, a.suburb || a.neighbourhood || a.village, a.city_district || a.city || a.town]
    .filter((v): v is string => Boolean(v) && v !== title)
    .filter((v, i, arr) => arr.indexOf(v) === i)
    .slice(0, 2)
    .join(', ');
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (x: number) => (x * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export async function calculateRoadDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): Promise<{ km: number; isEstimated: boolean }> {
  const url = `https://router.project-osrm.org/route/v1/driving/${lng1},${lat1};${lng2},${lat2}?overview=false`;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error('osrm error');
    const data = await res.json();
    if (data.routes && data.routes.length > 0) {
      const km = Math.max(0.1, Math.round(data.routes[0].distance / 100) / 10);
      return { km, isEstimated: false };
    }
    throw new Error('no route');
  } catch {
    const approx = Math.max(0.1, Math.round(haversineKm(lat1, lng1, lat2, lng2) * 1.3 * 10) / 10);
    return { km: approx, isEstimated: true };
  }
}
