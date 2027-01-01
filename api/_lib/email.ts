import { Resend } from 'resend';

export const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
export const DEFAULT_FROM_EMAIL = 'Jody Story Bail Bonds <notifications@jstorybailbonds.com>';
export const DEFAULT_CONTACT_EMAIL = 'jodystory95@yahoo.com';

export function escapeHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function stripHeaderControls(value: string): string {
  return String(value ?? '').replace(/[\r\n\0]+/g, ' ').trim();
}

export function getResendConfig() {
  const apiKey = process.env.RESEND_API_KEY?.trim() || '';
  const contactEmail = stripHeaderControls(process.env.CONTACT_EMAIL || DEFAULT_CONTACT_EMAIL) || DEFAULT_CONTACT_EMAIL;
  const fromEmail = stripHeaderControls(process.env.FROM_EMAIL || DEFAULT_FROM_EMAIL) || DEFAULT_FROM_EMAIL;
  return { apiKey, contactEmail, fromEmail };
}

export interface LeadEmailPayload {
  source: 'contact-form' | 'express-dispatcher';
  name: string;
  phone: string;
  email?: string;
  county: string;
  inmateName?: string;
  message: string;
}

export interface LeadEmailResult {
  configured: boolean;
  accepted: boolean;
  adminSent: boolean;
  clientSent: boolean;
  error?: string;
}

