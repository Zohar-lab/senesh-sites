import {
  collection,
  deleteDoc,
  doc,
  Firestore,
  getDoc,
  getDocFromServer,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { detectCreationTypeFromText } from '../data/magicGeneratorConfig';
import { DEMO_SITES } from '../data/mockSites';
import {
  AuthorizedEditor,
  FinancialGradeLevel,
  GamePromptWizardState,
  GeneratedSiteItem,
  MagicCreationType,
  PresentationFocus,
  PromptProductionStatus,
  SavedGamePromptItem,
  SiteFeedback,
  SiteStatus,
  SiteTag,
  StudentSiteItem,
} from '../types/portal';
import {
  inspectGoogleSiteUrl,
  normalizeHttpUrl,
  normalizeTags,
  parseFeaturedFlag,
  sanitizeStudentDisplayName,
} from '../utils/portalUtils';
import { auth, db, firebaseConfigError } from './firebaseApp';
import { isSuperAdminEmail, SUPER_ADMIN_EMAIL } from './googleAuth';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo:
        auth?.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function isPermissionDeniedError(error: unknown): boolean {
  const raw = error instanceof Error ? error.message : String(error || '');
  const code =
    error && typeof error === 'object' && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const combined = `${code} ${raw}`.toLowerCase();
  return (
    combined.includes('permission-denied') ||
    combined.includes('permission_denied') ||
    combined.includes('missing or insufficient permissions')
  );
}

export function formatFirestoreErrorMessage(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) {
    return fallback;
  }
  const msg = err.message.trim();
  if (!msg) return fallback;
  if (!msg.startsWith('{')) {
    return msg;
  }
  try {
    const parsed = JSON.parse(msg) as Partial<FirestoreErrorInfo>;
    const detail = String(parsed.error || '');
    const lower = detail.toLowerCase();
    if (lower.includes('permission') || lower.includes('insufficient')) {
      const target = parsed.path ? ` (${parsed.path})` : '';
      return `${fallback} חסימת הרשאות Firestore${target} — ודאו שהחשבון מורשה ושכללי firestore.rules העדכניים פורסמו ב-Firebase Console.`;
    }
    if (lower.includes('quota')) {
      return `${fallback} חריגה זמנית ממכסת הקריאות/כתיבות של Firestore.`;
    }
    if (lower.includes('offline') || lower.includes('unavailable') || lower.includes('network')) {
      return `${fallback} אין חיבור יציב לשרת Firestore.`;
    }
    if (detail) {
      return `${fallback} (${detail.slice(0, 140)})`;
    }
  } catch {
    return fallback;
  }
  return fallback;
}

function requireDb(): Firestore {
  if (!db) {
    throw new Error(firebaseConfigError || 'מסד הנתונים אינו זמין בסביבה זו.');
  }
  return db;
}

// בדיקת חיבור ראשונית בעליית האפליקציה
async function testConnection(): Promise<void> {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const VALID_STATUSES: SiteStatus[] = [
  'מאושר',
  'ממתין',
  'נדחה',
  'approved',
  'pending',
  'needs_revision',
  'draft',
];

const DEMO_FALLBACK_IMAGES = new Map<string, string>(
  DEMO_SITES.flatMap((s) => [
    [s.id, s.imageUrl],
    [s.title.trim(), s.imageUrl],
  ])
);

function resolveDisplayImage(id: string, title: string, rawImageUrl: string): string {
  if (rawImageUrl && /^https?:\/\//i.test(rawImageUrl)) {
    return rawImageUrl;
  }
  return DEMO_FALLBACK_IMAGES.get(id) || DEMO_FALLBACK_IMAGES.get(title.trim()) || '';
}

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date(0).toISOString();
}

