import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import {
  auth,
  firebaseConfigError,
  resolvedFirebaseProjectId,
} from './firebaseApp';

// כתובת הסופר אדמין הקבועה של הפורטל בחשבון הארגוני
export const SUPER_ADMIN_EMAIL = '1001974053@edu-haifa.org.il';
export const ORG_EMAIL_DOMAIN = '@edu-haifa.org.il';

const PERSONAL_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.il',
  'hotmail.com',
  'outlook.com',
  'live.com',
  'msn.com',
  'walla.co.il',
  'walla.com',
  'icloud.com',
  'me.com',
  'proton.me',
  'protonmail.com',
]);

// התחברות Google בסיסית לצורך זיהוי בלבד (ללא בקשת הרשאות Drive או Workspace חיצוניות)
function createIdentityProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({
    prompt: 'select_account',
  });
  return provider;
}

/**
 * בודק האם כתובת המייל שייכת לחשבון ארגוני של בית הספר או משרד החינוך
 * (למשל @edu-haifa.org.il, @*.edu.il, @*.k12.il, @*.gov.il, @*.org.il).
 */
export function isOrgAccountEmail(email?: string | null): boolean {
  const clean = (email || '').trim().toLowerCase();
  const atIdx = clean.lastIndexOf('@');
  if (atIdx <= 0 || atIdx === clean.length - 1) return false;
  const domain = clean.slice(atIdx + 1);
  if (PERSONAL_EMAIL_DOMAINS.has(domain)) return false;

  return (
    domain === 'edu-haifa.org.il' ||
    domain.endsWith('.edu.il') ||
    domain.endsWith('.k12.il') ||
    domain.endsWith('.gov.il') ||
    domain.endsWith('.org.il') ||
    domain.endsWith('.ac.il') ||
    domain.includes('edu') ||
    domain.includes('education') ||
    domain.includes('hinuch')
  );
}

function extractAuthErrorCode(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err) {
    const rawCode = (err as { code?: unknown }).code;
    if (typeof rawCode === 'string' && rawCode.trim()) {
      return rawCode.trim();
    }
  }
  const msg = err instanceof Error ? err.message : String(err || '');
  const match = msg.match(/\b(auth\/[a-z0-9-]+)\b/i);
  return match ? match[1].toLowerCase() : '';
}

export function formatGoogleAuthError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err || '');
  const code = extractAuthErrorCode(err);
  const lower = `${code} ${msg}`.toLowerCase();
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  const codeTag = code ? ` (${code})` : '';

  if (lower.includes('popup-blocked')) {
    return `הדפדפן חסם את חלון ההתחברות הקופץ. אפשרו חלונות קופצים לאתר ונסו שוב${codeTag}.`;
  }
  if (lower.includes('popup-closed-by-user')) {
    return `חלון ההתחברות של Google נסגר לפני השלמת הכניסה. אם הופיעה בחלון חסימה מהארגון/משרד החינוך — צלמו את ההודעה או נסו שוב${codeTag}.`;
  }
  if (lower.includes('cancelled-popup-request')) {
    return `נפתחה בקשת התחברות חדשה. השלימו את הכניסה בחלון שנפתח${codeTag}.`;
  }
  if (lower.includes('unauthorized-domain')) {
    return `הדומיין "${host}" עדיין לא מאושר בהגדרות Firebase Authentication (Authorized domains) בפרויקט ${resolvedFirebaseProjectId || ''}${codeTag}.`;
  }
  if (lower.includes('operation-not-allowed')) {
    return `התחברות Google אינה מופעלת בהגדרות Firebase Authentication (Sign-in method) של הפרויקט${codeTag}.`;
  }
  if (lower.includes('admin-restricted-operation')) {
    return `מדיניות הארגון או הגדרות Firebase חוסמות את פעולת ההתחברות הזו${codeTag}.`;
  }
  if (lower.includes('invalid-api-key') || lower.includes('app-not-authorized')) {
    return `מפתח ההגדרות של Firebase בבנייה זו אינו תואם לפרויקט. עדכנו את FIREBASE_APPLET_CONFIG ב-GitHub Secrets ובצעו Deploy מחדש${codeTag}.`;
  }
  if (lower.includes('web-storage-unsupported') || lower.includes('operation-not-supported-in-this-environment')) {
    return `הדפדפן חוסם אחסון מקומי / עוגיות הנדרשות להתחברות Google. אפשרו Cookies ונסו בחלון דפדפן רגיל${codeTag}.`;
  }
  if (lower.includes('internal-error')) {
    return `שגיאת אימות פנימית של Google/Firebase (לעיתים קורה כשמדיניות ארגון של משרד החינוך או תוסף דפדפן חוסמים את החלון הקופץ, או כשהגדרות OAuth אינן במצב Production)${codeTag}.`;
  }
  if (lower.includes('network-request-failed')) {
    return `בעיית תקשורת בעת ההתחברות ל-Google. בדקו את החיבור לאינטרנט או חסימת סינון רשת ונסו שוב${codeTag}.`;
  }
  if (msg && code && !msg.includes(code)) {
    return `${msg} (${code})`;
  }
  return msg || 'אירעה שגיאה בהתחברות לחשבון Google.';
}

export const initAuth = (onUserChanged?: (user: User | null) => void) => {
  if (!auth) {
    onUserChanged?.(null);
    return () => {};
  }

  return onAuthStateChanged(auth, (user: User | null) => {
    onUserChanged?.(user);
  });
};

export const googleSignIn = async (): Promise<User> => {
  if (!auth) {
    throw new Error(firebaseConfigError || 'חיבור Firebase אינו זמין בסביבה זו.');
  }

  try {
    const result = await signInWithPopup(auth, createIdentityProvider());
    return result.user;
  } catch (err) {
    const code = extractAuthErrorCode(err);
    const wrapped = new Error(formatGoogleAuthError(err)) as Error & { code?: string };
    if (code) {
      wrapped.code = code;
    }
    throw wrapped;
  }
};

export const logout = async () => {
  if (auth) {
    await auth.signOut();
  }
};

export function isSuperAdminEmail(email?: string | null): boolean {
  return (email || '').trim().toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
}
