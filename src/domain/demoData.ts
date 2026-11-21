import type {
  DirectorySnapshot,
  PrivateFacilityRecord,
  ReviewedContentPack,
  ServiceRecord,
} from './types';

export const DHAKA_LOCALITIES: string[] = [
  'সব এলাকা (ঢাকা)',
  'শাহবাগ ও নিউমার্কেট',
  'মহাখালী ও বনানী',
  'মিরপুর',
  'ধানমন্ডি ও মোহাম্মদপুর',
  'উত্তরা',
  'মতিঝিল ও যাত্রাবাড়ী',
  'পুরান ঢাকা ও লালবাগ',
  'সাভার (ঢাকা জেলা - বাইরের এলাকা)',
  'গাজীপুর সীমান্ত (ঢাকা মেট্রোর বাইরে)',
];

// Reference anchor coordinates ONLY used when user explicitly selects
// "Use Dhaka Demo Center (Shahbagh)" or real GPS coordinates.
// Manual locality selection NEVER invents distances from these centroids.
export const DEMO_SHAHBAGH_CENTER = {
  lat: 23.7389,
  lng: 90.3958,
};

export const DEMO_REFERENCE_DATE = '2026-11-21';

export const DEMO_PRIVATE_FACILITIES: PrivateFacilityRecord[] = [
  {
    id: 'demo-fac-01',
    dghsCode: '001041',
    localizedName: 'নমুনা রেফারেন্স হাসপাতাল (শাহবাগ - ডেমো)',
    locality: 'শাহবাগ ও নিউমার্কেট',
    address: 'নমুনা সড়ক-১২, শাহবাগ, ঢাকা-১০০০ (কাল্পনিক ডেমো ঠিকানা)',
    coordinates: { lat: 23.7392, lng: 90.3965 },
    publicPhone: '01000-000101',
    identitySource: 'Demo Fixture · DGHS Registry Format Example',
    publicationState: 'PUBLISHED',
    isDemo: true,
    internalNotes: 'INTERNAL DEMO NOTE: Must never appear in public snapshot.',
  },
  {
    id: 'demo-fac-02',
    dghsCode: '001042',
    localizedName: 'নমুনা সংক্রামক ও জলাতঙ্ক কেন্দ্র (মহাখালী - ডেমো)',
    locality: 'মহাখালী ও বনানী',
    address: 'নমুনা টিবি গেট রোড, মহাখালী, ঢাকা-১২১২ (কাল্পনিক ডেমো ঠিকানা)',
    coordinates: { lat: 23.7781, lng: 90.4055 },
    publicPhone: '01000-000102',
    identitySource: 'Demo Fixture · DGHS Registry Format Example',
    publicationState: 'PUBLISHED',
    isDemo: true,
    internalNotes: 'INTERNAL DEMO NOTE: Has RIG and Vaccine example.',
  },
  {
    id: 'demo-fac-03',
    dghsCode: '002015',
    localizedName: 'নমুনা প্রাথমিক মূল্যায়ন কেন্দ্র (মিরপুর-১০ - ডেমো)',
    locality: 'মিরপুর',
    address: 'ব্লক-বি, মিরপুর-১০, ঢাকা-১২১৬ (কাল্পনিক ডেমো ঠিকানা)',
    coordinates: { lat: 23.8069, lng: 90.3687 },
    publicPhone: '01000-000103',
    identitySource: 'Demo Fixture · Assessment-Only Example',
    publicationState: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'demo-fac-04',
    dghsCode: '002088',
    localizedName: 'নমুনা টিকা কেন্দ্র - মজুত অজানা (ধানমন্ডি - ডেমো)',
    locality: 'ধানমন্ডি ও মোহাম্মদপুর',
    address: 'সাতমসজিদ রোড নমুনা প্লট, ধানমন্ডি, ঢাকা-১২০৯ (কাল্পনিক ডেমো)',
    coordinates: { lat: 23.7461, lng: 90.3742 },
    publicPhone: '01000-000104',
    identitySource: 'Demo Fixture · Vaccine with Unknown Stock Example',
    publicationState: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'demo-fac-05',
    dghsCode: '003019',
    localizedName: 'নমুনা মেয়াদোত্তীর্ণ যাচাই কেন্দ্র (পুরান ঢাকা - ডেমো)',
    locality: 'পুরান ঢাকা ও লালবাগ',
    address: 'নমুনা মিটফোর্ড লেন, লালবাগ, ঢাকা-১১০০ (কাল্পনিক ডেমো ঠিকানা)',
    coordinates: { lat: 23.7115, lng: 90.3991 },
    publicPhone: '01000-000105',
    identitySource: 'Demo Fixture · Expired Verification Example',
    publicationState: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'demo-fac-06',
    dghsCode: '003044',
    localizedName: 'নমুনা নগর স্বাস্থ্য কেন্দ্র (মতিঝিল - ডেমো)',
    locality: 'মতিঝিল ও যাত্রাবাড়ী',
    address: 'নমুনা দিলকুশা সংযোগ সড়ক, মতিঝিল, ঢাকা-১০০০ (কাল্পনিক ডেমো)',
    coordinates: { lat: 23.733, lng: 90.4172 },
    publicPhone: '01000-000106',
    identitySource: 'Demo Fixture · Assessment & Vaccine Example',
    publicationState: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'demo-fac-07',
    dghsCode: '004012',
    localizedName: 'নমুনা উত্তরা আধুনিক ক্লিনিক (উত্তরা - ডেমো)',
    locality: 'উত্তরা',
    address: 'সেক্টর-৭ নমুনা এভিনিউ, উত্তরা, ঢাকা-১২৩০ (কাল্পনিক ডেমো ঠিকানা)',
    coordinates: { lat: 23.8685, lng: 90.3982 },
    publicPhone: '01000-000107',
    identitySource: 'Demo Fixture · Outer North Dhaka Example (~14.5 km)',
    publicationState: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'demo-fac-08',
    dghsCode: '005009',
    localizedName: 'নমুনা উপজেলা স্বাস্থ্য কেন্দ্র (সাভার - ডেমো)',
    locality: 'সাভার (ঢাকা জেলা - বাইরের এলাকা)',
    address: 'থানা রোড নমুনা ক্যাম্পাস, সাভার, ঢাকা-১৩৪০ (কাল্পনিক ডেমো)',
    coordinates: { lat: 23.8583, lng: 90.2667 },
    publicPhone: '01000-000108',
    identitySource: 'Demo Fixture · Outside 10km Radius Example (~18.7 km)',
    publicationState: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'demo-fac-09',
    dghsCode: '006001',
    localizedName: 'নমুনা সীমান্ত জরুরি কেন্দ্র (গাজীপুর সীমান্ত - ডেমো)',
    locality: 'গাজীপুর সীমান্ত (ঢাকা মেট্রোর বাইরে)',
    address: 'নমুনা চৌরাস্তা রোড, গাজীপুর-১৭০০ (কাল্পনিক ডেমো ঠিকানা)',
    coordinates: { lat: 23.9999, lng: 90.4203 },
    publicPhone: '01000-000109',
    identitySource: 'Demo Fixture · Outside 25km Radius Example (~29.1 km)',
    publicationState: 'PUBLISHED',
    isDemo: true,
  },
  {
    id: 'demo-fac-draft-10',
    dghsCode: '009999',
    localizedName: 'অপ্রকাশিত খসড়া কেন্দ্র (দেখানো যাবে না)',
    locality: 'মিরপুর',
    address: 'খসড়া ঠিকানা',
    coordinates: { lat: 23.81, lng: 90.36 },
    publicPhone: '01000-000999',
    identitySource: 'Internal Draft Candidate',
    publicationState: 'DRAFT',
    isDemo: true,
    internalNotes: 'Must stay out of published client snapshot.',
  },
];

