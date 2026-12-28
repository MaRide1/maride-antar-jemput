import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, Copy, QrCode, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { formatRupiah } from '../lib/constants';
import { generateDynamicQris, STATIC_QRIS } from '../lib/qris';
import type { OrderRecord } from '../types';

interface QrisInfoModalProps {
  open: boolean;
  order: OrderRecord | null;
  qrisImageUrl?: string;
  onClose: () => void;
}

const DEFAULT_QRIS_IMAGE_URL = '/qris-maride.jpg';

function getStatusMeta(status?: OrderRecord['qrisPaymentStatus']) {
  if (status === 'verified') {
    return {
      label: 'Terverifikasi',
      className:
        'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/70',
    };
  }
  if (status === 'buyer_claimed') {
    return {
      label: 'Menunggu Cek QRIS',
      className:
        'bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/70',
    };
  }
  return {
    label: 'Belum Bayar',
    className:
      'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-950/40 dark:text-[#EAA32A] dark:border-amber-800/60',
  };
}

export function QrisInfoModal({
  open,
  order,
  qrisImageUrl,
  onClose,
}: QrisInfoModalProps) {
  const [imgBroken, setImgBroken] = useState(false);
  const [copiedKey, setCopiedKey] = useState<'nominal' | 'orderId' | null>(null);

  useEffect(() => {
    if (open) {
      setImgBroken(false);
      setCopiedKey(null);
    }
  }, [open, order?.orderId, qrisImageUrl]);

  const nominalText = useMemo(() => {
    if (!order) return '-';
    return order.priceRaw > 0 ? formatRupiah(order.priceRaw) : order.estimatedPrice;
  }, [order]);

  const dynamicQrisValue = useMemo(() => {
    if (!order || order.priceRaw <= 0) return '';
    if (!STATIC_QRIS || STATIC_QRIS.includes('TEMPEL_STRING_QRIS')) return '';
    try {
      return generateDynamicQris(order.priceRaw);
    } catch {
      return '';
    }
  }, [order]);

  if (!open || !order) return null;

  const resolvedUrl = qrisImageUrl || DEFAULT_QRIS_IMAGE_URL;
  const statusMeta = getStatusMeta(order.qrisPaymentStatus);

  const handleCopy = async (value: string, key: 'nominal' | 'orderId') => {
    const clean = value.trim();
    if (!clean) return;
    try {
      await navigator.clipboard.writeText(clean);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      // ignore clipboard errors on restricted contexts
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Info QRIS order ${order.orderId}`}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 p-4 space-y-3.5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <QrCode className="w-4 h-4 text-[#013880] dark:text-[#EAA32A] shrink-0" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
              QRIS MaRide, Travel &amp; Tur
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center cursor-pointer shrink-0"
            aria-label="Tutup info QRIS"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Status pembayaran QRIS
          </span>
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold ${statusMeta.className}`}
          >
            {statusMeta.label}
          </span>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 p-3 flex flex-col items-center justify-center min-h-[210px] gap-2">
          {dynamicQrisValue ? (
            <>
              <span className="text-[11px] font-bold text-[#013880] dark:text-[#EAA32A]">
                QRIS Dinamis (Nominal Otomatis)
              </span>
              <div className="bg-white p-3 rounded-xl shadow-sm">
                <QRCodeSVG value={dynamicQrisValue} size={184} />
              </div>
            </>
          ) : !imgBroken ? (
            <>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                QRIS Statis (Cadangan)
              </span>
              <img
                src={resolvedUrl}
                alt="Kode QRIS MaRide, Travel & Tur"
                onError={() => setImgBroken(true)}
                className="max-h-56 w-auto rounded-lg object-contain"
              />
            </>
          ) : (
            <div className="text-center space-y-1.5 px-2">
              <AlertTriangle className="w-6 h-6 text-amber-500 mx-auto" />
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                Gambar QRIS belum terbaca di <code>{resolvedUrl}</code>
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Pastikan <code>public/qris-maride.jpg</code> sudah di-commit dan ter-deploy.
              </p>
            </div>
          )}
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 p-3 space-y-2 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500 dark:text-slate-400">ID Order</span>
            <button
              type="button"
              onClick={() => handleCopy(order.orderId, 'orderId')}
              className="inline-flex items-center gap-1 font-mono font-bold text-slate-900 dark:text-white hover:text-[#013880] dark:hover:text-[#EAA32A] cursor-pointer"
              title="Salin ID Order"
            >
              <span>{order.orderId}</span>
              {copiedKey === 'orderId' ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-slate-400" />
              )}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70 dark:border-slate-800">
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Nominal Acuan</p>
              <p className="text-sm font-extrabold text-[#013880] dark:text-[#EAA32A] tabular-nums">
                {nominalText}
              </p>
            </div>
            {order.priceRaw > 0 && (
              <button
                type="button"
                onClick={() => handleCopy(String(order.priceRaw), 'nominal')}
                className="h-8 px-2.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                {copiedKey === 'nominal' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Salin Angka</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <p className="text-[11px] text-amber-800 dark:text-[#EAA32A] bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-800/60 rounded-xl px-3 py-2 leading-relaxed">
          {dynamicQrisValue
            ? 'Nominal sudah otomatis terisi dari harga order. Klaim pembayaran & kirim foto nota tetap di room chat pesanan.'
            : 'QRIS statis cadangan: masukkan nominal acuan saat scan (untuk Jastip/Belanja sesuaikan struk/nota). Klaim pembayaran & kirim foto nota tetap di room chat pesanan.'}
        </p>
      </div>
    </div>
  );
}