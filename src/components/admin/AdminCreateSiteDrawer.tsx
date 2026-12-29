import React, { useState } from 'react';
import { AlertCircle, Plus, X } from 'lucide-react';

export interface NewSitePayload {
  title: string;
  url: string;
  grade: string;
  studentName: string;
  tags: string[];
  description: string;
}

interface AdminCreateSiteDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (payload: NewSitePayload) => Promise<void> | void;
}

const GRADE_OPTIONS = ["ג'", "ד'", "ה'", "ו'", 'כללי'];

export const AdminCreateSiteDrawer: React.FC<AdminCreateSiteDrawerProps> = ({
  isOpen,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [grade, setGrade] = useState("ה'");
  const [studentName, setStudentName] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [description, setDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const canSave = title.trim().length >= 2 && url.trim().startsWith('http');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    setErrorMsg(null);
    setIsSaving(true);
    try {
      await onSave({
        title: title.trim(),
        url: url.trim(),
        grade,
        studentName: studentName.trim() || 'צוות המורים',
        tags: tagsText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        description: description.trim(),
      });
      setTitle('');
      setUrl('');
      setStudentName('');
      setTagsText('');
      setDescription('');
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'שמירת האתר נכשלה. בדקו את הפרטים ונסו שוב.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div dir="rtl" className="fixed inset-0 z-50 flex justify-start">
      {/* רקע מעומעם לסגירה נוחה */}
      <div
        className="fixed inset-0 bg-stone-900/30 backdrop-blur-[2px]"
        onClick={onClose}
      />

      {/* מגירה צדדית */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="הוספת אתר או משחק חדש"
        className="relative z-10 w-full max-w-md bg-white h-full shadow-xl border-l border-stone-200 flex flex-col"
      >
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-stone-900 flex items-center gap-2">
            <Plus className="w-4 h-4 text-amber-600" aria-hidden="true" />
            <span>אתר / משחק חדש</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
            aria-label="סגור"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-stone-800 mb-1">
              שם המשחק / האתר *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="למשל: חידון לוח הכפל"
              maxLength={120}
              className="w-full min-h-10 px-3.5 py-2 rounded-lg border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-800 mb-1">
              קישור לאתר (URL) *
            </label>
            <input
              type="url"
              dir="ltr"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="w-full min-h-10 px-3.5 py-2 rounded-lg border border-stone-300 text-sm text-left focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-stone-800 mb-1">
                כיתה / שכבה
              </label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="w-full min-h-10 px-3 py-2 rounded-lg border border-stone-300 bg-white text-sm text-stone-800"
              >
                {GRADE_OPTIONS.map((g) => (
                  <option key={g} value={g}>
                    {g === 'כללי' ? 'כללי' : `כיתה ${g}`}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-800 mb-1">
                שם היוצר/ת
              </label>
              <input
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="למשל: נועה"
                maxLength={35}
                className="w-full min-h-10 px-3.5 py-2 rounded-lg border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-800 mb-1">
              תגיות (מופרדות בפסיק)
            </label>
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder="חשבון, חידון, מדעים"
              className="w-full min-h-10 px-3.5 py-2 rounded-lg border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-800 mb-1">
              תיאור קצר לתלמידים
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="משפט קצר שמסביר מה עושים במשחק..."
              maxLength={1500}
              className="w-full px-3.5 py-2 rounded-lg border border-stone-300 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 resize-none"
            />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-900 flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="pt-4 border-t border-stone-200 flex items-center gap-2">
            <button
              type="submit"
              disabled={!canSave || isSaving}
              className="flex-1 min-h-11 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:bg-stone-300 text-white text-sm font-semibold transition cursor-pointer disabled:cursor-not-allowed"
            >
              {isSaving ? 'שומר...' : 'שמור ופרסם בפורטל'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-11 px-4 py-2.5 rounded-xl border border-stone-300 hover:bg-stone-100 text-stone-700 text-sm font-medium transition cursor-pointer"
            >
              ביטול
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
};
