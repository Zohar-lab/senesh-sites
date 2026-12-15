import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FolderOpen,
  Gamepad2,
  Globe,
  LogOut,
  Play,
  PlusCircle,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { getCreationTrackConfig } from '../data/magicGeneratorConfig';
import { isFirebaseConfigured } from '../services/firebaseApp';
import { SavedGamePromptItem, StudentSiteItem } from '../types/portal';
import { extractPortalGeneratedSiteId } from '../utils/portalUtils';
import {
  buildStudentProducedSites,
  getStudentSiteStatusMeta,
  resolvePromptSiteMatch,
} from '../utils/studentLibraryUtils';
import { GoogleSignInButton } from './GoogleSignInButton';

interface StudentLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  isSigningIn: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  prompts: SavedGamePromptItem[];
  isPromptsLoading: boolean;
  promptsError: string | null;
  userOwnedSites: StudentSiteItem[];
  approvedSites: StudentSiteItem[];
  onOpenSiteInPortal: (site: StudentSiteItem) => void;
  onPlayPortalSite?: (generatedSiteId: string, site?: StudentSiteItem) => void;
  onOpenPromptInGenerator: (prompt: SavedGamePromptItem) => void;
  onOpenNewGenerator: () => void;
  onOpenSubmitSite: () => void;
}

type LibraryViewTab = 'all' | 'prompts' | 'sites';

