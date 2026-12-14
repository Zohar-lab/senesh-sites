import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  CheckCircle2,
  CloudUpload,
  Download,
  ExternalLink,
  ImagePlus,
  MessageSquare,
  Pencil,
  Plus,
  Save,
  ShieldAlert,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { isFirebaseStorageConfigured } from '../services/firebaseApp';
import {
  processComputerImageForUpload,
  uploadSiteCoverToStorage,
} from '../services/sitePreviewStorage';
import { SiteFeedback, SiteTag, StudentSiteItem } from '../types/portal';
import {
  inspectGoogleSiteUrl,
  normalizeHttpUrl,
  normalizeTags,
  parseCreatorsList,
  sanitizeStudentDisplayName,
  SITE_TAGS,
} from '../utils/portalUtils';
import {
  buildAutoScreenshotUrl,
  renderSmartCoverPngBlob,
  triggerCoverPngDownload,
} from '../utils/previewGenerator';
import { ResolvedPreviewKind, SitePreviewMedia } from './SitePreviewMedia';

export type SiteAdminSavePayload = Omit<StudentSiteItem, 'id' | 'isDemo'>;

interface SiteAdminEditModalProps {
  isOpen: boolean;
  site: StudentSiteItem | null;
  feedbacks: SiteFeedback[];
  initialTab?: 'details' | 'feedbacks';
  onClose: () => void;
  onSaveSite: (
    payload: SiteAdminSavePayload,
    existingSite: StudentSiteItem | null
  ) => Promise<void>;
  onDeleteSite?: (site: StudentSiteItem) => Promise<void>;
  onAddFeedback?: (
    input: Omit<SiteFeedback, 'id' | 'createdAt'>
  ) => Promise<void>;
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
}

const GRADE_OPTIONS = ["א'-ב'", "ג'-ד'", "ה'-ו'"];

