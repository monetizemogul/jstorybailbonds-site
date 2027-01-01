import { counties, normalizeCountyId } from '../pages/counties';
import { cities } from '../pages/cities';
import { countyDetailsMap } from '../pages/countyDetails';
import { cityContentMap } from '../pages/cityContent';
import { getCityUrl } from './urls';
import { BUSINESS, HOME_FAQS, FaqItem } from '../config/business';

export interface SeoMetadata {
  title: string;
  description: string;
  keywords: string;
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogUrl: string;
  twitterTitle: string;
  twitterDescription: string;
  twitterImage: string;
  breadcrumbs: { name: string; url: string }[];
  faqs: FaqItem[];
  schemaGraph: any[];
  htmlFallback: string;
}

export const SITE_URL = BUSINESS.siteUrl;
const DEFAULT_IMAGE = BUSINESS.defaultImage;
const LOGO_IMAGE = BUSINESS.logoImage;
const PHONE_NUMBER = BUSINESS.phone.display;
const PHONE_HREF = BUSINESS.phone.href;
const PHONE_INTL = BUSINESS.phone.intl;
const EMAIL_ADDRESS = BUSINESS.email;

export function escapeHtml(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatParagraphs(text?: string): string {
  if (!text) return '';
  return text
    .split(/\n\s*\n/)
    .map(p => p.trim())
    .filter(Boolean)
    .map(p => `<p>${escapeHtml(p)}</p>`)
    .join('\n        ');
}

function renderAuthoritativeLinks(): string {
  return `
      <section>
        <h2>Official Missouri Judicial &amp; Regulatory Resources</h2>
        <ul>
          ${BUSINESS.authoritativeLinks
            .map(
              l =>
                `<li><a href="${escapeHtml(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(l.name)}</a></li>`
            )
            .join('\n          ')}
        </ul>
      </section>`;
}

function renderContactSection(): string {
  // Represented as a service-area business based in Potosi, MO until the owner
  // confirms whether a private client-facing street address should be published.
  return `
      <section id="contact">
        <h2>Contact ${escapeHtml(BUSINESS.legalName)} — 24/7 Dispatch</h2>
        <p><strong>Phone (Call or Text 24/7):</strong> <a href="${PHONE_HREF}">${escapeHtml(PHONE_NUMBER)}</a></p>
        <p><strong>Email:</strong> <a href="mailto:${escapeHtml(EMAIL_ADDRESS)}">${escapeHtml(EMAIL_ADDRESS)}</a></p>
        <p><strong>Service Base:</strong> ${escapeHtml(BUSINESS.location.displayLabel)}</p>
        <p><strong>Hours:</strong> ${escapeHtml(BUSINESS.hoursDescription)}</p>
        <p><strong>Notice:</strong> ${escapeHtml(BUSINESS.legalDisclaimer)}</p>
      </section>`;
}

function renderCountyLinks(excludeCountyId?: string): string {
  return counties
    .filter(c => c.id !== excludeCountyId)
    .map(c => `<li><a href="/service-area/${escapeHtml(c.id)}">${escapeHtml(c.name)} Bail Bonds</a> (${escapeHtml(c.circuit)})</li>`)
    .join('\n          ');
}

function renderCityLinks(cityList = cities): string {
  return cityList
    .map(ct => `<li><a href="${escapeHtml(getCityUrl(ct.id))}">${escapeHtml(ct.name)} MO Bail Bonds</a> (${escapeHtml(ct.countyName)})</li>`)
    .join('\n          ');
}

/**
 * Shared primary business entity referenced across ALL 28 canonical pages.
 * Prevents fictitious per-city or per-county local branch offices in Schema.org.
 */
function buildPrimaryOrganizationNode() {
  return {
    "@type": "Organization",
    "@id": BUSINESS.schemaIds.organization,
    "name": BUSINESS.legalName,
    "url": `${SITE_URL}/`,
    "logo": {
      "@type": "ImageObject",
      "url": LOGO_IMAGE,
      "width": 1320,
      "height": 1320
    },
    "contactPoint": {
      "@type": "ContactPoint",
      "telephone": PHONE_INTL,
      "email": EMAIL_ADDRESS,
      "contactType": "customer service",
      "areaServed": "US-MO",
      "availableLanguage": "en"
    }
  };
}

function buildPrimaryBusinessNode(includeFullAreaServed = false) {
  const node: Record<string, any> = {
    "@type": "LocalBusiness",
    "@id": BUSINESS.schemaIds.business,
    "name": BUSINESS.legalName,
    "description": `24-hour Missouri bail bond services across ${BUSINESS.primaryCountiesCount} primary Missouri counties.`,
    "disambiguatingDescription": BUSINESS.legalDisclaimer,
    "url": `${SITE_URL}/`,
    "image": LOGO_IMAGE,
    "telephone": PHONE_INTL,
    "email": EMAIL_ADDRESS,
    "priceRange": "$$",
    "currenciesAccepted": "USD",
    "paymentAccepted": "Cash, Credit Card, Debit Card, Wire Transfer, Payment Plans",
    "openingHoursSpecification": [
      {
        "@type": "OpeningHoursSpecification",
        "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        "opens": "00:00",
        "closes": "23:59"
      }
    ],
    // Confirmed locality only; unverified streetAddress is omitted until owner confirmation.
    "address": {
      "@type": "PostalAddress",
      "addressLocality": BUSINESS.location.locality,
      "addressRegion": BUSINESS.location.region,
      "addressCountry": BUSINESS.location.country
    },
    "geo": {
      "@type": "GeoCoordinates",
      "latitude": BUSINESS.location.geo.latitude,
      "longitude": BUSINESS.location.geo.longitude
    },
    "parentOrganization": {
      "@id": BUSINESS.schemaIds.organization
    }
  };

  if (includeFullAreaServed) {
    node.areaServed = [
      ...counties.map(c => ({
        "@type": "AdministrativeArea",
        "name": `${c.name}, MO`,
        "url": `${SITE_URL}/service-area/${c.id}`
      })),
      ...cities.map(ct => ({
        "@type": "City",
        "name": `${ct.name}, MO`,
        "url": `${SITE_URL}${getCityUrl(ct.id)}`
      }))
    ];
    node.knowsAbout = [
      "Bail Bonds",
      "Missouri Bail Bond Process",
      "Surety Bonds",
      "Jail Release",
      "Warrant Checks",
      "Payment Plans for Bail"
    ];
  }

  return node;
}

function buildWebSiteNode() {
  return {
    "@type": "WebSite",
    "@id": BUSINESS.schemaIds.website,
    "url": `${SITE_URL}/`,
    "name": BUSINESS.shortName,
    "description": `24/7 Missouri bail bond services across ${BUSINESS.primaryCountiesCount} primary counties.`,
    "publisher": {
      "@id": BUSINESS.schemaIds.organization
    }
  };
}

export function getSeoForCounty(countyId: string): SeoMetadata | null {
  const normalizedId = normalizeCountyId(countyId);
  const county = counties.find(c => c.id === normalizedId);
  if (!county) return null;

  const details = countyDetailsMap[county.id] || {
    id: county.id,
    name: county.name,
    countySeat: county.name.replace(' County', ''),
    jailName: `${county.name} Detention Center`,
    jailAddress: `${county.name}, Missouri`,
    sheriffOffice: `${county.name} Sheriff's Department`,
    highways: 'Major Missouri State & County Routes',
    nearbyStreets: 'County Courthouse & Judicial Square',
    localCourts: [`${county.circuit} Court - ${county.name}`],
    majorCities: [county.name.replace(' County', '')],
    customIntro: `Jody Story Bail Bonds proudly provides fast, professional 24/7 bail bonds throughout ${county.name}, Missouri. We serve all municipalities and surrounding areas across ${county.circuit} with immediate dispatch and flexible financing.`,
    localProcedures: `Bail bonds are processed 24/7 in ${county.name}. Once a bail amount or surety condition is confirmed, Jody Story coordinates directly with the local detention center and court clerks to process paperwork and secure rapid release.`
  };

  const localCities = cities.filter(c => c.countyId === county.id);
  const canonicalUrl = `${SITE_URL}/service-area/${county.id}`;
  const title = `${county.name} Bail Bonds | 24/7 Fast Jail Release | Jody Story`;

  let description = `Fast 24/7 bail bonds in ${county.name}, MO. We offer reliable jail release at ${details.jailName} in ${details.countySeat}. Call Jody Story at ${PHONE_NUMBER}.`;
  if (description.length > 160) {
    description = `24/7 bail bonds in ${county.name}. Fast release at ${details.jailName}. Call Jody Story at ${PHONE_NUMBER}.`;
  }

  const keywords = `${county.name} Bail Bonds, ${details.countySeat} MO Bondsman, ${details.jailName}, ${county.circuit} Bail Service, ${county.name} Sheriff, Bail Bonds near ${county.name} Missouri, Jody Story Bail Bonds, 24/7 Jail Release ${county.name}`;

  const faqs: FaqItem[] = details.extendedContent?.faqs || [
    {
      question: `How do I secure a bail bond in ${county.name}, MO?`,
      answer: `Call ${BUSINESS.legalName} 24/7 at ${PHONE_NUMBER}. We verify booking status and bail amount with the holding facility, review written agreement terms with the co-signer, and submit bond paperwork once complete. ${BUSINESS.pricingPolicy.typicalRateNote}`
    },
    {
      question: `Where is the main detention center of ${county.name} located?`,
      answer: `Individuals arrested in ${county.name} are typically held at the ${details.jailName}, located at ${details.jailAddress}.`
    },
    {
      question: `How long does the bail release process take at ${details.jailName}?`,
      answer: `${BUSINESS.releaseTimelineNote} Release processing at the ${details.jailName} in ${details.countySeat} depends on facility staffing and court schedules.`
    },
    {
      question: `How much does a bail bond cost in ${county.name}, and are payment plans available?`,
      answer: `${BUSINESS.pricingPolicy.typicalRateNote} ${BUSINESS.pricingPolicy.smallBondStatuteNote} ${BUSINESS.pricingPolicy.paymentPlanNote}`
    },
    {
      question: `What types of bail bonds does Jody Story handle in ${county.name}?`,
      answer: `We handle bail bonds across ${county.name} and ${county.circuit}, including felony, misdemeanor, DWI/DUI, traffic warrant, and failure-to-appear (FTA) bonds.`
    }
  ];

  // Matches visible breadcrumbs in src/pages/CountyPage.tsx
  const breadcrumbs = [
    { name: "Home", url: `${SITE_URL}/` },
    { name: "Missouri Service Areas", url: `${SITE_URL}/#service-areas` },
    { name: county.name, url: canonicalUrl }
  ];

  const schemaGraph = [
    buildPrimaryOrganizationNode(),
    buildPrimaryBusinessNode(false),
    buildWebSiteNode(),
    {
      "@type": "Service",
      "@id": `${canonicalUrl}/#service`,
      "name": `${county.name} Bail Bond Services`,
      "serviceType": "Bail Bond Services",
      "description": `24-hour bail bond services serving ${county.name}, Missouri (${county.circuit}).`,
      "url": canonicalUrl,
      "provider": {
        "@id": BUSINESS.schemaIds.business
      },
      "areaServed": {
        "@type": "AdministrativeArea",
        "name": `${county.name}, MO`,
        "containedInPlace": {
          "@type": "State",
          "name": "Missouri"
        },
        ...(localCities.length > 0 ? {
          "containsPlace": localCities.map(c => ({
            "@type": "City",
            "name": `${c.name}, MO`,
            "url": `${SITE_URL}${getCityUrl(c.id)}`
          }))
        } : {})
      }
    },
    {
      "@type": "WebPage",
      "@id": `${canonicalUrl}/#webpage`,
      "url": canonicalUrl,
      "name": title,
      "description": description,
      "isPartOf": { "@id": BUSINESS.schemaIds.website },
      "about": { "@id": `${canonicalUrl}/#service` },
      "breadcrumb": { "@id": `${canonicalUrl}/#breadcrumb` }
    },
    {
      "@type": "FAQPage",
      "@id": `${canonicalUrl}/#faq`,
      "mainEntity": faqs.map(f => ({
        "@type": "Question",
        "name": f.question,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": f.answer
        }
      }))
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${canonicalUrl}/#breadcrumb`,
      "itemListElement": breadcrumbs.map((b, idx) => ({
        "@type": "ListItem",
        "position": idx + 1,
        "item": {
          "@id": b.url,
          "name": b.name
        }
      }))
    }
  ];

  const htmlFallback = `
    <header>
      <nav aria-label="Breadcrumb">
        <a href="/">Home</a> &gt; <a href="/#service-areas">Missouri Service Areas</a> &gt; <span>${escapeHtml(county.name)}</span>
      </nav>
      <h1>${escapeHtml(county.name)} Bail Bonds — 24/7 Fast Jail Release</h1>
      <p><strong>Immediate 24/7 Dispatch:</strong> <a href="${PHONE_HREF}">${escapeHtml(PHONE_NUMBER)}</a></p>
      <p>${escapeHtml(details.customIntro)}</p>
    </header>
    <main id="main-content">
      ${details.extendedContent?.overview ? `
      <section>
        <h2>24/7 Bail Bond Services in ${escapeHtml(county.name)}, Missouri</h2>
        ${formatParagraphs(details.extendedContent.overview)}
      </section>` : ''}
      <section>
        <h2>${escapeHtml(county.name)} Detention Center &amp; Jail Information</h2>
        <ul>
          <li><strong>Jail Name:</strong> ${escapeHtml(details.jailName)}</li>
          <li><strong>Address:</strong> ${escapeHtml(details.jailAddress)}</li>
          <li><strong>Supervising Agency:</strong> ${escapeHtml(details.sheriffOffice)}</li>
          <li><strong>County Seat:</strong> ${escapeHtml(details.countySeat)}, MO</li>
          <li><strong>Judicial Circuit:</strong> ${escapeHtml(county.circuit)}</li>
          <li><strong>Courts Served:</strong> ${escapeHtml(details.localCourts.join(', '))}</li>
          <li><strong>Major Highways:</strong> ${escapeHtml(details.highways)}</li>
        </ul>
        <p>${escapeHtml(details.localProcedures)}</p>
        ${formatParagraphs(details.extendedContent?.jailInfo)}
      </section>
      ${details.extendedContent?.courtInfo ? `
      <section>
        <h2>${escapeHtml(county.name)} Court &amp; Judicial Circuit Guide</h2>
        ${formatParagraphs(details.extendedContent.courtInfo)}
      </section>` : ''}
      <section>
        <h2>How to Post Bail in ${escapeHtml(county.name)}, MO</h2>
        ${details.extendedContent?.localBondProcess
          ? formatParagraphs(details.extendedContent.localBondProcess)
          : `<ol>
          <li>Call Jody Story Bail Bonds LLC 24/7 at <a href="${PHONE_HREF}">${escapeHtml(PHONE_NUMBER)}</a>.</li>
          <li>We confirm inmate booking details, charges, and bail amount with ${escapeHtml(details.jailName)}.</li>
          <li>We review the written commercial fee, collateral (if any), and case-by-case payment plan terms prior to signing.</li>
          <li>Once complete, bond paperwork is submitted to the jail; release timing depends on facility staffing and processing.</li>
        </ol>`}
      </section>
      <section>
        <h2>Municipalities &amp; Cities Served in ${escapeHtml(county.name)}</h2>
        ${localCities.length > 0 ? `<ul>\n          ${renderCityLinks(localCities)}\n        </ul>` : ''}
        <p>Communities covered: ${escapeHtml((details.majorCities || []).join(', '))}.</p>
      </section>
      <section>
        <h2>Frequently Asked Questions — ${escapeHtml(county.name)}</h2>
        ${faqs.map(f => `<article><h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p></article>`).join('\n        ')}
      </section>
      <section>
        <h2>Nearby Missouri Counties Served 24/7</h2>
        <ul>
          ${renderCountyLinks(county.id)}
        </ul>
      </section>
      ${renderAuthoritativeLinks()}
      ${renderContactSection()}
    </main>`;

  return {
    title,
    description,
    keywords,
    canonicalUrl,
    ogTitle: title,
    ogDescription: description,
    ogImage: DEFAULT_IMAGE,
    ogUrl: canonicalUrl,
    twitterTitle: title,
    twitterDescription: description,
    twitterImage: DEFAULT_IMAGE,
    breadcrumbs,
    faqs,
    schemaGraph,
    htmlFallback
  };
}

