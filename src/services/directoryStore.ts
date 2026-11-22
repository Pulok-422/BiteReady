import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
} from 'firebase/firestore';
import rawSourceFacilities from '../domain/facilities.json';
import {
  buildSeedFacilitiesFromSource,
  type AuditActionType,
  type DirectoryFacilityRecord,
  type ModerationReportRecord,
  type PublishAttemptResult,
  type RawSourceFacilityJson,
  sanitizeRecordForFirestore,
  type StaffRole,
  validatePublishReadinessForRecord,
  type WorkflowAuditEntry,
} from '../domain/verifiedDirectory';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'hasibulahmedpulok@gmail.com';
const PUBLISHED_CACHE_STORAGE_KEY = 'biteready-published-facilities-v1';

export interface StaffRoleRecord {
  uid: string;
  email: string;
  role: StaffRole;
  displayName: string;
  updatedAt: string;
  updatedByUid: string;
}

export interface PublishedDirectoryState {
  records: DirectoryFacilityRecord[];
  source: 'firestore' | 'cache' | 'baseline';
  lastSyncedAt: string | null;
}

export function getBaselinePublishedFacilities(): DirectoryFacilityRecord[] {
  return buildSeedFacilitiesFromSource(
    rawSourceFacilities as RawSourceFacilityJson[],
  );
}

function timestampToIso(value: unknown, fallback = ''): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return fallback;
}

function mapFacilityDoc(data: DocumentData): DirectoryFacilityRecord {
  const rec = data as DirectoryFacilityRecord & {
    updatedAt?: unknown;
    publishedAt?: unknown;
  };
  return {
    ...rec,
    updatedAt: timestampToIso(rec.updatedAt),
    publishedAt: rec.publishedAt ? timestampToIso(rec.publishedAt) : undefined,
  };
}

function facilityRecordToFirestorePayload(
  record: DirectoryFacilityRecord,
  mode: 'draft' | 'publish',
  actor: { uid: string; email: string },
) {
  const clean = sanitizeRecordForFirestore(record);
  const {
    publishedAt: _existingPubAt,
    publishedByEmail: _existingPubBy,
    updatedAt: _existingUpdAt,
    ...rest
  } = clean;

  const base = {
    ...rest,
    updatedAt: serverTimestamp(),
    updatedByUid: actor.uid,
    updatedByEmail: actor.email.slice(0, 256),
  };

  if (mode === 'publish') {
    return {
      ...base,
      publicationState: 'PUBLISHED' as const,
      publishedAt: serverTimestamp(),
      publishedByEmail: actor.email.slice(0, 256),
    };
  }

  return base;
}

function readCachedPublished(): {
  records: DirectoryFacilityRecord[];
  cachedAt: string;
} | null {
  try {
    const raw = localStorage.getItem(PUBLISHED_CACHE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      records?: DirectoryFacilityRecord[];
      cachedAt?: string;
    };
    if (!Array.isArray(parsed.records) || parsed.records.length === 0) {
      return null;
    }
    return {
      records: parsed.records.filter((r) => r.publicationState === 'PUBLISHED'),
      cachedAt: parsed.cachedAt ?? '',
    };
  } catch {
    return null;
  }
}

function writeCachedPublished(records: DirectoryFacilityRecord[], syncedAt: string) {
  try {
    localStorage.setItem(
      PUBLISHED_CACHE_STORAGE_KEY,
      JSON.stringify({ records, cachedAt: syncedAt }),
    );
  } catch {
    /* localStorage optional when blocked */
  }
}

export function loadInitialPublishedState(): PublishedDirectoryState {
  const cached = readCachedPublished();
  if (cached && cached.records.length > 0) {
    return {
      records: cached.records,
      source: 'cache',
      lastSyncedAt: cached.cachedAt || null,
    };
  }
  return {
    records: getBaselinePublishedFacilities(),
    source: 'baseline',
    lastSyncedAt: null,
  };
}

