import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Phone, Mail, MapPin, Send, CheckCircle2, Loader2, AlertCircle, MessageSquare } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { counties } from '../pages/counties';
import { BUSINESS } from '../config/business';

const contactSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(100, "Name too long"),
  phone: z.string().trim().min(10, "Valid phone number required").max(20, "Phone number too long"),
  email: z.string().trim().email("Valid email required").max(150, "Email too long"),
  county: z.string().min(1, "County of arrest is required"),
  message: z.string().trim().min(10, "Please provide more details").max(2000, "Message is too long (max 2000 characters)"),
  inmateName: z.string().trim().max(100, "Name too long").optional(),
});

type ContactFormData = z.infer<typeof contactSchema>;

export default function Contact() {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedConfirmationSent, setSubmittedConfirmationSent] = useState(false);
  const [lastAttempt, setLastAttempt] = useState<ContactFormData | null>(null);

  const { register, handleSubmit, formState: { errors }, reset } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema)
  });

  const buildSmsFallbackHref = (data: ContactFormData | null) => {
    const summary = data
      ? `BAIL BOND INQUIRY:\nName: ${data.name}\nPhone: ${data.phone}\nCounty: ${data.county}${data.inmateName ? `\nInmate: ${data.inmateName}` : ''}\nDetails: ${data.message}`
      : 'Hi Jody Story Bail Bonds, I need help with a bail bond inquiry.';
    return `sms:5738549264?body=${encodeURIComponent(summary)}`;
  };

  const onSubmit = async (data: ContactFormData) => {
    setIsSubmitting(true);
    setSubmitError(null);
    setLastAttempt(data);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          source: 'contact-form',
          name: data.name,
          phone: data.phone,
          email: data.email,
          county: data.county,
          inmateName: data.inmateName || '',
          message: data.message,
        }),
      });

      const result = await response.json().catch(() => ({}));

      // Confirm success ONLY after Resend explicitly accepts the message.
      if (response.ok && result.success === true && result.accepted === true && !result.demo) {
        setSubmittedConfirmationSent(Boolean(result.clientSent));
        setIsSubmitted(true);
        reset();
      } else {
        setSubmitError(
          typeof result.error === 'string' && result.error.trim()
            ? result.error
            : 'We could not deliver your inquiry online right now. Please call or text (573) 854-9264 directly.'
        );
      }
    } catch {
      setSubmitError(
        'Connection issue while sending your inquiry. Please call or text (573) 854-9264 directly for 24/7 assistance.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="contact" className="py-32 bg-brand-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-24">
          <div>
            <div className="mb-12 p-6 bg-brand-accent/10 border border-brand-accent/20">
              <span className="text-[10px] uppercase font-bold tracking-[0.3em] text-brand-accent mb-2 block">Emergency Hotline</span>
              <p className="text-white text-lg font-serif italic mb-4">Need help right now? Our agents are standing by 24/7 for immediate jail release.</p>
              <a href={BUSINESS.phone.href} className="inline-flex items-center gap-3 text-brand-accent font-mono font-bold text-xl hover:text-white transition-colors">
                <Phone className="w-5 h-5" />
                {BUSINESS.phone.display}
              </a>
            </div>

            <span className="text-[10px] uppercase font-bold tracking-[0.3em] text-brand-accent mb-4 block">Secure Inquiry</span>
            <h2 className="font-serif text-4xl md:text-5xl font-normal text-white mb-8">
              Reliable <span className="text-brand-accent italic font-bold">Assistance</span>
            </h2>
            <p className="text-brand-text-dim mb-16 text-lg leading-relaxed font-light">
              Mobile bail bond dispatch {BUSINESS.serviceAreaLabel.toLowerCase()}. Discreet, professional service 24 hours a day.
            </p>
            
            <div className="space-y-12">
              <div className="flex items-start gap-6 group">
                <div className="w-12 h-12 border border-brand-accent/20 flex items-center justify-center flex-shrink-0 group-hover:border-brand-accent transition-colors rotate-45 group-hover:rotate-0">
                  <Phone className="w-5 h-5 text-brand-accent -rotate-45 group-hover:rotate-0 transition-all" />
                </div>
                <div>
                  <div className="text-[10px] font-bold text-brand-muted uppercase tracking-widest mb-2 font-mono">24/7 Dispatch Line</div>
                  <div className="text-2xl font-mono font-bold text-white tracking-tight">{BUSINESS.phone.display}</div>
                  <div className="text-[10px] text-brand-accent/60 uppercase tracking-widest mt-1 font-bold">Call or Text 24/7</div>
                </div>
              </div>
              
              <div className="flex items-start gap-6 group">
                <div className="w-12 h-12 border border-brand-accent/20 flex items-center justify-center flex-shrink-0 group-hover:border-brand-accent transition-colors rotate-45 group-hover:rotate-0">
                  <Mail className="w-5 h-5 text-brand-accent -rotate-45 group-hover:rotate-0 transition-all" />
                </div>
                <div>
                  <div className="text-[10px] font-bold text-brand-muted uppercase tracking-widest mb-2 font-mono">Email</div>
                  <a href={`mailto:${BUSINESS.email}`} className="text-2xl font-serif italic font-bold text-white tracking-tight underline decoration-brand-accent/30 hover:decoration-brand-accent transition-all cursor-pointer">{BUSINESS.email}</a>
                </div>
              </div>

              <div className="flex items-start gap-6 group">
                <div className="w-12 h-12 border border-brand-accent/20 flex items-center justify-center flex-shrink-0 group-hover:border-brand-accent transition-colors rotate-45 group-hover:rotate-0">
                  <MapPin className="w-5 h-5 text-brand-accent -rotate-45 group-hover:rotate-0 transition-all" />
                </div>
                <div>
                  <div className="text-[10px] font-bold text-brand-muted uppercase tracking-widest mb-2 font-mono">Service Area Base</div>
                  <div className="text-2xl font-serif text-white/80 font-normal">{BUSINESS.location.locality}, {BUSINESS.location.region}</div>
                  <div className="text-[10px] text-brand-muted uppercase tracking-widest mt-1">Service-Area Business • {BUSINESS.serviceAreaShortLabel}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-brand-bg p-6 md:p-12 border border-brand-border relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-brand-accent/5 blur-[100px] pointer-events-none" />
            
            <AnimatePresence mode="wait">
              {isSubmitted ? (
                <motion.div 
                  key="success"
                  role="status"
                  aria-live="polite"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="h-full flex flex-col items-center justify-center text-center py-12"
                >
                  <div className="w-20 h-20 bg-brand-accent/10 border border-brand-accent/30 flex items-center justify-center rounded-full mb-8">
                    <CheckCircle2 className="w-10 h-10 text-brand-accent" aria-hidden="true" />
                  </div>
                  <h3 className="text-2xl font-serif text-white mb-4 italic font-bold">
                    Inquiry Received
                  </h3>
                  <p className="text-brand-text-dim text-sm max-w-sm leading-relaxed mb-6 font-light">
                    Your inquiry has been delivered to <strong className="text-brand-accent">{BUSINESS.legalName}</strong>.
                    {submittedConfirmationSent ? ' A brief confirmation email has also been sent to your address.' : ''}
                  </p>
                  <p className="text-xs text-brand-muted max-w-sm leading-relaxed mb-8">
                    Need urgent help right away? Call or text our 24/7 line for the fastest response.
                  </p>

                  <div className="w-full max-w-sm grid sm:grid-cols-2 gap-3 mb-6">
                    <a
                      href={BUSINESS.phone.href}
                      className="w-full bg-brand-accent text-black py-3.5 px-4 text-xs font-black uppercase tracking-widest hover:bg-brand-accent-light transition-all flex items-center justify-center gap-2"
                    >
                      <Phone className="w-4 h-4" aria-hidden="true" />
                      Call Now
                    </a>
                    <a
                      href="sms:5738549264"
                      className="w-full border border-brand-primary text-brand-primary py-3.5 px-4 text-xs font-black uppercase tracking-widest hover:bg-brand-primary hover:text-black transition-all flex items-center justify-center gap-2"
                    >
                      <MessageSquare className="w-4 h-4" aria-hidden="true" />
                      Text 24/7
                    </a>
                  </div>

                  <button 
                    type="button"
                    onClick={() => {
                      setIsSubmitted(false);
                      setSubmittedConfirmationSent(false);
                      setSubmitError(null);
                    }}
                    className="mt-2 text-[10px] font-bold text-brand-muted uppercase tracking-[0.3em] hover:text-white transition-colors"
                  >
                    ← Send Another Message
                  </button>
                </motion.div>
              ) : (
                <motion.form 
                  key="form"
                  noValidate
                  exit={{ opacity: 0, y: -20 }}
                  onSubmit={handleSubmit(onSubmit)} 
                  className="space-y-8 relative z-10"
                >
                  {submitError && (
                    <div
                      role="alert"
                      aria-live="assertive"
                      className="p-5 bg-red-950/50 border border-red-400/60 text-white space-y-4"
                    >
                      <div className="flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" aria-hidden="true" />
                        <p className="text-xs leading-relaxed text-brand-text-dim">{submitError}</p>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <a
                          href={BUSINESS.phone.href}
                          className="w-full bg-brand-accent text-black py-3 px-4 text-[11px] font-black uppercase tracking-widest hover:bg-brand-accent-light transition-all flex items-center justify-center gap-2"
                        >
                          <Phone className="w-4 h-4" aria-hidden="true" />
                          Call {BUSINESS.phone.display}
                        </a>
                        <a
                          href={buildSmsFallbackHref(lastAttempt)}
                          className="w-full border border-brand-primary text-brand-primary py-3 px-4 text-[11px] font-black uppercase tracking-widest hover:bg-brand-primary hover:text-black transition-all flex items-center justify-center gap-2"
                        >
                          <MessageSquare className="w-4 h-4" aria-hidden="true" />
                          Text Inquiry
                        </a>
                      </div>
                    </div>
                  )}
                  <div className="space-y-4">
                    <div className="grid sm:grid-cols-2 gap-8">
                      <div className="space-y-2">
                        <label htmlFor="contact-name" className="block text-[10px] font-bold text-brand-muted uppercase tracking-widest">Requester Name</label>
                        <input 
                          {...register('name')}
                          id="contact-name"
                          type="text" 
                          autoComplete="name"
                          aria-invalid={!!errors.name}
                          aria-describedby={errors.name ? 'contact-name-error' : undefined}
                          className={`w-full bg-brand-surface/50 border-b ${errors.name ? 'border-red-400' : 'border-brand-border'} py-3 px-0 text-sm font-medium text-white focus:outline-none focus:border-brand-accent transition-all placeholder:text-brand-muted`} 
                          placeholder="Full name..." 
                        />
                        {errors.name && <span id="contact-name-error" role="alert" className="text-[10px] text-red-400 font-bold uppercase tracking-tight">{errors.name.message}</span>}
                      </div>
                      <div className="space-y-2">
                        <label htmlFor="contact-phone" className="block text-[10px] font-bold text-brand-muted uppercase tracking-widest">Phone Number</label>
                        <input 
                          {...register('phone')}
                          id="contact-phone"
                          type="tel" 
                          autoComplete="tel"
                          aria-invalid={!!errors.phone}
                          aria-describedby={errors.phone ? 'contact-phone-error' : undefined}
                          className={`w-full bg-brand-surface/50 border-b ${errors.phone ? 'border-red-400' : 'border-brand-border'} py-3 px-0 text-sm font-medium text-white focus:outline-none focus:border-brand-accent transition-all placeholder:text-brand-muted`} 
                          placeholder="(555) 000-0000" 
                        />
                        {errors.phone && <span id="contact-phone-error" role="alert" className="text-[10px] text-red-400 font-bold uppercase tracking-tight">{errors.phone.message}</span>}
                      </div>
                    </div>
                    
                    <div className="grid sm:grid-cols-2 gap-8">
                      <div className="space-y-2">
                        <label htmlFor="contact-email" className="block text-[10px] font-bold text-brand-muted uppercase tracking-widest">Email Address</label>
                        <input 
                          {...register('email')}
                          id="contact-email"
                          type="email" 
                          autoComplete="email"
                          aria-invalid={!!errors.email}
                          aria-describedby={errors.email ? 'contact-email-error' : undefined}
                          className={`w-full bg-brand-surface/50 border-b ${errors.email ? 'border-red-400' : 'border-brand-border'} py-3 px-0 text-sm font-medium text-white focus:outline-none focus:border-brand-accent transition-all placeholder:text-brand-muted`} 
                          placeholder="email@example.com" 
                        />
                        {errors.email && <span id="contact-email-error" role="alert" className="text-[10px] text-red-400 font-bold uppercase tracking-tight">{errors.email.message}</span>}
                      </div>
                      <div className="space-y-2">
                        <label htmlFor="contact-county" className="block text-[10px] font-bold text-brand-muted uppercase tracking-widest">County of Arrest</label>
                        <select 
                          {...register('county')}
                          id="contact-county"
                          aria-invalid={!!errors.county}
                          aria-describedby={errors.county ? 'contact-county-error' : undefined}
                          className={`w-full bg-brand-surface/50 border-b ${errors.county ? 'border-red-400' : 'border-brand-border'} py-3 px-0 text-sm font-medium text-white focus:outline-none focus:border-brand-accent transition-all appearance-none`}
                        >
                          <option value="" className="bg-brand-bg">Select County...</option>
                          {[...counties].sort((a, b) => a.name.localeCompare(b.name)).map(c => (
                            <option key={c.id} value={c.name} className="bg-brand-bg">{c.name}</option>
                          ))}
                          <option value="Other" className="bg-brand-bg">Other</option>
                        </select>
                        {errors.county && <span id="contact-county-error" role="alert" className="text-[10px] text-red-400 font-bold uppercase tracking-tight">{errors.county.message}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="contact-inmate" className="block text-[10px] font-bold text-brand-muted uppercase tracking-widest">Inmate Name (Optional)</label>
                    <input 
                      {...register('inmateName')}
                      id="contact-inmate"
                      type="text" 
                      className="w-full bg-brand-surface/50 border-b border-brand-border py-3 px-0 text-sm font-medium text-white focus:outline-none focus:border-brand-accent transition-all placeholder:text-brand-muted" 
                      placeholder="Full legal name" 
                    />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="contact-message" className="block text-[10px] font-bold text-brand-muted uppercase tracking-widest">Message Details</label>
                    <textarea 
                      {...register('message')}
                      id="contact-message"
                      rows={4} 
                      aria-invalid={!!errors.message}
                      aria-describedby={errors.message ? 'contact-message-error' : undefined}
                      className={`w-full bg-brand-surface/50 border-b ${errors.message ? 'border-red-400' : 'border-brand-border'} py-3 px-0 text-sm font-medium text-white focus:outline-none focus:border-brand-accent transition-all placeholder:text-brand-muted resize-none`} 
                      placeholder="Provide context regarding the bond needed..."
                    ></textarea>
                    {errors.message && <span id="contact-message-error" role="alert" className="text-[10px] text-red-400 font-bold uppercase tracking-tight">{errors.message.message}</span>}
                  </div>

                  <div className="space-y-4">
                    <button 
                      disabled={isSubmitting}
                      className="w-full bg-brand-accent text-black py-6 text-xs font-bold uppercase tracking-[0.3em] hover:bg-brand-accent/90 transition-all shadow-2xl shadow-brand-accent/5 flex items-center justify-center gap-4 disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <>
                          Processing Request...
                          <Loader2 className="w-4 h-4 animate-spin" />
                        </>
                      ) : (
                        <>
                          Submit for Immediate Response
                          <Send className="w-4 h-4" />
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitError(null);
                        reset();
                      }}
                      className="w-full text-[10px] font-bold text-brand-muted uppercase tracking-widest hover:text-brand-accent transition-colors py-2"
                    >
                      Clear Form
                    </button>
                  </div>
                  <p className="text-[10px] text-brand-text-dim uppercase tracking-wider text-center font-medium mt-4">
                    By submitting this form, your inquiry is sent securely to {BUSINESS.legalName} and you agree to our <Link to="/#privacy" className="underline text-brand-accent hover:text-white">Privacy Policy</Link>. Please do not include SSNs or payment card numbers.
                  </p>
                  <p className="text-[10px] text-brand-muted uppercase tracking-wider text-center font-bold mt-2">
                    <span className="text-brand-accent">Disclaimer:</span> {BUSINESS.legalDisclaimer}
                  </p>
                  <p className="text-[10px] text-brand-muted uppercase tracking-wider text-center font-bold mt-2">Call 24/7 for fastest assistance; response and jail release times vary by facility and call volume.</p>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
