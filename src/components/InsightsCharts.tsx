import { useCallback, useEffect, useRef, useState } from 'react';
import type { Language } from '../i18n/translations';
import {
  YEARLY_DEATHS,
  YEARLY_PEP,
  DISTRICT_BURDEN,
  SEASONALITY_INDEX,
  ANIMAL_SHARES,
  SHORTAGE_DISTRICTS,
  REGIONAL_COMPARISON,
  NEWS_ARTICLES,
  KEY_STATS,
  WOUND_SITES,
  MYMENSINGH_TREND,
  type NewsArticle,
} from '../domain/insightsData';
import {
  fetchLiveWHODeaths,
  fetchLiveOWID,
  subscribeLiveNewsFeed,
  flagNewsArticle,
  type LiveDeathYear,
  type LiveOWIDCountry,
  type LiveNewsArticle,
} from '../services/directoryStore';

interface Props {
  language: Language;
  onFindCare: () => void;
}

const TEAL = '#145B52';
const AMBER = '#D97706';
const RED = '#B91C1C';
const GREY = '#9CA3AF';

/* ─────────────────────────────────────────────
   ANIMATION HOOK — fires once when element enters viewport
   Uses stroke-dashoffset for lines, opacity+translateY for bars
   Respects prefers-reduced-motion
───────────────────────────────────────────── */
function useInView(threshold = 0.3) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setInView(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setInView(true); obs.disconnect(); } },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, inView };
}

/* ─────────────────────────────────────────────
   COUNT-UP HOOK — animates a number from 0 to target
───────────────────────────────────────────── */
function useCountUp(target: number, active: boolean, duration = 900) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setValue(target); return; }
    const start = performance.now();
    const raf = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const ease = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(ease * target));
      if (t < 1) requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
  }, [active, target, duration]);
  return value;
}

/* ─────────────────────────────────────────────
   STAT CARD with count-up animation
───────────────────────────────────────────── */
function StatCard({ value, numericValue, label, sub, color = TEAL, active }: {
  value: string; numericValue?: number; label: string; sub?: string; color?: string; active: boolean;
}) {
  const counted = useCountUp(numericValue ?? 0, active && numericValue !== undefined);
  const displayValue = numericValue !== undefined
    ? value.replace(numericValue.toLocaleString(), counted.toLocaleString())
    : value;

  return (
    <div
      className="rounded-xl border border-[#172724]/12 bg-white p-4 space-y-1 transition-all duration-500"
      style={{ opacity: active ? 1 : 0, transform: active ? 'translateY(0)' : 'translateY(12px)' }}
    >
      <p className="text-3xl font-black tabular-nums" style={{ color }}>{displayValue}</p>
      <p className="text-sm font-semibold text-[#172724]">{label}</p>
      {sub && <p className="text-xs text-[#172724]/60">{sub}</p>}
    </div>
  );
}

