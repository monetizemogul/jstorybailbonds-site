import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { Resend } from 'resend';
import compression from "compression";
import { GoogleGenAI } from "@google/genai";
import dotenv from 'dotenv';
import {
  SITE_URL,
  escapeHtml,
  getHtmlFallbackFor404,
  getSeoForHome,
  getSeoForPath,
} from "./src/utils/seoData";

dotenv.config();

const CANONICAL_HOST = "www.jstorybailbonds.com";
const BARE_HOST = "jstorybailbonds.com";
const CANONICAL_ORIGIN = SITE_URL; // https://www.jstorybailbonds.com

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
- Main Address: 102 North Mine St, Potosi, MO 63664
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

function safeJsonLd(graph: any[]): string {
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph })
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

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
  if (lower === "true") return 1; // avoid trusting arbitrary spoofed hop chains
  if (/^\d+$/.test(raw)) return Number(raw);
  return raw; // e.g. "loopback", "10.0.0.0/8", specific IP list
}

const ALLOWED_PRODUCTION_HOSTS = new Set([BARE_HOST, CANONICAL_HOST]);

function normalizeHostHeader(raw: string): string {
  const first = raw.split(",")[0].trim().toLowerCase();
  // Strip optional explicit HTTP/HTTPS ports only; reject malformed host strings
  const match = first.match(/^([a-z0-9.-]+)(?::(80|443|3000))?$/);
  return match ? match[1] : "";
}

function getEffectiveHost(req: express.Request): string {
  // Rely on Express's trust-proxy-aware req.hostname first; only inspect
  // X-Forwarded-Host when trust proxy is enabled and validate strictly.
  const candidate = req.app.get("trust proxy")
    ? (req.headers["x-forwarded-host"] || req.headers.host || "")
    : (req.headers.host || "");
  const raw = Array.isArray(candidate) ? candidate[0] : String(candidate);
  const hostname = normalizeHostHeader(raw);
  return ALLOWED_PRODUCTION_HOSTS.has(hostname) ? hostname : "";
}

function getEffectiveProto(req: express.Request): "https" | "http" {
  // Express req.protocol respects trust proxy strictly; do not read raw
  // X-Forwarded-Proto directly when trust proxy is disabled.
  return req.protocol === "https" ? "https" : "http";
}

