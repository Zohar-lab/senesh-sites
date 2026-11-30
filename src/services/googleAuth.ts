import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  User,
} from 'firebase/auth';
import { auth, firebaseConfigError } from './firebaseApp';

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

const provider = createIdentityProvider();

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

export function formatGoogleAuthError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err || '');
  const lower = msg.toLowerCase();
  if (lower.includes('popup-blocked')) {
    return 'הדפדפן חסם את חלון ההתחברות הקופץ. אפשרו חלונות קופצים לאתר ונסו שוב.';
  }
  if (lower.includes('popup-closed-by-user')) {
    return 'חלון ההתחברות של Google נסגר לפני השלמת הכניסה. נסו שוב.';
  }
  if (lower.includes('cancelled-popup-request')) {
    return 'נפתחה בקשת התחברות חדשה. השלימו את הכניסה בחלון שנפתח.';
  }
  if (lower.includes('unauthorized-domain')) {
    const host = typeof window !== 'undefined' ? window.location.hostname : '';
    return `הדומיין "${host}" עדיין לא מאושר בהגדרות Firebase Authentication (Authorized domains).`;
  }
  if (lower.includes('operation-not-allowed')) {
    return 'התחברות Google עדיין לא מופעלת בהגדרות Firebase Authentication של הפרויקט.';
  }
  if (lower.includes('network-request-failed')) {
    return 'בעיית תקשורת בעת ההתחברות ל-Google. בדקו את החיבור לאינטרנט ונסו שוב.';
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
    const result = await signInWithPopup(auth, provider);
    return result.user;
  } catch (err) {
    throw new Error(formatGoogleAuthError(err));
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
