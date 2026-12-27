import { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { MessageSquare, Star } from 'lucide-react';
import type { OrderRecord, ReviewRecord } from '../types';
import { ReviewModal } from './ReviewModal';

interface UlasanScreenProps {
  reviews: ReviewRecord[];
  completedOrders: OrderRecord[];
  user: User | null;
  defaultName: string;
  reviewModalOpen: boolean;
  reviewPrefillOrderId?: string;
  reviewPrefillService?: string;
  onOpenReviewModal: () => void;
  onCloseReviewModal: () => void;
  onSubmitReview: (data: {
    authorName: string;
    isAnonymousAuthor: boolean;
    rating: number;
    tags: string[];
    lowRatingReasons: string[];
    comment: string;
    orderId: string;
    serviceName: string;
  }) => Promise<boolean>;
  onToast: (msg: string) => void;
}

export function UlasanScreen({
  reviews,
  completedOrders,
  user,
  defaultName,
  reviewModalOpen,
  reviewPrefillOrderId = '',
  reviewPrefillService = '',
  onOpenReviewModal,
  onCloseReviewModal,
  onSubmitReview,
  onToast,
}: UlasanScreenProps) {
  const [selectedServiceFilter, setSelectedServiceFilter] = useState<string>('ALL');

  const summary = useMemo(() => {
    if (reviews.length === 0) return null;
    const avg = reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length;
    const fiveStarPct = Math.round(
      (reviews.filter((r) => r.rating === 5).length / reviews.length) * 100
    );
    return { avg, count: reviews.length, fiveStarPct };
  }, [reviews]);

  const serviceOptions = useMemo(() => {
    const set = new Set<string>();
    for (const r of reviews) {
      if (r.serviceName) set.add(r.serviceName);
    }
    return ['ALL', ...Array.from(set)];
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    if (selectedServiceFilter === 'ALL') return reviews;
    return reviews.filter((r) => r.serviceName === selectedServiceFilter);
  }, [reviews, selectedServiceFilter]);

  const effectiveDefaultName = useMemo(() => {
    if (defaultName.trim()) return defaultName.trim();
    if (user?.displayName?.trim()) return user.displayName.trim();
    return 'Pelanggan';
  }, [defaultName, user]);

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
              mengantar. Ulasan hanya terbuka untuk pesanan yang sudah selesai.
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
                  Tulis ulasan pertama setelah order selesai
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Service Filter */}
        {serviceOptions.length > 2 && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {serviceOptions.map((svc) => {
              const active = selectedServiceFilter === svc;
              return (
                <button
                  key={svc}
                  type="button"
                  onClick={() => setSelectedServiceFilter(svc)}
                  className={`flex-none px-3 py-1.5 rounded-full text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#013880] text-white border-[#013880] dark:bg-[#EAA32A] dark:text-slate-950 dark:border-[#EAA32A]'
                      : 'bg-white dark:bg-[#111827] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {svc === 'ALL' ? 'Semua Layanan' : svc}
                </button>
              );
            })}
          </div>
        )}

        {/* Review Grid */}
        {filteredReviews.length === 0 ? (
          <div className="bg-white dark:bg-[#111827] rounded-2xl p-10 text-center border border-slate-200/90 dark:border-slate-800">
            <MessageSquare className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Belum ada ulasan
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Selesaikan pesananmu lalu bagikan pengalaman pertama!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredReviews.map((rev) => {
              const isAnon = Boolean(rev.isAnonymousAuthor);
              const displayedAuthor = isAnon ? 'Anonim' : rev.authorName || 'Pelanggan';
              const tags = rev.tags ?? [];
              const lowReasons = rev.lowRatingReasons ?? [];

              return (
                <article
                  key={rev.id}
                  className="bg-white dark:bg-[#111827] rounded-2xl p-4 sm:p-5 border border-slate-200/90 dark:border-slate-800 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    {tags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {tags.map((tag) => (
                          <span
                            key={tag}
                            className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-blue-50 text-[#013880] border border-blue-200/70 dark:bg-blue-950/50 dark:text-blue-200 dark:border-blue-800/60"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    {rev.comment && (
                      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        &ldquo;{rev.comment}&rdquo;
                      </p>
                    )}

                    {lowReasons.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {lowReasons.map((reason) => (
                          <span
                            key={reason}
                            className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200/80 dark:bg-rose-950/40 dark:text-rose-200 dark:border-rose-800/60"
                          >
                            {reason}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-[#013880] dark:bg-[#EAA32A] text-white dark:text-slate-950 text-xs font-bold flex items-center justify-center shrink-0">
                        {isAnon ? '?' : displayedAuthor.trim().charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {displayedAuthor}
                          </span>
                          {isAnon && (
                            <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 shrink-0">
                              Anonim
                            </span>
                          )}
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
              );
            })}
          </div>
        )}
      </div>

      <ReviewModal
        open={reviewModalOpen}
        completedOrders={completedOrders}
        initialOrderId={reviewPrefillOrderId}
        initialServiceName={reviewPrefillService}
        defaultName={effectiveDefaultName}
        onClose={onCloseReviewModal}
        onSubmit={async (payload) => {
          const ok = await onSubmitReview({
            authorName: payload.authorName,
            isAnonymousAuthor: payload.isAnonymousAuthor,
            rating: payload.rating,
            tags: payload.tags,
            lowRatingReasons: payload.lowRatingReasons,
            comment: payload.comment,
            orderId: payload.orderId.slice(0, 40),
            serviceName: payload.serviceName.slice(0, 60),
          });
          return ok;
        }}
        onToast={onToast}
      />
    </div>
  );
}