function formatHebrewDate(isoString?: string): string {
  if (!isoString) return '';
  try {
    return new Date(isoString).toLocaleDateString('he-IL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export const StudentLibraryModal: React.FC<StudentLibraryModalProps> = ({
  isOpen,
  onClose,
  user,
  isSigningIn,
  onSignIn,
  onSignOut,
  prompts,
  isPromptsLoading,
  promptsError,
  userOwnedSites,
  approvedSites,
  onOpenSiteInPortal,
  onPlayPortalSite,
  onOpenPromptInGenerator,
  onOpenNewGenerator,
  onOpenSubmitSite,
}) => {
  const [viewTab, setViewTab] = useState<LibraryViewTab>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const producedSites = useMemo(
    () => buildStudentProducedSites(prompts, userOwnedSites, approvedSites),
    [prompts, userOwnedSites, approvedSites]
  );

  const stats = useMemo(() => {
    const producedPromptsCount = prompts.filter(
      (p) => p.productionStatus === 'הופק' || Boolean(p.createdSiteUrl)
    ).length;
    return {
      totalPrompts: prompts.length,
      producedPrompts: producedPromptsCount,
      totalSites: producedSites.length,
    };
  }, [prompts, producedSites]);

  if (!isOpen) return null;

  const handleSignInClick = async () => {
    setAuthError(null);
    try {
      await onSignIn();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'לא הצלחנו להתחבר לחשבון Google כרגע.'
      );
    }
  };

  const handleCopyPrompt = async (item: SavedGamePromptItem) => {
    try {
      await navigator.clipboard.writeText(item.promptText);
      setCopiedId(item.id);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === item.id ? null : curr));
      }, 2000);
    } catch {
      // Fallback: prompt remains viewable/downloadable
    }
  };

  const handleDownloadTxt = (item: SavedGamePromptItem) => {
    const rawName = (item.promptName || item.gameName || 'magic-prompt').trim();
    const safeName = rawName.replace(/[^a-zA-Z0-9\u0590-\u05FF_-]/g, '_') || 'prompt';
    const blob = new Blob([item.promptText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeName}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const userEmail = (user?.email || '').trim().toLowerCase();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-library-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-0 sm:p-4"
    >
      <div className="bg-[#101b22] text-slate-100 border-2 border-cyan-400 sm:rounded-3xl max-w-4xl w-full h-[100dvh] sm:h-auto sm:max-h-[90vh] flex flex-col shadow-[0_0_40px_rgba(34,211,238,0.25)] overflow-hidden">
        {/* כותרת עליונה */}
        <div className="flex items-start justify-between gap-3 px-4 sm:px-6 py-4 bg-slate-950 border-b-2 border-cyan-400/60 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-cyan-400 text-slate-950 flex items-center justify-center shrink-0 shadow-[3px_3px_0px_#ec4899]">
              <FolderOpen className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="student-library-modal-title"
                className="font-display text-lg sm:text-xl font-black text-lime-300"
              >
                ספריית הפרומטים והאתרים שלי
              </h2>
              <p className="text-xs text-slate-300 truncate">
                {user
                  ? `מחובר/ת כעת: ${user.displayName ? `${user.displayName} · ` : ''}${userEmail}`
                  : 'התחברו עם חשבון Google כדי לראות את כל הפרומטים והאתרים שהופקו עבורכם'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">התנתקות</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="סגירת ספריית הפרומטים והאתרים שלי"
              className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* גוף החלון */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {!isFirebaseConfigured ? (
            <div className="rounded-2xl bg-amber-400/15 border border-amber-400/60 p-5 text-center space-y-3">
              <AlertTriangle className="w-8 h-8 text-amber-300 mx-auto" aria-hidden="true" />
              <p className="text-sm font-bold text-amber-100">
                שירות הענן (Firebase) אינו מוגדר בסביבה זו כרגע. ניתן להשתמש במחולל קסם ולשמור פרומפטים מקומית בדפדפן.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenNewGenerator();
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-lime-400 hover:bg-lime-300 text-slate-950 font-black text-xs cursor-pointer"
              >
                <Gamepad2 className="w-4 h-4" aria-hidden="true" />
                <span>מעבר למחולל קסם</span>
              </button>
            </div>
          ) : !user ? (
            <div className="rounded-3xl bg-[#0b1116] border-2 border-cyan-400/50 p-6 sm:p-8 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-lime-400/20 border border-lime-400 text-lime-300 flex items-center justify-center">
                <Sparkles className="w-7 h-7" aria-hidden="true" />
              </div>
              <div className="space-y-2 max-w-lg mx-auto">
                <h3 className="text-lg sm:text-xl font-black text-white">
                  רוצים לראות את כל הפרומטים והאתרים שלכם במקום אחד?
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  התחברו עם חשבון Google הבית-ספרי שלכם כדי לצפות בכל הפרומטים ששמרתם במחולל קסם, לבדוק האם הפרומפט כבר הופק לאתר חי, ולפתוח בקליק את הקישורים לאתרים שנוצרו עבורכם!
                </p>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="max-w-md mx-auto p-3 rounded-xl bg-rose-950/80 border border-rose-500 text-rose-100 text-xs font-bold"
                >
                  {authError}
                </div>
              )}

              <div className="pt-1 flex flex-wrap items-center justify-center gap-3">
                <GoogleSignInButton
                  onClick={() => void handleSignInClick()}
                  disabled={isSigningIn}
                  label={isSigningIn ? 'מתחבר...' : 'התחברות עם Google'}
                />
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenNewGenerator();
                  }}
                  className="min-h-11 inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-600 font-extrabold text-xs sm:text-sm cursor-pointer"
                >
                  <Gamepad2 className="w-4 h-4" aria-hidden="true" />
                  <span>פתיחת מחולל קסם</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {!user.emailVerified && (
                <div
                  role="alert"
                  className="p-3.5 rounded-2xl bg-amber-400/15 border border-amber-400 text-amber-100 text-xs font-bold flex items-center gap-2"
                >
                  <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                  <span>
                    כתובת המייל בחשבון זה אינה מסומנת כמאומתת (emailVerified), ולכן שמירה בענן עשויה להיות חסומה.
                  </span>
                </div>
              )}

              {promptsError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-2xl bg-rose-950/80 border border-rose-500 text-rose-100 text-xs font-bold flex items-center gap-2"
                >
                  <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0" aria-hidden="true" />
                  <span>{promptsError}</span>
                </div>
              )}

              {/* פס סיכום מהיר וכפתורי פעולה */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0b1116] border border-slate-800 rounded-2xl p-3.5">
                <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
                  <div className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 tabular-nums">
                    <strong className="text-lime-300 font-black ms-1">{stats.totalPrompts}</strong>
                    <span className="text-slate-300">פרומפטים שמורים</span>
                  </div>
                  <div className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 tabular-nums">
                    <strong className="text-emerald-300 font-black ms-1">{stats.producedPrompts}</strong>
                    <span className="text-slate-300">הופקו לאתר</span>
                  </div>
                  <div className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 tabular-nums">
                    <strong className="text-cyan-300 font-black ms-1">{stats.totalSites}</strong>
                    <span className="text-slate-300">אתרים מקושרים/מוגשים</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenNewGenerator();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs cursor-pointer"
                  >
                    <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>יצירת פרומפט חדש</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSubmitSite();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-lime-400 hover:bg-lime-300 text-slate-950 font-black text-xs cursor-pointer"
                  >
                    <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>הגשת אתר חדש</span>
                  </button>
                </div>
              </div>

              {/* בחירת תצוגה: הכל יחד / פרומפטים בלבד / אתרים בלבד */}
              <div
                role="tablist"
                aria-label="חלקי הספרייה האישית"
                className="flex flex-wrap gap-2 border-b border-slate-800 pb-3"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewTab === 'all'}
                  onClick={() => setViewTab('all')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black border cursor-pointer transition-colors ${
                    viewTab === 'all'
                      ? 'bg-cyan-400 text-slate-950 border-cyan-400'
                      : 'bg-[#0b1116] text-slate-300 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  הכול ({stats.totalPrompts + stats.totalSites})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewTab === 'prompts'}
                  onClick={() => setViewTab('prompts')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black border cursor-pointer transition-colors ${
                    viewTab === 'prompts'
                      ? 'bg-lime-400 text-slate-950 border-lime-400'
                      : 'bg-[#0b1116] text-slate-300 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  הפרומפטים שלי ({stats.totalPrompts})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={viewTab === 'sites'}
                  onClick={() => setViewTab('sites')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black border cursor-pointer transition-colors ${
                    viewTab === 'sites'
                      ? 'bg-emerald-400 text-slate-950 border-emerald-400'
                      : 'bg-[#0b1116] text-slate-300 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  האתרים שהופקו והוגשו ({stats.totalSites})
                </button>
              </div>

              {/* חלק 1: האתרים שהופקו והוגשו עבור התלמיד */}
              {(viewTab === 'all' || viewTab === 'sites') && (
                <section aria-labelledby="student-sites-heading" className="space-y-3">
                  <h3
                    id="student-sites-heading"
                    className="text-sm sm:text-base font-black text-emerald-300 flex items-center gap-2"
                  >
                    <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>האתרים שהופקו עבורי והאתרים שהגשתי ({producedSites.length})</span>
                  </h3>

                  {producedSites.length === 0 ? (
                    <div className="p-5 rounded-2xl bg-[#0b1116] border border-slate-800 text-xs sm:text-sm text-slate-400 text-center">
                      עדיין לא הופקו או הוגשו אתרים המקושרים לחשבון זה. כשתלמידים שומרים פרומפט והמורה מפיק אותו (או כשמגישים אתר Google Sites חדש), האתר יופיע כאן עם סטטוס וקישור ישיר!
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {producedSites.map((entry) => {
                        const statusMeta = getStudentSiteStatusMeta(entry.status);
                        const trackLabel = entry.creationType
                          ? getCreationTrackConfig(entry.creationType).shortLabel
                          : null;

                        return (
                          <div
                            key={entry.key}
                            className="p-4 rounded-2xl bg-[#0b1116] border border-slate-800 hover:border-emerald-400/50 space-y-2.5 flex flex-col justify-between"
                          >
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-black text-sm text-white">
                                  {entry.title}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[11px] font-black ${statusMeta.badgeClass}`}
                                >
                                  {statusMeta.label}
                                </span>
                              </div>

                              <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-x-2">
                                {trackLabel && (
                                  <span className="text-cyan-300 font-bold">{trackLabel}</span>
                                )}
                                {entry.grade && <span>כיתה/שכבה: {entry.grade}</span>}
                                {entry.sourcePrompt && (
                                  <span>מפרומפט: &quot;{entry.sourcePrompt.promptName}&quot;</span>
                                )}
                                {entry.createdAt && (
                                  <span>{formatHebrewDate(entry.createdAt)}</span>
                                )}
                              </div>

                              {entry.siteUrl && (
                                <a
                                  href={entry.siteUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  dir="ltr"
                                  className="block text-[11px] font-mono text-cyan-300 hover:underline truncate"
                                >
                                  {entry.siteUrl}
                                </a>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              {(() => {
                                const portalGenId = extractPortalGeneratedSiteId(entry.siteUrl);
                                if (portalGenId && onPlayPortalSite) {
                                  return (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onClose();
                                        onPlayPortalSite(portalGenId, entry.portalSite);
                                      }}
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-lime-400 hover:bg-lime-300 text-slate-950 font-black text-xs cursor-pointer"
                                    >
                                      <Play className="w-3.5 h-3.5 fill-slate-950" aria-hidden="true" />
                                      <span>הפעל אתר בפורטל</span>
                                    </button>
                                  );
                                }
                                return null;
                              })()}
                              {entry.portalSite && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onClose();
                                    onOpenSiteInPortal(entry.portalSite!);
                                  }}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-lime-300 border border-slate-700 font-black text-xs cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>צפה בכרטיסייה ומשובים</span>
                                </button>
                              )}
                              {entry.siteUrl && !extractPortalGeneratedSiteId(entry.siteUrl) && (
                                <a
                                  href={entry.siteUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-400/15 hover:bg-cyan-400/25 text-cyan-300 border border-cyan-400/50 font-black text-xs"
                                >
                                  <span>פתח קישור ישיר</span>
                                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}

              {/* חלק 2: הפרומפטים השמורים של התלמיד */}
              {(viewTab === 'all' || viewTab === 'prompts') && (
                <section aria-labelledby="student-prompts-heading" className="space-y-3">
                  <h3
                    id="student-prompts-heading"
                    className="text-sm sm:text-base font-black text-lime-300 flex items-center gap-2"
                  >
                    <Wand2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>הפרומפטים השמורים שלי ({prompts.length})</span>
                  </h3>

                  {isPromptsLoading && prompts.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">
                      טוען את הפרומפטים שלך...
                    </div>
                  ) : prompts.length === 0 ? (
                    <div className="p-5 rounded-2xl bg-[#0b1116] border border-slate-800 text-xs sm:text-sm text-slate-400 text-center space-y-2">
                      <p>עדיין לא שמרת פרומפטים בענן בחשבון זה.</p>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenNewGenerator();
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-lime-400 hover:bg-lime-300 text-slate-950 font-black text-xs cursor-pointer"
                      >
                        <Gamepad2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>צרו את הפרומפט הראשון במחולל קסם</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {prompts.map((item) => {
                        const title = item.promptName || item.gameName || 'ללא שם';
                        const track = getCreationTrackConfig(
                          item.creationType || item.wizardState?.creationType
                        );
                        const match = resolvePromptSiteMatch(
                          item,
                          userOwnedSites,
                          approvedSites
                        );
                        const isProduced =
                          item.productionStatus === 'הופק' || Boolean(match.siteUrl);
                        const siteStatusMeta = match.siteStatus
                          ? getStudentSiteStatusMeta(match.siteStatus)
                          : null;

                        return (
                          <div
                            key={item.id}
                            className="p-4 rounded-2xl bg-[#0b1116] border border-slate-800 hover:border-cyan-400/40 space-y-2.5"
                          >
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-black text-sm sm:text-base text-lime-300">
                                    {title}
                                  </span>
                                  <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-black ${
                                      isProduced
                                        ? 'bg-emerald-400 text-slate-950'
                                        : 'bg-amber-400 text-slate-950'
                                    }`}
                                  >
                                    {isProduced ? (
                                      <>
                                        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                                        <span>הופק</span>
                                      </>
                                    ) : (
                                      <>
                                        <Clock className="w-3 h-3" aria-hidden="true" />
                                        <span>ממתין להפקה</span>
                                      </>
                                    )}
                                  </span>
                                  {siteStatusMeta && (
                                    <span
                                      className={`px-2 py-0.5 rounded-md text-[11px] font-black ${siteStatusMeta.badgeClass}`}
                                    >
                                      {siteStatusMeta.label}
                                    </span>
                                  )}
                                </div>

                                <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-x-2">
                                  <span className="text-cyan-300 font-bold">{track.shortLabel}</span>
                                  <span>·</span>
                                  <span>יוצר/ת: {item.creatorFirstName}</span>
                                  <span>·</span>
                                  <span>כיתה {item.className}</span>
                                  <span>·</span>
                                  <span>{formatHebrewDate(item.updatedAt || item.createdAt)}</span>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onClose();
                                    onOpenPromptInGenerator(item);
                                  }}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-xs cursor-pointer"
                                >
                                  <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>פתח במחולל</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleCopyPrompt(item)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs cursor-pointer"
                                >
                                  {copiedId === item.id ? (
                                    <>
                                      <Check className="w-3 h-3 text-lime-300" aria-hidden="true" />
                                      <span>הועתק</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3 h-3" aria-hidden="true" />
                                      <span>העתק</span>
                                    </>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadTxt(item)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-lime-300 font-bold text-xs cursor-pointer"
                                >
                                  <Download className="w-3 h-3" aria-hidden="true" />
                                  <span>TXT</span>
                                </button>
                              </div>
                            </div>

                            {match.siteUrl && (
                              <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                                <span
                                  dir="ltr"
                                  className="text-xs font-mono text-cyan-300 truncate max-w-full"
                                >
                                  {extractPortalGeneratedSiteId(match.siteUrl)
                                    ? `#/play/${extractPortalGeneratedSiteId(match.siteUrl)}`
                                    : match.siteUrl}
                                </span>
                                <div className="flex flex-wrap items-center gap-2">
                                  {(() => {
                                    const portalGenId = extractPortalGeneratedSiteId(match.siteUrl);
                                    if (portalGenId && onPlayPortalSite) {
                                      return (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            onClose();
                                            onPlayPortalSite(portalGenId, match.portalSite);
                                          }}
                                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-lime-400 hover:bg-lime-300 text-slate-950 font-black text-xs cursor-pointer"
                                        >
                                          <Play className="w-3 h-3 fill-slate-950" aria-hidden="true" />
                                          <span>הפעל בפורטל</span>
                                        </button>
                                      );
                                    }
                                    return null;
                                  })()}
                                  {match.portalSite && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onClose();
                                        onOpenSiteInPortal(match.portalSite!);
                                      }}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-lime-300 border border-slate-700 font-black text-xs cursor-pointer"
                                    >
                                      <span>כרטיסייה ומשובים</span>
                                    </button>
                                  )}
                                  {!extractPortalGeneratedSiteId(match.siteUrl) && (
                                    <a
                                      href={match.siteUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-400/15 hover:bg-cyan-400/25 text-cyan-300 border border-cyan-400/50 text-xs font-black"
                                    >
                                      <span>פתח אתר</span>
                                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                    </a>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
