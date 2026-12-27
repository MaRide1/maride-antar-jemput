import { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { Loader2, MessageSquare, Star, X } from 'lucide-react';
import type { ReviewRecord } from '../types';

interface UlasanScreenProps {
  reviews: ReviewRecord[];
  user: User | null;
  defaultName: string;
  reviewModalOpen: boolean;
  reviewPrefillOrderId?: string;
  reviewPrefillService?: string;
  onOpenReviewModal: () => void;
  onCloseReviewModal: () => void;
  onSubmitReview: (data: {
    authorName: string;
    rating: number;
    comment: string;
    orderId: string;
    serviceName: string;
  }) => Promise<boolean>;
  onSignInGoogle: () => Promise<User | null>;
}

const INPUT_CLASS =
  'w-full min-h-[42px] px-3.5 rounded-lg bg-slate-50 dark:bg-[#090d16] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#013880] dark:focus:border-[#EAA32A]';

export function UlasanScreen({
  reviews,
  user,
  defaultName,
  reviewModalOpen,
  reviewPrefillOrderId = '',
  reviewPrefillService = '',
  onOpenReviewModal,
  onCloseReviewModal,
  onSubmitReview,
  onSignInGoogle,
}: UlasanScreenProps) {
  const [name, setName] = useState(defaultName);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const summary = useMemo(() => {
    if (reviews.length === 0) return null;
    const avg = reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length;
    const fiveStarPct = Math.round(
      (reviews.filter((r) => r.rating === 5).length / reviews.length) * 100
    );
    return { avg, count: reviews.length, fiveStarPct };
  }, [reviews]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let activeUser = user;
    if (!activeUser) {
      activeUser = await onSignInGoogle();
      if (!activeUser) return;
    }
    const cleanName = (name || activeUser.displayName || '').trim().slice(0, 60);
    const cleanComment = comment.trim().slice(0, 600);
    if (!cleanName || cleanComment.length < 4) return;

    setSubmitting(true);
    try {
      const ok = await onSubmitReview({
        authorName: cleanName,
        rating,
        comment: cleanComment,
        orderId: reviewPrefillOrderId.slice(0, 40),
        serviceName: reviewPrefillService.slice(0, 60),
      });
      if (ok) {
        setComment('');
        setRating(5);
        onCloseReviewModal();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="animate-fade-in pb-24 lg:pb-12">
      {/* Header */}
      <header className="relative overflow-hidden bg-[#013880] text-white px-5 sm:px-7 py-6 rounded-b-3xl lg:rounded-2xl lg:mx-6 lg:mt-6 border border-transparent lg:border-slate-200/20">
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#012a63] via-[#013880] to-[#001a3d]"
          aria-hidden="true"
        />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide uppercase text-blue-100/90">
              <span className="w-1.5 h-1.5 rounded-full bg-[#EAA32A]" aria-hidden="true" />
              Penilaian Pelanggan
            </p>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight">Ulasan</h1>
            <p className="text-xs sm:text-sm text-blue-100/85 mt-0.5">
              Pengalaman asli dari mahasiswa dan pelanggan MaRide Antar Jemput.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenReviewModal}
            className="h-10 px-4 rounded-xl bg-[#EAA32A] hover:bg-[#d8941e] text-slate-950 text-xs font-bold whitespace-nowrap cursor-pointer shrink-0 transition-colors"
          >
            Tulis Ulasan
          </button>
        </div>
      </header>

      <div className="px-4 sm:px-6 mt-5 space-y-5">
        {/* Highlight & KPI Row */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-7 bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800 flex items-center">
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Cerita jujurmu membuat{' '}
              <strong className="font-bold text-[#013880] dark:text-[#EAA32A]">
                MaRide Antar Jemput
              </strong>{' '}
              terus lebih baik, dan jadi semangat buat para driver yang setiap hari menjemput dan
              mengantar. Terima kasih sudah percaya sama kami.
            </p>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-[#111827] rounded-2xl p-5 border border-slate-200/90 dark:border-slate-800 flex items-center justify-between gap-4">
            {summary ? (
              <>
                <div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Rating Rata-rata
                  </div>
                  <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="text-3xl font-bold text-[#013880] dark:text-[#EAA32A] tabular-nums leading-none">
                      {summary.avg.toFixed(1)}
                    </span>
                    <span className="text-xs font-medium text-slate-400">/ 5.0</span>
                  </div>
                  <div className="flex items-center gap-0.5 mt-1.5 text-[#EAA32A]">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`w-4 h-4 ${
                          n <= Math.round(summary.avg)
                            ? 'fill-current'
                            : 'text-slate-300 dark:text-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="text-right space-y-1 shrink-0">
                  <div className="inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70 tabular-nums">
                    {summary.fiveStarPct}% bintang 5
                  </div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                    dari {summary.count} ulasan
                  </p>
                </div>
              </>
            ) : (
              <div>
                <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
                  Belum ada rating
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Tulis ulasan pertama
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Review Grid */}
        {reviews.length === 0 ? (
          <div className="bg-white dark:bg-[#111827] rounded-2xl p-10 text-center border border-slate-200/90 dark:border-slate-800">
            <MessageSquare className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Belum ada ulasan
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Jadilah yang pertama bercerita tentang layanan kami!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {reviews.map((rev) => (
              <article
                key={rev.id}
                className="bg-white dark:bg-[#111827] rounded-2xl p-4 sm:p-5 border border-slate-200/90 dark:border-slate-800 flex flex-col justify-between"
              >
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  &ldquo;{rev.comment}&rdquo;
                </p>

                <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-[#013880] dark:bg-[#EAA32A] text-white dark:text-slate-950 text-xs font-bold flex items-center justify-center shrink-0">
                      {rev.authorName.trim().charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {rev.authorName}
                      </div>
                      {rev.serviceName && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {rev.serviceName}
                        </div>
                      )}
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/40 dark:text-[#EAA32A] dark:border-amber-800/60 shrink-0 tabular-nums">
                    <Star className="w-3 h-3 fill-current" />
                    {rev.rating}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Rating Modal Sheet */}
      {reviewModalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/60 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSubmit}
            className="w-full sm:max-w-md bg-white dark:bg-[#111827] rounded-t-2xl sm:rounded-2xl border-t sm:border border-slate-200 dark:border-slate-800 overflow-hidden animate-fade-in max-h-[90dvh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Tulis Ulasan
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Gimana pengalamanmu pakai MaRide Antar Jemput?
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseReviewModal}
                aria-label="Tutup form ulasan"
                className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {(reviewPrefillOrderId || reviewPrefillService) && (
                <div className="rounded-lg bg-slate-50 dark:bg-[#090d16] border border-slate-200/80 dark:border-slate-800 px-3 py-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {reviewPrefillService && (
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {reviewPrefillService}
                    </span>
                  )}
                  {reviewPrefillService && reviewPrefillOrderId && ' · '}
                  {reviewPrefillOrderId && <span>{reviewPrefillOrderId}</span>}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Namamu
                </label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama panggilan"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                  Kasih bintang
                </label>
                <div className="flex items-center justify-center gap-1.5 rounded-lg bg-slate-50 dark:bg-[#090d16] border border-slate-200 dark:border-slate-800 py-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      aria-label={`${n} bintang`}
                      className="p-1.5 cursor-pointer transition-transform active:scale-90"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          n <= rating
                            ? 'text-[#EAA32A] fill-current'
                            : 'text-slate-300 dark:text-slate-700'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Ceritakan pengalamanmu
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={4}
                  maxLength={600}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Layanannya gimana? Ada masukan?"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-[#090d16] border border-slate-200 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#013880] dark:focus:border-[#EAA32A]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || comment.trim().length < 4}
                className="w-full min-h-[44px] rounded-lg bg-[#013880] hover:bg-[#00285c] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition-colors"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {user ? 'Kirim Ulasan' : 'Masuk Google & Kirim'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}