import { useEffect, useMemo, useState } from 'react';
import { Star, X } from 'lucide-react';
import type { OrderRecord } from '../types';

const POSITIVE_CHIPS = [
  'Driver ramah',
  'Motor/mobil bersih',
  'Datang tepat waktu',
  'Berkendara aman',
  'Responsif & komunikatif',
  'Tarif jelas',
];

const LOW_RATING_CHIPS = [
  'Datang terlambat',
  'Kurang ramah',
  'Kendaraan kurang bersih',
  'Komunikasi kurang jelas',
  'Rute / estimasi kurang pas',
];

interface ReviewModalProps {
  open: boolean;
  completedOrders: OrderRecord[];
  initialOrderId?: string;
  initialServiceName?: string;
  defaultName: string;
  onClose: () => void;
  onSubmit: (payload: {
    orderId: string;
    serviceName: string;
    rating: number;
    tags: string[];
    lowRatingReasons: string[];
    comment: string;
    isAnonymousAuthor: boolean;
    authorName: string;
  }) => Promise<boolean>;
  onToast: (msg: string) => void;
}

export function ReviewModal({
  open,
  completedOrders,
  initialOrderId,
  initialServiceName,
  defaultName,
  onClose,
  onSubmit,
  onToast,
}: ReviewModalProps) {
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [rating, setRating] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [lowReasons, setLowReasons] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [isAnonymousAuthor, setIsAnonymousAuthor] = useState(false);
  const [customName, setCustomName] = useState(defaultName);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const fallbackOrderId = initialOrderId || completedOrders[0]?.orderId || '';
    setSelectedOrderId(fallbackOrderId);
    setRating(5);
    setSelectedTags([]);
    setLowReasons([]);
    setComment('');
    setIsAnonymousAuthor(false);
    setCustomName(defaultName || 'Pelanggan');
  }, [open, initialOrderId, completedOrders, defaultName]);

  const activeOrder = useMemo(
    () => completedOrders.find((o) => o.orderId === selectedOrderId),
    [completedOrders, selectedOrderId]
  );

  if (!open) return null;

  const isLowRating = rating <= 3;

  const toggleItem = (list: string[], value: string, setter: (v: string[]) => void) => {
    setter(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  };

  const handleSave = async () => {
    if (!activeOrder) {
      onToast('Selesaikan minimal 1 order dulu sebelum memberi ulasan.');
      return;
    }
    const cleanComment = comment.trim();
    if (cleanComment.length < 4 && selectedTags.length === 0 && lowReasons.length === 0) {
      onToast('Pilih minimal 1 kata cepat atau tulis ulasan singkat.');
      return;
    }

    const displayAuthor = isAnonymousAuthor
      ? 'Anonim'
      : (customName.trim() || activeOrder.customerName || 'Pelanggan').slice(0, 60);

    setSubmitting(true);
    try {
      const ok = await onSubmit({
        orderId: activeOrder.orderId,
        serviceName: activeOrder.serviceName || initialServiceName || 'MaRide',
        rating,
        tags: selectedTags,
        lowRatingReasons: isLowRating ? lowReasons : [],
        comment: cleanComment,
        isAnonymousAuthor,
        authorName: displayAuthor,
      });
      if (ok) onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-lg bg-white dark:bg-[#111c2e] rounded-t-3xl sm:rounded-3xl max-h-[90dvh] flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-base font-extrabold text-[#013880] dark:text-[#EAA32A]">
              Beri Ulasan Perjalanan
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Khusus pesanan yang sudah selesai
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {completedOrders.length === 0 ? (
            <div className="rounded-2xl border border-amber-300/60 bg-amber-50 dark:bg-amber-950/30 p-4 text-xs text-amber-900 dark:text-amber-200">
              Belum ada order berstatus <strong>SELESAI</strong> di sesi ini. Setelah driver menyelesaikan order, kamu bisa langsung ulas di sini.
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-bold mb-1.5">Pilih pesanan selesai</label>
                <select
                  value={selectedOrderId}
                  onChange={(e) => setSelectedOrderId(e.target.value)}
                  className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0b1322] text-sm"
                >
                  {completedOrders.map((o) => (
                    <option key={o.orderId} value={o.orderId}>
                      {o.serviceName} · {o.orderId}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5">Rating kamu</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      aria-label={`${n} bintang`}
                    >
                      <Star
                        className={`w-7 h-7 ${
                          n <= rating
                            ? 'fill-[#EAA32A] text-[#EAA32A]'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5">Kata cepat (opsional)</label>
                <div className="flex flex-wrap gap-1.5">
                  {POSITIVE_CHIPS.map((chip) => {
                    const active = selectedTags.includes(chip);
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => toggleItem(selectedTags, chip, setSelectedTags)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#013880] text-white border-[#013880] dark:bg-[#EAA32A] dark:text-[#0f172a] dark:border-[#EAA32A]'
                            : 'bg-slate-50 dark:bg-[#0b1322] border-slate-200 dark:border-slate-700'
                        }`}
                      >
                        {chip}
                      </button>
                    );
                  })}
                </div>
              </div>

              {isLowRating && (
                <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/25 p-3.5 space-y-2">
                  <div className="text-xs font-extrabold text-rose-800 dark:text-rose-200">
                    Kenapa ratingnya {rating} bintang? (bantu kami perbaiki)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {LOW_RATING_CHIPS.map((reason) => {
                      const active = lowReasons.includes(reason);
                      return (
                        <button
                          key={reason}
                          type="button"
                          onClick={() => toggleItem(lowReasons, reason, setLowReasons)}
                          className={`px-3 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                            active
                              ? 'bg-rose-600 text-white border-rose-600'
                              : 'bg-white dark:bg-[#0b1322] border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                          }`}
                        >
                          {reason}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold mb-1.5">Catatan tambahan</label>
                <textarea
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  maxLength={600}
                  placeholder={
                    isLowRating
                      ? 'Ceritakan detail kendalanya...'
                      : 'Tulis pengalamanmu (opsional jika sudah pilih kata cepat)...'
                  }
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0b1322] text-sm"
                />
              </div>

              <div className="rounded-2xl bg-slate-50 dark:bg-[#0b1322] border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div>
                    <div className="text-xs font-extrabold">Tampilkan sebagai Anonim</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Nama disembunyikan di daftar ulasan publik
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={isAnonymousAuthor}
                    onChange={(e) => setIsAnonymousAuthor(e.target.checked)}
                    className="w-4 h-4 accent-[#013880]"
                  />
                </label>

                {!isAnonymousAuthor && (
                  <div>
                    <label className="block text-[11px] font-bold mb-1">Nama yang tampil</label>
                    <input
                      type="text"
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      maxLength={60}
                      className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111c2e] text-sm"
                    />
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={submitting || completedOrders.length === 0}
            onClick={handleSave}
            className="min-h-[42px] px-5 rounded-xl bg-[#013880] hover:bg-[#00214d] text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
          >
            {submitting ? 'Mengirim...' : 'Kirim Ulasan'}
          </button>
        </div>
      </div>
    </div>
  );
}
