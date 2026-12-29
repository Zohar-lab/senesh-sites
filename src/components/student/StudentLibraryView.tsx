import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertTriangle,
  Check,
  Clock,
  Copy,
  ExternalLink,
  FolderHeart,
  LogIn,
  MessageSquareText,
  Pencil,
  Play,
  Wand2,
} from 'lucide-react';
import { getCreationTrackConfig } from '../../data/magicGeneratorConfig';
import { isFirebaseConfigured } from '../../services/firebaseApp';
import {
  SavedGamePromptItem,
  StudentSiteItem,
  StudentWorkflowStatus,
} from '../../types/portal';
import { extractPortalGeneratedSiteId } from '../../utils/portalUtils';

interface StudentLibraryViewProps {
  user: User | null;
  isSigningIn: boolean;
  onSignIn: () => Promise<void>;
  prompts: SavedGamePromptItem[];
  isPromptsLoading: boolean;
  promptsError: string | null;
  userOwnedSites: StudentSiteItem[];
  onOpenSiteInPortal: (site: StudentSiteItem) => void;
  onPlayPortalSite?: (generatedSiteId: string, site?: StudentSiteItem) => void;
  onOpenPromptInGenerator: (prompt: SavedGamePromptItem) => void;
  onOpenNewGenerator: () => void;
}

interface UnifiedStudentCreation {
  id: string;
  title: string;
  status: StudentWorkflowStatus;
  grade: string;
  trackLabel: string;
  updatedAt?: string;
  teacherNote?: string;
  siteUrl?: string;
  site?: StudentSiteItem;
  prompt?: SavedGamePromptItem;
}

const TABS: Array<{ id: StudentWorkflowStatus; label: string }> = [
  { id: 'needs_revision', label: 'לתיקון' },
  { id: 'draft', label: 'טיוטות' },
  { id: 'pending', label: 'ממתין למורה' },
  { id: 'approved', label: 'מפורסם' },
];

export function mapSiteStatusToWorkflow(rawStatus?: string): StudentWorkflowStatus {
  const s = (rawStatus || '').trim();
  if (s === 'approved' || s === 'מאושר') return 'approved';
  if (s === 'needs_revision' || s === 'נדחה') return 'needs_revision';
  if (s === 'draft') return 'draft';
  return 'pending';
}

