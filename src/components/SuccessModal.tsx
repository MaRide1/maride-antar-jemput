import { ArrowRight, Bell, CheckCircle2 } from 'lucide-react';

interface SuccessModalProps {
  open: boolean;
  orderId: string;
  priceRaw?: number;
  waText?: string;
  savedToCloud: boolean;
  onEnableNotif: () => void;
  onViewActivity: () => void;
  onClose: () => void;
}

export function SuccessModal({
  open,
  orderId,
  savedToCloud,
  onEnableNotif,
  onViewActivity,
  onClose,
}: SuccessModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-sm bg-white dark:bg-[#1e293b] rounded-3xl p-6 text-center shadow-2xl animate-fade-in max-h-[92dvh] overflow-y-auto">
        <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-2" />
        <h2 className="text-xl font-extrabold text-[#013880] dark:text-[#EAA32A]">
          Pesanan berhasil dibuat
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
          ID Pesanan:{' '}
          <strong className="text-slate-800 dark:text-slate-200">{orderId}</strong>
          {savedToCloud ? ' · Tersimpan & terlacak' : ' · Tersimpan lokal'}
        </p>

        <p className="text-sm text-slate-600 dark:text-slate-300 mt-3 mb-4 leading-relaxed">
          Notifikasi otomatis sudah diteruskan ke admin. Pantau status driver
          langsung di menu Aktivitas.
        </p>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onViewActivity}
            className="w-full min-h-[46px] rounded-xl bg-[#013880] hover:bg-[#00214d] text-white text-sm font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            Lihat di Aktivitas
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onEnableNotif}
            className="w-full min-h-[42px] rounded-xl bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            Kabari aku saat driver menjemput
          </button>
        </div>

        <div className="mt-5 flex items-center justify-center">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}