export const DEMO_PRIVATE_SERVICES: ServiceRecord[] = [
  // fac-01 (Shahbagh): Assessment + Vaccine + RIG (all verified, valid stock)
  {
    id: 'srv-01-assess',
    facilityId: 'demo-fac-01',
    serviceType: 'ASSESSMENT',
    evidenceSource: 'Demo Verification Log #A-101',
    verificationDate: '2026-10-15',
    reviewDueDate: '2027-01-15',
    documentedHours: '২৪ ঘণ্টা জরুরি বিভাগ (নমুনা তথ্য)',
    publicationState: 'PUBLISHED',
  },
  {
    id: 'srv-01-vax',
    facilityId: 'demo-fac-01',
    serviceType: 'VACCINE',
    evidenceSource: 'Demo Verification Log #V-101',
    verificationDate: '2026-11-10',
    reviewDueDate: '2027-02-10',
    documentedHours: 'সকাল ৮টা – রাত ৮টা (নমুনা তথ্য)',
    stockEvidence: {
      status: 'IN_STOCK',
      updatedAt: '2026-11-20',
      expiresAt: '2026-11-27',
      source: 'Demo Daily Stock Check',
    },
    publicationState: 'PUBLISHED',
  },
  {
    id: 'srv-01-rig',
    facilityId: 'demo-fac-01',
    serviceType: 'IMMUNOGLOBULIN',
    evidenceSource: 'Demo Verification Log #R-101',
    verificationDate: '2026-11-10',
    reviewDueDate: '2027-02-10',
    documentedHours: 'সকাল ৮টা – বিকাল ৪টা (নমুনা তথ্য)',
    stockEvidence: {
      status: 'LOW_STOCK',
      updatedAt: '2026-11-20',
      expiresAt: '2026-11-25',
      source: 'Demo Cold-Chain Check',
    },
    publicationState: 'PUBLISHED',
  },

  // fac-02 (Mohakhali): Assessment + Vaccine + Immunoglobulin (stock expired on vaccine -> becomes UNKNOWN)
  {
    id: 'srv-02-assess',
    facilityId: 'demo-fac-02',
    serviceType: 'ASSESSMENT',
    evidenceSource: 'Demo Verification Log #A-102',
    verificationDate: '2026-11-01',
    reviewDueDate: '2027-02-01',
    documentedHours: 'সকাল ৮টা – রাত ১০টা (নমুনা)',
    publicationState: 'PUBLISHED',
  },
  {
    id: 'srv-02-vax',
    facilityId: 'demo-fac-02',
    serviceType: 'VACCINE',
    evidenceSource: 'Demo Verification Log #V-102',
    verificationDate: '2026-11-01',
    reviewDueDate: '2027-02-01',
    documentedHours: 'সকাল ৮টা – দুপুর ২টা (নমুনা)',
    stockEvidence: {
      status: 'IN_STOCK',
      updatedAt: '2026-11-01',
      expiresAt: '2026-11-12', // Expired before 2026-11-21 -> effective stock must fall back to UNKNOWN
      source: 'Demo Expired Stock Note',
    },
    publicationState: 'PUBLISHED',
  },
  {
    id: 'srv-02-rig',
    facilityId: 'demo-fac-02',
    serviceType: 'IMMUNOGLOBULIN',
    evidenceSource: 'Demo Verification Log #R-102',
    verificationDate: '2026-11-15',
    reviewDueDate: '2027-02-15',
    documentedHours: 'সকাল ৯টা – বিকাল ৩টা (নমুনা)',
    stockEvidence: {
      status: 'IN_STOCK',
      updatedAt: '2026-11-19',
      expiresAt: '2026-11-26',
      source: 'Demo Pharmacy Log',
    },
    publicationState: 'PUBLISHED',
  },

  // fac-03 (Mirpur-10): Assessment-only facility, documentedHours unknown
  {
    id: 'srv-03-assess',
    facilityId: 'demo-fac-03',
    serviceType: 'ASSESSMENT',
    evidenceSource: 'Demo Verification Log #A-103',
    verificationDate: '2026-10-20',
    reviewDueDate: '2027-01-20',
    documentedHours: 'UNKNOWN',
    publicationState: 'PUBLISHED',
  },

  // fac-04 (Dhanmondi): Vaccine with unknown stock (no stockEvidence)
  {
    id: 'srv-04-assess',
    facilityId: 'demo-fac-04',
    serviceType: 'ASSESSMENT',
    evidenceSource: 'Demo Verification Log #A-104',
    verificationDate: '2026-11-02',
    reviewDueDate: '2027-02-02',
    documentedHours: 'সকাল ৯টা – রাত ৯টা (নমুনা)',
    publicationState: 'PUBLISHED',
  },
  {
    id: 'srv-04-vax',
    facilityId: 'demo-fac-04',
    serviceType: 'VACCINE',
    evidenceSource: 'Demo Verification Log #V-104',
    verificationDate: '2026-11-05',
    reviewDueDate: '2027-02-05',
    documentedHours: 'সকাল ৯টা – বিকাল ৫টা (নমুনা)',
    publicationState: 'PUBLISHED',
  },

  // fac-05 (Old Dhaka): EXPIRED verification (reviewDueDate < 2026-11-21) -> Reconfirmation list only
  {
    id: 'srv-05-assess',
    facilityId: 'demo-fac-05',
    serviceType: 'ASSESSMENT',
    evidenceSource: 'Demo Verification Log #A-105 (Stale)',
    verificationDate: '2026-06-01',
    reviewDueDate: '2026-09-01',
    documentedHours: 'সকাল ৮টা – বিকাল ২টা (নমুনা)',
    publicationState: 'PUBLISHED',
  },
  {
    id: 'srv-05-vax',
    facilityId: 'demo-fac-05',
    serviceType: 'VACCINE',
    evidenceSource: 'Demo Verification Log #V-105 (Stale)',
    verificationDate: '2026-06-01',
    reviewDueDate: '2026-09-01',
    documentedHours: 'UNKNOWN',
    publicationState: 'PUBLISHED',
  },

  // fac-06 (Motijheel): Assessment + Vaccine
  {
    id: 'srv-06-assess',
    facilityId: 'demo-fac-06',
    serviceType: 'ASSESSMENT',
    evidenceSource: 'Demo Verification Log #A-106',
    verificationDate: '2026-11-03',
    reviewDueDate: '2027-02-03',
    documentedHours: 'সকাল ৯টা – বিকাল ৪টা (নমুনা)',
    publicationState: 'PUBLISHED',
  },
  {
    id: 'srv-06-vax',
    facilityId: 'demo-fac-06',
    serviceType: 'VACCINE',
    evidenceSource: 'Demo Verification Log #V-106',
    verificationDate: '2026-11-03',
    reviewDueDate: '2027-02-03',
    documentedHours: 'সকাল ৯টা – বিকাল ৪টা (নমুনা)',
    stockEvidence: {
      status: 'OUT_OF_STOCK',
      updatedAt: '2026-11-19',
      expiresAt: '2026-11-24',
      source: 'Demo Pharmacy Update',
    },
    publicationState: 'PUBLISHED',
  },

  // fac-07 (Uttara - ~14.4km from Shahbagh): Assessment + Vaccine
  {
    id: 'srv-07-assess',
    facilityId: 'demo-fac-07',
    serviceType: 'ASSESSMENT',
    evidenceSource: 'Demo Verification Log #A-107',
    verificationDate: '2026-11-08',
    reviewDueDate: '2027-02-08',
    documentedHours: '২৪ ঘণ্টা (নমুনা)',
    publicationState: 'PUBLISHED',
  },
  {
    id: 'srv-07-vax',
    facilityId: 'demo-fac-07',
    serviceType: 'VACCINE',
    evidenceSource: 'Demo Verification Log #V-107',
    verificationDate: '2026-11-08',
    reviewDueDate: '2027-02-08',
    documentedHours: 'সকাল ৮টা – রাত ৮টা (নমুনা)',
    stockEvidence: {
      status: 'IN_STOCK',
      updatedAt: '2026-11-18',
      expiresAt: '2026-11-28',
      source: 'Demo Pharmacy Update',
    },
    publicationState: 'PUBLISHED',
  },

  // fac-08 (Savar - ~18.7km from Shahbagh): Assessment + Vaccine
  {
    id: 'srv-08-assess',
    facilityId: 'demo-fac-08',
    serviceType: 'ASSESSMENT',
    evidenceSource: 'Demo Verification Log #A-108',
    verificationDate: '2026-11-04',
    reviewDueDate: '2027-02-04',
    documentedHours: '২৪ ঘণ্টা জরুরি বিভাগ (নমুনা)',
    publicationState: 'PUBLISHED',
  },
  {
    id: 'srv-08-vax',
    facilityId: 'demo-fac-08',
    serviceType: 'VACCINE',
    evidenceSource: 'Demo Verification Log #V-108',
    verificationDate: '2026-11-04',
    reviewDueDate: '2027-02-04',
    documentedHours: 'সকাল ৮টা – দুপুর ২টা (নমুনা)',
    publicationState: 'PUBLISHED',
  },

  // fac-09 (Gazipur border - ~29.1km from Shahbagh): Assessment + Vaccine + RIG (Outside 25km from Shahbagh)
  {
    id: 'srv-09-assess',
    facilityId: 'demo-fac-09',
    serviceType: 'ASSESSMENT',
    evidenceSource: 'Demo Verification Log #A-109',
    verificationDate: '2026-11-06',
    reviewDueDate: '2027-02-06',
    documentedHours: '২৪ ঘণ্টা (নমুনা)',
    publicationState: 'PUBLISHED',
  },
  {
    id: 'srv-09-rig',
    facilityId: 'demo-fac-09',
    serviceType: 'IMMUNOGLOBULIN',
    evidenceSource: 'Demo Verification Log #R-109',
    verificationDate: '2026-11-06',
    reviewDueDate: '2027-02-06',
    documentedHours: 'সকাল ৯টা – বিকাল ৪টা (নমুনা)',
    publicationState: 'PUBLISHED',
  },

  // Draft service on draft facility (must be excluded from public snapshot)
  {
    id: 'srv-10-draft',
    facilityId: 'demo-fac-draft-10',
    serviceType: 'VACCINE',
    evidenceSource: 'Unverified Draft Note',
    verificationDate: '2026-11-01',
    reviewDueDate: '2027-02-01',
    documentedHours: 'UNKNOWN',
    publicationState: 'DRAFT',
  },
];

