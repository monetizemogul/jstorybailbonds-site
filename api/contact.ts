import { Resend } from 'resend';

function escapeHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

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
    const name = String(body.name ?? '').trim().slice(0, 200);
    const phone = String(body.phone ?? '').trim().slice(0, 60);
    const email = String(body.email ?? '').trim().slice(0, 200);
    const county = String(body.county ?? '').trim().slice(0, 120);
    const message = String(body.message ?? '').trim().slice(0, 4000);
    const inmateName = String(body.inmateName ?? '').trim().slice(0, 200);

    if (!name || !phone || !email || !county || !message) {
      return res.status(400).json({ error: 'Please complete all required fields.' });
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
    const safeEmail = escapeHtml(email);
    const safeCounty = escapeHtml(county);
    const safeInmate = escapeHtml(inmateName || 'N/A');
    const safeMessage = escapeHtml(message).replace(/\r?\n/g, '<br />');

    let adminSendError: any = null;
    let adminSendData: any = null;

    try {
      const { data, error } = await resend.emails.send({
        from: fromEmail,
        to: [contactEmail],
        replyTo: email,
        subject: `New Bail Bond Lead: ${name} (${county})`,
        html: `
          <div style="font-family: serif; padding: 30px; color: #111; border: 1px solid #ddd; background-color: #fcfcfc; max-width: 600px; margin: 0 auto; border-top: 4px solid #00D2FF;">
            <h2 style="color: #0b132b; font-style: italic; margin-bottom: 20px;">New Bond Inquiry Alert</h2>
            <hr style="border: 0; border-top: 1px solid #eee; margin-bottom: 20px;" />
            <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 14px;">
              <tr><td style="padding: 6px 0; font-weight: bold; width: 150px;">Name:</td><td style="padding: 6px 0;">${safeName}</td></tr>
              <tr><td style="padding: 6px 0; font-weight: bold;">Phone:</td><td style="padding: 6px 0;"><a href="tel:${safePhoneHref}" style="color: #00D2FF; text-decoration: none; font-weight: bold;">${safePhone}</a></td></tr>
              <tr><td style="padding: 6px 0; font-weight: bold;">Email:</td><td style="padding: 6px 0;"><a href="mailto:${safeEmail}" style="color: #00D2FF; text-decoration: none;">${safeEmail}</a></td></tr>
              <tr><td style="padding: 6px 0; font-weight: bold;">County of Arrest:</td><td style="padding: 6px 0;">${safeCounty}</td></tr>
              <tr><td style="padding: 6px 0; font-weight: bold;">Inmate Name:</td><td style="padding: 6px 0;">${safeInmate}</td></tr>
            </table>
            <h3 style="color: #0b132b; margin-top: 25px; margin-bottom: 10px; font-size: 15px;">Inquiry Message:</h3>
            <blockquote style="background: #f7f9fa; padding: 15px; border-left: 4px solid #00D2FF; font-style: italic; margin: 0;">
              ${safeMessage}
            </blockquote>
            <div style="margin-top: 30px; font-size: 11px; color: #888; text-align: center;">
              Generated securely from www.jstorybailbonds.com • Available 24/7/365
            </div>
          </div>
        `,
      });
      if (error) adminSendError = error;
      else adminSendData = data;
    } catch (err: any) {
      adminSendError = err;
    }

    let clientSendError: any = null;
    let clientSendData: any = null;

    try {
      const { data, error } = await resend.emails.send({
        from: fromEmail,
        to: [email],
        subject: 'Request Received: Jody Story Bail Bonds LLC',
        html: `
          <div style="font-family: serif; padding: 30px; color: #111; border: 1px solid #ddd; background-color: #fcfcfc; max-width: 600px; margin: 0 auto; border-top: 4px solid #00D2FF;">
            <h2 style="color: #0b132b; font-style: italic; margin-bottom: 20px;">We Have Received Your Inquiry</h2>
            <p style="font-size: 15px; line-height: 1.6; color: #333;">Dear ${safeName},</p>
            <p style="font-size: 15px; line-height: 1.6; color: #333;">
              Thank you for contacting Jody Story Bail Bonds LLC. An agent has been dispatched to review your request for custody release in <strong>${safeCounty}</strong>.
            </p>
            <div style="background-color: #f0fafc; padding: 20px; border: 1px solid #d0f0f5; border-radius: 4px; margin: 25px 0;">
              <p style="margin: 0 0 10px 0; font-weight: bold; font-size: 16px; color: #0b132b;">Need Immediate Help?</p>
              <p style="margin: 0; font-size: 15px; line-height: 1.6;">
                Call us directly 24/7 at <a href="tel:5738549264" style="font-size: 18px; color: #00D2FF; font-weight: bold; text-decoration: none;">573-854-9264</a>
              </p>
            </div>
            <table style="width: 100%; font-size: 13px; color: #555;">
              <tr><td style="padding: 4px 0; font-weight: bold; width: 150px;">Inmate Name:</td><td>${safeInmate}</td></tr>
              <tr><td style="padding: 4px 0; font-weight: bold;">Arrest Jurisdiction:</td><td>${safeCounty}</td></tr>
              <tr><td style="padding: 4px 0; font-weight: bold;">Your Contact Phone:</td><td>${safePhone}</td></tr>
            </table>
          </div>
        `,
      });
      if (error) clientSendError = error;
      else clientSendData = data;
    } catch (err: any) {
      clientSendError = err;
    }

    if (adminSendError && clientSendError) {
      return res.status(502).json({ error: 'Unable to deliver inquiry email. Please call (573) 854-9264 directly.' });
    }

    return res.status(200).json({
      success: true,
      adminSent: !adminSendError,
      clientSent: !clientSendError,
      data: adminSendData || clientSendData,
    });
  } catch (err) {
    console.error('Vercel /api/contact error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}
