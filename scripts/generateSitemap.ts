import { counties } from '../src/pages/counties';
import { cities } from '../src/pages/cities';
import { getCityUrl } from '../src/utils/urls';
import fs from 'fs';

const baseUrl = 'https://www.jstorybailbonds.com';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const seen = new Set<string>();
const entries: { path: string; priority: string; changefreq: string; lastmod?: string }[] = [];

const addUrl = (path: string, priority: string, changefreq = 'weekly', lastmod?: string) => {
  const fullUrl = `${baseUrl}${path}`;
  if (seen.has(fullUrl)) return;
  seen.add(fullUrl);
  entries.push({ path, priority, changefreq, lastmod });
};

// Primary homepage
addUrl('/', '1.0', 'weekly');

// Canonical county landing pages (11 counties)
counties.forEach(county => {
  addUrl(`/service-area/${county.id}`, '0.8', 'weekly');
});

// Canonical city landing pages (16 cities, honoring special legacy slugs via getCityUrl)
cities.forEach(city => {
  const cityPath = getCityUrl(city.id);
  const priority = (city.id === 'bonne-terre' || city.id === 'ironton') ? '0.8' : '0.7';
  addUrl(cityPath, priority, 'weekly');
});

let xml = '<?xml version="1.0" encoding="UTF-8"?>\n';
xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';

entries.forEach(({ path, priority, changefreq, lastmod }) => {
  xml += '  <url>\n';
  xml += `    <loc>${escapeXml(`${baseUrl}${path}`)}</loc>\n`;
  // Omit <lastmod> unless a real modification date is available (avoid fabricated build dates)
  if (lastmod) {
    xml += `    <lastmod>${escapeXml(lastmod)}</lastmod>\n`;
  }
  xml += `    <changefreq>${escapeXml(changefreq)}</changefreq>\n`;
  xml += `    <priority>${escapeXml(priority)}</priority>\n`;
  xml += '  </url>\n';
});

xml += '</urlset>\n';
fs.writeFileSync('public/sitemap.xml', xml);
console.log(`Sitemap generated successfully with ${entries.length} canonical URLs!`);
