const RATE_EXPLANATION =
  'A 10% rate is commonly used in Missouri commercial bail bond practice, though Missouri statute does not mandate a fixed 10% commercial premium or maximum cap. Under RSMo § 324.2166 (formerly § 374.775), for bonds of $1,000 or less a licensed bail bond agent may charge a $50 minimum premium and may not charge additional fees for investigations or services connected with executing the bond. A commercial bail bond premium (generally non-refundable) is separate from a court-administered 10% cash deposit bond (RSMo § 544.455 / Rule 33), where cash paid directly to the court may be returned minus court costs if the defendant appears. Payment plan options are reviewed case by case and are not guaranteed.';

const RELEASE_TIMING_NOTE =
  'Release times vary by detention facility staffing, booking volume, shift changes, and court processing—often taking several hours after the bond is posted—and cannot be guaranteed.';

export const tier1Data: Record<
  string,
  {
    overview: string;
    jailInfo: string;
    courtInfo: string;
    localBondProcess: string;
    faqs: { question: string; answer: string }[];
  }
> = {
  washington: {
    overview: `Washington County, Missouri, is our home base at Jody Story Bail Bonds LLC. Operating as a service-area bail bond agency based in Potosi, we provide 24/7 bail bond assistance for Potosi, Mineral Point, Caledonia, Irondale, Belgrade, and surrounding Washington County communities.

Dealing with an unexpected arrest is stressful. Call (573) 854-9264 anytime—day, night, weekends, or holidays—to review booking details, bond requirements, and written agreement terms. Jody Story Bail Bonds LLC is a bail bond agency, not a law firm, and does not provide legal advice.`,
    jailInfo: `The Washington County Jail is located at 116 W High St, Potosi, MO 63664 (Jail phone: (573) 438-5478; fax: (573) 438-8461). Operated by the Washington County Sheriff's Department, it processes county, municipal, and highway patrol arrests. Intake typically includes fingerprinting, mugshots, and warrant checks.

Once a judge sets a bail amount or bond schedule applies, we prepare the required bail bond documents for submission at the High Street facility. ${RELEASE_TIMING_NOTE}`,
    courtInfo: `State court cases in Washington County are heard by the 24th Judicial Circuit Court at the Washington County Courthouse (102 N Missouri St, Potosi, MO 63664). Municipal courts handle local traffic and ordinance matters in communities such as Potosi.

Defendants and co-signers should monitor hearing dates publicly through Missouri Case.net (https://www.courts.mo.gov/). Missing a scheduled court date can result in a bench warrant and bond forfeiture proceedings. For legal defense or advice, consult a licensed Missouri attorney.`,
    localBondProcess: `When someone is booked into the Washington County Jail, they remain held until bail is set and posted or a court orders release.

1. Call (573) 854-9264 with the defendant's full name, date of birth, and charges if known.
2. We check booking status and bail amount with the Washington County Jail.
3. We review the written bond agreement, commercial fee, any collateral requirement, and whether a payment plan is available before you sign. ${RATE_EXPLANATION}
4. Once completed, bond paperwork is submitted to the jail in Potosi. Release timing depends on facility staffing and processing.`,
    faqs: [
      {
        question: 'Who provides 24-hour bail bond services in Washington County, MO?',
        answer: 'Jody Story Bail Bonds LLC provides 24/7 bail bond assistance across Washington County as a service-area agency based in Potosi. Call or text (573) 854-9264.'
      },
      {
        question: 'Where is the Washington County Jail located and what is the phone number?',
        answer: 'The Washington County Jail is located at 116 W High St, Potosi, MO 63664. The jail phone number is (573) 438-5478 (fax: (573) 438-8461).'
      },
      {
        question: 'How much does a bail bond cost in Washington County, MO?',
        answer: RATE_EXPLANATION
      },
      {
        question: 'How long does release take from the Washington County Jail?',
        answer: RELEASE_TIMING_NOTE
      },
      {
        question: 'What happens if the defendant misses a court date at the 24th Judicial Circuit?',
        answer: 'Missing a scheduled court date may trigger a Failure to Appear (FTA) bench warrant and bond forfeiture proceedings. Contact our office right away to discuss bond status and consult a licensed Missouri attorney for legal guidance.'
      }
    ]
  },

  'st-francois': {
    overview: `St. Francois County is one of our primary service areas, covering Farmington, Park Hills, Bonne Terre, Desloge, and Leadington. Whether an arrest occurs through city police, county deputies, or highway patrol along U.S. Route 67, call (573) 854-9264 anytime 24/7 for discreet bail bond assistance.

We explain the written bond agreement, co-signer obligations, and next steps plainly so families understand every cost and condition before signing.`,
    jailInfo: `People arrested in St. Francois County are typically booked into the St. Francois County Detention Center at 1550 Doubet Rd, Farmington, MO 63640 (phone: (573) 756-3252). The facility handles county sheriff intake as well as transfers from Farmington, Park Hills, Bonne Terre, and Desloge police departments.

Booking includes fingerprinting, warrant checks, and mugshot recording. After bail is set, bond paperwork is submitted to the facility following standard jail intake procedures. ${RELEASE_TIMING_NOTE}`,
    courtInfo: `State court cases in St. Francois County are handled by the 24th Judicial Circuit Court at the St. Francois County Courthouse (1 N Washington St, Farmington, MO 63640). Municipal courts operate in cities including Farmington, Park Hills, and Bonne Terre (118 North Allen Street, Bonne Terre, MO 63628; phone: (573) 358-2254).

Check official court schedules online at Missouri Case.net (https://www.courts.mo.gov/). Failing to appear for a scheduled hearing can result in a bench warrant and financial liability under the bond contract.`,
    localBondProcess: `Steps to post a bail bond in St. Francois County:

1. Call (573) 854-9264 (answered 24/7).
2. We confirm charges, booking status, and bail terms with the St. Francois County Detention Center.
3. We review the exact written fee, collateral requirements (if any), and any case-by-case payment plan terms prior to signing. ${RATE_EXPLANATION}
4. Once executed, bond paperwork is submitted to the Doubet Road facility. Release timing depends on facility staffing and intake volume.`,
    faqs: [
      {
        question: 'How do I bail someone out of St. Francois County Jail?',
        answer: 'Call Jody Story Bail Bonds LLC 24/7 at (573) 854-9264 with the person\'s full name and date of birth. We confirm booking details and bail terms with the St. Francois County Detention Center (1550 Doubet Rd, Farmington, MO 63640; (573) 756-3252), review written fee and agreement terms with the co-signer, and submit bond paperwork once complete.'
      },
      {
        question: 'Where do I go to pick up someone released in St. Francois County?',
        answer: 'Releases are processed at the St. Francois County Detention Center, 1550 Doubet Rd, Farmington, MO 63640 (phone: (573) 756-3252).'
      },
      {
        question: 'How much does a bail bond cost in St. Francois County, MO?',
        answer: RATE_EXPLANATION
      },
      {
        question: 'How long does release take from the St. Francois County Detention Center?',
        answer: RELEASE_TIMING_NOTE
      },
      {
        question: 'What is an indemnitor (co-signer) responsible for?',
        answer: 'The indemnitor signs the bail bond contract and takes financial responsibility if the defendant fails to appear in court as required by the court and bond agreement.'
      },
      {
        question: 'Do you serve Park Hills, Bonne Terre, and Desloge municipal cases?',
        answer: 'Yes, call (573) 854-9264 to verify eligibility and bond requirements for municipal and circuit court cases across St. Francois County.'
      }
    ]
  },

  franklin: {
    overview: `Franklin County spans communities including Union, Washington, Pacific, Sullivan, and St. Clair along Interstate 44 and U.S. Route 50. Jody Story Bail Bonds LLC provides 24/7 bail bond assistance by phone for arrests processed in Franklin County.

We provide clear, written commercial pricing disclosures and explain co-signer obligations before any agreement is signed.`,
    jailInfo: `The primary county detention facility is the Franklin County Adult Detention Center, located at 1 Bruns Ln, Union, MO 63084 (phone: (636) 583-2560). It handles county sheriff intake, municipal transfers, and Missouri State Highway Patrol arrests from I-44 and Route 50.

Booking includes medical screening, fingerprinting, and warrant checks. Once bail is confirmed, completed bond paperwork is submitted according to facility procedures. ${RELEASE_TIMING_NOTE}`,
    courtInfo: `State cases in Franklin County are heard by the 20th Judicial Circuit Court at the Franklin County Judicial Center (401 E Main St, Union, MO 63084). Municipal courts also operate in cities such as Union, Washington, Pacific, and Sullivan.

Verify upcoming court appearances directly on Missouri Case.net (https://www.courts.mo.gov/).`,
    localBondProcess: `Bail bond steps for Franklin County:

1. Call (573) 854-9264 anytime 24/7.
2. We verify charges and bail amount with the Franklin County Adult Detention Center.
3. We review the written bond agreement, commercial fee, and any case-by-case payment plan terms before signing. ${RATE_EXPLANATION}
4. Once complete, bond paperwork is submitted to the Union facility. Release timing varies by jail staffing and processing.`,
    faqs: [
      {
        question: 'What is the address and phone number of the Franklin County Detention Center?',
        answer: 'The Franklin County Adult Detention Center is located at 1 Bruns Ln, Union, MO 63084 (phone: (636) 583-2560).'
      },
      {
        question: 'How much does a bail bond cost in Franklin County, MO?',
        answer: RATE_EXPLANATION
      },
      {
        question: 'Can real estate or other collateral be used on larger bonds?',
        answer: 'Collateral requirements—such as vehicle titles, cash security, or property deeds—are evaluated case by case before you sign.'
      },
      {
        question: 'How long does release take from the Franklin County Jail?',
        answer: RELEASE_TIMING_NOTE
      },
      {
        question: 'What should I do if someone was arrested on I-44 in Franklin County?',
        answer: 'Call (573) 854-9264 with the person\'s full name and date of birth. Highway Patrol arrests in Franklin County are commonly booked at the Franklin County Adult Detention Center in Union.'
      }
    ]
  },

  'ste-genevieve': {
    overview: `Ste. Genevieve County covers Ste. Genevieve, Bloomsdale, St. Mary, and Weingarten along Interstate 55, U.S. Route 61, and Missouri Route 32. Jody Story Bail Bonds LLC provides confidential 24/7 bail bond assistance for arrests in Ste. Genevieve County.`,
    jailInfo: `The Ste. Genevieve County Detention Center is located at 119 N 3rd St, Ste. Genevieve, MO 63670 (phone: (573) 883-5820). Operated by the Sheriff's Office, it processes county, municipal, and highway patrol arrests.

Once bail is set and paperwork is completed, bond documents are submitted following detention center procedures. ${RELEASE_TIMING_NOTE}`,
    courtInfo: `State court cases are handled by the 24th Judicial Circuit Court at the Ste. Genevieve County Courthouse (55 S Third St, Ste. Genevieve, MO 63670). Verify public hearing schedules on Missouri Case.net (https://www.courts.mo.gov/).`,
    localBondProcess: `Steps to post a bail bond in Ste. Genevieve County:

1. Call (573) 854-9264 anytime 24/7.
2. We check booking status and bail terms with the Ste. Genevieve County Detention Center.
3. We review the written bond agreement, commercial fee, and any case-by-case payment plan terms prior to signing. ${RATE_EXPLANATION}
4. Once signed, paperwork is submitted to the jail; release timing depends on facility staffing and processing.`,
    faqs: [
      {
        question: 'Where is the Ste. Genevieve County Detention Center located?',
        answer: 'The detention center is located at 119 N 3rd St, Ste. Genevieve, MO 63670 (phone: (573) 883-5820).'
      },
      {
        question: 'Can you assist with an I-55 arrest in Ste. Genevieve County?',
        answer: 'Yes. Call (573) 854-9264 anytime 24/7 to check booking status and bail options for arrests processed at the Ste. Genevieve County Detention Center.'
      },
      {
        question: 'How much does a bail bond cost in Ste. Genevieve County?',
        answer: RATE_EXPLANATION
      },
      {
        question: 'How long does release take in Ste. Genevieve County?',
        answer: RELEASE_TIMING_NOTE
      }
    ]
  },

  madison: {
    overview: `Madison County includes Fredericktown, Marquand, and Junction City along U.S. Route 67 and Missouri Route 72. Jody Story Bail Bonds LLC offers confidential 24/7 bail bond assistance for arrests held in Madison County.`,
    jailInfo: `The Madison County Jail is located at 124 S Market St, Fredericktown, MO 63645 (phone: (573) 783-2288). It handles booking for county deputies, local police, and Missouri State Highway Patrol arrests.

After bail is set, completed bond paperwork is submitted to the facility following standard jail procedures. ${RELEASE_TIMING_NOTE}`,
    courtInfo: `State cases in Madison County are overseen by the 24th Judicial Circuit Court at the Madison County Courthouse (1 N Main St, Fredericktown, MO 63645). Check official dockets on Missouri Case.net (https://www.courts.mo.gov/).`,
    localBondProcess: `Steps to post bail in Madison County:

1. Call (573) 854-9264 anytime 24/7.
2. We verify charges and bail amount with the Madison County Jail.
3. We review written commercial pricing and any case-by-case payment plan terms before signing. ${RATE_EXPLANATION}
4. Once complete, bond documents are submitted to the Market Street facility; release timing varies by staffing and processing.`,
    faqs: [
      {
        question: 'Where is the Madison County Jail located?',
        answer: 'The Madison County Jail is located at 124 S Market St, Fredericktown, MO 63645 (phone: (573) 783-2288).'
      },
      {
        question: 'Do you assist with weekend or Route 67 arrests in Madison County?',
        answer: 'Yes, our phone line (573) 854-9264 is answered 24/7, including nights, weekends, and holidays.'
      },
      {
        question: 'How much does a bail bond cost in Madison County?',
        answer: RATE_EXPLANATION
      },
      {
        question: 'How long does release take from the Madison County Jail?',
        answer: RELEASE_TIMING_NOTE
      }
    ]
  },

  iron: {
    overview: `Iron County covers Ironton, Pilot Knob, Arcadia, Viburnum, and Belleview in the Arcadia Valley along Missouri Routes 21, 72, and 49. Jody Story Bail Bonds LLC provides confidential 24/7 bail bond assistance across Iron County.`,
    jailInfo: `The Iron County Sheriff's Office & Jail is located at 220 South Shepherd St, Ironton, MO 63650. Key official phone lines: Jail/Detention (573) 546-7321, Sheriff Administration (573) 546-7051, and Non-Emergency Dispatch (573) 546-4000.

After booking and bail determination, completed bond paperwork is submitted according to facility procedures. ${RELEASE_TIMING_NOTE}`,
    courtInfo: `State court cases in Iron County are handled by the 42nd Judicial Circuit Court at the Iron County Courthouse (250 S Main St, Ironton, MO 63650). Municipal cases are handled by local municipal divisions such as Ironton Municipal Court. Verify public dockets on Missouri Case.net (https://www.courts.mo.gov/).`,
    localBondProcess: `Steps to post a bail bond in Iron County:

1. Call (573) 854-9264 anytime 24/7.
2. We check inmate booking status and bail amount with the Iron County Jail.
3. We review the written bond agreement, commercial fee, collateral (if any), and any case-by-case payment plan terms prior to signing. ${RATE_EXPLANATION}
4. Once complete, bond paperwork is submitted to 220 South Shepherd St; release timing depends on jail staffing and processing.`,
    faqs: [
      {
        question: 'What is the physical address and phone number of the Iron County Jail?',
        answer: "The Iron County Sheriff's Office & Jail is located at 220 South Shepherd St, Ironton, MO 63650. Jail/Detention: (573) 546-7321; Sheriff Admin: (573) 546-7051; Non-Emergency Dispatch: (573) 546-4000."
      },
      {
        question: 'Can you help with arrests in Viburnum, Pilot Knob, or Arcadia?',
        answer: 'Yes. County bookings from across Iron County are typically handled at the Iron County Jail in Ironton. Call (573) 854-9264 anytime 24/7.'
      },
      {
        question: 'How much does a bail bond cost in Iron County, MO?',
        answer: RATE_EXPLANATION
      },
      {
        question: 'How long does release take at the Iron County Jail?',
        answer: RELEASE_TIMING_NOTE
      }
    ]
  },

  reynolds: {
    overview: `Reynolds County covers Centerville, Ellington, Lesterville, Bunker, and Redford along Missouri Routes 21, 72, and 106. Jody Story Bail Bonds LLC provides confidential 24/7 bail bond assistance for Reynolds County arrests.`,
    jailInfo: `The Reynolds County Sheriff's Office & Jail is located at 2319 Green St, Centerville, MO 63633 (phone: (573) 648-2491). Booking includes fingerprinting, mugshots, and warrant checks. ${RELEASE_TIMING_NOTE}`,
    courtInfo: `State court cases in Reynolds County are heard by the 42nd Judicial Circuit Court in Centerville. Check public hearing dates on Missouri Case.net (https://www.courts.mo.gov/).`,
    localBondProcess: `Steps to post a bail bond in Reynolds County:

1. Call (573) 854-9264 anytime 24/7.
2. We check booking details and bail amount with the Reynolds County Jail.
3. We confirm the written commercial fee and any case-by-case payment plan terms prior to signing. ${RATE_EXPLANATION}
4. Once complete, bond paperwork is submitted to the Centerville facility; release timing depends on facility staffing and processing.`,
    faqs: [
      {
        question: 'Where is the Reynolds County Jail located?',
        answer: "The Reynolds County Sheriff's Office & Jail is located at 2319 Green St, Centerville, MO 63633 (phone: (573) 648-2491)."
      },
      {
        question: 'Do you assist with arrests in Ellington and Bunker?',
        answer: 'Yes, call (573) 854-9264 anytime 24/7 for bail bond assistance throughout Reynolds County.'
      },
      {
        question: 'How much does a bail bond cost in Reynolds County?',
        answer: RATE_EXPLANATION
      },
      {
        question: 'How long does release take from the Centerville jail?',
        answer: RELEASE_TIMING_NOTE
      }
    ]
  },

  dent: {
    overview: `Dent County covers Salem, Jadwin, Gladden, and surrounding rural communities along Missouri Routes 19, 32, and 68. Jody Story Bail Bonds LLC provides confidential 24/7 bail bond assistance for Dent County arrests.`,
    jailInfo: `The Dent County Jail is located at 112 E 5th St, Salem, MO 65560 (phone: (573) 729-3241). Operated by the Dent County Sheriff's Office, it processes county and local arrests. ${RELEASE_TIMING_NOTE}`,
    courtInfo: `State court cases in Dent County are heard by the 42nd Judicial Circuit Court in Salem. Check public hearing dates on Missouri Case.net (https://www.courts.mo.gov/).`,
    localBondProcess: `Steps to post a bail bond in Dent County:

1. Call (573) 854-9264 anytime 24/7.
2. We verify booking details and bail amount with the Dent County Jail in Salem.
3. We confirm the written commercial fee and any case-by-case payment plan terms prior to signing. ${RATE_EXPLANATION}
4. Once complete, bond paperwork is submitted to the jail; release timing depends on facility staffing and processing.`,
    faqs: [
      {
        question: 'Where is the Dent County Jail located?',
        answer: 'The Dent County Jail is located at 112 E 5th St, Salem, MO 65560 (phone: (573) 729-3241).'
      },
      {
        question: 'How much does a bail bond cost in Dent County, MO?',
        answer: RATE_EXPLANATION
      },
      {
        question: 'How long does release take from the Dent County Jail?',
        answer: RELEASE_TIMING_NOTE
      }
    ]
  },

  wayne: {
    overview: `Wayne County covers Greenville, Piedmont, Patterson, Williamsville, and Hiram along U.S. Route 67 and Missouri Route 34. Jody Story Bail Bonds LLC provides confidential 24/7 bail bond assistance for Wayne County arrests.`,
    jailInfo: `The Wayne County Sheriff's Office & Jail is located at 125 Maple St, Greenville, MO 63944 (phone: (573) 224-3219). Booking includes identity verification, fingerprinting, and warrant checks. ${RELEASE_TIMING_NOTE}`,
    courtInfo: `State court cases in Wayne County are heard by the 42nd Judicial Circuit Court in Greenville. Check public hearing dates on Missouri Case.net (https://www.courts.mo.gov/).`,
    localBondProcess: `Steps to post a bail bond in Wayne County:

1. Call (573) 854-9264 anytime 24/7.
2. We confirm charges and bail amount with the Wayne County Jail in Greenville.
3. We review the written commercial fee and any case-by-case payment plan terms prior to signing. ${RATE_EXPLANATION}
4. Once complete, bond paperwork is submitted to the Greenville facility; release timing depends on facility staffing and processing.`,
    faqs: [
      {
        question: 'Where is the Wayne County Jail located?',
        answer: "The Wayne County Sheriff's Office & Jail is located at 125 Maple St, Greenville, MO 63944 (phone: (573) 224-3219)."
      },
      {
        question: 'How much does a bail bond cost in Wayne County, MO?',
        answer: RATE_EXPLANATION
      },
      {
        question: 'How long does release take from the Wayne County Jail?',
        answer: RELEASE_TIMING_NOTE
      }
    ]
  },

  stoddard: {
    overview: `Stoddard County spans Bloomfield (the county seat), Dexter, Bernie, Advance, Puxico, and Bell City along U.S. Highway 60 and Missouri Route 25. Jody Story Bail Bonds LLC provides 24/7 bail bond assistance for Stoddard County arrests.`,
    jailInfo: `The Stoddard County Jail is located at 207 S Sisson St, Bloomfield, MO 63825 (phone: (573) 568-4654). It handles county sheriff intake as well as transfers from municipal police departments such as Dexter, Bernie, and Advance. ${RELEASE_TIMING_NOTE}`,
    courtInfo: `State proceedings in Stoddard County fall under the 35th Judicial Circuit Court at the Stoddard County Justice Center (303 S Sisson St, Bloomfield, MO 63825). Verify public dockets on Missouri Case.net (https://www.courts.mo.gov/).`,
    localBondProcess: `Steps to post a bail bond in Stoddard County:

1. Call (573) 854-9264 anytime 24/7.
2. We verify charges and bail amount with the Stoddard County Jail in Bloomfield.
3. We confirm the written commercial fee and any case-by-case payment plan terms prior to signing. ${RATE_EXPLANATION}
4. Once signed, bond paperwork is submitted to the Sisson Street facility; release timing depends on facility staffing and processing.`,
    faqs: [
      {
        question: 'Where is the Stoddard County Jail located and what is its phone number?',
        answer: 'The Stoddard County Jail is located at 207 S Sisson St, Bloomfield, MO 63825 (phone: (573) 568-4654).'
      },
      {
        question: 'Do you provide 24/7 bail bonds for arrests in Dexter, MO?',
        answer: 'Yes. Call or text (573) 854-9264 anytime 24/7 for bail bond assistance across Dexter, Bloomfield, Bernie, Advance, Puxico, and Stoddard County.'
      },
      {
        question: 'How much does a bail bond cost in Stoddard County, MO?',
        answer: RATE_EXPLANATION
      },
      {
        question: 'How long does release take from the Stoddard County Jail?',
        answer: RELEASE_TIMING_NOTE
      }
    ]
  },

  dunklin: {
    overview: `Dunklin County covers Kennett (the county seat), Malden, Senath, Campbell, Clarkton, Holcomb, and Hornersville along U.S. Route 412, Route 25, and Route 84. Jody Story Bail Bonds LLC provides 24/7 bail bond assistance across Dunklin County.`,
    jailInfo: `The Dunklin County Justice Center is located at 1175 County Road 521, Kennett, MO 63857 (phone: (573) 888-4010). It processes county sheriff intake, highway patrol arrests, and municipal transfers from Kennett and Malden. ${RELEASE_TIMING_NOTE}`,
    courtInfo: `State proceedings in Dunklin County fall under the 35th Judicial Circuit Court at the Dunklin County Courthouse (100 Diver St, Kennett, MO 63857). Verify public dockets on Missouri Case.net (https://www.courts.mo.gov/).`,
    localBondProcess: `Steps to post a bail bond in Dunklin County:

1. Call (573) 854-9264 anytime 24/7.
2. We check booking details and bail amount with the Dunklin County Justice Center in Kennett.
3. We confirm the written commercial fee and any case-by-case payment plan terms prior to signing. ${RATE_EXPLANATION}
4. Once complete, bond paperwork is submitted to 1175 County Road 521; release timing depends on facility staffing and processing.`,
    faqs: [
      {
        question: 'Where is the Dunklin County Justice Center located and what is the phone number?',
        answer: 'The Dunklin County Justice Center is located at 1175 County Road 521, Kennett, MO 63857 (phone: (573) 888-4010).'
      },
      {
        question: 'Can you assist with arrests in Malden, Senath, or Campbell?',
        answer: 'Yes. Call (573) 854-9264 anytime 24/7 for bail bond assistance throughout Dunklin County.'
      },
      {
        question: 'How much does a bail bond cost in Dunklin County, MO?',
        answer: RATE_EXPLANATION
      },
      {
        question: 'How long does release take at the Dunklin County Justice Center?',
        answer: RELEASE_TIMING_NOTE
      }
    ]
  }
};
