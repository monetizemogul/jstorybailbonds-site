import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ShieldCheck, MapPin, Scale, Filter, ChevronDown, ArrowRight } from 'lucide-react';
import { counties as allCounties } from '../pages/counties';
import { BUSINESS } from '../config/business';

export default function WorkRecord() {
  const [selectedCircuit, setSelectedCircuit] = useState<string>('All Circuits');

  const circuits = useMemo(() => {
    const unique = Array.from(new Set(allCounties.map((c) => c.circuit))).sort();
    return ['All Circuits', ...unique];
  }, []);

  const filteredCounties =
    selectedCircuit === 'All Circuits'
      ? allCounties
      : allCounties.filter((c) => c.circuit === selectedCircuit);

  return (
    <section id="work" className="py-24 bg-brand-bg border-y border-brand-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-8">
          <div>
            <span className="text-[10px] uppercase font-bold tracking-[0.3em] text-brand-primary mb-4 block">
              Verified Coverage Directory
            </span>
            <h2 className="font-serif text-4xl md:text-5xl font-normal text-white">
              Primary <span className="text-gradient-gold italic font-bold">Counties Served</span>
            </h2>
          </div>
          <div className="flex flex-col gap-4">
            <p className="text-brand-text-dim max-w-sm text-xs uppercase tracking-widest font-bold leading-relaxed">
              {BUSINESS.serviceAreaLabel} for 24/7 bail bond assistance. Bail bonds only—not legal representation.
            </p>

            <div className="flex items-center gap-3 mt-2">
              <Filter className="w-3 h-3 text-brand-primary" />
              <div className="relative group">
                <select
                  value={selectedCircuit}
                  onChange={(e) => setSelectedCircuit(e.target.value)}
                  aria-label="Filter counties by Missouri judicial circuit"
                  className="bg-brand-muted/30 border border-brand-border text-white text-[10px] font-bold uppercase tracking-widest px-4 py-2 pr-10 appearance-none focus:outline-none focus:border-brand-primary transition-colors cursor-pointer hover:bg-brand-muted/50"
                >
                  {circuits.map((circuit) => (
                    <option key={circuit} value={circuit} className="bg-brand-bg text-white uppercase">
                      {circuit}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3 h-3 text-brand-primary absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none group-hover:scale-110 transition-transform" />
              </div>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {filteredCounties.map((county) => (
            <motion.div
              key={county.id}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="group relative border border-brand-border p-8 bg-brand-muted/30 hover:bg-brand-muted/50 hover:border-brand-primary/40 transition-all overflow-hidden shadow-sm h-full flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-6">
                  <span className="text-[10px] font-mono text-brand-accent font-bold uppercase tracking-widest">
                    {county.circuit}
                  </span>
                  <ShieldCheck className="w-4 h-4 text-brand-primary" />
                </div>
                <h3 className="text-xl font-serif text-white italic mb-3">{county.name}</h3>
                <p className="text-xs text-brand-text-dim leading-relaxed font-light mb-6">
                  {county.description}
                </p>
              </div>
              <div className="flex items-center justify-between pt-4 border-t border-brand-border/50">
                <span className="flex items-center gap-2 text-[10px] font-bold text-brand-muted uppercase tracking-widest">
                  <Scale className="w-3 h-3 text-brand-primary" />
                  24/7 Bail Bonds
                </span>
                <Link
                  to={`/service-area/${county.id}`}
                  className="inline-flex items-center gap-1.5 text-[10px] font-bold text-brand-accent uppercase tracking-widest hover:text-white transition-colors"
                >
                  County Info
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="mt-16 bg-brand-muted/50 border border-brand-border p-6 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="flex items-center gap-6">
            <div className="p-3 bg-brand-primary/10 rounded-full border border-brand-primary/20">
              <MapPin className="w-5 h-5 text-brand-primary" />
            </div>
            <div>
              <p className="text-white text-xs font-bold uppercase tracking-widest">
                {BUSINESS.location.displayLabel}
              </p>
              <p className="text-[10px] text-brand-muted uppercase tracking-widest mt-1">
                Mobile 24/7 Dispatch • Release times vary by facility
              </p>
            </div>
          </div>
          <a
            href={BUSINESS.phone.href}
            className="text-[10px] font-bold text-brand-accent uppercase tracking-[0.3em] border-b border-brand-accent hover:text-white hover:border-white transition-all pb-1"
          >
            Call {BUSINESS.phone.display}
          </a>
        </div>
      </div>
    </section>
  );
}
