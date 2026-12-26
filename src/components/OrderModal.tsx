import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowUpDown,
  Bike,
  Car,
  Crosshair,
  Loader2,
  MapPin,
  X,
} from 'lucide-react';
import {
  buildWhatsAppOrderText,
  calculatePrice,
  FAVORITE_LOCATIONS,
  formatRupiah,
  generateOrderId,
  isOnSiteService,
  isRideService,
  isShoppingService,
  SHOP_CHIPS,
} from '../lib/constants';
import {
  calculateRoadDistanceKm,
  getSuggestionSubtitle,
  getSuggestionTitle,
  searchLocations,
} from '../lib/geo';
import type { Coords, GeoSuggestion, OrderRecord, ServiceId } from '../types';
import { MapPicker } from './MapPicker';

interface OrderModalProps {
  open: boolean;
  initialService: ServiceId;
  user: User | null;
  defaultName: string;
  defaultPhone: string;
  onClose: () => void;
  onSubmitOrder: (
    order: Omit<OrderRecord, 'createdAtMs' | 'source'>,
    waText: string,
    saveToCloud: boolean
  ) => Promise<void>;
  onSignInGoogle: () => Promise<User | null>;
  onToast: (msg: string) => void;
}

export function OrderModal({
  open,
  initialService,
  user,
  defaultName,
  defaultPhone,
  onClose,
  onSubmitOrder,
  onSignInGoogle,
  onToast,
}: OrderModalProps) {
  const [serviceName, setServiceName] = useState<ServiceId>(initialService);
  const [nama, setNama] = useState(defaultName);
  const [tiktok, setTiktok] = useState('');
  const [telp, setTelp] = useState(defaultPhone);
  const [alamat, setAlamat] = useState('');
  const [tujuan, setTujuan] = useState('');
  const [jarak, setJarak] = useState('');
  const [jarakHint, setJarakHint] = useState('');
  const [waktu, setWaktu] = useState('');
  const [tanggal, setTanggal] = useState('');
  const [notes, setNotes] = useState('');

  // Extra fields for on-site services
  const [kendalaMotor, setKendalaMotor] = useState('');
  const [sejakKapan, setSejakKapan] = useState('');
  const [tipeMotor, setTipeMotor] = useState('');
  const [spekRemap, setSpekRemap] = useState('');
  const [keluhanAC, setKeluhanAC] = useState('');
  const [sejakKapanAC, setSejakKapanAC] = useState('');

  // GPS & Map picker
  const [jemputCoords, setJemputCoords] = useState<Coords>({ lat: null, lng: null });
  const [tujuanCoords, setTujuanCoords] = useState<Coords>({ lat: null, lng: null });
  const [activeMapMode, setActiveMapMode] = useState<'jemput' | 'tujuan' | null>(null);
  const [lastFocused, setLastFocused] = useState<'jemput' | 'tujuan'>('jemput');

  // Autocomplete suggestions
  const [jemputSuggs, setJemputSuggs] = useState<GeoSuggestion[]>([]);
  const [tujuanSuggs, setTujuanSuggs] = useState<GeoSuggestion[]>([]);
  const [isSearchingJemput, setIsSearchingJemput] = useState(false);
  const [isSearchingTujuan, setIsSearchingTujuan] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCalculatingDist, setIsCalculatingDist] = useState(false);

  const jemputTimerRef = useRef<number | null>(null);
  const tujuanTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (open) {
      setServiceName(initialService);
      if (defaultName && !nama) setNama(defaultName);
      if (defaultPhone && !telp) setTelp(defaultPhone);
      setActiveMapMode(null);
      setJemputSuggs([]);
      setTujuanSuggs([]);
    }
  }, [open, initialService, defaultName, defaultPhone]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  const isRide = isRideService(serviceName);
  const isShop = isShoppingService(serviceName);
  const isOnSite = isOnSiteService(serviceName);
  const parsedJarak = Math.max(0, parseFloat(jarak) || 0);
  const priceRaw = calculatePrice(serviceName, parsedJarak);
  const estLabel = isOnSite
    ? 'Menyesuaikan Admin'
    : parsedJarak > 0
    ? formatRupiah(priceRaw)
    : '—';

  const triggerAutoDistance = async (a: Coords, b: Coords, silent = true) => {
    if (a.lat === null || a.lng === null || b.lat === null || b.lng === null) {
      if (!silent) {
        onToast('Pilih titik jemput dan tujuan dari saran atau tandai di peta terlebih dahulu.');
      }
      return;
    }
    setIsCalculatingDist(true);
    setJarakHint('Menghitung jarak jalan...');
    const result = await calculateRoadDistanceKm(a.lat, a.lng, b.lat, b.lng);
    setIsCalculatingDist(false);
    setJarak(String(result.km));
    setJarakHint(
      result.isEstimated
        ? `Perkiraan ± ${result.km} km (boleh kamu sesuaikan)`
        : `Jarak otomatis ± ${result.km} km lewat jalan (boleh kamu ubah)`
    );
    if (!silent) {
      onToast(`Jarak terhitung ± ${result.km} km`);
    }
  };

  const handleAlamatChange = (val: string) => {
    setAlamat(val);
    if (jemputTimerRef.current) window.clearTimeout(jemputTimerRef.current);
    if (val.trim().length < 2) {
      setJemputSuggs([]);
      return;
    }
    jemputTimerRef.current = window.setTimeout(async () => {
      setIsSearchingJemput(true);
      const res = await searchLocations(val);
      setJemputSuggs(res);
      setIsSearchingJemput(false);
    }, 380);
  };

  const handleTujuanChange = (val: string) => {
    setTujuan(val);
    if (tujuanTimerRef.current) window.clearTimeout(tujuanTimerRef.current);
    if (val.trim().length < 2) {
      setTujuanSuggs([]);
      return;
    }
    tujuanTimerRef.current = window.setTimeout(async () => {
      setIsSearchingTujuan(true);
      const res = await searchLocations(val);
      setTujuanSuggs(res);
      setIsSearchingTujuan(false);
    }, 380);
  };

  const handlePickSuggestion = (mode: 'jemput' | 'tujuan', item: GeoSuggestion) => {
    const title = getSuggestionTitle(item);
    const sub = getSuggestionSubtitle(item);
    const label = sub ? `${title}, ${sub.split(',')[0]}` : title;
    const coords = { lat: parseFloat(item.lat), lng: parseFloat(item.lon) };

    if (mode === 'jemput') {
      setAlamat(label);
      setJemputCoords(coords);
      setJemputSuggs([]);
      if (tujuanCoords.lat !== null) triggerAutoDistance(coords, tujuanCoords, true);
    } else {
      setTujuan(label);
      setTujuanCoords(coords);
      setTujuanSuggs([]);
      if (jemputCoords.lat !== null) triggerAutoDistance(jemputCoords, coords, true);
    }
  };

  const handleSwapLocations = () => {
    const prevAlamat = alamat;
    const prevTujuan = tujuan;
    const prevJ = jemputCoords;
    const prevT = tujuanCoords;
    setAlamat(prevTujuan);
    setTujuan(prevAlamat);
    setJemputCoords(prevT);
    setTujuanCoords(prevJ);
    setJemputSuggs([]);
    setTujuanSuggs([]);
    onToast('Lokasi jemput & tujuan ditukar');
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      onToast('Perangkat ini tidak mendukung GPS.');
      return;
    }
    onToast('Mengambil lokasi saat ini...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setJemputCoords(coords);
        if (!alamat.trim()) {
          setAlamat('Lokasi saya saat ini');
        }
        onToast('Titik GPS jemput tersimpan');
        if (tujuanCoords.lat !== null) {
          triggerAutoDistance(coords, tujuanCoords, true);
        }
      },
      () => {
        onToast('Izin lokasi ditolak. Kamu bisa tandai titik di peta.');
      }
    );
  };

  const handleMapConfirm = (lat: number, lng: number) => {
    const coords = { lat, lng };
    if (activeMapMode === 'jemput') {
      setJemputCoords(coords);
      if (!alamat.trim()) setAlamat(`Titik peta (${lat.toFixed(5)}, ${lng.toFixed(5)})`);
      if (tujuanCoords.lat !== null) triggerAutoDistance(coords, tujuanCoords, true);
    } else if (activeMapMode === 'tujuan') {
      setTujuanCoords(coords);
      if (!tujuan.trim()) setTujuan(`Titik peta (${lat.toFixed(5)}, ${lng.toFixed(5)})`);
      if (jemputCoords.lat !== null) triggerAutoDistance(jemputCoords, coords, true);
    }
    setActiveMapMode(null);
    onToast('Titik lokasi tersimpan');
  };

  const handleSubmit = async (syncWithCloud: boolean) => {
    const cleanName = nama.trim().slice(0, 80);
    const cleanPhone = telp.trim().slice(0, 24);
    const cleanAlamat = alamat.trim().slice(0, 300);
    const cleanTujuan = isOnSite ? '-' : tujuan.trim().slice(0, 300);

    if (!cleanName || cleanPhone.length < 8 || !cleanAlamat) {
      onToast('Lengkapi nama, nomor WhatsApp yang valid, dan lokasi jemput ya.');
      return;
    }
    if (!isOnSite && !cleanTujuan) {
      onToast('Isi tujuan pengantaran terlebih dahulu ya.');
      return;
    }

    let finalNotes = notes.trim();
    if (serviceName.includes('Servis Motor')) {
      finalNotes = `KENDALA: ${kendalaMotor.trim() || '-'}\nSEJAK: ${sejakKapan.trim() || '-'}\nCatatan: ${finalNotes || '-'}`;
    } else if (serviceName.includes('Remap') || serviceName.includes('Scan')) {
      finalNotes = `MOTOR: ${tipeMotor.trim() || '-'}\nREQ SPEK: ${spekRemap.trim() || '-'}\nCatatan: ${finalNotes || '-'}`;
    } else if (serviceName.includes('Servis AC')) {
      finalNotes = `KELUHAN AC: ${keluhanAC.trim() || '-'}\nSEJAK/TIPE: ${sejakKapanAC.trim() || '-'}\nCatatan: ${finalNotes || '-'}`;
    }
    finalNotes = finalNotes.slice(0, 1000);

    const pickupTime = [tanggal, waktu].filter(Boolean).join(' · ') || 'Segera';
    let mapsLink = 'Manual / Tidak Pin GPS';
    if (jemputCoords.lat !== null && jemputCoords.lng !== null) {
      mapsLink = `Titik 1 (Beli/Jemput): https://www.google.com/maps/search/?api=1&query=${jemputCoords.lat},${jemputCoords.lng}`;
      if (tujuanCoords.lat !== null && tujuanCoords.lng !== null) {
        mapsLink += `\nTitik 2 (Antar): https://www.google.com/maps/search/?api=1&query=${tujuanCoords.lat},${tujuanCoords.lng}`;
      }
    }
    mapsLink = mapsLink.slice(0, 500);

    const orderId = generateOrderId();
    const adminFee = priceRaw > 0 ? Math.round(priceRaw * 0.15) : 0;
    const driverPayout = priceRaw > 0 ? Math.round(priceRaw * 0.85) : 0;
    const estimatedPrice = priceRaw > 0 ? formatRupiah(priceRaw) : 'Menyesuaikan Admin';

    let activeUser = user;
    if (syncWithCloud && !activeUser) {
      activeUser = await onSignInGoogle();
      if (!activeUser) {
        onToast('Login dibatalkan. Kamu tetap bisa kirim pesanan lewat WhatsApp.');
        return;
      }
    }

    const orderPayload: Omit<OrderRecord, 'createdAtMs' | 'source'> = {
      orderId,
      ownerUid: activeUser?.uid || 'local',
      customerName: cleanName,
      phone: cleanPhone,
      sosmed: tiktok.trim().slice(0, 60),
      serviceName,
      pickupAddress: cleanAlamat,
      destination: cleanTujuan || '-',
      pickupTime: pickupTime.slice(0, 80),
      distanceKm: parsedJarak,
      mapsLink,
      notes: finalNotes,
      estimatedPrice,
      priceRaw,
      adminFee,
      driverPayout,
      status: 'MENUNGGU DRIVER',
      stage: 'WAIT',
      driverUid: '',
      driverName: '-',
      completedAt: '',
    };

    const waText = buildWhatsAppOrderText(orderPayload);

    setIsSubmitting(true);
    try {
      await onSubmitOrder(orderPayload, waText, Boolean(syncWithCloud && activeUser));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-modal-title"
    >
      <div className="w-full sm:max-w-xl bg-white dark:bg-[#1e293b] rounded-t-3xl sm:rounded-3xl max-h-[92dvh] flex flex-col shadow-2xl overflow-hidden animate-fade-in">
        {/* Grab handle on mobile */}
        <div className="sm:hidden w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600 mx-auto mt-2.5 shrink-0" />

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h2 id="order-modal-title" className="text-base sm:text-lg font-extrabold text-[#013880] dark:text-[#EAA32A] truncate">
            {serviceName}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup form"
            className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto px-5 py-4 space-y-4 flex-1">
          {/* Step 1 */}
          <div className="bg-[#f8fafc] dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-700 rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-2.5 text-sm font-extrabold text-[#013880] dark:text-[#EAA32A]">
              <span className="w-6 h-6 rounded-full bg-[#013880] dark:bg-[#EAA32A] text-white dark:text-[#0f172a] text-xs flex items-center justify-center shrink-0">
                1
              </span>
              Data kamu
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                Nama lengkap
              </label>
              <input
                type="text"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Contoh: Keisya"
                maxLength={80}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#013880]/40"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  IG / TikTok <span className="font-normal text-slate-400">(opsional)</span>
                </label>
                <input
                  type="text"
                  value={tiktok}
                  onChange={(e) => setTiktok(e.target.value)}
                  placeholder="@username"
                  maxLength={60}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#013880]/40"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Nomor WhatsApp
                </label>
                <input
                  type="tel"
                  value={telp}
                  onChange={(e) => setTelp(e.target.value)}
                  placeholder="08123..."
                  maxLength={24}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#013880]/40"
                />
              </div>
            </div>
          </div>

          {/* Step 2 */}
          <div className="bg-[#f8fafc] dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-700 rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-2.5 text-sm font-extrabold text-[#013880] dark:text-[#EAA32A]">
              <span className="w-6 h-6 rounded-full bg-[#013880] dark:bg-[#EAA32A] text-white dark:text-[#0f172a] text-xs flex items-center justify-center shrink-0">
                2
              </span>
              {isRide
                ? 'Rute perjalanan'
                : isShop
                ? 'Pesanan & lokasi'
                : 'Lokasi & detail'}
            </div>

            {/* Vehicle toggle for rides */}
            {isRide && (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setServiceName('Ojek Motor')}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                    serviceName === 'Ojek Motor'
                      ? 'border-[#013880] bg-[#eaf1fa] dark:border-[#EAA32A] dark:bg-[#1e293b]'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1e293b]'
                  }`}
                >
                  <Bike className="w-5 h-5 text-[#013880] dark:text-[#EAA32A] shrink-0" />
                  <div>
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                      Motor
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Cepat &amp; hemat
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setServiceName('Anjem Mobil')}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                    serviceName === 'Anjem Mobil'
                      ? 'border-[#013880] bg-[#eaf1fa] dark:border-[#EAA32A] dark:bg-[#1e293b]'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1e293b]'
                  }`}
                >
                  <Car className="w-5 h-5 text-[#013880] dark:text-[#EAA32A] shrink-0" />
                  <div>
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                      Mobil
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Nyaman, 1-4 orang
                    </div>
                  </div>
                </button>
              </div>
            )}

            {/* Favorite location chips for rides */}
            {isRide && (
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {FAVORITE_LOCATIONS.map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => {
                      if (lastFocused === 'tujuan') {
                        handleTujuanChange(loc);
                      } else {
                        handleAlamatChange(loc);
                      }
                    }}
                    className="flex-none px-3 py-1.5 rounded-lg bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#013880] dark:hover:border-[#EAA32A] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {loc}
                  </button>
                ))}
              </div>
            )}

            {/* Quick shop chips for food/jastip */}
            {isShop && (
              <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {SHOP_CHIPS.map((shop) => (
                  <button
                    key={shop.name}
                    type="button"
                    onClick={() => setAlamat(`${shop.name} (${shop.info})`)}
                    className="flex-none px-3 py-1.5 rounded-lg bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#013880] dark:hover:border-[#EAA32A] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {shop.short}
                  </button>
                ))}
              </div>
            )}

            {/* Pickup field */}
            <div className="relative">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                {isShop
                  ? 'Beli di mana? (resto / toko / mall)'
                  : isOnSite
                  ? 'Lokasi (kosan / rumah)'
                  : 'Titik Jemput'}
              </label>
              <textarea
                rows={2}
                value={alamat}
                onFocus={() => setLastFocused('jemput')}
                onChange={(e) => handleAlamatChange(e.target.value)}
                placeholder={
                  isShop
                    ? 'Ketik resto / toko, misal: Gacoan Suhat'
                    : isOnSite
                    ? 'Ketik alamat, misal: Jl. Soekarno-Hatta / Dinoyo'
                    : 'Ketik nama tempat, misal: Gerbang UB'
                }
                maxLength={300}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#013880]/40"
              />
              {isSearchingJemput && (
                <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" /> Mencari lokasi...
                </div>
              )}
              {jemputSuggs.length > 0 && (
                <ul className="mt-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1e293b] shadow-lg divide-y divide-slate-100 dark:divide-slate-800 max-h-44 overflow-y-auto z-20 relative">
                  {jemputSuggs.map((item) => (
                    <li key={item.place_id}>
                      <button
                        type="button"
                        onClick={() => handlePickSuggestion('jemput', item)}
                        className="w-full text-left px-3 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {getSuggestionTitle(item)}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {getSuggestionSubtitle(item)}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex flex-wrap gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setActiveMapMode('jemput')}
                  className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    jemputCoords.lat !== null
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                      : 'bg-white dark:bg-[#1e293b] border-slate-200 dark:border-slate-700 text-[#013880] dark:text-[#EAA32A]'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  {jemputCoords.lat !== null ? 'Titik tersimpan' : 'Tandai di peta'}
                </button>
                <button
                  type="button"
                  onClick={handleUseMyLocation}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg text-xs font-bold bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 text-[#013880] dark:text-[#EAA32A] cursor-pointer"
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  Lokasi saya
                </button>
              </div>
            </div>

            {/* Dynamic On-Site Service Fields */}
            {serviceName.includes('Servis Motor') && (
              <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-xl p-3 space-y-2.5">
                <div>
                  <label className="block text-xs font-bold text-amber-900 dark:text-amber-200 mb-1">
                    Kendala Motor
                  </label>
                  <input
                    type="text"
                    value={kendalaMotor}
                    onChange={(e) => setKendalaMotor(e.target.value)}
                    placeholder="Misal: Brebet, mati total, rem blong, ganti oli"
                    className="w-full min-h-[42px] px-3 rounded-lg bg-white dark:bg-[#1e293b] border border-amber-200 dark:border-amber-800 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-amber-900 dark:text-amber-200 mb-1">
                    Sejak Kapan Terjadi?
                  </label>
                  <input
                    type="text"
                    value={sejakKapan}
                    onChange={(e) => setSejakKapan(e.target.value)}
                    placeholder="Misal: Tadi pagi / 3 hari lalu"
                    className="w-full min-h-[42px] px-3 rounded-lg bg-white dark:bg-[#1e293b] border border-amber-200 dark:border-amber-800 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            )}

            {(serviceName.includes('Remap') || serviceName.includes('Scan')) && (
              <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 rounded-xl p-3 space-y-2.5">
                <div>
                  <label className="block text-xs font-bold text-rose-900 dark:text-rose-200 mb-1">
                    Tipe Motor (Honda / Yamaha dll)
                  </label>
                  <input
                    type="text"
                    value={tipeMotor}
                    onChange={(e) => setTipeMotor(e.target.value)}
                    placeholder="Misal: Vario 150 2019 / CBR150R"
                    className="w-full min-h-[42px] px-3 rounded-lg bg-white dark:bg-[#1e293b] border border-rose-200 dark:border-rose-800 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-rose-900 dark:text-rose-200 mb-1">
                    Request Spek &amp; Detail
                  </label>
                  <textarea
                    rows={2}
                    value={spekRemap}
                    onChange={(e) => setSpekRemap(e.target.value)}
                    placeholder="Misal: Limit RPM 11.000, cek kode MIL, dll."
                    className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#1e293b] border border-rose-200 dark:border-rose-800 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            )}

            {serviceName.includes('Servis AC') && (
              <div className="bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/60 rounded-xl p-3 space-y-2.5">
                <div>
                  <label className="block text-xs font-bold text-sky-900 dark:text-sky-200 mb-1">
                    Keluhan AC
                  </label>
                  <input
                    type="text"
                    value={keluhanAC}
                    onChange={(e) => setKeluhanAC(e.target.value)}
                    placeholder="Misal: Kurang dingin, bocor/netes, bau, mati total"
                    className="w-full min-h-[42px] px-3 rounded-lg bg-white dark:bg-[#1e293b] border border-sky-200 dark:border-sky-800 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-sky-900 dark:text-sky-200 mb-1">
                    Sejak Kapan &amp; Tipe AC
                  </label>
                  <input
                    type="text"
                    value={sejakKapanAC}
                    onChange={(e) => setSejakKapanAC(e.target.value)}
                    placeholder="Misal: Sejak seminggu lalu, AC split 1PK"
                    className="w-full min-h-[42px] px-3 rounded-lg bg-white dark:bg-[#1e293b] border border-sky-200 dark:border-sky-800 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            )}

            {/* Swap Locations */}
            {isRide && (
              <div className="flex justify-center -my-1">
                <button
                  type="button"
                  onClick={handleSwapLocations}
                  aria-label="Tukar lokasi jemput dan tujuan"
                  className="w-9 h-9 rounded-full border-2 border-[#013880] dark:border-[#EAA32A] bg-white dark:bg-[#1e293b] text-[#013880] dark:text-[#EAA32A] flex items-center justify-center hover:bg-[#eaf1fa] dark:hover:bg-slate-800 transition-transform active:rotate-180 cursor-pointer"
                >
                  <ArrowUpDown className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Destination */}
            {!isOnSite && (
              <div className="relative">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  {isShop ? 'Diantar ke mana? (kosan / rumah)' : 'Tujuan'}
                </label>
                <input
                  type="text"
                  value={tujuan}
                  onFocus={() => setLastFocused('tujuan')}
                  onChange={(e) => handleTujuanChange(e.target.value)}
                  placeholder="Ketik nama tempat, misal: Matos / Suhat"
                  maxLength={300}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#013880]/40"
                />
                {isSearchingTujuan && (
                  <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                    <Loader2 className="w-3 h-3 animate-spin" /> Mencari lokasi...
                  </div>
                )}
                {tujuanSuggs.length > 0 && (
                  <ul className="mt-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1e293b] shadow-lg divide-y divide-slate-100 dark:divide-slate-800 max-h-44 overflow-y-auto z-20 relative">
                    {tujuanSuggs.map((item) => (
                      <li key={item.place_id}>
                        <button
                          type="button"
                          onClick={() => handlePickSuggestion('tujuan', item)}
                          className="w-full text-left px-3 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {getSuggestionTitle(item)}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {getSuggestionSubtitle(item)}
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <button
                  type="button"
                  onClick={() => setActiveMapMode('tujuan')}
                  className={`mt-2 inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    tujuanCoords.lat !== null
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                      : 'bg-white dark:bg-[#1e293b] border-slate-200 dark:border-slate-700 text-[#013880] dark:text-[#EAA32A]'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  {tujuanCoords.lat !== null ? 'Titik tersimpan' : 'Tandai di peta'}
                </button>
              </div>
            )}

            {/* Embedded Leaflet Map Picker */}
            {activeMapMode && (
              <MapPicker
                mode={activeMapMode}
                lat={activeMapMode === 'jemput' ? jemputCoords.lat : tujuanCoords.lat}
                lng={activeMapMode === 'jemput' ? jemputCoords.lng : tujuanCoords.lng}
                onConfirm={handleMapConfirm}
                onCancel={() => setActiveMapMode(null)}
              />
            )}

            {/* Distance field */}
            {!isOnSite && (
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Jarak perjalanan (km)
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    max="60"
                    value={jarak}
                    onChange={(e) => setJarak(e.target.value)}
                    placeholder="Cth: 2.5"
                    className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#013880]/40"
                  />
                  <button
                    type="button"
                    disabled={isCalculatingDist}
                    onClick={() => triggerAutoDistance(jemputCoords, tujuanCoords, false)}
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#eaf1fa] dark:bg-[#1e293b] border border-[#013880] dark:border-[#EAA32A] text-[#013880] dark:text-[#EAA32A] text-xs font-extrabold whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    {isCalculatingDist ? 'Menghitung...' : 'Hitung otomatis'}
                  </button>
                </div>
                {jarakHint && (
                  <p className="text-[11px] font-medium text-[#013880] dark:text-[#EAA32A] mt-1">
                    {jarakHint}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Step 3 */}
          <div className="bg-[#f8fafc] dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-700 rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-2.5 text-sm font-extrabold text-[#013880] dark:text-[#EAA32A]">
              <span className="w-6 h-6 rounded-full bg-[#013880] dark:bg-[#EAA32A] text-white dark:text-[#0f172a] text-xs flex items-center justify-center shrink-0">
                3
              </span>
              Jadwal &amp; catatan
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Jam jemput
                </label>
                <input
                  type="time"
                  value={waktu}
                  onChange={(e) => setWaktu(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Tanggal
                </label>
                <input
                  type="date"
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                {isShop ? 'Pesanan kamu (menu / barang)' : 'Catatan untuk driver'}
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  isShop
                    ? 'Misal: es teh 2, ayam geprek level 3'
                    : 'Misal: tolong bawa 2 helm'
                }
                maxLength={600}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-[#1e293b] shrink-0 space-y-2.5">
          <div className="flex items-baseline justify-between bg-[#eaf1fa] dark:bg-[#0f172a] rounded-xl px-4 py-2.5">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Perkiraan tarif
            </span>
            <span className="text-lg font-extrabold text-[#013880] dark:text-[#EAA32A] tabular-nums">
              {estLabel}
            </span>
          </div>

          {user ? (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSubmit(true)}
              className="w-full min-h-[46px] rounded-xl bg-[#013880] hover:bg-[#00214d] text-white text-sm font-extrabold transition-colors cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSubmitting ? 'Menyimpan pesanan...' : 'Pesan Sekarang'}
            </button>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleSubmit(true)}
                className="min-h-[44px] px-4 rounded-xl bg-[#013880] hover:bg-[#00214d] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
              >
                Masuk Google &amp; Pesan
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => handleSubmit(false)}
                className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
              >
                Lanjut WhatsApp saja
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
