import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { ExternalLink, Loader2, LocateFixed, Navigation, X } from 'lucide-react';
import { DEFAULT_LAT, DEFAULT_LNG } from '../lib/constants';
import { fetchRoadRoute, type LatLngPoint, type RoadRouteResult } from '../lib/geo';
import type { OrderRecord } from '../types';

interface OrderRouteModalProps {
  open: boolean;
  order: OrderRecord | null;
  onClose: () => void;
}

const createPinIcon = (color: string, label: string) =>
  L.divIcon({
    className: '',
    html: `<div style="display:flex;flex-direction:column;align-items:center;">
      <span style="background:${color};color:#fff;font-size:10px;font-weight:800;padding:2px 6px;border-radius:6px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.25);margin-bottom:2px;">${label}</span>
      <svg width="30" height="38" viewBox="0 0 64 64" style="filter: drop-shadow(0 3px 6px rgba(0,0,0,0.35));">
        <path d="M32 2C20.954 2 12 10.954 12 22C12 36.5 32 62 32 62C32 62 52 36.5 52 22C52 10.954 43.046 2 32 2Z" fill="${color}"/>
        <circle cx="32" cy="22" r="9" fill="#ffffff"/>
      </svg>
    </div>`,
    iconSize: [60, 56],
    iconAnchor: [30, 54],
  });