export function getSeoForCity(cityId: string): SeoMetadata | null {
  const normalizedCityId = (cityId || '').toLowerCase().trim();
  const city = cities.find(c => c.id === normalizedCityId);
  if (!city) return null;

  const countyDetails = countyDetailsMap[city.countyId];
  const cityExtended = cityContentMap[city.id];
  const canonicalUrl = `${SITE_URL}${getCityUrl(city.id)}`;
  const title = `${city.name} MO Bail Bonds | 24/7 Fast Jail Release | Jody Story`;

  let description = `Fast 24/7 bail bonds in ${city.name}, MO. Jody Story offers reliable jail release across ${city.countyName}. Call ${PHONE_NUMBER} for immediate assistance.`;
  if (description.length > 160) {
    description = `24/7 bail bonds in ${city.name}, MO. Reliable jail release across ${city.countyName}. Call ${PHONE_NUMBER} for immediate assistance.`;
  }

  const keywords = `${city.name} Bail Bonds, ${city.name} MO Bondsman, ${city.circuit} Bail Service, Bail Bonds near ${city.name} Missouri, 24 Hour Jail Release ${city.name}, ${city.countyName} Bail Bonds`;

  const faqs: FaqItem[] = cityExtended?.faqs || countyDetails?.extendedContent?.faqs || [
    {
      question: `How do I secure a bail bond in ${city.name}, MO?`,
      answer: `Call ${BUSINESS.legalName} 24/7 at ${PHONE_NUMBER}. We verify booking details and bail amount, review written agreement terms prior to signing, and submit bond paperwork once complete. ${BUSINESS.pricingPolicy.typicalRateNote}`
    },
    {
      question: `Where will someone arrested in ${city.name} be taken?`,
      answer: countyDetails
        ? `Individuals arrested in ${city.name} are typically processed and held at the ${countyDetails.jailName}, located at ${countyDetails.jailAddress}.`
        : `Most individuals arrested within ${city.name} are processed and held at the county detention center near the local courthouse.`
    },
    {
      question: `How long does the bail release process take in ${city.name}?`,
      answer: countyDetails
        ? `${BUSINESS.releaseTimelineNote} Timing at the ${countyDetails.jailName} in ${countyDetails.countySeat} depends on jail staff and active intake volume.`
        : BUSINESS.releaseTimelineNote
    },
    {
      question: `How much does a bail bond cost in ${city.name}, and are payment plans available?`,
      answer: `${BUSINESS.pricingPolicy.typicalRateNote} ${BUSINESS.pricingPolicy.smallBondStatuteNote} ${BUSINESS.pricingPolicy.paymentPlanNote}`
    }
  ];

  // Matches visible breadcrumbs in src/pages/CityPage.tsx
  const breadcrumbs = [
    { name: "Home", url: `${SITE_URL}/` },
    { name: "Missouri Service Areas", url: `${SITE_URL}/#service-areas` },
    { name: city.countyName, url: `${SITE_URL}/service-area/${city.countyId}` },
    { name: city.name, url: canonicalUrl }
  ];

  const schemaGraph = [
    buildPrimaryOrganizationNode(),
    buildPrimaryBusinessNode(false),
    buildWebSiteNode(),
    {
      "@type": "Service",
      "@id": `${canonicalUrl}/#service`,
      "name": `${city.name} Bail Bond Services`,
      "serviceType": "Bail Bond Services",
      "description": `24-hour bail bond services serving ${city.name} and ${city.countyName}, Missouri.`,
      "url": canonicalUrl,
      "provider": {
        "@id": BUSINESS.schemaIds.business
      },
      "areaServed": {
        "@type": "City",
        "name": `${city.name}, MO`,
        "containedInPlace": {
          "@type": "AdministrativeArea",
          "name": `${city.countyName}, MO`,
          "url": `${SITE_URL}/service-area/${city.countyId}`
        }
      }
    },
    {
      "@type": "WebPage",
      "@id": `${canonicalUrl}/#webpage`,
      "url": canonicalUrl,
      "name": title,
      "description": description,
      "isPartOf": { "@id": BUSINESS.schemaIds.website },
      "about": { "@id": `${canonicalUrl}/#service` },
      "breadcrumb": { "@id": `${canonicalUrl}/#breadcrumb` }
    },
    {
      "@type": "FAQPage",
      "@id": `${canonicalUrl}/#faq`,
      "mainEntity": faqs.map(f => ({
        "@type": "Question",
        "name": f.question,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": f.answer
        }
      }))
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${canonicalUrl}/#breadcrumb`,
      "itemListElement": breadcrumbs.map((b, idx) => ({
        "@type": "ListItem",
        "position": idx + 1,
        "item": {
          "@id": b.url,
          "name": b.name
        }
      }))
    }
  ];

  const siblingCities = cities.filter(c => c.countyId === city.countyId && c.id !== city.id);
  const otherCities = cities.filter(c => c.countyId !== city.countyId).slice(0, 8);

  const htmlFallback = `
    <header>
      <nav aria-label="Breadcrumb">
        <a href="/">Home</a> &gt; <a href="/#service-areas">Missouri Service Areas</a> &gt; <a href="/service-area/${escapeHtml(city.countyId)}">${escapeHtml(city.countyName)}</a> &gt; <span>${escapeHtml(city.name)}</span>
      </nav>
      <h1>${escapeHtml(city.name)} MO Bail Bonds — 24/7 Fast Jail Release</h1>
      <p><strong>24/7 Dispatch Phone:</strong> <a href="${PHONE_HREF}">${escapeHtml(PHONE_NUMBER)}</a></p>
      <p>${escapeHtml(city.description)}</p>
      <p><a href="/service-area/${escapeHtml(city.countyId)}">View full ${escapeHtml(city.countyName)} bail bond guide</a></p>
    </header>
    <main id="main-content">
      <section>
        <h2>Fast Jail Release &amp; Local Overview for ${escapeHtml(city.name)}</h2>
        ${cityExtended?.overview
          ? formatParagraphs(cityExtended.overview)
          : `<p>${escapeHtml(`Arrests in ${city.name} require immediate, professional bail bond intervention. Jody Story Bail Bonds provides 24/7 coverage across ${city.countyName} (${city.circuit}).`)}</p>`}
      </section>
      ${countyDetails ? `
      <section>
        <h2>Detention Facility &amp; Local Jurisdiction</h2>
        <ul>
          <li><strong>Detention Center:</strong> ${escapeHtml(countyDetails.jailName)}</li>
          <li><strong>Address:</strong> ${escapeHtml(countyDetails.jailAddress)}</li>
          <li><strong>Supervising Agency:</strong> ${escapeHtml(countyDetails.sheriffOffice)}</li>
          <li><strong>Courts Served:</strong> ${escapeHtml(countyDetails.localCourts.join(', '))}</li>
          <li><strong>Judicial Circuit:</strong> ${escapeHtml(city.circuit)}</li>
        </ul>
      </section>` : ''}
      ${cityExtended?.policeInfo ? `
      <section>
        <h2>Police Department &amp; Detention Center for ${escapeHtml(city.name)}</h2>
        ${formatParagraphs(cityExtended.policeInfo)}
      </section>` : ''}
      ${cityExtended?.courtInfo ? `
      <section>
        <h2>Court &amp; Judicial Circuit Information</h2>
        ${formatParagraphs(cityExtended.courtInfo)}
      </section>` : ''}
      <section>
        <h2>Bail Process in ${escapeHtml(city.name)}, Missouri</h2>
        ${cityExtended?.localBondProcess
          ? formatParagraphs(cityExtended.localBondProcess)
          : `<p>Contact Jody Story Bail Bonds at <a href="${PHONE_HREF}">${escapeHtml(PHONE_NUMBER)}</a>. We verify the bond schedule, structure affordable payments, and post surety directly at the detention center for immediate release.</p>`}
      </section>
      <section>
        <h2>Frequently Asked Questions — ${escapeHtml(city.name)}</h2>
        ${faqs.map(f => `<article><h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p></article>`).join('\n        ')}
      </section>
      ${siblingCities.length > 0 ? `
      <section>
        <h2>Other Cities Served in ${escapeHtml(city.countyName)}</h2>
        <ul>
          ${renderCityLinks(siblingCities)}
        </ul>
      </section>` : ''}
      <section>
        <h2>Other Missouri Service Areas &amp; Cities</h2>
        <ul>
          ${renderCityLinks(otherCities)}
        </ul>
        <p><a href="/service-area/${escapeHtml(city.countyId)}">${escapeHtml(city.countyName)} Bail Bonds</a> | <a href="/">All ${BUSINESS.primaryCountiesCount} Primary Missouri Counties</a></p>
      </section>
      ${renderAuthoritativeLinks()}
      ${renderContactSection()}
    </main>`;

  return {
    title,
    description,
    keywords,
    canonicalUrl,
    ogTitle: title,
    ogDescription: description,
    ogImage: DEFAULT_IMAGE,
    ogUrl: canonicalUrl,
    twitterTitle: title,
    twitterDescription: description,
    twitterImage: DEFAULT_IMAGE,
    breadcrumbs,
    faqs,
    schemaGraph,
    htmlFallback
  };
}

