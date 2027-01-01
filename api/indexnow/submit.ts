import fs from 'fs';
import path from 'path';

const CANONICAL_HOST = 'www.jstorybailbonds.com';
const CANONICAL_ORIGIN = `https://${CANONICAL_HOST}`;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX = 2;
const ipHits = new Map<string, number[]>();

function getClientIp(req: any): string {
  const realIp = req.headers?.['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) return realIp.trim();
  const forwarded = req.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return true;
  return (
    origin === CANONICAL_ORIGIN ||
    origin === 'https://jstorybailbonds.com' ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
  );
}

async function readSitemapUrls(): Promise<string[]> {
  const candidates = [
    path.join(process.cwd(), 'dist', 'sitemap.xml'),
    path.join(process.cwd(), 'public', 'sitemap.xml'),
  ];
  let xmlContent = '';
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      xmlContent = fs.readFileSync(candidate, 'utf-8');
      break;
    }
  }
  if (!xmlContent) {
    const resp = await fetch(`${CANONICAL_ORIGIN}/sitemap.xml`);
    if (resp.ok) xmlContent = await resp.text();
  }
  const locRegex = /<loc>(https:\/\/www\.jstorybailbonds\.com\/[^<]*)<\/loc>/g;
  const urls: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = locRegex.exec(xmlContent)) !== null) {
    urls.push(match[1].replace(/&amp;/g, '&').trim());
  }
  return urls;
}

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const origin = typeof req.headers?.origin === 'string' ? req.headers.origin : undefined;
  if (!isAllowedOrigin(origin)) {
    return res.status(403).json({ error: 'Forbidden origin' });
  }

  // Enforce optional bearer/header token when INDEXNOW_ADMIN_TOKEN is configured.
  const adminToken = process.env.INDEXNOW_ADMIN_TOKEN?.trim();
  if (adminToken) {
    const authHeader = typeof req.headers?.authorization === 'string' ? req.headers.authorization : '';
    const xToken = typeof req.headers?.['x-indexnow-token'] === 'string' ? req.headers['x-indexnow-token'] : '';
    const provided = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : xToken.trim();
    if (provided !== adminToken) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
  }

  const ip = getClientIp(req);
  const now = Date.now();
  const recent = (ipHits.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX) {
    const retryAfter = Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - recent[0])) / 1000));
    res.setHeader('Retry-After', String(retryAfter));
    return res.status(429).json({ error: 'Rate limit exceeded. Try again later.' });
  }
  recent.push(now);
  ipHits.set(ip, recent);

  try {
    const key = (process.env.INDEXNOW_KEY || 'j6d7dnc3kqjx9eqpf5j58ceve38dwbj1').trim();
    const keyLocation = `${CANONICAL_ORIGIN}/${key}.txt`;
    let body: any = {};
    if (typeof req.body === 'string') {
      try {
        body = JSON.parse(req.body);
      } catch {
        return res.status(400).json({ error: 'Invalid JSON request body.' });
      }
    } else if (req.body && typeof req.body === 'object') {
      body = req.body;
    }

    const { customUrls } = body;
    let urlsToSubmit: string[] = [];
    if (customUrls && Array.isArray(customUrls) && customUrls.length > 0) {
      urlsToSubmit = customUrls
        .slice(0, 100)
        .map((u: unknown) => String(u).trim())
        .filter((u: string) => u.startsWith(`${CANONICAL_ORIGIN}/`));
    } else {
      urlsToSubmit = await readSitemapUrls();
    }

    if (urlsToSubmit.length === 0) {
      return res.status(400).json({ error: 'No valid canonical URLs found to submit' });
    }

    const payload = { host: CANONICAL_HOST, key, keyLocation, urlList: urlsToSubmit };
    const searchEngines = [
      'https://api.indexnow.org/indexnow',
      'https://www.bing.com/indexnow',
      'https://search.yandex.com/indexnow',
    ];

    const results = [];
    for (const engine of searchEngines) {
      try {
        const response = await fetch(engine, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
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
          error: engineError?.message || 'Network request failed',
        });
      }
    }

    return res.status(200).json({
      success: results.some((r) => r.success),
      submittedCount: urlsToSubmit.length,
      results,
    });
  } catch (err: any) {
    console.error('Vercel /api/indexnow/submit error:', err);
    return res.status(500).json({ error: 'Internal server error during IndexNow submission' });
  }
}
