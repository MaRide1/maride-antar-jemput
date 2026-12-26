import { ChevronRight, MessageCircle } from 'lucide-react';
import { WA_ADMIN_1, WA_ADMIN_2 } from '../lib/constants';

export function ChatScreen() {
  return (
    <div className="animate-fade-in pb-24 lg:pb-12">
      <div className="bg-[#013880] text-white px-5 sm:px-7 py-5 lg:rounded-t-3xl lg:mx-6 lg:mt-6">
        <h1 className="text-lg sm:text-xl font-extrabold">Bantuan</h1>
        <p className="text-xs sm:text-sm text-blue-100/90 mt-1">
          Ada kendala atau mau tanya-tanya? Hubungi admin kami lewat WhatsApp.
        </p>
      </div>

      <div className="px-4 sm:px-6 mt-5 max-w-2xl space-y-3">
        <a
          href={`https://wa.me/${WA_ADMIN_1}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3.5 p-4 bg-white dark:bg-[#1e293b] rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 hover:border-[#25D366] transition-colors"
        >
          <span className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-[#25D366] flex items-center justify-center shrink-0">
            <MessageCircle className="w-5 h-5" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              {WA_ADMIN_2 ? 'Chat Admin 1' : 'Chat Admin'}
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              WhatsApp · {WA_ADMIN_1.replace(/^62/, '0').replace(/^(\d{4})(\d{4})(\d+)$/, '$1-$2-$3')}
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
        </a>

        {WA_ADMIN_2 && (
          <a
            href={`https://wa.me/${WA_ADMIN_2}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3.5 p-4 bg-white dark:bg-[#1e293b] rounded-2xl shadow-sm border border-slate-100 dark:border-slate-800 hover:border-[#128C7E] transition-colors"
          >
            <span className="w-11 h-11 rounded-xl bg-teal-50 dark:bg-teal-950/50 text-[#128C7E] flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                Chat Admin 2
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                WhatsApp · {WA_ADMIN_2.replace(/^62/, '0').replace(/^(\d{4})(\d{4})(\d+)$/, '$1-$2-$3')}
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </a>
        )}
      </div>
    </div>
  );
}
