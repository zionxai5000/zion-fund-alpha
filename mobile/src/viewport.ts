import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

/** Visible height in CSS pixels. Null off the web, and during the first server render. */
export function useVisualViewportHeight(): number | null {
  const [height, setHeight] = useState<number | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    const apply = () => {
      const viewport = window.visualViewport;
      const next = Math.round(viewport?.height ?? window.innerHeight);
      const top = Math.round(viewport?.offsetTop ?? 0);
      const root = document.documentElement;
      root.style.setProperty('--zion-vvh', `${next}px`);
      root.style.setProperty('--zion-vv-top', `${top}px`);
      const host = document.getElementById('root');
      if (host) {
        host.style.height = `${next}px`;
        host.style.maxHeight = `${next}px`;
      }
      setHeight(next);
    };

    apply();
    const viewport = window.visualViewport;
    viewport?.addEventListener('resize', apply);
    viewport?.addEventListener('scroll', apply);
    window.addEventListener('resize', apply);
    window.addEventListener('orientationchange', apply);
    return () => {
      viewport?.removeEventListener('resize', apply);
      viewport?.removeEventListener('scroll', apply);
      window.removeEventListener('resize', apply);
      window.removeEventListener('orientationchange', apply);
    };
  }, []);

  return height;
}
