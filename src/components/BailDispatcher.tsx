import { useState, lazy, Suspense } from 'react';
import { AnimatePresence } from 'motion/react';
import { Smartphone } from 'lucide-react';

const BailDispatcherOverlay = lazy(() => import('./BailDispatcherOverlay'));

export default function BailDispatcher() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button 
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Open Express Bail Dispatcher"
        aria-expanded={isOpen}
        className="fixed bottom-20 left-4 sm:left-6 z-[70] bg-brand-bg text-brand-primary p-4 min-w-[56px] min-h-[56px] rounded-full shadow-[0_0_40px_rgba(0,210,255,0.4)] hover:scale-105 transition-all active:scale-95 group border border-brand-primary/30 flex items-center justify-center"
      >
        <div className="absolute -top-1 -left-1 bg-gradient-purple text-white text-[8px] font-bold px-2 py-1 border border-brand-primary/30 uppercase tracking-widest whitespace-nowrap shadow-lg">
          Express Dispatch
        </div>
        <Smartphone className="w-6 h-6" aria-hidden="true" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <Suspense fallback={null}>
            <BailDispatcherOverlay onClose={() => setIsOpen(false)} />
          </Suspense>
        )}
      </AnimatePresence>
    </>
  );
}
