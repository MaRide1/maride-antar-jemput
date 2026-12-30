import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Search,
  ShieldCheck,
  Smartphone,
  Wrench,
  X,
} from 'lucide-react';
import { formatRupiah } from '../lib/constants';
import type { OrderRecord, ServiceId } from '../types';

export type HpOsMode = 'ios' | 'android';
export type IphoneRepairKind = 'lcd' | 'battery';
export type IphoneLcdVariant = 'tft' | 'oled' | 'original';
export type IphoneBatteryVariant = 'unverified' | 'verified';

interface IphoneModelPricing {
  model: string;
  lcd: {
    tft: number;
    oled: number | null;
    original: number;
  };
  battery: {
    unverified: number;
    verified: number | null;
  };
}

const IPHONE_PRICING: IphoneModelPricing[] = [
  { model: 'iPhone 5 series', lcd: { tft: 120000, oled: null, original: 200000 }, battery: { unverified: 100000, verified: null } },
  { model: 'iPhone 6', lcd: { tft: 150000, oled: null, original: 250000 }, battery: { unverified: 100000, verified: null } },
  { model: 'iPhone 6 Plus', lcd: { tft: 200000, oled: null, original: 300000 }, battery: { unverified: 100000, verified: null } },
  { model: 'iPhone 6S', lcd: { tft: 200000, oled: null, original: 300000 }, battery: { unverified: 100000, verified: null } },
  { model: 'iPhone 6S Plus', lcd: { tft: 220000, oled: null, original: 350000 }, battery: { unverified: 100000, verified: null } },
  { model: 'iPhone 7', lcd: { tft: 200000, oled: null, original: 350000 }, battery: { unverified: 100000, verified: null } },
  { model: 'iPhone 7 Plus', lcd: { tft: 230000, oled: null, original: 400000 }, battery: { unverified: 100000, verified: null } },
  { model: 'iPhone 8', lcd: { tft: 220000, oled: null, original: 400000 }, battery: { unverified: 150000, verified: null } },
  { model: 'iPhone 8 Plus', lcd: { tft: 250000, oled: null, original: 500000 }, battery: { unverified: 150000, verified: null } },
  { model: 'iPhone X', lcd: { tft: 400000, oled: 600000, original: 1100000 }, battery: { unverified: 200000, verified: null } },
  { model: 'iPhone XR', lcd: { tft: 400000, oled: null, original: 900000 }, battery: { unverified: 250000, verified: null } },
  { model: 'iPhone XS', lcd: { tft: 400000, oled: 700000, original: 1200000 }, battery: { unverified: 250000, verified: null } },
  { model: 'iPhone XS Max', lcd: { tft: 400000, oled: 800000, original: 1600000 }, battery: { unverified: 250000, verified: null } },
  { model: 'iPhone 11', lcd: { tft: 400000, oled: null, original: 1000000 }, battery: { unverified: 300000, verified: null } },
  { model: 'iPhone 11 Pro', lcd: { tft: 400000, oled: 700000, original: 1200000 }, battery: { unverified: 300000, verified: null } },
  { model: 'iPhone 11 Pro Max', lcd: { tft: 500000, oled: 900000, original: 1800000 }, battery: { unverified: 300000, verified: null } },
  { model: 'iPhone 12', lcd: { tft: 500000, oled: 1000000, original: 1700000 }, battery: { unverified: 300000, verified: 450000 } },
  { model: 'iPhone 12 Mini', lcd: { tft: 600000, oled: 1000000, original: 1700000 }, battery: { unverified: 300000, verified: 450000 } },
  { model: 'iPhone 12 Pro', lcd: { tft: 600000, oled: 1100000, original: 2100000 }, battery: { unverified: 350000, verified: 500000 } },
  { model: 'iPhone 12 Pro Max', lcd: { tft: 700000, oled: 1300000, original: 2800000 }, battery: { unverified: 350000, verified: 500000 } },
];

