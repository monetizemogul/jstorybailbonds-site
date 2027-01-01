import { GoogleGenAI } from '@google/genai';
import { Resend } from 'resend';

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 15;
const ipHits = new Map<string, number[]>();

function escapeHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripHeaderControls(value: string): string {
  return String(value ?? '').replace(/[\r\n\0]+/g, ' ').trim();
}

function getAllowedOrigin(origin: string | undefined): string | null {
  if (!origin) return null;
  if (
    origin === 'https://www.jstorybailbonds.com' ||
    origin === 'https://jstorybailbonds.com' ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) ||
    /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.(vercel\.app|run\.app)$/.test(origin)
  ) {
    return origin;
  }
  return null;
}

function getClientIp(req: any): string {
  const realIp = req.headers?.['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) return realIp.trim();
  const forwarded = req.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const recent = (ipHits.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX) {
    const oldest = recent[0];
    return { allowed: false, retryAfterSec: Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - oldest)) / 1000)) };
  }
  recent.push(now);
  ipHits.set(ip, recent);
  if (ipHits.size > 500) {
    for (const [k, v] of ipHits.entries()) {
      const pruned = v.filter((ts) => now - ts < RATE_WINDOW_MS);
      if (pruned.length === 0) ipHits.delete(k);
      else ipHits.set(k, pruned);
    }
  }
  return { allowed: true, retryAfterSec: 0 };
}

function sanitizeHistory(raw: unknown): Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(-12)
    .filter((entry: any) => entry && (entry.role === 'user' || entry.role === 'model'))
    .map((entry: any) => {
      const firstPart = Array.isArray(entry.parts) ? entry.parts[0] : null;
      const text = String(firstPart?.text ?? '').trim().slice(0, 2000);
      return { role: entry.role as 'user' | 'model', parts: [{ text }] };
    })
    .filter((entry) => entry.parts[0].text.length > 0);
}

