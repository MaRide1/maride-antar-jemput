import { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowUpDown,
  Banknote,
  Bike,
  Car,
  CheckCircle2,
  Crosshair,
  Download,
  ImagePlus,
  Loader2,
  MapPin,
  QrCode,
  Trash2,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  buildWhatsAppOrderText,
  calculatePrice,
  FAVORITE_LOCATIONS,
  formatRupiah,
  generateOrderId,
  isOnSiteService,
  isRideService,
  isShoppingService,
  isTripService,
  SHOP_CHIPS,
} from '../lib/constants';
import {
  calculateRoadDistanceKm,
  getSuggestionSubtitle,
  getSuggestionTitle,
  searchLocations,
} from '../lib/geo';
import { saveOrderPaymentProof } from '../lib/paymentProof';
import { generateDynamicQris, STATIC_QRIS } from '../lib/qris';
import type { Coords, GeoSuggestion, OrderRecord, ServiceId } from '../types';
import { MapPicker } from './MapPicker';

export interface OrderPrefill {
  destination?: string;
  notes?: string;
}

type PaymentMethodOption = 'cash' | 'qris';

interface OrderModalProps {
  open: boolean;
  initialService: ServiceId;
  initialPrefill?: OrderPrefill | null;
  user: User | null;
  defaultName: string;
  defaultPhone: string;
  onClose: () => void;
  onSubmitOrder: (
    order: Omit<OrderRecord, 'createdAtMs' | 'source'>,
    waText: string,
    saveToCloud: boolean
  ) => Promise<string | null | void>;
  onSignInGoogle: () => Promise<User | null>;
  onToast: (msg: string) => void;
}

async function triggerFileShareOrDownload(
  file: File,
  fallbackUrl: string
): Promise<'shared' | 'downloaded'> {
  const nav = navigator as Navigator & {
    canShare?: (data: ShareData) => boolean;
  };
  if (typeof nav.share === 'function' && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({
        files: [file],
        title: 'QRIS MaRide',
      });
      return 'shared';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw err;
      }
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const a = document.createElement('a');
    a.href = objectUrl || fallbackUrl;
    a.download = file.name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    return 'downloaded';
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 4000);
  }
}

