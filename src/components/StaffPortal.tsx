import { onAuthStateChanged, type User } from 'firebase/auth';
import { useEffect, useState, type RefObject } from 'react';
import {
  buildRecheckQueue,
  createEmptyArrivalDetails,
  createEmptyAvailabilityItem,
  createEmptyCapabilityClaim,
  previewDirectoryImport,
  type AvailabilityStatus,
  type CapabilityStatus,
  type DirectoryFacilityRecord,
  type DirectoryImportPreviewResult,
  type FacilityServiceKey,
  type ModerationReportRecord,
  type StaffRole,
  type WorkflowAuditEntry,
} from '../domain/verifiedDirectory';
import type { Language } from '../i18n/translations';
import { auth } from '../lib/firebase';
import {
  assignStaffRoleInFirestore,
  importDraftCandidatesToFirestore,
  publishFacilityToFirestore,
  resolveModerationReportInFirestore,
  resolveStaffRole,
  saveFacilityDraftToFirestore,
  seedBaselineFacilitiesToFirestore,
  signInStaffWithGoogle,
  signOutStaff,
  subscribeStaffWorkspace,
  type StaffRoleRecord,
} from '../services/directoryStore';
import { LockIcon } from './Icons';

interface StaffPortalProps {
  language: Language;
  headingRef?: RefObject<HTMLHeadingElement | null>;
}

type StaffSubTab = 'directory' | 'editor' | 'import' | 'audit';

const SERVICE_KEYS: FacilityServiceKey[] = ['assessment', 'vaccination', 'rig'];
const SERVICE_LABELS: Record<FacilityServiceKey, string> = {
  assessment: 'Wound Assessment & PEP Consultation',
  vaccination: 'Rabies Vaccination (TCV / PEP)',
  rig: 'Rabies Immunoglobulin (ERIG / HRIG)',
};

function makeBlankFacilityDraft(actor: { uid: string; email: string }): DirectoryFacilityRecord {
  const suffix = Date.now().toString(36);
  return {
    id: `fac-new-${suffix}`,
    dghsCode: '',
    name: { bn: '', en: '' },
    locality: { bn: '', en: '' },
    address: { bn: '', en: '' },
    district: 'dhaka',
    upazila: '',
    generalLat: 23.778,
    generalLng: 90.406,
    publicPhone: '',
    clinicPhone: '',
    registryUrl: '',
    capabilities: {
      assessment: createEmptyCapabilityClaim(),
      vaccination: createEmptyCapabilityClaim(),
      rig: createEmptyCapabilityClaim(),
    },
    availability: {
      assessment: createEmptyAvailabilityItem(),
      vaccination: createEmptyAvailabilityItem(),
      rig: createEmptyAvailabilityItem(),
    },
    arrivalDetails: createEmptyArrivalDetails(),
    publicationState: 'DRAFT',
    version: 1,
    updatedAt: '',
    updatedByUid: actor.uid,
    updatedByEmail: actor.email,
  };
}

