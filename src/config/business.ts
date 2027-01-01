/**
 * Centralized Business Entity Configuration — Jody Story Bail Bonds LLC
 *
 * IMPORTANT: Unverified or conflicting facts are explicitly marked as
 * `UNCONFIRMED` below so they are NOT asserted as verified Schema.org claims
 * without owner confirmation or authoritative public documentation.
 */

export const BUSINESS = {
  legalName: 'Jody Story Bail Bonds LLC',
  shortName: 'Jody Story Bail Bonds',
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
  primaryCountiesCount: 11,

  // Confirmed locality only; street address requires owner confirmation
  // because two conflicting addresses appeared in the codebase:
  //   - "102 North Mine St, Potosi, MO 63664" (also listed as Washington County Courthouse in cityContent.ts)
  //   - "100 N Breton St, Potosi, MO 63664" (previously in seoData.ts and llms.txt)
  location: {
    locality: 'Potosi',
    region: 'MO',
    country: 'US',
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

  // Observed in src/components/LegalModals.tsx:42 — pending independent
  // confirmation with Missouri Department of Commerce & Insurance (DCI)
  licensing: {
    status: 'UNCONFIRMED' as const,
    observedAgentLicenseNumber: '115793',
    observedSource: 'src/components/LegalModals.tsx',
  },

  // Observed "Serving 20+ Missouri Counties" copy in Navbar.tsx,
  // BailDispatcherOverlay.tsx, and README.md while route registry has 11 counties.
  coverageClaim: {
    status: 'NEEDS_CONFIRMATION' as const,
    routeRegistryCountyCount: 11,
    observedUiClaim: 'Serving 20+ Missouri Counties',
  },

  schemaIds: {
    organization: 'https://www.jstorybailbonds.com/#organization',
    website: 'https://www.jstorybailbonds.com/#website',
    legalService: 'https://www.jstorybailbonds.com/#legalservice',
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
      'A bail bond is a financial guarantee provided by a bondsman to the court that a defendant will appear for all scheduled court proceedings. It allows the defendant to be released from custody while their case is pending, rather than staying in jail.',
  },
  {
    question: 'How long does the release process take?',
    answer:
      "Usually, once the paperwork is complete and the bond is posted, the release process can take between 2 to 6 hours. This depends entirely on the jail facility's current staff levels and processing speed.",
  },
  {
    question: 'Is the 10% premium refundable?',
    answer:
      "No. The 10% fee is the payment for the bondsman's service and for taking the financial risk of the full bail amount. This fee is non-refundable, regardless of whether the charges are dropped or the case is dismissed.",
  },
  {
    question: 'What information do I need when I call you?',
    answer:
      "To help you quickly, please have the defendant's full legal name, date of birth, the jail they are being held in, and the specific charges or the bail amount if you already know it.",
  },
  {
    question: 'What happens if the defendant misses court?',
    answer:
      "If a court date is missed, the bond can be forfeited and a warrant is issued. In this situation, you should contact us immediately. We can often work with you and the court to 're-instate' the bond and resolve the warrant without going back to jail.",
  },
  {
    question: 'What types of collateral do I need?',
    answer:
      "While many smaller bonds only require a co-signer's signature, larger bonds may require collateral such as car titles, property deeds, or other items of value. We assess this on a case-by-case basis.",
  },
];