function generateSafeDocId(prefix: string): string {
  const randomPart = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${randomPart}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function normalizeStatus(raw?: string): SiteStatus {
  const trimmed = (raw || '').trim() as SiteStatus;
  if (trimmed === 'approved' || trimmed === 'מאושר') return 'מאושר';
  if (trimmed === 'pending' || trimmed === 'ממתין') return 'ממתין';
  if (trimmed === 'needs_revision') return 'needs_revision';
  if (trimmed === 'draft') return 'draft';
  if (trimmed === 'נדחה') return 'נדחה';
  return VALID_STATUSES.includes(trimmed) ? trimmed : 'ממתין';
}

function toLegacyFirestoreStatus(status: SiteStatus): 'מאושר' | 'ממתין' | 'נדחה' {
  if (status === 'מאושר' || status === 'approved') return 'מאושר';
  if (status === 'ממתין' || status === 'pending') return 'ממתין';
  return 'נדחה';
}

function sanitizeSiteInput(
  input: Omit<StudentSiteItem, 'id' | 'isDemo'>,
  options: {
    forcedStatus?: SiteStatus;
    forceUnfeatured?: boolean;
    requireGoogleSites?: boolean;
  } = {}
): {
  title: string;
  creators: string[];
  creatorNote: string;
  grade: string;
  category: string;
  tags: SiteTag[];
  isFeatured: boolean;
  description: string;
  gameUrl: string;
  imageUrl: string;
  status: SiteStatus;
} {
  const {
    forcedStatus,
    forceUnfeatured = false,
    requireGoogleSites = false,
  } = options;

  const title = (input.title || '').trim().slice(0, 120);
  if (!title) {
    throw new Error('יש למלא שם אתר תקין.');
  }

  const linkCheck = inspectGoogleSiteUrl(input.siteUrl, requireGoogleSites);
  if (!linkCheck.isValid) {
    throw new Error(linkCheck.errorMessage || 'יש להזין קישור תקין לאתר.');
  }
  const normalizedSiteUrl = linkCheck.normalizedUrl.slice(0, 500);

  const creators = (Array.isArray(input.creators) ? input.creators : [])
    .map((c) => sanitizeStudentDisplayName(c))
    .filter(Boolean)
    .slice(0, 10);
  if (creators.length === 0) {
    creators.push('תלמידי חנה סנש');
  }

  const rawImage = (input.imageUrl || '').trim();
  const normalizedImageUrl = rawImage ? normalizeHttpUrl(rawImage).slice(0, 500) : '';

  const creatorNote = (
    input.creatorNote?.trim() ||
    `האתר "${title}" נבנה ב-Google Sites במסגרת שיעורי המחשבים בבית הספר חנה סנש.`
  ).slice(0, 1000);

  const grade = (input.grade || "ג'-ד'").trim().slice(0, 30) || "ג'-ד'";
  const tags = normalizeTags(input.tags, input.category);
  const category = (tags[0] || 'כרזה ומידע').slice(0, 30);
  const isFeatured = forceUnfeatured ? false : Boolean(input.isFeatured);

  const description = (
    input.description?.trim() || 'אתר Google Sites שנוצר על ידי תלמידי בית הספר חנה סנש.'
  ).slice(0, 1500);

  const status = forcedStatus ?? normalizeStatus(input.status);

  return {
    title,
    creators,
    creatorNote,
    grade,
    category,
    tags,
    isFeatured,
    description,
    gameUrl: normalizedSiteUrl,
    imageUrl: normalizedImageUrl,
    status,
  };
}

const LEGACY_ALLOWED_GAME_TAGS = new Set<SiteTag>([
  'משחקים',
  'חדר בריחה',
  'חידון וטריוויה',
  'סיפור ויצירה',
  'מצגת נושא',
  'כרזה ומידע',
  'מיני-מוזיאון',
  'חקר ומדע',
  'חברה וקהילה',
  'מועצת תלמידים',
  'מחשבים ורשת',
]);

const NEW_TAG_TO_LEGACY_FALLBACK: Partial<Record<SiteTag, SiteTag>> = {
  'מדעים': 'חקר ומדע',
  'שפה': 'חברה וקהילה',
  'אנגלית': 'חברה וקהילה',
  'מפתח הלב': 'חברה וקהילה',
  'מתמטיקה ד׳–ו׳': 'משחקים',
  'חינוך פיננסי': 'חברה וקהילה',
};

function hasNonLegacyGameTags(tags: SiteTag[]): boolean {
  return tags.some((tag) => !LEGACY_ALLOWED_GAME_TAGS.has(tag));
}

function mapGameTagsForLegacyRules(tags: SiteTag[]): SiteTag[] {
  const mapped: SiteTag[] = [];
  for (const tag of tags) {
    const resolved = LEGACY_ALLOWED_GAME_TAGS.has(tag)
      ? tag
      : NEW_TAG_TO_LEGACY_FALLBACK[tag] || 'משחקים';
    if (!mapped.includes(resolved)) {
      mapped.push(resolved);
    }
  }
  return mapped.length > 0 ? mapped : ['משחקים'];
}

function withLegacyGameTags<T extends { category: string; tags: SiteTag[] }>(payload: T): T {
  const legacyTags = mapGameTagsForLegacyRules(payload.tags);
  return {
    ...payload,
    category: legacyTags[0],
    tags: legacyTags,
  };
}

function docToSiteItem(id: string, data: Record<string, unknown>): StudentSiteItem & { _sortMs: number } {
  const title = typeof data.title === 'string' ? data.title : 'ללא שם';
  const rawImageUrl = typeof data.imageUrl === 'string' ? data.imageUrl : '';
  const createdIso = timestampToIso(data.createdAt);
  const rawCategory = typeof data.category === 'string' ? data.category : '';
  const tags = normalizeTags(data.tags, rawCategory);
  const isFeatured = parseFeaturedFlag(data.isFeatured);

  return {
    id,
    title,
    creators: Array.isArray(data.creators)
      ? data.creators.filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
      : ['תלמידי בית הספר חנה סנש'],
    creatorNote: typeof data.creatorNote === 'string' ? data.creatorNote : '',
    grade: typeof data.grade === 'string' ? data.grade : "ג'-ד'",
    category: tags[0],
    tags,
    isFeatured,
    description: typeof data.description === 'string' ? data.description : '',
    siteUrl: typeof data.gameUrl === 'string' ? data.gameUrl : '',
    imageUrl: resolveDisplayImage(id, title, rawImageUrl),
    status: typeof data.status === 'string' ? data.status : 'ממתין',
    teacherNote: typeof data.teacherNote === 'string' ? data.teacherNote : undefined,
    createdAt: createdIso,
    ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : undefined,
    sourcePromptId: typeof data.sourcePromptId === 'string' ? data.sourcePromptId : undefined,
    isDemo: id.startsWith('demo-'),
    _sortMs: Date.parse(createdIso) || 0,
  };
}

/**
 * האזנה בזמן אמת לקטלוג אתרי התלמידים המאושרים (זמין לכל צופה מחוץ לארגון ובתוכו ללא צורך בהתחברות)
 */
export function subscribeApprovedSites(
  onData: (sites: StudentSiteItem[]) => void,
  onError?: (err: unknown) => void
): () => void {
  if (!db) {
    onData([]);
    return () => {};
  }
  const sitesQuery = query(collection(db, 'games'), where('status', '==', 'מאושר'));

  return onSnapshot(
    sitesQuery,
    (snapshot) => {
      const parsed = snapshot.docs
        .map((d) => docToSiteItem(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b._sortMs - a._sortMs)
        .map(({ _sortMs: _ignored, ...item }) => item);
      onData(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'games');
      } catch (wrapped) {
        onError?.(wrapped);
      }
    }
  );
}

/**
 * האזנה בזמן אמת לאתרים שהוגשו או שנוצרו עבור התלמיד המחובר (כולל ממתינים, מאושרים ונדחים)
 */
export function subscribeUserOwnedSites(
  ownerUid: string,
  onData: (sites: StudentSiteItem[]) => void,
  onError?: (err: unknown) => void
): () => void {
  if (!db || !ownerUid) {
    onData([]);
    return () => {};
  }

  const ownedQuery = query(collection(db, 'games'), where('ownerUid', '==', ownerUid));
  return onSnapshot(
    ownedQuery,
    (snapshot) => {
      const parsed = snapshot.docs
        .map((d) => docToSiteItem(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b._sortMs - a._sortMs)
        .map(({ _sortMs: _ignored, ...item }) => item);
      onData(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'games');
      } catch (wrapped) {
        onError?.(wrapped);
      }
    }
  );
}

/**
 * האזנה בזמן אמת למשובי המבקרים המבוקרים
 */
export function subscribeFeedbacks(
  onData: (bySite: Record<string, SiteFeedback[]>) => void,
  onError?: (err: unknown) => void
): () => void {
  if (!db) {
    onData({});
    return () => {};
  }
  const feedbacksQuery = query(
    collection(db, 'feedbacks'),
    where('rating', '>=', 1),
    where('rating', '<=', 5)
  );

  return onSnapshot(
    feedbacksQuery,
    (snapshot) => {
      const grouped: Record<string, Array<SiteFeedback & { _sortMs: number }>> = {};
      for (const docSnap of snapshot.docs) {
        const data = docSnap.data() as Record<string, unknown>;
        const siteId = typeof data.gameId === 'string' ? data.gameId : '';
        if (!siteId) continue;

        const createdAt = timestampToIso(data.createdAt);
        const item: SiteFeedback & { _sortMs: number } = {
          id: docSnap.id,
          siteId,
          playerName: typeof data.playerName === 'string' ? data.playerName : 'אורח',
          playerGrade:
            typeof data.playerGrade === 'string' && data.playerGrade ? data.playerGrade : undefined,
          rating: typeof data.rating === 'number' ? data.rating : 5,
          comment: typeof data.comment === 'string' ? data.comment : '',
          createdAt,
          _sortMs: Date.parse(createdAt) || 0,
        };

        if (!grouped[siteId]) grouped[siteId] = [];
        grouped[siteId].push(item);
      }

      const sorted: Record<string, SiteFeedback[]> = {};
      for (const [siteId, items] of Object.entries(grouped)) {
        sorted[siteId] = items
          .sort((a, b) => b._sortMs - a._sortMs)
          .map(({ _sortMs: _ignored, ...rest }) => rest);
      }
      onData(sorted);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'feedbacks');
      } catch (wrapped) {
        onError?.(wrapped);
      }
    }
  );
}

/**
 * הגשת אתר Google Sites חדש על ידי תלמיד (נשמר עם סטטוס "ממתין" וללא סימון כנבחר)
 */
