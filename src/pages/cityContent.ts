export interface CityExtendedContent {
  overview: string;
  policeInfo: string;
  courtInfo: string;
  localBondProcess: string;
  faqs: { question: string; answer: string }[];
}

const RATE_FAQ_SHORT =
  'A 10% rate is commonly used in Missouri commercial bail bond practice, though Missouri statute does not mandate a fixed 10% commercial fee or legal maximum. Under RSMo § 324.2166, bonds of $1,000 or less may carry a $50 minimum premium with no added service or investigation fees. A commercial bond premium (generally non-refundable) differs from a court-administered 10% cash deposit bond under Rule 33 / RSMo § 544.455. Payment plan options are reviewed case by case and are not guaranteed.';

const RELEASE_FAQ_GENERIC =
  'Release times vary by detention facility staffing, booking volume, shift changes, and court processing—often taking several hours after the bond is posted—and cannot be guaranteed.';

export const cityContentMap: Record<string, CityExtendedContent> = {
  potosi: {
    overview: `Potosi is the county seat of Washington County, Missouri, and serves as the home base for Jody Story Bail Bonds LLC (a service-area bail bond agency). Positioned at the intersection of Missouri Route 21, Missouri Route 8, and Route 185, Potosi sees regular local police and county sheriff activity. When an arrest occurs in Potosi or surrounding Washington County communities, call (573) 854-9264 any time, day or night.

We help families review bail bond paperwork, understand co-signer responsibilities, and coordinate bond submission with the Washington County Jail intake desk.`,
    policeInfo: `Individuals arrested by the Potosi Police Department (121 E High St, Potosi, MO 63664) are typically transferred to the Washington County Jail at 116 W High St, Potosi, MO 63664 (Jail phone: (573) 438-5478; fax: (573) 438-8461).

The jail operates 24/7 under Washington County Sheriff's Department supervision. Booking involves identity verification, mugshots, fingerprinting, and warrant checks before bail eligibility is confirmed.`,
    courtInfo: `State court appearances for offenses originating in Potosi are held at the Washington County Courthouse (102 N Missouri St, Potosi, MO 63664) under the 24th Judicial Circuit Court of Missouri. Potosi Municipal Court handles local traffic and ordinance violations.

Defendants and co-signers can check publicly listed hearing dates on Missouri Case.net (https://www.courts.mo.gov/). Jody Story Bail Bonds LLC is not a law firm and cannot provide legal advice.`,
    localBondProcess: `Posting a bail bond in Potosi, MO with Jody Story Bail Bonds LLC:

1. Call (573) 854-9264 following an arrest in Potosi.
2. We check booking status and bail amount with the Washington County Jail desk.
3. We confirm the written commercial fee, collateral requirements (if any), and whether a case-by-case payment plan applies before you sign.
4. Once paperwork is complete, bond documents are submitted at 116 W High St. Release timing depends on facility staffing and processing.`,
    faqs: [
      {
        question: 'Who provides 24-hour bail bond services in Potosi, Missouri?',
        answer: 'Jody Story Bail Bonds LLC provides 24/7 bail bond assistance in Potosi and throughout Washington County as a service-area agency based in Potosi. Call or text (573) 854-9264 anytime.'
      },
      {
        question: 'Where is someone held if arrested in Potosi, MO?',
        answer: 'Individuals arrested in Potosi are typically held at the Washington County Jail, 116 W High St, Potosi, MO 63664 (phone: (573) 438-5478).'
      },
      {
        question: 'How long does the bail release process take in Potosi?',
        answer: RELEASE_FAQ_GENERIC
      },
      {
        question: 'How much does a bail bond cost in Potosi, Missouri?',
        answer: RATE_FAQ_SHORT
      },
      {
        question: 'What courts handle Potosi cases?',
        answer: 'State cases are handled at the Washington County Courthouse (24th Judicial Circuit), 102 N Missouri St, Potosi, MO 63664. Local ordinance citations are heard in Potosi Municipal Court.'
      }
    ]
  },

  farmington: {
    overview: `Farmington is the largest city and county seat of St. Francois County, Missouri, situated along U.S. Route 67 and Missouri Route 32. As a regional commercial and judicial hub, Farmington sees activity from the Farmington Police Department, St. Francois County Sheriff's Department, and Missouri State Highway Patrol.

Jody Story Bail Bonds LLC provides 24/7 bail bond assistance for Farmington arrests. Whether an arrest occurs along Karsch Boulevard, Doubet Road, or downtown Farmington, call (573) 854-9264 to verify bail terms and review paperwork options.`,
    policeInfo: `Arrestees detained by the Farmington Police Department (310 Ste. Genevieve Ave, Farmington, MO 63640) are transferred to the St. Francois County Detention Center at 1550 Doubet Rd, Farmington, MO 63640 (Jail phone: (573) 756-3252).

Booking at the Doubet Road facility includes fingerprinting, warrant and background checks, and mugshot recording. Bail bond paperwork is submitted following confirmation of the court-set bond amount.`,
    courtInfo: `State court proceedings for Farmington arrests occur at the St. Francois County Courthouse (1 N Washington St, Farmington, MO 63640) under the 24th Judicial Circuit Court of Missouri. Local city ordinance matters are heard at Farmington Municipal Court.

Defendants and co-signers should track court dates directly through Missouri Case.net (https://www.courts.mo.gov/).`,
    localBondProcess: `Four-step bail bond process for Farmington arrests:

1. Call Jody Story Bail Bonds LLC 24/7 at (573) 854-9264.
2. We check inmate status and bond terms with the St. Francois County Detention Center.
3. We confirm the written fee, any collateral requirements, and whether a payment plan is available for qualifying co-signers.
4. Once executed, bond paperwork is submitted to the Doubet Road facility. Release timing varies by staffing, booking volume, and court processing.`,
    faqs: [
      {
        question: 'Who provides 24-hour bail bond services in Farmington, Missouri?',
        answer: 'Jody Story Bail Bonds LLC offers 24/7 bail bond assistance for arrests in Farmington and all of St. Francois County. Call or text (573) 854-9264 anytime, day or night.'
      },
      {
        question: 'Where is the jail located in Farmington, MO?',
        answer: 'Individuals arrested in Farmington are held at the St. Francois County Detention Center, 1550 Doubet Rd, Farmington, MO 63640 (phone: (573) 756-3252).'
      },
      {
        question: 'How long does inmate release take in Farmington?',
        answer: `At the St. Francois County Detention Center, ${RELEASE_FAQ_GENERIC.charAt(0).toLowerCase()}${RELEASE_FAQ_GENERIC.slice(1)}`
      },
      {
        question: 'How much does a bail bond cost in Farmington, and are payment plans offered?',
        answer: RATE_FAQ_SHORT
      },
      {
        question: 'What court handles Farmington misdemeanor and felony cases?',
        answer: 'State cases are heard at the 24th Judicial Circuit Court at the St. Francois County Courthouse, 1 N Washington St, Farmington, MO 63640.'
      }
    ]
  },

  'park-hills': {
    overview: `Park Hills is a major city in St. Francois County, Missouri, formed by the merger of Flat River, Elvins, Esther, and Rivermines along U.S. Route 67 and Missouri Route 8. Law enforcement services are provided by the Park Hills Police Department and the St. Francois County Sheriff's Department.

When an arrest happens in Park Hills, Jody Story Bail Bonds LLC provides 24/7 bail bond assistance and coordinates paperwork for transfers to the St. Francois County Detention Center in nearby Farmington.`,
    policeInfo: `The Park Hills Police Department is located at 12 Municipal Dr, Park Hills, MO 63601 (Non-Emergency: (573) 431-3122). Following initial booking, detainees requiring county detention are transported to the St. Francois County Detention Center at 1550 Doubet Rd, Farmington, MO 63640 (phone: (573) 756-3252).`,
    courtInfo: `Municipal ordinance violations are handled through Park Hills Municipal Court, while state misdemeanor and felony charges proceed to the 24th Judicial Circuit Court in Farmington.

Defendants and co-signers should verify upcoming appearances publicly on Missouri Case.net (https://www.courts.mo.gov/).`,
    localBondProcess: `Posting a bail bond for a Park Hills, MO arrest:

1. Call (573) 854-9264 anytime, 24/7.
2. We verify booking status and bail amount with Park Hills PD or the St. Francois County Detention Center.
3. We confirm exact written commercial fee terms and any case-by-case payment plan options prior to signing.
4. Bond paperwork is submitted to the appropriate facility; release timing depends on jail processing.`,
    faqs: [
      {
        question: 'Who handles 24-hour bail bonds in Park Hills, Missouri?',
        answer: 'Jody Story Bail Bonds LLC provides 24/7 bail bond assistance in Park Hills and across St. Francois County. Call or text (573) 854-9264.'
      },
      {
        question: 'Where are people arrested in Park Hills taken?',
        answer: 'Arrestees are processed through the Park Hills Police Department (12 Municipal Dr, Park Hills, MO 63601; (573) 431-3122) and typically held at the St. Francois County Detention Center (1550 Doubet Rd, Farmington, MO 63640; (573) 756-3252).'
      },
      {
        question: 'How much is a bail bond in Park Hills, and are payment plans available?',
        answer: RATE_FAQ_SHORT
      },
      {
        question: 'How long does jail release take after a Park Hills arrest?',
        answer: RELEASE_FAQ_GENERIC
      }
    ]
  },

  'bonne-terre': {
    overview: `Bonne Terre is a historic city in northern St. Francois County, Missouri, located along U.S. Highway 67 and Missouri Route 47. Whether an arrest occurs through the Bonne Terre Police Department, county deputies, or highway patrol, Jody Story Bail Bonds LLC offers 24/7 bail bond assistance by phone at (573) 854-9264.

We guide co-signers clearly through paperwork, written fee terms, and detention center submission procedures.`,
    policeInfo: `Individuals arrested by the Bonne Terre Police Department are processed locally and typically transferred to the St. Francois County Detention Center at 1550 Doubet Rd, Farmington, MO 63640 (phone: (573) 756-3252).`,
    courtInfo: `Local municipal ordinance charges are heard at the Bonne Terre Municipal Court, located at 118 North Allen Street, Bonne Terre, MO 63628 (phone: (573) 358-2254). State misdemeanor and felony charges proceed to the 24th Judicial Circuit Court in Farmington.

Public court dockets can be checked online through Missouri Case.net (https://www.courts.mo.gov/).`,
    localBondProcess: `How to post bail for a Bonne Terre arrest:

1. Call (573) 854-9264 for 24/7 bail bond assistance.
2. We confirm inmate location and bail terms at the St. Francois County Detention Center or local facility.
3. We review written commercial pricing and any qualifying case-by-case payment plan terms before signing.
4. Once completed, bond paperwork is submitted to the holding facility; release timing depends on jail staffing and processing.`,
    faqs: [
      {
        question: 'Where is someone held after an arrest in Bonne Terre, MO?',
        answer: 'Individuals arrested in Bonne Terre are typically booked and transferred to the St. Francois County Detention Center at 1550 Doubet Rd, Farmington, MO 63640 (phone: (573) 756-3252).'
      },
      {
        question: 'Where is the Bonne Terre Municipal Court located?',
        answer: 'Bonne Terre Municipal Court is located at 118 North Allen Street, Bonne Terre, MO 63628 (phone: (573) 358-2254). State charges are heard in the 24th Judicial Circuit Court in Farmington.'
      },
      {
        question: 'What is the cost of a bail bond in Bonne Terre?',
        answer: RATE_FAQ_SHORT
      },
      {
        question: 'Who do I call for 24/7 bail bonds in Bonne Terre?',
        answer: 'Call or text Jody Story Bail Bonds LLC 24/7 at (573) 854-9264.'
      }
    ]
  },

  'ste-genevieve-city': {
    overview: `Ste. Genevieve is Missouri's oldest European settlement and the county seat of Ste. Genevieve County, located near Interstate 55 and Missouri Route 32. Jody Story Bail Bonds LLC provides 24/7 bail bond assistance for arrests handled by local police, sheriff's deputies, or state troopers.`,
    policeInfo: `Arrestees in Ste. Genevieve are processed and held at the Ste. Genevieve County Detention Center, 119 N 3rd St, Ste. Genevieve, MO 63670 (phone: (573) 883-5820). Booking includes fingerprinting, warrant checks, and confirmation of bail eligibility.`,
    courtInfo: `State court cases are heard at the Ste. Genevieve County Courthouse (55 S Third St, Ste. Genevieve, MO 63670) under the 24th Judicial Circuit Court. Municipal violations are handled by Ste. Genevieve Municipal Court. Check public case schedules at Missouri Case.net (https://www.courts.mo.gov/).`,
    localBondProcess: `Bail bond process in Ste. Genevieve:

1. Call Jody Story Bail Bonds LLC at (573) 854-9264.
2. We confirm bail terms with the Ste. Genevieve County Detention Center.
3. We review the written bond agreement, commercial fee, and any case-by-case payment plan terms before signing.
4. Once complete, paperwork is submitted to the detention center. Release timing varies by facility staffing and processing.`,
    faqs: [
      {
        question: 'Where is the jail in Ste. Genevieve, MO?',
        answer: 'The Ste. Genevieve County Detention Center is located at 119 N 3rd St, Ste. Genevieve, MO 63670 (phone: (573) 883-5820).'
      },
      {
        question: 'How much does a bail bond cost in Ste. Genevieve?',
        answer: RATE_FAQ_SHORT
      },
      {
        question: 'Do you offer 24-hour bail bonds in Ste. Genevieve?',
        answer: 'Yes, call or text (573) 854-9264 anytime, 24/7, including weekends and holidays.'
      }
    ]
  },

  fredericktown: {
    overview: `Fredericktown is the county seat of Madison County, Missouri, situated at the junction of U.S. Route 67 and Missouri Route 72. Jody Story Bail Bonds LLC provides 24/7 bail bond assistance for Fredericktown and Madison County arrests.`,
    policeInfo: `Individuals arrested in Fredericktown are booked into the Madison County Jail, 124 S Market St, Fredericktown, MO 63645 (phone: (573) 783-2288).`,
    courtInfo: `State court proceedings take place at the Madison County Courthouse (1 N Main St, Fredericktown, MO 63645) in the 24th Judicial Circuit Court. Verify public court dockets on Missouri Case.net (https://www.courts.mo.gov/).`,
    localBondProcess: `Posting bail in Fredericktown:

1. Call (573) 854-9264 anytime 24/7.
2. We verify booking details and bail amount with the Madison County Jail.
3. We confirm the written commercial fee and any qualifying payment plan terms prior to signing.
4. Paperwork is submitted to the facility; release timing depends on jail staffing and processing.`,
    faqs: [
      {
        question: 'Where is the Madison County Jail in Fredericktown?',
        answer: 'The Madison County Jail is located at 124 S Market St, Fredericktown, MO 63645 (phone: (573) 783-2288).'
      },
      {
        question: 'How long does jail release take in Fredericktown?',
        answer: RELEASE_FAQ_GENERIC
      },
      {
        question: 'How much does a bail bond cost in Fredericktown?',
        answer: RATE_FAQ_SHORT
      }
    ]
  },

  union: {
    overview: `Union is the county seat of Franklin County, Missouri, located along U.S. Route 50 and Missouri Route 47 in the 20th Judicial Circuit. Jody Story Bail Bonds LLC provides 24/7 bail bond assistance for arrests held at the Franklin County Adult Detention Center.`,
    policeInfo: `Arrestees in Union are taken to the Franklin County Adult Detention Center, 1 Bruns Ln, Union, MO 63084 (phone: (636) 583-2560).`,
    courtInfo: `State court cases are held at the Franklin County Judicial Center (401 E Main St, Union, MO 63084) under the 20th Judicial Circuit Court. Check public case schedules at Missouri Case.net (https://www.courts.mo.gov/).`,
    localBondProcess: `Union bail bond steps:

1. Call Jody Story Bail Bonds LLC at (573) 854-9264.
2. We verify booking and bond terms at the Franklin County Adult Detention Center.
3. We confirm the written fee, collateral requirements (if any), and any case-by-case payment plan terms prior to signing.
4. Completed paperwork is submitted to the jail; release timing depends on facility staffing and intake volume.`,
    faqs: [
      {
        question: 'Where is the Franklin County Jail in Union, MO?',
        answer: 'The Franklin County Adult Detention Center is located at 1 Bruns Ln, Union, MO 63084 (phone: (636) 583-2560).'
      },
      {
        question: 'How much does a bail bond cost in Union, MO?',
        answer: RATE_FAQ_SHORT
      },
      {
        question: 'How long does jail release take in Union, MO?',
        answer: RELEASE_FAQ_GENERIC
      }
    ]
  },

  'washington-city': {
    overview: `Washington is the largest city in Franklin County, Missouri, located along the Missouri River and Missouri Route 100. Jody Story Bail Bonds LLC provides 24/7 bail bond assistance for arrests involving the Washington Police Department and Franklin County detention.`,
    policeInfo: `Arrestees detained by Washington PD (301 Jefferson St, Washington, MO 63090) are processed and typically transferred to the Franklin County Adult Detention Center at 1 Bruns Ln, Union, MO 63084 (phone: (636) 583-2560).`,
    courtInfo: `Washington Municipal Court handles local city violations, while state charges proceed to the 20th Judicial Circuit Court in Union. Check public court dates on Missouri Case.net (https://www.courts.mo.gov/).`,
    localBondProcess: `Bail process for Washington, MO arrests:

1. Call (573) 854-9264 anytime 24/7.
2. We confirm charges and bail settings with the holding facility.
3. We confirm written commercial pricing and any case-by-case payment plan terms prior to signing.
4. Completed bond paperwork is submitted to the Union facility; release timing varies by jail processing.`,
    faqs: [
      {
        question: 'Where are people arrested in Washington, MO taken?',
        answer: 'They are typically processed by Washington PD and held at the Franklin County Adult Detention Center, 1 Bruns Ln, Union, MO 63084 (phone: (636) 583-2560).'
      },
      {
        question: 'How much does a bail bond cost in Washington, MO?',
        answer: RATE_FAQ_SHORT
      }
    ]
  },

  ironton: {
    overview: `Ironton is the county seat of Iron County, Missouri, located in the Arcadia Valley along Missouri Route 21 and Missouri Route 72. Jody Story Bail Bonds LLC provides 24/7 bail bond assistance for arrests held at the Iron County Jail.`,
    policeInfo: `Individuals detained by county or local law enforcement are held at the Iron County Sheriff's Office & Jail, located at 220 South Shepherd St, Ironton, MO 63650 (Jail/Detention: (573) 546-7321; Sheriff Admin: (573) 546-7051; Non-Emergency Dispatch: (573) 546-4000).`,
    courtInfo: `State cases are heard at the Iron County Courthouse (250 S Main St, Ironton, MO 63650) in the 42nd Judicial Circuit Court. Check public case schedules at Missouri Case.net (https://www.courts.mo.gov/).`,
    localBondProcess: `Call (573) 854-9264 anytime 24/7 to begin bail bond paperwork for the Iron County Jail at 220 South Shepherd St. Release timing depends on facility staffing and court processing.`,
    faqs: [
      {
        question: 'Where is the Iron County Jail located in Ironton, MO?',
        answer: "The Iron County Sheriff's Office & Jail is located at 220 South Shepherd St, Ironton, MO 63650. Jail/Detention: (573) 546-7321; Sheriff Admin: (573) 546-7051; Non-Emergency Dispatch: (573) 546-4000."
      },
      {
        question: 'Who provides 24-hour bail bonds in Ironton, Missouri?',
        answer: 'Jody Story Bail Bonds LLC provides 24/7 bail bond assistance in Ironton and across Iron County. Call or text (573) 854-9264.'
      },
      {
        question: 'How much does a bail bond cost in Ironton, MO?',
        answer: RATE_FAQ_SHORT
      }
    ]
  },

  salem: {
    overview: `Salem is the county seat of Dent County, Missouri, located along Missouri Route 19 and Route 32. Jody Story Bail Bonds LLC offers 24/7 bail bond assistance throughout Salem and Dent County.`,
    policeInfo: `Arrestees are held at the Dent County Jail, 112 E 5th St, Salem, MO 65560 (phone: (573) 729-3241).`,
    courtInfo: `State hearings are held at the Dent County Courthouse in Salem under the 42nd Judicial Circuit Court. Verify public dockets on Missouri Case.net (https://www.courts.mo.gov/).`,
    localBondProcess: `Call (573) 854-9264 anytime 24/7 to review bail bond options and submit paperwork for the Dent County Jail in Salem. Release timing depends on jail processing.`,
    faqs: [
      {
        question: 'Where is the Dent County Jail in Salem?',
        answer: 'The Dent County Jail is located at 112 E 5th St, Salem, MO 65560 (phone: (573) 729-3241).'
      },
      {
        question: 'How much does a bail bond cost in Salem, MO?',
        answer: RATE_FAQ_SHORT
      }
    ]
  },

  greenville: {
    overview: `Greenville is the county seat of Wayne County, Missouri, located near Wappapello Lake on U.S. Route 67. Jody Story Bail Bonds LLC provides 24/7 bail bond assistance in Greenville and Wayne County.`,
    policeInfo: `Inmates are held at the Wayne County Sheriff's Office & Jail, 125 Maple St, Greenville, MO 63944 (phone: (573) 224-3219).`,
    courtInfo: `State court proceedings are held at the Wayne County Courthouse in Greenville (42nd Judicial Circuit). Check public dockets on Missouri Case.net (https://www.courts.mo.gov/).`,
    localBondProcess: `Call (573) 854-9264 anytime 24/7 for bail bond assistance in Greenville, MO. Release timing varies by detention facility staffing and processing.`,
    faqs: [
      {
        question: 'Where is the Wayne County Jail located?',
        answer: "The Wayne County Sheriff's Office & Jail is located at 125 Maple St, Greenville, MO 63944 (phone: (573) 224-3219)."
      },
      {
        question: 'How much does a bail bond cost in Greenville, MO?',
        answer: RATE_FAQ_SHORT
      }
    ]
  },

  ellington: {
    overview: `Ellington is a key community in Reynolds County, Missouri, situated along Missouri Route 21 and Route 106. Jody Story Bail Bonds LLC provides 24/7 bail bond assistance for Ellington and Centerville arrests.`,
    policeInfo: `Detainees are held at the Reynolds County Sheriff's Office & Jail, 2319 Green St, Centerville, MO 63633 (phone: (573) 648-2491).`,
    courtInfo: `State court proceedings occur at the Reynolds County Courthouse in Centerville (42nd Judicial Circuit). Verify public dockets on Missouri Case.net (https://www.courts.mo.gov/).`,
    localBondProcess: `Call (573) 854-9264 anytime 24/7 for bail bond assistance in Reynolds County. Release timing varies by facility staffing and processing.`,
    faqs: [
      {
        question: 'Where are Ellington arrestees held?',
        answer: "They are typically held at the Reynolds County Sheriff's Office & Jail at 2319 Green St, Centerville, MO 63633 (phone: (573) 648-2491)."
      },
      {
        question: 'How much does a bail bond cost in Ellington, MO?',
        answer: RATE_FAQ_SHORT
      }
    ]
  },

  bloomfield: {
    overview: `Bloomfield is the county seat of Stoddard County, Missouri, located along Missouri Route 25. Jody Story Bail Bonds LLC offers 24/7 bail bond assistance for the Stoddard County Jail in Bloomfield.`,
    policeInfo: `Inmates are booked and held at the Stoddard County Jail, 207 S Sisson St, Bloomfield, MO 63825 (phone: (573) 568-4654).`,
    courtInfo: `Hearings occur at the Stoddard County Justice Center (303 S Sisson St, Bloomfield, MO 63825) in the 35th Judicial Circuit Court. Verify public dockets on Missouri Case.net (https://www.courts.mo.gov/).`,
    localBondProcess: `Call (573) 854-9264 anytime 24/7 for bail bond assistance for the Bloomfield jail. Release timing depends on facility staffing and processing.`,
    faqs: [
      {
        question: 'Where is the Stoddard County Jail located?',
        answer: 'The Stoddard County Jail is located at 207 S Sisson St, Bloomfield, MO 63825 (phone: (573) 568-4654).'
      },
      {
        question: 'How much does a bail bond cost in Bloomfield, MO?',
        answer: RATE_FAQ_SHORT
      }
    ]
  },

  dexter: {
    overview: `Dexter is the largest city in Stoddard County, Missouri, located along U.S. Highway 60 and Missouri Route 25. Jody Story Bail Bonds LLC provides 24/7 bail bond assistance for Dexter arrests.`,
    policeInfo: `Arrestees from Dexter PD (305 Cooper St, Dexter, MO 63841) are typically transported to the Stoddard County Jail at 207 S Sisson St, Bloomfield, MO 63825 (phone: (573) 568-4654).`,
    courtInfo: `Dexter Municipal Court handles city ordinance charges; state charges go to the 35th Judicial Circuit Court in Bloomfield. Verify dockets on Missouri Case.net (https://www.courts.mo.gov/).`,
    localBondProcess: `Call (573) 854-9264 anytime 24/7 for bail bond assistance in Dexter, MO. Release timing varies by facility staffing and processing.`,
    faqs: [
      {
        question: 'Where are people arrested in Dexter held?',
        answer: 'They are typically transferred to the Stoddard County Jail at 207 S Sisson St, Bloomfield, MO 63825 (phone: (573) 568-4654).'
      },
      {
        question: 'How much does a bail bond cost in Dexter, MO?',
        answer: RATE_FAQ_SHORT
      }
    ]
  },

  kennett: {
    overview: `Kennett is the county seat of Dunklin County, Missouri, in the Bootheel region along U.S. Route 412. Jody Story Bail Bonds LLC provides 24/7 bail bond assistance for arrests held in Kennett.`,
    policeInfo: `Inmates are held at the Dunklin County Justice Center, 1175 County Road 521, Kennett, MO 63857 (phone: (573) 888-4010).`,
    courtInfo: `Cases are heard at the Dunklin County Courthouse (100 Diver St, Kennett, MO 63857) in the 35th Judicial Circuit Court. Check public dockets on Missouri Case.net (https://www.courts.mo.gov/).`,
    localBondProcess: `Call (573) 854-9264 anytime 24/7 to begin bail bond paperwork for the Dunklin County Justice Center in Kennett. Release timing depends on facility staffing and processing.`,
    faqs: [
      {
        question: 'Where is the Dunklin County Justice Center in Kennett?',
        answer: 'The Dunklin County Justice Center is located at 1175 County Road 521, Kennett, MO 63857 (phone: (573) 888-4010).'
      },
      {
        question: 'How much does a bail bond cost in Kennett, MO?',
        answer: RATE_FAQ_SHORT
      }
    ]
  },

  malden: {
    overview: `Malden is a major community in northern Dunklin County, Missouri, along Missouri Route 25. Jody Story Bail Bonds LLC offers 24/7 bail bond assistance for Malden arrests.`,
    policeInfo: `Arrestees from Malden PD (201 S Madison St, Malden, MO 63863) are typically held at the Dunklin County Justice Center, 1175 County Road 521, Kennett, MO 63857 (phone: (573) 888-4010).`,
    courtInfo: `Malden Municipal Court hears city violations; state charges proceed to the 35th Judicial Circuit Court in Kennett. Check public dockets on Missouri Case.net (https://www.courts.mo.gov/).`,
    localBondProcess: `Call (573) 854-9264 anytime 24/7 for bail bond assistance for Malden arrests. Release timing varies by facility staffing and processing.`,
    faqs: [
      {
        question: 'Where are Malden arrestees taken?',
        answer: 'They are typically processed and held at the Dunklin County Justice Center, 1175 County Road 521, Kennett, MO 63857 (phone: (573) 888-4010).'
      },
      {
        question: 'How much does a bail bond cost in Malden, MO?',
        answer: RATE_FAQ_SHORT
      }
    ]
  }
};
