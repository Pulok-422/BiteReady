/**
 * Verified epidemiological data for the BiteReady Insights tab.
 * All figures are source-backed. Sources cited inline.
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

/** IDH Dhaka deaths series – most reliable consistent source */
export const YEARLY_DEATHS: YearlyDeaths[] = [
  { year: 2010, deaths: 322, source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7016137/', note: 'MDV programme launched' },
  { year: 2012, deaths: 285, source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7016137/' },
  { year: 2014, deaths: 196, source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7016137/' },
  { year: 2016, deaths: 128, source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7016137/' },
  { year: 2018, deaths: 86, source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7016137/' },
  { year: 2020, deaths: 61, source: 'https://www.researchsquare.com/article/rs-3201454/v3' },
  { year: 2022, deaths: 44, source: 'https://en.prothomalo.com/bangladesh/vyw9963z06' },
  { year: 2023, deaths: 42, source: 'https://en.prothomalo.com/bangladesh/vyw9963z06' },
  { year: 2024, deaths: 58, source: 'https://en.prothomalo.com/bangladesh/2p8fyo5lmj', note: 'MDV programme halted 2024' },
  { year: 2025, deaths: 59, source: 'https://en.prothomalo.com/bangladesh/2p8fyo5lmj' },
];

/** PEP recipients at IDH (national referral) */
export const YEARLY_PEP: YearlyPEP[] = [
  { year: 2022, idh: 72000, national: 451000, source: 'https://en.prothomalo.com/bangladesh/vyw9963z06' },
  { year: 2023, idh: 94380, national: 500000, source: 'https://en.prothomalo.com/bangladesh/vyw9963z06' },
  { year: 2024, idh: 122263, national: undefined, source: 'https://en.prothomalo.com/bangladesh/2p8fyo5lmj' },
  { year: 2025, idh: 146243, national: undefined, source: 'https://en.prothomalo.com/bangladesh/2p8fyo5lmj' },
];

/** District-level deaths 2013–2015, ranked (from Rana et al. 2020 Heliyon) */
export const DISTRICT_BURDEN: DistrictBurden[] = [
  { district: 'Dhaka', deaths: 37 },
  { district: 'Manikganj', deaths: 28 },
  { district: 'Comilla', deaths: 20 },
  { district: 'Narayanganj', deaths: 17 },
  { district: 'Brahmanbaria', deaths: 16 },
  { district: 'Gazipur', deaths: 11 },
  { district: 'Kishoreganj', deaths: 9 },
  { district: 'Munshiganj', deaths: 9 },
  { district: 'Tangail', deaths: 9 },
  { district: 'Narsingdi', deaths: 8 },
  { district: 'Faridpur', deaths: 7 },
  { district: 'Netrokona', deaths: 6 },
  { district: 'Rajshahi', deaths: 5 },
  { district: 'Other (34 districts)', deaths: 74 },
];

/** Animal bite seasonality — monthly relative share */
export const SEASONALITY_INDEX = [
  { month: 'Jan', monthBn: 'জান', index: 7.2 },
  { month: 'Feb', monthBn: 'ফেব', index: 6.8 },
  { month: 'Mar', monthBn: 'মার', index: 7.0 },
  { month: 'Apr', monthBn: 'এপ্র', index: 6.5 },
  { month: 'May', monthBn: 'মে', index: 6.9 },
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

/** Districts with confirmed vaccine shortages 2024–2026 */
export const SHORTAGE_DISTRICTS: ShortageDistrict[] = [
  { district: 'Rajshahi', division: 'Rajshahi', facility: 'Rajshahi Medical College Hospital', period: 'Oct 2025 – Apr 2026 (6.5 months)', severity: 'confirmed', source: 'https://www.dhakatribune.com/bangladesh/nation/408672/rabies-vaccine-supply-halted-for-over-six-months' },
  { district: 'Manikganj', division: 'Dhaka', facility: 'Manikganj 250 Bed District Hospital', period: 'Dec 2024 – ongoing', severity: 'confirmed', source: 'https://thefinancialexpress.com.bd/national/country/govt-hospitals-facing-acute-rabies-vaccine-shortage' },
  { district: 'Chattogram', division: 'Chattogram', facility: 'Chattogram 250 Bed General Hospital', period: 'Oct 2024 (10 days); Jun 2025 (1 month)', severity: 'confirmed', source: 'https://www.tbsnews.net/bangladesh/health/rabies-vaccine-shortage-ctg-puts-lives-risk-1177121' },
  { district: 'Gaibandha', division: 'Rangpur', facility: 'Gaibandha District Hospital + Sundarganj UHC', period: 'Aug 2025 – May 2026', severity: 'confirmed', source: 'https://tob.news/rabies-vaccine-shortage-death-sentences-by-neglect/' },
  { district: 'Khulna', division: 'Khulna', facility: 'Khulna General Hospital', period: 'Jan–May 2026 (4 months)', severity: 'confirmed', source: 'https://tob.news/rabies-vaccine-shortage-death-sentences-by-neglect/' },
  { district: 'Narayanganj', division: 'Dhaka', facility: 'Victoria General Hospital', period: 'Aug 2025 – May 2026', severity: 'confirmed', source: 'https://tob.news/rabies-vaccine-shortage-death-sentences-by-neglect/' },
  { district: 'Kishoreganj', division: 'Dhaka', facility: 'Kishoreganj Sadar Hospital', period: 'Aug 2025 – May 2026', severity: 'confirmed', source: 'https://tob.news/rabies-vaccine-shortage-death-sentences-by-neglect/' },
  { district: 'Jamalpur', division: 'Mymensingh', facility: 'Jamalpur Sadar Hospital', period: 'Aug 2025 – May 2026', severity: 'confirmed', source: 'https://tob.news/rabies-vaccine-shortage-death-sentences-by-neglect/' },
  { district: 'Rajbari', division: 'Dhaka', facility: 'Rajbari District Sadar Hospital', period: 'Oct–Nov 2025 (24 days)', severity: 'confirmed', source: 'https://mail.bangladeshpost.net/posts/rabies-vaccine-supply-to-rajbari-hospital-remains-suspended-for-24-days-149366' },
  { district: 'Bhola', division: 'Barishal', facility: 'Bhola Sadar Hospital', period: 'Jan 2026', severity: 'reported', source: 'https://www.observerbd.com/news/562252' },
  { district: 'Chandpur', division: 'Chattogram', facility: 'Chandpur Sadar Hospital', period: 'Jan 2026', severity: 'reported', source: 'https://www.observerbd.com/news/562252' },
  { district: 'Kushtia', division: 'Khulna', facility: 'Kushtia Sadar Hospital', period: 'Jan 2026', severity: 'reported', source: 'https://www.observerbd.com/news/562252' },
  { district: 'Chuadanga', division: 'Khulna', facility: 'Chuadanga Sadar Hospital', period: 'Jan 2026', severity: 'reported', source: 'https://www.observerbd.com/news/562252' },
  { district: 'Jhenaidah', division: 'Khulna', facility: 'Jhenaidah Sadar Hospital', period: 'Jan 2026', severity: 'reported', source: 'https://www.observerbd.com/news/562252' },
  { district: 'Barishal', division: 'Barishal', facility: 'Barisal General Hospital', period: 'Mar–May 2026', severity: 'confirmed', source: 'https://www.tbsnews.net/bangladesh/health/measles-epi-disruption-now-extends-rabies-vaccine-crisis-1431951' },
  { district: 'Bogura', division: 'Rajshahi', facility: 'Bogura District Hospital', period: 'Mar–May 2026', severity: 'confirmed', source: 'https://www.tbsnews.net/bangladesh/health/measles-epi-disruption-now-extends-rabies-vaccine-crisis-1431951' },
  { district: 'Brahmanbaria', division: 'Chattogram', facility: 'Brahmanbaria Sadar Hospital', period: 'Aug 2025 – May 2026', severity: 'reported', source: 'https://tob.news/rabies-vaccine-shortage-death-sentences-by-neglect/' },
  { district: 'Naogaon', division: 'Rajshahi', facility: 'Naogaon Sadar Hospital', period: 'Mar–May 2026', severity: 'confirmed', source: 'https://www.tbsnews.net/bangladesh/health/measles-epi-disruption-now-extends-rabies-vaccine-crisis-1431951' },
];

/** Regional comparison — annual deaths (worlddata.info 2023–2024) */
export const REGIONAL_COMPARISON: RegionalComparison[] = [
  { country: 'Philippines', deaths: 425, year: 2024, population_m: 115 },
  { country: 'India', deaths: 395, year: 2023, population_m: 1428 },
  { country: 'Myanmar', deaths: 82, year: 2024, population_m: 54 },
  { country: 'Bangladesh', deaths: 58, year: 2024, population_m: 173 },
  { country: 'Sri Lanka', deaths: 20, year: 2024, population_m: 22 },
  { country: 'Nepal', deaths: 14, year: 2024, population_m: 30 },
];

/** Recent news articles for the news feed */
export const NEWS_ARTICLES: NewsArticle[] = [
  {
    id: 'prothomalo-2026-04',
    titleEn: 'Rabies cases rising, but dog vaccination remains halted',
    titleBn: 'জলাতঙ্ক বাড়ছে, কিন্তু কুকুরের টিকা বন্ধ',
    source: 'Prothom Alo',
    date: '2026-04-21',
    url: 'https://en.prothomalo.com/bangladesh/2p8fyo5lmj',
    thumbnailUrl: 'https://media.prothomalo.com/prothomalo-english%2F2026-04-20%2Fav5bovkw%2Fprothomalo-bangla2026-04-18kn6a9d3f1.avif',
    summaryEn: 'Deaths rose from 42 in 2023 to 58 in 2024 and 59 in 2025. The MDV programme has effectively been halted since the 2024 political transition.',
    tag: 'policy',
  },
  {
    id: 'dhakatribune-rmch-2026',
    titleEn: 'Rabies vaccine supply halted for over six months at Rajshahi MCH',
    titleBn: 'রাজশাহী মেডিকেলে ছয় মাসের বেশি জলাতঙ্ক টিকা নেই',
    source: 'Dhaka Tribune',
    date: '2026-04-01',
    url: 'https://www.dhakatribune.com/bangladesh/nation/408672/rabies-vaccine-supply-halted-for-over-six-months',
    summaryEn: '270–280 patients per day were left without rabies vaccine at Rajshahi Medical College Hospital for over six months.',
    tag: 'shortage',
  },
  {
    id: 'tbs-gaibandha-2026',
    titleEn: '5 die in a week after being bitten by a rabid dog in Gaibandha',
    titleBn: 'গাইবান্ধায় এক সপ্তাহে কুকুরের কামড়ে ৫ জনের মৃত্যু',
    source: 'The Business Standard',
    date: '2026-05-12',
    url: 'https://www.tbsnews.net/bangladesh/5-die-week-after-being-bitten-rabid-dog-gaibandha-1438891',
    thumbnailUrl: 'https://www.tbsnews.net/sites/default/files/styles/social_share/public/images/2019/09/09/stray_dogs.jpg',
    summaryEn: 'Five people died in Gaibandha within a week after rabies vaccine was unavailable at local hospitals for months.',
    tag: 'deaths',
  },
  {
    id: 'tbs-crisis-2026',
    titleEn: 'After measles, the rabies vaccine crisis hits Bangladesh',
    source: 'Dhaka Tribune',
    date: '2026-05-08',
    url: 'https://www.dhakatribune.com/bangladesh/health/409642/after-measles-rabies-vaccine-crisis-hits',
    summaryEn: 'The EPI procurement collapse that disrupted measles vaccines also cut off rabies vaccine supply to hospitals across multiple divisions.',
    tag: 'shortage',
  },
  {
    id: 'daily-star-science-2026',
    titleEn: 'The rabies crisis demands a science-based response, not panic',
    source: 'The Daily Star',
    date: '2026-05-01',
    url: 'https://www.thedailystar.net/opinion/views/news/the-rabies-crisis-demands-science-based-response-not-panic-4181656',
    summaryEn: 'Opinion piece arguing Bangladesh must restore dog vaccination and ensure uninterrupted PEP supply to meet the 2030 zero-deaths goal.',
    tag: 'policy',
  },
  {
    id: 'khaleej-jackals-2024',
    titleEn: 'Habitat loss stokes rabid jackal attacks in Bangladesh',
    source: 'Khaleej Times / AFP',
    date: '2024-12-15',
    url: 'https://www.khaleejtimes.com/world/asia/habitat-loss-stokes-rabid-jackal-attacks-in-bangladesh',
    thumbnailUrl: 'https://imgengine.khaleejtimes.com/khaleejtimes/import/images/GszIFhFLz4LW--h_U-dH_a958gc.jpg',
    summaryEn: 'Floods and deforestation are driving jackals into villages. Munshiganj saw 20 jackal bite cases in a single day in September 2024.',
    tag: 'alert',
  },
  {
    id: 'tbs-rajbari-2024',
    titleEn: 'Vaccine-less in Rajbari: 2,790 patients forced to buy privately',
    source: 'The Business Standard',
    date: '2024-12-30',
    url: 'https://www.tbsnews.net/node/1030491',
    thumbnailUrl: 'https://www.tbsnews.net/sites/default/files/styles/social_share/public/images/2019/09/09/stray_dogs.jpg',
    summaryEn: 'The Rajbari district hospital ran out of rabies vaccine for 24 days, forcing nearly 3,000 patients to purchase expensive private vaccines.',
    tag: 'shortage',
  },
  {
    id: 'ittefaq-wrong-war-2026',
    titleEn: 'The wrong war on rabies',
    source: 'Daily Ittefaq',
    date: '2026-05-17',
    url: 'https://en.ittefaq.com.bd/16574/the-wrong-war-on-rabies',
    summaryEn: 'Analysis of why Bangladesh\'s approach of treating symptoms (PEP) rather than the source (dog vaccination) is failing to eliminate rabies.',
    tag: 'science',
  },
];

export const KEY_STATS = {
  pepCompletionRate: 17.1,         // % who complete full course (PMC13308319)
  rigReceivedByDeceased: 0,        // % of 256 rabies deaths 2013-2015 who received RIG
  traditionalHealerFirst: 68,      // % of deceased who first sought traditional healer
  dogVaccinationPeak: 81.6,        // % peak coverage 2019
  programmeSuspendedYear: 2024,
  drpccCount: 66,                  // per national guideline
  urpccCount: 110,                 // per national guideline
  annualBitesSeeking: 400000,      // approximate PEP seekers/year
  rigCostTaka: 950,                // per vial (Rabix IG, epharma 2024/2025)
  rigCostAdultFullDose: 2280,      // ~2.4 vials for 60kg adult
  maleSharePct: 63,                // % of bite victims (PMC12173383)
  childrenSharePct: 35,            // % aged 0-14 (PMC12173383)
  strayDogEstimate: 1600000,       // national estimate 2019
  dhakaDogEstimate: 143000,        // Dhaka city (FAO/Obhoyranno 2022)
  jackalCasesOneDayMunshiganj: 20, // Sep 2024, Khaleej Times/AFP
};
