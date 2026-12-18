import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SUPER_ADMIN_EMAIL = '1001974053@edu-haifa.org.il';
const MAX_HTML_LENGTH = 240_000;
const FIREBASE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

const ALLOWED_CREATION_TYPES = new Set([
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
]);

const ALLOWED_PORTAL_TAGS = [
  'משחקים',
  'חדר בריחה',
  'חידון וטריוויה',
  'סיפור ויצירה',
  'מצגת נושא',
  'כרזה ומידע',
  'מיני-מוזיאון',
  'מדעים',
  'שפה',
  'אנגלית',
  'מפתח הלב',
  'מתמטיקה ד׳–ו׳',
  'חינוך פיננסי',
  'חקר ומדע',
  'חברה וקהילה',
  'מועצת תלמידים',
  'מחשבים ורשת',
] as const;

const DEFAULT_TAG_BY_TYPE: Record<string, string> = {
  game: 'משחקים',
  presentation: 'מצגת נושא',
  story: 'סיפור ויצירה',
  quiz: 'חידון וטריוויה',
  poster: 'כרזה ומידע',
  'escape-room': 'חדר בריחה',
  museum: 'מיני-מוזיאון',
  science: 'מדעים',
  hebrew: 'שפה',
  english: 'אנגלית',
  'mafteach-halev': 'מפתח הלב',
  'math-upper': 'מתמטיקה ד׳–ו׳',
  'financial-edu': 'חינוך פיננסי',
};

const TRACK_LABELS_HE: Record<string, string> = {
  game: 'משחק ארקייד / למידה אינטראקטיבי',
  presentation: 'מצגת נושא אינטראקטיבית עם ניווט שקופיות וכפתורי גילוי',
  story: 'סיפור אינטראקטיבי עם בחירות עלילה ומסלולי התקדמות',
  quiz: 'חידון וטריוויה אינטראקטיבי עם ניקוד, משוב מידי וסיכום',
  poster: 'כרזה / לוח אינפוגרפיקה אינטראקטיבי עם כרטיסיות נפתחות ופרטי חקר',
  'escape-room': 'חדר בריחה חינוכי עם תחנות, חידות ומנעולים אינטראקטיביים',
  museum: 'מיני-מוזיאון דיגיטלי עם מוצגים, תיאורים ומדריך תערוכה',
  science: 'מעבדת מדעים אינטראקטיבית עם סימולציה/ניסוי ותצפיות',
  hebrew: 'פעילות שפה ועברית אינטראקטיבית (שורשים, אוצר מילים, הבנה)',
  english: 'פעילות אנגלית אינטראקטיבית (קריאה, אוצר מילים והרכבת משפטים עם ניקוד)',
  'mafteach-halev': 'שיעור מפתח הלב — תרחיש חברתי אינטראקטיבי, דילמה וערכים',
  'math-upper': 'אתגר מתמטיקה לכיתות ד׳–ו׳ עם המחשה ויזואלית, שלבים ופתרון מודרך',
  'financial-edu': 'פעילות חינוך פיננסי מותאמת שכבה (ג׳–ו׳): כסף, צרכנות נבונה, תקציב ואזרחות כלכלית',
};

interface FirebaseServerConfig {
  projectId: string;
  databaseId: string;
}

function cleanEnvVal(raw?: string): string {
  if (!raw) return '';
  let val = raw.trim();
  if (val.endsWith(',')) val = val.slice(0, -1).trim();
  if (
    (val.startsWith('"') && val.endsWith('"')) ||
    (val.startsWith("'") && val.endsWith("'"))
  ) {
    val = val.slice(1, -1).trim();
  }
  return val;
}

function loadFirebaseServerConfig(): FirebaseServerConfig {
  const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
  let fileCfg: { projectId?: string; firestoreDatabaseId?: string } = {};
  if (fs.existsSync(configPath)) {
    try {
      fileCfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    } catch {
      fileCfg = {};
    }
  }

  const projectId =
    cleanEnvVal(fileCfg.projectId) ||
    cleanEnvVal(process.env.FIREBASE_PROJECT_ID) ||
    cleanEnvVal(process.env.VITE_FIREBASE_PROJECT_ID);

  const databaseId =
    cleanEnvVal(fileCfg.firestoreDatabaseId) ||
    cleanEnvVal(process.env.FIREBASE_DATABASE_ID) ||
    cleanEnvVal(process.env.VITE_FIREBASE_DATABASE_ID) ||
    '(default)';

  return { projectId, databaseId };
}