export const SiteAdminEditModal: React.FC<SiteAdminEditModalProps> = ({
  isOpen,
  site,
  feedbacks,
  initialTab = 'details',
  onClose,
  onSaveSite,
  onDeleteSite,
  onAddFeedback,
  onUpdateFeedback,
  onDeleteFeedback,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activeTab, setActiveTab] = useState<'details' | 'feedbacks'>(initialTab);
  const [title, setTitle] = useState('');
  const [creatorsText, setCreatorsText] = useState('');
  const [creatorNote, setCreatorNote] = useState('');
  const [grade, setGrade] = useState("ג'-ד'");
  const [tags, setTags] = useState<SiteTag[]>(['חקר ומדע']);
  const [isFeatured, setIsFeatured] = useState(false);
  const [description, setDescription] = useState('');
  const [siteUrl, setSiteUrl] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [status, setStatus] = useState('מאושר');

  const [previewKind, setPreviewKind] = useState<ResolvedPreviewKind>('smart-cover');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isSavingSite, setIsSavingSite] = useState(false);
  const [confirmDeleteSite, setConfirmDeleteSite] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // ניהול משובים
  const [showAddFeedback, setShowAddFeedback] = useState(false);
  const [newFbName, setNewFbName] = useState('');
  const [newFbGrade, setNewFbGrade] = useState('');
  const [newFbRating, setNewFbRating] = useState(5);
  const [newFbComment, setNewFbComment] = useState('');
  const [isSavingFeedback, setIsSavingFeedback] = useState(false);

  const [editingFeedbackId, setEditingFeedbackId] = useState<string | null>(null);
  const [editFbName, setEditFbName] = useState('');
  const [editFbGrade, setEditFbGrade] = useState('');
  const [editFbRating, setEditFbRating] = useState(5);
  const [editFbComment, setEditFbComment] = useState('');
  const [confirmDeleteFbId, setConfirmDeleteFbId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(site ? initialTab : 'details');
    setFeedbackMsg(null);
    setConfirmDeleteSite(false);
    setShowAddFeedback(false);
    setEditingFeedbackId(null);
    setConfirmDeleteFbId(null);
    setNewFbName('');
    setNewFbGrade('');
    setNewFbRating(5);
    setNewFbComment('');

    if (site) {
      setTitle(site.title || '');
      setCreatorsText((site.creators || []).join(', '));
      setCreatorNote(site.creatorNote || '');
      setGrade(site.grade || "ג'-ד'");
      setTags(normalizeTags(site.tags, site.category));
      setIsFeatured(Boolean(site.isFeatured));
      setDescription(site.description || '');
      setSiteUrl(site.siteUrl || '');
      setImageUrl(site.imageUrl?.startsWith('http') ? site.imageUrl : '');
      setStatus(site.status || 'מאושר');
    } else {
      setTitle('');
      setCreatorsText('');
      setCreatorNote('');
      setGrade("ג'-ד'");
      setTags(['חקר ומדע']);
      setIsFeatured(false);
      setDescription('');
      setSiteUrl('');
      setImageUrl('');
      setStatus('מאושר');
    }
  }, [isOpen, site, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const isEditing = site !== null;
  const parsedCreatorsPreview = parseCreatorsList(creatorsText);
  const linkInfo = siteUrl.trim() ? inspectGoogleSiteUrl(siteUrl, false) : null;

  const toggleTag = (tag: SiteTag) => {
    setFeedbackMsg(null);
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleComputerImageSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setIsUploadingImage(true);
    setFeedbackMsg(null);
    try {
      const processed = await processComputerImageForUpload(file);
      const slug = site?.id || title.trim() || 'site-cover';
      const uploadedUrl = await uploadSiteCoverToStorage(
        slug,
        processed.blob,
        processed.extension,
        processed.contentType
      );
      setImageUrl(uploadedUrl);
      setFeedbackMsg({
        type: 'success',
        text: 'התמונה מהמחשב הועלתה לענן! לחצו על "שמירת כרטיסיית האתר" כדי לשמור אותה באתר.',
      });
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'העלאת התמונה מהמחשב נכשלה.',
      });
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleApplyAutoScreenshot = () => {
    setFeedbackMsg(null);
    const check = inspectGoogleSiteUrl(siteUrl, false);
    if (!check.isValid) {
      setFeedbackMsg({
        type: 'error',
        text: check.errorMessage || 'הזינו תחילה קישור אתר תקין כדי להפיק צילום מסך.',
      });
      return;
    }
    const shotUrl = buildAutoScreenshotUrl(check.normalizedUrl, 1200, 675);
    if (!shotUrl) {
      setFeedbackMsg({
        type: 'error',
        text: 'כתובת האתר ארוכה מדי לצילום מסך אוטומטי. העלו תמונה מהמחשב או הפיקו עטיפת נושא.',
      });
      return;
    }
    setImageUrl(shotUrl);
    setFeedbackMsg({
      type: check.isOrgScopedUrl ? 'error' : 'success',
      text: check.isOrgScopedUrl
        ? 'קישור צילום המסך הוזן. כיוון שזהו קישור ארגוני, בדקו בתצוגה המקדימה שלא מופיע מסך התחברות — מומלץ להעלות תמונה מהמחשב.'
        : 'קישור צילום המסך הוזן! בדקו בתצוגה המקדימה ושמרו את הכרטיסייה.',
    });
  };

  const handleGenerateSmartCover = async () => {
    setIsUploadingImage(true);
    setFeedbackMsg(null);
    try {
      const blob = await renderSmartCoverPngBlob({
        title: title.trim() || 'אתר תלמידים',
        creatorsText: parsedCreatorsPreview.join(', '),
        grade,
        primaryTag: tags[0] || 'כרזה ומידע',
      });
      const slug = site?.id || title.trim() || 'smart-cover';
      const uploadedUrl = await uploadSiteCoverToStorage(slug, blob, 'png', 'image/png');
      setImageUrl(uploadedUrl);
      setFeedbackMsg({
        type: 'success',
        text: 'עטיפת הנושא נשמרה בענן! לחצו "שמירת כרטיסיית האתר" לסיום.',
      });
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'שמירת עטיפת הנושא בענן נכשלה.',
      });
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleDownloadSmartCover = async () => {
    setIsUploadingImage(true);
    setFeedbackMsg(null);
    try {
      const safeTitle = title.trim() || 'אתר תלמידים';
      const blob = await renderSmartCoverPngBlob({
        title: safeTitle,
        creatorsText: parsedCreatorsPreview.join(', '),
        grade,
        primaryTag: tags[0] || 'כרזה ומידע',
      });
      triggerCoverPngDownload(blob, safeTitle);
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text:
          err instanceof Error ? err.message : 'הורדת עטיפת ה-PNG נכשלה.',
      });
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleSubmitSite = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedbackMsg(null);

    const cleanTitle = title.trim();
    const check = inspectGoogleSiteUrl(siteUrl, false);
    if (!cleanTitle) {
      setFeedbackMsg({ type: 'error', text: 'יש להזין שם לאתר או לתוצר.' });
      return;
    }
    if (!check.isValid) {
      setFeedbackMsg({
        type: 'error',
        text: check.errorMessage || 'יש להזין קישור תקין שמתחיל ב-https://.',
      });
      return;
    }
    if (tags.length === 0) {
      setFeedbackMsg({
        type: 'error',
        text: 'יש לבחור לפחות תווית אחת מהרשימה.',
      });
      return;
    }

    const cleanImage = imageUrl.trim() ? normalizeHttpUrl(imageUrl) : '';
    if (imageUrl.trim() && !cleanImage) {
      setFeedbackMsg({
        type: 'error',
        text: 'כתובת התמונה אינה תקינה. השאירו ריק, העלו מהמחשב, או הזינו URL חוקי.',
      });
      return;
    }

    const payload: SiteAdminSavePayload = {
      title: cleanTitle.slice(0, 120),
      creators: parsedCreatorsPreview,
      creatorNote:
        creatorNote.trim() ||
        `האתר "${cleanTitle}" נבנה במסגרת שיעורי המחשבים בבית הספר חנה סנש.`,
      grade: grade.trim() || "ג'-ד'",
      category: tags[0],
      tags,
      isFeatured,
      description:
        description.trim() ||
        'תוצר תלמידים מבית הספר חנה סנש. לחצו לצפייה!',
      siteUrl: check.normalizedUrl,
      imageUrl: cleanImage,
      status,
      ...(site?.ownerUid ? { ownerUid: site.ownerUid } : {}),
      ...(site?.sourcePromptId ? { sourcePromptId: site.sourcePromptId } : {}),
    };

    setIsSavingSite(true);
    try {
      await onSaveSite(payload, site);
      onClose();
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text:
          err instanceof Error && !err.message.startsWith('{')
            ? err.message
            : 'שמירת כרטיסיית האתר נכשלה. ודאו הרשאות ונסו שוב.',
      });
    } finally {
      setIsSavingSite(false);
    }
  };

  const handleConfirmDeleteSite = async () => {
    if (!site || !onDeleteSite) return;
    setIsSavingSite(true);
    setFeedbackMsg(null);
    try {
      await onDeleteSite(site);
      onClose();
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text:
          err instanceof Error && !err.message.startsWith('{')
            ? err.message
            : 'מחיקת האתר נכשלה.',
      });
      setConfirmDeleteSite(false);
    } finally {
      setIsSavingSite(false);
    }
  };

  const handleAddFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!site || !onAddFeedback) return;

    const cleanName = sanitizeStudentDisplayName(newFbName);
    const cleanComment = newFbComment.trim();
    if (!cleanName) {
      setFeedbackMsg({
        type: 'error',
        text: 'יש להזין שם פרטי תקין למשוב (ללא שם משפחה וללא @).',
      });
      return;
    }
    if (cleanComment.length < 3) {
      setFeedbackMsg({
        type: 'error',
        text: 'תוכן המשוב חייב להכיל לפחות 3 תווים.',
      });
      return;
    }

    setIsSavingFeedback(true);
    setFeedbackMsg(null);
    try {
      await onAddFeedback({
        siteId: site.id,
        playerName: cleanName,
        playerGrade: newFbGrade.trim() || undefined,
        rating: newFbRating,
        comment: cleanComment.slice(0, 350),
      });
      setNewFbName('');
      setNewFbGrade('');
      setNewFbRating(5);
      setNewFbComment('');
      setShowAddFeedback(false);
      setFeedbackMsg({ type: 'success', text: 'המשוב נוסף בהצלחה לכרטיסיית האתר.' });
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text:
          err instanceof Error && !err.message.startsWith('{')
            ? err.message
            : 'הוספת המשוב נכשלה.',
      });
    } finally {
      setIsSavingFeedback(false);
    }
  };

  const startEditFeedback = (fb: SiteFeedback) => {
    setEditingFeedbackId(fb.id);
    setEditFbName(fb.playerName);
    setEditFbGrade(fb.playerGrade || '');
    setEditFbRating(fb.rating);
    setEditFbComment(fb.comment);
    setConfirmDeleteFbId(null);
    setFeedbackMsg(null);
  };

  const handleSaveEditedFeedback = async (feedbackId: string) => {
    if (!onUpdateFeedback) return;
    const cleanName = sanitizeStudentDisplayName(editFbName);
    const cleanComment = editFbComment.trim();
    if (!cleanName) {
      setFeedbackMsg({
        type: 'error',
        text: 'שם המשוב אינו תקין (שם פרטי בלבד, ללא @).',
      });
      return;
    }
    if (cleanComment.length < 3) {
      setFeedbackMsg({
        type: 'error',
        text: 'תוכן המשוב חייב להכיל לפחות 3 תווים.',
      });
      return;
    }

    setIsSavingFeedback(true);
    setFeedbackMsg(null);
    try {
      await onUpdateFeedback(feedbackId, {
        playerName: cleanName,
        playerGrade: editFbGrade.trim(),
        rating: editFbRating,
        comment: cleanComment.slice(0, 350),
      });
      setEditingFeedbackId(null);
      setFeedbackMsg({ type: 'success', text: 'המשוב עודכן בהצלחה.' });
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text:
          err instanceof Error && !err.message.startsWith('{')
            ? err.message
            : 'עדכון המשוב נכשל.',
      });
    } finally {
      setIsSavingFeedback(false);
    }
  };

  const handleConfirmDeleteFeedback = async (feedbackId: string) => {
    if (!onDeleteFeedback) return;
    setIsSavingFeedback(true);
    setFeedbackMsg(null);
    try {
      await onDeleteFeedback(feedbackId);
      setConfirmDeleteFbId(null);
      setFeedbackMsg({ type: 'success', text: 'המשוב נמחק מהאתר.' });
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text:
          err instanceof Error && !err.message.startsWith('{')
            ? err.message
            : 'מחיקת המשוב נכשלה.',
      });
    } finally {
      setIsSavingFeedback(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center p-0 sm:p-5 bg-slate-950/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="site-admin-edit-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl h-[100dvh] sm:h-auto sm:max-h-[92vh] flex flex-col bg-white sm:border-2 border-slate-950 rounded-none sm:rounded-2xl sm:shadow-[8px_8px_0px_#06b6d4] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* כותרת קומפקטית */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 bg-slate-950 text-white border-b-2 border-lime-400 shrink-0">
          <div className="min-w-0">
            <h2
              id="site-admin-edit-title"
              className="font-display text-base sm:text-lg font-black text-white truncate"
            >
              {isEditing ? `ניהול כרטיסיית אתר · ${site.title}` : 'הוספת אתר חדש לפורטל'}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5 truncate">
              עריכת כל פרטי הכרטיסייה, העלאת תמונת שער מהמחשב וניהול משובי מבקרים
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגירת חלון ניהול האתר"
            className="min-w-9 min-h-9 inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* לשוניות פנימיות: פרטי כרטיסייה | משובים */}
        {isEditing && (
          <div className="flex items-center gap-2 px-4 sm:px-6 py-2.5 bg-slate-50 border-b border-slate-200 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('details')}
              className={`min-h-9 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'details'
                  ? 'bg-slate-950 text-lime-300 border-slate-950'
                  : 'bg-white text-slate-700 border-slate-300 hover:border-slate-950'
              }`}
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>פרטי כרטיסיית הפרסום והתמונה</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('feedbacks')}
              className={`min-h-9 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'feedbacks'
                  ? 'bg-slate-950 text-cyan-300 border-slate-950'
                  : 'bg-white text-slate-700 border-slate-300 hover:border-slate-950'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
              <span>ניהול משובים</span>
              <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-900 text-[11px] font-black tabular-nums">
                {feedbacks.length}
              </span>
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {feedbackMsg && (
            <div
              role={feedbackMsg.type === 'error' ? 'alert' : 'status'}
              className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs sm:text-sm font-semibold ${
                feedbackMsg.type === 'error'
                  ? 'bg-rose-50 border-rose-300 text-rose-900'
                  : 'bg-emerald-50 border-emerald-300 text-emerald-900'
              }`}
            >
              {feedbackMsg.type === 'error' ? (
                <ShieldAlert className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <span>{feedbackMsg.text}</span>
            </div>
          )}

          {activeTab === 'details' ? (
            <form onSubmit={handleSubmitSite} className="space-y-5">
              {/* שורה 1: שם + שכבה + סטטוס + נבחר */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                <div className="sm:col-span-5">
                  <label htmlFor="admin-site-title" className="block text-xs font-bold text-slate-800 mb-1">
                    שם האתר / היצירה *
                  </label>
                  <input
                    id="admin-site-title"
                    type="text"
                    required
                    maxLength={120}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="למשל: מעבדת מצבי הצבירה"
                    className="w-full min-h-10 px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-slate-950 focus:ring-2 focus:ring-cyan-400"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label htmlFor="admin-site-grade" className="block text-xs font-bold text-slate-800 mb-1">
                    שכבת גיל / כיתה
                  </label>
                  <select
                    id="admin-site-grade"
                    value={GRADE_OPTIONS.includes(grade) ? grade : '__custom__'}
                    onChange={(e) => {
                      if (e.target.value !== '__custom__') {
                        setGrade(e.target.value);
                      }
                    }}
                    className="w-full min-h-10 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-semibold focus:outline-none focus:border-slate-950"
                  >
                    {GRADE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                    {!GRADE_OPTIONS.includes(grade) && (
                      <option value="__custom__">{grade}</option>
                    )}
                  </select>
                </div>

                <div className="sm:col-span-4">
                  <label htmlFor="admin-site-status" className="block text-xs font-bold text-slate-800 mb-1">
                    סטטוס פרסום בפורטל
                  </label>
                  <select
                    id="admin-site-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full min-h-10 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-bold focus:outline-none focus:border-slate-950"
                  >
                    <option value="מאושר">מאושר (גלוי בפורטל)</option>
                    <option value="ממתין">ממתין לאישור</option>
                    <option value="נדחה">נדחה / מוסתר</option>
                  </select>
                </div>
              </div>

              {/* שורה 2: יוצרים + קישור לאתר + נבחר */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="admin-site-creators" className="block text-xs font-bold text-slate-800 mb-1">
                    יוצרים (שם פרטי/כינוי, מופרד בפסיק) *
                  </label>
                  <input
                    id="admin-site-creators"
                    type="text"
                    value={creatorsText}
                    onChange={(e) => setCreatorsText(e.target.value)}
                    placeholder="למשל: נועה, אדם (מלך הקוד)"
                    className="w-full min-h-10 px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-slate-950"
                  />
                  <div className="mt-1 text-[11px] text-slate-500">
                    יוצג בכרטיסייה: <strong className="text-slate-800">{parsedCreatorsPreview.join(', ')}</strong>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label htmlFor="admin-site-url" className="block text-xs font-bold text-slate-800">
                      קישור לאתר המפורסם *
                    </label>
                    {linkInfo?.isValid && linkInfo.normalizedUrl && (
                      <a
                        href={linkInfo.normalizedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:underline"
                      >
                        <span>בדיקת האתר</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                  <input
                    id="admin-site-url"
                    type="text"
                    dir="ltr"
                    required
                    maxLength={500}
                    value={siteUrl}
                    onChange={(e) => setSiteUrl(e.target.value)}
                    placeholder="https://sites.google.com/..."
                    className="w-full min-h-10 px-3 py-2 rounded-lg border border-slate-300 font-mono text-xs sm:text-sm focus:outline-none focus:border-slate-950"
                  />
                </div>
              </div>

              {/* אתר נבחר בדף הראשי */}
              <label className="inline-flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-amber-300 bg-amber-50/70 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="w-4 h-4 accent-amber-600 rounded"
                />
                <Star
                  className={`w-4 h-4 shrink-0 ${
                    isFeatured ? 'text-amber-500 fill-amber-500' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <span className="text-xs sm:text-sm font-bold text-slate-900">
                  סמן כ&quot;אתר נבחר&quot; (יופיע במדור הראשי ובמדור הנבחרים)
                </span>
              </label>

              {/* תמונת שער + העלאה מהמחשב */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ImagePlus className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                    <span className="text-xs sm:text-sm font-bold text-slate-900">
                      תמונת שער לכרטיסייה (16:9)
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-600">
                    {previewKind === 'saved'
                      ? 'תמונה מותאמת אישית'
                      : previewKind === 'screenshot'
                        ? 'צילום מסך אוטומטי'
                        : 'עטיפת נושא חכמה'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
                  <div className="sm:col-span-5 relative aspect-video rounded-lg overflow-hidden border border-slate-300 bg-slate-900">
                    <SitePreviewMedia
                      title={title.trim() || 'אתר תלמידים'}
                      creatorsText={parsedCreatorsPreview.join(', ')}
                      grade={grade}
                      primaryTag={tags[0] || 'כרזה ומידע'}
                      siteUrl={siteUrl}
                      imageUrl={imageUrl}
                      variant="admin-preview"
                      onResolvedSourceChange={({ kind }) => setPreviewKind(kind)}
                    />
                  </div>

                  <div className="sm:col-span-7 space-y-2.5">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleComputerImageSelected(e)}
                      className="sr-only"
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isUploadingImage}
                        onClick={() => fileInputRef.current?.click()}
                        className="min-h-9 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border-2 border-slate-950 bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-black cursor-pointer disabled:opacity-50 whitespace-nowrap"
                      >
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {isUploadingImage ? 'מעלה תמונה...' : 'העלאת תמונה מהמחשב'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={isUploadingImage}
                        onClick={handleApplyAutoScreenshot}
                        className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:border-slate-950 text-slate-800 text-xs font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                      >
                        <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>צילום מסך מהקישור</span>
                      </button>

                      {isFirebaseStorageConfigured && (
                        <button
                          type="button"
                          disabled={isUploadingImage}
                          onClick={() => void handleGenerateSmartCover()}
                          className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 text-xs font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                        >
                          <CloudUpload className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>עטיפת נושא לענן</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isUploadingImage}
                        onClick={() => void handleDownloadSmartCover()}
                        className="min-h-9 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>PNG</span>
                      </button>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label htmlFor="admin-site-image-url" className="text-[11px] font-semibold text-slate-700">
                          או הזינו קישור תמונה ישיר (https://...)
                        </label>
                        {imageUrl.trim() && (
                          <button
                            type="button"
                            onClick={() => setImageUrl('')}
                            className="text-[11px] font-bold text-rose-700 hover:underline cursor-pointer"
                          >
                            נקה תמונה
                          </button>
                        )}
                      </div>
                      <input
                        id="admin-site-image-url"
                        type="text"
                        dir="ltr"
                        maxLength={500}
                        value={imageUrl}
                        onChange={(e) => setImageUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full min-h-9 px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-mono text-xs focus:outline-none focus:border-slate-950"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* תוויות הכרטיסייה */}
              <div>
                <span className="block text-xs font-bold text-slate-800 mb-1.5">
                  תוויות הכרטיסייה (תואמות לכרטיסיות דף האתרים ולמחוללים) *
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {SITE_TAGS.map((tag) => {
                    const active = tags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleTag(tag)}
                        className={`min-h-8 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'border-slate-950 bg-lime-400 text-slate-950'
                            : 'border-slate-300 bg-white text-slate-700 hover:border-slate-950'
                        }`}
                      >
                        {active && <Check className="w-3 h-3 shrink-0" aria-hidden="true" />}
                        <span>{tag}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* הקדמה ותיאור */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="admin-site-note" className="block text-xs font-bold text-slate-800 mb-1">
                    כמה מילים מאת היוצרים (יוצג במסך ההקדמה)
                  </label>
                  <textarea
                    id="admin-site-note"
                    rows={3}
                    maxLength={1000}
                    value={creatorNote}
                    onChange={(e) => setCreatorNote(e.target.value)}
                    placeholder="הקדמה אישית על האתר או המשחק..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-slate-950"
                  />
                </div>

                <div>
                  <label htmlFor="admin-site-desc" className="block text-xs font-bold text-slate-800 mb-1">
                    תיאור קצר לכרטיסייה בגלריה
                  </label>
                  <textarea
                    id="admin-site-desc"
                    rows={3}
                    maxLength={1500}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="מה תמצאו באתר או במשחק?"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-slate-950"
                  />
                </div>
              </div>

              {/* פעולות תחתונות */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
                <div>
                  {isEditing && onDeleteSite && (
                    confirmDeleteSite ? (
                      <div className="inline-flex items-center gap-2 bg-rose-50 border border-rose-300 px-3 py-1.5 rounded-lg">
                        <span className="text-xs font-bold text-rose-900">למחוק לצמיתות?</span>
                        <button
                          type="button"
                          disabled={isSavingSite}
                          onClick={() => void handleConfirmDeleteSite()}
                          className="px-2.5 py-1 rounded bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 cursor-pointer"
                        >
                          אישור מחיקה
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSite(false)}
                          className="px-2 py-1 rounded bg-white border border-slate-300 text-xs font-semibold text-slate-700 cursor-pointer"
                        >
                          ביטול
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteSite(true)}
                        className="min-h-10 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-bold cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                        <span>מחיקת האתר</span>
                      </button>
                    )
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isSavingSite}
                    onClick={onClose}
                    className="min-h-10 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-100 cursor-pointer"
                  >
                    ביטול
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingSite || isUploadingImage}
                    className="min-h-10 inline-flex items-center gap-1.5 px-5 py-2 rounded-lg border-2 border-slate-950 bg-lime-400 hover:bg-lime-300 text-slate-950 text-sm font-black shadow-[3px_3px_0px_#020617] cursor-pointer disabled:opacity-60"
                  >
                    <Save className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {isSavingSite
                        ? 'שומר...'
                        : isEditing
                          ? 'שמירת כרטיסיית האתר'
                          : 'הוספת האתר לפורטל'}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          ) : (
            /* לשונית ניהול משובים */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
                <div className="text-xs sm:text-sm text-slate-700">
                  סה&quot;כ <strong className="font-black text-slate-950 tabular-nums">{feedbacks.length}</strong>{' '}
                  משובים על כרטיסייה זו
                </div>
                {onAddFeedback && (
                  <button
                    type="button"
                    onClick={() => setShowAddFeedback((prev) => !prev)}
                    className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-950 bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-extrabold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{showAddFeedback ? 'סגירת טופס הוספה' : 'הוספת משוב חדש'}</span>
                  </button>
                )}
              </div>

              {showAddFeedback && onAddFeedback && (
                <form
                  onSubmit={handleAddFeedbackSubmit}
                  className="rounded-xl border border-cyan-300 bg-cyan-50/50 p-4 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        שם פרטי *
                      </label>
                      <input
                        type="text"
                        maxLength={20}
                        value={newFbName}
                        onChange={(e) => setNewFbName(e.target.value)}
                        placeholder="למשל: דניאל"
                        className="w-full min-h-9 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-800 mb-1">
                        שכבה / תפקיד (לא חובה)
                      </label>
                      <input
                        type="text"
                        maxLength={15}
                        value={newFbGrade}
                        onChange={(e) => setNewFbGrade(e.target.value)}
                        placeholder="למשל: שכבה ה׳ / מורה"
                        className="w-full min-h-9 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                    <div>
                      <span className="block text-xs font-bold text-slate-800 mb-1">דירוג</span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((starVal) => (
                          <button
                            key={starVal}
                            type="button"
                            onClick={() => setNewFbRating(starVal)}
                            className="p-1.5 rounded hover:bg-amber-100 cursor-pointer"
                            aria-label={`דירוג ${starVal}`}
                          >
                            <Star
                              className={`w-4 h-4 ${
                                starVal <= newFbRating
                                  ? 'text-amber-500 fill-amber-500'
                                  : 'text-slate-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      תוכן המשוב *
                    </label>
                    <textarea
                      rows={2}
                      maxLength={350}
                      value={newFbComment}
                      onChange={(e) => setNewFbComment(e.target.value)}
                      placeholder="כתבו משוב מפרגן ובונה..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="submit"
                      disabled={isSavingFeedback}
                      className="min-h-9 px-4 py-1.5 rounded-lg bg-slate-950 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                    >
                      {isSavingFeedback ? 'שומר...' : 'שמירת משוב'}
                    </button>
                  </div>
                </form>
              )}

              {feedbacks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                  עדיין לא פורסמו משובים לכרטיסייה זו.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {feedbacks.map((fb) => {
                    const isEditingThis = editingFeedbackId === fb.id;
                    return (
                      <div
                        key={fb.id}
                        className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5"
                      >
                        {isEditingThis ? (
                          <div className="space-y-3">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                              <div>
                                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                  שם פרטי *
                                </label>
                                <input
                                  type="text"
                                  maxLength={20}
                                  value={editFbName}
                                  onChange={(e) => setEditFbName(e.target.value)}
                                  className="w-full min-h-9 px-2.5 py-1 rounded-lg border border-slate-300 text-sm"
                                />
                              </div>
                              <div>
                                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                                  שכבה / תפקיד
                                </label>
                                <input
                                  type="text"
                                  maxLength={15}
                                  value={editFbGrade}
                                  onChange={(e) => setEditFbGrade(e.target.value)}
                                  className="w-full min-h-9 px-2.5 py-1 rounded-lg border border-slate-300 text-sm"
                                />
                              </div>
                              <div>
                                <span className="block text-[11px] font-bold text-slate-700 mb-1">
                                  דירוג
                                </span>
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
                                onClick={() => setEditingFeedbackId(null)}
                                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
                              >
                                ביטול
                              </button>
                              <button
                                type="button"
                                disabled={isSavingFeedback}
                                onClick={() => void handleSaveEditedFeedback(fb.id)}
                                className="px-3.5 py-1.5 rounded-lg bg-slate-950 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer disabled:opacity-50"
                              >
                                שמור שינויים
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                                <span>{fb.playerName}</span>
                                {fb.playerGrade && (
                                  <span className="text-xs font-medium text-slate-500">
                                    · {fb.playerGrade}
                                  </span>
                                )}
                                <span className="inline-flex items-center gap-0.5">
                                  {Array.from({ length: 5 }).map((_, i) => (
                                    <Star
                                      key={i}
                                      className={`w-3.5 h-3.5 ${
                                        i < fb.rating
                                          ? 'text-amber-500 fill-amber-500'
                                          : 'text-slate-200'
                                      }`}
                                    />
                                  ))}
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5">
                                {onUpdateFeedback && (
                                  <button
                                    type="button"
                                    onClick={() => startEditFeedback(fb)}
                                    className="px-2.5 py-1 rounded-md border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Pencil className="w-3 h-3" aria-hidden="true" />
                                    <span>ערוך</span>
                                  </button>
                                )}
                                {onDeleteFeedback && (
                                  confirmDeleteFbId === fb.id ? (
                                    <div className="inline-flex items-center gap-1">
                                      <button
                                        type="button"
                                        disabled={isSavingFeedback}
                                        onClick={() => void handleConfirmDeleteFeedback(fb.id)}
                                        className="px-2.5 py-1 rounded-md bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 cursor-pointer"
                                      >
                                        אשר מחיקה
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteFbId(null)}
                                        className="px-2 py-1 rounded-md border border-slate-300 text-xs text-slate-700 cursor-pointer"
                                      >
                                        ביטול
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteFbId(fb.id)}
                                      className="px-2.5 py-1 rounded-md border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 inline-flex items-center gap-1 cursor-pointer"
                                    >
                                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                                      <span>מחק</span>
                                    </button>
                                  )
                                )}
                              </div>
                            </div>
                            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                              {fb.comment}
                            </p>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
