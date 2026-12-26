import { useMemo, useState } from 'react';
import {
  Bike,
  Car,
  ChevronRight,
  MapPin,
  MessageCircle,
  Search,
  ShoppingBag,
  Star,
  Utensils,
  Wrench,
} from 'lucide-react';
import { HOW_IT_WORKS, SERVICES } from '../lib/constants';
import type { ReviewRecord, ServiceId, TabName } from '../types';
import { BrandMark } from './BrandMark';
import { getServiceTileClasses, ServiceIcon } from './ServiceIcon';

interface HomeScreenProps {
  onOpenOrder: (serviceId: ServiceId) => void;
  onGoTab: (tab: TabName) => void;
  reviews: ReviewRecord[];
  customerName: string;
}

export function HomeScreen({
  onOpenOrder,
  onGoTab,
  reviews,
  customerName,
}: HomeScreenProps) {
  const [query, setQuery] = useState('');

  const filteredServices = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SERVICES;
    return SERVICES.filter(
      (s) =>
        s.label.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        s.tarifLabel.toLowerCase().includes(q)
    );
  }, [query]);

  const topReviews = useMemo(() => {
    return reviews.filter((r) => r.rating >= 4 && r.comment.trim().length > 3).slice(0, 4);
  }, [reviews]);

  return (
    <div className="animate-fade-in pb-24 lg:pb-12">
      {/* Hero Navy Header dengan Video Background */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#013880] to-[#00214d] text-white rounded-b-[28px] lg:rounded-3xl lg:mx-6 lg:mt-6 px-5 sm:px-7 pt-5 pb-16 lg:py-12">
        {/* Video Background */}
        <video
          src="/hero-banner.mp4"
          autoPlay
          loop
          muted
          playsInline
          className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-60"
        />
        {/* Overlay biru gelap agar tulisan putih tetap tajam */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#013880]/75 to-[#00214d]/80"
          aria-hidden="true"
        />

        <div
          className="pointer-events-none absolute -right-12 -top-12 w-48 h-48 rounded-full bg-white/[0.07]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute right-14 bottom-3 w-20 h-20 rounded-full bg-[#EAA32A]/20"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center justify-between lg:hidden mb-5">
          <BrandMark variant="light" size="md" />
          <button
            type="button"
            onClick={() => onGoTab('chat')}
            aria-label="Bantuan WhatsApp"
            className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors cursor-pointer"
          >
            <MessageCircle className="w-5 h-5 text-white" />
          </button>
        </div>

        <div className="relative z-10 lg:grid lg:grid-cols-12 lg:gap-8 lg:items-center">
          <div className="lg:col-span-7">
            <p className="text-xs sm:text-sm font-medium text-blue-100/90">
              Halo, {customerName ? customerName : 'Sobat MaRide'}
            </p>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight mt-1 text-balance leading-tight">
              Mau ke mana hari ini?
            </h1>
            <p className="hidden lg:block text-sm text-blue-100/85 mt-3 max-w-xl leading-relaxed">
              Antar jemput motor &amp; mobil, pesan makanan, jastip kebutuhan kos, dan motor langsung ke lokasi di sekitar kampus Malang.
            </p>
          </div>

          {/* Desktop integrated floating booking card */}
          <div className="hidden lg:block lg:col-span-5">
            <div className="bg-white dark:bg-[#1e293b] text-slate-900 dark:text-slate-100 rounded-2xl p-4 shadow-xl shadow-black/20">
              <button
                type="button"
                onClick={() => onOpenOrder('Ojek Motor')}
                className="w-full flex items-center gap-3 text-left bg-[#f2f5fa] dark:bg-[#0f172a] hover:bg-slate-200/70 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3.5 transition-colors cursor-pointer"
              >
                <MapPin className="w-5 h-5 text-[#EAA32A] shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-bold truncate">Mau dijemput di mana?</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    Isi lokasi jemput &amp; tujuan dengan peta
                  </div>
                </div>
              </button>
              <div className="grid grid-cols-3 gap-2 mt-3">
                <button
                  type="button"
                  onClick={() => onOpenOrder('Ojek Motor')}
                  className="flex items-center justify-center gap-1.5 min-h-[44px] px-2 rounded-xl bg-[#eaf1fa] dark:bg-[#0f172a] text-[#013880] dark:text-[#EAA32A] hover:bg-blue-100 dark:hover:bg-slate-800 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Bike className="w-4 h-4 shrink-0" />
                  Motor
                </button>
                <button
                  type="button"
                  onClick={() => onOpenOrder('Anjem Mobil')}
                  className="flex items-center justify-center gap-1.5 min-h-[44px] px-2 rounded-xl bg-[#eaf1fa] dark:bg-[#0f172a] text-[#013880] dark:text-[#EAA32A] hover:bg-blue-100 dark:hover:bg-slate-800 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Car className="w-4 h-4 shrink-0" />
                  Mobil
                </button>
                <button
                  type="button"
                  onClick={() => onOpenOrder('Jasa Antar Makanan')}
                  className="flex items-center justify-center gap-1.5 min-h-[44px] px-2 rounded-xl bg-[#eaf1fa] dark:bg-[#0f172a] text-[#013880] dark:text-[#EAA32A] hover:bg-blue-100 dark:hover:bg-slate-800 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Utensils className="w-4 h-4 shrink-0" />
                  Makanan
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile/Tablet Floating "Mau dijemput di mana?" Card */}
      <div className="lg:hidden relative z-20 -mt-11 mx-4 sm:mx-6 bg-white dark:bg-[#1e293b] rounded-2xl p-3.5 shadow-lg shadow-[#013880]/15 dark:shadow-black/30">
        <button
          type="button"
          onClick={() => onOpenOrder('Ojek Motor')}
          className="w-full flex items-center gap-3 text-left bg-[#f2f5fa] dark:bg-[#0f172a] border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-3 cursor-pointer"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-[#EAA32A] ring-4 ring-[#EAA32A]/25 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
              Mau dijemput di mana?
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 font-medium truncate">
              Ketuk untuk isi lokasi jemput &amp; tujuan
            </div>
          </div>
        </button>
        <div className="grid grid-cols-3 gap-2 mt-2.5">
          <button
            type="button"
            onClick={() => onOpenOrder('Ojek Motor')}
            className="flex items-center justify-center gap-1.5 min-h-[44px] rounded-xl bg-[#eaf1fa] dark:bg-[#0f172a] text-[#013880] dark:text-[#EAA32A] text-xs font-bold active:scale-[0.98] transition-transform cursor-pointer"
          >
            <Bike className="w-4 h-4 shrink-0" />
            Motor
          </button>
          <button
            type="button"
            onClick={() => onOpenOrder('Anjem Mobil')}
            className="flex items-center justify-center gap-1.5 min-h-[44px] rounded-xl bg-[#eaf1fa] dark:bg-[#0f172a] text-[#013880] dark:text-[#EAA32A] text-xs font-bold active:scale-[0.98] transition-transform cursor-pointer"
          >
            <Car className="w-4 h-4 shrink-0" />
            Mobil
          </button>
          <button
            type="button"
            onClick={() => onOpenOrder('Jasa Antar Makanan')}
            className="flex items-center justify-center gap-1.5 min-h-[44px] rounded-xl bg-[#eaf1fa] dark:bg-[#0f172a] text-[#013880] dark:text-[#EAA32A] text-xs font-bold active:scale-[0.98] transition-transform cursor-pointer"
          >
            <Utensils className="w-4 h-4 shrink-0" />
            Makanan
          </button>
        </div>
      </div>

      {/* Layanan Section */}
      <section className="px-4 sm:px-6 mt-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              Layanan
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pilih layanan sesuai kebutuhan kampus &amp; kosmu
            </p>
          </div>
          <label className="relative flex items-center w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari layanan, misal: AC, makanan"
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#013880]/40 dark:focus:ring-[#EAA32A]/50"
            />
          </label>
        </div>

        {filteredServices.length === 0 ? (
          <div className="bg-white dark:bg-[#1e293b] rounded-2xl p-6 text-center text-sm text-slate-500 dark:text-slate-400">
            Belum ada layanan yang cocok dengan kata kunci &ldquo;{query}&rdquo;.
          </div>
        ) : (
          <div className="grid grid-cols-4 md:grid-cols-8 gap-x-2 gap-y-4">
            {filteredServices.map((svc) => (
              <button
                key={svc.id}
                type="button"
                onClick={() => onOpenOrder(svc.id)}
                className="group flex flex-col items-center gap-2 min-h-[44px] p-1 rounded-2xl transition-transform active:scale-95 cursor-pointer"
              >
                <span
                  className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl flex items-center justify-center shadow-sm border border-[#013880]/[0.06] dark:border-slate-700 transition-transform duration-200 group-hover:-translate-y-0.5 ${getServiceTileClasses(svc.iconName)}`}
                >
                  <ServiceIcon name={svc.iconName} className="w-6 h-6 sm:w-7 sm:h-7" />
                </span>
                <span className="text-[11px] sm:text-xs font-bold text-slate-800 dark:text-slate-200 text-center leading-tight">
                  {svc.label}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Promo Banners */}
      <section className="px-4 sm:px-6 mt-7">
        <div className="flex md:grid md:grid-cols-3 gap-3.5 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1">
          <button
            type="button"
            onClick={() => onOpenOrder('Ojek Motor')}
            className="flex-none w-[84%] sm:w-[68%] md:w-auto snap-center text-left relative overflow-hidden rounded-2xl p-5 min-h-[126px] bg-gradient-to-br from-[#013880] to-[#2563eb] text-white cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <h3 className="text-base sm:text-lg font-extrabold leading-snug max-w-[75%]">
              Telat kelas? Kami jemput.
            </h3>
            <p className="text-xs text-blue-100 mt-1.5 max-w-[75%] font-medium">
              Antar jemput motor &amp; mobil di sekitar kampus
            </p>
            <Bike
              className="w-20 h-20 absolute -right-2 -bottom-2 text-white/20"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => onOpenOrder('Jasa Belanja (Titip Beli)')}
            className="flex-none w-[84%] sm:w-[68%] md:w-auto snap-center text-left relative overflow-hidden rounded-2xl p-5 min-h-[126px] bg-gradient-to-br from-[#d97706] to-[#EAA32A] text-white cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <h3 className="text-base sm:text-lg font-extrabold leading-snug max-w-[75%]">
              Mager keluar kos? Titip aja.
            </h3>
            <p className="text-xs text-amber-50 mt-1.5 max-w-[75%] font-medium">
              Makanan, fotokopi, ATK, dan kebutuhan kos
            </p>
            <ShoppingBag
              className="w-20 h-20 absolute -right-2 -bottom-2 text-white/20"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => onOpenOrder('Ojek Motor')}
            className="flex-none w-[84%] sm:w-[68%] md:w-auto snap-center text-left relative overflow-hidden rounded-2xl p-5 min-h-[126px] bg-gradient-to-br from-[#0f766e] to-[#14b8a6] text-white cursor-pointer transition-transform hover:-translate-y-0.5"
          >
            <h3 className="text-base sm:text-lg font-extrabold leading-snug max-w-[75%]">
              Motor mogok? Kami bantu.
            </h3>
            <p className="text-xs text-teal-50 mt-1.5 max-w-[75%] font-medium">
              Panggil teknisi &amp; bantuan langsung ke lokasi
            </p>
            <Wrench
              className="w-20 h-20 absolute -right-2 -bottom-2 text-white/20"
              aria-hidden="true"
            />
          </button>
        </div>
      </section>

      {/* Cara Order & Kata Mereka (balanced 2-column on desktop) */}
      <div className="px-4 sm:px-6 mt-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Cara Order */}
        <section className="lg:col-span-5">
          <div className="flex items-baseline justify-between mb-3">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              Cara Order
            </h2>
          </div>
          <div className="bg-white dark:bg-[#1e293b] rounded-2xl p-5 shadow-sm border border-slate-100 dark:border-slate-800">
            <ol className="space-y-4">
              {HOW_IT_WORKS.map((step, idx) => (
                <li key={step.title} className="relative flex gap-3.5">
                  {idx < HOW_IT_WORKS.length - 1 && (
                    <span
                      className="absolute left-4 top-9 bottom-[-18px] w-px bg-slate-200 dark:bg-slate-700"
                      aria-hidden="true"
                    />
                  )}
                  <span className="relative z-10 w-8 h-8 rounded-xl bg-[#013880] dark:bg-[#EAA32A] text-white dark:text-[#0f172a] text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                    {idx + 1}
                  </span>
                  <div className="pt-0.5">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {step.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Kata Mereka */}
        <section className="lg:col-span-7">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              Kata Mereka
            </h2>
            <button
              type="button"
              onClick={() => onGoTab('ulasan')}
              className="inline-flex items-center gap-0.5 text-xs font-bold text-[#013880] dark:text-[#EAA32A] hover:underline cursor-pointer whitespace-nowrap"
            >
              Lihat semua
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {topReviews.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
              {topReviews.map((rev) => (
                <article
                  key={rev.id}
                  className="bg-white dark:bg-[#1e293b] rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-slate-800 flex flex-col justify-between"
                >
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                  <div className="flex items-center justify-between gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-[#013880] dark:bg-[#EAA32A] text-white dark:text-[#0f172a] text-[11px] font-bold flex items-center justify-center shrink-0">
                        {rev.authorName.trim().charAt(0).toUpperCase()}
                      </span>
                      <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {rev.authorName}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 dark:text-[#EAA32A] tabular-nums shrink-0">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      {rev.rating}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="bg-white dark:bg-[#1e293b] rounded-2xl p-6 shadow-sm border border-slate-100 dark:border-slate-800 text-center mb-3">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Belum ada ulasan yang ditampilkan
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Jadilah yang pertama membagikan pengalamanmu memakai MaRide Antar Jemput.
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={() => onGoTab('ulasan')}
            className="w-full min-h-[44px] rounded-xl bg-white dark:bg-[#1e293b] border-2 border-[#013880] dark:border-[#EAA32A] text-[#013880] dark:text-[#EAA32A] text-sm font-bold hover:bg-[#eaf1fa] dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Baca &amp; tulis ulasan
          </button>
        </section>
      </div>
    </div>
  );
}