export function OrderModal({
  open,
  initialService,
  initialPrefill,
  user,
  defaultName,
  defaultPhone,
  onClose,
  onSubmitOrder,
  onSignInGoogle,
  onToast,
}: OrderModalProps) {
  const [serviceName, setServiceName] = useState<ServiceId>(initialService);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodOption>('qris');
  const [hasPaidQris, setHasPaidQris] = useState(false);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null);
  const [nama, setNama] = useState(defaultName);
  const [tiktok, setTiktok] = useState('');
  const [telp, setTelp] = useState(defaultPhone);
  const [alamat, setAlamat] = useState('');
  const [patokanAlamat, setPatokanAlamat] = useState('');
  const [tujuan, setTujuan] = useState('');
  const [jarak, setJarak] = useState('');
  const [jarakHint, setJarakHint] = useState('');
  const [waktu, setWaktu] = useState('');
  const [tanggal, setTanggal] = useState('');
  const [notes, setNotes] = useState('');

  // Extra fields for on-site service (Servis Motor & Service HP)
  const [kendalaMotor, setKendalaMotor] = useState('');
  const [sejakKapan, setSejakKapan] = useState('');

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
  const [isDownloadingQris, setIsDownloadingQris] = useState(false);
  const [isCalculatingDist, setIsCalculatingDist] = useState(false);

  const jemputTimerRef = useRef<number | null>(null);
  const tujuanTimerRef = useRef<number | null>(null);
  const proofInputRef = useRef<HTMLInputElement | null>(null);
  const qrisSvgWrapRef = useRef<HTMLDivElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setServiceName(initialService);
      setPaymentMethod('qris');
      setHasPaidQris(false);
      setProofFile(null);
      setProofPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      if (defaultName) setNama((prev) => prev || defaultName);
      if (defaultPhone) setTelp((prev) => prev || defaultPhone);
      if (initialPrefill?.destination) {
        setTujuan(initialPrefill.destination);
      }
      if (initialPrefill?.notes) {
        setNotes(initialPrefill.notes);
      }
      setPatokanAlamat('');
      setKendalaMotor('');
      setSejakKapan('');
      setActiveMapMode(null);
      setJemputSuggs([]);
      setTujuanSuggs([]);
    }
    wasOpenRef.current = open;
  }, [open, initialService, initialPrefill, defaultName, defaultPhone]);

  useEffect(() => {
    return () => {
      if (proofPreviewUrl) URL.revokeObjectURL(proofPreviewUrl);
    };
  }, [proofPreviewUrl]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const isRide = isRideService(serviceName);
  const isShop = isShoppingService(serviceName);
  const isTrip = isTripService(serviceName);
  const isOnSite = isOnSiteService(serviceName);
  const hidesDestination = isOnSite || isTrip;
  const parsedJarak = Math.max(0, parseFloat(jarak) || 0);
  const priceRaw = calculatePrice(serviceName, parsedJarak);
  const estLabel = isTrip
    ? 'Sesuai Paket Trip'
    : isOnSite
    ? 'Menyesuaikan Admin'
    : parsedJarak > 0
    ? formatRupiah(priceRaw)
    : '—';

  const isQrisProofReady = paymentMethod !== 'qris' || (hasPaidQris && Boolean(proofFile));

  const dynamicQrisValue = useMemo(() => {
    if (priceRaw <= 0) return '';
    if (!STATIC_QRIS || STATIC_QRIS.includes('TEMPEL_STRING_QRIS')) return '';
    try {
      return generateDynamicQris(priceRaw);
    } catch {
      return '';
    }
  }, [priceRaw]);

  if (!open) return null;

  const handleDownloadQris = async () => {
    if (isDownloadingQris) return;
    setIsDownloadingQris(true);
    try {
      const svgEl = qrisSvgWrapRef.current?.querySelector('svg');
      if (dynamicQrisValue && svgEl) {
        const serializer = new XMLSerializer();
        const svgStr = serializer.serializeToString(svgEl);
        const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
        const svgUrl = URL.createObjectURL(svgBlob);

        try {
          const img = new Image();
          await new Promise<void>((resolve, reject) => {
            img.onload = () => resolve();
            img.onerror = () => reject(new Error('Gagal merender QRIS dinamis.'));
            img.src = svgUrl;
          });

          const canvas = document.createElement('canvas');
          const size = 640;
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Canvas tidak tersedia.');

          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, size, size);
          ctx.drawImage(img, 32, 32, size - 64, size - 64);

          const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, 'image/png')
          );
          if (!blob) throw new Error('Gagal membuat file PNG QRIS.');

          const file = new File([blob], `qris-maride-${priceRaw}.png`, {
            type: 'image/png',
          });
          const mode = await triggerFileShareOrDownload(
            file,
            canvas.toDataURL('image/png')
          );
          onToast(
            mode === 'shared'
              ? 'Pilih "Simpan Gambar" untuk memasukkan QRIS ke galeri.'
              : 'QRIS dinamis diunduh (cek folder Download/Galeri).'
          );
          return;
        } finally {
          URL.revokeObjectURL(svgUrl);
        }
      }

      const response = await fetch('/qris-maride.jpg', { cache: 'no-store' });
      if (!response.ok) throw new Error('Gagal mengambil QRIS statis.');
      const blob = await response.blob();
      const file = new File([blob], 'qris-maride.jpg', {
        type: blob.type || 'image/jpeg',
      });
      const mode = await triggerFileShareOrDownload(file, '/qris-maride.jpg');
      onToast(
        mode === 'shared'
          ? 'Pilih "Simpan Gambar" untuk memasukkan QRIS ke galeri.'
          : 'QRIS statis MaRide diunduh (cek folder Download/Galeri).'
      );
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      onToast('Gagal mengunduh QRIS. Coba tekan lama gambar QRIS lalu simpan.');
    } finally {
      setIsDownloadingQris(false);
    }
  };

  const handleProofFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    if (!file) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      onToast('Format bukti transfer harus JPG, PNG, atau WebP.');
      e.target.value = '';
      return;
    }
    if (proofPreviewUrl) URL.revokeObjectURL(proofPreviewUrl);
    setProofFile(file);
    setProofPreviewUrl(URL.createObjectURL(file));
  };

  const clearProofFile = () => {
    if (proofPreviewUrl) URL.revokeObjectURL(proofPreviewUrl);
    setProofFile(null);
    setProofPreviewUrl(null);
    if (proofInputRef.current) proofInputRef.current.value = '';
  };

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

  const scheduleLocationSearch = (mode: 'jemput' | 'tujuan', val: string) => {
    const timerRef = mode === 'jemput' ? jemputTimerRef : tujuanTimerRef;
    const setSuggs = mode === 'jemput' ? setJemputSuggs : setTujuanSuggs;
    const setSearching = mode === 'jemput' ? setIsSearchingJemput : setIsSearchingTujuan;

    if (timerRef.current) window.clearTimeout(timerRef.current);
    if (val.trim().length < 2) {
      setSuggs([]);
      return;
    }
    timerRef.current = window.setTimeout(async () => {
      setSearching(true);
      const res = await searchLocations(val);
      setSuggs(res);
      setSearching(false);
    }, 320);
  };

  const handleAlamatChange = (val: string) => {
    setAlamat(val);
    scheduleLocationSearch('jemput', val);
  };

  const handleTujuanChange = (val: string) => {
    setTujuan(val);
    scheduleLocationSearch('tujuan', val);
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
    if (prevT.lat !== null && prevJ.lat !== null) {
      triggerAutoDistance(prevT, prevJ, true);
    }
    onToast('Lokasi jemput & tujuan ditukar');
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      onToast('Perangkat ini tidak mendukung GPS.');
      return;
    }
    onToast('Mengambil lokasi akurat saat ini...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setJemputCoords(coords);
        setAlamat(
          `Lokasi saya (${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)})`
        );
        setActiveMapMode('jemput');
        onToast(`Titik GPS akurat tersimpan (±${Math.round(pos.coords.accuracy)} m)`);
        if (tujuanCoords.lat !== null) {
          triggerAutoDistance(coords, tujuanCoords, true);
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          onToast('Izin lokasi ditolak. Aktifkan izin lokasi browser lalu coba lagi.');
        } else if (err.code === err.TIMEOUT) {
          onToast('Waktu habis mencari GPS. Coba tandai titik manual di peta.');
        } else {
          onToast('GPS tidak tersedia. Kamu bisa tandai titik di peta.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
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

  const handleSubmit = async (saveToCloud: boolean, requireGoogle = false) => {
    const cleanName = nama.trim().slice(0, 80);
    const cleanPhone = telp.trim().slice(0, 24);
    const cleanAlamat = alamat.trim().slice(0, 300);
    const cleanPatokan = patokanAlamat.trim().slice(0, 140);
    const cleanTujuan = isTrip
      ? (initialPrefill?.destination || tujuan || 'Open Trip').trim().slice(0, 300)
      : isOnSite
      ? '-'
      : tujuan.trim().slice(0, 300);

    if (!cleanName || cleanPhone.length < 8 || !cleanAlamat) {
      onToast('Lengkapi nama, nomor WhatsApp yang valid, dan lokasi jemput ya.');
      return;
    }
    if (!hidesDestination && !cleanTujuan) {
      onToast('Isi tujuan pengantaran terlebih dahulu ya.');
      return;
    }
    if (paymentMethod === 'qris' && (!hasPaidQris || !proofFile)) {
      onToast('Untuk pembayaran QRIS, klik "Saya sudah bayar QRIS" dan kirim bukti TF dulu.');
      return;
    }

    const noteParts: string[] = [];
    if (cleanPatokan) {
      noteParts.push(`Patokan/No. Rumah: ${cleanPatokan}`);
    }
    if (isOnSite) {
      noteParts.push(`KENDALA: ${kendalaMotor.trim() || '-'}`);
      noteParts.push(`SEJAK: ${sejakKapan.trim() || '-'}`);
    }
    noteParts.push(`Pembayaran jasa: ${paymentMethod === 'cash' ? 'Cash' : 'QRIS'}`);
    if (isShop || isTrip) {
      noteParts.push('Catatan: Tarif ini jasa saja; barang/toko/parkir terpisah di chat.');
    } else {
      noteParts.push('Catatan: Parkir (jika ada) menyesuaikan lokasi.');
    }
    if (notes.trim()) {
      noteParts.push(`Catatan: ${notes.trim()}`);
    }
    const finalNotes = noteParts.join('\n').slice(0, 1000);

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
    const estimatedPrice =
      priceRaw > 0
        ? formatRupiah(priceRaw)
        : isTrip
        ? 'Sesuai Paket Trip'
        : 'Menyesuaikan Admin';

    let activeUser = user;
    if (requireGoogle && !activeUser) {
      activeUser = await onSignInGoogle();
      if (!activeUser) {
        onToast('Login dibatalkan. Kamu masih bisa pesan sebagai tamu.');
        return;
      }
    }

    const shouldAttachProof =
      paymentMethod === 'qris' && hasPaidQris && Boolean(proofFile);
    const nowMs = Date.now();

    const orderPayload: Omit<OrderRecord, 'createdAtMs' | 'source'> = {
      orderId,
      ownerUid: activeUser?.uid || '',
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
      paymentMethod,
      qrisPaymentStatus:
        paymentMethod === 'qris'
          ? shouldAttachProof
            ? 'buyer_claimed'
            : 'unpaid'
          : undefined,
      qrisClaimedAtMs: shouldAttachProof ? nowMs : undefined,
      status: 'MENUNGGU DRIVER',
      stage: 'WAIT',
      driverUid: '',
      driverName: '-',
      completedAt: '',
    };

    const waText = buildWhatsAppOrderText(orderPayload);

    setIsSubmitting(true);
    try {
      const savedOwnerUid = await onSubmitOrder(orderPayload, waText, saveToCloud);
      const proofOwnerUid =
        typeof savedOwnerUid === 'string' && savedOwnerUid
          ? savedOwnerUid
          : activeUser?.uid || '';

      if (shouldAttachProof && proofFile && proofOwnerUid) {
        try {
          await saveOrderPaymentProof(orderId, proofOwnerUid, proofFile);
          onToast('Bukti transfer QRIS tersimpan privat (hanya untuk admin).');
        } catch (err: unknown) {
          const code =
            typeof err === 'object' && err !== null && 'code' in err
              ? String((err as { code?: unknown }).code)
              : '';
          const msg =
            err instanceof Error && err.message
              ? err.message
              : 'Gagal mengunggah bukti TF.';
          console.error('Upload bukti TF gagal:', err);
          onToast(code ? `Bukti TF gagal (${code}): ${msg}` : `Bukti TF gagal: ${msg}`);
        }
      }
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
          <h2
            id="order-modal-title"
            className="text-base sm:text-lg font-extrabold text-[#013880] dark:text-[#EAA32A] truncate"
          >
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
          {/* Announcement for Jastip / Food / Trip */}
          {(isShop || isTrip) && (
            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200/80 dark:border-amber-800/60 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-950 dark:text-amber-200 space-y-1">
              <p className="font-extrabold text-[#013880] dark:text-[#EAA32A]">
                Info Jasa Saja (Bukan Harga Barang/Makanan)
              </p>
              <p>
                Order ini untuk <strong>jasa antar/titip saja</strong>. Harga barang/makanan dibayar terpisah lewat <strong>QRIS toko / nota</strong> yang dikirim partner di room chat. Biaya parkir (jika ada) menyesuaikan lokasi.
              </p>
            </div>
          )}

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
                : isTrip
                ? 'Meeting point trip'
                : 'Lokasi & detail'}
            </div>

            {isTrip && initialPrefill?.destination && (
              <div className="rounded-xl bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800/60 px-3.5 py-2.5 text-xs text-orange-900 dark:text-orange-200">
                <span className="font-bold">Paket Trip:</span> {initialPrefill.destination}
              </div>
            )}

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
                      onToast(`Mencari saran rute untuk ${loc}...`);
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
              <>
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

                <div className="rounded-xl bg-[#eaf1fa] dark:bg-[#111c30] border border-[#013880]/20 dark:border-[#EAA32A]/30 px-3.5 py-2.5 space-y-1 text-[11px] leading-relaxed text-slate-700 dark:text-slate-200">
                  <p className="font-bold text-[#013880] dark:text-[#EAA32A]">
                    Aturan Jastip &amp; Antre
                  </p>
                  <p>
                    - <strong>Jasa antar/titip</strong> bisa Cash atau QRIS. <strong>Harga barang</strong> dibayar di room chat via QRIS toko / nota.
                  </p>
                  <p>
                    - <strong>Gratis tunggu 15 menit.</strong> Jika antre lebih lama atau ada parkir, driver konfirmasi di chat.
                  </p>
                </div>
              </>
            )}

            {/* Pickup field */}
            <div className="relative">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                {isShop
                  ? 'Beli di mana? (resto / toko / mall)'
                  : isTrip
                  ? 'Lokasi penjemputan / meeting point'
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
                    : isTrip
                    ? 'Ketik titik kumpul, misal: Gerbang UB / Stasiun'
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

            {/* Single optional landmark/house number field */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                Patokan / No. Rumah <span className="font-normal text-slate-400">(opsional)</span>
              </label>
              <input
                type="text"
                value={patokanAlamat}
                onChange={(e) => setPatokanAlamat(e.target.value)}
                placeholder="Misal: Gang 2 No. 14, pagar hitam / lantai 2"
                maxLength={140}
                className="w-full min-h-[42px] px-3.5 rounded-xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#013880]/40"
              />
            </div>

            {/* Dynamic On-Site Service Fields */}
            {isOnSite && (
              <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-xl p-3 space-y-2.5">
                <div>
                  <label className="block text-xs font-bold text-amber-900 dark:text-amber-200 mb-1">
                    {serviceName === 'Service HP' ? 'Keluhan / Kerusakan HP' : 'Kendala Motor'}
                  </label>
                  <input
                    type="text"
                    value={kendalaMotor}
                    onChange={(e) => setKendalaMotor(e.target.value)}
                    placeholder={
                      serviceName === 'Service HP'
                        ? 'Misal: LCD retak, baterai drop, mati total'
                        : 'Misal: Brebet, mati total, rem blong, ganti oli'
                    }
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
            {!hidesDestination && (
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
            {!hidesDestination && (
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
              Pembayaran jasa, jadwal &amp; catatan
            </div>

            {/* Payment method for service fee (all services) */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPaymentMethod('qris')}
                className={`flex items-center gap-2.5 p-3 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                  paymentMethod === 'qris'
                    ? 'border-[#013880] bg-[#eaf1fa] dark:border-[#EAA32A] dark:bg-[#1e293b]'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1e293b]'
                }`}
              >
                <QrCode className="w-4 h-4 text-[#013880] dark:text-[#EAA32A] shrink-0" />
                <div>
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                    QRIS Jasa
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Scan &amp; cek admin
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPaymentMethod('cash');
                  setHasPaidQris(false);
                  clearProofFile();
                }}
                className={`flex items-center gap-2.5 p-3 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                  paymentMethod === 'cash'
                    ? 'border-[#013880] bg-[#eaf1fa] dark:border-[#EAA32A] dark:bg-[#1e293b]'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1e293b]'
                }`}
              >
                <Banknote className="w-4 h-4 text-[#013880] dark:text-[#EAA32A] shrink-0" />
                <div>
                  <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                    Cash Jasa
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Bayar ke driver
                  </div>
                </div>
              </button>
            </div>

            {/* Dynamic QRIS generator + download + gated proof upload */}
            {paymentMethod === 'qris' && (
              <div className="rounded-xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                      {dynamicQrisValue ? 'QRIS Dinamis MaRide' : 'QRIS Statis MaRide'}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {priceRaw > 0
                        ? `Nominal jasa: ${formatRupiah(priceRaw)}`
                        : 'Isi jarak dulu untuk nominal otomatis (atau pakai QRIS statis)'}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isDownloadingQris}
                    onClick={() => void handleDownloadQris()}
                    className="h-8 px-3 rounded-lg bg-[#013880] hover:bg-[#00214d] text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-60"
                  >
                    {isDownloadingQris ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    {isDownloadingQris ? 'Menyiapkan...' : 'Unduh QRIS'}
                  </button>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-[#0f172a] border border-slate-200/80 dark:border-slate-800 p-3 flex flex-col items-center justify-center gap-2">
                  {dynamicQrisValue ? (
                    <div ref={qrisSvgWrapRef} className="bg-white p-3 rounded-xl shadow-sm">
                      <QRCodeSVG value={dynamicQrisValue} size={172} />
                    </div>
                  ) : (
                    <img
                      src="/qris-maride.jpg"
                      alt="QRIS MaRide"
                      className="max-h-48 w-auto rounded-lg object-contain"
                    />
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const next = !hasPaidQris;
                    setHasPaidQris(next);
                    if (!next) clearProofFile();
                  }}
                  className={`w-full min-h-[40px] px-3 rounded-xl border text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                    hasPaidQris
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-50 dark:bg-[#0f172a] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {hasPaidQris
                    ? 'Sudah bayar QRIS — siap upload bukti TF'
                    : 'Saya sudah bayar QRIS (buka upload bukti TF)'}
                </button>

                {hasPaidQris && (
                  <div className="pt-1 space-y-2 border-t border-slate-200/70 dark:border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                        Bukti Transfer QRIS{' '}
                        <span className="font-normal text-slate-400">
                          (wajib sebelum pesan)
                        </span>
                      </span>
                      {proofFile && (
                        <button
                          type="button"
                          onClick={clearProofFile}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Hapus
                        </button>
                      )}
                    </div>
                    <input
                      ref={proofInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleProofFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => proofInputRef.current?.click()}
                      className="w-full min-h-[40px] px-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#013880] dark:hover:border-[#EAA32A] flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <ImagePlus className="w-4 h-4 text-[#013880] dark:text-[#EAA32A]" />
                      {proofFile ? proofFile.name : 'Pilih foto bukti TF (JPG/PNG/WebP)'}
                    </button>
                    {proofPreviewUrl && (
                      <img
                        src={proofPreviewUrl}
                        alt="Preview bukti transfer QRIS"
                        className="w-full max-h-40 object-contain rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0f172a]"
                      />
                    )}
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Disimpan terpisah dari room chat—hanya kamu dan admin yang bisa melihat.
                    </p>
                  </div>
                )}
              </div>
            )}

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
                {isShop ? 'Pesanan kamu (menu / barang)' : 'Catatan untuk partner / driver'}
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  isShop
                    ? 'Misal: es teh 2, ayam geprek level 3'
                    : isTrip
                    ? 'Jumlah peserta & catatan tambahan'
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
              {isShop ? 'Perkiraan tarif jasa (belum termasuk barang)' : 'Perkiraan tarif'}
            </span>
            <span className="text-lg font-extrabold text-[#013880] dark:text-[#EAA32A] tabular-nums">
              {estLabel}
            </span>
          </div>

          {paymentMethod === 'qris' && !isQrisProofReady && (
            <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 text-center">
              Klik &ldquo;Saya sudah bayar QRIS&rdquo; dan upload bukti TF dulu untuk mengaktifkan tombol pesan.
            </p>
          )}

          {user ? (
            <button
              type="button"
              disabled={isSubmitting || !isQrisProofReady}
              onClick={() => void handleSubmit(true, false)}
              className="w-full min-h-[46px] rounded-xl bg-[#013880] hover:bg-[#00214d] text-white text-sm font-extrabold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSubmitting ? 'Menyimpan pesanan...' : 'Pesan Sekarang'}
            </button>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isSubmitting || !isQrisProofReady}
                onClick={() => void handleSubmit(true, true)}
                className="min-h-[44px] px-4 rounded-xl bg-[#013880] hover:bg-[#00214d] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Masuk Google &amp; Pesan
              </button>
              <button
                type="button"
                disabled={isSubmitting || !isQrisProofReady}
                onClick={() => void handleSubmit(true, false)}
                className="min-h-[44px] px-4 rounded-xl border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs sm:text-sm font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Pesan Tamu &amp; WhatsApp
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}