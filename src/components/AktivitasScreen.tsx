import { Check, Clock, MessageCircle, RefreshCw, RotateCcw, Star, X } from 'lucide-react';
import { buildWhatsAppOrderText, WA_ADMIN_1 } from '../lib/constants';
import type { OrderRecord, OrderStage, ServiceId } from '../types';

interface AktivitasScreenProps {
  orders: OrderRecord[];
  isSignedIn: boolean;
  onRefresh: () => void;
  onCancelOrder: (order: OrderRecord) => void;
  onReviewOrder: (order: OrderRecord) => void;
  onRepeatOrder: (serviceId: ServiceId) => void;
  onSignIn: () => void;
}

const STEPS: { key: OrderStage; label: string }[] = [
  { key: 'WAIT', label: 'Dipesan' },
  { key: 'DIAMBIL', label: 'Diambil' },
  { key: 'MENUJU LOKASI', label: 'Menuju' },
  { key: 'DALAM PERJALANAN', label: 'Berjalan' },
  { key: 'SELESAI', label: 'Selesai' },
];

const STAGE_INDEX: Record<OrderStage, number> = {
  WAIT: 1,
  DIAMBIL: 2,
  'MENUJU LOKASI': 3,
  'DALAM PERJALANAN': 4,
  SELESAI: 5,
  BATAL: 0,
};

function getStatusText(order: OrderRecord): { text: string; tone: 'wait' | 'ok' | 'cancel' } {
  const dr = order.driverName && order.driverName !== '-' ? order.driverName : 'Driver';
  const isRide = /Ojek|Mobil|Anjem/i.test(order.serviceName);
  switch (order.stage) {
    case 'WAIT':
      return { text: 'Mencari driver untukmu...', tone: 'wait' };
    case 'DIAMBIL':
      return { text: `${dr} sudah mengambil ordermu`, tone: 'ok' };
    case 'MENUJU LOKASI':
      return { text: `${dr} sedang menuju lokasimu`, tone: 'ok' };
    case 'DALAM PERJALANAN':
      return {
        text: isRide
          ? `Perjalanan bersama ${dr} sedang berlangsung`
          : `${dr} sedang mengerjakan ordermu`,
        tone: 'ok',
      };
    case 'SELESAI':
      return {
        text: `Selesai bersama ${dr}${order.completedAt ? ` · ${order.completedAt}` : ''}`,
        tone: 'ok',
      };
    case 'BATAL':
      return { text: 'Pesanan dibatalkan', tone: 'cancel' };
  }
}

