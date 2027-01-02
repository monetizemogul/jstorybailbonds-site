import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const CANONICAL_HOST = 'www.jstorybailbonds.com';
export const CANONICAL_ORIGIN = `https://${CANONICAL_HOST}`;
export const INDEXNOW_KEY = '64d1be52d958edbabc6a8ca697a40ddc';
export const KEY_LOCATION = `${CANONICAL_ORIGIN}/${INDEXNOW_KEY}.txt`;
export const SITEMAP_URL = `${CANONICAL_ORIGIN}/sitemap.xml`;
export const BUILD_INFO_URL = `${CANONICAL_ORIGIN}/build-info.json`;
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';

const REQUEST_TIMEOUT_MS = 10_000;
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024;
const MAX_CONCURRENCY = 4;
const MAX_RETRIES = 2;
const RETRY_BASE_DELAY_MS = 500;
const BLOCKED_PATH_PREFIXES = ['/api/', '/api', '/admin/', '/admin', '/_next/', '/.well-known/'];

export function sha256(value) {
  return crypto.createHash('sha256').update(String(value), 'utf8').digest('hex');
}

export function validateCanonicalUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return { ok: false, reason: 'non-string URL' };
  const trimmed = rawUrl.trim();
  if (!trimmed) return { ok: false, reason: 'empty URL' };
  if (/[\r\n\t\0\\]/.test(trimmed)) return { ok: false, reason: 'disallowed control or backslash character' };

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: 'malformed URL' };
  }

  if (parsed.protocol !== 'https:') return { ok: false, reason: 'non-https protocol' };
  if (parsed.hostname !== CANONICAL_HOST) return { ok: false, reason: 'outside canonical host' };
  if (parsed.username || parsed.password) return { ok: false, reason: 'unexpected URL credentials' };
  if (parsed.port) return { ok: false, reason: 'unexpected non-default port' };
  if (parsed.search) return { ok: false, reason: 'query string not allowed' };
  if (parsed.hash) return { ok: false, reason: 'hash fragment not allowed' };

  const lowerPath = parsed.pathname.toLowerCase();
  if (BLOCKED_PATH_PREFIXES.some((prefix) => lowerPath === prefix || lowerPath.startsWith(prefix))) {
    if (lowerPath === '/api' || lowerPath.startsWith('/api/') || lowerPath === '/admin' || lowerPath.startsWith('/admin/') || lowerPath.startsWith('/_next/')) {
      return { ok: false, reason: 'disallowed admin/api path' };
    }
  }

  // Ensure original matches normalized href (except exact trailing slash on root).
  const expected = parsed.href;
  if (trimmed !== expected) {
    return { ok: false, reason: 'URL does not match canonical normalized form' };
  }

  return { ok: true, url: expected };
}

export function evaluateGitHubEvent({
  eventName,
  action,
  clientPayloadEnv,
  deploymentState,
  deploymentEnv,
  ref,
  defaultBranch,
}) {
  if (eventName === 'repository_dispatch') {
    if (action !== 'vercel.deployment.success' && action !== 'vercel.deployment.promoted') {
      return { run: false, reason: `Ignoring repository_dispatch action: ${action || '(empty)'}` };
    }
    const env = String(clientPayloadEnv || '').trim().toLowerCase();
    if (env !== 'production') {
      return { run: false, reason: `Ignoring non-production environment: ${env || '(empty)'}` };
    }
    return { run: true, reason: `Accepted ${action} for production` };
  }

  if (eventName === 'deployment_status') {
    const state = String(deploymentState || '').trim().toLowerCase();
    const env = String(deploymentEnv || '').trim().toLowerCase();
    if (state !== 'success' || env !== 'production') {
      return { run: false, reason: `Ignoring deployment_status state=${state || '(empty)'} env=${env || '(empty)'}` };
    }
    return { run: true, reason: 'Accepted deployment_status success for production' };
  }

  if (eventName === 'workflow_dispatch') {
    const expectedRef = `refs/heads/${String(defaultBranch || '').trim()}`;
    if (!defaultBranch || ref !== expectedRef) {
      return { run: false, reason: `workflow_dispatch allowed only on default branch (${expectedRef}), got ${ref || '(empty)'}` };
    }
    return { run: true, reason: 'Accepted manual workflow_dispatch on default branch' };
  }

  return { run: false, reason: `Unsupported event: ${eventName || '(empty)'}` };
}

