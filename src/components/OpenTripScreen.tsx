import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Calendar,
  Compass,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { formatRupiah } from '../lib/constants';
import type { OpenTripRecord, ServiceId } from '../types';

interface OpenTripScreenProps {
  user: User | null;
  isAdmin: boolean;
  isDriver: boolean;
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
      'Trip tektok santai ke Bukit Lincing (kawasan Gunung Arjuno). Cocok untuk pemula maupun yang ingin olahraga pagi menikmati sunrise. Foto, harga, dan rincian fasilitas bisa diubah langsung oleh partner.',
    imageUrl: '',
    partnerUid: '',
    partnerName: 'Partner MaRide',
    active: true,
    createdAtMs: 0,
  },
];

const INPUT_CLASS =
  'w-full h-10 px-3 rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#013880]/30 dark:focus:ring-[#EAA32A]/40';

export function OpenTripScreen({
  user,
  isAdmin,
  isDriver,
  trips,
  onBack,
  onSelectTripOrder,
  onCreateTrip,
  onUpdateTrip,
  onToggleTripActive,
  onDeleteTrip,
}: OpenTripScreenProps) {
  const canManageTrips = Boolean(user && (isAdmin || isDriver));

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

  const sourceTrips = trips.length > 0 ? trips : STARTER_TRIPS;
  const visibleTrips = canManageTrips ? sourceTrips : sourceTrips.filter((t) => t.active);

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
    setEditingTripId(trip.id);
    setTitle(trip.title);
    setDestination(trip.destination);
    setDepartureDate(trip.departureDate);
    setPriceRaw(trip.priceRaw > 0 ? String(trip.priceRaw) : '');
    setQuota(String(trip.quota || 10));
    setImageUrl(trip.imageUrl || '');
    setPartnerName(trip.partnerName || user?.displayName || 'Partner MaRide');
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
      partnerName:
        (partnerName || user?.displayName || 'Partner MaRide').trim().slice(0, 60),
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

  return (
    <div className="animate-fade-in pb-24 lg:pb-12">
      <header className="relative overflow-hidden bg-gradient-to-br from-[#c2410c] via-[#ea580c] to-[#f97316] text-white px-5 sm:px-7 py-6 rounded-b-3xl lg:rounded-2xl lg:mx-6 lg:mt-6 border border-transparent lg:border-slate-200/20 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide uppercase text-orange-100">
              <Compass className="w-3.5 h-3.5" />
              Paket Wisata &amp; Rombongan
            </p>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight">Open Trip</h1>
            <p className="text-xs text-orange-50/90">
              Pilih tujuan trip yang diisi langsung oleh partner MaRide
            </p>
          </div>
        </div>

        {canManageTrips && (
          <button
            type="button"
            onClick={handleOpenCreate}
            className="h-10 px-4 rounded-xl bg-white text-[#c2410c] hover:bg-orange-50 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
          >
            <Plus className="w-4 h-4" />
            {showForm && !editingTripId ? 'Tutup Form' : 'Isi Menu Trip'}
          </button>
        )}
      </header>

      <div className="px-4 sm:px-6 mt-5 space-y-5">
        {canManageTrips && showForm && (
          <form
            onSubmit={handleSubmit}
            className="bg-white dark:bg-[#111827] rounded-2xl p-5 border border-orange-200 dark:border-orange-800/70 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                {editingTripId
                  ? editingTripId.startsWith('starter-')
                    ? 'Sesuaikan & Simpan Menu Awal Trip'
                    : 'Edit Menu Open Trip'
                  : 'Tambah Menu Open Trip (Partner)'}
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
              placeholder="Fasilitas, meeting point, perlengkapan, dan catatan trip..."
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleTrips.map((trip) => {
            const isStarter = trip.id.startsWith('starter-');
            const isOwner = Boolean(
              user && (isAdmin || isStarter || trip.partnerUid === user.uid)
            );
            return (
              <article
                key={trip.id}
                className="bg-white dark:bg-[#111827] rounded-2xl overflow-hidden border border-slate-200/90 dark:border-slate-800 flex flex-col justify-between"
              >
                <div>
                  {trip.imageUrl ? (
                    <div className="h-44 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <img
                        src={trip.imageUrl}
                        alt={trip.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="h-32 w-full bg-gradient-to-br from-orange-100 via-amber-50 to-sky-100 dark:from-orange-950/50 dark:via-slate-900 dark:to-blue-950/40 flex flex-col items-center justify-center gap-1.5 text-orange-700/80 dark:text-orange-300/80">
                      <Compass className="w-7 h-7" />
                      <span className="text-[11px] font-semibold">
                        Foto trip belum ditambahkan
                      </span>
                    </div>
                  )}

                  <div className="p-5 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-base font-bold text-slate-900 dark:text-white">
                            {trip.title}
                          </h2>
                          {isStarter && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200/80 dark:bg-amber-950/50 dark:text-[#EAA32A] dark:border-amber-800/70">
                              Draft Awal
                            </span>
                          )}
                          {!trip.active && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                              Nonaktif
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Partner:{' '}
                          <strong className="text-slate-700 dark:text-slate-200">
                            {trip.partnerName}
                          </strong>
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-bold text-[#013880] dark:text-[#EAA32A] tabular-nums">
                          {formatRupiah(trip.priceRaw)}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          / orang
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 text-xs text-slate-600 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-orange-600" />
                        {trip.destination}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#013880] dark:text-[#EAA32A]" />
                        {trip.departureDate}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Users className="w-3.5 h-3.5 text-emerald-600" />
                        Kuota {trip.quota}
                      </span>
                    </div>

                    {trip.description && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                        {trip.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-5 pb-5 pt-3 flex flex-wrap gap-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    disabled={!trip.active}
                    onClick={() =>
                      onSelectTripOrder('Open Trip', {
                        destination: trip.destination,
                        notes: `Paket: ${trip.title} | Jadwal: ${trip.departureDate} | Partner: ${trip.partnerName}`,
                      })
                    }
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
      </div>
    </div>
  );
}