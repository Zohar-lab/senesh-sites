import React, { useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Cloud,
  Coins,
  Compass,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FlaskConical,
  FolderOpen,
  Gamepad2,
  Globe,
  HardDrive,
  HeartHandshake,
  KeyRound,
  Languages,
  Layers,
  Lightbulb,
  Link2,
  LogIn,
  Maximize2,
  MoreHorizontal,
  Pause,
  Pencil,
  PenTool,
  Play,
  Plus,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { isFirebaseConfigured } from '../services/firebaseApp';
import {
  checkEditorAuthorization,
  createGamePromptInFirestore,
  deleteGamePromptInFirestore,
  SaveGamePromptInput,
  subscribeAllPromptsForAdmin,
  subscribeUserPrompts,
  updateGamePromptInFirestore,
} from '../services/firestorePortal';
import { formatGoogleAuthError, isSuperAdminEmail } from '../services/googleAuth';
import {
  FinancialGradeLevel,
  GamePromptWizardState,
  GameSimulatorTab,
  MagicCreationType,
  PromptProductionStatus,
  SavedGamePromptItem,
  StudentSiteItem,
} from '../types/portal';
import { GuideSectionId } from '../data/portalGuide';
import {
  applyFinancialGradeToWizardState,
  buildFinalPromptText,
  createDefaultWizardState,
  evaluatePromptWizardSummary,
  FINANCIAL_GRADE_LEVELS,
  FINANCIAL_GRADE_PROFILES,
  getCreationTrackConfig,
  getFinancialGradeProfile,
  MAGIC_CREATION_TRACKS,
  parsePromptTextIntoWizardState,
  PromptWizardSummaryReport,
} from '../data/magicGeneratorConfig';
import {
  GAME_GENERATOR_URL,
  normalizeHttpUrl,
  sanitizeStudentDisplayName,
} from '../utils/portalUtils';
import {
  buildStudentProducedSites,
  getStudentSiteStatusMeta,
  resolvePromptSiteMatch,
} from '../utils/studentLibraryUtils';
import { GuideInfoButton } from './GuideInfoButton';

interface GamePromptGeneratorPageProps {
  user: User | null;
  isSigningIn: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onBackHome: () => void;
  onOpenCatalog: () => void;
  onOpenSubmit: () => void;
  onOpenGuide?: (sectionId: GuideSectionId) => void;
  approvedSites?: StudentSiteItem[];
  userOwnedSites?: StudentSiteItem[];
  onOpenSiteInPortal?: (site: StudentSiteItem) => void;
  initialPromptToLoad?: SavedGamePromptItem | null;
  onConsumedInitialPrompt?: () => void;
}

const LOCAL_PROMPTS_KEY = 'senesh_game_prompts_v1';

const CAMERA_VIEWS: GamePromptWizardState['cameraView'][] = [
  'מבט מלמעלה',
  'מבט מהצד',
  'דרך עיני השחקן',
];

const ART_STYLES: GamePromptWizardState['artStyle'][] = [
  'מצויר וצבעוני',
  'פיקסל-ארט (רטרו)',
  'חלל וניאון זוהר',
  'עולם הטבע',
];

function renderTrackIcon(type: MagicCreationType, className = 'w-6 h-6') {
  switch (type) {
    case 'presentation':
      return <Layers className={className} aria-hidden="true" />;
    case 'story':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'quiz':
      return <CheckCircle2 className={className} aria-hidden="true" />;
    case 'poster':
      return <FileText className={className} aria-hidden="true" />;
    case 'escape-room':
      return <KeyRound className={className} aria-hidden="true" />;
    case 'museum':
      return <Compass className={className} aria-hidden="true" />;
    case 'science':
      return <FlaskConical className={className} aria-hidden="true" />;
    case 'hebrew':
      return <PenTool className={className} aria-hidden="true" />;
    case 'english':
      return <Languages className={className} aria-hidden="true" />;
    case 'mafteach-halev':
      return <HeartHandshake className={className} aria-hidden="true" />;
    case 'math-upper':
      return <Calculator className={className} aria-hidden="true" />;
    case 'financial-edu':
      return <Coins className={className} aria-hidden="true" />;
    case 'game':
    default:
      return <Gamepad2 className={className} aria-hidden="true" />;
  }
}

const TRACK_CARD_ACCENTS: Record<
  MagicCreationType,
  { border: string; iconBg: string; titleText: string; ctaText: string }
> = {
  game: {
    border: 'border-lime-400/60 hover:border-lime-400',
    iconBg: 'bg-lime-400 text-slate-950',
    titleText: 'text-lime-300',
    ctaText: 'text-lime-300',
  },
  presentation: {
    border: 'border-cyan-400/60 hover:border-cyan-400',
    iconBg: 'bg-cyan-400 text-slate-950',
    titleText: 'text-cyan-300',
    ctaText: 'text-cyan-300',
  },
  story: {
    border: 'border-pink-400/60 hover:border-pink-400',
    iconBg: 'bg-pink-400 text-slate-950',
    titleText: 'text-pink-300',
    ctaText: 'text-pink-300',
  },
  quiz: {
    border: 'border-amber-400/60 hover:border-amber-400',
    iconBg: 'bg-amber-400 text-slate-950',
    titleText: 'text-amber-300',
    ctaText: 'text-amber-300',
  },
  poster: {
    border: 'border-emerald-400/60 hover:border-emerald-400',
    iconBg: 'bg-emerald-400 text-slate-950',
    titleText: 'text-emerald-300',
    ctaText: 'text-emerald-300',
  },
  'escape-room': {
    border: 'border-violet-400/60 hover:border-violet-400',
    iconBg: 'bg-violet-400 text-slate-950',
    titleText: 'text-violet-300',
    ctaText: 'text-violet-300',
  },
  museum: {
    border: 'border-sky-400/60 hover:border-sky-400',
    iconBg: 'bg-sky-400 text-slate-950',
    titleText: 'text-sky-300',
    ctaText: 'text-sky-300',
  },
  science: {
    border: 'border-teal-400/60 hover:border-teal-400',
    iconBg: 'bg-teal-400 text-slate-950',
    titleText: 'text-teal-300',
    ctaText: 'text-teal-300',
  },
  hebrew: {
    border: 'border-indigo-400/60 hover:border-indigo-400',
    iconBg: 'bg-indigo-400 text-slate-950',
    titleText: 'text-indigo-300',
    ctaText: 'text-indigo-300',
  },
  english: {
    border: 'border-blue-400/60 hover:border-blue-400',
    iconBg: 'bg-blue-400 text-slate-950',
    titleText: 'text-blue-300',
    ctaText: 'text-blue-300',
  },
  'mafteach-halev': {
    border: 'border-rose-400/60 hover:border-rose-400',
    iconBg: 'bg-rose-400 text-slate-950',
    titleText: 'text-rose-300',
    ctaText: 'text-rose-300',
  },
  'math-upper': {
    border: 'border-orange-400/60 hover:border-orange-400',
    iconBg: 'bg-orange-400 text-slate-950',
    titleText: 'text-orange-300',
    ctaText: 'text-orange-300',
  },
  'financial-edu': {
    border: 'border-yellow-400/60 hover:border-yellow-400',
    iconBg: 'bg-yellow-400 text-slate-950',
    titleText: 'text-yellow-300',
    ctaText: 'text-yellow-300',
  },
};

function loadLocalPrompts(): SavedGamePromptItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_PROMPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({
      ...(item as SavedGamePromptItem),
      productionStatus:
        (item as SavedGamePromptItem).productionStatus === 'הופק' ? 'הופק' : 'ממתין',
      createdSiteUrl: String((item as SavedGamePromptItem).createdSiteUrl || ''),
      storageScope: 'local' as const,
    }));
  } catch {
    return [];
  }
}

function persistLocalPrompts(items: SavedGamePromptItem[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_PROMPTS_KEY, JSON.stringify(items));
  } catch {
    // התעלמות ממגבלת אחסון מקומית בדפדפן
  }
}

function extractFirstNameFromUser(user: User | null): string {
  if (!user) return '';
  if (user.displayName) {
    const clean = sanitizeStudentDisplayName(user.displayName);
    if (clean) return clean;
  }
  return '';
}

function formatHebrewDate(isoString: string): string {
  if (!isoString) return '';
  try {
    return new Date(isoString).toLocaleDateString('he-IL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function formatFirestoreWriteError(err: unknown, emailVerified?: boolean): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  let detail = raw;
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed?.error) detail = parsed.error;
  } catch {
    // שמירת ההודעה המקורית
  }

  const lower = detail.toLowerCase();
  if (lower.includes('permission') || lower.includes('insufficient')) {
    if (emailVerified === false) {
      return 'כתובת המייל בחשבון זה אינה מסומנת כמאומתת (emailVerified), ולכן שמירה בענן חסומה.';
    }
    return 'שמירה או קריאה בענן נחסמו על־ידי הרשאות מסד הנתונים. נסו להתחבר מחדש לחשבון Google או פנו למורה.';
  }
  if (lower.includes('quota exceeded')) {
    return 'מכסת הקריאות היומית של מסד הנתונים הסתיימה להיום.';
  }
  return detail || 'אירעה שגיאה בעבודה מול מסד הנתונים.';
}

