import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  HelpCircle,
  Lightbulb,
  Loader2,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  applyFinancialGradeToWizardState,
  buildFinalPromptText,
  createDefaultWizardState,
  FINANCIAL_GRADE_LEVELS,
  getCreationTrackConfig,
  getFinancialGradeProfile,
  MAGIC_CREATION_TRACKS,
} from '../../data/magicGeneratorConfig';
import {
  createGamePromptInFirestore,
  formatFirestoreErrorMessage,
  submitStudentSite,
  updateGamePromptInFirestore,
} from '../../services/firestorePortal';
import { isFirebaseConfigured } from '../../services/firebaseApp';
import {
  FinancialGradeLevel,
  GamePromptWizardState,
  MagicCreationType,
  SavedGamePromptItem,
  SiteTag,
} from '../../types/portal';
import { sanitizeStudentDisplayName } from '../../utils/portalUtils';

interface StudentPromptWizardProps {
  user: User | null;
  isSigningIn: boolean;
  onSignIn: () => Promise<void>;
  initialPromptToLoad?: SavedGamePromptItem | null;
  onConsumedInitialPrompt?: () => void;
  onSavedSuccess?: (mode: 'draft' | 'submitted') => void;
  onOpenLibrary: () => void;
}

const TOTAL_WIZARD_STEPS = 6;

const CLASS_OPTIONS = [
  'א׳',
  'ב׳',
  'ג׳',
  'ד׳',
  'ה׳',
  'ו׳',
];

const QUICK_SUMMARY_CHIPS: Partial<Record<MagicCreationType, string[]>> = {
  game: [
    'דמות אוספת כוכבים ונזהרת ממכשולים',
    'תחרות מהירות מול השעון עם 3 שלבים',
    'מסע הרפתקאות לאיסוף מפתחות סודיים',
  ],
  'financial-edu': [
    'תכנון קנייה חכמה בתקציב קבוע',
    'זיהוי צורך מול רצון וחישוב עודף',
    'השוואת מחירים והגנה מפני פרסומות מטעות',
  ],
  quiz: [
    'חידון טריוויה מדורג עם הסבר לכל תשובה',
    'אתגר נכון או לא נכון נגד הזמן',
    'מסע תחנות עם בונוסים על רצף תשובות',
  ],
  'escape-room': [
    'סדרת 3 מנעולים עם חידות מתמטיקה ולוגיקה',
    'חיפוש רמזים מוסתרים בחדר המדעים',
    'פתיחת כספת בעזרת צופן אותיות',
  ],
  story: [
    'סיפור בחירות שבו הקורא מחליט מה יקרה',
    'יומן מסע אינטראקטיבי עם דילמות חברתיות',
    'הרפתקה מאוירת עם 3 סיומים שונים',
  ],
};

const QUICK_CONFLICT_CHIPS = [
  'טיימר שרץ לאחור ומוסיף מתח',
  'מכשולים זזים שמורידים לב חיים',
  'החלטות מוגבלות בתקציב או במספר ניסיונות',
  'חידות שצריך לפתור לפני שהשער נסגר',
];

const QUICK_WIN_CHIPS = [
  'להגיע לקו הסיום עם 100 נקודות לפחות',
  'לפתור את כל 3 השלבים בלי לאבד את כל הלבבות',
  'לסיים את המשימה בתוך התקציב המוגדר',
  'לענות נכון על לפחות 8 מתוך 10 שאלות',
];

const QUICK_DIFFICULTY_PRESETS = [
  {
    label: 'הדרגתי קלאסי',
    easy: 'קצב איטי, 5 ניסיונות ורמז פתוח',
    medium: 'קצב בינוני, 3 ניסיונות ואתגרים משתנים',
    hard: 'קצב מהיר, 2 ניסיונות ושעון עצר',
  },
  {
    label: 'לפי נושאים',
    easy: 'שאלות בסיס ומושגי פתיחה',
    medium: 'שילוב 2 חוקים או השוואת נתונים',
    hard: 'אתגר משולב עם הסחה והגבלת זמן',
  },
];

const QUICK_CONTROL_CHIPS = [
  'לחיצה בעכבר או נגיעה במסך (מתאים גם לטלפון)',
  'מקשי החצים לתזוזה ורווח לקפיצה / אישור',
  'בחירת קלפים וגרירה אל המקום המתאים',
];

interface ReadinessCheckResult {
  isReady: boolean;
  items: { label: string; passed: boolean; hint: string }[];
}