interface RadiusZoneOption {
  id: string;
  label: string;
  radiusLabel: string;
  fee: number;
  note: string;
}

const HP_ZONES: RadiusZoneOption[] = [
  {
    id: 'koridor-lawang-um',
    label: 'Koridor Lawang → UM (Singosari / Karanglo)',
    radiusLabel: 'Radius 0–14 km',
    fee: 10000,
    note: 'Fokus jalur Lawang ke UM; ongkir dihitung di akhir',
  },
  {
    id: 'kampus-malkot',
    label: 'Area Kampus Malkot (UM / UB / Polinema)',
    radiusLabel: 'Radius 14–20 km',
    fee: 20000,
    note: 'Jemput-antar area kampus Kota Malang (bayar di akhir)',
  },
];

const MOTOR_ZONES: RadiusZoneOption[] = [
  {
    id: 'kampus-malkot-no-umm',
    label: 'Dekat Kampus Malkot (Kecuali UMM)',
    radiusLabel: 'Radius ≤ 12 km',
    fee: 15000,
    note: 'Area kampus aktif (UMM belum dibuka; bisa diupdate admin)',
  },
  {
    id: 'lawang-singosari',
    label: 'Lawang – Singosari',
    radiusLabel: 'Radius ≤ 8 km',
    fee: 10000,
    note: 'Jangkauan mekanik/antar terdekat',
  },
];

interface MotorPackage {
  id: string;
  title: string;
  badge: string;
  priceStartRaw: number;
  durationLabel: string;
  summary: string;
}

const MOTOR_PACKAGES: MotorPackage[] = [
  {
    id: 'motor-ringan',
    title: 'Servis Ringan & Ganti Oli',
    badge: 'Paling Sering',
    priceStartRaw: 65000,
    durationLabel: '± 45–75 mnt',
    summary: 'Cek rem, rantai/CVT, tekanan ban, dan ganti oli. Bayar di akhir setelah selesai.',
  },
  {
    id: 'motor-cvt',
    title: 'Tune Up & Pembersihan CVT',
    badge: 'Matic & Bebek',
    priceStartRaw: 95000,
    durationLabel: '± 1–2 jam',
    summary: 'Kurangi gredek CVT, bersihkan throttle body/karburator, dan stel tarikan.',
  },
  {
    id: 'motor-darurat',
    title: 'Bantuan Mogok / Kelistrikan',
    badge: 'Respons Cepat',
    priceStartRaw: 45000,
    durationLabel: '± 30–60 mnt',
    summary: 'Cek aki, sekring, busi, atau gagal starter dalam radius layanan.',
  },
];

interface ServiceCatalogScreenProps {
  initialCategory?: 'all' | 'hp' | 'motor';
  activeServiceOrders?: OrderRecord[];
  onBack: () => void;
  onSelectServiceOrder: (
    serviceId: ServiceId,
    prefill: { destination: string; notes: string }
  ) => void;
}

const INPUT_CLASS =
  'w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#013880]/30 dark:focus:ring-[#EAA32A]/40';

