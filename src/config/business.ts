/**
 * Centralized Business Entity Configuration — Jody Story Bail Bonds LLC
 *
 * Single source of truth for verified business identity, contact info, service
 * coverage, disclaimers, and Schema.org entity identifiers.
 *
 * IMPORTANT: Unverified or conflicting facts are explicitly marked as
 * `UNCONFIRMED` below so they are NOT asserted as verified public claims or
 * Schema.org statements without owner confirmation or authoritative records.
 */

export const BUSINESS = {
  legalName: 'Jody Story Bail Bonds LLC',
  shortName: 'Jody Story Bail Bonds',
  businessType: 'Service-Area Bail Bond Agency',
  siteUrl: 'https://www.jstorybailbonds.com',
  canonicalHost: 'www.jstorybailbonds.com',
  bareHost: 'jstorybailbonds.com',
  defaultImage: 'https://www.jstorybailbonds.com/jody_story_bailbonds.jpg',
  logoImage: 'https://www.jstorybailbonds.com/Jody_Story_Bailbonds_Logo.jpg',

  phone: {
    display: '(573) 854-9264',
    compact: '573-854-9264',
    href: 'tel:5738549264',
    intl: '+1-573-854-9264',
  },

  email: 'jodystory95@yahoo.com',
  hoursDescription: 'Open 24 hours a day, 7 days a week, 365 days a year.',
  tagline: 'One Call Away From Setting You Free!',

  primaryCountiesCount: 11,
  serviceAreaLabel: 'Serving 11 Primary Missouri Counties',
  serviceAreaShortLabel: '11 Primary MO Counties',
  primaryCountyNames: [
    'Washington County',
    'St. Francois County',
    'Ste. Genevieve County',
    'Madison County',
    'Franklin County',
    'Iron County',
    'Dent County',
    'Wayne County',
    'Reynolds County',
    'Stoddard County',
    'Dunklin County',
  ],

  legalDisclaimer:
    'Jody Story Bail Bonds LLC is a bail bond agency, not a law firm. We do not provide legal advice, legal counsel, or attorney representation.',

  releaseTimelineNote:
    'Release times vary by detention facility staffing, booking volume, shift changes, and court processing—often taking several hours after the bond is posted—and cannot be guaranteed.',

  // Represented as a service-area business based in Potosi, MO until the owner
  // confirms whether a private client-facing street address should be published.
  // Audit notes (Jan 2027):
  //   - "102 North Mine St, Potosi, MO 63664" appears on third-party listings (e.g., BBB)
  //     and is also used by local administrative offices / Criminal Justice Services.
  //   - Official Washington County Courthouse is "102 N. Missouri St., Potosi, MO 63664"
  //     (distinct from 102 North Mine St).
  //   - "100 N Breton St, Potosi, MO 63664" appeared in older code and is unverified.
  location: {
    serviceModel: 'service-area' as const,
    locality: 'Potosi',
    region: 'MO',
    country: 'US',
    displayLabel: 'Potosi, MO (Service-Area Business)',
    // Approximate coordinates for Potosi, MO
    geo: {
      latitude: 37.9356,
      longitude: -90.7876,
    },
    streetAddressStatus: 'UNCONFIRMED' as const,
    observedStreetAddressCandidates: [
      '102 North Mine St, Potosi, MO 63664',
      '100 N Breton St, Potosi, MO 63664',
    ],
  },

  // Pending owner confirmation & direct lookup on the Missouri Department of
  // Commerce and Insurance (DCI) licensing portal (public search returned no
  // indexed .mo.gov records for "Jody Story" or "115793").
  licensing: {
    status: 'UNCONFIRMED' as const,
    regulatorName: 'Missouri Department of Commerce and Insurance (DCI)',
    regulatorUrl: 'https://insurance.mo.gov/',
    observedAgentLicenseNumber: '115793',
    observedSource: 'src/components/LegalModals.tsx (removed from public UI pending verification)',
  },

  // Public web search did not verify membership in PBAM (note: Missouri trade
  // association found in search is Missouri Alliance of Professional Bail Agents / MAPBA).
  associations: {
    pbamStatus: 'UNCONFIRMED' as const,
    observedClaim: 'Professional Bail Agents of Missouri (PBAM)',
    note: 'Removed from public UI pending owner confirmation of active membership.',
  },

  // Route registry & sitemap cover 11 primary counties. Broader regional claims
  // ("Serving 20+ Missouri Counties") are removed pending owner confirmation.
  coverageClaim: {
    status: 'NEEDS_CONFIRMATION' as const,
    routeRegistryCountyCount: 11,
    previousUnverifiedUiClaim: 'Serving 20+ Missouri Counties',
  },

  // Schema.org uses LocalBusiness (NOT LegalService) so search engines do not
  // misclassify a bail bond agency as a law firm or attorney practice.
  schemaIds: {
    organization: 'https://www.jstorybailbonds.com/#organization',
    website: 'https://www.jstorybailbonds.com/#website',
    business: 'https://www.jstorybailbonds.com/#business',
  },
} as const;

export interface FaqItem {
  question: string;
  answer: string;
}

/**
 * Single source of truth for homepage FAQs, shared between the visible React
 * FAQ component, server-side HTML fallback, and homepage FAQPage JSON-LD.
 */
export const HOME_FAQS: FaqItem[] = [
  {
    question: 'What exactly is a Bail Bond?',
    answer:
      'A bail bond is a financial surety commitment posted to the court to help secure a defendant’s release from custody while their case is pending, subject to appearing at all scheduled court proceedings.',
  },
  {
    question: 'How long does the release process take?',
    answer:
      `Once paperwork is complete and the bond is posted, ${BUSINESS.releaseTimelineNote}`,
  },
  {
    question: 'Is the 10% premium refundable?',
    answer:
      'No. In Missouri, the standard bail bond premium (typically 10% of the bail amount) is the fee for the bondsman’s service and financial risk. It is generally non-refundable once the bond is posted and the defendant is released, regardless of the outcome of the case.',
  },
  {
    question: 'What information do I need when I call you?',
    answer:
      "To help you quickly, please have the defendant's full legal name, date of birth, the jail they are being held in, and the specific charges or the bail amount if you already know it.",
  },
  {
    question: 'What happens if the defendant misses court?',
    answer:
      'If a court date is missed, the bond can be forfeited and a bench warrant may be issued. Contact us immediately so we can discuss next steps with you. For legal advice or court representation, consult a licensed Missouri attorney.',
  },
  {
    question: 'What types of collateral do I need?',
    answer:
      "While many smaller bonds only require a co-signer's signature, larger bonds may require collateral such as vehicle titles, property deeds, or other items of value. Requirements are assessed on a case-by-case basis.",
  },
];
