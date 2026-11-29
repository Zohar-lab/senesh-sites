import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  GraduationCap,
  Lightbulb,
  ListTree,
  Search,
  Users,
  X,
} from 'lucide-react';
import {
  GUIDE_GROUPS,
  GuideSectionId,
  PORTAL_GUIDE_SECTIONS,
  PortalGuideSection,
} from '../data/portalGuide';

type GuideRoleMode = 'student' | 'teacher';

const GUIDE_MODE_STORAGE_KEY = 'senesh_guide_mode_v1';

const getInitialGuideMode = (): GuideRoleMode => {
  try {
    const saved = window.localStorage.getItem(GUIDE_MODE_STORAGE_KEY);
    return saved === 'teacher' ? 'teacher' : 'student';
  } catch {
    return 'student';
  }
};

interface PortalGuideModalProps {
  isOpen: boolean;
  targetSectionId: GuideSectionId | null;
  onClose: () => void;
}

export const PortalGuideModal: React.FC<PortalGuideModalProps> = ({
  isOpen,
  targetSectionId,
  onClose,
}) => {
  const [viewMode, setViewMode] = useState<GuideRoleMode>(getInitialGuideMode);
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedId, setHighlightedId] = useState<GuideSectionId | null>(null);
  const [isMobileIndexOpen, setIsMobileIndexOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const sectionRefs = useRef<Partial<Record<GuideSectionId, HTMLElement | null>>>({});

  const persistViewMode = (mode: GuideRoleMode) => {
    setViewMode(mode);
    try {
      window.localStorage.setItem(GUIDE_MODE_STORAGE_KEY, mode);
    } catch {
      // התעלם משגיאות אחסון מקומי בדפדפן פרטי
    }
  };

  // בכל פתיחה דרך כפתור (i) ייעודי: מוודאים שהסעיף קיים במצב הנוכחי (אחרת מחליפים למצב המתאים), גוללים ומדגישים
  useEffect(() => {
    if (!isOpen) return;
    setIsMobileIndexOpen(false);

    if (targetSectionId) {
      const targetSec = PORTAL_GUIDE_SECTIONS.find((s) => s.id === targetSectionId);
      if (targetSec && !targetSec.audienceTags.includes(viewMode)) {
        const autoMode: GuideRoleMode = targetSec.audienceTags.includes('teacher')
          ? 'teacher'
          : 'student';
        persistViewMode(autoMode);
      }
      setSearchQuery('');
      setHighlightedId(targetSectionId);

      const timer = window.setTimeout(() => {
        const el = sectionRefs.current[targetSectionId];
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);

      return () => window.clearTimeout(timer);
    }

    setHighlightedId(null);
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, targetSectionId]);

  // חסימת Escape בשכבת capture כדי שסגירת המדריך לא תסגור מודאל אחר מתחתיו
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isOpen, onClose]);

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return PORTAL_GUIDE_SECTIONS.filter((sec) => {
      if (!sec.audienceTags.includes(viewMode)) {
        return false;
      }

      if (!q) return true;

      const roleFields =
        viewMode === 'student'
          ? [
              sec.studentTitle,
              sec.studentSummary,
              sec.studentTips.join(' '),
              (sec.studentExamples || []).map((e) => `${e.title} ${e.body}`).join(' '),
            ]
          : [sec.teacherTitle, sec.teacherRationale, sec.teacherClassroomTips.join(' ')];

      const haystack = [
        sec.title,
        sec.shortTitle,
        sec.groupLabel,
        sec.keywords.join(' '),
        ...roleFields,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [viewMode, searchQuery]);

  const groupedSections = useMemo(() => {
    const map = new Map<string, PortalGuideSection[]>();
    for (const group of GUIDE_GROUPS) {
      const items = filteredSections.filter((s) => s.group === group.id);
      if (items.length > 0) {
        map.set(group.id, items);
      }
    }
    return map;
  }, [filteredSections]);

  if (!isOpen) return null;

  const jumpToSection = (sectionId: GuideSectionId) => {
    setHighlightedId(sectionId);
    setIsMobileIndexOpen(false);
    requestAnimationFrame(() => {
      const el = sectionRefs.current[sectionId];
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const isTeacherMode = viewMode === 'teacher';

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-0 sm:p-4 bg-slate-950/80 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="portal-guide-title"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        className={`w-full max-w-6xl h-[100dvh] sm:h-[90vh] flex flex-col bg-white sm:border-2 border-slate-950 rounded-none sm:rounded-2xl overflow-hidden transition-shadow ${
          isTeacherMode ? 'sm:shadow-[8px_8px_0px_#6366f1]' : 'sm:shadow-[8px_8px_0px_#a3e635]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* כותרת המדריך המותאמת למצב תלמיד או מורה */}
        <div
          className={`flex items-center justify-between gap-3 px-3 sm:px-5 py-2.5 sm:py-3.5 bg-slate-950 text-white border-b-2 shrink-0 ${
            isTeacherMode ? 'border-indigo-400' : 'border-cyan-400'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg text-slate-950 inline-flex items-center justify-center shrink-0 ${
                isTeacherMode ? 'bg-indigo-400' : 'bg-cyan-400'
              }`}
            >
              {isTeacherMode ? (
                <GraduationCap className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
              ) : (
                <BookOpen className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="portal-guide-title"
                className="font-display text-sm sm:text-lg font-black text-white truncate"
              >
                {isTeacherMode ? 'מדריך למורה · רציונל פדגוגי וניהול' : 'מדריך לתלמידים · הסברים ודוגמאות'}
              </h2>
              <p className="hidden sm:block text-xs text-slate-300 truncate">
                {isTeacherMode
                  ? 'תצוגת מורה: מטרות חינוכיות, טיפים להוראה בכיתה וניהול הפורטל'
                  : 'תצוגת תלמיד: צעד־אחר־צעד פשוט, דוגמאות מוכנות וטיפים לשמירה'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="סגירת המדריך"
            className="min-w-9 min-h-9 inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* סרגל החלפת תצוגה (Toggle תלמיד / מורה), חיפוש ואינדקס במובייל */}
        <div className="px-3 sm:px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-2 shrink-0">
          <div className="flex items-center justify-between gap-2 overflow-x-auto pb-0.5 lg:pb-0">
            <div
              role="radiogroup"
              aria-label="החלפת תצוגת מדריך: תלמיד או מורה"
              className="inline-flex items-center p-1 rounded-xl border-2 border-slate-950 bg-slate-200 shrink-0"
            >
              <button
                type="button"
                role="radio"
                aria-checked={!isTeacherMode}
                onClick={() => persistViewMode('student')}
                className={`min-h-8 inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1 rounded-lg text-xs font-black transition-all whitespace-nowrap cursor-pointer ${
                  !isTeacherMode
                    ? 'bg-cyan-400 text-slate-950 shadow-xs'
                    : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>תצוגת תלמיד</span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={isTeacherMode}
                onClick={() => persistViewMode('teacher')}
                className={`min-h-8 inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1 rounded-lg text-xs font-black transition-all whitespace-nowrap cursor-pointer ${
                  isTeacherMode
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>תצוגת מורה</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsMobileIndexOpen((prev) => !prev)}
              aria-expanded={isMobileIndexOpen}
              className={`lg:hidden min-h-8 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-extrabold whitespace-nowrap shrink-0 cursor-pointer ${
                isMobileIndexOpen
                  ? 'bg-cyan-400 text-slate-950 border-slate-950'
                  : 'bg-white text-blue-800 border-blue-300'
              }`}
            >
              <ListTree className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>אינדקס ({filteredSections.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2 flex-1 lg:max-w-md">
            <div className="relative flex-1">
              <label htmlFor="portal-guide-search" className="sr-only">
                {isTeacherMode ? 'חיפוש במדריך למורה' : 'חיפוש במדריך לתלמיד'}
              </label>
              <Search
                className="w-3.5 h-3.5 text-slate-500 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                id="portal-guide-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isTeacherMode ? 'חיפוש במדריך למורה...' : 'חיפוש במדריך לתלמיד...'}
                className="w-full min-h-9 ps-8 pe-8 py-1.5 rounded-lg border border-slate-300 bg-white text-xs sm:text-sm text-slate-950 placeholder:text-slate-500 focus:outline-none focus:border-slate-950"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="ניקוי חיפוש במדריך"
                  className="absolute top-1/2 -translate-y-1/2 end-1.5 w-6 h-6 inline-flex items-center justify-center rounded text-slate-500 hover:bg-slate-200 hover:text-slate-950 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <span className="hidden sm:inline text-xs font-bold text-slate-600 tabular-nums whitespace-nowrap shrink-0">
              {filteredSections.length} נושאים
            </span>
          </div>
        </div>

        {/* גוף המדריך: אינדקס מוסתר במובייל עד לפתיחה + מקסימום שטח קריאה */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 relative overflow-hidden">
          <aside
            aria-label="אינדקס המדריך"
            className={`${
              isMobileIndexOpen
                ? 'block absolute inset-0 z-20 bg-slate-50 overflow-y-auto p-3'
                : 'hidden'
            } lg:block lg:static lg:col-span-4 border-e border-slate-200 bg-slate-50/70 overflow-y-auto p-3.5 space-y-3`}
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
              <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black text-slate-950">
                <ListTree
                  className={`w-4 h-4 shrink-0 ${isTeacherMode ? 'text-indigo-700' : 'text-cyan-700'}`}
                  aria-hidden="true"
                />
                <span>{isTeacherMode ? 'נושאי המדריך למורה' : 'נושאי המדריך לתלמיד'}</span>
              </div>
              {isMobileIndexOpen && (
                <button
                  type="button"
                  onClick={() => setIsMobileIndexOpen(false)}
                  className="lg:hidden text-xs font-extrabold text-blue-700 px-2 py-1 rounded bg-white border border-slate-300"
                >
                  סגור אינדקס
                </button>
              )}
            </div>

            {filteredSections.length === 0 ? (
              <p className="text-xs text-slate-500">אין נושאים התואמים לחיפוש.</p>
            ) : (
              <div className="space-y-4">
                {GUIDE_GROUPS.map((group) => {
                  const items = groupedSections.get(group.id);
                  if (!items || items.length === 0) return null;
                  return (
                    <div key={group.id} className="space-y-1.5">
                      <div className="text-[11px] font-black text-slate-500 tracking-wide">
                        {group.label}
                      </div>
                      <ul className="space-y-1">
                        {items.map((item) => {
                          const isCurrent = highlightedId === item.id;
                          return (
                            <li key={item.id}>
                              <button
                                type="button"
                                onClick={() => jumpToSection(item.id)}
                                className={`w-full text-start px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                                  isCurrent
                                    ? isTeacherMode
                                      ? 'bg-indigo-950 text-indigo-100 shadow-[2px_2px_0px_#6366f1]'
                                      : 'bg-slate-950 text-lime-300 shadow-[2px_2px_0px_#06b6d4]'
                                    : 'bg-white text-slate-800 border border-slate-200 hover:border-slate-950 hover:bg-cyan-50'
                                }`}
                              >
                                <span className="truncate">{item.shortTitle}</span>
                                {!item.audienceTags.includes('student') && (
                                  <span className="text-[10px] font-extrabold text-indigo-700 shrink-0">
                                    ניהול
                                  </span>
                                )}
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
              </div>
            )}
          </aside>

          {/* תוכן הסעיפים: מופרד לחלוטין בין תצוגת תלמיד לתצוגת מורה */}
          <div className="lg:col-span-8 overflow-y-auto p-3 sm:p-5 space-y-4 bg-white">
            {filteredSections.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-slate-300 p-10 text-center space-y-3">
                <Search className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
                <h3 className="font-display text-lg font-extrabold text-slate-950">
                  לא נמצאו סעיפים התואמים ל־&quot;{searchQuery}&quot;
                </h3>
                <p className="text-sm text-slate-600">
                  נסו מילת חיפוש קצרה יותר (כמו &quot;פרומפט&quot;, &quot;תוויות&quot;, &quot;שלב 4&quot; או &quot;פרטיות&quot;) או נקו את החיפוש.
                </p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="min-h-10 px-4 py-2 rounded-lg border-2 border-slate-950 bg-lime-400 text-slate-950 text-xs sm:text-sm font-extrabold cursor-pointer hover:bg-lime-300"
                >
                  איפוס חיפוש
                </button>
              </div>
            ) : (
              filteredSections.map((section) => {
                const isHighlighted = highlightedId === section.id;

                return (
                  <article
                    key={section.id}
                    ref={(el) => {
                      sectionRefs.current[section.id] = el;
                    }}
                    className={`rounded-2xl border-2 p-4 sm:p-5 space-y-3.5 transition-all scroll-mt-4 ${
                      isHighlighted
                        ? isTeacherMode
                          ? 'border-indigo-950 bg-indigo-50/40 ring-4 ring-indigo-400 shadow-[5px_5px_0px_#312e81]'
                          : 'border-slate-950 bg-cyan-50/40 ring-4 ring-lime-400 shadow-[5px_5px_0px_#020617]'
                        : 'border-slate-200 bg-white hover:border-slate-400'
                    }`}
                  >
                    <header className="border-b border-slate-200 pb-2.5 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`text-[11px] font-black ${
                            isTeacherMode ? 'text-indigo-700' : 'text-cyan-800'
                          }`}
                        >
                          {section.groupLabel}
                        </span>
                        <span
                          className={`text-[11px] font-extrabold ${
                            isTeacherMode ? 'text-indigo-700' : 'text-cyan-800'
                          }`}
                        >
                          {isTeacherMode ? 'תצוגת מורה' : 'תצוגת תלמיד'}
                        </span>
                      </div>
                      <h3 className="font-display text-lg sm:text-xl font-black text-slate-950">
                        {section.title}
                      </h3>
                    </header>

                    {!isTeacherMode ? (
                      <div className="rounded-xl border-2 border-cyan-300 bg-cyan-50/75 p-4 space-y-2.5">
                        <div className="flex items-center gap-2 text-sm font-black text-cyan-950">
                          <Users className="w-4 h-4 text-cyan-700 shrink-0" aria-hidden="true" />
                          <span>{section.studentTitle}</span>
                        </div>
                        <p className="text-sm text-slate-800 leading-relaxed">
                          {section.studentSummary}
                        </p>
                        {section.studentTips.length > 0 && (
                          <ul className="space-y-1.5 text-xs sm:text-sm text-slate-800 list-disc ps-5">
                            {section.studentTips.map((tip, idx) => (
                              <li key={idx} className="leading-relaxed">
                                {tip}
                              </li>
                            ))}
                          </ul>
                        )}
                        {section.studentExamples && section.studentExamples.length > 0 && (
                          <div className="pt-1 space-y-2">
                            {section.studentExamples.map((ex, idx) => (
                              <div
                                key={idx}
                                className="rounded-lg border border-cyan-200 bg-white p-3 text-xs text-slate-800 space-y-1"
                              >
                                <div className="inline-flex items-center gap-1.5 font-extrabold text-cyan-900">
                                  <Lightbulb
                                    className="w-3.5 h-3.5 text-amber-500 shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span>{ex.title}</span>
                                </div>
                                <p className="leading-relaxed">{ex.body}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="rounded-xl border-2 border-indigo-200 bg-indigo-50/70 p-4 space-y-2.5">
                        <div className="flex items-center gap-2 text-sm font-black text-indigo-950">
                          <GraduationCap
                            className="w-4 h-4 text-indigo-700 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{section.teacherTitle}</span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                          {section.teacherRationale}
                        </p>
                        {section.teacherClassroomTips.length > 0 && (
                          <ul className="space-y-1.5 text-xs sm:text-sm text-indigo-950 list-disc ps-5">
                            {section.teacherClassroomTips.map((tip, idx) => (
                              <li key={idx} className="leading-relaxed">
                                {tip}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </article>
                );
              })
            )}

            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700 flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">
                נבנה על-ידי זוהר רבינוביץ במסגרת חקר מישחוק של תהליכי למידה.
              </span>
              <a
                href="mailto:zoharrb@gmail.com"
                dir="ltr"
                className="font-bold text-blue-700 hover:text-blue-900 underline underline-offset-2"
              >
                zoharrb@gmail.com
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
