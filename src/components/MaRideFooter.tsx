import { Compass, Globe, Mail, MapPin, Phone } from 'lucide-react';

export type MaRideNavTarget =
  | 'home'
  | 'order'
  | 'travel'
  | 'open_trip'
  | 'driver_board'
  | 'account';

interface MaRideFooterProps {
  onNavigate: (target: MaRideNavTarget) => void;
  onOpenGuide?: () => void;
}

const MARIDE_WA_DISPLAY = '0895-2381-9011';
const MARIDE_WA_HREF = 'https://wa.me/6289523819011';
const MARIDE_EMAIL = 'halomaride@gmail.com';
const MARIDE_IG_URL = 'https://www.instagram.com/maride.id';
const MARIDE_TT_URL = 'https://www.tiktok.com/@maride.id';

export function MaRideFooter({ onNavigate, onOpenGuide }: MaRideFooterProps) {
  return (
    <footer className="bg-[#012657] text-slate-200 border-t border-white/10 mt-12 pb-20 lg:pb-0">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8 text-xs">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-white font-extrabold text-sm">
            <Compass className="w-4 h-4 text-[#EAA32A]" />
            <span>MaRide · Antar Jemput &amp; Jasa Lokal</span>
          </div>
          <p className="text-slate-300 leading-relaxed">
            Layanan ojek &amp; anjem, jastip, service motor/HP, open trip, serta
            pemesanan travel terintegrasi di area Malang dan sekitarnya.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <a
              href={MARIDE_IG_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-white font-semibold transition-colors"
            >
              <Globe className="w-3.5 h-3.5 text-[#EAA32A]" />
              <span>Instagram</span>
            </a>
            <a
              href={MARIDE_TT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-white font-semibold transition-colors"
            >
              <Globe className="w-3.5 h-3.5 text-[#EAA32A]" />
              <span>TikTok</span>
            </a>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="text-white font-extrabold uppercase tracking-wider text-[11px]">
            Navigasi
          </div>
          <ul className="grid grid-cols-2 gap-y-2 gap-x-4 text-slate-300">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('home')}
                className="hover:text-[#EAA32A] transition-colors cursor-pointer"
              >
                Beranda
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('travel')}
                className="hover:text-[#EAA32A] transition-colors cursor-pointer"
              >
                Travel &amp; Carter
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('order')}
                className="hover:text-[#EAA32A] transition-colors cursor-pointer"
              >
                Pesan Jasa
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('open_trip')}
                className="hover:text-[#EAA32A] transition-colors cursor-pointer"
              >
                Open Trip
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('driver_board')}
                className="hover:text-[#EAA32A] transition-colors cursor-pointer"
              >
                Portal Partner
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('account')}
                className="hover:text-[#EAA32A] transition-colors cursor-pointer"
              >
                Akun Saya
              </button>
            </li>
            {onOpenGuide && (
              <li className="col-span-2">
                <button
                  type="button"
                  onClick={onOpenGuide}
                  className="hover:text-[#EAA32A] transition-colors cursor-pointer"
                >
                  Panduan &amp; Aturan QRIS / Antre 15 Menit
                </button>
              </li>
            )}
          </ul>
        </div>

        <div className="space-y-2.5">
          <div className="text-white font-extrabold uppercase tracking-wider text-[11px]">
            Kontak Resmi
          </div>
          <div className="space-y-2 text-slate-300">
            <a
              href={MARIDE_WA_HREF}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 hover:text-[#EAA32A] transition-colors"
            >
              <Phone className="w-3.5 h-3.5 text-[#EAA32A] shrink-0" />
              <span>WhatsApp: {MARIDE_WA_DISPLAY}</span>
            </a>
            <a
              href={`mailto:${MARIDE_EMAIL}`}
              className="flex items-center gap-2 hover:text-[#EAA32A] transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-[#EAA32A] shrink-0" />
              <span>{MARIDE_EMAIL}</span>
            </a>
            <div className="flex items-start gap-2">
              <MapPin className="w-3.5 h-3.5 text-[#EAA32A] shrink-0 mt-0.5" />
              <span>Lawang &amp; Singosari, Kab. Malang, Jawa Timur</span>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-3.5 px-4 text-center text-[11px] text-slate-400">
        © 2026 MaRide. Seluruh hak cipta dilindungi.
      </div>
    </footer>
  );
}