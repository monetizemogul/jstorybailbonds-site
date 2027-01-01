import { Resend } from 'resend';

const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 5;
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
    return res.status(429).json({ error: 'Too many requests. Please call (573) 854-9264 directly.' });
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

    const isDispatcher = body.source === 'express-dispatcher';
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

    const resendApiKey = process.env.RESEND_API_KEY?.trim();
    const contactEmail = (process.env.CONTACT_EMAIL || process.env.VITE_CONTACT_EMAIL || 'jodystory95@yahoo.com').trim();
    const fromEmail = (process.env.FROM_EMAIL || process.env.VITE_FROM_EMAIL || 'Jody Story Bail Bonds <onboarding@resend.dev>').trim();

    if (!resendApiKey) {
      return res.status(200).json({ success: true, demo: true, message: 'Email delivery is not configured on this environment.' });
    }

    const resend = new Resend(resendApiKey);
    const safeName = escapeHtml(name);
    const safePhone = escapeHtml(phone);
    const safePhoneHref = escapeHtml(phone.replace(/[^0-9+]/g, ''));
    const safeEmail = escapeHtml(email || 'Not provided');
    const safeCounty = escapeHtml(county);
    const safeInmate = escapeHtml(inmateName || 'N/A');
    const safeMessage = escapeHtml(message).replace(/\r?\n/g, '<br />');

    let adminSent = false;
    try {
      const { error } = await resend.emails.send({
        from: fromEmail,
        to: [contactEmail],
        ...(email ? { replyTo: email } : {}),
        subject: isDispatcher
          ? `Express Dispatch Lead: ${name} (${county})`
          : `New Bail Bond Lead: ${name} (${county})`,
        html: `
          <div style="font-family: serif; padding: 30px; color: #111; border: 1px solid #ddd; background-color: #fcfcfc; max-width: 600px; margin: 0 auto; border-top: 4px solid #00D2FF;">
            <h2 style="color: #0b132b; font-style: italic; margin-bottom: 20px;">New Bond Inquiry Alert</h2>
            <hr style="border: 0; border-top: 1px solid #eee; margin-bottom: 20px;" />
            <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 14px;">
              <tr><td style="padding: 6px 0; font-weight: bold; width: 150px;">Name:</td><td style="padding: 6px 0;">${safeName}</td></tr>
              <tr><td style="padding: 6px 0; font-weight: bold;">Phone:</td><td style="padding: 6px 0;"><a href="tel:${safePhoneHref}" style="color: #00A3E0; text-decoration: none; font-weight: bold;">${safePhone}</a></td></tr>
              <tr><td style="padding: 6px 0; font-weight: bold;">Email:</td><td style="padding: 6px 0;">${email ? `<a href="mailto:${safeEmail}" style="color: #00A3E0; text-decoration: none;">${safeEmail}</a>` : 'Not provided'}</td></tr>
              <tr><td style="padding: 6px 0; font-weight: bold;">County of Arrest:</td><td style="padding: 6px 0;">${safeCounty}</td></tr>
              <tr><td style="padding: 6px 0; font-weight: bold;">Inmate Name:</td><td style="padding: 6px 0;">${safeInmate}</td></tr>
            </table>
            <h3 style="color: #0b132b; margin-top: 25px; margin-bottom: 10px; font-size: 15px;">Inquiry Message:</h3>
            <blockquote style="background: #f7f9fa; padding: 15px; border-left: 4px solid #00D2FF; font-style: italic; margin: 0;">
              ${safeMessage}
            </blockquote>
            <div style="margin-top: 30px; font-size: 11px; color: #555; text-align: center;">
              Generated from www.jstorybailbonds.com • Available 24/7/365
            </div>
          </div>
        `,
      });
      adminSent = !error;
    } catch {
      adminSent = false;
    }

    // Minimal auto-responder without echoing untrusted user text (reduces spam/phishing relay risk).
    let clientSent = false;
    if (!isDispatcher && email) {
      try {
        const { error } = await resend.emails.send({
          from: fromEmail,
          to: [email],
          subject: 'Inquiry Received: Jody Story Bail Bonds LLC',
          html: `
            <div style="font-family: serif; padding: 30px; color: #111; border: 1px solid #ddd; background-color: #fcfcfc; max-width: 600px; margin: 0 auto; border-top: 4px solid #00D2FF;">
              <h2 style="color: #0b132b; font-style: italic; margin-bottom: 20px;">We Have Received Your Inquiry</h2>
              <p style="font-size: 15px; line-height: 1.6; color: #333;">
                Thank you for contacting Jody Story Bail Bonds LLC. If you did not submit this request, you may safely disregard this email.
              </p>
              <div style="background-color: #f0fafc; padding: 20px; border: 1px solid #d0f0f5; border-radius: 4px; margin: 25px 0;">
                <p style="margin: 0 0 10px 0; font-weight: bold; font-size: 16px; color: #0b132b;">Need Immediate Help?</p>
                <p style="margin: 0; font-size: 15px; line-height: 1.6;">
                  Call us directly 24/7 at <a href="tel:5738549264" style="font-size: 18px; color: #00A3E0; font-weight: bold; text-decoration: none;">(573) 854-9264</a>
                </p>
              </div>
              <p style="font-size: 12px; color: #555;">
                Jody Story Bail Bonds LLC is a bail bond agency, not a law firm.
              </p>
            </div>
          `,
        });
        clientSent = !error;
      } catch {
        clientSent = false;
      }
    }

    if (!adminSent) {
      return res.status(502).json({ error: 'Unable to deliver inquiry email. Please call (573) 854-9264 directly.' });
    }

    return res.status(200).json({
      success: true,
      adminSent,
      clientSent,
    });
  } catch (err) {
    console.error('Vercel /api/contact error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
