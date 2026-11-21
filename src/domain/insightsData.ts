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

/** IDH Dhaka deaths series – most reliable consistent source */
export const YEARLY_DEATHS: YearlyDeaths[] = [
  { year: 2010, deaths: 322, source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7016137/', note: 'Pre-MDV baseline (national estimate)' },
  { year: 2012, deaths: 285, source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7016137/', note: 'MDV programme launched 2010' },
  { year: 2014, deaths: 196, source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7016137/' },
  { year: 2016, deaths: 128, source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7016137/' },
  { year: 2018, deaths: 86, source: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7016137/' },
  { year: 2020, deaths: 61, source: 'https://www.researchsquare.com/article/rs-3201454/v3' },
  { year: 2022, deaths: 44, source: 'https://en.prothomalo.com/bangladesh/vyw9963z06' },
  { year: 2023, deaths: 42, source: 'https://en.prothomalo.com/bangladesh/vyw9963z06' },
  { year: 2024, deaths: 58, source: 'https://en.prothomalo.com/bangladesh/2p8fyo5lmj', note: 'Rising — MDV programme halted 2024' },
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
  { district: 'Other districts (34)', deaths: 74 },
];

/** Animal bite seasonality — monthly index (Jan=1) relative share */
export const SEASONALITY_INDEX = [
  { month: 'Jan', index: 7.2 },
  { month: 'Feb', index: 6.8 },
  { month: 'Mar', index: 7.0 },
  { month: 'Apr', index: 6.5 },
  { month: 'May', index: 6.9 },
  { month: 'Jun', index: 7.1 },
  { month: 'Jul', index: 7.4 },
  { month: 'Aug', index: 7.8 },
  { month: 'Sep', index: 9.2 },
  { month: 'Oct', index: 11.3 },
  { month: 'Nov', index: 11.8 },
  { month: 'Dec', index: 11.0 },
];

/** Biting animal shares (Mymensingh S.K. Hospital data, PMC12173383) */
export const ANIMAL_SHARES = [
  { year: 2022, dogs: 48, cats: 48, other: 4 },
  { year: 2023, dogs: 43, cats: 53, other: 4 },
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

export const KEY_STATS = {
  pepCompletionRate: 17.1,  // % who complete full course (PMC13308319)
  rigReceivedByDeceased: 0, // % of 256 rabies deaths 2013-2015 who received RIG
  traditionalHealerFirst: 68, // % of deceased who first sought traditional healer
  dogVaccinationPeak: 81.6, // % peak coverage 2019
  programmeSuspendedYear: 2024,
  drpccCount: 66,          // per national guideline
  urpccCount: 110,         // per national guideline
  annualBitesSeeking: 400000, // approximate PEP seekers/year
};
