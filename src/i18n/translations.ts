export type Language = 'bn' | 'en';
export type Screen = 'action' | 'care' | 'followup' | 'prevention' | 'staff';

export interface ClinicalSectionMeta {
  id: string;
  version: string;
  sourceLabel: Record<Language, string>;
  sourceUrl: string;
  reviewerStatus: Record<Language, string>;
  checkedOn: string;
}

export const CLINICAL_GUIDANCE_META: Record<
  'immediateAction' | 'prevention',
  ClinicalSectionMeta
> = {
  immediateAction: {
    id: 'immediate-action-v1',
    version: '2026.11-draft-clinician-pending',
    sourceLabel: {
      bn: 'স্বাস্থ্য অধিদপ্তর (DGHS) জাতীয় পশুর কামড় ব্যবস্থাপনা নির্দেশিকা ও WHO জলাতঙ্ক তথ্যপত্র',
      en: 'Bangladesh DGHS Animal Bite Guideline & WHO Rabies Fact Sheet',
    },
    sourceUrl: 'https://www.who.int/news-room/fact-sheets/detail/rabies/',
    reviewerStatus: {
      bn: 'লাইভ প্রকাশের আগে বাংলাদেশি চিকিৎসক ও ভাষা পর্যালোচনা সাপেক্ষ',
      en: 'Pending local clinician and Bangla/English review before public launch',
    },
    checkedOn: '2026-11-21',
  },
  prevention: {
    id: 'prevention-practice-v1',
    version: '2026.11-draft-clinician-pending',
    sourceLabel: {
      bn: 'WHO ও DGHS জলাতঙ্ক প্রতিরোধ ও সচেতনতা নির্দেশিকা',
      en: 'WHO & DGHS rabies prevention guidance',
    },
    sourceUrl: 'https://dghs.gov.bd/pages/notices/6922df21dbfbab28ce06dc12',
    reviewerStatus: {
      bn: 'ক্লিনিক্যাল ও ভাষাগত পর্যালোচনা চলমান',
      en: 'Clinical and language review pending',
    },
    checkedOn: '2026-11-21',
  },
};

