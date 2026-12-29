import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  FileText,
  Link2,
  Loader2,
  Search,
  Send,
  X,
} from 'lucide-react';
import { getCreationTrackConfig } from '../../data/magicGeneratorConfig';
import {
  createSiteInFirestore,
  formatFirestoreErrorMessage,
  updateGamePromptInFirestore,
} from '../../services/firestorePortal';
import { SavedGamePromptItem } from '../../types/portal';
import {
  inspectGoogleSiteUrl,
  normalizeTags,
  sanitizeStudentDisplayName,
} from '../../utils/portalUtils';

interface PromptsLibraryTabProps {
  prompts: SavedGamePromptItem[];
}

interface PublishDraft {
  siteUrl: string;
  tagsText: string;
  description: string;
}

function isPromptPublished(item: SavedGamePromptItem): boolean {
  return item.productionStatus === 'הופק' || item.productionStatus === 'published';
}

export const PromptsLibraryTab: React.FC<PromptsLibraryTabProps> = ({
  prompts,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'ממתין' | 'הופק'>('all');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [activePublishId, setActivePublishId] = useState<string | null>(null);
  const [publishDrafts, setPublishDrafts] = useState<Record<string, PublishDraft>>({});
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [publishSuccess, setPublishSuccess] = useState<string | null>(null);

  const counts = useMemo(() => {
    let pending = 0;
    let produced = 0;
    for (const p of prompts) {
      if (p.productionStatus === 'ממתין') pending += 1;
      else if (isPromptPublished(p)) produced += 1;
    }
    return { all: prompts.length, pending, produced };
  }, [prompts]);

  const filteredPrompts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return prompts.filter((p) => {
      if (statusFilter === 'ממתין' && p.productionStatus !== 'ממתין') {
        return false;
      }
      if (statusFilter === 'הופק' && !isPromptPublished(p)) {
        return false;
      }
      if (!q) return true;
      const hay = [
        p.promptName,
        p.gameName,
        p.creatorFirstName,
        p.className,
        p.promptText,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [prompts, searchQuery, statusFilter]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === id ? null : curr));
      }, 2000);
    } catch {
      // ignore clipboard error
    }
  };

  const openPublishPanel = (item: SavedGamePromptItem) => {
    setPublishError(null);
    setPublishSuccess(null);

    if (activePublishId === item.id) {
      setActivePublishId(null);
      return;
    }

    const track = getCreationTrackConfig(
      item.creationType || item.wizardState?.creationType
    );
    const defaultSummary = item.wizardState?.gameSummary?.trim() || '';

    setPublishDrafts((prev) => ({
      ...prev,
      [item.id]: prev[item.id] ?? {
        siteUrl: item.createdSiteUrl || '',
        tagsText: track.defaultSiteTag,
        description: defaultSummary,
      },
    }));
    setActivePublishId(item.id);
  };

  const updateDraftField = (
    promptId: string,
    field: keyof PublishDraft,
    value: string
  ) => {
    setPublishError(null);
    setPublishDrafts((prev) => {
      const current = prev[promptId] ?? {
        siteUrl: '',
        tagsText: '',
        description: '',
      };
      return {
        ...prev,
        [promptId]: {
          ...current,
          [field]: value,
        },
      };
    });
  };

  const handlePublishFromPrompt = async (
    e: React.FormEvent,
    item: SavedGamePromptItem
  ) => {
    e.preventDefault();
    setPublishError(null);
    setPublishSuccess(null);

    const draft = publishDrafts[item.id] ?? {
      siteUrl: '',
      tagsText: '',
      description: '',
    };

    const linkCheck = inspectGoogleSiteUrl(draft.siteUrl, false);
    if (!linkCheck.isValid) {
      setPublishError(
        linkCheck.errorMessage || 'יש להזין קישור תקין לאתר שנוצר (https://...).'
      );
      return;
    }

    const track = getCreationTrackConfig(
      item.creationType || item.wizardState?.creationType
    );
    const cleanTitle = (item.gameName || item.promptName || 'יצירה חדשה')
      .trim()
      .slice(0, 120);
    const cleanCreator =
      sanitizeStudentDisplayName(item.creatorFirstName).slice(0, 35) || 'תלמיד';
    const cleanClass = (item.className || "ג'-ד'").trim().slice(0, 30) || "ג'-ד'";
    const parsedTags = normalizeTags(draft.tagsText, track.defaultSiteTag);
    const cleanDescription = (
      draft.description.trim() ||
      item.wizardState?.gameSummary?.trim() ||
      `${track.title} שיצר/ה ${cleanCreator} (כיתה ${cleanClass}).`
    ).slice(0, 1500);

    setPublishingId(item.id);
    try {
      await createSiteInFirestore({
        title: cleanTitle,
        creators: [cleanCreator],
        creatorNote: `נוצר מתוך הפרומפט "${item.promptName}" של ${cleanCreator} (כיתה ${cleanClass}) דרך מחולל קסם (${track.shortLabel}).`,
        grade: cleanClass,
        category: parsedTags[0],
        tags: parsedTags,
        isFeatured: false,
        description: cleanDescription,
        siteUrl: linkCheck.normalizedUrl,
        imageUrl: '',
        status: 'מאושר',
        ownerUid: item.ownerUid,
        sourcePromptId: item.id,
      });

      await updateGamePromptInFirestore(item.id, {
        creationType: item.creationType ?? item.wizardState?.creationType,
        promptName: item.promptName,
        gameName: item.gameName,
        creatorFirstName: item.creatorFirstName,
        className: item.className,
        promptText: item.promptText,
        productionStatus: 'published',
        createdSiteUrl: linkCheck.normalizedUrl,
        isManualEdited: item.isManualEdited,
        wizardState: item.wizardState,
      });

      setActivePublishId(null);
      setPublishSuccess(`"${cleanTitle}" פורסם בהצלחה בפורטל והפרומפט סומן כפורסם.`);
    } catch (err) {
      setPublishError(
        formatFirestoreErrorMessage(
          err,
          'פרסום האתר ועדכון הפרומפט נכשלו. בדקו את ההרשאות ואת הקישור ונסו שוב.'
        )
      );
    } finally {
      setPublishingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-bold text-stone-900">
          ספריית פרומפטים
        </h2>
        <p className="text-sm text-stone-600 mt-0.5">
          כל רעיונות התלמידים שנשמרו מאשף היצירה ({prompts.length}).
        </p>
      </div>

      {publishSuccess && (
        <div
          role="status"
          className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-900 flex items-center justify-between gap-2"
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
            <span>{publishSuccess}</span>
          </span>
          <button
            type="button"
            onClick={() => setPublishSuccess(null)}
            aria-label="סגירת הודעה"
            className="p-1 rounded-lg hover:bg-emerald-100 text-emerald-700 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* חיפוש וסינון */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            className="w-4 h-4 text-stone-400 absolute top-1/2 -translate-y-1/2 start-3.5"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="חיפוש לפי שם, יוצר, כיתה או מילה בפרומפט..."
            className="w-full min-h-10 ps-10 pe-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm text-stone-900 focus:outline-none focus:bg-white focus:border-amber-600"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-stone-100 rounded-xl">
          {(
            [
              { id: 'all', label: `הכל (${counts.all})` },
              { id: 'ממתין', label: `ממתין (${counts.pending})` },
              { id: 'הופק', label: `הופק (${counts.produced})` },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setStatusFilter(opt.id)}
              className={`min-h-9 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === opt.id
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* רשימת פרומפטים מתקפלת */}
      {filteredPrompts.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-2xl p-10 text-center space-y-2">
          <FileText className="w-8 h-8 text-stone-400 mx-auto" aria-hidden="true" />
          <p className="text-sm font-bold text-stone-700">
            לא נמצאו פרומפטים מתאימים לחיפוש.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPrompts.map((item) => {
            const isExpanded = expandedIds.has(item.id);
            const isPublishOpen = activePublishId === item.id;
            const isPublished = isPromptPublished(item);
            const isPending = item.productionStatus === 'ממתין';
            const isSaving = publishingId === item.id;
            const draft = publishDrafts[item.id] ?? {
              siteUrl: item.createdSiteUrl || '',
              tagsText: '',
              description: '',
            };
            const track = getCreationTrackConfig(
              item.creationType || item.wizardState?.creationType
            );

            const statusLabel =
              item.productionStatus === 'published'
                ? 'פורסם בפורטל'
                : item.productionStatus === 'הופק'
                  ? 'הופק'
                  : item.productionStatus === 'draft'
                    ? 'טיוטה'
                    : 'ממתין';

            return (
              <article
                key={item.id}
                className="bg-white border border-stone-200 rounded-2xl overflow-hidden"
              >
                <div className="p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <h3 className="font-display text-base font-bold text-stone-900">
                      {item.gameName || item.promptName}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                      <span>{item.creatorFirstName}</span>
                      <span aria-hidden="true">·</span>
                      <span>כיתה {item.className}</span>
                      <span aria-hidden="true">·</span>
                      <span>{track.title}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          isPublished
                            ? 'text-emerald-700 font-semibold'
                            : item.productionStatus === 'draft'
                              ? 'text-stone-600 font-semibold'
                              : 'text-amber-700 font-semibold'
                        }
                      >
                        {statusLabel}
                      </span>
                      {item.createdSiteUrl && (
                        <>
                          <span aria-hidden="true">·</span>
                          <a
                            href={item.createdSiteUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-amber-700 hover:underline font-semibold"
                          >
                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                            <span>קישור לאתר</span>
                          </a>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isPending && (
                      <button
                        type="button"
                        onClick={() => openPublishPanel(item)}
                        aria-expanded={isPublishOpen}
                        className={`min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isPublishOpen
                            ? 'bg-stone-900 text-white'
                            : 'bg-amber-600 hover:bg-amber-700 text-white shadow-xs'
                        }`}
                      >
                        <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>צרף קישור ופרסם</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => void handleCopy(item.id, item.promptText)}
                      className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-xs font-semibold text-stone-700 cursor-pointer"
                    >
                      {copiedId === item.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{copiedId === item.id ? 'הועתק' : 'העתק'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleExpand(item.id)}
                      aria-expanded={isExpanded}
                      className="min-h-9 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-xs font-bold text-stone-800 cursor-pointer"
                    >
                      <span>{isExpanded ? 'הסתר טקסט' : 'הרחב פרומפט'}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <pre className="p-4 border-t border-stone-200 bg-stone-50/70 text-xs text-stone-800 whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto font-sans">
                    {item.promptText}
                  </pre>
                )}

                {isPublishOpen && (
                  <form
                    onSubmit={(e) => void handlePublishFromPrompt(e, item)}
                    className="p-4 border-t border-amber-200 bg-amber-50/40 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-stone-900">
                        צירוף קישור ופרסום ישיר לפורטל התלמידים
                      </p>
                      <button
                        type="button"
                        onClick={() => setActivePublishId(null)}
                        aria-label="סגירת טופס פרסום"
                        className="p-1 rounded-lg text-stone-500 hover:bg-stone-200/70 cursor-pointer"
                      >
                        <X className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <label className="block space-y-1">
                        <span className="block text-xs font-bold text-stone-800">
                          קישור לאתר שנוצר (URL)
                        </span>
                        <input
                          type="url"
                          dir="ltr"
                          required
                          value={draft.siteUrl}
                          onChange={(e) =>
                            updateDraftField(item.id, 'siteUrl', e.target.value)
                          }
                          placeholder="https://sites.google.com/view/..."
                          className="w-full min-h-10 px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs text-stone-900 text-left focus:outline-none focus:border-amber-600"
                        />
                      </label>

                      <label className="block space-y-1">
                        <span className="block text-xs font-bold text-stone-800">
                          תגיות (מופרדות בפסיק)
                        </span>
                        <input
                          type="text"
                          value={draft.tagsText}
                          onChange={(e) =>
                            updateDraftField(item.id, 'tagsText', e.target.value)
                          }
                          placeholder="משחקים, חקר ומדע"
                          className="w-full min-h-10 px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs text-stone-900 focus:outline-none focus:border-amber-600"
                        />
                      </label>
                    </div>

                    <label className="block space-y-1">
                      <span className="block text-xs font-bold text-stone-800">
                        תיאור קצר
                      </span>
                      <textarea
                        rows={2}
                        value={draft.description}
                        onChange={(e) =>
                          updateDraftField(item.id, 'description', e.target.value)
                        }
                        placeholder="תיאור קצר שיופיע מתחת לכרטיס האתר בפורטל..."
                        maxLength={1500}
                        className="w-full px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs text-stone-900 focus:outline-none focus:border-amber-600"
                      />
                    </label>

                    {publishError && (
                      <div
                        role="alert"
                        className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-900 flex items-center gap-2"
                      >
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
                        <span>{publishError}</span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => setActivePublishId(null)}
                        className="min-h-10 px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-stone-100 text-xs font-semibold text-stone-700 cursor-pointer disabled:opacity-60"
                      >
                        ביטול
                      </button>
                      <button
                        type="submit"
                        disabled={isSaving}
                        className="min-h-10 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-60"
                      >
                        {isSaving ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Send className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{isSaving ? 'מפרסם...' : 'שמור ופרסם בפורטל'}</span>
                      </button>
                    </div>
                  </form>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
