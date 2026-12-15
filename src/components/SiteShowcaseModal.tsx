import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Globe,
  Info,
  MessageSquarePlus,
  Pencil,
  Play,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { SiteFeedback, StudentSiteItem } from '../types/portal';
import { checkFeedbackModeration } from '../utils/moderation';
import {
  extractPortalGeneratedSiteId,
  formatStudentFirstNameAndNickname,
  inspectGoogleSiteUrl,
  sanitizeStudentDisplayName,
} from '../utils/portalUtils';
import { GuideSectionId } from '../data/portalGuide';
import { GuideInfoButton } from './GuideInfoButton';
import { SitePreviewMedia } from './SitePreviewMedia';

interface SiteShowcaseModalProps {
  site: StudentSiteItem | null;
  feedbacks: SiteFeedback[];
  onAddFeedback: (feedback: Omit<SiteFeedback, 'id' | 'createdAt'>) => Promise<void> | void;
  onClose: () => void;
  onOpenGuide?: (sectionId: GuideSectionId) => void;
  isAdminAuthorized?: boolean;
  onManageSite?: (site: StudentSiteItem, initialTab?: 'details' | 'feedbacks') => void;
  onUpdateFeedback?: (
    feedbackId: string,
    input: {
      playerName: string;
      playerGrade?: string;
      rating: number;
      comment: string;
    }
  ) => Promise<void>;
  onDeleteFeedback?: (feedbackId: string) => Promise<void>;
  onPlayPortalSite?: (generatedSiteId: string, site: StudentSiteItem) => void;
}

interface GuidedFeedbackPoint {
  id: 'liked' | 'clarity' | 'learned' | 'working' | 'tip';
  num: number;
  question: string;
  helper: string;
  placeholder: string;
  prefix: string;
  quickOptions: string[];
}

const GUIDED_FEEDBACK_POINTS: GuidedFeedbackPoint[] = [
  {
    id: 'liked',
    num: 1,
    question: 'מה הכי אהבת באתר או במשחק?',
    helper: 'ספרו מה עשה לכם כיף: העיצוב, הצבעים, הרעיון או המשחק.',
    placeholder: 'למשל: אהבתי את הצבעים ואת הדמות...',
    prefix: 'אהבתי במיוחד:',
    quickOptions: ['העיצוב והצבעים יפים', 'הרעיון ממש יצירתי', 'כיף לשחק ולגלות'],
  },
  {
    id: 'clarity',
    num: 2,
    question: 'האם היה קל להבין מה עושים?',
    helper: 'האם הכפתורים, ההסברים והשמות היו ברורים?',
    placeholder: 'למשל: הכול היה ברור וקל למצוא...',
    prefix: 'נוחות והסברים:',
    quickOptions: ['היה קל וברור מיד', 'קצת התלבטתי בהתחלה'],
  },
  {
    id: 'learned',
    num: 3,
    question: 'מה גילית או למדת חדש?',
    helper: 'איזה מידע, שאלה או עובדה עניינו אתכם בתוצר?',
    placeholder: 'למשל: למדתי עובדה חדשה ומעניינת...',
    prefix: 'למדתי ש:',
    quickOptions: ['גיליתי דברים חדשים', 'השאלות והתוכן מעניינים'],
  },
  {
    id: 'working',
    num: 4,
    question: 'האם הכול עבד טוב ונפתח בקלות?',
    helper: 'בדקו אם הדפים, התמונות והמשחק פעלו בלי תקלה.',
    placeholder: 'למשל: הכול נפתח ועבד מעולה...',
    prefix: 'תפקוד:',
    quickOptions: ['הכול עבד מצוין', 'כדאי לבדוק כפתור אחד'],
  },
  {
    id: 'tip',
    num: 5,
    question: 'איזה טיפ חברי לשדרוג יש לך ליוצר?',
    helper: 'רעיון קטן ומכבד שיכול להפוך את התוצר לעוד יותר טוב.',
    placeholder: 'למשל: אולי להוסיף עוד שלב או תמונה...',
    prefix: 'טיפ ממני:',
    quickOptions: ['להוסיף עוד שאלה או שלב', 'להוסיף עוד תמונה או הסבר', 'ממש מושלם ככה!'],
  },
];

const EMPTY_GUIDED_ANSWERS: Record<GuidedFeedbackPoint['id'], string> = {
  liked: '',
  clarity: '',
  learned: '',
  working: '',
  tip: '',
};