export const DEMO_APPROVED_CONTACTS = {
  emergencyLabelBn: 'জাতীয় জরুরি সেবা (পুলিশ / ফায়ার / জরুরি অ্যাম্বুলেন্স সহায়তা)',
  emergencyNumber: '999',
  emergencySourceUrl: 'https://www.police.gov.bd/en/hot_line_number',
  emergencyDescriptionBn:
    'জীবন-হুমকির জরুরি পরিস্থিতি, গভীর রক্তপাত বা তাৎক্ষণিক অ্যাম্বুলেন্স/পুলিশ সহায়তার জন্য জাতীয় জরুরি সেবা। (লাইভ প্রকাশের আগে সরকারি সূত্র পুনরায় যাচাই করুন)',
  healthAdviceLabelBn: 'স্বাস্থ্য পরামর্শ হেল্পলাইন (স্বাস্থ্য বাতায়ন / স্বাস্থ্য অধিদপ্তর সূত্র)',
  healthAdviceNumber: '16263',
  healthAdviceSourceNoteBn:
    'সূত্র: স্বাস্থ্য অধিদপ্তর (DGHS) জাতীয় পশুর কামড় নির্দেশিকা ও WHO জলাতঙ্ক তথ্যপত্র — লাইভ প্রকাশের আগে নম্বর যাচাই সাপেক্ষ',
  healthAdviceDescriptionBn:
    'কামড় বা আঁচড়ের পর কোথায় ও কীভাবে চিকিৎসা নেবেন সে বিষয়ে চিকিৎসকের প্রাথমিক পরামর্শের জন্য।',
  verifiedForLiveRelease: false,
};

