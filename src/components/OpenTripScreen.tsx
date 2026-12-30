import { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Calendar,
  Compass,
  Eye,
  MapPin,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { formatRupiah } from '../lib/constants';
import type { OpenTripRecord, ServiceId } from '../types';

interface OpenTripScreenProps {
  user: User | null;
  isAdmin: boolean;
  canManageTrips: boolean;
  trips: OpenTripRecord[];
  onBack: () => void;
  onSelectTripOrder: (
    serviceId: ServiceId,
    prefill: { destination: string; notes: string }
  ) => void;
  onCreateTrip: (trip: {
    title: string;
    destination: string;
    departureDate: string;
    priceRaw: number;
    quota: number;
    description: string;
    imageUrl?: string;
    partnerName: string;
  }) => Promise<boolean>;
  onUpdateTrip: (
    tripId: string,
    trip: {
      title: string;
      destination: string;
      departureDate: string;
      priceRaw: number;
      quota: number;
      description: string;
      imageUrl?: string;
      partnerName: string;
    }
  ) => Promise<boolean>;
  onToggleTripActive: (trip: OpenTripRecord) => Promise<void>;
  onDeleteTrip: (trip: OpenTripRecord) => Promise<void>;
}

const STARTER_TRIPS: OpenTripRecord[] = [
  {
    id: 'starter-lincing-arjuno',
    title: 'Tektok Bukit Lincing (Arjuno)',
    destination: 'Gunung Arjuno via Wonosari / Lawang',
    departureDate: 'Akhir Pekan / Jadwal Fleksibel',
    priceRaw: 0,
    quota: 10,
    description:
      'Trip tektok santai ke Bukit Lincing (kawasan Gunung Arjuno). Cocok untuk pemula maupun olahraga pagi menikmati sunrise. Titik jemput bisa disesuaikan di area Lawang, Singosari, atau Kota Malang.',
    imageUrl: '',
    partnerUid: '',
    partnerName: 'Partner Trip MaRide',
    active: true,
    createdAtMs: 0,
  },
];

const PICKUP_PRESETS = [
  'Area Lawang / Singosari (Jemput MaRide)',
  'Kota Malang (Titik Kumpul Rombongan)',
  'Basecamp / Meeting Point Partner',
];

const INPUT_CLASS =
  'w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#013880]/30 dark:focus:ring-[#EAA32A]/40';

type TripFilter = 'all' | 'active' | 'draft';

export function OpenTripScreen({
  user,
  isAdmin,
  canManageTrips,
  trips,
  onBack,
  onSelectTripOrder,
  onCreateTrip,
  onUpdateTrip,
  onToggleTripActive,
  onDeleteTrip,
}: OpenTripScreenProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingTripId, setEditingTripId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [title, setTitle] = useState('');
  const [destination, setDestination] = useState('');
  const [departureDate, setDepartureDate] = useState('');
  const [priceRaw, setPriceRaw] = useState('');
  const [quota, setQuota] = useState('10');
  const [imageUrl, setImageUrl] = useState('');
  const [partnerName, setPartnerName] = useState(user?.displayName || '');
  const [description, setDescription] = useState('');

  // Katalog & pemesanan ala matic-app, disesuaikan ke penjemputan MaRide
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<TripFilter>('all');
  const [detailTrip, setDetailTrip] = useState<OpenTripRecord | null>(null);
  const [detailParticipants, setDetailParticipants] = useState<number>(1);
  const [pickupPoint, setPickupPoint] = useState<string>(PICKUP_PRESETS[0]);

  const sourceTrips = trips.length > 0 ? trips : STARTER_TRIPS;

  const visibleTrips = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sourceTrips
      .filter((t) => (canManageTrips ? true : t.active))
      .filter((t) => {
        if (filterMode === 'active') return t.active;
        if (filterMode === 'draft') return !t.active || t.id.startsWith('starter-');
        return true;
      })
      .filter((t) => {
        if (!q) return true;
        return (
          t.title.toLowerCase().includes(q) ||
          t.destination.toLowerCase().includes(q) ||
          t.partnerName.toLowerCase().includes(q) ||
          t.departureDate.toLowerCase().includes(q)
        );
      });
  }, [sourceTrips, canManageTrips, filterMode, searchQuery]);

  const resetForm = () => {
    setEditingTripId(null);
    setTitle('');
    setDestination('');
    setDepartureDate('');
    setPriceRaw('');
    setQuota('10');
    setImageUrl('');
    setPartnerName(user?.displayName || '');
    setDescription('');
  };

  const handleOpenCreate = () => {
    if (showForm && !editingTripId) {
      setShowForm(false);
      return;
    }
    resetForm();
    setShowForm(true);
  };

  const handleStartEdit = (trip: OpenTripRecord) => {
    if (!canManageTrips) return;
    setDetailTrip(null);
    setEditingTripId(trip.id);
    setTitle(trip.title);
    setDestination(trip.destination);
    setDepartureDate(trip.departureDate);
    setPriceRaw(trip.priceRaw > 0 ? String(trip.priceRaw) : '');
    setQuota(String(trip.quota || 10));
    setImageUrl(trip.imageUrl || '');
    setPartnerName(trip.partnerName || user?.displayName || 'Partner Trip MaRide');
    setDescription(trip.description || '');
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageTrips || submitting) return;
    if (!title.trim() || !destination.trim()) return;

    const payload = {
      title: title.trim(),
      destination: destination.trim(),
      departureDate: departureDate.trim() || 'Jadwal Fleksibel',
      priceRaw: Math.max(0, parseInt(priceRaw || '0', 10) || 0),
      quota: Math.max(1, parseInt(quota || '1', 10) || 1),
      description: description.trim(),
      imageUrl: imageUrl.trim(),
      partnerName: (partnerName || user?.displayName || 'Partner Trip MaRide')
        .trim()
        .slice(0, 60),
    };

    setSubmitting(true);
    try {
      const isStarter = editingTripId?.startsWith('starter-');
      const ok =
        editingTripId && !isStarter
          ? await onUpdateTrip(editingTripId, payload)
          : await onCreateTrip(payload);

      if (ok) {
        resetForm();
        setShowForm(false);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleOrderTrip = (
    trip: OpenTripRecord,
    participants = 1,
    pickup = PICKUP_PRESETS[0]
  ) => {
    const safeParticipants = Math.max(1, Math.min(trip.quota || 10, participants));
    const estTotal = trip.priceRaw * safeParticipants;
    const notesLines = [
      `Paket: ${trip.title}`,
      `Jadwal: ${trip.departureDate}`,
      `Titik jemput/MP: ${pickup.trim() || PICKUP_PRESETS[0]}`,
      `Partner: ${trip.partnerName}`,
      `Jumlah peserta: ${safeParticipants} orang`,
      trip.priceRaw > 0
        ? `Estimasi paket: ${formatRupiah(estTotal)}`
        : 'Estimasi paket: Menunggu konfirmasi admin/partner',
      'Catatan: Pembayaran QRIS mengikuti verifikasi admin sebelum driver claim.',
    ];
    setDetailTrip(null);
    onSelectTripOrder('Open Trip', {
      destination: trip.destination,
      notes: notesLines.join(' | '),
    });
  };

  const openDetailModal = (trip: OpenTripRecord) => {
    setDetailParticipants(1);
    setPickupPoint(PICKUP_PRESETS[0]);
    setDetailTrip(trip);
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
              <Compass className="w-3.5 h-3.5" />
              Katalog Wisata &amp; Jemput MaRide
            </p>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight">Open Trip</h1>
            <p className="text-xs text-slate-200/90">
              Pemesanan rombongan dengan titik jemput MaRide (bukan tiket travel terpisah)
            </p>
          </div>
        </div>

        {canManageTrips && (
          <button
            type="button"
            onClick={handleOpenCreate}
            className="h-10 px-4 rounded-xl bg-[#EAA32A] text-[#0f172a] hover:bg-[#f5b642] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
          >
            <Plus className="w-4 h-4" />
            {showForm && !editingTripId ? 'Tutup Form' : 'Isi Menu Trip'}
          </button>
        )}
      </header>

      <div className="px-4 sm:px-6 mt-5 space-y-5">
        <div className="bg-white dark:bg-[#111827] rounded-2xl p-3.5 border border-slate-200/90 dark:border-slate-800 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari destinasi, paket trip, jadwal, atau partner..."
              className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-700 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#013880]/30 dark:focus:ring-[#EAA32A]/40"
            />
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`h-9 px-3 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                filterMode === 'all'
                  ? 'bg-[#013880] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              Semua ({sourceTrips.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('active')}
              className={`h-9 px-3 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                filterMode === 'active'
                  ? 'bg-[#013880] text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              Aktif
            </button>
            {canManageTrips && (
              <button
                type="button"
                onClick={() => setFilterMode('draft')}
                className={`h-9 px-3 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                  filterMode === 'draft'
                    ? 'bg-[#013880] text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                Draft / Nonaktif
              </button>
            )}
          </div>
        </div>

        {canManageTrips && showForm && (
          <form
            onSubmit={handleSubmit}
            className="bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200 dark:border-slate-700 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {editingTripId
                  ? editingTripId.startsWith('starter-')
                    ? 'Sesuaikan & Simpan Menu Awal Trip'
                    : 'Edit Menu Open Trip'
                  : 'Tambah Menu Open Trip'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowForm(false);
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-700 dark:text-slate-400 cursor-pointer"
              >
                Batal
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Nama paket (misal: Tektok Bukit Lincing)"
                className={INPUT_CLASS}
              />
              <input
                type="text"
                required
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Tujuan / rute (misal: Gunung Arjuno via Wonosari)"
                className={INPUT_CLASS}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
                placeholder="Jadwal (misal: Sabtu, 02 Jan)"
                className={INPUT_CLASS}
              />
              <input
                type="number"
                min="0"
                step="5000"
                value={priceRaw}
                onChange={(e) => setPriceRaw(e.target.value)}
                placeholder="Harga / orang (Rp)"
                className={`${INPUT_CLASS} tabular-nums`}
              />
              <input
                type="number"
                min="1"
                max="100"
                value={quota}
                onChange={(e) => setQuota(e.target.value)}
                placeholder="Kuota peserta"
                className={`${INPUT_CLASS} tabular-nums`}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={partnerName}
                onChange={(e) => setPartnerName(e.target.value)}
                placeholder="Nama partner / organizer"
                className={INPUT_CLASS}
              />
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Link foto trip (https://...)"
                className={INPUT_CLASS}
              />
            </div>

            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Fasilitas, titik jemput/meeting point, DP slot, perlengkapan..."
              className="w-full p-3 rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#013880]/30 dark:focus:ring-[#EAA32A]/40"
            />

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-11 rounded-xl bg-[#013880] hover:bg-[#00285c] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer transition-colors"
            >
              {submitting
                ? 'Menyimpan...'
                : editingTripId && !editingTripId.startsWith('starter-')
                ? 'Simpan Perubahan'
                : 'Publikasikan Menu Trip'}
            </button>
          </form>
        )}

        {visibleTrips.length === 0 ? (
          <div className="bg-white dark:bg-[#111827] rounded-2xl p-8 border border-slate-200 dark:border-slate-800 text-center space-y-2">
            <Compass className="w-8 h-8 mx-auto text-[#013880] dark:text-[#EAA32A]" />
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              Tidak ada paket trip yang cocok
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Coba ubah kata kunci pencarian atau reset filter paket.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleTrips.map((trip) => {
              const isStarter = trip.id.startsWith('starter-');
              const isOwner = Boolean(
                canManageTrips && (isAdmin || isStarter || trip.partnerUid === user?.uid)
              );
              return (
                <article
                  key={trip.id}
                  className="bg-white dark:bg-[#111827] rounded-2xl overflow-hidden border border-slate-200/90 dark:border-slate-800 flex flex-col justify-between shadow-sm hover:border-[#013880]/40 dark:hover:border-[#EAA32A]/40 transition-colors"
                >
                  <div>
                    <div className="relative h-44 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      {trip.imageUrl ? (
                        <img
                          src={trip.imageUrl}
                          alt={trip.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="h-full w-full flex flex-col items-center justify-center gap-1.5 text-slate-500 dark:text-slate-400">
                          <Compass className="w-7 h-7 text-[#013880] dark:text-[#EAA32A]" />
                          <span className="text-[11px] font-semibold">
                            Foto trip belum ditambahkan
                          </span>
                        </div>
                      )}

                      <div className="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap">
                        <span className="px-2.5 py-1 rounded-lg bg-[#013880]/90 text-white text-[10px] font-extrabold backdrop-blur-sm">
                          Jemput MaRide
                        </span>
                        {isStarter && canManageTrips && (
                          <span className="px-2 py-1 rounded-lg bg-[#EAA32A] text-[#0f172a] text-[10px] font-extrabold">
                            Draft Awal
                          </span>
                        )}
                        {!trip.active && (
                          <span className="px-2 py-1 rounded-lg bg-slate-900/85 text-slate-200 text-[10px] font-bold">
                            Nonaktif
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-5 space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h2 className="text-base font-bold text-slate-900 dark:text-white">
                            {trip.title}
                          </h2>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            Partner:{' '}
                            <strong className="text-slate-700 dark:text-slate-200">
                              {trip.partnerName}
                            </strong>
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-sm font-extrabold text-[#013880] dark:text-[#EAA32A] tabular-nums">
                            {trip.priceRaw > 0
                              ? formatRupiah(trip.priceRaw)
                              : 'Cek Tarif'}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            / orang
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[#013880] dark:text-[#EAA32A]" />
                          {trip.destination}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-[#013880] dark:text-[#EAA32A]" />
                          {trip.departureDate}
                        </span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Users className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                          Kuota {trip.quota}
                        </span>
                      </div>

                      {trip.description && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3 whitespace-pre-line">
                          {trip.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3 flex flex-wrap gap-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => openDetailModal(trip)}
                      className="h-10 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Atur Jemput &amp; Detail
                    </button>

                    <button
                      type="button"
                      disabled={!trip.active}
                      onClick={() => handleOrderTrip(trip, 1, PICKUP_PRESETS[0])}
                      className="flex-1 h-10 px-4 rounded-xl bg-[#013880] hover:bg-[#00285c] disabled:opacity-50 text-white text-xs font-semibold cursor-pointer transition-colors"
                    >
                      {trip.active ? 'Pesan Trip Ini' : 'Trip Ditutup'}
                    </button>

                    {isOwner && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleStartEdit(trip)}
                          className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        {!isStarter && (
                          <>
                            <button
                              type="button"
                              onClick={() => onToggleTripActive(trip)}
                              className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              {trip.active ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteTrip(trip)}
                              className="h-10 px-3 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Hapus
                            </button>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {detailTrip && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Detail ${detailTrip.title}`}
        >
          <div className="w-full max-w-lg bg-white dark:bg-[#111827] rounded-t-3xl sm:rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 max-h-[90dvh] flex flex-col">
            <div className="relative h-44 bg-slate-100 dark:bg-slate-800 shrink-0">
              {detailTrip.imageUrl ? (
                <img
                  src={detailTrip.imageUrl}
                  alt={detailTrip.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="h-full w-full flex flex-col items-center justify-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <Compass className="w-9 h-9 text-[#013880] dark:text-[#EAA32A]" />
                  <span className="text-xs font-semibold">
                    Foto trip belum ditambahkan
                  </span>
                </div>
              )}
              <button
                type="button"
                onClick={() => setDetailTrip(null)}
                aria-label="Tutup detail"
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-slate-950/70 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    {detailTrip.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Partner: <strong>{detailTrip.partnerName}</strong>
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-base font-extrabold text-[#013880] dark:text-[#EAA32A] tabular-nums">
                    {detailTrip.priceRaw > 0
                      ? formatRupiah(detailTrip.priceRaw)
                      : 'Cek Tarif'}
                  </div>
                  <div className="text-[11px] text-slate-500">/ orang</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-[#0b101b] p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#013880] dark:text-[#EAA32A] shrink-0" />
                  <span>{detailTrip.destination}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-[#013880] dark:text-[#EAA32A] shrink-0" />
                  <span>{detailTrip.departureDate}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>Kuota: {detailTrip.quota} peserta</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Antrean &amp; QRIS MaRide</span>
                </div>
              </div>

              {detailTrip.description && (
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                  {detailTrip.description}
                </p>
              )}

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Titik Jemput / Meeting Point MaRide
                </label>
                <input
                  type="text"
                  list="maride-trip-pickup-presets"
                  value={pickupPoint}
                  onChange={(e) => setPickupPoint(e.target.value)}
                  placeholder="Pilih atau ketik lokasi jemputmu"
                  className={INPUT_CLASS}
                />
                <datalist id="maride-trip-pickup-presets">
                  {PICKUP_PRESETS.map((preset) => (
                    <option key={preset} value={preset} />
                  ))}
                </datalist>
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Jumlah Peserta
                </label>
                <select
                  value={detailParticipants}
                  onChange={(e) => setDetailParticipants(Number(e.target.value))}
                  className="h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-700 text-xs font-bold"
                >
                  {Array.from(
                    { length: Math.max(1, Math.min(detailTrip.quota || 10, 12)) },
                    (_, idx) => idx + 1
                  ).map((n) => (
                    <option key={n} value={n}>
                      {n} orang
                    </option>
                  ))}
                </select>
              </div>

              {detailTrip.priceRaw > 0 && (
                <div className="flex items-center justify-between text-xs px-3.5 py-2.5 rounded-xl bg-[#eaf1fa] dark:bg-[#013880]/25 text-[#013880] dark:text-[#EAA32A] font-extrabold">
                  <span>Estimasi Total</span>
                  <span className="tabular-nums">
                    {formatRupiah(detailTrip.priceRaw * detailParticipants)}
                  </span>
                </div>
              )}

              <button
                type="button"
                disabled={!detailTrip.active}
                onClick={() =>
                  handleOrderTrip(detailTrip, detailParticipants, pickupPoint)
                }
                className="w-full h-11 rounded-xl bg-[#013880] hover:bg-[#00285c] disabled:opacity-50 text-white text-sm font-bold cursor-pointer transition-colors"
              >
                {detailTrip.active ? 'Lanjut ke Form Order MaRide' : 'Trip Ditutup'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}