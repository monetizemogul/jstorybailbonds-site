import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const LEGAL_HASHES = new Set(['privacy', 'terms', 'licensing', 'resources', 'disclaimer']);

const ROUTE_TO_SECTION: Record<string, string> = {
  '/calculator': 'calculator',
  '/bail-calculator': 'calculator',
  '/faq': 'faq',
  '/contact': 'contact',
  '/how-it-works': 'how-it-works',
  '/process': 'how-it-works',
  '/service-areas': 'service-areas',
  '/locations': 'service-areas',
};

export default function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const normalizedPath = pathname.replace(/\/+$/, '') || '/';
    const hashId = hash ? hash.replace('#', '').toLowerCase() : '';

    // Opening a legal modal should not scroll the page behind the backdrop.
    if (hashId && LEGAL_HASHES.has(hashId)) {
      return;
    }

    const targetId = hashId || ROUTE_TO_SECTION[normalizedPath] || '';

    if (targetId) {
      let attempts = 0;
      let timerId: number | undefined;

      const tryScroll = () => {
        const element = document.getElementById(targetId);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
        attempts += 1;
        if (attempts < 20) {
          timerId = window.setTimeout(tryScroll, 50);
        }
      };

      requestAnimationFrame(tryScroll);

      return () => {
        if (timerId !== undefined) window.clearTimeout(timerId);
      };
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
}