export const GamePromptGeneratorPage: React.FC<GamePromptGeneratorPageProps> = ({
  user,
  isSigningIn,
  onSignIn,
  onSignOut,
  onBackHome,
  onOpenCatalog,
  onOpenSubmit,
  onOpenGuide,
  approvedSites = [],
  userOwnedSites = [],
  onOpenSiteInPortal,
  initialPromptToLoad = null,
  onConsumedInitialPrompt,
}) => {
  const importFileInputRef = useRef<HTMLInputElement | null>(null);
  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const confettiRafRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const promptTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const expandedTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const signInAttemptRef = useRef<number>(0);

  const [wizard, setWizard] = useState<GamePromptWizardState>(() =>
    createDefaultWizardState('game')
  );
  const [showPreMenu, setShowPreMenu] = useState(true);
  const [isSummaryStep, setIsSummaryStep] = useState(false);
  const [summaryReport, setSummaryReport] = useState<PromptWizardSummaryReport | null>(null);
  const [summaryStale, setSummaryStale] = useState(false);
  const [isManualEdited, setIsManualEdited] = useState(false);
  const [manualPromptText, setManualPromptText] = useState('');
  const [activeLoadedPromptId, setActiveLoadedPromptId] = useState<string | null>(null);

  // חלונות ייעודיים להפחתת עומס כפתורים + חלון עריכה מוגדל + חלון התחברות בחזית
  const [isExpandedEditorOpen, setIsExpandedEditorOpen] = useState(false);
  const [isWizardToolsOpen, setIsWizardToolsOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isCompletionModalOpen, setIsCompletionModalOpen] = useState(false);
  const [showStepHelp, setShowStepHelp] = useState(true);
  const [mobilePane, setMobilePane] = useState<'wizard' | 'preview'>('wizard');
  const [isAuthDialogOpen, setIsAuthDialogOpen] = useState(false);
  const [authDialogError, setAuthDialogError] = useState<string | null>(null);
  const [openSaveMenuContext, setOpenSaveMenuContext] = useState<
    'panel' | 'expanded' | 'completion' | null
  >(null);

  // שמירה בענן (Firestore) למשתמשים מחוברים + גיבוי/מצב אורח במכשיר
  const [cloudPrompts, setCloudPrompts] = useState<SavedGamePromptItem[]>([]);
  const [localPrompts, setLocalPrompts] = useState<SavedGamePromptItem[]>(() =>
    loadLocalPrompts()
  );
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [isCloudLoading, setIsCloudLoading] = useState(false);

  // הרשאת מנהל / מורשה לצפייה בכל הפרומפטים
  const [isAdminOrEditor, setIsAdminOrEditor] = useState(false);
  const [allAdminPrompts, setAllAdminPrompts] = useState<SavedGamePromptItem[]>([]);
  const [isAllPromptsOpen, setIsAllPromptsOpen] = useState(false);
  const [adminSearch, setAdminSearch] = useState('');
  const [adminStatusFilter, setAdminStatusFilter] = useState<'הכל' | PromptProductionStatus>('הכל');
  const [expandedAdminPromptId, setExpandedAdminPromptId] = useState<string | null>(null);

  // חלון הספרייה שלי
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [libraryActionTab, setLibraryActionTab] = useState<'save-current' | 'import-prompt'>(
    'save-current'
  );
  const [librarySearch, setLibrarySearch] = useState('');
  const [libraryStatusFilter, setLibraryStatusFilter] = useState<'הכל' | PromptProductionStatus>(
    'הכל'
  );
  const [expandedMoreActionsId, setExpandedMoreActionsId] = useState<string | null>(null);

  // טופס שמירת הפרומפט הנוכחי
  const [libraryPromptName, setLibraryPromptName] = useState('');
  const [creatorFirstName, setCreatorFirstName] = useState(() =>
    extractFirstNameFromUser(user)
  );
  const [creatorClassName, setCreatorClassName] = useState('');
  const [saveProductionStatus, setSaveProductionStatus] =
    useState<PromptProductionStatus>('ממתין');
  const [saveSiteUrl, setSaveSiteUrl] = useState('');

  // טופס טעינת פרומפט לספרייה (מקובץ או הדבקה)
  const [importPromptName, setImportPromptName] = useState('');
  const [importPromptText, setImportPromptText] = useState('');
  const [importClassName, setImportClassName] = useState('');
  const [importStatus, setImportStatus] = useState<PromptProductionStatus>('ממתין');
  const [importSiteUrl, setImportSiteUrl] = useState('');

  // עריכה מהירה וקישור לאתר בתוך רשימת הספרייה
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [editCardName, setEditCardName] = useState('');
  const [editCardClass, setEditCardClass] = useState('');
  const [editCardStatus, setEditCardStatus] = useState<PromptProductionStatus>('ממתין');
  const [editCardSiteUrl, setEditCardSiteUrl] = useState('');
  const [editCardText, setEditCardText] = useState('');
  const [siteUrlDrafts, setSiteUrlDrafts] = useState<Record<string, string>>({});

  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [isSavingAction, setIsSavingAction] = useState(false);
  const [libraryAlert, setLibraryAlert] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [copiedJustNow, setCopiedJustNow] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const userEmail = (
    user?.email ||
    user?.providerData?.find((p) => p.email)?.email ||
    ''
  )
    .trim()
    .toLowerCase();
  const isCloudUser = Boolean(isFirebaseConfigured && user?.uid && userEmail);

  // סגירה אוטומטית של חלון ההתחברות ברגע שהמשתמש חובר בהצלחה
  useEffect(() => {
    if (isCloudUser && isAuthDialogOpen && !isSigningIn) {
      setIsAuthDialogOpen(false);
      setAuthDialogError(null);
      showToast(`מחובר כעת לענן (${userEmail})!`);
    }
  }, [isCloudUser, isAuthDialogOpen, isSigningIn, userEmail]);

  // עדכון שם פרטי אוטומטי מהמשתמש המחובר
  useEffect(() => {
    const first = extractFirstNameFromUser(user);
    if (first && !creatorFirstName) {
      setCreatorFirstName(first);
    }
  }, [user, creatorFirstName]);

  // מיקוד אוטומטי בתיבת העריכה המוגדלת עם פתיחתה
  useEffect(() => {
    if (isExpandedEditorOpen) {
      requestAnimationFrame(() => {
        expandedTextareaRef.current?.focus();
      });
    }
  }, [isExpandedEditorOpen]);

  // סנכרון מקומי בין לשוניות
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === LOCAL_PROMPTS_KEY) {
        setLocalPrompts(loadLocalPrompts());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // בדיקת הרשאות מנהל / מורשה והאזנה לפרומפטים ב-Firestore
  useEffect(() => {
    if (!isCloudUser || !user?.uid) {
      setCloudPrompts([]);
      setCloudError(null);
      setIsCloudLoading(false);
      setIsAdminOrEditor(false);
      setAllAdminPrompts([]);
      return;
    }

    let cancelled = false;
    setIsCloudLoading(true);
    setCloudError(null);

    const unsubOwn = subscribeUserPrompts(
      user.uid,
      (items) => {
        if (cancelled) return;
        setCloudPrompts(items);
        setIsCloudLoading(false);
        setCloudError(null);
      },
      (err) => {
        if (cancelled) return;
        setIsCloudLoading(false);
        setCloudError(formatFirestoreWriteError(err, user?.emailVerified));
      }
    );

    let unsubAll: (() => void) | undefined;
    void (async () => {
      try {
        const allowed =
          Boolean(user.emailVerified && isSuperAdminEmail(userEmail)) ||
          (await checkEditorAuthorization(userEmail));
        if (cancelled) return;
        setIsAdminOrEditor(allowed);
        if (allowed) {
          unsubAll = subscribeAllPromptsForAdmin(
            (all) => {
              if (!cancelled) setAllAdminPrompts(all);
            },
            () => {
              // התצוגה של המשתמש עדיין פעילה
            }
          );
        }
      } catch {
        if (!cancelled) setIsAdminOrEditor(false);
      }
    })();

    return () => {
      cancelled = true;
      unsubOwn();
      unsubAll?.();
    };
  }, [isCloudUser, user?.uid, userEmail, user?.emailVerified]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (confettiRafRef.current) window.cancelAnimationFrame(confettiRafRef.current);
    };
  }, []);

  useEffect(() => {
    const anyModalOpen =
      isLibraryOpen ||
      isAllPromptsOpen ||
      isExpandedEditorOpen ||
      isWizardToolsOpen ||
      isExportModalOpen ||
      isCompletionModalOpen ||
      isAuthDialogOpen ||
      openSaveMenuContext !== null;
    if (!anyModalOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (openSaveMenuContext !== null) {
          setOpenSaveMenuContext(null);
          return;
        }
        if (isAuthDialogOpen && !isSigningIn) {
          setIsAuthDialogOpen(false);
          setAuthDialogError(null);
          return;
        }
        if (isExpandedEditorOpen) {
          setIsExpandedEditorOpen(false);
          return;
        }
        if (isExportModalOpen) {
          setIsExportModalOpen(false);
          return;
        }
        if (isWizardToolsOpen) {
          setIsWizardToolsOpen(false);
          return;
        }
        if (isCompletionModalOpen) {
          setIsCompletionModalOpen(false);
          return;
        }
        setIsLibraryOpen(false);
        setIsAllPromptsOpen(false);
        setPendingDeleteId(null);
        setEditingCardId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isLibraryOpen,
    isAllPromptsOpen,
    isExpandedEditorOpen,
    isWizardToolsOpen,
    isExportModalOpen,
    isCompletionModalOpen,
    isAuthDialogOpen,
    isSigningIn,
    openSaveMenuContext,
  ]);

  const showToast = (message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3600);
  };

  // פתיחת חלון ההתחברות של Google בחזית מעל כל חלונות הדפדפן והפורטל
  const handleTriggerGoogleSignIn = async () => {
    const attemptId = ++signInAttemptRef.current;
    setAuthDialogError(null);
    setIsAuthDialogOpen(true);
    if (!isFirebaseConfigured) {
      setAuthDialogError(
        'הגדרות Firebase חסרות בפריסה זו. ב-GitHub יש להוסיף את הסוד FIREBASE_APPLET_CONFIG בהגדרות Actions ולהריץ פריסה מחדש.'
      );
      return;
    }
    try {
      await onSignIn();
      if (attemptId === signInAttemptRef.current) {
        setIsAuthDialogOpen(false);
      }
    } catch (err) {
      if (attemptId === signInAttemptRef.current) {
        setAuthDialogError(formatGoogleAuthError(err));
      }
    }
  };

  const launchConfetti = () => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const canvas = confettiCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (confettiRafRef.current) window.cancelAnimationFrame(confettiRafRef.current);

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ['#a3e635', '#22d3ee', '#ec4899', '#facc15', '#ffffff'];
    const pieces = Array.from({ length: 80 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 180,
      r: 4 + Math.random() * 6,
      c: colors[Math.floor(Math.random() * colors.length)],
      vy: 3 + Math.random() * 4,
      vx: -2 + Math.random() * 4,
    }));

    let frame = 0;
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of pieces) {
        p.x += p.vx;
        p.y += p.vy;
        ctx.fillStyle = p.c;
        ctx.fillRect(p.x, p.y, p.r, p.r * 1.4);
      }
      frame++;
      if (frame < 105) {
        confettiRafRef.current = window.requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        confettiRafRef.current = null;
      }
    };
    confettiRafRef.current = window.requestAnimationFrame(tick);
  };

  const activeTrack = useMemo(
    () => getCreationTrackConfig(wizard.creationType),
    [wizard.creationType]
  );
  const activeFinancialProfile = useMemo(
    () => getFinancialGradeProfile(wizard.financialGrade),
    [wizard.financialGrade]
  );
  const generatedPromptText = useMemo(() => buildFinalPromptText(wizard), [wizard]);
  const effectivePromptText = isManualEdited ? manualPromptText : generatedPromptText;
  const activeStepMeta = activeTrack.steps[wizard.currentStep - 1] || activeTrack.steps[0];
  const activeStepHelp = useMemo(() => {
    const baseHelp = activeTrack.stepHelp[wizard.currentStep] || activeTrack.stepHelp[1];
    if (activeTrack.id !== 'financial-edu') return baseHelp;
    const gradeTip = activeFinancialProfile.stepHelpTips[wizard.currentStep];
    const gradeExamples = activeFinancialProfile.stepHelpExamples[wizard.currentStep];
    return {
      ...baseHelp,
      ageTip: gradeTip || baseHelp.ageTip,
      examples: gradeExamples || baseHelp.examples,
    };
  }, [activeTrack, wizard.currentStep, activeFinancialProfile]);

  const hasStartedCurrentWork = Boolean(
    wizard.gameName.trim() ||
      wizard.gameSummary.trim() ||
      wizard.winCondition.trim() ||
      wizard.characterAndBg.trim() ||
      isManualEdited
  );

  const handleSelectCreationTrack = (type: MagicCreationType) => {
    const selectedTrack = getCreationTrackConfig(type);
    const sameType = (wizard.creationType || 'game') === type;
    if (!sameType || !hasStartedCurrentWork) {
      const nextFinancialGrade = wizard.financialGrade || "ג'";
      setWizard(
        createDefaultWizardState(
          type,
          type === 'presentation' ? wizard.presentationFocus || 'research' : 'research',
          nextFinancialGrade
        )
      );
      setIsManualEdited(false);
      setManualPromptText('');
      setActiveLoadedPromptId(null);
      setSummaryReport(null);
      setSummaryStale(false);
    }
    setIsSummaryStep(false);
    setShowPreMenu(false);
    setMobilePane('wizard');
    showToast(`נבחר מסלול: ${selectedTrack.title}`);
  };

  const handleSelectFinancialGrade = (nextGrade: FinancialGradeLevel) => {
    setWizard((prev) => applyFinancialGradeToWizardState(prev, nextGrade));
    setSummaryStale(true);
    const profile = getFinancialGradeProfile(nextGrade);
    showToast(`התכנים והדוגמאות הותאמו לרמת ${profile.label} (${profile.themeTitle})`);
  };

  const applyStepExample = (patch: Partial<GamePromptWizardState>, label: string) => {
    setWizard((prev) => {
      if (
        activeTrack.id === 'financial-edu' &&
        patch.financialGrade &&
        patch.financialGrade !== prev.financialGrade
      ) {
        const adapted = applyFinancialGradeToWizardState(prev, patch.financialGrade);
        return { ...adapted, ...patch };
      }
      return { ...prev, ...patch };
    });
    setSummaryStale(true);
    showToast(`מילאנו את הדוגמה "${label}" בשלב ${wizard.currentStep} — אפשר לערוך ולהתאים!`);
  };

  const myPrompts = useMemo(() => {
    return isCloudUser ? cloudPrompts : localPrompts;
  }, [isCloudUser, cloudPrompts, localPrompts]);

  const producedSites = useMemo(
    () => buildStudentProducedSites(myPrompts, isCloudUser ? userOwnedSites : [], approvedSites),
    [myPrompts, isCloudUser, userOwnedSites, approvedSites]
  );

  const promptStats = useMemo(() => {
    const produced = myPrompts.filter(
      (p) => p.productionStatus === 'הופק' || Boolean(p.createdSiteUrl)
    ).length;
    return {
      total: myPrompts.length,
      produced,
      waiting: myPrompts.length - produced,
    };
  }, [myPrompts]);

  const filteredMyPrompts = useMemo(() => {
    const q = librarySearch.trim().toLowerCase();
    return myPrompts.filter((item) => {
      const matchStatus =
        libraryStatusFilter === 'הכל' || item.productionStatus === libraryStatusFilter;
      const trackLabel = getCreationTrackConfig(
        item.creationType || item.wizardState?.creationType
      ).shortLabel;
      const haystack = `${item.promptName} ${item.gameName} ${trackLabel} ${item.creatorFirstName} ${item.className} ${item.createdSiteUrl}`.toLowerCase();
      const matchQuery = !q || haystack.includes(q);
      return matchStatus && matchQuery;
    });
  }, [myPrompts, librarySearch, libraryStatusFilter]);

  const filteredAdminPrompts = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    return allAdminPrompts.filter((item) => {
      const matchStatus =
        adminStatusFilter === 'הכל' || item.productionStatus === adminStatusFilter;
      const trackLabel = getCreationTrackConfig(
        item.creationType || item.wizardState?.creationType
      ).shortLabel;
      const haystack = `${item.promptName} ${item.gameName} ${trackLabel} ${item.creatorFirstName} ${item.className} ${item.ownerEmail || ''} ${item.createdSiteUrl}`.toLowerCase();
      const matchQuery = !q || haystack.includes(q);
      return matchStatus && matchQuery;
    });
  }, [allAdminPrompts, adminSearch, adminStatusFilter]);

  const updateField = <K extends keyof GamePromptWizardState>(
    field: K,
    value: GamePromptWizardState[K]
  ) => {
    setWizard((prev) => ({ ...prev, [field]: value }));
    if (field !== 'currentStep' && field !== 'simulatorTab') {
      setSummaryStale(true);
    }
  };

  const handleManualPromptChange = (nextText: string) => {
    setIsManualEdited(true);
    setManualPromptText(nextText);
    setSummaryStale(true);
  };

  const handleResetToWizardAuto = () => {
    setIsManualEdited(false);
    setManualPromptText('');
    setSummaryStale(true);
    showToast('הפרומפט סונכרן מחדש עם שלבי האשף!');
  };

  /**
   * טעינת פרומפט טקסטואלי ישירות לחלונות 7 השלבים (גם מעורך ידני, גם מהייבוא וגם מהספרייה)
   */
  const loadTextIntoSevenSteps = (
    rawText: string,
    fallbackGameName?: string,
    options?: {
      startAtStep?: number;
      keepManualIfCustom?: boolean;
      explicitType?: MagicCreationType;
    }
  ) => {
    const { wizardState, matchedSections } = parsePromptTextIntoWizardState(
      rawText,
      fallbackGameName,
      options?.explicitType
    );
    setWizard({
      ...wizardState,
      currentStep: options?.startAtStep ?? 1,
    });

    if (matchedSections >= 2 || !options?.keepManualIfCustom) {
      setIsManualEdited(false);
      setManualPromptText('');
    } else {
      setIsManualEdited(true);
      setManualPromptText(rawText);
    }

    setIsSummaryStep(false);
    setSummaryReport(null);
    setSummaryStale(false);
    setShowPreMenu(false);
    setIsExpandedEditorOpen(false);
    setIsExportModalOpen(false);
    setIsLibraryOpen(false);
    setIsAllPromptsOpen(false);
    showToast(
      matchedSections >= 2
        ? 'הפרומפט פוענח ונטען לכל 7 שלבי המחולל!'
        : 'הכותרת והמהות נטענו ל-7 השלבים — אפשר להשלים את שאר השלבים כרצונכם!'
    );
  };

  const handleAutoGenerateTutorial = () => {
    const name = wizard.gameName.trim() || activeTrack.nounDefinite;
    const win = wizard.winCondition.trim() || 'להשלים את המשימה בהצלחה';
    const controls = wizard.controls.trim() || activeTrack.defaults.controls;

    let generated = '';
    switch (activeTrack.id) {
      case 'presentation':
        generated = `ברוכים הבאים למצגת "${name}"! השתמשו ב-${controls} כדי לטייל בין השקופיות ולגלות איך ${win}.`;
        break;
      case 'story':
        generated = `סיפור הרפתקה שבו אתם בוחרים! השתמשו ב-${controls} בכל צומת כדי לנסות להגיע אל היעד: ${win}.`;
        break;
      case 'quiz':
        generated = `מוכנים לחידון "${name}"? השתמשו ב-${controls}, בדקו את הידע שלכם ונסו ${win}!`;
        break;
      case 'poster':
        generated = `לחצו על נקודות המידע הזוהרות בכרזה "${name}" בעזרת ${controls} וגלו איך ${win}.`;
        break;
      case 'escape-room':
        generated = `ברוכים הבאים לחדר הבריחה "${name}"! סרקו חפצים בעזרת ${controls}, פצחו את הצפנים והשלימו: ${win}.`;
        break;
      case 'museum':
        generated = `שער המוזיאון פתוח בפניכם! השתמשו ב-${controls} כדי לסייר בין המוצגים ולחוות: ${win}.`;
        break;
      case 'science':
        generated = `ברוכים הבאים למעבדת "${name}"! שערו מה יקרה, שנו את המדדים בעזרת ${controls} וגלו איך ${win}.`;
        break;
      case 'hebrew':
        generated = `מוכנים לחקור את השפה ב"${name}"? לחצו בעזרת ${controls}, היעזרו ברמזים ונסו ${win}!`;
        break;
      case 'english':
        generated = `Welcome to "${name}"! השתמשו ב-${controls} כדי לתרגל אנגלית ולהצליח: ${win}.`;
        break;
      case 'mafteach-halev':
        generated = `שמחים שהצטרפתם ל"${name}"! קראו את הסיפורים בעזרת ${controls}, הציצו בבועת הרגש ובחרו תגובה מהלב.`;
        break;
      case 'math-upper':
        generated = `מוכנים לאתגר "${name}"? פתרו בנחת בעזרת ${controls}, היעזרו בדף הטיוטה והגיעו אל היעד: ${win}.`;
        break;
      case 'financial-edu':
        generated = `ברוכים הבאים לפעילות "${name}" (${activeFinancialProfile.label})! חשבו בנחת בעזרת ${controls}, השוו אפשרויות ובנו החלטה אחראית כדי ${win}.`;
        break;
      case 'game':
      default: {
        const obs = wizard.conflictObstacle.trim() || 'מהמכשולים';
        generated = `ברוכים הבאים ל-${name}! השתמשו ב-${controls} כדי ${win}, והיזהרו ${obs}. בהצלחה!`;
        break;
      }
    }
    updateField('tutorialText', generated);
    showToast('נוסח פתיחה אוטומטי נוצר בהצלחה!');
  };

  const handleFillDemoExample = () => {
    if (activeTrack.id === 'financial-edu') {
      const targetGrade = wizard.financialGrade || "ג'";
      const profile = getFinancialGradeProfile(targetGrade);
      setWizard({
        ...createDefaultWizardState('financial-edu', 'research', targetGrade),
        isRealWorldBased: 'yes',
        ...profile.defaults,
        creationType: 'financial-edu',
        financialGrade: targetGrade,
        currentStep: 7,
      });
      setIsSummaryStep(false);
      setSummaryReport(null);
      setSummaryStale(false);
      setShowPreMenu(false);
      setIsManualEdited(false);
      setManualPromptText('');
      setActiveLoadedPromptId(null);
      setIsWizardToolsOpen(false);
      launchConfetti();
      showToast(`הדוגמה ל-${profile.label} ("${profile.defaults.gameName}") מולאה ב-7 השלבים!`);
      return;
    }

    const demoFocus =
      activeTrack.demoState.presentationFocus || wizard.presentationFocus || 'research';
    setWizard({
      ...createDefaultWizardState(activeTrack.id, demoFocus),
      ...activeTrack.demoState,
      creationType: activeTrack.id,
      currentStep: 7,
    });
    setIsSummaryStep(false);
    setSummaryReport(null);
    setSummaryStale(false);
    setShowPreMenu(false);
    setIsManualEdited(false);
    setManualPromptText('');
    setActiveLoadedPromptId(null);
    setIsWizardToolsOpen(false);
    launchConfetti();
    showToast(`הדוגמה "${activeTrack.demoState.gameName || activeTrack.title}" מולאה ב-7 השלבים!`);
  };

  const handleResetWizard = () => {
    setWizard(
      createDefaultWizardState(
        activeTrack.id,
        wizard.presentationFocus || 'research',
        wizard.financialGrade || "ג'"
      )
    );
    setIsSummaryStep(false);
    setSummaryReport(null);
    setSummaryStale(false);
    setIsManualEdited(false);
    setManualPromptText('');
    setActiveLoadedPromptId(null);
    setIsWizardToolsOpen(false);
    showToast('האשף אופס להתחלה חדשה');
  };

  const handleCopyPrompt = async (customText?: string) => {
    const text = customText ?? effectivePromptText;
    try {
      await navigator.clipboard.writeText(text);
      if (!customText) {
        setCopiedJustNow(true);
        window.setTimeout(() => setCopiedJustNow(false), 2200);
      }
      showToast('הפרומפט הועתק ללוח! עכשיו אפשר להדביק אותו בכלי היצירה.');
    } catch {
      if (!customText && promptTextareaRef.current) {
        promptTextareaRef.current.focus();
        promptTextareaRef.current.select();
      }
      showToast('סמנו את הטקסט בתיבה והעתיקו בעזרת Ctrl+C');
    }
  };

  const handleDownloadTxt = (customText?: string, customFileName?: string) => {
    const text = customText ?? effectivePromptText;
    const rawName = (customFileName ?? wizard.gameName.trim()) || 'magic-prompt';
    const fileName = rawName.replace(/[^a-zA-Z0-9\u0590-\u05FF_-]/g, '_');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${fileName}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('קובץ הפרומפט ירד למחשב בהצלחה!');
  };

  const openLibraryModal = (initialTab: 'save-current' | 'import-prompt' = 'save-current') => {
    setLibraryActionTab(initialTab);
    setLibraryPromptName(wizard.gameName.trim() || `${activeTrack.nounDefinite} החדש שלי`);
    setSaveProductionStatus('ממתין');
    setSaveSiteUrl('');
    setLibraryAlert(null);
    setPendingDeleteId(null);
    setEditingCardId(null);
    setExpandedMoreActionsId(null);
    setIsExportModalOpen(false);
    setIsCompletionModalOpen(false);
    setIsLibraryOpen(true);
  };

  const createPromptRecord = async (input: SaveGamePromptInput) => {
    if (isCloudUser && user?.uid && userEmail) {
      await createGamePromptInFirestore(user.uid, userEmail, input);
      return 'cloud' as const;
    }

    const rawUrl = input.createdSiteUrl.trim();
    let normalizedUrl = '';
    if (rawUrl) {
      const normalized = normalizeHttpUrl(rawUrl).slice(0, 500);
      if (!normalized) {
        throw new Error('הקישור לאתר שנוצר אינו תקין. ודאו שהוא מתחיל ב-https://.');
      }
      normalizedUrl = normalized;
    }

    const nowIso = new Date().toISOString();
    const resolvedType = input.creationType || input.wizardState?.creationType || 'game';
    const newItem: SavedGamePromptItem = {
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      promptName: input.promptName.trim() || input.gameName.trim() || 'פרומפט מחולל קסם',
      gameName: input.gameName.trim() || input.promptName.trim() || 'יצירה חדשה',
      creationType: resolvedType,
      creatorFirstName: sanitizeStudentDisplayName(input.creatorFirstName) || 'תלמיד',
      className: input.className.trim().slice(0, 20) || 'כללי',
      promptText: input.promptText.trim(),
      productionStatus: input.productionStatus === 'הופק' ? 'הופק' : 'ממתין',
      createdSiteUrl: normalizedUrl,
      isManualEdited: Boolean(input.isManualEdited),
      wizardState: input.wizardState ? { ...input.wizardState } : undefined,
      createdAt: nowIso,
      updatedAt: nowIso,
      storageScope: 'local',
    };
    const next = [newItem, ...localPrompts];
    setLocalPrompts(next);
    persistLocalPrompts(next);
    return 'local' as const;
  };

  const updatePromptRecord = async (
    target: SavedGamePromptItem,
    patch: Partial<SaveGamePromptInput>
  ) => {
    const merged: SaveGamePromptInput = {
      promptName: patch.promptName ?? target.promptName,
      gameName: patch.gameName ?? target.gameName,
      creationType:
        patch.creationType ??
        patch.wizardState?.creationType ??
        target.creationType ??
        target.wizardState?.creationType ??
        'game',
      creatorFirstName: patch.creatorFirstName ?? target.creatorFirstName,
      className: patch.className ?? target.className,
      promptText: patch.promptText ?? target.promptText,
      productionStatus: patch.productionStatus ?? target.productionStatus,
      createdSiteUrl: patch.createdSiteUrl ?? target.createdSiteUrl,
      isManualEdited:
        patch.isManualEdited !== undefined ? patch.isManualEdited : target.isManualEdited,
      wizardState: patch.wizardState !== undefined ? patch.wizardState : target.wizardState,
    };

    if (target.storageScope === 'cloud' && isCloudUser) {
      await updateGamePromptInFirestore(target.id, merged);
      return;
    }

    const rawUrl = merged.createdSiteUrl.trim();
    let normalizedUrl = '';
    if (rawUrl) {
      const normalized = normalizeHttpUrl(rawUrl).slice(0, 500);
      if (!normalized) {
        throw new Error('הקישור לאתר שנוצר אינו תקין. ודאו שהוא מתחיל ב-https://.');
      }
      normalizedUrl = normalized;
    }

    const nowIso = new Date().toISOString();
    const next = localPrompts.map((item) =>
      item.id === target.id
        ? {
            ...item,
            promptName: merged.promptName.trim() || item.promptName,
            gameName: merged.gameName.trim() || item.gameName,
            creatorFirstName:
              sanitizeStudentDisplayName(merged.creatorFirstName) || item.creatorFirstName,
            className: merged.className.trim().slice(0, 20) || item.className,
            promptText: merged.promptText.trim() || item.promptText,
            productionStatus: merged.productionStatus,
            createdSiteUrl: normalizedUrl,
            isManualEdited: Boolean(merged.isManualEdited),
            wizardState: merged.wizardState ? { ...merged.wizardState } : item.wizardState,
            updatedAt: nowIso,
          }
        : item
    );
    setLocalPrompts(next);
    persistLocalPrompts(next);
  };

  const deletePromptRecord = async (target: SavedGamePromptItem) => {
    if (target.storageScope === 'cloud' && isCloudUser) {
      await deleteGamePromptInFirestore(target.id);
      return;
    }
    const next = localPrompts.filter((item) => item.id !== target.id);
    setLocalPrompts(next);
    persistLocalPrompts(next);
  };

  const handleSaveCurrentPrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    setLibraryAlert(null);
    setIsSavingAction(true);
    try {
      const promptTitle =
        libraryPromptName.trim() || wizard.gameName.trim() || `${activeTrack.nounDefinite} החדש שלי`;
      const savedStudentName = sanitizeStudentDisplayName(creatorFirstName.trim()) || 'תלמיד';
      const scope = await createPromptRecord({
        promptName: promptTitle,
        gameName: wizard.gameName.trim() || promptTitle,
        creationType: wizard.creationType || 'game',
        creatorFirstName: savedStudentName,
        className: creatorClassName.trim() || 'כללי',
        promptText: effectivePromptText,
        productionStatus: saveProductionStatus,
        createdSiteUrl: saveSiteUrl,
        isManualEdited,
        wizardState: wizard,
      });

      setSaveSiteUrl('');
      setLibraryAlert({
        type: 'success',
        text:
          scope === 'cloud'
            ? `הפרומפט "${promptTitle}" נשמר בהצלחה בספריית בית הספר תחת השם "${savedStudentName}" (וגלוי למורה)!`
            : `הפרומפט "${promptTitle}" נשמר מקומית במכשיר זה בלבד. כדי שיישמר בספריית בית הספר תחת שמכם, התחברו לזיהוי עם Google.`,
      });
      showToast(`הפרומפט "${promptTitle}" נשמר בספרייה!`);
    } catch (err) {
      setLibraryAlert({ type: 'error', text: formatFirestoreWriteError(err, user?.emailVerified) });
    } finally {
      setIsSavingAction(false);
    }
  };

  const handleImportTxtFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
      setImportPromptText(text.slice(0, 12000));
      if (!importPromptName.trim()) {
        setImportPromptName(baseName || 'פרומפט מיובא');
      }
      setLibraryAlert({
        type: 'success',
        text: `הקובץ "${file.name}" נטען לטופס! אפשר לשמור לספרייה או לטעון ישירות ל-7 השלבים.`,
      });
    } catch {
      setLibraryAlert({ type: 'error', text: 'לא הצלחנו לקרוא את קובץ הטקסט שנבחר.' });
    }
  };

  const handleSubmitImportPrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    setLibraryAlert(null);
    if (!importPromptText.trim()) {
      setLibraryAlert({ type: 'error', text: 'יש להדביק או לטעון טקסט של פרומפט לפני השמירה.' });
      return;
    }

    setIsSavingAction(true);
    try {
      const promptTitle = importPromptName.trim() || 'פרומפט מיובא';
      const parsed = parsePromptTextIntoWizardState(importPromptText, promptTitle);
      const scope = await createPromptRecord({
        promptName: promptTitle,
        gameName: parsed.wizardState.gameName || promptTitle,
        creationType: parsed.wizardState.creationType || 'game',
        creatorFirstName: creatorFirstName.trim() || 'תלמיד',
        className: importClassName.trim() || creatorClassName.trim() || 'כללי',
        promptText: importPromptText,
        productionStatus: importStatus,
        createdSiteUrl: importSiteUrl,
        isManualEdited: true,
        wizardState: parsed.wizardState,
      });

      setImportPromptName('');
      setImportPromptText('');
      setImportSiteUrl('');
      setImportStatus('ממתין');
      setLibraryAlert({
        type: 'success',
        text:
          scope === 'cloud'
            ? `הפרומפט "${promptTitle}" נטען ונשמר בספריית הענן (ומוכן גם לטעינה ל-7 השלבים)!`
            : `הפרומפט "${promptTitle}" נטען ונשמר בספרייה המקומית במכשיר.`,
      });
      showToast(`הפרומפט "${promptTitle}" נטען לספרייה!`);
    } catch (err) {
      setLibraryAlert({ type: 'error', text: formatFirestoreWriteError(err, user?.emailVerified) });
    } finally {
      setIsSavingAction(false);
    }
  };

  const handleMigrateLocalToCloud = async () => {
    if (!isCloudUser || localPrompts.length === 0) return;
    setIsSavingAction(true);
    setLibraryAlert(null);
    let moved = 0;
    try {
      const remaining: SavedGamePromptItem[] = [];
      for (const item of localPrompts) {
        try {
          await createGamePromptInFirestore(user!.uid, userEmail, {
            promptName: item.promptName,
            gameName: item.gameName,
            creationType: item.creationType || item.wizardState?.creationType || 'game',
            creatorFirstName: item.creatorFirstName || creatorFirstName || 'תלמיד',
            className: item.className || 'כללי',
            promptText: item.promptText,
            productionStatus: item.productionStatus,
            createdSiteUrl: item.createdSiteUrl,
            isManualEdited: item.isManualEdited,
            wizardState: item.wizardState,
          });
          moved++;
        } catch {
          remaining.push(item);
        }
      }
      setLocalPrompts(remaining);
      persistLocalPrompts(remaining);
      setLibraryAlert({
        type: 'success',
        text: `${moved} פרומפטים מקומיים הועלו בהצלחה לספריית הענן שלך!`,
      });
    } finally {
      setIsSavingAction(false);
    }
  };

  const handleTogglePromptStatus = async (
    item: SavedGamePromptItem,
    nextStatus: PromptProductionStatus
  ) => {
    if (item.productionStatus === nextStatus) return;
    setLibraryAlert(null);
    setIsSavingAction(true);
    try {
      await updatePromptRecord(item, { productionStatus: nextStatus });
      showToast(`סטטוס "${item.promptName}" עודכן ל-${nextStatus}`);
    } catch (err) {
      setLibraryAlert({ type: 'error', text: formatFirestoreWriteError(err, user?.emailVerified) });
    } finally {
      setIsSavingAction(false);
    }
  };

  const handleSaveCardSiteUrl = async (item: SavedGamePromptItem) => {
    const draftUrl = (siteUrlDrafts[item.id] ?? item.createdSiteUrl).trim();
    setLibraryAlert(null);
    setIsSavingAction(true);
    try {
      await updatePromptRecord(item, { createdSiteUrl: draftUrl });
      setSiteUrlDrafts((prev) => {
        const copy = { ...prev };
        delete copy[item.id];
        return copy;
      });
      showToast(draftUrl ? 'הקישור לאתר שנוצר נשמר!' : 'הקישור הוסר.');
    } catch (err) {
      setLibraryAlert({ type: 'error', text: formatFirestoreWriteError(err, user?.emailVerified) });
    } finally {
      setIsSavingAction(false);
    }
  };

  const handleStartInlineEdit = (item: SavedGamePromptItem) => {
    setEditingCardId(item.id);
    setExpandedMoreActionsId(null);
    setEditCardName(item.promptName);
    setEditCardClass(item.className);
    setEditCardStatus(item.productionStatus);
    setEditCardSiteUrl(item.createdSiteUrl);
    setEditCardText(item.promptText);
    setLibraryAlert(null);
  };

  const handleSaveInlineEdit = async (item: SavedGamePromptItem) => {
    setLibraryAlert(null);
    setIsSavingAction(true);
    try {
      const parsed = parsePromptTextIntoWizardState(
        editCardText,
        editCardName || item.gameName,
        item.creationType || item.wizardState?.creationType
      );
      await updatePromptRecord(item, {
        promptName: editCardName,
        creationType:
          parsed.matchedSections >= 2
            ? parsed.wizardState.creationType
            : item.creationType || item.wizardState?.creationType || 'game',
        className: editCardClass,
        productionStatus: editCardStatus,
        createdSiteUrl: editCardSiteUrl,
        promptText: editCardText,
        isManualEdited: editCardText.trim() !== item.promptText.trim() ? true : item.isManualEdited,
        wizardState: parsed.matchedSections >= 2 ? parsed.wizardState : item.wizardState,
      });
      setEditingCardId(null);
      showToast(`השינויים ב-"${editCardName || item.promptName}" נשמרו!`);
    } catch (err) {
      setLibraryAlert({ type: 'error', text: formatFirestoreWriteError(err, user?.emailVerified) });
    } finally {
      setIsSavingAction(false);
    }
  };

  const handleOverwriteFromGenerator = async (item: SavedGamePromptItem) => {
    setLibraryAlert(null);
    setIsSavingAction(true);
    try {
      await updatePromptRecord(item, {
        promptName: libraryPromptName.trim() || item.promptName,
        gameName: wizard.gameName.trim() || item.gameName,
        creationType: wizard.creationType || item.creationType || 'game',
        creatorFirstName: creatorFirstName.trim() || item.creatorFirstName,
        className: creatorClassName.trim() || item.className,
        promptText: effectivePromptText,
        isManualEdited,
        wizardState: wizard,
      });
      showToast(`הפרומפט "${item.promptName}" עודכן בתוכן שבעורך!`);
    } catch (err) {
      setLibraryAlert({ type: 'error', text: formatFirestoreWriteError(err, user?.emailVerified) });
    } finally {
      setIsSavingAction(false);
    }
  };

  const handleConfirmDeletePrompt = async (item: SavedGamePromptItem) => {
    setLibraryAlert(null);
    setIsSavingAction(true);
    try {
      await deletePromptRecord(item);
      setPendingDeleteId(null);
      if (activeLoadedPromptId === item.id) {
        setActiveLoadedPromptId(null);
      }
      showToast('הפרומפט נמחק מהספרייה');
    } catch (err) {
      setLibraryAlert({ type: 'error', text: formatFirestoreWriteError(err, user?.emailVerified) });
    } finally {
      setIsSavingAction(false);
    }
  };

  /**
   * טעינת פרומפט שמור מתוך הספרייה / מאגר המנהל אל חלונות 7 השלבים של המחולל
   */
  const handleLoadPromptToGenerator = (item: SavedGamePromptItem) => {
    if (item.wizardState) {
      const targetType = item.creationType || item.wizardState.creationType || 'game';
      const merged = {
        ...createDefaultWizardState(
          targetType,
          item.wizardState.presentationFocus,
          item.wizardState.financialGrade
        ),
        ...item.wizardState,
        creationType: targetType,
        currentStep: 1,
      };
      setWizard(merged);
      const wizardBuilt = buildFinalPromptText(merged);
      const differsFromWizard =
        Boolean(item.isManualEdited) ||
        (Boolean(item.promptText) && item.promptText.trim() !== wizardBuilt.trim());
      if (differsFromWizard) {
        setIsManualEdited(true);
        setManualPromptText(item.promptText);
      } else {
        setIsManualEdited(false);
        setManualPromptText('');
      }
    } else {
      const parsed = parsePromptTextIntoWizardState(
        item.promptText,
        item.gameName || item.promptName,
        item.creationType
      );
      setWizard({ ...parsed.wizardState, currentStep: 1 });
      if (parsed.matchedSections >= 2) {
        setIsManualEdited(false);
        setManualPromptText('');
      } else {
        setIsManualEdited(true);
        setManualPromptText(item.promptText);
      }
    }

    setActiveLoadedPromptId(item.storageScope === 'cloud' || !isCloudUser ? item.id : null);
    setIsSummaryStep(false);
    setSummaryReport(null);
    setSummaryStale(false);
    setShowPreMenu(false);
    setIsLibraryOpen(false);
    setIsAllPromptsOpen(false);
    setPendingDeleteId(null);
    showToast(`הפרומפט "${item.promptName || item.gameName}" נטען לחלונות 7 השלבים!`);
  };

  useEffect(() => {
    if (!initialPromptToLoad) return;
    handleLoadPromptToGenerator(initialPromptToLoad);
    onConsumedInitialPrompt?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPromptToLoad]);

  const handleRunSummaryAssessment = () => {
    const report = evaluatePromptWizardSummary(wizard, {
      isManualEdited,
      manualPromptText,
    });
    setSummaryReport(report);
    setSummaryStale(false);
    if (report.tier === 'champion' || report.tier === 'ready') {
      launchConfetti();
    }
    showToast('הסיכום והמשוב על בניית הפרומפט מוכנים!');
  };

  const handleJumpToStepFromSummary = (stepNum: number) => {
    setIsSummaryStep(false);
    updateField('currentStep', stepNum);
  };

  const handleNextStep = () => {
    if (isSummaryStep) {
      launchConfetti();
      setIsCompletionModalOpen(true);
      return;
    }
    if (wizard.currentStep < 7) {
      updateField('currentStep', wizard.currentStep + 1);
    } else {
      setIsSummaryStep(true);
    }
  };

  const activeLoadedPrompt = useMemo(
    () => myPrompts.find((p) => p.id === activeLoadedPromptId) || null,
    [myPrompts, activeLoadedPromptId]
  );

  const simGameTitle = wizard.gameName.trim() || `${activeTrack.nounDefinite} שלי`;
  const promptLineCount = effectivePromptText.split('\n').length;

  const renderUnifiedSaveMenu = (
    context: 'panel' | 'expanded' | 'completion',
    options?: { buttonClassName?: string; menuAlignClass?: string }
  ) => {
    const isMenuOpen = openSaveMenuContext === context;
    return (
      <div className="relative">
        <button
          type="button"
          aria-expanded={isMenuOpen}
          aria-haspopup="menu"
          onClick={() =>
            setOpenSaveMenuContext((prev) => (prev === context ? null : context))
          }
          className={
            options?.buttonClassName ||
            'w-full min-h-11 py-2.5 px-4 rounded-2xl bg-gradient-to-l from-lime-400 via-cyan-400 to-lime-300 hover:opacity-95 text-slate-950 font-black text-sm shadow-[0_0_18px_rgba(163,230,53,0.35)] transition-all flex items-center justify-between gap-2 active:scale-[0.99] cursor-pointer'
          }
        >
          <span className="inline-flex items-center gap-2">
            <Save className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>שמור פרומט</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-slate-900">
            <span>ספריית בית הספר, העתקה והורדה</span>
            {isMenuOpen ? (
              <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
          </span>
        </button>

        {isMenuOpen && (
          <div
            role="menu"
            aria-label="אפשרויות שמירה והעתקה של הפרומפט"
            className={`${
              options?.menuAlignClass || 'mt-2'
            } rounded-2xl border-2 border-cyan-400 bg-[#0b1116] p-2 shadow-[0_12px_32px_rgba(0,0,0,0.6)] space-y-1.5`}
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpenSaveMenuContext(null);
                openLibraryModal('save-current');
              }}
              className="w-full min-h-10 px-3 py-2 rounded-xl bg-pink-500/15 hover:bg-pink-500/25 border border-pink-400/45 text-right flex items-center justify-between gap-2 cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <FolderOpen className="w-4 h-4 text-pink-300 shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-xs font-black text-pink-200">
                    שמור בספריית בית הספר (תחת שם התלמיד)
                  </span>
                  <span className="block text-[10px] text-slate-300">
                    {isCloudUser
                      ? `נשמר בספרייה המרכזית תחת ${creatorFirstName || userEmail} לצפייה והפקת אתר`
                      : 'נדרשת התחברות קצרה לזיהוי — נשמר בספריית המורה תחת שמכם'}
                  </span>
                </span>
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                void handleCopyPrompt();
                setOpenSaveMenuContext(null);
              }}
              className="w-full min-h-10 px-3 py-2 rounded-xl bg-lime-400/15 hover:bg-lime-400/25 border border-lime-400/40 text-right flex items-center justify-between gap-2 cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-2.5">
                {copiedJustNow ? (
                  <Check className="w-4 h-4 text-lime-300 shrink-0" aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4 text-lime-300 shrink-0" aria-hidden="true" />
                )}
                <span>
                  <span className="block text-xs font-black text-lime-200">
                    {copiedJustNow ? 'הפרומפט הועתק ללוח!' : 'העתק פרומפט ללוח'}
                  </span>
                  <span className="block text-[10px] text-slate-400">
                    להדבקה מהירה בכלי היצירה של בית הספר
                  </span>
                </span>
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                handleDownloadTxt();
                setOpenSaveMenuContext(null);
              }}
              className="w-full min-h-10 px-3 py-2 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-right flex items-center justify-between gap-2 cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-2.5">
                <Download className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                <span>
                  <span className="block text-xs font-black text-amber-200">
                    הורד קובץ פרומפט למחשב (.txt)
                  </span>
                  <span className="block text-[10px] text-slate-400">
                    שומר עותק של הפרומפט כקובץ טקסט על המחשב
                  </span>
                </span>
              </span>
            </button>

            {activeLoadedPrompt && (
              <button
                type="button"
                role="menuitem"
                disabled={isSavingAction}
                onClick={() => {
                  setOpenSaveMenuContext(null);
                  void handleOverwriteFromGenerator(activeLoadedPrompt);
                }}
                className="w-full min-h-9 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-right flex items-center gap-2 cursor-pointer text-xs font-bold text-cyan-200"
              >
                <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  עדכן ישירות את &quot;{activeLoadedPrompt.promptName}&quot;
                </span>
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="bg-dark-wall text-slate-100 min-h-[calc(100vh-4rem)] pb-14">
      <canvas
        ref={confettiCanvasRef}
        aria-hidden="true"
        className="fixed inset-0 w-screen h-screen pointer-events-none z-[110]"
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 left-1/2 -translate-x-1/2 z-[120] px-5 py-3 rounded-2xl bg-slate-950 border-2 border-lime-400 shadow-[0_0_24px_rgba(163,230,53,0.35)] flex items-center gap-2.5 text-sm font-black text-white"
        >
          <Sparkles className="w-4 h-4 text-lime-400 shrink-0" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ===================================================================== */}
      {/* סרגל עבודה קומפקטי למחולל — ללא כפילויות ולמקסימום שטח עבודה          */}
      {/* ===================================================================== */}
      <section className="border-b-2 border-slate-800 bg-slate-950/90">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-1 text-xs font-bold text-cyan-300 hover:text-lime-300 cursor-pointer shrink-0"
              >
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">ראשי</span>
              </button>
              <span aria-hidden="true" className="text-slate-700 hidden sm:inline">
                |
              </span>
              <h1 className="font-display text-lg sm:text-2xl font-black text-lime-300 truncate">
                מחולל קסם
              </h1>
              <span className="text-[11px] font-bold text-amber-300 hidden sm:inline">
                א׳–ו׳
              </span>
              {!showPreMenu && (
                <>
                  <span aria-hidden="true" className="text-slate-700 hidden md:inline">
                    ·
                  </span>
                  <span className="text-xs font-black text-cyan-300 hidden md:inline">
                    {activeTrack.shortLabel}
                  </span>
                </>
              )}
              <GuideInfoButton
                sectionId="generator-overview"
                onOpenGuide={onOpenGuide}
                variant="neon"
                label="מדריך ורציונל למחולל קסם"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!showPreMenu && (
                <button
                  type="button"
                  onClick={() => setShowPreMenu(true)}
                  className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-lime-300 border border-lime-400/50 font-black text-xs cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>החלף סוג יצירה</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => openLibraryModal('save-current')}
                className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-xs cursor-pointer tabular-nums whitespace-nowrap shrink-0"
              >
                <Save className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">שמירה וטעינה ({promptStats.total})</span>
                <span className="sm:hidden">שמירה ({promptStats.total})</span>
              </button>

              {isAdminOrEditor && (
                <button
                  type="button"
                  onClick={() => setIsAllPromptsOpen(true)}
                  className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs cursor-pointer tabular-nums whitespace-nowrap shrink-0"
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">כל הפרומפטים ({allAdminPrompts.length})</span>
                  <span className="sm:hidden">ניהול ({allAdminPrompts.length})</span>
                </button>
              )}

              {!showPreMenu && (
                <button
                  type="button"
                  onClick={() => setIsWizardToolsOpen(true)}
                  aria-label="אפשרויות אשף (דוגמה ואיפוס)"
                  className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 font-bold text-xs cursor-pointer whitespace-nowrap shrink-0"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 shrink-0 text-cyan-300" aria-hidden="true" />
                  <span className="hidden sm:inline">דוגמה ואיפוס</span>
                </button>
              )}

              {isCloudUser ? (
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  title={`מחובר לענן: ${userEmail}`}
                  className="min-h-9 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-950/70 hover:bg-emerald-900 text-emerald-300 border border-emerald-400/60 font-bold text-xs cursor-pointer"
                >
                  <Cloud className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden md:inline">{creatorFirstName || 'מחובר'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={() => void handleTriggerGoogleSignIn()}
                  className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-amber-200 text-slate-950 font-black text-xs cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{isSigningIn ? 'מתחבר...' : 'שמירה בענן'}</span>
                </button>
              )}
            </div>
          </div>

          {cloudError && (
            <div
              role="alert"
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-rose-950/90 border border-rose-400 text-rose-100 text-xs"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-rose-300 shrink-0" aria-hidden="true" />
              <span>{cloudError}</span>
            </div>
          )}

          {/* מתג מובייל נקי בין בניית השלבים לבין תצוגת הסימולטור והפרומפט */}
          {!showPreMenu && (
            <div
              role="tablist"
              aria-label="תצוגת עבודה במובייל"
              className="grid grid-cols-2 gap-2 lg:hidden pt-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mobilePane === 'wizard'}
                onClick={() => setMobilePane('wizard')}
                className={`min-h-9 py-1.5 px-3 rounded-xl border text-xs font-black transition-colors cursor-pointer ${
                  mobilePane === 'wizard'
                    ? 'bg-lime-400 text-slate-950 border-lime-400'
                    : 'bg-slate-900 text-slate-300 border-slate-700'
                }`}
              >
                {isSummaryStep ? `${activeTrack.shortLabel} (סיכום)` : `${activeTrack.shortLabel} (שלב ${wizard.currentStep}/7)`}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mobilePane === 'preview'}
                onClick={() => setMobilePane('preview')}
                className={`min-h-9 py-1.5 px-3 rounded-xl border text-xs font-black transition-colors cursor-pointer ${
                  mobilePane === 'preview'
                    ? 'bg-cyan-400 text-slate-950 border-cyan-400'
                    : 'bg-slate-900 text-slate-300 border-slate-700'
                }`}
              >
                תצוגה ופרומפט
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* מסך פתיחה מקדים (Pre-Menu): מה התלמידים רוצים ליצור היום?             */}
      {/* ===================================================================== */}
      {showPreMenu ? (
        <section
          aria-labelledby="magic-premenu-heading"
          className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pt-6 sm:pt-8 space-y-6"
        >
          <div className="bg-[#101b22] border-2 border-lime-400/70 rounded-3xl p-5 sm:p-7 shadow-[0_0_32px_rgba(163,230,53,0.12)] space-y-3 text-center">
            <h2
              id="magic-premenu-heading"
              className="font-display text-2xl sm:text-4xl font-black text-lime-300"
            >
              ברוכים הבאים למחולל קסם — מה תרצו ליצור היום?
            </h2>
            <p className="text-xs sm:text-base text-slate-200 max-w-3xl mx-auto leading-relaxed">
              בחרו את סוג היצירה שמתאים לכם (כולל מדעים, שפה, אנגלית, מפתח הלב, מתמטיקה ד׳–ו׳ וחינוך פיננסי לפי כיתה). כל השאלות, הדוגמאות, התצוגה המקדימה ושלב הסיכום יתאימו את עצמם אוטומטית!
            </p>
            <div className="flex justify-center pt-1">
              <GuideInfoButton
                sectionId="generator-tracks"
                onOpenGuide={onOpenGuide}
                variant="neon"
                label="איך בוחרים סוג יצירה? מדריך והשוואה בין 13 הפרומפטים"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {MAGIC_CREATION_TRACKS.map((track) => {
              const accent = TRACK_CARD_ACCENTS[track.id];
              const isCurrent = (wizard.creationType || 'game') === track.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => handleSelectCreationTrack(track.id)}
                  className={`group text-right p-5 rounded-3xl bg-[#101b22] border-2 ${accent.border} transition-all cursor-pointer flex flex-col justify-between gap-4 shadow-lg hover:-translate-y-0.5`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className={`w-12 h-12 rounded-2xl ${accent.iconBg} flex items-center justify-center shrink-0 shadow`}
                      >
                        {renderTrackIcon(track.id, 'w-6 h-6')}
                      </div>
                      {isCurrent && hasStartedCurrentWork && (
                        <span className="text-[11px] font-black text-lime-300">
                          בעריכה כעת
                        </span>
                      )}
                    </div>

                    <h3 className={`text-lg font-black leading-snug ${accent.titleText}`}>
                      {track.title}
                    </h3>

                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                      {track.explanation}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-800 space-y-2">
                    <p className="text-[11px] text-slate-400 leading-snug">
                      {track.sampleIdea}
                    </p>
                    <div
                      className={`inline-flex items-center gap-1 text-xs font-black ${accent.ctaText}`}
                    >
                      <span>בחר והתחל 7 שלבים</span>
                      <ArrowLeft
                        className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-1"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {hasStartedCurrentWork && (
              <button
                type="button"
                onClick={() => setShowPreMenu(false)}
                className="min-h-11 inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-lime-400 hover:bg-lime-300 text-slate-950 font-black text-xs sm:text-sm cursor-pointer"
              >
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>חזור לעריכה הנוכחית ({activeTrack.shortLabel})</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenCatalog}
              className="min-h-11 inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 font-bold text-xs sm:text-sm cursor-pointer"
            >
              <span>צפייה בגלריית האתרים</span>
            </button>
          </div>
        </section>
      ) : (
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-6 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* עמודה ימנית: אשף 7 השלבים */}
          <section
            className={`lg:col-span-7 space-y-3.5 ${
              mobilePane === 'wizard' ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="bg-[#101b22] border border-slate-800 rounded-2xl p-3 shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black text-cyan-300">
                  מסלול: {activeTrack.title} · בחירת שלב
                </span>
                <span className="text-xs font-black text-lime-300 tabular-nums">
                  {isSummaryStep ? 'שלב סיכום' : `${wizard.currentStep} / 7`}
                </span>
              </div>
              <div
                role="tablist"
                aria-label={`שלבי בניית ${activeTrack.nounDefinite}`}
                className="grid grid-cols-4 sm:grid-cols-8 gap-1.5"
              >
                {activeTrack.steps.map((step) => {
                  const isActive = !isSummaryStep && step.num === wizard.currentStep;
                  const isDone = isSummaryStep || step.num < wizard.currentStep;
                  return (
                    <button
                      key={step.num}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        setIsSummaryStep(false);
                        updateField('currentStep', step.num);
                      }}
                      className={`py-1.5 px-1 rounded-xl border font-black text-xs transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                        isActive
                          ? 'bg-lime-400 text-slate-950 border-lime-400 shadow-[0_0_10px_rgba(163,230,53,0.35)]'
                          : isDone
                            ? 'bg-cyan-400/15 text-cyan-300 border-cyan-400 hover:bg-cyan-400/25'
                            : 'bg-[#0b1116] text-slate-400 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <span className="tabular-nums">{step.num}</span>
                      <span className="text-[10px] hidden sm:inline font-bold">
                        {step.shortLabel}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  role="tab"
                  aria-selected={isSummaryStep}
                  onClick={() => setIsSummaryStep(true)}
                  className={`py-1.5 px-1 rounded-xl border font-black text-xs transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                    isSummaryStep
                      ? 'bg-amber-400 text-slate-950 border-amber-400 shadow-[0_0_10px_rgba(250,204,21,0.35)]'
                      : summaryReport && !summaryStale
                        ? 'bg-emerald-400/15 text-emerald-300 border-emerald-400 hover:bg-emerald-400/25'
                        : 'bg-[#0b1116] text-amber-300 border-amber-400/50 hover:border-amber-400'
                  }`}
                >
                  <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="text-[10px] font-bold">סיכום</span>
                </button>
              </div>
            </div>

          <div className="bg-[#101b22] border-2 border-lime-400/70 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-[0_0_25px_rgba(163,230,53,0.08)]">
            <div className="border-b border-slate-800 pb-2.5 mb-3.5 flex flex-wrap items-start justify-between gap-2">
              <div className="flex-1 min-w-[180px]">
                <div className="flex items-center gap-2">
                  <h2 className="text-base sm:text-xl font-black text-lime-300">
                    {isSummaryStep ? 'שלב סיכום · משוב ובדיקת הפרומפט' : activeStepMeta.title}
                  </h2>
                  <GuideInfoButton
                    sectionId={isSummaryStep ? 'generator-summary' : activeStepHelp.guideSectionId}
                    onOpenGuide={onOpenGuide}
                    variant="neon"
                    label={
                      isSummaryStep
                        ? 'הסבר ורציונל לשלב הסיכום'
                        : `הסבר ורציונל לשלב ${wizard.currentStep}`
                    }
                  />
                </div>
                <p className="text-xs text-slate-300 mt-0.5">
                  {isSummaryStep
                    ? 'בדקו בעזרת הכפתור למטה עד כמה הפרומפט שלכם מפורט ומוכן — תקבלו משוב מעודד וטיפים מהירים לשיפור!'
                    : activeStepMeta.subtitle}
                </p>
              </div>
              {!isSummaryStep && (
                <button
                  type="button"
                  onClick={() => setShowStepHelp((prev) => !prev)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[11px] font-extrabold cursor-pointer transition-colors shrink-0 ${
                    showStepHelp
                      ? 'bg-cyan-400/20 text-cyan-200 border-cyan-400'
                      : 'bg-slate-900 text-cyan-300 border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  <Lightbulb className="w-3.5 h-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                  <span>{showStepHelp ? 'הסתר עזרה' : 'עזרה ודוגמאות'}</span>
                </button>
              )}
            </div>

            {!isSummaryStep && showStepHelp && (
              <div className="mb-3.5 rounded-xl border border-cyan-400/40 bg-[#0b1116]/90 p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-black text-cyan-300">
                    עזרה · מסלול {activeTrack.shortLabel} · שלב {wizard.currentStep} מתוך 7
                  </span>
                  <GuideInfoButton
                    sectionId={activeStepHelp.guideSectionId}
                    onOpenGuide={onOpenGuide}
                    variant="neon"
                    label="רציונל למורה ומדריך מלא"
                  />
                </div>

                <p className="text-xs text-slate-200 leading-relaxed">
                  <strong className="text-cyan-300">{activeStepHelp.friendlyTitle}:</strong>{' '}
                  {activeStepHelp.whatToWrite} {activeStepHelp.whyItMatters}
                </p>

                {activeStepHelp.ageTip && (
                  <p className="text-[11px] text-lime-300 bg-lime-400/10 border border-lime-400/30 rounded-lg px-2.5 py-1.5 leading-relaxed font-bold">
                    💡 טיפ לכיתה: {activeStepHelp.ageTip}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-amber-300">דוגמאות למילוי בלחיצה:</span>
                  {activeStepHelp.examples.map((ex) => (
                    <button
                      key={ex.id}
                      type="button"
                      onClick={() => applyStepExample(ex.patch, ex.label)}
                      title={ex.description}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-cyan-400/20 border border-slate-700 hover:border-cyan-400 text-[11px] font-extrabold text-white transition-colors cursor-pointer"
                    >
                      {ex.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isSummaryStep ? (
              <div className="space-y-4">
                <div className="rounded-2xl border-2 border-amber-400/60 bg-[#0b1116] p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <h3 className="text-sm sm:text-base font-black text-amber-300">
                        מוכנים לבדיקת הסיכום של {activeTrack.nounDefinite}?
                      </h3>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        לחיצה על הכפתור תסרוק את כל 7 השלבים שמילאתם ותציג משוב בונה ומעודד על רמת המענה שלכם.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleRunSummaryAssessment}
                      className="min-h-11 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm shadow-[0_0_18px_rgba(250,204,21,0.3)] transition-all active:scale-95 cursor-pointer shrink-0"
                    >
                      <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>
                        {summaryReport
                          ? summaryStale
                            ? 'עדכן סיכום ומשוב'
                            : 'בצע סיכום מחדש'
                          : 'סכם והצג משוב על הפרומפט'}
                      </span>
                    </button>
                  </div>

                  {summaryStale && summaryReport && (
                    <div
                      role="status"
                      className="rounded-xl bg-cyan-400/10 border border-cyan-400/40 px-3 py-2 text-xs text-cyan-200 font-bold"
                    >
                      עדכנתם פרטים מאז הבדיקה הקודמת — לחצו על &quot;עדכן סיכום ומשוב&quot; כדי לראות את הסיכום החדש!
                    </div>
                  )}
                </div>

                {summaryReport ? (
                  <div className="space-y-4">
                    {/* כרטיס סיכום כללי מעודד */}
                    <div
                      className={`rounded-2xl border-2 p-4 space-y-2 ${
                        summaryReport.tier === 'champion' || summaryReport.tier === 'ready'
                          ? 'bg-emerald-950/35 border-emerald-400/70'
                          : 'bg-cyan-950/30 border-cyan-400/60'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="inline-flex items-center gap-2 text-sm sm:text-base font-black text-lime-300">
                          <Sparkles className="w-5 h-5 text-amber-300 shrink-0" aria-hidden="true" />
                          <span>{summaryReport.tierTitle}</span>
                        </div>
                        <span className="text-xs font-extrabold text-slate-200 tabular-nums">
                          {summaryReport.completedCount} מתוך 7 שלבים מוכנים ({summaryReport.detailedCount} מפורטים במיוחד)
                        </span>
                      </div>
                      <p className="text-sm font-bold text-white">
                        {summaryReport.encouragingHeadline}
                      </p>
                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                        {summaryReport.encouragingMessage}
                      </p>
                    </div>

                    {/* נקודות חוזק */}
                    <div className="rounded-2xl border border-lime-400/40 bg-[#0b1116] p-4 space-y-2">
                      <h4 className="text-xs sm:text-sm font-black text-lime-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>מה כבר מצוין בפרומפט שלכם:</span>
                      </h4>
                      <ul className="space-y-1.5 text-xs sm:text-sm text-slate-200">
                        {summaryReport.strengths.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2 leading-relaxed">
                            <span className="text-lime-300 font-black shrink-0" aria-hidden="true">
                              ✓
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* הצעות בונות לשדרוג */}
                    {summaryReport.suggestions.length > 0 && (
                      <div className="rounded-2xl border border-amber-400/40 bg-[#0b1116] p-4 space-y-2.5">
                        <h4 className="text-xs sm:text-sm font-black text-amber-300 flex items-center gap-1.5">
                          <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>רעיונות קטנים לשדרוג (אם מתחשק לכם):</span>
                        </h4>
                        <div className="space-y-2">
                          {summaryReport.suggestions.map((tip) => (
                            <div
                              key={tip.stepNum}
                              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl bg-slate-900/90 border border-slate-800 px-3 py-2.5"
                            >
                              <div className="text-xs text-slate-200 leading-relaxed">
                                <strong className="text-amber-200">
                                  שלב {tip.stepNum} ({tip.stepTitle}):{' '}
                                </strong>
                                <span>{tip.message}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleJumpToStepFromSummary(tip.stepNum)}
                                className="min-h-8 px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-black cursor-pointer shrink-0 whitespace-nowrap"
                              >
                                לשלב {tip.stepNum}
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* פירוט מהיר לכל 7 השלבים */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-black text-cyan-300">
                        פירוט רמת המענה בכל 7 השלבים:
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {summaryReport.stepAssessments.map((step) => {
                          const statusColor =
                            step.status === 'strong'
                              ? 'border-emerald-400/50 bg-emerald-950/20 text-emerald-300'
                              : step.status === 'good'
                                ? 'border-cyan-400/40 bg-cyan-950/20 text-cyan-300'
                                : 'border-amber-400/50 bg-amber-950/20 text-amber-300';
                          return (
                            <button
                              key={step.stepNum}
                              type="button"
                              onClick={() => handleJumpToStepFromSummary(step.stepNum)}
                              className={`text-right rounded-xl border p-3 hover:brightness-110 transition-all cursor-pointer space-y-1 ${statusColor}`}
                            >
                              <div className="flex items-center justify-between gap-2 text-xs font-black">
                                <span>
                                  {step.stepNum}. {step.shortLabel}
                                </span>
                                <span className="text-[10px] font-bold">{step.statusLabel}</span>
                              </div>
                              <p className="text-[11px] text-slate-200 leading-snug font-normal">
                                {step.feedback}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-700 bg-[#0b1116]/60 p-6 text-center space-y-2">
                    <p className="text-sm font-bold text-slate-200">
                      הסיכום ממתין ללחיצה שלכם!
                    </p>
                    <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                      לחצו על הכפתור הצהוב למעלה (&quot;סכם והצג משוב על הפרומפט&quot;) כדי לראות אילו חלקים יצאו מעולה ומה עוד כדאי לחזק.
                    </p>
                  </div>
                )}
              </div>
            ) : null}

            {!isSummaryStep && wizard.currentStep === 1 && (
              <div className="space-y-4">
                {activeTrack.id === 'presentation' && (
                  <div className="space-y-1.5">
                    <span className="block text-xs font-black text-cyan-300">
                      סוג המצגת (מיקוד):
                    </span>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => updateField('presentationFocus', 'research')}
                        className={`p-3 rounded-2xl border-2 text-right transition-all cursor-pointer ${
                          (wizard.presentationFocus || 'research') === 'research'
                            ? 'border-cyan-400 bg-cyan-400/15 text-white'
                            : 'border-slate-800 bg-[#0b1116] text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <div className="font-black text-xs sm:text-sm text-cyan-300">
                          נושא חקר לימודי
                        </div>
                        <div className="text-[11px] mt-0.5 text-slate-300">
                          מדעים, היסטוריה, חברה, טבע או תופעה
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => updateField('presentationFocus', 'hobby')}
                        className={`p-3 rounded-2xl border-2 text-right transition-all cursor-pointer ${
                          wizard.presentationFocus === 'hobby'
                            ? 'border-lime-400 bg-lime-400/15 text-white'
                            : 'border-slate-800 bg-[#0b1116] text-slate-400 hover:border-slate-700'
                        }`}
                      >
                        <div className="font-black text-xs sm:text-sm text-lime-300">
                          תחביב אישי אהוב
                        </div>
                        <div className="text-[11px] mt-0.5 text-slate-300">
                          ספורט, מוזיקה, ציור, בישול, גיימינג או איסוף
                        </div>
                      </button>
                    </div>
                  </div>
                )}

                {activeTrack.id === 'financial-edu' && (
                  <div className="space-y-3 rounded-2xl border-2 border-yellow-400/50 bg-[#0b1116] p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-black text-yellow-300">
                        בחרו שכבת כיתה (מתאים תכנים ורמת חשבון):
                      </span>
                      <span className="text-[11px] font-bold text-slate-300">
                        {activeFinancialProfile.label} · {activeFinancialProfile.themeTitle}
                      </span>
                    </div>

                    <div
                      role="radiogroup"
                      aria-label="בחירת כיתה לפעילות חינוך פיננסי"
                      className="grid grid-cols-2 sm:grid-cols-4 gap-2"
                    >
                      {FINANCIAL_GRADE_LEVELS.map((gradeOpt) => {
                        const gradeProfile = FINANCIAL_GRADE_PROFILES[gradeOpt];
                        const isSelected = activeFinancialProfile.grade === gradeOpt;
                        return (
                          <button
                            key={gradeOpt}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            onClick={() => handleSelectFinancialGrade(gradeOpt)}
                            className={`p-2.5 rounded-xl border-2 text-right transition-all cursor-pointer ${
                              isSelected
                                ? 'border-yellow-400 bg-yellow-400/20 text-white shadow-[0_0_12px_rgba(250,204,21,0.2)]'
                                : 'border-slate-800 bg-[#101b22] text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            <div
                              className={`font-black text-xs sm:text-sm ${
                                isSelected ? 'text-yellow-300' : 'text-white'
                              }`}
                            >
                              {gradeProfile.label}
                            </div>
                            <div className="text-[10px] text-slate-300 leading-snug mt-0.5 line-clamp-2">
                              {gradeProfile.themeTitle}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="rounded-xl bg-[#101b22] border border-slate-800 p-3 space-y-1.5 text-[11px] text-slate-200">
                      <div>
                        <strong className="text-lime-300">מיקוד שכבה:</strong>{' '}
                        {activeFinancialProfile.developmentalFocus}
                      </div>
                      <div>
                        <strong className="text-cyan-300">מיומנויות חשבון וחשיבה:</strong>{' '}
                        {activeFinancialProfile.mathSkills}
                      </div>
                      <div>
                        <strong className="text-amber-300">תוצר מסכם מומלץ:</strong>{' '}
                        {activeFinancialProfile.finalDeliverable}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <span className="block text-[11px] font-black text-cyan-300">
                        נושאים מהסילבוס ל{activeFinancialProfile.label} (למילוי מהיר בלחיצה):
                      </span>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        {activeFinancialProfile.curriculumAnchors.map((anchor) => (
                          <button
                            key={anchor.id}
                            type="button"
                            onClick={() => {
                              setWizard((prev) => ({
                                ...applyFinancialGradeToWizardState(prev, activeFinancialProfile.grade),
                                isRealWorldBased: 'yes',
                                ...anchor.patch,
                              }));
                              setSummaryStale(true);
                              showToast(`נטען נושא "${anchor.label}" ל-${activeFinancialProfile.label}!`);
                            }}
                            className="p-2.5 rounded-xl border border-slate-700 hover:border-cyan-400 bg-slate-900/90 hover:bg-cyan-400/10 text-right transition-colors cursor-pointer"
                          >
                            <div className="text-xs font-black text-white">{anchor.label}</div>
                            <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                              {anchor.subLabel}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="gen-game-name"
                    className="block text-xs font-black text-cyan-300 mb-1.5"
                  >
                    {activeTrack.fields.nameLabel}
                  </label>
                  <input
                    id="gen-game-name"
                    type="text"
                    value={wizard.gameName}
                    onChange={(e) => updateField('gameName', e.target.value)}
                    placeholder={activeTrack.fields.namePlaceholder}
                    className="w-full p-3 rounded-2xl bg-[#0b1116] border border-slate-700 focus:border-lime-400 text-white text-sm font-bold outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="gen-game-summary"
                    className="block text-xs font-black text-cyan-300 mb-1.5"
                  >
                    {activeTrack.fields.summaryLabel}
                  </label>
                  <textarea
                    id="gen-game-summary"
                    rows={3}
                    value={wizard.gameSummary}
                    onChange={(e) => updateField('gameSummary', e.target.value)}
                    placeholder={activeTrack.fields.summaryPlaceholder}
                    className="w-full p-3 rounded-2xl bg-[#0b1116] border border-slate-700 focus:border-lime-400 text-white text-sm outline-none"
                  />
                </div>
              </div>
            )}

            {!isSummaryStep && wizard.currentStep === 2 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => updateField('isRealWorldBased', 'yes')}
                    className={`p-3.5 rounded-2xl border-2 text-right transition-all cursor-pointer ${
                      wizard.isRealWorldBased === 'yes'
                        ? 'border-lime-400 bg-lime-400/15 text-white'
                        : 'border-slate-800 bg-[#0b1116] text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="font-black text-sm">{activeTrack.fields.realWorldYesTitle}</div>
                    <div className="text-[11px] mt-1">{activeTrack.fields.realWorldYesHint}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateField('isRealWorldBased', 'no')}
                    className={`p-3.5 rounded-2xl border-2 text-right transition-all cursor-pointer ${
                      wizard.isRealWorldBased === 'no'
                        ? 'border-cyan-400 bg-cyan-400/15 text-white'
                        : 'border-slate-800 bg-[#0b1116] text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="font-black text-sm">{activeTrack.fields.realWorldNoTitle}</div>
                    <div className="text-[11px] mt-1">{activeTrack.fields.realWorldNoHint}</div>
                  </button>
                </div>

                {wizard.isRealWorldBased === 'yes' ? (
                  <div className="space-y-3 pt-1">
                    <div>
                      <label
                        htmlFor="gen-real-world-game"
                        className="block text-xs font-black text-cyan-300 mb-1"
                      >
                        {activeTrack.fields.realWorldInputLabel}
                      </label>
                      <input
                        id="gen-real-world-game"
                        type="text"
                        value={wizard.realWorldGame}
                        onChange={(e) => updateField('realWorldGame', e.target.value)}
                        placeholder={activeTrack.fields.realWorldInputPlaceholder}
                        className="w-full p-3 rounded-2xl bg-[#0b1116] border border-slate-700 focus:border-lime-400 text-white text-sm outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="gen-digital-twist"
                        className="block text-xs font-black text-cyan-300 mb-1"
                      >
                        {activeTrack.fields.twistInputLabel}
                      </label>
                      <input
                        id="gen-digital-twist"
                        type="text"
                        value={wizard.digitalTwist}
                        onChange={(e) => updateField('digitalTwist', e.target.value)}
                        placeholder={activeTrack.fields.twistInputPlaceholder}
                        className="w-full p-3 rounded-2xl bg-[#0b1116] border border-slate-700 focus:border-lime-400 text-white text-sm outline-none"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="p-3.5 rounded-2xl bg-[#0b1116] border border-slate-800 text-xs text-slate-300">
                    {activeTrack.fields.originalConfirmedText}
                  </div>
                )}
              </div>
            )}

            {!isSummaryStep && wizard.currentStep === 3 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => updateField('dimension', '2D')}
                    className={`p-4 rounded-2xl border-2 text-right transition-all cursor-pointer ${
                      wizard.dimension === '2D'
                        ? 'border-lime-400 bg-lime-400/15 text-white'
                        : 'border-slate-800 bg-[#0b1116] text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-lg font-black text-lime-300">{activeTrack.fields.dim2dTitle}</div>
                    <div className="text-xs mt-1">{activeTrack.fields.dim2dDesc}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => updateField('dimension', '3D')}
                    className={`p-4 rounded-2xl border-2 text-right transition-all cursor-pointer ${
                      wizard.dimension === '3D'
                        ? 'border-pink-500 bg-pink-500/15 text-white'
                        : 'border-slate-800 bg-[#0b1116] text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <div className="text-lg font-black text-pink-400">{activeTrack.fields.dim3dTitle}</div>
                    <div className="text-xs mt-1">{activeTrack.fields.dim3dDesc}</div>
                  </button>
                </div>

                <div>
                  <span className="block text-xs font-black text-cyan-300 mb-1.5">
                    {activeTrack.fields.cameraQuestionLabel}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {CAMERA_VIEWS.map((view) => (
                      <button
                        key={view}
                        type="button"
                        onClick={() => updateField('cameraView', view)}
                        className={`p-2.5 rounded-xl border text-xs font-black transition-all cursor-pointer ${
                          wizard.cameraView === view
                            ? 'border-cyan-400 bg-cyan-400/20 text-cyan-300'
                            : 'border-slate-800 bg-[#0b1116] text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        {activeTrack.fields.cameraOptions[view]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {!isSummaryStep && wizard.currentStep === 4 && (
              <div className="space-y-3.5">
                <div>
                  <label
                    htmlFor="gen-win-condition"
                    className="block text-xs font-black text-lime-300 mb-1"
                  >
                    {activeTrack.fields.winLabel}
                  </label>
                  <input
                    id="gen-win-condition"
                    type="text"
                    value={wizard.winCondition}
                    onChange={(e) => updateField('winCondition', e.target.value)}
                    placeholder={activeTrack.fields.winPlaceholder}
                    className="w-full p-3 rounded-2xl bg-[#0b1116] border border-slate-700 focus:border-lime-400 text-white text-sm outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="gen-conflict-obstacle"
                    className="block text-xs font-black text-pink-400 mb-1"
                  >
                    {activeTrack.fields.conflictLabel}
                  </label>
                  <input
                    id="gen-conflict-obstacle"
                    type="text"
                    value={wizard.conflictObstacle}
                    onChange={(e) => updateField('conflictObstacle', e.target.value)}
                    placeholder={activeTrack.fields.conflictPlaceholder}
                    className="w-full p-3 rounded-2xl bg-[#0b1116] border border-slate-700 focus:border-pink-400 text-white text-sm outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="gen-lose-condition"
                    className="block text-xs font-black text-amber-300 mb-1"
                  >
                    {activeTrack.fields.loseLabel}
                  </label>
                  <input
                    id="gen-lose-condition"
                    type="text"
                    value={wizard.loseCondition}
                    onChange={(e) => updateField('loseCondition', e.target.value)}
                    placeholder={activeTrack.fields.losePlaceholder}
                    className="w-full p-3 rounded-2xl bg-[#0b1116] border border-slate-700 focus:border-amber-300 text-white text-sm outline-none"
                  />
                </div>
              </div>
            )}

            {!isSummaryStep && wizard.currentStep === 5 && (
              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="gen-easy-level"
                    className="block text-xs font-black text-lime-300 mb-1"
                  >
                    {activeTrack.fields.easyLabel}
                  </label>
                  <input
                    id="gen-easy-level"
                    type="text"
                    value={wizard.easyLevel}
                    onChange={(e) => updateField('easyLevel', e.target.value)}
                    className="w-full p-2.5 rounded-2xl bg-[#0b1116] border border-slate-700 focus:border-lime-400 text-white text-xs sm:text-sm outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="gen-medium-level"
                    className="block text-xs font-black text-amber-300 mb-1"
                  >
                    {activeTrack.fields.mediumLabel}
                  </label>
                  <input
                    id="gen-medium-level"
                    type="text"
                    value={wizard.mediumLevel}
                    onChange={(e) => updateField('mediumLevel', e.target.value)}
                    className="w-full p-2.5 rounded-2xl bg-[#0b1116] border border-slate-700 focus:border-amber-300 text-white text-xs sm:text-sm outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="gen-hard-level"
                    className="block text-xs font-black text-pink-400 mb-1"
                  >
                    {activeTrack.fields.hardLabel}
                  </label>
                  <input
                    id="gen-hard-level"
                    type="text"
                    value={wizard.hardLevel}
                    onChange={(e) => updateField('hardLevel', e.target.value)}
                    className="w-full p-2.5 rounded-2xl bg-[#0b1116] border border-slate-700 focus:border-pink-400 text-white text-xs sm:text-sm outline-none"
                  />
                </div>
              </div>
            )}

            {!isSummaryStep && wizard.currentStep === 6 && (
              <div className="space-y-4">
                <div>
                  <span className="block text-xs font-black text-cyan-300 mb-1.5">
                    {activeTrack.fields.artStyleLabel}
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {ART_STYLES.map((style) => (
                      <button
                        key={style}
                        type="button"
                        onClick={() => updateField('artStyle', style)}
                        className={`p-2.5 rounded-xl border text-xs font-black transition-all cursor-pointer ${
                          wizard.artStyle === style
                            ? 'border-pink-500 bg-pink-500/20 text-white'
                            : 'border-slate-800 bg-[#0b1116] text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        {style}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="gen-character-bg"
                    className="block text-xs font-black text-cyan-300 mb-1.5"
                  >
                    {activeTrack.fields.characterBgLabel}
                  </label>
                  <textarea
                    id="gen-character-bg"
                    rows={3}
                    value={wizard.characterAndBg}
                    onChange={(e) => updateField('characterAndBg', e.target.value)}
                    placeholder={activeTrack.fields.characterBgPlaceholder}
                    className="w-full p-3 rounded-2xl bg-[#0b1116] border border-slate-700 focus:border-lime-400 text-white text-sm outline-none"
                  />
                </div>
              </div>
            )}

            {!isSummaryStep && wizard.currentStep === 7 && (
              <div className="space-y-3.5">
                <div>
                  <label
                    htmlFor="gen-controls"
                    className="block text-xs font-black text-cyan-300 mb-1"
                  >
                    {activeTrack.fields.controlsLabel}
                  </label>
                  <input
                    id="gen-controls"
                    type="text"
                    value={wizard.controls}
                    onChange={(e) => updateField('controls', e.target.value)}
                    placeholder={activeTrack.fields.controlsPlaceholder}
                    className="w-full p-3 rounded-2xl bg-[#0b1116] border border-slate-700 focus:border-cyan-400 text-white text-sm outline-none"
                  />
                </div>
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                    <label
                      htmlFor="gen-tutorial-text"
                      className="text-xs font-black text-lime-300"
                    >
                      {activeTrack.fields.tutorialLabel}
                    </label>
                    <button
                      type="button"
                      onClick={handleAutoGenerateTutorial}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-lime-400/20 hover:bg-lime-400/30 text-lime-300 text-[11px] font-black cursor-pointer"
                    >
                      <Wand2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{activeTrack.fields.autoTutorialBtnLabel}</span>
                    </button>
                  </div>
                  <textarea
                    id="gen-tutorial-text"
                    rows={3}
                    value={wizard.tutorialText}
                    onChange={(e) => updateField('tutorialText', e.target.value)}
                    placeholder={activeTrack.fields.tutorialPlaceholder}
                    className="w-full p-3 rounded-2xl bg-[#0b1116] border border-slate-700 focus:border-lime-400 text-white text-sm outline-none"
                  />
                </div>
              </div>
            )}

            <div className="mt-6 pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={!isSummaryStep && wizard.currentStep <= 1}
                onClick={() => {
                  if (isSummaryStep) {
                    setIsSummaryStep(false);
                    updateField('currentStep', 7);
                  } else {
                    updateField('currentStep', Math.max(1, wizard.currentStep - 1));
                  }
                }}
                className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-3 rounded-2xl bg-[#0b1116] hover:bg-slate-800 text-slate-200 border border-slate-700 font-extrabold text-xs sm:text-sm transition-all disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
              >
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{isSummaryStep ? 'חזרה לשלב 7' : 'לשלב הקודם'}</span>
              </button>

              <button
                type="button"
                onClick={handleNextStep}
                className="inline-flex items-center gap-1.5 px-5 sm:px-7 py-3 rounded-2xl bg-lime-400 hover:bg-lime-300 text-slate-950 font-black text-xs sm:text-sm shadow-[0_0_18px_rgba(163,230,53,0.3)] transition-all active:scale-95 cursor-pointer"
              >
                <span>
                  {isSummaryStep
                    ? 'סיימתי! פתח חלון סיום ושמירה'
                    : wizard.currentStep >= 7
                      ? 'לשלב הסיכום והמשוב'
                      : 'לשלב הבא'}
                </span>
                {!isSummaryStep && wizard.currentStep < 7 ? (
                  <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : isSummaryStep ? (
                  <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* חלון הגשה לפורטל מופיע בשלב 7 ובשלב הסיכום */}
          {(isSummaryStep || wizard.currentStep === 7) && (
            <div className="rounded-2xl bg-slate-900 border-2 border-cyan-400/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs sm:text-sm text-slate-200">
                <strong className="text-cyan-300 font-black">
                  {activeTrack.fields.finishSubmitHint}
                </strong>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onOpenSubmit}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-black cursor-pointer"
                >
                  <PlusCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{activeTrack.fields.finishSubmitBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenCatalog}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold border border-slate-600 cursor-pointer"
                >
                  <span>דף האתרים</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* עמודה שמאלית: תצוגה מקדימה מותאמת + תיבת הפרומפט */}
        <aside
          className={`lg:col-span-5 space-y-4 ${
            mobilePane === 'preview' ? 'block' : 'hidden lg:block'
          }`}
        >
          {/* כרטיס 1: סימולטור מותאם לסוג היצירה */}
          <div className="bg-[#101b22] border-2 border-cyan-400 rounded-3xl p-4 sm:p-5 shadow-[0_0_22px_rgba(34,211,238,0.14)]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <h3 className="text-sm sm:text-base font-black text-cyan-300 flex items-center gap-2">
                  {renderTrackIcon(activeTrack.id, 'w-4 h-4 shrink-0')}
                  <span>{activeTrack.simulatorTitle}</span>
                </h3>
                <GuideInfoButton
                  sectionId="generator-simulator"
                  onOpenGuide={onOpenGuide}
                  variant="neon"
                  label="הסבר על התצוגה המקדימה המותאמת"
                />
              </div>

              <div
                role="tablist"
                aria-label={`לשוניות תצוגה מקדימה עבור ${activeTrack.title}`}
                className="flex bg-[#0b1116] p-1 rounded-xl border border-slate-800 text-[11px] font-extrabold"
              >
                {(
                  [
                    { id: 'menu', label: activeTrack.simulatorTabs.menu },
                    { id: 'tutorial', label: activeTrack.simulatorTabs.tutorial },
                    { id: 'pause', label: activeTrack.simulatorTabs.pause },
                  ] as Array<{ id: GameSimulatorTab; label: string }>
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={wizard.simulatorTab === tab.id}
                    onClick={() => updateField('simulatorTab', tab.id)}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                      wizard.simulatorTab === tab.id
                        ? 'bg-cyan-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border-2 border-slate-700 bg-[#0b1116] p-4 min-h-[215px] flex flex-col justify-between relative overflow-hidden">
              {activeTrack.id === 'game' ? (
                <>
                  {wizard.simulatorTab === 'menu' && (
                    <>
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-cyan-300 font-bold">
                          {wizard.dimension} · {wizard.cameraView}
                        </span>
                        <span>{wizard.artStyle}</span>
                      </div>
                      <div className="text-center my-3 space-y-2">
                        <div className="text-xl sm:text-2xl font-black text-lime-300">
                          {simGameTitle}
                        </div>
                        <div className="flex justify-center gap-1.5 text-[11px] font-bold text-slate-300">
                          <span>קל</span>
                          <span aria-hidden="true">·</span>
                          <span>בינוני</span>
                          <span aria-hidden="true">·</span>
                          <span>קשה</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="py-2 rounded-xl bg-lime-400 text-slate-950 text-center font-black text-xs inline-flex items-center justify-center gap-1">
                          <Play className="w-3 h-3 fill-slate-950" aria-hidden="true" />
                          <span>התחל משחק</span>
                        </div>
                        <div className="py-2 rounded-xl bg-slate-800 text-white text-center font-bold text-xs inline-flex items-center justify-center gap-1">
                          <BookOpen className="w-3 h-3" aria-hidden="true" />
                          <span>איך משחקים?</span>
                        </div>
                      </div>
                    </>
                  )}

                  {wizard.simulatorTab === 'tutorial' && (
                    <>
                      <div className="text-xs font-black text-cyan-300 inline-flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>הדרכה למשחק: {simGameTitle}</span>
                      </div>
                      <div className="my-2 p-3 rounded-xl bg-[#101b22] border border-slate-800 text-xs text-slate-200 leading-relaxed">
                        <p>
                          {wizard.tutorialText.trim() ||
                            `שולטים בדמות בעזרת ${wizard.controls || 'מקשי החצים'} כדי לנצח!`}
                        </p>
                        <div className="mt-2 pt-2 border-t border-slate-800 text-[11px] text-amber-300 font-bold">
                          מקשים: {wizard.controls || 'מקשי החצים'}
                        </div>
                      </div>
                      <div className="py-2 rounded-xl bg-cyan-400 text-slate-950 text-center font-black text-xs">
                        הבנתי, בואו נשחק!
                      </div>
                    </>
                  )}

                  {wizard.simulatorTab === 'pause' && (
                    <>
                      <div className="flex items-center justify-between text-xs font-black">
                        <span className="text-lime-300 tabular-nums">ניקוד: 120</span>
                        <span className="text-pink-400" aria-label="3 לבבות חיים">
                          ♥♥♥
                        </span>
                      </div>
                      <div className="my-2 p-3 rounded-2xl bg-[#101b22]/95 border-2 border-amber-400 text-center space-y-2">
                        <div className="text-sm font-black text-amber-300 inline-flex items-center justify-center gap-1.5">
                          <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>המשחק מושהה</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5 text-[11px] font-black">
                          <div className="py-1.5 rounded-lg bg-lime-400 text-slate-950">המשך</div>
                          <div className="py-1.5 rounded-lg bg-cyan-400 text-slate-950">התחל מחדש</div>
                          <div className="py-1.5 rounded-lg bg-slate-800 text-white">תפריט</div>
                        </div>
                      </div>
                      <div className="text-[10px] text-center text-slate-400">
                        לחיצה על Esc או P עוצרת וממשיכה את המשחק
                      </div>
                    </>
                  )}
                </>
              ) : activeTrack.id === 'presentation' ? (
                <>
                  {wizard.simulatorTab === 'menu' && (
                    <>
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="text-cyan-300 font-bold">
                          {wizard.presentationFocus === 'hobby' ? 'מצגת תחביב אישי' : 'מצגת נושא חקר'}
                        </span>
                        <span>{wizard.artStyle}</span>
                      </div>
                      <div className="text-center my-3 space-y-2">
                        <div className="text-xl font-black text-cyan-300">{simGameTitle}</div>
                        <p className="text-xs text-slate-300 line-clamp-2">
                          {wizard.gameSummary.trim() || 'מצגת אינטראקטיבית עם שקופיות לחיצות ושאלת סיכום'}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs font-black">
                        <div className="py-2 rounded-xl bg-cyan-400 text-slate-950 text-center">
                          התחל מצגת ←
                        </div>
                        <div className="py-2 rounded-xl bg-slate-800 text-slate-200 text-center">
                          תוכן הפרקים
                        </div>
                      </div>
                    </>
                  )}
                  {wizard.simulatorTab === 'tutorial' && (
                    <>
                      <div className="flex items-center justify-between text-[11px] text-cyan-300 font-bold">
                        <span>שקופית 2 מתוך 5</span>
                        <span>{wizard.dimension}</span>
                      </div>
                      <div className="my-2 p-3 rounded-xl bg-[#101b22] border border-slate-800 space-y-2 text-xs">
                        <div className="font-black text-lime-300">
                          שאלת מפתח: {wizard.conflictObstacle.trim() || 'מה גילינו בנושא?'}
                        </div>
                        <p className="text-slate-200 leading-relaxed line-clamp-3">
                          {wizard.mediumLevel.trim() || wizard.easyLevel}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-black">
                        <span className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300">הקודם</span>
                        <span className="px-3 py-1.5 rounded-lg bg-lime-400 text-slate-950">השקופית הבאה</span>
                      </div>
                    </>
                  )}
                  {wizard.simulatorTab === 'pause' && (
                    <>
                      <div className="text-xs font-black text-amber-300">שאלת בדיקה לקהל בסיום</div>
                      <div className="my-2 p-3 rounded-xl bg-[#101b22] border border-amber-400/50 text-xs text-slate-200 space-y-2">
                        <p>{wizard.winCondition.trim() || 'בדקו מה למדתם מהמצגת!'}</p>
                        <div className="grid grid-cols-2 gap-1.5 text-[11px] font-bold">
                          <div className="py-1.5 px-2 rounded-lg bg-emerald-400/20 text-emerald-200 text-center">תשובה א׳</div>
                          <div className="py-1.5 px-2 rounded-lg bg-slate-800 text-slate-300 text-center">תשובה ב׳</div>
                        </div>
                      </div>
                      <div className="text-[10px] text-center text-slate-400">
                        ניווט: {wizard.controls}
                      </div>
                    </>
                  )}
                </>
              ) : activeTrack.id === 'story' ? (
                <>
                  {wizard.simulatorTab === 'menu' && (
                    <>
                      <div className="flex items-center justify-between text-[11px] text-pink-300 font-bold">
                        <span>סיפור אינטראקטיבי</span>
                        <span>{wizard.artStyle}</span>
                      </div>
                      <div className="text-center my-3 space-y-2">
                        <div className="text-xl font-black text-pink-300">{simGameTitle}</div>
                        <p className="text-xs text-slate-300 line-clamp-2">
                          {wizard.tutorialText.trim() || wizard.gameSummary.trim() || 'ספר שבו כל בחירה משנה את המשך העלילה'}
                        </p>
                      </div>
                      <div className="py-2 rounded-xl bg-pink-400 text-slate-950 text-center font-black text-xs">
                        פתח את הספר והתחל לקרוא
                      </div>
                    </>
                  )}
                  {wizard.simulatorTab === 'tutorial' && (
                    <>
                      <div className="text-xs font-black text-pink-300">צומת עלילה · פרק 2</div>
                      <div className="my-2 p-3 rounded-xl bg-[#101b22] border border-slate-800 text-xs text-slate-200">
                        <p className="line-clamp-3">
                          {wizard.conflictObstacle.trim() || 'מולכם נפתחות שתי דלתות מסתוריות. לאן תפנו עכשיו?'}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px] font-black">
                        <div className="py-2 px-2 rounded-xl bg-lime-400 text-slate-950 text-center">בחירה א׳</div>
                        <div className="py-2 px-2 rounded-xl bg-cyan-400 text-slate-950 text-center">בחירה ב׳</div>
                      </div>
                    </>
                  )}
                  {wizard.simulatorTab === 'pause' && (
                    <>
                      <div className="text-xs font-black text-cyan-300">מפת מסלולים וסופים</div>
                      <div className="my-2 p-3 rounded-xl bg-[#101b22] border border-slate-800 space-y-1.5 text-[11px] text-slate-200">
                        <div>1. {wizard.easyLevel}</div>
                        <div>2. {wizard.mediumLevel}</div>
                        <div>3. {wizard.hardLevel}</div>
                      </div>
                      <div className="text-[10px] text-center text-slate-400">
                        כפתור &quot;חזור צעד&quot; זמין בכל צומת
                      </div>
                    </>
                  )}
                </>
              ) : activeTrack.id === 'quiz' ? (
                <>
                  {wizard.simulatorTab === 'menu' && (
                    <>
                      <div className="flex items-center justify-between text-[11px] text-amber-300 font-bold">
                        <span>חידון טריוויה</span>
                        <span>3 רמות</span>
                      </div>
                      <div className="text-center my-3 space-y-2">
                        <div className="text-xl font-black text-amber-300">{simGameTitle}</div>
                        <p className="text-xs text-slate-300 line-clamp-2">
                          {wizard.tutorialText.trim() || wizard.gameSummary.trim() || 'שאלות רב-ברירה, גלגל הצלה והסבר קצר אחרי כל תשובה'}
                        </p>
                      </div>
                      <div className="py-2 rounded-xl bg-amber-400 text-slate-950 text-center font-black text-xs">
                        התחל חידון
                      </div>
                    </>
                  )}
                  {wizard.simulatorTab === 'tutorial' && (
                    <>
                      <div className="flex items-center justify-between text-[11px] font-black">
                        <span className="text-amber-300">שאלה 3 מתוך 10</span>
                        <span className="text-cyan-300">50-50 זמין</span>
                      </div>
                      <div className="my-2 p-2.5 rounded-xl bg-[#101b22] border border-slate-800 text-xs text-white font-bold">
                        {wizard.conflictObstacle.trim() || 'מה התשובה הנכונה לשאלת האתגר?'}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 text-[11px] font-black">
                        <div className="py-1.5 rounded-lg bg-lime-400/20 border border-lime-400/50 text-lime-200 text-center">א׳</div>
                        <div className="py-1.5 rounded-lg bg-slate-800 text-slate-200 text-center">ב׳</div>
                        <div className="py-1.5 rounded-lg bg-slate-800 text-slate-200 text-center">ג׳</div>
                        <div className="py-1.5 rounded-lg bg-slate-800 text-slate-200 text-center">ד׳</div>
                      </div>
                    </>
                  )}
                  {wizard.simulatorTab === 'pause' && (
                    <>
                      <div className="text-xs font-black text-lime-300">סיכום מדליה והישג</div>
                      <div className="my-2 p-3 rounded-xl bg-[#101b22] border border-lime-400/40 text-center space-y-1.5">
                        <div className="text-lg font-black text-amber-300">920 נקודות</div>
                        <div className="text-xs text-slate-200">
                          {wizard.winCondition.trim() || 'כל הכבוד! השלמתם את כל שאלות החידון'}
                        </div>
                      </div>
                      <div className="py-1.5 rounded-lg bg-cyan-400 text-slate-950 text-center font-black text-xs">
                        שחקו שוב לשיא חדש
                      </div>
                    </>
                  )}
                </>
              ) : activeTrack.id === 'poster' ? (
                <>
                  {wizard.simulatorTab === 'menu' && (
                    <>
                      <div className="flex items-center justify-between text-[11px] text-emerald-300 font-bold">
                        <span>כרזה ואינפוגרפיקה</span>
                        <span>{wizard.artStyle}</span>
                      </div>
                      <div className="text-center my-3 space-y-2">
                        <div className="text-xl font-black text-emerald-300">{simGameTitle}</div>
                        <p className="text-xs text-slate-300 line-clamp-2">
                          {wizard.gameSummary.trim() || 'לוח חזותי עם נקודות מידע לחיצות'}
                        </p>
                      </div>
                      <div className="py-2 rounded-xl bg-emerald-400 text-slate-950 text-center font-black text-xs">
                        חקור את מוקדי הכרזה
                      </div>
                    </>
                  )}
                  {wizard.simulatorTab === 'tutorial' && (
                    <>
                      <div className="text-xs font-black text-emerald-300">מוקדים לחיצים על התרשים</div>
                      <div className="my-2 p-3 rounded-xl bg-[#101b22] border border-slate-800 space-y-2 text-xs">
                        <div className="flex justify-around font-black text-[11px]">
                          <span className="px-2 py-1 rounded bg-emerald-400 text-slate-950">1</span>
                          <span className="px-2 py-1 rounded bg-cyan-400 text-slate-950">2</span>
                          <span className="px-2 py-1 rounded bg-amber-400 text-slate-950">3</span>
                        </div>
                        <p className="text-slate-200 line-clamp-2">
                          {wizard.characterAndBg.trim() || 'לחיצה על כל מספר פותחת כרטיס הסבר נקי'}
                        </p>
                      </div>
                      <div className="text-[10px] text-center text-slate-400">
                        {wizard.controls}
                      </div>
                    </>
                  )}
                  {wizard.simulatorTab === 'pause' && (
                    <>
                      <div className="text-xs font-black text-cyan-300">נתונים ושכבות חקר</div>
                      <div className="my-2 p-3 rounded-xl bg-[#101b22] border border-slate-800 space-y-1.5 text-[11px] text-slate-200">
                        <div>• {wizard.conflictObstacle.trim() || 'הידעת? עובדת שיא מרתקת'}</div>
                        <div>• {wizard.loseCondition.trim() || 'בדיקת הבנה מסכמת'}</div>
                      </div>
                      <div className="py-1.5 rounded-lg bg-emerald-400 text-slate-950 text-center font-black text-xs">
                        בדוק את עצמך
                      </div>
                    </>
                  )}
                </>
              ) : activeTrack.id === 'escape-room' ? (
                <>
                  {wizard.simulatorTab === 'menu' && (
                    <>
                      <div className="flex items-center justify-between text-[11px] text-violet-300 font-bold">
                        <span>חדר בריחה דיגיטלי</span>
                        <span>4 מנעולים</span>
                      </div>
                      <div className="text-center my-3 space-y-2">
                        <div className="text-xl font-black text-violet-300">{simGameTitle}</div>
                        <p className="text-xs text-slate-300 line-clamp-2">
                          {wizard.gameSummary.trim() || 'מצאו רמזים חבויים ופתחו את המנעולים בזמן'}
                        </p>
                      </div>
                      <div className="py-2 rounded-xl bg-violet-400 text-slate-950 text-center font-black text-xs">
                        היכנס לחדר והפעל טיימר
                      </div>
                    </>
                  )}
                  {wizard.simulatorTab === 'tutorial' && (
                    <>
                      <div className="flex items-center justify-between text-[11px] font-black">
                        <span className="text-violet-300">מנעול קוד #2</span>
                        <span className="text-amber-300 tabular-nums">08:45</span>
                      </div>
                      <div className="my-2 p-3 rounded-xl bg-[#101b22] border border-violet-400/40 text-xs text-slate-200 space-y-2">
                        <p className="line-clamp-2">
                          {wizard.conflictObstacle.trim() || 'הקישו את קוד 4 הספרות שנמצא על הלוח'}
                        </p>
                        <div className="flex justify-center gap-2 font-mono font-black text-sm text-lime-300" dir="ltr">
                          <span className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700">4</span>
                          <span className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700">2</span>
                          <span className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700">?</span>
                          <span className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700">?</span>
                        </div>
                      </div>
                      <div className="py-1.5 rounded-lg bg-lime-400 text-slate-950 text-center font-black text-xs">
                        פתח מנעול
                      </div>
                    </>
                  )}
                  {wizard.simulatorTab === 'pause' && (
                    <>
                      <div className="text-xs font-black text-amber-300">תיבת רמזים חכמה</div>
                      <div className="my-2 p-3 rounded-xl bg-[#101b22] border border-amber-400/50 text-xs text-slate-200">
                        {wizard.tutorialText.trim() || 'בדקו את השולחן, המגירה והשעון על הקיר.'}
                      </div>
                      <div className="text-[10px] text-center text-slate-400">
                        שליטה: {wizard.controls}
                      </div>
                    </>
                  )}
                </>
              ) : activeTrack.id === 'science' ? (
                <>
                  {wizard.simulatorTab === 'menu' && (
                    <>
                      <div className="flex items-center justify-between text-[11px] text-teal-300 font-bold">
                        <span>מעבדת מדעים</span>
                        <span>{wizard.artStyle}</span>
                      </div>
                      <div className="text-center my-3 space-y-2">
                        <div className="text-xl font-black text-teal-300">{simGameTitle}</div>
                        <p className="text-xs text-slate-300 line-clamp-2">
                          {wizard.gameSummary.trim() || 'תצפית, השערה וניסוי אינטראקטיבי עם מדדים'}
                        </p>
                      </div>
                      <div className="py-2 rounded-xl bg-teal-400 text-slate-950 text-center font-black text-xs">
                        התחל תצפית וניסוי
                      </div>
                    </>
                  )}
                  {wizard.simulatorTab === 'tutorial' && (
                    <>
                      <div className="flex items-center justify-between text-[11px] font-black">
                        <span className="text-teal-300">מעבדה פעילה</span>
                        <span className="text-amber-300">{wizard.dimension}</span>
                      </div>
                      <div className="my-2 p-3 rounded-xl bg-[#101b22] border border-teal-400/40 text-xs text-slate-200 space-y-2">
                        <div className="font-black text-lime-300">
                          {wizard.conflictObstacle.trim() || 'שאלת חקר: מה קורה כשמשנים את המדד?'}
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-300 bg-slate-900 rounded-lg px-2.5 py-1.5">
                          <span>מדד משתנה</span>
                          <span className="font-mono text-teal-300 font-bold">25° / פעיל</span>
                        </div>
                      </div>
                      <div className="text-[10px] text-center text-slate-400">
                        {wizard.controls}
                      </div>
                    </>
                  )}
                  {wizard.simulatorTab === 'pause' && (
                    <>
                      <div className="text-xs font-black text-lime-300">מסקנה מדעית ותובנה</div>
                      <div className="my-2 p-3 rounded-xl bg-[#101b22] border border-slate-800 space-y-1.5 text-[11px] text-slate-200">
                        <div>{wizard.winCondition.trim() || 'מסקנת הניסוי מוכנה לבדיקה!'}</div>
                        <div className="text-teal-300">{wizard.hardLevel}</div>
                      </div>
                      <div className="py-1.5 rounded-lg bg-teal-400 text-slate-950 text-center font-black text-xs">
                        איפוס לניסוי נוסף
                      </div>
                    </>
                  )}
                </>
              ) : activeTrack.id === 'hebrew' ? (
                <>
                  {wizard.simulatorTab === 'menu' && (
                    <>
                      <div className="flex items-center justify-between text-[11px] text-indigo-300 font-bold">
                        <span>פעילות שפה (עברית)</span>
                        <span>{wizard.artStyle}</span>
                      </div>
                      <div className="text-center my-3 space-y-2">
                        <div className="text-xl font-black text-indigo-300">{simGameTitle}</div>
                        <p className="text-xs text-slate-300 line-clamp-2">
                          {wizard.gameSummary.trim() || 'מילים, שורשים, פתגמים ומשפטים בכיף'}
                        </p>
                      </div>
                      <div className="py-2 rounded-xl bg-indigo-400 text-slate-950 text-center font-black text-xs">
                        התחל הרפתקת שפה
                      </div>
                    </>
                  )}
                  {wizard.simulatorTab === 'tutorial' && (
                    <>
                      <div className="flex items-center justify-between text-[11px] font-black">
                        <span className="text-indigo-300">כרטיס תרגול #2</span>
                        <span className="text-amber-300">רמז שורש זמין</span>
                      </div>
                      <div className="my-2 p-3 rounded-xl bg-[#101b22] border border-indigo-400/40 text-xs text-slate-200 space-y-2">
                        <p className="font-bold text-white line-clamp-2">
                          {wizard.conflictObstacle.trim() || 'זהו את המילים השייכות לאותה משפחת שורש:'}
                        </p>
                        <div className="flex justify-center gap-2 text-[11px] font-black">
                          <span className="px-2.5 py-1 rounded-lg bg-indigo-400/20 border border-indigo-400/50 text-indigo-200">כתיבה</span>
                          <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200">מכתב</span>
                          <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-200">סיפור</span>
                        </div>
                      </div>
                      <div className="text-[10px] text-center text-slate-400">
                        {wizard.controls}
                      </div>
                    </>
                  )}
                  {wizard.simulatorTab === 'pause' && (
                    <>
                      <div className="text-xs font-black text-indigo-300">שלבים במחסן המילים</div>
                      <div className="my-2 p-3 rounded-xl bg-[#101b22] border border-slate-800 space-y-1.5 text-[11px] text-slate-200">
                        <div>1. {wizard.easyLevel}</div>
                        <div>2. {wizard.mediumLevel}</div>
                        <div>3. {wizard.hardLevel}</div>
                      </div>
                      <div className="py-1.5 rounded-lg bg-indigo-400 text-slate-950 text-center font-black text-xs">
                        כתבו משפט משלכם
                      </div>
                    </>
                  )}
                </>
              ) : activeTrack.id === 'english' ? (
                <>
                  {wizard.simulatorTab === 'menu' && (
                    <>
                      <div className="flex items-center justify-between text-[11px] text-blue-300 font-bold">
                        <span>English Studio</span>
                        <span>RTL + LTR</span>
                      </div>
                      <div className="text-center my-3 space-y-2">
                        <div className="text-xl font-black text-blue-300">{simGameTitle}</div>
                        <p className="text-xs text-slate-300 line-clamp-2">
                          {wizard.gameSummary.trim() || 'Practice English words and short sentences with Hebrew hints'}
                        </p>
                      </div>
                      <div className="py-2 rounded-xl bg-blue-400 text-slate-950 text-center font-black text-xs">
                        Start English Game
                      </div>
                    </>
                  )}
                  {wizard.simulatorTab === 'tutorial' && (
                    <>
                      <div className="flex items-center justify-between text-[11px] font-black">
                        <span className="text-blue-300">Word Challenge</span>
                        <span className="text-amber-300">Hint בעברית</span>
                      </div>
                      <div className="my-2 p-3 rounded-xl bg-[#101b22] border border-blue-400/40 text-xs text-slate-200 space-y-2">
                        <div dir="ltr" className="text-left font-bold text-white">
                          Choose the matching word:
                        </div>
                        <div dir="ltr" className="grid grid-cols-2 gap-1.5 text-[11px] font-black">
                          <div className="py-1.5 rounded-lg bg-blue-400/20 border border-blue-400/50 text-blue-200 text-center">Apple</div>
                          <div className="py-1.5 rounded-lg bg-slate-800 text-slate-200 text-center">Water</div>
                        </div>
                      </div>
                      <div className="text-[10px] text-center text-slate-400">
                        {wizard.controls}
                      </div>
                    </>
                  )}
                  {wizard.simulatorTab === 'pause' && (
                    <>
                      <div className="text-xs font-black text-blue-300">רמות ומילון עזר בעברית</div>
                      <div className="my-2 p-3 rounded-xl bg-[#101b22] border border-slate-800 space-y-1.5 text-[11px] text-slate-200">
                        <div>{wizard.easyLevel}</div>
                        <div>{wizard.mediumLevel}</div>
                        <div>{wizard.hardLevel}</div>
                      </div>
                      <div className="py-1.5 rounded-lg bg-blue-400 text-slate-950 text-center font-black text-xs">
                        Hint / הצג פירוש בעברית
                      </div>
                    </>
                  )}
                </>
              ) : activeTrack.id === 'mafteach-halev' ? (
                <>
                  {wizard.simulatorTab === 'menu' && (
                    <>
                      <div className="flex items-center justify-between text-[11px] text-rose-300 font-bold">
                        <span>שיעור מפתח הלב</span>
                        <span>ערכים ואמפתיה</span>
                      </div>
                      <div className="text-center my-3 space-y-2">
                        <div className="text-xl font-black text-rose-300">{simGameTitle}</div>
                        <p className="text-xs text-slate-300 line-clamp-2">
                          {wizard.gameSummary.trim() || 'דילמות אמיתיות מהחיים ושיח מכבד מהלב'}
                        </p>
                      </div>
                      <div className="py-2 rounded-xl bg-rose-400 text-slate-950 text-center font-black text-xs">
                        פתיחת מעגל הדילמות
                      </div>
                    </>
                  )}
                  {wizard.simulatorTab === 'tutorial' && (
                    <>
                      <div className="flex items-center justify-between text-[11px] font-black">
                        <span className="text-rose-300">דילמה לשיח</span>
                        <span className="text-amber-300">בועת הלב</span>
                      </div>
                      <div className="my-2 p-3 rounded-xl bg-[#101b22] border border-rose-400/40 text-xs text-slate-200 space-y-2">
                        <p className="line-clamp-2 text-white font-bold">
                          {wizard.conflictObstacle.trim() || 'חבר יושב בצד בהפסקה — מה נבחר לעשות?'}
                        </p>
                        <div className="grid grid-cols-2 gap-1.5 text-[11px] font-black">
                          <div className="py-1.5 px-2 rounded-lg bg-rose-400/20 border border-rose-400/50 text-rose-200 text-center">להזמין בחיוך</div>
                          <div className="py-1.5 px-2 rounded-lg bg-slate-800 text-slate-200 text-center">הצץ בבועת הרגש</div>
                        </div>
                      </div>
                      <div className="text-[10px] text-center text-slate-400">
                        {wizard.controls}
                      </div>
                    </>
                  )}
                  {wizard.simulatorTab === 'pause' && (
                    <>
                      <div className="text-xs font-black text-rose-300">תובנה מרכזית לשיעור</div>
                      <div className="my-2 p-3 rounded-xl bg-[#101b22] border border-slate-800 space-y-1.5 text-[11px] text-slate-200">
                        <div>{wizard.winCondition.trim() || 'כל בחירה מכבדת מוסיפה שייכות בכיתה'}</div>
                        <div className="text-rose-200">{wizard.loseCondition.trim() || 'בכל שלב אפשר לעצור ולשוחח'}</div>
                      </div>
                      <div className="py-1.5 rounded-lg bg-rose-400 text-slate-950 text-center font-black text-xs">
                        נקודה לשיח כיתתי
                      </div>
                    </>
                  )}
                </>
              ) : activeTrack.id === 'math-upper' ? (
                <>
                  {wizard.simulatorTab === 'menu' && (
                    <>
                      <div className="flex items-center justify-between text-[11px] text-orange-300 font-bold">
                        <span>מתמטיקה ד׳–ו׳</span>
                        <span>3 רמות</span>
                      </div>
                      <div className="text-center my-3 space-y-2">
                        <div className="text-xl font-black text-orange-300">{simGameTitle}</div>
                        <p className="text-xs text-slate-300 line-clamp-2">
                          {wizard.gameSummary.trim() || 'שברים, אחוזים, הנדסה ובעיות מילוליות'}
                        </p>
                      </div>
                      <div className="py-2 rounded-xl bg-orange-400 text-slate-950 text-center font-black text-xs">
                        התחל אתגר חשבון
                      </div>
                    </>
                  )}
                  {wizard.simulatorTab === 'tutorial' && (
                    <>
                      <div className="flex items-center justify-between text-[11px] font-black">
                        <span className="text-orange-300">משימה #2 · רמת ה׳</span>
                        <span className="text-cyan-300">דף טיוטה פתוח</span>
                      </div>
                      <div className="my-2 p-3 rounded-xl bg-[#101b22] border border-orange-400/40 text-xs text-slate-200 space-y-2">
                        <p className="font-bold text-white line-clamp-2">
                          {wizard.conflictObstacle.trim() || 'חשבו את חלק השבר המתאים להזמנה:'}
                        </p>
                        <div className="flex justify-center gap-2 font-mono text-xs font-black text-orange-200" dir="ltr">
                          <span className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700">1/2 + 1/4 = ?</span>
                        </div>
                      </div>
                      <div className="text-[10px] text-center text-slate-400">
                        {wizard.controls}
                      </div>
                    </>
                  )}
                  {wizard.simulatorTab === 'pause' && (
                    <>
                      <div className="text-xs font-black text-orange-300">מדרג ד׳–ו׳ והסבר דרך</div>
                      <div className="my-2 p-3 rounded-xl bg-[#101b22] border border-slate-800 space-y-1.5 text-[11px] text-slate-200">
                        <div>{wizard.easyLevel}</div>
                        <div>{wizard.mediumLevel}</div>
                        <div>{wizard.hardLevel}</div>
                      </div>
                      <div className="py-1.5 rounded-lg bg-orange-400 text-slate-950 text-center font-black text-xs">
                        פתח לוח טיוטה ורמז
                      </div>
                    </>
                  )}
                </>
              ) : activeTrack.id === 'financial-edu' ? (
                <>
                  {wizard.simulatorTab === 'menu' && (
                    <>
                      <div className="flex items-center justify-between text-[11px] text-yellow-300 font-bold">
                        <span>חינוך פיננסי · {activeFinancialProfile.label}</span>
                        <span>{wizard.artStyle}</span>
                      </div>
                      <div className="text-center my-3 space-y-2">
                        <div className="text-xl font-black text-yellow-300">{simGameTitle}</div>
                        <p className="text-xs text-slate-300 line-clamp-2">
                          {wizard.gameSummary.trim() || activeFinancialProfile.defaults.gameSummary}
                        </p>
                      </div>
                      <div className="py-2 rounded-xl bg-yellow-400 text-slate-950 text-center font-black text-xs">
                        התחל פעילות · {activeFinancialProfile.label}
                      </div>
                    </>
                  )}
                  {wizard.simulatorTab === 'tutorial' && (
                    <>
                      <div className="flex items-center justify-between text-[11px] font-black">
                        <span className="text-yellow-300">
                          {activeFinancialProfile.simulatorSample.topicBadge}
                        </span>
                        <span className="text-emerald-300 tabular-nums">
                          {activeFinancialProfile.simulatorSample.statLeft}
                        </span>
                      </div>
                      <div className="my-2 p-3 rounded-xl bg-[#101b22] border border-yellow-400/40 text-xs text-slate-200 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-black text-cyan-300">
                          <span>{activeFinancialProfile.simulatorSample.promptTitle}</span>
                          <span className="tabular-nums text-amber-300">
                            {activeFinancialProfile.simulatorSample.statRight}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 text-[11px] font-black">
                          <div className="py-1.5 px-2 rounded-lg bg-emerald-400/20 border border-emerald-400/50 text-emerald-200 text-center">
                            {activeFinancialProfile.simulatorSample.optionA}
                          </div>
                          <div className="py-1.5 px-2 rounded-lg bg-slate-800 text-slate-200 text-center">
                            {activeFinancialProfile.simulatorSample.optionB}
                          </div>
                        </div>
                      </div>
                      <div className="text-[10px] text-center text-slate-400">
                        {wizard.controls}
                      </div>
                    </>
                  )}
                  {wizard.simulatorTab === 'pause' && (
                    <>
                      <div className="text-xs font-black text-yellow-300">
                        תחנות {activeFinancialProfile.label} ותוצר מסכם
                      </div>
                      <div className="my-2 p-3 rounded-xl bg-[#101b22] border border-slate-800 space-y-1.5 text-[11px] text-slate-200">
                        <div className="line-clamp-1">1. {wizard.easyLevel}</div>
                        <div className="line-clamp-1">2. {wizard.mediumLevel}</div>
                        <div className="line-clamp-1">3. {wizard.hardLevel}</div>
                      </div>
                      <div className="py-1.5 rounded-lg bg-yellow-400 text-slate-950 text-center font-black text-xs">
                        {activeFinancialProfile.simulatorSample.insightLine}
                      </div>
                    </>
                  )}
                </>
              ) : (
                <>
                  {wizard.simulatorTab === 'menu' && (
                    <>
                      <div className="flex items-center justify-between text-[11px] text-sky-300 font-bold">
                        <span>מיני-מוזיאון / יומן מסע</span>
                        <span>3 אולמות</span>
                      </div>
                      <div className="text-center my-3 space-y-2">
                        <div className="text-xl font-black text-sky-300">{simGameTitle}</div>
                        <p className="text-xs text-slate-300 line-clamp-2">
                          {wizard.gameSummary.trim() || 'גלריה וירטואלית עם מוצגים לחיצים וציר זמן'}
                        </p>
                      </div>
                      <div className="py-2 rounded-xl bg-sky-400 text-slate-950 text-center font-black text-xs">
                        התחל סיור בתערוכה
                      </div>
                    </>
                  )}
                  {wizard.simulatorTab === 'tutorial' && (
                    <>
                      <div className="text-xs font-black text-sky-300">לוחית אוצרות · מוצג 2</div>
                      <div className="my-2 p-3 rounded-xl bg-[#101b22] border border-sky-400/40 text-xs text-slate-200 space-y-1.5">
                        <div className="font-black text-lime-300">
                          {wizard.conflictObstacle.trim() || 'הסיפור שמאחורי המוצג'}
                        </div>
                        <p className="line-clamp-2 text-slate-300">
                          {wizard.characterAndBg.trim() || 'מסגרת תצוגה מוארת עם כרטיס מידע מפורט'}
                        </p>
                      </div>
                      <div className="text-[10px] text-center text-slate-400">
                        {wizard.controls}
                      </div>
                    </>
                  )}
                  {wizard.simulatorTab === 'pause' && (
                    <>
                      <div className="text-xs font-black text-sky-300">מסלול האולמות וציר הזמן</div>
                      <div className="my-2 p-3 rounded-xl bg-[#101b22] border border-slate-800 space-y-1.5 text-[11px] text-slate-200">
                        <div>אולם 1: {wizard.easyLevel}</div>
                        <div>אולם 2: {wizard.mediumLevel}</div>
                        <div>אולם 3: {wizard.hardLevel}</div>
                      </div>
                      <div className="py-1.5 rounded-lg bg-sky-400 text-slate-950 text-center font-black text-xs">
                        פינת משאל מבקרים
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          </div>

          {/* כרטיס 2: הפרומפט המוכן + כפתור הגדלת חלון עריכה + כפתורי פעולה נקיים */}
          <div className="bg-[#101b22] border-2 border-lime-400 rounded-3xl p-4 sm:p-5 shadow-[0_0_22px_rgba(163,230,53,0.14)]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm sm:text-base font-black text-lime-300">
                    הפרומפט המוכן (עריכה ידנית)
                  </h3>
                  <GuideInfoButton
                    sectionId="generator-prompt-editor"
                    onOpenGuide={onOpenGuide}
                    variant="neon"
                    label="הסבר על עריכת הפרומפט הידנית"
                  />
                </div>
                <div className="text-[11px] text-slate-400">
                  {isManualEdited ? (
                    <span className="text-amber-300 font-bold">
                      מצב עריכה ידנית פעיל
                    </span>
                  ) : (
                    <span>מסונכרן אוטומטית עם 7 השלבים</span>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsExpandedEditorOpen(true)}
                className="min-h-9 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-xs shadow transition-all cursor-pointer shrink-0"
              >
                <Maximize2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>הגדל חלון עריכה</span>
              </button>
            </div>

            {activeLoadedPrompt && (
              <div className="mb-2.5 px-3 py-2 rounded-xl bg-cyan-400/10 border border-cyan-400/40 text-xs text-cyan-200 flex items-center justify-between gap-2">
                <span className="truncate">
                  עורך כעת: <strong>{activeLoadedPrompt.promptName}</strong>
                </span>
                <button
                  type="button"
                  disabled={isSavingAction}
                  onClick={() => void handleOverwriteFromGenerator(activeLoadedPrompt)}
                  className="px-2.5 py-1 rounded-lg bg-cyan-400 text-slate-950 font-black hover:bg-cyan-300 cursor-pointer shrink-0 text-[11px]"
                >
                  שמור עדכון בפרומפט
                </button>
              </div>
            )}

            <label htmlFor="final-prompt-output" className="sr-only">
              תוכן הפרומפט (אפשר לערוך ידנית)
            </label>
            <textarea
              id="final-prompt-output"
              ref={promptTextareaRef}
              rows={11}
              value={effectivePromptText}
              onChange={(e) => handleManualPromptChange(e.target.value)}
              className="w-full p-3.5 rounded-2xl bg-[#0b1116] border border-slate-700 focus:border-cyan-400 text-slate-100 text-xs sm:text-sm leading-relaxed focus:outline-none resize-y"
            />

            {/* תפריט מאוחד "שמור פרומט" + פעולות בניית התוצר */}
            <div className="mt-4 space-y-2.5">
              {renderUnifiedSaveMenu('panel')}

              <button
                type="button"
                onClick={() => setIsExportModalOpen(true)}
                className="w-full min-h-10 py-2 px-3 rounded-xl bg-[#0b1116] hover:bg-slate-800 text-cyan-300 border border-slate-700 hover:border-cyan-400 font-bold text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <MoreHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>טעינה ל-7 השלבים, כלי היצירה והגשת האתר</span>
              </button>
            </div>
          </div>
        </aside>
        </div>
      )}

      {/* ===================================================================== */}
      {/* חלון התחברות בחזית מעל חלון הדפדפן וכל החלונות הפתוחים (z-[100])      */}
      {/* ===================================================================== */}
      {isAuthDialogOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="google-signin-topmost-title"
          className="fixed inset-0 z-[100] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="bg-[#101b22] border-2 border-cyan-400 rounded-3xl max-w-md w-full p-6 shadow-[0_0_50px_rgba(34,211,238,0.35)] space-y-4 text-center">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-cyan-400 text-slate-950 border-2 border-white shadow-[4px_4px_0px_#ec4899] flex items-center justify-center">
              {isSigningIn ? (
                <RefreshCw className="w-8 h-8 animate-spin" aria-hidden="true" />
              ) : authDialogError ? (
                <AlertTriangle className="w-8 h-8 text-rose-700" aria-hidden="true" />
              ) : (
                <LogIn className="w-8 h-8" aria-hidden="true" />
              )}
            </div>

            <div className="space-y-1.5">
              <h3
                id="google-signin-topmost-title"
                className="text-xl font-black text-white"
              >
                {isSigningIn
                  ? 'חלון ההתחברות של Google נפתח בחזית'
                  : authDialogError
                    ? 'השלמת ההתחברות לחשבון Google'
                    : 'התחברות לחשבון Google הארגוני'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {authDialogError
                  ? authDialogError
                  : 'אם חלון Google מוסתר מאחורי חלון הדפדפן או נדחה, לחצו על הכפתור למטה כדי להעלות אותו בחזית מעל חלון הדפדפן.'}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => void handleTriggerGoogleSignIn()}
                className="w-full min-h-12 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-lime-400 hover:bg-lime-300 text-slate-950 font-black text-sm border-2 border-slate-950 shadow-[3px_3px_0px_#06b6d4] cursor-pointer"
              >
                <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {isSigningIn
                    ? 'העלה חלון התחברות לחזית / פתח מחדש'
                    : 'פתח חלון התחברות Google בחזית'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsAuthDialogOpen(false);
                  setAuthDialogError(null);
                }}
                className="w-full min-h-10 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
              >
                סגירת חלון זה
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* חלון עריכת פרומפט ידני מוגדל ומרווח                                   */}
      {/* ===================================================================== */}
      {isExpandedEditorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="expanded-prompt-editor-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsExpandedEditorOpen(false);
          }}
          className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
        >
          <div className="bg-[#101b22] border-2 border-lime-400 rounded-3xl max-w-5xl w-full h-[88vh] p-5 sm:p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3
                    id="expanded-prompt-editor-title"
                    className="text-lg sm:text-2xl font-black text-lime-300 flex items-center gap-2"
                  >
                    <Pencil className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>עורך פרומפט ידני מוגדל</span>
                  </h3>
                  <GuideInfoButton
                    sectionId="generator-prompt-editor"
                    onOpenGuide={onOpenGuide}
                    variant="neon"
                    label="הסבר על עורך הפרומפט המוגדל"
                  />
                </div>
                <p className="text-xs sm:text-sm text-slate-300 mt-0.5 tabular-nums">
                  {isManualEdited ? 'מצב עריכה ידנית פעיל' : 'מסונכרן חי מהאשף'} ·{' '}
                  {promptLineCount} שורות · {effectivePromptText.length} תווים
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isManualEdited && (
                  <button
                    type="button"
                    onClick={handleResetToWizardAuto}
                    className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-bold cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>סנכרן חזרה מהאשף</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    loadTextIntoSevenSteps(effectivePromptText, wizard.gameName)
                  }
                  className="min-h-9 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>טען טקסט זה ל-7 השלבים</span>
                </button>

                <button
                  type="button"
                  aria-label="סגירת העורך המוגדל"
                  onClick={() => setIsExpandedEditorOpen(false)}
                  className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 inline-flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <label htmlFor="expanded-manual-prompt-textarea" className="sr-only">
              עריכת טקסט הפרומפט בחלון מוגדל
            </label>
            <textarea
              id="expanded-manual-prompt-textarea"
              ref={expandedTextareaRef}
              value={effectivePromptText}
              onChange={(e) => handleManualPromptChange(e.target.value)}
              className="flex-1 w-full p-4 sm:p-5 rounded-2xl bg-[#0b1116] border-2 border-slate-700 focus:border-cyan-400 text-slate-100 text-sm sm:text-base leading-relaxed focus:outline-none resize-none"
            />

            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex-1 min-w-[260px]">
                  {renderUnifiedSaveMenu('expanded')}
                </div>

                <button
                  type="button"
                  onClick={() => setIsExpandedEditorOpen(false)}
                  className="min-h-11 px-5 py-2.5 rounded-2xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-xs sm:text-sm cursor-pointer shrink-0"
                >
                  סיום וחזרה למחולל
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* חלון אפשרויות אשף (דוגמה ואיפוס — נפתח רק כשמבקשים כדי לא להעמיס)     */}
      {/* ===================================================================== */}
      {isWizardToolsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wizard-tools-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsWizardToolsOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-[#101b22] border-2 border-cyan-400 rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <h3 id="wizard-tools-title" className="text-lg font-black text-cyan-300">
                אפשרויות אשף 7 השלבים
              </h3>
              <button
                type="button"
                aria-label="סגירת אפשרויות אשף"
                onClick={() => setIsWizardToolsOpen(false)}
                className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleFillDemoExample}
                className="w-full p-3.5 rounded-2xl bg-lime-400/15 hover:bg-lime-400/25 border border-lime-400/60 text-right flex items-center gap-3 cursor-pointer"
              >
                <Sparkles className="w-5 h-5 text-lime-300 shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-sm font-black text-lime-300">{activeTrack.demoLabel}</div>
                  <div className="text-xs text-slate-300">
                    ממלא אוטומטית את כל 7 השלבים בדוגמה מוכנה ללמידה
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsWizardToolsOpen(false);
                  setShowPreMenu(true);
                }}
                className="w-full p-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-right flex items-center gap-3 cursor-pointer"
              >
                <Layers className="w-5 h-5 text-pink-300 shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-sm font-black text-white">החלף סוג יצירה במחולל קסם</div>
                  <div className="text-xs text-slate-400">
                    מעבר בין כל 13 סוגי היצירה (כולל מדעים, שפה, אנגלית, מפתח הלב, מתמטיקה וחינוך פיננסי)
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={handleResetWizard}
                className="w-full p-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-right flex items-center gap-3 cursor-pointer"
              >
                <RotateCcw className="w-5 h-5 text-amber-300 shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-sm font-black text-white">התחל מחדש (נקה שדות)</div>
                  <div className="text-xs text-slate-400">
                    מאפס את כל 7 השלבים ואת העריכה הידנית
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsWizardToolsOpen(false);
                  onOpenCatalog();
                }}
                className="w-full p-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-right flex items-center gap-3 cursor-pointer"
              >
                <Gamepad2 className="w-5 h-5 text-cyan-300 shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-sm font-black text-white">מעבר לדף האתרים והמשחקים</div>
                  <div className="text-xs text-slate-400">
                    צפייה בתוצרים ובאתרים שיצרו תלמידי בית הספר
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* חלון פעולות וייצוא (נפתח מהכפתור המשני בתיבת הפרומפט)                  */}
      {/* ===================================================================== */}
      {isExportModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="export-actions-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsExportModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-[#101b22] border-2 border-lime-400 rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <h3 id="export-actions-modal-title" className="text-lg font-black text-lime-300">
                פעולות, ייצוא ובניית התוצר
              </h3>
              <button
                type="button"
                aria-label="סגירת חלון פעולות"
                onClick={() => setIsExportModalOpen(false)}
                className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() =>
                  loadTextIntoSevenSteps(effectivePromptText, wizard.gameName, {
                    explicitType: wizard.creationType,
                  })
                }
                className="w-full min-h-11 px-4 py-2.5 rounded-2xl bg-[#0b1116] hover:bg-slate-800 text-amber-300 border border-amber-400/60 font-black text-sm flex items-center justify-between cursor-pointer"
              >
                <span>פענוח וטעינת הפרומפט לתוך 7 השלבים</span>
                <Wand2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>

              {isManualEdited && (
                <button
                  type="button"
                  onClick={() => {
                    handleResetToWizardAuto();
                    setIsExportModalOpen(false);
                  }}
                  className="w-full min-h-11 px-4 py-2.5 rounded-2xl bg-[#0b1116] hover:bg-slate-800 text-slate-200 border border-slate-700 font-bold text-sm flex items-center justify-between cursor-pointer"
                >
                  <span>ביטול עריכה ידנית וסנכרון מהאשף</span>
                  <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              )}

              <a
                href={GAME_GENERATOR_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-11 px-4 py-2.5 rounded-2xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-sm flex items-center justify-between"
              >
                <span>פתיחת כלי היצירה של בית הספר</span>
                <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>

              <button
                type="button"
                onClick={() => {
                  setIsExportModalOpen(false);
                  onOpenSubmit();
                }}
                className="w-full min-h-11 px-4 py-2.5 rounded-2xl bg-lime-400 hover:bg-lime-300 text-slate-950 font-black text-sm flex items-center justify-between cursor-pointer"
              >
                <span>{activeTrack.fields.finishSubmitBtn}</span>
                <PlusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* חלון סיום שלב 7 (נפתח בלחיצה על "סיימתי!" עם כל הצעדים הבאים)         */}
      {/* ===================================================================== */}
      {isCompletionModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="completion-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsCompletionModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-[#101b22] border-2 border-lime-400 rounded-3xl max-w-2xl w-full p-5 sm:p-6 shadow-[0_0_40px_rgba(163,230,53,0.3)] space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h3
                  id="completion-modal-title"
                  className="text-xl sm:text-2xl font-black text-lime-300 flex items-center gap-2"
                >
                  <Sparkles className="w-6 h-6 shrink-0" aria-hidden="true" />
                  <span>כל הכבוד! הפרומפט שלכם מוכן</span>
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                  בחרו איך תרצו להמשיך עם {activeTrack.nounDefinite} &quot;{simGameTitle}&quot;:
                </p>
              </div>
              <button
                type="button"
                aria-label="סגירת חלון סיום"
                onClick={() => setIsCompletionModalOpen(false)}
                className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <pre className="p-3.5 rounded-2xl bg-[#0b1116] border border-slate-700 text-xs text-slate-200 whitespace-pre-wrap leading-relaxed max-h-56 overflow-y-auto">
              {effectivePromptText}
            </pre>

            <div className="space-y-2.5">
              {renderUnifiedSaveMenu('completion')}

              <button
                type="button"
                onClick={() => {
                  setIsCompletionModalOpen(false);
                  setIsExpandedEditorOpen(true);
                }}
                className="w-full min-h-10 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-400/50 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Maximize2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>פתח עורך ידני מוגדל</span>
              </button>
            </div>

            <p className="text-[11px] sm:text-xs text-slate-300 bg-slate-900/80 border border-slate-800 rounded-xl px-3 py-2 leading-relaxed">
              💡 העתיקו את הפרומפט והדביקו אותו בכלי היצירה של בית הספר, או שמרו בספרייה כדי שהמורה יפיק ויאשר את התוצר בפורטל.
            </p>

            <a
              href={GAME_GENERATOR_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-11 px-4 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-sm flex items-center justify-center gap-2"
            >
              <span>פתח את כלי היצירה של בית הספר</span>
              <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* מודאל הספרייה שלי: שמירה, טעינה ל-7 השלבים, עריכה, מחיקה, סטטוס וקישור */}
      {/* ===================================================================== */}
      {isLibraryOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="prompt-library-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsLibraryOpen(false);
              setPendingDeleteId(null);
              setEditingCardId(null);
            }
          }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
        >
          <div className="bg-[#101b22] border-2 border-lime-400 rounded-3xl max-w-4xl w-full p-5 sm:p-6 shadow-2xl max-h-[92vh] flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-cyan-400 text-slate-950 flex items-center justify-center shrink-0">
                  <FolderOpen className="w-7 h-7" aria-hidden="true" />
                </div>
                <div>
                  <h3
                    id="prompt-library-title"
                    className="text-lg sm:text-xl font-black text-lime-300"
                  >
                    ספריית הפרומטים והאתרים שלי — סטטוס וקישורים
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {isCloudUser
                      ? `מחובר לענן (${userEmail}) — כאן מופיעים כל הפרומפטים שלך והאתרים שהופקו והוגשו עם סטטוס וקישור ישיר.`
                      : 'מצב אורח מקומי (נשמר בדפדפן). התחברו עם Google לשמירה בענן וצפייה באתרים שהופקו עבורכם.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="סגירת הספרייה"
                onClick={() => {
                  setIsLibraryOpen(false);
                  setPendingDeleteId(null);
                  setEditingCardId(null);
                }}
                className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 inline-flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {isCloudUser && user && !user.emailVerified && (
              <div
                role="alert"
                className="rounded-2xl bg-amber-400/15 border border-amber-400 p-3 flex items-center gap-2 text-xs text-amber-100 font-bold"
              >
                <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                <span>
                  כתובת המייל בחשבון זה אינה מסומנת כמאומתת (emailVerified), ולכן שמירה בענן עשויה להיות חסומה.
                </span>
              </div>
            )}

            {!isCloudUser && isFirebaseConfigured && (
              <div className="rounded-2xl bg-amber-400/15 border border-amber-400/60 p-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-100">
                <span>
                  ההתחברות היא לזיהוי התלמיד בלבד — כדי שהפרומפט יישמר בספריית בית הספר תחת שמכם ויופיע גם למורה.
                </span>
                <button
                  type="button"
                  disabled={isSigningIn}
                  onClick={() => void handleTriggerGoogleSignIn()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black cursor-pointer shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isSigningIn ? 'מתחבר...' : 'התחבר לזיהוי עם Google'}</span>
                </button>
              </div>
            )}

            {isCloudUser && localPrompts.length > 0 && (
              <div className="rounded-2xl bg-cyan-400/10 border border-cyan-400/50 p-3 flex flex-wrap items-center justify-between gap-2 text-xs text-cyan-200">
                <span>
                  נמצאו <strong>{localPrompts.length}</strong> פרומפטים מקומיים מהמכשיר שטרם הועברו לענן.
                </span>
                <button
                  type="button"
                  disabled={isSavingAction}
                  onClick={() => void handleMigrateLocalToCloud()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black cursor-pointer shrink-0"
                >
                  <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>העבר פרומפטים לענן</span>
                </button>
              </div>
            )}

            {libraryAlert && (
              <div
                role={libraryAlert.type === 'error' ? 'alert' : 'status'}
                className={`p-3 rounded-2xl border text-xs font-bold flex items-center justify-between gap-2 ${
                  libraryAlert.type === 'error'
                    ? 'bg-rose-950/80 border-rose-500 text-rose-100'
                    : 'bg-emerald-950/80 border-emerald-500 text-emerald-100'
                }`}
              >
                <div className="flex items-center gap-2">
                  {libraryAlert.type === 'error' ? (
                    <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
                  )}
                  <span>{libraryAlert.text}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setLibraryAlert(null)}
                  className="p-1 hover:bg-white/10 rounded cursor-pointer"
                  aria-label="סגירת התראה"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* לשוניות פעולה עליונות: שמירת הפרומפט מהמחולל או טעינת פרומפט לספרייה / ל-7 השלבים */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setLibraryActionTab('save-current')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                  libraryActionTab === 'save-current'
                    ? 'bg-lime-400 text-slate-950 border-lime-400'
                    : 'bg-[#0b1116] text-slate-300 border-slate-700 hover:border-slate-500'
                }`}
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                <span>שמירת הפרומפט הנוכחי מהמחולל</span>
              </button>
              <button
                type="button"
                onClick={() => setLibraryActionTab('import-prompt')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                  libraryActionTab === 'import-prompt'
                    ? 'bg-pink-500 text-white border-pink-500'
                    : 'bg-[#0b1116] text-slate-300 border-slate-700 hover:border-slate-500'
                }`}
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>טעינת פרומפט לספרייה / ל-7 השלבים</span>
              </button>
            </div>

            {libraryActionTab === 'save-current' ? (
              <form
                onSubmit={handleSaveCurrentPrompt}
                className="bg-[#0b1116] border-2 border-lime-400/50 rounded-2xl p-4 space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <div className="sm:col-span-5">
                    <label
                      htmlFor="library-prompt-name"
                      className="block text-[11px] font-black text-slate-300 mb-1"
                    >
                      שם הפרומפט
                    </label>
                    <input
                      id="library-prompt-name"
                      type="text"
                      value={libraryPromptName}
                      onChange={(e) => setLibraryPromptName(e.target.value)}
                      placeholder="הזן שם לפרומפט..."
                      className="w-full p-2.5 rounded-xl bg-[#101b22] border border-slate-700 focus:border-lime-400 text-white text-xs font-bold outline-none"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label
                      htmlFor="library-creator-first-name"
                      className="block text-[11px] font-black text-slate-300 mb-1"
                    >
                      שם התלמיד/ה (לשמירה בספרייה תחת שמכם) *
                    </label>
                    <input
                      id="library-creator-first-name"
                      type="text"
                      required
                      value={creatorFirstName}
                      onChange={(e) => setCreatorFirstName(e.target.value)}
                      placeholder="למשל: נועם"
                      className="w-full p-2.5 rounded-xl bg-[#101b22] border border-slate-700 focus:border-lime-400 text-white text-xs font-bold outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="library-creator-class"
                      className="block text-[11px] font-black text-slate-300 mb-1"
                    >
                      כיתה
                    </label>
                    <input
                      id="library-creator-class"
                      type="text"
                      value={creatorClassName}
                      onChange={(e) => setCreatorClassName(e.target.value)}
                      placeholder="ה׳2"
                      className="w-full p-2.5 rounded-xl bg-[#101b22] border border-slate-700 focus:border-lime-400 text-white text-xs font-bold outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <span className="block text-[11px] font-black text-slate-300 mb-1">
                      סטטוס
                    </span>
                    <select
                      aria-label="סטטוס הפרומפט"
                      value={saveProductionStatus}
                      onChange={(e) =>
                        setSaveProductionStatus(e.target.value as PromptProductionStatus)
                      }
                      className="w-full p-2.5 rounded-xl bg-[#101b22] border border-slate-700 text-white text-xs font-bold outline-none cursor-pointer"
                    >
                      <option value="ממתין">ממתין</option>
                      <option value="הופק">הופק</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <div className="sm:col-span-8">
                    <label
                      htmlFor="library-save-site-url"
                      className="block text-[11px] font-black text-slate-300 mb-1"
                    >
                      קישור לאתר שנוצר (אופציונלי — אפשר להוסיף גם מאוחר יותר)
                    </label>
                    <input
                      id="library-save-site-url"
                      type="url"
                      dir="ltr"
                      value={saveSiteUrl}
                      onChange={(e) => setSaveSiteUrl(e.target.value)}
                      placeholder="https://sites.google.com/..."
                      className="w-full p-2.5 rounded-xl bg-[#101b22] border border-slate-700 focus:border-cyan-400 text-white text-xs font-mono outline-none"
                    />
                  </div>
                  <div className="sm:col-span-4 flex justify-end">
                    <button
                      type="submit"
                      disabled={isSavingAction}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-lime-400 hover:bg-lime-300 text-slate-950 font-black text-xs shadow-[0_0_14px_rgba(163,230,53,0.3)] transition-all active:scale-95 cursor-pointer disabled:opacity-60"
                    >
                      <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{isSavingAction ? 'שומר...' : 'שמור כפרומפט חדש'}</span>
                    </button>
                  </div>
                </div>
              </form>
            ) : (
              <form
                onSubmit={handleSubmitImportPrompt}
                className="bg-[#0b1116] border-2 border-pink-500/60 rounded-2xl p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black text-pink-300">
                    טעינת פרומפט מוכן (.txt או הדבקה) לספרייה או ישר לתוך 7 השלבים
                  </span>
                  <input
                    ref={importFileInputRef}
                    type="file"
                    accept=".txt,text/plain"
                    onChange={handleImportTxtFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => importFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-pink-500/20 hover:bg-pink-500/30 text-pink-200 border border-pink-400/60 text-xs font-black cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>בחירת קובץ .txt מהמחשב</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <div className="sm:col-span-5">
                    <label
                      htmlFor="import-prompt-name"
                      className="block text-[11px] font-black text-slate-300 mb-1"
                    >
                      שם הפרומפט *
                    </label>
                    <input
                      id="import-prompt-name"
                      type="text"
                      required
                      value={importPromptName}
                      onChange={(e) => setImportPromptName(e.target.value)}
                      placeholder="שם המשחק או הפרומפט"
                      className="w-full p-2.5 rounded-xl bg-[#101b22] border border-slate-700 focus:border-pink-400 text-white text-xs font-bold outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="import-class-name"
                      className="block text-[11px] font-black text-slate-300 mb-1"
                    >
                      כיתה
                    </label>
                    <input
                      id="import-class-name"
                      type="text"
                      value={importClassName}
                      onChange={(e) => setImportClassName(e.target.value)}
                      placeholder="ה׳2"
                      className="w-full p-2.5 rounded-xl bg-[#101b22] border border-slate-700 text-white text-xs font-bold outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="import-status"
                      className="block text-[11px] font-black text-slate-300 mb-1"
                    >
                      סטטוס
                    </label>
                    <select
                      id="import-status"
                      value={importStatus}
                      onChange={(e) =>
                        setImportStatus(e.target.value as PromptProductionStatus)
                      }
                      className="w-full p-2.5 rounded-xl bg-[#101b22] border border-slate-700 text-white text-xs font-bold outline-none cursor-pointer"
                    >
                      <option value="ממתין">ממתין</option>
                      <option value="הופק">הופק</option>
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <label
                      htmlFor="import-site-url"
                      className="block text-[11px] font-black text-slate-300 mb-1"
                    >
                      קישור לאתר שנוצר
                    </label>
                    <input
                      id="import-site-url"
                      type="url"
                      dir="ltr"
                      value={importSiteUrl}
                      onChange={(e) => setImportSiteUrl(e.target.value)}
                      placeholder="https://sites.google.com/..."
                      className="w-full p-2.5 rounded-xl bg-[#101b22] border border-slate-700 text-white text-xs font-mono outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="import-prompt-text"
                    className="block text-[11px] font-black text-slate-300 mb-1"
                  >
                    תוכן הפרומפט *
                  </label>
                  <textarea
                    id="import-prompt-text"
                    rows={4}
                    required
                    value={importPromptText}
                    onChange={(e) => setImportPromptText(e.target.value)}
                    placeholder="הדביקו כאן טקסט של פרומפט או העלו קובץ .txt למעלה..."
                    className="w-full p-2.5 rounded-xl bg-[#101b22] border border-slate-700 focus:border-pink-400 text-white text-xs leading-relaxed outline-none"
                  />
                </div>

                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    disabled={!importPromptText.trim()}
                    onClick={() =>
                      loadTextIntoSevenSteps(importPromptText, importPromptName)
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-xs transition-all cursor-pointer disabled:opacity-40"
                  >
                    <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>טען מיד לחלונות 7 השלבים</span>
                  </button>

                  <button
                    type="submit"
                    disabled={isSavingAction}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-pink-500 hover:bg-pink-400 text-white font-black text-xs transition-all cursor-pointer disabled:opacity-60"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isSavingAction ? 'טוען...' : 'טען ושמור בספרייה'}</span>
                  </button>
                </div>
              </form>
            )}

            {/* האתרים שהופקו והוגשו לתלמיד המחובר כולל סטטוס וקישור */}
            {isCloudUser && (
              <div className="rounded-2xl bg-[#0b1116] border border-emerald-400/40 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-emerald-300">
                    <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>האתרים שהופקו והוגשו עבורי ({producedSites.length})</span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    כולל סטטוס אישור בפורטל וקישור ישיר לכל אתר
                  </span>
                </div>

                {producedSites.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    עדיין לא הופקו או הוגשו אתרים לחשבון זה. לאחר שהמורה יפיק את הפרומפט (או שתגישו אתר בפורטל), תראו כאן את הסטטוס והקישור.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto pe-1">
                    {producedSites.map((entry) => {
                      const statusMeta = getStudentSiteStatusMeta(entry.status);
                      return (
                        <div
                          key={entry.key}
                          className="p-2.5 rounded-xl bg-[#101b22] border border-slate-800 flex flex-col justify-between gap-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-black text-xs text-white truncate">
                              {entry.title}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-black shrink-0 ${statusMeta.badgeClass}`}
                            >
                              {statusMeta.label}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {entry.portalSite && onOpenSiteInPortal && (
                              <button
                                type="button"
                                onClick={() => {
                                  setIsLibraryOpen(false);
                                  onOpenSiteInPortal(entry.portalSite!);
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-lime-400 hover:bg-lime-300 text-slate-950 font-black text-[11px] cursor-pointer"
                              >
                                <span>צפה בפורטל</span>
                              </button>
                            )}
                            {entry.siteUrl && (
                              <a
                                href={entry.siteUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-400/15 hover:bg-cyan-400/25 text-cyan-300 border border-cyan-400/50 font-black text-[11px]"
                              >
                                <span>פתח אתר</span>
                                <ExternalLink className="w-3 h-3" aria-hidden="true" />
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* כותרת וחיפוש בספרייה */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-black text-cyan-300">
                  הפרומפטים השמורים שלי
                </h4>
                <span className="text-xs font-black text-slate-300 tabular-nums">
                  ({filteredMyPrompts.length} / {myPrompts.length})
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search
                    className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    aria-label="חיפוש בספרייה שלי"
                    value={librarySearch}
                    onChange={(e) => setLibrarySearch(e.target.value)}
                    placeholder="חיפוש לפי שם או קישור..."
                    className="ps-8 pe-3 py-1.5 rounded-xl bg-[#0b1116] border border-slate-700 text-xs text-white outline-none focus:border-cyan-400"
                  />
                </div>
                <div className="flex bg-[#0b1116] p-0.5 rounded-xl border border-slate-700 text-[11px] font-bold">
                  {(['הכל', 'ממתין', 'הופק'] as const).map((statusTab) => (
                    <button
                      key={statusTab}
                      type="button"
                      onClick={() => setLibraryStatusFilter(statusTab)}
                      className={`px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                        libraryStatusFilter === statusTab
                          ? 'bg-cyan-400 text-slate-950 font-black'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {statusTab}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="overflow-y-auto space-y-3 flex-1 min-h-[180px] pe-1">
              {isCloudLoading && myPrompts.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-400">
                  טוען את הפרומפטים שלך מ-Firestore...
                </div>
              ) : filteredMyPrompts.length === 0 ? (
                <div className="text-center py-8 rounded-2xl bg-[#0b1116] border border-slate-800 text-slate-400 text-xs sm:text-sm">
                  {myPrompts.length === 0
                    ? 'עדיין לא נשמרו פרומפטים בספרייה. שמרו את הפרומפט הנוכחי או טענו קובץ למעלה!'
                    : 'לא נמצאו פרומפטים התואמים לחיפוש או לסטטוס שנבחר.'}
                </div>
              ) : (
                filteredMyPrompts.map((item) => {
                  const title = item.promptName || item.gameName || 'ללא שם';
                  const isConfirmingDelete = pendingDeleteId === item.id;
                  const isEditingThis = editingCardId === item.id;
                  const isMoreOpen = expandedMoreActionsId === item.id;
                  const siteDraft = siteUrlDrafts[item.id] ?? item.createdSiteUrl;
                  const isSiteDraftDirty =
                    siteUrlDrafts[item.id] !== undefined &&
                    siteUrlDrafts[item.id].trim() !== item.createdSiteUrl;
                  const promptMatch = resolvePromptSiteMatch(
                    item,
                    isCloudUser ? userOwnedSites : [],
                    approvedSites
                  );
                  const promptSiteStatusMeta = promptMatch.siteStatus
                    ? getStudentSiteStatusMeta(promptMatch.siteStatus)
                    : null;

                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-2xl bg-[#0b1116] border border-slate-800 hover:border-cyan-400/40 transition-all space-y-3"
                    >
                      {isEditingThis ? (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                            <div className="sm:col-span-5">
                              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                                שם הפרומפט
                              </label>
                              <input
                                type="text"
                                value={editCardName}
                                onChange={(e) => setEditCardName(e.target.value)}
                                className="w-full p-2 rounded-xl bg-[#101b22] border border-slate-700 text-xs font-bold text-white"
                              />
                            </div>
                            <div className="sm:col-span-3">
                              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                                כיתה
                              </label>
                              <input
                                type="text"
                                value={editCardClass}
                                onChange={(e) => setEditCardClass(e.target.value)}
                                className="w-full p-2 rounded-xl bg-[#101b22] border border-slate-700 text-xs font-bold text-white"
                              />
                            </div>
                            <div className="sm:col-span-4">
                              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                                סטטוס הפקה
                              </label>
                              <select
                                value={editCardStatus}
                                onChange={(e) =>
                                  setEditCardStatus(e.target.value as PromptProductionStatus)
                                }
                                className="w-full p-2 rounded-xl bg-[#101b22] border border-slate-700 text-xs font-bold text-white"
                              >
                                <option value="ממתין">ממתין</option>
                                <option value="הופק">הופק</option>
                              </select>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-400 mb-1">
                              קישור לאתר שנוצר
                            </label>
                            <input
                              type="url"
                              dir="ltr"
                              value={editCardSiteUrl}
                              onChange={(e) => setEditCardSiteUrl(e.target.value)}
                              placeholder="https://sites.google.com/..."
                              className="w-full p-2 rounded-xl bg-[#101b22] border border-slate-700 text-xs font-mono text-white"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-400 mb-1">
                              טקסט הפרומפט (עריכה ידנית)
                            </label>
                            <textarea
                              rows={6}
                              value={editCardText}
                              onChange={(e) => setEditCardText(e.target.value)}
                              className="w-full p-2.5 rounded-xl bg-[#101b22] border border-slate-700 text-xs text-slate-100 leading-relaxed"
                            />
                          </div>

                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingCardId(null)}
                              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                            >
                              ביטול
                            </button>
                            <button
                              type="button"
                              disabled={isSavingAction}
                              onClick={() => void handleSaveInlineEdit(item)}
                              className="px-4 py-1.5 rounded-xl bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-black cursor-pointer"
                            >
                              שמור שינויים
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-black text-sm sm:text-base text-lime-300">
                                  {title}
                                </span>
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-black ${
                                    item.productionStatus === 'הופק' || Boolean(promptMatch.siteUrl)
                                      ? 'bg-emerald-400 text-slate-950'
                                      : 'bg-amber-400 text-slate-950'
                                  }`}
                                >
                                  {item.productionStatus === 'הופק' || Boolean(promptMatch.siteUrl) ? (
                                    <>
                                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                                      <span>הופק</span>
                                    </>
                                  ) : (
                                    <>
                                      <Clock className="w-3 h-3" aria-hidden="true" />
                                      <span>ממתין</span>
                                    </>
                                  )}
                                </span>
                                {promptSiteStatusMeta && (
                                  <span
                                    className={`px-2 py-0.5 rounded-md text-[11px] font-black ${promptSiteStatusMeta.badgeClass}`}
                                  >
                                    {promptSiteStatusMeta.label}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-x-2">
                                <span className="text-cyan-300 font-bold">
                                  סוג:{' '}
                                  {
                                    getCreationTrackConfig(
                                      item.creationType || item.wizardState?.creationType
                                    ).shortLabel
                                  }
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>יוצר/ת: {item.creatorFirstName}</span>
                                <span aria-hidden="true">·</span>
                                <span>כיתה {item.className}</span>
                                <span aria-hidden="true">·</span>
                                <span>{formatHebrewDate(item.updatedAt || item.createdAt)}</span>
                                <span aria-hidden="true">·</span>
                                <span className="inline-flex items-center gap-1 text-slate-300 font-bold">
                                  {item.storageScope === 'cloud' ? (
                                    <>
                                      <Cloud className="w-3 h-3 text-emerald-400" aria-hidden="true" />
                                      <span>בענן</span>
                                    </>
                                  ) : (
                                    <>
                                      <HardDrive className="w-3 h-3 text-amber-300" aria-hidden="true" />
                                      <span>במכשיר</span>
                                    </>
                                  )}
                                </span>
                              </div>
                            </div>

                            {/* סימון סטטוס הפקה: ממתין / הופק */}
                            <div
                              role="group"
                              aria-label={`סטטוס הפקה עבור ${title}`}
                              className="inline-flex bg-[#101b22] p-1 rounded-xl border border-slate-700 text-[11px] font-black shrink-0"
                            >
                              <button
                                type="button"
                                disabled={isSavingAction}
                                onClick={() => void handleTogglePromptStatus(item, 'ממתין')}
                                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                                  item.productionStatus === 'ממתין'
                                    ? 'bg-amber-400 text-slate-950'
                                    : 'text-slate-400 hover:text-white'
                                }`}
                              >
                                ממתין
                              </button>
                              <button
                                type="button"
                                disabled={isSavingAction}
                                onClick={() => void handleTogglePromptStatus(item, 'הופק')}
                                className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                                  item.productionStatus === 'הופק'
                                    ? 'bg-emerald-400 text-slate-950'
                                    : 'text-slate-400 hover:text-white'
                                }`}
                              >
                                הופק
                              </button>
                            </div>
                          </div>

                          {/* שדה להוספת / עריכת קישור לאתר שנוצר */}
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2 bg-[#101b22] border border-slate-800 rounded-xl p-2.5">
                            <div className="flex items-center gap-1.5 text-[11px] font-bold text-cyan-300 shrink-0">
                              <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>קישור לאתר שנוצר:</span>
                            </div>
                            <input
                              type="url"
                              dir="ltr"
                              aria-label={`קישור לאתר שנוצר עבור ${title}`}
                              value={siteDraft}
                              onChange={(e) =>
                                setSiteUrlDrafts((prev) => ({
                                  ...prev,
                                  [item.id]: e.target.value,
                                }))
                              }
                              placeholder="הדביקו כאן קישור https://sites.google.com/..."
                              className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#0b1116] border border-slate-700 focus:border-cyan-400 text-xs font-mono text-white outline-none"
                            />
                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={isSavingAction}
                                onClick={() => void handleSaveCardSiteUrl(item)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer transition-colors ${
                                  isSiteDraftDirty
                                    ? 'bg-lime-400 text-slate-950 hover:bg-lime-300'
                                    : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                                }`}
                              >
                                שמור קישור
                              </button>
                              {promptMatch.portalSite && onOpenSiteInPortal && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsLibraryOpen(false);
                                    onOpenSiteInPortal(promptMatch.portalSite!);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-black cursor-pointer"
                                >
                                  <span>צפה באתר בפורטל</span>
                                </button>
                              )}
                              {(item.createdSiteUrl || promptMatch.siteUrl) && (
                                <a
                                  href={item.createdSiteUrl || promptMatch.siteUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-400/15 hover:bg-cyan-400/25 text-cyan-300 border border-cyan-400/50 text-xs font-black"
                                >
                                  <span>פתח אתר</span>
                                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                </a>
                              )}
                            </div>
                          </div>

                          {/* שורת פעולות נקייה ללא עומס: 2 פעולות עיקריות + תפריט עוד פעולות */}
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleLoadPromptToGenerator(item)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-xs cursor-pointer"
                              >
                                <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>טען ל-7 השלבים</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleStartInlineEdit(item)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-slate-600 font-bold text-xs cursor-pointer"
                              >
                                <Pencil className="w-3 h-3" aria-hidden="true" />
                                <span>עריכה</span>
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                setExpandedMoreActionsId(isMoreOpen ? null : item.id)
                              }
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 text-xs font-bold cursor-pointer"
                            >
                              <span>פעולות נוספות</span>
                              {isMoreOpen ? (
                                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                            </button>
                          </div>

                          {isMoreOpen && (
                            <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isSavingAction}
                                  onClick={() => void handleOverwriteFromGenerator(item)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 border border-amber-400/50 font-black text-xs cursor-pointer"
                                >
                                  <RefreshCw className="w-3 h-3" aria-hidden="true" />
                                  <span>עדכן מהמחולל</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleCopyPrompt(item.promptText)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs cursor-pointer"
                                >
                                  <Copy className="w-3 h-3" aria-hidden="true" />
                                  <span>העתק</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadTxt(item.promptText, title)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-lime-300 border border-lime-400/40 font-black text-xs cursor-pointer"
                                >
                                  <Download className="w-3 h-3" aria-hidden="true" />
                                  <span>הורד TXT</span>
                                </button>
                              </div>

                              {isConfirmingDelete ? (
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={isSavingAction}
                                    onClick={() => void handleConfirmDeletePrompt(item)}
                                    className="px-2.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs cursor-pointer"
                                  >
                                    אישור מחיקה
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setPendingDeleteId(null)}
                                    className="px-2 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs cursor-pointer"
                                  >
                                    ביטול
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setPendingDeleteId(item.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-pink-500/15 hover:bg-pink-500/25 text-pink-400 border border-pink-500/60 font-black text-xs cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" aria-hidden="true" />
                                  <span>מחק פרומפט</span>
                                </button>
                              )}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* מודאל כל הפרומפטים למנהל / מורשים (גישה מלאה לכל פרומפטים התלמידים)   */}
      {/* ===================================================================== */}
      {isAllPromptsOpen && isAdminOrEditor && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="all-prompts-admin-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsAllPromptsOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
        >
          <div className="bg-[#101b22] border-2 border-amber-400 rounded-3xl max-w-5xl w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h3
                  id="all-prompts-admin-title"
                  className="text-lg sm:text-xl font-black text-amber-300 flex items-center gap-2"
                >
                  <ShieldCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>מאגר כל הפרומפטים של התלמידים (תצוגת מנהל/מורשים)</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  כל הפרומפטים שנשמרו בענן על ידי תלמידי בית הספר, כולל סטטוס הפקה וקישור לאתר שנוצר.
                </p>
              </div>
              <button
                type="button"
                aria-label="סגירת מאגר כל הפרומפטים"
                onClick={() => setIsAllPromptsOpen(false)}
                className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 inline-flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[220px]">
                <Search
                  className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={adminSearch}
                  onChange={(e) => setAdminSearch(e.target.value)}
                  placeholder="חיפוש לפי שם משחק, פרומפט, תלמיד, כיתה או אימייל..."
                  className="w-full ps-9 pe-3 py-2 rounded-xl bg-[#0b1116] border border-slate-700 text-xs text-white outline-none focus:border-amber-400"
                />
              </div>
              <div className="flex bg-[#0b1116] p-1 rounded-xl border border-slate-700 text-xs font-bold">
                {(['הכל', 'ממתין', 'הופק'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setAdminStatusFilter(tab)}
                    className={`px-3 py-1 rounded-lg cursor-pointer ${
                      adminStatusFilter === tab
                        ? 'bg-amber-400 text-slate-950 font-black'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-y-auto space-y-2.5 flex-1 min-h-[200px] pe-1">
              {filteredAdminPrompts.length === 0 ? (
                <div className="text-center py-10 rounded-2xl bg-[#0b1116] border border-slate-800 text-slate-400 text-sm">
                  לא נמצאו פרומפטים תואמים במסד הנתונים.
                </div>
              ) : (
                filteredAdminPrompts.map((item) => {
                  const isExpanded = expandedAdminPromptId === item.id;
                  return (
                    <div
                      key={item.id}
                      className="p-4 rounded-2xl bg-[#0b1116] border border-slate-800 space-y-2.5"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-black text-sm text-lime-300">
                              {item.promptName}
                            </span>
                            <span
                              className={`text-xs font-black ${
                                item.productionStatus === 'הופק'
                                  ? 'text-emerald-300'
                                  : 'text-amber-300'
                              }`}
                            >
                              · {item.productionStatus}
                            </span>
                          </div>
                          <div className="text-xs text-slate-300">
                            <span className="text-cyan-300 font-bold">
                              סוג:{' '}
                              {
                                getCreationTrackConfig(
                                  item.creationType || item.wizardState?.creationType
                                ).shortLabel
                              }
                            </span>
                            {' · '}
                            {item.creatorFirstName} (כיתה {item.className})
                            {item.ownerEmail && (
                              <span className="text-slate-400 font-mono ms-2" dir="ltr">
                                {item.ownerEmail}
                              </span>
                            )}
                            {' · '}
                            {formatHebrewDate(item.updatedAt || item.createdAt)}
                          </div>
                          {item.createdSiteUrl && (
                            <a
                              href={item.createdSiteUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              dir="ltr"
                              className="inline-flex items-center gap-1 text-xs font-mono text-cyan-300 hover:underline"
                            >
                              <span>{item.createdSiteUrl}</span>
                              <ExternalLink className="w-3 h-3" aria-hidden="true" />
                            </a>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedAdminPromptId(isExpanded ? null : item.id)
                            }
                            className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer"
                          >
                            {isExpanded ? 'הסתר תוכן' : 'צפה בפרומפט'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleLoadPromptToGenerator(item)}
                            className="px-2.5 py-1.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-black cursor-pointer"
                          >
                            טען ל-7 השלבים
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleCopyPrompt(item.promptText)}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-lime-300 text-xs font-bold cursor-pointer"
                          >
                            העתק
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadTxt(item.promptText, item.promptName)}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-bold cursor-pointer"
                          >
                            הורד
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <pre className="p-3 rounded-xl bg-[#101b22] border border-slate-700 text-xs text-slate-200 whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto">
                          {item.promptText}
                        </pre>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
