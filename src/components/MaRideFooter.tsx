import { Compass, Mail, MapPin, Phone } from 'lucide-react';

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

function InstagramGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function TikTokGlyph({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );
}

export function MaRideFooter({ onNavigate, onOpenGuide }: MaRideFooterProps) {
  return (
    <section
      aria-label="Tentang Kami MaRide"
      className="mx-4 sm:mx-6 mt-6 mb-24 lg:mb-10 rounded-2xl bg-[#012657] text-slate-200 border border-white/10 overflow-hidden shadow-sm"
    >
      <div className="px-5 py-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-white font-extrabold text-sm">
            <Compass className="w-4 h-4 text-[#EAA32A]" />
            <span>Tentang Kami · MaRide</span>
          </div>
          <p className="text-slate-300 leading-relaxed">
            Berdiri sejak <strong className="text-white">2024</strong>. Layanan ojek
            &amp; anjem, jastip, service motor/HP, open trip, serta pemesanan
            travel terintegrasi di Lawang, Singosari, dan Malang Raya.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <a
              href={MARIDE_IG_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white font-semibold transition-colors"
            >
              <InstagramGlyph className="w-3.5 h-3.5 text-[#EAA32A]" />
              <span>@maride.id</span>
            </a>
            <a
              href={MARIDE_TT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white font-semibold transition-colors"
            >
              <TikTokGlyph className="w-3.5 h-3.5 text-[#EAA32A]" />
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

      <div className="border-t border-white/10 py-3 px-4 text-center text-[11px] text-slate-400">
        © 2024–2026 MaRide. Berdiri sejak 2024.
      </div>
    </section>
  );
}