import fs from 'fs';
import path from 'path';

const CANONICAL_HOST = 'www.jstorybailbonds.com';
const CANONICAL_ORIGIN = `https://${CANONICAL_HOST}`;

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
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const key = (process.env.INDEXNOW_KEY || 'j6d7dnc3kqjx9eqpf5j58ceve38dwbj1').trim();
    const keyLocation = `${CANONICAL_ORIGIN}/${key}.txt`;
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const { customUrls } = body;

    let urlsToSubmit: string[] = [];
    if (customUrls && Array.isArray(customUrls) && customUrls.length > 0) {
      urlsToSubmit = customUrls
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
    return res.status(500).json({ error: err?.message || 'Internal server error during IndexNow submission' });
  }
}
