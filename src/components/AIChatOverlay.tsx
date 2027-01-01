import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Send, Bot, User, X, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';

import { BUSINESS } from '../config/business';

const SYSTEM_PROMPT = `
You are the AI Assistant for "${BUSINESS.legalName}".
Your goal is to provide helpful, calm, and factual information about the bail bond process.
IMPORTANT: ${BUSINESS.legalDisclaimer}
Company Info:
- Name: ${BUSINESS.legalName}
- Model: ${BUSINESS.businessType} based in ${BUSINESS.location.locality}, ${BUSINESS.location.region}
- Hours: ${BUSINESS.hoursDescription}
- Areas Served: ${BUSINESS.primaryCountiesCount} primary counties in Missouri (${BUSINESS.primaryCountyNames.join(', ')}).
- Phone: ${BUSINESS.phone.display}
- Email: ${BUSINESS.email}
- Website: ${BUSINESS.siteUrl}
- Tone: Empathetic, professional, and direct.
Key Info to share:
1. We are available 24/7 by phone at ${BUSINESS.phone.display}.
2. ${BUSINESS.pricingPolicy.typicalRateNote} ${BUSINESS.pricingPolicy.smallBondStatuteNote} ${BUSINESS.pricingPolicy.depositBondDistinction} ${BUSINESS.pricingPolicy.paymentPlanNote}
3. ${BUSINESS.releaseTimelineNote}
4. Do NOT state a street office address, license number, or trade association membership. Direct licensing verification inquiries to the ${BUSINESS.licensing.regulatorName} at ${BUSINESS.licensing.regulatorUrl}.
5. If asked for legal advice or attorney representation, politely decline and recommend consulting a licensed Missouri attorney.
`;

interface AIChatOverlayProps {
  onClose: () => void;
}

export default function AIChatOverlay({ onClose }: AIChatOverlayProps) {
  const [messages, setMessages] = useState<{ role: 'user' | 'assistant', content: string }[]>([
    { role: 'assistant', content: "Hello! I'm the Jody Story Assistant. How can I assist you professionally today?" }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSend = async () => {
    const sanitizedInput = input.trim().substring(0, 1000);
    if (!sanitizedInput || isLoading) return;

    setInput('');
    const newMessages = [...messages, { role: 'user' as const, content: sanitizedInput }];
    setMessages(newMessages);
    setIsLoading(true);

    try {
      const history = messages.map(msg => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }],
      }));

      // Add system prompt to history as first message if history is empty or as context
      if (history.length === 0) {
        history.push({ role: 'user', parts: [{ text: SYSTEM_PROMPT }] });
        history.push({ role: 'model', parts: [{ text: "Understood. I will act as the Jody Story Bail Bonds AI Assistant." }] });
      }

      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ 
          message: sanitizedInput,
          history: history 
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to connect to chat service");
      }

      const data = await response.json();
      
      setMessages(prev => [...prev, { role: 'assistant', content: data.text || "I'm sorry, I couldn't process that. Please call our office." }]);
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { role: 'assistant', content: "I'm having trouble connecting. Please call us at 573-854-9264 for immediate assistance." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 20 }}
      role="dialog"
      aria-label="Jody Story Bail Bonds automated assistant"
      className="fixed bottom-36 right-4 sm:right-6 w-[min(380px,calc(100vw-2rem))] h-[min(550px,calc(100vh-11rem))] bg-brand-bg rounded-sm shadow-[0_0_50px_rgba(0,0,0,0.5)] z-[80] flex flex-col border border-brand-border overflow-hidden"
    >
      {/* Header */}
      <div className="p-5 bg-brand-surface text-white flex justify-between items-center border-b border-brand-border">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-brand-accent flex items-center justify-center rounded">
            <Bot className="w-5 h-5 text-black" aria-hidden="true" />
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.2em]">Bail Assistant</div>
            <div className="text-[9px] text-brand-accent uppercase font-bold tracking-[0.2em]">24/7 Automated Info</div>
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label="Close Assistant dialogue" className="p-1.5 text-brand-text-dim hover:text-white transition-colors">
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-[#0B0B0D]" role="log" aria-live="polite">
        <p className="text-[10px] text-brand-muted leading-relaxed border-b border-brand-border/50 pb-3">
          Automated information only—not legal advice. Please avoid sharing SSNs or financial account numbers here. Call {BUSINESS.phone.display} for urgent help.
        </p>
        {messages.map((msg, idx) => (
          <div key={idx} className={cn("flex gap-3 max-w-[90%]", msg.role === 'user' ? "ml-auto flex-row-reverse text-right" : "")}>
            <div className={cn(
              "w-8 h-8 rounded-none border flex-shrink-0 flex items-center justify-center",
              msg.role === 'assistant' ? "bg-brand-surface border-brand-primary/30" : "bg-brand-accent border-brand-accent"
            )}>
              {msg.role === 'assistant' ? <Bot className="w-4 h-4 text-brand-accent" aria-hidden="true" /> : <User className="w-4 h-4 text-black" aria-hidden="true" />}
            </div>
            <div className={cn(
              "text-xs leading-relaxed font-light tracking-wide",
              msg.role === 'assistant' ? "text-brand-text" : "text-white font-medium"
            )}>
              {msg.content}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 bg-brand-surface border border-brand-primary/30 flex items-center justify-center">
              <Bot className="w-4 h-4 text-brand-accent" aria-hidden="true" />
            </div>
            <div className="flex items-center gap-2 text-[10px] text-brand-text-dim uppercase tracking-widest italic font-bold">
              <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" /> Responding...
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-4 sm:p-5 bg-brand-surface border-t border-brand-border flex gap-3">
        <input 
          type="text" 
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Ask about the bail process..."
          maxLength={1000}
          aria-label="Ask the bail bond assistant"
          className="flex-1 bg-brand-bg border border-brand-border px-4 py-3 text-xs text-white focus:outline-none focus:border-brand-accent transition-all tracking-wide placeholder:text-brand-muted"
        />
        <button 
          type="button"
          onClick={handleSend}
          disabled={isLoading}
          aria-label="Send chatbot message"
          className="bg-brand-accent text-black p-3 min-w-[44px] min-h-[44px] flex items-center justify-center hover:bg-brand-accent-light transition-colors disabled:opacity-50"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </motion.div>
  );
}