interface CertCache {
  certs: Record<string, string>;
  expiresAt: number;
}

let certCache: CertCache = { certs: {}, expiresAt: 0 };

async function getFirebasePublicCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && certCache.expiresAt > now && Object.keys(certCache.certs).length > 0) {
    return certCache.certs;
  }

  const response = await fetch(FIREBASE_CERTS_URL);
  if (!response.ok) {
    throw new Error(`Failed to fetch Firebase certs: ${response.status}`);
  }
  const certs = (await response.json()) as Record<string, string>;
  const cacheControl = response.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  certCache = {
    certs,
    expiresAt: now + Math.max(60, maxAgeSec) * 1000,
  };
  return certs;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const jsonStr = Buffer.from(padded, 'base64').toString('utf8');
  return JSON.parse(jsonStr) as T;
}

function decodeBase64UrlBuffer(segment: string): Buffer {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  return Buffer.from(padded, 'base64');
}

interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  aud: string;
}

async function verifyFirebaseIdToken(
  idToken: string,
  expectedProjectId: string
): Promise<VerifiedFirebaseUser> {
  const parts = idToken.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed Firebase ID token.');
  }
  const [headerSeg, payloadSeg, sigSeg] = parts;
  const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerSeg);
  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Unsupported token header.');
  }

  let certs = await getFirebasePublicCerts(false);
  let pem = certs[header.kid];
  if (!pem) {
    certs = await getFirebasePublicCerts(true);
    pem = certs[header.kid];
  }
  if (!pem) {
    throw new Error('Unknown signing key.');
  }

  const signature = decodeBase64UrlBuffer(sigSeg);
  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerSeg}.${payloadSeg}`);
  verifier.end();
  if (!verifier.verify(pem, signature)) {
    throw new Error('Invalid token signature.');
  }

  const payload = decodeBase64UrlJson<{
    exp?: number;
    iat?: number;
    auth_time?: number;
    aud?: string;
    iss?: string;
    sub?: string;
    email?: string;
    email_verified?: boolean;
  }>(payloadSeg);

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    throw new Error('Token expired.');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
    throw new Error('Invalid iat.');
  }
  if (typeof payload.auth_time !== 'number' || payload.auth_time > nowSec + 300) {
    throw new Error('Invalid auth_time.');
  }
  if (typeof payload.sub !== 'string' || !payload.sub) {
    throw new Error('Missing token subject.');
  }
  if (typeof payload.aud !== 'string' || !/^[a-z0-9-]+$/.test(payload.aud)) {
    throw new Error('Invalid token audience.');
  }
  if (expectedProjectId && payload.aud !== expectedProjectId) {
    throw new Error('Project mismatch.');
  }
  if (payload.iss !== `https://securetoken.google.com/${payload.aud}`) {
    throw new Error('Invalid token issuer.');
  }
  if (payload.email_verified !== true || typeof payload.email !== 'string' || !payload.email) {
    throw new Error('Email is not verified.');
  }

  return {
    uid: payload.sub,
    email: payload.email.trim().toLowerCase(),
    aud: payload.aud,
  };
}