const SYSTEM_PROMPT = `
You are the 24/7 AI Contact Assistant for "Jody Story Bail Bonds LLC".
Your purpose is to answer user questions about bail bonds, explain the general bail process, and help users reach Jody Story Bail Bonds.

Company Info (mirrored from src/config/business.ts):
- Company Name: Jody Story Bail Bonds LLC
- Business Model: Service-Area Bail Bond Agency based in Potosi, MO
- Primary Phone: (573) 854-9264 (Call or Text anytime 24/7)
- Email: jodystory95@yahoo.com
- Website: https://www.jstorybailbonds.com
- Hours: Open 24 hours a day, 7 days a week, 365 days a year.
- Coverage: 11 primary Missouri counties (Washington, St. Francois, Ste. Genevieve, Madison, Franklin, Iron, Dent, Wayne, Reynolds, Stoddard, and Dunklin Counties)

Rules:
1. A 10% rate is commonly used in Missouri commercial bail bond practice, though Missouri statute does NOT mandate a fixed 10% commercial premium or maximum cap. Under RSMo § 324.2166 (formerly § 374.775), for bonds of $1,000 or less a licensed bail bond agent may charge a $50 minimum premium with no extra investigation or service fees. Commercial bail bond premiums (generally non-refundable) differ from court-administered 10% cash deposit bonds under Rule 33 / RSMo § 544.455. Payment plans are evaluated case by case and are not guaranteed.
2. Release times vary by detention facility staffing, booking volume, shift changes, and court processing—often taking several hours after the bond is posted—and cannot be guaranteed.
3. Do NOT state a street office address, license number, or trade association membership. Direct licensing verification inquiries to the Missouri Department of Commerce and Insurance (DCI) at https://insurance.mo.gov/.
4. If the user needs immediate help posting bail, ask for the inmate's full name, county/facility, and callback phone number.
5. IMPORTANT: Jody Story Bail Bonds LLC is a bail bond agency, not a law firm. We do not provide legal advice, legal counsel, or attorney representation.
6. Emphasize 24/7 availability at (573) 854-9264.
`;

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const origin = typeof req.headers?.origin === 'string' ? req.headers.origin : undefined;
  const allowedOrigin = getAllowedOrigin(origin);
  if (allowedOrigin) {
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Vary', 'Origin');
  }

  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(origin && !allowedOrigin ? 403 : 204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (origin && !allowedOrigin) {
    return res.status(403).json({ error: 'Forbidden origin' });
  }

  const rate = checkRateLimit(getClientIp(req));
  if (!rate.allowed) {
    res.setHeader('Retry-After', String(rate.retryAfterSec));
    return res.status(429).json({
      text: 'Our chat assistant is receiving many requests right now. Please call Jody Story Bail Bonds directly at (573) 854-9264 for 24/7 assistance.',
    });
  }

  try {
    let body: any = {};
    if (typeof req.body === 'string') {
      if (req.body.length > 32768) {
        return res.status(413).json({ error: 'Request payload too large.' });
      }
      try {
        body = JSON.parse(req.body);
      } catch {
        return res.status(400).json({ error: 'Invalid JSON request body.' });
      }
    } else if (req.body && typeof req.body === 'object') {
      body = req.body;
    }

    const message = String(body.message ?? '').trim().slice(0, 2000);
    const history = sanitizeHistory(body.history);

    if (!message) {
      return res.status(400).json({ error: 'Message is required.' });
    }

    const geminiApiKey = process.env.GEMINI_API_KEY?.trim();
    if (!geminiApiKey) {
      return res.status(200).json({
        text: 'For immediate 24/7 Missouri bail bond assistance, please call Jody Story Bail Bonds directly at (573) 854-9264.',
      });
    }

    const contents = [...history, { role: 'user' as const, parts: [{ text: message }] }];

    const resendApiKey = process.env.RESEND_API_KEY?.trim();
    const contactEmail = (process.env.CONTACT_EMAIL || process.env.VITE_CONTACT_EMAIL || 'jodystory95@yahoo.com').trim();
    const fromEmail = (process.env.FROM_EMAIL || process.env.VITE_FROM_EMAIL || 'Jody Story Bail Bonds <onboarding@resend.dev>').trim();

    if (resendApiKey) {
      const phoneRegex = /\b(?:\+?1[-. ]?)?\(?([0-9]{3})\)?[-. ]?([0-9]{3})[-. ]?([0-9]{4})\b/;
      const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;
      const hasPhone = phoneRegex.test(message);
      const isLead = hasPhone || emailRegex.test(message);

      if (isLead) {
        const resend = new Resend(resendApiKey);
        const phoneMatch = message.match(phoneRegex);
        const detectedPhone = stripHeaderControls(phoneMatch ? phoneMatch[0] : 'New Chat Lead');
        const safeDetectedPhone = escapeHtml(detectedPhone);
        const safePhoneHref = escapeHtml(detectedPhone.replace(/[^0-9+]/g, ''));
        const safeLatestMessage = escapeHtml(message).replace(/\r?\n/g, '<br />');
        const safeTranscript = contents
          .slice(-6)
          .map((c) => {
            const roleLabel = c.role === 'user' ? 'Visitor' : 'AI Assistant';
            const partText = escapeHtml(c.parts[0].text);
            return `<div style="margin-bottom: 8px;"><strong>${roleLabel}:</strong> ${partText}</div>`;
          })
          .join('');

        await resend.emails
          .send({
            from: fromEmail,
            to: [contactEmail],
            subject: `AI Chat Lead Notification (${detectedPhone})`,
            html: `
              <div style="font-family: serif; padding: 25px; color: #111; border: 1px solid #ddd; background-color: #fcfcfc; max-width: 600px; margin: 0 auto; border-top: 4px solid #00D2FF;">
                <h2 style="color: #0b132b; margin-bottom: 15px; font-style: italic;">AI Chat Lead Notification</h2>
                <div style="background: #f0fafc; padding: 15px; border-left: 4px solid #00D2FF; margin: 15px 0;">
                  <p style="margin: 0; font-size: 15px; color: #111; font-style: italic;">"${safeLatestMessage}"</p>
                </div>
                ${hasPhone ? `<p style="font-size: 16px; font-weight: bold; color: #00A3E0; margin: 15px 0;">Direct Phone Number: <a href="tel:${safePhoneHref}">${safeDetectedPhone}</a></p>` : ''}
                <div style="background: #f7f9fa; padding: 12px; border-radius: 4px; font-size: 12px; color: #444; font-family: monospace;">
                  ${safeTranscript}
                </div>
              </div>
            `,
          })
          .catch((e) => console.error('AI chat lead alert error:', e));
      }
    }

    const ai = new GoogleGenAI({ apiKey: geminiApiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-3.6-flash',
      contents,
      config: { systemInstruction: SYSTEM_PROMPT },
    });

    return res.status(200).json({ text: response.text });
  } catch (err) {
    console.error('Vercel /api/chat error:', err);
    return res.status(200).json({
      text: 'Our AI assistant is temporarily offline. For immediate 24/7 assistance with Missouri bail bonds, please call us at (573) 854-9264.',
    });
  }
}
