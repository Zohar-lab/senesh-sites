import React from 'react';
import { User } from 'firebase/auth';
import {
  BookOpen,
  FolderHeart,
  Gamepad2,
  LogIn,
  LogOut,
  ShieldCheck,
  Wand2,
} from 'lucide-react';
import { GuideSectionId } from '../../data/portalGuide';
import { PortalPage } from '../../types/portal';
import { sanitizeStudentDisplayName } from '../../utils/portalUtils';

interface StudentPortalShellProps {
  activePage: PortalPage;
  onNavigate: (page: PortalPage, sectionAnchor?: string) => void;
  user: User | null;
  isSigningIn: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  isAdminAuthorized: boolean;
  needsRevisionCount: number;
  myCreationsCount: number;
  onOpenGuide?: (sectionId: GuideSectionId) => void;
  children: React.ReactNode;
}

export const StudentPortalShell: React.FC<StudentPortalShellProps> = ({
  activePage,
  onNavigate,
  user,
  isSigningIn,
  onSignIn,
  onSignOut,
  isAdminAuthorized,
  needsRevisionCount,
  myCreationsCount,
  onOpenGuide,
  children,
}) => {
  const isPlayActive = activePage === 'home' || activePage === 'sites' || activePage === 'play';
  const isCreateActive = activePage === 'generator';
  const isLibraryActive = activePage === 'library';

  const shortName = user
    ? sanitizeStudentDisplayName(user.displayName || '') ||
      (user.email || '').split('@')[0] ||
      'מחובר/ת'
    : '';

  return (
    <div dir="rtl" className="min-h-screen flex flex-col bg-[#FAF8F4] text-stone-900">
      <header className="sticky top-0 z-30 bg-[#FAF8F4]/95 backdrop-blur-xs border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-16 py-2 flex flex-wrap items-center justify-between gap-4">
          {/* אזור 1: לוגו ושם הפורטל */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('home');
            }}
            className="font-display text-lg font-bold tracking-tight text-stone-900 hover:text-amber-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 rounded-md"
          >
            פורטל חנה סנש
          </a>

          {/* אזור 2: 3 כפתורי הניווט הגדולים לתלמידים */}
          <nav
            aria-label="ניווט תלמידים ראשי"
            className="flex items-center gap-2 sm:gap-3 overflow-x-auto max-w-full"
          >
            <button
              type="button"
              onClick={() => onNavigate('sites')}
              className={`min-h-11 inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-xl text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isPlayActive
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-white text-stone-800 border border-stone-200 hover:bg-stone-100'
              }`}
            >
              <Gamepad2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>לשחק</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('generator')}
              className={`min-h-11 inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-xl text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isCreateActive
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-white text-stone-800 border border-stone-200 hover:bg-stone-100'
              }`}
            >
              <Wand2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>ליצור משחק</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('library')}
              className={`min-h-11 inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-xl text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isLibraryActive
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-white text-stone-800 border border-stone-200 hover:bg-stone-100'
              }`}
            >
              <FolderHeart className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>היצירות שלי</span>
              {user && myCreationsCount > 0 && (
                <span
                  className={`text-xs font-semibold tabular-nums ${
                    isLibraryActive ? 'text-amber-100' : 'text-stone-500'
                  }`}
                >
                  ({myCreationsCount})
                </span>
              )}
              {needsRevisionCount > 0 && (
                <span
                  className={`text-xs font-bold tabular-nums ${
                    isLibraryActive ? 'text-amber-100' : 'text-rose-700'
                  }`}
                >
                  · {needsRevisionCount} לתיקון
                </span>
              )}
            </button>
          </nav>

          {/* אזור 3: הזדהות תלמיד וכניסת צוות צנועה */}
          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => void onSignOut()}
                title={`מחובר: ${user.email || ''} — התנתקות`}
                className="min-h-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-stone-700 hover:bg-stone-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0 text-stone-500" aria-hidden="true" />
                <span>{shortName}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={isSigningIn}
                onClick={() => void onSignIn().catch(() => {})}
                className="min-h-10 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-stone-800 hover:bg-stone-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                <span>{isSigningIn ? 'מתחבר...' : 'התחברות'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('admin')}
              title={isAdminAuthorized ? 'מעבר למסוף ניהול (/admin)' : 'כניסת צוות וניהול'}
              className="min-h-10 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-stone-500 hover:text-stone-900 hover:bg-stone-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>ניהול</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {children}
      </main>

      <footer id="about-portal" className="border-t border-stone-200 bg-white text-stone-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div className="space-y-1">
            <p className="font-display font-bold text-stone-900 text-sm">
              פורטל המשחקים והאתרים · בית הספר חנה סנש
            </p>
            <p className="text-stone-500">
              תוצרי תלמידים משיעורי המחשבים, החינוך הפיננסי והמצוינות · כיתות א׳–ו׳
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-stone-600">
            <button
              type="button"
              onClick={() => onNavigate('sites')}
              className="hover:text-stone-900 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              לשחק
            </button>
            <button
              type="button"
              onClick={() => onNavigate('generator')}
              className="hover:text-stone-900 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              ליצור משחק
            </button>
            <button
              type="button"
              onClick={() => onNavigate('library')}
              className="hover:text-stone-900 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              היצירות שלי
            </button>
            {onOpenGuide && (
              <button
                type="button"
                onClick={() => onOpenGuide('portal-overview')}
                className="inline-flex items-center gap-1 hover:text-stone-900 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                <span>מדריך</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="text-stone-500 hover:text-stone-900 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              ניהול
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
