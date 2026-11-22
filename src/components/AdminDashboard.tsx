import { useEffect, useState, type RefObject } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth } from '../lib/firebase';
import {
  fetchDailyMetrics,
  fetchMonitorRuns,
  reviewShortageItem,
  signInStaffWithGoogle,
  signOutStaff,
  subscribeShortageQueue,
  type DailyMetrics,
  type MonitorRun,
  type ShortageQueueItem,
} from '../services/directoryStore';
import type { Language } from '../i18n/translations';

interface Props {
  language: Language;
  headingRef?: RefObject<HTMLHeadingElement | null>;
}

const TEAL = '#145B52';
const RED = '#B91C1C';
const AMBER = '#D97706';
const GREY = '#9CA3AF';

// ─────────────────────────────────────────────────────────────
// Mini sparkline for daily views
// ─────────────────────────────────────────────────────────────
function Sparkline({ data, color = TEAL }: { data: number[]; color?: string }) {
  if (data.length < 2) return null;
  const max = Math.max(...data, 1);
  const W = 120; const H = 32; const PAD = 2;
  const iW = W - PAD * 2; const iH = H - PAD * 2;
  const pts = data
    .map((v, i) => `${PAD + (i / (data.length - 1)) * iW},${PAD + (1 - v / max) * iH}`)
    .join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-24 h-8">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
      <circle
        cx={PAD + iW}
        cy={PAD + (1 - data[data.length - 1] / max) * iH}
        r="2.5" fill={color}
      />
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────
// Stat tile
// ─────────────────────────────────────────────────────────────
function Tile({ label, value, sub, color = TEAL, spark }: {
  label: string; value: string | number; sub?: string; color?: string; spark?: number[];
}) {
  return (
    <div className="rounded-xl border border-[#172724]/12 bg-white p-4 space-y-1">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-2xl font-black tabular-nums" style={{ color }}>{value}</p>
          <p className="text-xs font-semibold text-[#172724]">{label}</p>
          {sub && <p className="text-[11px] text-[#172724]/50">{sub}</p>}
        </div>
        {spark && spark.some(v => v > 0) && <Sparkline data={spark} color={color} />}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Shortage queue item card
// ─────────────────────────────────────────────────────────────
function ShortageCard({
  item,
  onConfirm,
  onDismiss,
  busy,
}: {
  item: ShortageQueueItem;
  onConfirm: () => void;
  onDismiss: () => void;
  busy: boolean;
}) {
  const confidenceColor = { HIGH: 'text-red-700 bg-red-100', MEDIUM: 'text-amber-700 bg-amber-100', LOW: 'text-[#172724]/60 bg-[#F7F5EF]' }[item.confidence];
  const typeColor = { VACCINE: 'text-red-700', RIG: 'text-purple-700', BOTH: 'text-red-800 font-black', UNCLEAR: 'text-[#172724]/60' }[item.shortage_type];
  const detectedAgo = item.detectedAt
    ? Math.round((Date.now() - new Date(item.detectedAt).getTime()) / 3600000)
    : null;

  return (
    <div className={`rounded-xl border p-4 space-y-3 ${
      item.status === 'pending' ? 'border-amber-300 bg-amber-50' : 'border-teal-300 bg-teal-50'
    }`}>
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${confidenceColor}`}>
              {item.confidence} confidence
            </span>
            <span className={`text-xs font-bold ${typeColor}`}>{item.shortage_type}</span>
            {item.status === 'confirmed' && (
              <span className="text-[10px] font-bold text-teal-700 bg-teal-200 px-1.5 py-0.5 rounded">✓ confirmed</span>
            )}
            {item.status === 'pending' && (
              <span className="text-[10px] font-bold text-amber-700 bg-amber-200 px-1.5 py-0.5 rounded">🤖 AI pending</span>
            )}
          </div>
          <p className="font-bold text-[#172724]">{item.facility}</p>
          <p className="text-xs text-[#172724]/70">{item.district} · {item.division} Division</p>
        </div>
        {detectedAgo !== null && (
          <span className="shrink-0 text-[11px] text-[#172724]/50 tabular-nums">{detectedAgo}h ago</span>
        )}
      </div>

      {/* Summary */}
      <p className="text-sm text-[#172724]/80 leading-snug">{item.summary_en}</p>

      {/* Source */}
      <a href={item.source_url} target="_blank" rel="noreferrer"
        className="inline-flex items-center gap-1 text-xs text-[#145B52] underline underline-offset-2 hover:opacity-70">
        {item.source_title || item.source_url} ↗
      </a>

      {/* Actions */}
      {item.status === 'pending' && (
        <div className="flex gap-2 pt-1">
          <button type="button" onClick={onConfirm} disabled={busy}
            className="min-h-9 flex-1 rounded-lg bg-[#145B52] px-3 py-2 text-xs font-bold text-white hover:bg-[#0F463F] disabled:opacity-50">
            ✓ Confirm — show on Insights
          </button>
          <button type="button" onClick={onDismiss} disabled={busy}
            className="min-h-9 rounded-lg border border-[#172724]/20 px-3 py-2 text-xs font-semibold text-[#172724]/70 hover:bg-[#F7F5EF] disabled:opacity-50">
            ✗ Dismiss
          </button>
        </div>
      )}
      {item.status === 'confirmed' && item.reviewedByEmail && (
        <p className="text-[11px] text-teal-700">Confirmed by {item.reviewedByEmail}</p>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────────────────────
export function AdminDashboard({ headingRef }: Props) {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');

  const [tab, setTab] = useState<'overview' | 'shortage' | 'monitor'>('overview');
  const [queue, setQueue] = useState<ShortageQueueItem[]>([]);
  const [metrics, setMetrics] = useState<DailyMetrics[]>([]);
  const [runs, setRuns] = useState<MonitorRun[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Auth listener
  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
  }, []);

  // Load data when authed
  useEffect(() => {
    if (!user) return;
    setLoading(true);

    // Subscribe to shortage queue in real-time
    const unsub = subscribeShortageQueue(setQueue);

    // Load metrics + monitor runs
    Promise.all([fetchDailyMetrics(14), fetchMonitorRuns(20)])
      .then(([m, r]) => { setMetrics(m); setRuns(r); })
      .catch(console.error)
      .finally(() => setLoading(false));

    return () => unsub();
  }, [user]);

  async function handleSignIn() {
    setAuthError('');
    try { await signInStaffWithGoogle(); }
    catch (e) { setAuthError(e instanceof Error ? e.message : 'Sign-in failed'); }
  }

  async function handleReview(id: string, action: 'confirmed' | 'dismissed') {
    if (!user?.email) return;
    setBusyId(id);
    try {
      await reviewShortageItem(id, action, user.email);
      setStatusMsg({ ok: true, text: `Shortage signal ${action}.` });
    } catch (e) {
      setStatusMsg({ ok: false, text: e instanceof Error ? e.message : 'Failed' });
    } finally {
      setBusyId(null);
      setTimeout(() => setStatusMsg(null), 3000);
    }
  }

  // ── Not authed ──
  if (!authReady) return null;
  if (!user) {
    return (
      <div className="max-w-sm mx-auto space-y-4 py-8 text-center">
        <div className="text-4xl">🔐</div>
        <p className="font-bold text-[#172724]">Admin access only</p>
        <p className="text-sm text-[#172724]/70">Sign in with the BiteReady admin Google account.</p>
        <button type="button" onClick={handleSignIn}
          className="min-h-11 w-full rounded-xl bg-[#145B52] px-5 py-3 text-sm font-bold text-white hover:bg-[#0F463F]">
          Sign in with Google
        </button>
        {authError && <p className="text-sm text-red-700">{authError}</p>}
      </div>
    );
  }

  // ── Derived metrics ──
  const totalViews = metrics.reduce((s, d) => s + (d.totalViews || 0), 0);
  const totalInstalls = metrics.reduce((s, d) => s + (d.installs || 0), 0);
  const viewSpark = metrics.map(d => d.totalViews || 0);
  const pending = queue.filter(q => q.status === 'pending');
  const confirmed = queue.filter(q => q.status === 'confirmed');
  const lastRun = runs[0];

  const screenTotals: Record<string, number> = {};
  for (const d of metrics) {
    for (const [k, v] of Object.entries(d.screens ?? {})) {
      screenTotals[k] = (screenTotals[k] ?? 0) + v;
    }
  }
  const langTotals: Record<string, number> = {};
  for (const d of metrics) {
    for (const [k, v] of Object.entries(d.lang ?? {})) {
      langTotals[k] = (langTotals[k] ?? 0) + v;
    }
  }

  const tabs = [
    { id: 'overview' as const, label: '📊 Overview' },
    { id: 'shortage' as const, label: `⚠ Shortage Queue ${pending.length > 0 ? `(${pending.length})` : ''}` },
    { id: 'monitor' as const, label: '🤖 AI Monitor' },
  ];

  return (
    <div className="max-w-5xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold text-[#172724]">
            Admin Dashboard
          </h1>
          <p className="text-xs text-[#172724]/60">{user.email}</p>
        </div>
        <button type="button" onClick={() => void signOutStaff()}
          className="min-h-9 rounded-lg border border-[#172724]/20 px-3 py-1.5 text-xs font-semibold text-[#172724]/70 hover:bg-[#F7F5EF]">
          Sign out
        </button>
      </div>

      {statusMsg && (
        <p className={`rounded-lg px-4 py-2.5 text-sm font-medium ${
          statusMsg.ok ? 'bg-teal-50 text-teal-800 border border-teal-300' : 'bg-red-50 text-red-800 border border-red-300'
        }`}>{statusMsg.text}</p>
      )}

      {/* Tabs */}
      <div className="flex gap-1 border-b border-[#172724]/10">
        {tabs.map(t => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)}
            className={`min-h-9 px-3 py-1.5 text-xs font-semibold rounded-t-lg border-b-2 transition-colors whitespace-nowrap ${
              tab === t.id
                ? 'border-[#145B52] text-[#145B52] bg-[#145B52]/5'
                : 'border-transparent text-[#172724]/60 hover:text-[#172724]'
            }`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── OVERVIEW ── */}
      {tab === 'overview' && (
        <div className="space-y-6">
          {loading && <p className="text-sm text-[#172724]/60">Loading metrics…</p>}

          {/* KPI tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Tile label="Page views (14 days)" value={totalViews.toLocaleString()} color={TEAL} spark={viewSpark} />
            <Tile label="PWA installs (14 days)" value={totalInstalls.toLocaleString()} color={TEAL} />
            <Tile label="Pending AI signals" value={pending.length} color={pending.length > 0 ? AMBER : TEAL}
              sub={pending.length > 0 ? 'Need your review' : 'All reviewed'} />
            <Tile label="Confirmed shortages" value={confirmed.length} color={RED} sub="Live on Insights tab" />
          </div>

          {/* Daily views table */}
          <div className="space-y-2">
            <h2 className="font-bold text-[#172724] text-sm">Daily page views — last 14 days</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-[#172724]/10 text-[#172724]/60">
                    <th className="text-left py-1.5 pr-4 font-semibold">Date</th>
                    <th className="text-right py-1.5 pr-4 font-semibold">Views</th>
                    <th className="text-right py-1.5 pr-4 font-semibold">Installs</th>
                    <th className="text-left py-1.5 font-semibold">Trend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#172724]/8">
                  {[...metrics].reverse().map(d => (
                    <tr key={d.date} className="hover:bg-[#F7F5EF]">
                      <td className="py-1.5 pr-4 tabular-nums text-[#172724]/70">{d.date}</td>
                      <td className="py-1.5 pr-4 text-right font-bold tabular-nums text-[#172724]">{d.totalViews || 0}</td>
                      <td className="py-1.5 pr-4 text-right tabular-nums text-[#172724]/70">{d.installs || 0}</td>
                      <td className="py-1.5">
                        <div className="h-3 rounded-full bg-[#145B52]/15" style={{ width: `${Math.max(4, (d.totalViews / Math.max(...metrics.map(x => x.totalViews || 0), 1)) * 80)}px` }} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Screen breakdown */}
          {Object.keys(screenTotals).length > 0 && (
            <div className="space-y-2">
              <h2 className="font-bold text-[#172724] text-sm">Screen usage breakdown</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {Object.entries(screenTotals).sort(([, a], [, b]) => b - a).map(([k, v]) => (
                  <div key={k} className="rounded-lg border border-[#172724]/10 bg-white px-3 py-2.5">
                    <p className="text-lg font-black text-[#145B52] tabular-nums">{v}</p>
                    <p className="text-xs font-semibold text-[#172724]/70 capitalize">{k}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Language split */}
          {Object.keys(langTotals).length > 0 && (
            <div className="space-y-2">
              <h2 className="font-bold text-[#172724] text-sm">Language preference</h2>
              <div className="flex gap-3">
                {Object.entries(langTotals).map(([lang, count]) => {
                  const total = Object.values(langTotals).reduce((a, b) => a + b, 0);
                  return (
                    <div key={lang} className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ background: lang === 'bn' ? TEAL : GREY }} />
                      <span className="text-sm font-bold">{lang === 'bn' ? 'বাংলা' : 'English'}</span>
                      <span className="text-sm text-[#172724]/70 tabular-nums">{count} ({Math.round(count / total * 100)}%)</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── SHORTAGE QUEUE ── */}
      {tab === 'shortage' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-[#172724]">AI-detected shortage signals</h2>
              <p className="text-xs text-[#172724]/60">
                Gemini scans Bangladeshi news daily. Confirm to show on the public Insights tab with a red badge; dismiss to hide.
              </p>
            </div>
            <div className="flex gap-2">
              <span className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700">
                {pending.length} pending
              </span>
              <span className="rounded-lg border border-teal-300 bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-700">
                {confirmed.length} confirmed
              </span>
            </div>
          </div>

          {queue.length === 0 && !loading && (
            <div className="rounded-xl border border-[#172724]/10 bg-[#F7F5EF] p-6 text-center">
              <p className="text-2xl mb-2">✅</p>
              <p className="font-semibold text-[#172724]">No shortage signals in queue</p>
              <p className="text-xs text-[#172724]/60 mt-1">The AI monitor will add items here when it detects shortage reports in the news.</p>
            </div>
          )}

          {/* Pending first, then confirmed */}
          {[...pending, ...confirmed].map(item => (
            <ShortageCard
              key={item.id}
              item={item}
              busy={busyId === item.id}
              onConfirm={() => void handleReview(item.id, 'confirmed')}
              onDismiss={() => void handleReview(item.id, 'dismissed')}
            />
          ))}
        </div>
      )}

      {/* ── AI MONITOR LOG ── */}
      {tab === 'monitor' && (
        <div className="space-y-4">
          <div>
            <h2 className="font-bold text-[#172724]">AI monitor run history</h2>
            <p className="text-xs text-[#172724]/60">
              Runs daily at 06:00 BDT. Uses Gemini 2.5 Flash + Google Search grounding to scan Bangladesh news for rabies vaccine shortage signals.
            </p>
          </div>

          {lastRun && (
            <div className={`rounded-xl border p-4 space-y-1 ${
              lastRun.status === 'OK' ? 'border-teal-300 bg-teal-50' : 'border-red-300 bg-red-50'
            }`}>
              <p className="font-bold text-sm text-[#172724]">
                {lastRun.status === 'OK' ? '✅' : '❌'} Last run: {lastRun.date}
              </p>
              {lastRun.status === 'OK' && (
                <p className="text-xs text-[#172724]/70">
                  {lastRun.signalsFound ?? 0} signal(s) found · {lastRun.articlesReviewed ?? 0} articles reviewed
                </p>
              )}
              {lastRun.status === 'ERROR' && (
                <p className="text-xs text-red-700">{lastRun.error}</p>
              )}
            </div>
          )}

          <div className="rounded-xl border border-[#172724]/12 bg-white overflow-hidden">
            <table className="w-full text-xs">
              <thead className="bg-[#F7F5EF] border-b border-[#172724]/10">
                <tr>
                  <th className="text-left py-2 px-3 font-semibold text-[#172724]/70">Date</th>
                  <th className="text-left py-2 px-3 font-semibold text-[#172724]/70">Status</th>
                  <th className="text-right py-2 px-3 font-semibold text-[#172724]/70">Signals</th>
                  <th className="text-right py-2 px-3 font-semibold text-[#172724]/70">Articles</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#172724]/8">
                {runs.length === 0 && (
                  <tr><td colSpan={4} className="py-6 text-center text-[#172724]/50">No monitor runs yet. Deploy the Cloud Function to start.</td></tr>
                )}
                {runs.map(r => (
                  <tr key={r.id} className="hover:bg-[#F7F5EF]">
                    <td className="py-2 px-3 tabular-nums text-[#172724]/70">{r.date}</td>
                    <td className="py-2 px-3">
                      <span className={`font-bold ${r.status === 'OK' ? 'text-teal-700' : 'text-red-700'}`}>
                        {r.status === 'OK' ? '✅ OK' : '❌ ERROR'}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums font-bold" style={{ color: (r.signalsFound ?? 0) > 0 ? AMBER : GREY }}>
                      {r.signalsFound ?? '—'}
                    </td>
                    <td className="py-2 px-3 text-right tabular-nums text-[#172724]/70">{r.articlesReviewed ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Setup instructions */}
          <div className="rounded-xl border border-[#172724]/12 bg-[#F7F5EF] p-4 space-y-3">
            <h3 className="font-bold text-[#172724] text-sm">Setup instructions</h3>
            <div className="space-y-2 text-xs text-[#172724]/80 font-mono">
              <p className="text-[#172724]/50 font-sans">Run once to deploy the Cloud Function:</p>
              <div className="bg-[#172724] text-green-400 rounded-lg p-3 space-y-1">
                <p># 1. Set your Gemini API key as a secret</p>
                <p>firebase functions:secrets:set GEMINI_API_KEY</p>
                <p className="mt-2"># 2. Deploy</p>
                <p>cd functions && npm install && npm run deploy</p>
                <p className="mt-2"># 3. Update Firestore rules</p>
                <p>firebase deploy --only firestore:rules</p>
              </div>
              <p className="font-sans text-[#172724]/50">The function will then run automatically at 06:00 BDT every day.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
