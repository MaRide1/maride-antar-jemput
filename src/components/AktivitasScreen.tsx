import {
  Check,
  Clock,
  MessageCircle,
  QrCode,
  RefreshCw,
  RotateCcw,
  Star,
  X,
} from 'lucide-react';
import { buildWhatsAppOrderText, WA_ADMIN_1 } from '../lib/constants';
import type { OrderRecord, OrderStage, ServiceId } from '../types';

interface AktivitasScreenProps {
  orders: OrderRecord[];
  isSignedIn: boolean;
  unreadChatByOrderId?: Record<string, number>;
  onRefresh: () => void;
  onCancelOrder: (order: OrderRecord) => void;
  onReviewOrder: (order: OrderRecord) => void;
  onRepeatOrder: (serviceId: ServiceId) => void;
  onSignIn: () => void;
  onOpenChat?: (order: OrderRecord) => void;
  onOpenQris?: (order: OrderRecord) => void;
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

function isQrisRelevantOrder(order: OrderRecord): boolean {
  const hay = `${order.serviceName || ''} ${order.notes || ''} ${
    order.paymentMethod || ''
  }`.toLowerCase();
  return (
    hay.includes('qris') || hay.includes('jastip') || hay.includes('belanja')
  );
}

function getStatusBadge(order: OrderRecord): {
  label: string;
  text: string;
  tone: 'wait' | 'ok' | 'cancel';
} {
  const dr = order.driverName && order.driverName !== '-' ? order.driverName : 'Driver';
  const isRide = /Ojek|Mobil|Anjem/i.test(order.serviceName);
  switch (order.stage) {
    case 'WAIT':
      return {
        label: 'Menunggu',
        text: 'Mencari driver untukmu...',
        tone: 'wait',
      };
    case 'DIAMBIL':
      return {
        label: 'Diambil',
        text: `${dr} sudah mengambil ordermu`,
        tone: 'ok',
      };
    case 'MENUJU LOKASI':
      return {
        label: 'Menuju lokasi',
        text: `${dr} sedang menuju lokasimu`,
        tone: 'ok',
      };
    case 'DALAM PERJALANAN':
      return {
        label: 'Berjalan',
        text: isRide
          ? `Perjalanan bersama ${dr} sedang berlangsung`
          : `${dr} sedang mengerjakan ordermu`,
        tone: 'ok',
      };
    case 'SELESAI':
      return {
        label: 'Selesai',
        text: `Selesai bersama ${dr}${order.completedAt ? ` · ${order.completedAt}` : ''}`,
        tone: 'ok',
      };
    case 'BATAL':
      return {
        label: 'Dibatalkan',
        text: 'Pesanan dibatalkan',
        tone: 'cancel',
      };
  }
}

export function AktivitasScreen({
  orders,
  isSignedIn,
  unreadChatByOrderId = {},
  onRefresh,
  onCancelOrder,
  onReviewOrder,
  onRepeatOrder,
  onSignIn,
  onOpenChat,
  onOpenQris,
}: AktivitasScreenProps) {
  return (
    <div className="animate-fade-in pb-24 lg:pb-12">
      {/* Header */}
      <header className="relative overflow-hidden bg-[#013880] text-white px-5 sm:px-7 py-6 rounded-b-3xl lg:rounded-2xl lg:mx-6 lg:mt-6 border border-transparent lg:border-slate-200/20">
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#012a63] via-[#013880] to-[#001a3d]"
          aria-hidden="true"
        />
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide uppercase text-blue-100/90">
              <span className="w-1.5 h-1.5 rounded-full bg-[#EAA32A]" aria-hidden="true" />
              Riwayat &amp; Pelacakan
            </p>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight mt-0.5">Aktivitas</h1>
            <p className="text-xs sm:text-sm text-blue-100/85 mt-1">
              Pantau status pesanan dan riwayat perjalananmu.
            </p>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/15 text-xs font-semibold whitespace-nowrap cursor-pointer shrink-0 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Segarkan
          </button>
        </div>
      </header>

      <div className="px-4 sm:px-6 mt-5 space-y-4">
        {!isSignedIn && (
          <div className="bg-white dark:bg-[#111827] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#013880] dark:text-[#EAA32A]">
                Masuk Google untuk sinkronisasi real-time
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                Riwayat pesanan tersimpan lintas perangkat dan status driver ter-update otomatis.
              </p>
            </div>
            <button
              type="button"
              onClick={onSignIn}
              className="h-10 px-4 rounded-xl bg-[#013880] hover:bg-[#00285c] text-white text-xs font-semibold whitespace-nowrap cursor-pointer shrink-0 transition-colors"
            >
              Masuk Google
            </button>
          </div>
        )}

        {orders.length === 0 ? (
          <div className="bg-white dark:bg-[#111827] rounded-2xl p-10 text-center border border-slate-200/80 dark:border-slate-800">
            <Clock className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Belum ada pesanan
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Yuk pesan layanan dari Beranda, riwayatnya nanti muncul di sini.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {orders.map((order) => {
              const statusInfo = getStatusBadge(order);
              const reached = STAGE_INDEX[order.stage] || 1;
              const waMsg = buildWhatsAppOrderText(order);
              const waHref = `https://api.whatsapp.com/send?phone=${WA_ADMIN_1}&text=${encodeURIComponent(waMsg)}`;
              const createdLabel = new Date(order.createdAtMs).toLocaleString('id-ID', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              });
              const canOpenRoomChat =
                Boolean(onOpenChat) &&
                order.source === 'cloud' &&
                order.status !== 'BATAL' &&
                (order.status === 'DIPICKUP' || order.status === 'SELESAI');
              const canOpenQris =
                Boolean(onOpenQris) &&
                order.status !== 'BATAL' &&
                order.qrisPaymentStatus !== 'verified' &&
                isQrisRelevantOrder(order);
              const unreadCount = unreadChatByOrderId[order.orderId] || 0;

              const badgeClasses =
                statusInfo.tone === 'ok'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70'
                  : statusInfo.tone === 'cancel'
                  ? 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/70'
                  : 'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/40 dark:text-[#EAA32A] dark:border-amber-800/60';

              return (
                <article
                  key={order.orderId}
                  className="bg-white dark:bg-[#111827] rounded-2xl p-4 sm:p-5 border border-slate-200/90 dark:border-slate-800 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-white truncate">
                            {order.serviceName}
                          </h2>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap ${badgeClasses}`}
                          >
                            {statusInfo.label}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                          {order.orderId} · {createdLabel}
                          {order.source === 'local' ? ' · Lokal' : ''}
                        </div>
                      </div>
                      <span className="text-sm font-bold text-[#013880] dark:text-[#EAA32A] tabular-nums whitespace-nowrap shrink-0">
                        {order.estimatedPrice}
                      </span>
                    </div>

                    <div className="mt-3.5 rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200/70 dark:border-slate-800 p-3 space-y-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      <p className="truncate">
                        <strong className="font-semibold text-slate-800 dark:text-slate-100">
                          Jemput:
                        </strong>{' '}
                        {order.pickupAddress}
                      </p>
                      {order.destination && order.destination !== '-' && (
                        <p className="truncate">
                          <strong className="font-semibold text-slate-800 dark:text-slate-100">
                            Tujuan:
                          </strong>{' '}
                          {order.destination}
                        </p>
                      )}
                    </div>

                    <p
                      className={`mt-3 text-xs font-semibold ${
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
                                      ? 'bg-emerald-600 text-white'
                                      : current
                                      ? 'bg-[#EAA32A] text-slate-950 animate-step-ring'
                                      : 'bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                                  }`}
                                >
                                  {done ? <Check className="w-3.5 h-3.5" /> : i + 1}
                                </span>
                                <span
                                  className={`text-[10px] font-semibold text-center leading-none ${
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
                                  className={`flex-1 h-[2px] rounded-full mb-4 ${
                                    reached === 5 || i < reached - 1
                                      ? 'bg-emerald-600'
                                      : 'bg-slate-200 dark:bg-slate-800'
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
                  <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2">
                    {canOpenQris && (
                      <button
                        type="button"
                        onClick={() => onOpenQris?.(order)}
                        className="h-10 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/50 dark:hover:bg-amber-950/80 text-amber-900 dark:text-[#EAA32A] border border-amber-200/80 dark:border-amber-800/70 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        <span>
                          {order.qrisPaymentStatus === 'buyer_claimed'
                            ? 'Cek QRIS (Menunggu)'
                            : 'Lihat QRIS'}
                        </span>
                      </button>
                    )}
                    {order.stage === 'SELESAI' && (
                      <button
                        type="button"
                        onClick={() => onReviewOrder(order)}
                        className="flex-1 h-10 px-3 rounded-xl bg-[#013880] hover:bg-[#00285c] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <Star className="w-3.5 h-3.5" />
                        Beri ulasan
                      </button>
                    )}
                    {canOpenRoomChat && (
                      <button
                        type="button"
                        onClick={() => onOpenChat?.(order)}
                        className="h-10 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Chat Driver</span>
                        {unreadCount > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold inline-flex items-center justify-center tabular-nums">
                            {unreadCount > 9 ? '9+' : unreadCount}
                          </span>
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onRepeatOrder(order.serviceName as ServiceId)}
                      className="flex-1 h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Pesan lagi
                    </button>
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-[#013880] dark:text-[#EAA32A] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WA Admin
                    </a>
                    {order.status === 'MENUNGGU DRIVER' && (
                      <button
                        type="button"
                        onClick={() => onCancelOrder(order)}
                        className="h-10 px-3 rounded-xl border border-rose-200 dark:border-rose-800/80 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors"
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