export function getSeoForHome(): SeoMetadata {
  const canonicalUrl = `${SITE_URL}/`;
  const title = "Missouri Bail Bonds | Fast 24/7 Jail Release | Jody Story";
  const description = `Need a bail bondsman in Missouri? Jody Story Bail Bonds provides fast 24/7 jail release across ${BUSINESS.primaryCountiesCount} primary Missouri counties. Call ${PHONE_NUMBER}.`;
  const keywords = "Missouri Bail Bonds, 24/7 Bail Bondsman MO, Washington County Bail Bonds, St. Francois County Bail Bonds, Ste. Genevieve Bail Bonds, Madison County Bail Bonds, Franklin County Bail Bonds, Iron County Bail Bonds, Potosi Bail Bonds, Farmington MO Bail Bonds";

  const breadcrumbs = [
    { name: "Home", url: canonicalUrl }
  ];

  const schemaGraph = [
    buildPrimaryOrganizationNode(),
    buildPrimaryBusinessNode(true),
    buildWebSiteNode(),
    {
      "@type": ["WebPage", "AboutPage", "ContactPage"],
      "@id": `${SITE_URL}/#webpage`,
      "url": canonicalUrl,
      "name": title,
      "description": description,
      "isPartOf": { "@id": BUSINESS.schemaIds.website },
      "about": { "@id": BUSINESS.schemaIds.business },
      "mainEntity": { "@id": BUSINESS.schemaIds.business },
      "significantLink": BUSINESS.authoritativeLinks.map(l => l.url),
      "breadcrumb": { "@id": `${SITE_URL}/#breadcrumb` }
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      "mainEntity": HOME_FAQS.map(f => ({
        "@type": "Question",
        "name": f.question,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": f.answer
        }
      }))
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${SITE_URL}/#breadcrumb`,
      "itemListElement": breadcrumbs.map((b, idx) => ({
        "@type": "ListItem",
        "position": idx + 1,
        "item": {
          "@id": b.url,
          "name": b.name
        }
      }))
    }
  ];

  const htmlFallback = `
    <header>
      <nav aria-label="Primary Navigation">
        <a href="/">Home</a> |
        <a href="/#how-it-works">Process</a> |
        <a href="/#service-areas">Areas</a> |
        <a href="/#calculator">Calculator</a> |
        <a href="/#faq">FAQ</a> |
        <a href="/#contact">Contact</a>
      </nav>
      <h1>Jody Story Bail Bonds — 24/7 Missouri Bail Bonds</h1>
      <p><strong>Instant 24-Hour Dispatch:</strong> <a href="${PHONE_HREF}">${escapeHtml(PHONE_NUMBER)}</a></p>
      <p>One Call Away From Setting You Free! Serving ${BUSINESS.primaryCountiesCount} primary counties in Missouri with professional, discreet, and rapid bail bond assistance.</p>
    </header>
    <main id="main-content">
      <section id="how-it-works">
        <h2>How the Bail Process Works</h2>
        <p>Reliable assistance around the clock, 365 days a year, with flexible payment plans to help bring your loved ones home.</p>
        <ol>
          <li><strong>Call 24/7 Dispatch:</strong> Contact Jody Story at <a href="${PHONE_HREF}">${escapeHtml(PHONE_NUMBER)}</a>.</li>
          <li><strong>Verify Charges &amp; Bond:</strong> Have the defendant's full legal name, date of birth, jail facility, and charges or bail amount if known.</li>
          <li><strong>Written Fee &amp; Terms:</strong> ${escapeHtml(BUSINESS.pricingPolicy.typicalRateNote)} ${escapeHtml(BUSINESS.pricingPolicy.paymentPlanNote)}</li>
          <li><strong>Post Bond &amp; Release:</strong> Once paperwork is complete and the bond is posted, ${escapeHtml(BUSINESS.releaseTimelineNote)}</li>
        </ol>
      </section>
      <section id="service-areas">
        <h2>Service Areas — ${BUSINESS.primaryCountiesCount} Primary Missouri Counties</h2>
        <ul>
          ${renderCountyLinks()}
        </ul>
      </section>
      <section>
        <h2>Popular Cities Served</h2>
        <ul>
          ${renderCityLinks()}
        </ul>
      </section>
      <section id="calculator">
        <h2>Bail Bond Estimator</h2>
        <p>${escapeHtml(BUSINESS.pricingPolicy.typicalRateNote)}</p>
        <p>${escapeHtml(BUSINESS.pricingPolicy.smallBondStatuteNote)}</p>
        <p>${escapeHtml(BUSINESS.pricingPolicy.depositBondDistinction)}</p>
        <p>Example 10% estimate: $1,000 bond = $100 | $5,000 bond = $500 | $10,000 bond = $1,000. Call <a href="${PHONE_HREF}">${escapeHtml(PHONE_NUMBER)}</a> for a written quote before signing.</p>
      </section>
      <section id="faq">
        <h2>Common Inquiries</h2>
        ${HOME_FAQS.map(f => `<article><h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p></article>`).join('\n        ')}
      </section>
      ${renderAuthoritativeLinks()}
      ${renderContactSection()}
    </main>`;

  return {
    title,
    description,
    keywords,
    canonicalUrl,
    ogTitle: title,
    ogDescription: description,
    ogImage: DEFAULT_IMAGE,
    ogUrl: canonicalUrl,
    twitterTitle: title,
    twitterDescription: description,
    twitterImage: DEFAULT_IMAGE,
    breadcrumbs,
    faqs: HOME_FAQS,
    schemaGraph,
    htmlFallback
  };
}

