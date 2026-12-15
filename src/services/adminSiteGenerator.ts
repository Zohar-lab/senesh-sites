import { User } from 'firebase/auth';
import { isFirebaseStorageConfigured } from './firebaseApp';
import {
  getGeneratedSiteById,
  saveGeneratedSiteBundleInFirestore,
} from './firestorePortal';
import { uploadSiteCoverToStorage } from './sitePreviewStorage';
import {
  SavedGamePromptItem,
  SiteTag,
  StudentSiteItem,
} from '../types/portal';
import {
  buildPortalPlayUrl,
  extractPortalGeneratedSiteId,
  normalizeTags,
  sanitizeStudentDisplayName,
} from '../utils/portalUtils';
import { renderSmartCoverPngBlob } from '../utils/previewGenerator';

interface ServerGenerateResponse {
  title: string;
  description: string;
  creatorNote: string;
  suggestedTags: string[];
  htmlContent: string;
  error?: string;
}

export interface AutoGenerateSiteResult {
  generatedSiteId: string;
  linkedGameId: string;
  playUrl: string;
  title: string;
  description: string;
  creatorNote: string;
  tags: SiteTag[];
  imageUrl: string;
  htmlContent: string;
  isUpdate: boolean;
}

function createSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export async function generatePortalSiteFromPrompt(params: {
  prompt: SavedGamePromptItem;
  user: User;
  tuningNote?: string;
  existingLinkedGame?: StudentSiteItem | null;
  signal?: AbortSignal;
}): Promise<AutoGenerateSiteResult> {
  const { prompt, user, tuningNote, existingLinkedGame = null, signal } = params;

  const idToken = await user.getIdToken();
  const creationType =
    prompt.creationType || prompt.wizardState?.creationType || 'game';

  let response: Response;
  try {
    response = await fetch('/api/admin/generate-site', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        promptId: prompt.id,
        promptName: prompt.promptName,
        gameName: prompt.gameName,
        creatorFirstName: prompt.creatorFirstName,
        className: prompt.className,
        creationType,
        promptText: prompt.promptText,
        tuningNote: tuningNote?.trim() || '',
        wizardState: prompt.wizardState,
      }),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    throw new Error(
      'לא ניתן להתחבר לשרת ההפקה האוטומטית (/api). בדקו שהשרת פעיל ונסו שוב.'
    );
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    if (response.status === 404 || response.status === 405) {
      throw new Error(
        'הפקה אוטומטית דרך השרת אינה זמינה באירוח סטטי (כגון GitHub Pages). הפעילו את ההפקה מתוך סביבת השרת או הדביקו קישור ידנית.'
      );
    }
    throw new Error(`שרת ההפקה החזיר תשובה בלתי צפויה (${response.status}).`);
  }

  const payload = (await response.json()) as ServerGenerateResponse;
  if (!response.ok) {
    throw new Error(
      payload?.error || `הפקת האתר נכשלה (${response.status}).`
    );
  }

  if (!payload.htmlContent || payload.htmlContent.length < 100) {
    throw new Error('תוצר ה-HTML שהתקבל מהשרת ריק או חלקי.');
  }

  // בדיקה האם כבר קיים generatedSiteId מקושר לפרומפט זה כדי לעדכן גרסה במקום ליצור כפילות
  const candidateGeneratedId =
    extractPortalGeneratedSiteId(existingLinkedGame?.siteUrl) ||
    extractPortalGeneratedSiteId(prompt.createdSiteUrl);

  let isExistingGeneratedSite = false;
  let generatedSiteId = createSafeId('gen');

  if (candidateGeneratedId) {
    try {
      const existingDoc = await getGeneratedSiteById(candidateGeneratedId);
      if (existingDoc && existingDoc.sourcePromptId === prompt.id) {
        generatedSiteId = existingDoc.id;
        isExistingGeneratedSite = true;
      }
    } catch {
      // אם מסמך ישן לא נמצא, נפיק מזהה חדש נקי
    }
  }

  const linkedGameId = existingLinkedGame?.id || createSafeId('site');
  const playUrl = buildPortalPlayUrl(generatedSiteId);

  const normalizedTags = normalizeTags(payload.suggestedTags, creationType);
  const creatorFirstName =
    sanitizeStudentDisplayName(prompt.creatorFirstName || '').slice(0, 35) || 'תלמיד';

  // הפקת תמונת שער חכמה ושמירתה ב-Storage אם זמין (כשל לא חוסם את יצירת האתר)
  let imageUrl = existingLinkedGame?.imageUrl || '';
  if (!imageUrl && isFirebaseStorageConfigured) {
    try {
      const coverBlob = await renderSmartCoverPngBlob({
        title: payload.title || prompt.gameName,
        creatorsText: creatorFirstName,
        grade: prompt.className || "ג'-ד'",
        primaryTag: normalizedTags[0] || 'משחקים',
      });
      imageUrl = await uploadSiteCoverToStorage(linkedGameId, coverBlob);
    } catch {
      imageUrl = '';
    }
  }

  await saveGeneratedSiteBundleInFirestore({
    generatedSiteId,
    isExistingGeneratedSite,
    linkedGameId,
    existingLinkedGame,
    sourcePrompt: prompt,
    title: payload.title || prompt.gameName || prompt.promptName,
    description: payload.description,
    creatorNote: payload.creatorNote,
    tags: normalizedTags,
    imageUrl: imageUrl.startsWith('http') ? imageUrl : '',
    playUrl,
    htmlContent: payload.htmlContent,
    promptNotes: tuningNote,
    generatedByUid: user.uid,
    generatedByEmail: (user.email || '').trim().toLowerCase(),
  });

  return {
    generatedSiteId,
    linkedGameId,
    playUrl,
    title: payload.title,
    description: payload.description,
    creatorNote: payload.creatorNote,
    tags: normalizedTags,
    imageUrl,
    htmlContent: payload.htmlContent,
    isUpdate: isExistingGeneratedSite,
  };
}