export function ServiceCatalogScreen({
  initialCategory = 'all',
  activeServiceOrders = [],
  onBack,
  onSelectServiceOrder,
}: ServiceCatalogScreenProps) {
  const [tabMode, setTabMode] = useState<'hp' | 'motor'>(
    initialCategory === 'motor' ? 'motor' : 'hp'
  );
  const [hpOs, setHpOs] = useState<HpOsMode>('ios');
  const [iphoneSearch, setIphoneSearch] = useState('');
  const [selectedIphoneModel, setSelectedIphoneModel] = useState<string>('iPhone 12');
  const [iphoneRepairKind, setIphoneRepairKind] = useState<IphoneRepairKind>('lcd');
  const [lcdVariant, setLcdVariant] = useState<IphoneLcdVariant>('tft');
  const [batteryVariant, setBatteryVariant] = useState<IphoneBatteryVariant>('unverified');

  // Android (tanya dulu, harga menyesuaikan mitra)
  const [androidBrandModel, setAndroidBrandModel] = useState('');
  const [androidComplaint, setAndroidComplaint] = useState('');

  // Zona / radius
  const [hpZoneId, setHpZoneId] = useState<string>(HP_ZONES[0].id);
  const [motorZoneId, setMotorZoneId] = useState<string>(MOTOR_ZONES[0].id);

  // Modal servis motor
  const [selectedMotorPkg, setSelectedMotorPkg] = useState<MotorPackage | null>(null);
  const [motorUnit, setMotorUnit] = useState('');
  const [motorNote, setMotorNote] = useState('');

  const filteredIphones = useMemo(() => {
    const q = iphoneSearch.trim().toLowerCase();
    if (!q) return IPHONE_PRICING;
    return IPHONE_PRICING.filter((item) => item.model.toLowerCase().includes(q));
  }, [iphoneSearch]);

  const currentIphone = useMemo(() => {
    return (
      IPHONE_PRICING.find((i) => i.model === selectedIphoneModel) || IPHONE_PRICING[16]
    );
  }, [selectedIphoneModel]);

  const hpZone = useMemo(
    () => HP_ZONES.find((z) => z.id === hpZoneId) || HP_ZONES[0],
    [hpZoneId]
  );

  const motorZone = useMemo(
    () => MOTOR_ZONES.find((z) => z.id === motorZoneId) || MOTOR_ZONES[0],
    [motorZoneId]
  );

  const iphoneComputedPrice = useMemo(() => {
    if (iphoneRepairKind === 'lcd') {
      if (lcdVariant === 'oled' && currentIphone.lcd.oled !== null) {
        return { label: 'OLED', price: currentIphone.lcd.oled };
      }
      if (lcdVariant === 'original') {
        return { label: 'ORIGINAL', price: currentIphone.lcd.original };
      }
      return { label: 'TFT', price: currentIphone.lcd.tft };
    }
    if (batteryVariant === 'verified' && currentIphone.battery.verified !== null) {
      return { label: 'VERIFIED', price: currentIphone.battery.verified };
    }
    return { label: 'UNVERIFIED', price: currentIphone.battery.unverified };
  }, [currentIphone, iphoneRepairKind, lcdVariant, batteryVariant]);

  const handleBookIphone = () => {
    const repairLabel =
      iphoneRepairKind === 'lcd'
        ? `Ganti LCD (${iphoneComputedPrice.label})`
        : `Ganti Baterai (${iphoneComputedPrice.label})`;
    const totalEstimasi = iphoneComputedPrice.price + hpZone.fee;

    onSelectServiceOrder('Service HP', {
      destination: `Teknisi iPhone MaRide · ${hpZone.label}`,
      notes: [
        'OS: iPhone (iOS)',
        `Seri: ${currentIphone.model}`,
        `Kerusakan: ${repairLabel}`,
        `Harga sparepart: ${formatRupiah(iphoneComputedPrice.price)}`,
        `Ongkir zona (${hpZone.radiusLabel}): ${formatRupiah(hpZone.fee)}`,
        `Estimasi total: ${formatRupiah(totalEstimasi)} (Booking dulu, bayar di akhir setelah selesai & nota terbit)`,
      ].join(' | '),
    });
  };

  const handleBookAndroid = () => {
    const unit = androidBrandModel.trim() || 'Android (belum diisi)';
    const complaint = androidComplaint.trim() || 'Tanya harga & diagnosa awal';
    onSelectServiceOrder('Service HP', {
      destination: `Teknisi Android MaRide · ${hpZone.label}`,
      notes: [
        'OS: Android (harga menyesuaikan mitra, tanya dulu)',
        `Unit: ${unit}`,
        `Keluhan: ${complaint}`,
        `Zona: ${hpZone.label} (${hpZone.radiusLabel}, estimasi ongkir ${formatRupiah(hpZone.fee)})`,
        'Pembayaran: Booking dulu, bayar di akhir setelah selesai & nota terbit',
      ].join(' | '),
    });
  };

  const handleBookMotor = (pkg: MotorPackage, unit = '', note = '') => {
    const totalEstimasi = pkg.priceStartRaw + motorZone.fee;
    onSelectServiceOrder('Servis Motor', {
      destination: `Mekanik Motor MaRide · ${motorZone.label}`,
      notes: [
        `Paket: ${pkg.title}`,
        `Unit: ${unit.trim() || 'Diisi di form'}`,
        `Zona: ${motorZone.label} (${motorZone.radiusLabel})`,
        `Estimasi mulai + ongkir: ${formatRupiah(totalEstimasi)}`,
        note.trim() ? `Catatan: ${note.trim()}` : '',
        'Pembayaran: Booking dulu, bayar di akhir setelah selesai',
      ]
        .filter(Boolean)
        .join(' | '),
    });
    setSelectedMotorPkg(null);
  };

  return (
    <div className="animate-fade-in pb-24 lg:pb-12">
      <header className="relative overflow-hidden bg-gradient-to-br from-[#013880] to-[#0a2540] text-white px-5 sm:px-7 py-6 rounded-b-3xl lg:rounded-2xl lg:mx-6 lg:mt-6 border border-slate-200/15 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide uppercase text-[#EAA32A]">
              <Wrench className="w-3.5 h-3.5" />
              MaRide · Booking Dulu, Bayar di Akhir
            </p>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight">
              Service HP &amp; Servis Motor
            </h1>
            <p className="text-xs text-slate-200/90">
              Nota otomatis terbit setelah selesai · Area &amp; harga bisa disesuaikan mitra/admin
            </p>
          </div>
        </div>
      </header>

      <div className="px-4 sm:px-6 mt-5 space-y-5">
        {/* Switch Kategori Utama */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTabMode('hp')}
            className={`h-10 px-4 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              tabMode === 'hp'
                ? 'bg-[#013880] text-white'
                : 'bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            Service HP (iOS &amp; Android)
          </button>
          <button
            type="button"
            onClick={() => setTabMode('motor')}
            className={`h-10 px-4 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              tabMode === 'motor'
                ? 'bg-[#013880] text-white'
                : 'bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800'
            }`}
          >
            <Wrench className="w-4 h-4" />
            Servis Motor (Radius)
          </button>
        </div>

        {activeServiceOrders.length > 0 && (
          <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-4 space-y-2">
            <div className="text-xs font-extrabold text-[#013880] dark:text-[#EAA32A]">
              Order Service Aktif Kamu ({activeServiceOrders.length})
            </div>
            {activeServiceOrders.slice(0, 3).map((ord) => (
              <div
                key={ord.orderId}
                className="flex items-center justify-between text-xs py-1.5 border-b last:border-b-0 border-slate-100 dark:border-slate-800"
              >
                <span className="font-bold truncate">
                  #{ord.orderId} · {ord.serviceName}
                </span>
                <span className="text-[11px] font-semibold text-slate-500">
                  {ord.stage}
                </span>
              </div>
            ))}
          </div>
        )}

        {tabMode === 'hp' ? (
          <div className="space-y-5">
            {/* Pilihan OS: iPhone (iOS) diutamakan dulu */}
            <section className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    1. Pilih OS HP
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    iPhone (LCD &amp; Baterai) punya daftar harga langsung; Android tanya dulu ke mitra.
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setHpOs('ios')}
                    className={`h-9 px-3.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                      hpOs === 'ios'
                        ? 'bg-[#EAA32A] text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    iPhone (iOS)
                  </button>
                  <button
                    type="button"
                    onClick={() => setHpOs('android')}
                    className={`h-9 px-3.5 rounded-xl text-xs font-extrabold cursor-pointer ${
                      hpOs === 'android'
                        ? 'bg-[#013880] text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    Android (Tanya Dulu)
                  </button>
                </div>
              </div>

              {/* Zona Radius Service HP */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                {HP_ZONES.map((zone) => {
                  const active = zone.id === hpZoneId;
                  return (
                    <button
                      key={zone.id}
                      type="button"
                      onClick={() => setHpZoneId(zone.id)}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-[#013880] dark:border-[#EAA32A] bg-[#eaf1fa]/60 dark:bg-slate-800/70'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#EAA32A] shrink-0" />
                          {zone.label}
                        </span>
                        <span className="text-[11px] font-extrabold text-[#013880] dark:text-[#EAA32A] tabular-nums">
                          +{formatRupiah(zone.fee)}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        {zone.radiusLabel} · {zone.note}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {hpOs === 'ios' ? (
              <section className="bg-white dark:bg-[#111827] rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      2. Pilih Seri iPhone &amp; Kerusakan (LCD / Baterai)
                    </h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Khusus iPhone melayani Ganti LCD &amp; Ganti Baterai.
                    </p>
                  </div>
                  <div className="relative w-full sm:w-56">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={iphoneSearch}
                      onChange={(e) => setIphoneSearch(e.target.value)}
                      placeholder="Cari seri iPhone..."
                      className="w-full h-9 pl-8 pr-3 rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-700 text-xs"
                    />
                  </div>
                </div>

                {/* Daftar Seri iPhone */}
                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-1">
                  {filteredIphones.map((item) => {
                    const active = item.model === selectedIphoneModel;
                    return (
                      <button
                        key={item.model}
                        type="button"
                        onClick={() => setSelectedIphoneModel(item.model)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#013880] text-white border-[#013880]'
                            : 'bg-slate-50 dark:bg-[#0b101b] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {item.model}
                      </button>
                    );
                  })}
                </div>

                {/* Jenis Kerusakan iPhone */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIphoneRepairKind('lcd')}
                    className={`p-3 rounded-xl border text-left cursor-pointer ${
                      iphoneRepairKind === 'lcd'
                        ? 'border-[#013880] dark:border-[#EAA32A] bg-[#eaf1fa]/60 dark:bg-slate-800/70'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                      Ganti LCD
                    </div>
                    <div className="text-[11px] text-slate-500">TFT / OLED / ORIGINAL</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIphoneRepairKind('battery')}
                    className={`p-3 rounded-xl border text-left cursor-pointer ${
                      iphoneRepairKind === 'battery'
                        ? 'border-[#013880] dark:border-[#EAA32A] bg-[#eaf1fa]/60 dark:bg-slate-800/70'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                      Ganti Baterai
                    </div>
                    <div className="text-[11px] text-slate-500">UNVERIFIED / VERIFIED</div>
                  </button>
                </div>

                {/* Pilihan Varian & Harga Otomatis */}
                {iphoneRepairKind === 'lcd' ? (
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setLcdVariant('tft')}
                      className={`p-3 rounded-xl border text-left cursor-pointer ${
                        lcdVariant === 'tft'
                          ? 'border-[#013880] bg-[#013880] text-white'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="text-[10px] font-bold uppercase opacity-80">TFT</div>
                      <div className="text-xs sm:text-sm font-extrabold tabular-nums">
                        {formatRupiah(currentIphone.lcd.tft)}
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={currentIphone.lcd.oled === null}
                      onClick={() => setLcdVariant('oled')}
                      className={`p-3 rounded-xl border text-left ${
                        currentIphone.lcd.oled === null
                          ? 'opacity-45 cursor-not-allowed border-slate-200 dark:border-slate-800'
                          : lcdVariant === 'oled'
                          ? 'border-[#013880] bg-[#013880] text-white cursor-pointer'
                          : 'border-slate-200 dark:border-slate-700 cursor-pointer'
                      }`}
                    >
                      <div className="text-[10px] font-bold uppercase opacity-80">OLED</div>
                      <div className="text-xs sm:text-sm font-extrabold tabular-nums">
                        {currentIphone.lcd.oled !== null
                          ? formatRupiah(currentIphone.lcd.oled)
                          : '-'}
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setLcdVariant('original')}
                      className={`p-3 rounded-xl border text-left cursor-pointer ${
                        lcdVariant === 'original'
                          ? 'border-[#013880] bg-[#013880] text-white'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="text-[10px] font-bold uppercase opacity-80">ORIGINAL</div>
                      <div className="text-xs sm:text-sm font-extrabold tabular-nums">
                        {formatRupiah(currentIphone.lcd.original)}
                      </div>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setBatteryVariant('unverified')}
                      className={`p-3 rounded-xl border text-left cursor-pointer ${
                        batteryVariant === 'unverified'
                          ? 'border-[#013880] bg-[#013880] text-white'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div className="text-[10px] font-bold uppercase opacity-80">UNVERIFIED</div>
                      <div className="text-sm font-extrabold tabular-nums">
                        {formatRupiah(currentIphone.battery.unverified)}
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={currentIphone.battery.verified === null}
                      onClick={() => setBatteryVariant('verified')}
                      className={`p-3 rounded-xl border text-left ${
                        currentIphone.battery.verified === null
                          ? 'opacity-45 cursor-not-allowed border-slate-200 dark:border-slate-800'
                          : batteryVariant === 'verified'
                          ? 'border-[#013880] bg-[#013880] text-white cursor-pointer'
                          : 'border-slate-200 dark:border-slate-700 cursor-pointer'
                      }`}
                    >
                      <div className="text-[10px] font-bold uppercase opacity-80">VERIFIED</div>
                      <div className="text-sm font-extrabold tabular-nums">
                        {currentIphone.battery.verified !== null
                          ? formatRupiah(currentIphone.battery.verified)
                          : '-'}
                      </div>
                    </button>
                  </div>
                )}

                {/* Ringkasan Harga & Booking */}
                <div className="rounded-2xl bg-[#f8fafc] dark:bg-[#0b101b] p-4 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="text-xs space-y-0.5">
                    <div className="font-bold text-slate-900 dark:text-white">
                      {currentIphone.model} ·{' '}
                      {iphoneRepairKind === 'lcd' ? 'LCD' : 'Baterai'} ({iphoneComputedPrice.label})
                    </div>
                    <div className="text-slate-500 dark:text-slate-400 tabular-nums">
                      Sparepart {formatRupiah(iphoneComputedPrice.price)} + Ongkir{' '}
                      {formatRupiah(hpZone.fee)} ={' '}
                      <strong className="text-[#013880] dark:text-[#EAA32A]">
                        {formatRupiah(iphoneComputedPrice.price + hpZone.fee)}
                      </strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleBookIphone}
                    className="h-11 px-5 rounded-xl bg-[#013880] hover:bg-[#00285c] text-white text-xs font-extrabold cursor-pointer shrink-0"
                  >
                    Booking (Bayar di Akhir)
                  </button>
                </div>
              </section>
            ) : (
              <section className="bg-white dark:bg-[#111827] rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 space-y-4">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    2. Service Android (Tanya Harga ke Mitra)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Untuk Android, harga sparepart &amp; jasa menyesuaikan tipe unit dan akan diupdate/dikonfirmasi oleh mitra sebelum dikerjakan.
                  </p>
                </div>

                <label className="block space-y-1 text-xs">
                  <span className="font-bold">Merek &amp; Tipe Android</span>
                  <input
                    type="text"
                    value={androidBrandModel}
                    onChange={(e) => setAndroidBrandModel(e.target.value)}
                    placeholder="Contoh: Samsung A34 / Redmi Note 12"
                    className={INPUT_CLASS}
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="font-bold">Keluhan / Pertanyaan Harga</span>
                  <textarea
                    rows={3}
                    value={androidComplaint}
                    onChange={(e) => setAndroidComplaint(e.target.value)}
                    placeholder="Contoh: LCD pecah, minta estimasi harga & waktu pengerjaan..."
                    className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-700 text-xs"
                  />
                </label>

                <button
                  type="button"
                  onClick={handleBookAndroid}
                  className="w-full h-11 rounded-xl bg-[#013880] hover:bg-[#00285c] text-white text-xs font-extrabold cursor-pointer"
                >
                  Tanya Harga &amp; Booking Android
                </button>
              </section>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {/* Zona Radius Servis Motor */}
            <section className="bg-white dark:bg-[#111827] rounded-2xl p-4 border border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                Pilih Radius / Area Servis Motor
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {MOTOR_ZONES.map((zone) => {
                  const active = zone.id === motorZoneId;
                  return (
                    <button
                      key={zone.id}
                      type="button"
                      onClick={() => setMotorZoneId(zone.id)}
                      className={`p-3 rounded-xl border text-left cursor-pointer ${
                        active
                          ? 'border-[#013880] dark:border-[#EAA32A] bg-[#eaf1fa]/60 dark:bg-slate-800/70'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold">{zone.label}</span>
                        <span className="text-[11px] font-extrabold text-[#013880] dark:text-[#EAA32A]">
                          +{formatRupiah(zone.fee)}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">
                        {zone.radiusLabel} · {zone.note}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {MOTOR_PACKAGES.map((pkg) => (
                <article
                  key={pkg.id}
                  className="bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[#013880] dark:text-[#EAA32A] text-[10px] font-extrabold">
                      {pkg.badge}
                    </span>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      {pkg.title}
                    </h2>
                    <div className="text-sm font-extrabold text-[#013880] dark:text-[#EAA32A] tabular-nums">
                      Mulai {formatRupiah(pkg.priceStartRaw)}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {pkg.summary}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMotorUnit('');
                      setMotorNote('');
                      setSelectedMotorPkg(pkg);
                    }}
                    className="h-10 rounded-xl bg-[#013880] hover:bg-[#00285c] text-white text-xs font-bold cursor-pointer"
                  >
                    Booking Paket Ini
                  </button>
                </article>
              ))}
            </div>
          </div>
        )}
      </div>

      {selectedMotorPkg && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-white dark:bg-[#111827] rounded-t-3xl sm:rounded-2xl p-5 border border-slate-200 dark:border-slate-700 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-extrabold text-[#013880] dark:text-[#EAA32A]">
                  Servis Motor · {motorZone.radiusLabel}
                </div>
                <h2 className="text-base font-extrabold">{selectedMotorPkg.title}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMotorPkg(null)}
                aria-label="Tutup modal"
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="font-bold">Jenis &amp; Tahun Motor</span>
              <input
                type="text"
                value={motorUnit}
                onChange={(e) => setMotorUnit(e.target.value)}
                placeholder="Contoh: Honda Beat 2021 / Vario 150"
                className={INPUT_CLASS}
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-bold">Catatan Tambahan</span>
              <textarea
                rows={3}
                value={motorNote}
                onChange={(e) => setMotorNote(e.target.value)}
                placeholder="Contoh: gredek saat tarikan awal, minta cek kampas ganda..."
                className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-700 text-xs"
              />
            </label>

            <div className="rounded-xl bg-[#f8fafc] dark:bg-[#0b101b] p-3 text-[11px] text-slate-600 dark:text-slate-300 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Booking dulu, bayar di akhir setelah selesai &amp; nota terbit. Ongkir zona{' '}
                {formatRupiah(motorZone.fee)}.
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleBookMotor(selectedMotorPkg, motorUnit, motorNote)}
              className="w-full h-11 rounded-xl bg-[#013880] hover:bg-[#00285c] text-white text-sm font-bold cursor-pointer"
            >
              Lanjut ke Form Order MaRide
            </button>
          </div>
        </div>
      )}
    </div>
  );
}