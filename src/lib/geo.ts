import type { GeoSuggestion } from '../types';

const GEO_VIEW = '112.48,-7.80,112.82,-8.12';
const geoCache: Record<string, GeoSuggestion[]> = {};
const reverseCache: Record<string, string> = {};

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface RoadRouteResult {
  km: number;
  minutes: number;
  coords: [number, number][];
  isEstimated: boolean;
}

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

export async function fetchRoadRoute(
  from: LatLngPoint,
  to: LatLngPoint
): Promise<RoadRouteResult> {
  const url =
    `https://router.project-osrm.org/route/v1/driving/` +
    `${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`osrm route ${res.status}`);
    const data = await res.json();
    const route = data?.routes?.[0];
    const rawCoords: unknown = route?.geometry?.coordinates;

    if (route && Array.isArray(rawCoords) && rawCoords.length > 1) {
      const coords: [number, number][] = [];
      for (const pair of rawCoords) {
        if (Array.isArray(pair) && pair.length >= 2) {
          const lng = Number(pair[0]);
          const lat = Number(pair[1]);
          if (Number.isFinite(lat) && Number.isFinite(lng)) {
            coords.push([lat, lng]);
          }
        }
      }

      if (coords.length > 1) {
        const km = Math.max(0.1, Math.round(Number(route.distance || 0) / 100) / 10);
        const minutes = Math.max(1, Math.round(Number(route.duration || 0) / 60));
        return { km, minutes, coords, isEstimated: false };
      }
    }
    throw new Error('invalid route geometry');
  } catch {
    const approxKm = Math.max(
      0.1,
      Math.round(haversineKm(from.lat, from.lng, to.lat, to.lng) * 1.3 * 10) / 10
    );
    const approxMinutes = Math.max(1, Math.round((approxKm / 28) * 60));
    return {
      km: approxKm,
      minutes: approxMinutes,
      coords: [
        [from.lat, from.lng],
        [to.lat, to.lng],
      ],
      isEstimated: true,
    };
  }
}

export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  const key = `${lat.toFixed(5)},${lng.toFixed(5)}`;
  if (reverseCache[key]) return reverseCache[key];

  const url =
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1` +
    `&accept-language=id&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`;

  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const addr = data?.address || {};
    const primary =
      data?.name ||
      addr.road ||
      addr.amenity ||
      addr.shop ||
      addr.suburb ||
      addr.village ||
      '';
    const area =
      addr.suburb ||
      addr.neighbourhood ||
      addr.village ||
      addr.city_district ||
      addr.city ||
      addr.town ||
      '';
    const formatted = [primary, area]
      .filter((v): v is string => Boolean(v))
      .filter((v, i, arr) => arr.indexOf(v) === i)
      .slice(0, 2)
      .join(', ');
    const result = formatted || (typeof data?.display_name === 'string' ? data.display_name.split(',').slice(0, 2).join(',').trim() : null);
    if (result) reverseCache[key] = result;
    return result;
  } catch {
    return null;
  }
}