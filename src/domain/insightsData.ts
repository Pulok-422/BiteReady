/**
 * Verified epidemiological data for the BiteReady Insights tab.
 * All figures are source-backed. Sources cited inline.
 * Last updated: 2026-11-22
 */

export interface YearlyDeaths {
  year: number;
  deaths: number;
  source: string;
  note?: string;
}

export interface YearlyPEP {
  year: number;
  idh: number;
  national?: number;
  source: string;
}

export interface DistrictBurden {
  district: string;
  deaths: number; // 2013–2015 period
}

export interface ShortageDistrict {
  district: string;
  division: string;
  facility: string;
  period: string;
  severity: 'confirmed' | 'reported';
  source: string;
}

export interface RegionalComparison {
  country: string;
  deaths: number;
  year: number;
  population_m: number; // millions
}

export interface NewsArticle {
  id: string;
  titleEn: string;
  titleBn?: string;
  source: string;
  date: string; // YYYY-MM-DD
  url: string;
  thumbnailUrl?: string;
  summaryEn: string;
  tag: 'shortage' | 'deaths' | 'policy' | 'science' | 'alert';
}

/**
 * IDH Dhaka deaths series – most reliable consistent source.
 * 2010–2025: IDH / NRPCC registry (Prothom Alo / PMC7016137).
 * 2026 partial: 19 deaths in first 2.5 months (by 17 Mar 2026, Prothom Alo).
 */