export function subscribePublishedFacilities(
  onState: (state: PublishedDirectoryState) => void,
): () => void {
  const q = query(
    collection(db, 'publicFacilities'),
    where('publicationState', '==', 'PUBLISHED'),
  );

  return onSnapshot(
    q,
    (snap) => {
      const published = snap.docs
        .map((d) => mapFacilityDoc(d.data()))
        .filter((r) => r.publicationState === 'PUBLISHED');

      if (published.length > 0) {
        const syncedAt = new Date().toISOString();
        writeCachedPublished(published, syncedAt);
        onState({
          records: published,
          source: 'firestore',
          lastSyncedAt: syncedAt,
        });
      } else {
        const cached = readCachedPublished();
        onState(
          cached
            ? {
                records: cached.records,
                source: 'cache',
                lastSyncedAt: cached.cachedAt || null,
              }
            : {
                records: getBaselinePublishedFacilities(),
                source: 'baseline',
                lastSyncedAt: null,
              },
        );
      }
    },
    (error) => {
      const code = (error as { code?: string })?.code;
      if (code === 'permission-denied') {
        handleFirestoreError(error, OperationType.LIST, 'publicFacilities');
      }
      // Keep cached/baseline state on transient offline states
    },
  );
}

export async function signInStaffWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutStaff(): Promise<void> {
  await signOut(auth);
}

export async function resolveStaffRole(user: User): Promise<StaffRole | null> {
  const roleRef = doc(db, 'staffRoles', user.uid);
  try {
    const snap = await getDoc(roleRef);
    if (snap.exists()) {
      return (snap.data().role as StaffRole) ?? null;
    }

    if (
      user.emailVerified &&
      user.email === BOOTSTRAPPED_ADMIN_EMAIL
    ) {
      await setDoc(roleRef, {
        uid: user.uid,
        email: user.email,
        role: 'admin',
        displayName: (user.displayName ?? user.email).slice(0, 128),
        updatedAt: serverTimestamp(),
        updatedByUid: user.uid,
      });
      return 'admin';
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `staffRoles/${user.uid}`);
  }
}

