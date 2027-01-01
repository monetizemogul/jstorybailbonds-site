import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Share2, Check } from 'lucide-react';
import { cn } from '../lib/utils';
import { useState, useEffect, type MouseEvent } from 'react';
import Logo from './Logo';
import { BUSINESS } from '../config/business';

const NAV_ITEMS = [
  { id: 'how-it-works', label: 'Process', ariaLabel: 'View our step-by-step bail process', accent: true },
  { id: 'service-areas', label: 'Areas', ariaLabel: 'View our service areas in Missouri', accent: false },
  { id: 'calculator', label: 'Calculator', ariaLabel: 'Use bail fee calculator', accent: false },
  { id: 'faq', label: 'FAQ', ariaLabel: 'Read frequently asked bail bond questions', accent: false },
  { id: 'contact', label: 'Contact', ariaLabel: 'Contact bail bond agent', accent: false },
];

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const isHome = location.pathname === '/';
  const [showCopyToast, setShowCopyToast] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleNavClick = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    setMobileOpen(false);
    if (isHome) {
      window.history.replaceState(null, '', '/#' + id);
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else {
      navigate('/#' + id);
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: document.title,
          url: window.location.href,
        });
      } catch (err) {
        console.error('Error sharing:', err);
      }
    } else {
      try {
        await navigator.clipboard.writeText(window.location.href);
        setShowCopyToast(true);
        setTimeout(() => setShowCopyToast(false), 2500);
      } catch (err) {
        console.warn('Could not copy link automatically:', err);
      }
    }
  };

  return (
    <>
      <nav aria-label="Main navigation" className="fixed top-0 left-0 right-0 z-50 bg-brand-surface/95 backdrop-blur-md border-b border-brand-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center gap-3">
              <Link to="/" className="flex items-center group cursor-pointer p-1 border border-brand-primary/20 rounded-sm hover:border-brand-primary/50 transition-all shadow-[0_0_15px_rgba(0,210,255,0.1)]" aria-label="Jody Story Bail Bonds Home">
                <Logo className="w-12 h-12" size={48} priority={true} />
                <div className="ml-2 flex flex-col justify-center">
                  <span className="text-xl font-serif font-black italic text-gradient-teal leading-none logo-shadow tracking-tight">Jody</span>
                  <span className="text-xl font-serif font-black italic text-gradient-gold leading-none logo-shadow tracking-tight">Story</span>
                </div>
              </Link>
              <div className="hidden sm:flex flex-col border-l-2 border-brand-primary/50 pl-3 ml-3">
                <span className="text-[10px] uppercase tracking-[0.4em] text-brand-accent font-black leading-tight">{BUSINESS.serviceAreaLabel}</span>
                <span className="text-[8px] uppercase tracking-[0.2em] text-white font-bold opacity-80">{BUSINESS.tagline}</span>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-10 text-xs uppercase tracking-[0.2em] font-medium">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.id}
                  href={`/#${item.id}`}
                  onClick={(e) => handleNavClick(e, item.id)}
                  className={cn(
                    'transition-colors cursor-pointer',
                    item.accent ? 'text-brand-accent hover:text-white' : 'text-brand-text-dim hover:text-white'
                  )}
                  aria-label={item.ariaLabel}
                >
                  {item.label}
                </a>
              ))}
            </div>

            <div className="flex items-center gap-3 sm:gap-6">
              <button
                onClick={handleShare}
                className="p-2 text-brand-text-dim hover:text-white transition-colors relative"
                aria-label="Share this website link"
              >
                <Share2 className="w-5 h-5" />
              </button>
              <div className="hidden sm:flex flex-col items-end">
                <span className="text-[10px] uppercase text-brand-muted tracking-wider">24/7 Response</span>
                <p className="text-xl font-mono text-brand-accent font-bold leading-none blue-glow">{BUSINESS.phone.compact}</p>
              </div>
              <a
                href={BUSINESS.phone.href}
                className="hidden sm:inline-block bg-brand-accent text-black px-6 py-2.5 rounded-sm text-xs font-bold uppercase tracking-widest hover:bg-brand-accent-light transition-all active:scale-95"
                aria-label={`Call Jody Story Bail Bonds at ${BUSINESS.phone.display}`}
              >
                Call Now
              </a>
              <button
                type="button"
                onClick={() => setMobileOpen((prev) => !prev)}
                className="md:hidden p-2 border border-brand-border text-white hover:text-brand-accent transition-colors rounded-sm"
                aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileOpen}
                aria-controls="mobile-navigation-drawer"
              >
                {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {mobileOpen && (
          <div
            id="mobile-navigation-drawer"
            aria-label="Mobile navigation links"
            className="md:hidden border-t border-brand-border bg-brand-surface px-6 py-6 space-y-4 shadow-2xl"
          >
            <div className="flex flex-col space-y-1">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.id}
                  href={`/#${item.id}`}
                  onClick={(e) => handleNavClick(e, item.id)}
                  className={cn(
                    'py-3 min-h-[44px] flex items-center text-sm uppercase tracking-[0.2em] font-bold border-b border-brand-border/40 transition-colors',
                    item.accent ? 'text-brand-accent hover:text-white' : 'text-brand-text-dim hover:text-white'
                  )}
                >
                  {item.label}
                </a>
              ))}
            </div>
            <a
              href={BUSINESS.phone.href}
              className="block w-full text-center bg-brand-accent text-black px-6 py-3 rounded-sm text-xs font-black uppercase tracking-widest"
            >
              Call 24/7: {BUSINESS.phone.display}
            </a>
          </div>
        )}
      </nav>

      {/* Non-intrusive copy notification feedback */}
      <div
        className={cn(
          'fixed top-24 left-1/2 -translate-x-1/2 z-[100] bg-brand-surface border border-brand-accent/50 text-white px-6 py-3 shadow-[0_0_30px_rgba(255,184,0,0.15)] flex items-center gap-3 transition-all duration-300 ease-out transform pointer-events-none',
          showCopyToast
            ? 'opacity-100 translate-y-0 scale-100'
            : 'opacity-0 -translate-y-4 scale-95'
        )}
        role="status"
      >
        <div className="w-5 h-5 rounded-full bg-brand-accent/10 border border-brand-accent/30 flex items-center justify-center">
          <Check className="w-3 h-3 text-brand-accent" />
        </div>
        <span className="text-[10px] uppercase tracking-widest font-black">Link Saved to Clipboard</span>
      </div>
    </>
  );
}