async function isAuthorizedAdminOrEditor(
  verified: VerifiedFirebaseUser,
  idToken: string,
  firebaseCfg: FirebaseServerConfig
): Promise<boolean> {
  if (verified.email === SUPER_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }

  if (!firebaseCfg.projectId) {
    return false;
  }

  const dbId = firebaseCfg.databaseId || '(default)';
  const docUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseCfg.projectId
  )}/databases/${encodeURIComponent(dbId)}/documents/editors/${encodeURIComponent(
    verified.email
  )}`;

  const res = await fetch(docUrl, {
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  });
  return res.ok;
}

const rateLimitMap = new Map<string, number[]>();

function checkAdminRateLimit(uid: string): boolean {
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 12;
  const recent = (rateLimitMap.get(uid) || []).filter((ts) => now - ts < windowMs);
  if (recent.length >= maxRequests) {
    rateLimitMap.set(uid, recent);
    return false;
  }
  recent.push(now);
  rateLimitMap.set(uid, recent);
  return true;
}

function sanitizeGeneratedHtml(rawHtml: string, fallbackTitle: string): string {
  let html = (rawHtml || '').trim();
  html = html.replace(/^```(?:html)?\s*/i, '').replace(/\s*```$/i, '').trim();

  if (!html || html.length < 150) {
    throw new Error('הקוד שהתקבל מהמחולל היה קצר או חלקי מדי.');
  }

  // Strip dangerous base, refresh, external scripts/stylesheets, and javascript:/vbscript: URLs
  html = html
    .replace(/<base\b[^>]*>/gi, '')
    .replace(/<meta\b[^>]*http-equiv\s*=\s*["']?\s*refresh\s*["']?[^>]*>/gi, '')
    .replace(/<meta\b[^>]*http-equiv\s*=\s*["']?\s*content-security-policy\s*["']?[^>]*>/gi, '')
    .replace(/<script\b[^>]*\bsrc\s*=\s*[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<script\b[^>]*\bsrc\s*=\s*[^>]*\/?>/gi, '')
    .replace(/<link\b[^>]*>/gi, '')
    .replace(/\b(?:javascript|vbscript)\s*:/gi, 'blocked:');

  if (!/<!doctype\s+html/i.test(html)) {
    html = `<!DOCTYPE html>\n${html}`;
  }

  const cspMeta = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none';" />`;

  if (/<head\b[^>]*>/i.test(html)) {
    html = html.replace(/<head\b[^>]*>/i, (match) => `${match}\n  ${cspMeta}`);
  } else if (/<html\b[^>]*>/i.test(html)) {
    const safeTitle = fallbackTitle.replace(/[<>&]/g, '');
    html = html.replace(
      /<html\b[^>]*>/i,
      (match) => `${match}\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  ${cspMeta}\n  <title>${safeTitle}</title>\n</head>`
    );
  } else {
    html = `${cspMeta}\n${html}`;
  }

  if (html.length > MAX_HTML_LENGTH) {
    throw new Error('הקוד שנוצר חורג מגודל האחסון המותר. נסו לדייק את הפרומפט.');
  }

  return html;
}

function normalizeSuggestedTags(rawTags: unknown, creationType: string): string[] {
  const allowedSet = new Set<string>(ALLOWED_PORTAL_TAGS);
  const collected: string[] = [];

  if (Array.isArray(rawTags)) {
    for (const item of rawTags) {
      if (typeof item === 'string') {
        const clean = item.trim();
        if (allowedSet.has(clean) && !collected.includes(clean) && collected.length < 3) {
          collected.push(clean);
        }
      }
    }
  }

  const primaryDefault = DEFAULT_TAG_BY_TYPE[creationType] || 'משחקים';
  if (!collected.includes(primaryDefault)) {
    collected.unshift(primaryDefault);
  }

  return collected.slice(0, 3);
}

