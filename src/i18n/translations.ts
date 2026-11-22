export type Language = 'bn' | 'en';
export type Screen = 'action' | 'care' | 'followup' | 'insights' | 'staff' | 'admin';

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
    version: '2026.11-staging-draft',
    sourceLabel: {
      bn: 'স্বাস্থ্য অধিদপ্তর (DGHS) জাতীয় পশুর কামড় ব্যবস্থাপনা নির্দেশিকা ও WHO জলাতঙ্ক তথ্যপত্র',
      en: 'Bangladesh DGHS Animal Bite Guideline & WHO Rabies Fact Sheet',
    },
    sourceUrl: 'https://www.who.int/news-room/fact-sheets/detail/rabies/',
    reviewerStatus: {
      bn: 'স্টেজিং খসড়া — লাইভ প্রকাশের আগে বাংলাদেশি চিকিৎসক ও ভাষা পর্যালোচনা সাপেক্ষ',
      en: 'Staging draft — pending local clinician and language review before public launch',
    },
    checkedOn: '2026-11-21',
  },
  prevention: {
    id: 'prevention-practice-v1',
    version: '2026.11-staging-draft',
    sourceLabel: {
      bn: 'WHO ও DGHS জলাতঙ্ক প্রতিরোধ ও সচেতনতা নির্দেশিকা',
      en: 'WHO & DGHS rabies prevention guidance',
    },
    sourceUrl: 'https://dghs.gov.bd/pages/notices/6922df21dbfbab28ce06dc12',
    reviewerStatus: {
      bn: 'ক্লিনিক্যাল ও ভাষাগত পর্যালোচনা সাপেক্ষ',
      en: 'Pending clinical and language review',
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
    stagingNotice: 'স্টেজিং সংস্করণ · ক্লিনিক্যাল ও অপারেশনাল অনুমোদন অপেক্ষমাণ',
    nav: {
      action: 'করণীয়',
      care: 'চিকিৎসাকেন্দ্র',
      followup: 'পরবর্তী ভিজিট',
      insights: 'তথ্যচিত্র',
    },
    offlineBanner:
      'ইন্টারনেট সংযোগ নেই। সংরক্ষিত করণীয় নির্দেশনা ও আগে লোড হওয়া কেন্দ্রের তথ্য দেখা যাচ্ছে। মানচিত্র ও ভয়েস নেভিগেশনের জন্য ইন্টারনেট প্রয়োজন।',
    emergencyCompact: 'জীবনঝুঁকি বা গভীর রক্তপাত থাকলে ৯৯৯ নম্বরে কল করুন',
    healthHotline: 'স্বাস্থ্য বাতায়ন ১৬২৬৩',
    actionHeading: 'কুকুর কামড়েছে বা আঁচড় দিয়েছে?',
    washIllustrationLabel:
      'সাবান ও প্রবহমান কলের পানিতে ক্ষত ১৫ মিনিট ধোয়ার সহজ চিত্র',
    step1Title: '১. অবিলম্বে সাবান ও প্রবহমান পানি দিয়ে অন্তত ১৫ মিনিট ক্ষত ধুয়ে ফেলুন',
    step1Detail:
      'রক্ত না বের হলেও বা শুধু আঁচড় লাগলেও দেরি না করে কলের প্রবহমান পানি ও সাধারণ সাবান দিয়ে ভালোভাবে ধুয়ে নিন।',
    primaryCareCta: 'চিকিৎসাকেন্দ্র খুঁজুন',
    otherStepsHeading: 'ধোয়ার পরপরই পরবর্তী করণীয়',
    otherSteps: [
      {
        title: '২. যত দ্রুত সম্ভব চিকিৎসকের মূল্যায়ন নিন',
        detail:
          'কামড়, আঁচড়, বা চোখ-মুখ-কাটা ত্বকে কুকুরের লালা লাগলে দ্রুত চিকিৎসকের কাছে যান। কী ঘটেছে নিশ্চিত না হলেও পরামর্শ নিন; লক্ষণের জন্য অপেক্ষা করবেন না।',
      },
      {
        title: '৩. চিকিৎসা নির্ধারণ করবেন চিকিৎসক',
        detail:
          'জলাতঙ্কের টিকা বা ইমিউনোগ্লোবুলিন (RIG) লাগবে কি না তা চিকিৎসক ঠিক করবেন। ক্ষতে মরিচ, হলুদ, চুন, কেরোসিন বা কোনো তেল লাগাবেন না।',
      },
    ],
    printGuidance: 'নির্দেশনা প্রিন্ট বা সেভ করুন',
    nextVisitEntry: 'আমার পরবর্তী ভিজিট',
    nextVisitHint: 'চিকিৎসকের দেওয়া ফলো-আপ তারিখ ডিভাইসে সংরক্ষণ করুন',
    clinicalDisclosureSummary: 'তথ্যসূত্র, সংস্করণ ও পর্যালোচনা অবস্থা',
    clinicalSourceLabel: 'সূত্র',
    clinicalVersionLabel: 'সংস্করণ',
    clinicalStatusLabel: 'অবস্থা',
    careHeading: 'চিকিৎসাকেন্দ্র খুঁজুন',
    coverageNotice:
      '১৩টি উৎসভিত্তিক কেন্দ্র নথিভুক্ত — ঢাকা, চট্টগ্রাম, ময়মনসিংহ, রাজশাহী, রংপুর, খুলনা ও বরিশাল। ⚠ জাতীয় টিকা সংকট চলমান — যাওয়ার আগে ফোন করুন। আরও কাছের কেন্দ্র: স্বাস্থ্য বাতায়ন ১৬২৬৩।',
    originHeading: 'খোঁজার শুরু কোথা থেকে?',
    originHelper:
      'রোগী এখন যেখানে আছেন সেই স্থান বেছে নিন—কামড় লাগার স্থানের সাথে এটি আলাদা রাখুন।',
    originModeGps: 'বর্তমান অবস্থান (GPS)',
    originModeArea: 'এলাকা বেছে নিন',
    originModePin: 'অন্যের জন্য পিন দিন',
    useMyLocation: 'আমার অবস্থান ব্যবহার করুন',
    locating: 'অবস্থান নেওয়া হচ্ছে…',
    chooseAreaLabel: 'এলাকা নির্বাচন করুন',
    chooseAreaPlaceholder: 'একটি এলাকা বেছে নিন…',
    dropPinHelper:
      'মানচিত্রে ক্লিক করে শুরুর পিন বসান অথবা ঢাকা / চট্টগ্রাম বেছে শুরু করুন (রোগীর ঠিকানা সার্ভারে বা URL-এ যায় না)।',
    dropPinDhakaCenter: 'ঢাকা কেন্দ্র (শাহবাগ)',
    dropPinCtgCenter: 'চট্টগ্রাম কেন্দ্র',
    clearOriginButton: 'শুরুর স্থান মুছুন',
    radiusLabel: 'খোঁজার ব্যাসার্ধ',
    locationPrivacy:
      'অবস্থান শুধু এই ব্রাউজার সেশনে থাকে; URL বা সার্ভারে সংরক্ষিত হয় না।',
    locationUnavailable:
      'অবস্থান পাওয়া যায়নি। নিচের তালিকা থেকে এলাকা বা জেলা বেছে নিন।',
    districtLabel: 'জেলা ফিল্টার',
    allDistricts: 'সব প্রকাশিত জেলা',
    dhakaOnly: 'ঢাকা',
    chattogramOnly: 'চট্টগ্রাম',
    listTabLabel: 'তালিকা',
    mapTabLabel: 'মানচিত্র',
    listCountLabel: 'কাছের প্রকাশিত কেন্দ্র',
    primaryMatchBadge: '১ম সুপারিশকৃত (নিকটতম)',
    backupMatchBadge: 'স্থানীয় বিকল্প',
    noLocalBackupTitle: 'এই এলাকায় দ্বিতীয় যাচাইকৃত বিকল্প এখনো যুক্ত হয়নি',
    noLocalBackupBody:
      'দূরবর্তী অন্য জেলার কেন্দ্র স্বয়ংক্রিয়ভাবে বিকল্প হিসেবে দেখানো হয়নি। কাছের সরকারি বিকল্প জানতে স্বাস্থ্য বাতায়ন ১৬২৬৩ নম্বরে কল করুন।',
    callChecklistTitle: 'কল করলে কী জিজ্ঞাসা করবেন',
    callChecklistItems: [
      'এখন জলাতঙ্ক মূল্যায়ন ও টিকাদান কাউন্টার খোলা আছে কি না',
      'আজকে জলাতঙ্ক টিকা (TCV) মজুত আছে কি না',
      'চিকিৎসক বললে ইমিউনোগ্লোবুলিন (RIG) এখানে পাওয়া যায় কি না',
    ],
    roadEstimateLabel: 'আনুমানিক সড়কপথ',
    minutesUnit: 'মিনিট',
    mapOverviewTitle: 'কেন্দ্রের অবস্থান',
    mapOverviewNote:
      'তালিকা ও মানচিত্রের নির্বাচন একসাথে কাজ করে। শুরুর পিন মোডে মানচিত্রে ক্লিক করে স্থান ঠিক করা যায়।',
    mapEmptyFallback: 'মানচিত্র ছাড়াও নিচের তালিকা থেকে কল ও ঠিকানা দেখা যাবে।',
    selectedMarkerLabel: 'নির্বাচিত কেন্দ্র',
    distanceUnit: 'কিমি',
    straightLineLabel: 'সরলরেখায় দূরত্ব (সড়কপথ নয়)',
    documentedServiceLabel: 'নথিভুক্ত সেবা',
    availabilityUnconfirmedTitle: 'কল করে নিশ্চিত হোন',
    availabilityUnconfirmedBody:
      'সময়সূচি, টিকার মজুত ও RIG প্রাপ্যতা যাচাইকৃত নয়। রওনা হওয়ার আগে কল করুন এবং দ্রুত চিকিৎসা নিন।',
    callButton: 'কল করুন',
    directionsButton: 'দিকনির্দেশনা',
    directionsExternalHint: 'Google Maps-এ খুলবে',
    directionsOffline: 'দিকনির্দেশনায় ইন্টারনেট প্রয়োজন',
    mapFallbackOffline:
      'ইন্টারনেট সংযোগ না থাকায় Google সড়ক মানচিত্র লোড করা যায়নি; নিচের অফলাইন অবস্থান চিত্র, ঠিকানা ও ফোন নম্বর সম্পূর্ণ কার্যকর আছে।',
    mapFallbackUnavailable:
      'ইন্টারনেট বা মানচিত্র কী সমস্যার কারণে সড়ক মানচিত্র সাময়িকভাবে লোড হয়নি; অবস্থান চিত্র, ঠিকানা ও দিকনির্দেশনা লিংক ব্যবহার করা যাবে।',
    entrancePinLabel: 'যাচাইকৃত রোগী প্রবেশপথ',
    generalPinLabel: 'সাধারণ কেন্দ্র পিন (ভিতরে কাউন্টার/সাইনবোর্ড দেখে নিন)',
    afterHoursLabel: 'অফিস সময়ের পর',
    shareFacilityButton: 'কেন্দ্র শেয়ার করুন',
    shareCopied: 'ঠিকানা ও লিংক কপি হয়েছে (আপনার অবস্থান ছাড়াই)',
    cannotHelpButton: 'এই কেন্দ্র সাহায্য করতে পারেনি',
    cannotHelpTitle: 'তাৎক্ষণিক বিকল্প ও সমস্যা জানান',
    cannotHelpBody:
      'এই কেন্দ্র বন্ধ থাকলে বা সেবা না পেলে দেরি না করে নিচের বিকল্পে কল করুন। তথ্যগত ভুল থাকলে যাচাই দলের কাছে জানাতে পারেন।',
    cannotHelpCallBackup: 'স্থানীয় বিকল্প কল করুন',
    cannotHelpExpandRadius: 'খোঁজার ব্যাসার্ধ ৫০ কিমি পর্যন্ত বাড়ান',
    reportIssueHeading: 'তথ্য সংশোধনের অনুরোধ (কর্মী দ্বারা পর্যালোচিত)',
    reportReasonLabel: 'সমস্যার ধরন',
    reportReasons: {
      CLOSED: 'কেন্দ্র বা কাউন্টার বন্ধ পাওয়া গেছে',
      REDIRECTED: 'অন্য হাসপাতালে যেতে বলা হয়েছে',
      UNREACHABLE_PHONE: 'ফোন নম্বর বন্ধ বা রিসিভ হয়নি',
      INCORRECT_ENTRANCE: 'মানচিত্র পিন বা প্রবেশপথ সঠিক নয়',
      STOCK_MISMATCH: 'টিকা বা RIG প্রাপ্যতার তথ্যে অমিল',
      OTHER: 'অন্যান্য সমস্যা',
    },
    reportNoteLabel: 'সংক্ষিপ্ত বিবরণ (ঐচ্ছিক, সর্বোচ্চ ৪০০ অক্ষর)',
    reportNotePrivacy:
      'সতর্কতা: রোগীর নাম, ব্যক্তিগত ফোন বা আপনার বর্তমান অবস্থান লিখবেন না।',
    reportSubmitButton: 'যাচাইয়ের জন্য পাঠান',
    reportSubmitting: 'পাঠানো হচ্ছে…',
    reportSuccess: 'বার্তাটি কর্মী দলের পর্যালোচনায় যুক্ত হয়েছে।',
    reportOfflineError:
      'রিপোর্ট পাঠানো যায়নি (অফলাইন বা সংযোগ সমস্যা)। জরুরি পরামর্শের জন্য ১৬২৬৩ নম্বরে কল করুন।',
    sourcesSummary: 'তথ্যসূত্র ও যাচাই তারিখ',
    registrySource: 'DGHS প্রতিষ্ঠান রেজিস্ট্রি',
    serviceSource: 'সেবার প্রমাণ সূত্র',
    checkedOnLabel: 'সূত্র দেখার তারিখ',
    emptyResults:
      'নির্বাচিত ব্যাসার্ধ বা জেলায় কোনো কেন্দ্র পাওয়া যায়নি। ব্যাসার্ধ বাড়ান বা ১৬২৬৩ নম্বরে কল করুন।',
    followupHeading: 'পরবর্তী ভিজিট',
    followupIntro:
      'চিকিৎসকের দেওয়া পরবর্তী ভিজিটের তারিখ ও কেন্দ্র শুধু আপনার এই ডিভাইসে মনে রাখার জন্য সংরক্ষণ করুন। BiteReady কোনো টিকার সূচি হিসাব করে না।',
    followupAddButton: 'ভিজিট যোগ করুন',
    followupEditButton: 'সম্পাদনা করুন',
    followupClearButton: 'মুছে ফেলুন',
    followupCancelButton: 'বাতিল করুন',
    followupFacilityLabel: 'চিকিৎসাকেন্দ্রের নাম',
    followupDateLabel: 'চিকিৎসকের দেওয়া তারিখ',
    followupNoteLabel: 'নোট (ঐচ্ছিক, যেমন: সকাল ৯টায় কাউন্টার-২)',
    followupSaveButton: 'সংরক্ষণ করুন',
    followupSavedHeading: 'সংরক্ষিত অ্যাপয়েন্টমেন্ট',
    followupEmptyText:
      'এখনো কোনো পরবর্তী ভিজিট সংরক্ষিত নেই। চিকিৎসক তারিখ দিলে তা এখানে লিখে রাখতে পারেন।',
    followupDevicePrivacy:
      'তথ্য শুধু আপনার ব্রাউজারে থাকে; সার্ভারে পাঠানো বা শেয়ার করা হয় না।',
    followupStorageError:
      'এই ব্রাউজারে সংরক্ষণ করা যায়নি (স্টোরেজ ব্লক থাকতে পারে)। দয়া করে তারিখটি কাগজে বা ফোনের ক্যালেন্ডারে লিখে রাখুন।',
    insightsHeading: 'তথ্যচিত্র ও প্রতিরোধ',
    insightsIntro:
      'বাংলাদেশে জলাতঙ্ক ও কামড় পরবর্তী সেবার সরকারি ও গবেষণামূলক তথ্য, এবং আগে থেকে প্রস্তুতি ও প্রতিরোধ পাঠ।',
    insightsAccessTitle: '১. সেবাপ্রাপ্তি ও ডিরেক্টরি কভারেজ',
    insightsAccessBody:
      'পাইলট পর্যায়ে ঢাকার তথ্য যাচাই অগ্রাধিকার পাচ্ছে এবং চট্টগ্রামের উৎসভিত্তিক রেফারেন্স রাখা হয়েছে। পূর্ণাঙ্গ জেলা-উপজেলা কভারেজ এখনো প্রক্রিয়াধীন।',
    insightsAccessAction: 'চিকিৎসাকেন্দ্র দেখুন',
    insightsTrendsTitle: '২. নথিভুক্ত প্রবণতা (DGHS ও WHO)',
    insightsChartToggle: 'চার্ট',
    insightsTableToggle: 'সারণি',
    insightsTrendsPending:
      'DGHS স্বাস্থ্য বুলেটিন ২০২৩/২০২৪ ও WHO GHO ঐতিহাসিক উপাত্ত যাচাই ও যুক্ত করা হচ্ছে। অনুমানভিত্তিক বা অসমর্থিত সংখ্যা দেখানো হয়নি।',
    insightsUpdatesTitle: '৩. সাম্প্রতিক উৎস ও প্রকাশনা',
    insightsUpdatesItems: [
      {
        date: '২০২৬-১১-২১',
        scope: 'ঢাকা ও চট্টগ্রাম (উৎসভিত্তিক)',
        title: 'তিনটি রেজিস্ট্রি-যাচাইকৃত রেফারেল কেন্দ্র যুক্ত করা হয়েছে (সময় ও মজুত পৃথক যাচাই সাপেক্ষ)।',
      },
      {
        date: '২০২৬-১১-২১',
        scope: 'জাতীয় নির্দেশিকা',
        title: 'DGHS জাতীয় পশুর কামড় নির্দেশিকা ও WHO জলাতঙ্ক তথ্যপত্রের রেফারেন্স যাচাই করা হয়েছে।',
      },
    ],
    learnTitle: '৪. প্রতিরোধ ও অনুশীলন (Learn)',
    preventionIntro:
      'অপরিচিত কুকুরের কাছে যাবেন না। খাওয়া, ঘুমানো বা ছানাদের পাশে থাকা কুকুর থেকে দূরত্ব বজায় রাখতে শিশুদের শেখান। পোষা কুকুরকে নিয়মিত জলাতঙ্কের টিকা দিন।',
    quizLegend: 'অনুশীলন প্রশ্ন: কুকুর আঁচড় দিলে (রক্ত না বের হলেও) কী করবেন?',
    quizWait: 'রক্ত না বের হলে বাড়িতে অপেক্ষা করব',
    quizSeek: 'ক্ষত ১৫ মিনিট সাবান-পানিতে ধুয়ে দ্রুত চিকিৎসকের কাছে যাব',
    quizCorrect:
      'সঠিক। রক্ত না বের হলেও আঁচড় অবহেলা করা যাবে না—ধুয়ে দ্রুত চিকিৎসকের মূল্যায়ন নিন।',
    quizRetry:
      'সাবধান: ক্ষত অবশ্যই সাবান ও প্রবহমান পানিতে ১৫ মিনিট ধুয়ে দ্রুত চিকিৎসকের কাছে যেতে হবে; লক্ষণের অপেক্ষা করবেন না।',
    staffHeading: 'কর্মী পোর্টাল (সুরক্ষিত প্রবেশ)',
    staffGateNotice:
      'ডিরেক্টরি সম্পাদনা, খসড়া যাচাই ও প্রকাশনা কেবল অনুমোদিত কর্মীদের সাইন-ইনের পর চালু হবে। পাবলিক ব্যবহারকারীরা কেবল প্রকাশিত তথ্য দেখেন।',
    staffSignInPlaceholder:
      'পরবর্তী ধাপে Firebase Authentication ও Firestore নিরাপত্তা নিয়ম যুক্ত করে এখান থেকে সাইন-ইন ও প্রকাশনা চালু করা হবে।',
    footerWho: 'WHO জলাতঙ্ক নির্দেশনা',
    footerDghs: 'DGHS নির্দেশিকা',
    footerStaff: 'কর্মী পোর্টাল',
  },
  en: {
    brand: 'BiteReady',
    skipToMain: 'Skip to main content',
    mainNavLabel: 'Main navigation',
    languageGroupLabel: 'Language selection',
    stagingNotice: 'Staging build · Clinical and operational approvals pending',
    nav: {
      action: 'What to do',
      care: 'Find care',
      followup: 'Next visit',
      insights: 'Insights',
    },
    offlineBanner:
      'You are offline. Saved immediate guidance and previously loaded facility details remain available. Maps and voice navigation require internet access.',
    emergencyCompact: 'Life-threatening emergency or severe bleeding: call 999',
    healthHotline: 'Health Batayan 16263',
    actionHeading: 'Dog bite or scratch?',
    washIllustrationLabel:
      'Simple diagram showing 15-minute wound washing under running tap water with soap',
    step1Title: '1. Wash immediately with soap and running water for at least 15 minutes',
    step1Detail:
      'Flush the bite or scratch thoroughly under running tap water with ordinary soap right away, even if there is no bleeding.',
    primaryCareCta: 'Find care',
    otherStepsHeading: 'Right after washing',
    otherSteps: [
      {
        title: '2. Seek medical assessment as soon as possible',
        detail:
          'See a clinician promptly after any bite, scratch, or saliva contact with eyes, mouth, or broken skin. Even if unsure what happened, seek advice—do not wait for symptoms.',
      },
      {
        title: '3. Let a clinician decide treatment',
        detail:
          'A clinician determines whether rabies vaccine or immunoglobulin (RIG) is needed. Never apply chilli, turmeric, lime, kerosene, or herbal oils to the wound.',
      },
    ],
    printGuidance: 'Print or save guidance',
    nextVisitEntry: 'My next visit',
    nextVisitHint: 'Save your clinician-given follow-up date on this device',
    clinicalDisclosureSummary: 'Sources, version, and review status',
    clinicalSourceLabel: 'Source',
    clinicalVersionLabel: 'Version',
    clinicalStatusLabel: 'Status',
    careHeading: 'Find care',
    coverageNotice:
      '13 source-backed facilities listed across Dhaka, Chattogram, Mymensingh, Rajshahi, Rangpur, Khulna & Barishal. ⚠ Nationwide vaccine shortage ongoing — call before travelling to any facility. For closer options: Health Batayan 16263.',
    originHeading: 'Where are you searching from?',
    originHelper:
      'Choose where the person needing care is now—keep this distinct from where the bite occurred.',
    originModeGps: 'Current location (GPS)',
    originModeArea: 'Choose an area',
    originModePin: 'Drop pin for someone else',
    useMyLocation: 'Use my location',
    locating: 'Finding your location…',
    chooseAreaLabel: 'Choose area',
    chooseAreaPlaceholder: 'Select a neighbourhood or area…',
    dropPinHelper:
      'Click on the overview map to place a starting pin, or jump to Dhaka / Chattogram (coordinates never leave this browser).',
    dropPinDhakaCenter: 'Dhaka centre (Shahbagh)',
    dropPinCtgCenter: 'Chattogram centre',
    clearOriginButton: 'Clear starting point',
    radiusLabel: 'Search radius',
    locationPrivacy:
      'Coordinates stay in this session only and are never saved in URLs or sent to servers.',
    locationUnavailable:
      'Location is unavailable. Choose an area or district below.',
    districtLabel: 'District filter',
    allDistricts: 'All published districts',
    dhakaOnly: 'Dhaka',
    chattogramOnly: 'Chattogram',
    listTabLabel: 'List',
    mapTabLabel: 'Map',
    listCountLabel: 'Nearby published facilities',
    primaryMatchBadge: 'Primary match (nearest)',
    backupMatchBadge: 'Local backup',
    noLocalBackupTitle: 'No second verified local backup in this search area yet',
    noLocalBackupBody:
      'Distant facilities from other divisions are never promoted as local backups. Call Health Batayan on 16263 for closer public options.',
    callChecklistTitle: 'What to ask when you call',
    callChecklistItems: [
      'Whether the rabies assessment & OPD counter is open right now',
      'Whether rabies vaccine (TCV) is in stock today',
      'Whether Rabies Immunoglobulin (RIG) is available if prescribed',
    ],
    roadEstimateLabel: 'Estimated road travel',
    minutesUnit: 'min',
    mapOverviewTitle: 'Facility overview',
    mapOverviewNote:
      'Selection stays synced with the list. In Drop Pin mode, click on the map to place a starting point.',
    mapEmptyFallback:
      'All facility addresses, phones, and actions remain usable without the map.',
    selectedMarkerLabel: 'Selected facility',
    distanceUnit: 'km',
    straightLineLabel: 'straight-line distance (not road travel)',
    documentedServiceLabel: 'Documented service',
    availabilityUnconfirmedTitle: 'Call to confirm',
    availabilityUnconfirmedBody:
      'Opening hours, rabies vaccine stock, and RIG availability are not currently verified. Call ahead if possible and seek prompt care.',
    callButton: 'Call',
    directionsButton: 'Directions',
    directionsExternalHint: 'Opens Google Maps',
    directionsOffline: 'Internet needed for Directions',
    mapFallbackOffline:
      'You are offline, so Google street map tiles are paused. The offline locator diagram, phones, and addresses below remain fully usable.',
    mapFallbackUnavailable:
      'Interactive street map could not load right now. The fallback locator diagram, phones, addresses, and external Google Maps links remain usable.',
    entrancePinLabel: 'Verified patient entrance pin',
    generalPinLabel: 'General facility pin (check clinic counter signs inside)',
    afterHoursLabel: 'After hours',
    shareFacilityButton: 'Share facility',
    shareCopied: 'Copied facility link (without your location)',
    cannotHelpButton: 'This facility couldn’t help',
    cannotHelpTitle: 'Immediate alternatives & report issue',
    cannotHelpBody:
      'If this facility was closed or unable to help, contact a backup right away. You can also submit a private listing-issue note for staff review.',
    cannotHelpCallBackup: 'Call local backup',
    cannotHelpExpandRadius: 'Expand search radius to 50 km',
    reportIssueHeading: 'Report facility listing issue (staff moderated)',
    reportReasonLabel: 'What went wrong?',
    reportReasons: {
      CLOSED: 'Facility or rabies counter was closed',
      REDIRECTED: 'Patient was redirected elsewhere',
      UNREACHABLE_PHONE: 'Listed phone unreachable',
      INCORRECT_ENTRANCE: 'Map pin or patient entrance inaccurate',
      STOCK_MISMATCH: 'Vaccine or RIG availability did not match listing',
      OTHER: 'Other listing issue',
    },
    reportNoteLabel: 'Short note (optional, max 400 characters)',
    reportNotePrivacy:
      'Privacy notice: Do not enter patient names, personal phone numbers, or your current location.',
    reportSubmitButton: 'Send for staff review',
    reportSubmitting: 'Sending…',
    reportSuccess: 'Thank you — queued for staff verification.',
    reportOfflineError:
      'Could not send report (offline or connection issue). Call Health Batayan 16263 for immediate referral.',
    sourcesSummary: 'Sources and verification date',
    registrySource: 'DGHS facility registry',
    serviceSource: 'Service evidence source',
    checkedOnLabel: 'Sources checked',
    emptyResults:
      'No published facilities match this radius or district filter. Expand the radius or call Health Batayan on 16263.',
    followupHeading: 'Next visit',
    followupIntro:
      'Record the follow-up date and clinic provided by your clinician on this device. BiteReady does not calculate treatment schedules.',
    followupAddButton: 'Add a visit',
    followupEditButton: 'Edit',
    followupClearButton: 'Delete',
    followupCancelButton: 'Cancel',
    followupFacilityLabel: 'Facility name',
    followupDateLabel: 'Clinician-given date',
    followupNoteLabel: 'Note (optional, e.g., morning OPD counter)',
    followupSaveButton: 'Save visit',
    followupSavedHeading: 'Saved appointment',
    followupEmptyText:
      'No follow-up visit saved on this device yet. Add the date given by your clinician when ready.',
    followupDevicePrivacy:
      'Saved only in this browser; never uploaded or shared.',
    followupStorageError:
      'Could not save to browser storage (storage may be blocked). Please note your appointment date on paper or in your calendar app.',
    insightsHeading: 'Insights & prevention',
    insightsIntro:
      'Verified public-health evidence for Bangladesh, service coverage updates, and preparedness learning.',
    insightsAccessTitle: '1. Access to care & coverage',
    insightsAccessBody:
      'Pilot directory verification focuses on Dhaka first, preserving source-backed reference facilities in Chattogram. Full national district-upazila coverage is not yet included.',
    insightsAccessAction: 'Open Find care',
    insightsTrendsTitle: '2. Reported trends (DGHS & WHO)',
    insightsChartToggle: 'Chart',
    insightsTableToggle: 'Table',
    insightsTrendsPending:
      'Historical observations from DGHS Health Bulletins (2023/2024) and WHO GHO are being verified and checked before chart publication. No unverified or invented numbers are displayed.',
    insightsUpdatesTitle: '3. Recent updates & sources',
    insightsUpdatesItems: [
      {
        date: '2026-11-21',
        scope: 'Dhaka & Chattogram (source-backed)',
        title: 'Three DGHS registry-verified referral records included (hours and stocks remain subject to live confirmation).',
      },
      {
        date: '2026-11-21',
        scope: 'National guidance',
        title: 'Referenced Bangladesh DGHS Animal Bite Guideline and WHO rabies fact sheet.',
      },
    ],
    learnTitle: '4. Learn: prevention & practice check',
    preventionIntro:
      'Avoid approaching unfamiliar dogs. Teach children to give dogs space when eating, sleeping, or caring for puppies. Keep pet dogs vaccinated against rabies.',
    quizLegend: 'Practice check: What should you do after a dog scratch without bleeding?',
    quizWait: 'Wait at home if there is no bleeding',
    quizSeek: 'Wash for 15 minutes with soap and water and seek prompt assessment',
    quizCorrect:
      'Correct. Never ignore a scratch even without bleeding—wash immediately and seek medical assessment.',
    quizRetry:
      'Not safe: Always wash for 15 minutes with soap and running water and see a clinician promptly without waiting for symptoms.',
    staffHeading: 'Staff portal (Protected access)',
    staffGateNotice:
      'Directory editing, draft review, and publication require authenticated staff access. Public visitors see published records only.',
    staffSignInPlaceholder:
      'Staff Google Sign-In, role-based permissions, and live Firestore publishing are wired in Stage 2.',
    footerWho: 'WHO rabies guidance',
    footerDghs: 'DGHS guideline',
    footerStaff: 'Staff portal',
  },
} as const;
