import { ChevronRight, Clock, MessageCircle, ShieldCheck } from 'lucide-react';
import { WA_ADMIN_1, WA_ADMIN_2 } from '../lib/constants';

function formatWaNumber(raw: string): string {
  return raw.replace(/^62/, '0').replace(/^(\d{4})(\d{4})(\d+)$/, '$1-$2-$3');
}

export function ChatScreen() {
  return (
    <div className="animate-fade-in pb-24 lg:pb-12">
      {/* Header */}
      <header className="relative overflow-hidden bg-[#013880] text-white px-5 sm:px-7 py-6 rounded-b-3xl lg:rounded-2xl lg:mx-6 lg:mt-6 border border-transparent lg:border-slate-200/20">
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#012a63] via-[#013880] to-[#001a3d]"
          aria-hidden="true"
        />
        <div className="relative z-10">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide uppercase text-blue-100/90">
            <span className="w-1.5 h-1.5 rounded-full bg-[#EAA32A]" aria-hidden="true" />
            Pusat Bantuan
          </p>
          <h1 className="text-lg sm:text-xl font-bold tracking-tight">Bantuan</h1>
          <p className="text-xs sm:text-sm text-blue-100/85 mt-0.5">
            Ada kendala pesanan, tarif, atau pendaftaran driver? Hubungi admin lewat WhatsApp.
          </p>
        </div>
      </header>

      <div className="px-4 sm:px-6 mt-5 max-w-2xl space-y-4">
        {/* Status Strip */}
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="inline-flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            Admin Resmi MaRide Malang
          </div>
          <div className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400 tabular-nums">
            <Clock className="w-3.5 h-3.5 shrink-0" />
            Respon cepat via WA
          </div>
        </section>

        {/* Contact List */}
        <section className="space-y-1.5">
          <h2 className="px-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Saluran WhatsApp
          </h2>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
            <a
              href={`https://wa.me/${WA_ADMIN_1}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3.5 px-4 py-3.5 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
            >
              <span className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/70 dark:border-emerald-800/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <MessageCircle className="w-5 h-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    {WA_ADMIN_2 ? 'Chat Admin 1' : 'Chat Admin'}
                  </span>
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded border text-[10px] font-semibold bg-blue-50 text-[#013880] border-blue-200/80 dark:bg-blue-950/50 dark:text-[#EAA32A] dark:border-blue-800/70">
                    Utama
                  </span>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                  WhatsApp · {formatWaNumber(WA_ADMIN_1)}
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </a>

            {WA_ADMIN_2 && (
              <a
                href={`https://wa.me/${WA_ADMIN_2}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3.5 px-4 py-3.5 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
              >
                <span className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200/70 dark:border-teal-800/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                  <MessageCircle className="w-5 h-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                    Chat Admin 2
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                    WhatsApp · {formatWaNumber(WA_ADMIN_2)}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
              </a>
            )}
          </div>
        </section>

        {/* Note */}
        <div className="rounded-xl bg-slate-50 dark:bg-[#0b101b] border border-slate-200/80 dark:border-slate-800 px-4 py-3 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          Sertakan <strong className="font-semibold text-slate-700 dark:text-slate-200">ID Order</strong> atau{' '}
          <strong className="font-semibold text-slate-700 dark:text-slate-200">UID Akun</strong> saat melapor agar pengecekan lebih cepat.
        </div>
      </div>
    </div>
  );
}