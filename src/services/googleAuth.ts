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
export const SCOPES = ['https://www.googleapis.com/auth/drive.file'] as const;

// טוקן הגישה ל-Google Drive נשמר בזיכרון בלבד (לעולם לא ב-localStorage / sessionStorage)
let inMemoryDriveAccessToken: string | null = null;
let inMemoryDriveTokenEmail: string | null = null;

function createGoogleProvider(options?: { orgOnlyHint?: boolean }): GoogleAuthProvider {
  const p = new GoogleAuthProvider();
  for (const scope of SCOPES) {
    p.addScope(scope);
  }
  const customParams: Record<string, string> = {
    prompt: 'select_account',
  };
  if (options?.orgOnlyHint) {
    customParams.hd = 'edu-haifa.org.il';
  }
  p.setCustomParameters(customParams);
  return p;
}

const provider = createGoogleProvider();
const orgDriveProvider = createGoogleProvider({ orgOnlyHint: true });

export function isOrgAccountEmail(email?: string | null): boolean {
  return (email || '').trim().toLowerCase().endsWith(ORG_EMAIL_DOMAIN);
}

export function clearInMemoryDriveAccessToken(): void {
  inMemoryDriveAccessToken = null;
  inMemoryDriveTokenEmail = null;
}

export function getInMemoryDriveAccessToken(expectedEmail?: string | null): string | null {
  if (!inMemoryDriveAccessToken) return null;
  if (
    expectedEmail &&
    inMemoryDriveTokenEmail &&
    expectedEmail.trim().toLowerCase() !== inMemoryDriveTokenEmail.trim().toLowerCase()
  ) {
    return null;
  }
  return inMemoryDriveAccessToken;
}

export const initAuth = (onUserChanged?: (user: User | null) => void) => {
  if (!auth) {
    clearInMemoryDriveAccessToken();
    onUserChanged?.(null);
    return () => {};
  }

  return onAuthStateChanged(auth, (user: User | null) => {
    if (!user) {
      clearInMemoryDriveAccessToken();
    } else if (
      inMemoryDriveTokenEmail &&
      user.email &&
      inMemoryDriveTokenEmail.toLowerCase() !== user.email.trim().toLowerCase()
    ) {
      clearInMemoryDriveAccessToken();
    }
    onUserChanged?.(user);
  });
};

export const googleSignIn = async (options?: { orgHint?: boolean }): Promise<User> => {
  if (!auth) {
    throw new Error(firebaseConfigError || 'חיבור Firebase אינו זמין בסביבה זו.');
  }

  const chosenProvider = options?.orgHint ? orgDriveProvider : provider;
  const result = await signInWithPopup(auth, chosenProvider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (credential?.accessToken) {
    inMemoryDriveAccessToken = credential.accessToken;
    inMemoryDriveTokenEmail = (result.user.email || '').trim().toLowerCase() || null;
  } else {
    clearInMemoryDriveAccessToken();
  }
  return result.user;
};

/**
 * מוודא שיש טוקן חי בזיכרון עבור Google Drive בחשבון הארגוני (@edu-haifa.org.il).
 * אם המשתמש לא מחובר לחשבון ארגוני או שטוקן הזיכרון פג — פותח חלון התחברות ומבקש הרשאת Drive.
 */
export const requestOrgDriveAccessToken = async (
  forceRefresh = false
): Promise<{ user: User; accessToken: string }> => {
  if (!auth) {
    throw new Error(firebaseConfigError || 'חיבור Firebase אינו זמין בסביבה זו.');
  }

  const currentUser = auth.currentUser;
  const currentEmail = (currentUser?.email || '').trim().toLowerCase();

  if (
    !forceRefresh &&
    currentUser &&
    isOrgAccountEmail(currentEmail) &&
    inMemoryDriveAccessToken &&
    (!inMemoryDriveTokenEmail || inMemoryDriveTokenEmail === currentEmail)
  ) {
    return {
      user: currentUser,
      accessToken: inMemoryDriveAccessToken,
    };
  }

  const result = await signInWithPopup(auth, orgDriveProvider);
  const signedEmail = (result.user.email || '').trim().toLowerCase();
  if (!isOrgAccountEmail(signedEmail)) {
    clearInMemoryDriveAccessToken();
    throw new Error(
      `התחברתם עם "${signedEmail || 'חשבון לא מזוהה'}". לשמירה ב-Google Drive הארגוני יש לבחור חשבון בית-ספרי (${ORG_EMAIL_DOMAIN}).`
    );
  }

  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (!credential?.accessToken) {
    clearInMemoryDriveAccessToken();
    throw new Error('לא התקבלה הרשאת גישה ל-Google Drive. נסו להתחבר מחדש ולאשר את השמירה.');
  }

  inMemoryDriveAccessToken = credential.accessToken;
  inMemoryDriveTokenEmail = signedEmail;

  return {
    user: result.user,
    accessToken: credential.accessToken,
  };
};

export const logout = async () => {
  clearInMemoryDriveAccessToken();
  if (auth) {
    await auth.signOut();
  }
};

export function isSuperAdminEmail(email?: string | null): boolean {
  return (email || '').trim().toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();
}