export async function submitStudentSite(
  input: Partial<Omit<StudentSiteItem, 'id' | 'rowNumber' | 'isDemo' | 'isFeatured' | 'createdAt'>> & {
    title: string;
  }
): Promise<string> {
  const docId = generateSafeDocId('site');
  const rawSiteUrl = (input.siteUrl || '').trim();
  const resolvedInputUrl = rawSiteUrl || 'https://sites.google.com/edu-haifa.org.il/pending-review';
  const sanitized = sanitizeSiteInput(
    {
      title: input.title,
      creators: input.creators || ['תלמיד'],
      creatorNote: input.creatorNote || '',
      grade: input.grade || "ג'-ד'",
      category: input.category || 'משחקים',
      tags: input.tags || ['משחקים'],
      isFeatured: false,
      description: input.description || '',
      siteUrl: resolvedInputUrl,
      imageUrl: input.imageUrl || '',
      status: 'ממתין',
    },
    { forcedStatus: 'ממתין', forceUnfeatured: true, requireGoogleSites: false }
  );
  const path = `games/${docId}`;
  const currentUser = auth?.currentUser;
  const ownerUid =
    (input.ownerUid || (currentUser?.emailVerified ? currentUser.uid : '') || '')
      .trim()
      .slice(0, 128);
  const sourcePromptId = (input.sourcePromptId || '').trim().slice(0, 128);

  const basePayload: Record<string, unknown> = {
    ...sanitized,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const extendedPayload: Record<string, unknown> = { ...basePayload };
  if (ownerUid) {
    extendedPayload.ownerUid = ownerUid;
  }
  if (sourcePromptId && VALID_ID_REGEX.test(sourcePromptId)) {
    extendedPayload.sourcePromptId = sourcePromptId;
  }

  const candidates: Record<string, unknown>[] = [extendedPayload];
  const hasNewTags = hasNonLegacyGameTags(sanitized.tags);
  if (hasNewTags) {
    candidates.push(
      withLegacyGameTags({
        ...extendedPayload,
        category: sanitized.category,
        tags: sanitized.tags,
      })
    );
  }
  if (ownerUid || (sourcePromptId && VALID_ID_REGEX.test(sourcePromptId))) {
    candidates.push(basePayload);
    if (hasNewTags) {
      candidates.push(
        withLegacyGameTags({
          ...basePayload,
          category: sanitized.category,
          tags: sanitized.tags,
        })
      );
    }
  }

  let lastError: unknown = null;
  for (const payload of candidates) {
    try {
      await setDoc(doc(requireDb(), 'games', docId), payload);
      return docId;
    } catch (error) {
      lastError = error;
      if (!isPermissionDeniedError(error)) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    }
  }
  handleFirestoreError(lastError, OperationType.CREATE, path);
}

/**
 * שמירת משוב מבוקר של צופה על אתר קיים ב-Firestore
 */
export async function addFeedbackToFirestore(
  input: Omit<SiteFeedback, 'id' | 'createdAt'>
): Promise<string> {
  const siteId = (input.siteId || '').trim();
  if (!siteId || !VALID_ID_REGEX.test(siteId)) {
    throw new Error('מזהה אתר לא תקין.');
  }

  const playerName = sanitizeStudentDisplayName(input.playerName || '').slice(0, 35);
  if (!playerName) {
    throw new Error('אנא כתבו שם פרטי (ללא שם משפחה).');
  }

  const comment = (input.comment || '').trim().slice(0, 350);
  if (comment.length < 3) {
    throw new Error('אנא כתבו משוב של לפחות 3 תווים.');
  }

  const rating = Math.min(5, Math.max(1, Math.round(Number(input.rating) || 5)));
  const playerGrade = (input.playerGrade || '').trim().slice(0, 15);

  const feedbackId = generateSafeDocId('fb');
  const path = `feedbacks/${feedbackId}`;

  const payload: Record<string, unknown> = {
    gameId: siteId,
    playerName,
    rating,
    comment,
    createdAt: serverTimestamp(),
  };
  if (playerGrade) {
    payload.playerGrade = playerGrade;
  }

  try {
    await setDoc(doc(requireDb(), 'feedbacks', feedbackId), payload);
    return feedbackId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * עדכון משוב קיים על ידי מנהל / עורך מורשה ב-Firestore
 */
export async function updateFeedbackInFirestore(
  feedbackId: string,
  input: {
    playerName: string;
    playerGrade?: string;
    rating: number;
    comment: string;
  }
): Promise<void> {
  if (!VALID_ID_REGEX.test(feedbackId)) {
    throw new Error('מזהה משוב לא תקין לעדכון.');
  }

  const playerName = sanitizeStudentDisplayName(input.playerName || '').slice(0, 35);
  if (!playerName) {
    throw new Error('אנא כתבו שם פרטי תקין למשוב (ללא שם משפחה וללא @).');
  }

  const comment = (input.comment || '').trim().slice(0, 350);
  if (comment.length < 3) {
    throw new Error('תוכן המשוב חייב להכיל לפחות 3 תווים.');
  }

  const rating = Math.min(5, Math.max(1, Math.round(Number(input.rating) || 5)));
  const playerGrade = (input.playerGrade || '').trim().slice(0, 15);

  const path = `feedbacks/${feedbackId}`;
  try {
    await updateDoc(doc(requireDb(), 'feedbacks', feedbackId), {
      playerName,
      playerGrade,
      rating,
      comment,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * מחיקת משוב קיים על ידי מנהל / עורך מורשה ב-Firestore
 */
export async function deleteFeedbackFromFirestore(feedbackId: string): Promise<void> {
  if (!VALID_ID_REGEX.test(feedbackId)) {
    throw new Error('מזהה משוב לא תקין למחיקה.');
  }
  const path = `feedbacks/${feedbackId}`;
  try {
    await deleteDoc(doc(requireDb(), 'feedbacks', feedbackId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function checkEditorAuthorization(email?: string | null): Promise<boolean> {
  const normalized = (email || '').trim().toLowerCase();
  if (!normalized) return false;
  if (isSuperAdminEmail(normalized)) return true;

  const path = `editors/${normalized}`;
  try {
    const snap = await getDoc(doc(requireDb(), 'editors', normalized));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * אתחול ראשוני אוטומטי כשסופר אדמין מתחבר לראשונה:
 * מוודא שרשומת הסופר אדמין קיימת ב-/editors וזורע את אתרי הפתיחה לדוגמה אם האוסף ריק.
 */
export async function ensureSuperAdminBootstrapped(currentEmail?: string | null): Promise<{
  seededSitesCount: number;
}> {
  if (!isSuperAdminEmail(currentEmail)) {
    return { seededSitesCount: 0 };
  }

  const adminEmail = SUPER_ADMIN_EMAIL.toLowerCase();
  const editorPath = `editors/${adminEmail}`;
  try {
    const adminSnap = await getDoc(doc(requireDb(), 'editors', adminEmail));
    if (!adminSnap.exists()) {
      await setDoc(doc(requireDb(), 'editors', adminEmail), {
        email: adminEmail,
        role: 'super_admin',
        addedBy: 'system',
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, editorPath);
  }

  let seededSitesCount = 0;
  try {
    const existingSites = await getDocs(collection(requireDb(), 'games'));
    if (existingSites.empty) {
      for (const demo of DEMO_SITES) {
        const sanitized = sanitizeSiteInput(
          {
            title: demo.title,
            creators: demo.creators,
            creatorNote: demo.creatorNote,
            grade: demo.grade,
            category: demo.category,
            tags: demo.tags,
            isFeatured: demo.isFeatured,
            description: demo.description,
            siteUrl: demo.siteUrl,
            imageUrl: '',
            status: 'מאושר',
          },
          { forcedStatus: 'מאושר', requireGoogleSites: false }
        );
        await setDoc(doc(requireDb(), 'games', demo.id), {
          ...sanitized,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        seededSitesCount++;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'games');
  }

  return { seededSitesCount };
}

export function subscribeAllSitesForAdmin(
  onData: (sites: StudentSiteItem[], hasPendingWrites: boolean) => void,
  onError?: (err: unknown) => void
): () => void {
  if (!db) {
    onData([], false);
    return () => {};
  }

  return onSnapshot(
    collection(db, 'games'),
    (snapshot) => {
      const parsed = snapshot.docs
        .map((d) => docToSiteItem(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b._sortMs - a._sortMs)
        .map(({ _sortMs: _ignored, ...item }) => item);
      onData(parsed, snapshot.metadata.hasPendingWrites);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'games');
      } catch (wrapped) {
        onError?.(wrapped);
      }
    }
  );
}

export async function fetchAllSitesForAdmin(): Promise<StudentSiteItem[]> {
  try {
    const snap = await getDocs(collection(requireDb(), 'games'));
    return snap.docs
      .map((d) => docToSiteItem(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b._sortMs - a._sortMs)
      .map(({ _sortMs: _ignored, ...item }) => item);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'games');
  }
}

export async function createSiteInFirestore(
  input: Omit<StudentSiteItem, 'id' | 'isDemo'>,
  customId?: string
): Promise<string> {
  const docId =
    customId && VALID_ID_REGEX.test(customId) && customId.length <= 128
      ? customId
      : generateSafeDocId('site');
  const sanitized = sanitizeSiteInput(input);
  const path = `games/${docId}`;
  const ownerUid = (input.ownerUid || '').trim().slice(0, 128);
  const sourcePromptId = (input.sourcePromptId || '').trim().slice(0, 128);

  const basePayload: Record<string, unknown> = {
    ...sanitized,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const extendedPayload: Record<string, unknown> = { ...basePayload };
  if (ownerUid) {
    extendedPayload.ownerUid = ownerUid;
  }
  if (sourcePromptId && VALID_ID_REGEX.test(sourcePromptId)) {
    extendedPayload.sourcePromptId = sourcePromptId;
  }

  const candidates: Record<string, unknown>[] = [extendedPayload];
  const hasNewTags = hasNonLegacyGameTags(sanitized.tags);
  if (hasNewTags) {
    candidates.push(
      withLegacyGameTags({
        ...extendedPayload,
        category: sanitized.category,
        tags: sanitized.tags,
      })
    );
  }
  if (ownerUid || (sourcePromptId && VALID_ID_REGEX.test(sourcePromptId))) {
    candidates.push(basePayload);
    if (hasNewTags) {
      candidates.push(
        withLegacyGameTags({
          ...basePayload,
          category: sanitized.category,
          tags: sanitized.tags,
        })
      );
    }
  }

  let lastError: unknown = null;
  for (const payload of candidates) {
    try {
      await setDoc(doc(requireDb(), 'games', docId), payload);
      return docId;
    } catch (error) {
      lastError = error;
      if (!isPermissionDeniedError(error)) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    }
  }
  handleFirestoreError(lastError, OperationType.CREATE, path);
}

export async function updateSiteInFirestore(
  siteId: string,
  input: Partial<Omit<StudentSiteItem, 'id' | 'isDemo'>>
): Promise<void> {
  if (!VALID_ID_REGEX.test(siteId)) {
    throw new Error('מזהה אתר לא תקין לעדכון.');
  }
  const path = `games/${siteId}`;
  const isFullUpdate = Boolean(input.title?.trim() && input.siteUrl?.trim());

  if (isFullUpdate) {
    const sanitized = sanitizeSiteInput(input as Omit<StudentSiteItem, 'id' | 'isDemo'>);
    const fullPayload: Record<string, unknown> = {
      ...sanitized,
      updatedAt: serverTimestamp(),
    };
    if (input.teacherNote !== undefined) {
      fullPayload.teacherNote = String(input.teacherNote || '').trim().slice(0, 1000);
    }

    try {
      await updateDoc(doc(requireDb(), 'games', siteId), fullPayload);
      return;
    } catch (error) {
      if (isPermissionDeniedError(error)) {
        const legacyFull = {
          ...(hasNonLegacyGameTags(sanitized.tags) ? withLegacyGameTags(sanitized) : sanitized),
          status: toLegacyFirestoreStatus(sanitized.status),
          updatedAt: serverTimestamp(),
        };
        try {
          await updateDoc(doc(requireDb(), 'games', siteId), legacyFull);
          return;
        } catch (fallbackError) {
          handleFirestoreError(fallbackError, OperationType.UPDATE, path);
        }
      }
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  // עדכון חלקי (כגון אישור, החזרה לתיקון עם הערת מורה, השהיה לטיוטה או עדכון קישור)
  const partialPayload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (input.title !== undefined && input.title.trim()) {
    partialPayload.title = input.title.trim().slice(0, 120);
  }
  if (input.siteUrl !== undefined && input.siteUrl.trim()) {
    const linkCheck = inspectGoogleSiteUrl(input.siteUrl, false);
    if (!linkCheck.isValid) {
      throw new Error(linkCheck.errorMessage || 'יש להזין קישור תקין לאתר.');
    }
    partialPayload.gameUrl = linkCheck.normalizedUrl.slice(0, 500);
  }
  if (input.description !== undefined) {
    partialPayload.description = input.description.trim().slice(0, 1500);
  }
  if (input.grade !== undefined && input.grade.trim()) {
    partialPayload.grade = input.grade.trim().slice(0, 30);
  }
  if (input.isFeatured !== undefined) {
    partialPayload.isFeatured = Boolean(input.isFeatured);
  }
  if (input.status !== undefined) {
    partialPayload.status = normalizeStatus(input.status);
  }
  if (input.teacherNote !== undefined) {
    partialPayload.teacherNote = String(input.teacherNote || '').trim().slice(0, 1000);
  }

  try {
    await updateDoc(doc(requireDb(), 'games', siteId), partialPayload);
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      const legacyPartial: Record<string, unknown> = {
        ...partialPayload,
      };
      if (typeof partialPayload.status === 'string') {
        legacyPartial.status = toLegacyFirestoreStatus(partialPayload.status as SiteStatus);
      }
      delete legacyPartial.teacherNote;
      try {
        await updateDoc(doc(requireDb(), 'games', siteId), legacyPartial);
        return;
      } catch (fallbackError) {
        handleFirestoreError(fallbackError, OperationType.UPDATE, path);
      }
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSiteInFirestore(siteId: string): Promise<void> {
  if (!VALID_ID_REGEX.test(siteId)) {
    throw new Error('מזהה אתר לא תקין למחיקה.');
  }
  const path = `games/${siteId}`;
  try {
    await deleteDoc(doc(requireDb(), 'games', siteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertImportedSitesToFirestore(
  incomingSites: StudentSiteItem[]
): Promise<{ added: number; updated: number; skipped: number }> {
  const existing = await fetchAllSitesForAdmin();
  const byKey = new Map<string, StudentSiteItem>();
  for (const item of existing) {
    const key = `${item.title.trim().toLowerCase()}||${item.siteUrl.trim().toLowerCase()}`;
    byKey.set(key, item);
  }

  let added = 0;
  let updated = 0;
  let skipped = 0;

  for (const rawSite of incomingSites) {
    try {
      const sanitized = sanitizeSiteInput({
        ...rawSite,
        imageUrl: rawSite.imageUrl && /^https?:\/\//i.test(rawSite.imageUrl) ? rawSite.imageUrl : '',
      });
      const key = `${sanitized.title.toLowerCase()}||${sanitized.gameUrl.toLowerCase()}`;
      const match = byKey.get(key);

      if (match) {
        try {
          await updateDoc(doc(requireDb(), 'games', match.id), {
            ...sanitized,
            updatedAt: serverTimestamp(),
          });
        } catch (writeErr) {
          if (hasNonLegacyGameTags(sanitized.tags) && isPermissionDeniedError(writeErr)) {
            await updateDoc(doc(requireDb(), 'games', match.id), {
              ...withLegacyGameTags(sanitized),
              updatedAt: serverTimestamp(),
            });
          } else {
            throw writeErr;
          }
        }
        updated++;
      } else {
        const newId = generateSafeDocId('site');
        let persistedSanitized = sanitized;
        try {
          await setDoc(doc(requireDb(), 'games', newId), {
            ...sanitized,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (writeErr) {
          if (hasNonLegacyGameTags(sanitized.tags) && isPermissionDeniedError(writeErr)) {
            persistedSanitized = withLegacyGameTags(sanitized);
            await setDoc(doc(requireDb(), 'games', newId), {
              ...persistedSanitized,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            throw writeErr;
          }
        }
        byKey.set(key, {
          id: newId,
          title: persistedSanitized.title,
          creators: persistedSanitized.creators,
          creatorNote: persistedSanitized.creatorNote,
          grade: persistedSanitized.grade,
          category: persistedSanitized.category,
          tags: persistedSanitized.tags,
          isFeatured: persistedSanitized.isFeatured,
          description: persistedSanitized.description,
          siteUrl: persistedSanitized.gameUrl,
          imageUrl: persistedSanitized.imageUrl,
          status: persistedSanitized.status,
        });
        added++;
      }
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('{')) {
        throw err;
      }
      skipped++;
    }
  }

  return { added, updated, skipped };
}

export async function fetchEditorsForAdmin(): Promise<AuthorizedEditor[]> {
  try {
    const snap = await getDocs(collection(requireDb(), 'editors'));
    const list: AuthorizedEditor[] = snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const email = (typeof data.email === 'string' ? data.email : d.id).toLowerCase();
      return {
        email,
        role: isSuperAdminEmail(email)
          ? 'super_admin'
          : data.role === 'super_admin'
            ? 'super_admin'
            : 'editor',
        addedBy: typeof data.addedBy === 'string' ? data.addedBy : SUPER_ADMIN_EMAIL,
        addedAt: timestampToIso(data.createdAt),
      };
    });

    if (!list.some((e) => isSuperAdminEmail(e.email))) {
      list.unshift({
        email: SUPER_ADMIN_EMAIL.toLowerCase(),
        role: 'super_admin',
        addedBy: 'system',
        addedAt: new Date().toISOString(),
      });
    }

    return list.sort((a, b) =>
      a.role === 'super_admin' ? -1 : b.role === 'super_admin' ? 1 : a.email.localeCompare(b.email)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'editors');
  }
}

export async function addEditorToFirestore(
  editorEmail: string,
  addedByEmail: string
): Promise<void> {
  const normalized = editorEmail.trim().toLowerCase().slice(0, 120);
  const path = `editors/${normalized}`;
  try {
    await setDoc(doc(requireDb(), 'editors', normalized), {
      email: normalized,
      role: isSuperAdminEmail(normalized) ? 'super_admin' : 'editor',
      addedBy: (addedByEmail || SUPER_ADMIN_EMAIL).trim().toLowerCase().slice(0, 120),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeEditorFromFirestore(editorEmail: string): Promise<void> {
  const normalized = editorEmail.trim().toLowerCase();
  if (isSuperAdminEmail(normalized)) {
    throw new Error('לא ניתן להסיר את משתמש הסופר אדמין.');
  }
  const path = `editors/${normalized}`;
  try {
    await deleteDoc(doc(requireDb(), 'editors', normalized));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// =====================================================================
// ספריית הפרומפטים של התלמידים (/game_prompts)
// =====================================================================

const VALID_CREATION_TYPES: MagicCreationType[] = [
  'game',
  'presentation',
  'story',
  'quiz',
  'poster',
  'escape-room',
  'museum',
  'science',
  'hebrew',
  'english',
  'mafteach-halev',
  'math-upper',
  'financial-edu',
];

function normalizeCreationType(raw?: unknown): MagicCreationType {
  if (typeof raw === 'string' && VALID_CREATION_TYPES.includes(raw as MagicCreationType)) {
    return raw as MagicCreationType;
  }
  return 'game';
}

function normalizePresentationFocus(raw?: unknown): PresentationFocus | undefined {
  if (raw === 'hobby' || raw === 'research') return raw;
  return undefined;
}

function normalizeFinancialGrade(raw?: unknown): FinancialGradeLevel | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw.trim().replace(/׳/g, "'");
  if (cleaned === "ג'" || cleaned === "ד'" || cleaned === "ה'" || cleaned === "ו'") {
    return cleaned;
  }
  return undefined;
}

function sanitizeWizardStateForFirestore(
  raw?: Partial<GamePromptWizardState>
): GamePromptWizardState | undefined {
  if (!raw || typeof raw !== 'object') return undefined;

  const stepNum = Number(raw.currentStep);
  const currentStep =
    Number.isFinite(stepNum) && stepNum >= 1 && stepNum <= 7 ? Math.round(stepNum) : 1;

  const creationType = normalizeCreationType(raw.creationType);
  const presentationFocus =
    normalizePresentationFocus(raw.presentationFocus) ||
    (creationType === 'presentation' ? 'research' : undefined);
  const financialGrade =
    normalizeFinancialGrade(raw.financialGrade) ||
    (creationType === 'financial-edu' ? "ג'" : undefined);

  const simulatorTab =
    raw.simulatorTab === 'tutorial' || raw.simulatorTab === 'pause' ? raw.simulatorTab : 'menu';
  const isRealWorldBased = raw.isRealWorldBased === 'yes' ? 'yes' : 'no';
  const dimension = raw.dimension === '3D' ? '3D' : '2D';
  const cameraView =
    raw.cameraView === 'מבט מלמעלה' || raw.cameraView === 'דרך עיני השחקן'
      ? raw.cameraView
      : 'מבט מהצד';
  const artStyle =
    raw.artStyle === 'פיקסל-ארט (רטרו)' ||
    raw.artStyle === 'חלל וניאון זוהר' ||
    raw.artStyle === 'עולם הטבע'
      ? raw.artStyle
      : 'מצויר וצבעוני';

  const sanitized: GamePromptWizardState = {
    creationType,
    currentStep,
    simulatorTab,
    gameName: String(raw.gameName || '').slice(0, 140),
    gameSummary: String(raw.gameSummary || '').slice(0, 1000),
    isRealWorldBased,
    realWorldGame: String(raw.realWorldGame || '').slice(0, 200),
    digitalTwist: String(raw.digitalTwist || '').slice(0, 400),
    dimension,
    cameraView,
    winCondition: String(raw.winCondition || '').slice(0, 400),
    conflictObstacle: String(raw.conflictObstacle || '').slice(0, 400),
    loseCondition: String(raw.loseCondition || '').slice(0, 400),
    easyLevel: String(raw.easyLevel || '').slice(0, 300),
    mediumLevel: String(raw.mediumLevel || '').slice(0, 300),
    hardLevel: String(raw.hardLevel || '').slice(0, 300),
    artStyle,
    characterAndBg: String(raw.characterAndBg || '').slice(0, 800),
    controls: String(raw.controls || '').slice(0, 300),
    tutorialText: String(raw.tutorialText || '').slice(0, 800),
  };

  if (presentationFocus) {
    sanitized.presentationFocus = presentationFocus;
  }
  if (financialGrade) {
    sanitized.financialGrade = financialGrade;
  }

  return sanitized;
}

export interface SaveGamePromptInput {
  creationType?: MagicCreationType;
  promptName: string;
  gameName: string;
  creatorFirstName: string;
  className: string;
  promptText: string;
  productionStatus: PromptProductionStatus;
  createdSiteUrl: string;
  isManualEdited?: boolean;
  wizardState?: GamePromptWizardState;
}

function sanitizeGamePromptPayload(input: SaveGamePromptInput): {
  creationType: MagicCreationType;
  creatorFirstName: string;
  className: string;
  promptName: string;
  gameName: string;
  promptText: string;
  productionStatus: PromptProductionStatus;
  createdSiteUrl: string;
  isManualEdited: boolean;
  wizardState?: GamePromptWizardState;
} {
  const promptText = (input.promptText || '').trim().slice(0, 12000);
  if (!promptText) {
    throw new Error('תוכן הפרומפט אינו יכול להיות ריק.');
  }

  const wizardState = sanitizeWizardStateForFirestore(input.wizardState);
  const creationType = normalizeCreationType(input.creationType ?? wizardState?.creationType);

  const promptName = (input.promptName || input.gameName || 'פרומפט יצירה')
    .trim()
    .slice(0, 140);
  const gameName = (input.gameName || promptName || 'יצירה חדשה').trim().slice(0, 120);
  const creatorFirstName =
    sanitizeStudentDisplayName(input.creatorFirstName || '').slice(0, 35) || 'תלמיד';
  const className = (input.className || 'כללי').trim().slice(0, 20) || 'כללי';
  const productionStatus: PromptProductionStatus =
    input.productionStatus === 'הופק' ||
    input.productionStatus === 'published' ||
    input.productionStatus === 'draft'
      ? input.productionStatus
      : 'ממתין';

  const rawSiteUrl = (input.createdSiteUrl || '').trim();
  let createdSiteUrl = '';
  if (rawSiteUrl) {
    const normalized = normalizeHttpUrl(rawSiteUrl).slice(0, 500);
    if (!normalized) {
      throw new Error('הקישור לאתר שנוצר אינו תקין. ודאו שהוא מתחילה ב-https://.');
    }
    createdSiteUrl = normalized;
  }

  return {
    creationType,
    creatorFirstName,
    className,
    promptName: promptName || 'פרומפט יצירה',
    gameName: gameName || 'יצירה חדשה',
    promptText,
    productionStatus,
    createdSiteUrl,
    isManualEdited: Boolean(input.isManualEdited),
    wizardState,
  };
}

function docToGamePromptItem(
  id: string,
  data: Record<string, unknown>
): SavedGamePromptItem & { _sortMs: number } {
  const createdAt = timestampToIso(data.createdAt);
  const updatedAt = timestampToIso(data.updatedAt || data.createdAt);
  const status: PromptProductionStatus =
    data.productionStatus === 'הופק' ||
    data.productionStatus === 'published' ||
    data.productionStatus === 'draft'
      ? data.productionStatus
      : 'ממתין';
  const promptText = typeof data.promptText === 'string' ? data.promptText : '';
  const inferred = detectCreationTypeFromText(promptText);
  const rawWizard =
    data.wizardState && typeof data.wizardState === 'object'
      ? sanitizeWizardStateForFirestore(data.wizardState as Partial<GamePromptWizardState>)
      : undefined;
  const hasExplicitType =
    typeof data.creationType === 'string' &&
    VALID_CREATION_TYPES.includes(data.creationType as MagicCreationType);
  const hasWizardType = Boolean(
    data.wizardState &&
      typeof data.wizardState === 'object' &&
      typeof (data.wizardState as Record<string, unknown>).creationType === 'string'
  );
  const creationType = hasExplicitType
    ? normalizeCreationType(data.creationType)
    : hasWizardType
      ? normalizeCreationType(rawWizard?.creationType)
      : inferred.creationType;
  const wizardState = rawWizard
    ? {
        ...rawWizard,
        creationType,
        ...(creationType === 'presentation' && !rawWizard.presentationFocus && inferred.presentationFocus
          ? { presentationFocus: inferred.presentationFocus }
          : {}),
        ...(creationType === 'financial-edu' && !rawWizard.financialGrade && inferred.financialGrade
          ? { financialGrade: inferred.financialGrade }
          : {}),
      }
    : undefined;

  return {
    id,
    ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : undefined,
    ownerEmail: typeof data.ownerEmail === 'string' ? data.ownerEmail : undefined,
    creationType,
    promptName: typeof data.promptName === 'string' ? data.promptName : 'פרומפט ללא שם',
    gameName: typeof data.gameName === 'string' ? data.gameName : 'יצירה חדשה',
    creatorFirstName:
      typeof data.creatorFirstName === 'string' ? data.creatorFirstName : 'תלמיד',
    className: typeof data.className === 'string' ? data.className : 'כללי',
    promptText,
    productionStatus: status,
    createdSiteUrl: typeof data.createdSiteUrl === 'string' ? data.createdSiteUrl : '',
    isManualEdited: Boolean(data.isManualEdited),
    wizardState,
    createdAt,
    updatedAt,
    storageScope: 'cloud',
    _sortMs: Date.parse(updatedAt) || Date.parse(createdAt) || 0,
  };
}

export function subscribeUserPrompts(
  ownerUid: string,
  onData: (items: SavedGamePromptItem[]) => void,
  onError?: (err: unknown) => void
): () => void {
  if (!db || !ownerUid) {
    onData([]);
    return () => {};
  }

  const q = query(collection(db, 'game_prompts'), where('ownerUid', '==', ownerUid));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => docToGamePromptItem(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b._sortMs - a._sortMs)
        .map(({ _sortMs: _ignored, ...item }) => item);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'game_prompts');
      } catch (wrapped) {
        onError?.(wrapped);
      }
    }
  );
}

export function subscribeAllPromptsForAdmin(
  onData: (items: SavedGamePromptItem[], hasPendingWrites: boolean) => void,
  onError?: (err: unknown) => void
): () => void {
  if (!db) {
    onData([], false);
    return () => {};
  }

  return onSnapshot(
    collection(db, 'game_prompts'),
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => docToGamePromptItem(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b._sortMs - a._sortMs)
        .map(({ _sortMs: _ignored, ...item }) => item);
      onData(items, snapshot.metadata.hasPendingWrites);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'game_prompts');
      } catch (wrapped) {
        onError?.(wrapped);
      }
    }
  );
}

export async function fetchAllPromptsForAdmin(): Promise<SavedGamePromptItem[]> {
  try {
    const snap = await getDocs(collection(requireDb(), 'game_prompts'));
    return snap.docs
      .map((d) => docToGamePromptItem(d.id, d.data() as Record<string, unknown>))
      .sort((a, b) => b._sortMs - a._sortMs)
      .map(({ _sortMs: _ignored, ...item }) => item);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'game_prompts');
  }
}

function stripCreationMetaForLegacyRules(
  wizardState?: GamePromptWizardState
): Record<string, unknown> | undefined {
  if (!wizardState) return undefined;
  const {
    creationType: _ignoredType,
    presentationFocus: _ignoredFocus,
    financialGrade: _ignoredFinancialGrade,
    ...legacyFields
  } = wizardState;
  return legacyFields;
}

export async function createGamePromptInFirestore(
  ownerUid: string,
  ownerEmail: string,
  input: SaveGamePromptInput
): Promise<string> {
  const cleanUid = (ownerUid || '').trim().slice(0, 128);
  const cleanEmail = (ownerEmail || '').trim().toLowerCase().slice(0, 120);
  if (!cleanUid || !cleanEmail) {
    throw new Error('נדרשת התחברות עם חשבון Google מאומת כדי לשמור בענן.');
  }

  const sanitized = sanitizeGamePromptPayload(input);
  const docId = generateSafeDocId('prompt');
  const path = `game_prompts/${docId}`;

  const docData: Record<string, unknown> = {
    ownerUid: cleanUid,
    ownerEmail: cleanEmail,
    creationType: sanitized.creationType,
    creatorFirstName: sanitized.creatorFirstName,
    className: sanitized.className,
    promptName: sanitized.promptName,
    gameName: sanitized.gameName,
    promptText: sanitized.promptText,
    productionStatus: sanitized.productionStatus,
    createdSiteUrl: sanitized.createdSiteUrl,
    isManualEdited: sanitized.isManualEdited,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (sanitized.wizardState) {
    docData.wizardState = sanitized.wizardState;
  }

  try {
    await setDoc(doc(requireDb(), 'game_prompts', docId), docData);
    return docId;
  } catch (error) {
    // תמיכה אחורה בחוקי Firestore ישנים שעדיין לא עודכנו עם creationType / presentationFocus
    if (isPermissionDeniedError(error)) {
      const legacyDocData: Record<string, unknown> = {
        ownerUid: cleanUid,
        ownerEmail: cleanEmail,
        creatorFirstName: sanitized.creatorFirstName,
        className: sanitized.className,
        promptName: sanitized.promptName,
        gameName: sanitized.gameName,
        promptText: sanitized.promptText,
        productionStatus:
          sanitized.productionStatus === 'הופק' || sanitized.productionStatus === 'published'
            ? 'הופק'
            : 'ממתין',
        createdSiteUrl: sanitized.createdSiteUrl,
        isManualEdited: sanitized.isManualEdited,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      const legacyWizard = stripCreationMetaForLegacyRules(sanitized.wizardState);
      if (legacyWizard) {
        legacyDocData.wizardState = legacyWizard;
      }
      try {
        await setDoc(doc(requireDb(), 'game_prompts', docId), legacyDocData);
        return docId;
      } catch (fallbackError) {
        handleFirestoreError(fallbackError, OperationType.CREATE, path);
      }
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateGamePromptInFirestore(
  promptId: string,
  input: SaveGamePromptInput
): Promise<void> {
  if (!VALID_ID_REGEX.test(promptId)) {
    throw new Error('מזהה פרומפט לא תקין לעדכון.');
  }

  const sanitized = sanitizeGamePromptPayload(input);
  const path = `game_prompts/${promptId}`;

  const updateData: Record<string, unknown> = {
    creationType: sanitized.creationType,
    creatorFirstName: sanitized.creatorFirstName,
    className: sanitized.className,
    promptName: sanitized.promptName,
    gameName: sanitized.gameName,
    promptText: sanitized.promptText,
    productionStatus: sanitized.productionStatus,
    createdSiteUrl: sanitized.createdSiteUrl,
    isManualEdited: sanitized.isManualEdited,
    updatedAt: serverTimestamp(),
  };

  if (sanitized.wizardState) {
    updateData.wizardState = sanitized.wizardState;
  }

  try {
    await updateDoc(doc(requireDb(), 'game_prompts', promptId), updateData);
  } catch (error) {
    if (isPermissionDeniedError(error)) {
      const legacyUpdateData: Record<string, unknown> = {
        creatorFirstName: sanitized.creatorFirstName,
        className: sanitized.className,
        promptName: sanitized.promptName,
        gameName: sanitized.gameName,
        promptText: sanitized.promptText,
        productionStatus:
          sanitized.productionStatus === 'הופק' || sanitized.productionStatus === 'published'
            ? 'הופק'
            : 'ממתין',
        createdSiteUrl: sanitized.createdSiteUrl,
        isManualEdited: sanitized.isManualEdited,
        updatedAt: serverTimestamp(),
      };
      const legacyWizard = stripCreationMetaForLegacyRules(sanitized.wizardState);
      if (legacyWizard) {
        legacyUpdateData.wizardState = legacyWizard;
      }
      try {
        await updateDoc(doc(requireDb(), 'game_prompts', promptId), legacyUpdateData);
        return;
      } catch (fallbackError) {
        handleFirestoreError(fallbackError, OperationType.UPDATE, path);
      }
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteGamePromptInFirestore(promptId: string): Promise<void> {
  if (!VALID_ID_REGEX.test(promptId)) {
    throw new Error('מזהה פרומפט לא תקין למחיקה.');
  }
  const path = `game_prompts/${promptId}`;
  try {
    await deleteDoc(doc(requireDb(), 'game_prompts', promptId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// =====================================================================
// אתרים אינטראקטיביים שהופקו בפורטל (/generated_sites)
// =====================================================================

function docToGeneratedSiteItem(
  id: string,
  data: Record<string, unknown>
): GeneratedSiteItem {
  return {
    id,
    title: typeof data.title === 'string' ? data.title : 'יצירה אינטראקטיבית',
    creationType: typeof data.creationType === 'string' ? data.creationType : 'game',
    grade: typeof data.grade === 'string' ? data.grade : "ג'-ד'",
    creatorFirstName:
      typeof data.creatorFirstName === 'string' ? data.creatorFirstName : 'תלמיד',
    htmlContent: typeof data.htmlContent === 'string' ? data.htmlContent : '',
    promptNotes: typeof data.promptNotes === 'string' ? data.promptNotes : undefined,
    sourcePromptId: typeof data.sourcePromptId === 'string' ? data.sourcePromptId : '',
    linkedGameId: typeof data.linkedGameId === 'string' ? data.linkedGameId : '',
    status: normalizeStatus(typeof data.status === 'string' ? data.status : 'ממתין'),
    ownerUid: typeof data.ownerUid === 'string' ? data.ownerUid : undefined,
    generatedByUid: typeof data.generatedByUid === 'string' ? data.generatedByUid : '',
    generatedByEmail: typeof data.generatedByEmail === 'string' ? data.generatedByEmail : '',
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt || data.createdAt),
  };
}

export async function getGeneratedSiteById(
  generatedSiteId: string
): Promise<GeneratedSiteItem | null> {
  const cleanId = (generatedSiteId || '').trim();
  if (!cleanId || !VALID_ID_REGEX.test(cleanId)) {
    return null;
  }
  const path = `generated_sites/${cleanId}`;
  try {
    const snap = await getDoc(doc(requireDb(), 'generated_sites', cleanId));
    if (!snap.exists()) return null;
    return docToGeneratedSiteItem(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchGeneratedSitesByIds(
  ids: string[]
): Promise<GeneratedSiteItem[]> {
  if (!db) return [];
  const uniqueIds = Array.from(
    new Set(
      ids
        .map((id) => (id || '').trim())
        .filter((id) => Boolean(id) && VALID_ID_REGEX.test(id))
    )
  ).slice(0, 60);

  if (uniqueIds.length === 0) return [];

  const firestore = db;
  const results = await Promise.all(
    uniqueIds.map(async (id) => {
      try {
        const snap = await getDoc(doc(firestore, 'generated_sites', id));
        if (!snap.exists()) return null;
        return docToGeneratedSiteItem(snap.id, snap.data() as Record<string, unknown>);
      } catch {
        return null;
      }
    })
  );

  return results.filter((item): item is GeneratedSiteItem => item !== null);
}

export interface SaveGeneratedSiteBundleInput {
  generatedSiteId: string;
  isExistingGeneratedSite: boolean;
  linkedGameId: string;
  existingLinkedGame: StudentSiteItem | null;
  sourcePrompt: SavedGamePromptItem;
  title: string;
  description: string;
  creatorNote: string;
  tags: SiteTag[];
  imageUrl: string;
  playUrl: string;
  htmlContent: string;
  promptNotes?: string;
  generatedByUid: string;
  generatedByEmail: string;
}

/**
 * שמירה אטומית (Batch) של אתר אינטראקטיבי שהופק + יצירה/עדכון בשלב 2 ("ממתין") + עדכון הפרומפט בשלב 1 ("הופק")
 */
export async function saveGeneratedSiteBundleInFirestore(
  input: SaveGeneratedSiteBundleInput
): Promise<{ generatedSiteId: string; linkedGameId: string }> {
  const firestore = requireDb();
  const {
    generatedSiteId,
    isExistingGeneratedSite,
    linkedGameId,
    existingLinkedGame,
    sourcePrompt,
  } = input;

  if (!VALID_ID_REGEX.test(generatedSiteId) || !VALID_ID_REGEX.test(linkedGameId)) {
    throw new Error('מזהי מסמך לא תקינים לשמירת התוצר.');
  }
  if (!VALID_ID_REGEX.test(sourcePrompt.id)) {
    throw new Error('מזהה פרומפט לא תקין.');
  }

  const creatorFirstName =
    sanitizeStudentDisplayName(sourcePrompt.creatorFirstName || '').slice(0, 35) || 'תלמיד';
  const grade = (sourcePrompt.className || "ג'-ד'").trim().slice(0, 30) || "ג'-ד'";
  const creationType = (
    sourcePrompt.creationType ||
    sourcePrompt.wizardState?.creationType ||
    'game'
  )
    .toString()
    .slice(0, 30);

  const sanitizedGame = sanitizeSiteInput(
    {
      title: input.title,
      creators: [creatorFirstName],
      creatorNote: input.creatorNote,
      grade,
      category: input.tags[0] || 'משחקים',
      tags: input.tags,
      isFeatured: existingLinkedGame ? existingLinkedGame.isFeatured : false,
      description: input.description,
      siteUrl: input.playUrl,
      imageUrl: input.imageUrl,
      status: 'ממתין',
    },
    { forcedStatus: 'ממתין', requireGoogleSites: false }
  );

  const genRef = doc(firestore, 'generated_sites', generatedSiteId);
  const gameRef = doc(firestore, 'games', linkedGameId);
  const promptRef = doc(firestore, 'game_prompts', sourcePrompt.id);

  const cleanOwnerUid = (sourcePrompt.ownerUid || '').trim().slice(0, 128);
  const cleanPromptNotes = (input.promptNotes || '').trim().slice(0, 600);

  const commitBundle = async (useLegacyTags: boolean) => {
    const batch = writeBatch(firestore);
    const gamePayload = useLegacyTags ? withLegacyGameTags(sanitizedGame) : sanitizedGame;

    if (isExistingGeneratedSite) {
      const genUpdate: Record<string, unknown> = {
        title: gamePayload.title,
        creationType,
        grade,
        creatorFirstName,
        htmlContent: input.htmlContent,
        linkedGameId,
        status: 'ממתין',
        updatedAt: serverTimestamp(),
      };
      if (cleanPromptNotes) {
        genUpdate.promptNotes = cleanPromptNotes;
      }
      batch.update(genRef, genUpdate);
    } else {
      const genCreate: Record<string, unknown> = {
        title: gamePayload.title,
        creationType,
        grade,
        creatorFirstName,
        htmlContent: input.htmlContent,
        promptNotes: cleanPromptNotes,
        sourcePromptId: sourcePrompt.id,
        linkedGameId,
        status: 'ממתין',
        generatedByUid: input.generatedByUid.trim().slice(0, 128),
        generatedByEmail: input.generatedByEmail.trim().toLowerCase().slice(0, 120),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (cleanOwnerUid) {
        genCreate.ownerUid = cleanOwnerUid;
      }
      batch.set(genRef, genCreate);
    }

    if (existingLinkedGame) {
      batch.update(gameRef, {
        ...gamePayload,
        updatedAt: serverTimestamp(),
      });
    } else {
      const gameCreate: Record<string, unknown> = {
        ...gamePayload,
        sourcePromptId: sourcePrompt.id,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (cleanOwnerUid) {
        gameCreate.ownerUid = cleanOwnerUid;
      }
      batch.set(gameRef, gameCreate);
    }

    batch.update(promptRef, {
      gameName: gamePayload.title,
      productionStatus: 'הופק',
      createdSiteUrl: gamePayload.gameUrl,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  };

  try {
    await commitBundle(false);
    return { generatedSiteId, linkedGameId };
  } catch (error) {
    if (hasNonLegacyGameTags(sanitizedGame.tags) && isPermissionDeniedError(error)) {
      try {
        await commitBundle(true);
        return { generatedSiteId, linkedGameId };
      } catch (fallbackError) {
        handleFirestoreError(
          fallbackError,
          OperationType.WRITE,
          `generated_sites/${generatedSiteId}`
        );
      }
    }
    handleFirestoreError(error, OperationType.WRITE, `generated_sites/${generatedSiteId}`);
  }
}

export async function syncGeneratedSiteStatusInFirestore(
  generatedSiteIdOrGameId: string,
  nextStatus: SiteStatus
): Promise<void> {
  const cleanId = (generatedSiteIdOrGameId || '').trim();
  if (!cleanId || !VALID_ID_REGEX.test(cleanId)) return;

  const firestore = requireDb();
  const mappedStatus = toLegacyFirestoreStatus(normalizeStatus(nextStatus));
  const directPath = `generated_sites/${cleanId}`;

  try {
    const directRef = doc(firestore, 'generated_sites', cleanId);
    const directSnap = await getDoc(directRef);
    if (directSnap.exists()) {
      await updateDoc(directRef, {
        status: mappedStatus,
        updatedAt: serverTimestamp(),
      });
      return;
    }

    // אם הועבר מזהה אתר מתוך games במקום generatedSiteId, נאתר את התוצר המקושר
    try {
      const linkedQuery = query(
        collection(firestore, 'generated_sites'),
        where('linkedGameId', '==', cleanId)
      );
      const linkedSnap = await getDocs(linkedQuery);
      if (!linkedSnap.empty) {
        for (const genDoc of linkedSnap.docs) {
          await updateDoc(genDoc.ref, {
            status: mappedStatus,
            updatedAt: serverTimestamp(),
          });
        }
      }
    } catch (linkedError) {
      if (!isPermissionDeniedError(linkedError)) {
        throw linkedError;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, directPath);
  }
}

export function subscribeAllGeneratedSitesForAdmin(
  onData: (items: GeneratedSiteItem[]) => void,
  onError?: (err: unknown) => void
): () => void {
  if (!db) {
    onData([]);
    return () => {};
  }

  return onSnapshot(
    collection(db, 'generated_sites'),
    (snapshot) => {
      const items = snapshot.docs.map((d) =>
        docToGeneratedSiteItem(d.id, d.data() as Record<string, unknown>)
      );
      onData(items);
    },
    (error) => {
      if (isPermissionDeniedError(error)) {
        onData([]);
        onError?.(error);
        return;
      }
      try {
        handleFirestoreError(error, OperationType.LIST, 'generated_sites');
      } catch (wrapped) {
        onError?.(wrapped);
      }
    }
  );
}

export async function deleteGeneratedSiteInFirestore(
  generatedSiteId: string
): Promise<void> {
  const cleanId = (generatedSiteId || '').trim();
  if (!cleanId || !VALID_ID_REGEX.test(cleanId)) return;

  const path = `generated_sites/${cleanId}`;
  try {
    await deleteDoc(doc(requireDb(), 'generated_sites', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}


