import { useState } from 'react';
import {
  ChevronRight,
  Compass,
  Headphones,
  Info,
  MapPin,
  MessageCircle,
  Phone,
  Star,
  X,
} from 'lucide-react';
import { BrandMark } from './BrandMark';

export type MaRideNavTarget =
  | 'home'
  | 'tarif'
  | 'aktivitas'
  | 'ulasan'
  | 'akun'
  | 'chat'
  | 'open-trip'
  | 'service-catalog'
  | 'order-motor'
  | 'order-mobil'
  | 'order-jastip'
  | 'travel'
  | 'open_trip'
  | 'driver_board'
  | 'account'
  | 'order';

export interface MaRideFooterProps {
  onNavigate: (target: MaRideNavTarget) => void;
  onOpenGuide: () => void;
}

type FooterInfoModal = 'dukungan' | 'bantuan' | 'tentang' | null;

const WHATSAPP_DISPLAY = '0857-4582-9104';
const WHATSAPP_URL =
  'https://wa.me/6285745829104?text=' +
  encodeURIComponent('Halo MaRide, saya ingin bertanya.');

export function MaRideFooter({ onNavigate, onOpenGuide }: MaRideFooterProps) {
  const [activeModal, setActiveModal] = useState<FooterInfoModal>(null);

  return (
    <>
      <footer className="mt-10 bg-[#012456] text-slate-100 border-t border-white/10 pb-24 lg:pb-8">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-7 grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-3.5">
            <BrandMark variant="light" size="md" />
            <p className="text-xs sm:text-sm text-blue-100/90 max-w-md leading-relaxed">
              MaRide adalah layanan penyedia jasa.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-blue-200/85">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 border border-white/10">
                <MapPin className="w-3.5 h-3.5 text-[#EAA32A]" />
                Lawang, Singosari &amp; Malang
              </span>
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 border border-white/10 transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-[#EAA32A]" />
                {WHATSAPP_DISPLAY}
              </a>
            </div>
          </div>

          {/* Navigasi */}
          <div className="md:col-span-3 space-y-2.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
              Navigasi
            </h3>
            <ul className="space-y-1.5 text-xs sm:text-sm text-blue-100/85">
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
                  onClick={() => onNavigate('order-motor')}
                  className="hover:text-[#EAA32A] transition-colors cursor-pointer"
                >
                  Antar Jemput Motor
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('order-mobil')}
                  className="hover:text-[#EAA32A] transition-colors cursor-pointer"
                >
                  Carter &amp; Anjem Mobil
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('service-catalog')}
                  className="hover:text-[#EAA32A] transition-colors cursor-pointer"
                >
                  Katalog Service
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('open-trip')}
                  className="hover:text-[#EAA32A] transition-colors cursor-pointer inline-flex items-center gap-1"
                >
                  <Compass className="w-3.5 h-3.5 text-[#EAA32A]" />
                  Open Trip
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('tarif')}
                  className="hover:text-[#EAA32A] transition-colors cursor-pointer"
                >
                  Tarif
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('aktivitas')}
                  className="hover:text-[#EAA32A] transition-colors cursor-pointer"
                >
                  Aktivitas
                </button>
              </li>
            </ul>
          </div>

          {/* Menu Info (Dukungan, Ulasan, Bantuan, Tentang Kami) */}
          <div className="md:col-span-4 space-y-2.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-white">
              Informasi
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setActiveModal('dukungan')}
                className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Headphones className="w-3.5 h-3.5 text-[#EAA32A]" />
                  Dukungan
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-blue-200/70" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('ulasan')}
                className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Star className="w-3.5 h-3.5 text-[#EAA32A]" />
                  Ulasan
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-blue-200/70" />
              </button>

              <button
                type="button"
                onClick={() => setActiveModal('bantuan')}
                className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <MessageCircle className="w-3.5 h-3.5 text-[#EAA32A]" />
                  Bantuan
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-blue-200/70" />
              </button>

              <button
                type="button"
                onClick={() => setActiveModal('tentang')}
                className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-semibold text-white transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-[#EAA32A]" />
                  Tentang Kami
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-blue-200/70" />
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-blue-200/80">
          <span>@2024 MaRide</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveModal('bantuan')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Bantuan
            </button>
            <button
              type="button"
              onClick={() => setActiveModal('dukungan')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Dukungan
            </button>
            <button
              type="button"
              onClick={() => setActiveModal('tentang')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Tentang Kami
            </button>
          </div>
        </div>
      </footer>

      {/* Modal Isi Menu (baru muncul saat diklik) */}
      {activeModal && (
        <div
          className="fixed inset-0 z-[95] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
              <h2 className="text-base font-extrabold text-[#013880] dark:text-[#EAA32A]">
                {activeModal === 'tentang' && 'Tentang Kami'}
                {activeModal === 'dukungan' && 'Dukungan MaRide'}
                {activeModal === 'bantuan' && 'Bantuan MaRide'}
              </h2>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                aria-label="Tutup"
                className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeModal === 'tentang' && (
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200 py-2">
                Berdiri sejak 2024
              </p>
            )}

            {activeModal === 'dukungan' && (
              <div className="space-y-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                <p>
                  Butuh dukungan kendala order, verifikasi QRIS, atau kemitraan? Hubungi tim MaRide.
                </p>
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center w-full h-10 rounded-xl bg-[#013880] hover:bg-[#00285c] text-white font-bold transition-colors"
                >
                  Chat WhatsApp Dukungan ({WHATSAPP_DISPLAY})
                </a>
              </div>
            )}

            {activeModal === 'bantuan' && (
              <div className="space-y-3 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>Pilih layanan di Beranda lalu isi titik jemput &amp; tujuan.</li>
                  <li>Untuk servis HP &amp; motor, booking dulu dan pembayaran mengikuti nota setelah selesai.</li>
                  <li>Pantau status driver &amp; chat nota di tab Aktivitas.</li>
                </ul>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveModal(null);
                      onOpenGuide();
                    }}
                    className="h-10 rounded-xl border border-slate-300 dark:border-slate-700 font-bold transition-colors cursor-pointer"
                  >
                    Panduan Order
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveModal(null);
                      onNavigate('chat');
                    }}
                    className="h-10 rounded-xl bg-[#EAA32A] hover:bg-[#d99520] text-slate-950 font-extrabold transition-colors cursor-pointer"
                  >
                    Chat Bantuan
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}