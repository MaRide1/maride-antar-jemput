import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Check } from 'lucide-react';
import { DEFAULT_LAT, DEFAULT_LNG } from '../lib/constants';

interface MapPickerProps {
  mode: 'jemput' | 'tujuan';
  lat: number | null;
  lng: number | null;
  onConfirm: (lat: number, lng: number) => void;
  onCancel: () => void;
}

const createPinIcon = (color: string) =>
  L.divIcon({
    className: '',
    html: `<svg width="34" height="44" viewBox="0 0 64 64" style="filter: drop-shadow(0 3px 6px rgba(0,0,0,0.35));">
      <path d="M32 2C20.954 2 12 10.954 12 22C12 36.5 32 62 32 62C32 62 52 36.5 52 22C52 10.954 43.046 2 32 2Z" fill="${color}"/>
      <circle cx="32" cy="22" r="9" fill="#ffffff"/>
    </svg>`,
    iconSize: [34, 44],
    iconAnchor: [17, 42],
  });

export function MapPicker({ mode, lat, lng, onConfirm, onCancel }: MapPickerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const initLat = lat ?? DEFAULT_LAT;
    const initLng = lng ?? DEFAULT_LNG;

    const map = L.map(containerRef.current, { zoomControl: true }).setView([initLat, initLng], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([initLat, initLng], {
      draggable: true,
      icon: createPinIcon(mode === 'jemput' ? '#013880' : '#EAA32A'),
    }).addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      marker.setLatLng(e.latlng);
    });

    mapRef.current = map;
    markerRef.current = marker;

    const timer = window.setTimeout(() => map.invalidateSize(), 180);

    if (lat === null && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const nextLat = pos.coords.latitude;
          const nextLng = pos.coords.longitude;
          map.setView([nextLat, nextLng], 16);
          marker.setLatLng([nextLat, nextLng]);
        },
        () => {
          // keep default Malang campus center
        }
      );
    }

    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [mode, lat, lng]);

  const handleSave = () => {
    const pos = markerRef.current?.getLatLng();
    if (!pos) return;
    onConfirm(pos.lat, pos.lng);
  };

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f172a] my-3">
      <div className="px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300 border-b border-slate-100 dark:border-slate-800">
        <span>
          Geser pin atau ketuk peta untuk titik{' '}
          <strong className="text-[#013880] dark:text-[#EAA32A]">
            {mode === 'jemput' ? 'jemput' : 'tujuan'}
          </strong>
        </span>
        <button
          type="button"
          onClick={onCancel}
          className="text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
        >
          Tutup
        </button>
      </div>
      <div ref={containerRef} className="w-full h-60" />
      <div className="p-2.5 bg-slate-50 dark:bg-[#1e293b]">
        <button
          type="button"
          onClick={handleSave}
          className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#013880] hover:bg-[#00214d] text-white text-sm font-bold transition-colors cursor-pointer"
        >
          <Check className="w-4 h-4" />
          Simpan Titik Ini
        </button>
      </div>
    </div>
  );
}
