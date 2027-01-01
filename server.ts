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
import { BUSINESS } from "./src/config/business";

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
You are the 24/7 AI Contact Assistant for "${BUSINESS.legalName}".
Your purpose is to answer user questions about bail bonds, explain the general bail process, and help users reach ${BUSINESS.shortName}.

Company Info:
- Company Name: ${BUSINESS.legalName}
- Business Model: ${BUSINESS.businessType} based in ${BUSINESS.location.locality}, ${BUSINESS.location.region}
- Primary Phone: ${BUSINESS.phone.display} (Call or Text anytime 24/7)
- Email: ${BUSINESS.email}
- Website: ${BUSINESS.siteUrl}
- Hours: ${BUSINESS.hoursDescription}
- Coverage: ${BUSINESS.primaryCountiesCount} primary Missouri counties (${BUSINESS.primaryCountyNames.join(", ")})

Key Guidelines & Rules:
1. ${BUSINESS.pricingPolicy.typicalRateNote} ${BUSINESS.pricingPolicy.smallBondStatuteNote} ${BUSINESS.pricingPolicy.depositBondDistinction} ${BUSINESS.pricingPolicy.paymentPlanNote}
2. ${BUSINESS.releaseTimelineNote}
3. Do NOT state a street office address, license number, or trade association membership. Direct licensing verification inquiries to the ${BUSINESS.licensing.regulatorName} at ${BUSINESS.licensing.regulatorUrl}.
4. If the user needs immediate help posting bail, ask for:
   - Inmate's full name
   - County/Facility where they are held
   - A callback phone number.
5. IMPORTANT: ${BUSINESS.legalDisclaimer} Remind callers to speak with a licensed Missouri attorney for legal representation.
6. Emphasize 24/7 availability at ${BUSINESS.phone.display}.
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

const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

function stripHeaderControls(value: string): string {
  return String(value ?? "").replace(/[\r\n\0]+/g, " ").trim();
}

function getAllowedCorsOrigin(origin: string | undefined): string | null {
  if (!origin) return null;
  if (
    origin === CANONICAL_ORIGIN ||
    origin === `https://${BARE_HOST}` ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin) ||
    /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)*\.(vercel\.app|run\.app)$/.test(origin)
  ) {
    return origin;
  }
  return null;
}

function createRateLimiter(windowMs: number, maxRequests: number) {
  const hits = new Map<string, number[]>();
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || "unknown";
    const now = Date.now();
    const recent = (hits.get(ip) || []).filter((ts) => now - ts < windowMs);
    if (recent.length >= maxRequests) {
      const retryAfter = Math.max(1, Math.ceil((windowMs - (now - recent[0])) / 1000));
      res.setHeader("Retry-After", String(retryAfter));
      return res.status(429).json({ error: "Too many requests. Please call (573) 854-9264 directly." });
    }
    recent.push(now);
    hits.set(ip, recent);
    if (hits.size > 500) {
      for (const [k, v] of hits.entries()) {
        const pruned = v.filter((ts) => now - ts < windowMs);
        if (pruned.length === 0) hits.delete(k);
        else hits.set(k, pruned);
      }
    }
    return next();
  };
}

function sanitizeChatHistory(raw: unknown): Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(-12)
    .filter((entry: any) => entry && (entry.role === "user" || entry.role === "model"))
    .map((entry: any) => {
      const firstPart = Array.isArray(entry.parts) ? entry.parts[0] : null;
      const text = String(firstPart?.text ?? "").trim().slice(0, 2000);
      return { role: entry.role as "user" | "model", parts: [{ text }] };
    })
    .filter((entry) => entry.parts[0].text.length > 0);
}

