import { counties, COUNTY_ALIASES, normalizeCountyId } from '../pages/counties';
import { cities } from '../pages/cities';
import { getCityUrl } from './urls';
import { BUSINESS } from '../config/business';

export const CANONICAL_ORIGIN = BUSINESS.siteUrl;
export const CANONICAL_HOST = BUSINESS.canonicalHost;
export const BARE_HOST = BUSINESS.bareHost;

export const VALID_COUNTIES = new Set(counties.map((c) => c.id));
export const VALID_CITIES = new Set(cities.map((c) => c.id));

export const STANDARD_SITE_ROUTES = new Set([
  'services',
  'contact',
  'calculator',
  'bail-calculator',
  'faq',
  'how-it-works',
  'process',
  'service-areas',
  'locations',
  'about',
  'reviews',
  'warrants',
  'jail-release',
  'privacy',
  'terms',
  'licensing',
  'resources',
  'disclaimer',
]);

export const LEGACY_REDIRECTS: Record<string, string> = {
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

// Add all county shortcuts and aliases
Object.entries(COUNTY_ALIASES).forEach(([alias, canonicalId]) => {
  LEGACY_REDIRECTS[`/${alias}`] = `/service-area/${canonicalId}`;
});

export interface RouteMatch {
  status: 200 | 301 | 404;
  redirectUrl?: string;
  canonicalUrl?: string;
  isHomeAlias?: boolean;
}

export function getCanonicalRoutes(): string[] {
  const routes: string[] = ['/'];
  counties.forEach((c) => routes.push(`/service-area/${c.id}`));
  cities.forEach((ct) => routes.push(getCityUrl(ct.id)));
  return Array.from(new Set(routes));
}

export function getHomeAliasRoutes(): string[] {
  return Array.from(STANDARD_SITE_ROUTES).map((segment) => `/${segment}`);
}

export function resolveRoute(rawPath: string): RouteMatch {
  const cleanPath = (rawPath || '').toLowerCase().replace(/\/+$/, '') || '/';

  // 301 Permanent Redirects for shortcuts and aliases
  if (LEGACY_REDIRECTS[cleanPath]) {
    return { status: 301, redirectUrl: LEGACY_REDIRECTS[cleanPath] };
  }

  // 200 OK Valid Canonical Routes
  if (cleanPath === '/' || cleanPath === '/index.html') {
    return { status: 200, canonicalUrl: `${CANONICAL_ORIGIN}/` };
  }
  if (cleanPath === '/bonne-terre-mo-bail-bonds--24/7-jail-release-services') {
    return {
      status: 200,
      canonicalUrl: `${CANONICAL_ORIGIN}/bonne-terre-mo-bail-bonds--24/7-jail-release-services`,
    };
  }
  if (cleanPath === '/ironton-bail-bonds-247-jail-release') {
    return {
      status: 200,
      canonicalUrl: `${CANONICAL_ORIGIN}/ironton-bail-bonds-247-jail-release`,
    };
  }

  const trimmedPath = cleanPath.startsWith('/') ? cleanPath.slice(1) : cleanPath;
  if (STANDARD_SITE_ROUTES.has(trimmedPath)) {
    return { status: 200, canonicalUrl: `${CANONICAL_ORIGIN}/`, isHomeAlias: true };
  }

  if (cleanPath.startsWith('/service-area/city/')) {
    const cityId = cleanPath.substring('/service-area/city/'.length);
    if (VALID_CITIES.has(cityId) && cityId !== 'bonne-terre' && cityId !== 'ironton') {
      return { status: 200, canonicalUrl: `${CANONICAL_ORIGIN}/service-area/city/${cityId}` };
    }
  } else if (cleanPath.startsWith('/service-areas/')) {
    const rawCounty = cleanPath.substring('/service-areas/'.length);
    const normalized = normalizeCountyId(rawCounty);
    if (VALID_COUNTIES.has(normalized)) {
      return { status: 301, redirectUrl: `/service-area/${normalized}` };
    }
  } else if (cleanPath.startsWith('/service-area/')) {
    const rawCountyId = cleanPath.substring('/service-area/'.length);
    const normalized = normalizeCountyId(rawCountyId);
    if (VALID_COUNTIES.has(normalized)) {
      if (rawCountyId !== normalized) {
        return { status: 301, redirectUrl: `/service-area/${normalized}` };
      }
      return { status: 200, canonicalUrl: `${CANONICAL_ORIGIN}/service-area/${normalized}` };
    }
  }

  return { status: 404 };
}
