import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Loader2,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  addEditorToFirestore,
  fetchEditorsForAdmin,
  formatFirestoreErrorMessage,
  removeEditorFromFirestore,
  upsertImportedSitesToFirestore,
} from '../../services/firestorePortal';
import { AuthorizedEditor, StudentSiteItem } from '../../types/portal';

interface TeamSettingsTabProps {
  currentUserEmail?: string | null;
  allSites: StudentSiteItem[];
}

export const TeamSettingsTab: React.FC<TeamSettingsTabProps> = ({
  currentUserEmail,
  allSites,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editors, setEditors] = useState<AuthorizedEditor[]>([]);
  const [isLoadingEditors, setIsLoadingEditors] = useState<boolean>(true);
  const [newEmail, setNewEmail] = useState<string>('');
  const [isAddingEditor, setIsAddingEditor] = useState<boolean>(false);
  const [removingEmail, setRemovingEmail] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const loadEditors = async () => {
    setIsLoadingEditors(true);
    try {
      const list = await fetchEditorsForAdmin();
      setEditors(list);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: formatFirestoreErrorMessage(err, 'טעינת רשימת העורכים נכשלה.'),
      });
    } finally {
      setIsLoadingEditors(false);
    }
  };

  useEffect(() => {
    void loadEditors();
  }, []);

  const handleAddEditor = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newEmail.trim().toLowerCase();
    if (!cleaned || !cleaned.includes('@')) {
      setFeedback({ type: 'error', text: 'יש להזין כתובת אימייל תקינה.' });
      return;
    }
    setFeedback(null);
    setIsAddingEditor(true);
    try {
      await addEditorToFirestore(cleaned, currentUserEmail || '');
      setNewEmail('');
      await loadEditors();
      setFeedback({
        type: 'success',
        text: `העורך/ת ${cleaned} נוספו לרשימת המורשים.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: formatFirestoreErrorMessage(err, 'הוספת העורך נכשלה.'),
      });
    } finally {
      setIsAddingEditor(false);
    }
  };

  const handleRemoveEditor = async (email: string) => {
    setFeedback(null);
    setRemovingEmail(email);
    try {
      await removeEditorFromFirestore(email);
      await loadEditors();
      setFeedback({
        type: 'success',
        text: `ההרשאה עבור ${email} הוסרה.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: formatFirestoreErrorMessage(err, 'הסרת העורך נכשלה.'),
      });
    } finally {
      setRemovingEmail(null);
    }
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      sitesCount: allSites.length,
      sites: allSites,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `senesh-portal-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImportJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    setIsImporting(true);

    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw) as unknown;
      const rawList = Array.isArray(parsed)
        ? parsed
        : parsed && typeof parsed === 'object' && 'sites' in parsed && Array.isArray((parsed as { sites?: unknown }).sites)
          ? (parsed as { sites: unknown[] }).sites
          : null;

      if (!rawList) {
        throw new Error('מבנה קובץ הגיבוי אינו תקין (נדרש מערך אתרים או שדה sites).');
      }

      const result = await upsertImportedSitesToFirestore(
        rawList as StudentSiteItem[]
      );
      setFeedback({
        type: 'success',
        text: `ייבוא JSON הושלם: נוספו ${result.added}, עודכנו ${result.updated}, דולגו ${result.skipped}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: formatFirestoreErrorMessage(err, 'ייבוא קובץ ה-JSON נכשל.'),
      });
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-stone-900">
          צוות והגדרות
        </h2>
        <p className="text-sm text-stone-600 mt-0.5">
          ניהול עורכים מורשים וייצוא/ייבוא גיבוי JSON מלא של מאגר האתרים.
        </p>
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl px-4 py-3 border text-sm font-medium ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* ניהול עורכים מורשים */}
      <section className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-amber-600" aria-hidden="true" />
          <h3 className="font-display text-lg font-bold text-stone-900">
            עורכים ומורים מורשים
          </h3>
        </div>

        <form onSubmit={(e) => void handleAddEditor(e)} className="flex flex-wrap gap-2">
          <input
            type="email"
            dir="ltr"
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
            placeholder="teacher@edu-haifa.org.il"
            className="flex-1 min-w-[240px] min-h-11 px-3.5 py-2 rounded-xl border border-stone-300 text-sm text-left focus:outline-none focus:border-amber-600"
          />
          <button
            type="submit"
            disabled={isAddingEditor}
            className="min-h-11 inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            {isAddingEditor ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <UserPlus className="w-4 h-4" aria-hidden="true" />
            )}
            <span>הוסף עורך</span>
          </button>
        </form>

        {isLoadingEditors ? (
          <div className="h-20 bg-stone-50 rounded-xl animate-pulse" />
        ) : (
          <ul className="divide-y divide-stone-100 border border-stone-200 rounded-xl overflow-hidden">
            {editors.map((ed) => (
              <li
                key={ed.email}
                className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 bg-white text-sm"
              >
                <div className="space-y-0.5">
                  <div className="font-semibold text-stone-900" dir="ltr">
                    {ed.email}
                  </div>
                  <div className="text-xs text-stone-500">
                    {ed.role === 'super_admin' ? 'מנהל ראשי' : 'עורך מורשה'}
                  </div>
                </div>

                {ed.role !== 'super_admin' && (
                  <button
                    type="button"
                    disabled={removingEmail === ed.email}
                    onClick={() => void handleRemoveEditor(ed.email)}
                    className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-rose-50 hover:text-rose-700 text-stone-600 text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>הסר</span>
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ייצוא וייבוא גיבוי JSON */}
      <section className="bg-white border border-stone-200 rounded-2xl p-5 space-y-4">
        <div>
          <h3 className="font-display text-lg font-bold text-stone-900">
            גיבוי ושחזור נתונים (JSON)
          </h3>
          <p className="text-xs text-stone-600 mt-1">
            הורידו עותק גיבוי של כל אתרי הפורטל או שחזרו מתוך קובץ גיבוי קיים.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-stone-900 text-sm font-bold cursor-pointer"
          >
            <Download className="w-4 h-4 text-amber-600" aria-hidden="true" />
            <span>ייצוא גיבוי JSON ({allSites.length})</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImportJsonFile(e)}
            className="hidden"
          />
          <button
            type="button"
            disabled={isImporting}
            onClick={() => fileInputRef.current?.click()}
            className="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-sm font-bold cursor-pointer disabled:opacity-60"
          >
            {isImporting ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{isImporting ? 'מייבא...' : 'ייבוא גיבוי JSON'}</span>
          </button>
        </div>
      </section>
    </div>
  );
};
