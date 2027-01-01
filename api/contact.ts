import { EMAIL_REGEX, sendLeadEmail, stripHeaderControls } from './_lib/email.js';

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 5;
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
    return res.status(429).json({ error: 'Too many requests. Please call or text (573) 854-9264 directly.' });
  }

  try {
    let body: any = {};
    if (typeof req.body === 'string') {
      if (req.body.length > 16384) {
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

    const source = body.source === 'express-dispatcher' ? 'express-dispatcher' : 'contact-form';
    const isDispatcher = source === 'express-dispatcher';
    const name = stripHeaderControls(String(body.name ?? '').slice(0, 200));
    const phone = stripHeaderControls(String(body.phone ?? '').slice(0, 60));
    const email = stripHeaderControls(String(body.email ?? '').slice(0, 150));
    const county = stripHeaderControls(String(body.county ?? '').slice(0, 120));
    const message = String(body.message ?? '').trim().slice(0, 4000);
    const inmateName = stripHeaderControls(String(body.inmateName ?? '').slice(0, 200));

    if (!name || !phone || !county || !message || (!isDispatcher && !email)) {
      return res.status(400).json({ error: 'Please complete all required fields.' });
    }

    if (email && !EMAIL_REGEX.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }

    const result = await sendLeadEmail({
      source,
      name,
      phone,
      email: email || undefined,
      county,
      inmateName: inmateName || undefined,
      message,
    });

    if (!result.configured) {
      return res.status(503).json({
        success: false,
        accepted: false,
        demo: true,
        error: 'Email delivery is temporarily unavailable. Please call or text (573) 854-9264 directly.',
      });
    }

    if (!result.accepted) {
      return res.status(502).json({
        success: false,
        accepted: false,
        error: result.error || 'Unable to deliver inquiry email. Please call or text (573) 854-9264 directly.',
      });
    }

    return res.status(200).json({
      success: true,
      accepted: true,
      adminSent: result.adminSent,
      clientSent: result.clientSent,
    });
  } catch (err) {
    console.error('Vercel /api/contact error:', err instanceof Error ? err.message : 'Unknown error');
    return res.status(500).json({
      success: false,
      accepted: false,
      error: 'Internal server error. Please call or text (573) 854-9264 directly.',
    });
  }
}
