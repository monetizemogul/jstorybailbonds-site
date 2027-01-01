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
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const key = (process.env.INDEXNOW_KEY || 'j6d7dnc3kqjx9eqpf5j58ceve38dwbj1').trim();
    const urls = await readSitemapUrls();
    return res.status(200).json({
      success: true,
      host: CANONICAL_HOST,
      keyLocation: `${CANONICAL_ORIGIN}/${key}.txt`,
      totalUrls: urls.length,
      sampleUrls: urls.slice(0, 5),
    });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to load IndexNow info' });
  }
}