export const UI_COPY = {
  bn: {
    brand: 'BiteReady',
    skipToMain: 'মূল অংশে যান',
    mainNavLabel: 'প্রধান নেভিগেশন',
    languageGroupLabel: 'ভাষা নির্বাচন',
    nav: {
      action: 'করণীয়',
      care: 'চিকিৎসাকেন্দ্র',
      followup: 'পরবর্তী ভিজিট',
      prevention: 'প্রতিরোধ',
    },
    staffNav: 'কর্মী পোর্টাল',
    offlineBanner:
      'ইন্টারনেট সংযোগ নেই। সংরক্ষিত করণীয় নির্দেশনা ও আগে লোড হওয়া কেন্দ্রের তথ্য দেখা যাচ্ছে। মানচিত্র ও ভয়েসের জন্য ইন্টারনেট প্রয়োজন।',
    urgentTitle: 'জরুরি সহায়তা',
    emergencyLink: 'জীবনঝুঁকি বা গভীর রক্তপাত থাকলে ৯৯৯ নম্বরে কল করুন',
    healthHotline: 'স্বাস্থ্য পরামর্শ: স্বাস্থ্য বাতায়ন ১৬২৬৩',
    actionHeading: 'কুকুর কামড়েছে বা আঁচড় দিয়েছে?',
    actionSubheading:
      'কোনো অপেক্ষা বা লগইন ছাড়াই নিচের তাৎক্ষণিক ধাপগুলো অনুসরণ করুন।',
    actionSteps: [
      {
        title: '১. অবিলম্বে সাবান ও প্রবহমান পানি দিয়ে অন্তত ১৫ মিনিট ক্ষত ধুয়ে ফেলুন',
        detail:
          'কলের প্রবহমান পরিষ্কার পানি ও সাধারণ সাবান দিয়ে ক্ষত বা আঁচড়ের জায়গা ভালোভাবে ধুয়ে নিন। রক্ত না বের হলেও বা শুধু আঁচড় লাগলেও ধুতে হবে।',
      },
      {
        title: '২. যত দ্রুত সম্ভব চিকিৎসকের মূল্যায়ন নিন',
        detail:
          'কামড়, আঁচড়, বা চোখ-মুখ-কাটা ত্বকে কুকুরের লালা লাগলে দেরি না করে চিকিৎসকের কাছে যান। কী ঘটেছে বুঝতে না পারলেও পরামর্শ নিন; লক্ষণের জন্য অপেক্ষা করবেন না।',
      },
      {
        title: '৩. চিকিৎসা নির্ধারণ করবেন চিকিৎসক',
        detail:
          'জলাতঙ্কের টিকা বা ইমিউনোগ্লোবুলিন (RIG) লাগবে কি না, তা চিকিৎসক ক্ষত পরীক্ষা করে ঠিক করবেন। ক্ষতে মরিচ, হলুদ, চুন বা কোনো তেল লাগাবেন না।',
      },
    ],
    primaryCareCta: 'চিকিৎসাকেন্দ্র খুঁজুন',
    printGuidance: 'নির্দেশনা প্রিন্ট বা সেভ করুন',
    secondaryEntryHeading: 'পরবর্তী করণীয় ও অনুস্মারক',
    nextVisitCta: 'আমার পরবর্তী ভিজিট',
    nextVisitHint:
      'চিকিৎসকের দেওয়া পরবর্তী টিকা বা ফলো-আপ তারিখ এই ডিভাইসে সংরক্ষণ করুন।',
    clinicalMetaLabel: 'তথ্যের উৎস ও পর্যালোচনা অবস্থা',
    versionLabel: 'সংস্করণ',
    careHeading: 'চিকিৎসাকেন্দ্র খুঁজুন',
    coverageNotice:
      'বর্তমানে ঢাকা দিয়ে পাইলট কার্যক্রম শুরু হয়েছে এবং চট্টগ্রাম থেকে উৎসভিত্তিক কয়েকটি নথিভুক্ত কেন্দ্র রাখা হয়েছে। পূর্ণাঙ্গ জেলা-উপজেলা তালিকা এখনো যুক্ত হয়নি। কাছের বিকল্প জানতে স্বাস্থ্য বাতায়ন ১৬২৬৩ নম্বরে কল করুন।',
    originHeading: 'খোঁজার শুরু কোথা থেকে?',
    originHelper:
      'আপনি এখন যেখানে আছেন—অথবা যাঁর চিকিৎসা দরকার তিনি এখন যেখানে আছেন—সেই স্থান বেছে নিন। কামড় কোথায় লেগেছিল তার সাথে এটি গুলিয়ে ফেলবেন না।',
    useMyLocation: 'আমার অবস্থান ব্যবহার করুন',
    locating: 'আপনার অবস্থান নেওয়া হচ্ছে…',
    locationPrivacy:
      'আপনার অবস্থান শুধু আপনার এই সেশনেই দূরত্ব মাপতে ব্যবহৃত হয়; কোনো সার্ভারে সংরক্ষণ বা লগ করা হয় না।',
    locationUnavailable:
      'অবস্থান পাওয়া যায়নি। নিচের জেলা বা তালিকা থেকে কেন্দ্র দেখে সরাসরি কল করতে পারবেন।',
    districtLabel: 'জেলা / এলাকা',
    allDistricts: 'তালিকার সব জেলা (ঢাকা ও চট্টগ্রাম)',
    dhakaOnly: 'ঢাকা',
    chattogramOnly: 'চট্টগ্রাম',
    listBeforeMapLabel: 'প্রকাশিত কেন্দ্রের তালিকা',
    viewFullMap: 'পুরো মানচিত্র দেখুন',
    backToList: 'তালিকায় ফিরুন',
    mapOverviewTitle: 'কেন্দ্রের অবস্থান চিত্র',
    mapOverviewNote:
      'কেন্দ্রের নাম বেছে নিলে তালিকা ও মানচিত্র উভয় জায়গায় নির্বাচিত হিসেবে দেখাবে।',
    mapEmptyFallback: 'মানচিত্র ছাড়াই নিচের তালিকা থেকে সব তথ্য ও কল সুবিধা ব্যবহার করা যাবে।',
    selectedMarkerLabel: 'নির্বাচিত',
    distanceUnit: 'কিমি',
    straightLineLabel: 'সরলরেখায় আনুমানিক দূরত্ব (সড়কপথ নয়)',
    documentedServiceLabel: 'নথিভুক্ত সেবা',
    availabilityUnconfirmedTitle: 'কল করে নিশ্চিত হোন',
    availabilityUnconfirmedBody:
      'সেবার সময়, জলাতঙ্কের টিকার মজুত ও RIG প্রাপ্যতা এই মুহূর্তে যাচাইকৃত নয়। রওনা হওয়ার আগে সম্ভব হলে ফোন করে নিশ্চিত হোন এবং দ্রুত চিকিৎসাকেন্দ্রে যান।',
    callButton: 'কল করুন',
    directionsButton: 'দিকনির্দেশনা (Google Maps)',
    directionsExternalHint: 'বাইরের Google Maps সেবায় খুলবে',
    directionsOffline: 'দিকনির্দেশনা খুলতে ইন্টারনেট সংযোগ প্রয়োজন',
    sourcesSummary: 'তথ্যসূত্র ও যাচাই তারিখ',
    registrySource: 'স্বাস্থ্য অধিদপ্তর (DGHS) রেজিস্ট্রি',
    serviceSource: 'সেবার প্রমাণ সূত্র',
    checkedOnLabel: 'সূত্র দেখার তারিখ',
    emptyResults:
      'নির্বাচিত ফিল্টারে কোনো কেন্দ্র পাওয়া যায়নি। সব জেলা দেখুন অথবা স্বাস্থ্য বাতায়ন ১৬২৬৩ নম্বরে কল করুন।',
    followupHeading: 'আমার পরবর্তী ভিজিট',
    followupIntro:
      'চিকিৎসকের দেওয়া পরবর্তী অ্যাপয়েন্টমেন্ট বা টিকার তারিখ শুধু আপনার এই ডিভাইসে মনে রাখার জন্য লিখে রাখতে পারেন। BiteReady কোনো টিকার সূচি হিসাব করে না।',
    followupFacilityLabel: 'চিকিৎসাকেন্দ্রের নাম (যেমন: ঢাকা সংক্রামক ব্যাধি হাসপাতাল)',
    followupDateLabel: 'চিকিৎসকের দেওয়া তারিখ',
    followupNoteLabel: 'অতিরিক্ত নোট (ঐচ্ছিক, যেমন: সকাল ৯টায় যেতে বলা হয়েছে)',
    followupSave: 'ডিভাইসে সংরক্ষণ করুন',
    followupClear: 'মুছে ফেলুন',
    followupSavedTitle: 'সংরক্ষিত পরবর্তী ভিজিট',
    followupDevicePrivacy:
      'এই তথ্য শুধু আপনার এই ডিভাইসের ব্রাউজারে থাকে; সার্ভারে পাঠানো হয় না।',
    followupEmpty: 'এখনো কোনো ভিজিট সংরক্ষণ করা হয়নি।',
    preventionHeading: 'প্রতিরোধ ও আগে থেকে প্রস্তুতি',
    preventionIntro:
      'অপরিচিত কুকুরের কাছে যাবেন না। খাওয়া, ঘুমানো বা ছানাদের পাশে থাকা কুকুর থেকে দূরত্ব বজায় রাখতে শিশুদের শেখান। পোষা কুকুরকে নিয়মিত জলাতঙ্কের টিকা দিন।',
    quizLegend: 'অনুশীলন প্রশ্ন: কুকুর আঁচড় দিলে (রক্ত না বের হলেও) কী করবেন?',
    quizWait: 'রক্ত না বের হলে বাড়িতে অপেক্ষা করব',
    quizSeek: 'ক্ষত ১৫ মিনিট সাবান-পানিতে ধুয়ে দ্রুত চিকিৎসকের কাছে যাব',
    quizCorrect:
      'সঠিক। রক্ত না বের হলেও আঁচড় অবহেলা করা যাবে না—ধুয়ে দ্রুত চিকিৎসকের মূল্যায়ন নিন।',
    quizRetry:
      'সাবধান: ক্ষত অবশ্যই সাবান ও প্রবহমান পানিতে ১৫ মিনিট ধুয়ে দ্রুত চিকিৎসকের কাছে যেতে হবে; লক্ষণের অপেক্ষা করবেন না।',
    staffHeading: 'কর্মী পোর্টাল (ডিরেক্টরি ব্যবস্থাপনা)',
    staffIntro:
      'প্রকাশিত ডিরেক্টরি তথ্য আলাদা যাচাই ও অনুমোদনের মাধ্যমে প্রকাশ করা হয়। পাবলিক ব্যবহারকারী কেবল প্রকাশিত তথ্য দেখেন।',
    staffAuthNotice:
      'সম্পাদনা, খসড়া পর্যালোচনা ও প্রকাশনার জন্য পরবর্তী ধাপে কর্মী লগইন ও ভূমিকা-ভিত্তিক অনুমতি সংযুক্ত করা হবে। নিচে বর্তমান প্রকাশিত নথিভুক্ত কেন্দ্রগুলোর সংক্ষিপ্ত সারণি দেখানো হলো:',
    tableColFacility: 'প্রতিষ্ঠান ও এলাকা',
    tableColService: 'নথিভুক্ত সেবা প্রমাণ',
    tableColAvailability: 'বর্তমান প্রাপ্যতা',
    tableColChecked: 'তথ্যসূত্র তারিখ',
    tableColState: 'প্রকাশনা অবস্থা',
    statePublished: 'প্রকাশিত',
    footerWho: 'WHO জলাতঙ্ক নির্দেশনা',
    footerStaff: 'কর্মী পোর্টাল',
  },
  en: {
    brand: 'BiteReady',
    skipToMain: 'Skip to main content',
    mainNavLabel: 'Main navigation',
    languageGroupLabel: 'Language selection',
    nav: {
      action: 'What to do',
      care: 'Find care',
      followup: 'Next visit',
      prevention: 'Prevention',
    },
    staffNav: 'Staff portal',
    offlineBanner:
      'You are offline. Saved immediate guidance and previously loaded facility details remain available. Maps and voice require an internet connection.',
    urgentTitle: 'Urgent help',
    emergencyLink: 'For a life-threatening emergency or severe bleeding, call 999',
    healthHotline: 'Health advice: Health Batayan 16263',
    actionHeading: 'Dog bite or scratch?',
    actionSubheading:
      'Follow these immediate steps right away—no sign-in or setup required.',
    actionSteps: [
      {
        title: '1. Wash immediately with soap and running water for at least 15 minutes',
        detail:
          'Flush the bite or scratch thoroughly under running water using ordinary soap, even if there is no bleeding.',
      },
      {
        title: '2. Seek medical assessment as soon as possible',
        detail:
          'Go to a clinician promptly after any bite, scratch, or saliva contact with eyes, mouth, or broken skin. If unsure what happened, still seek advice—do not wait for symptoms.',
      },
      {
        title: '3. Let a clinician decide treatment',
        detail:
          'A doctor will assess whether rabies vaccine or rabies immunoglobulin (RIG) is needed. Do not apply chilli, turmeric, lime, kerosene, or herbal pastes.',
      },
    ],
    primaryCareCta: 'Find care',
    printGuidance: 'Print or save guidance',
    secondaryEntryHeading: 'Follow-up & reminders',
    nextVisitCta: 'My next visit',
    nextVisitHint:
      'Keep the follow-up date and clinic given by your clinician stored privately on this device.',
    clinicalMetaLabel: 'Guidance source and review status',
    versionLabel: 'Version',
    careHeading: 'Find care',
    coverageNotice:
      'Pilot coverage starts in Dhaka alongside source-backed reference records in Chattogram. Full district coverage is not yet included. Call Health Batayan on 16263 for closer local options.',
    originHeading: 'Where are you searching from?',
    originHelper:
      'Search from where you are now—or where the person needing care is now. Keep this separate from where the bite happened.',
    useMyLocation: 'Use my location',
    locating: 'Finding your location…',
    locationPrivacy:
      'Your location stays in this browser session only to measure distance. It is not logged or saved.',
    locationUnavailable:
      'Location is unavailable. You can still browse by district, view addresses, and call directly.',
    districtLabel: 'District / area',
    allDistricts: 'All listed districts (Dhaka & Chattogram)',
    dhakaOnly: 'Dhaka',
    chattogramOnly: 'Chattogram',
    listBeforeMapLabel: 'Published facilities',
    viewFullMap: 'Full map view',
    backToList: 'Back to list',
    mapOverviewTitle: 'Facility positions',
    mapOverviewNote:
      'Selecting a facility highlights it in both the list and map view.',
    mapEmptyFallback:
      'All facility addresses, phones, and actions remain usable without the map.',
    selectedMarkerLabel: 'Selected',
    distanceUnit: 'km',
    straightLineLabel: 'approx. straight-line distance (not road travel)',
    documentedServiceLabel: 'Documented service',
    availabilityUnconfirmedTitle: 'Call to confirm',
    availabilityUnconfirmedBody:
      'Opening hours, rabies vaccine stock, and RIG availability are not currently verified. Call ahead if possible and seek prompt care.',
    callButton: 'Call',
    directionsButton: 'Directions (Google Maps)',
    directionsExternalHint: 'Opens external Google Maps',
    directionsOffline: 'Internet needed to open Directions',
    sourcesSummary: 'Sources and verification date',
    registrySource: 'DGHS facility registry',
    serviceSource: 'Service evidence source',
    checkedOnLabel: 'Sources checked',
    emptyResults:
      'No facilities match the selected filter. Show all listed districts or call Health Batayan on 16263.',
    followupHeading: 'My next visit',
    followupIntro:
      'Save the follow-up date and clinic provided by your clinician on this device. BiteReady does not calculate vaccine schedules.',
    followupFacilityLabel: 'Facility name (e.g., Dhaka Infectious Disease Hospital)',
    followupDateLabel: 'Clinician-given date',
    followupNoteLabel: 'Notes (optional, e.g., morning clinic counter)',
    followupSave: 'Save on this device',
    followupClear: 'Delete',
    followupSavedTitle: 'Saved next visit',
    followupDevicePrivacy:
      'Stored only in this browser on your device; nothing is sent to a server.',
    followupEmpty: 'No follow-up visit saved yet.',
    preventionHeading: 'Prevention and preparedness',
    preventionIntro:
      'Avoid approaching unfamiliar dogs. Teach children to leave dogs alone when eating, sleeping, or caring for puppies. Keep pet dogs vaccinated against rabies.',
    quizLegend: 'Practice check: What should you do after a dog scratch without bleeding?',
    quizWait: 'Wait at home if there is no bleeding',
    quizSeek: 'Wash for 15 minutes with soap and water and seek prompt assessment',
    quizCorrect:
      'Correct. Never ignore a scratch even without bleeding—wash immediately and get medical assessment.',
    quizRetry:
      'Not safe: Always wash for 15 minutes with soap and running water and see a clinician promptly without waiting for symptoms.',
    staffHeading: 'Staff portal (Directory workspace)',
    staffIntro:
      'Published directory records are maintained separately from internal drafts. Public visitors see only published records.',
    staffAuthNotice:
      'Role-based authentication, draft verification, and audit logging will connect in the verification portal stage. Below is the compact table of currently published source-backed records:',
    tableColFacility: 'Facility & district',
    tableColService: 'Documented service evidence',
    tableColAvailability: 'Current availability',
    tableColChecked: 'Checked on',
    tableColState: 'Publication',
    statePublished: 'Published',
    footerWho: 'WHO rabies guidance',
    footerStaff: 'Staff portal',
  },
} as const;
