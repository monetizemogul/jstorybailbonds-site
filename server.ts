import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { Resend } from 'resend';
import compression from "compression";
import { GoogleGenAI } from "@google/genai";
import dotenv from 'dotenv';
import { escapeHtml } from "./src/utils/seoData";
import {
  BARE_HOST,
  CANONICAL_HOST,
  CANONICAL_ORIGIN,
  RouteMatch,
  resolveRoute,
} from "./src/utils/routeRegistry";
import { injectSeoIntoHtml, resolveBuildId } from "./src/utils/htmlInjector";

dotenv.config();

const BUILD_ID = resolveBuildId();

const resendApiKey = process.env.RESEND_API_KEY?.trim();
const resend = resendApiKey ? new Resend(resendApiKey) : null;
const CONTACT_EMAIL = (process.env.CONTACT_EMAIL || process.env.VITE_CONTACT_EMAIL || "jodystory95@yahoo.com").trim();
const FROM_EMAIL = (process.env.FROM_EMAIL || process.env.VITE_FROM_EMAIL || 'Jody Story Bail Bonds <onboarding@resend.dev>').trim();

const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
}) : null;

const SYSTEM_PROMPT = `
You are the 24/7 AI Contact Assistant for "Jody Story Bail Bonds LLC".
Your purpose is to answer user questions about bail bonds, explain release processes, and help users get in touch with Jody Story and licensed bail bondsmen immediately.

Company Info:
- Company Name: Jody Story Bail Bonds LLC
- Service: 24/7 Missouri Bail Bond assistance & fast jail release
- Primary Phone: 573-854-9264 (Call or Text anytime 24/7)
- Email: jodystory95@yahoo.com
- Service Base: Potosi, MO
- Coverage: 11 Primary Missouri counties (Washington County, St. Francois County, Ste. Genevieve County, Madison County, Franklin County, Iron County, Dent County, Wayne County, Reynolds County, Stoddard County, and Dunklin County)
- Values: Fast, Confidential, 24/7 Availability, Respectful Service

Key Guidelines & Rules:
1. Standard bail bond fee in Missouri is typically 10% of the total bail set by the court.
2. If the user needs immediate help posting bail for someone in custody, ask for:
   - Inmate's full name
   - County/Facility where they are held
   - A callback phone number where Jody or an agent can reach them.
3. Be reassuring, polite, clear, and empathetic. Families facing arrest situations are under stress.
4. IMPORTANT: You are an AI assistant for information and dispatch assistance; you are NOT a lawyer and CANNOT provide legal advice. Remind callers to speak with a licensed defense attorney for legal representation.
5. Emphasize that Jody Story Bail Bonds is available 24 hours a day, 7 days a week, 365 days a year at 573-854-9264.
6. Reassure users who share contact details that Jody Story receives an instant notification of their request.
`;

