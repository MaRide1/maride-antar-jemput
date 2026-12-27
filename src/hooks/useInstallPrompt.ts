import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

// Simpan event di level module agar tidak hilang walau AkunScreen belum dibuka
let globalDeferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    globalDeferredPrompt = e as BeforeInstallPromptEvent;
    notifyListeners();
  });

  window.addEventListener('appinstalled', () => {
    globalDeferredPrompt = null;
    notifyListeners();
  });
}

export function useInstallPrompt() {
  const [, forceUpdate] = useState(0);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  const isIosSafari =
    typeof navigator !== 'undefined' &&
    /iphone|ipad|ipod/i.test(navigator.userAgent) &&
    !/crios|fxios|edgios/i.test(navigator.userAgent);

  useEffect(() => {
    const checkStandalone = () => {
      const standalone =
        window.matchMedia('(display-mode: standalone)').matches ||
        Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
      setIsInstalled(standalone);
    };

    const handleChange = () => forceUpdate((n) => n + 1);
    listeners.add(handleChange);
    checkStandalone();

    const mq = window.matchMedia('(display-mode: standalone)');
    mq.addEventListener('change', checkStandalone);

    return () => {
      listeners.delete(handleChange);
      mq.removeEventListener('change', checkStandalone);
    };
  }, []);

  const promptInstall = async (): Promise<'accepted' | 'dismissed' | 'ios' | 'unavailable'> => {
    if (isInstalled) return 'accepted';
    if (globalDeferredPrompt) {
      setIsInstalling(true);
      try {
        await globalDeferredPrompt.prompt();
        const choice = await globalDeferredPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          globalDeferredPrompt = null;
          notifyListeners();
        }
        return choice.outcome;
      } finally {
        setIsInstalling(false);
      }
    }
    if (isIosSafari) return 'ios';
    return 'unavailable';
  };

  return {
    canPromptInstall: Boolean(globalDeferredPrompt),
    isInstalled,
    isInstalling,
    isIosSafari,
    promptInstall,
  };
}