/* ─────────────────────────────────────────────
   ANIMATED LINE CHART
───────────────────────────────────────────── */
function AnimatedLineChart({ title, source, sourceLabel, language, deathData }: {
  title: string; source: string; sourceLabel: string; language: Language;
  deathData?: { year: number; deaths: number; low?: number|null; high?: number|null; source?: string; note?: string }[];
}) {
  const bn = language === 'bn';
  const { ref, inView } = useInView(0.2);
  const [hover, setHover] = useState<number | null>(null);

  const DATA = deathData ?? YEARLY_DEATHS;

  const W = 580; const H = 220; const PAD = { l: 44, r: 20, t: 32, b: 36 };
  const iW = W - PAD.l - PAD.r; const iH = H - PAD.t - PAD.b;

  const years = DATA.map(d => d.year);
  const deaths = DATA.map(d => d.deaths);
  const maxY = Math.max(...deaths) + 30;
  const minX = Math.min(...years); const maxX = Math.max(...years);

  const toX = (y: number) => PAD.l + ((y - minX) / (maxX - minX)) * iW;
  const toY = (v: number) => PAD.t + (1 - v / maxY) * iH;

  // Build polyline string and get total length estimate for dash animation
  const pts = DATA.map(d => `${toX(d.year)},${toY(d.deaths)}`).join(' ');
  const area = `${PAD.l},${PAD.t + iH} ${pts} ${toX(maxX)},${PAD.t + iH}`;

  // Approximate path length for dasharray (sum of segment lengths)
  const pathLen = DATA.reduce((acc, d, i) => {
    if (i === 0) return 0;
    const prev = DATA[i - 1];
    const dx = toX(d.year) - toX(prev.year);
    const dy = toY(d.deaths) - toY(prev.deaths);
    return acc + Math.sqrt(dx * dx + dy * dy);
  }, 0);

  const gridYs = [0, 100, 200, 300].filter(v => v <= maxY);

  return (
    <div ref={ref} className="space-y-2">
      <h3 className="font-bold text-[#145B52] text-sm">{title}</h3>
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-xl" style={{ minWidth: 300 }}>
          {/* Grid */}
          {gridYs.map(v => (
            <g key={v}>
              <line x1={PAD.l} y1={toY(v)} x2={W - PAD.r} y2={toY(v)} stroke="#E5E7EB" strokeWidth="1" />
              <text x={PAD.l - 6} y={toY(v) + 4} textAnchor="end" fontSize="11" fill={GREY}>{v}</text>
            </g>
          ))}
          {/* X labels */}
          {DATA.filter((_, i) => i % 2 === 0).map(d => (
            <text key={d.year} x={toX(d.year)} y={H - 6} textAnchor="middle" fontSize="11" fill={GREY}>{d.year}</text>
          ))}

          {/* Area fill — fades in */}
          <polygon points={area} fill={TEAL} style={{ fillOpacity: inView ? 0.08 : 0, transition: 'fill-opacity 1s ease 0.3s' }} />

          {/* Animated line using stroke-dashoffset */}
          <polyline
            points={pts}
            fill="none"
            stroke={TEAL}
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeDasharray={pathLen}
            strokeDashoffset={inView ? 0 : pathLen}
            style={{ transition: 'stroke-dashoffset 1.4s cubic-bezier(0.4,0,0.2,1) 0.1s' }}
          />

          {/* Annotation: MDV started 2010 */}
          <line x1={toX(2010)} y1={PAD.t} x2={toX(2010)} y2={PAD.t + iH} stroke={TEAL} strokeWidth="1.5" strokeDasharray="4,3" opacity={inView ? 1 : 0} style={{ transition: 'opacity 0.4s ease 1.2s' }} />
          <text x={toX(2010) + 4} y={PAD.t + 14} fontSize="10" fill={TEAL} fontWeight="600" opacity={inView ? 1 : 0} style={{ transition: 'opacity 0.4s ease 1.4s' }}>
            {bn ? 'MDV শুরু' : 'MDV started'}
          </text>

          {/* Annotation: programme halted 2024 */}
          <line x1={toX(2024)} y1={PAD.t} x2={toX(2024)} y2={PAD.t + iH} stroke={RED} strokeWidth="1.5" strokeDasharray="4,3" opacity={inView ? 1 : 0} style={{ transition: 'opacity 0.4s ease 1.2s' }} />
          <text x={toX(2024) - 56} y={PAD.t + 14} fontSize="10" fill={RED} fontWeight="600" opacity={inView ? 1 : 0} style={{ transition: 'opacity 0.4s ease 1.4s' }}>
            {bn ? 'MDV বন্ধ' : 'MDV halted'}
          </text>

          {/* Dots + tooltips — appear after line is drawn */}
          {inView && DATA.map((d, i) => {
            const isPartial = d.note?.includes('Partial') || d.note?.includes('partial');
            return (
              <g key={d.year} style={{ opacity: inView ? 1 : 0, transition: `opacity 0.3s ease ${0.1 + i * 0.08}s` }}
                onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
                <circle cx={toX(d.year)} cy={toY(d.deaths)} r={hover === i ? 7 : 5}
                  fill={hover === i ? (isPartial ? AMBER : TEAL) : 'white'}
                  stroke={isPartial ? AMBER : TEAL} strokeWidth={isPartial ? 2 : 2}
                  strokeDasharray={isPartial ? '3,2' : undefined}
                  style={{ cursor: 'pointer', transition: 'r 0.15s' }} />
                {hover === i && (
                  <g>
                    <rect x={toX(d.year) - 42} y={toY(d.deaths) - 44} width="84" height={d.note ? 36 : 24} rx="5" fill="#172724" fillOpacity="0.92" />
                    <text x={toX(d.year)} y={toY(d.deaths) - 27} textAnchor="middle" fontSize="11" fill="white" fontWeight="700">
                      {d.year}: {d.deaths}{isPartial ? '*' : ''} {bn ? 'মৃত্যু' : 'deaths'}
                    </text>
                    {d.note && <text x={toX(d.year)} y={toY(d.deaths) - 13} textAnchor="middle" fontSize="9" fill="#94a3b8">{isPartial ? (bn ? '* আংশিক তথ্য' : '* partial data') : d.note}</text>}
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      {/* 2026 pace alert */}
      <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800 flex items-start gap-2">
        <span className="shrink-0 font-bold">⚡</span>
        <span>
          {bn
            ? `২০২৬ সালের হিসাব: মার্চ পর্যন্ত ১৯ মৃত্যু, মে পর্যন্ত ২৫ — পুরো বছর ধরলে ২০২৫-কে ছাড়িয়ে যেতে পারে। (সূত্র: Prothom Alo, Daily Star)`
            : `2026 pace: 19 deaths by 17 Mar, 25 by mid-May — on track to exceed 2025's full-year total of 59. (Prothom Alo / Daily Star May 2026)`}
        </span>
      </div>
      <p className="text-[11px] text-[#172724]/50">
        {bn ? 'সূত্র:' : 'Source:'}{' '}
        <a href={source} target="_blank" rel="noreferrer" className="underline text-[#145B52]">{sourceLabel}</a>
        {bn ? ' · IDH ঢাকার তথ্য মাত্র (জাতীয় সংখ্যা আরো বেশি) · ২০২৬ আংশিক (ড্যাশড বিন্দু)' : ' · IDH Dhaka data only (national figure is higher) · 2026 partial (dashed dot)'}
      </p>
    </div>
  );
}

/* ─────────────────────────────────────────────
   ANIMATED HORIZONTAL BAR CHART
───────────────────────────────────────────── */
function AnimatedBars({ language }: { language: Language }) {
  const bn = language === 'bn';
  const { ref, inView } = useInView(0.2);
  const max = Math.max(...DISTRICT_BURDEN.map(d => d.deaths));

  return (
    <div ref={ref} className="space-y-2">
      <h3 className="font-bold text-[#145B52] text-sm">
        {bn ? 'জেলা অনুযায়ী মৃত্যু (২০১৩–২০১৫, ২৫৬ জন, ৪৪ জেলা)' : 'Deaths by district (2013–2015, 256 deaths, 44 districts)'}
      </h3>
      <div className="space-y-1.5">
        {DISTRICT_BURDEN.map((d, i) => {
          const isOther = d.district.startsWith('Other');
          const delay = `${i * 60}ms`;
          const pct = (d.deaths / max) * 100;
          return (
            <div key={d.district} className="flex items-center gap-2">
              <span className="w-28 shrink-0 text-xs text-[#172724]/70 text-right">{d.district}</span>
              <div className="flex-1 bg-[#E5E7EB] rounded-full h-5 overflow-hidden relative">
                <div className="h-5 rounded-full"
                  style={{
                    width: inView ? `${pct}%` : '0%',
                    background: isOther ? GREY : TEAL,
                    opacity: isOther ? 0.5 : 1,
                    transition: `width 0.7s cubic-bezier(0.4,0,0.2,1) ${delay}`,
                  }}
                />
                <span className="absolute left-2 top-0.5 text-xs font-bold text-white"
                  style={{ opacity: inView ? 1 : 0, transition: `opacity 0.3s ease ${delay}` }}>
                  {d.deaths}
                </span>
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-[11px] text-[#172724]/50">
        {bn ? 'সূত্র: Rana et al. 2020 Heliyon' : 'Source: Rana et al. 2020 Heliyon'}
        {' · '}<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC7679256/" target="_blank" rel="noreferrer" className="underline text-[#145B52]">PMC7679256</a>
      </p>
    </div>
  );
}

/* ─────────────────────────────────────────────
   SEASONALITY BARS (animated height)
───────────────────────────────────────────── */
function SeasonalityBars({ language }: { language: Language }) {
  const bn = language === 'bn';
  const { ref, inView } = useInView(0.2);
  const max = Math.max(...SEASONALITY_INDEX.map(s => s.index));

  return (
    <div ref={ref} className="space-y-2">
      <h3 className="font-bold text-[#145B52] text-sm">
        {bn ? 'কামড়ের ঋতুপ্রবণতা (মাসিক)' : 'Bite seasonality (monthly)'}
      </h3>
      <div className="flex items-end gap-1 h-20">
        {SEASONALITY_INDEX.map((s, i) => {
          const h = Math.round((s.index / max) * 72);
          const isPeak = s.index >= 10;
          return (
            <div key={s.month} className="flex-1 flex flex-col items-center gap-1">
              <div className="w-full rounded-t-sm"
                style={{
                  height: inView ? `${h}px` : '2px',
                  background: isPeak ? RED : `rgba(20,91,82,${0.2 + (s.index / max) * 0.65})`,
                  transition: `height 0.5s cubic-bezier(0.4,0,0.2,1) ${i * 40}ms`,
                }}
              />
              <span className="text-[9px] font-semibold text-[#172724]/60 leading-none">
                {bn ? s.monthBn : s.month}
              </span>
            </div>
          );
        })}
      </div>
      <p className="text-[11px] text-[#172724]/50 flex items-center gap-1.5">
        <span className="inline-block w-3 h-3 rounded-sm" style={{ background: RED }} />
        {bn ? 'অক্টোবর–ফেব্রুয়ারি শীর্ষ মৌসুম · সূত্র: PMC12173383 (ময়মনসিংহ)' : 'Oct–Feb peak season · Source: PMC12173383 (Mymensingh)'}
      </p>
    </div>
  );
}

/* ─────────────────────────────────────────────
   ANIMAL SHARES — stacked bar animated
───────────────────────────────────────────── */
function AnimalShareBars({ language }: { language: Language }) {
  const bn = language === 'bn';
  const { ref, inView } = useInView(0.2);

  return (
    <div ref={ref} className="space-y-3">
      <h3 className="font-bold text-[#145B52] text-sm">
        {bn ? 'কামড়দানকারী প্রাণী — ময়মনসিংহ' : 'Biting animal type — Mymensingh'}
      </h3>
      {ANIMAL_SHARES.map((y, yi) => (
        <div key={y.year} className="space-y-1">
          <p className="text-xs font-bold text-[#172724]/70">{y.year}</p>
          <div className="flex h-9 rounded-lg overflow-hidden">
            {[
              { pct: y.dogs, color: TEAL, label: bn ? `কুকুর ${y.dogs}%` : `Dogs ${y.dogs}%` },
              { pct: y.cats, color: AMBER, label: bn ? `বিড়াল ${y.cats}%` : `Cats ${y.cats}%` },
              { pct: y.foxJackal, color: RED, label: bn ? `শিয়াল ${y.foxJackal}%` : `Fox/Jackal ${y.foxJackal}%` },
              { pct: y.other, color: GREY, label: `${y.other}%` },
            ].map((seg, si) => (
              <div key={si} className="flex items-center justify-center overflow-hidden"
                style={{
                  width: inView ? `${seg.pct}%` : '0%',
                  background: seg.color,
                  transition: `width 0.7s cubic-bezier(0.4,0,0.2,1) ${yi * 100 + si * 80}ms`,
                }}>
                <span className="text-[10px] font-bold text-white whitespace-nowrap px-1">{inView ? seg.label : ''}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
      <p className="text-[11px] text-red-700 font-semibold">
        {bn ? '⚠ ২০২৩-এ বিড়াল (৫৩%) কুকুরকে (৪৩%) ছাড়িয়ে গেছে। শিয়ালের হার বাড়ছে।' : '⚠ In 2023 cats (53%) surpassed dogs (43%). Fox/jackal share is rising.'}
      </p>
    </div>
  );
}

/* ─────────────────────────────────────────────
   PEP VOLUME — area chart animated
───────────────────────────────────────────── */
function PEPChart({ language }: { language: Language }) {
  const bn = language === 'bn';
  const { ref, inView } = useInView(0.2);
  const [hover, setHover] = useState<number | null>(null);

  const W = 400; const H = 160; const PAD = { l: 48, r: 16, t: 20, b: 32 };
  const iW = W - PAD.l - PAD.r; const iH = H - PAD.t - PAD.b;
  const maxV = 160000;
  const toX = (i: number) => PAD.l + (i / (YEARLY_PEP.length - 1)) * iW;
  const toY = (v: number) => PAD.t + (1 - v / maxV) * iH;

  const pts = YEARLY_PEP.map((d, i) => `${toX(i)},${toY(d.idh)}`).join(' ');
  const pathLen = YEARLY_PEP.reduce((acc, d, i) => {
    if (i === 0) return 0;
    const prev = YEARLY_PEP[i - 1];
    const dx = toX(i) - toX(i - 1);
    const dy = toY(d.idh) - toY(prev.idh);
    return acc + Math.sqrt(dx * dx + dy * dy);
  }, 0);
  const area = `${PAD.l},${PAD.t + iH} ${pts} ${toX(YEARLY_PEP.length - 1)},${PAD.t + iH}`;

  return (
    <div ref={ref} className="space-y-2">
      <h3 className="font-bold text-[#145B52] text-sm">
        {bn ? 'IDH ঢাকায় PEP রোগী (বার্ষিক)' : 'PEP patients at IDH Dhaka (annual)'}
      </h3>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full max-w-sm">
        {[0, 50000, 100000, 150000].map(v => (
          <g key={v}>
            <line x1={PAD.l} y1={toY(v)} x2={W - PAD.r} y2={toY(v)} stroke="#E5E7EB" strokeWidth="1" />
            <text x={PAD.l - 6} y={toY(v) + 4} textAnchor="end" fontSize="10" fill={GREY}>
              {v === 0 ? '0' : `${v / 1000}K`}
            </text>
          </g>
        ))}
        {YEARLY_PEP.map((d, i) => (
          <text key={d.year} x={toX(i)} y={H - 6} textAnchor="middle" fontSize="10" fill={GREY}>{d.year}</text>
        ))}
        <polygon points={area} fill={TEAL}
          style={{ fillOpacity: inView ? 0.12 : 0, transition: 'fill-opacity 0.8s ease 0.3s' }} />
        <polyline points={pts} fill="none" stroke={TEAL} strokeWidth="2.5" strokeLinejoin="round"
          strokeDasharray={pathLen} strokeDashoffset={inView ? 0 : pathLen}
          style={{ transition: 'stroke-dashoffset 1.1s cubic-bezier(0.4,0,0.2,1) 0.1s' }} />
        {inView && YEARLY_PEP.map((d, i) => (
          <g key={d.year} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <circle cx={toX(i)} cy={toY(d.idh)} r={hover === i ? 7 : 5}
              fill={hover === i ? TEAL : 'white'} stroke={TEAL} strokeWidth="2"
              style={{ cursor: 'pointer', transition: 'r 0.15s', opacity: inView ? 1 : 0 }} />
            <text x={toX(i)} y={toY(d.idh) - (hover === i ? 16 : 12)} textAnchor="middle"
              fontSize={hover === i ? 12 : 10} fill={TEAL} fontWeight="700"
              style={{ opacity: inView ? 1 : 0, transition: 'opacity 0.3s ease 0.8s' }}>
              {(d.idh / 1000).toFixed(0)}K
            </text>
          </g>
        ))}
      </svg>
      <p className="text-[11px] text-[#172724]/50">
        {bn ? 'সূত্র: Prothom Alo · IDH ঢাকার তথ্য মাত্র; জাতীয় ~৪ লাখ+/বছর' : 'Source: Prothom Alo · IDH Dhaka only; national ~400,000+/year'}
      </p>
    </div>
  );
}

/* ─────────────────────────────────────────────
   REGIONAL COMPARISON — animated bars
───────────────────────────────────────────── */
function RegionalChart({ language, countries }: {
  language: Language;
  countries: { country: string; year: number; deaths: number; population_m: number; perMillion?: number; history?: {year:number; deaths:number}[] }[];
}) {
  const bn = language === 'bn';
  const { ref, inView } = useInView(0.2);
  const [hoverCountry, setHoverCountry] = useState<string | null>(null);
  const max = Math.max(...countries.map(r => r.deaths), 1);
  const withRate = countries.map(r => ({
    ...r,
    ratePer100k: ((r.deaths / r.population_m) / 10).toFixed(3),
  }));
  const latestYear = Math.max(...countries.map(r => r.year));

  return (
    <div ref={ref} className="space-y-3">
      <h3 className="font-bold text-[#145B52] text-sm">
        {bn ? `আঞ্চলিক তুলনা (সর্বশেষ ${latestYear})` : `Regional comparison (latest ${latestYear})`}
      </h3>
      <div className="flex flex-wrap gap-4">
        {/* Absolute deaths */}
        <div className="flex-1 min-w-48 space-y-2">
          <h4 className="text-xs font-bold text-[#172724]/70 uppercase tracking-wide">
            {bn ? 'বার্ষিক মৃত্যু (মোট)' : 'Annual deaths (total)'}
          </h4>
          {[...countries].sort((a,b) => b.deaths - a.deaths).map((r, i) => (
            <div key={r.country} className="flex items-center gap-2"
              onMouseEnter={() => setHoverCountry(r.country)}
              onMouseLeave={() => setHoverCountry(null)}>
              <span className={`w-20 shrink-0 text-xs font-${r.country === 'Bangladesh' ? 'bold text-[#145B52]' : 'normal text-[#172724]/70'}`}>
                {r.country}
              </span>
              <div className="flex-1 bg-[#E5E7EB] rounded-full h-4 overflow-hidden">
                <div className="h-4 rounded-full flex items-center pl-1.5 transition-all duration-200"
                  style={{
                    width: inView ? `${(r.deaths / max) * 100}%` : '0%',
                    background: r.country === 'Bangladesh' ? TEAL : (hoverCountry === r.country ? '#64748B' : '#94A3B8'),
                    transition: `width 0.6s cubic-bezier(0.4,0,0.2,1) ${i * 80}ms, background 0.2s`,
                  }}>
                  <span className="text-[9px] font-bold text-white">{r.deaths}</span>
                </div>
              </div>
              <span className="text-[9px] text-[#172724]/40 tabular-nums">{r.year}</span>
            </div>
          ))}
        </div>

        {/* Per-capita rate */}
        <div className="flex-1 min-w-48 space-y-2">
          <h4 className="text-xs font-bold text-[#172724]/70 uppercase tracking-wide">
            {bn ? 'প্রতি ১ লাখে মৃত্যু' : 'Deaths per 100k population'}
          </h4>
          {[...withRate].sort((a, b) => Number(b.ratePer100k) - Number(a.ratePer100k)).map((r, i) => {
            const maxRate = Math.max(...withRate.map(x => Number(x.ratePer100k)));
            return (
              <div key={r.country} className="flex items-center gap-2">
                <span className={`w-20 shrink-0 text-xs font-${r.country === 'Bangladesh' ? 'bold text-[#145B52]' : 'normal text-[#172724]/70'}`}>
                  {r.country}
                </span>
                <div className="flex-1 bg-[#E5E7EB] rounded-full h-4 overflow-hidden">
                  <div className="h-4 rounded-full flex items-center pl-1.5"
                    style={{
                      width: inView ? `${(Number(r.ratePer100k) / maxRate) * 100}%` : '0%',
                      background: r.country === 'Bangladesh' ? RED : '#94A3B8',
                      transition: `width 0.6s cubic-bezier(0.4,0,0.2,1) ${i * 80}ms`,
                    }}>
                    <span className="text-[9px] font-bold text-white">{r.ratePer100k}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Historical trend for hovered country — if live OWID data has history */}
      {hoverCountry && withRate.find(r => r.country === hoverCountry)?.history?.length ? (
        <div className="rounded-lg border border-[#172724]/10 bg-[#F7F5EF]/60 p-3 text-xs">
          <p className="font-bold text-[#172724] mb-1">{hoverCountry} — {bn ? 'বার্ষিক মৃত্যু ইতিহাস' : 'annual deaths history'}</p>
          <div className="flex flex-wrap gap-2">
            {(withRate.find(r => r.country === hoverCountry)?.history ?? [])
              .filter(h => h.year >= 2010)
              .map(h => (
                <span key={h.year} className="tabular-nums text-[#172724]/70">
                  {h.year}: <strong>{h.deaths}</strong>
                </span>
              ))}
          </div>
        </div>
      ) : null}

      <p className="text-[11px] text-[#172724]/50">
        {bn
          ? 'সূত্র: Our World in Data / WHO GHO (স্বয়ংক্রিয় সাপ্তাহিক আপডেট)'
          : 'Source: Our World in Data / WHO GHO (auto-updated weekly)'}
      </p>
    </div>
  );
}

/* ─────────────────────────────────────────────
   SHORTAGE MAP — interactive district list
───────────────────────────────────────────── */
function ShortagePanel({ language }: { language: Language }) {
  const bn = language === 'bn';
  const confirmed = SHORTAGE_DISTRICTS.filter(d => d.severity === 'confirmed');
  const reported = SHORTAGE_DISTRICTS.filter(d => d.severity === 'reported');

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        <div className="rounded-xl border-2 border-red-500 bg-red-50 px-4 py-3 text-center min-w-24">
          <p className="text-2xl font-black text-red-700">{confirmed.length}</p>
          <p className="text-xs font-semibold text-red-700">{bn ? 'নিশ্চিত সংকট' : 'confirmed shortage'}</p>
        </div>
        <div className="rounded-xl border-2 border-amber-400 bg-amber-50 px-4 py-3 text-center min-w-24">
          <p className="text-2xl font-black text-amber-700">{reported.length}</p>
          <p className="text-xs font-semibold text-amber-700">{bn ? 'রিপোর্টকৃত সংকট' : 'reported shortage'}</p>
        </div>
        <div className="rounded-xl border border-[#172724]/12 bg-white px-4 py-3 text-center min-w-24">
          <p className="text-2xl font-black text-[#172724]">0%</p>
          <p className="text-xs font-semibold text-[#172724]/70">{bn ? 'মৃতদের RIG পেয়েছেন' : 'of deaths received RIG'}</p>
        </div>
      </div>

      <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1 scrollbar-thin">
        {SHORTAGE_DISTRICTS.map(d => (
          <a key={d.district + d.period} href={d.source} target="_blank" rel="noreferrer"
            className={`flex items-start justify-between gap-2 rounded-lg border px-3 py-2 text-xs hover:opacity-80 transition-opacity ${
              d.severity === 'confirmed' ? 'border-red-200 bg-red-50' : 'border-amber-200 bg-amber-50'
            }`}>
            <div>
              <span className="font-bold text-[#172724]">{d.district}</span>
              <span className="text-[#172724]/50 ml-1">({d.division})</span>
              <p className="text-[#172724]/70 mt-0.5">{d.facility}</p>
              <p className="text-[#172724]/50">{d.period}</p>
            </div>
            <span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
              d.severity === 'confirmed' ? 'bg-red-200 text-red-900' : 'bg-amber-200 text-amber-900'
            }`}>
              {d.severity === 'confirmed' ? (bn ? 'নিশ্চিত' : '✓') : (bn ? 'রিপোর্ট' : '!')}
            </span>
          </a>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   NEWS CARD
───────────────────────────────────────────── */
const TAG_STYLES: Record<NewsArticle['tag'], { bg: string; text: string; label: string; labelBn: string }> = {
  shortage: { bg: 'bg-red-100', text: 'text-red-700', label: 'Shortage', labelBn: 'টিকা সংকট' },
  deaths: { bg: 'bg-red-200', text: 'text-red-800', label: 'Deaths', labelBn: 'মৃত্যু' },
  policy: { bg: 'bg-blue-100', text: 'text-blue-700', label: 'Policy', labelBn: 'নীতি' },
  science: { bg: 'bg-purple-100', text: 'text-purple-700', label: 'Science', labelBn: 'গবেষণা' },
  alert: { bg: 'bg-amber-100', text: 'text-amber-700', label: 'Alert', labelBn: 'সতর্কতা' },
};

// Source initials for placeholder thumbnails
const SOURCE_COLORS: Record<string, string> = {
  'Prothom Alo': '#145B52',
  'Dhaka Tribune': '#1D4ED8',
  'The Daily Star': '#065F46',
  'The Business Standard': '#92400E',
  'Daily Ittefaq': '#7C3AED',
  'Financial Express': '#B45309',
  'Khaleej Times / AFP': '#374151',
};

function NewsCard({ article, language }: { article: NewsArticle; language: Language }) {
  const bn = language === 'bn';
  const tag = TAG_STYLES[article.tag];
  const [imgError, setImgError] = useState(false);
  const bgColor = SOURCE_COLORS[article.source] ?? '#374151';
  const initial = article.source.split(' ')[0][0];

  const dateFormatted = new Date(article.date + 'T00:00:00').toLocaleDateString(
    bn ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }
  );

  return (
    <a href={article.url} target="_blank" rel="noreferrer"
      className="flex gap-3 rounded-xl border border-[#172724]/12 bg-white p-3 hover:border-[#145B52]/40 hover:shadow-sm transition-all group">
      {/* Thumbnail */}
      <div className="shrink-0 w-16 h-16 rounded-lg overflow-hidden">
        {article.thumbnailUrl && !imgError ? (
          <img src={article.thumbnailUrl} alt="" className="w-full h-full object-cover"
            onError={() => setImgError(true)} loading="lazy" />
        ) : (
          <div className="w-full h-full flex items-center justify-center"
            style={{ background: bgColor }}>
            {article.url ? (
              <img
                src={`https://www.google.com/s2/favicons?domain=${new URL(article.url).hostname}&sz=64`}
                alt=""
                className="w-8 h-8 rounded"
                loading="lazy"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                  (e.currentTarget.nextElementSibling as HTMLElement | null)?.classList.remove('hidden');
                }}
              />
            ) : null}
            <span className={`text-xl font-black text-white ${article.url ? 'hidden' : ''}`}>{initial}</span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className={`text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded ${tag.bg} ${tag.text}`}>
            {bn ? tag.labelBn : tag.label}
          </span>
          <span className="text-[10px] text-[#172724]/50 tabular-nums">{dateFormatted}</span>
        </div>
        <p className="text-xs font-bold text-[#172724] leading-snug line-clamp-2 group-hover:text-[#145B52] transition-colors">
          {bn && article.titleBn ? article.titleBn : article.titleEn}
        </p>
        <p className="text-[10px] text-[#172724]/60 leading-snug line-clamp-2">{article.summaryEn}</p>
        <p className="text-[10px] font-semibold text-[#172724]/40">{article.source} ↗</p>
      </div>
    </a>
  );
}

/* ─────────────────────────────────────────────
   DEMOGRAPHICS DONUT — SVG
───────────────────────────────────────────── */
function DemographicsDonuts({ language }: { language: Language }) {
  const bn = language === 'bn';
  const { ref, inView } = useInView(0.2);

  const donuts = [
    { pct: KEY_STATS.maleSharePct, label: bn ? 'পুরুষ' : 'Male', color: TEAL, rest: bn ? 'নারী' : 'Female' },
    { pct: KEY_STATS.childrenSharePct, label: bn ? 'শিশু ০–১৪ বছর' : 'Children 0–14', color: AMBER, rest: bn ? 'বড়রা' : 'Adults' },
    { pct: KEY_STATS.pepCompletionRate, label: bn ? 'PEP কোর্স সম্পন্ন' : 'PEP course completed', color: RED, rest: bn ? 'ছেড়ে দেন' : 'Drop out' },
  ];

  return (
    <div ref={ref} className="space-y-3">
      <h3 className="font-bold text-[#145B52] text-sm">
        {bn ? 'কামড় শিকার ও চিকিৎসার পরিসংখ্যান' : 'Bite victim & treatment statistics'}
      </h3>
      <div className="flex flex-wrap gap-4 justify-center sm:justify-start">
        {donuts.map((d) => {
          const r = 32; const circ = 2 * Math.PI * r;
          const dash = (d.pct / 100) * circ;
          return (
            <div key={d.label} className="flex flex-col items-center gap-2">
              <svg width="80" height="80" viewBox="0 0 80 80">
                <circle cx="40" cy="40" r={r} fill="none" stroke="#E5E7EB" strokeWidth="8" />
                <circle cx="40" cy="40" r={r} fill="none" stroke={d.color} strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={inView ? circ - dash : circ}
                  transform="rotate(-90 40 40)"
                  style={{ transition: 'stroke-dashoffset 1s cubic-bezier(0.4,0,0.2,1) 0.2s' }}
                />
                <text x="40" y="44" textAnchor="middle" fontSize="13" fontWeight="800" fill={d.color}>
                  {d.pct}%
                </text>
              </svg>
              <p className="text-xs font-semibold text-[#172724] text-center max-w-20 leading-tight">{d.label}</p>
            </div>
          );
        })}
      </div>
      <p className="text-[11px] text-[#172724]/50">
        {bn ? 'সূত্র: PMC12173383 (ময়মনসিংহ ২০২২–২০২৩); PMC13308319 (IDH ২০২৩)' : 'Sources: PMC12173383 (Mymensingh 2022–2023); PMC13308319 (IDH 2023)'}
      </p>
    </div>
  );
}

/* ─────────────────────────────────────────────
   WOUND SITE DISTRIBUTION CHART
   Source: 256 fatal cases 2013-15 (Rana et al. 2020 Heliyon)
───────────────────────────────────────────── */
function WoundSiteChart({ language }: { language: Language }) {
  const bn = language === 'bn';
  const { ref, inView } = useInView(0.2);
  const max = Math.max(...WOUND_SITES.map(w => w.pct));

  return (
    <div ref={ref} className="space-y-3">
      <div className="space-y-1">
        <h3 className="font-bold text-[#145B52] text-sm">
          {bn ? 'কামড়ের স্থান (২৫৬ মৃত্যু, ২০১৩–১৫)' : 'Bite location (256 fatal cases, 2013–15)'}
        </h3>
        <p className="text-xs text-[#172724]/60">
          {bn ? 'সূত্র: Rana et al. 2020 Heliyon (PMC7679256)' : 'Source: Rana et al. 2020 Heliyon (PMC7679256)'}
        </p>
      </div>
      <div className="space-y-2">
        {WOUND_SITES.map((w, i) => (
          <div key={w.site} className="space-y-0.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#172724]">{bn ? w.siteBn : w.site}</span>
              <span className="tabular-nums text-[#172724]/70 font-bold">{w.pct}%</span>
            </div>
            <div className="h-5 bg-[#E5E7EB] rounded-full overflow-hidden">
              <div className="h-5 rounded-full flex items-center pl-2"
                style={{
                  width: inView ? `${(w.pct / max) * 100}%` : '0%',
                  background: w.color,
                  transition: `width 0.7s cubic-bezier(0.4,0,0.2,1) ${i * 80}ms`,
                }}>
                {w.pct > 10 && <span className="text-[9px] font-bold text-white">{w.pct}%</span>}
              </div>
            </div>
            {w.site === 'Face' && (
              <p className="text-[10px] text-red-600 font-semibold">
                ⚡ {bn ? 'সবচেয়ে দ্রুত মৃত্যু — সংক্ষিপ্ততম ইনকিউবেশন' : 'Fastest fatality — shortest incubation period'}
              </p>
            )}
          </div>
        ))}
      </div>
      {/* Key clinical insight */}
      <div className="rounded-lg bg-[#FEF2F2] border border-red-200 px-3 py-2 text-xs text-red-800 space-y-1">
        <p className="font-bold">{bn ? '⚠ গুরুত্বপূর্ণ:' : '⚠ Critical finding:'}</p>
        <p>{bn
          ? `মৃত্যুর ${KEY_STATS.catIIIFatalShare}% ছিল ক্যাটাগরি-III কামড় — রক্ত না বের হলেও ক্যাটাগরি-II অবহেলা করবেন না।`
          : `${KEY_STATS.catIIIFatalShare}% of rabies deaths were Category III bites. Even Cat II (scratches without bleeding) can be fatal — always seek care.`}
        </p>
        <p>{bn
          ? `${KEY_STATS.multipleWoundsPct}% মৃতের ক্ষত একাধিক ছিল — একাধিক কামড় মানেই উচ্চ ঝুঁকি।`
          : `${KEY_STATS.multipleWoundsPct}% of fatal cases had multiple wounds — multiple bites = very high risk.`}
        </p>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   MYMENSINGH DISTRICT TREND CHART
   Source: SK Hospital registry, medRxiv 2024
───────────────────────────────────────────── */
function MymensinghTrend({ language }: { language: Language }) {
  const bn = language === 'bn';
  const { ref, inView } = useInView(0.2);
  const maxCases = Math.max(...MYMENSINGH_TREND.map(d => d.cases));

  return (
    <div ref={ref} className="space-y-3">
      <div className="space-y-1">
        <h3 className="font-bold text-[#145B52] text-sm">
          {bn ? 'ময়মনসিংহ জেলা: কামড়ের প্রবণতা ও চিকিৎসা' : 'Mymensingh district: bite trend & treatment'}
        </h3>
        <p className="text-xs text-[#172724]/60">
          {bn ? 'সূত্র: SK হাসপাতাল রেজিস্ট্রি, medRxiv 2024' : 'Source: SK Hospital registry, medRxiv 2024'}
        </p>
      </div>

      {/* Case count bars */}
      <div className="space-y-2">
        {MYMENSINGH_TREND.map((d, i) => (
          <div key={d.year} className="space-y-0.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#172724]">{d.year}</span>
              <span className="tabular-nums font-bold text-[#145B52]">
                {d.cases.toLocaleString()} {bn ? 'জন' : 'cases'}
              </span>
            </div>
            <div className="h-6 bg-[#E5E7EB] rounded-full overflow-hidden">
              <div className="h-6 rounded-full flex items-center pl-2"
                style={{
                  width: inView ? `${(d.cases / maxCases) * 100}%` : '0%',
                  background: TEAL,
                  transition: `width 0.7s cubic-bezier(0.4,0,0.2,1) ${i * 150}ms`,
                }}>
                <span className="text-[9px] font-bold text-white">{d.cases.toLocaleString()}</span>
              </div>
            </div>
          </div>
        ))}
        <p className="text-xs text-red-600 font-semibold">
          ↑ {bn ? 'এক বছরে ২৭% বৃদ্ধি (২০২২→২০২৩)' : '27% rise in one year (2022→2023)'}
        </p>
      </div>

      {/* RIG receipt rate */}
      <div className="space-y-2 border-t border-[#172724]/10 pt-3">
        <h4 className="text-xs font-bold text-[#172724]/70 uppercase">
          {bn ? 'ক্যাট-III রোগীর মধ্যে RIG প্রাপ্তির হার' : 'RIG receipt rate among Cat-III patients'}
        </h4>
        {MYMENSINGH_TREND.map((d, i) => (
          <div key={`rig-${d.year}`} className="flex items-center gap-3">
            <span className="w-10 text-xs font-semibold text-[#172724]/70">{d.year}</span>
            <div className="flex-1 h-4 bg-[#E5E7EB] rounded-full overflow-hidden">
              <div className="h-4 rounded-full"
                style={{
                  width: inView ? `${(d.rigCatIIIPct / 10) * 100}%` : '0%',
                  background: RED,
                  transition: `width 0.7s ease ${0.3 + i * 0.15}s`,
                }} />
            </div>
            <span className="tabular-nums text-xs font-bold text-red-700">{d.rigCatIIIPct}%</span>
          </div>
        ))}
        <p className="text-[10px] text-[#172724]/50">
          {bn
            ? 'মাত্র ৬.৫% Cat-III রোগী RIG পাচ্ছেন — WHO মান অনুযায়ী ১০০% পাওয়া উচিত।'
            : 'Only 6.5% of Cat-III patients receive RIG — WHO protocol requires 100%.'}
        </p>
      </div>

      {/* Prompt vaccination */}
      <div className="space-y-2 border-t border-[#172724]/10 pt-3">
        <h4 className="text-xs font-bold text-[#172724]/70 uppercase">
          {bn ? 'দ্রুত টিকা গ্রহণের হার' : 'Prompt vaccination rate'}
        </h4>
        {MYMENSINGH_TREND.map((d, i) => (
          <div key={`vax-${d.year}`} className="flex items-center gap-3">
            <span className="w-10 text-xs font-semibold text-[#172724]/70">{d.year}</span>
            <div className="flex-1 h-4 bg-[#E5E7EB] rounded-full overflow-hidden">
              <div className="h-4 rounded-full"
                style={{
                  width: inView ? `${(d.promptVaxPct / 20) * 100}%` : '0%',
                  background: '#D97706',
                  transition: `width 0.7s ease ${0.3 + i * 0.15}s`,
                }} />
            </div>
            <span className="tabular-nums text-xs font-bold text-amber-700">{d.promptVaxPct}%</span>
          </div>
        ))}
        <p className="text-[10px] text-[#172724]/50">
          {bn
            ? 'বেশিরভাগ রোগী প্রথমে ঐতিহ্যবাহী চিকিৎসকের কাছে যান — মূল্যবান সময় নষ্ট হয়।'
            : 'Most patients seek traditional healers first — wasting critical hours before vaccination.'}
        </p>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   MAIN EXPORT
───────────────────────────────────────────── */
export function InsightsCharts({ language, onFindCare }: Props) {
  const bn = language === 'bn';
  const [activeTab, setActiveTab] = useState<'overview' | 'shortage' | 'animals' | 'global' | 'news'>('overview');
  const { ref: statsRef, inView: statsInView } = useInView(0.2);

  // ── Live data from Firestore (falls back to static if not yet populated) ──
  const [liveDeaths, setLiveDeaths] = useState<LiveDeathYear[] | null>(null);
  const [liveDeathsSource, setLiveDeathsSource] = useState<string>('');
  const [liveDeathsFetched, setLiveDeathsFetched] = useState<string>('');
  const [liveRegional, setLiveRegional] = useState<LiveOWIDCountry[] | null>(null);
  const [liveRegionalFetched, setLiveRegionalFetched] = useState<string>('');
  const [liveNews, setLiveNews] = useState<LiveNewsArticle[] | null>(null);
  const [liveDataLoading, setLiveDataLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLiveDataLoading(true);

    // Fetch WHO deaths and OWID in parallel
    Promise.all([fetchLiveWHODeaths(), fetchLiveOWID()]).then(([who, owid]) => {
      if (cancelled) return;
      if (who && who.years.length > 0) {
        setLiveDeaths(who.years);
        setLiveDeathsSource(who.sourceUrl);
        setLiveDeathsFetched(who.fetchedDate);
      }
      if (owid && owid.countries.length > 0) {
        setLiveRegional(owid.countries);
        setLiveRegionalFetched(owid.fetchedDate);
      }
      setLiveDataLoading(false);
    }).catch(() => { if (!cancelled) setLiveDataLoading(false); });

    // Subscribe to live news feed (real-time)
    const unsub = subscribeLiveNewsFeed((articles) => {
      if (!cancelled) setLiveNews(articles);
    });

    return () => { cancelled = true; unsub(); };
  }, []);

  // Merge: use live WHO data if available, else static
  const effectiveDeaths = liveDeaths ?? YEARLY_DEATHS.map(d => ({
    year: d.year, deaths: d.deaths, low: null, high: null, source: d.source,
  }));

  // Effective regional: live OWID or static
  const effectiveRegional = liveRegional ?? REGIONAL_COMPARISON.map(r => ({
    country: r.country, year: r.year, deaths: r.deaths,
    population_m: r.population_m,
    perMillion: Math.round((r.deaths / r.population_m) * 10) / 10,
    history: [],
  }));

  // Effective news: live if populated, else static NEWS_ARTICLES
  const effectiveNews: (LiveNewsArticle | NewsArticle)[] = liveNews && liveNews.length > 0
    ? liveNews
    : NEWS_ARTICLES.map(a => ({
        id: a.id, titleEn: a.titleEn, titleBn: a.titleBn ?? '',
        source: a.source, date: a.date, url: a.url,
        summaryEn: a.summaryEn, summaryBn: '',
        tag: a.tag, detectedDate: a.date, status: 'live' as const,
      }));

  const tabs: { id: typeof activeTab; label: string; emoji: string }[] = [
    { id: 'overview', label: bn ? 'প্রবণতা' : 'Trends', emoji: '📈' },
    { id: 'shortage', label: bn ? 'সংকট' : 'Shortage', emoji: '⚠' },
    { id: 'animals', label: bn ? 'প্রাণী' : 'Animals', emoji: '🐾' },
    { id: 'global', label: bn ? 'বৈশ্বিক' : 'Global', emoji: '🌏' },
    { id: 'news', label: bn ? 'সংবাদ' : 'News', emoji: '📰' },
  ];

  const useCallback_findCare = useCallback(() => onFindCare(), [onFindCare]);

  return (
    <div className="space-y-6">

      {/* Stat cards row — animated, updated with 2026 data */}
      <div ref={statsRef} className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard active={statsInView}
          value="146,243"
          numericValue={146243}
          label={bn ? 'IDH ঢাকায় PEP রোগী (২০২৫)' : 'IDH Dhaka PEP patients (2025)'}
          sub={bn ? 'জাতীয় সংখ্যা ৪–৬ লাখ' : 'National est. 400,000–600,000/yr'}
          color={TEAL}
        />
        <StatCard active={statsInView}
          value="59"
          numericValue={59}
          label={bn ? 'IDH মৃত্যু ২০২৫' : 'IDH deaths 2025'}
          sub={bn ? '২০২৩-এর ৪২ থেকে বৃদ্ধি পেয়েছে' : 'Up from 42 in 2023 — rising since MDV halt'}
          color={RED}
        />
        <StatCard active={statsInView}
          value="6.5%"
          label={bn ? 'Cat-III রোগী RIG পান (২০২৩)' : 'Cat-III patients get RIG (2023)'}
          sub={bn ? 'WHO মান: ১০০% — ময়মনসিংহ medRxiv ২০২৪' : 'WHO standard: 100% — Mymensingh 2024'}
          color={RED}
        />
        <StatCard active={statsInView}
          value={`৳${KEY_STATS.privatePEPCostTaka}/dose`}
          label={bn ? 'ব্যক্তিগত খরচে PEP ডোজ' : 'Private PEP cost per dose'}
          sub={bn ? 'সরকারি সংকটে হাসপাতাল রোগী ফেরাচ্ছে' : 'Govt hospitals turning patients away'}
          color={AMBER}
        />
      </div>

      {/* Shortage banner — updated Jun 2026 */}
      <div className="rounded-xl border-2 border-red-400 bg-red-50 px-4 py-3 space-y-1">
        <p className="font-bold text-red-800 flex items-center gap-2">
          <span>⚠</span>
          <span>{bn
            ? `জাতীয় টিকা সংকট — ${SHORTAGE_DISTRICTS.length}টি জেলায় নিশ্চিত বা রিপোর্টকৃত`
            : `Nationwide vaccine shortage — ${SHORTAGE_DISTRICTS.length} districts confirmed or reported`}
          </span>
        </p>
        <p className="text-sm text-red-700">
          {bn
            ? 'কারণ: ২০২৪ সালে EPI সংগ্রহ বিঘ্নিত। জুন ২০২৬-এ সংসদে মন্ত্রী বলেছেন স্টক পুনরুদ্ধার হয়েছে — তবু যাওয়ার আগে ফোন করুন।'
            : 'EPI procurement disrupted Aug 2025. Health Minister told parliament Jun 2026 that stocks are restored — still call ahead before travelling.'}
        </p>
        <p className="text-xs text-red-600">
          {bn
            ? `সরকার ২০ লাখ টিকা আমদানির উদ্যোগ নিয়েছে (BSS, জুন ২০২৬)`
            : `Govt approved import of 2 million doses (BSS, Jun 2026) — distribution ongoing`}
        </p>
      </div>

      {/* Tabbed charts */}
      <div className="space-y-4">
        {/* Text-only tabs with animated underline — no emoji noise */}
        <div className="flex gap-0 overflow-x-auto border-b border-[#172724]/10 scrollbar-none">
          {tabs.map(tab => (
            <button key={tab.id} type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 min-h-10 px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap relative ${
                activeTab === tab.id
                  ? 'text-[#145B52]'
                  : 'text-[#172724]/50 hover:text-[#172724]/80'
              }`}
            >
              {tab.label}
              {activeTab === tab.id && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#145B52] rounded-t" style={{
                  animation: 'slideInRight 0.2s ease both'
                }} />
              )}
            </button>
          ))}
        </div>

        <div className="pt-2 space-y-8">

          {activeTab === 'overview' && (
            <>
              {/* Live data badge */}
              {liveDeaths && (
                <div className="flex items-center gap-2 text-xs text-[#145B52]">
                  <span className="font-bold">● {bn ? 'লাইভ' : 'Live'}</span>
                  <span className="text-[#172724]/50">
                    {bn
                      ? `WHO GHO + IDH ডেটা · ${liveDeathsFetched} আপডেট`
                      : `WHO GHO + IDH data · updated ${liveDeathsFetched}`}
                  </span>
                </div>
              )}
              {/* 2-col layout: deaths chart left, PEP chart right */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <AnimatedLineChart
                  language={language}
                  title={bn ? 'জলাতঙ্ক মৃত্যু (২০১০–বর্তমান)' : 'Rabies deaths (2010–present)'}
                  source={liveDeathsSource || 'https://en.prothomalo.com/bangladesh/2p8fyo5lmj'}
                  sourceLabel={liveDeaths ? 'WHO GHO NTD_RAB2 + IDH Dhaka' : 'Prothom Alo / IDH Dhaka'}
                  deathData={effectiveDeaths}
                />
                <PEPChart language={language} />
              </div>
              {/* 2-col: demographics left, seasonality right */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-[#172724]/10 pt-6">
                <DemographicsDonuts language={language} />
                <SeasonalityBars language={language} />
              </div>
              {/* Programme status card — full width */}
              <div className="border-t border-[#172724]/10 pt-6">
                <div className="rounded-xl border border-[#172724]/12 bg-[#F7F5EF] p-4 space-y-3">
                  <h3 className="font-bold text-[#172724] text-sm">{bn ? 'জাতীয় জলাতঙ্ক নির্মূল কর্মসূচি' : 'National Rabies Elimination Programme'}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                    <div>
                      <p className="text-xs font-bold text-[#172724]/50 uppercase">{bn ? 'লক্ষ্য' : 'Target'}</p>
                      <p className="font-bold text-[#145B52]">Zero by 2030</p>
                      <p className="text-xs text-[#172724]/60">{bn ? 'WHO বৈশ্বিক' : 'WHO global goal'}</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#172724]/50 uppercase">{bn ? 'শীর্ষ কুকুর টিকা' : 'Peak dog vaccination'}</p>
                      <p className="font-bold text-[#145B52]">{KEY_STATS.dogVaccinationPeak}% <span className="text-xs font-normal">(২০১৯)</span></p>
                      <p className="text-xs text-[#172724]/60">{bn ? '~১৬ লাখ স্ট্রে কুকুর' : '~1.6M stray dogs nationally'}</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-red-500 uppercase">{bn ? 'বর্তমান অবস্থা' : 'Current status'}</p>
                      <p className="font-bold text-red-700">{bn ? 'কর্মসূচি স্থগিত' : 'Programme halted'}</p>
                      <p className="text-xs text-red-600">{bn ? '২০২৫: ৫৯, মে ২০২৬ পর্যন্ত ইতোমধ্যে ২৫' : '59 in 2025 · 25 by May 2026 (partial)'}</p>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'shortage' && (
            <>
              {/* 2-col: shortage map left, district bars right */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <ShortagePanel language={language} />
                <AnimatedBars language={language} />
              </div>
            </>
          )}

          {activeTab === 'animals' && (
            <>
              {/* 2-col: animal shares left, seasonality right */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <AnimalShareBars language={language} />
                <SeasonalityBars language={language} />
              </div>

              {/* Wound site distribution — 2-col: bars left, clinical insight right */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-[#172724]/10 pt-6">
                <WoundSiteChart language={language} />
                <MymensinghTrend language={language} />
              </div>

              {/* Jackal alert — full width */}
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-1">
                <p className="font-bold text-amber-800">🦊 {bn ? 'শিয়াল আক্রমণ বাড়ছে' : 'Jackal attacks rising'}</p>
                <p className="text-sm text-amber-700">
                  {bn
                    ? `বন্যা ও বন উজাড়ের কারণে শিয়াল লোকালয়ে ঢুকছে। সেপ্টেম্বর ২০২৪-এ মুন্সীগঞ্জ জেলা হাসপাতালে এক দিনে ${KEY_STATS.jackalCasesOneDayMunshiganj}টি শিয়ালের কামড়ের ঘটনা। দিনাজপুরেও একই দিনে ১২টি।`
                    : `Floods and deforestation are driving jackals into villages. Munshiganj District Hospital treated ${KEY_STATS.jackalCasesOneDayMunshiganj} jackal bite cases in a single day in September 2024. Dinajpur: 12 in one day.`}
                </p>
                <a href="https://www.khaleejtimes.com/world/asia/habitat-loss-stokes-rabid-jackal-attacks-in-bangladesh"
                  target="_blank" rel="noreferrer"
                  className="text-xs text-amber-700 underline">Khaleej Times / AFP, Dec 2024 ↗</a>
              </div>
            </>
          )}

          {activeTab === 'global' && (
            <>
              {/* Live OWID badge */}
              {liveRegional && (
                <div className="flex items-center gap-2 text-xs text-[#145B52]">
                  <span className="font-bold">● {bn ? 'লাইভ' : 'Live'}</span>
                  <span className="text-[#172724]/50">
                    {bn ? `Our World in Data · ${liveRegionalFetched} আপডেট` : `Our World in Data · updated ${liveRegionalFetched}`}
                  </span>
                </div>
              )}
              <RegionalChart language={language} countries={effectiveRegional} />
              <div className="border-t border-[#172724]/10 pt-6">
                <div className="rounded-xl border border-[#172724]/12 bg-white p-4 space-y-3">
                  <h3 className="font-bold text-[#145B52] text-sm">{bn ? 'RIG প্রাপ্যতার সংকট' : 'The RIG availability crisis'}</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-[#172724]/50 uppercase">{bn ? 'RIG কী?' : 'What is RIG?'}</p>
                      <p className="text-sm text-[#172724]/80">
                        {bn
                          ? 'Rabies Immunoglobulin (RIG) ক্যাটাগরি III কামড়ে অবিলম্বে দিতে হয়। এটি ভাইরাসকে স্নায়ুতন্ত্রে পৌঁছানোর আগে নিরপেক্ষ করে।'
                          : 'Rabies Immunoglobulin (RIG) must be given immediately for Category III exposures. It neutralises the virus before it reaches the nervous system.'}
                      </p>
                    </div>
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-[#172724]/50 uppercase">{bn ? 'বাংলাদেশে RIG' : 'RIG in Bangladesh'}</p>
                      <div className="space-y-1 text-sm text-[#172724]/80">
                        <p>• {bn ? `প্রতি ভায়াল: ৳${KEY_STATS.rigCostTaka}` : `৳${KEY_STATS.rigCostTaka}/vial (private market)`}</p>
                        <p>• {bn ? `৬০ কেজি রোগীর পূর্ণ ডোজ: ~৳${KEY_STATS.rigCostAdultFullDose}` : `Full dose 60kg adult: ~৳${KEY_STATS.rigCostAdultFullDose}`}</p>
                        <p className="text-red-700 font-semibold">• {bn ? '২০১৩–১৫ গবেষণায় ২৫৬ মৃত্যুর একজনও RIG পাননি' : '0 of 256 rabies deaths in 2013–15 study received RIG'}</p>
                        <p>• {bn ? 'IDH ঢাকা ও BITID চট্টগ্রামে সরকারি RIG পাওয়া যায়' : 'Free RIG available at IDH Dhaka & BITID Chattogram only'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'news' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-[#172724] text-sm">
                    {bn ? 'সাম্প্রতিক সংবাদ' : 'Recent coverage'}
                  </h3>
                  {liveNews && liveNews.length > 0 ? (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[#145B52]/10 text-[#145B52]">
                      {bn ? '● লাইভ' : '● Live'}
                    </span>
                  ) : liveDataLoading ? (
                    <span className="text-[10px] text-[#172724]/40">{bn ? 'লোড হচ্ছে…' : 'Loading…'}</span>
                  ) : (
                    <span className="text-[10px] text-[#172724]/40">{bn ? '(সংরক্ষিত তথ্য)' : '(cached data)'}</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1">
                  {(['shortage', 'deaths', 'policy', 'science', 'alert'] as const).map(tag => (
                    <span key={tag} className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${TAG_STYLES[tag].bg} ${TAG_STYLES[tag].text}`}>
                      {bn ? TAG_STYLES[tag].labelBn : TAG_STYLES[tag].label}
                    </span>
                  ))}
                </div>
              </div>
              {/* 2-column news grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[...effectiveNews]
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map(article => {
                    const isLive = 'detectedDate' in article;
                    return (
                      <div key={article.id} className="relative group">
                        <NewsCard
                          article={{
                            id: article.id,
                            titleEn: article.titleEn,
                            titleBn: (article as LiveNewsArticle).titleBn || (article as NewsArticle).titleBn,
                            source: article.source,
                            date: article.date,
                            url: article.url,
                            summaryEn: article.summaryEn,
                            tag: article.tag,
                          } as NewsArticle}
                          language={language}
                        />
                        {/* Flag button for live articles — admin can review in dashboard */}
                        {isLive && (
                          <button
                            type="button"
                            onClick={() => void flagNewsArticle(article.id)}
                            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity text-[10px] px-1.5 py-0.5 rounded bg-[#172724]/10 text-[#172724]/50 hover:bg-red-100 hover:text-red-600"
                            title="Flag for review"
                          >
                            ⚑
                          </button>
                        )}
                      </div>
                    );
                  })}
              </div>
              <p className="text-[11px] text-[#172724]/50">
                {liveNews && liveNews.length > 0
                  ? (bn
                    ? 'এই সংবাদগুলো AI দ্বারা দৈনিক স্বয়ংক্রিয়ভাবে সংগ্রহ করা হচ্ছে। বিষয়বস্তু তৃতীয় পক্ষের।'
                    : 'Articles fetched daily by AI from public sources. Content is from third-party publishers.')
                  : (bn
                    ? 'নিবন্ধগুলো তৃতীয় পক্ষের। BiteReady তাদের বিষয়বস্তুর জন্য দায়ী নয়।'
                    : 'Articles are from third-party sources. BiteReady is not responsible for their content.')}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Find care CTA */}
      <button type="button" onClick={useCallback_findCare}
        className="w-full min-h-12 rounded-xl bg-[#145B52] px-5 py-3 text-sm font-bold text-white hover:bg-[#0F463F] active:scale-95 transition-all"
      >
        {bn ? '📍 নিকটতম জলাতঙ্ক কেন্দ্র খুঁজুন' : '📍 Find your nearest rabies centre'}
      </button>
    </div>
  );
}