function isTransientStatus(status) {
  return status === 429 || (status >= 500 && status <= 599);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function readBoundedText(response, maxBytes = MAX_RESPONSE_BYTES) {
  const text = await response.text();
  if (Buffer.byteLength(text, 'utf8') > maxBytes) {
    throw new Error(`Response exceeded max allowed size (${maxBytes} bytes)`);
  }
  return text;
}

export async function safeFetch(url, options = {}, deps = {}) {
  const fetchImpl = deps.fetchImpl || globalThis.fetch;
  const maxRetries = options.retries ?? MAX_RETRIES;
  const timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
  const sleepImpl = deps.sleepImpl || sleep;

  const parsed = new URL(url);
  if (parsed.protocol !== 'https:') {
    throw new Error(`Refusing non-HTTPS request: ${url}`);
  }

  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetchImpl(url, {
        method: options.method || 'GET',
        headers: {
          'User-Agent': 'JStoryBailBonds-IndexNow/1.0 (+https://www.jstorybailbonds.com/)',
          ...(options.headers || {}),
        },
        body: options.body,
        redirect: 'manual',
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (isTransientStatus(response.status) && attempt < maxRetries && options.retryTransient !== false) {
        const delayMs = RETRY_BASE_DELAY_MS * Math.pow(2, attempt);
        await sleepImpl(delayMs);
        lastError = new Error(`Transient HTTP ${response.status} from ${url}`);
        continue;
      }

      return response;
    } catch (err) {
      lastError = err;
      if (attempt < maxRetries && options.retryTransient !== false) {
        const delayMs = RETRY_BASE_DELAY_MS * Math.pow(2, attempt);
        await sleepImpl(delayMs);
        continue;
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error(`Request failed for ${url}`);
}

export function decodeXmlEntities(value) {
  return String(value)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

export function parseSitemapXml(xmlText) {
  const trimmed = String(xmlText || '').trim();
  if (!trimmed) throw new Error('Sitemap XML is empty');
  if (/<sitemapindex\b/i.test(trimmed)) {
    throw new Error('Unexpected sitemapindex; expected a canonical urlset sitemap');
  }
  if (!/<urlset\b/i.test(trimmed) || !/<\/urlset\s*>/i.test(trimmed)) {
    throw new Error('Invalid sitemap XML: missing <urlset> root element');
  }

  const rawLocs = [];
  const locRegex = /<loc\s*>([\s\S]*?)<\/loc\s*>/gi;
  let match;
  while ((match = locRegex.exec(trimmed)) !== null) {
    rawLocs.push(decodeXmlEntities(match[1]).trim());
  }

  if (rawLocs.length === 0) {
    throw new Error('Sitemap XML contains zero <loc> entries');
  }

  const seen = new Set();
  const urls = [];
  for (const loc of rawLocs) {
    const check = validateCanonicalUrl(loc);
    if (!check.ok) {
      throw new Error(`Invalid sitemap URL rejected (${check.reason}): ${loc}`);
    }
    if (!seen.has(check.url)) {
      seen.add(check.url);
      urls.push(check.url);
    }
  }

  return urls;
}

function getHeader(headers, name) {
  if (!headers) return '';
  if (typeof headers.get === 'function') {
    return String(headers.get(name) || '');
  }
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === lower) return String(v || '');
  }
  return '';
}

function extractMetaContents(html, attrName, attrValue) {
  const values = [];
  const metaRegex = /<meta\b[^>]*>/gi;
  let m;
  while ((m = metaRegex.exec(html)) !== null) {
    const tag = m[0];
    const nameMatch = tag.match(new RegExp(`\\b${attrName}\\s*=\\s*["']([^"']*)["']`, 'i'));
    if (!nameMatch || nameMatch[1].toLowerCase() !== attrValue.toLowerCase()) continue;
    const contentMatch = tag.match(/\bcontent\s*=\s*["']([^"']*)["']/i);
    if (contentMatch) values.push(decodeXmlEntities(contentMatch[1]).trim());
  }
  return values;
}

function extractCanonicals(html) {
  const values = [];
  const linkRegex = /<link\b[^>]*>/gi;
  let m;
  while ((m = linkRegex.exec(html)) !== null) {
    const tag = m[0];
    if (!/\brel\s*=\s*["']canonical["']/i.test(tag)) continue;
    const hrefMatch = tag.match(/\bhref\s*=\s*["']([^"']*)["']/i);
    if (hrefMatch) values.push(decodeXmlEntities(hrefMatch[1]).trim());
  }
  return values;
}

function hasNoindexDirective(value) {
  return /\bnoindex\b/i.test(String(value || ''));
}

function normalizeText(raw) {
  return decodeXmlEntities(String(raw || ''))
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeJsonLd(html) {
  const blocks = [];
  const regex = /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = regex.exec(html)) !== null) {
    const raw = m[1].trim();
    if (!raw) continue;
    try {
      blocks.push(stableStringify(JSON.parse(raw)));
    } catch {
      blocks.push(normalizeText(raw));
    }
  }
  return blocks.sort();
}

function stableStringify(value) {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    const keys = Object.keys(value).sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

export function computePageFingerprint(html) {
  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const title = normalizeText(titleMatch ? titleMatch[1] : '');
  const description = extractMetaContents(html, 'name', 'description');
  const keywords = extractMetaContents(html, 'name', 'keywords');
  const canonicals = extractCanonicals(html);
  const ogTitle = extractMetaContents(html, 'property', 'og:title');
  const ogDesc = extractMetaContents(html, 'property', 'og:description');
  const ogUrl = extractMetaContents(html, 'property', 'og:url');
  const ogImage = extractMetaContents(html, 'property', 'og:image');
  const twitterTitle = extractMetaContents(html, 'name', 'twitter:title');
  const twitterDesc = extractMetaContents(html, 'name', 'twitter:description');
  const bingVerify = extractMetaContents(html, 'name', 'msvalidate.01');
  const googleVerify = extractMetaContents(html, 'name', 'google-site-verification');
  const jsonLd = normalizeJsonLd(html);

  // Extract main/body visible content while ignoring scripts, styles, comments, and hashed asset URLs.
  const mainMatch = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i);
  const bodyMatch = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  const contentSource = mainMatch ? mainMatch[1] : (bodyMatch ? bodyMatch[1] : html);

  const visibleText = normalizeText(
    contentSource
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
      .replace(/\/assets\/[a-zA-Z0-9._-]+?\.(?:js|css)\b/g, '/assets/[hashed]')
      .replace(/<[^>]+>/g, ' ')
  );

  // Capture internal canonical hrefs inside main content (ignoring asset hashes & timestamps).
  const internalHrefs = [...new Set(
    [...contentSource.matchAll(/\bhref\s*=\s*["'](\/[^"'#?]*)["']/gi)]
      .map((match) => match[1])
      .filter((href) => !href.startsWith('/assets/'))
  )].sort();

  const payload = stableStringify({
    title,
    description,
    keywords,
    canonicals,
    ogTitle,
    ogDesc,
    ogUrl,
    ogImage,
    twitterTitle,
    twitterDesc,
    bingVerify,
    googleVerify,
    jsonLd,
    internalHrefs,
    visibleText,
  });

  return sha256(payload);
}

export async function verifyBuildInfo(expectedCommitSha, deps = {}) {
  const logger = deps.logger || (() => {});
  let response;
  try {
    response = await safeFetch(BUILD_INFO_URL, { retries: 1 }, deps);
  } catch (err) {
    logger(`build-info.json unavailable (${err instanceof Error ? err.message : 'network error'}); proceeding with live content validation.`);
    return { buildId: null };
  }

  if (response.status !== 200) {
    logger(`build-info.json returned HTTP ${response.status}; proceeding with live content validation.`);
    return { buildId: null };
  }

  let data;
  try {
    data = JSON.parse(await readBoundedText(response, 64 * 1024));
  } catch {
    logger('build-info.json was not valid JSON; proceeding with live content validation.');
    return { buildId: null };
  }

  const liveBuildId = typeof data?.buildId === 'string' ? data.buildId.trim() : '';
  const shortSha = expectedCommitSha ? String(expectedCommitSha).trim().slice(0, 7).toLowerCase() : '';
  if (shortSha && /^[0-9a-f]{7}$/.test(shortSha) && /^[0-9a-f]{7}$/i.test(liveBuildId)) {
    if (liveBuildId.toLowerCase() !== shortSha) {
      throw new Error(`Active production buildId (${liveBuildId}) does not match expected commit (${shortSha}). Deployment may still be promoting.`);
    }
  }

  return { buildId: liveBuildId || null };
}

export async function verifyLiveKeyFile(deps = {}) {
  const response = await safeFetch(KEY_LOCATION, {}, deps);
  if (response.status !== 200) {
    throw new Error(`Live IndexNow key file returned HTTP ${response.status} (expected 200): ${KEY_LOCATION}`);
  }
  const contentType = getHeader(response.headers, 'content-type').toLowerCase();
  if (!contentType.includes('text/plain') || contentType.includes('text/html')) {
    throw new Error(`Live IndexNow key file has unexpected Content-Type "${contentType || '(missing)'}" (expected text/plain)`);
  }
  const body = (await readBoundedText(response, 4096)).trim();
  if (body !== INDEXNOW_KEY) {
    throw new Error('Live IndexNow key file content does not exactly match configured public key');
  }
  return true;
}

export async function fetchAndValidateSitemap(deps = {}) {
  const response = await safeFetch(SITEMAP_URL, {}, deps);
  if (response.status !== 200) {
    throw new Error(`Live sitemap returned HTTP ${response.status} (expected 200): ${SITEMAP_URL}`);
  }
  const contentType = getHeader(response.headers, 'content-type').toLowerCase();
  if (contentType.includes('text/html')) {
    throw new Error(`Live sitemap returned HTML Content-Type "${contentType}" instead of XML`);
  }
  const xml = await readBoundedText(response);
  return parseSitemapXml(xml);
}

export async function fetchAndValidateCanonicalPage(url, deps = {}) {
  const check = validateCanonicalUrl(url);
  if (!check.ok) {
    throw new Error(`Refusing to fetch invalid URL (${check.reason}): ${url}`);
  }

  const response = await safeFetch(check.url, {}, deps);
  if (response.status !== 200) {
    throw new Error(`Canonical page returned HTTP ${response.status} (expected 200): ${check.url}`);
  }

  const contentType = getHeader(response.headers, 'content-type').toLowerCase();
  if (!contentType.includes('text/html')) {
    throw new Error(`Canonical page has non-HTML Content-Type "${contentType || '(missing)'}": ${check.url}`);
  }

  const xRobotsTag = getHeader(response.headers, 'x-robots-tag');
  if (hasNoindexDirective(xRobotsTag)) {
    throw new Error(`Canonical page blocked by X-Robots-Tag noindex: ${check.url}`);
  }

  const html = await readBoundedText(response);

  for (const botName of ['robots', 'googlebot', 'bingbot']) {
    const directives = extractMetaContents(html, 'name', botName);
    if (directives.some(hasNoindexDirective)) {
      throw new Error(`Canonical page contains ${botName} noindex meta tag: ${check.url}`);
    }
  }

  const canonicals = extractCanonicals(html);
  if (canonicals.length !== 1) {
    throw new Error(`Canonical page must contain exactly 1 canonical link, found ${canonicals.length}: ${check.url}`);
  }
  if (canonicals[0] !== check.url) {
    throw new Error(`Canonical mismatch on ${check.url}: found "${canonicals[0]}"`);
  }

  return {
    url: check.url,
    fingerprint: computePageFingerprint(html),
  };
}

export async function verifyRemovedUrl(url, deps = {}) {
  const check = validateCanonicalUrl(url);
  if (!check.ok) {
    return { confirmed: false, reason: `Previous URL invalid (${check.reason})` };
  }

  let response;
  try {
    response = await safeFetch(check.url, { retries: 1 }, deps);
  } catch (err) {
    return { confirmed: false, reason: `Fetch error: ${err instanceof Error ? err.message : 'unknown'}` };
  }

  if (response.status === 404 || response.status === 410) {
    return { confirmed: true, reason: `HTTP ${response.status}` };
  }

  if (response.status === 301 || response.status === 302 || response.status === 307 || response.status === 308) {
    return { confirmed: true, reason: `HTTP ${response.status} redirect` };
  }

  return { confirmed: false, reason: `Unexpected HTTP ${response.status} for removed URL` };
}

async function mapWithConcurrency(items, concurrency, fn) {
  const results = new Array(items.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < items.length) {
      const idx = nextIndex++;
      results[idx] = await fn(items[idx], idx);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => worker());
  await Promise.all(workers);
  return results;
}

export function loadManifest(manifestPath) {
  if (!manifestPath || !fs.existsSync(manifestPath)) return null;
  const raw = fs.readFileSync(manifestPath, 'utf8');
  const data = JSON.parse(raw);
  if (!data || data.version !== 1 || data.canonicalOrigin !== CANONICAL_ORIGIN || typeof data.pages !== 'object' || !data.pages) {
    throw new Error('Existing baseline manifest is invalid or incompatible');
  }
  return data;
}

export async function submitIndexNowBatch(urlList, deps = {}) {
  const validUrls = [];
  const seen = new Set();
  for (const raw of urlList) {
    const check = validateCanonicalUrl(raw);
    if (!check.ok) {
      throw new Error(`Refusing to submit invalid URL (${check.reason}): ${raw}`);
    }
    if (!seen.has(check.url)) {
      seen.add(check.url);
      validUrls.push(check.url);
    }
  }

  if (validUrls.length === 0) {
    return { submitted: false, status: null, pendingVerification: false, urlList: [] };
  }

  const payload = {
    host: CANONICAL_HOST,
    key: INDEXNOW_KEY,
    keyLocation: KEY_LOCATION,
    urlList: validUrls,
  };

  const response = await safeFetch(
    INDEXNOW_ENDPOINT,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload),
    },
    deps
  );

  if (response.status === 200) {
    return {
      submitted: true,
      status: 200,
      pendingVerification: false,
      note: 'IndexNow accepted submission (HTTP 200). Acceptance does not guarantee crawling or indexing.',
      urlList: validUrls,
    };
  }

  if (response.status === 202) {
    return {
      submitted: true,
      status: 202,
      pendingVerification: true,
      note: 'IndexNow accepted submission pending ownership verification (HTTP 202). Acceptance does not guarantee crawling or indexing.',
      urlList: validUrls,
    };
  }

  let bodySnippet = '';
  try {
    bodySnippet = (await readBoundedText(response, 1024)).replace(/\s+/g, ' ').trim();
  } catch {
    bodySnippet = '';
  }
  throw new Error(`IndexNow submission failed with HTTP ${response.status}${bodySnippet ? `: ${bodySnippet}` : ''}`);
}

export async function runIndexNow(options = {}, deps = {}) {
  const logger = deps.logger || console.log;
  const dryRun = Boolean(options.dryRun);
  const rebaseline = Boolean(options.rebaseline);
  const baselineStatus = options.baselineStatus || (options.previousManifest ? 'present' : 'initial');
  const previousManifest = options.previousManifest || null;

  if (baselineStatus === 'missing_after_prior' && !rebaseline) {
    throw new Error(
      'Previous IndexNow baseline artifact is missing or expired (prior successful runs exist). ' +
      'Failing closed to avoid recurring full-sitemap resubmissions. Run Actions > IndexNow > Run workflow with rebaseline=true to re-establish baseline.'
    );
  }

  const { buildId } = await verifyBuildInfo(options.expectedCommitSha, deps);
  await verifyLiveKeyFile(deps);
  const liveUrls = await fetchAndValidateSitemap(deps);
  const livePages = await mapWithConcurrency(
    liveUrls,
    MAX_CONCURRENCY,
    (url) => fetchAndValidateCanonicalPage(url, deps)
  );

  const nextPagesMap = {};
  for (const page of livePages) {
    nextPagesMap[page.url] = { fingerprint: page.fingerprint };
  }

  let urlsToSubmit = [];
  let added = [];
  let changed = [];
  let removed = [];
  let unchanged = [];

  if (!previousManifest || rebaseline) {
    urlsToSubmit = [...liveUrls];
    added = [...liveUrls];
  } else {
    const prevPages = previousManifest.pages || {};
    const liveSet = new Set(liveUrls);

    for (const page of livePages) {
      const prev = prevPages[page.url];
      if (!prev) {
        added.push(page.url);
      } else if (prev.fingerprint !== page.fingerprint) {
        changed.push(page.url);
      } else {
        unchanged.push(page.url);
      }
    }

    const candidateRemovals = Object.keys(prevPages).filter((url) => !liveSet.has(url));
    for (const prevUrl of candidateRemovals) {
      const removalCheck = await verifyRemovedUrl(prevUrl, deps);
      if (!removalCheck.confirmed) {
        throw new Error(`Unconfirmed removal for ${prevUrl} (${removalCheck.reason}). Failing closed and preserving prior baseline.`);
      }
      removed.push(prevUrl);
    }

    urlsToSubmit = [...new Set([...added, ...changed, ...removed])];
  }

  const nextManifest = {
    version: 1,
    canonicalOrigin: CANONICAL_ORIGIN,
    host: CANONICAL_HOST,
    key: INDEXNOW_KEY,
    buildId,
    updatedAt: new Date().toISOString(),
    pages: nextPagesMap,
  };

  if (urlsToSubmit.length === 0) {
    logger(`IndexNow: Verified ${liveUrls.length} canonical URLs — 0 added, 0 changed, 0 removed. Skipping submission.`);
    return {
      mode: dryRun ? 'dry-run' : 'live',
      submitted: false,
      status: null,
      pendingVerification: false,
      added,
      changed,
      removed,
      unchanged,
      urlList: [],
      buildId,
      manifestToWrite: nextManifest,
    };
  }

  if (dryRun) {
    logger(`IndexNow [DRY RUN]: Would submit ${urlsToSubmit.length} URL(s) to ${INDEXNOW_ENDPOINT} (no POST sent).`);
    return {
      mode: 'dry-run',
      submitted: false,
      status: null,
      pendingVerification: false,
      added,
      changed,
      removed,
      unchanged,
      urlList: urlsToSubmit,
      buildId,
      manifestToWrite: null,
    };
  }

  const submitResult = await submitIndexNowBatch(urlsToSubmit, deps);
  logger(submitResult.note);

  return {
    mode: 'live',
    submitted: submitResult.submitted,
    status: submitResult.status,
    pendingVerification: submitResult.pendingVerification,
    note: submitResult.note,
    added,
    changed,
    removed,
    unchanged,
    urlList: submitResult.urlList,
    buildId,
    manifestToWrite: nextManifest,
  };
}

function parseCliArgs(argv) {
  const args = {};
  for (const token of argv) {
    if (token === '--dry-run') args.dryRun = true;
    else if (token === '--rebaseline') args.rebaseline = true;
    else if (token.startsWith('--manifest-in=')) args.manifestIn = token.slice('--manifest-in='.length);
    else if (token.startsWith('--manifest-out=')) args.manifestOut = token.slice('--manifest-out='.length);
    else if (token.startsWith('--baseline-status=')) args.baselineStatus = token.slice('--baseline-status='.length);
    else if (token.startsWith('--expected-commit=')) args.expectedCommitSha = token.slice('--expected-commit='.length);
  }
  return args;
}

async function main() {
  const args = parseCliArgs(process.argv.slice(2));
  const previousManifest = args.manifestIn ? loadManifest(args.manifestIn) : null;
  const result = await runIndexNow({
    dryRun: Boolean(args.dryRun),
    rebaseline: Boolean(args.rebaseline),
    baselineStatus: args.baselineStatus || (previousManifest ? 'present' : 'initial'),
    previousManifest,
    expectedCommitSha: args.expectedCommitSha || '',
  });

  if (args.manifestOut && result.manifestToWrite && !args.dryRun) {
    fs.mkdirSync(path.dirname(path.resolve(args.manifestOut)), { recursive: true });
    fs.writeFileSync(args.manifestOut, `${JSON.stringify(result.manifestToWrite, null, 2)}\n`, 'utf8');
  }

  console.log(JSON.stringify({
    mode: result.mode,
    submitted: result.submitted,
    status: result.status,
    pendingVerification: result.pendingVerification,
    addedCount: result.added.length,
    changedCount: result.changed.length,
    removedCount: result.removed.length,
    unchangedCount: result.unchanged.length,
    submittedCount: result.urlList.length,
    buildId: result.buildId,
  }));
}

const isMainModule = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMainModule) {
  main().catch((err) => {
    console.error(`IndexNow runner failed: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  });
}