function parseCoordFromLine(line: string): LatLngPoint | null {
  const queryMatch = line.match(/query=(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/i);
  if (queryMatch) {
    return { lat: Number(queryMatch[1]), lng: Number(queryMatch[2]) };
  }
  const plainMatch = line.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
  if (plainMatch) {
    return { lat: Number(plainMatch[1]), lng: Number(plainMatch[2]) };
  }
  return null;
}

function parseOrderCoords(order: OrderRecord): {
  pickup: LatLngPoint | null;
  destination: LatLngPoint | null;
} {
  const raw = (order.mapsLink || '').trim();
  if (!raw || raw.toLowerCase().startsWith('manual')) {
    return { pickup: null, destination: null };
  }

  let pickup: LatLngPoint | null = null;
  let destination: LatLngPoint | null = null;
  const lines = raw.split(/\r?\n/).filter(Boolean);

  for (const line of lines) {
    const pt = parseCoordFromLine(line);
    if (!pt) continue;
    const lower = line.toLowerCase();
    if (lower.includes('titik 2') || lower.includes('antar') || lower.includes('tujuan')) {
      destination = pt;
    } else if (
      lower.includes('titik 1') ||
      lower.includes('jemput') ||
      lower.includes('beli')
    ) {
      pickup = pt;
    } else if (!pickup) {
      pickup = pt;
    } else if (!destination) {
      destination = pt;
    }
  }

  return { pickup, destination };
}

export function OrderRouteModal({ open, order, onClose }: OrderRouteModalProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [partnerCoords, setPartnerCoords] = useState<LatLngPoint | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeInfo, setRouteInfo] = useState<RoadRouteResult | null>(null);

  const isLegToDestination = order?.stage === 'DALAM PERJALANAN';
  const parsed = useMemo(
    () => (order ? parseOrderCoords(order) : { pickup: null, destination: null }),
    [order]
  );

  // Reset info rute saat order/tahap berubah
  useEffect(() => {
    setRouteInfo(null);
  }, [order?.orderId, order?.stage]);

  // Ambil GPS partner saat modal dibuka di Leg 1 (Menuju Jemput)
  useEffect(() => {
    if (!open || !order || isLegToDestination) return;
    if (!navigator.geolocation) return;

    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPartnerCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGpsLoading(false);
      },
      () => {
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 10000 }
    );
  }, [open, order, isLegToDestination]);

  // Inisialisasi Leaflet map
  useEffect(() => {
    if (!open || !order || !containerRef.current) return;

    const initCenter = parsed.pickup || parsed.destination || { lat: DEFAULT_LAT, lng: DEFAULT_LNG };
    const map = L.map(containerRef.current, { zoomControl: true }).setView(
      [initCenter.lat, initCenter.lng],
      14
    );

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    const timer = window.setTimeout(() => map.invalidateSize(), 180);

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [open, order?.orderId, parsed.pickup, parsed.destination]);

  // Gambar marker + polyline rute sesuai tahap
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!open || !order || !map || !group) return;

    let cancelled = false;
    group.clearLayers();
    setRouteInfo(null);

    const fromPoint = isLegToDestination
      ? parsed.pickup
      : partnerCoords || parsed.pickup;
    const toPoint = isLegToDestination
      ? parsed.destination
      : parsed.pickup;

    const draw = async () => {
      if (parsed.pickup) {
        L.marker([parsed.pickup.lat, parsed.pickup.lng], {
          icon: createPinIcon('#013880', 'Jemput'),
        }).addTo(group);
      }
      if (parsed.destination) {
        L.marker([parsed.destination.lat, parsed.destination.lng], {
          icon: createPinIcon('#EAA32A', 'Tujuan'),
        }).addTo(group);
      }
      if (!isLegToDestination && partnerCoords) {
        L.marker([partnerCoords.lat, partnerCoords.lng], {
          icon: createPinIcon('#10b981', 'Kamu'),
        }).addTo(group);
      }

      if (
        fromPoint &&
        toPoint &&
        (fromPoint.lat !== toPoint.lat || fromPoint.lng !== toPoint.lng)
      ) {
        setRouteLoading(true);
        const res = await fetchRoadRoute(fromPoint, toPoint);
        if (cancelled) return;
        setRouteLoading(false);
        setRouteInfo(res);

        const polyline = L.polyline(res.coords, {
          color: isLegToDestination ? '#EAA32A' : '#013880',
          weight: 5,
          opacity: 0.9,
          dashArray: res.isEstimated ? '8 8' : undefined,
        }).addTo(group);

        map.fitBounds(polyline.getBounds(), { padding: [44, 44], maxZoom: 17 });
      } else {
        const single = toPoint || fromPoint;
        if (single) {
          map.setView([single.lat, single.lng], 16);
        }
      }
    };

    void draw();
    return () => {
      cancelled = true;
    };
  }, [open, order, isLegToDestination, partnerCoords, parsed.pickup, parsed.destination]);

  if (!open || !order) return null;

  const originPoint = isLegToDestination ? parsed.pickup : partnerCoords;
  const targetPoint = isLegToDestination ? parsed.destination : parsed.pickup;
  const fallbackQuery = isLegToDestination
    ? order.destination && order.destination !== '-'
      ? order.destination
      : order.pickupAddress
    : order.pickupAddress;

  const gmapsDirUrl = targetPoint
    ? `https://www.google.com/maps/dir/?api=1&destination=${targetPoint.lat},${targetPoint.lng}` +
      (originPoint
        ? `&origin=${originPoint.lat},${originPoint.lng}&travelmode=driving`
        : '&travelmode=driving')
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fallbackQuery)}`;

  return (
    <div
      className="fixed inset-0 z-[85] bg-slate-950/65 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 bg-[#013880] text-white flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-[#EAA32A]">
              <Navigation className="w-3.5 h-3.5" />
              {isLegToDestination ? 'Leg 2 · Menuju Tujuan' : 'Leg 1 · Menuju Jemput'}
            </div>
            <div className="text-sm font-bold truncate">
              {isLegToDestination ? order.destination : order.pickupAddress}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup peta rute"
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative">
          <div ref={containerRef} className="w-full h-72 sm:h-80" />
          {(routeLoading || gpsLoading) && (
            <div className="absolute top-3 left-3 z-[400] px-2.5 py-1 rounded-lg bg-white/95 dark:bg-slate-900/95 shadow text-[11px] font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
              <Loader2 className="w-3 h-3 animate-spin" />
              {gpsLoading ? 'Mencari GPS kamu...' : 'Menghitung rute...'}
            </div>
          )}
        </div>

        <div className="p-4 space-y-2.5 bg-white dark:bg-[#0f172a]">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
              <LocateFixed className="w-3.5 h-3.5 text-emerald-600" />
              {routeInfo
                ? `± ${routeInfo.km} km · ${routeInfo.minutes} mnt${
                    routeInfo.isEstimated ? ' (perkiraan)' : ''
                  }`
                : targetPoint
                ? 'Titik koordinat siap'
                : 'Belum ada pin GPS, gunakan GMaps'}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              #{order.orderId}
            </span>
          </div>

          <a
            href={gmapsDirUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[42px] rounded-xl bg-[#013880] hover:bg-[#00214d] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Buka Navigasi Google Maps
          </a>
        </div>
      </div>
    </div>
  );
}