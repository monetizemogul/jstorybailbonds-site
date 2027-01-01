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

  // Distinguished clearly from legal mandates based on Missouri Revised Statutes
  // RSMo § 324.2166 (recodified from § 374.775) & Supreme Court Rule 33 / § 544.455:
  // Missouri statute does NOT mandate a 10% commercial bail bond premium or legal max.
  pricingPolicy: {
    typicalRateNote:
      'A 10% rate is commonly used in Missouri commercial bail bond practice, though Missouri statute does not mandate a fixed 10% commercial premium or maximum cap. Actual fees, payment plans, and any collateral requirements are agreed in writing before signing.',
    smallBondStatuteNote:
      'Under Missouri law (RSMo § 324.2166, formerly § 374.775), for bonds of $1,000 or less a licensed bail bond agent may charge a $50 minimum premium and may not charge additional fees for investigations or services connected with executing the bond.',
    depositBondDistinction:
      'A commercial bail bond premium (a generally non-refundable fee paid to a bail bond agent) is different from a court-administered 10% cash deposit bond (RSMo § 544.455 / Rule 33), where cash paid directly to the court may be returned minus court costs if the defendant appears.',
    paymentPlanNote:
      'Payment plan options and down-payment terms may be available for qualifying co-signers on a case-by-case basis and are not guaranteed; interest terms and balances are disclosed in writing prior to signing.',
  },

  authoritativeLinks: [
    { name: 'Missouri Courts & Case.net', url: 'https://www.courts.mo.gov/' },
    { name: 'Missouri Department of Commerce and Insurance (DCI)', url: 'https://insurance.mo.gov/' },
    { name: 'Missouri Revised Statutes (Revisor of Statutes)', url: 'https://revisor.mo.gov/main/Home.aspx' },
    { name: 'RSMo § 324.2166 (Bonds of $1,000 or Less)', url: 'https://revisor.mo.gov/main/OneSection.aspx?section=324.2166' },
  ],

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
 * Structured with concise direct answers followed by supporting context (AEO).
 */
export const HOME_FAQS: FaqItem[] = [
  {
    question: 'How do Missouri bail bonds work?',
    answer:
      'A bail bond is a financial surety commitment posted to the court so a defendant can be released from jail while their case is pending, subject to attending all scheduled court dates and following court conditions. A co-signer signs a written indemnity agreement with the bail bond agency, which then submits the required bond paperwork to the detention facility.',
  },
  {
    question: 'How much does a bail bond cost in Missouri?',
    answer:
      'A 10% rate is commonly used in Missouri commercial bail bond practice, though Missouri statute does not mandate a fixed 10% commercial fee or maximum cap. Under RSMo § 324.2166, bonds of $1,000 or less may carry a $50 minimum premium with no added service or investigation fees. A commercial bond premium (generally non-refundable) is separate from a court-administered 10% cash deposit bond under Rule 33 / RSMo § 544.455.',
  },
  {
    question: 'What information does a bail bondsman need when I call?',
    answer:
      "Have the defendant's full legal name, date of birth, the county or jail facility holding them, and the charge or bail amount if known. If you do not have the exact bail amount yet, we can help you confirm booking status directly with the jail.",
  },
  {
    question: 'Are payment plans available for bail bonds?',
    answer:
      'Payment plan options may be available for qualifying co-signers on a case-by-case basis, though approval and financing terms are not guaranteed. Any down payment, installment schedule, collateral requirement, and fee is explained in writing before you sign.',
  },
  {
    question: 'How can I contact a bail bond agent after business hours?',
    answer:
      'Call or text Jody Story Bail Bonds LLC 24 hours a day, 7 days a week—including nights, weekends, and holidays—at (573) 854-9264. You can also send non-urgent inquiries to jodystory95@yahoo.com.',
  },
  {
    question: 'How long does the jail release process take?',
    answer:
      `Release times vary by detention facility staffing, booking volume, shift changes, and court processing—often taking several hours after the bond is posted—and cannot be guaranteed.`,
  },
  {
    question: 'What happens after someone is released on bail?',
    answer:
      'The defendant must attend every scheduled court appearance, follow all court-ordered release conditions (such as staying law-abiding and avoiding contact with protected witnesses or victims), and keep contact information current with the co-signer. Missing a court date can result in a bench warrant and bond forfeiture. For legal advice or defense strategy, consult a licensed Missouri attorney.',
  },
  {
    question: 'What types of collateral might be required?',
    answer:
      "Smaller bonds may only require a qualified co-signer's signature, while larger bonds may require collateral such as vehicle titles, property deeds, or cash security. Collateral requirements are evaluated case by case before you commit.",
  },
];
