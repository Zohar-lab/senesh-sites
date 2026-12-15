import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Maximize2,
  MessageSquare,
  Minimize2,
  RefreshCw,
  Settings2,
  Sparkles,
  X,
} from 'lucide-react';
import { getCreationTrackConfig } from '../data/magicGeneratorConfig';
import { getGeneratedSiteById } from '../services/firestorePortal';
import {
  GeneratedSiteItem,
  MagicCreationType,
  StudentSiteItem,
} from '../types/portal';

interface PortalSitePlayerProps {
  generatedSiteId: string;
  mode: 'modal' | 'page';
  linkedSite?: StudentSiteItem | null;
  isAdminAuthorized?: boolean;
  onBack: () => void;
  onOpenFeedback?: (site: StudentSiteItem) => void;
  onManageSite?: (site: StudentSiteItem) => void;
}

export const PortalSitePlayer: React.FC<PortalSitePlayerProps> = ({
  generatedSiteId,
  mode,
  linkedSite = null,
  isAdminAuthorized = false,
  onBack,
  onOpenFeedback,
  onManageSite,
}) => {
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const [generatedSite, setGeneratedSite] = useState<GeneratedSiteItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setLoadError(null);

    void (async () => {
      try {
        const docItem = await getGeneratedSiteById(generatedSiteId);
        if (cancelled) return;
        if (!docItem) {
          setGeneratedSite(null);
          setLoadError('האתר המבוקש לא נמצא או שהוסר מהפורטל.');
        } else {
          setGeneratedSite(docItem);
        }
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message.toLowerCase() : '';
        if (msg.includes('permission') || msg.includes('insufficient')) {
          setLoadError(
            'תוצר זה עדיין ממתין לאישור קבוצת המצויינות והמורה, או שההרשאה לצפות בו מוגבלת ליוצר ולמנהלים.'
          );
        } else {
          setLoadError('לא הצלחנו לטעון את התוצר האינטראקטיבי כרגע. נסו שוב בעוד רגע.');
        }
        setGeneratedSite(null);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [generatedSiteId, reloadNonce]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    if (mode !== 'modal') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.fullscreenElement) {
        onBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mode, onBack]);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && stageContainerRef.current?.requestFullscreen) {
        await stageContainerRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // הדפדפן חסם מעבר למסך מלא - ממשיכים בתצוגה רגילה
    }
  };

  const trackLabel = generatedSite
    ? getCreationTrackConfig(generatedSite.creationType as MagicCreationType).shortLabel
    : 'תוצר אינטראקטיבי';

  const displayTitle =
    generatedSite?.title || linkedSite?.title || 'טוען תוצר אינטראקטיבי...';
  const displayCreator =
    generatedSite?.creatorFirstName || linkedSite?.creators.join(', ') || '';
  const displayGrade = generatedSite?.grade || linkedSite?.grade || '';

  const content = (
    <div
      ref={stageContainerRef}
      dir="rtl"
      className={
        mode === 'modal'
          ? 'w-full h-full max-w-6xl sm:h-[92vh] flex flex-col bg-slate-950 text-white sm:border-2 border-cyan-400 rounded-none sm:rounded-2xl sm:shadow-[0_0_40px_rgba(6,182,212,0.35)] overflow-hidden'
          : 'w-full min-h-[calc(100dvh-3.5rem)] flex flex-col bg-slate-950 text-white'
      }
    >
      {/* פס שליטה עליון מינימלי */}
      <header className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 py-2.5 bg-slate-950 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-xs font-bold text-cyan-300 cursor-pointer shrink-0"
          >
            {mode === 'modal' ? (
              <>
                <X className="w-4 h-4" aria-hidden="true" />
                <span>סגירה</span>
              </>
            ) : (
              <>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
                <span>חזרה לפורטל</span>
              </>
            )}
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-sm sm:text-base font-black text-white truncate">
                {displayTitle}
              </h1>
              <span className="px-2 py-0.5 rounded bg-cyan-400/15 border border-cyan-400/40 text-[11px] font-bold text-cyan-300 shrink-0">
                {trackLabel}
              </span>
              {generatedSite && generatedSite.status !== 'מאושר' && (
                <span
                  className={`px-2 py-0.5 rounded text-[11px] font-black shrink-0 ${
                    generatedSite.status === 'נדחה'
                      ? 'bg-rose-500 text-white'
                      : 'bg-amber-400 text-slate-950'
                  }`}
                >
                  תצוגה מקדימה · {generatedSite.status}
                </span>
              )}
            </div>
            {(displayCreator || displayGrade) && (
              <p className="text-[11px] text-slate-400 truncate">
                {displayCreator ? `יוצר/ת: ${displayCreator}` : ''}
                {displayCreator && displayGrade ? ' · ' : ''}
                {displayGrade ? `כיתה/שכבה: ${displayGrade}` : ''}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {linkedSite && onOpenFeedback && (
            <button
              type="button"
              onClick={() => onOpenFeedback(linkedSite)}
              className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-black cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
              <span>פרטים ומשוב</span>
            </button>
          )}

          {isAdminAuthorized && linkedSite && onManageSite && (
            <button
              type="button"
              onClick={() => onManageSite(linkedSite)}
              className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-300 hover:bg-amber-200 text-slate-950 text-xs font-black cursor-pointer"
            >
              <Settings2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>ניהול</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            aria-label="טעינה מחדש של התוצר"
            title="הפעלה מחדש"
            className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => void handleToggleFullscreen()}
            aria-label={isFullscreen ? 'יציאה ממסך מלא' : 'מסך מלא'}
            title={isFullscreen ? 'יציאה ממסך מלא' : 'מסך מלא'}
            className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Maximize2 className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* במת התוצר המבודדת */}
      <div className="flex-1 min-h-0 relative bg-slate-900 flex items-center justify-center">
        {isLoading ? (
          <div className="p-8 text-center space-y-3">
            <Sparkles className="w-10 h-10 text-cyan-300 animate-pulse mx-auto" aria-hidden="true" />
            <p className="text-sm font-bold text-slate-200">
              טוען את התוצר האינטראקטיבי...
            </p>
          </div>
        ) : loadError || !generatedSite ? (
          <div className="max-w-md mx-auto p-6 rounded-2xl bg-slate-950 border border-slate-700 text-center space-y-4">
            <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto" aria-hidden="true" />
            <div className="space-y-1.5">
              <h2 className="font-display text-lg font-black text-white">
                לא ניתן להפעיל כרגע את התוצר
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {loadError || 'התוצר אינו זמין.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onBack}
              className="min-h-10 inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs sm:text-sm font-black cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
              <span>חזרה לפורטל</span>
            </button>
          </div>
        ) : (
          <iframe
            key={`${generatedSite.id}-${reloadNonce}`}
            title={generatedSite.title}
            srcDoc={generatedSite.htmlContent}
            sandbox="allow-scripts"
            referrerPolicy="no-referrer"
            className="w-full h-full border-0 bg-white"
          />
        )}
      </div>
    </div>
  );

  if (mode === 'modal') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={displayTitle}
        onClick={onBack}
        className="fixed inset-0 z-[70] bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-0 sm:p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full h-full flex items-center justify-center"
        >
          {content}
        </div>
      </div>
    );
  }

  return content;
};
