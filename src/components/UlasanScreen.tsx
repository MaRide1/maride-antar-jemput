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
    return { avg, count: reviews.length };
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
      <div className="bg-[#013880] text-white px-5 sm:px-7 py-5 lg:rounded-t-3xl lg:mx-6 lg:mt-6">
        <h1 className="text-lg sm:text-xl font-extrabold">Ulasan</h1>
        <p className="text-xs sm:text-sm text-blue-100/90 mt-1">
          Pengalaman asli dari mahasiswa dan pelanggan MaRide Antar Jemput.
        </p>
      </div>

      <div className="px-4 sm:px-6 mt-5 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div className="lg:col-span-8 bg-gradient-to-br from-[#013880] to-[#0a56b8] text-white rounded-2xl p-5 text-sm leading-relaxed font-medium flex items-center">
            <p>
              Cerita jujurmu membuat <strong className="text-[#EAA32A]">MaRide Antar Jemput</strong>{' '}
              terus lebih baik, dan jadi semangat buat para driver yang setiap hari menjemput dan
              mengantar. Terima kasih sudah percaya sama kami.
            </p>
          </div>

          <div className="lg:col-span-4 bg-white dark:bg-[#1e293b] rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
            {summary ? (
              <div>
                <div className="text-3xl font-extrabold text-[#013880] dark:text-[#EAA32A] tabular-nums leading-none">
                  {summary.avg.toFixed(1)}
                </div>
                <div className="flex items-center gap-0.5 mt-1.5 text-amber-500">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`w-4 h-4 ${
                        n <= Math.round(summary.avg)
                          ? 'fill-current'
                          : 'text-slate-300 dark:text-slate-600'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                  dari {summary.count} ulasan
                </p>
              </div>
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

            <button
              type="button"
              onClick={onOpenReviewModal}
              className="min-h-[44px] px-4 rounded-xl border-2 border-[#013880] dark:border-[#EAA32A] text-[#013880] dark:text-[#EAA32A] hover:bg-[#eaf1fa] dark:hover:bg-slate-800 text-xs font-extrabold whitespace-nowrap cursor-pointer shrink-0"
            >
              Tulis Ulasan
            </button>
          </div>
        </div>

        {reviews.length === 0 ? (
          <div className="bg-white dark:bg-[#1e293b] rounded-2xl p-10 text-center border border-slate-100 dark:border-slate-800">
            <MessageSquare className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              Belum ada ulasan
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Jadilah yang pertama bercerita tentang layanan kami!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {reviews.map((rev) => (
              <article
                key={rev.id}
                className="bg-white dark:bg-[#1e293b] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-slate-800 flex flex-col justify-between"
              >
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  &ldquo;{rev.comment}&rdquo;
                </p>
                <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-7 h-7 rounded-full bg-[#013880] dark:bg-[#EAA32A] text-white dark:text-[#0f172a] text-xs font-extrabold flex items-center justify-center shrink-0">
                      {rev.authorName.trim().charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {rev.authorName}
                      </div>
                      {rev.serviceName && (
                        <div className="text-[11px] text-slate-400 truncate">
                          {rev.serviceName}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 text-amber-500 shrink-0 tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    <span className="text-xs font-bold">{rev.rating}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Rating Modal Sheet */}
      {reviewModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSubmit}
            className="w-full sm:max-w-md bg-white dark:bg-[#1e293b] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden animate-fade-in"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <h2 className="text-base font-extrabold text-[#013880] dark:text-[#EAA32A]">
                Tulis Ulasan
              </h2>
              <button
                type="button"
                onClick={onCloseReviewModal}
                aria-label="Tutup form ulasan"
                className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Gimana pengalamanmu pakai MaRide Antar Jemput?
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                  Namamu
                </label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama panggilan"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#f2f5fa] dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-2">
                  Kasih bintang
                </label>
                <div className="flex items-center justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      aria-label={`${n} bintang`}
                      className="p-1.5 cursor-pointer transition-transform active:scale-90"
                    >
                      <Star
                        className={`w-8 h-8 ${
                          n <= rating
                            ? 'text-[#EAA32A] fill-current'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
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
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f2f5fa] dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || comment.trim().length < 4}
                className="w-full min-h-[46px] rounded-xl bg-[#013880] hover:bg-[#00214d] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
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
