import React, { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Eye,
  FileText,
  Loader2,
  MessageSquareWarning,
  Play,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { generatePortalSiteFromPrompt } from '../../services/adminSiteGenerator';
import {
  GeneratedSiteItem,
  SavedGamePromptItem,
  StudentSiteItem,
} from '../../types/portal';
import { extractPortalGeneratedSiteId } from '../../utils/portalUtils';
import { SitePreviewMedia } from '../SitePreviewMedia';

interface PendingQueueTabProps {
  pendingSites: StudentSiteItem[];
  prompts: SavedGamePromptItem[];
  generatedSitesById: Map<string, GeneratedSiteItem>;
  user: User | null;
  onApprove: (siteId: string) => Promise<void>;
  onRequestRevision: (siteId: string, teacherNote: string) => Promise<void>;
  onDelete: (siteId: string) => Promise<void>;
  onUpdateSiteUrl?: (siteId: string, nextUrl: string) => Promise<void>;
  onPlayPortalSite?: (generatedSiteId: string, site?: StudentSiteItem) => void;
}

export const PendingQueueTab: React.FC<PendingQueueTabProps> = ({
  pendingSites,
  prompts,
  generatedSitesById,
  user,
  onApprove,
  onRequestRevision,
  onDelete,
  onUpdateSiteUrl,
  onPlayPortalSite,
}) => {
  const [expandedPromptIds, setExpandedPromptIds] = useState<Set<string>>(new Set());
  const [expandedPreviewIds, setExpandedPreviewIds] = useState<Set<string>>(new Set());
  const [revisionOpenId, setRevisionOpenId] = useState<string | null>(null);
  const [revisionText, setRevisionText] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [urlDraftById, setUrlDraftById] = useState<Record<string, string>>({});
  const [busySiteId, setBusySiteId] = useState<string | null>(null);
  const [generatingSiteId, setGeneratingSiteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const promptsById = useMemo(() => {
    const map = new Map<string, SavedGamePromptItem>();
    for (const p of prompts) {
      map.set(p.id, p);
    }
    return map;
  }, [prompts]);

  const togglePrompt = (id: string) => {
    setExpandedPromptIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const togglePreview = (id: string) => {
    setExpandedPreviewIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleApproveClick = async (siteId: string) => {
    setActionError(null);
    setBusySiteId(siteId);
    try {
      await onApprove(siteId);
      setRevisionOpenId(null);
      setConfirmDeleteId(null);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'אישור ופרסום האתר נכשל.'
      );
    } finally {
      setBusySiteId(null);
    }
  };

  const handleSendRevision = async (siteId: string) => {
    const note = revisionText.trim();
    if (note.length < 3) {
      setActionError('אנא כתבו הערה קצרה לתלמיד לפני ההחזרה לתיקון.');
      return;
    }
    setActionError(null);
    setBusySiteId(siteId);
    try {
      await onRequestRevision(siteId, note);
      setRevisionOpenId(null);
      setRevisionText('');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'החזרת היצירה לתיקון נכשלה.'
      );
    } finally {
      setBusySiteId(null);
    }
  };

  const handleDeleteClick = async (siteId: string) => {
    setActionError(null);
    setBusySiteId(siteId);
    try {
      await onDelete(siteId);
      setConfirmDeleteId(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'מחיקת הפריט נכשלה.');
    } finally {
      setBusySiteId(null);
    }
  };

  const handleAutoGenerate = async (
    site: StudentSiteItem,
    sourcePrompt: SavedGamePromptItem
  ) => {
    if (!user) return;
    setActionError(null);
    setGeneratingSiteId(site.id);
    try {
      await generatePortalSiteFromPrompt({
        prompt: sourcePrompt,
        user,
        existingLinkedGame: site,
      });
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'הפקת האתר האוטומטית נכשלה.'
      );
    } finally {
      setGeneratingSiteId(null);
    }
  };

  const handleSaveInlineUrl = async (siteId: string) => {
    if (!onUpdateSiteUrl) return;
    const draft = (urlDraftById[siteId] || '').trim();
    if (!draft) return;
    setActionError(null);
    setBusySiteId(siteId);
    try {
      await onUpdateSiteUrl(siteId, draft);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'עדכון הקישור נכשל.');
    } finally {
      setBusySiteId(null);
    }
  };

  if (pendingSites.length === 0) {
    return (
      <div className="bg-white border border-stone-200 rounded-2xl p-12 text-center space-y-3">
        <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" aria-hidden="true" />
        <h2 className="font-display text-xl font-bold text-stone-900">
          תור האישורים ריק
        </h2>
        <p className="text-sm text-stone-600 max-w-md mx-auto">
          כל אתרי התלמידים שנשלחו לבדיקה כבר טופלו. יצירות חדשות שיישלחו מהאשף יופיעו כאן אוטומטית.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-stone-900">
            תור אישורים
          </h2>
          <p className="text-sm text-stone-600 mt-0.5">
            מוצגים רק אתרים במצב ממתין ({pendingSites.length}) — בדקו תצוגה מקדימה, אשרו או החזירו לתיקון עם הערה.
          </p>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-900 font-medium"
        >
          {actionError}
        </div>
      )}

      <div className="space-y-5">
        {pendingSites.map((site) => {
          const sourcePrompt = site.sourcePromptId
            ? promptsById.get(site.sourcePromptId)
            : undefined;
          const generatedId = extractPortalGeneratedSiteId(site.siteUrl);
          const generatedDoc = generatedId
            ? generatedSitesById.get(generatedId)
            : undefined;
          const isPlaceholderUrl = site.siteUrl.includes('pending-review');
          const isPreviewExpanded = expandedPreviewIds.has(site.id);
          const isPromptExpanded = expandedPromptIds.has(site.id);
          const isRevisionOpen = revisionOpenId === site.id;
          const isDeleteOpen = confirmDeleteId === site.id;
          const isBusy = busySiteId === site.id;
          const isGenerating = generatingSiteId === site.id;

          return (
            <article
              key={site.id}
              className="bg-white border border-stone-200 rounded-2xl overflow-hidden"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12">
                {/* תצוגה מקדימה מוטמעת */}
                <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-e border-stone-200 bg-stone-50 p-4 space-y-3">
                  <div className="aspect-video rounded-xl overflow-hidden border border-stone-200 bg-white">
                    {isPreviewExpanded && generatedDoc?.htmlContent ? (
                      <iframe
                        title={`תצוגה מקדימה של ${site.title}`}
                        srcDoc={generatedDoc.htmlContent}
                        sandbox="allow-scripts allow-forms"
                        className="w-full h-full border-0 bg-white"
                      />
                    ) : isPreviewExpanded && !isPlaceholderUrl && site.siteUrl ? (
                      <iframe
                        title={`תצוגה מקדימה של ${site.title}`}
                        src={site.siteUrl}
                        className="w-full h-full border-0 bg-white"
                      />
                    ) : (
                      <SitePreviewMedia
                        title={site.title}
                        creatorsText={site.creators.join(', ')}
                        grade={site.grade}
                        primaryTag={site.tags[0] || site.category}
                        siteUrl={isPlaceholderUrl ? '' : site.siteUrl}
                        imageUrl={site.imageUrl}
                        allowAutoScreenshot={!isPlaceholderUrl}
                        variant="admin-preview"
                      />
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      {!isPlaceholderUrl && (
                        <button
                          type="button"
                          onClick={() => togglePreview(site.id)}
                          className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-stone-800 font-semibold cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {isPreviewExpanded ? 'סגור תצוגה חיה' : 'תצוגה מקדימה חיה'}
                          </span>
                        </button>
                      )}

                      {generatedId && onPlayPortalSite && (
                        <button
                          type="button"
                          onClick={() => onPlayPortalSite(generatedId, site)}
                          className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-stone-800 font-semibold cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                          <span>הפעל תוצר</span>
                        </button>
                      )}

                      {!isPlaceholderUrl && !generatedId && site.siteUrl && (
                        <a
                          href={site.siteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-stone-800 font-semibold"
                        >
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>פתח בחלון חדש</span>
                        </a>
                      )}
                    </div>

                    {sourcePrompt && isPlaceholderUrl && (
                      <button
                        type="button"
                        disabled={isGenerating}
                        onClick={() => void handleAutoGenerate(site, sourcePrompt)}
                        className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer disabled:opacity-60"
                      >
                        {isGenerating ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>{isGenerating ? 'מפיק אתר...' : 'הפק אתר מהפרומפט'}</span>
                      </button>
                    )}
                  </div>

                  {/* הזנת קישור חיצוני במידה והאתר נשלח כרעיון/פרומפט מהאשף */}
                  {isPlaceholderUrl && onUpdateSiteUrl && (
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="url"
                        dir="ltr"
                        value={urlDraftById[site.id] || ''}
                        onChange={(e) =>
                          setUrlDraftById((prev) => ({
                            ...prev,
                            [site.id]: e.target.value,
                          }))
                        }
                        placeholder="הדביקו קישור Google Sites שפורסם..."
                        className="flex-1 min-h-9 px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-xs text-left"
                      />
                      <button
                        type="button"
                        disabled={isBusy || !(urlDraftById[site.id] || '').trim()}
                        onClick={() => void handleSaveInlineUrl(site.id)}
                        className="min-h-9 px-3 py-1.5 rounded-lg border border-stone-300 bg-white hover:bg-stone-100 text-xs font-bold text-stone-800 cursor-pointer disabled:opacity-50"
                      >
                        שמור קישור
                      </button>
                    </div>
                  )}
                </div>

                {/* פרטי האתר, פרומפט מקור מתקפל ו-3 הפעולות */}
                <div className="lg:col-span-7 p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="space-y-1">
                      <h3 className="font-display text-xl font-bold text-stone-900">
                        {site.title}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                        <span>יוצרים: {site.creators.join(', ')}</span>
                        <span aria-hidden="true">·</span>
                        <span>כיתה {site.grade}</span>
                        <span aria-hidden="true">·</span>
                        <span>{site.tags.join(' / ')}</span>
                      </div>
                    </div>

                    {site.description && (
                      <p className="text-sm text-stone-700 leading-relaxed">
                        {site.description}
                      </p>
                    )}

                    {/* פרומפט מקור מתקפל */}
                    {sourcePrompt && (
                      <div className="border border-stone-200 rounded-xl overflow-hidden">
                        <button
                          type="button"
                          onClick={() => togglePrompt(site.id)}
                          aria-expanded={isPromptExpanded}
                          className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 bg-stone-50 hover:bg-stone-100 text-xs font-bold text-stone-800 cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                            <span>פרומפט מקור מתקפל</span>
                          </span>
                          {isPromptExpanded ? (
                            <ChevronUp className="w-4 h-4 text-stone-500" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-stone-500" aria-hidden="true" />
                          )}
                        </button>
                        {isPromptExpanded && (
                          <pre className="p-3.5 text-xs text-stone-700 whitespace-pre-wrap leading-relaxed max-h-56 overflow-y-auto bg-white border-t border-stone-200 font-sans">
                            {sourcePrompt.promptText}
                          </pre>
                        )}
                      </div>
                    )}
                  </div>

                  {/* טופס הערת מורה inline */}
                  {isRevisionOpen && (
                    <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3.5 space-y-2.5">
                      <label className="block space-y-1">
                        <span className="block text-xs font-bold text-stone-900">
                          הערה לתלמיד להחזרה לתיקון
                        </span>
                        <textarea
                          rows={2}
                          value={revisionText}
                          onChange={(e) => setRevisionText(e.target.value)}
                          placeholder="לדוגמה: האתר נראה נהדר, יש להוסיף הוראות קצרות בהתחלה ולהפוך את הקישור לציבורי."
                          className="w-full px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm"
                        />
                      </label>
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setRevisionOpenId(null);
                            setRevisionText('');
                          }}
                          className="min-h-9 px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
                        >
                          ביטול
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleSendRevision(site.id)}
                          className="min-h-9 px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                        >
                          שלח חזרה לתלמיד
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 3 הפעולות הראשיות */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-stone-100">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleApproveClick(site.id)}
                        className="min-h-10 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                      >
                        {isBusy ? (
                          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        )}
                        <span>אשר ופרסם</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setConfirmDeleteId(null);
                          setRevisionOpenId((curr) => (curr === site.id ? null : site.id));
                          setRevisionText(site.teacherNote || '');
                        }}
                        className="min-h-10 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-stone-800 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <MessageSquareWarning className="w-4 h-4 text-amber-600" aria-hidden="true" />
                        <span>החזר לתיקון עם הערה</span>
                      </button>
                    </div>

                    {isDeleteOpen ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDeleteClick(site.id)}
                          className="min-h-10 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                        >
                          אשר מחיקה
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-10 px-3 py-2 rounded-xl border border-stone-200 bg-white text-stone-700 text-xs font-semibold cursor-pointer"
                        >
                          ביטול
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setRevisionOpenId(null);
                          setConfirmDeleteId(site.id);
                        }}
                        className="min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-white hover:bg-rose-50 hover:text-rose-700 text-stone-600 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                        <span>מחק</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