function sanitizeRedirectPath(targetPath: string): string {
  // Reject protocol-relative redirects (//evil.com), backslashes, or CRLF control characters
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

  // Configurable reverse-proxy trust (defaults to 1 hop in production, false in dev)
  app.set("trust proxy", parseTrustProxySetting());

  // Compress all text assets (JS, CSS, HTML, API responses)
  app.use(compression());

  // Enable global CORS headers so search and AI crawlers can fetch fonts/assets during rendering
  app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS, PUT, PATCH, DELETE");
    res.setHeader("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, Authorization");

    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });

  // Recognized active Missouri service areas (11 primary counties)
  const VALID_COUNTIES = new Set([
    'washington', 'st-francois', 'ste-genevieve', 'madison', 'franklin', 'iron', 'dent', 'wayne', 'reynolds', 'stoddard', 'dunklin'
  ]);

  const COUNTY_ALIASES: Record<string, string> = {
    'washington': 'washington',
    'washington-county': 'washington',
    'st-francois': 'st-francois',
    'st-francois-county': 'st-francois',
    'saint-francois': 'st-francois',
    'saint-francois-county': 'st-francois',
    'stfrancois': 'st-francois',
    'stfrancois-county': 'st-francois',
    'st.-francois': 'st-francois',
    'st.-francois-county': 'st-francois',
    'st-francis': 'st-francois',
    'st-francis-county': 'st-francois',
    'saint-francis': 'st-francois',
    'saint-francis-county': 'st-francois',
    'stfrancis': 'st-francois',
    'iron': 'iron',
    'iron-county': 'iron',
    'ste-genevieve': 'ste-genevieve',
    'ste-genevieve-county': 'ste-genevieve',
    'st-genevieve': 'ste-genevieve',
    'st-genevieve-county': 'ste-genevieve',
    'saint-genevieve': 'ste-genevieve',
    'saint-genevieve-county': 'ste-genevieve',
    'stegenevieve': 'ste-genevieve',
    'stegenevieve-county': 'ste-genevieve',
    'ste.-genevieve': 'ste-genevieve',
    'ste.-genevieve-county': 'ste-genevieve',
    'madison': 'madison',
    'madison-county': 'madison',
    'franklin': 'franklin',
    'franklin-county': 'franklin',
    'dent': 'dent',
    'dent-county': 'dent',
    'wayne': 'wayne',
    'wayne-county': 'wayne',
    'reynolds': 'reynolds',
    'reynolds-county': 'reynolds',
    'stoddard': 'stoddard',
    'stoddard-county': 'stoddard',
    'dunklin': 'dunklin',
    'dunklin-county': 'dunklin',
  };

  function normalizeCountySlug(slug: string): string {
    const clean = slug.toLowerCase().trim().replace(/-county$/, '');
    if (COUNTY_ALIASES[clean]) return COUNTY_ALIASES[clean];
    if (COUNTY_ALIASES[slug.toLowerCase().trim()]) return COUNTY_ALIASES[slug.toLowerCase().trim()];
    return clean;
  }

  const VALID_CITIES = new Set([
    'potosi', 'farmington', 'park-hills', 'bonne-terre', 'ste-genevieve-city', 'fredericktown', 'union', 'washington-city', 'ironton', 'salem', 'greenville', 'ellington', 'bloomfield', 'dexter', 'kennett', 'malden'
  ]);

  const STANDARD_SITE_ROUTES = new Set([
    'services', 'contact', 'calculator', 'bail-calculator', 'faq', 'how-it-works', 'process', 'service-areas', 'locations', 'about', 'reviews', 'warrants', 'jail-release', 'privacy', 'terms', 'licensing', 'resources', 'disclaimer'
  ]);

  const CITY_SHORTCUTS: Record<string, string> = {
    '/bonne-terre': '/bonne-terre-mo-bail-bonds--24/7-jail-release-services',
    '/service-area/city/bonne-terre': '/bonne-terre-mo-bail-bonds--24/7-jail-release-services',
    '/ironton': '/ironton-bail-bonds-247-jail-release',
    '/service-area/city/ironton': '/ironton-bail-bonds-247-jail-release',
    '/potosi': '/service-area/city/potosi',
    '/farmington': '/service-area/city/farmington',
    '/park-hills': '/service-area/city/park-hills',
    '/union': '/service-area/city/union',
    '/salem': '/service-area/city/salem',
    '/fredericktown': '/service-area/city/fredericktown',
    '/greenville': '/service-area/city/greenville',
    '/ellington': '/service-area/city/ellington',
    '/bloomfield': '/service-area/city/bloomfield',
    '/dexter': '/service-area/city/dexter',
    '/kennett': '/service-area/city/kennett',
    '/malden': '/service-area/city/malden',
    '/felony-bail-bonds': '/',
    '/misdemeanor-bail-bonds': '/',
    '/dui-bail-bonds': '/',
    '/24-hour-bail-bonds': '/',
    '/bail-bonds': '/',
    '/bondsman': '/',
    '/counties': '/service-areas',
    '/county': '/service-areas',
    '/service-area': '/service-areas',
  };

  Object.entries(COUNTY_ALIASES).forEach(([alias, canonicalId]) => {
    CITY_SHORTCUTS[`/${alias}`] = `/service-area/${canonicalId}`;
  });

  interface RouteMatch {
    status: 200 | 301 | 404;
    redirectUrl?: string;
    canonicalUrl?: string;
    isHomeAlias?: boolean;
  }

  function resolveRoute(rawPath: string): RouteMatch {
    const cleanPath = rawPath.toLowerCase().replace(/\/+$/, "") || "/";

    // 301 Permanent Redirects for shortcuts and aliases
    if (CITY_SHORTCUTS[cleanPath]) {
      return { status: 301, redirectUrl: CITY_SHORTCUTS[cleanPath] };
    }

    // 200 OK Valid Routes
    if (cleanPath === "/" || cleanPath === "/index.html") {
      return { status: 200, canonicalUrl: `${CANONICAL_ORIGIN}/` };
    }
    if (cleanPath === "/bonne-terre-mo-bail-bonds--24/7-jail-release-services") {
      return { status: 200, canonicalUrl: `${CANONICAL_ORIGIN}/bonne-terre-mo-bail-bonds--24/7-jail-release-services` };
    }
    if (cleanPath === "/ironton-bail-bonds-247-jail-release") {
      return { status: 200, canonicalUrl: `${CANONICAL_ORIGIN}/ironton-bail-bonds-247-jail-release` };
    }

    const trimmedPath = cleanPath.startsWith("/") ? cleanPath.slice(1) : cleanPath;
    if (STANDARD_SITE_ROUTES.has(trimmedPath)) {
      // These section routes render <HomePage />, so canonicalize to root to avoid duplicate-content conflicts
      return { status: 200, canonicalUrl: `${CANONICAL_ORIGIN}/`, isHomeAlias: true };
    }

    if (cleanPath.startsWith("/service-area/city/")) {
      const cityId = cleanPath.substring("/service-area/city/".length);
      if (VALID_CITIES.has(cityId) && cityId !== 'bonne-terre' && cityId !== 'ironton') {
        return { status: 200, canonicalUrl: `${CANONICAL_ORIGIN}/service-area/city/${cityId}` };
      }
    } else if (cleanPath.startsWith("/service-areas/")) {
      const rawCounty = cleanPath.substring("/service-areas/".length);
      const normalized = normalizeCountySlug(rawCounty);
      if (VALID_COUNTIES.has(normalized)) {
        return { status: 301, redirectUrl: `/service-area/${normalized}` };
      }
    } else if (cleanPath.startsWith("/service-area/")) {
      const rawCountyId = cleanPath.substring("/service-area/".length);
      const normalized = normalizeCountySlug(rawCountyId);
      if (VALID_COUNTIES.has(normalized)) {
        if (rawCountyId !== normalized) {
          return { status: 301, redirectUrl: `/service-area/${normalized}` };
        }
        return { status: 200, canonicalUrl: `${CANONICAL_ORIGIN}/service-area/${normalized}` };
      }
    }

    // Any other URL is a genuine 404 (Not Found)
    return { status: 404 };
  }

  // Unified single-hop 301 redirect middleware:
  // Combines HTTPS + www canonical host enforcement, trailing-slash removal, and route alias redirects
  // while preserving query parameters and avoiding redirect chains.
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
        console.log("No RESEND_API_KEY found. Logging message instead:");
        console.log({ name, phone, email, county, message, inmateName });
        return res.json({ success: true, demo: true, message: "Demo mode: Lead logged to server console." });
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

        if (error) {
          adminSendError = error;
          console.error("Failed to send lead alert to company email:", error);
        } else {
          adminSendData = data;
        }
      } catch (err: any) {
        adminSendError = err;
        console.error("Exception during sending lead alert to company email:", err);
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
                Thank you for contacting Jody Story Bail Bonds LLC. An agent has been dispatched to review your request for custody release in <strong>${safeCounty}</strong>. We are standing by to guide you through every step of this process.
              </p>
              
              <div style="background-color: #f0fafc; padding: 20px; border: 1px solid #d0f0f5; border-radius: 4px; margin: 25px 0;">
                <p style="margin: 0 0 10px 0; font-weight: bold; font-size: 16px; color: #0b132b;">Need Immediate Jail Information or Direct Update?</p>
                <p style="margin: 0; font-size: 15px; line-height: 1.6;">
                  For general updates and rapid processing, call us directly at any time: 
                  <br />
                  <a href="tel:5738549264" style="font-size: 18px; color: #00D2FF; font-weight: bold; text-decoration: none; display: inline-block; margin-top: 5px;">573-854-9264</a>
                </p>
              </div>

              <h3 style="color: #0b132b; margin-top: 25px; margin-bottom: 10px; font-size: 15px; border-bottom: 1px solid #eee; padding-bottom: 5px;">Summary of Details Transmitted:</h3>
              <table style="width: 100%; font-size: 13px; color: #555;">
                <tr><td style="padding: 4px 0; font-weight: bold; width: 150px;">Inmate Name:</td><td>${safeInmate}</td></tr>
                <tr><td style="padding: 4px 0; font-weight: bold;">Arrest Jurisdiction:</td><td>${safeCounty}</td></tr>
                <tr><td style="padding: 4px 0; font-weight: bold;">Your Contact Phone:</td><td>${safePhone}</td></tr>
              </table>

              <hr style="border: 0; border-top: 1px solid #eee; margin: 25px 0;" />
              <p style="font-size: 12px; color: #777; line-height: 1.5; margin: 0;">
                <em>Disclaimer: This confirmation has been sent automatically to confirm your registration. Jody Story Bail Bonds LLC operates 24/7/365 to render discreet and professional bail surety throughout Missouri.</em>
              </p>
            </div>
          `,
        });

        if (error) {
          clientSendError = error;
          console.error("Failed to send receipt to client email:", error);
        } else {
          clientSendData = data;
        }
      } catch (err: any) {
        clientSendError = err;
        console.error("Exception during sending receipt to client email:", err);
      }

      if (adminSendError && clientSendError) {
        const errMsg = `Admin Notify Error: ${adminSendError.message || JSON.stringify(adminSendError)}. Client Receipt Error: ${clientSendError.message || JSON.stringify(clientSendError)}`;
        console.error("Both email sending attempts failed:", errMsg);
        return res.status(400).json({ error: errMsg });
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
                <p style="font-size: 14px; color: #333;">A visitor sent a request via the AI Chatbot on www.jstorybailbonds.com:</p>
                
                <div style="background: #f0fafc; padding: 15px; border-left: 4px solid #00D2FF; margin: 15px 0;">
                  <p style="margin: 0 0 6px 0; font-weight: bold; font-size: 13px; color: #0b132b;">Latest Visitor Message:</p>
                  <p style="margin: 0; font-size: 15px; color: #111; font-style: italic;">"${safeLatestMessage}"</p>
                </div>

                ${hasPhone ? `<p style="font-size: 16px; font-weight: bold; color: #00D2FF; margin: 15px 0;">Direct Phone Number: <a href="tel:${safeDetectedPhoneHref}" style="color: #00D2FF; text-decoration: underline;">${safeDetectedPhone}</a></p>` : ''}

                <h3 style="color: #0b132b; margin-top: 20px; font-size: 14px; border-bottom: 1px solid #eee; padding-bottom: 5px;">Recent Conversation Context:</h3>
                <div style="background: #f7f9fa; padding: 12px; border-radius: 4px; font-size: 12px; color: #444; max-height: 220px; overflow-y: auto; font-family: monospace;">
                  ${safeTranscript}
                </div>

                <div style="margin-top: 25px; font-size: 11px; color: #888; text-align: center;">
                  Jody Story Bail Bonds LLC • Automated AI Chat Notification • Available 24/7/365
                </div>
              </div>
            `
          }).catch(e => console.error("Error sending AI chat notification to Jody:", e));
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
          text: "Please accept our apologies: our automated chat assistant is currently experiencing heavy request volume. For fast, confidential 24/7 assistance with any bail bond, please call Jody Story Bail Bonds directly at 573-854-9264—we are standing by to help you immediately."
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

  // IndexNow API: Get information regarding current IndexNow configuration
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
        key,
        host,
        keyLocation,
        totalUrls: urls.length,
        sampleUrls: urls.slice(0, 5),
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to load IndexNow info" });
    }
  });

  // IndexNow API: Submit URLs to IndexNow search engines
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

      const payload = {
        host,
        key,
        keyLocation,
        urlList: urlsToSubmit,
      };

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
            headers: {
              "Content-Type": "application/json; charset=utf-8",
            },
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

  function replaceRootContent(html: string, innerHtml: string): string {
    const startMarker = "<!--app-html-start-->";
    const endMarker = "<!--app-html-end-->";
    const startIdx = html.indexOf(startMarker);
    const endIdx = html.indexOf(endMarker);

    if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
      return `${html.slice(0, startIdx + startMarker.length)}\n${innerHtml}\n      ${html.slice(endIdx)}`;
    }

    if (html.includes('<div id="root"></div>')) {
      return html.replace('<div id="root"></div>', `<div id="root">${innerHtml}</div>`);
    }

    return html.replace(/<div id="root">[\s\S]*?<\/div>(\s*<script)/i, `<div id="root">${innerHtml}</div>$1`);
  }

  function injectSeoIntoHtml(html: string, rawPath: string, routeMatch: RouteMatch): string {
    // Strip any pre-existing route-specific head tags to guarantee zero duplicates or stale homepage metadata
    html = html.replace(/<meta\s+[^>]*property=["']og:[^"']*["'][^>]*>\s*/gi, '');
    html = html.replace(/<meta\s+[^>]*name=["']twitter:[^"']*["'][^>]*>\s*/gi, '');
    html = html.replace(/<link\s+[^>]*rel=["']canonical["'][^>]*>\s*/gi, '');
    html = html.replace(/<script\s+[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>\s*/gi, '');

    if (routeMatch.status === 404) {
      html = html.replace(/<meta\s+[^>]*name=["'](robots|googlebot|bingbot)["'][^>]*>\s*/gi, '');
      html = html.replace(/<title[^>]*>[\s\S]*?<\/title>/i, '<title data-static="true">Page Not Found (404) | Jody Story Bail Bonds</title>');
      if (/<meta\s+[^>]*name=["']description["'][^>]*>/i.test(html)) {
        html = html.replace(
          /<meta\s+[^>]*name=["']description["'][^>]*>/i,
          '<meta data-static="true" name="description" content="The page you requested could not be found. Call Jody Story Bail Bonds 24/7 at (573) 854-9264." />'
        );
      } else {
        html = html.replace('</head>', '  <meta data-static="true" name="description" content="The page you requested could not be found. Call Jody Story Bail Bonds 24/7 at (573) 854-9264." />\n  </head>');
      }
      const noindexTags = [
        `<meta data-static="true" name="robots" content="noindex, nofollow" />`,
        `<meta data-static="true" name="googlebot" content="noindex, nofollow" />`,
        `<meta data-static="true" name="bingbot" content="noindex, nofollow" />`,
      ].join('\n  ');
      html = html.replace('</head>', `  ${noindexTags}\n  </head>`);
      html = replaceRootContent(html, getHtmlFallbackFor404());
      return html;
    }

    const seo = routeMatch.isHomeAlias ? getSeoForHome() : getSeoForPath(rawPath);
    if (seo) {
      const canonical = routeMatch.canonicalUrl || seo.canonicalUrl;

      html = html.replace(/<title[^>]*>[\s\S]*?<\/title>/i, `<title data-static="true">${escapeHtml(seo.title)}</title>`);

      if (/<meta\s+[^>]*name=["']description["'][^>]*>/i.test(html)) {
        html = html.replace(
          /<meta\s+[^>]*name=["']description["'][^>]*>/i,
          `<meta data-static="true" name="description" content="${escapeHtml(seo.description)}" />`
        );
      } else {
        html = html.replace('</head>', `  <meta data-static="true" name="description" content="${escapeHtml(seo.description)}" />\n  </head>`);
      }

      if (/<meta\s+[^>]*name=["']keywords["'][^>]*>/i.test(html)) {
        html = html.replace(
          /<meta\s+[^>]*name=["']keywords["'][^>]*>/i,
          `<meta data-static="true" name="keywords" content="${escapeHtml(seo.keywords)}" />`
        );
      }

      const seoTags = [
        `<link data-static="true" rel="canonical" href="${escapeHtml(canonical)}" />`,
        `<meta data-static="true" property="og:title" content="${escapeHtml(seo.ogTitle)}" />`,
        `<meta data-static="true" property="og:description" content="${escapeHtml(seo.ogDescription)}" />`,
        `<meta data-static="true" property="og:url" content="${escapeHtml(canonical)}" />`,
        `<meta data-static="true" property="og:type" content="website" />`,
        `<meta data-static="true" property="og:site_name" content="Jody Story Bail Bonds" />`,
        `<meta data-static="true" property="og:image" content="${escapeHtml(seo.ogImage)}" />`,
        `<meta data-static="true" property="og:image:secure_url" content="${escapeHtml(seo.ogImage)}" />`,
        `<meta data-static="true" name="twitter:card" content="summary_large_image" />`,
        `<meta data-static="true" name="twitter:url" content="${escapeHtml(canonical)}" />`,
        `<meta data-static="true" name="twitter:title" content="${escapeHtml(seo.twitterTitle)}" />`,
        `<meta data-static="true" name="twitter:description" content="${escapeHtml(seo.twitterDescription)}" />`,
        `<meta data-static="true" name="twitter:image" content="${escapeHtml(seo.twitterImage)}" />`,
        `<script data-static="true" type="application/ld+json">${safeJsonLd(seo.schemaGraph)}</script>`
      ].join('\n  ');

      html = html.replace('</head>', `  ${seoTags}\n  </head>`);

      if (seo.htmlFallback) {
        html = replaceRootContent(html, seo.htmlFallback);
      }
    }

    return html;
  }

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

        template = injectSeoIntoHtml(template, req.path, routeMatch);

        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        return res.send(template);
      } catch (e) {
        return next(e);
      }
    });
  } else {
    const distPath = path.join(process.cwd(), 'dist');

    // Long-term browser caching for hashed compiled assets
    app.use('/assets', express.static(path.join(distPath, 'assets'), {
      maxAge: '1y',
      immutable: true,
      index: false
    }));

    // Other static files
    app.use(express.static(distPath, {
      maxAge: '1d',
      index: false
    }));

    app.get('*', (req, res) => {
      const cleanPath = req.path.toLowerCase().replace(/\/+$/, "") || "/";

      // Never return HTML fallback for missing static assets or API paths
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
        html = injectSeoIntoHtml(html, req.path, routeMatch);
        return res.send(html);
      } catch (_e) {
        return res.status(500).type("text/plain").send("Internal Server Error");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