function createAuditId(prefix = 'log'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

async function writeAuditEntry(params: {
  facilityId: string;
  action: AuditActionType;
  actor: { uid: string; email: string; role: StaffRole };
  summary: string;
}) {
  const id = createAuditId('audit');
  const path = `auditLogs/${id}`;
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      id,
      facilityId: params.facilityId.slice(0, 128),
      action: params.action,
      actorUid: params.actor.uid,
      actorEmail: params.actor.email.slice(0, 256),
      actorRole: params.actor.role,
      summary: params.summary.slice(0, 600),
      timestamp: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeStaffWorkspace(params: {
  isAdmin: boolean;
  onDrafts: (records: DirectoryFacilityRecord[]) => void;
  onAudits: (entries: WorkflowAuditEntry[]) => void;
  onReports: (reports: ModerationReportRecord[]) => void;
  onRoles: (roles: StaffRoleRecord[]) => void;
}): () => void {
  const unsubs: Array<() => void> = [];

  const draftsQ = query(
    collection(db, 'draftFacilities'),
    where('publicationState', 'in', ['DRAFT', 'IN_REVIEW', 'PUBLISHED']),
  );
  unsubs.push(
    onSnapshot(
      draftsQ,
      (snap) => {
        const list = snap.docs
          .map((d) => mapFacilityDoc(d.data()))
          .sort((a, b) => a.id.localeCompare(b.id));
        params.onDrafts(list);
      },
      (err) =>
        handleFirestoreError(err, OperationType.LIST, 'draftFacilities'),
    ),
  );

  const auditsQ = query(
    collection(db, 'auditLogs'),
    where('action', 'in', [
      'SAVE_DRAFT',
      'SUBMIT_REVIEW',
      'PUBLISH',
      'PUBLISH_FAILED',
      'IMPORT_PREVIEW',
      'ROLE_CHANGE',
      'SEED',
    ]),
  );
  unsubs.push(
    onSnapshot(
      auditsQ,
      (snap) => {
        const entries: WorkflowAuditEntry[] = snap.docs
          .map((d) => {
            const raw = d.data();
            return {
              id: String(raw.id),
              facilityId: String(raw.facilityId),
              action: raw.action as AuditActionType,
              actorUid: String(raw.actorUid),
              actorEmail: String(raw.actorEmail),
              actorRole: raw.actorRole as StaffRole,
              summary: String(raw.summary),
              timestamp: timestampToIso(raw.timestamp),
            };
          })
          .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
        params.onAudits(entries);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'auditLogs'),
    ),
  );

  const reportsQ = query(
    collection(db, 'moderationReports'),
    where('status', 'in', [
      'OPEN',
      'VERIFIED_NO_CHANGE',
      'CORRECTED',
      'CLOSED',
    ]),
  );
  unsubs.push(
    onSnapshot(
      reportsQ,
      (snap) => {
        const list: ModerationReportRecord[] = snap.docs
          .map((d) => {
            const raw = d.data();
            return {
              id: String(raw.id),
              facilityId: String(raw.facilityId),
              reason: raw.reason as ModerationReportRecord['reason'],
              note: String(raw.note ?? ''),
              status: raw.status as ModerationReportRecord['status'],
              resolutionNote: raw.resolutionNote
                ? String(raw.resolutionNote)
                : undefined,
              createdAt: timestampToIso(raw.createdAt),
              closedAt: raw.closedAt ? timestampToIso(raw.closedAt) : undefined,
              closedByUid: raw.closedByUid
                ? String(raw.closedByUid)
                : undefined,
            };
          })
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        params.onReports(list);
      },
      (err) =>
        handleFirestoreError(err, OperationType.LIST, 'moderationReports'),
    ),
  );

  if (params.isAdmin) {
    const rolesQ = query(
      collection(db, 'staffRoles'),
      where('role', 'in', ['editor', 'publisher', 'admin']),
    );
    unsubs.push(
      onSnapshot(
        rolesQ,
        (snap) => {
          const roles: StaffRoleRecord[] = snap.docs.map((d) => {
            const raw = d.data();
            return {
              uid: String(raw.uid),
              email: String(raw.email),
              role: raw.role as StaffRole,
              displayName: String(raw.displayName ?? ''),
              updatedAt: timestampToIso(raw.updatedAt),
              updatedByUid: String(raw.updatedByUid ?? ''),
            };
          });
          params.onRoles(roles);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'staffRoles'),
      ),
    );
  }

  return () => {
    unsubs.forEach((fn) => fn());
  };
}

export async function saveFacilityDraftToFirestore(params: {
  record: DirectoryFacilityRecord;
  submitForReview: boolean;
  actor: { uid: string; email: string; role: StaffRole };
}): Promise<DirectoryFacilityRecord> {
  const nextVersion = Math.max(1, params.record.version);
  const draftToSave: DirectoryFacilityRecord = {
    ...params.record,
    publicationState: params.submitForReview ? 'IN_REVIEW' : 'DRAFT',
    version: nextVersion,
  };
  const payload = facilityRecordToFirestorePayload(
    draftToSave,
    'draft',
    params.actor,
  );
  const draftRef = doc(db, 'draftFacilities', draftToSave.id);
  try {
    await setDoc(draftRef, payload);
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `draftFacilities/${draftToSave.id}`,
    );
  }

  await writeAuditEntry({
    facilityId: draftToSave.id,
    action: params.submitForReview ? 'SUBMIT_REVIEW' : 'SAVE_DRAFT',
    actor: params.actor,
    summary: `${params.submitForReview ? 'Submitted for review' : 'Saved draft'} v${nextVersion}`,
  });

  return sanitizeRecordForFirestore(draftToSave);
}

export async function publishFacilityToFirestore(params: {
  record: DirectoryFacilityRecord;
  actor: { uid: string; email: string; role: StaffRole };
}): Promise<PublishAttemptResult> {
  if (params.actor.role !== 'publisher' && params.actor.role !== 'admin') {
    await writeAuditEntry({
      facilityId: params.record.id,
      action: 'PUBLISH_FAILED',
      actor: params.actor,
      summary: 'Publish rejected: editor role cannot publish',
    });
    return {
      ok: false,
      errorCode: 'UNAUTHORIZED_PUBLISH',
      errors: ['Only Publisher or Admin roles can publish records.'],
      publishedPreserved: true,
    };
  }

  const validation = validatePublishReadinessForRecord(params.record);
  if (!validation.valid) {
    await writeAuditEntry({
      facilityId: params.record.id,
      action: 'PUBLISH_FAILED',
      actor: params.actor,
      summary: `Publish blocked: ${validation.errors[0]}`,
    });
    return {
      ok: false,
      errorCode: 'VALIDATION_FAILED',
      errors: validation.errors,
      publishedPreserved: true,
    };
  }

  const nextVersion = Math.max(1, params.record.version + 1);
  const toPublish: DirectoryFacilityRecord = {
    ...params.record,
    publicationState: 'PUBLISHED',
    version: nextVersion,
  };
  const payload = facilityRecordToFirestorePayload(
    toPublish,
    'publish',
    params.actor,
  );

  const batch = writeBatch(db);
  batch.set(doc(db, 'draftFacilities', toPublish.id), payload);
  batch.set(doc(db, 'publicFacilities', toPublish.id), payload);
  const logId = createAuditId('pub');
  batch.set(doc(db, 'auditLogs', logId), {
    id: logId,
    facilityId: toPublish.id,
    action: 'PUBLISH',
    actorUid: params.actor.uid,
    actorEmail: params.actor.email.slice(0, 256),
    actorRole: params.actor.role,
    summary: `Published v${nextVersion} to public directory`,
    timestamp: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `publicFacilities/${toPublish.id}`,
    );
  }

  return {
    ok: true,
    errors: [],
    record: sanitizeRecordForFirestore(toPublish),
    publishedPreserved: false,
  };
}

export async function seedBaselineFacilitiesToFirestore(actor: {
  uid: string;
  email: string;
  role: StaffRole;
}): Promise<number> {
  const baseline = getBaselinePublishedFacilities();
  const batch = writeBatch(db);
  const canPublish = actor.role === 'publisher' || actor.role === 'admin';

  for (const record of baseline) {
    const mode = canPublish ? 'publish' : 'draft';
    const recordWithState: DirectoryFacilityRecord = {
      ...record,
      publicationState: canPublish ? 'PUBLISHED' : 'DRAFT',
    };
    const payload = facilityRecordToFirestorePayload(
      recordWithState,
      mode,
      actor,
    );
    batch.set(doc(db, 'draftFacilities', record.id), payload);
    if (canPublish) {
      batch.set(doc(db, 'publicFacilities', record.id), payload);
    }
  }

  const logId = createAuditId('seed');
  batch.set(doc(db, 'auditLogs', logId), {
    id: logId,
    facilityId: 'all-seeded',
    action: 'SEED',
    actorUid: actor.uid,
    actorEmail: actor.email.slice(0, 256),
    actorRole: actor.role,
    summary: `Seeded ${baseline.length} source-backed facilities (${canPublish ? 'published' : 'drafts'})`,
    timestamp: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'draftFacilities');
  }
  return baseline.length;
}

export async function importDraftCandidatesToFirestore(params: {
  candidates: DirectoryFacilityRecord[];
  actor: { uid: string; email: string; role: StaffRole };
}): Promise<void> {
  if (params.candidates.length === 0) return;
  const batch = writeBatch(db);
  for (const candidate of params.candidates) {
    const payload = facilityRecordToFirestorePayload(
      { ...candidate, publicationState: 'DRAFT', version: 1 },
      'draft',
      params.actor,
    );
    batch.set(doc(db, 'draftFacilities', candidate.id), payload);
  }
  const logId = createAuditId('imp');
  batch.set(doc(db, 'auditLogs', logId), {
    id: logId,
    facilityId: 'csv-import',
    action: 'IMPORT_PREVIEW',
    actorUid: params.actor.uid,
    actorEmail: params.actor.email.slice(0, 256),
    actorRole: params.actor.role,
    summary: `Imported ${params.candidates.length} facility identity candidates as DRAFT`,
    timestamp: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'draftFacilities');
  }
}

export async function assignStaffRoleInFirestore(params: {
  targetUid: string;
  targetEmail: string;
  displayName: string;
  role: StaffRole;
  actor: { uid: string; email: string; role: StaffRole };
}): Promise<void> {
  const cleanUid = params.targetUid.trim().slice(0, 128);
  const path = `staffRoles/${cleanUid}`;
  try {
    await setDoc(doc(db, 'staffRoles', cleanUid), {
      uid: cleanUid,
      email: params.targetEmail.trim().slice(0, 256),
      role: params.role,
      displayName: (params.displayName || params.targetEmail).trim().slice(0, 128),
      updatedAt: serverTimestamp(),
      updatedByUid: params.actor.uid,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  await writeAuditEntry({
    facilityId: cleanUid,
    action: 'ROLE_CHANGE',
    actor: params.actor,
    summary: `Assigned role "${params.role}" to ${params.targetEmail.trim()}`,
  });
}

export async function resolveModerationReportInFirestore(params: {
  report: ModerationReportRecord;
  nextStatus: 'VERIFIED_NO_CHANGE' | 'CORRECTED' | 'CLOSED';
  resolutionNote: string;
  actorUid: string;
}): Promise<void> {
  const path = `moderationReports/${params.report.id}`;
  try {
    await setDoc(
      doc(db, 'moderationReports', params.report.id),
      {
        id: params.report.id,
        facilityId: params.report.facilityId,
        reason: params.report.reason,
        note: params.report.note,
        status: params.nextStatus,
        resolutionNote: params.resolutionNote.trim().slice(0, 400),
        createdAt: params.report.createdAt,
        closedAt: serverTimestamp(),
        closedByUid: params.actorUid,
      },
      { merge: false },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitModerationReportToFirestore(params: {
  facilityId: string;
  reason: ModerationReportRecord['reason'];
  note: string;
}): Promise<{ id: string }> {
  const cleanId = params.facilityId.trim().slice(0, 128);
  const cleanNote = params.note.replace(/\s+/g, ' ').trim().slice(0, 400);
  const reportId = `rep-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  await setDoc(doc(db, 'moderationReports', reportId), {
    id: reportId,
    facilityId: cleanId,
    reason: params.reason,
    note: cleanNote,
    status: 'OPEN',
    createdAt: serverTimestamp(),
  });

  return { id: reportId };
}


// ─────────────────────────────────────────────────────────────
// SHORTAGE QUEUE (AI-detected signals)
// ─────────────────────────────────────────────────────────────

export interface ShortageQueueItem {
  id: string;
  district: string;
  division: string;
  facility: string;
  shortage_type: 'VACCINE' | 'RIG' | 'BOTH' | 'UNCLEAR';
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
  source_url: string;
  source_title: string;
  source_date: string;
  summary_en: string;
  summary_bn: string;
  is_shortage: boolean;
  status: 'pending' | 'confirmed' | 'dismissed';
  detectedDate: string;
  detectedAt: string;
  reviewedAt: string | null;
  reviewedByEmail: string | null;
  source: string;
}

export async function fetchShortageQueue(): Promise<ShortageQueueItem[]> {
  const q = query(
    collection(db, 'shortages_queue'),
    where('status', 'in', ['pending', 'confirmed']),
    orderBy('detectedAt', 'desc'),
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      ...(data as ShortageQueueItem),
      id: d.id,
      detectedAt: data.detectedAt instanceof Timestamp
        ? data.detectedAt.toDate().toISOString()
        : (data.detectedAt ?? ''),
    };
  });
}

export function subscribeShortageQueue(
  callback: (items: ShortageQueueItem[]) => void,
): () => void {
  const q = query(
    collection(db, 'shortages_queue'),
    where('status', 'in', ['pending', 'confirmed']),
    orderBy('detectedAt', 'desc'),
  );
  return onSnapshot(q, (snap) => {
    callback(
      snap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as ShortageQueueItem),
          id: d.id,
          detectedAt: data.detectedAt instanceof Timestamp
            ? data.detectedAt.toDate().toISOString()
            : (data.detectedAt ?? ''),
        };
      }),
    );
  });
}

export async function reviewShortageItem(
  id: string,
  action: 'confirmed' | 'dismissed',
  reviewerEmail: string,
): Promise<void> {
  await updateDoc(doc(db, 'shortages_queue', id), {
    status: action,
    reviewedAt: serverTimestamp(),
    reviewedByEmail: reviewerEmail,
  });
}

// ─────────────────────────────────────────────────────────────
// APP METRICS
// ─────────────────────────────────────────────────────────────

export interface DailyMetrics {
  date: string;
  totalViews: number;
  installs: number;
  screens: Record<string, number>;
  lang: Record<string, number>;
  installPlatforms: Record<string, number>;
}

export interface MonitorRun {
  id: string;
  date: string;
  status: 'OK' | 'ERROR';
  signalsFound?: number;
  articlesReviewed?: number;
  error?: string;
  createdAt: string;
}

export async function fetchDailyMetrics(days = 14): Promise<DailyMetrics[]> {
  // Generate last N date strings
  const dates: string[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push(d.toISOString().slice(0, 10));
  }
  const results: DailyMetrics[] = [];
  for (const date of dates) {
    try {
      const snap = await getDoc(doc(db, 'appMetrics', 'daily', 'dates', date));
      if (snap.exists()) {
        results.push({ date, totalViews: 0, installs: 0, screens: {}, lang: {}, installPlatforms: {}, ...(snap.data() as Partial<DailyMetrics>) });
      } else {
        results.push({ date, totalViews: 0, installs: 0, screens: {}, lang: {}, installPlatforms: {} });
      }
    } catch {
      results.push({ date, totalViews: 0, installs: 0, screens: {}, lang: {}, installPlatforms: {} });
    }
  }
  return results.reverse(); // oldest first
}

export async function fetchMonitorRuns(limit = 20): Promise<MonitorRun[]> {
  const q = query(
    collection(db, 'monitorRuns'),
    orderBy('createdAt', 'desc'),
  );
  const snap = await getDocs(q);
  return snap.docs.slice(0, limit).map((d) => {
    const data = d.data();
    return {
      id: d.id,
      date: data.date ?? '',
      status: data.status ?? 'OK',
      signalsFound: data.signalsFound,
      articlesReviewed: data.articlesReviewed,
      error: data.error,
      createdAt: data.createdAt instanceof Timestamp
        ? data.createdAt.toDate().toISOString()
        : (data.createdAt ?? ''),
    } as MonitorRun;
  });
}

// ─────────────────────────────────────────────────────────────
// LIVE STATS — WHO GHO deaths + OWID regional data
// Written by Cloud Functions, read here for InsightsCharts
// ─────────────────────────────────────────────────────────────

export interface LiveDeathYear {
  year: number;
  deaths: number;
  low: number | null;
  high: number | null;
  source: string;
}

export interface LiveWHODeaths {
  updatedAt: string;
  fetchedDate: string;
  sourceUrl: string;
  years: LiveDeathYear[];
}

export interface LiveOWIDCountry {
  country: string;
  year: number;
  deaths: number;
  population_m: number;
  perMillion: number;
  history: { year: number; deaths: number }[];
}

export interface LiveOWIDData {
  updatedAt: string;
  fetchedDate: string;
  sourceUrl: string;
  countries: LiveOWIDCountry[];
}

interface LiveDataFile {
  whoDeaths: { years: LiveDeathYear[]; fetchedDate: string; sourceUrl: string };
  owid: { countries: LiveOWIDCountry[]; fetchedDate: string; sourceUrl: string };
  generatedAt: string;
}

/** Fetches /live-data.json — written by GitHub Actions, served as a static file */
async function fetchLiveDataFile(): Promise<LiveDataFile | null> {
  try {
    const res = await fetch('/live-data.json', { cache: 'no-store' });
    if (!res.ok) return null;
    return await res.json() as LiveDataFile;
  } catch {
    return null;
  }
}

export async function fetchLiveWHODeaths(): Promise<LiveWHODeaths | null> {
  // Primary: static JSON file updated by GitHub Actions (no Firestore / no Blaze needed)
  try {
    const file = await fetchLiveDataFile();
    if (file?.whoDeaths?.years?.length) {
      return {
        updatedAt: file.generatedAt ?? '',
        fetchedDate: file.whoDeaths.fetchedDate ?? '',
        sourceUrl: file.whoDeaths.sourceUrl ?? '',
        years: file.whoDeaths.years,
      };
    }
  } catch { /* fall through to Firestore */ }

  // Fallback: Firestore (only if Blaze is active)
  try {
    const snap = await getDoc(doc(db, 'liveStats', 'whoDeaths'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      updatedAt: data.updatedAt instanceof Timestamp
        ? data.updatedAt.toDate().toISOString() : (data.updatedAt ?? ''),
      fetchedDate: data.fetchedDate ?? '',
      sourceUrl: data.sourceUrl ?? '',
      years: (data.years ?? []) as LiveDeathYear[],
    };
  } catch {
    return null;
  }
}

export async function fetchLiveOWID(): Promise<LiveOWIDData | null> {
  // Primary: static JSON file updated by GitHub Actions
  try {
    const file = await fetchLiveDataFile();
    if (file?.owid?.countries?.length) {
      return {
        updatedAt: file.generatedAt ?? '',
        fetchedDate: file.owid.fetchedDate ?? '',
        sourceUrl: file.owid.sourceUrl ?? '',
        countries: file.owid.countries,
      };
    }
  } catch { /* fall through to Firestore */ }

  // Fallback: Firestore (only if Blaze is active)
  try {
    const snap = await getDoc(doc(db, 'liveStats', 'owid'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      updatedAt: data.updatedAt instanceof Timestamp
        ? data.updatedAt.toDate().toISOString() : (data.updatedAt ?? ''),
      fetchedDate: data.fetchedDate ?? '',
      sourceUrl: data.sourceUrl ?? '',
      countries: (data.countries ?? []) as LiveOWIDCountry[],
    };
  } catch {
    return null;
  }
}

// ─────────────────────────────────────────────────────────────
// LIVE NEWS FEED — written by fetchNewsArticles Cloud Function
// ─────────────────────────────────────────────────────────────

export interface LiveNewsArticle {
  id: string;
  titleEn: string;
  titleBn: string;
  source: string;
  date: string;
  url: string;
  summaryEn: string;
  summaryBn: string;
  tag: 'shortage' | 'deaths' | 'policy' | 'science' | 'alert';
  detectedDate: string;
  status: 'live' | 'flagged';
}

export async function fetchLiveNewsFeed(limitCount = 20): Promise<LiveNewsArticle[]> {
  try {
    const q = query(
      collection(db, 'news_feed'),
      where('status', '==', 'live'),
      orderBy('detectedDate', 'desc'),
      orderBy('date', 'desc'),
    );
    const snap = await getDocs(q);
    return snap.docs.slice(0, limitCount).map((d) => ({
      id: d.id,
      ...(d.data() as Omit<LiveNewsArticle, 'id'>),
    }));
  } catch {
    return [];
  }
}

export function subscribeLiveNewsFeed(
  callback: (articles: LiveNewsArticle[]) => void,
  limitCount = 20,
): () => void {
  const q = query(
    collection(db, 'news_feed'),
    where('status', '==', 'live'),
    orderBy('detectedDate', 'desc'),
    orderBy('date', 'desc'),
  );
  return onSnapshot(q, (snap) => {
    const articles = snap.docs.slice(0, limitCount).map((d) => ({
      id: d.id,
      ...(d.data() as Omit<LiveNewsArticle, 'id'>),
    }));
    callback(articles);
  }, () => callback([]));
}

/** Admin: flag a news article for review */
export async function flagNewsArticle(id: string): Promise<void> {
  await updateDoc(doc(db, 'news_feed', id), { status: 'flagged' });
}

/** Admin: restore a flagged article */
export async function restoreNewsArticle(id: string): Promise<void> {
  await updateDoc(doc(db, 'news_feed', id), { status: 'live' });
}