export function getHtmlFallbackFor404(): string {
  return `
    <header>
      <nav aria-label="Primary Navigation">
        <a href="/">Home</a> |
        <a href="/#service-areas">Service Areas</a> |
        <a href="/#calculator">Calculator</a> |
        <a href="/#contact">Contact</a>
      </nav>
      <h1>404 — Page Not Found | Jody Story Bail Bonds</h1>
      <p>The page you requested does not exist or has been moved.</p>
      <p><strong>Need immediate 24/7 bail assistance in Missouri?</strong> Call <a href="${PHONE_HREF}">${escapeHtml(PHONE_NUMBER)}</a>.</p>
      <p><a href="/">Return to the Jody Story Bail Bonds Homepage</a></p>
    </header>
    <main id="main-content">
      <section>
        <h2>Explore Active Missouri Service Counties</h2>
        <ul>
          ${renderCountyLinks()}
        </ul>
      </section>
      <section>
        <h2>Explore Cities Served</h2>
        <ul>
          ${renderCityLinks()}
        </ul>
      </section>
      ${renderContactSection()}
    </main>`;
}

export function getSeoForPath(rawPath: string): SeoMetadata | null {
  const cleanPath = (rawPath || '').toLowerCase().replace(/\/+$/, "") || "/";

  if (cleanPath === "/" || cleanPath === "/index.html") {
    return getSeoForHome();
  }
  if (cleanPath === "/bonne-terre-mo-bail-bonds--24/7-jail-release-services") {
    return getSeoForCity("bonne-terre");
  }
  if (cleanPath === "/ironton-bail-bonds-247-jail-release") {
    return getSeoForCity("ironton");
  }
  if (cleanPath.startsWith("/service-area/city/")) {
    const cityId = cleanPath.substring("/service-area/city/".length);
    return getSeoForCity(cityId);
  }
  if (cleanPath.startsWith("/service-area/")) {
    const countyId = normalizeCountyId(cleanPath.substring("/service-area/".length));
    return getSeoForCounty(countyId);
  }

  return null;
}
