import { useState } from 'react';
import type { Language } from '../i18n/translations';
import {
  YEARLY_DEATHS,
  YEARLY_PEP,
  DISTRICT_BURDEN,
  SEASONALITY_INDEX,
  ANIMAL_SHARES,
  SHORTAGE_DISTRICTS,
  KEY_STATS,
} from '../domain/insightsData';

interface Props {
  language: Language;
  onFindCare: () => void;
}

const TEAL = '#145B52';
const AMBER = '#D97706';
const RED = '#B91C1C';
const GREY = '#9CA3AF';
const LIGHT = '#F7F5EF';

/* ── Stat card ── */
function StatCard({ value, label, sub, color = TEAL }: { value: string; label: string; sub?: string; color?: string }) {
  return (
    <div className="rounded-xl border border-[#172724]/12 bg-white p-4 space-y-1">
      <p className="text-3xl font-black tabular-nums" style={{ color }}>{value}</p>
      <p className="text-sm font-semibold text-[#172724]">{label}</p>
      {sub && <p className="text-xs text-[#172724]/60">{sub}</p>}
    </div>
  );
}

/* ── Line chart (SVG) ── */
function LineChart({ title, source, annotation1, annotation2, language }: {
  title: string; source: string; annotation1?: { x: number; label: string };
  annotation2?: { x: number; label: string }; language: Language;
}) {
  const bn = language === 'bn';
  const W = 600; const H = 220; const PAD = { l: 44, r: 20, t: 24, b: 36 };
  const iW = W - PAD.l - PAD.r;
  const iH = H - PAD.t - PAD.b;

  const years = YEARLY_DEATHS.map(d => d.year);
  const deaths = YEARLY_DEATHS.map(d => d.deaths);
  const minY = 0; const maxY = Math.max(...deaths) + 20;
  const minX = Math.min(...years); const maxX = Math.max(...years);

  const toX = (y: number) => PAD.l + ((y - minX) / (maxX - minX)) * iW;
  const toY = (v: number) => PAD.t + (1 - (v - minY) / (maxY - minY)) * iH;

  const pts = YEARLY_DEATHS.map(d => `${toX(d.year)},${toY(d.deaths)}`).join(' ');
  const area = `${PAD.l},${PAD.t + iH} ` + pts + ` ${toX(maxX)},${PAD.t + iH}`;

  const [hover, setHover] = useState<number | null>(null);

  return (
    <div className="space-y-2">
      <h3 className="font-bold text-[#145B52] text-sm">{title}</h3>
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-xl" style={{ minWidth: 300 }}>
          {/* Grid lines */}
          {[0, 100, 200, 300].map(v => v <= maxY && (
            <line key={v} x1={PAD.l} y1={toY(v)} x2={W - PAD.r} y2={toY(v)}
              stroke="#E5E7EB" strokeWidth="1" />
          ))}
          {/* Y labels */}
          {[0, 100, 200, 300].map(v => v <= maxY && (
            <text key={v} x={PAD.l - 6} y={toY(v) + 4} textAnchor="end"
              fontSize="11" fill="#9CA3AF">{v}</text>
          ))}
          {/* X labels */}
          {YEARLY_DEATHS.filter((_, i) => i % 2 === 0).map(d => (
            <text key={d.year} x={toX(d.year)} y={H - 6} textAnchor="middle"
              fontSize="11" fill="#9CA3AF">{d.year}</text>
          ))}

          {/* Area fill */}
          <polygon points={area} fill={TEAL} fillOpacity="0.08" />
          {/* Line */}
          <polyline points={pts} fill="none" stroke={TEAL} strokeWidth="2.5" strokeLinejoin="round" />

          {/* Annotation: programme start */}
          {annotation1 && (
            <>
              <line x1={toX(annotation1.x)} y1={PAD.t} x2={toX(annotation1.x)} y2={PAD.t + iH}
                stroke={TEAL} strokeWidth="1.5" strokeDasharray="4,3" />
              <text x={toX(annotation1.x) + 4} y={PAD.t + 14} fontSize="10" fill={TEAL} fontWeight="600">
                {annotation1.label}
              </text>
            </>
          )}
          {/* Annotation: programme halted */}
          {annotation2 && (
            <>
              <line x1={toX(annotation2.x)} y1={PAD.t} x2={toX(annotation2.x)} y2={PAD.t + iH}
                stroke={RED} strokeWidth="1.5" strokeDasharray="4,3" />
              <text x={toX(annotation2.x) + 4} y={PAD.t + 14} fontSize="10" fill={RED} fontWeight="600">
                {annotation2.label}
              </text>
            </>
          )}

          {/* Dots + hover */}
          {YEARLY_DEATHS.map((d, i) => (
            <g key={d.year} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <circle cx={toX(d.year)} cy={toY(d.deaths)} r="5"
                fill={hover === i ? TEAL : 'white'} stroke={TEAL} strokeWidth="2" style={{ cursor: 'pointer' }} />
              {hover === i && (
                <g>
                  <rect x={toX(d.year) - 28} y={toY(d.deaths) - 32} width="56" height="22" rx="4"
                    fill="#172724" fillOpacity="0.9" />
                  <text x={toX(d.year)} y={toY(d.deaths) - 16} textAnchor="middle"
                    fontSize="11" fill="white" fontWeight="600">{d.year}: {d.deaths}</text>
                </g>
              )}
            </g>
          ))}
        </svg>
      </div>
      <p className="text-[11px] text-[#172724]/50">
        {bn ? 'সূত্র:' : 'Source:'}{' '}
        <a href={source} target="_blank" rel="noreferrer" className="underline text-[#145B52]">
          Prothom Alo / IDH Dhaka
        </a>
        {bn ? ' · IDH ঢাকা-র তথ্য (জাতীয় সংখ্যা আরো বেশি)' : ' · IDH Dhaka data only (national figure is higher)'}
      </p>
    </div>
  );
}

