import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { X, Shield, Scale, FileText, Landmark } from 'lucide-react';

import { BUSINESS } from '../config/business';

type LegalModalKey = 'privacy' | 'terms' | 'licensing' | 'resources' | 'disclaimer';
const VALID_MODAL_KEYS: LegalModalKey[] = ['privacy', 'terms', 'licensing', 'resources', 'disclaimer'];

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
      - ${BUSINESS.pricingPolicy.typicalRateNote}
      - ${BUSINESS.pricingPolicy.smallBondStatuteNote}
      - ${BUSINESS.pricingPolicy.paymentPlanNote}
      - Collateral requirements, if any, are evaluated on a case-by-case basis before signing.
      - The indemnitor (co-signer) is responsible for helping ensure the defendant appears at all scheduled court dates.
      - Commercial bail bond premiums are generally non-refundable once the bond is posted and the defendant is released.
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
      Public judicial, regulatory, and detention resources for Missouri residents:
      - Missouri Courts & Case.net: https://www.courts.mo.gov/
      - Missouri Department of Commerce and Insurance (DCI): https://insurance.mo.gov/
      - Missouri Revised Statutes (RSMo § 324.2166): https://revisor.mo.gov/main/OneSection.aspx?section=324.2166
      - Washington County Jail: 116 W High St, Potosi, MO 63664 | (573) 438-5478
      - St. Francois County Detention Center: 1550 Doubet Rd, Farmington, MO 63640 | (573) 756-3252
      - Iron County Jail: 220 South Shepherd St, Ironton, MO 63650 | (573) 546-7321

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
  const location = useLocation();
  const navigate = useNavigate();

  const hashKey = location.hash.replace('#', '').toLowerCase();
  const pathKey = location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  const modalType: LegalModalKey | null = VALID_MODAL_KEYS.includes(hashKey as LegalModalKey)
    ? (hashKey as LegalModalKey)
    : VALID_MODAL_KEYS.includes(pathKey as LegalModalKey)
      ? (pathKey as LegalModalKey)
      : null;

  const closeModal = () => {
    const nextPath = VALID_MODAL_KEYS.includes(pathKey as LegalModalKey) ? '/' : location.pathname;
    navigate({ pathname: nextPath, search: location.search, hash: '' }, { replace: true });
  };

  useEffect(() => {
    if (!modalType) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalType]);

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
            className="relative w-full max-w-2xl max-h-[85vh] overflow-y-auto bg-brand-surface border border-brand-primary/30 p-6 sm:p-10 md:p-12 shadow-2xl"
          >
            <button 
              type="button"
              onClick={closeModal}
              aria-label="Close modal dialogue"
              className="absolute top-5 right-5 p-2 text-brand-text-dim hover:text-white transition-colors"
            >
              <X className="w-6 h-6" aria-hidden="true" />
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
