import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Shield, Scale, FileText, Landmark } from 'lucide-react';

import { BUSINESS } from '../config/business';

interface LegalModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'privacy' | 'terms' | 'licensing' | 'resources' | null;
}

const LEGAL_CONTENT = {
  privacy: {
    title: 'Privacy Charter',
    icon: <Shield className="w-8 h-8 text-brand-accent" />,
    content: `
      ${BUSINESS.legalName} respects the privacy of our clients and handles inquiry details discreetly.
      We do not sell personal client information to third parties. Information may be disclosed only as
      necessary to process a bail bond, comply with court or statutory obligations, or respond to lawful orders.

      Our general privacy practices include:
      - Collecting only the contact and booking details needed to assist with your bail inquiry.
      - Limiting access to inquiry details to authorized personnel handling your request.
      - Communicating directly via phone (${BUSINESS.phone.display}) or email (${BUSINESS.email}) regarding your bond.
    `
  },
  terms: {
    title: 'Terms of Engagement',
    icon: <FileText className="w-8 h-8 text-brand-accent" />,
    content: `
      Engaging ${BUSINESS.legalName} is subject to a written bail bond agreement and the following general terms:
      - Bail bond premiums in Missouri are typically 10% of the total bail amount set by the court.
      - Collateral requirements, if any, are evaluated on a case-by-case basis before signing.
      - The indemnitor (co-signer) is responsible for helping ensure the defendant appears at all scheduled court dates.
      - Premiums are generally non-refundable once the bond is posted and the defendant is released.
      - ${BUSINESS.releaseTimelineNote}
    `
  },
  licensing: {
    title: 'Licensing Verification',
    icon: <Scale className="w-8 h-8 text-brand-accent" />,
    content: `
      Bail bond agents and agencies operating in Missouri are regulated by the ${BUSINESS.licensing.regulatorName}.

      To independently verify current licensing status, license holder name, license type, and standing for any Missouri bail bond agent or agency, visit the official state regulator portal at:
      ${BUSINESS.licensing.regulatorUrl}

      Primary counties served by ${BUSINESS.legalName} (${BUSINESS.serviceAreaShortLabel}):
      ${BUSINESS.primaryCountyNames.map(name => `- ${name}`).join('\n      ')}

      For direct verification requests or bond questions, call ${BUSINESS.phone.display} or email ${BUSINESS.email}.
    `
  },
  resources: {
    title: 'Judicial Resources',
    icon: <Landmark className="w-8 h-8 text-brand-accent" />,
    content: `
      Public judicial and detention resources for Missouri residents:
      - Missouri Case.net: Public court case lookup by name or case number.
      - Washington County Jail: 116 W High St, Potosi, MO 63664.
      - St. Francois County Detention Center: 1550 Doubet Rd, Farmington, MO 63640.
      - Iron County Jail: 220 S Main St, Ironton, MO 63650.

      Note: ${BUSINESS.legalDisclaimer}
    `
  },
  disclaimer: {
    title: 'Legal Disclaimer',
    icon: <Scale className="w-8 h-8 text-brand-accent" />,
    content: `
      ${BUSINESS.legalName} is a bail bond agency, not a law firm.

      Our services are strictly limited to bail bond assistance and general information about the bail process.

      CRITICAL NOTICE:
      - We do NOT provide legal advice.
      - We do NOT provide legal or attorney representation.
      - Information provided by our agents, AI assistant, or website must not be construed as legal counsel.

      If you need legal advice, defense strategy, or court representation, please consult a licensed Missouri attorney.
    `
  }
};

export default function LegalModals() {
  const [modalType, setModalType] = useState<'privacy' | 'terms' | 'licensing' | 'resources' | 'disclaimer' | null>(null);

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      if (['privacy', 'terms', 'licensing', 'resources', 'disclaimer'].includes(hash)) {
        setModalType(hash as any);
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    handleHashChange(); // Check initial hash

    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const closeModal = () => {
    setModalType(null);
    window.history.pushState("", document.title, window.location.pathname + window.location.search);
  };

  return (
    <AnimatePresence>
      {modalType && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeModal}
            className="absolute inset-0 bg-brand-bg/95 backdrop-blur-md"
          />
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            className="relative w-full max-w-2xl bg-brand-muted border border-brand-border p-8 md:p-12 shadow-2xl"
          >
            <button 
              onClick={closeModal}
              aria-label="Close modal dialogue"
              className="absolute top-6 right-6 text-gray-500 hover:text-white transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="flex flex-col items-center text-center">
              <div className="mb-6 p-4 rounded-full border border-brand-border bg-brand-bg/50">
                {LEGAL_CONTENT[modalType].icon}
              </div>
              <h2 id="modal-title" className="text-3xl font-serif text-white italic font-bold mb-8 italic underline decoration-brand-accent/30 underline-offset-8">
                {LEGAL_CONTENT[modalType].title}
              </h2>
              <div className="text-brand-text-dim leading-relaxed space-y-4 text-left whitespace-pre-line font-light">
                {LEGAL_CONTENT[modalType].content}
              </div>
            </div>

            <div className="mt-12 pt-8 border-t border-brand-border flex justify-center">
              <button 
                onClick={closeModal}
                className="bg-brand-accent text-black px-8 py-3 text-xs font-bold uppercase tracking-widest hover:bg-brand-accent/80 transition-all active:scale-95"
              >
                Acknowledge & Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