/* ── Horizontal bar chart for district burden ── */
function DistrictBars({ language }: { language: Language }) {
  const bn = language === 'bn';
  const max = Math.max(...DISTRICT_BURDEN.map(d => d.deaths));

  return (
    <div className="space-y-2">
      <h3 className="font-bold text-[#145B52] text-sm">
        {bn ? 'জেলা অনুযায়ী জলাতঙ্ক মৃত্যু (২০১৩–২০১৫)' : 'Rabies deaths by district (2013–2015)'}
      </h3>
      <div className="space-y-1.5">
        {DISTRICT_BURDEN.map(d => (
          <div key={d.district} className="flex items-center gap-2">
            <span className="w-28 shrink-0 text-xs text-[#172724]/80 text-right tabular-nums">
              {d.district}
            </span>
            <div className="flex-1 bg-[#E5E7EB] rounded-full h-5 relative overflow-hidden">
              <div
                className="h-5 rounded-full transition-all"
                style={{
                  width: `${(d.deaths / max) * 100}%`,
                  background: d.district === 'Other districts (34)' ? GREY : TEAL,
                  opacity: d.district === 'Other districts (34)' ? 0.5 : 1,
                }}
              />
              <span className="absolute left-2 top-0.5 text-xs font-bold text-white">{d.deaths}</span>
            </div>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-[#172724]/50">
        {bn ? 'সূত্র: Rana et al. 2020 Heliyon (২৫৬ মৃত্যু, ৪৪ জেলা)' : 'Source: Rana et al. 2020 Heliyon (256 deaths, 44 districts)'}
        {' · '}
        <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC7679256/" target="_blank" rel="noreferrer"
          className="underline text-[#145B52]">PMC7679256</a>
      </p>
    </div>
  );
}

/* ── Seasonality heatmap-style row ── */
function SeasonalityChart({ language }: { language: Language }) {
  const bn = language === 'bn';
  const max = Math.max(...SEASONALITY_INDEX.map(s => s.index));

  return (
    <div className="space-y-2">
      <h3 className="font-bold text-[#145B52] text-sm">
        {bn ? 'কামড়ের ঋতুপ্রবণতা (মাসিক আপেক্ষিক সূচক)' : 'Bite seasonality (monthly relative index)'}
      </h3>
      <div className="flex gap-1">
        {SEASONALITY_INDEX.map(s => {
          const intensity = s.index / max;
          return (
            <div key={s.month} className="flex-1 flex flex-col items-center gap-1">
              <div
                className="w-full rounded-md"
                style={{
                  height: `${Math.round(intensity * 60) + 12}px`,
                  background: `rgba(20,91,82,${0.15 + intensity * 0.75})`,
                }}
                title={`${s.month}: ${s.index}%`}
              />
              <span className="text-[9px] font-semibold text-[#172724]/60">{s.month}</span>
            </div>
          );
        })}
      </div>
      <p className="text-[11px] text-[#172724]/50">
        {bn ? 'অক্টোবর–ফেব্রুয়ারি শীর্ষ মৌসুম। সূত্র: PMC12173383 (ময়মনসিংহ)' : 'Peak season Oct–Feb. Source: PMC12173383 (Mymensingh district)'}
      </p>
    </div>
  );
}

/* ── Animal shares stacked bar ── */
function AnimalShareChart({ language }: { language: Language }) {
  const bn = language === 'bn';
  return (
    <div className="space-y-3">
      <h3 className="font-bold text-[#145B52] text-sm">
        {bn ? 'কামড়দানকারী প্রাণী (ময়মনসিংহ, ২০২২–২০২৩)' : 'Biting animal type (Mymensingh, 2022–2023)'}
      </h3>
      {ANIMAL_SHARES.map(y => (
        <div key={y.year} className="space-y-1">
          <p className="text-xs font-bold text-[#172724]/70">{y.year}</p>
          <div className="flex h-8 rounded-lg overflow-hidden">
            <div style={{ width: `${y.dogs}%`, background: TEAL }} className="flex items-center justify-center">
              <span className="text-[10px] font-bold text-white">{bn ? 'কুকুর' : 'Dogs'} {y.dogs}%</span>
            </div>
            <div style={{ width: `${y.cats}%`, background: AMBER }} className="flex items-center justify-center">
              <span className="text-[10px] font-bold text-white">{bn ? 'বিড়াল' : 'Cats'} {y.cats}%</span>
            </div>
            <div style={{ width: `${y.other}%`, background: GREY }} className="flex items-center justify-center">
              <span className="text-[10px] font-bold text-white">{y.other}%</span>
            </div>
          </div>
        </div>
      ))}
      <p className="text-[11px] text-[#172724]/50">
        {bn ? '⚠ ২০২৩ সালে বিড়াল (৫৩%) কুকুরকে (৪৩%) ছাড়িয়ে গেছে।' : '⚠ In 2023, cats (53%) surpassed dogs (43%) as the leading biting animal.'}
      </p>
    </div>
  );
}

/* ── PEP volume area chart ── */
function PEPVolumeChart({ language }: { language: Language }) {
  const bn = language === 'bn';
  const W = 400; const H = 160; const PAD = { l: 56, r: 16, t: 20, b: 32 };
  const iW = W - PAD.l - PAD.r; const iH = H - PAD.t - PAD.b;
  const maxV = 160000;
  const toX = (i: number) => PAD.l + (i / (YEARLY_PEP.length - 1)) * iW;
  const toY = (v: number) => PAD.t + (1 - v / maxV) * iH;

  const pts = YEARLY_PEP.map((d, i) => `${toX(i)},${toY(d.idh)}`).join(' ');
  const area = `${PAD.l},${PAD.t + iH} ${pts} ${toX(YEARLY_PEP.length - 1)},${PAD.t + iH}`;

  return (
    <div className="space-y-2">
      <h3 className="font-bold text-[#145B52] text-sm">
        {bn ? 'IDH ঢাকায় PEP রোগী (বার্ষিক)' : 'PEP patients at IDH Dhaka (annual)'}
      </h3>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-sm">
        {[0, 50000, 100000, 150000].map(v => (
          <g key={v}>
            <line x1={PAD.l} y1={toY(v)} x2={W - PAD.r} y2={toY(v)} stroke="#E5E7EB" strokeWidth="1" />
            <text x={PAD.l - 6} y={toY(v) + 4} textAnchor="end" fontSize="10" fill="#9CA3AF">
              {v === 0 ? '0' : `${v / 1000}K`}
            </text>
          </g>
        ))}
        {YEARLY_PEP.map((d, i) => (
          <text key={d.year} x={toX(i)} y={H - 6} textAnchor="middle" fontSize="10" fill="#9CA3AF">{d.year}</text>
        ))}
        <polygon points={area} fill={TEAL} fillOpacity="0.12" />
        <polyline points={pts} fill="none" stroke={TEAL} strokeWidth="2.5" strokeLinejoin="round" />
        {YEARLY_PEP.map((d, i) => (
          <g key={d.year}>
            <circle cx={toX(i)} cy={toY(d.idh)} r="5" fill="white" stroke={TEAL} strokeWidth="2" />
            <text x={toX(i)} y={toY(d.idh) - 10} textAnchor="middle" fontSize="10" fill={TEAL} fontWeight="700">
              {(d.idh / 1000).toFixed(0)}K
            </text>
          </g>
        ))}
      </svg>
      <p className="text-[11px] text-[#172724]/50">
        {bn ? 'সূত্র: Prothom Alo (IDH ঢাকার তথ্য মাত্র)' : 'Source: Prothom Alo (IDH Dhaka only — national figure ~400,000+/year)'}
      </p>
    </div>
  );
}

/* ── Shortage map (text-based, Bangladesh divisions) ── */
function ShortageTable({ language }: { language: Language }) {
  const bn = language === 'bn';
  const confirmed = SHORTAGE_DISTRICTS.filter(d => d.severity === 'confirmed');
  const reported = SHORTAGE_DISTRICTS.filter(d => d.severity === 'reported');

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        <div className="rounded-xl border-2 border-red-500 bg-red-50 px-4 py-3 text-center">
          <p className="text-2xl font-black text-red-700">{confirmed.length}</p>
          <p className="text-xs font-semibold text-red-700">{bn ? 'জেলায় নিশ্চিত সংকট' : 'districts confirmed shortage'}</p>
        </div>
        <div className="rounded-xl border-2 border-amber-400 bg-amber-50 px-4 py-3 text-center">
          <p className="text-2xl font-black text-amber-700">{reported.length}</p>
          <p className="text-xs font-semibold text-amber-700">{bn ? 'জেলায় রিপোর্টকৃত সংকট' : 'districts reported shortage'}</p>
        </div>
      </div>

      <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
        {SHORTAGE_DISTRICTS.map(d => (
          <div key={d.district + d.period}
            className={`rounded-lg border px-3 py-2 text-xs ${
              d.severity === 'confirmed'
                ? 'border-red-200 bg-red-50'
                : 'border-amber-200 bg-amber-50'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="font-bold text-[#172724]">{d.district}</span>
                <span className="text-[#172724]/60 ml-1">({d.division})</span>
                <p className="text-[#172724]/70 mt-0.5">{d.facility}</p>
                <p className="text-[#172724]/60">{d.period}</p>
              </div>
              <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                d.severity === 'confirmed' ? 'bg-red-200 text-red-900' : 'bg-amber-200 text-amber-900'
              }`}>
                {d.severity === 'confirmed' ? (bn ? 'নিশ্চিত' : 'confirmed') : (bn ? 'রিপোর্ট' : 'reported')}
              </span>
            </div>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-[#172724]/50">
        {bn ? 'সূত্র: Daily Star, TBS, Financial Express, TOB News, Observer BD (২০২৫–২০২৬)' : 'Sources: Daily Star, TBS, Financial Express, TOB News, Observer BD (2025–2026)'}
      </p>
    </div>
  );
}

/* ── Main export ── */
export function InsightsCharts({ language, onFindCare }: Props) {
  const bn = language === 'bn';
  const [activeTab, setActiveTab] = useState<'deaths' | 'districts' | 'pep' | 'shortage' | 'animals'>('deaths');

  const tabs: { id: typeof activeTab; label: string }[] = [
    { id: 'deaths', label: bn ? 'মৃত্যু প্রবণতা' : 'Deaths trend' },
    { id: 'pep', label: bn ? 'রোগীর সংখ্যা' : 'Patient load' },
    { id: 'districts', label: bn ? 'জেলাভিত্তিক' : 'By district' },
    { id: 'shortage', label: bn ? 'টিকা সংকট' : 'Shortage map' },
    { id: 'animals', label: bn ? 'প্রাণীর ধরন' : 'Animal type' },
  ];

  return (
    <div className="space-y-6">

      {/* Key stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard
          value={`${KEY_STATS.annualBitesSeeking.toLocaleString()}+`}
          label={bn ? 'জন/বছর PEP নেন' : 'people/year seek PEP'}
          sub={bn ? 'সরকারি হাসপাতালে' : 'at public facilities'}
          color={TEAL}
        />
        <StatCard
          value={`${KEY_STATS.pepCompletionRate}%`}
          label={bn ? 'পুরো কোর্স সম্পন্ন করেন' : 'complete full PEP course'}
          sub={bn ? 'শুধুমাত্র ১৭%' : 'Only 17% finish'}
          color={RED}
        />
        <StatCard
          value={`${KEY_STATS.rigReceivedByDeceased}%`}
          label={bn ? 'মৃতদের মধ্যে RIG পেয়েছিলেন' : 'of rabies deaths received RIG'}
          sub={bn ? '২৫৬ মৃত্যুর গবেষণায়' : '2013–2015 study of 256 deaths'}
          color={RED}
        />
        <StatCard
          value={`${KEY_STATS.drpccCount}`}
          label={bn ? 'জেলা জলাতঙ্ক কেন্দ্র (DRPCC)' : 'district rabies centres (DRPCC)'}
          sub={bn ? 'সব জেলা সদর হাসপাতালে' : 'one at every district hospital'}
          color={TEAL}
        />
      </div>

      {/* Shortage banner */}
      <div className="rounded-xl border-2 border-red-400 bg-red-50 px-4 py-3 space-y-1">
        <p className="font-bold text-red-800 flex items-center gap-2">
          <span>⚠</span>
          <span>{bn ? 'জাতীয় টিকা সংকট চলমান (২০২৪–২০২৬)' : 'Nationwide vaccine shortage ongoing (2024–2026)'}</span>
        </p>
        <p className="text-sm text-red-700">
          {bn
            ? `${SHORTAGE_DISTRICTS.length}টি জেলায় নিশ্চিত বা রিপোর্টকৃত টিকা সংকট। কারণ: ২০২৪ সালে সরকারি স্বাস্থ্য প্রকল্পের সমাপ্তিতে EPI সংগ্রহ ব্যাহত। যেকোনো হাসপাতালে যাওয়ার আগে ফোন করুন।`
            : `${SHORTAGE_DISTRICTS.length} districts with confirmed or reported vaccine shortages. Root cause: EPI procurement disrupted after health sector programme ended July 2024. Call ahead before travelling to any facility.`}
        </p>
      </div>

      {/* Tabbed charts */}
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1 border-b border-[#172724]/10 pb-0">
          {tabs.map(tab => (
            <button key={tab.id} type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-9 px-3 py-1.5 text-xs font-semibold rounded-t-lg border-b-2 transition-colors ${
                activeTab === tab.id
                  ? 'border-[#145B52] text-[#145B52] bg-[#145B52]/5'
                  : 'border-transparent text-[#172724]/60 hover:text-[#172724]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="pt-2">
          {activeTab === 'deaths' && (
            <LineChart
              language={language}
              title={bn ? 'জলাতঙ্ক মৃত্যু, IDH ঢাকা (২০১০–২০২৫)' : 'Rabies deaths, IDH Dhaka (2010–2025)'}
              source="https://en.prothomalo.com/bangladesh/2p8fyo5lmj"
              annotation1={{ x: 2010, label: bn ? 'MDV শুরু' : 'MDV started' }}
              annotation2={{ x: 2024, label: bn ? 'MDV বন্ধ' : 'MDV halted' }}
            />
          )}
          {activeTab === 'pep' && <PEPVolumeChart language={language} />}
          {activeTab === 'districts' && <DistrictBars language={language} />}
          {activeTab === 'shortage' && <ShortageTable language={language} />}
          {activeTab === 'animals' && (
            <div className="space-y-6">
              <AnimalShareChart language={language} />
              <SeasonalityChart language={language} />
            </div>
          )}
        </div>
      </div>

      {/* Programme status */}
      <div className="rounded-xl border border-[#172724]/12 bg-[#F7F5EF] p-4 space-y-2">
        <h3 className="font-bold text-[#172724] text-sm">
          {bn ? 'জাতীয় জলাতঙ্ক নির্মূল কর্মসূচি' : 'National Rabies Elimination Programme'}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-[#172724]/60">{bn ? 'লক্ষ্য' : 'Target'}</p>
            <p className="font-semibold text-[#172724]">{bn ? 'Zero by 2030' : 'Zero by 2030'}</p>
            <p className="text-xs text-[#172724]/70">{bn ? 'WHO বৈশ্বিক লক্ষ্যমাত্রা' : 'WHO global goal'}</p>
          </div>
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-[#172724]/60">{bn ? 'শীর্ষ কুকুর টিকা' : 'Peak dog vaccination'}</p>
            <p className="font-semibold text-[#145B52]">{KEY_STATS.dogVaccinationPeak}% <span className="text-xs font-normal">(২০১৯)</span></p>
            <p className="text-xs text-[#172724]/70">{bn ? '৬২৫,২০৮ কুকুর টিকাদান' : '625,208 dogs vaccinated'}</p>
          </div>
          <div className="space-y-0.5">
            <p className="text-xs font-bold text-red-600">{bn ? 'বর্তমান অবস্থা' : 'Current status'}</p>
            <p className="font-semibold text-red-700">{bn ? 'কর্মসূচি স্থগিত' : 'Programme halted'}</p>
            <p className="text-xs text-red-600">{bn ? '২০২৪ থেকে MDV বন্ধ, মৃত্যু বাড়ছে' : 'MDV stopped 2024, deaths rising'}</p>
          </div>
        </div>
        <p className="text-[11px] text-[#172724]/50">
          {bn ? 'সূত্র: Prothom Alo (এপ্রিল ২০২৬) · Research Square preprint' : 'Sources: Prothom Alo (Apr 2026) · Research Square preprint'}
          {' · '}
          <a href="https://www.researchsquare.com/article/rs-3201454/v3" target="_blank" rel="noreferrer"
            className="underline text-[#145B52]">{bn ? 'পূর্ণ গবেষণাপত্র' : 'Full paper'}</a>
        </p>
      </div>

      <button type="button" onClick={onFindCare}
        className="w-full min-h-12 rounded-xl bg-[#145B52] px-5 py-3 text-sm font-bold text-white hover:bg-[#0F463F]"
      >
        {bn ? '📍 নিকটতম জলাতঙ্ক কেন্দ্র খুঁজুন' : '📍 Find your nearest rabies centre'}
      </button>
    </div>
  );
}