export function AktivitasScreen({
  orders,
  isSignedIn,
  onRefresh,
  onCancelOrder,
  onReviewOrder,
  onRepeatOrder,
  onSignIn,
}: AktivitasScreenProps) {
  return (
    <div className="animate-fade-in pb-24 lg:pb-12">
      <div className="bg-[#013880] text-white px-5 sm:px-7 py-5 lg:rounded-t-3xl lg:mx-6 lg:mt-6 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold">Aktivitas</h1>
          <p className="text-xs sm:text-sm text-blue-100/90 mt-1">
            Pantau status pesanan dan riwayat perjalananmu.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-bold whitespace-nowrap cursor-pointer shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Segarkan
        </button>
      </div>

      <div className="px-4 sm:px-6 mt-5 space-y-4">
        {!isSignedIn && (
          <div className="bg-[#eaf1fa] dark:bg-[#1e293b] border border-blue-200 dark:border-slate-700 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-[#013880] dark:text-[#EAA32A]">
                Masuk Google untuk sinkronisasi real-time
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Riwayat pesanan tersimpan lintas perangkat dan status driver ter-update otomatis.
              </p>
            </div>
            <button
              type="button"
              onClick={onSignIn}
              className="min-h-[40px] px-4 rounded-xl bg-[#013880] hover:bg-[#00214d] text-white text-xs font-bold whitespace-nowrap cursor-pointer shrink-0"
            >
              Masuk Google
            </button>
          </div>
        )}

        {orders.length === 0 ? (
          <div className="bg-white dark:bg-[#1e293b] rounded-2xl p-10 text-center border border-slate-100 dark:border-slate-800">
            <Clock className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
              Belum ada pesanan
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Yuk pesan layanan dari Beranda, riwayatnya nanti muncul di sini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {orders.map((order) => {
              const statusInfo = getStatusText(order);
              const reached = STAGE_INDEX[order.stage] || 1;
              const waMsg = buildWhatsAppOrderText(order);
              const waHref = `https://api.whatsapp.com/send?phone=${WA_ADMIN_1}&text=${encodeURIComponent(waMsg)}`;
              const createdLabel = new Date(order.createdAtMs).toLocaleString('id-ID', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <article
                  key={order.orderId}
                  className="bg-white dark:bg-[#1e293b] rounded-2xl p-4 sm:p-5 shadow-sm border border-slate-200/70 dark:border-slate-700/80 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                          {order.serviceName}
                        </h2>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          {order.orderId} · {createdLabel}
                          {order.source === 'local' ? ' · Lokal' : ''}
                        </div>
                      </div>
                      <span className="text-sm font-extrabold text-[#013880] dark:text-[#EAA32A] tabular-nums whitespace-nowrap shrink-0">
                        {order.estimatedPrice}
                      </span>
                    </div>

                    <div className="mt-3 space-y-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      <p>
                        <strong className="text-slate-800 dark:text-slate-100">Jemput:</strong>{' '}
                        {order.pickupAddress}
                      </p>
                      {order.destination && order.destination !== '-' && (
                        <p>
                          <strong className="text-slate-800 dark:text-slate-100">Tujuan:</strong>{' '}
                          {order.destination}
                        </p>
                      )}
                    </div>

                    {/* Plain typographic status line with semantic text color */}
                    <p
                      className={`mt-3 text-xs font-bold ${
                        statusInfo.tone === 'ok'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : statusInfo.tone === 'cancel'
                          ? 'text-rose-700 dark:text-rose-400'
                          : 'text-amber-700 dark:text-[#EAA32A]'
                      }`}
                    >
                      {statusInfo.text}
                    </p>

                    {/* 5-step stepper */}
                    {order.stage !== 'BATAL' ? (
                      <div className="mt-4 flex items-center">
                        {STEPS.map((step, i) => {
                          const done = reached === 5 || i < reached - 1;
                          const current = reached < 5 && i === reached - 1;
                          return (
                            <div key={step.key} className="flex items-center flex-1 last:flex-none">
                              <div className="flex flex-col items-center gap-1 w-12 shrink-0">
                                <span
                                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold transition-colors ${
                                    done
                                      ? 'bg-emerald-500 text-white'
                                      : current
                                      ? 'bg-[#EAA32A] text-[#0f172a] animate-step-ring'
                                      : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400'
                                  }`}
                                >
                                  {done ? <Check className="w-3.5 h-3.5" /> : i + 1}
                                </span>
                                <span
                                  className={`text-[10px] font-bold text-center leading-none ${
                                    done
                                      ? 'text-emerald-700 dark:text-emerald-400'
                                      : current
                                      ? 'text-amber-700 dark:text-[#EAA32A]'
                                      : 'text-slate-400 dark:text-slate-500'
                                  }`}
                                >
                                  {step.label}
                                </span>
                              </div>
                              {i < STEPS.length - 1 && (
                                <span
                                  className={`flex-1 h-[3px] rounded-full mb-4 ${
                                    reached === 5 || i < reached - 1
                                      ? 'bg-emerald-500'
                                      : 'bg-slate-200 dark:bg-slate-700'
                                  }`}
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="mt-2 text-xs text-rose-700 dark:text-rose-400">
                        Pesanan ini dibatalkan. Hubungi admin bila perlu bantuan.
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2">
                    {order.stage === 'SELESAI' && (
                      <button
                        type="button"
                        onClick={() => onReviewOrder(order)}
                        className="flex-1 min-h-[38px] px-3 rounded-xl bg-[#013880] hover:bg-[#00214d] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Star className="w-3.5 h-3.5" />
                        Beri ulasan
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onRepeatOrder(order.serviceName as ServiceId)}
                      className="flex-1 min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Pesan lagi
                    </button>
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-[38px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-[#013880] dark:text-[#EAA32A] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WA Admin
                    </a>
                    {order.status === 'MENUNGGU DRIVER' && (
                      <button
                        type="button"
                        onClick={() => onCancelOrder(order)}
                        className="min-h-[38px] px-3 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <X className="w-3.5 h-3.5" />
                        Batalkan
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
