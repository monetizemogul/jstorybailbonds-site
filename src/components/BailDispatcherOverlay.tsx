import { useState, useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Send, User, ShieldCheck, X, Smartphone, ArrowRight, Phone, MapPin } from 'lucide-react';
import { cn } from '../lib/utils';
import { BUSINESS } from '../config/business';

interface Message {
  id: string;
  text: string;
  type: 'bot' | 'user';
  options?: string[];
  field?: string;
}

interface IntakeData {
  defendantName: string;
  county: string;
  bondAmount: string;
  requesterName: string;
  requesterPhone: string;
}

const STEPS = [
  { id: 'start', text: "Hello, this is the Jody Story 24/7 Bail Dispatcher. We are one call away from setting you free. \n\nWho are we trying to help today? (Enter Defendant's Name)", next: 'county' },
  { id: 'county', text: "Understood. Which county are they being held in?", options: ['Washington', 'St. Francois', 'Ste. Genevieve', 'Madison', 'Franklin', 'Iron', 'Other'], next: 'bond' },
  { id: 'bond', text: "Do you know the bail amount? (Example: 5000, or type 'Unknown')", next: 'requester' },
  { id: 'requester', text: "Got it. And what is your name?", next: 'contact' },
  { id: 'contact', text: "One last thing: What is the best phone number for an agent to call you back on?", next: 'final' }
];

interface BailDispatcherOverlayProps {
  onClose: () => void;
}