export function StaffPortal({ language, headingRef }: StaffPortalProps) {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const [role, setRole] = useState<StaffRole | null>(null);
  const [roleLoading, setRoleLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [subTab, setSubTab] = useState<StaffSubTab>('directory');
  const [drafts, setDrafts] = useState<DirectoryFacilityRecord[]>([]);
  const [audits, setAudits] = useState<WorkflowAuditEntry[]>([]);
  const [reports, setReports] = useState<ModerationReportRecord[]>([]);
  const [rolesList, setRolesList] = useState<StaffRoleRecord[]>([]);

  const [editing, setEditing] = useState<DirectoryFacilityRecord | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'ok' | 'error';
    text: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const [csvText, setCsvText] = useState('');
  const [importPreview, setImportPreview] =
    useState<DirectoryImportPreviewResult | null>(null);

  const [newRoleUid, setNewRoleUid] = useState('');
  const [newRoleEmail, setNewRoleEmail] = useState('');
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleValue, setNewRoleValue] = useState<StaffRole>('editor');

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      setAuthError('');
      if (!nextUser) {
        setRole(null);
        setDrafts([]);
        setAudits([]);
        setReports([]);
        setRolesList([]);
        return;
      }
      setRoleLoading(true);
      try {
        const resolved = await resolveStaffRole(nextUser);
        setRole(resolved);
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : 'Unable to verify staff role.',
        );
        setRole(null);
      } finally {
        setRoleLoading(false);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user || !role) return;
    const unsub = subscribeStaffWorkspace({
      isAdmin: role === 'admin',
      onDrafts: (records) => {
        setDrafts(records);
        setEditing((prev) => prev ?? records[0] ?? null);
      },
      onAudits: setAudits,
      onReports: setReports,
      onRoles: setRolesList,
    });
    return () => unsub();
  }, [user, role]);

  const todayIso = new Date().toISOString().slice(0, 10);
  const recheckQueue = buildRecheckQueue(drafts, todayIso);

  async function handleSignIn() {
    setAuthError('');
    try {
      await signInStaffWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google sign-in failed.',
      );
    }
  }

  async function handleSeedBaseline() {
    if (!user?.email || !role) return;
    setBusy(true);
    setStatusMessage(null);
    try {
      const count = await seedBaselineFacilitiesToFirestore({
        uid: user.uid,
        email: user.email,
        role,
      });
      setStatusMessage({
        type: 'ok',
        text: `Seeded ${count} source-backed facility records from facilities.json.`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Seed failed.',
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveDraft(submitForReview: boolean) {
    if (!editing || !user?.email || !role) return;
    setBusy(true);
    setStatusMessage(null);
    try {
      const saved = await saveFacilityDraftToFirestore({
        record: editing,
        submitForReview,
        actor: { uid: user.uid, email: user.email, role },
      });
      setEditing(saved);
      setStatusMessage({
        type: 'ok',
        text: submitForReview
          ? `Submitted "${saved.name.en}" for publisher review.`
          : `Saved draft "${saved.name.en}" (v${saved.version}). Public directory unchanged.`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Draft save failed.',
      });
    } finally {
      setBusy(false);
    }
  }

  async function handlePublish() {
    if (!editing || !user?.email || !role) return;
    setBusy(true);
    setStatusMessage(null);
    try {
      const result = await publishFacilityToFirestore({
        record: editing,
        actor: { uid: user.uid, email: user.email, role },
      });
      if (!result.ok) {
        setStatusMessage({
          type: 'error',
          text: `Publish blocked (${result.errors.join(' ')}). Previous published record preserved.`,
        });
      } else if (result.record) {
        setEditing(result.record);
        setStatusMessage({
          type: 'ok',
          text: `Published "${result.record.name.en}" v${result.record.version} live to Find Care.`,
        });
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Publish error.',
      });
    } finally {
      setBusy(false);
    }
  }

  function handlePreviewCsv() {
    if (!user?.email) return;
    const result = previewDirectoryImport(
      csvText,
      drafts,
      { uid: user.uid, email: user.email },
      new Date().toISOString(),
    );
    setImportPreview(result);
  }

  async function handleCommitCsvDrafts() {
    if (!importPreview || importPreview.validCandidates.length === 0 || !user?.email || !role) {
      return;
    }
    setBusy(true);
    setStatusMessage(null);
    try {
      await importDraftCandidatesToFirestore({
        candidates: importPreview.validCandidates,
        actor: { uid: user.uid, email: user.email, role },
      });
      setStatusMessage({
        type: 'ok',
        text: `Imported ${importPreview.validCandidates.length} draft identity candidates. Verify clinical services separately before publishing.`,
      });
      setCsvText('');
      setImportPreview(null);
      setSubTab('directory');
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Import failed.',
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleAssignRole(e: React.FormEvent) {
    e.preventDefault();
    if (!user?.email || role !== 'admin') return;
    setBusy(true);
    setStatusMessage(null);
    try {
      await assignStaffRoleInFirestore({
        targetUid: newRoleUid,
        targetEmail: newRoleEmail,
        displayName: newRoleName,
        role: newRoleValue,
        actor: { uid: user.uid, email: user.email, role },
      });
      setStatusMessage({
        type: 'ok',
        text: `Assigned role "${newRoleValue}" to ${newRoleEmail}.`,
      });
      setNewRoleUid('');
      setNewRoleEmail('');
      setNewRoleName('');
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Role update failed.',
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-5xl space-y-5">
      <div className="rounded-xl border border-[#172724]/15 bg-white p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="text-xl sm:text-2xl font-bold text-[#172724] flex items-center gap-2"
            >
              <LockIcon className="w-5 h-5 text-[#145B52] shrink-0" />
              <span>
                {language === 'bn'
                  ? 'কর্মী ও যাচাই পোর্টাল'
                  : 'Directory Verification & Staff Portal'}
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-[#172724]/80">
              {language === 'bn'
                ? 'পরিচয়, সেবার প্রমাণ, সময়-নির্ভর প্রাপ্যতা ও প্রবেশপথ পৃথকভাবে যাচাই করে প্রকাশ করুন।'
                : 'Separates facility identity, evidence-backed capabilities, time-sensitive availability, and arrival details. Public Find Care shows published records only.'}
            </p>
          </div>

          {authReady && (
            <div className="flex flex-wrap items-center gap-2">
              {!user ? (
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="min-h-11 rounded-lg bg-[#145B52] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F463F]"
                >
                  {language === 'bn'
                    ? 'Google দিয়ে কর্মী সাইন-ইন'
                    : 'Sign in with Google'}
                </button>
              ) : (
                <>
                  <div className="text-right text-xs">
                    <p className="font-semibold text-[#172724]">{user.email}</p>
                    <p className="text-[#145B52] font-bold uppercase">
                      {roleLoading
                        ? 'Checking role…'
                        : role
                          ? `Role: ${role}`
                          : 'No staff role assigned'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void signOutStaff()}
                    className="min-h-11 rounded-lg border border-[#172724]/25 px-3 py-2 text-xs font-semibold text-[#172724] hover:bg-[#F7F5EF]"
                  >
                    Sign out
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {authError && (
          <p role="alert" className="rounded-lg bg-[#FEF2F2] p-3 text-sm text-[#991B1B]">
            {authError}
          </p>
        )}

        {user && !roleLoading && !role && (
          <div className="rounded-lg border border-[#F59E0B]/40 bg-[#FFFBEB] p-4 text-sm text-[#92400E] space-y-1">
            <p className="font-bold">Access pending administrator approval</p>
            <p>
              Signed in as <strong>{user.email}</strong> (UID:{' '}
              <code className="bg-white/80 px-1.5 py-0.5 rounded">{user.uid}</code>
              ). Ask a BiteReady Admin to assign an Editor or Publisher role in
              the Role Management tab before editing or publishing records.
            </p>
          </div>
        )}
      </div>

      {user && role && (
        <>
          <div
            role="tablist"
            aria-label="Staff workspace sections"
            className="flex flex-wrap gap-2"
          >
            {(
              [
                ['directory', `Directory & Queue (${drafts.length})`],
                ['editor', '4-Layer Editor'],
                ['import', 'CSV Import Preview'],
                ['audit', `Audit (${audits.length}) & Reports (${reports.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={subTab === key}
                onClick={() => setSubTab(key)}
                className={`min-h-11 rounded-lg px-4 py-2 text-sm font-semibold ${
                  subTab === key
                    ? 'bg-[#145B52] text-white'
                    : 'bg-white border border-[#172724]/20 text-[#172724]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {statusMessage && (
            <p
              role={statusMessage.type === 'error' ? 'alert' : 'status'}
              className={`rounded-lg border px-4 py-3 text-sm font-medium ${
                statusMessage.type === 'error'
                  ? 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                  : 'border-[#145B52]/30 bg-white text-[#145B52]'
              }`}
            >
              {statusMessage.text}
            </p>
          )}

          {/* SUBTAB 1: DIRECTORY TABLE + RECHECK QUEUE */}
          {subTab === 'directory' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-[#172724]">
                  Facilities Workspace
                </h2>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      if (!user.email) return;
                      setEditing(
                        makeBlankFacilityDraft({
                          uid: user.uid,
                          email: user.email,
                        }),
                      );
                      setSubTab('editor');
                    }}
                    className="min-h-11 rounded-lg border border-[#145B52] bg-white px-4 py-2 text-sm font-semibold text-[#145B52]"
                  >
                    + New draft facility
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleSeedBaseline()}
                    className="min-h-11 rounded-lg bg-[#145B52] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    Sync baseline source records to Firestore
                  </button>
                </div>
              </div>

              {drafts.length === 0 ? (
                <p className="rounded-xl border border-[#172724]/15 bg-white p-5 text-sm text-[#172724]/85">
                  No facility documents in Firestore yet. Click &ldquo;Sync baseline source records to Firestore&rdquo; to populate the three source-backed facilities (Dhaka IDH, BITID, Chattogram 250 Bed).
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[#172724]/15 bg-white">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F2EFE6] text-xs font-bold uppercase text-[#172724]">
                      <tr>
                        <th className="px-4 py-3">Facility</th>
                        <th className="px-4 py-3">District / DGHS</th>
                        <th className="px-4 py-3">State</th>
                        <th className="px-4 py-3">Capabilities</th>
                        <th className="px-4 py-3">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#172724]/10">
                      {drafts.map((item) => (
                        <tr key={item.id}>
                          <td className="px-4 py-3">
                            <p className="font-bold text-[#172724]">{item.name.en}</p>
                            <p className="text-xs text-[#172724]/75">{item.name.bn}</p>
                          </td>
                          <td className="px-4 py-3 tabular-nums">
                            <span className="capitalize font-semibold">{item.district}</span> · #{item.dghsCode}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`inline-block rounded px-2 py-0.5 text-xs font-bold ${
                                item.publicationState === 'PUBLISHED'
                                  ? 'bg-[#145B52] text-white'
                                  : item.publicationState === 'IN_REVIEW'
                                    ? 'bg-[#FFFBEB] text-[#92400E] border border-[#F59E0B]/40'
                                    : 'bg-[#EFECE3] text-[#172724]'
                              }`}
                            >
                              {item.publicationState} (v{item.version})
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            A: {item.capabilities.assessment.status} · V:{' '}
                            {item.capabilities.vaccination.status} · RIG:{' '}
                            {item.capabilities.rig.status}
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => {
                                setEditing(structuredClone(item));
                                setSubTab('editor');
                              }}
                              className="min-h-10 rounded-lg border border-[#145B52] px-3 py-1.5 text-xs font-semibold text-[#145B52]"
                            >
                              Edit & verify
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Prioritized Recheck Queue */}
              <section className="rounded-xl border border-[#172724]/15 bg-white p-5 space-y-3">
                <h3 className="text-base font-bold text-[#172724]">
                  Verification & Recheck Queue (Prioritizing Sole Area Options)
                </h3>
                {recheckQueue.length === 0 ? (
                  <p className="text-sm text-[#172724]/80">No items currently queued.</p>
                ) : (
                  <ul className="divide-y divide-[#172724]/10">
                    {recheckQueue.map((q) => (
                      <li key={q.facilityId} className="py-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-bold text-sm text-[#172724]">
                            {q.facilityName.en}{' '}
                            {q.soleAreaOption && (
                              <span className="ml-2 rounded bg-[#FFFBEB] border border-[#F59E0B]/40 px-2 py-0.5 text-xs text-[#92400E]">
                                Sole option in {q.district}
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-[#172724]/80 mt-0.5">
                            {q.reasons.join(' · ')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const target = drafts.find((d) => d.id === q.facilityId);
                            if (target) {
                              setEditing(structuredClone(target));
                              setSubTab('editor');
                            }
                          }}
                          className="min-h-10 rounded-lg border border-[#172724]/25 px-3 py-1.5 text-xs font-semibold"
                        >
                          Open record
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}

          {/* SUBTAB 2: 4-LAYER EDITOR */}
          {subTab === 'editor' && editing && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#172724]/15 bg-white p-4">
                <div>
                  <p className="text-xs font-semibold text-[#145B52]">
                    Editing {editing.id} · State: {editing.publicationState} v{editing.version}
                  </p>
                  <h2 className="text-lg font-bold text-[#172724]">
                    {editing.name.en || 'New Draft Facility'}
                  </h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleSaveDraft(false)}
                    className="min-h-11 rounded-lg border border-[#172724]/25 px-4 py-2 text-sm font-semibold text-[#172724]"
                  >
                    Save draft
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleSaveDraft(true)}
                    className="min-h-11 rounded-lg border border-[#145B52] px-4 py-2 text-sm font-semibold text-[#145B52]"
                  >
                    Submit for review
                  </button>
                  {(role === 'publisher' || role === 'admin') && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handlePublish()}
                      className="min-h-11 rounded-lg bg-[#145B52] px-4 py-2 text-sm font-semibold text-white"
                    >
                      Publish live
                    </button>
                  )}
                </div>
              </div>

              {/* Layer 1: Identity */}
              <section className="rounded-xl border border-[#172724]/15 bg-white p-5 space-y-4">
                <h3 className="text-base font-bold text-[#145B52]">
                  1. Facility Identity (Registry & General Pin)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <label className="space-y-1">
                    <span className="font-semibold">Facility ID</span>
                    <input
                      value={editing.id}
                      onChange={(e) => setEditing({ ...editing, id: e.target.value })}
                      className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold">DGHS Registry Code</span>
                    <input
                      value={editing.dghsCode}
                      onChange={(e) =>
                        setEditing({ ...editing, dghsCode: e.target.value })
                      }
                      className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold">Name (Bangla)</span>
                    <input
                      value={editing.name.bn}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          name: { ...editing.name, bn: e.target.value },
                        })
                      }
                      className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold">Name (English)</span>
                    <input
                      value={editing.name.en}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          name: { ...editing.name, en: e.target.value },
                        })
                      }
                      className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold">Address (Bangla)</span>
                    <input
                      value={editing.address.bn}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          address: { ...editing.address, bn: e.target.value },
                        })
                      }
                      className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold">Address (English)</span>
                    <input
                      value={editing.address.en}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          address: { ...editing.address, en: e.target.value },
                        })
                      }
                      className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold">District (lowercase, e.g. dhaka)</span>
                    <input
                      value={editing.district}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          district: e.target.value.toLowerCase(),
                        })
                      }
                      className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold">Upazila / Thana</span>
                    <input
                      value={editing.upazila}
                      onChange={(e) =>
                        setEditing({ ...editing, upazila: e.target.value })
                      }
                      className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold">General Hospital Phone</span>
                    <input
                      value={editing.publicPhone}
                      onChange={(e) =>
                        setEditing({ ...editing, publicPhone: e.target.value })
                      }
                      className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold">Direct Bite Clinic Phone (optional)</span>
                    <input
                      value={editing.clinicPhone}
                      onChange={(e) =>
                        setEditing({ ...editing, clinicPhone: e.target.value })
                      }
                      placeholder="Leave blank if unverified"
                      className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                    />
                  </label>
                  <label className="space-y-1 sm:col-span-2">
                    <span className="font-semibold">DGHS Registry Evidence URL</span>
                    <input
                      value={editing.registryUrl}
                      onChange={(e) =>
                        setEditing({ ...editing, registryUrl: e.target.value })
                      }
                      className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold">General Lat</span>
                    <input
                      type="number"
                      step="any"
                      value={editing.generalLat}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          generalLat: Number(e.target.value),
                        })
                      }
                      className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold">General Lng</span>
                    <input
                      type="number"
                      step="any"
                      value={editing.generalLng}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          generalLng: Number(e.target.value),
                        })
                      }
                      className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                    />
                  </label>
                </div>
              </section>

              {/* Layer 2 & 3: Documented Capabilities + Time-Sensitive Availability per service */}
              {SERVICE_KEYS.map((key) => {
                const cap = editing.capabilities[key];
                const avail = editing.availability[key];
                return (
                  <section
                    key={key}
                    className="rounded-xl border border-[#172724]/15 bg-white p-5 space-y-4"
                  >
                    <h3 className="text-base font-bold text-[#145B52]">
                      Service Layer: {SERVICE_LABELS[key]}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm border-b border-[#172724]/10 pb-4">
                      <label className="space-y-1">
                        <span className="font-semibold">Documented Capability</span>
                        <select
                          value={cap.status}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              capabilities: {
                                ...editing.capabilities,
                                [key]: {
                                  ...cap,
                                  status: e.target.value as CapabilityStatus,
                                },
                              },
                            })
                          }
                          className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                        >
                          <option value="UNKNOWN">UNKNOWN (do not assume)</option>
                          <option value="DOCUMENTED">DOCUMENTED (requires evidence & reviewer)</option>
                          <option value="NOT_PROVIDED">NOT_PROVIDED (evidenced absence)</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold">Reviewer Name</span>
                        <input
                          value={cap.reviewer}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              capabilities: {
                                ...editing.capabilities,
                                [key]: { ...cap, reviewer: e.target.value },
                              },
                            })
                          }
                          className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                        />
                      </label>
                      <label className="space-y-1 sm:col-span-2">
                        <span className="font-semibold">Evidence Source (URL or official record)</span>
                        <input
                          value={cap.evidenceSource}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              capabilities: {
                                ...editing.capabilities,
                                [key]: { ...cap, evidenceSource: e.target.value },
                              },
                            })
                          }
                          className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold">Verified Date (YYYY-MM-DD)</span>
                        <input
                          type="date"
                          value={cap.verifiedAt}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              capabilities: {
                                ...editing.capabilities,
                                [key]: { ...cap, verifiedAt: e.target.value },
                              },
                            })
                          }
                          className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold">Review Due Date (YYYY-MM-DD)</span>
                        <input
                          type="date"
                          value={cap.reviewDueDate}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              capabilities: {
                                ...editing.capabilities,
                                [key]: { ...cap, reviewDueDate: e.target.value },
                              },
                            })
                          }
                          className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                        />
                      </label>
                    </div>

                    {/* Time-sensitive live availability */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                      <label className="space-y-1">
                        <span className="font-semibold">Time-Sensitive Availability</span>
                        <select
                          value={avail.status}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              availability: {
                                ...editing.availability,
                                [key]: {
                                  ...avail,
                                  status: e.target.value as AvailabilityStatus,
                                },
                              },
                            })
                          }
                          className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                        >
                          <option value="UNKNOWN">UNKNOWN (shows Call to confirm)</option>
                          <option value="AVAILABLE">AVAILABLE (with expiry date)</option>
                          <option value="LIMITED">LIMITED (low stock / limited hours)</option>
                          <option value="UNAVAILABLE">UNAVAILABLE (confirmed stockout)</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold">Documented Hours (optional)</span>
                        <input
                          value={avail.hoursText}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              availability: {
                                ...editing.availability,
                                [key]: { ...avail, hoursText: e.target.value },
                              },
                            })
                          }
                          placeholder="Leave blank if unverified"
                          className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold">Availability Checked (YYYY-MM-DD)</span>
                        <input
                          type="date"
                          value={avail.checkedAt}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              availability: {
                                ...editing.availability,
                                [key]: { ...avail, checkedAt: e.target.value },
                              },
                            })
                          }
                          className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="font-semibold">Availability Expires (YYYY-MM-DD)</span>
                        <input
                          type="date"
                          value={avail.expiresAt}
                          onChange={(e) =>
                            setEditing({
                              ...editing,
                              availability: {
                                ...editing.availability,
                                [key]: { ...avail, expiresAt: e.target.value },
                              },
                            })
                          }
                          className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                        />
                      </label>
                    </div>
                  </section>
                );
              })}

              {/* Layer 4: Arrival Details */}
              <section className="rounded-xl border border-[#172724]/15 bg-white p-5 space-y-3 text-sm">
                <h3 className="text-base font-bold text-[#145B52]">
                  4. Verified Arrival Details (Separate from General Campus Pin)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="font-semibold">Patient Entrance Lat (optional)</span>
                    <input
                      type="number"
                      step="any"
                      value={editing.arrivalDetails.entranceLat ?? ''}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          arrivalDetails: {
                            ...editing.arrivalDetails,
                            entranceLat: e.target.value ? Number(e.target.value) : null,
                          },
                        })
                      }
                      className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold">Patient Entrance Lng (optional)</span>
                    <input
                      type="number"
                      step="any"
                      value={editing.arrivalDetails.entranceLng ?? ''}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          arrivalDetails: {
                            ...editing.arrivalDetails,
                            entranceLng: e.target.value ? Number(e.target.value) : null,
                          },
                        })
                      }
                      className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold">Entrance Verification Source</span>
                    <input
                      value={editing.arrivalDetails.entranceSource}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          arrivalDetails: {
                            ...editing.arrivalDetails,
                            entranceSource: e.target.value,
                          },
                        })
                      }
                      className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold">Clinic / Counter Name</span>
                    <input
                      value={editing.arrivalDetails.clinicCounterName}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          arrivalDetails: {
                            ...editing.arrivalDetails,
                            clinicCounterName: e.target.value,
                          },
                        })
                      }
                      className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold">Landmark</span>
                    <input
                      value={editing.arrivalDetails.landmark}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          arrivalDetails: {
                            ...editing.arrivalDetails,
                            landmark: e.target.value,
                          },
                        })
                      }
                      className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="font-semibold">After-hours Instructions</span>
                    <input
                      value={editing.arrivalDetails.afterHoursInstructions}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          arrivalDetails: {
                            ...editing.arrivalDetails,
                            afterHoursInstructions: e.target.value,
                          },
                        })
                      }
                      className="min-h-11 w-full rounded-lg border border-[#172724]/25 px-3 py-2"
                    />
                  </label>
                </div>
              </section>
            </div>
          )}

          {/* SUBTAB 3: CSV IMPORT PREVIEW */}
          {subTab === 'import' && (
            <div className="rounded-xl border border-[#172724]/15 bg-white p-5 space-y-4">
              <h2 className="text-lg font-bold text-[#172724]">
                Facility Registry CSV Import Preview
              </h2>
              <p className="text-xs sm:text-sm text-[#172724]/80">
                Headers: <code className="bg-[#F2EFE6] px-1.5 py-0.5 rounded">id,dghs_code,name_en,name_bn,locality_en,locality_bn,address_en,address_bn,district,upazila,lat,lng,public_phone,registry_url</code>. Services and stock are never auto-inferred from import rows.
              </p>
              <textarea
                rows={5}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder="Paste CSV rows here to inspect duplicates, ambiguous name matches, invalid coordinates, and missing evidence..."
                className="w-full rounded-lg border border-[#172724]/25 p-3 font-mono text-xs"
              />
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handlePreviewCsv}
                  className="min-h-11 rounded-lg border border-[#145B52] px-4 py-2 text-sm font-semibold text-[#145B52]"
                >
                  Run import preview
                </button>
                {importPreview && importPreview.validCandidates.length > 0 && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleCommitCsvDrafts()}
                    className="min-h-11 rounded-lg bg-[#145B52] px-4 py-2 text-sm font-semibold text-white"
                  >
                    Import {importPreview.validCandidates.length} valid DRAFT candidates
                  </button>
                )}
              </div>

              {importPreview && (
                <div className="space-y-3 border-t border-[#172724]/15 pt-4 text-sm">
                  <p className="font-semibold">
                    Rows parsed: {importPreview.totalRows} · Valid draft candidates:{' '}
                    {importPreview.validCandidates.length} · Errors:{' '}
                    {importPreview.blockingErrorCount} · Warnings:{' '}
                    {importPreview.warningCount}
                  </p>
                  {importPreview.issues.length > 0 && (
                    <ul className="space-y-1.5 text-xs">
                      {importPreview.issues.map((issue, idx) => (
                        <li
                          key={`${issue.code}-${idx}`}
                          className={`rounded p-2 ${
                            issue.severity === 'ERROR'
                              ? 'bg-[#FEF2F2] text-[#991B1B]'
                              : 'bg-[#FFFBEB] text-[#92400E]'
                          }`}
                        >
                          [{issue.severity} · {issue.code}] {issue.message}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          )}

          {/* SUBTAB 4: AUDIT TRAIL, MODERATION REPORTS, & ROLES */}
          {subTab === 'audit' && (
            <div className="space-y-5">
              {role === 'admin' && (
                <section className="rounded-xl border border-[#172724]/15 bg-white p-5 space-y-4">
                  <h2 className="text-base font-bold text-[#145B52]">
                    Admin Role Assignments
                  </h2>
                  <form
                    onSubmit={handleAssignRole}
                    className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-sm"
                  >
                    <input
                      required
                      placeholder="Firebase Auth UID"
                      value={newRoleUid}
                      onChange={(e) => setNewRoleUid(e.target.value)}
                      className="min-h-11 rounded-lg border border-[#172724]/25 px-3 py-2"
                    />
                    <input
                      required
                      type="email"
                      placeholder="Staff Email"
                      value={newRoleEmail}
                      onChange={(e) => setNewRoleEmail(e.target.value)}
                      className="min-h-11 rounded-lg border border-[#172724]/25 px-3 py-2"
                    />
                    <input
                      placeholder="Display Name"
                      value={newRoleName}
                      onChange={(e) => setNewRoleName(e.target.value)}
                      className="min-h-11 rounded-lg border border-[#172724]/25 px-3 py-2"
                    />
                    <div className="flex gap-2">
                      <select
                        value={newRoleValue}
                        onChange={(e) =>
                          setNewRoleValue(e.target.value as StaffRole)
                        }
                        className="min-h-11 rounded-lg border border-[#172724]/25 px-2 py-2"
                      >
                        <option value="editor">editor</option>
                        <option value="publisher">publisher</option>
                        <option value="admin">admin</option>
                      </select>
                      <button
                        type="submit"
                        disabled={busy}
                        className="min-h-11 rounded-lg bg-[#145B52] px-4 py-2 font-semibold text-white"
                      >
                        Save
                      </button>
                    </div>
                  </form>
                  <ul className="divide-y divide-[#172724]/10 text-xs">
                    {rolesList.map((r) => (
                      <li key={r.uid} className="py-2 flex justify-between gap-2">
                        <span>
                          <strong>{r.email}</strong> ({r.uid})
                        </span>
                        <span className="uppercase font-bold text-[#145B52]">
                          {r.role}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section className="rounded-xl border border-[#172724]/15 bg-white p-5 space-y-3">
                <h2 className="text-base font-bold text-[#172724]">
                  Public Referral Feedback Queue
                </h2>
                {reports.length === 0 ? (
                  <p className="text-sm text-[#172724]/75">
                    No facility issue reports submitted yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#172724]/10 text-sm">
                    {reports.map((rep) => (
                      <li key={rep.id} className="py-3 space-y-1">
                        <div className="flex flex-wrap justify-between gap-2">
                          <span className="font-bold">
                            {rep.facilityId} · {rep.reason}
                          </span>
                          <span className="text-xs font-semibold uppercase">
                            {rep.status}
                          </span>
                        </div>
                        {rep.note && <p className="text-xs">{rep.note}</p>}
                        {rep.status === 'OPEN' && (
                          <div className="flex gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                void resolveModerationReportInFirestore({
                                  report: rep,
                                  nextStatus: 'CORRECTED',
                                  resolutionNote: 'Reviewed & corrected by staff',
                                  actorUid: user.uid,
                                })
                              }
                              className="min-h-10 rounded border border-[#145B52] px-3 py-1 text-xs font-semibold text-[#145B52]"
                            >
                              Mark corrected
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void resolveModerationReportInFirestore({
                                  report: rep,
                                  nextStatus: 'VERIFIED_NO_CHANGE',
                                  resolutionNote: 'Verified accurate',
                                  actorUid: user.uid,
                                })
                              }
                              className="min-h-10 rounded border border-[#172724]/25 px-3 py-1 text-xs font-semibold"
                            >
                              Verify no change
                            </button>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-xl border border-[#172724]/15 bg-white p-5 space-y-3">
                <h2 className="text-base font-bold text-[#172724]">
                  Immutable Change & Publication History
                </h2>
                {audits.length === 0 ? (
                  <p className="text-sm text-[#172724]/75">No audit entries recorded yet.</p>
                ) : (
                  <ul className="divide-y divide-[#172724]/10 text-xs">
                    {audits.map((entry) => (
                      <li key={entry.id} className="py-2.5 flex flex-wrap justify-between gap-2">
                        <div>
                          <span className="font-bold text-[#145B52] mr-2">
                            {entry.action}
                          </span>
                          <span className="font-semibold">{entry.facilityId}</span> —{' '}
                          {entry.summary}
                        </div>
                        <span className="text-[#172724]/70 tabular-nums">
                          {entry.actorEmail} ({entry.actorRole}) · {entry.timestamp.slice(0, 19).replace('T', ' ')}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
}