const contactRateLimit = createRateLimiter(10 * 60 * 1000, 5);
const chatRateLimit = createRateLimiter(10 * 60 * 1000, 15);
const indexNowRateLimit = createRateLimiter(10 * 60 * 1000, 2);

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.disable("x-powered-by");
  app.set("trust proxy", parseTrustProxySetting());
  app.use(compression());

  app.use((req, res, next) => {
    res.setHeader("X-Build-Id", BUILD_ID);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(self)");
    res.setHeader("X-Permitted-Cross-Domain-Policies", "none");
    if (process.env.NODE_ENV === "production") {
      res.setHeader("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
    }

    if (req.path.startsWith("/api/")) {
      res.setHeader("Cache-Control", "no-store");
      const origin = typeof req.headers.origin === "string" ? req.headers.origin : undefined;
      const allowedOrigin = getAllowedCorsOrigin(origin);
      if (allowedOrigin) {
        res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
        res.setHeader("Vary", "Origin");
      }
      if (req.method === "OPTIONS") {
        res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        res.setHeader("Access-Control-Allow-Headers", "Origin, Content-Type, Accept, Authorization, X-IndexNow-Token");
        return res.sendStatus(origin && !allowedOrigin ? 403 : 204);
      }
      if (req.method === "POST" && origin && !allowedOrigin) {
        return res.status(403).json({ error: "Forbidden origin" });
      }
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

  app.use(express.json({ limit: "32kb" }));

  // Contact form API endpoint
  app.post("/api/contact", contactRateLimit, async (req, res) => {
    try {
      const isDispatcher = req.body?.source === "express-dispatcher";
      const name = stripHeaderControls(String(req.body?.name ?? "").slice(0, 200));
      const phone = stripHeaderControls(String(req.body?.phone ?? "").slice(0, 60));
      const email = stripHeaderControls(String(req.body?.email ?? "").slice(0, 150));
      const county = stripHeaderControls(String(req.body?.county ?? "").slice(0, 120));
      const message = String(req.body?.message ?? "").trim().slice(0, 4000);
      const inmateName = stripHeaderControls(String(req.body?.inmateName ?? "").slice(0, 200));

      if (!name || !phone || !county || !message || (!isDispatcher && !email)) {
        return res.status(400).json({ error: "Please complete all required fields." });
      }

      if (email && !EMAIL_REGEX.test(email)) {
        return res.status(400).json({ error: "Please enter a valid email address." });
      }

      const safeName = escapeHtml(name);
      const safePhone = escapeHtml(phone);
      const safePhoneHref = escapeHtml(phone.replace(/[^0-9+]/g, ""));
      const safeEmail = escapeHtml(email || "Not provided");
      const safeCounty = escapeHtml(county);
      const safeInmate = escapeHtml(inmateName || "N/A");
      const safeMessage = escapeHtml(message).replace(/\r?\n/g, "<br />");

      if (!resend) {
        return res.json({ success: true, demo: true, message: "Demo mode: email delivery not configured." });
      }

      let adminSent = false;
      try {
        const { error } = await resend.emails.send({
          from: FROM_EMAIL,
          to: [CONTACT_EMAIL],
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
                <tr><td style="padding: 6px 0; font-weight: bold;">Email:</td><td style="padding: 6px 0;">${email ? `<a href="mailto:${safeEmail}" style="color: #00A3E0; text-decoration: none;">${safeEmail}</a>` : "Not provided"}</td></tr>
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
            from: FROM_EMAIL,
            to: [email],
            subject: "Inquiry Received: Jody Story Bail Bonds LLC",
            html: `
              <div style="font-family: serif; padding: 30px; color: #111; border: 1px solid #ddd; background-color: #fcfcfc; max-width: 600px; margin: 0 auto; border-top: 4px solid #00D2FF;">
                <h2 style="color: #0b132b; font-style: italic; margin-bottom: 20px;">We Have Received Your Inquiry</h2>
                <p style="font-size: 15px; line-height: 1.6; color: #333;">
                  Thank you for contacting Jody Story Bail Bonds LLC. If you did not submit this request, you may safely disregard this email.
                </p>
                <div style="background-color: #f0fafc; padding: 20px; border: 1px solid #d0f0f5; border-radius: 4px; margin: 25px 0;">
                  <p style="margin: 0 0 10px 0; font-weight: bold; font-size: 16px; color: #0b132b;">Need Immediate Help?</p>
                  <p style="margin: 0; font-size: 15px; line-height: 1.6;">
                    Call us directly 24/7: <a href="tel:5738549264" style="font-size: 18px; color: #00A3E0; font-weight: bold; text-decoration: none;">(573) 854-9264</a>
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
        return res.status(502).json({ error: "Unable to deliver inquiry email. Please call (573) 854-9264 directly." });
      }

      res.status(200).json({
        success: true,
        adminSent,
        clientSent,
      });
    } catch (err) {
      console.error("Server API error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Chat API endpoint
  app.post("/api/chat", chatRateLimit, async (req, res) => {
    try {
      const message = String(req.body?.message ?? "").trim().slice(0, 2000);
      const history = sanitizeChatHistory(req.body?.history);

      if (!message) {
        return res.status(400).json({ error: "Message is required." });
      }

      if (!ai) {
        return res.status(200).json({ text: "Demo mode: AI features will be available once a GEMINI_API_KEY is configured. Please call us at (573) 854-9264 for immediate assistance." });
      }

      const contents = [...history, { role: "user" as const, parts: [{ text: message }] }];

      if (resend) {
        const phoneRegex = /\b(?:\+?1[-. ]?)?\(?([0-9]{3})\)?[-. ]?([0-9]{3})[-. ]?([0-9]{4})\b/;
        const emailRegex = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;
        const hasPhone = phoneRegex.test(message);
        const hasEmail = emailRegex.test(message);
        const isLead = hasPhone || hasEmail;

        if (isLead) {
          const phoneMatch = message.match(phoneRegex);
          const detectedPhone = stripHeaderControls(phoneMatch ? phoneMatch[0] : "New Chat Lead");
          const safeDetectedPhone = escapeHtml(detectedPhone);
          const safeDetectedPhoneHref = escapeHtml(detectedPhone.replace(/[^0-9+]/g, ""));
          const safeLatestMessage = escapeHtml(message).replace(/\r?\n/g, "<br />");
          const safeTranscript = contents.slice(-6).map((c) => {
            const roleLabel = c.role === "user" ? "Visitor" : "AI Assistant";
            const partText = escapeHtml(c.parts[0].text);
            return `<div style="margin-bottom: 8px;"><strong>${roleLabel}:</strong> ${partText}</div>`;
          }).join("");

          resend.emails.send({
            from: FROM_EMAIL,
            to: [CONTACT_EMAIL],
            subject: `AI Chat Lead Notification (${detectedPhone})`,
            html: `
              <div style="font-family: serif; padding: 25px; color: #111; border: 1px solid #ddd; background-color: #fcfcfc; max-width: 600px; margin: 0 auto; border-top: 4px solid #00D2FF;">
                <h2 style="color: #0b132b; margin-bottom: 15px; font-style: italic;">AI Chat Lead Notification</h2>
                <div style="background: #f0fafc; padding: 15px; border-left: 4px solid #00D2FF; margin: 15px 0;">
                  <p style="margin: 0; font-size: 15px; color: #111; font-style: italic;">"${safeLatestMessage}"</p>
                </div>
                ${hasPhone ? `<p style="font-size: 16px; font-weight: bold; color: #00A3E0; margin: 15px 0;">Direct Phone Number: <a href="tel:${safeDetectedPhoneHref}">${safeDetectedPhone}</a></p>` : ""}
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
          text: "Please accept our apologies: our automated chat assistant is currently experiencing heavy request volume. For 24/7 assistance with any bail bond, please call Jody Story Bail Bonds directly at (573) 854-9264."
        });
      }

      return res.json({
        text: "Our AI assistant is temporarily offline. For immediate 24/7 assistance with Missouri bail bonds, please call us at (573) 854-9264."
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

  app.post("/api/indexnow/submit", indexNowRateLimit, async (req, res) => {
    try {
      const adminToken = process.env.INDEXNOW_ADMIN_TOKEN?.trim();
      if (adminToken) {
        const authHeader = typeof req.headers.authorization === "string" ? req.headers.authorization : "";
        const xToken = typeof req.headers["x-indexnow-token"] === "string" ? req.headers["x-indexnow-token"] : "";
        const provided = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : xToken.trim();
        if (provided !== adminToken) {
          return res.status(401).json({ error: "Unauthorized" });
        }
      }

      const defaultKey = "j6d7dnc3kqjx9eqpf5j58ceve38dwbj1";
      const key = (process.env.INDEXNOW_KEY || defaultKey).trim();
      const host = CANONICAL_HOST;
      const keyLocation = `${CANONICAL_ORIGIN}/${key}.txt`;

      const { customUrls } = req.body || {};
      let urlsToSubmit: string[] = [];

      if (customUrls && Array.isArray(customUrls) && customUrls.length > 0) {
        urlsToSubmit = customUrls
          .slice(0, 100)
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

  app.all(["/api/contact", "/api/chat", "/api/indexnow/submit"], (_req, res) => {
    res.status(405).json({ error: "Method not allowed" });
  });
  app.all("/api/indexnow/info", (_req, res) => {
    res.status(405).json({ error: "Method not allowed" });
  });
  app.all("/api/*", (_req, res) => {
    res.status(404).json({ error: "API route not found" });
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