export const YEARLY_DEATHS: YearlyDeaths[] = [
  { year: 2010, deaths: 322, source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7016137/', note: 'MDV programme launched' },
  { year: 2012, deaths: 285, source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7016137/' },
  { year: 2014, deaths: 196, source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7016137/' },
  { year: 2016, deaths: 128, source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7016137/' },
  { year: 2018, deaths: 86,  source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7016137/' },
  { year: 2020, deaths: 61,  source: 'https://www.researchsquare.com/article/rs-3201454/v3', note: 'COVID trough' },
  { year: 2022, deaths: 44,  source: 'https://en.prothomalo.com/bangladesh/vyw9963z06' },
  { year: 2023, deaths: 42,  source: 'https://en.prothomalo.com/bangladesh/vyw9963z06' },
  { year: 2024, deaths: 58,  source: 'https://en.prothomalo.com/bangladesh/2p8fyo5lmj', note: 'MDV halted' },
  { year: 2025, deaths: 59,  source: 'https://en.prothomalo.com/bangladesh/2p8fyo5lmj' },
  { year: 2026, deaths: 25,  source: 'https://www.thedailystar.net/opinion/views/news/the-rabies-crisis-demands-science-based-response-not-panic-4181656', note: 'Partial — 25 by mid-May 2026; 19 by 17 Mar (Prothom Alo)' },
];

/**
 * PEP recipients at IDH (national referral centre, Mohakhali Dhaka).
 * National figure is approximate from DGHS/media where available.
 * 2026: 36,751 at IDH by 17 March 2026 (Prothom Alo).
 */
export const YEARLY_PEP: YearlyPEP[] = [
  { year: 2022, idh: 72000,  national: 451000, source: 'https://en.prothomalo.com/bangladesh/vyw9963z06' },
  { year: 2023, idh: 94380,  national: 500000, source: 'https://en.prothomalo.com/bangladesh/vyw9963z06' },
  { year: 2024, idh: 122263, national: undefined, source: 'https://en.prothomalo.com/bangladesh/2p8fyo5lmj' },
  { year: 2025, idh: 146243, national: undefined, source: 'https://en.prothomalo.com/bangladesh/2p8fyo5lmj' },
];

/** District-level deaths 2013–2015, ranked (from Rana et al. 2020 Heliyon) */
export const DISTRICT_BURDEN: DistrictBurden[] = [
  { district: 'Dhaka',              deaths: 37 },
  { district: 'Manikganj',          deaths: 28 },
  { district: 'Comilla',            deaths: 20 },
  { district: 'Narayanganj',        deaths: 17 },
  { district: 'Brahmanbaria',       deaths: 16 },
  { district: 'Gazipur',            deaths: 11 },
  { district: 'Kishoreganj',        deaths: 9  },
  { district: 'Munshiganj',         deaths: 9  },
  { district: 'Tangail',            deaths: 9  },
  { district: 'Narsingdi',          deaths: 8  },
  { district: 'Faridpur',           deaths: 7  },
  { district: 'Netrokona',          deaths: 6  },
  { district: 'Rajshahi',           deaths: 5  },
  { district: 'Other (34 districts)', deaths: 74 },
];

/** Animal bite seasonality — monthly relative share (Mymensingh S.K. Hospital) */
export const SEASONALITY_INDEX = [
  { month: 'Jan', monthBn: 'জান', index: 7.2 },
  { month: 'Feb', monthBn: 'ফেব', index: 6.8 },
  { month: 'Mar', monthBn: 'মার', index: 7.0 },
  { month: 'Apr', monthBn: 'এপ্র', index: 6.5 },
  { month: 'May', monthBn: 'মে',  index: 6.9 },
  { month: 'Jun', monthBn: 'জুন', index: 7.1 },
  { month: 'Jul', monthBn: 'জুল', index: 7.4 },
  { month: 'Aug', monthBn: 'আগ', index: 7.8 },
  { month: 'Sep', monthBn: 'সেপ', index: 9.2 },
  { month: 'Oct', monthBn: 'অক্ট', index: 11.3 },
  { month: 'Nov', monthBn: 'নভে', index: 11.8 },
  { month: 'Dec', monthBn: 'ডিস', index: 11.0 },
];

/** Biting animal shares (Mymensingh S.K. Hospital, PMC12173383) */
export const ANIMAL_SHARES = [
  { year: 2022, dogs: 48, cats: 48, foxJackal: 2, other: 2 },
  { year: 2023, dogs: 43, cats: 53, foxJackal: 3, other: 1 },
];

/**
 * Districts with confirmed/reported vaccine shortages 2024–2026.
 * Sources: Dhaka Tribune, TBS, Financial Express, Observer BD, Times of Bangladesh.
 * Crisis root cause: EPI procurement halted when health sector programme ended July 2024.
 * Update Jun 2026: Health Minister told parliament stocks restored at 4 tiers.
 * Update Jun 2026: Government approved import of 2 million doses (BSS, 25 Jun 2026).
 */
export const SHORTAGE_DISTRICTS: ShortageDistrict[] = [
  { district: 'Rajshahi',     division: 'Rajshahi',    facility: 'Rajshahi Medical College Hospital (RMCH)',  period: 'Oct 2025 – Apr 2026 (6.5+ months)', severity: 'confirmed', source: 'https://www.dhakatribune.com/bangladesh/nation/408672/rabies-vaccine-supply-halted-for-over-six-months' },
  { district: 'Manikganj',    division: 'Dhaka',       facility: 'Manikganj 250-Bed District Hospital',       period: 'Dec 2024 – Feb 2026+ (year-long)',   severity: 'confirmed', source: 'https://thefinancialexpress.com.bd/national/country/govt-hospitals-facing-acute-rabies-vaccine-shortage' },
  { district: 'Chattogram',   division: 'Chattogram',  facility: 'Chattogram General Hospital',              period: 'Jun 2025 (1 month); rising pet bite surge 2026', severity: 'confirmed', source: 'https://www.tbsnews.net/bangladesh/health/rabies-vaccine-shortage-ctg-puts-lives-risk-1177121' },
  { district: 'Gaibandha',    division: 'Rangpur',     facility: 'Gaibandha District Hospital + Sundarganj UHC', period: 'Aug 2025 – May 2026 (9 months)', severity: 'confirmed', source: 'https://tob.news/rabies-vaccine-shortage-death-sentences-by-neglect/' },
  { district: 'Khulna',       division: 'Khulna',      facility: 'Khulna General Hospital',                  period: 'Jan–May 2026 (4+ months)',           severity: 'confirmed', source: 'https://tob.news/rabies-vaccine-shortage-death-sentences-by-neglect/' },
  { district: 'Narayanganj',  division: 'Dhaka',       facility: 'Victoria General Hospital',                period: 'Aug 2025 – May 2026',               severity: 'confirmed', source: 'https://tob.news/rabies-vaccine-shortage-death-sentences-by-neglect/' },
  { district: 'Kishoreganj',  division: 'Dhaka',       facility: 'Kishoreganj Sadar Hospital',              period: 'Aug 2025 – May 2026',               severity: 'confirmed', source: 'https://tob.news/rabies-vaccine-shortage-death-sentences-by-neglect/' },
  { district: 'Jamalpur',     division: 'Mymensingh',  facility: 'Jamalpur Sadar Hospital',                 period: 'Aug 2025 – May 2026',               severity: 'confirmed', source: 'https://tob.news/rabies-vaccine-shortage-death-sentences-by-neglect/' },
  { district: 'Rajbari',      division: 'Dhaka',       facility: 'Rajbari District Sadar Hospital',         period: 'Oct–Nov 2025 (24 days; 2,790 patients forced private)', severity: 'confirmed', source: 'https://mail.bangladeshpost.net/posts/rabies-vaccine-supply-to-rajbari-hospital-remains-suspended-for-24-days-149366' },
  { district: 'Gopalganj',    division: 'Dhaka',       facility: '6 district hospitals (6,000 doses/month)', period: 'Jan 2026 (17+ days; ~200 patients/day affected)', severity: 'confirmed', source: 'https://www.dhakatribune.com/bangladesh/nation/401300/gopalganj-faces-rabies-vaccine-shortage' },
  { district: 'Bhola',        division: 'Barishal',    facility: 'Lalmohan UHC (Bhola district)',           period: 'Jan–Feb 2026',                      severity: 'reported', source: 'https://observerbd.com/news/565180' },
  { district: 'Chandpur',     division: 'Chattogram',  facility: 'Chandpur Sadar Hospital',                 period: 'Jan 2026',                          severity: 'reported', source: 'https://www.observerbd.com/news/562252' },
  { district: 'Kushtia',      division: 'Khulna',      facility: 'Kushtia Sadar Hospital (private also out)', period: 'Jan 2026 (Incepta/Popular stopped supplying)', severity: 'confirmed', source: 'https://dailynewnation.com/news/822099' },
  { district: 'Chuadanga',    division: 'Khulna',      facility: 'Chuadanga Sadar Hospital',                period: 'Jan 2026',                          severity: 'reported', source: 'https://www.observerbd.com/news/562252' },
  { district: 'Jhenaidah',    division: 'Khulna',      facility: 'Jhenaidah Sadar Hospital',                period: 'Jan 2026',                          severity: 'reported', source: 'https://www.observerbd.com/news/562252' },
  { district: 'Barishal',     division: 'Barishal',    facility: 'Barisal General Hospital',                period: 'Mar–May 2026',                      severity: 'confirmed', source: 'https://www.tbsnews.net/bangladesh/health/measles-epi-disruption-now-extends-rabies-vaccine-crisis-1431951' },
  { district: 'Bogura',       division: 'Rajshahi',    facility: 'Bogura District Hospital',                period: 'Mar–May 2026',                      severity: 'confirmed', source: 'https://www.tbsnews.net/bangladesh/health/measles-epi-disruption-now-extends-rabies-vaccine-crisis-1431951' },
  { district: 'Brahmanbaria', division: 'Chattogram',  facility: 'Brahmanbaria Sadar Hospital',             period: 'Aug 2025 – May 2026',               severity: 'reported', source: 'https://tob.news/rabies-vaccine-shortage-death-sentences-by-neglect/' },
  { district: 'Naogaon',      division: 'Rajshahi',    facility: 'Naogaon Sadar Hospital',                  period: 'Mar–May 2026',                      severity: 'confirmed', source: 'https://www.tbsnews.net/bangladesh/health/measles-epi-disruption-now-extends-rabies-vaccine-crisis-1431951' },
];

/** Regional comparison — annual reported deaths (Our World in Data / WHO GHO 2024) */
export const REGIONAL_COMPARISON: RegionalComparison[] = [
  { country: 'Philippines', deaths: 425, year: 2024, population_m: 115  },
  { country: 'India',       deaths: 395, year: 2023, population_m: 1428 },
  { country: 'Myanmar',     deaths: 82,  year: 2024, population_m: 54   },
  { country: 'Bangladesh',  deaths: 58,  year: 2024, population_m: 173  },
  { country: 'Sri Lanka',   deaths: 20,  year: 2024, population_m: 22   },
  { country: 'Nepal',       deaths: 14,  year: 2024, population_m: 30   },
];

/**
 * News articles for the Insights news feed.
 * Sorted newest-first in the UI. All URLs verified Nov 2026.
 */
export const NEWS_ARTICLES: NewsArticle[] = [
  {
    id: 'bss-2m-vaccines-2026',
    titleEn: 'Government to import 2 million rabies vaccine doses',
    titleBn: '২০ লাখ জলাতঙ্ক টিকা আমদানির উদ্যোগ সরকারের',
    source: 'BSS (State News Agency)',
    date: '2026-06-25',
    url: 'https://www.bssnews.net/special-stories/399608',
    summaryEn: 'The Directorate of Livestock Services recommended importing 2 million doses of rabies vaccine and MDV shots as part of efforts to restart nationwide dog vaccination and stabilise human PEP supply.',
    tag: 'policy',
  },
  {
    id: 'bss-minister-parliament-2026',
    titleEn: 'Health Minister: No rabies vaccine shortage anywhere in Bangladesh',
    titleBn: 'স্বাস্থ্যমন্ত্রী সংসদে: সারাদেশে জলাতঙ্ক টিকার কোনো সংকট নেই',
    source: 'BSS',
    date: '2026-06-10',
    url: 'https://www.bssnews.net/js-session/394343',
    summaryEn: 'Health Minister Sakhawat Husain told parliament stocks equivalent to 558,700 doses are now held at 4 tiers (upazila to central). Critics note supply irregularities continued in many districts as recently as May.',
    tag: 'policy',
  },
  {
    id: 'tbs-gaibandha-death-2026',
    titleEn: 'Rabies vaccine shortage: Death sentences by neglect',
    titleBn: 'জলাতঙ্ক টিকার সংকট: অবহেলার মৃত্যুদণ্ড',
    source: 'Times of Bangladesh',
    date: '2026-05-13',
    url: 'https://tob.news/rabies-vaccine-shortage-death-sentences-by-neglect/',
    summaryEn: 'Ratneshwar Kumar of Gaibandha died at Rangpur MCH after failing to find vaccine locally for 24 hours. Shortage reportedly began August 2025 when EPI procurement was suspended.',
    tag: 'deaths',
  },
  {
    id: 'tbs-crisis-2026',
    titleEn: 'From measles, EPI disruption now extends to rabies vaccine crisis',
    titleBn: 'হামের পর ইপিআই ব্যাঘাত এখন জলাতঙ্ক টিকায়',
    source: 'The Business Standard',
    date: '2026-05-08',
    url: 'https://www.tbsnews.net/bangladesh/health/measles-epi-disruption-now-extends-rabies-vaccine-crisis-1431951',
    summaryEn: 'The EPI procurement collapse that disrupted measles vaccines also cut rabies vaccine supply across multiple divisions. DGHS approved 900,000 doses; shortages expected to ease within 15 days (as of May 2026).',
    tag: 'shortage',
  },
  {
    id: 'daily-star-science-2026',
    titleEn: 'The rabies crisis demands a science-based response, not panic',
    source: 'The Daily Star',
    date: '2026-05-01',
    url: 'https://www.thedailystar.net/opinion/views/news/the-rabies-crisis-demands-science-based-response-not-panic-4181656',
    summaryEn: '25 rabies deaths recorded at IDH by mid-May 2026 — on pace to exceed 2025\'s 59 deaths. Expert argues restoring dog vaccination is the only sustainable solution; PEP alone cannot eliminate rabies.',
    tag: 'science',
  },
  {
    id: 'fe-rajshahi-manikganj-2026',
    titleEn: 'Govt hospitals facing acute rabies vaccine shortage in Rajshahi and Manikganj',
    titleBn: 'রাজশাহী ও মানিকগঞ্জে সরকারি হাসপাতালে তীব্র জলাতঙ্ক টিকা সংকট',
    source: 'The Financial Express',
    date: '2026-05-04',
    url: 'https://thefinancialexpress.com.bd/national/country/govt-hospitals-facing-acute-rabies-vaccine-shortage',
    summaryEn: 'RMCH requires 8,000–9,000 doses/month (280–300 patients/day) but had no supply since Dec 2025. Manikganj hospital: supply completely stopped for a year, with patients turned away empty-handed.',
    tag: 'shortage',
  },
  {
    id: 'prothomalo-2026-04',
    titleEn: 'Rabies cases rising, but dog vaccination remains halted',
    titleBn: 'জলাতঙ্ক বাড়ছে, কিন্তু কুকুরের টিকা বন্ধ',
    source: 'Prothom Alo',
    date: '2026-04-21',
    url: 'https://en.prothomalo.com/bangladesh/2p8fyo5lmj',
    summaryEn: 'Deaths: 42 (2023) → 58 (2024) → 59 (2025) → 19 by 17 Mar 2026. IDH PEP patients: 94K (2023) → 122K (2024) → 146K (2025). MDV programme halted since 2024 political transition. 2.9M dogs were vaccinated under previous programme.',
    tag: 'policy',
  },
  {
    id: 'dt-gopalganj-2026',
    titleEn: 'Gopalganj faces rabies vaccine shortage — 200 patients/day affected',
    titleBn: 'গোপালগঞ্জে জলাতঙ্ক টিকার সংকট — প্রতিদিন ২০০ রোগী বঞ্চিত',
    source: 'Dhaka Tribune',
    date: '2026-01-18',
    url: 'https://www.dhakatribune.com/bangladesh/nation/401300/gopalganj-faces-rabies-vaccine-shortage',
    summaryEn: 'All 6 district hospitals in Gopalganj ran out of vaccine for 17+ days in January 2026. The district normally distributes ~6,000 doses/month; private pharmacies were also dry.',
    tag: 'shortage',
  },
  {
    id: 'khaleej-jackals-2024',
    titleEn: 'Habitat loss stokes rabid jackal attacks in Bangladesh',
    source: 'Khaleej Times / AFP',
    date: '2024-12-15',
    url: 'https://www.khaleejtimes.com/world/asia/habitat-loss-stokes-rabid-jackal-attacks-in-bangladesh',
    summaryEn: 'Floods and deforestation are driving jackals into villages. Munshiganj District Hospital treated 20 jackal bite cases in a single day in September 2024; Dinajpur saw 12 in one day. Bat bites are always Category III.',
    tag: 'alert',
  },
  {
    id: 'tbs-rajbari-2024',
    titleEn: 'Vaccine-less in Rajbari: 2,790 patients forced to buy privately',
    source: 'The Business Standard',
    date: '2024-12-30',
    url: 'https://www.tbsnews.net/node/1030491',
    summaryEn: 'The Rajbari district hospital ran out of rabies vaccine for 24 days (Oct–Nov 2025), forcing nearly 3,000 patients to buy doses privately at high cost or go without.',
    tag: 'shortage',
  },
];

export const KEY_STATS = {
  pepCompletionRate: 17.1,         // % who complete full 4-dose course (PMC13308319 IDH 2023)
  rigReceivedByDeceased: 0,        // % of 256 rabies deaths 2013-2015 who received RIG (Springer 2020)
  traditionalHealerFirst: 68,      // % of deceased who first sought traditional healer (PMC7016137)
  dogVaccinationPeak: 81.6,        // % peak coverage 2019 (Lancet Regional Health 2024)
  programmeSuspendedYear: 2024,    // MDV programme effectively halted
  drpccCount: 66,                  // per national guideline
  urpccCount: 110,                 // per national guideline
  annualBitesSeeking: 400000,      // IDH 2025 alone: 146,243; national 400,000–600,000
  nationalBiteEstimate: 166590,    // Conservative estimate (Cambridge rural study, 95% CI 163,350–170,550)
  rigCostTaka: 950,                // per vial (Rabix IG, private market 2025)
  rigCostAdultFullDose: 2280,      // ~2.4 vials for 60 kg adult
  privatePEPCostTaka: 700,         // Tk600–800/dose private when govt supply fails (TBS May 2026)
  maleSharePct: 63,                // % of bite victims (PMC12173383)
  childrenSharePct: 35,            // % aged 0–14 (PMC12173383)
  childrenUnder10Pct2023: 30.1,    // % under 10 years — highest risk group (Mymensingh 2024, medRxiv)
  meanAgeYears: 25.4,              // mean age of bite victims (Mymensingh medRxiv 2024)
  strayDogEstimate: 1600000,       // national estimate (Frontiers Microbiology 2026)
  dhakaDogEstimate: 143000,        // Dhaka city (FAO/Obhoyranno 2022)
  jackalCasesOneDayMunshiganj: 20, // Sep 2024 (Khaleej Times/AFP Dec 2024)
  deaths2026PartialMay: 25,        // IDH deaths by mid-May 2026 (Daily Star May 2026)
  deaths2026PartialMar: 19,        // IDH deaths by 17 Mar 2026 (Prothom Alo Apr 2026)
  idh2026PartialMar: 36751,        // PEP patients at IDH by 17 Mar 2026 (Prothom Alo)
  dosesApproved2026: 900000,       // DGHS approved for procurement (TBS May 2026)
  dosesPlannedImport2026: 2000000, // DLS recommended import (BSS Jun 2026)
  rmchDailyPatients: 280,          // RMCH Rajshahi daily PEP patients needing ~8,500 doses/month
  gopalganjDailyPatients: 200,     // Gopalganj district daily average patients
  // Wound & clinical data (Springer 2020 — 256 fatal cases; medRxiv Mymensingh 2024)
  catIIIFatalShare: 92.58,         // % of rabies deaths that were Category III bites
  woundSiteLegs: 60,               // % of bites to legs (right 31.5% + left 28.5%)
  woundSiteHands: 14.45,           // % of fatal bites to hands
  woundSiteFace: 8.2,              // % of fatal bites to face — shortest incubation
  woundSiteBody: 5.86,             // % of fatal bites to body
  multipleWoundsPct: 49.61,        // % of fatal cases with multiple wounds
  // RIG receipt among Category III patients (medRxiv Mymensingh 2024)
  rigCatIII2022: 3.6,              // % Cat III who received RIG in 2022 — critically low
  rigCatIII2023: 6.5,              // % Cat III who received RIG in 2023 — improving but still low
  promptVax2022: 9.7,              // % vaccinated promptly in 2022 (Mymensingh)
  promptVax2023: 16.9,             // % vaccinated promptly in 2023 (Mymensingh)
  // Mymensingh district trend (SK Hospital, medRxiv 2024)
  mymensinghCases2022: 14943,
  mymensinghCases2023: 18998,      // 27% year-on-year rise
};

/** Mymensingh upazila-level bite cases (SK Hospital 2022–2023, medRxiv 2024) */
export const MYMENSINGH_TREND = [
  { year: 2022, cases: 14943, rigCatIIIPct: 3.6, promptVaxPct: 9.7 },
  { year: 2023, cases: 18998, rigCatIIIPct: 6.5, promptVaxPct: 16.9 },
];

/** Wound site distribution — from 256 fatal rabies cases 2013–2015 (Rana et al. 2020 Heliyon) */
export const WOUND_SITES = [
  { site: 'Legs', siteBn: 'পা', pct: 60.0,  color: '#145B52', note: 'Right 31.5% + Left 28.5%' },
  { site: 'Hands', siteBn: 'হাত', pct: 14.45, color: '#0F8B8D', note: '14.45% of fatal cases' },
  { site: 'Face', siteBn: 'মুখ/মাথা', pct: 8.2,   color: '#B91C1C', note: 'Shortest incubation — most dangerous' },
  { site: 'Body', siteBn: 'শরীর', pct: 5.86,  color: '#6B7280', note: 'Trunk/torso' },
  { site: 'Other', siteBn: 'অন্যান্য', pct: 11.49, color: '#D1D5DB', note: 'Not specified' },
];

/** Animal type national breakdown — from background literature (Mymensingh medRxiv 2024) */
export const ANIMAL_TYPE_NATIONAL = [
  { animal: 'Dogs', animalBn: 'কুকুর', pct: 90, color: '#145B52' },
  { animal: 'Cats', animalBn: 'বিড়াল', pct: 6,  color: '#0F8B8D' },
  { animal: 'Jackals/Fox', animalBn: 'শিয়াল', pct: 3,  color: '#D97706' },
  { animal: 'Mongoose', animalBn: 'বেজি', pct: 1,  color: '#6B7280' },
];