function getStaticFilePath(filename: string): string | null {
  const candidates = process.env.NODE_ENV === "production"
    ? [path.join(process.cwd(), "dist", filename), path.join(process.cwd(), "public", filename)]
    : [path.join(process.cwd(), "public", filename), path.join(process.cwd(), "dist", filename)];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

function parseTrustProxySetting(): boolean | number | string {
  const raw = (process.env.TRUST_PROXY || "").trim();
  if (!raw) {
    // Only trust a single upstream reverse-proxy hop in production by default;
    // set TRUST_PROXY explicitly to match your hosting proxy IP/CIDR/hop count.
    return process.env.NODE_ENV === "production" ? 1 : false;
  }
  const lower = raw.toLowerCase();
  if (lower === "false" || lower === "0") return false;
  if (lower === "true") return 1;
  if (/^\d+$/.test(raw)) return Number(raw);
  return raw;
}

const ALLOWED_PRODUCTION_HOSTS = new Set<string>([BARE_HOST, CANONICAL_HOST]);

function normalizeHostHeader(raw: string): string {
  const first = raw.split(",")[0].trim().toLowerCase();
  const match = first.match(/^([a-z0-9.-]+)(?::(80|443|3000))?$/);
  return match ? match[1] : "";
}

function getEffectiveHost(req: express.Request): string {
  const candidate = req.app.get("trust proxy")
    ? (req.headers["x-forwarded-host"] || req.headers.host || "")
    : (req.headers.host || "");
  const raw = Array.isArray(candidate) ? candidate[0] : String(candidate);
  const hostname = normalizeHostHeader(raw);
  return ALLOWED_PRODUCTION_HOSTS.has(hostname) ? hostname : "";
}

function getEffectiveProto(req: express.Request): "https" | "http" {
  return req.protocol === "https" ? "https" : "http";
}

function sanitizeRedirectPath(targetPath: string): string {
  if (
    !targetPath ||
    !targetPath.startsWith("/") ||
    targetPath.startsWith("//") ||
    targetPath.includes("\\") ||
    /[\r\n\0]/.test(targetPath)
  ) {
    return "/";
  }
  return targetPath;
}

function sanitizeQueryString(rawQuery: string): string {
  if (!rawQuery || /[\r\n\0]/.test(rawQuery)) return "";
  return rawQuery.startsWith("?") ? rawQuery : "";
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.set("trust proxy", parseTrustProxySetting());
  app.use(compression());

  app.use((req, res, next) => {
    res.setHeader("X-Build-Id", BUILD_ID);
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS, PUT, PATCH, DELETE");
    res.setHeader("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, Authorization");

    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });

  // Unified single-hop 301 redirect middleware
  app.use((req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      return next();
    }

    const productionHost = getEffectiveHost(req);
    const proto = getEffectiveProto(req);
    const needsHttpsWww = productionHost !== "" && (productionHost === BARE_HOST || proto !== "https");

    const rawPath = req.path;
    const cleanPath = rawPath.toLowerCase().replace(/\/+$/, "") || "/";
    const query = sanitizeQueryString(req.url.slice(req.path.length));

    const isStaticOrApi =
      cleanPath.startsWith("/api/") ||
      cleanPath.startsWith("/assets/") ||
      cleanPath.startsWith("/@") ||
      cleanPath.startsWith("/src/") ||
      cleanPath.startsWith("/node_modules/") ||
      cleanPath === "/favicon.ico" ||
      cleanPath === "/robots.txt" ||
      cleanPath === "/sitemap.xml" ||
      cleanPath === "/build-info.json" ||
      cleanPath.endsWith(".txt") ||
      /\.[a-zA-Z0-9]{2,5}$/.test(cleanPath);

    if (isStaticOrApi) {
      if (needsHttpsWww) {
        const safePath = sanitizeRedirectPath(rawPath);
        return res.redirect(301, `${CANONICAL_ORIGIN}${safePath}${query}`);
      }
      return next();
    }

    const hadTrailingSlash = rawPath.endsWith("/") && rawPath.length > 1;
    const normalizedPath = hadTrailingSlash ? (rawPath.replace(/\/+$/, "") || "/") : rawPath;
    const routeMatch = resolveRoute(normalizedPath);

    const targetPath = sanitizeRedirectPath(
      (routeMatch.status === 301 && routeMatch.redirectUrl)
        ? routeMatch.redirectUrl
        : normalizedPath
    );

    const pathChanged = targetPath !== rawPath;

    if (needsHttpsWww || pathChanged) {
      const location = needsHttpsWww
        ? `${CANONICAL_ORIGIN}${targetPath}${query}`
        : `${targetPath}${query}`;
      return res.redirect(301, location);
    }

    (req as any).routeMatch = routeMatch;
    next();
  });

  // Explicit single handlers for crawler and AI search engine discovery files
  app.get("/robots.txt", (_req, res) => {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=86400");
    const filePath = getStaticFilePath("robots.txt");
    if (filePath) {
      return res.sendFile(filePath);
    }
    return res.send(`User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${CANONICAL_ORIGIN}/sitemap.xml\n`);
  });

  app.get("/sitemap.xml", (_req, res) => {
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=86400");
    const filePath = getStaticFilePath("sitemap.xml");
    if (filePath) {
      return res.sendFile(filePath);
    }
    return res.status(404).type("application/xml").send("<error>Sitemap not found</error>");
  });

  app.get("/llms.txt", (_req, res) => {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=86400");
    const filePath = getStaticFilePath("llms.txt");
    if (filePath) {
      return res.sendFile(filePath);
    }
    return res.status(404).send("# Jody Story Bail Bonds\n> 24/7 Missouri Bail Bond Services\n");
  });

  app.get("/llms-full.txt", (_req, res) => {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=86400");
    const filePath = getStaticFilePath("llms-full.txt");
    if (filePath) {
      return res.sendFile(filePath);
    }
    return res.status(404).send("# Jody Story Bail Bonds\n> 24/7 Missouri Bail Bond Services Full Documentation\n");
  });

  app.get("/build-info.json", (_req, res) => {
    const filePath = getStaticFilePath("build-info.json");
    if (filePath) {
      res.setHeader("Cache-Control", "no-store");
      return res.sendFile(filePath);
    }
    return res.json({
      buildId: BUILD_ID,
      canonicalOrigin: CANONICAL_ORIGIN,
      renderingMode: process.env.NODE_ENV === "production" ? "express-ssr" : "vite-dev-ssr",
    });
  });

  // Dedicated case-insensitive handler for official brand logos & photos
  const LOGO_FILENAMES = [
    "Jody_Story_Bailbonds_Logo.jpg",
    "jody_story_bailbonds_logo.jpg",
    "jody_story_logo.jpg",
    "logo.jpg",
    "logo.png",
    "jody_story_bailbonds.jpg"
  ];

  LOGO_FILENAMES.forEach((filename) => {
    app.get(`/${filename}`, (_req, res) => {
      res.setHeader("Content-Type", "image/jpeg");
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");

      const directPath = getStaticFilePath(filename);
      if (directPath) {
        return res.sendFile(directPath);
      }
      const fallbackPath = getStaticFilePath("Jody_Story_Bailbonds_Logo.jpg");
      if (fallbackPath) {
        return res.sendFile(fallbackPath);
      }
      return res.status(404).send("Image not found");
    });
  });

  app.use(express.json());

  // Contact form API endpoint
  app.post("/api/contact", async (req, res) => {
    try {
      const name = String(req.body?.name ?? "").trim().slice(0, 200);
      const phone = String(req.body?.phone ?? "").trim().slice(0, 60);
      const email = String(req.body?.email ?? "").trim().slice(0, 200);
      const county = String(req.body?.county ?? "").trim().slice(0, 120);
      const message = String(req.body?.message ?? "").trim().slice(0, 4000);
      const inmateName = String(req.body?.inmateName ?? "").trim().slice(0, 200);

      if (!name || !phone || !email || !county || !message) {
        return res.status(400).json({ error: "Please complete all required fields." });
      }

      const safeName = escapeHtml(name);
      const safePhone = escapeHtml(phone);
      const safePhoneHref = escapeHtml(phone.replace(/[^0-9+]/g, ""));
      const safeEmail = escapeHtml(email);
      const safeCounty = escapeHtml(county);
      const safeInmate = escapeHtml(inmateName || "N/A");
      const safeMessage = escapeHtml(message).replace(/\r?\n/g, "<br />");

      if (!resend) {
        return res.json({ success: true, demo: true, message: "Demo mode: email delivery not configured." });
      }

      let adminSendError: any = null;
      let adminSendData: any = null;

      try {
        const { data, error } = await resend.emails.send({
          from: FROM_EMAIL,
          to: [CONTACT_EMAIL],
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
          from: FROM_EMAIL,
          to: [email],
          subject: `Request Received: Jody Story Bail Bonds LLC`,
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
                  Call us directly 24/7: <a href="tel:5738549264" style="font-size: 18px; color: #00D2FF; font-weight: bold; text-decoration: none;">573-854-9264</a>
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
        return res.status(502).json({ error: "Unable to deliver inquiry email. Please call (573) 854-9264 directly." });
      }

      res.status(200).json({
        success: true,
        adminSent: !adminSendError,
        clientSent: !clientSendError,
        data: adminSendData || clientSendData
      });
    } catch (err) {
      console.error("Server API error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Chat API endpoint
  app.post("/api/chat", async (req, res) => {
    try {
      const message = String(req.body?.message ?? "").trim().slice(0, 4000);
      const history = Array.isArray(req.body?.history) ? req.body.history.slice(-20) : [];

      if (!message) {
        return res.status(400).json({ error: "Message is required." });
      }

      if (!ai) {
        return res.status(200).json({ text: "Demo mode: AI features will be available once a GEMINI_API_KEY is configured. Please call us at 573-854-9264 for immediate assistance." });
      }

      const contents = [...history, { role: 'user', parts: [{ text: message }] }];

      if (resend) {
        const phoneRegex = /\b(?:\+?1[-. ]?)?\(?([0-9]{3})\)?[-. ]?([0-9]{3})[-. ]?([0-9]{4})\b/;
        const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;
        const hasPhone = phoneRegex.test(message);
        const hasEmail = emailRegex.test(message);
        const isLead = hasPhone || hasEmail || /call\s+me|contact\s+me|my\s+number|reach\s+me|inmate|bail|jail|bond/i.test(message);

        if (isLead) {
          const phoneMatch = message.match(phoneRegex);
          const detectedPhone = phoneMatch ? phoneMatch[0] : "See transcript";
          const safeDetectedPhone = escapeHtml(detectedPhone);
          const safeDetectedPhoneHref = escapeHtml(detectedPhone.replace(/[^0-9+]/g, ""));
          const safeLatestMessage = escapeHtml(message).replace(/\r?\n/g, "<br />");
          const safeTranscript = contents.slice(-6).map((c: any) => {
            const roleLabel = c?.role === 'user' ? 'Visitor' : 'AI Assistant';
            const partText = escapeHtml(String(c?.parts?.[0]?.text ?? ''));
            return `<div style="margin-bottom: 8px;"><strong>${roleLabel}:</strong> ${partText}</div>`;
          }).join('');

          resend.emails.send({
            from: FROM_EMAIL,
            to: [CONTACT_EMAIL],
            subject: `AI Chat Notification: Lead from Website (${detectedPhone !== "See transcript" ? detectedPhone : "New Chat Lead"})`,
            html: `
              <div style="font-family: serif; padding: 25px; color: #111; border: 1px solid #ddd; background-color: #fcfcfc; max-width: 600px; margin: 0 auto; border-top: 4px solid #00D2FF;">
                <h2 style="color: #0b132b; margin-bottom: 15px; font-style: italic;">AI Chat Lead Notification</h2>
                <div style="background: #f0fafc; padding: 15px; border-left: 4px solid #00D2FF; margin: 15px 0;">
                  <p style="margin: 0; font-size: 15px; color: #111; font-style: italic;">"${safeLatestMessage}"</p>
                </div>
                ${hasPhone ? `<p style="font-size: 16px; font-weight: bold; color: #00D2FF; margin: 15px 0;">Direct Phone Number: <a href="tel:${safeDetectedPhoneHref}">${safeDetectedPhone}</a></p>` : ''}
                <div style="background: #f7f9fa; padding: 12px; border-radius: 4px; font-size: 12px; color: #444; font-family: monospace;">
                  ${safeTranscript}
                </div>
              </div>
            `
          }).catch(e => console.error("Error sending AI chat notification:", e));
        }
      }

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: contents,
        config: {
          systemInstruction: SYSTEM_PROMPT,
        },
      });

      res.json({ text: response.text });
    } catch (err: any) {
      console.error("Chat API error:", err);
      const errorMessage = err?.message || String(err);

      if (
        errorMessage.includes("429") ||
        errorMessage.toLowerCase().includes("rate") ||
        errorMessage.toLowerCase().includes("quota") ||
        errorMessage.toLowerCase().includes("exhausted") ||
        errorMessage.toLowerCase().includes("limit")
      ) {
        return res.json({
          text: "Please accept our apologies: our automated chat assistant is currently experiencing heavy request volume. For fast, confidential 24/7 assistance with any bail bond, please call Jody Story Bail Bonds directly at 573-854-9264."
        });
      }

      return res.json({
        text: "Our AI assistant is temporarily offline. For immediate, direct assistance with fast, confidential Missouri bail bonds, please call us 24/7 at 573-854-9264."
      });
    }
  });

  function readSitemapUrls(): string[] {
    const sitemapPath = getStaticFilePath("sitemap.xml");
    if (!sitemapPath) return [];
    const xmlContent = fs.readFileSync(sitemapPath, "utf-8");
    const locRegex = /<loc>(https:\/\/www\.jstorybailbonds\.com\/[^<]*)<\/loc>/g;
    const urls: string[] = [];
    let match: RegExpExecArray | null;
    while ((match = locRegex.exec(xmlContent)) !== null) {
      urls.push(match[1].replace(/&amp;/g, "&").trim());
    }
    return urls;
  }

  app.get("/api/indexnow/info", async (_req, res) => {
    try {
      const defaultKey = "j6d7dnc3kqjx9eqpf5j58ceve38dwbj1";
      const key = (process.env.INDEXNOW_KEY || defaultKey).trim();
      const host = CANONICAL_HOST;
      const keyLocation = `${CANONICAL_ORIGIN}/${key}.txt`;

      let urls: string[] = [];
      try {
        urls = readSitemapUrls();
      } catch (e) {
        console.error("Error reading sitemap for IndexNow:", e);
      }

      res.json({
        success: true,
        host,
        keyLocation,
        totalUrls: urls.length,
        sampleUrls: urls.slice(0, 5),
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to load IndexNow info" });
    }
  });

  app.post("/api/indexnow/submit", async (req, res) => {
    try {
      const defaultKey = "j6d7dnc3kqjx9eqpf5j58ceve38dwbj1";
      const key = (process.env.INDEXNOW_KEY || defaultKey).trim();
      const host = CANONICAL_HOST;
      const keyLocation = `${CANONICAL_ORIGIN}/${key}.txt`;

      const { customUrls } = req.body || {};
      let urlsToSubmit: string[] = [];

      if (customUrls && Array.isArray(customUrls) && customUrls.length > 0) {
        urlsToSubmit = customUrls
          .map((u: unknown) => String(u).trim())
          .filter((u: string) => u.startsWith(`${CANONICAL_ORIGIN}/`));
      } else {
        urlsToSubmit = readSitemapUrls();
      }

      if (urlsToSubmit.length === 0) {
        return res.status(400).json({ error: "No valid canonical URLs found to submit" });
      }

      const payload = { host, key, keyLocation, urlList: urlsToSubmit };
      const searchEngines = [
        "https://api.indexnow.org/indexnow",
        "https://www.bing.com/indexnow",
        "https://search.yandex.com/indexnow"
      ];

      const results = [];
      for (const engine of searchEngines) {
        try {
          const response = await fetch(engine, {
            method: "POST",
            headers: { "Content-Type": "application/json; charset=utf-8" },
            body: JSON.stringify(payload),
          });
          results.push({
            engine,
            status: response.status,
            statusText: response.statusText,
            success: response.status === 200 || response.status === 202,
          });
        } catch (engineError: any) {
          results.push({
            engine,
            success: false,
            error: engineError.message || "Network request failed",
          });
        }
      }

      res.json({
        success: results.some(r => r.success),
        submittedCount: urlsToSubmit.length,
        results,
      });
    } catch (err: any) {
      console.error("Error submitting to IndexNow:", err);
      res.status(500).json({ error: err.message || "Internal server error during IndexNow submission" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "custom",
    });

    app.use(vite.middlewares);

    app.use(async (req, res, next) => {
      if (req.method !== "GET" && req.method !== "HEAD") {
        return next();
      }

      const cleanPath = req.path.toLowerCase().replace(/\/+$/, "") || "/";
      if (
        cleanPath.startsWith("/api/") ||
        cleanPath.startsWith("/assets/") ||
        cleanPath.startsWith("/@") ||
        cleanPath.startsWith("/src/") ||
        cleanPath.startsWith("/node_modules/") ||
        /\.[a-zA-Z0-9]{2,5}$/.test(cleanPath)
      ) {
        return next();
      }

      const routeMatch: RouteMatch = (req as any).routeMatch || resolveRoute(req.path);

      try {
        let template = fs.readFileSync(path.resolve(process.cwd(), "index.html"), "utf-8");
        template = await vite.transformIndexHtml(req.originalUrl, template);

        if (routeMatch.status === 404) {
          res.status(404);
          res.setHeader("X-Robots-Tag", "noindex, nofollow");
        } else {
          res.status(200);
          res.setHeader("X-Robots-Tag", "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1");
        }

        template = injectSeoIntoHtml(template, req.path, routeMatch, BUILD_ID);

        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        return res.send(template);
      } catch (e) {
        return next(e);
      }
    });
  } else {
    const distPath = path.join(process.cwd(), 'dist');

    app.use('/assets', express.static(path.join(distPath, 'assets'), {
      maxAge: '1y',
      immutable: true,
      index: false
    }));

    app.use(express.static(distPath, {
      maxAge: '1d',
      index: false
    }));

    app.get('*', (req, res) => {
      const cleanPath = req.path.toLowerCase().replace(/\/+$/, "") || "/";

      if (
        cleanPath.startsWith("/api/") ||
        cleanPath.startsWith("/assets/") ||
        /\.(js|mjs|cjs|css|map|png|jpg|jpeg|gif|svg|webp|ico|woff|woff2|ttf|eot|json|xml|txt|pdf)$/i.test(cleanPath)
      ) {
        res.setHeader("X-Robots-Tag", "noindex, nofollow");
        return res.status(404).type("text/plain").send("Not Found");
      }

      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
      res.setHeader("Content-Type", "text/html; charset=utf-8");

      const routeMatch: RouteMatch = (req as any).routeMatch || resolveRoute(req.path);

      if (routeMatch.status === 404) {
        res.status(404);
        res.setHeader("X-Robots-Tag", "noindex, nofollow");
      } else {
        res.status(200);
        res.setHeader("X-Robots-Tag", "index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1");
      }

      try {
        let html = fs.readFileSync(path.join(distPath, 'index.html'), 'utf-8');
        html = injectSeoIntoHtml(html, req.path, routeMatch, BUILD_ID);
        return res.send(html);
      } catch (_e) {
        return res.status(500).type("text/plain").send("Internal Server Error");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT} [buildId=${BUILD_ID}]`);
  });
}

startServer();