export default function BailDispatcherOverlay({ onClose }: BailDispatcherOverlayProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [intake, setIntake] = useState<IntakeData>({
    defendantName: '',
    county: '',
    bondAmount: '',
    requesterName: '',
    requesterPhone: ''
  });
  const [input, setInput] = useState('');
  const [isComplete, setIsComplete] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length === 0) {
      setMessages([{ 
        id: '1', 
        type: 'bot', 
        text: STEPS[0].text 
      }]);
    }
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleOptionClick = (option: string) => {
    submitResponse(option);
  };

  const submitResponse = (val: string) => {
    if (!val.trim()) return;

    // Add user message
    const userMsg: Message = { id: Date.now().toString(), type: 'user', text: val };
    const step = STEPS[currentStepIndex];
    
    // Update data
    const newIntake = { ...intake };
    if (step.id === 'start') newIntake.defendantName = val;
    if (step.id === 'county') newIntake.county = val;
    if (step.id === 'bond') newIntake.bondAmount = val;
    if (step.id === 'requester') newIntake.requesterName = val;
    if (step.id === 'contact') newIntake.requesterPhone = val;
    setIntake(newIntake);

    setMessages(prev => [...prev, userMsg]);
    setInput('');

    // Advance
    if (currentStepIndex < STEPS.length - 1) {
      const nextIndex = currentStepIndex + 1;
      setCurrentStepIndex(nextIndex);
      
      setTimeout(() => {
        setMessages(prev => [...prev, {
          id: (Date.now() + 1).toString(),
          type: 'bot',
          text: STEPS[nextIndex].text,
          options: STEPS[nextIndex].options
        }]);
      }, 600);
    } else {
      setIsComplete(true);
      // Submit intake to server with explicit source flag (no auto-responder email)
      fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: "express-dispatcher",
          name: newIntake.requesterName || "Express Dispatch User",
          phone: newIntake.requesterPhone || "Not provided",
          county: newIntake.county || "Missouri",
          inmateName: newIntake.defendantName || "Not provided",
          message: `[EXPRESS DISPATCHER LEAD]\nInmate/Defendant: ${newIntake.defendantName}\nCounty/Jail: ${newIntake.county}\nEstimated Bond: ${newIntake.bondAmount}\nRequester Name: ${newIntake.requesterName}\nCallback Phone: ${newIntake.requesterPhone}`
        })
      })
        .then(async (res) => {
          const data = await res.json().catch(() => ({}));
          const delivered =
            res.ok &&
            data.success === true &&
            data.accepted === true &&
            data.adminSent === true &&
            !data.demo;
          setMessages(prev => [...prev, {
            id: (Date.now() + 1).toString(),
            type: 'bot',
            text: delivered
              ? "Intake received! For the fastest response, you can also tap below to text or call our 24/7 line directly."
              : "Summary ready! Automated email delivery is unavailable right now—please tap Text Dispatch Team or Call Direct Now below to reach Jody Story Bail Bonds."
          }]);
        })
        .catch(() => {
          setMessages(prev => [...prev, {
            id: (Date.now() + 1).toString(),
            type: 'bot',
            text: "Summary ready! Automated email delivery is unavailable right now—please tap Text Dispatch Team or Call Direct Now below."
          }]);
        });
    }
  };

  const shareToAgent = () => {
    const text = `BAIL REQUEST:
- Inmate: ${intake.defendantName}
- County: ${intake.county}
- Bond: ${intake.bondAmount}
- Requester: ${intake.requesterName}
- Contact: ${intake.requesterPhone}
- Source: JodyStoryBailBonds.com`;

    // Try SMS first
    const smsUrl = `sms:5738549264?body=${encodeURIComponent(text)}`;
    window.location.href = smsUrl;
  };

  const resetDispatcher = () => {
    setMessages([]);
    setCurrentStepIndex(0);
    setIntake({
      defendantName: '',
      county: '',
      bondAmount: '',
      requesterName: '',
      requesterPhone: ''
    });
    setIsComplete(false);
    setInput('');
    onClose();
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 20 }}
      role="dialog"
      aria-label="Express Bail Dispatcher intake"
      className="fixed bottom-36 left-4 sm:left-6 w-[min(380px,calc(100vw-2rem))] h-[min(600px,calc(100vh-11rem))] bg-brand-bg rounded-none shadow-[0_0_80px_rgba(0,0,0,0.8)] z-[80] flex flex-col border border-brand-border overflow-hidden"
    >
      {/* Header */}
      <div className="p-5 bg-brand-surface text-white flex justify-between items-center border-b border-brand-border">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 bg-brand-primary/10 border border-brand-primary/20 flex items-center justify-center rounded-sm">
              <Smartphone className="w-5 h-5 text-brand-primary" aria-hidden="true" />
            </div>
            <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-400 rounded-full border-2 border-brand-surface" />
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-primary">Rapid Response</div>
            <div className="flex items-center gap-2">
              <span className="text-[9px] text-white uppercase font-bold tracking-[0.1em]">Bail Dispatcher</span>
            </div>
          </div>
        </div>
        <button type="button" onClick={resetDispatcher} aria-label="Close Rapid Response dialogue" className="p-1.5 text-brand-text-dim hover:text-white transition-colors">
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-5 bg-[#0B0B0D]" role="log" aria-live="polite">
        {messages.map((msg) => (
          <div key={msg.id} className={cn("flex gap-3 max-w-[85%]", msg.type === 'user' ? "ml-auto flex-row-reverse text-right" : "")}>
            <div className={cn(
              "w-8 h-8 rounded-sm border flex-shrink-0 flex items-center justify-center backdrop-blur-sm",
              msg.type === 'bot' ? "bg-brand-surface border-brand-primary/30" : "bg-brand-primary border-brand-primary"
            )}>
              {msg.type === 'bot' ? <ShieldCheck className="w-4 h-4 text-brand-primary" aria-hidden="true" /> : <User className="w-4 h-4 text-black" aria-hidden="true" />}
            </div>
            <div className="space-y-3">
              <div className={cn(
                "p-4 text-[11px] leading-relaxed tracking-wide shadow-sm",
                msg.type === 'bot' 
                  ? "bg-brand-surface border border-brand-border text-brand-text font-light" 
                  : "bg-brand-primary text-black font-bold uppercase tracking-widest"
              )}>
                {msg.text}
              </div>
              {msg.options && (
                <div className="flex flex-wrap gap-2 justify-start">
                  {msg.options.map(opt => (
                    <button 
                      key={opt}
                      type="button"
                      onClick={() => handleOptionClick(opt)}
                      className="px-3 py-2 min-h-[36px] border border-brand-primary/40 text-[10px] uppercase font-bold text-brand-primary hover:bg-brand-primary hover:text-black transition-all"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        
        {isComplete && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4 pt-4 border-t border-brand-border"
          >
            <div className="p-4 bg-brand-primary/10 border border-brand-primary/20">
              <p className="text-[10px] text-white uppercase font-bold tracking-widest mb-4">Summary Verification</p>
              <div className="space-y-2 text-[10px] text-brand-text-dim uppercase tracking-widest font-medium">
                <div className="flex justify-between"><span>Defendant:</span> <span className="text-white">{intake.defendantName}</span></div>
                <div className="flex justify-between"><span>County:</span> <span className="text-white">{intake.county}</span></div>
                <div className="flex justify-between"><span>Bond:</span> <span className="text-white">{/^\d/.test(intake.bondAmount.trim()) ? `$${intake.bondAmount.trim()}` : (intake.bondAmount.trim() || 'Unknown')}</span></div>
              </div>
            </div>
            
            <button 
              type="button"
              onClick={shareToAgent}
              className="w-full bg-brand-primary text-black py-4 text-[10px] font-bold uppercase tracking-[0.3em] flex items-center justify-center gap-3 hover:bg-white transition-all shadow-[0_0_30px_rgba(0,173,239,0.3)]"
            >
              <Smartphone className="w-4 h-4" aria-hidden="true" />
              Text Dispatch Team
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            
            <a 
              href="tel:5738549264"
              className="w-full border border-brand-primary/40 text-white py-4 text-[10px] font-bold uppercase tracking-[0.3em] flex items-center justify-center gap-3 hover:bg-brand-surface transition-all"
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
              Call Direct Now
            </a>
          </motion.div>
        )}
      </div>

      {/* Input */}
      {!isComplete && (
        <div className="p-4 sm:p-5 bg-brand-surface border-t border-brand-border flex gap-3">
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submitResponse(input)}
            placeholder="Type your response..."
            aria-label="Input field for rapid dispatcher onboarding answers"
            className="flex-1 bg-brand-bg border border-brand-border px-4 py-3 text-xs text-white focus:outline-none focus:border-brand-primary transition-all tracking-wide placeholder:text-brand-muted"
          />
          <button 
            type="button"
            onClick={() => submitResponse(input)}
            disabled={!input.trim()}
            aria-label="Submit rapid onboarding answer"
            className="bg-brand-primary text-black p-3 min-w-[44px] min-h-[44px] flex items-center justify-center hover:bg-brand-accent-light transition-colors disabled:opacity-50"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="px-5 py-3.5 bg-[#050505] border-t border-brand-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MapPin className="w-3 h-3 text-brand-primary" aria-hidden="true" />
          <span className="text-[9px] text-brand-text-dim uppercase tracking-widest font-bold">{BUSINESS.serviceAreaShortLabel}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full bg-brand-primary" />
          <span className="text-[9px] text-brand-muted uppercase tracking-widest">Confidential Inquiry</span>
        </div>
      </div>
    </motion.div>
  );
}
