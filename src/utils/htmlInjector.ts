import {
  escapeHtml,
  getHtmlFallbackFor404,
  getSeoForHome,
  getSeoForPath,
} from './seoData';
import type { RouteMatch } from './routeRegistry';

export function resolveBuildId(): string {
  const raw =
    process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ||
    process.env.GITHUB_SHA?.slice(0, 7) ||
    process.env.BUILD_ID ||
    `build-${new Date().toISOString().replace(/[:.]/g, '-')}`;
  return raw.replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 40) || 'local';
}

export function safeJsonLd(graph: any[]): string {
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

function replaceRootContent(html: string, innerHtml: string): string {
  const startMarker = '<!--app-html-start-->';
  const endMarker = '<!--app-html-end-->';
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

function setBuildIdMeta(html: string, buildId?: string): string {
  if (!buildId) return html;
  const safeId = escapeHtml(buildId);
  const tag = `<meta name="build-id" content="${safeId}" />`;
  if (/<meta\s+[^>]*name=["']build-id["'][^>]*>/i.test(html)) {
    return html.replace(/<meta\s+[^>]*name=["']build-id["'][^>]*>/i, tag);
  }
  return html.replace('</head>', `  ${tag}\n  </head>`);
}

export function injectSeoIntoHtml(
  html: string,
  rawPath: string,
  routeMatch: RouteMatch,
  buildId?: string
): string {
  // Strip any pre-existing route-specific head tags to guarantee zero duplicates or stale metadata
  html = html.replace(/<meta\s+[^>]*property=["']og:[^"']*["'][^>]*>\s*/gi, '');
  html = html.replace(/<meta\s+[^>]*name=["']twitter:[^"']*["'][^>]*>\s*/gi, '');
  html = html.replace(/<link\s+[^>]*rel=["']canonical["'][^>]*>\s*/gi, '');
  html = html.replace(/<script\s+[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>\s*/gi, '');

  if (routeMatch.status === 404) {
    html = html.replace(/<meta\s+[^>]*name=["'](robots|googlebot|bingbot)["'][^>]*>\s*/gi, '');
    html = html.replace(
      /<title[^>]*>[\s\S]*?<\/title>/i,
      '<title data-static="true">Page Not Found (404) | Jody Story Bail Bonds</title>'
    );
    if (/<meta\s+[^>]*name=["']description["'][^>]*>/i.test(html)) {
      html = html.replace(
        /<meta\s+[^>]*name=["']description["'][^>]*>/i,
        '<meta data-static="true" name="description" content="The page you requested could not be found. Call Jody Story Bail Bonds 24/7 at (573) 854-9264." />'
      );
    } else {
      html = html.replace(
        '</head>',
        '  <meta data-static="true" name="description" content="The page you requested could not be found. Call Jody Story Bail Bonds 24/7 at (573) 854-9264." />\n  </head>'
      );
    }
    const noindexTags = [
      `<meta data-static="true" name="robots" content="noindex, nofollow" />`,
      `<meta data-static="true" name="googlebot" content="noindex, nofollow" />`,
      `<meta data-static="true" name="bingbot" content="noindex, nofollow" />`,
    ].join('\n  ');
    html = html.replace('</head>', `  ${noindexTags}\n  </head>`);
    html = setBuildIdMeta(html, buildId);
    html = replaceRootContent(html, getHtmlFallbackFor404());
    return html;
  }

  const seo = routeMatch.isHomeAlias ? getSeoForHome() : getSeoForPath(rawPath);
  if (seo) {
    const canonical = routeMatch.canonicalUrl || seo.canonicalUrl;

    html = html.replace(
      /<title[^>]*>[\s\S]*?<\/title>/i,
      `<title data-static="true">${escapeHtml(seo.title)}</title>`
    );

    if (/<meta\s+[^>]*name=["']description["'][^>]*>/i.test(html)) {
      html = html.replace(
        /<meta\s+[^>]*name=["']description["'][^>]*>/i,
        `<meta data-static="true" name="description" content="${escapeHtml(seo.description)}" />`
      );
    } else {
      html = html.replace(
        '</head>',
        `  <meta data-static="true" name="description" content="${escapeHtml(seo.description)}" />\n  </head>`
      );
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
      `<script data-static="true" type="application/ld+json">${safeJsonLd(seo.schemaGraph)}</script>`,
    ].join('\n  ');

    html = html.replace('</head>', `  ${seoTags}\n  </head>`);
    html = setBuildIdMeta(html, buildId);

    if (seo.htmlFallback) {
      html = replaceRootContent(html, seo.htmlFallback);
    }
  } else {
    html = setBuildIdMeta(html, buildId);
  }

  return html;
}
