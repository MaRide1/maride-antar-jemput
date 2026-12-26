import { useEffect, useState } from 'react';

export function SplashScreen() {
  const [phase, setPhase] = useState<'visible' | 'exiting' | 'gone'>('visible');

  useEffect(() => {
    const t1 = window.setTimeout(() => setPhase('exiting'), 1600);
    const t2 = window.setTimeout(() => setPhase('gone'), 2100);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  if (phase === 'gone') return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gradient-to-br from-[#013880] to-[#00214d] text-white px-4 ${
        phase === 'exiting' ? 'animate-splash-exit' : ''
      }`}
      aria-hidden="true"
    >
      <style>{`
        @keyframes marideSlideFromTop {
          0% {
            opacity: 0;
            transform: translateY(-48px) scale(0.92);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @keyframes marideSlideFromBottom {
          0% {
            opacity: 0;
            transform: translateY(40px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-from-top {
          animation: marideSlideFromTop 0.7s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .animate-from-bottom {
          animation: marideSlideFromBottom 0.7s cubic-bezier(0.22, 1, 0.36, 1) 0.15s both;
        }
      `}</style>

      <div className="w-full flex flex-col items-center justify-center text-center">
        <img
          src="/logo.png"
          alt="Logo MaRide"
          className="block mx-auto w-28 h-28 sm:w-32 sm:h-32 object-contain rounded-2xl mb-4 animate-from-top"
        />
        <div className="w-full text-center animate-from-bottom">
          <span className="block text-2xl sm:text-3xl font-extrabold tracking-tight">
            MaRide <span className="text-[#EAA32A]">ANTAR JEMPUT</span>
          </span>
          <p className="text-sm font-medium text-blue-100/90 mt-1.5">
            Partner aktivitas kampus
          </p>
        </div>
      </div>
    </div>
  );
}