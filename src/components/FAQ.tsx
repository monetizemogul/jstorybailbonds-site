import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../lib/utils';
import { HOME_FAQS } from '../config/business';

export default function FAQ() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="faq" className="py-32 bg-brand-bg">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-20">
          <span className="text-[10px] uppercase font-bold tracking-[0.3em] text-brand-primary mb-4 block">Information Center</span>
          <h2 className="font-serif text-4xl md:text-5xl font-normal text-white">
            Common <span className="text-gradient-gold italic font-bold">Inquiries</span>
          </h2>
        </div>

        <div className="space-y-4">
          {HOME_FAQS.map((faq, idx) => (
            <div 
              key={idx} 
              className="border border-brand-border bg-brand-surface/50 overflow-hidden"
            >
              <button 
                onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
                aria-expanded={openIdx === idx}
                aria-controls={`faq-answer-${idx}`}
                className="w-full flex items-center justify-between p-8 text-left hover:bg-white/5 transition-all outline-none"
              >
                <span className="text-sm font-bold text-white uppercase tracking-widest">{faq.question}</span>
                <div className={cn("transition-transform duration-300 text-brand-primary", openIdx === idx ? "rotate-180" : "")}>
                  <ChevronDown className="w-5 h-5" />
                </div>
              </button>
              <div
                id={`faq-answer-${idx}`}
                className={cn(
                  "grid transition-[grid-template-rows,opacity] duration-300 ease-in-out overflow-hidden border-brand-border",
                  openIdx === idx ? "grid-rows-[1fr] opacity-100 border-t" : "grid-rows-[0fr] opacity-0"
                )}
              >
                <div className="overflow-hidden">
                  <div className="px-8 pb-8 text-brand-text-dim text-sm leading-relaxed pt-6 font-light">
                    {faq.answer}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-16 pt-12 border-t border-brand-border/40 text-center">
          <p className="text-xs uppercase tracking-widest font-bold text-brand-accent mb-4">Official Judicial Resources</p>
          <div className="flex flex-wrap justify-center gap-x-8 gap-y-4 text-xs text-brand-text-dim">
            <a href="https://www.courts.mo.gov/" target="_blank" rel="noopener noreferrer" className="hover:text-brand-primary underline transition-colors">
              Missouri Case.net (Official Court Case Lookup)
            </a>
            <a href="https://dci.mo.gov/" target="_blank" rel="noopener noreferrer" className="hover:text-brand-primary underline transition-colors">
              Missouri Department of Commerce & Insurance
            </a>
            <a href="https://revisor.mo.gov/main/Home.aspx" target="_blank" rel="noopener noreferrer" className="hover:text-brand-primary underline transition-colors">
              Missouri Revised Statutes (Bail Regulations)
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