export const SiteShowcaseModal: React.FC<SiteShowcaseModalProps> = ({
  site,
  feedbacks,
  onAddFeedback,
  onClose,
  onOpenGuide,
  isAdminAuthorized = false,
  onManageSite,
  onUpdateFeedback,
  onDeleteFeedback,
  onPlayPortalSite,
}) => {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // שדות טופס המשוב (שם פרטי בלבד, ללא שם משפחה וללא כינוי)
  const [firstName, setFirstName] = useState('');
  const [playerGrade, setPlayerGrade] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState('');
  const [isGuidedHelperOpen, setIsGuidedHelperOpen] = useState(false);
  const [guidedAnswers, setGuidedAnswers] =
    useState<Record<GuidedFeedbackPoint['id'], string>>(EMPTY_GUIDED_ANSWERS);
  const [moderationError, setModerationError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<boolean>(false);
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState<boolean>(false);

  // עריכה/מחיקה של משובים על ידי מנהל
  const [editingFbId, setEditingFbId] = useState<string | null>(null);
  const [editFbName, setEditFbName] = useState('');
  const [editFbGrade, setEditFbGrade] = useState('');
  const [editFbRating, setEditFbRating] = useState(5);
  const [editFbComment, setEditFbComment] = useState('');
  const [confirmDeleteFbId, setConfirmDeleteFbId] = useState<string | null>(null);
  const [isAdminFbSaving, setIsAdminFbSaving] = useState(false);

  useEffect(() => {
    if (!site) return;
    setFirstName('');
    setPlayerGrade('');
    setRating(5);
    setComment('');
    setIsGuidedHelperOpen(false);
    setGuidedAnswers(EMPTY_GUIDED_ANSWERS);
    setModerationError(null);
    setSubmitSuccess(false);
    setEditingFbId(null);
    setConfirmDeleteFbId(null);
  }, [site?.id, site?.imageUrl]);

  useEffect(() => {
    if (!site) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [site, onClose]);

  if (!site) return null;

  const linkInfo = inspectGoogleSiteUrl(site.siteUrl, false);
  const portalGeneratedSiteId = extractPortalGeneratedSiteId(site.siteUrl);
  const creatorsText = site.creators.join(', ');

  const averageRating =
    feedbacks.length > 0
      ? feedbacks.reduce((sum, item) => sum + item.rating, 0) / feedbacks.length
      : null;

  const hasAnyGuidedAnswer = Object.values(guidedAnswers).some((val) => val.trim().length > 0);

  const handleApplyGuidedToComment = () => {
    const parts = GUIDED_FEEDBACK_POINTS.map((point) => {
      const val = guidedAnswers[point.id].trim();
      return val ? `${point.prefix} ${val}` : '';
    }).filter(Boolean);

    if (parts.length === 0) return;

    const combined = parts.join(' | ').slice(0, 350);
    setComment(combined);
    if (moderationError) setModerationError(null);
    if (submitSuccess) setSubmitSuccess(false);
  };

  const handleFeedbackSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitSuccess(false);

    const trimmedFirst = firstName.trim();
    const trimmedGrade = playerGrade.trim();
    const trimmedComment = comment.trim();

    if (!trimmedFirst) {
      setModerationError('אנא כתבו שם פרטי בלבד (ללא שם משפחה).');
      return;
    }

    if (/\s+/.test(trimmedFirst)) {
      setModerationError(
        'לשמירה על פרטיותכם, בשדה השם הפרטי יש לכתוב מילה אחת בלבד (ללא שם משפחה).'
      );
      return;
    }

    const displayName = formatStudentFirstNameAndNickname(trimmedFirst);
    if (!displayName) {
      setModerationError('אנא כתבו שם פרטי תקין.');
      return;
    }

    if (trimmedComment.length < 3) {
      setModerationError('אנא כתבו משוב של לפחות 3 תווים.');
      return;
    }

    const moderationResult = checkFeedbackModeration(
      `${displayName} ${trimmedGrade}`,
      trimmedComment
    );

    if (!moderationResult.isAllowed) {
      setModerationError(moderationResult.reasonMessage);
      return;
    }

    setModerationError(null);
    setIsSubmittingFeedback(true);
    try {
      await onAddFeedback({
        siteId: site.id,
        playerName: displayName,
        playerGrade: trimmedGrade || undefined,
        rating,
        comment: trimmedComment,
      });

      setFirstName('');
      setPlayerGrade('');
      setRating(5);
      setComment('');
      setGuidedAnswers(EMPTY_GUIDED_ANSWERS);
      setIsGuidedHelperOpen(false);
      setSubmitSuccess(true);
    } catch (err) {
      setModerationError(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'לא הצלחנו לשמור את המשוב כרגע. נסו שוב בעוד רגע.'
      );
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const handleStartAdminEditFeedback = (fb: SiteFeedback) => {
    setEditingFbId(fb.id);
    setEditFbName(fb.playerName);
    setEditFbGrade(fb.playerGrade || '');
    setEditFbRating(fb.rating);
    setEditFbComment(fb.comment);
    setConfirmDeleteFbId(null);
  };

  const handleSaveAdminEditFeedback = async (feedbackId: string) => {
    if (!onUpdateFeedback) return;
    const cleanName = sanitizeStudentDisplayName(editFbName);
    const cleanComment = editFbComment.trim();
    if (!cleanName || cleanComment.length < 3) return;
    setIsAdminFbSaving(true);
    try {
      await onUpdateFeedback(feedbackId, {
        playerName: cleanName,
        playerGrade: editFbGrade.trim(),
        rating: editFbRating,
        comment: cleanComment.slice(0, 350),
      });
      setEditingFbId(null);
    } finally {
      setIsAdminFbSaving(false);
    }
  };

  const handleConfirmAdminDeleteFeedback = async (feedbackId: string) => {
    if (!onDeleteFeedback) return;
    setIsAdminFbSaving(true);
    try {
      await onDeleteFeedback(feedbackId);
      setConfirmDeleteFbId(null);
    } finally {
      setIsAdminFbSaving(false);
    }
  };

  const formatHebrewDate = (isoDate: string): string => {
    try {
      return new Intl.DateTimeFormat('he-IL', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(new Date(isoDate));
    } catch {
      return '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-5 bg-slate-950/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-site-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl h-[100dvh] sm:h-auto sm:max-h-[92vh] flex flex-col bg-white sm:border-2 border-slate-950 rounded-none sm:rounded-2xl sm:shadow-[8px_8px_0px_#06b6d4] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* כותרת עליונה ופעולות */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 py-3 border-b-2 border-slate-950 bg-slate-50 shrink-0">
          <div className="min-w-0 flex-1">
            <h2
              id="modal-site-title"
              className="font-display text-lg sm:text-xl font-black text-slate-950 truncate"
            >
              {site.title}
            </h2>
            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs sm:text-sm text-slate-600">
              <span>יוצרים: {creatorsText}</span>
              <span aria-hidden="true">·</span>
              <span>שכבת {site.grade}</span>
              <span aria-hidden="true">·</span>
              <span>{(site.tags.length > 0 ? site.tags : [site.category]).join(' · ')}</span>
              {site.isFeatured && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" aria-hidden="true" />
                    <span>אתר נבחר</span>
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{linkInfo.domainLabel}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <GuideInfoButton
              sectionId="site-showcase-feedback"
              onOpenGuide={onOpenGuide}
              label="הסבר על מסך ההקדמה והמשובים"
            />
            {isAdminAuthorized && onManageSite && (
              <button
                type="button"
                onClick={() => onManageSite(site, 'details')}
                className="min-h-10 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border-2 border-slate-950 bg-amber-300 hover:bg-amber-200 text-slate-950 text-xs sm:text-sm font-black whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Settings2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>ניהול כרטיסייה ותמונה</span>
              </button>
            )}
            {portalGeneratedSiteId && onPlayPortalSite ? (
              <button
                type="button"
                onClick={() => onPlayPortalSite(portalGeneratedSiteId, site)}
                className="min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border-2 border-slate-950 bg-lime-400 text-slate-950 text-xs sm:text-sm font-extrabold shadow-[2px_2px_0px_#020617] hover:bg-lime-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                <Play className="w-4 h-4 shrink-0 fill-slate-950" aria-hidden="true" />
                <span>הפעלה בפורטל</span>
              </button>
            ) : (
              linkInfo.isValid &&
              linkInfo.normalizedUrl && (
                <a
                  href={linkInfo.normalizedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border-2 border-slate-950 bg-lime-400 text-slate-950 text-xs sm:text-sm font-extrabold shadow-[2px_2px_0px_#020617] hover:bg-lime-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  <span>פתיחת האתר בלשונית חדשה</span>
                  <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>
              )
            )}

            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="סגירת חלון האתר"
              className="min-w-10 min-h-10 inline-flex items-center justify-center rounded-lg border-2 border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:border-slate-950 hover:text-slate-950 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* גוף המודאל: מסך הקדמה של היוצרים + פתיחה בלשונית חדשה -> תיאור -> משובים */}
        <div className="overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* כרטיס מסך הפתיחה של התלמיד */}
          <div className="relative rounded-2xl overflow-hidden border-2 border-slate-950 bg-slate-950 text-white shadow-[5px_5px_0px_#020617]">
            <div className="absolute inset-0 opacity-40 pointer-events-none">
              <SitePreviewMedia
                title={site.title}
                creatorsText={creatorsText}
                grade={site.grade}
                primaryTag={site.tags[0] || site.category}
                siteUrl={site.siteUrl}
                imageUrl={site.imageUrl}
                variant="backdrop"
                alt=""
              />
            </div>
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/85 to-slate-900/75"
            />

            <div className="relative p-5 sm:p-8 flex flex-col justify-between gap-6 min-h-[300px]">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-cyan-300">
                <span className="font-bold">
                  הקדמה לאתר · שיעורי המחשבים, בית הספר חנה סנש
                </span>
                <span className="font-semibold text-amber-300">שכבת {site.grade}</span>
              </div>

              <div className="max-w-3xl space-y-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-amber-300">
                    <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>
                      {site.creators.length > 1 ? 'צוות היוצרים:' : 'יוצר/ת האתר:'}
                    </span>
                  </div>
                  <p className="font-display text-xl sm:text-2xl font-black text-white">
                    {creatorsText}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-900/85 border border-white/20 p-4 sm:p-5 space-y-1.5 backdrop-blur-xs">
                  <div className="text-xs font-bold text-cyan-300">
                    כמה מילים מאת {site.creators.length > 1 ? 'היוצרים' : 'היוצר'}:
                  </div>
                  <p className="text-sm sm:text-base text-slate-100 leading-relaxed whitespace-pre-line">
                    {site.creatorNote}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                {portalGeneratedSiteId && onPlayPortalSite ? (
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onPlayPortalSite(portalGeneratedSiteId, site)}
                      className="min-h-12 inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl border-2 border-white bg-lime-400 text-slate-950 text-sm sm:text-base font-black shadow-[4px_4px_0px_#ec4899] hover:bg-lime-300 hover:-translate-y-0.5 active:translate-y-0 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      <Play className="w-5 h-5 shrink-0 fill-slate-950" aria-hidden="true" />
                      <span>הפעל אתר אינטראקטיבי כאן (בפורטל)</span>
                    </button>
                    {linkInfo.normalizedUrl && (
                      <a
                        href={`#/play/${portalGeneratedSiteId}`}
                        onClick={() => onClose()}
                        className="min-h-12 inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border border-cyan-400/60 bg-slate-900/90 hover:bg-slate-800 text-cyan-300 text-xs sm:text-sm font-bold"
                      >
                        <span>מסך מלא</span>
                        <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                ) : linkInfo.isValid && linkInfo.normalizedUrl ? (
                  <a
                    href={linkInfo.normalizedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-12 inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl border-2 border-white bg-lime-400 text-slate-950 text-sm sm:text-base font-black shadow-[4px_4px_0px_#ec4899] hover:bg-lime-300 hover:-translate-y-0.5 active:translate-y-0 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <Globe className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>פתיחת אתר ה-Google Site בלשונית חדשה</span>
                    <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </a>
                ) : (
                  <span className="text-sm font-semibold text-rose-300">
                    כתובת האתר אינה תקינה — יש לעדכנה במסוף הניהול.
                  </span>
                )}

                {linkInfo.normalizedUrl && (
                  <span
                    dir="ltr"
                    className="text-xs font-mono text-slate-300 bg-slate-900/80 border border-slate-700 px-3 py-1.5 rounded-lg max-w-full sm:max-w-xs truncate"
                  >
                    {portalGeneratedSiteId
                      ? `#/play/${portalGeneratedSiteId}`
                      : linkInfo.normalizedUrl}
                  </span>
                )}
              </div>
            </div>
          </div>

          {site.isDemo && (
            <div
              role="status"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs sm:text-sm leading-relaxed"
            >
              <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                זהו כרטיס דוגמה להמחשת התצוגה. ברגע שייאושרו אתרי Google Sites אמיתיים של תלמידי בית הספר במסוף הניהול, הקישורים יובילו ישירות לאתרים שפורסמו.
              </span>
            </div>
          )}

          {/* תיאור האתר ופרטים נוספים */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-2 flex-1">
              <h3 className="font-display text-base font-bold text-slate-950">
                מה תמצאו באתר?
              </h3>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                {site.description}
              </p>
              <div className="pt-1 text-xs sm:text-sm text-slate-600">
                <span className="font-semibold text-slate-800">יוצרי האתר: </span>
                <span>{creatorsText}</span>
              </div>
            </div>

            <div className="sm:max-w-xs rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-600 leading-relaxed space-y-1">
              <div className="font-bold text-slate-900">צפייה ציבורית מכל מכשיר</div>
              <p>
                {portalGeneratedSiteId
                  ? 'תוצר אינטראקטיבי זה פועל ישירות בתוך הפורטל בסביבה בטוחה ופתוחה לכולם, במחשב ובנייד.'
                  : 'האתר נפתח בלשונית חדשה בגודל מלא כדי להבטיח תצוגה נקייה של כל הדפים והטמעות ה-Google Sites של התלמידים, גם מחוץ לחשבון הארגוני.'}
              </p>
            </div>
          </div>

          {/* אזור משובים עם בקרת תוכן */}
          <section
            aria-labelledby="feedback-section-title"
            className="pt-5 border-t border-slate-200 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageSquarePlus className="w-5 h-5 text-blue-600 shrink-0" aria-hidden="true" />
                <h3
                  id="feedback-section-title"
                  className="font-display text-lg font-bold text-slate-950"
                >
                  משוב ומחמאות ליוצרים
                </h3>
                <GuideInfoButton
                  sectionId="site-showcase-feedback"
                  onOpenGuide={onOpenGuide}
                  label="איך כותבים משוב מכבד ומועיל?"
                />
              </div>

              <div className="flex items-center gap-2 text-xs sm:text-sm text-slate-600 tabular-nums">
                {averageRating !== null ? (
                  <>
                    <Star className="w-4 h-4 text-amber-500 fill-amber-500 shrink-0" aria-hidden="true" />
                    <span className="font-bold text-slate-900">{averageRating.toFixed(1)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{feedbacks.length} משובים</span>
                  </>
                ) : (
                  <span>עדיין אין משובים לאתר זה — היו הראשונים לפרגן!</span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* טופס כתיבת משוב */}
              <form
                onSubmit={handleFeedbackSubmit}
                className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4"
              >
                <div className="flex items-start gap-2 text-xs text-slate-600 leading-relaxed">
                  <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    כתיבה מכבדת בלבד: לפני הפרסום מתבצעת בדיקה אוטומטית למניעת מילים פוגעניות, אלימות ותוכן מיני.
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="fb-first-name"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      שם פרטי בלבד (ללא שם משפחה) *
                    </label>
                    <input
                      id="fb-first-name"
                      type="text"
                      value={firstName}
                      onChange={(e) => {
                        setFirstName(e.target.value);
                        if (moderationError) setModerationError(null);
                      }}
                      maxLength={16}
                      placeholder="למשל: אורי"
                      className="w-full min-h-10 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="fb-player-grade"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      שכבה / אורח (לא חובה)
                    </label>
                    <input
                      id="fb-player-grade"
                      type="text"
                      value={playerGrade}
                      onChange={(e) => {
                        setPlayerGrade(e.target.value);
                        if (moderationError) setModerationError(null);
                      }}
                      maxLength={15}
                      placeholder="למשל: שכבה ד׳ / הורה"
                      className="w-full min-h-10 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                    דירוג האתר
                  </span>
                  <div className="flex items-center gap-1" role="group" aria-label="דירוג כוכבים">
                    {[1, 2, 3, 4, 5].map((starValue) => {
                      const active = starValue <= rating;
                      return (
                        <button
                          key={starValue}
                          type="button"
                          onClick={() => setRating(starValue)}
                          aria-label={`דירוג ${starValue} מתוך 5 כוכבים`}
                          aria-pressed={rating === starValue}
                          className="w-10 h-10 inline-flex items-center justify-center rounded-lg hover:bg-amber-50 transition-colors cursor-pointer"
                        >
                          <Star
                            className={`w-5 h-5 ${
                              active ? 'text-amber-500 fill-amber-500' : 'text-slate-300'
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* הרחבה נפתחת: 5 נקודות שעוזרות לתלמידים לכתוב משוב מפרגן ובונה */}
                <div className="rounded-xl border border-blue-200 bg-blue-50/60 overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={isGuidedHelperOpen}
                    aria-controls="fb-guided-helper-panel"
                    onClick={() => setIsGuidedHelperOpen((prev) => !prev)}
                    className="w-full min-h-10 px-3.5 py-2.5 flex items-center justify-between gap-2 text-right text-xs font-bold text-blue-900 hover:bg-blue-100/70 transition-colors cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                      <span>עזרה לכתיבת משוב: 5 נקודות על התוצר</span>
                    </span>
                    {isGuidedHelperOpen ? (
                      <ChevronUp className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                    )}
                  </button>

                  {isGuidedHelperOpen && (
                    <div
                      id="fb-guided-helper-panel"
                      className="px-3.5 pb-3.5 pt-2 border-t border-blue-200 bg-white space-y-3"
                    >
                      <p className="text-xs text-slate-600 leading-relaxed">
                        אפשר להיעזר ב-5 השאלות האלו כדי לכתוב משוב ברור ונעים ליוצרים — לבחור תשובה מהירה, לכתוב משפט קצר, ובסוף ללחוץ על הכפתור כדי להעביר למשוב:
                      </p>

                      <div className="space-y-3">
                        {GUIDED_FEEDBACK_POINTS.map((point) => (
                          <div
                            key={point.id}
                            className="pt-2.5 border-t border-slate-100 first:border-t-0 first:pt-0 space-y-1.5"
                          >
                            <label
                              htmlFor={`fb-guided-${point.id}`}
                              className="block text-xs font-bold text-slate-900"
                            >
                              {point.num}. {point.question}
                            </label>
                            <p className="text-[11px] text-slate-500 leading-snug">
                              {point.helper}
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {point.quickOptions.map((option) => {
                                const isSelected = guidedAnswers[point.id].trim() === option;
                                return (
                                  <button
                                    key={option}
                                    type="button"
                                    onClick={() =>
                                      setGuidedAnswers((prev) => ({
                                        ...prev,
                                        [point.id]: isSelected ? '' : option,
                                      }))
                                    }
                                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                                      isSelected
                                        ? 'bg-blue-600 text-white border-blue-600'
                                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50 hover:border-blue-300'
                                    }`}
                                  >
                                    {option}
                                  </button>
                                );
                              })}
                            </div>
                            <input
                              id={`fb-guided-${point.id}`}
                              type="text"
                              maxLength={85}
                              value={guidedAnswers[point.id]}
                              onChange={(e) =>
                                setGuidedAnswers((prev) => ({
                                  ...prev,
                                  [point.id]: e.target.value,
                                }))
                              }
                              placeholder={point.placeholder}
                              className="w-full min-h-9 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                            />
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          disabled={!hasAnyGuidedAnswer}
                          onClick={handleApplyGuidedToComment}
                          className="min-h-9 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          צרף את הנקודות למשוב שלי
                        </button>
                        {hasAnyGuidedAnswer && (
                          <button
                            type="button"
                            onClick={() => setGuidedAnswers(EMPTY_GUIDED_ANSWERS)}
                            className="min-h-9 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                          >
                            נקה נקודות
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label
                      htmlFor="fb-comment"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      המשוב שלך ליוצרים
                    </label>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      {comment.length}/350
                    </span>
                  </div>
                  <textarea
                    id="fb-comment"
                    rows={3}
                    value={comment}
                    onChange={(e) => {
                      setComment(e.target.value);
                      if (moderationError) setModerationError(null);
                      if (submitSuccess) setSubmitSuccess(false);
                    }}
                    maxLength={350}
                    placeholder="מה אהבתם באתר? איזה עמוד היה הכי מעניין?"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 resize-y"
                  />
                </div>

                {moderationError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 text-xs leading-relaxed"
                  >
                    <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{moderationError}</span>
                  </div>
                )}

                {submitSuccess && (
                  <div
                    role="status"
                    className="flex items-start gap-2.5 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs leading-relaxed"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>תודה רבה! המשוב נבדק ופורסם בהצלחה.</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmittingFeedback}
                  className="w-full min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-slate-950 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{isSubmittingFeedback ? 'בודק ושולח...' : 'בדיקה ושליחת משוב'}</span>
                </button>
              </form>

              {/* רשימת משובים שפורסמו */}
              <div className="lg:col-span-7 space-y-3">
                {feedbacks.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                    עדיין לא נכתבו משובים לאתר זה. כתבו פרגון או טיפ בונה ליוצרים!
                  </div>
                ) : (
                  feedbacks.map((item) => {
                    const isEditingThis = editingFbId === item.id;
                    return (
                      <div
                        key={item.id}
                        className="rounded-xl border border-slate-200 bg-white p-4 space-y-2"
                      >
                        {isEditingThis ? (
                          <div className="space-y-2.5">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <input
                                type="text"
                                maxLength={20}
                                value={editFbName}
                                onChange={(e) => setEditFbName(e.target.value)}
                                placeholder="שם פרטי"
                                className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs sm:text-sm"
                              />
                              <input
                                type="text"
                                maxLength={15}
                                value={editFbGrade}
                                onChange={(e) => setEditFbGrade(e.target.value)}
                                placeholder="שכבה / תפקיד"
                                className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs sm:text-sm"
                              />
                              <div className="flex items-center gap-0.5">
                                {[1, 2, 3, 4, 5].map((starVal) => (
                                  <button
                                    key={starVal}
                                    type="button"
                                    onClick={() => setEditFbRating(starVal)}
                                    className="p-1 rounded hover:bg-amber-50 cursor-pointer"
                                  >
                                    <Star
                                      className={`w-4 h-4 ${
                                        starVal <= editFbRating
                                          ? 'text-amber-500 fill-amber-500'
                                          : 'text-slate-300'
                                      }`}
                                    />
                                  </button>
                                ))}
                              </div>
                            </div>
                            <textarea
                              rows={2}
                              maxLength={350}
                              value={editFbComment}
                              onChange={(e) => setEditFbComment(e.target.value)}
                              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                            />
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setEditingFbId(null)}
                                className="px-3 py-1 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                              >
                                ביטול
                              </button>
                              <button
                                type="button"
                                disabled={isAdminFbSaving}
                                onClick={() => void handleSaveAdminEditFeedback(item.id)}
                                className="px-3 py-1 rounded-lg bg-slate-950 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                              >
                                שמירה
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                                <span>{item.playerName}</span>
                                {item.playerGrade && (
                                  <>
                                    <span aria-hidden="true" className="text-slate-400 font-normal">
                                      ·
                                    </span>
                                    <span className="text-xs font-medium text-slate-500">
                                      {item.playerGrade}
                                    </span>
                                  </>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                                <span
                                  className="inline-flex items-center gap-0.5"
                                  aria-label={`דירוג ${item.rating} מתוך 5`}
                                >
                                  {Array.from({ length: 5 }).map((_, idx) => (
                                    <Star
                                      key={idx}
                                      className={`w-3.5 h-3.5 ${
                                        idx < item.rating
                                          ? 'text-amber-500 fill-amber-500'
                                          : 'text-slate-200'
                                      }`}
                                      aria-hidden="true"
                                    />
                                  ))}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{formatHebrewDate(item.createdAt)}</span>

                                {isAdminAuthorized && onUpdateFeedback && (
                                  <button
                                    type="button"
                                    onClick={() => handleStartAdminEditFeedback(item)}
                                    className="px-2 py-0.5 rounded border border-slate-300 bg-slate-50 hover:bg-slate-100 text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Pencil className="w-3 h-3" aria-hidden="true" />
                                    <span>ערוך</span>
                                  </button>
                                )}

                                {isAdminAuthorized && onDeleteFeedback && (
                                  confirmDeleteFbId === item.id ? (
                                    <span className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        disabled={isAdminFbSaving}
                                        onClick={() => void handleConfirmAdminDeleteFeedback(item.id)}
                                        className="px-2 py-0.5 rounded bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                                      >
                                        אשר מחיקה
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteFbId(null)}
                                        className="px-1.5 py-0.5 rounded border border-slate-300 text-[11px] text-slate-700 cursor-pointer"
                                      >
                                        ביטול
                                      </button>
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteFbId(item.id)}
                                      className="px-2 py-0.5 rounded border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[11px] font-semibold text-rose-700 inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                                      <span>מחק</span>
                                    </button>
                                  )
                                )}
                              </div>
                            </div>

                            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                              {item.comment}
                            </p>
                          </>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
