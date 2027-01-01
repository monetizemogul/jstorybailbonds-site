import { Phone } from 'lucide-react';
import { BUSINESS } from '../config/business';

export default function StickyCallBanner() {
  return (
    <aside
      aria-label="24/7 emergency call bar"
      className="fixed bottom-0 left-0 right-0 z-[60] bg-brand-surface/95 backdrop-blur-md text-white px-4 py-2.5 shadow-[0_-10px_30px_rgba(0,0,0,0.45)] flex items-center justify-center gap-3 sm:gap-5 border-t border-brand-primary/40 animate-slide-up-delayed"
    >
      <span className="hidden sm:inline text-xs uppercase tracking-widest font-black text-white">
        Need Immediate Help?
      </span>
      <a
        href={BUSINESS.phone.href}
        className="flex items-center justify-center gap-2 bg-brand-accent text-black px-5 sm:px-6 py-2 min-h-[40px] rounded-full font-black uppercase tracking-wider text-xs sm:text-sm hover:bg-brand-accent-light active:scale-[0.98] transition-all shadow-lg w-full sm:w-auto max-w-xs sm:max-w-none"
      >
        <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Call 24/7: {BUSINESS.phone.display}</span>
      </a>
    </aside>
  );
}
