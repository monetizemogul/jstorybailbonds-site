import { GoogleGenAI } from '@google/genai';
import { Resend } from 'resend';

function escapeHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const SYSTEM_PROMPT = `
You are the 24/7 AI Contact Assistant for "Jody Story Bail Bonds LLC".
Your purpose is to answer user questions about bail bonds, explain release processes, and help users get in touch with Jody Story and licensed bail bondsmen immediately.

Company Info:
- Company Name: Jody Story Bail Bonds LLC
- Service: 24/7 Missouri Bail Bond assistance & fast jail release
- Primary Phone: 573-854-9264 (Call or Text anytime 24/7)
- Email: jodystory95@yahoo.com
- Coverage: 11 Primary Missouri counties (Washington, St. Francois, Ste. Genevieve, Madison, Franklin, Iron, Dent, Wayne, Reynolds, Stoddard, and Dunklin Counties)

Rules:
1. Standard bail bond fee in Missouri is typically 10% of the total bail set by the court.
2. If the user needs immediate help posting bail, ask for inmate's full name, county/facility, and callback phone number.
3. You are NOT a lawyer and CANNOT provide legal advice.
4. Emphasize 24/7 availability at 573-854-9264.
`;

export default async function handler(req: any, res: any) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', 'https://www.jstorybailbonds.com');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const message = String(body.message ?? '').trim().slice(0, 4000);
    const history = Array.isArray(body.history) ? body.history.slice(-20) : [];

    if (!message) {
      return res.status(400).json({ error: 'Message is required.' });
    }

    const geminiApiKey = process.env.GEMINI_API_KEY?.trim();
    if (!geminiApiKey) {
      return res.status(200).json({
        text: 'For immediate 24/7 Missouri bail bond assistance, please call Jody Story Bail Bonds directly at 573-854-9264.',
      });
    }

    const contents = [...history, { role: 'user', parts: [{ text: message }] }];

    const resendApiKey = process.env.RESEND_API_KEY?.trim();
    const contactEmail = (process.env.CONTACT_EMAIL || process.env.VITE_CONTACT_EMAIL || 'jodystory95@yahoo.com').trim();
    const fromEmail = (process.env.FROM_EMAIL || process.env.VITE_FROM_EMAIL || 'Jody Story Bail Bonds <onboarding@resend.dev>').trim();

    if (resendApiKey) {
      const phoneRegex = /\b(?:\+?1[-. ]?)?\(?([0-9]{3})\)?[-. ]?([0-9]{3})[-. ]?([0-9]{4})\b/;
      const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;
      const hasPhone = phoneRegex.test(message);
      const isLead =
        hasPhone ||
        emailRegex.test(message) ||
        /call\s+me|contact\s+me|my\s+number|reach\s+me|inmate|bail|jail|bond/i.test(message);

      if (isLead) {
        const resend = new Resend(resendApiKey);
        const phoneMatch = message.match(phoneRegex);
        const detectedPhone = phoneMatch ? phoneMatch[0] : 'See transcript';
        const safeDetectedPhone = escapeHtml(detectedPhone);
        const safePhoneHref = escapeHtml(detectedPhone.replace(/[^0-9+]/g, ''));
        const safeLatestMessage = escapeHtml(message).replace(/\r?\n/g, '<br />');
        const safeTranscript = contents
          .slice(-6)
          .map((c: any) => {
            const roleLabel = c?.role === 'user' ? 'Visitor' : 'AI Assistant';
            const partText = escapeHtml(String(c?.parts?.[0]?.text ?? ''));
            return `<div style="margin-bottom: 8px;"><strong>${roleLabel}:</strong> ${partText}</div>`;
          })
          .join('');

        await resend.emails
          .send({
            from: fromEmail,
            to: [contactEmail],
            subject: `AI Chat Notification: Lead from Website (${detectedPhone !== 'See transcript' ? detectedPhone : 'New Chat Lead'})`,
            html: `
              <div style="font-family: serif; padding: 25px; color: #111; border: 1px solid #ddd; background-color: #fcfcfc; max-width: 600px; margin: 0 auto; border-top: 4px solid #00D2FF;">
                <h2 style="color: #0b132b; margin-bottom: 15px; font-style: italic;">AI Chat Lead Notification</h2>
                <div style="background: #f0fafc; padding: 15px; border-left: 4px solid #00D2FF; margin: 15px 0;">
                  <p style="margin: 0; font-size: 15px; color: #111; font-style: italic;">"${safeLatestMessage}"</p>
                </div>
                ${hasPhone ? `<p style="font-size: 16px; font-weight: bold; color: #00D2FF; margin: 15px 0;">Direct Phone Number: <a href="tel:${safePhoneHref}">${safeDetectedPhone}</a></p>` : ''}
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
  } catch (err: any) {
    console.error('Vercel /api/chat error:', err);
    return res.status(200).json({
      text: 'Our AI assistant is temporarily offline. For immediate 24/7 assistance with fast, confidential Missouri bail bonds, please call us at 573-854-9264.',
    });
  }
}
