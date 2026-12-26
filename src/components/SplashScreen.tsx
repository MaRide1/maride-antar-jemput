import { useEffect, useState } from 'react';
import { BrandMark } from './BrandMark';

export function SplashScreen() {
  const [phase, setPhase] = useState<'visible' | 'exiting' | 'gone'>('visible');

  useEffect(() => {
    const t1 = window.setTimeout(() => setPhase('exiting'), 550);
    const t2 = window.setTimeout(() => setPhase('gone'), 980);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  if (phase === 'gone') return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-gradient-to-br from-[#013880] to-[#00214d] text-white ${
        phase === 'exiting' ? 'animate-splash-exit' : ''
      }`}
      aria-hidden="true"
    >
      <div className="flex flex-col items-center gap-3">
        <BrandMark variant="light" size="lg" />
        <p className="text-sm font-medium text-blue-100/90">Partner aktivitas kampus</p>
      </div>
    </div>
  );
}