function formatDate(iso?: string): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('he-IL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export const StudentLibraryView: React.FC<StudentLibraryViewProps> = ({
  user,
  isSigningIn,
  onSignIn,
  prompts,
  isPromptsLoading,
  promptsError,
  userOwnedSites,
  onOpenSiteInPortal,
  onPlayPortalSite,
  onOpenPromptInGenerator,
  onOpenNewGenerator,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const unifiedItems = useMemo<UnifiedStudentCreation[]>(() => {
    const promptById = new Map<string, SavedGamePromptItem>();
    for (const p of prompts) {
      promptById.set(p.id, p);
    }

    const linkedPromptIds = new Set<string>();
    const items: UnifiedStudentCreation[] = [];

    for (const site of userOwnedSites) {
      const linkedPrompt = site.sourcePromptId
        ? promptById.get(site.sourcePromptId)
        : undefined;
      if (linkedPrompt) {
        linkedPromptIds.add(linkedPrompt.id);
      }

      const track = getCreationTrackConfig(
        linkedPrompt?.creationType || linkedPrompt?.wizardState?.creationType
      );

      items.push({
        id: `site-${site.id}`,
        title: site.title,
        status: mapSiteStatusToWorkflow(site.status),
        grade: site.grade || linkedPrompt?.className || "ג'-ד'",
        trackLabel: linkedPrompt ? track.title : site.category,
        updatedAt: site.createdAt,
        teacherNote: site.teacherNote,
        siteUrl: site.siteUrl,
        site,
        prompt: linkedPrompt,
      });
    }

    // פרומפטים שעדיין לא נשלחו כאתר מופיעים תחת "טיוטות"
    for (const prompt of prompts) {
      if (linkedPromptIds.has(prompt.id)) continue;
      const track = getCreationTrackConfig(
        prompt.creationType || prompt.wizardState?.creationType
      );
      items.push({
        id: `prompt-${prompt.id}`,
        title: prompt.gameName || prompt.promptName,
        status: 'draft',
        grade: prompt.className || "ג'-ד'",
        trackLabel: track.title,
        updatedAt: prompt.updatedAt || prompt.createdAt,
        siteUrl: prompt.createdSiteUrl || undefined,
        prompt,
      });
    }

    return items.sort(
      (a, b) => Date.parse(b.updatedAt || '') - Date.parse(a.updatedAt || '')
    );
  }, [prompts, userOwnedSites]);

  const counts = useMemo<Record<StudentWorkflowStatus, number>>(() => {
    const c: Record<StudentWorkflowStatus, number> = {
      needs_revision: 0,
      draft: 0,
      pending: 0,
      approved: 0,
    };
    for (const item of unifiedItems) {
      c[item.status] += 1;
    }
    return c;
  }, [unifiedItems]);

  const [activeTab, setActiveTab] = useState<StudentWorkflowStatus>(() =>
    counts.needs_revision > 0 ? 'needs_revision' : 'draft'
  );

  // אם יש פריט במצב needs_revision, לשונית "לתיקון" נפתחת אוטומטית כברירת מחדל
  useEffect(() => {
    if (counts.needs_revision > 0) {
      setActiveTab('needs_revision');
    }
  }, [counts.needs_revision]);

  const visibleItems = useMemo(
    () => unifiedItems.filter((item) => item.status === activeTab),
    [unifiedItems, activeTab]
  );

  const handleCopyPrompt = async (itemId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(itemId);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === itemId ? null : curr));
      }, 2000);
    } catch {
      // ignore clipboard error
    }
  };

  if (!isFirebaseConfigured) {
    return (
      <section dir="rtl" className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center space-y-3">
          <AlertTriangle className="w-8 h-8 text-amber-600 mx-auto" aria-hidden="true" />
          <h1 className="font-display text-xl font-bold text-stone-900">
            שירות הענן אינו מוגדר בסביבה זו
          </h1>
          <p className="text-sm text-stone-600">
            עדיין אפשר לתכנן משחקים ופרומפטים באשף היצירה ולהעתיק אותם.
          </p>
          <button
            type="button"
            onClick={onOpenNewGenerator}
            className="min-h-11 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold cursor-pointer"
          >
            <Wand2 className="w-4 h-4" aria-hidden="true" />
            <span>מעבר ליצירת משחק</span>
          </button>
        </div>
      </section>
    );
  }

  if (!user) {
    return (
      <section dir="rtl" className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-stone-200 rounded-2xl p-8 text-center space-y-4">
          <FolderHeart className="w-10 h-10 text-amber-600 mx-auto" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-stone-900">
            היצירות שלי
          </h1>
          <p className="text-sm text-stone-600 max-w-md mx-auto leading-relaxed">
            התחברו עם חשבון Google שלכם כדי לראות את כל הטיוטות, הפריטים שהוחזרו לתיקון מהמורה והאתרים שפורסמו.
          </p>
          <button
            type="button"
            disabled={isSigningIn}
            onClick={() => void onSignIn().catch(() => {})}
            className="min-h-11 inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            <span>{isSigningIn ? 'מתחבר...' : 'התחברות עם Google'}</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section dir="rtl" className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
            היצירות שלי
          </h1>
          <p className="text-sm text-stone-600 mt-1">
            טיוטות מהאשף, יצירות ממתינות לאישור, משובי מורה ותוצרים מפורסמים במקום אחד.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNewGenerator}
          className="min-h-11 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Wand2 className="w-4 h-4" aria-hidden="true" />
          <span>יצירה חדשה</span>
        </button>
      </div>

      {/* 4 לשוניות סטטוס */}
      <div
        role="tablist"
        aria-label="סינון יצירות לפי סטטוס"
        className="flex flex-wrap items-center gap-1.5 p-1.5 bg-stone-200/70 rounded-xl w-fit max-w-full"
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const count = counts[tab.id];
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-10 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <span>{tab.label}</span>
              <span className="tabular-nums text-xs text-stone-500">({count})</span>
            </button>
          );
        })}
      </div>

      {promptsError && (
        <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-900">
          {promptsError}
        </div>
      )}

      {isPromptsLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-28 bg-white border border-stone-200 rounded-2xl animate-pulse"
            />
          ))}
        </div>
      ) : visibleItems.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center space-y-3">
          <Clock className="w-8 h-8 text-stone-400 mx-auto" aria-hidden="true" />
          <p className="text-base font-bold text-stone-800">
            אין כרגע יצירות בלשונית &quot;{TABS.find((t) => t.id === activeTab)?.label}&quot;
          </p>
          <p className="text-sm text-stone-500">
            אפשר להתחיל יצירה חדשה באשף או לעבור בין הלשוניות למעלה.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleItems.map((item) => {
            const generatedId = extractPortalGeneratedSiteId(item.siteUrl);
            const isPendingPlaceholder = Boolean(
              item.siteUrl && item.siteUrl.includes('pending-review')
            );
            const hasPlayableUrl = Boolean(item.siteUrl && !isPendingPlaceholder);

            return (
              <article
                key={item.id}
                className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <h2 className="font-display text-lg font-bold text-stone-900">
                      {item.title}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                      <span>{item.trackLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span>כיתה {item.grade}</span>
                      {item.updatedAt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{formatDate(item.updatedAt)}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {item.prompt && (
                      <button
                        type="button"
                        onClick={() => onOpenPromptInGenerator(item.prompt!)}
                        className="min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {item.status === 'needs_revision'
                            ? 'תקן ושלח מחדש'
                            : 'המשך עריכה באשף'}
                        </span>
                      </button>
                    )}

                    {item.prompt && (
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyPrompt(item.id, item.prompt!.promptText)
                        }
                        className="min-h-10 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {copiedId === item.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{copiedId === item.id ? 'הועתק' : 'העתק פרומפט'}</span>
                      </button>
                    )}

                    {hasPlayableUrl && item.site && item.status === 'approved' && (
                      <button
                        type="button"
                        onClick={() => onOpenSiteInPortal(item.site!)}
                        className="min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-900 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                        <span>פתח בפורטל</span>
                      </button>
                    )}

                    {hasPlayableUrl && generatedId && onPlayPortalSite && (
                      <button
                        type="button"
                        onClick={() => onPlayPortalSite(generatedId, item.site)}
                        className="min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-100 text-stone-800 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>שחק עכשיו</span>
                      </button>
                    )}

                    {hasPlayableUrl && !generatedId && item.siteUrl && (
                      <a
                        href={item.siteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-100 text-stone-800 text-xs font-semibold whitespace-nowrap shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>קישור לאתר</span>
                      </a>
                    )}
                  </div>
                </div>

                {/* הערת המורה מוצגת ישירות כאשר היצירה הוחזרה לתיקון */}
                {item.status === 'needs_revision' && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 flex items-start gap-2.5 text-xs sm:text-sm text-rose-950">
                    <MessageSquareText
                      className="w-4 h-4 text-rose-700 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div className="space-y-0.5">
                      <p className="font-bold text-rose-900">הערת המורה לתיקון:</p>
                      <p className="leading-relaxed">
                        {item.teacherNote?.trim() ||
                          'יש לעבור על היצירה באשף, לשפר לפי ההנחיות ולשלוח מחדש לאישור.'}
                      </p>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