export const StudentPromptWizard: React.FC<StudentPromptWizardProps> = ({
  user,
  isSigningIn,
  onSignIn,
  initialPromptToLoad = null,
  onConsumedInitialPrompt,
  onSavedSuccess,
  onOpenLibrary,
}) => {
  const [step, setStep] = useState<number>(1);
  const [wizard, setWizard] = useState<GamePromptWizardState>(() =>
    createDefaultWizardState('game')
  );
  const [creatorFirstName, setCreatorFirstName] = useState<string>('');
  const [className, setClassName] = useState<string>('ד׳');
  const [existingPromptId, setExistingPromptId] = useState<string | null>(null);
  const [publishedSiteUrl, setPublishedSiteUrl] = useState<string>('');

  const [isHintOpen, setIsHintOpen] = useState<boolean>(false);
  const [isPromptPreviewOpen, setIsPromptPreviewOpen] = useState<boolean>(false);
  const [readinessResult, setReadinessResult] = useState<ReadinessCheckResult | null>(null);
  const [isSavingDraft, setIsSavingDraft] = useState<boolean>(false);
  const [isSubmittingReview, setIsSubmittingReview] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  // אתחול שם פרטי מהמשתמש המחובר
  useEffect(() => {
    if (user?.displayName && !creatorFirstName.trim()) {
      const clean = sanitizeStudentDisplayName(user.displayName);
      if (clean) setCreatorFirstName(clean);
    }
  }, [user?.displayName]);

  // טעינת פרומפט קיים לעריכה מתוך "היצירות שלי"
  useEffect(() => {
    if (!initialPromptToLoad) return;

    const inferredType =
      initialPromptToLoad.creationType ||
      initialPromptToLoad.wizardState?.creationType ||
      'game';
    const base = createDefaultWizardState(inferredType);

    setWizard(
      initialPromptToLoad.wizardState
        ? {
            ...base,
            ...initialPromptToLoad.wizardState,
            creationType: inferredType,
          }
        : {
            ...base,
            gameName: initialPromptToLoad.gameName || initialPromptToLoad.promptName,
          }
    );
    setCreatorFirstName(initialPromptToLoad.creatorFirstName || '');
    setClassName(initialPromptToLoad.className || 'ד׳');
    setExistingPromptId(initialPromptToLoad.id);
    setPublishedSiteUrl(initialPromptToLoad.createdSiteUrl || '');
    setStep(1);
    setReadinessResult(null);
    setStatusMessage(null);
    onConsumedInitialPrompt?.();
  }, [initialPromptToLoad, onConsumedInitialPrompt]);

  const activeTrack = useMemo(
    () => getCreationTrackConfig(wizard.creationType),
    [wizard.creationType]
  );

  const financialProfile = useMemo(
    () =>
      wizard.creationType === 'financial-edu'
        ? getFinancialGradeProfile(wizard.financialGrade)
        : null,
    [wizard.creationType, wizard.financialGrade]
  );

  const finalPromptText = useMemo(() => buildFinalPromptText(wizard), [wizard]);

  const handleTrackChange = (nextType: MagicCreationType) => {
    const nextState = createDefaultWizardState(
      nextType,
      undefined,
      nextType === 'financial-edu' ? (wizard.financialGrade || "ג'") : undefined
    );
    setWizard((prev) => ({
      ...nextState,
      gameName: prev.gameName,
      gameSummary: prev.gameSummary,
    }));
    setReadinessResult(null);
    setStatusMessage(null);
  };

  const handleFinancialGradeChange = (grade: FinancialGradeLevel) => {
    setWizard((prev) => applyFinancialGradeToWizardState(prev, grade));
    setReadinessResult(null);
  };

  const handleRunReadinessCheck = () => {
    const items = [
      {
        label: 'שם היצירה',
        passed: wizard.gameName.trim().length >= 2,
        hint: 'כתבו שם קצר וברור ליצירה בשלב 1',
      },
      {
        label: 'מה עושים ביצירה',
        passed: wizard.gameSummary.trim().length >= 8,
        hint: 'תארו ב-1–2 משפטים מה השחקן עושה בשלב 1',
      },
      {
        label: 'מטרה וניצחון',
        passed: wizard.winCondition.trim().length >= 4,
        hint: 'הגדירו איך מנצחים או משלימים את היצירה בשלב 3',
      },
      {
        label: 'רמות קושי ומקשים',
        passed:
          wizard.easyLevel.trim().length >= 3 &&
          wizard.controls.trim().length >= 3,
        hint: 'ודאו שרמת הפתיחה ואופן השליטה מלאים בשלבים 4–5',
      },
      {
        label: 'פרטי היוצר/ת',
        passed: sanitizeStudentDisplayName(creatorFirstName).length >= 1,
        hint: 'השלימו שם פרטי (ללא שם משפחה) וכיתה',
      },
    ];

    setReadinessResult({
      isReady: items.every((item) => item.passed),
      items,
    });
  };

  const ensureValidBasicsForAction = (): string | null => {
    if (!wizard.gameName.trim()) {
      return 'כדאי לתת ליצירה שם בשלב 1 לפני השמירה.';
    }
    if (!sanitizeStudentDisplayName(creatorFirstName)) {
      return 'כתבו שם פרטי קצר (ללא שם משפחה) כדי שנוכל לשמור את היצירה על שמכם.';
    }
    return null;
  };

  const handleSaveDraft = async () => {
    setStatusMessage(null);
    const basicErr = ensureValidBasicsForAction();
    if (basicErr) {
      setStatusMessage({ type: 'error', text: basicErr });
      return;
    }

    if (!isFirebaseConfigured) {
      setStatusMessage({
        type: 'error',
        text: 'שירות הענן אינו מוגדר בסביבה זו כרגע.',
      });
      return;
    }

    if (!user?.uid || !user?.email) {
      setStatusMessage({
        type: 'error',
        text: 'כדי לשמור טיוטה בענן יש להתחבר תחילה עם חשבון Google.',
      });
      return;
    }

    setIsSavingDraft(true);
    try {
      const payload = {
        creationType: activeTrack.id,
        promptName: wizard.gameName.trim(),
        gameName: wizard.gameName.trim(),
        creatorFirstName: sanitizeStudentDisplayName(creatorFirstName) || 'תלמיד',
        className: className.trim() || 'כללי',
        promptText: finalPromptText,
        productionStatus: 'draft' as const,
        createdSiteUrl: publishedSiteUrl.trim(),
        isManualEdited: false,
        wizardState: {
          ...wizard,
          currentStep: step,
        },
      };

      if (existingPromptId) {
        await updateGamePromptInFirestore(existingPromptId, payload);
      } else {
        const createdId = await createGamePromptInFirestore(
          user.uid,
          user.email,
          payload
        );
        setExistingPromptId(createdId);
      }

      setStatusMessage({
        type: 'success',
        text: 'הטיוטה נשמרה בהצלחה ב"היצירות שלי"!',
      });
      onSavedSuccess?.('draft');
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: formatFirestoreErrorMessage(err, 'שמירת הטיוטה נכשלה.'),
      });
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handleSubmitForReview = async () => {
    setStatusMessage(null);
    const basicErr = ensureValidBasicsForAction();
    if (basicErr) {
      setStatusMessage({ type: 'error', text: basicErr });
      return;
    }

    if (!isFirebaseConfigured) {
      setStatusMessage({
        type: 'error',
        text: 'שירות הענן אינו מוגדר בסביבה זו כרגע.',
      });
      return;
    }

    setIsSubmittingReview(true);
    try {
      const cleanCreator = sanitizeStudentDisplayName(creatorFirstName) || 'תלמיד';
      const cleanClass = className.trim() || "ג'-ד'";
      let linkedPromptId = existingPromptId || '';

      // אם התלמיד מחובר — נשמור/נעדכן את הפרומפט בספרייה כדי שלמורה יהיה פרומפט מקור בתור האישורים
      if (user?.uid && user?.email) {
        const promptPayload = {
          creationType: activeTrack.id,
          promptName: wizard.gameName.trim(),
          gameName: wizard.gameName.trim(),
          creatorFirstName: cleanCreator,
          className: cleanClass,
          promptText: finalPromptText,
          productionStatus: 'ממתין' as const,
          createdSiteUrl: publishedSiteUrl.trim(),
          isManualEdited: false,
          wizardState: {
            ...wizard,
            currentStep: step,
          },
        };

        if (linkedPromptId) {
          await updateGamePromptInFirestore(linkedPromptId, promptPayload);
        } else {
          linkedPromptId = await createGamePromptInFirestore(
            user.uid,
            user.email,
            promptPayload
          );
          setExistingPromptId(linkedPromptId);
        }
      }

      const tags: SiteTag[] = [activeTrack.defaultSiteTag];
      await submitStudentSite({
        title: wizard.gameName.trim(),
        creators: [cleanCreator],
        creatorNote: `נוצר באשף היצירה (${activeTrack.title})`,
        grade: cleanClass,
        category: tags[0],
        tags,
        description:
          wizard.gameSummary.trim() ||
          `${activeTrack.title} שיצר/ה ${cleanCreator} מכיתה ${cleanClass}.`,
        siteUrl: publishedSiteUrl.trim(),
        imageUrl: '',
        status: 'pending',
        ownerUid: user?.uid || undefined,
        sourcePromptId: linkedPromptId || undefined,
      });

      setStatusMessage({
        type: 'success',
        text: 'היצירה נשלחה למורה לאישור! תוכלו לעקוב אחריה בלשונית "ממתין למורה" ב"היצירות שלי".',
      });
      onSavedSuccess?.('submitted');
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: formatFirestoreErrorMessage(err, 'השליחה לאישור המורה נכשלה.'),
      });
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(finalPromptText);
      setCopiedPrompt(true);
      window.setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadTxt = () => {
    const safeName =
      wizard.gameName.trim().replace(/[^a-zA-Z0-9\u0590-\u05FF_-]/g, '_') || 'prompt';
    const blob = new Blob([finalPromptText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeName}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const activeHintText = useMemo(() => {
    const help = activeTrack.stepHelp[step] || activeTrack.stepHelp[1];
    if (!help) return '';
    const firstExample = help.examples[0];
    return [
      help.whatToWrite,
      help.ageTip,
      firstExample ? `דוגמה: ${firstExample.label}` : '',
    ]
      .filter(Boolean)
      .join(' · ');
  }, [activeTrack, step]);

  const summaryChips =
    QUICK_SUMMARY_CHIPS[activeTrack.id] || QUICK_SUMMARY_CHIPS.game || [];

  return (
    <section
      dir="rtl"
      className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6"
    >
      {/* כותרת ושורת התקדמות נקייה */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
              ליצור משחק ואתר שלב אחר שלב
            </h1>
            <p className="text-sm text-stone-600 mt-1">
              {activeTrack.title} · שלב{' '}
              <span className="font-bold tabular-nums">{step}</span> מתוך{' '}
              <span className="tabular-nums">{TOTAL_WIZARD_STEPS}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsHintOpen((prev) => !prev)}
            aria-expanded={isHintOpen}
            className="min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-stone-200 bg-white text-stone-700 hover:bg-stone-100 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Lightbulb className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
            <span>{isHintOpen ? 'הסתר רמז' : 'רמז מתקפל'}</span>
          </button>
        </div>

        {/* מד התקדמות */}
        <div className="grid grid-cols-6 gap-2" role="tablist" aria-label="שלבי האשף">
          {[1, 2, 3, 4, 5, 6].map((stepNum) => {
            const isCurrent = step === stepNum;
            const isDone = step > stepNum;
            return (
              <button
                key={stepNum}
                type="button"
                onClick={() => {
                  setStep(stepNum);
                  setStatusMessage(null);
                }}
                aria-current={isCurrent ? 'step' : undefined}
                className={`h-2.5 rounded-full transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-amber-600'
                    : isDone
                      ? 'bg-amber-300'
                      : 'bg-stone-200 hover:bg-stone-300'
                }`}
                title={`מעבר לשלב ${stepNum}`}
              />
            );
          })}
        </div>
      </div>

      {/* רמז מתקפל */}
      {isHintOpen && activeHintText && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-stone-800 leading-relaxed">
          <div className="flex items-start gap-2.5">
            <HelpCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
            <p>{activeHintText}</p>
          </div>
        </div>
      )}

      {/* כרטיס שלב בודד */}
      <div className="bg-white border border-stone-200 rounded-2xl shadow-xs p-5 sm:p-7 space-y-6">
        {step === 1 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-xl font-bold text-stone-900">
                1. מה יוצרים היום ואיך קוראים לזה?
              </h2>
              <p className="text-sm text-stone-600 mt-1">
                בחרו סוג יצירה ומלאו שם קצר ליצירה ולכם.
              </p>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-bold text-stone-700">סוג היצירה</span>
              <div className="flex flex-wrap gap-2">
                {MAGIC_CREATION_TRACKS.map((track) => {
                  const active = track.id === activeTrack.id;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => handleTrackChange(track.id)}
                      className={`min-h-10 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-amber-600 text-white'
                          : 'bg-stone-100 text-stone-800 hover:bg-stone-200'
                      }`}
                    >
                      {track.shortLabel}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-stone-500 pt-1">{activeTrack.explanation}</p>
            </div>

            {wizard.creationType === 'financial-edu' && financialProfile && (
              <div className="rounded-xl bg-stone-50 border border-stone-200 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-stone-800">
                    התאמה לכיתה בחינוך פיננסי
                  </span>
                  <div className="flex items-center gap-1.5">
                    {FINANCIAL_GRADE_LEVELS.map((grade) => {
                      const active = (wizard.financialGrade || "ג'") === grade;
                      return (
                        <button
                          key={grade}
                          type="button"
                          onClick={() => handleFinancialGradeChange(grade)}
                          className={`min-h-9 px-3 py-1 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-amber-600 text-white'
                              : 'bg-white border border-stone-200 text-stone-700 hover:bg-stone-100'
                          }`}
                        >
                          כיתה {grade.replace("'", '׳')}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <p className="text-xs text-stone-600">
                  {financialProfile.themeTitle} · {financialProfile.mathSkills}
                </p>
                <div className="flex flex-wrap gap-2">
                  {financialProfile.curriculumAnchors.map((anchor) => (
                    <button
                      key={anchor.id}
                      type="button"
                      onClick={() =>
                        setWizard((prev) => ({
                          ...prev,
                          ...anchor.patch,
                          gameName: prev.gameName || anchor.patch.gameName || anchor.label,
                        }))
                      }
                      className="min-h-9 px-3 py-1.5 rounded-lg bg-white border border-stone-200 hover:border-amber-500 text-xs font-medium text-stone-800 transition-colors cursor-pointer"
                    >
                      {anchor.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="block text-xs font-bold text-stone-800">
                  שם פרטי של היוצר/ת (ללא שם משפחה)
                </span>
                <input
                  type="text"
                  value={creatorFirstName}
                  onChange={(e) => setCreatorFirstName(e.target.value)}
                  placeholder="למשל: נועה או דניאל"
                  maxLength={35}
                  className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white text-sm text-stone-900 focus:outline-none focus:border-amber-600"
                />
              </label>

              <div className="space-y-1.5">
                <span className="block text-xs font-bold text-stone-800">כיתה</span>
                <div className="flex flex-wrap gap-1.5">
                  {CLASS_OPTIONS.map((cls) => (
                    <button
                      key={cls}
                      type="button"
                      onClick={() => setClassName(cls)}
                      className={`min-h-11 px-3 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        className === cls
                          ? 'bg-stone-900 text-white'
                          : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                      }`}
                    >
                      {cls}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <label className="block space-y-1.5">
              <span className="block text-xs font-bold text-stone-800">
                {activeTrack.fields.nameLabel}
              </span>
              <input
                type="text"
                value={wizard.gameName}
                onChange={(e) =>
                  setWizard((prev) => ({ ...prev, gameName: e.target.value }))
                }
                placeholder={activeTrack.fields.namePlaceholder}
                maxLength={120}
                className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white text-sm text-stone-900 focus:outline-none focus:border-amber-600"
              />
            </label>

            <div className="space-y-2">
              <label className="block space-y-1.5">
                <span className="block text-xs font-bold text-stone-800">
                  {activeTrack.fields.summaryLabel}
                </span>
                <textarea
                  rows={3}
                  value={wizard.gameSummary}
                  onChange={(e) =>
                    setWizard((prev) => ({ ...prev, gameSummary: e.target.value }))
                  }
                  placeholder={activeTrack.fields.summaryPlaceholder}
                  maxLength={900}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-white text-sm text-stone-900 focus:outline-none focus:border-amber-600"
                />
              </label>

              <div className="flex flex-wrap gap-1.5">
                {summaryChips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() =>
                      setWizard((prev) => ({ ...prev, gameSummary: chip }))
                    }
                    className="min-h-9 px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-amber-50 hover:text-amber-800 text-xs font-medium text-stone-700 transition-colors cursor-pointer"
                  >
                    + {chip}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-xl font-bold text-stone-900">
                2. עולם היצירה ונקודת המבט
              </h2>
              <p className="text-sm text-stone-600 mt-1">
                בחרו את מבנה המסך ואם יש משחק מוכר שממנו קיבלתם השראה.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() =>
                  setWizard((prev) => ({ ...prev, isRealWorldBased: 'no' }))
                }
                className={`p-4 rounded-xl border text-right transition-colors cursor-pointer ${
                  wizard.isRealWorldBased === 'no'
                    ? 'border-amber-600 bg-amber-50/70'
                    : 'border-stone-200 bg-white hover:bg-stone-50'
                }`}
              >
                <p className="text-sm font-bold text-stone-900">
                  {activeTrack.fields.realWorldNoTitle}
                </p>
                <p className="text-xs text-stone-600 mt-1">
                  {activeTrack.fields.realWorldNoHint}
                </p>
              </button>

              <button
                type="button"
                onClick={() =>
                  setWizard((prev) => ({ ...prev, isRealWorldBased: 'yes' }))
                }
                className={`p-4 rounded-xl border text-right transition-colors cursor-pointer ${
                  wizard.isRealWorldBased === 'yes'
                    ? 'border-amber-600 bg-amber-50/70'
                    : 'border-stone-200 bg-white hover:bg-stone-50'
                }`}
              >
                <p className="text-sm font-bold text-stone-900">
                  {activeTrack.fields.realWorldYesTitle}
                </p>
                <p className="text-xs text-stone-600 mt-1">
                  {activeTrack.fields.realWorldYesHint}
                </p>
              </button>
            </div>

            {wizard.isRealWorldBased === 'yes' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="block text-xs font-bold text-stone-800">
                    {activeTrack.fields.realWorldInputLabel}
                  </span>
                  <input
                    type="text"
                    value={wizard.realWorldGame}
                    onChange={(e) =>
                      setWizard((prev) => ({ ...prev, realWorldGame: e.target.value }))
                    }
                    placeholder={activeTrack.fields.realWorldInputPlaceholder}
                    className="w-full min-h-11 px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="block text-xs font-bold text-stone-800">
                    {activeTrack.fields.twistInputLabel}
                  </span>
                  <input
                    type="text"
                    value={wizard.digitalTwist}
                    onChange={(e) =>
                      setWizard((prev) => ({ ...prev, digitalTwist: e.target.value }))
                    }
                    placeholder={activeTrack.fields.twistInputPlaceholder}
                    className="w-full min-h-11 px-3.5 py-2 rounded-xl border border-stone-300 text-sm"
                  />
                </label>
              </div>
            )}

            <div className="space-y-2">
              <span className="block text-xs font-bold text-stone-800">
                ממד התצוגה
              </span>
              <div className="flex flex-wrap gap-2">
                {(['2D', '3D'] as const).map((dim) => (
                  <button
                    key={dim}
                    type="button"
                    onClick={() => setWizard((prev) => ({ ...prev, dimension: dim }))}
                    className={`min-h-10 px-4 py-2 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      wizard.dimension === dim
                        ? 'bg-amber-600 text-white'
                        : 'bg-stone-100 text-stone-800 hover:bg-stone-200'
                    }`}
                  >
                    {dim === '2D' ? activeTrack.fields.dim2dTitle : activeTrack.fields.dim3dTitle}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-bold text-stone-800">
                {activeTrack.fields.cameraQuestionLabel}
              </span>
              <div className="flex flex-wrap gap-2">
                {(
                  Object.keys(activeTrack.fields.cameraOptions) as Array<
                    GamePromptWizardState['cameraView']
                  >
                ).map((cam) => (
                  <button
                    key={cam}
                    type="button"
                    onClick={() => setWizard((prev) => ({ ...prev, cameraView: cam }))}
                    className={`min-h-10 px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      wizard.cameraView === cam
                        ? 'bg-stone-900 text-white'
                        : 'bg-stone-100 text-stone-800 hover:bg-stone-200'
                    }`}
                  >
                    {activeTrack.fields.cameraOptions[cam]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-xl font-bold text-stone-900">
                3. איך מנצחים ומה האתגר?
              </h2>
              <p className="text-sm text-stone-600 mt-1">
                בחרו מהר מהרשימה או כתבו משפט משלכם.
              </p>
            </div>

            <div className="space-y-2">
              <label className="block space-y-1.5">
                <span className="block text-xs font-bold text-stone-800">
                  {activeTrack.fields.winLabel}
                </span>
                <input
                  type="text"
                  value={wizard.winCondition}
                  onChange={(e) =>
                    setWizard((prev) => ({ ...prev, winCondition: e.target.value }))
                  }
                  placeholder={activeTrack.fields.winPlaceholder}
                  className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
                />
              </label>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_WIN_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() =>
                      setWizard((prev) => ({ ...prev, winCondition: chip }))
                    }
                    className="min-h-9 px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-amber-50 hover:text-amber-800 text-xs font-medium text-stone-700 cursor-pointer"
                  >
                    + {chip}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block space-y-1.5">
                <span className="block text-xs font-bold text-stone-800">
                  {activeTrack.fields.conflictLabel}
                </span>
                <input
                  type="text"
                  value={wizard.conflictObstacle}
                  onChange={(e) =>
                    setWizard((prev) => ({ ...prev, conflictObstacle: e.target.value }))
                  }
                  placeholder={activeTrack.fields.conflictPlaceholder}
                  className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
                />
              </label>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_CONFLICT_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() =>
                      setWizard((prev) => ({ ...prev, conflictObstacle: chip }))
                    }
                    className="min-h-9 px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-amber-50 hover:text-amber-800 text-xs font-medium text-stone-700 cursor-pointer"
                  >
                    + {chip}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-1.5">
              <span className="block text-xs font-bold text-stone-800">
                {activeTrack.fields.loseLabel}
              </span>
              <input
                type="text"
                value={wizard.loseCondition}
                onChange={(e) =>
                  setWizard((prev) => ({ ...prev, loseCondition: e.target.value }))
                }
                placeholder={activeTrack.fields.losePlaceholder}
                className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
              />
            </label>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold text-stone-900">
                  4. שלוש רמות קושי
                </h2>
                <p className="text-sm text-stone-600 mt-1">
                  איך האתגר גדל מהשלב הראשון עד השלב המתקדם?
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_DIFFICULTY_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      setWizard((prev) => ({
                        ...prev,
                        easyLevel: preset.easy,
                        mediumLevel: preset.medium,
                        hardLevel: preset.hard,
                      }))
                    }
                    className="min-h-9 px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-amber-50 hover:text-amber-800 text-xs font-semibold text-stone-700 cursor-pointer"
                  >
                    מלא אוטומטית: {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <label className="block space-y-1">
                <span className="block text-xs font-bold text-stone-800">
                  {activeTrack.fields.easyLabel}
                </span>
                <input
                  type="text"
                  value={wizard.easyLevel}
                  onChange={(e) =>
                    setWizard((prev) => ({ ...prev, easyLevel: e.target.value }))
                  }
                  className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
                />
              </label>

              <label className="block space-y-1">
                <span className="block text-xs font-bold text-stone-800">
                  {activeTrack.fields.mediumLabel}
                </span>
                <input
                  type="text"
                  value={wizard.mediumLevel}
                  onChange={(e) =>
                    setWizard((prev) => ({ ...prev, mediumLevel: e.target.value }))
                  }
                  className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
                />
              </label>

              <label className="block space-y-1">
                <span className="block text-xs font-bold text-stone-800">
                  {activeTrack.fields.hardLabel}
                </span>
                <input
                  type="text"
                  value={wizard.hardLevel}
                  onChange={(e) =>
                    setWizard((prev) => ({ ...prev, hardLevel: e.target.value }))
                  }
                  className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
                />
              </label>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-xl font-bold text-stone-900">
                5. סגנון חזותי, דמויות ומקשים
              </h2>
              <p className="text-sm text-stone-600 mt-1">
                איך היצירה תיראה ואיך השחקנים ישלטו בה?
              </p>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-bold text-stone-800">
                {activeTrack.fields.artStyleLabel}
              </span>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    'מצויר וצבעוני',
                    'פיקסל-ארט (רטרו)',
                    'חלל וניאון זוהר',
                    'עולם הטבע',
                  ] as const
                ).map((style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => setWizard((prev) => ({ ...prev, artStyle: style }))}
                    className={`min-h-10 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      wizard.artStyle === style
                        ? 'bg-amber-600 text-white'
                        : 'bg-stone-100 text-stone-800 hover:bg-stone-200'
                    }`}
                  >
                    {style}
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-1.5">
              <span className="block text-xs font-bold text-stone-800">
                {activeTrack.fields.characterBgLabel}
              </span>
              <textarea
                rows={2}
                value={wizard.characterAndBg}
                onChange={(e) =>
                  setWizard((prev) => ({ ...prev, characterAndBg: e.target.value }))
                }
                placeholder={activeTrack.fields.characterBgPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
              />
            </label>

            <div className="space-y-2">
              <label className="block space-y-1.5">
                <span className="block text-xs font-bold text-stone-800">
                  {activeTrack.fields.controlsLabel}
                </span>
                <input
                  type="text"
                  value={wizard.controls}
                  onChange={(e) =>
                    setWizard((prev) => ({ ...prev, controls: e.target.value }))
                  }
                  placeholder={activeTrack.fields.controlsPlaceholder}
                  className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm"
                />
              </label>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_CONTROL_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setWizard((prev) => ({ ...prev, controls: chip }))}
                    className="min-h-9 px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-amber-50 hover:text-amber-800 text-xs font-medium text-stone-700 cursor-pointer"
                  >
                    + {chip}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-5">
            <div>
              <h2 className="font-display text-xl font-bold text-stone-900">
                6. סיכום, בדיקת מוכנות ושליחה למורה
              </h2>
              <p className="text-sm text-stone-600 mt-1">
                בדקו שהכול מוכן בלחיצת כפתור, שמרו כטיוטה או שלחו לאישור המורה.
              </p>
            </div>

            {/* כפתור בדיקת מוכנות ידנית בלבד */}
            <div className="rounded-xl bg-stone-50 border border-stone-200 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-stone-800">
                  בדיקה עצמית לפני שליחה
                </span>
                <button
                  type="button"
                  onClick={handleRunReadinessCheck}
                  className="min-h-10 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-stone-900 text-xs font-bold cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-amber-600" aria-hidden="true" />
                  <span>בדוק מוכנות היצירה</span>
                </button>
              </div>

              {readinessResult && (
                <div className="space-y-2 pt-2 border-t border-stone-200">
                  <p
                    className={`text-xs font-bold ${
                      readinessResult.isReady ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {readinessResult.isReady
                      ? 'הכול נראה מצוין! אפשר לשמור טיוטה או לשלוח למורה.'
                      : 'כדאי להשלים את הסעיפים הבאים לפני השליחה:'}
                  </p>
                  <ul className="space-y-1.5 text-xs">
                    {readinessResult.items.map((item) => (
                      <li key={item.label} className="flex items-center gap-2 text-stone-700">
                        {item.passed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                        )}
                        <span className={item.passed ? 'font-medium' : 'font-bold text-stone-900'}>
                          {item.label}
                        </span>
                        {!item.passed && <span className="text-stone-500">· {item.hint}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* קישור אופציונלי אם התלמיד כבר פרסם אתר */}
            <label className="block space-y-1.5">
              <span className="block text-xs font-bold text-stone-800">
                קישור לאתר שפורסם (אופציונלי — אם כבר הפקתם קישור ב-Google Sites)
              </span>
              <input
                type="url"
                dir="ltr"
                value={publishedSiteUrl}
                onChange={(e) => setPublishedSiteUrl(e.target.value)}
                placeholder="https://sites.google.com/view/..."
                className="w-full min-h-11 px-3.5 py-2.5 rounded-xl border border-stone-300 text-sm text-left"
              />
            </label>

            {/* תצוגת הפרומפט המלא להעתקה */}
            <div className="border border-stone-200 rounded-xl overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-stone-50 border-b border-stone-200">
                <button
                  type="button"
                  onClick={() => setIsPromptPreviewOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-800 cursor-pointer"
                >
                  {isPromptPreviewOpen ? (
                    <ChevronUp className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>הפרומפט המוכן להפקה</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopyPrompt()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
                  >
                    {copiedPrompt ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{copiedPrompt ? 'הועתק' : 'העתק'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadTxt}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-stone-200 text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>TXT</span>
                  </button>
                </div>
              </div>

              {isPromptPreviewOpen && (
                <pre className="p-4 text-xs text-stone-700 whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto bg-white font-sans">
                  {finalPromptText}
                </pre>
              )}
            </div>

            {!user && isFirebaseConfigured && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-800">
                <span>
                  כדי לשמור טיוטות ולצפות בהן אחר כך ב"היצירות שלי", התחברו עם חשבון Google.
                </span>
                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={() => void onSignIn().catch(() => {})}
                  className="min-h-9 px-3 py-1.5 rounded-lg bg-white border border-stone-300 font-bold text-stone-900 hover:bg-stone-100 cursor-pointer"
                >
                  {isSigningIn ? 'מתחבר...' : 'התחברות עם Google'}
                </button>
              </div>
            )}

            {statusMessage && (
              <div
                role={statusMessage.type === 'error' ? 'alert' : 'status'}
                className={`rounded-xl p-3.5 border text-xs font-semibold flex flex-wrap items-center justify-between gap-2 ${
                  statusMessage.type === 'success'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                <span>{statusMessage.text}</span>
                {statusMessage.type === 'success' && (
                  <button
                    type="button"
                    onClick={onOpenLibrary}
                    className="underline font-bold cursor-pointer"
                  >
                    לצפייה ב&quot;היצירות שלי&quot;
                  </button>
                )}
              </div>
            )}

            {/* כפתורי פעולה סופיים */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-200">
              <button
                type="button"
                disabled={isSavingDraft || isSubmittingReview}
                onClick={() => void handleSaveDraft()}
                className="min-h-11 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-stone-900 text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {isSavingDraft ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Save className="w-4 h-4 text-stone-600" aria-hidden="true" />
                )}
                <span>שמירת טיוטה</span>
              </button>

              <button
                type="button"
                disabled={isSavingDraft || isSubmittingReview}
                onClick={() => void handleSubmitForReview()}
                className="min-h-11 inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {isSubmittingReview ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="w-4 h-4" aria-hidden="true" />
                )}
                <span>שליחה לאישור המורה</span>
              </button>
            </div>
          </div>
        )}

        {/* ניווט קדימה / אחורה */}
        <div className="flex items-center justify-between pt-4 border-t border-stone-100">
          <button
            type="button"
            disabled={step <= 1}
            onClick={() => {
              setStep((s) => Math.max(1, s - 1));
              setStatusMessage(null);
            }}
            className="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-stone-200 bg-white text-stone-700 hover:bg-stone-100 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40"
          >
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
            <span>שלב קודם</span>
          </button>

          {step < TOTAL_WIZARD_STEPS ? (
            <button
              type="button"
              onClick={() => {
                setStep((s) => Math.min(TOTAL_WIZARD_STEPS, s + 1));
                setStatusMessage(null);
              }}
              className="min-h-11 inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>המשך לשלב {step + 1}</span>
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500">
              <Sparkles className="w-4 h-4 text-amber-600" aria-hidden="true" />
              <span>הגעתם לשלב הסיום</span>
            </span>
          )}
        </div>
      </div>
    </section>
  );
};