export const DEMO_REVIEWED_CONTENT: ReviewedContentPack = {
  packId: 'biteready-dhaka-demo-pack',
  version: '2026.11.21-demo.1',
  contentDate: '2026-11-21',
  approvalStatus: 'DEMO_REVIEWED',
  isDemo: true,
  provenanceNoteBn:
    'খসড়া / ডেমো পর্যালোচনা সংস্করণ (WHO জলাতঙ্ক তথ্যপত্র ও DGHS জাতীয় পশুর কামড় নির্দেশিকার কাঠামো অনুসারে প্রস্তুত; লাইভ ব্যবহারের আগে অনুমোদিত ক্লিনিক্যাল পাঠ ও অডিও যুক্ত করুন)।',
  nonDiagnosticNoticeBn:
    'গুরুত্বপূর্ণ: BiteReady কোনো রোগ নির্ণয় করে না, ক্ষতের ধরন বা ঝুঁকি শ্রেণিবিভাগ করে না, টিকার সূচি নির্ধারণ করে না এবং বাড়িতে নিরাপদে থাকার পরামর্শ দেয় না। প্রতিটি কামড় বা আঁচড়ের জন্য দ্রুত চিকিৎসকের মূল্যায়ন নিন।',
  actionCardTitleBn: 'কুকুর কামড়ালে বা আঁচড় দিলে তাৎক্ষণিক করণীয় কার্ড',
  actionSteps: [
    {
      stepNumber: 1,
      titleBn: 'ক্ষতস্থান দ্রুত ১৫ মিনিট সাবান ও প্রবহমান পরিষ্কার পানিতে ধুয়ে ফেলুন',
      detailBn:
        'কামড় বা আঁচড়ের জায়গায় রক্ত দেখা যাক বা না যাক, দেরি না করে কলের প্রবহমান পানি ও সাবান (যেমন সাধারণ গৃহস্থালি সাবান) দিয়ে অন্তত ১৫ মিনিট আলতোভাবে কিন্তু ভালো করে ধুয়ে ফেলুন।',
    },
    {
      stepNumber: 2,
      titleBn: 'সম্ভব হলে আয়োডিন বা অ্যান্টিসেপটিক ব্যবহার করুন',
      detailBn:
        'সাবান ও পানিতে ভালোভাবে ধোয়ার পর চিকিৎসাকেন্দ্রে যাওয়ার আগে পোভিডন-আয়োডিন জাতীয় জীবাণুনাশক থাকলে হালকাভাবে লাগাতে পারেন।',
    },
    {
      stepNumber: 3,
      titleBn: 'দেরি না করে চিকিৎসাকেন্দ্রে গিয়ে চিকিৎসকের মূল্যায়ন নিন',
      detailBn:
        'ধোয়ার পরপরই নিকটস্থ সরকারি বা অনুমোদিত চিকিৎসাকেন্দ্রে যান। চিকিৎসক ক্ষত দেখে পরবর্তী করণীয় (টিকা বা ইমিউনোগ্লোবিউলিন প্রয়োজন কিনা) নির্ধারণ করবেন।',
    },
  ],
  doNotDoBn: [
    'ক্ষতে মরিচের গুঁড়া, হলুদ, চুন, কেরোসিন, গোবর, বা তেল-মলম লাগাবেন না।',
    'ক্ষতস্থান ব্লেড বা ছুরি দিয়ে কাটবেন না, শক্ত করে বাঁধবেন না বা সেলাই করার চেষ্টা করবেন না (চিকিৎসক প্রয়োজন মনে না করা পর্যন্ত)।',
    'আঁচড় সামান্য মনে হলেও অবহেলা করে বাড়িতে বসে থাকবেন না—স্বাস্থ্য পরামর্শ হেল্পলাইন বা চিকিৎসকের সাথে কথা বলুন।',
  ],
  uncertainExposureNoteBn:
    'কামড় না আঁচড়, বা কুকুরের লালা ক্ষত বা কাটা ত্বকে লেগেছে কিনা নিশ্চিত না হলে অনুমান করে বসে থাকবেন না। ১৫ মিনিট সাবান-পানিতে ধুয়ে নিন এবং চিকিৎসক বা স্বাস্থ্য পরামর্শ নম্বরে যোগাযোগ করুন।',
  audioUrl: '/audio/bite-action-bn.wav',
  audioLabelBn: 'নমুনা অনুমোদিত অডিও নির্দেশনা (ডেমো প্লেসহোল্ডার — আসল বাংলা ভয়েস রেকর্ডিং দিয়ে প্রতিস্থাপনযোগ্য)',
  audioIsDemoPlaceholder: true,
  preventionLessonTitleBn: 'আগে থেকে প্রস্তুতি: কুকুরের কামড় ও আঁচড় প্রতিরোধের সহজ নিয়ম',
  preventionPointsBn: [
    'খাওয়া, ঘুমানো বা ছানাদের পাশে থাকা কুকুরকে বিরক্ত করবেন না, হঠাৎ স্পর্শ করবেন না বা তাড়া করবেন না।',
    'কুকুর ভয় পেলে বা রেগে গেলে দৌড় দেবেন না; স্থির হয়ে দাঁড়ান, চোখের সরাসরি তাকানো এড়িয়ে শান্তভাবে সরে আসুন।',
    'শিশুদের শেখান: অচেনা বা পথের কুকুরকে ঢিল ছোড়া বা খেলার ছলে জ্বালাতন করলে কামড় বা আঁচড়ের ঝুঁকি বাড়ে।',
    'পোষা প্রাণীকে নিয়মিত জলাতঙ্ক প্রতিরোধী টিকা দিন এবং কোনো কামড় বা আঁচড় হলে ১৫ মিনিট সাবান-পানিতে ধুয়ে চিকিৎসকের কাছে যান।',
  ],
  practiceQuestions: [
    {
      id: 'pq-1',
      promptBn: 'অনুশীলন প্রশ্ন ১: কুকুর হালকা আঁচড় দিলে (রক্ত না বের হলেও) প্রথম কাজ কী?',
      options: [
        {
          id: 'pq-1-a',
          labelBn: 'সাথে সাথে ১৫ মিনিট সাবান ও প্রবহমান পানিতে ধুয়ে চিকিৎসকের মূল্যায়ন নেওয়া',
          isCorrect: true,
          feedbackBn:
            'সঠিক! রক্ত না বের হলেও আঁচড় বা লালার সংস্পর্শ অবহেলা করা যাবে না। অন্তত ১৫ মিনিট সাবান ও প্রবহমান পানিতে ধুয়ে চিকিৎসকের মূল্যায়ন নিন।',
        },
        {
          id: 'pq-1-b',
          labelBn: 'রক্ত না বের হলে ক্ষতে হলুদ বা সরিষার তেল লাগিয়ে বাড়িতেই অপেক্ষা করা',
          isCorrect: false,
          feedbackBn:
            'এটি নিরাপদ নয়। ক্ষতে হলুদ, তেল, চুন বা মরিচ লাগালে ক্ষতি বাড়ে। সবসময় সাবান-পানিতে ১৫ মিনিট ধুয়ে চিকিৎসকের কাছে যান।',
        },
        {
          id: 'pq-1-c',
          labelBn: 'শুধু রুমাল দিয়ে জায়গাটা মুছে বেঁধে রাখা',
          isCorrect: false,
          feedbackBn:
            'শুধু মুছে বা বেঁধে রাখলে ঝুঁকি কমে না। সাবান ও প্রবহমান পানিতে ১৫ মিনিট ধোয়া এবং দ্রুত চিকিৎসকের পরামর্শ নেওয়া জরুরি।',
        },
      ],
    },
    {
      id: 'pq-2',
      promptBn: 'অনুশীলন প্রশ্ন ২: কোনো কুকুর রাস্তায় আক্রমণাত্মকভাবে কাছে এলে কী করা উচিত?',
      options: [
        {
          id: 'pq-2-a',
          labelBn: 'চিৎকার করে উল্টো দিকে দৌড় দেওয়া',
          isCorrect: false,
          feedbackBn:
            'দৌড়ালে কুকুর তাড়া করার প্রবণতা বাড়ে। স্থির হয়ে শান্তভাবে অবস্থান করাই নিরাপদ।',
        },
        {
          id: 'pq-2-b',
          labelBn: 'স্থির হয়ে দাঁড়ানো, চোখে চোখ না রেখে শান্তভাবে ধীরে সরে যাওয়া',
          isCorrect: true,
          feedbackBn:
            'সঠিক! দৌড় বা আক্রমণাত্মক ভঙ্গি না করে স্থির থাকা এবং ধীরে সরে যাওয়া কামড়ের ঝুঁকি কমায়।',
        },
      ],
    },
  ],
};

export function createDemoSnapshot(): DirectorySnapshot {
  return {
    version: 'dhaka-demo-2026.11.21',
    coverageDescription:
      'ঢাকা শহর নমুনা ডিরেক্টরি (ডেমো ডেটা) — শুধুমাত্র প্রদর্শনের জন্য; আসল ডায়াল বা দিকনির্দেশনা নিষ্ক্রিয়।',
    generatedDate: DEMO_REFERENCE_DATE,
    contentDate: DEMO_REFERENCE_DATE,
    isDemoSnapshot: true,
    approvedContactInfo: DEMO_APPROVED_CONTACTS,
    facilities: DEMO_PRIVATE_FACILITIES.filter((f) => f.publicationState === 'PUBLISHED').map(
      ({ internalNotes: _ignored, ...publicFacility }) => publicFacility,
    ),
    services: DEMO_PRIVATE_SERVICES.filter((s) => s.publicationState === 'PUBLISHED'),
  };
}