export async function sendLeadEmail(payload: LeadEmailPayload): Promise<LeadEmailResult> {
  const { apiKey, contactEmail, fromEmail } = getResendConfig();

  if (!apiKey) {
    return {
      configured: false,
      accepted: false,
      adminSent: false,
      clientSent: false,
      error: 'Email delivery is not configured on this environment.',
    };
  }

  const isDispatcher = payload.source === 'express-dispatcher';
  const safeEmailRaw = payload.email ? stripHeaderControls(payload.email) : '';
  const hasValidReplyTo = safeEmailRaw.length > 0 && EMAIL_REGEX.test(safeEmailRaw);

  const safeName = escapeHtml(payload.name);
  const safePhone = escapeHtml(payload.phone);
  const safePhoneHref = escapeHtml(payload.phone.replace(/[^0-9+]/g, ''));
  const safeEmail = escapeHtml(hasValidReplyTo ? safeEmailRaw : 'Not provided');
  const safeCounty = escapeHtml(payload.county);
  const safeInmate = escapeHtml(payload.inmateName || 'N/A');
  const safeMessage = escapeHtml(payload.message).replace(/\r?\n/g, '<br />');

  const subjectPrefix = isDispatcher ? 'Express Dispatch Lead' : 'New Bail Bond Lead';
  const subject = stripHeaderControls(`${subjectPrefix}: ${payload.name} (${payload.county})`).slice(0, 180);

  let resend: Resend | null = null;
  let adminSent = false;
  try {
    resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from: fromEmail,
      to: [contactEmail],
      ...(hasValidReplyTo ? { replyTo: safeEmailRaw } : {}),
      subject,
      html: `
        <div style="font-family: serif; padding: 30px; color: #111; border: 1px solid #ddd; background-color: #fcfcfc; max-width: 600px; margin: 0 auto; border-top: 4px solid #00D2FF;">
          <h2 style="color: #0b132b; font-style: italic; margin-bottom: 20px;">${isDispatcher ? 'Express Dispatch Inquiry Alert' : 'New Bond Inquiry Alert'}</h2>
          <hr style="border: 0; border-top: 1px solid #eee; margin-bottom: 20px;" />
          <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 14px;">
            <tr><td style="padding: 6px 0; font-weight: bold; width: 150px;">Name:</td><td style="padding: 6px 0;">${safeName}</td></tr>
            <tr><td style="padding: 6px 0; font-weight: bold;">Phone:</td><td style="padding: 6px 0;"><a href="tel:${safePhoneHref}" style="color: #00A3E0; text-decoration: none; font-weight: bold;">${safePhone}</a></td></tr>
            <tr><td style="padding: 6px 0; font-weight: bold;">Email:</td><td style="padding: 6px 0;">${hasValidReplyTo ? `<a href="mailto:${safeEmail}" style="color: #00A3E0; text-decoration: none;">${safeEmail}</a>` : 'Not provided'}</td></tr>
            <tr><td style="padding: 6px 0; font-weight: bold;">County of Arrest:</td><td style="padding: 6px 0;">${safeCounty}</td></tr>
            <tr><td style="padding: 6px 0; font-weight: bold;">Inmate Name:</td><td style="padding: 6px 0;">${safeInmate}</td></tr>
          </table>
          <h3 style="color: #0b132b; margin-top: 25px; margin-bottom: 10px; font-size: 15px;">Inquiry Message:</h3>
          <blockquote style="background: #f7f9fa; padding: 15px; border-left: 4px solid #00D2FF; font-style: italic; margin: 0;">
            ${safeMessage}
          </blockquote>
          <div style="margin-top: 30px; font-size: 11px; color: #555; text-align: center;">
            Sent from www.jstorybailbonds.com • Available 24/7/365
          </div>
        </div>
      `,
    });
    // Only treat as accepted when Resend returns a valid message ID with no error.
    adminSent = !error && Boolean(data?.id);
  } catch (err) {
    console.error('Resend admin notification error:', err instanceof Error ? err.message : 'Unknown error');
    adminSent = false;
  }

  // Send a minimal confirmation only to validated main contact-form emails
  // (never echo untrusted user input, mitigating spam/phishing relay abuse).
  let clientSent = false;
  if (resend && adminSent && !isDispatcher && hasValidReplyTo) {
    try {
      const { data, error } = await resend.emails.send({
        from: fromEmail,
        to: [safeEmailRaw],
        replyTo: contactEmail,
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
                Call or text us 24/7 at <a href="tel:5738549264" style="font-size: 18px; color: #00A3E0; font-weight: bold; text-decoration: none;">(573) 854-9264</a>
              </p>
            </div>
            <p style="font-size: 12px; color: #555;">
              Jody Story Bail Bonds LLC is a bail bond agency, not a law firm. We do not provide legal advice or attorney representation.
            </p>
          </div>
        `,
      });
      clientSent = !error && Boolean(data?.id);
    } catch {
      clientSent = false;
    }
  }

  return {
    configured: true,
    accepted: adminSent,
    adminSent,
    clientSent,
    ...(adminSent ? {} : { error: 'Unable to deliver inquiry email. Please call or text (573) 854-9264 directly.' }),
  };
}

export interface ChatLeadAlertPayload {
  latestMessage: string;
  transcript: Array<{ role: 'user' | 'model'; text: string }>;
  detectedPhone?: string;
  detectedEmail?: string;
}

export async function sendChatLeadAlert(payload: ChatLeadAlertPayload): Promise<boolean> {
  const { apiKey, contactEmail, fromEmail } = getResendConfig();
  if (!apiKey) return false;

  const cleanPhone = payload.detectedPhone ? stripHeaderControls(payload.detectedPhone) : '';
  const cleanEmail = payload.detectedEmail ? stripHeaderControls(payload.detectedEmail) : '';
  const hasValidReplyTo = cleanEmail.length > 0 && EMAIL_REGEX.test(cleanEmail);

  const safeDetectedPhone = escapeHtml(cleanPhone);
  const safePhoneHref = escapeHtml(cleanPhone.replace(/[^0-9+]/g, ''));
  const safeDetectedEmail = escapeHtml(cleanEmail);
  const safeLatestMessage = escapeHtml(payload.latestMessage).replace(/\r?\n/g, '<br />');
  const safeTranscript = payload.transcript
    .slice(-6)
    .map((entry) => {
      const label = entry.role === 'user' ? 'Visitor' : 'AI Assistant';
      return `<div style="margin-bottom: 8px;"><strong>${label}:</strong> ${escapeHtml(entry.text)}</div>`;
    })
    .join('');

  const subjectTag = cleanPhone || (hasValidReplyTo ? cleanEmail : 'New Chat Lead');
  const subject = stripHeaderControls(`AI Chat Lead Notification (${subjectTag})`).slice(0, 180);

  try {
    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from: fromEmail,
      to: [contactEmail],
      ...(hasValidReplyTo ? { replyTo: cleanEmail } : {}),
      subject,
      html: `
        <div style="font-family: serif; padding: 25px; color: #111; border: 1px solid #ddd; background-color: #fcfcfc; max-width: 600px; margin: 0 auto; border-top: 4px solid #00D2FF;">
          <h2 style="color: #0b132b; margin-bottom: 15px; font-style: italic;">AI Chat Lead Notification</h2>
          <div style="background: #f0fafc; padding: 15px; border-left: 4px solid #00D2FF; margin: 15px 0;">
            <p style="margin: 0; font-size: 15px; color: #111; font-style: italic;">"${safeLatestMessage}"</p>
          </div>
          ${cleanPhone ? `<p style="font-size: 16px; font-weight: bold; color: #00A3E0; margin: 10px 0;">Direct Phone Number: <a href="tel:${safePhoneHref}">${safeDetectedPhone}</a></p>` : ''}
          ${hasValidReplyTo ? `<p style="font-size: 14px; font-weight: bold; color: #00A3E0; margin: 10px 0;">Visitor Email: <a href="mailto:${safeDetectedEmail}">${safeDetectedEmail}</a></p>` : ''}
          <div style="background: #f7f9fa; padding: 12px; border-radius: 4px; font-size: 12px; color: #444; font-family: monospace;">
            ${safeTranscript}
          </div>
          <div style="margin-top: 20px; font-size: 11px; color: #555; text-align: center;">
            Sent from www.jstorybailbonds.com • Available 24/7/365
          </div>
        </div>
      `,
    });
    return !error && Boolean(data?.id);
  } catch (err) {
    console.error('Resend AI chat lead alert error:', err instanceof Error ? err.message : 'Unknown error');
    return false;
  }
}