function sanitizeFirstName(raw?: string): string {
  const clean = (raw || '')
    .replace(/\S+@\S+/g, '')
    .replace(/[@()]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')[0]
    .slice(0, 20);
  return clean || 'תלמיד';
}

interface GenerateSiteRequestBody {
  promptId?: string;
  promptName?: string;
  gameName?: string;
  creatorFirstName?: string;
  className?: string;
  creationType?: string;
  promptText?: string;
  tuningNote?: string;
  wizardState?: Record<string, unknown>;
}

interface GeneratedSiteModelPayload {
  title: string;
  description: string;
  creatorNote: string;
  suggestedTags: string[];
  htmlContent: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const apiKey = cleanEnvVal(process.env.GEMINI_API_KEY);
    const hasGeminiKey = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
    res.json({
      ok: true,
      hasGeminiKey,
    });
  });

  app.post('/api/admin/generate-site', async (req: Request, res: Response) => {
    try {
      const authHeader = req.headers.authorization || '';
      const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
      const idToken = bearerMatch?.[1]?.trim();

      if (!idToken) {
        res.status(401).json({ error: 'נדרשת התחברות מאומתת עם חשבון Google מורשה.' });
        return;
      }

      const firebaseCfg = loadFirebaseServerConfig();
      let verifiedUser: VerifiedFirebaseUser;
      try {
        verifiedUser = await verifyFirebaseIdToken(idToken, firebaseCfg.projectId);
      } catch {
        res.status(401).json({ error: 'פג תוקף ההזדהות או שהאסימון אינו תקין. התחברו מחדש.' });
        return;
      }

      const authorized = await isAuthorizedAdminOrEditor(verifiedUser, idToken, firebaseCfg);
      if (!authorized) {
        res.status(403).json({
          error: 'הפעולה מותרת למנהלי הפורטל ולמורשי העריכה בלבד.',
        });
        return;
      }

      if (!checkAdminRateLimit(verifiedUser.uid)) {
        res.status(429).json({
          error: 'בוצעו יותר מדי הפקות ברצף. המתינו כדקה ונסו שוב.',
        });
        return;
      }

      const apiKey = cleanEnvVal(process.env.GEMINI_API_KEY);
      if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
        res.status(503).json({
          error: 'מפתח Gemini API אינו מוגדר בשרת. הגדירו GEMINI_API_KEY בסביבת השרת.',
        });
        return;
      }

      const body = (req.body || {}) as GenerateSiteRequestBody;
      const promptText =
        typeof body.promptText === 'string' ? body.promptText.trim().slice(0, 12000) : '';
      if (promptText.length < 10) {
        res.status(400).json({ error: 'תוכן הפרומפט קצר מדי להפקה אוטומטית.' });
        return;
      }

      const creationType =
        typeof body.creationType === 'string' && ALLOWED_CREATION_TYPES.has(body.creationType)
          ? body.creationType
          : 'game';

      const gameName =
        (typeof body.gameName === 'string' ? body.gameName.trim() : '') ||
        (typeof body.promptName === 'string' ? body.promptName.trim() : '') ||
        'יצירה חדשה';
      const safeTitleHint = gameName.slice(0, 120);
      const creatorFirstName = sanitizeFirstName(body.creatorFirstName);
      const className =
        (typeof body.className === 'string' ? body.className.trim().slice(0, 25) : '') || "ד'";
      const tuningNote =
        typeof body.tuningNote === 'string' ? body.tuningNote.trim().slice(0, 600) : '';

      const wizard =
        body.wizardState && typeof body.wizardState === 'object' ? body.wizardState : undefined;
      const wizardContextLines: string[] = [];
      if (wizard) {
        const pick = (key: string, label: string) => {
          const val = wizard[key];
          if (typeof val === 'string' && val.trim()) {
            wizardContextLines.push(`- ${label}: ${val.trim().slice(0, 400)}`);
          }
        };
        pick('gameSummary', 'רעיון מרכזי');
        pick('dimension', 'ממד');
        pick('cameraView', 'זווית מצלמה');
        pick('winCondition', 'תנאי ניצחון / הצלחה');
        pick('conflictObstacle', 'אתגר / מכשול');
        pick('loseCondition', 'מתי נפסלים / מה קורה בטעות');
        pick('easyLevel', 'רמה קלה');
        pick('mediumLevel', 'רמה בינונית');
        pick('hardLevel', 'רמה קשה');
        pick('artStyle', 'סגנון חזותי');
        pick('characterAndBg', 'דמויות ורקע');
        pick('controls', 'שליטה ומקשים');
        pick('tutorialText', 'טקסט הדרכה');
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: { 'User-Agent': 'aistudio-build' },
        },
      });

      const systemInstruction = `אתה מהנדס ומעצב פדגוגי בכיר הבונה תוצרים אינטראקטיביים חינוכיים ואיכותיים בעברית עבור פורטל תלמידי בית הספר היסודי "חנה סנש" (כיתות א׳–ו׳).

כללים הנדסיים ובטיחותיים מחייבים עבור השדה htmlContent:
1. הפק מסמך HTML5 שלם ועצמאי לחלוטין (Single-File Self-Contained) המתחיל ב-<!DOCTYPE html><html lang="he" dir="rtl">.
2. כל העיצוב ב-<style> פנימי, וכל ההתנהגות והלוגיקה ב-<script> פנימי ב-Vanilla JavaScript בלבד.
3. אסור לכלול קישורי <script src="...">, קישורי <link> חיצוניים, CDN, גופנים חיצוניים, תמונות חיצוניות, fetch/XMLHttpRequest/WebSocket, <base>, window.open, alert/confirm/prompt, או טפסים חיצוניים.
4. השתמש ב-SVG מוטמע, HTML5 Canvas או אימוג׳ים/צורות CSS כדי ליצור גרפיקה עשירה, דמויות חמודות, סמלים, כרטיסיות וממחזים אינטראקטיביים יפים.
5. התוצר חייב לעבוד מצוין במחשב ובמסך מגע (נייד/טאבלט):
   - רספונסיבי מלא (ללא גלילה אופקית), כפתורים בגודל מגע של לפחות 44px.
   - עבור משחקי תנועה/ארקייד, ספק גם תמיכה במקלדת (חצים / WASD / רווח) וגם כפתורי מגע ברורים על המסך!
6. בנה חוויה שלמה ומעודדת לתלמידי יסודי:
   - מסך פתיחה ברור עם כותרת היצירה, שם היוצר/ת (שם פרטי בלבד: "${creatorFirstName}"), הוראות פשוטות ובחירת רמה/תחילת פעילות.
   - שלב פעילות אמיתי ומלא תוכן (ולא דוגמה ריקה!): שלבים, שאלות/מצבים, אפקטים חזותיים, מד התקדמות/ניקוד/לבבות, ומשוב כפול (אייקון + צבע + טקסט קצר ומעודד).
   - מסך סיכום בסיום עם ציון/הישגים, משוב בונה וכפתור "שחק שוב / התחל מחדש".
   - ניגודיות צבעים גבוהה וקריאות מעולה (WCAG AA), עברית תקנית וברורה.
   - פרטיות: אין לחשוף שם משפחה, מייל או פרטים מזהים — רק שם פרטי ("${creatorFirstName}") וכיתה ("${className}").`;

      const userPrompt = `הפק אתר/תוצר חינוכי אינטראקטיבי שלם לפי הפרטים הבאים:
- סוג היצירה: ${TRACK_LABELS_HE[creationType] || creationType} (${creationType})
- שם היצירה המבוקש: "${safeTitleHint}"
- יוצר/ת (שם פרטי בלבד): ${creatorFirstName}
- כיתה / שכבה: ${className}
${wizardContextLines.length > 0 ? `\nפירוט מהאשף החינוכי:\n${wizardContextLines.join('\n')}` : ''}

פרומפט התלמיד המלא:
"""
${promptText}
"""
${tuningNote ? `\nהנחיית דיוק נוספת מהמורה/מנהל:\n"""\n${tuningNote}\n"""` : ''}

החזר JSON תקין לפי הסכמה:
- title: כותרת קצרה ומזמינה בעברית (עד 100 תווים).
- description: תיאור קצר של 1–2 משפטים מה התלמידים עושים/לומדים בתוצר (עד 350 תווים).
- creatorNote: 1–2 משפטים קצרים בגוף ראשון/צוות מאת ${creatorFirstName} כהקדמה חמה למבקרים (למשל למה בחרו בנושא ואיך משחקים/חוקרים).
- suggestedTags: מערך של 1 עד 3 תוויות מתוך הרשימה הרשמית בלבד: ${ALLOWED_PORTAL_TAGS.join(', ')}.
- htmlContent: קוד HTML5 מלא, תקין, עשיר ואינטראקטיבי העובד ללא תלות חיצונית.`;

      const result = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              creatorNote: { type: Type.STRING },
              suggestedTags: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              htmlContent: { type: Type.STRING },
            },
            required: ['title', 'description', 'creatorNote', 'suggestedTags', 'htmlContent'],
          },
        },
      });

      const rawJsonText = (result.text || '').trim();
      if (!rawJsonText) {
        throw new Error('התקבלה תשובה ריקה ממודל היצירה. נסו שוב.');
      }

      let parsed: GeneratedSiteModelPayload;
      try {
        parsed = JSON.parse(rawJsonText) as GeneratedSiteModelPayload;
      } catch {
        throw new Error('פלט המודל לא היה בפורמט JSON תקין. נסו להפיק שוב.');
      }

      const finalTitle = (parsed.title || safeTitleHint).trim().slice(0, 120) || safeTitleHint;
      const finalDescription = (parsed.description || '').trim().slice(0, 600);
      const finalCreatorNote = (parsed.creatorNote || '').trim().slice(0, 600);
      const finalTags = normalizeSuggestedTags(parsed.suggestedTags, creationType);
      const safeHtml = sanitizeGeneratedHtml(parsed.htmlContent || '', finalTitle);

      res.json({
        title: finalTitle,
        description:
          finalDescription ||
          `תוצר אינטראקטיבי שיצר/ה ${creatorFirstName} (כיתה ${className}) בפורטל חנה סנש.`,
        creatorNote:
          finalCreatorNote ||
          `שלום! שמי ${creatorFirstName}, ויצרתי את "${finalTitle}" כדי שתיהנו, תתנסו ותלמדו יחד!`,
        suggestedTags: finalTags,
        htmlContent: safeHtml,
      });
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'אירעה שגיאה בעת הפקת האתר האוטומטית.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Portal server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
