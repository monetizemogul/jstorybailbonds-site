import { useState, lazy, Suspense } from 'react';
import { AnimatePresence } from 'motion/react';
import { MessageCircle } from 'lucide-react';

const AIChatOverlay = lazy(() => import('./AIChatOverlay'));

export default function AIChat() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      {/* Floating Button */}
      <button 
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Open AI bail bond assistant"
        aria-expanded={isOpen}
        className="fixed bottom-20 right-4 sm:right-6 z-[70] bg-brand-accent text-black p-4 min-w-[56px] min-h-[56px] rounded-full shadow-2xl hover:scale-105 transition-all active:scale-95 group flex items-center justify-center"
      >
        <div className="absolute -top-1 -left-1 bg-brand-bg text-brand-accent text-[8px] font-bold px-2 py-0.5 border border-brand-accent/30 uppercase tracking-widest">
          Chat
        </div>
        <MessageCircle className="w-6 h-6" aria-hidden="true" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <Suspense fallback={null}>
            <AIChatOverlay onClose={() => setIsOpen(false)} />
          </Suspense>
        )}
      </AnimatePresence>
    </>
  );
}
