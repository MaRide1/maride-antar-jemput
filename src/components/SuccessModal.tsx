import { ArrowRight, Bell, CheckCircle2, MessageCircle, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { formatRupiah, WA_ADMIN_1, WA_ADMIN_2 } from '../lib/constants';
import { generateDynamicQris, STATIC_QRIS } from '../lib/qris';

interface SuccessModalProps {
  open: boolean;
  orderId: string;
  priceRaw?: number;
  waText: string;
  savedToCloud: boolean;
  onEnableNotif: () => void;
  onViewActivity: () => void;
  onClose: () => void;
}

export function SuccessModal({
  open,
  orderId,
  priceRaw = 0,
  waText,
  savedToCloud,
  onEnableNotif,
  onViewActivity,
  onClose,
}: SuccessModalProps) {
  if (!open) return null;

  const encoded = encodeURIComponent(waText);
  const url1 = `https://api.whatsapp.com/send?phone=${WA_ADMIN_1}&text=${encoded}`;
  const url2 = `https://api.whatsapp.com/send?phone=${WA_ADMIN_2}&text=${encoded}`;

  const isQrisReady =
    STATIC_QRIS &&
    !STATIC_QRIS.includes('TEMPEL_STRING_QRIS') &&
    priceRaw > 0;
  const dynamicQris = isQrisReady ? generateDynamicQris(priceRaw) : '';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-sm bg-white dark:bg-[#1e293b] rounded-3xl p-6 text-center shadow-2xl animate-fade-in max-h-[92dvh] overflow-y-auto">
        <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-2" />
        <h2 className="text-xl font-extrabold text-[#013880] dark:text-[#EAA32A]">
          Tinggal satu langkah lagi
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
          ID Pesanan: <strong className="text-slate-800 dark:text-slate-200">{orderId}</strong>
          {savedToCloud ? ' · Tersimpan & terlacak' : ' · Tersimpan lokal'}
        </p>

        {/* QRIS Dinamis otomatis */}
        {isQrisReady && (
          <div className="mt-4 p-4 rounded-2xl bg-[#f8fafc] dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#013880] dark:text-[#EAA32A]">
              <QrCode className="w-4 h-4" />
              Scan QRIS (Nominal Otomatis)
            </div>
            <div className="bg-white p-3 rounded-xl inline-block shadow-sm">
              <QRCodeSVG value={dynamicQris} size={180} />
            </div>
            <div className="text-base font-extrabold text-slate-900 dark:text-white tabular-nums">
              {formatRupiah(priceRaw)}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
              Nominal sudah otomatis terisi saat di-scan pakai m-banking / e-wallet. Kirim bukti bayar ke WA admin ya.
            </p>
          </div>
        )}

        <p className="text-sm text-slate-600 dark:text-slate-300 mt-3 mb-4 leading-relaxed">
          Kirim pesananmu ke admin lewat WhatsApp supaya cepat diproses oleh driver.
        </p>

        <div className="space-y-2.5">
          <a
            href={url1}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[46px] rounded-xl bg-[#25D366] hover:bg-[#1fb959] text-white text-sm font-extrabold flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            {WA_ADMIN_2 ? 'Kirim ke Admin 1' : 'Kirim ke Admin'}
          </a>
          {WA_ADMIN_2 && (
            <a
              href={url2}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[46px] rounded-xl bg-[#128C7E] hover:bg-[#0f7367] text-white text-sm font-extrabold flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Kirim ke Admin 2
            </a>
          )}
          <button
            type="button"
            onClick={onEnableNotif}
            className="w-full min-h-[42px] rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            Kabari aku saat driver menjemput
          </button>
        </div>

        <div className="mt-5 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={onViewActivity}
            className="inline-flex items-center gap-1 text-xs font-extrabold text-[#013880] dark:text-[#EAA32A] cursor-pointer"
          >
            Lihat di Aktivitas
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}