import { GoogleGenAI } from '@google/genai';
import { sendChatLeadAlert } from './_lib/email.js';

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 15;
const ipHits = new Map<string, number[]>();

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
  const cleaned = raw
    .slice(-12)
    .filter((entry: any) => entry && (entry.role === 'user' || entry.role === 'model'))
    .map((entry: any) => {
      const firstPart = Array.isArray(entry.parts) ? entry.parts[0] : null;
      const text = String(firstPart?.text ?? '').trim().slice(0, 2000);
      return { role: entry.role as 'user' | 'model', parts: [{ text }] };
    })
    .filter((entry) => entry.parts[0].text.length > 0);
  const firstUserIdx = cleaned.findIndex((entry) => entry.role === 'user');
  return firstUserIdx === -1 ? [] : cleaned.slice(firstUserIdx);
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
      text: 'Our chat assistant is receiving many requests right now. Please call or text Jody Story Bail Bonds directly at (573) 854-9264 for 24/7 assistance.',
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

    const contents = [...history, { role: 'user' as const, parts: [{ text: message }] }];

    // Route detected contact leads through the centralized Resend delivery system.
    const phoneRegex = /\b(?:\+?1[-. ]?)?\(?([0-9]{3})\)?[-. ]?([0-9]{3})[-. ]?([0-9]{4})\b/;
    const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;
    const phoneMatch = message.match(phoneRegex);
    const emailMatch = message.match(emailRegex);

    if (phoneMatch || emailMatch) {
      await sendChatLeadAlert({
        latestMessage: message,
        transcript: contents.map((c) => ({ role: c.role, text: c.parts[0].text })),
        detectedPhone: phoneMatch?.[0],
        detectedEmail: emailMatch?.[0],
      });
    }

    const geminiApiKey = process.env.GEMINI_API_KEY?.trim();
    if (!geminiApiKey) {
      return res.status(200).json({
        text: 'For immediate 24/7 Missouri bail bond assistance, please call or text Jody Story Bail Bonds directly at (573) 854-9264.',
      });
    }

    const ai = new GoogleGenAI({ apiKey: geminiApiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-helium',
      contents,
      config: { systemInstruction: SYSTEM_PROMPT },
    });

    return res.status(200).json({ text: response.text });
  } catch (err) {
    console.error('Vercel /api/chat error:', err instanceof Error ? err.message : 'Unknown error');
    return res.status(200).json({
      text: 'Our AI assistant is temporarily offline. For immediate 24/7 assistance with Missouri bail bonds, please call or text us at (573) 854-9264.',
    });
  }
}
