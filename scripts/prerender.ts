import fs from 'fs';
import path from 'path';
import {
  CANONICAL_ORIGIN,
  getCanonicalRoutes,
  getHomeAliasRoutes,
  resolveRoute,
} from '../src/utils/routeRegistry';
import { injectSeoIntoHtml, resolveBuildId } from '../src/utils/htmlInjector';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const BASE_TEMPLATE_PATH = path.join(DIST_DIR, 'index.html');

function writeHtmlForRoute(routePath: string, html: string): string {
  const outputPath =
    routePath === '/'
      ? path.join(DIST_DIR, 'index.html')
      : path.join(DIST_DIR, `${routePath.replace(/^\/+/, '')}.html`);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, html, 'utf-8');
  return outputPath;
}

function run() {
  if (!fs.existsSync(BASE_TEMPLATE_PATH)) {
    throw new Error(`Missing ${BASE_TEMPLATE_PATH}. Run "vite build" before prerendering.`);
  }

  const baseTemplate = fs.readFileSync(BASE_TEMPLATE_PATH, 'utf-8');
  const buildId = resolveBuildId();
  const generatedAt = new Date().toISOString();

  const canonicalRoutes = getCanonicalRoutes();
  const aliasRoutes = getHomeAliasRoutes();

  const titlesSeen = new Set<string>();
  const canonicalsSeen = new Set<string>();
  const h1sSeen = new Set<string>();

  // 1. Prerender all 28 canonical public routes
  for (const routePath of canonicalRoutes) {
    const match = resolveRoute(routePath);
    if (match.status !== 200 || !match.canonicalUrl) {
      throw new Error(`Canonical route failed resolution: ${routePath} -> ${JSON.stringify(match)}`);
    }

    const html = injectSeoIntoHtml(baseTemplate, routePath, match, buildId);
    writeHtmlForRoute(routePath, html);

    // Self-check every generated canonical HTML file
    const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() || '';
    const desc = html.match(/<meta[^>]*name=["']description["'][^>]*content=["']([^"']*)["']/i)?.[1] || '';
    const can = html.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']*)["']/i)?.[1] || '';
    const h1 = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.replace(/<[^>]+>/g, '').trim() || '';
    const ldMatches = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];

    if (!title || !desc || can !== `${CANONICAL_ORIGIN}${routePath}` || !h1) {
      throw new Error(
        `Prerender verification failed for ${routePath}: title=${Boolean(title)} desc=${Boolean(desc)} can=${can} h1=${Boolean(h1)}`
      );
    }
    if (ldMatches.length !== 1) {
      throw new Error(`Expected 1 JSON-LD block for ${routePath}, got ${ldMatches.length}`);
    }
    JSON.parse(ldMatches[0][1]); // throws if invalid JSON

    if (!html.includes(`name="build-id" content="${buildId}"`)) {
      throw new Error(`Missing build-id meta tag in ${routePath}`);
    }

    titlesSeen.add(title);
    canonicalsSeen.add(can);
    h1sSeen.add(h1);
  }

  if (canonicalsSeen.size !== canonicalRoutes.length) {
    throw new Error(`Duplicate canonicals detected: ${canonicalsSeen.size} unique vs ${canonicalRoutes.length}`);
  }
  if (h1sSeen.size !== canonicalRoutes.length) {
    throw new Error(`Duplicate H1 headings detected: ${h1sSeen.size} unique vs ${canonicalRoutes.length}`);
  }

  // 2. Prerender all 18 section alias routes (canonicalized to "/")
  for (const aliasPath of aliasRoutes) {
    const match = resolveRoute(aliasPath);
    const html = injectSeoIntoHtml(baseTemplate, aliasPath, match, buildId);
    writeHtmlForRoute(aliasPath, html);
  }

  // 3. Generate real 404.html (Vercel serves this with HTTP 404 automatically)
  const notFoundHtml = injectSeoIntoHtml(baseTemplate, '/404', { status: 404 }, buildId);
  if (!notFoundHtml.includes('noindex, nofollow')) {
    throw new Error('404.html is missing noindex, nofollow directive');
  }
  if (/<link[^>]*rel=["']canonical["']/i.test(notFoundHtml)) {
    throw new Error('404.html must not contain a canonical link');
  }
  if (/application\/ld\+json/i.test(notFoundHtml)) {
    throw new Error('404.html must not contain homepage JSON-LD');
  }
  fs.writeFileSync(path.join(DIST_DIR, '404.html'), notFoundHtml, 'utf-8');

  // 4. Write non-sensitive build verification manifest
  const buildInfo = {
    buildId,
    generatedAt,
    canonicalOrigin: CANONICAL_ORIGIN,
    renderingMode: 'static-prerender',
    canonicalRouteCount: canonicalRoutes.length,
    aliasRouteCount: aliasRoutes.length,
    uniqueTitles: titlesSeen.size,
    uniqueH1s: h1sSeen.size,
    routes: canonicalRoutes,
  };
  fs.writeFileSync(path.join(DIST_DIR, 'build-info.json'), JSON.stringify(buildInfo, null, 2) + '\n', 'utf-8');

  console.log(
    `Prerendered ${canonicalRoutes.length} canonical routes (${titlesSeen.size} unique titles, ${h1sSeen.size} unique H1s), ${aliasRoutes.length} alias routes, and 404.html [buildId=${buildId}]`
  );
}

run();
