import React, { useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  CloudUpload,
  Copy,
  Database,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  FolderTree,
  Globe,
  ImagePlus,
  KeyRound,
  Layers,
  Loader2,
  LogOut,
  MessageSquare,
  Pencil,
  Play,
  Plus,
  PlusCircle,
  RefreshCw,
  Search,
  Settings2,
  Shield,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Upload,
  UserPlus,
  Users,
  Wand2,
  X,
  XCircle,
} from 'lucide-react';
import {
  getActiveFirebaseSecretConfig,
  isFirebaseStorageConfigured,
} from '../services/firebaseApp';
import {
  addEditorToFirestore,
  checkEditorAuthorization,
  createGamePromptInFirestore,
  createSiteInFirestore,
  deleteGamePromptInFirestore,
  deleteGeneratedSiteInFirestore,
  deleteSiteInFirestore,
  ensureSuperAdminBootstrapped,
  fetchAllPromptsForAdmin,
  fetchAllSitesForAdmin,
  fetchEditorsForAdmin,
  removeEditorFromFirestore,
  syncGeneratedSiteStatusInFirestore,
  updateGamePromptInFirestore,
  updateSiteInFirestore,
  upsertImportedSitesToFirestore,
} from '../services/firestorePortal';
import { generatePortalSiteFromPrompt } from '../services/adminSiteGenerator';
import {
  formatGoogleAuthError,
  isSuperAdminEmail,
  SUPER_ADMIN_EMAIL,
} from '../services/googleAuth';
import {
  processComputerImageForUpload,
  uploadSiteCoverToStorage,
} from '../services/sitePreviewStorage';
import { getCreationTrackConfig, MAGIC_CREATION_TRACKS } from '../data/magicGeneratorConfig';
import {
  AuthorizedEditor,
  MagicCreationType,
  PromptProductionStatus,
  SavedGamePromptItem,
  SiteTag,
  StudentSiteItem,
  TagFilter,
} from '../types/portal';
import {
  exportSitesToCSV,
  extractPortalGeneratedSiteId,
  inspectGoogleSiteUrl,
  normalizeHttpUrl,
  parseCSV,
  sanitizeStudentDisplayName,
  SITE_TAGS,
} from '../utils/portalUtils';
import {
  buildAutoScreenshotUrl,
  isPubliclyCapturableUrl,
  renderSmartCoverPngBlob,
  triggerCoverPngDownload,
} from '../utils/previewGenerator';
import { GuideSectionId } from '../data/portalGuide';
import { GoogleSignInButton } from './GoogleSignInButton';
import { GuideInfoButton } from './GuideInfoButton';
import { ResolvedPreviewKind, SitePreviewMedia } from './SitePreviewMedia';

interface AdminConsoleModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  isSigningIn: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenGuide?: (sectionId: GuideSectionId) => void;
  initialTab?: 'prompts' | 'sites' | 'editors' | 'deploy';
  onOpenSiteManager?: (
    site: StudentSiteItem | null,
    initialTab?: 'details' | 'feedbacks'
  ) => void;
  onPlayPortalSite?: (generatedSiteId: string, site?: StudentSiteItem) => void;
  adminRefreshNonce?: number;
}

type TreeNodeId =
  | 'prompts:waiting'
  | 'prompts:all'
  | 'sites:pending'
  | 'sites:approved'
  | 'sites:featured'
  | 'sites:missing-image'
  | 'sites:rejected'
  | 'sites:all'
  | 'tools:editors'
  | 'tools:csv-media'
  | 'tools:deploy';

interface PendingConfirm {
  title: string;
  description: string;
  confirmLabel: string;
  isDestructive?: boolean;
  execute: () => Promise<void>;
}

interface AdminPromptFormState {
  creationType: MagicCreationType;
  promptName: string;
  gameName: string;
  creatorFirstName: string;
  className: string;
  productionStatus: PromptProductionStatus;
  createdSiteUrl: string;
  promptText: string;
  isManualEdited: boolean;
}

const EMPTY_ADMIN_PROMPT_FORM: AdminPromptFormState = {
  creationType: 'game',
  promptName: '',
  gameName: '',
  creatorFirstName: '',
  className: '',
  productionStatus: 'ממתין',
  createdSiteUrl: '',
  promptText: '',
  isManualEdited: false,
};

const GEMINI_CANVAS_SUPER_ADMIN_URL = `https://gemini.google.com/canvas?authuser=${encodeURIComponent(
  SUPER_ADMIN_EMAIL
)}`;

interface CanvasPendingSiteDraft {
  sourcePrompt: SavedGamePromptItem;
  title: string;
  creatorFirstName: string;
  className: string;
  tags: SiteTag[];
  description: string;
  siteUrl: string;
  imageUrl: string;
}

function deriveDefaultTagsFromPrompt(
  promptText: string,
  gameTitle: string,
  creationType?: SavedGamePromptItem['creationType']
): SiteTag[] {
  const combined = `${gameTitle} ${promptText}`;
  const detected: SiteTag[] = [];
  if (/מועצת|תלמידים|הנהג|קמפיין/.test(combined)) detected.push('מועצת תלמידים');
  if (/מדעים|ניסוי|מעבד|חומר|כוח/.test(combined)) detected.push('מדעים');
  if (/חקר|חלל|טבע|חיות|סביבה/.test(combined)) detected.push('חקר ומדע');
  if (/שפה|כתיב|שורש|קריאה|תחביר|עברית/.test(combined)) detected.push('שפה');
  if (/אנגלית|english|vocabulary|words/i.test(combined)) detected.push('אנגלית');
  if (/מפתח הלב|רגש|חברות|הקשבה|ערך|ערכים/.test(combined)) detected.push('מפתח הלב');
  if (/מתמטיק|שבר|אחוז|הנדס|חילוק|כפל/.test(combined)) detected.push('מתמטיקה ד׳–ו׳');
  if (/בריחה|מנעול|חידות/.test(combined)) detected.push('חדר בריחה');
  if (/חידון|טריוויה|שאלון/.test(combined)) detected.push('חידון וטריוויה');
  if (/מצגת|שקופי/.test(combined)) detected.push('מצגת נושא');
  if (/מוזיאון|תערוכ|יומן מסע|שורשים|מורשת/.test(combined)) detected.push('מיני-מוזיאון');
  if (/סיפור|עלילה|בחירות|מגזין/.test(combined)) detected.push('סיפור ויצירה');
  if (/מחשב|רשת|קוד|תכנות|דיגיטל|רובוט/.test(combined)) detected.push('מחשבים ורשת');
  if (/כרזה|אינפוגרפ|מידע|אנציקלופד|מדריך|היסטור/.test(combined)) detected.push('כרזה ומידע');
  if (/חברה|המלצ|כיתה|קהילה/.test(combined)) detected.push('חברה וקהילה');

  const preferredTag = getCreationTrackConfig(creationType).defaultSiteTag;
  if (!detected.includes(preferredTag)) {
    detected.unshift(preferredTag);
  }
  return detected.slice(0, 3);
}

function deriveDefaultDescriptionFromPrompt(
  prompt: SavedGamePromptItem,
  overrideText?: string
): string {
  const summaryFromWizard = prompt.wizardState?.gameSummary?.trim();
  if (summaryFromWizard) {
    return summaryFromWizard.slice(0, 350);
  }
  const sourceText = (overrideText ?? prompt.promptText ?? '').trim();
  if (sourceText) {
    const cleanedLine = sourceText
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l.length > 15 && !l.startsWith('1.') && !l.startsWith('#'));
    if (cleanedLine) {
      return cleanedLine.slice(0, 260);
    }
  }
  const track = getCreationTrackConfig(prompt.creationType ?? prompt.wizardState?.creationType);
  return `${track.title} שיצר/ה ${prompt.creatorFirstName} (כיתה ${prompt.className}) מתוך מחולל קסם של חנה סנש.`;
}

function formatPromptDateTime(isoString?: string): string {
  if (!isoString) return 'לא ידוע';
  const ms = Date.parse(isoString);
  if (Number.isNaN(ms)) return 'לא ידוע';
  try {
    return new Intl.DateTimeFormat('he-IL', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return isoString.slice(0, 16).replace('T', ' ');
  }
}

function mapInitialTabToNode(tab?: 'prompts' | 'sites' | 'editors' | 'deploy'): TreeNodeId {
  if (tab === 'sites') return 'sites:pending';
  if (tab === 'editors') return 'tools:editors';
  if (tab === 'deploy') return 'tools:deploy';
  return 'prompts:waiting';
}

export const AdminConsoleModal: React.FC<AdminConsoleModalProps> = ({
  isOpen,
  onClose,
  user,
  isSigningIn,
  onSignIn,
  onSignOut,
  onOpenGuide,
  initialTab,
  onOpenSiteManager,
  onPlayPortalSite,
  adminRefreshNonce = 0,
}) => {
  const csvInputRef = useRef<HTMLInputElement>(null);
  const inspectorImageInputRef = useRef<HTMLInputElement>(null);
  const canvasImageInputRef = useRef<HTMLInputElement>(null);
  const autoGenAbortRef = useRef<AbortController | null>(null);

  const [activeNode, setActiveNode] = useState<TreeNodeId>(() =>
    mapInitialTabToNode(initialTab)
  );
  const [openBranches, setOpenBranches] = useState<{
    stage1: boolean;
    stage2: boolean;
    tools: boolean;
  }>({ stage1: true, stage2: true, tools: true });

  const [adminSites, setAdminSites] = useState<StudentSiteItem[]>([]);
  const [adminPrompts, setAdminPrompts] = useState<SavedGamePromptItem[]>([]);
  const [editors, setEditors] = useState<AuthorizedEditor[]>([]);

  const [selectedPromptId, setSelectedPromptId] = useState<string | null>(null);
  const [selectedSiteId, setSelectedSiteId] = useState<string | null>(null);
  const [selectedPromptIds, setSelectedPromptIds] = useState<string[]>([]);

  const [promptSearch, setPromptSearch] = useState('');
  const [siteSearch, setSiteSearch] = useState('');
  const [tagFilter, setTagFilter] = useState<TagFilter>('הכל');

  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null);
  const [canvasLaunchedPromptId, setCanvasLaunchedPromptId] = useState<string | null>(null);
  const [promptUrlDrafts, setPromptUrlDrafts] = useState<Record<string, string>>({});
  const [autoGenTuningNotes, setAutoGenTuningNotes] = useState<Record<string, string>>({});
  const [autoGenInProgressId, setAutoGenInProgressId] = useState<string | null>(null);
  const [autoGenPhaseLabel, setAutoGenPhaseLabel] = useState<string>('');
  const [serverGenStatus, setServerGenStatus] = useState<
    'checking' | 'ready' | 'missing-key' | 'unavailable'
  >('checking');
  const [lastAutoGenPreview, setLastAutoGenPreview] = useState<{
    promptId: string;
    generatedSiteId: string;
    linkedGameId: string;
    title: string;
    isRegeneration: boolean;
  } | null>(null);

  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [isWorking, setIsWorking] = useState(false);
  const [previewActionSiteId, setPreviewActionSiteId] = useState<string | null>(null);
  const [isGeneratingFormPreview, setIsGeneratingFormPreview] = useState(false);
  const [canvasPreviewKind, setCanvasPreviewKind] =
    useState<ResolvedPreviewKind>('smart-cover');

  const [newEditorEmail, setNewEditorEmail] = useState('');
  const [showSecretJson, setShowSecretJson] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);

  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
    actionLabel?: string;
    onAction?: () => void;
  } | null>(null);

  const [promptModalMode, setPromptModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingAdminPrompt, setEditingAdminPrompt] = useState<SavedGamePromptItem | null>(
    null
  );
  const [adminPromptForm, setAdminPromptForm] =
    useState<AdminPromptFormState>(EMPTY_ADMIN_PROMPT_FORM);
  const [adminPromptModalError, setAdminPromptModalError] = useState<string | null>(null);

  const [pendingCanvasSite, setPendingCanvasSite] =
    useState<CanvasPendingSiteDraft | null>(null);
  const [canvasSiteModalError, setCanvasSiteModalError] = useState<string | null>(null);

  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);

  const userEmail = (user?.email || '').trim().toLowerCase();
  const isSuperAdmin = Boolean(user?.emailVerified && isSuperAdminEmail(userEmail));

  const loadConsoleData = async () => {
    if (!user?.email) {
      setIsAuthorized(false);
      setAdminSites([]);
      setAdminPrompts([]);
      setEditors([]);
      return;
    }

    setIsCheckingAuth(true);
    setIsLoadingData(true);
    try {
      if (isSuperAdmin) {
        await ensureSuperAdminBootstrapped(user.email);
      }

      const allowed = isSuperAdmin || (await checkEditorAuthorization(user.email));
      setIsAuthorized(allowed);

      if (!allowed) {
        setAdminSites([]);
        setAdminPrompts([]);
        setEditors([]);
        return;
      }

      const [sitesList, editorsList, promptsList] = await Promise.all([
        fetchAllSitesForAdmin(),
        isSuperAdmin
          ? fetchEditorsForAdmin()
          : Promise.resolve<AuthorizedEditor[]>([
              {
                email: SUPER_ADMIN_EMAIL,
                role: 'super_admin',
                addedBy: 'system',
                addedAt: '',
              },
              {
                email: userEmail,
                role: 'editor',
                addedBy: SUPER_ADMIN_EMAIL,
                addedAt: '',
              },
            ]),
        fetchAllPromptsForAdmin(),
      ]);

      setAdminSites(sitesList);
      setEditors(editorsList);
      setAdminPrompts(promptsList);
      setSelectedPromptIds((prev) =>
        prev.filter((id) => promptsList.some((p) => p.id === id))
      );
      setPromptUrlDrafts((prev) => {
        const next: Record<string, string> = {};
        for (const p of promptsList) {
          next[p.id] = prev[p.id] !== undefined ? prev[p.id] : p.createdSiteUrl || '';
        }
        return next;
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error && !err.message.startsWith('{')
            ? `לא ניתן לטעון את נתוני הניהול: ${err.message}`
            : 'לא ניתן לטעון את נתוני הניהול. ודאו שחשבון Google שלכם מאומת ומורשה.',
      });
    } finally {
      setIsCheckingAuth(false);
      setIsLoadingData(false);
    }
  };

  useEffect(() => {
    if (isOpen && initialTab) {
      setActiveNode(mapInitialTabToNode(initialTab));
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (isOpen && user) {
      void loadConsoleData();
    }
  }, [isOpen, user?.uid, adminRefreshNonce]);

  useEffect(() => {
    if (!isOpen || !isAuthorized) return;
    let cancelled = false;
    setServerGenStatus('checking');

    void (async () => {
      try {
        const res = await fetch('/api/health', { cache: 'no-store' });
        const contentType = (res.headers.get('content-type') || '').toLowerCase();
        if (!res.ok || !contentType.includes('application/json')) {
          if (!cancelled) setServerGenStatus('unavailable');
          return;
        }
        const data = (await res.json()) as { ok?: boolean; hasGeminiKey?: boolean };
        if (cancelled) return;
        if (data?.ok && data?.hasGeminiKey) {
          setServerGenStatus('ready');
        } else if (data?.ok) {
          setServerGenStatus('missing-key');
        } else {
          setServerGenStatus('unavailable');
        }
      } catch {
        if (!cancelled) setServerGenStatus('unavailable');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen, isAuthorized]);

  useEffect(() => {
    if (!isOpen) {
      autoGenAbortRef.current?.abort();
      autoGenAbortRef.current = null;
      setAutoGenInProgressId(null);
      setAutoGenPhaseLabel('');
      setLastAutoGenPreview(null);
      setShowSecretJson(false);
      setCopiedSecret(false);
      setPromptModalMode(null);
      setEditingAdminPrompt(null);
      setAdminPromptModalError(null);
      setPendingCanvasSite(null);
      setCanvasSiteModalError(null);
      setCanvasLaunchedPromptId(null);
      setSelectedPromptIds([]);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (pendingConfirm) {
          setPendingConfirm(null);
        } else if (pendingCanvasSite) {
          setPendingCanvasSite(null);
          setCanvasSiteModalError(null);
        } else if (promptModalMode) {
          setPromptModalMode(null);
          setEditingAdminPrompt(null);
          setAdminPromptModalError(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, pendingConfirm, pendingCanvasSite, promptModalMode, onClose]);

  const activeFirebaseSecretConfig = useMemo(
    () => (isAuthorized ? getActiveFirebaseSecretConfig() : null),
    [isAuthorized]
  );

  const firebaseSecretJson = useMemo(() => {
    if (!activeFirebaseSecretConfig) return '';
    return JSON.stringify(activeFirebaseSecretConfig, null, 2);
  }, [activeFirebaseSecretConfig]);

  const maskedFirebaseSecretJson = useMemo(() => {
    if (!activeFirebaseSecretConfig) return '';
    const masked: Record<string, string> = {};
    for (const [k, v] of Object.entries(activeFirebaseSecretConfig)) {
      masked[k] =
        typeof v === 'string' && v.length > 6
          ? `${v.slice(0, 4)}••••••••${v.slice(-3)}`
          : '••••••••';
    }
    return JSON.stringify(masked, null, 2);
  }, [activeFirebaseSecretConfig]);

  const siteByUrlMap = useMemo(() => {
    const map = new Map<string, StudentSiteItem>();
    for (const site of adminSites) {
      const normalized = normalizeHttpUrl(site.siteUrl).toLowerCase();
      if (normalized && !map.has(normalized)) {
        map.set(normalized, site);
      }
    }
    return map;
  }, [adminSites]);

  const siteByPromptIdMap = useMemo(() => {
    const map = new Map<string, StudentSiteItem>();
    for (const site of adminSites) {
      if (site.sourcePromptId && !map.has(site.sourcePromptId)) {
        map.set(site.sourcePromptId, site);
      }
    }
    return map;
  }, [adminSites]);

  const findLinkedSiteForPrompt = (
    prompt: SavedGamePromptItem
  ): StudentSiteItem | undefined => {
    const byId = siteByPromptIdMap.get(prompt.id);
    if (byId) return byId;
    const norm = normalizeHttpUrl(prompt.createdSiteUrl || '').toLowerCase();
    return norm ? siteByUrlMap.get(norm) : undefined;
  };

  const siteCounts = useMemo(
    () => ({
      all: adminSites.length,
      pending: adminSites.filter((s) => s.status === 'ממתין').length,
      approved: adminSites.filter((s) => s.status === 'מאושר').length,
      rejected: adminSites.filter((s) => s.status === 'נדחה').length,
      featured: adminSites.filter((s) => s.isFeatured).length,
      missingImage: adminSites.filter((s) => !s.imageUrl.trim()).length,
    }),
    [adminSites]
  );

  const promptCounts = useMemo(() => {
    const waiting = adminPrompts.filter((p) => !findLinkedSiteForPrompt(p)).length;
    return {
      all: adminPrompts.length,
      waiting,
    };
  }, [adminPrompts, siteByUrlMap, siteByPromptIdMap]);

  const isStage1 = activeNode.startsWith('prompts:');
  const isStage2 = activeNode.startsWith('sites:');

  const filteredPrompts = useMemo(() => {
    const q = promptSearch.trim().toLowerCase();
    return adminPrompts.filter((p) => {
      if (activeNode === 'prompts:waiting' && Boolean(findLinkedSiteForPrompt(p))) {
        return false;
      }
      if (!q) return true;
      return (
        p.promptName.toLowerCase().includes(q) ||
        p.gameName.toLowerCase().includes(q) ||
        p.creatorFirstName.toLowerCase().includes(q) ||
        p.className.toLowerCase().includes(q) ||
        (p.createdSiteUrl || '').toLowerCase().includes(q)
      );
    });
  }, [adminPrompts, activeNode, promptSearch, siteByUrlMap, siteByPromptIdMap]);

  const filteredSites = useMemo(() => {
    const q = siteSearch.trim().toLowerCase();
    return adminSites.filter((s) => {
      if (activeNode === 'sites:pending' && s.status !== 'ממתין') return false;
      if (activeNode === 'sites:approved' && s.status !== 'מאושר') return false;
      if (activeNode === 'sites:rejected' && s.status !== 'נדחה') return false;
      if (activeNode === 'sites:featured' && !s.isFeatured) return false;
      if (activeNode === 'sites:missing-image' && s.imageUrl.trim()) return false;
      if (tagFilter !== 'הכל' && !(s.tags || []).includes(tagFilter)) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.creators.join(', ').toLowerCase().includes(q) ||
        s.grade.toLowerCase().includes(q) ||
        s.siteUrl.toLowerCase().includes(q)
      );
    });
  }, [adminSites, activeNode, tagFilter, siteSearch]);

  // בחירה אוטומטית של הפריט הראשון ברשימה כשמחליפים ענף
  useEffect(() => {
    if (!isStage1) return;
    if (
      filteredPrompts.length > 0 &&
      !filteredPrompts.some((p) => p.id === selectedPromptId)
    ) {
      setSelectedPromptId(filteredPrompts[0].id);
    } else if (filteredPrompts.length === 0) {
      setSelectedPromptId(null);
    }
  }, [isStage1, filteredPrompts, selectedPromptId]);

  useEffect(() => {
    if (!isStage2) return;
    if (
      filteredSites.length > 0 &&
      !filteredSites.some((s) => s.id === selectedSiteId)
    ) {
      setSelectedSiteId(filteredSites[0].id);
    } else if (filteredSites.length === 0) {
      setSelectedSiteId(null);
    }
  }, [isStage2, filteredSites, selectedSiteId]);

  const selectedPrompt = useMemo(
    () => filteredPrompts.find((p) => p.id === selectedPromptId) || null,
    [filteredPrompts, selectedPromptId]
  );

  const selectedSite = useMemo(
    () => filteredSites.find((s) => s.id === selectedSiteId) || null,
    [filteredSites, selectedSiteId]
  );

  const selectedPromptIdSet = useMemo(
    () => new Set(selectedPromptIds),
    [selectedPromptIds]
  );

  const allFilteredPromptsSelected = useMemo(
    () =>
      filteredPrompts.length > 0 &&
      filteredPrompts.every((p) => selectedPromptIdSet.has(p.id)),
    [filteredPrompts, selectedPromptIdSet]
  );

  if (!isOpen) return null;

  const handleSignInClick = async () => {
    setStatusMessage(null);
    try {
      await onSignIn();
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: formatGoogleAuthError(err),
      });
    }
  };

  const handleCopyFirebaseSecret = async () => {
    if (!firebaseSecretJson) return;
    try {
      await navigator.clipboard.writeText(firebaseSecretJson);
      setCopiedSecret(true);
      setStatusMessage({
        type: 'success',
        text: 'הגדרות FIREBASE_APPLET_CONFIG הועתקו ללוח. הדביקו אותן ב-GitHub Secrets.',
      });
      window.setTimeout(() => setCopiedSecret(false), 2500);
    } catch {
      setShowSecretJson(true);
      setStatusMessage({
        type: 'error',
        text: 'לא ניתן להעתיק אוטומטית. הציגו את ההגדרה והעתיקו ידנית.',
      });
    }
  };

  // --- פעולות שלב 1 (פרומפטים) ---
  const handleToggleAdminPromptStatus = async (prompt: SavedGamePromptItem) => {
    if (!isAuthorized) return;
    const nextStatus: PromptProductionStatus =
      prompt.productionStatus === 'הופק' ? 'ממתין' : 'הופק';
    setIsWorking(true);
    setStatusMessage(null);
    try {
      await updateGamePromptInFirestore(prompt.id, {
        creationType: prompt.creationType ?? prompt.wizardState?.creationType,
        promptName: prompt.promptName,
        gameName: prompt.gameName,
        creatorFirstName: prompt.creatorFirstName,
        className: prompt.className,
        promptText: prompt.promptText,
        productionStatus: nextStatus,
        createdSiteUrl: prompt.createdSiteUrl,
        isManualEdited: prompt.isManualEdited,
        wizardState: prompt.wizardState,
      });
      await loadConsoleData();
      setStatusMessage({
        type: 'success',
        text: `סטטוס ההפקה של "${prompt.promptName}" עודכן ל-"${nextStatus}".`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error && !err.message.startsWith('{')
            ? err.message
            : 'עדכון הסטטוס נכשל.',
      });
    } finally {
      setIsWorking(false);
    }
  };

  const promotePromptLinkToStage2 = async (
    prompt: SavedGamePromptItem,
    normalizedUrl: string
  ): Promise<{ siteId: string; status: string; mode: 'created' | 'updated' | 'existing' }> => {
    const existingLinked = findLinkedSiteForPrompt(prompt);
    if (existingLinked) {
      if (existingLinked.siteUrl.trim() !== normalizedUrl) {
        await updateSiteInFirestore(existingLinked.id, {
          title: existingLinked.title,
          creators: existingLinked.creators,
          creatorNote: existingLinked.creatorNote,
          grade: existingLinked.grade,
          category: existingLinked.category,
          tags: existingLinked.tags,
          isFeatured: existingLinked.isFeatured,
          description: existingLinked.description,
          siteUrl: normalizedUrl,
          imageUrl: existingLinked.imageUrl.startsWith('http')
            ? existingLinked.imageUrl
            : '',
          status: existingLinked.status,
        });
        return { siteId: existingLinked.id, status: existingLinked.status, mode: 'updated' };
      }
      return { siteId: existingLinked.id, status: existingLinked.status, mode: 'existing' };
    }

    const duplicateSite = adminSites.find(
      (s) => s.siteUrl.trim().toLowerCase() === normalizedUrl.toLowerCase()
    );
    if (duplicateSite) {
      return { siteId: duplicateSite.id, status: duplicateSite.status, mode: 'existing' };
    }

    const creationType = prompt.creationType ?? prompt.wizardState?.creationType;
    const track = getCreationTrackConfig(creationType);
    const cleanTitle = (prompt.gameName || prompt.promptName || 'יצירה חדשה')
      .trim()
      .slice(0, 120);
    const cleanCreator =
      sanitizeStudentDisplayName(prompt.creatorFirstName).slice(0, 35) || 'תלמיד';
    const cleanClass = prompt.className.trim().slice(0, 30) || "ד'";
    const derivedTags = deriveDefaultTagsFromPrompt(
      prompt.promptText,
      cleanTitle,
      creationType
    );
    const derivedDescription = deriveDefaultDescriptionFromPrompt(prompt);

    const createdSiteId = await createSiteInFirestore({
      title: cleanTitle,
      creators: [cleanCreator],
      creatorNote: `נוצר מתוך הפרומפט "${prompt.promptName}" של ${cleanCreator} (כיתה ${cleanClass}) דרך מחולל קסם (${track.shortLabel}).`,
      grade: cleanClass,
      category: derivedTags[0],
      tags: derivedTags,
      isFeatured: false,
      description: derivedDescription,
      siteUrl: normalizedUrl,
      imageUrl: '',
      status: 'ממתין',
      ownerUid: prompt.ownerUid,
      sourcePromptId: prompt.id,
    });

    return { siteId: createdSiteId, status: 'ממתין', mode: 'created' };
  };

  const handleSaveAdminPromptSiteUrl = async (prompt: SavedGamePromptItem) => {
    if (!isAuthorized) return;
    const draftUrl = (promptUrlDrafts[prompt.id] ?? prompt.createdSiteUrl ?? '').trim();

    if (!draftUrl) {
      setIsWorking(true);
      setStatusMessage(null);
      try {
        await updateGamePromptInFirestore(prompt.id, {
          creationType: prompt.creationType ?? prompt.wizardState?.creationType,
          promptName: prompt.promptName,
          gameName: prompt.gameName,
          creatorFirstName: prompt.creatorFirstName,
          className: prompt.className,
          promptText: prompt.promptText,
          productionStatus: prompt.productionStatus,
          createdSiteUrl: '',
          isManualEdited: prompt.isManualEdited,
          wizardState: prompt.wizardState,
        });
        setPromptUrlDrafts((prev) => ({ ...prev, [prompt.id]: '' }));
        await loadConsoleData();
        setStatusMessage({
          type: 'success',
          text: `הקישור הוסר מהפרומפט "${prompt.promptName}".`,
        });
      } catch (err) {
        setStatusMessage({
          type: 'error',
          text:
            err instanceof Error && !err.message.startsWith('{')
              ? err.message
              : 'עדכון הפרומפט נכשל.',
        });
      } finally {
        setIsWorking(false);
      }
      return;
    }

    const linkCheck = inspectGoogleSiteUrl(draftUrl, false);
    if (!linkCheck.isValid) {
      setStatusMessage({
        type: 'error',
        text: linkCheck.errorMessage || 'הקישור לאתר אינו תקין. ודאו שהוא מתחיל ב-https://.',
      });
      return;
    }

    const nextUrl = linkCheck.normalizedUrl;
    setIsWorking(true);
    setStatusMessage(null);
    try {
      await updateGamePromptInFirestore(prompt.id, {
        creationType: prompt.creationType ?? prompt.wizardState?.creationType,
        promptName: prompt.promptName,
        gameName: prompt.gameName,
        creatorFirstName: prompt.creatorFirstName,
        className: prompt.className,
        promptText: prompt.promptText,
        productionStatus: 'הופק',
        createdSiteUrl: nextUrl,
        isManualEdited: prompt.isManualEdited,
        wizardState: prompt.wizardState,
      });

      const promotion = await promotePromptLinkToStage2(prompt, nextUrl);
      setPromptUrlDrafts((prev) => ({ ...prev, [prompt.id]: nextUrl }));
      await loadConsoleData();

      const targetBranch: TreeNodeId =
        promotion.status === 'מאושר'
          ? 'sites:approved'
          : promotion.status === 'נדחה'
            ? 'sites:rejected'
            : 'sites:pending';

      setStatusMessage({
        type: 'success',
        text:
          promotion.mode === 'created'
            ? `הקישור נשמר וכרטיס האתר "${prompt.gameName || prompt.promptName}" הועבר אוטומטית לשלב 2 ("ממתינים לאישור")!`
            : promotion.mode === 'updated'
              ? `הקישור עודכן גם בפרומפט וגם בכרטיסיית האתר בשלב 2 ("${promotion.status}").`
              : `הקישור נשמר ומקושר לכרטיסיית האתר בשלב 2 ("${promotion.status}").`,
        actionLabel: 'עבור לאישור בשלב 2',
        onAction: () => {
          setActiveNode(targetBranch);
          setSelectedSiteId(promotion.siteId);
        },
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error && !err.message.startsWith('{')
            ? err.message
            : 'שמירת הקישור והעברה לשלב 2 נכשלה.',
      });
    } finally {
      setIsWorking(false);
    }
  };

  const handleOpenCreateAdminPrompt = () => {
    setAdminPromptModalError(null);
    setEditingAdminPrompt(null);
    setAdminPromptForm({ ...EMPTY_ADMIN_PROMPT_FORM });
    setPromptModalMode('create');
  };

  const handleOpenEditAdminPrompt = (prompt: SavedGamePromptItem) => {
    setAdminPromptModalError(null);
    setEditingAdminPrompt(prompt);
    setAdminPromptForm({
      creationType: prompt.creationType ?? prompt.wizardState?.creationType ?? 'game',
      promptName: prompt.promptName || '',
      gameName: prompt.gameName || '',
      creatorFirstName: prompt.creatorFirstName || '',
      className: prompt.className || '',
      productionStatus: prompt.productionStatus === 'הופק' ? 'הופק' : 'ממתין',
      createdSiteUrl: promptUrlDrafts[prompt.id] ?? prompt.createdSiteUrl ?? '',
      promptText: prompt.promptText || '',
      isManualEdited: Boolean(prompt.isManualEdited),
    });
    setPromptModalMode('edit');
  };

  const handleSaveAdminPromptEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthorized || !promptModalMode) return;
    if (promptModalMode === 'edit' && !editingAdminPrompt) return;

    const cleanPromptName = adminPromptForm.promptName.trim().slice(0, 140);
    const cleanGameName = (adminPromptForm.gameName.trim() || cleanPromptName).slice(
      0,
      120
    );
    const cleanCreatorFirstName = sanitizeStudentDisplayName(
      adminPromptForm.creatorFirstName
    ).slice(0, 35);
    const cleanClassName = adminPromptForm.className.trim().slice(0, 20);
    const cleanPromptText = adminPromptForm.promptText.trim().slice(0, 12000);
    const rawSiteUrl = adminPromptForm.createdSiteUrl.trim();

    if (!cleanPromptName) {
      setAdminPromptModalError('אנא הזינו שם לפרומפט.');
      return;
    }
    if (!cleanGameName) {
      setAdminPromptModalError('אנא הזינו את שם היצירה / האתר.');
      return;
    }
    if (!cleanCreatorFirstName) {
      setAdminPromptModalError('אנא הזינו שם פרטי תקין ליוצר/ת (ללא שם משפחה וללא @).');
      return;
    }
    if (!cleanClassName) {
      setAdminPromptModalError('אנא הזינו כיתה.');
      return;
    }
    if (!cleanPromptText) {
      setAdminPromptModalError('תוכן הפרומפט אינו יכול להיות ריק.');
      return;
    }

    let normalizedSiteUrl = '';
    if (rawSiteUrl) {
      const normalized = normalizeHttpUrl(rawSiteUrl).slice(0, 500);
      if (!normalized) {
        setAdminPromptModalError(
          'הקישור לאתר שנוצר אינו תקין. ודאו שהוא מתחיל ב-https://.'
        );
        return;
      }
      normalizedSiteUrl = normalized;
    }

    const resolvedStatus: PromptProductionStatus =
      normalizedSiteUrl && adminPromptForm.productionStatus === 'ממתין'
        ? 'הופק'
        : adminPromptForm.productionStatus;

    setIsWorking(true);
    setAdminPromptModalError(null);
    setStatusMessage(null);
    try {
      if (promptModalMode === 'create') {
        if (!user?.uid || !userEmail) {
          throw new Error('נדרשת התחברות עם חשבון Google מאומת כדי ליצור פרומפט.');
        }
        const createdId = await createGamePromptInFirestore(user.uid, userEmail, {
          creationType: adminPromptForm.creationType,
          promptName: cleanPromptName,
          gameName: cleanGameName,
          creatorFirstName: cleanCreatorFirstName,
          className: cleanClassName,
          promptText: cleanPromptText,
          productionStatus: resolvedStatus,
          createdSiteUrl: normalizedSiteUrl,
          isManualEdited: true,
        });

        let createdStage2Id: string | null = null;
        if (normalizedSiteUrl) {
          const syntheticPrompt: SavedGamePromptItem = {
            id: createdId,
            ownerUid: user.uid,
            ownerEmail: userEmail,
            creationType: adminPromptForm.creationType,
            promptName: cleanPromptName,
            gameName: cleanGameName,
            creatorFirstName: cleanCreatorFirstName,
            className: cleanClassName,
            promptText: cleanPromptText,
            productionStatus: 'הופק',
            createdSiteUrl: normalizedSiteUrl,
            isManualEdited: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          const promotion = await promotePromptLinkToStage2(
            syntheticPrompt,
            normalizedSiteUrl
          );
          createdStage2Id = promotion.siteId;
        }

        await loadConsoleData();
        setSelectedPromptId(createdId);
        setPromptModalMode(null);
        setEditingAdminPrompt(null);
        setStatusMessage({
          type: 'success',
          text: createdStage2Id
            ? `הפרומפט "${cleanPromptName}" נשמר והועבר אוטומטית לשלב 2 ("ממתינים לאישור")!`
            : `הפרומפט "${cleanPromptName}" נוסף לשלב 1.`,
          actionLabel: createdStage2Id ? 'עבור לאישור בשלב 2' : undefined,
          onAction: createdStage2Id
            ? () => {
                setActiveNode('sites:pending');
                setSelectedSiteId(createdStage2Id);
              }
            : undefined,
        });
      } else if (editingAdminPrompt) {
        const textChanged = cleanPromptText !== editingAdminPrompt.promptText.trim();
        const nextIsManualEdited = adminPromptForm.isManualEdited || textChanged;
        const nextWizard = editingAdminPrompt.wizardState
          ? {
              ...editingAdminPrompt.wizardState,
              creationType: adminPromptForm.creationType,
            }
          : undefined;
        await updateGamePromptInFirestore(editingAdminPrompt.id, {
          creationType: adminPromptForm.creationType,
          promptName: cleanPromptName,
          gameName: cleanGameName,
          creatorFirstName: cleanCreatorFirstName,
          className: cleanClassName,
          promptText: cleanPromptText,
          productionStatus: resolvedStatus,
          createdSiteUrl: normalizedSiteUrl,
          isManualEdited: nextIsManualEdited,
          wizardState: nextWizard,
        });

        let stage2Promo: { siteId: string; status: string; mode: string } | null = null;
        if (normalizedSiteUrl) {
          stage2Promo = await promotePromptLinkToStage2(
            {
              ...editingAdminPrompt,
              creationType: adminPromptForm.creationType,
              promptName: cleanPromptName,
              gameName: cleanGameName,
              creatorFirstName: cleanCreatorFirstName,
              className: cleanClassName,
              promptText: cleanPromptText,
              productionStatus: 'הופק',
              createdSiteUrl: normalizedSiteUrl,
              wizardState: nextWizard,
            },
            normalizedSiteUrl
          );
        }

        setPromptUrlDrafts((prev) => ({
          ...prev,
          [editingAdminPrompt.id]: normalizedSiteUrl,
        }));
        await loadConsoleData();
        setPromptModalMode(null);
        setEditingAdminPrompt(null);
        setStatusMessage({
          type: 'success',
          text:
            stage2Promo?.mode === 'created'
              ? `הפרומפט "${cleanPromptName}" נשמר וכרטיס האתר הועבר אוטומטית לשלב 2 ("ממתינים לאישור")!`
              : `הפרומפט "${cleanPromptName}" נשמר בהצלחה.`,
          actionLabel: stage2Promo ? 'עבור לאישור בשלב 2' : undefined,
          onAction: stage2Promo
            ? () => {
                setActiveNode(
                  stage2Promo!.status === 'מאושר'
                    ? 'sites:approved'
                    : stage2Promo!.status === 'נדחה'
                      ? 'sites:rejected'
                      : 'sites:pending'
                );
                setSelectedSiteId(stage2Promo!.siteId);
              }
            : undefined,
        });
      }
    } catch (err) {
      setAdminPromptModalError(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'שמירת הפרומפט נכשלה.'
      );
    } finally {
      setIsWorking(false);
    }
  };

  const requestDeleteAdminPrompt = (prompt: SavedGamePromptItem) => {
    if (!isAuthorized) return;
    setPendingConfirm({
      title: `מחיקת הפרומפט "${prompt.promptName}"?`,
      description: `הפרומפט של ${prompt.creatorFirstName} (${prompt.className}) יימחק לצמיתות ממסד הנתונים.`,
      confirmLabel: 'מחיקה לצמיתות',
      isDestructive: true,
      execute: async () => {
        await deleteGamePromptInFirestore(prompt.id);
        setSelectedPromptIds((prev) => prev.filter((id) => id !== prompt.id));
        await loadConsoleData();
        setStatusMessage({
          type: 'success',
          text: `הפרומפט "${prompt.promptName}" נמחק.`,
        });
      },
    });
  };

  const toggleSelectPrompt = (promptId: string) => {
    setSelectedPromptIds((prev) =>
      prev.includes(promptId) ? prev.filter((id) => id !== promptId) : [...prev, promptId]
    );
  };

  const toggleSelectAllFilteredPrompts = () => {
    const filteredIds = filteredPrompts.map((p) => p.id);
    if (filteredIds.length === 0) return;
    setSelectedPromptIds((prev) => {
      const prevSet = new Set(prev);
      const everySelected = filteredIds.every((id) => prevSet.has(id));
      if (everySelected) {
        return prev.filter((id) => !filteredIds.includes(id));
      }
      const next = new Set(prev);
      for (const id of filteredIds) next.add(id);
      return Array.from(next);
    });
  };

  const requestDeleteSelectedPrompts = () => {
    if (!isAuthorized || selectedPromptIds.length === 0) return;
    const idsToDelete = [...selectedPromptIds];
    setPendingConfirm({
      title: `מחיקת ${idsToDelete.length} פרומטים מסומנים?`,
      description: 'הפריטים המסומנים יימחקו לצמיתות ממסד הנתונים.',
      confirmLabel: `מחיקת ${idsToDelete.length} פרומטים`,
      isDestructive: true,
      execute: async () => {
        const results = await Promise.allSettled(
          idsToDelete.map((id) => deleteGamePromptInFirestore(id))
        );
        const failedIds: string[] = [];
        let deletedCount = 0;
        results.forEach((res, idx) => {
          if (res.status === 'fulfilled') deletedCount++;
          else failedIds.push(idsToDelete[idx]);
        });
        setSelectedPromptIds(failedIds);
        await loadConsoleData();
        setStatusMessage({
          type: failedIds.length > 0 ? 'error' : 'success',
          text:
            failedIds.length > 0
              ? `נמחקו ${deletedCount}, ו-${failedIds.length} נכשלו.`
              : `${deletedCount} פרומטים נמחקו בהצלחה.`,
        });
      },
    });
  };

  const handleCopyAdminPrompt = async (prompt: SavedGamePromptItem) => {
    try {
      await navigator.clipboard.writeText(prompt.promptText);
      setCopiedPromptId(prompt.id);
      window.setTimeout(() => setCopiedPromptId(null), 2000);
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'הדפדפן חסם העתקה אוטומטית. סמנו והעתיקו מתוך תיבת הטקסט.',
      });
    }
  };

  const handleDownloadAdminPrompt = (prompt: SavedGamePromptItem) => {
    const safeName =
      prompt.promptName.replace(/[^\u0590-\u05FFa-zA-Z0-9_-]+/g, '_') || 'prompt';
    const blob = new Blob([prompt.promptText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${safeName}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const openPendingCanvasSiteModal = (
    prompt: SavedGamePromptItem,
    overrides?: {
      title?: string;
      creatorFirstName?: string;
      className?: string;
      siteUrl?: string;
      promptText?: string;
    }
  ) => {
    if (!isAuthorized) return;
    const resolvedTitle =
      (overrides?.title ?? prompt.gameName ?? prompt.promptName ?? '').trim() ||
      'יצירה חדשה';
    const resolvedCreator =
      (overrides?.creatorFirstName ?? prompt.creatorFirstName ?? '').trim() || 'תלמיד';
    const resolvedClass = (overrides?.className ?? prompt.className ?? '').trim() || "ד'";
    const resolvedUrl = (
      overrides?.siteUrl ??
      promptUrlDrafts[prompt.id] ??
      prompt.createdSiteUrl ??
      ''
    ).trim();
    const resolvedPromptText = overrides?.promptText ?? prompt.promptText;
    const resolvedType = prompt.creationType ?? prompt.wizardState?.creationType;

    setCanvasSiteModalError(null);
    setPendingCanvasSite({
      sourcePrompt: prompt,
      title: resolvedTitle,
      creatorFirstName: resolvedCreator,
      className: resolvedClass,
      tags: deriveDefaultTagsFromPrompt(resolvedPromptText, resolvedTitle, resolvedType),
      description: deriveDefaultDescriptionFromPrompt(prompt, resolvedPromptText),
      siteUrl: resolvedUrl,
      imageUrl: '',
    });
  };

  const handleLaunchGeminiCanvas = async (
    prompt: SavedGamePromptItem,
    overrides?: {
      title?: string;
      creatorFirstName?: string;
      className?: string;
      siteUrl?: string;
      promptText?: string;
    }
  ) => {
    if (!isSuperAdmin) return;
    const textToCopy = (overrides?.promptText ?? prompt.promptText ?? '').trim();
    openPendingCanvasSiteModal(prompt, overrides);

    try {
      if (!textToCopy) throw new Error('empty-prompt');
      await navigator.clipboard.writeText(textToCopy);
      setCanvasLaunchedPromptId(prompt.id);
      window.setTimeout(() => {
        setCanvasLaunchedPromptId((curr) => (curr === prompt.id ? null : curr));
      }, 3000);
      setStatusMessage({
        type: 'success',
        text: `הפרומפט "${prompt.promptName}" הועתק ונפתח ב-Gemini Canvas. בסיום הדביקו את הקישור כדי להעבירו לשלב 2.`,
      });
    } catch {
      setCanvasSiteModalError(
        'Gemini Canvas נפתח בחשבונך, אך הדפדפן חסם העתקה אוטומטית. העתיקו את טקסט הפרומפט ידנית.'
      );
    }
  };

  const togglePendingCanvasTag = (tag: SiteTag) => {
    setPendingCanvasSite((prev) => {
      if (!prev) return prev;
      const nextTags = prev.tags.includes(tag)
        ? prev.tags.filter((t) => t !== tag)
        : [...prev.tags, tag];
      return { ...prev, tags: nextTags };
    });
  };

  const handleCanvasImageSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !pendingCanvasSite) return;

    setIsGeneratingFormPreview(true);
    setCanvasSiteModalError(null);
    try {
      const processed = await processComputerImageForUpload(file);
      const uploadedUrl = await uploadSiteCoverToStorage(
        pendingCanvasSite.title || 'canvas-site',
        processed.blob,
        processed.extension,
        processed.contentType
      );
      setPendingCanvasSite((prev) =>
        prev ? { ...prev, imageUrl: uploadedUrl } : prev
      );
    } catch (err) {
      setCanvasSiteModalError(
        err instanceof Error ? err.message : 'העלאת התמונה מהמחשב נכשלה.'
      );
    } finally {
      setIsGeneratingFormPreview(false);
    }
  };

  const handleApplyScreenshotToCanvasForm = () => {
    if (!pendingCanvasSite) return;
    const linkCheck = inspectGoogleSiteUrl(pendingCanvasSite.siteUrl, false);
    if (!linkCheck.isValid) {
      setCanvasSiteModalError(
        linkCheck.errorMessage || 'הזינו תחילה קישור אתר תקין כדי להפיק צילום מסך.'
      );
      return;
    }
    const screenshotUrl = buildAutoScreenshotUrl(linkCheck.normalizedUrl, 1200, 675);
    if (!screenshotUrl) {
      setCanvasSiteModalError('הכתובת ארוכה מדי לצילום מסך. העלו תמונה או הפיקו עטיפת נושא.');
      return;
    }
    setCanvasSiteModalError(null);
    setPendingCanvasSite((prev) =>
      prev ? { ...prev, imageUrl: screenshotUrl } : prev
    );
  };

  const handleGenerateAndUploadForCanvasForm = async () => {
    if (!pendingCanvasSite) return;
    setIsGeneratingFormPreview(true);
    setCanvasSiteModalError(null);
    try {
      const blob = await renderSmartCoverPngBlob({
        title: pendingCanvasSite.title.trim() || 'משחק חדש',
        creatorsText: pendingCanvasSite.creatorFirstName.trim() || 'תלמיד',
        grade: pendingCanvasSite.className.trim() || "ג'-ד'",
        primaryTag: pendingCanvasSite.tags[0] || 'משחקים',
      });
      const downloadUrl = await uploadSiteCoverToStorage(
        pendingCanvasSite.title.trim() || 'canvas',
        blob
      );
      setPendingCanvasSite((prev) =>
        prev ? { ...prev, imageUrl: downloadUrl } : prev
      );
    } catch (err) {
      setCanvasSiteModalError(
        err instanceof Error ? err.message : 'שמירת עטיפת הנושא בענן נכשלה.'
      );
    } finally {
      setIsGeneratingFormPreview(false);
    }
  };

  const handleApproveAddCanvasSite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthorized || !pendingCanvasSite) return;

    const cleanTitle = pendingCanvasSite.title.trim().slice(0, 120);
    const cleanCreator = sanitizeStudentDisplayName(
      pendingCanvasSite.creatorFirstName
    ).slice(0, 35);
    const cleanClass = pendingCanvasSite.className.trim().slice(0, 30);
    const cleanDescription = pendingCanvasSite.description.trim().slice(0, 1500);
    const linkCheck = inspectGoogleSiteUrl(pendingCanvasSite.siteUrl, false);

    if (!cleanTitle) {
      setCanvasSiteModalError('יש להזין שם לאתר או למשחק.');
      return;
    }
    if (!cleanCreator) {
      setCanvasSiteModalError('אנא הזינו שם פרטי תקין ליוצר/ת (ללא @ וללא שם משפחה).');
      return;
    }
    if (!cleanClass) {
      setCanvasSiteModalError('יש להזין כיתה או שכבה של היוצר.');
      return;
    }
    if (pendingCanvasSite.tags.length === 0) {
      setCanvasSiteModalError('בחרו לפחות תווית קטגוריה אחת לאתר.');
      return;
    }
    if (!linkCheck.isValid) {
      setCanvasSiteModalError(
        linkCheck.errorMessage || 'יש להזין קישור תקין של האתר שנוצר.'
      );
      return;
    }

    const duplicateSite = adminSites.find(
      (s) => s.siteUrl.trim().toLowerCase() === linkCheck.normalizedUrl.toLowerCase()
    );
    if (duplicateSite) {
      setCanvasSiteModalError(
        `קישור זה כבר קיים בשלב 2 תחת "${duplicateSite.title}" (${duplicateSite.status}).`
      );
      return;
    }

    const source = pendingCanvasSite.sourcePrompt;
    const sourceTrack = getCreationTrackConfig(
      source.creationType ?? source.wizardState?.creationType
    );
    setIsWorking(true);
    setCanvasSiteModalError(null);
    setStatusMessage(null);

    try {
      const createdSiteId = await createSiteInFirestore({
        title: cleanTitle,
        creators: [cleanCreator],
        creatorNote: `נוצר מתוך הפרומפט "${source.promptName}" של ${cleanCreator} (כיתה ${cleanClass}) דרך מחולל קסם (${sourceTrack.shortLabel}).`,
        grade: cleanClass,
        category: pendingCanvasSite.tags[0],
        tags: pendingCanvasSite.tags,
        isFeatured: false,
        description:
          cleanDescription ||
          `${sourceTrack.title} שיצר/ה ${cleanCreator} (כיתה ${cleanClass}).`,
        siteUrl: linkCheck.normalizedUrl,
        imageUrl: pendingCanvasSite.imageUrl.trim()
          ? normalizeHttpUrl(pendingCanvasSite.imageUrl)
          : '',
        status: 'ממתין',
        ownerUid: source.ownerUid,
        sourcePromptId: source.id,
      });

      await updateGamePromptInFirestore(source.id, {
        creationType: source.creationType ?? source.wizardState?.creationType,
        promptName: source.promptName,
        gameName: cleanTitle,
        creatorFirstName: cleanCreator,
        className: cleanClass,
        promptText: source.promptText,
        productionStatus: 'הופק',
        createdSiteUrl: linkCheck.normalizedUrl,
        isManualEdited: source.isManualEdited,
        wizardState: source.wizardState,
      });

      setPromptUrlDrafts((prev) => ({
        ...prev,
        [source.id]: linkCheck.normalizedUrl,
      }));
      await loadConsoleData();
      setPendingCanvasSite(null);
      setStatusMessage({
        type: 'success',
        text: `האתר "${cleanTitle}" הועבר לשלב 2 ("ממתינים לאישור")!`,
        actionLabel: 'עבור לאישור בשלב 2',
        onAction: () => {
          setActiveNode('sites:pending');
          setSelectedSiteId(createdSiteId);
        },
      });
    } catch (err) {
      setCanvasSiteModalError(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'העברת האתר לשלב 2 נכשלה.'
      );
    } finally {
      setIsWorking(false);
    }
  };

  const handleAutoGenerateSiteForPrompt = async (prompt: SavedGamePromptItem) => {
    if (!isAuthorized || !user || autoGenInProgressId) return;

    const controller = new AbortController();
    autoGenAbortRef.current = controller;
    setAutoGenInProgressId(prompt.id);
    setAutoGenPhaseLabel('בונה אתר אינטראקטיבי ושומר בפורטל...');
    setStatusMessage(null);

    try {
      const existingLinked = findLinkedSiteForPrompt(prompt);
      const result = await generatePortalSiteFromPrompt({
        prompt,
        user,
        tuningNote: autoGenTuningNotes[prompt.id],
        existingLinkedGame: existingLinked,
        signal: controller.signal,
      });

      setPromptUrlDrafts((prev) => ({
        ...prev,
        [prompt.id]: result.playUrl,
      }));
      setLastAutoGenPreview({
        promptId: prompt.id,
        generatedSiteId: result.generatedSiteId,
        linkedGameId: result.linkedGameId,
        title: result.title,
        isRegeneration: result.isUpdate,
      });

      await loadConsoleData();

      const targetBranch: TreeNodeId =
        existingLinked?.status === 'מאושר'
          ? 'sites:approved'
          : existingLinked?.status === 'נדחה'
            ? 'sites:rejected'
            : 'sites:pending';

      setStatusMessage({
        type: 'success',
        text: result.isUpdate
          ? `הופקה גרסה מעודכנת עבור "${result.title}" ונשמרה בפורטל!`
          : `האתר "${result.title}" הופק אוטומטית ונשלח לתור האישור בשלב 2 ("ממתינים לאישור")!`,
        actionLabel: 'עבור לבדיקה ואישור בשלב 2',
        onAction: () => {
          setActiveNode(targetBranch);
          setSelectedSiteId(result.linkedGameId);
        },
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setStatusMessage({
          type: 'error',
          text: 'ההפקה האוטומטית בוטלה לבקשתך.',
        });
      } else {
        setStatusMessage({
          type: 'error',
          text:
            err instanceof Error && !err.message.startsWith('{')
              ? err.message
              : 'ההפקה האוטומטית של האתר נכשלה.',
        });
      }
    } finally {
      if (autoGenAbortRef.current === controller) {
        autoGenAbortRef.current = null;
      }
      setAutoGenInProgressId(null);
      setAutoGenPhaseLabel('');
    }
  };

  // --- פעולות שלב 2 (אתרים) ---
  const requestChangeSiteStatus = (site: StudentSiteItem, nextStatus: string) => {
    if (!isAuthorized) return;
    setPendingConfirm({
      title: `שינוי סטטוס האתר "${site.title}" ל-"${nextStatus}"?`,
      description:
        nextStatus === 'מאושר'
          ? 'לאחר האישור האתר יוצג בדף האתרים הציבורי לכל המבקרים.'
          : `האתר יעודכן לסטטוס "${nextStatus}" ולא יוצג בדף האתרים הציבורי.`,
      confirmLabel: `עדכון ל-${nextStatus}`,
      execute: async () => {
        await updateSiteInFirestore(site.id, {
          title: site.title,
          creators: site.creators,
          creatorNote: site.creatorNote,
          grade: site.grade,
          category: site.category,
          tags: site.tags,
          isFeatured: site.isFeatured,
          description: site.description,
          siteUrl: site.siteUrl,
          imageUrl: site.imageUrl.startsWith('http') ? site.imageUrl : '',
          status: nextStatus,
        });
        const generatedSiteId = extractPortalGeneratedSiteId(site.siteUrl);
        if (generatedSiteId) {
          const normalizedStatus: 'מאושר' | 'ממתין' | 'נדחה' =
            nextStatus === 'מאושר'
              ? 'מאושר'
              : nextStatus === 'נדחה'
                ? 'נדחה'
                : 'ממתין';
          try {
            await syncGeneratedSiteStatusInFirestore(generatedSiteId, normalizedStatus);
          } catch {
            // יתכן שהכרטיסייה מצביעה לתוצר חיצוני או שמסמך התוצר הוסר
          }
        }
        await loadConsoleData();
        setStatusMessage({
          type: 'success',
          text: `האתר "${site.title}" עודכן לסטטוס "${nextStatus}".`,
        });
      },
    });
  };

  const requestToggleFeatured = (site: StudentSiteItem) => {
    if (!isAuthorized) return;
    const nextFeatured = !site.isFeatured;
    setPendingConfirm({
      title: nextFeatured
        ? `סימון "${site.title}" כאתר נבחר?`
        : `הסרת "${site.title}" מרשימת הנבחרים?`,
      description: nextFeatured
        ? 'האתר יופיע במדור "אתרים נבחרים" בדף הראשי ובמדור הנבחרים.'
        : 'האתר יוסר מהדף הראשי אך יישאר בדף האתרים.',
      confirmLabel: nextFeatured ? 'סמן כנבחר' : 'הסר מנבחרים',
      execute: async () => {
        await updateSiteInFirestore(site.id, {
          title: site.title,
          creators: site.creators,
          creatorNote: site.creatorNote,
          grade: site.grade,
          category: site.category,
          tags: site.tags,
          isFeatured: nextFeatured,
          description: site.description,
          siteUrl: site.siteUrl,
          imageUrl: site.imageUrl.startsWith('http') ? site.imageUrl : '',
          status: site.status,
        });
        await loadConsoleData();
        setStatusMessage({
          type: 'success',
          text: nextFeatured
            ? `"${site.title}" סומן כאתר נבחר.`
            : `"${site.title}" הוסר מרשימת הנבחרים.`,
        });
      },
    });
  };

  const requestDeleteSite = (site: StudentSiteItem) => {
    if (!isAuthorized) return;
    setPendingConfirm({
      title: `מחיקת האתר "${site.title}" מהפורטל?`,
      description: 'האתר יימחק לצמיתות ממסד הנתונים Firestore.',
      confirmLabel: 'מחיקה לצמיתות',
      isDestructive: true,
      execute: async () => {
        await deleteSiteInFirestore(site.id);
        const generatedSiteId = extractPortalGeneratedSiteId(site.siteUrl);
        if (generatedSiteId) {
          try {
            await deleteGeneratedSiteInFirestore(generatedSiteId);
          } catch {
            // התעלם אם כבר נמחק מ-generated_sites
          }
        }
        await loadConsoleData();
        setStatusMessage({
          type: 'success',
          text: `האתר "${site.title}" נמחק מהפורטל.`,
        });
      },
    });
  };

  const handleInspectorComputerImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    site: StudentSiteItem
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !isAuthorized) return;

    setPreviewActionSiteId(site.id);
    setStatusMessage(null);
    try {
      const processed = await processComputerImageForUpload(file);
      const uploadedUrl = await uploadSiteCoverToStorage(
        site.id,
        processed.blob,
        processed.extension,
        processed.contentType
      );
      await updateSiteInFirestore(site.id, {
        title: site.title,
        creators: site.creators,
        creatorNote: site.creatorNote,
        grade: site.grade,
        category: site.category,
        tags: site.tags,
        isFeatured: site.isFeatured,
        description: site.description,
        siteUrl: site.siteUrl,
        imageUrl: uploadedUrl,
        status: site.status,
      });
      await loadConsoleData();
      setStatusMessage({
        type: 'success',
        text: `התמונה מהמחשב הועלתה ונשמרה בכרטיסיית "${site.title}".`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'העלאת התמונה מהמחשב נכשלה.',
      });
    } finally {
      setPreviewActionSiteId(null);
    }
  };

  const handleQuickGenerateAndSaveSitePreview = async (site: StudentSiteItem) => {
    if (!isAuthorized) return;
    setPreviewActionSiteId(site.id);
    setStatusMessage(null);

    let generatedBlob: Blob | null = null;
    let nextImageUrl = '';
    let savedModeLabel = '';

    try {
      generatedBlob = await renderSmartCoverPngBlob({
        title: site.title,
        creatorsText: site.creators.join(', '),
        grade: site.grade,
        primaryTag: site.tags[0] || site.category,
      });

      if (isFirebaseStorageConfigured) {
        try {
          nextImageUrl = await uploadSiteCoverToStorage(site.id, generatedBlob);
          savedModeLabel = 'עטיפת נושא בענן';
        } catch (storageErr) {
          if (isPubliclyCapturableUrl(site.siteUrl)) {
            nextImageUrl = buildAutoScreenshotUrl(site.siteUrl, 1200, 675);
            savedModeLabel = 'צילום מסך אוטומטי';
          } else {
            throw storageErr;
          }
        }
      } else if (isPubliclyCapturableUrl(site.siteUrl)) {
        nextImageUrl = buildAutoScreenshotUrl(site.siteUrl, 1200, 675);
        savedModeLabel = 'צילום מסך אוטומטי';
      } else {
        throw new Error(
          'Storage טרם הופעל בפרויקט והאתר ארגוני. העלו תמונה מהמחשב או הורידו PNG.'
        );
      }

      await updateSiteInFirestore(site.id, {
        title: site.title,
        creators: site.creators,
        creatorNote: site.creatorNote,
        grade: site.grade,
        category: site.category,
        tags: site.tags,
        isFeatured: site.isFeatured,
        description: site.description,
        siteUrl: site.siteUrl,
        imageUrl: nextImageUrl,
        status: site.status,
      });

      await loadConsoleData();
      setStatusMessage({
        type: 'success',
        text: `נשמרה תמונת שער עבור "${site.title}" (${savedModeLabel}).`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'שמירת התמונה נכשלה.',
        actionLabel: generatedBlob ? 'הורד PNG' : undefined,
        onAction: generatedBlob
          ? () => triggerCoverPngDownload(generatedBlob!, site.title)
          : undefined,
      });
    } finally {
      setPreviewActionSiteId(null);
    }
  };

  // --- כלים (CSV, השלמת תמונות, מורשים) ---
  const handleCsvFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = parseCSV(text, { includeAllStatuses: true });
      if (parsed.length === 0) {
        setStatusMessage({
          type: 'error',
          text: 'לא נמצאו שורות תקינות בקובץ ה-CSV. ודאו עמודות title ו-siteUrl.',
        });
        return;
      }

      setPendingConfirm({
        title: `ייבוא ${parsed.length} אתרים מהקובץ "${file.name}"?`,
        description: 'האתרים יישמרו ב-Firestore כולל תוויות וסטטוס.',
        confirmLabel: `אישור וייבוא (${parsed.length})`,
        execute: async () => {
          const stats = await upsertImportedSitesToFirestore(parsed);
          await loadConsoleData();
          setStatusMessage({
            type: 'success',
            text: `ייבוא CSV הושלם: נוספו ${stats.added}, עודכנו ${stats.updated}.`,
          });
        },
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'קריאת קובץ ה-CSV נכשלה.',
      });
    }
  };

  const handleExportCsvBackup = () => {
    const csvContent = exportSitesToCSV(adminSites);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hana-senesh-google-sites-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const requestBatchGenerateMissingPreviews = () => {
    if (!isAuthorized) return;
    const targets = adminSites.filter((s) => !s.imageUrl.trim());
    if (targets.length === 0) return;

    setPendingConfirm({
      title: `השלמת תמונות שער ל-${targets.length} אתרים?`,
      description:
        'עבור כל אתר שחסרה בו תמונה תופק עטיפת נושא בענן או צילום מסך אוטומטי.',
      confirmLabel: `צור ושמור (${targets.length})`,
      execute: async () => {
        let updatedCount = 0;
        let storageAvailable = isFirebaseStorageConfigured;

        for (const site of targets) {
          let nextUrl = '';
          if (storageAvailable) {
            try {
              const blob = await renderSmartCoverPngBlob({
                title: site.title,
                creatorsText: site.creators.join(', '),
                grade: site.grade,
                primaryTag: site.tags[0] || site.category,
              });
              nextUrl = await uploadSiteCoverToStorage(site.id, blob);
            } catch {
              storageAvailable = false;
            }
          }

          if (!nextUrl && isPubliclyCapturableUrl(site.siteUrl)) {
            nextUrl = buildAutoScreenshotUrl(site.siteUrl, 1200, 675);
          }

          if (!nextUrl) continue;

          await updateSiteInFirestore(site.id, {
            title: site.title,
            creators: site.creators,
            creatorNote: site.creatorNote,
            grade: site.grade,
            category: site.category,
            tags: site.tags,
            isFeatured: site.isFeatured,
            description: site.description,
            siteUrl: site.siteUrl,
            imageUrl: nextUrl,
            status: site.status,
          });
          updatedCount += 1;
        }

        await loadConsoleData();
        setStatusMessage({
          type: updatedCount > 0 ? 'success' : 'error',
          text:
            updatedCount > 0
              ? `הושלמו תמונות שער ל-${updatedCount} מתוך ${targets.length} אתרים.`
              : 'העלאה אוטומטית ל-Storage נכשלה. ודאו ש-Storage מופעל או העלו תמונה מהמחשב.',
        });
      },
    });
  };

  const requestAddEditor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperAdmin) return;
    const trimmed = newEditorEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setStatusMessage({ type: 'error', text: 'אנא הזינו כתובת אימייל תקינה.' });
      return;
    }
    if (editors.some((ed) => ed.email.toLowerCase() === trimmed)) {
      setStatusMessage({
        type: 'error',
        text: 'כתובת אימייל זו כבר נמצאת ברשימת המורשים.',
      });
      return;
    }

    setPendingConfirm({
      title: `הוספת ${trimmed} למורשי העריכה?`,
      description: 'המשתמש יקבל גישה למסוף הניהול ולניהול כרטיסיות בדף האתרים.',
      confirmLabel: 'הוספת מורשה',
      execute: async () => {
        await addEditorToFirestore(trimmed, userEmail);
        setNewEditorEmail('');
        await loadConsoleData();
        setStatusMessage({
          type: 'success',
          text: `${trimmed} נוסף לרשימת המורשים.`,
        });
      },
    });
  };

  const requestRemoveEditor = (editor: AuthorizedEditor) => {
    if (!isSuperAdmin) return;
    setPendingConfirm({
      title: `הסרת ${editor.email} מרשימת המורשים?`,
      description: 'המשתמש יאבד מיד את הרשאת הניהול בפורטל.',
      confirmLabel: 'הסרת מורשה',
      isDestructive: true,
      execute: async () => {
        await removeEditorFromFirestore(editor.email);
        await loadConsoleData();
        setStatusMessage({
          type: 'success',
          text: `${editor.email} הוסר מרשימת המורשים.`,
        });
      },
    });
  };

  const executeConfirmedAction = async () => {
    if (!pendingConfirm) return;
    setIsWorking(true);
    setStatusMessage(null);
    try {
      await pendingConfirm.execute();
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error && !err.message.startsWith('{')
            ? `הפעולה נכשלה: ${err.message}`
            : 'אירעה שגיאה בביצוע הפעולה.',
      });
    } finally {
      setIsWorking(false);
      setPendingConfirm(null);
    }
  };

  // מטא-דאטה של ענף פעיל לכותרת ול-Breadcrumb
  const activeContextMeta: Record<
    TreeNodeId,
    { stage: string; label: string; hint: string; guide: GuideSectionId }
  > = {
    'prompts:waiting': {
      stage: 'שלב 1 · הפקת פרומפטים',
      label: 'ממתינים להפקה',
      hint: 'בחרו פרומפט והפיקו אתר אוטומטית בפורטל או הדביקו קישור — הכרטיס עובר ישירות לשלב 2.',
      guide: 'admin-prompts-canvas',
    },
    'prompts:all': {
      stage: 'שלב 1 · הפקת פרומפטים',
      label: 'כל הפרומפטים',
      hint: 'מאגר כל הפרומפטים של התלמידים והמורים.',
      guide: 'admin-prompts-canvas',
    },
    'sites:pending': {
      stage: 'שלב 2 · בדיקה ואישור אתרים',
      label: 'ממתינים לאישור',
      hint: 'אתרים ותוצרים שהוגשו או הועברו משלב 1 וממתינים לבדיקה ציבורית ולאישור.',
      guide: 'admin-moderation',
    },
    'sites:approved': {
      stage: 'שלב 2 · בדיקה ואישור אתרים',
      label: 'מאושרים בפורטל',
      hint: 'אתרים גלויים לכל המבקרים בדף האתרים.',
      guide: 'admin-moderation',
    },
    'sites:featured': {
      stage: 'שלב 2 · בדיקה ואישור אתרים',
      label: 'נבחרים בדף הראשי',
      hint: 'האתרים המופיעים במדור הפתיחה של הפורטל.',
      guide: 'admin-moderation',
    },
    'sites:missing-image': {
      stage: 'שלב 2 · בדיקה ואישור אתרים',
      label: 'חסרה תמונת שער',
      hint: 'אתרים שעדיין מוצגת בהם עטיפה זמנית בלבד — העלו תמונה או שמרו עטיפה בענן.',
      guide: 'admin-previews',
    },
    'sites:rejected': {
      stage: 'שלב 2 · בדיקה ואישור אתרים',
      label: 'נדחו / מוסתרים',
      hint: 'אתרים שהוסרו מהתצוגה הציבורית וניתן לערוך או להחזירם.',
      guide: 'admin-moderation',
    },
    'sites:all': {
      stage: 'שלב 2 · בדיקה ואישור אתרים',
      label: 'כל האתרים',
      hint: 'ניהול מלא של כל האתרים, הכרטיסיות והמשובים.',
      guide: 'admin-moderation',
    },
    'tools:editors': {
      stage: 'הגדרות וכלים',
      label: 'מורשי עריכה',
      hint: 'ניהול המורים ותלמידי קבוצת המצויינות המורשים לניהול.',
      guide: 'admin-editors',
    },
    'tools:csv-media': {
      stage: 'הגדרות וכלים',
      label: 'ייבוא/ייצוא CSV והשלמת תמונות',
      hint: 'גיבוי רשימת האתרים, ייבוא מרוכז והשלמת תמונות שער לחסרים.',
      guide: 'admin-previews',
    },
    'tools:deploy': {
      stage: 'הגדרות וכלים',
      label: 'חיבור ופריסה (GitHub)',
      hint: 'הגדרת Secret עבור פריסה אוטומטית ב-GitHub Pages.',
      guide: 'admin-editors',
    },
  };

  const currentMeta = activeContextMeta[activeNode];

  const renderTreeButton = (
    nodeId: TreeNodeId,
    label: string,
    count?: number,
    highlight?: 'amber' | 'lime' | 'cyan'
  ) => {
    const isActive = activeNode === nodeId;
    const badgeClasses = isActive
      ? 'bg-white text-slate-950'
      : highlight === 'amber' && (count || 0) > 0
        ? 'bg-amber-100 text-amber-900 border border-amber-300'
        : highlight === 'lime' && (count || 0) > 0
          ? 'bg-lime-100 text-lime-900 border border-lime-300'
          : 'bg-slate-200/70 text-slate-700';

    return (
      <button
        key={nodeId}
        type="button"
        onClick={() => setActiveNode(nodeId)}
        className={`w-full min-h-9 flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors text-right cursor-pointer ${
          isActive
            ? 'bg-slate-950 text-white'
            : 'text-slate-700 hover:bg-slate-200/70 hover:text-slate-950'
        }`}
      >
        <span className="truncate">{label}</span>
        {typeof count === 'number' && (
          <span
            className={`px-1.5 py-0.5 rounded text-[11px] font-black tabular-nums shrink-0 ${badgeClasses}`}
          >
            {count}
          </span>
        )}
      </button>
    );
  };

  const selectedSiteUrlCheck = selectedSite
    ? inspectGoogleSiteUrl(selectedSite.siteUrl, false)
    : null;
  const selectedPromptLinkedSite = selectedPrompt
    ? findLinkedSiteForPrompt(selectedPrompt)
    : undefined;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-4 bg-slate-950/80 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-console-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-6xl h-[100dvh] sm:h-[88vh] flex flex-col bg-white sm:border-2 border-slate-950 rounded-none sm:rounded-2xl sm:shadow-[8px_8px_0px_#06b6d4] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* סרגל עליון קומפקטי */}
        <header className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3 bg-slate-950 text-white border-b-2 border-lime-400 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-lime-400 text-slate-950 inline-flex items-center justify-center shrink-0">
              <FolderTree className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2
                id="admin-console-title"
                className="font-display text-base sm:text-lg font-black truncate"
              >
                ניהול הפורטל · מהלך הפקה ואישור
              </h2>
              {user && isAuthorized && (
                <div className="flex items-center gap-2 text-[11px] text-slate-300 truncate">
                  <span className="font-mono" dir="ltr">
                    {user.email}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-lime-300 font-bold">
                    {isSuperAdmin ? 'סופר אדמין' : 'מורשה עריכה'}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAuthorized && (
              <button
                type="button"
                onClick={() => void loadConsoleData()}
                disabled={isLoadingData}
                className="min-h-8 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 text-xs font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isLoadingData ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">רענון</span>
              </button>
            )}
            <GuideInfoButton
              sectionId={currentMeta.guide}
              onOpenGuide={onOpenGuide}
              variant="neon"
              showText
              label="מדריך"
            />
            {user && (
              <button
                type="button"
                onClick={onSignOut}
                className="min-h-8 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-700 bg-slate-900 text-slate-200 text-xs font-semibold hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">התנתקות</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="סגירת חלון ניהול"
              className="min-w-8 min-h-8 inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* גוף המסוף */}
        {!user ? (
          <div className="flex-1 overflow-y-auto p-6 flex items-center justify-center">
            <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8 text-center space-y-4">
              <ShieldCheck className="w-11 h-11 text-blue-600 mx-auto" aria-hidden="true" />
              <div className="space-y-1.5">
                <h3 className="font-display text-xl font-extrabold text-slate-950">
                  התחברות לניהול הפורטל
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  התחברו באמצעות חשבון Google הארגוני המורשה כדי להפיק פרומפטים ולאשר אתרי תלמידים.
                </p>
              </div>
              <GoogleSignInButton
                onClick={handleSignInClick}
                disabled={false}
                label={isSigningIn ? 'פתח חלון התחברות בחזית' : 'התחברות עם Google'}
              />
            </div>
          </div>
        ) : !isAuthorized ? (
          <div className="flex-1 overflow-y-auto p-6 flex items-center justify-center">
            <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center space-y-3">
              {isCheckingAuth ? (
                <p className="text-sm font-bold text-slate-700">בודק הרשאות ניהול...</p>
              ) : (
                <>
                  <AlertTriangle className="w-10 h-10 text-rose-600 mx-auto" aria-hidden="true" />
                  <h3 className="font-display text-lg font-black text-slate-950">
                    החשבון מחובר אך ללא הרשאת ניהול
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600">
                    כתובת <strong dir="ltr">{user.email}</strong> אינה מופיעה ברשימת מורשי העריכה.
                  </p>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col md:flex-row">
            {/* תפריט עץ היררכי (צד ימין ב-RTL) */}
            <aside
              aria-label="עץ ניווט מהלך הפקה ואישור"
              className="w-full md:w-72 shrink-0 bg-slate-50 border-b md:border-b-0 md:border-e border-slate-200 overflow-y-auto p-3 space-y-3 max-h-56 md:max-h-none"
            >
              {/* שלב 1 */}
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() =>
                    setOpenBranches((prev) => ({ ...prev, stage1: !prev.stage1 }))
                  }
                  className="w-full flex items-center justify-between gap-2 px-3 py-2.5 bg-pink-50/70 border-b border-slate-200 text-right cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-black text-pink-700">
                      שלב 1 · הפקה מפרומפטים
                    </div>
                    <div className="text-[11px] text-slate-600 truncate">
                      רעיונות תלמידים ← קישור חי
                    </div>
                  </div>
                  {openBranches.stage1 ? (
                    <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                  ) : (
                    <ChevronLeft className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                </button>
                {openBranches.stage1 && (
                  <div className="p-1.5 space-y-1">
                    {renderTreeButton(
                      'prompts:waiting',
                      'ממתינים להפקה',
                      promptCounts.waiting,
                      'amber'
                    )}
                    {renderTreeButton('prompts:all', 'כל הפרומפטים', promptCounts.all)}
                  </div>
                )}
              </div>

              {/* מחבר זרימה הררכי משלב 1 לשלב 2 */}
              <div
                aria-hidden="true"
                className="flex items-center justify-center gap-1.5 text-[11px] font-bold text-slate-500 py-0.5"
              >
                <ArrowDown className="w-3.5 h-3.5 text-indigo-600" />
                <span>העברה לתור האישור (שלב 2)</span>
              </div>

              {/* שלב 2 */}
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() =>
                    setOpenBranches((prev) => ({ ...prev, stage2: !prev.stage2 }))
                  }
                  className="w-full flex items-center justify-between gap-2 px-3 py-2.5 bg-lime-50/80 border-b border-slate-200 text-right cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-black text-emerald-800">
                      שלב 2 · בדיקה ואישור אתרים
                    </div>
                    <div className="text-[11px] text-slate-600 truncate">
                      בדיקת קישור ← פרסום בגלריה
                    </div>
                  </div>
                  {openBranches.stage2 ? (
                    <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                  ) : (
                    <ChevronLeft className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                </button>
                {openBranches.stage2 && (
                  <div className="p-1.5 space-y-1">
                    {renderTreeButton(
                      'sites:pending',
                      'ממתינים לאישור',
                      siteCounts.pending,
                      'amber'
                    )}
                    {renderTreeButton(
                      'sites:approved',
                      'מאושרים בפורטל',
                      siteCounts.approved,
                      'lime'
                    )}
                    {renderTreeButton(
                      'sites:featured',
                      'נבחרים בדף הראשי',
                      siteCounts.featured
                    )}
                    {renderTreeButton(
                      'sites:missing-image',
                      'חסרה תמונת שער',
                      siteCounts.missingImage
                    )}
                    {renderTreeButton('sites:rejected', 'נדחו / מוסתרים', siteCounts.rejected)}
                    {renderTreeButton('sites:all', 'כל האתרים', siteCounts.all)}
                  </div>
                )}
              </div>

              {/* ענף כלים והגדרות */}
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <button
                  type="button"
                  onClick={() =>
                    setOpenBranches((prev) => ({ ...prev, tools: !prev.tools }))
                  }
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 bg-slate-100 border-b border-slate-200 text-right cursor-pointer"
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-black text-slate-800">
                    <Settings2 className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                    <span>הגדרות, גיבוי וצוות</span>
                  </div>
                  {openBranches.tools ? (
                    <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
                  ) : (
                    <ChevronLeft className="w-4 h-4 text-slate-500 shrink-0" />
                  )}
                </button>
                {openBranches.tools && (
                  <div className="p-1.5 space-y-1">
                    {renderTreeButton('tools:editors', 'מורשי עריכה', editors.length)}
                    {renderTreeButton('tools:csv-media', 'ייבוא/ייצוא CSV ותמונות')}
                    {renderTreeButton('tools:deploy', 'חיבור ופריסה (GitHub)')}
                  </div>
                )}
              </div>
            </aside>

            {/* מרחב העבודה הראשי */}
            <div className="flex-1 min-w-0 min-h-0 flex flex-col bg-white">
              {/* שורת הקשר (Breadcrumb + חיפוש + פעולה ראשית) */}
              <div className="px-4 py-3 border-b border-slate-200 bg-white space-y-2.5 shrink-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                      <span>{currentMeta.stage}</span>
                      <ChevronLeft className="w-3 h-3" aria-hidden="true" />
                      <span className="text-slate-950 font-black">{currentMeta.label}</span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">{currentMeta.hint}</p>
                  </div>

                  {isStage1 && (
                    <button
                      type="button"
                      onClick={handleOpenCreateAdminPrompt}
                      className="min-h-9 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border-2 border-slate-950 bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-black cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <PlusCircle className="w-4 h-4" aria-hidden="true" />
                      <span>פרומפט חדש</span>
                    </button>
                  )}

                  {isStage2 && (
                    <button
                      type="button"
                      onClick={() => onOpenSiteManager?.(null, 'details')}
                      className="min-h-9 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border-2 border-slate-950 bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-black cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>הוספת אתר חדש</span>
                    </button>
                  )}
                </div>

                {/* חיפוש ממוקד לשלב הנוכחי */}
                {(isStage1 || isStage2) && (
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search
                        className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={isStage1 ? promptSearch : siteSearch}
                        onChange={(e) =>
                          isStage1
                            ? setPromptSearch(e.target.value)
                            : setSiteSearch(e.target.value)
                        }
                        placeholder={
                          isStage1
                            ? 'חיפוש פרומפט לפי שם, יוצר או כיתה...'
                            : 'חיפוש אתר לפי שם, יוצרים, כיתה או קישור...'
                        }
                        className="w-full min-h-9 ps-9 pe-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-xs sm:text-sm focus:bg-white focus:border-slate-950 outline-none"
                      />
                    </div>

                    {isStage2 && (
                      <select
                        aria-label="סינון לפי תווית"
                        value={tagFilter}
                        onChange={(e) => setTagFilter(e.target.value as TagFilter)}
                        className="min-h-9 px-3 py-1.5 rounded-lg border border-slate-300 bg-slate-50 text-xs font-bold text-slate-800 focus:border-slate-950 outline-none"
                      >
                        <option value="הכל">כל התוויות</option>
                        {SITE_TAGS.map((tag) => (
                          <option key={tag} value={tag}>
                            {tag}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}

                {statusMessage && (
                  <div
                    role={statusMessage.type === 'error' ? 'alert' : 'status'}
                    className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs font-semibold ${
                      statusMessage.type === 'error'
                        ? 'bg-rose-50 border-rose-300 text-rose-900'
                        : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {statusMessage.type === 'error' ? (
                        <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>{statusMessage.text}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {statusMessage.actionLabel && statusMessage.onAction && (
                        <button
                          type="button"
                          onClick={() => {
                            statusMessage.onAction?.();
                            setStatusMessage(null);
                          }}
                          className="px-2.5 py-1 rounded bg-slate-950 text-lime-300 font-bold cursor-pointer whitespace-nowrap"
                        >
                          {statusMessage.actionLabel}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setStatusMessage(null)}
                        aria-label="סגירת הודעה"
                        className="p-0.5 hover:bg-black/5 rounded cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* תצוגת פיצול: רשימה קומפקטית + מפקח צעדים ממוקד */}
              {(isStage1 || isStage2) && (
                <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
                  {/* עמודת הרשימה */}
                  <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-e border-slate-200 flex flex-col min-h-0 max-h-60 lg:max-h-none bg-white">
                    {isStage1 && filteredPrompts.length > 0 && (
                      <div className="flex items-center justify-between gap-2 px-3 py-2 bg-slate-50 border-b border-slate-200 text-xs shrink-0">
                        <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={allFilteredPromptsSelected}
                            onChange={toggleSelectAllFilteredPrompts}
                            className="w-3.5 h-3.5 accent-slate-950 rounded cursor-pointer"
                          />
                          <span>
                            בחר הכל ({filteredPrompts.length})
                          </span>
                        </label>
                        {selectedPromptIds.length > 0 && (
                          <button
                            type="button"
                            disabled={isWorking}
                            onClick={requestDeleteSelectedPrompts}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-600 text-white text-[11px] font-bold hover:bg-rose-700 cursor-pointer whitespace-nowrap"
                          >
                            <Trash2 className="w-3 h-3" aria-hidden="true" />
                            <span>מחק מסומנים ({selectedPromptIds.length})</span>
                          </button>
                        )}
                      </div>
                    )}

                    <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                      {isStage1 ? (
                        filteredPrompts.length === 0 ? (
                          <div className="p-6 text-center text-xs text-slate-500">
                            אין פרומפטים בענף זה.
                          </div>
                        ) : (
                          filteredPrompts.map((prompt) => {
                            const isSelected = selectedPrompt?.id === prompt.id;
                            const isChecked = selectedPromptIdSet.has(prompt.id);
                            const linked = findLinkedSiteForPrompt(prompt);
                            const track = getCreationTrackConfig(
                              prompt.creationType ?? prompt.wizardState?.creationType
                            );

                            return (
                              <div
                                key={prompt.id}
                                onClick={() => setSelectedPromptId(prompt.id)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    setSelectedPromptId(prompt.id);
                                  }
                                }}
                                className={`flex items-start gap-2.5 px-3 py-2.5 text-right transition-colors cursor-pointer ${
                                  isSelected
                                    ? 'bg-cyan-50 border-s-4 border-s-slate-950'
                                    : 'hover:bg-slate-50'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  aria-label={`סימון ${prompt.promptName}`}
                                  checked={isChecked}
                                  onClick={(e) => e.stopPropagation()}
                                  onChange={() => toggleSelectPrompt(prompt.id)}
                                  className="mt-1 w-3.5 h-3.5 accent-slate-950 rounded cursor-pointer shrink-0"
                                />
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-bold text-xs sm:text-sm text-slate-950 truncate">
                                      {prompt.promptName}
                                    </span>
                                    <span
                                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 whitespace-nowrap ${
                                        linked
                                          ? 'bg-emerald-100 text-emerald-800'
                                          : prompt.productionStatus === 'הופק'
                                            ? 'bg-cyan-100 text-cyan-900'
                                            : 'bg-amber-100 text-amber-900'
                                      }`}
                                    >
                                      {linked
                                        ? 'הועבר לשלב 2'
                                        : prompt.productionStatus === 'הופק'
                                          ? 'הופק'
                                          : 'ממתין'}
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-slate-600 truncate">
                                    {prompt.creatorFirstName} · כיתה {prompt.className} ·{' '}
                                    {track.shortLabel}
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        )
                      ) : filteredSites.length === 0 ? (
                        <div className="p-6 text-center text-xs text-slate-500">
                          אין אתרים בענף זה.
                        </div>
                      ) : (
                        filteredSites.map((site) => {
                          const isSelected = selectedSite?.id === site.id;
                          return (
                            <button
                              key={site.id}
                              type="button"
                              onClick={() => setSelectedSiteId(site.id)}
                              className={`w-full flex items-start justify-between gap-2 px-3.5 py-2.5 text-right transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-lime-50 border-s-4 border-s-slate-950'
                                  : 'hover:bg-slate-50'
                              }`}
                            >
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center gap-1.5">
                                  {site.isFeatured && (
                                    <Star
                                      className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0"
                                      aria-hidden="true"
                                    />
                                  )}
                                  <span className="font-bold text-xs sm:text-sm text-slate-950 truncate">
                                    {site.title}
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-600 truncate">
                                  {site.creators.join(', ')} · {site.grade} ·{' '}
                                  {site.tags[0] || site.category}
                                </div>
                              </div>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 whitespace-nowrap ${
                                  site.status === 'מאושר'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : site.status === 'ממתין'
                                      ? 'bg-amber-100 text-amber-900'
                                      : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {site.status}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* עמודת המפקח הממוקד (פריט נבחר יחיד) */}
                  <div className="lg:col-span-7 overflow-y-auto p-4 sm:p-5 bg-slate-50/50">
                    {isStage1 ? (
                      !selectedPrompt ? (
                        <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 p-8">
                          <FileText className="w-10 h-10 text-slate-300 mb-2" />
                          <p className="text-sm font-bold text-slate-700">
                            בחרו פרומפט מהרשימה לצפייה, הפקה והעברה לשלב 2
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {/* כותרת הפריט */}
                          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <h3 className="font-display text-lg font-black text-slate-950">
                                  {selectedPrompt.promptName}
                                </h3>
                                <p className="text-xs text-slate-600 mt-0.5">
                                  שם היצירה: <strong>{selectedPrompt.gameName}</strong> · יוצר/ת:{' '}
                                  <strong>{selectedPrompt.creatorFirstName}</strong> (כיתה{' '}
                                  {selectedPrompt.className}) ·{' '}
                                  {
                                    getCreationTrackConfig(
                                      selectedPrompt.creationType ??
                                        selectedPrompt.wizardState?.creationType
                                    ).shortLabel
                                  }
                                </p>
                                <p className="text-[11px] text-slate-400 mt-0.5">
                                  עודכן: {formatPromptDateTime(selectedPrompt.updatedAt)}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditAdminPrompt(selectedPrompt)}
                                  className="min-h-8 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:border-slate-950 text-xs font-bold text-slate-800 cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>עריכת פרטים וטקסט</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => requestDeleteAdminPrompt(selectedPrompt)}
                                  aria-label="מחיקת פרומפט"
                                  className="min-h-8 inline-flex items-center justify-center px-2 py-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* צעד א׳: תוכן הפרומפט */}
                          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-black text-slate-900">
                                1. תוכן הפרומפט להעתקה
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => void handleCopyAdminPrompt(selectedPrompt)}
                                  className="min-h-8 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 cursor-pointer"
                                >
                                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>
                                    {copiedPromptId === selectedPrompt.id ? 'הועתק!' : 'העתק'}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadAdminPrompt(selectedPrompt)}
                                  className="min-h-8 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 cursor-pointer"
                                >
                                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>TXT</span>
                                </button>
                              </div>
                            </div>
                            <pre className="max-h-40 overflow-y-auto p-3 rounded-lg bg-slate-950 text-slate-100 text-xs leading-relaxed whitespace-pre-wrap font-sans">
                              {selectedPrompt.promptText}
                            </pre>
                          </div>

                          {/* צעד ב׳: הפקה אוטומטית בפורטל או קישור חיצוני */}
                          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-black text-slate-900">
                                2. הפקה אוטומטית בפורטל או קישור חיצוני
                              </span>
                              <button
                                type="button"
                                disabled={isWorking || autoGenInProgressId !== null}
                                onClick={() => void handleToggleAdminPromptStatus(selectedPrompt)}
                                className={`min-h-7 px-2.5 py-0.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                                  selectedPrompt.productionStatus === 'הופק'
                                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                    : 'bg-amber-50 border-amber-300 text-amber-900'
                                }`}
                              >
                                סטטוס: {selectedPrompt.productionStatus} (לחץ להחלפה)
                              </button>
                            </div>

                            {/* הפקה אוטומטית בתוך הפורטל + שליחה לאישור */}
                            {(() => {
                              const isGeneratingThis =
                                autoGenInProgressId === selectedPrompt.id;
                              const existingPortalGenId =
                                (lastAutoGenPreview?.promptId === selectedPrompt.id
                                  ? lastAutoGenPreview.generatedSiteId
                                  : null) ||
                                extractPortalGeneratedSiteId(
                                  selectedPrompt.createdSiteUrl ||
                                    selectedPromptLinkedSite?.siteUrl ||
                                    ''
                                );
                              const isGithubPagesHost =
                                typeof window !== 'undefined' &&
                                window.location.hostname.endsWith('.github.io');

                              return (
                                <div className="rounded-xl border-2 border-slate-950 bg-lime-50/75 p-3.5 space-y-2.5">
                                  <div className="flex items-start justify-between gap-2">
                                    <div>
                                      <p className="text-xs font-black text-slate-950 flex items-center gap-1.5">
                                        <Wand2
                                          className="w-4 h-4 text-emerald-700 shrink-0"
                                          aria-hidden="true"
                                        />
                                        <span>הפקת אתר אינטראקטיבי אוטומטית בפורטל</span>
                                      </p>
                                      <p className="text-[11px] text-slate-700 mt-0.5 leading-relaxed">
                                        השרת בונה מהפרומפט אתר חי (HTML5/JS), שומר אותו בפורטל
                                        ושולח אוטומטית לתור האישור בשלב 2 (&quot;ממתין&quot;).
                                      </p>
                                    </div>
                                  </div>

                                  {serverGenStatus === 'unavailable' && (
                                    <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-950 leading-relaxed">
                                      {isGithubPagesHost
                                        ? 'הפורטל פתוח כעת מתוך GitHub Pages (אירוח סטטי ללא שרת). להפקה אוטומטית פתחו את מסוף הניהול דרך כתובת השרת הפעילה של האפליקציה — כל תוצר שיופק שם יישמר בענן ויתנגן גם כאן ב-GitHub Pages. לחלופין אפשר להדביק קישור ידני למטה.'
                                        : 'נקודת ההפקה בשרת אינה זמינה בגרסה הסטטית הפתוחה כעת. להפקה אוטומטית ודאו שאתם גולשים בסביבת השרת הפעילה (ולא בקובץ סטטי ישן) או הדביקו קישור ידני למטה.'}
                                    </div>
                                  )}

                                  {serverGenStatus === 'missing-key' && (
                                    <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-950 leading-relaxed">
                                      השרת פעיל, אך מפתח GEMINI_API_KEY טרם הוגדר בהגדרות השרת.
                                    </div>
                                  )}

                                  <div>
                                    <input
                                      type="text"
                                      value={autoGenTuningNotes[selectedPrompt.id] ?? ''}
                                      disabled={isGeneratingThis}
                                      onChange={(e) =>
                                        setAutoGenTuningNotes((prev) => ({
                                          ...prev,
                                          [selectedPrompt.id]: e.target.value,
                                        }))
                                      }
                                      placeholder="הנחיית דיוק למחולל (לא חובה) — למשל: הוסף 5 שאלות וצלילי הצלחה"
                                      aria-label="הנחיית דיוק למחולל"
                                      className="w-full min-h-9 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs focus:border-slate-950 outline-none disabled:opacity-60"
                                    />
                                  </div>

                                  <div className="flex flex-wrap items-center gap-2">
                                    {isGeneratingThis ? (
                                      <>
                                        <div className="flex-1 min-w-[200px] min-h-10 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border-2 border-slate-950 bg-slate-950 text-lime-300 text-xs font-black">
                                          <Loader2
                                            className="w-4 h-4 animate-spin shrink-0"
                                            aria-hidden="true"
                                          />
                                          <span>
                                            {autoGenPhaseLabel || 'מפיק אתר אינטראקטיבי...'}
                                          </span>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => autoGenAbortRef.current?.abort()}
                                          className="min-h-10 px-3.5 py-2 rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold cursor-pointer"
                                        >
                                          ביטול הפקה
                                        </button>
                                      </>
                                    ) : (
                                      <button
                                        type="button"
                                        disabled={isWorking || autoGenInProgressId !== null}
                                        onClick={() =>
                                          void handleAutoGenerateSiteForPrompt(selectedPrompt)
                                        }
                                        className="flex-1 min-w-[220px] min-h-10 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border-2 border-slate-950 bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs sm:text-sm font-black cursor-pointer shadow-[2px_2px_0px_#020617] disabled:opacity-50"
                                      >
                                        <Sparkles className="w-4 h-4" aria-hidden="true" />
                                        <span>
                                          {existingPortalGenId
                                            ? 'הפק גרסה משופרת ועדכן את האתר'
                                            : 'הפק אתר אינטראקטיבי בפורטל ושלח לאישור'}
                                        </span>
                                      </button>
                                    )}

                                    {existingPortalGenId && onPlayPortalSite && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onPlayPortalSite(
                                            existingPortalGenId,
                                            selectedPromptLinkedSite || undefined
                                          )
                                        }
                                        className="min-h-10 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-950 bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-black cursor-pointer whitespace-nowrap"
                                      >
                                        <Play className="w-3.5 h-3.5 fill-slate-950" aria-hidden="true" />
                                        <span>תצוגה מקדימה בפורטל</span>
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })()}

                            {/* אפשרויות ידניות: Gemini Canvas או הדבקת קישור ישירות לשלב 2 */}
                            <div className="pt-2 border-t border-slate-100 space-y-2">
                              <span className="block text-[11px] font-bold text-slate-500">
                                או הפקה ידנית — הזינו קישור והעבירו ישירות לשלב 2:
                              </span>
                              {isSuperAdmin && (
                                <a
                                  href={GEMINI_CANVAS_SUPER_ADMIN_URL}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={() => void handleLaunchGeminiCanvas(selectedPrompt)}
                                  className="w-full min-h-9 inline-flex items-center justify-center gap-2 px-3.5 py-1.5 rounded-lg border border-indigo-700 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
                                >
                                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>
                                    {canvasLaunchedPromptId === selectedPrompt.id
                                      ? 'הועתק ונפתח ב-Gemini Canvas!'
                                      : 'פתח ב-Gemini Canvas והעתק פרומפט'}
                                  </span>
                                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                </a>
                              )}

                              <div className="flex flex-wrap items-center gap-2">
                                <input
                                  type="url"
                                  dir="ltr"
                                  aria-label="קישור לתוצר שהופק"
                                  value={
                                    promptUrlDrafts[selectedPrompt.id] ??
                                    selectedPrompt.createdSiteUrl ??
                                    ''
                                  }
                                  onChange={(e) =>
                                    setPromptUrlDrafts((prev) => ({
                                      ...prev,
                                      [selectedPrompt.id]: e.target.value,
                                    }))
                                  }
                                  placeholder="https://gemini.google.com/share/... או Google Sites"
                                  className="flex-1 min-w-[180px] min-h-9 px-3 py-1.5 rounded-lg border border-slate-300 font-mono text-xs focus:border-slate-950 outline-none"
                                />
                                <button
                                  type="button"
                                  disabled={isWorking}
                                  onClick={() => void handleSaveAdminPromptSiteUrl(selectedPrompt)}
                                  className="min-h-9 px-3.5 py-1.5 rounded-lg border border-slate-950 bg-slate-950 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer whitespace-nowrap"
                                >
                                  {selectedPromptLinkedSite
                                    ? 'עדכן קישור באתר'
                                    : 'שמור והעבר לאישור בשלב 2'}
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* קיצור דרך לשלב 2 רק אם הכרטיס כבר הועבר */}
                          {selectedPromptLinkedSite && (
                            <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 flex flex-wrap items-center justify-between gap-2">
                              <div className="text-xs text-indigo-950">
                                מקושר לכרטיס בשלב 2:{' '}
                                <strong>&quot;{selectedPromptLinkedSite.title}&quot;</strong>{' '}
                                (סטטוס: <strong>{selectedPromptLinkedSite.status}</strong>)
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setActiveNode(
                                    selectedPromptLinkedSite.status === 'מאושר'
                                      ? 'sites:approved'
                                      : selectedPromptLinkedSite.status === 'נדחה'
                                        ? 'sites:rejected'
                                        : 'sites:pending'
                                  );
                                  setSelectedSiteId(selectedPromptLinkedSite.id);
                                }}
                                className="min-h-9 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-950 text-lime-300 text-xs font-bold cursor-pointer whitespace-nowrap"
                              >
                                <span>עבור לטיפול באתר בשלב 2</span>
                                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          )}
                        </div>
                      )
                    ) : !selectedSite ? (
                      <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 p-8">
                        <Layers className="w-10 h-10 text-slate-300 mb-2" />
                        <p className="text-sm font-bold text-slate-700">
                          בחרו אתר מהרשימה לבדיקה, אישור או עריכת כרטיסייה
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {/* כותרת האתר הנבחר */}
                        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-display text-lg font-black text-slate-950">
                                  {selectedSite.title}
                                </h3>
                                <span
                                  className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                                    selectedSite.status === 'מאושר'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : selectedSite.status === 'ממתין'
                                        ? 'bg-amber-100 text-amber-900'
                                        : 'bg-rose-100 text-rose-800'
                                  }`}
                                >
                                  {selectedSite.status}
                                </span>
                                {selectedSite.isFeatured && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-900 text-[11px] font-bold">
                                    <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                                    נבחר בדף הראשי
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-600 mt-1">
                                יוצרים: <strong>{selectedSite.creators.join(', ')}</strong> ·
                                שכבה: <strong>{selectedSite.grade}</strong> · תוויות:{' '}
                                <strong>{selectedSite.tags.join(', ')}</strong>
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* צעד א׳: בדיקה ותמונת שער */}
                        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                          <span className="block text-xs font-black text-slate-900">
                            1. בדיקת האתר ותמונת הכרטיסייה
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-center">
                            <div className="sm:col-span-5 aspect-video rounded-lg overflow-hidden border border-slate-300 bg-slate-900">
                              <SitePreviewMedia
                                title={selectedSite.title}
                                creatorsText={selectedSite.creators.join(', ')}
                                grade={selectedSite.grade}
                                primaryTag={selectedSite.tags[0] || selectedSite.category}
                                siteUrl={selectedSite.siteUrl}
                                imageUrl={selectedSite.imageUrl}
                                variant="admin-preview"
                              />
                            </div>
                            <div className="sm:col-span-7 space-y-2.5">
                              <p className="text-xs text-slate-600 line-clamp-2">
                                {selectedSite.description}
                              </p>

                              {selectedSiteUrlCheck?.isOrgScopedUrl && (
                                <p className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                                  כתובת ארגונית — בדקו שהאתר פורסם לציבור (&quot;כל אחד&quot;).
                                </p>
                              )}

                              <div className="flex flex-wrap items-center gap-2">
                                {(() => {
                                  const portalGenId = extractPortalGeneratedSiteId(
                                    selectedSite.siteUrl
                                  );
                                  if (portalGenId && onPlayPortalSite) {
                                    return (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onPlayPortalSite(portalGenId, selectedSite)
                                        }
                                        className="min-h-8 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-slate-950 bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-black cursor-pointer whitespace-nowrap"
                                      >
                                        <Play
                                          className="w-3.5 h-3.5 fill-slate-950"
                                          aria-hidden="true"
                                        />
                                        <span>הפעל ובדוק בפורטל</span>
                                      </button>
                                    );
                                  }
                                  return (
                                    <a
                                      href={selectedSite.siteUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="min-h-8 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-slate-950 bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-black whitespace-nowrap"
                                    >
                                      <span>בדיקת האתר</span>
                                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                    </a>
                                  );
                                })()}

                                <input
                                  ref={inspectorImageInputRef}
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) =>
                                    void handleInspectorComputerImageUpload(e, selectedSite)
                                  }
                                  className="sr-only"
                                />
                                <button
                                  type="button"
                                  disabled={previewActionSiteId === selectedSite.id}
                                  onClick={() => inspectorImageInputRef.current?.click()}
                                  className="min-h-8 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-slate-300 bg-white hover:border-slate-950 text-slate-800 text-xs font-bold cursor-pointer whitespace-nowrap disabled:opacity-50"
                                >
                                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>
                                    {previewActionSiteId === selectedSite.id
                                      ? 'מעלה...'
                                      : 'העלאת תמונה מהמחשב'}
                                  </span>
                                </button>

                                <button
                                  type="button"
                                  disabled={previewActionSiteId === selectedSite.id}
                                  onClick={() =>
                                    void handleQuickGenerateAndSaveSitePreview(selectedSite)
                                  }
                                  className="min-h-8 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 text-xs font-bold cursor-pointer whitespace-nowrap disabled:opacity-50"
                                >
                                  <CloudUpload className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>שמור עטיפת נושא לענן</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* צעד ב׳: החלטת אישור ונראות */}
                        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
                          <span className="block text-xs font-black text-slate-900">
                            2. החלטת אישור ונראות בפורטל
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            {selectedSite.status !== 'מאושר' && (
                              <button
                                type="button"
                                disabled={isWorking}
                                onClick={() => requestChangeSiteStatus(selectedSite, 'מאושר')}
                                className="min-h-9 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border-2 border-slate-950 bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs font-black cursor-pointer whitespace-nowrap"
                              >
                                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                                <span>אשר לפרסום בפורטל</span>
                              </button>
                            )}
                            {selectedSite.status !== 'ממתין' && (
                              <button
                                type="button"
                                disabled={isWorking}
                                onClick={() => requestChangeSiteStatus(selectedSite, 'ממתין')}
                                className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 text-xs font-bold cursor-pointer whitespace-nowrap"
                              >
                                <span>העבר להמתנה</span>
                              </button>
                            )}
                            {selectedSite.status !== 'נדחה' && (
                              <button
                                type="button"
                                disabled={isWorking}
                                onClick={() => requestChangeSiteStatus(selectedSite, 'נדחה')}
                                className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 text-xs font-bold cursor-pointer whitespace-nowrap"
                              >
                                <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>דחה / הסתר</span>
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={isWorking}
                              onClick={() => requestToggleFeatured(selectedSite)}
                              className={`min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer whitespace-nowrap ${
                                selectedSite.isFeatured
                                  ? 'bg-amber-400 border-slate-950 text-slate-950'
                                  : 'bg-white border-slate-300 text-slate-800 hover:border-slate-950'
                              }`}
                            >
                              <Star
                                className={`w-3.5 h-3.5 ${
                                  selectedSite.isFeatured ? 'fill-slate-950' : ''
                                }`}
                                aria-hidden="true"
                              />
                              <span>
                                {selectedSite.isFeatured
                                  ? 'מוצג כאתר נבחר (הסר)'
                                  : 'סמן כנבחר בדף הראשי'}
                              </span>
                            </button>
                          </div>
                        </div>

                        {/* צעד ג׳: ניהול כרטיסיית פרסום ומשובים */}
                        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
                          <span className="block text-xs font-black text-slate-900">
                            3. עריכת כרטיסיית הפרסום, משובים ומחיקה
                          </span>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => onOpenSiteManager?.(selectedSite, 'details')}
                                className="min-h-9 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-950 bg-slate-950 text-white hover:bg-slate-800 text-xs font-bold cursor-pointer whitespace-nowrap"
                              >
                                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>עריכת פרטי כרטיסייה ותמונה</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenSiteManager?.(selectedSite, 'feedbacks')}
                                className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:border-slate-950 text-slate-800 text-xs font-bold cursor-pointer whitespace-nowrap"
                              >
                                <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>ניהול משובים</span>
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => requestDeleteSite(selectedSite)}
                              className="min-h-9 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer whitespace-nowrap"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>מחיקת אתר</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* כלים: מורשי עריכה */}
              {activeNode === 'tools:editors' && (
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
                  {isSuperAdmin && (
                    <form
                      onSubmit={requestAddEditor}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3"
                    >
                      <label
                        htmlFor="new-editor-email"
                        className="block text-xs sm:text-sm font-bold text-slate-900"
                      >
                        הוספת כתובת אימייל לרשימת מורשי העריכה
                      </label>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          id="new-editor-email"
                          type="email"
                          dir="ltr"
                          required
                          value={newEditorEmail}
                          onChange={(e) => setNewEditorEmail(e.target.value)}
                          placeholder="student@edu-haifa.org.il"
                          className="flex-1 min-w-[220px] min-h-10 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm outline-none focus:border-slate-950"
                        />
                        <button
                          type="submit"
                          disabled={isWorking}
                          className="min-h-10 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border-2 border-slate-950 bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs sm:text-sm font-black cursor-pointer whitespace-nowrap"
                        >
                          <UserPlus className="w-4 h-4" aria-hidden="true" />
                          <span>הוסף מורשה</span>
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="rounded-xl border border-slate-200 divide-y divide-slate-200 overflow-hidden">
                    {editors.map((ed) => (
                      <div
                        key={ed.email}
                        className="flex items-center justify-between gap-3 px-4 py-3 bg-white"
                      >
                        <div className="min-w-0">
                          <div className="font-mono text-sm font-bold text-slate-950 truncate" dir="ltr">
                            {ed.email}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {ed.role === 'super_admin'
                              ? 'סופר אדמין (קבוע)'
                              : 'מורשה עריכה'}
                          </div>
                        </div>
                        {isSuperAdmin && ed.role !== 'super_admin' && (
                          <button
                            type="button"
                            onClick={() => requestRemoveEditor(ed)}
                            className="min-h-8 inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>הסר</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* כלים: CSV ותמונות מרוכז */}
              {activeNode === 'tools:csv-media' && (
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                  <input
                    ref={csvInputRef}
                    type="file"
                    accept=".csv,text/csv"
                    onChange={(e) => void handleCsvFileSelected(e)}
                    className="sr-only"
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                      <div className="flex items-center gap-2 text-sm font-black text-slate-950">
                        <FileSpreadsheet className="w-5 h-5 text-blue-700" aria-hidden="true" />
                        <span>ייבוא וגיבוי קובצי CSV</span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        ניתן לייצא גיבוי מלא של כל האתרים, או לייבא טבלת CSV עם עמודות title ו-siteUrl.
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={handleExportCsvBackup}
                          className="min-h-9 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:border-slate-950 text-xs font-bold text-slate-800 cursor-pointer"
                        >
                          <Download className="w-4 h-4" aria-hidden="true" />
                          <span>ייצוא גיבוי CSV</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => csvInputRef.current?.click()}
                          className="min-h-9 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-950 bg-slate-950 text-white hover:bg-slate-800 text-xs font-bold cursor-pointer"
                        >
                          <Upload className="w-4 h-4" aria-hidden="true" />
                          <span>ייבוא מקובץ CSV</span>
                        </button>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                      <div className="flex items-center gap-2 text-sm font-black text-slate-950">
                        <ImagePlus className="w-5 h-5 text-indigo-700" aria-hidden="true" />
                        <span>השלמת תמונות שער מרוכזת</span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        אתרים שחסרה להם תמונת שער:{' '}
                        <strong className="tabular-nums text-slate-950">
                          {siteCounts.missingImage}
                        </strong>
                        . הפקה מרוכזת תשמור עטיפות נושא בענן או צילומי מסך אוטומטיים.
                      </p>
                      <button
                        type="button"
                        disabled={siteCounts.missingImage === 0 || isWorking}
                        onClick={requestBatchGenerateMissingPreviews}
                        className="min-h-9 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg border-2 border-slate-950 bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-black cursor-pointer disabled:opacity-50"
                      >
                        <CloudUpload className="w-4 h-4" aria-hidden="true" />
                        <span>
                          השלם תמונות לחסרים ({siteCounts.missingImage})
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* כלים: פריסה ל-GitHub */}
              {activeNode === 'tools:deploy' && (
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                  <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-black text-slate-950">
                        <KeyRound className="w-5 h-5 text-amber-600" aria-hidden="true" />
                        <span>הגדרת FIREBASE_APPLET_CONFIG ל-GitHub Pages</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowSecretJson((prev) => !prev)}
                          className="min-h-8 inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-slate-300 bg-white text-xs font-bold cursor-pointer"
                        >
                          {showSecretJson ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>הסתר</span>
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>הצג JSON</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={!firebaseSecretJson}
                          onClick={() => void handleCopyFirebaseSecret()}
                          className="min-h-8 inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-slate-950 text-lime-300 text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{copiedSecret ? 'הועתק!' : 'העתק'}</span>
                        </button>
                      </div>
                    </div>
                    <pre
                      dir="ltr"
                      className="p-3 rounded-lg bg-slate-950 text-slate-100 text-xs font-mono overflow-x-auto"
                    >
                      {showSecretJson
                        ? firebaseSecretJson || 'לא נמצאה תצורת Firebase פעילה'
                        : maskedFirebaseSecretJson || 'לא נמצאה תצורת Firebase פעילה'}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* מודאל אישור פעולה */}
      {pendingConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            e.stopPropagation();
            if (!isWorking) setPendingConfirm(null);
          }}
          className="fixed inset-0 z-[90] bg-slate-950/75 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border-2 border-slate-950 bg-white p-5 sm:p-6 shadow-[6px_6px_0px_#020617] space-y-4 text-right"
          >
            <h3 className="font-display text-lg font-black text-slate-950">
              {pendingConfirm.title}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              {pendingConfirm.description}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isWorking}
                onClick={() => setPendingConfirm(null)}
                className="min-h-9 px-4 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-bold cursor-pointer"
              >
                ביטול
              </button>
              <button
                type="button"
                disabled={isWorking}
                onClick={() => void executeConfirmedAction()}
                className={`min-h-9 px-4 py-1.5 rounded-lg text-xs font-black cursor-pointer disabled:opacity-50 ${
                  pendingConfirm.isDestructive
                    ? 'bg-rose-600 hover:bg-rose-700 text-white'
                    : 'bg-lime-400 hover:bg-lime-300 border-2 border-slate-950 text-slate-950'
                }`}
              >
                {isWorking ? 'מבצע...' : pendingConfirm.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* מודאל יצירה/עריכה מוגדל של פרומפט (שלב 1) */}
      {promptModalMode && isAuthorized && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-prompt-edit-modal-title"
          onClick={(e) => {
            e.stopPropagation();
            if (e.target === e.currentTarget && !isWorking) {
              setPromptModalMode(null);
              setEditingAdminPrompt(null);
              setAdminPromptModalError(null);
            }
          }}
          className="fixed inset-0 z-[75] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5"
        >
          <form
            onSubmit={handleSaveAdminPromptEdit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl h-[92vh] flex flex-col bg-[#101b22] text-white border-2 border-cyan-400 rounded-2xl shadow-[8px_8px_0px_#a3e635] p-4 sm:p-6 gap-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800 shrink-0">
              <div>
                <h3
                  id="admin-prompt-edit-modal-title"
                  className="font-display text-lg font-black text-white"
                >
                  {promptModalMode === 'create'
                    ? 'הוספת פרומפט חדש לשלב 1'
                    : `עריכת פרומפט · ${editingAdminPrompt?.promptName || ''}`}
                </h3>
              </div>
              <button
                type="button"
                disabled={isWorking}
                aria-label="סגירת חלון הפרומפט"
                onClick={() => {
                  setPromptModalMode(null);
                  setEditingAdminPrompt(null);
                  setAdminPromptModalError(null);
                }}
                className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {adminPromptModalError && (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-xl border border-rose-500 bg-rose-950/80 text-rose-100 text-xs sm:text-sm shrink-0"
              >
                {adminPromptModalError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 bg-[#0b1116] border border-slate-800 rounded-xl p-3.5 shrink-0">
              <div className="sm:col-span-3 space-y-1">
                <label
                  htmlFor="admin-edit-creation-type"
                  className="block text-xs font-bold text-cyan-300"
                >
                  סוג היצירה *
                </label>
                <select
                  id="admin-edit-creation-type"
                  value={adminPromptForm.creationType}
                  onChange={(e) =>
                    setAdminPromptForm((prev) => ({
                      ...prev,
                      creationType: e.target.value as MagicCreationType,
                    }))
                  }
                  className="w-full min-h-9 px-3 py-1.5 rounded-lg bg-[#101b22] border border-slate-700 text-sm font-bold text-white outline-none"
                >
                  {MAGIC_CREATION_TRACKS.map((track) => (
                    <option key={track.id} value={track.id}>
                      {track.shortLabel}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-4 space-y-1">
                <label
                  htmlFor="admin-edit-prompt-name"
                  className="block text-xs font-bold text-cyan-300"
                >
                  שם הפרומפט *
                </label>
                <input
                  id="admin-edit-prompt-name"
                  type="text"
                  required
                  maxLength={140}
                  value={adminPromptForm.promptName}
                  onChange={(e) =>
                    setAdminPromptForm((prev) => ({ ...prev, promptName: e.target.value }))
                  }
                  className="w-full min-h-9 px-3 py-1.5 rounded-lg bg-[#101b22] border border-slate-700 text-sm font-bold text-white outline-none"
                />
              </div>

              <div className="sm:col-span-5 space-y-1">
                <label
                  htmlFor="admin-edit-game-name"
                  className="block text-xs font-bold text-cyan-300"
                >
                  שם היצירה / האתר *
                </label>
                <input
                  id="admin-edit-game-name"
                  type="text"
                  required
                  maxLength={120}
                  value={adminPromptForm.gameName}
                  onChange={(e) =>
                    setAdminPromptForm((prev) => ({ ...prev, gameName: e.target.value }))
                  }
                  className="w-full min-h-9 px-3 py-1.5 rounded-lg bg-[#101b22] border border-slate-700 text-sm font-bold text-white outline-none"
                />
              </div>

              <div className="sm:col-span-3 space-y-1">
                <label
                  htmlFor="admin-edit-creator-name"
                  className="block text-xs font-bold text-cyan-300"
                >
                  שם פרטי ליוצר *
                </label>
                <input
                  id="admin-edit-creator-name"
                  type="text"
                  required
                  maxLength={35}
                  value={adminPromptForm.creatorFirstName}
                  onChange={(e) =>
                    setAdminPromptForm((prev) => ({
                      ...prev,
                      creatorFirstName: e.target.value,
                    }))
                  }
                  className="w-full min-h-9 px-3 py-1.5 rounded-lg bg-[#101b22] border border-slate-700 text-sm font-bold text-white outline-none"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label
                  htmlFor="admin-edit-class-name"
                  className="block text-xs font-bold text-cyan-300"
                >
                  כיתה *
                </label>
                <input
                  id="admin-edit-class-name"
                  type="text"
                  required
                  maxLength={20}
                  value={adminPromptForm.className}
                  onChange={(e) =>
                    setAdminPromptForm((prev) => ({ ...prev, className: e.target.value }))
                  }
                  className="w-full min-h-9 px-3 py-1.5 rounded-lg bg-[#101b22] border border-slate-700 text-sm font-bold text-white outline-none"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label
                  htmlFor="admin-edit-status"
                  className="block text-xs font-bold text-cyan-300"
                >
                  סטטוס
                </label>
                <select
                  id="admin-edit-status"
                  value={adminPromptForm.productionStatus}
                  onChange={(e) =>
                    setAdminPromptForm((prev) => ({
                      ...prev,
                      productionStatus: e.target.value === 'הופק' ? 'הופק' : 'ממתין',
                    }))
                  }
                  className="w-full min-h-9 px-3 py-1.5 rounded-lg bg-[#101b22] border border-slate-700 text-sm font-bold text-white outline-none"
                >
                  <option value="ממתין">ממתין להפקה</option>
                  <option value="הופק">הופק לאתר</option>
                </select>
              </div>

              <div className="sm:col-span-5 space-y-1">
                <label
                  htmlFor="admin-edit-site-url"
                  className="block text-xs font-bold text-cyan-300"
                >
                  קישור לתוצר (אופציונלי)
                </label>
                <input
                  id="admin-edit-site-url"
                  type="url"
                  dir="ltr"
                  maxLength={500}
                  value={adminPromptForm.createdSiteUrl}
                  onChange={(e) =>
                    setAdminPromptForm((prev) => ({
                      ...prev,
                      createdSiteUrl: e.target.value,
                    }))
                  }
                  placeholder="https://..."
                  className="w-full min-h-9 px-3 py-1.5 rounded-lg bg-[#101b22] border border-slate-700 text-xs font-mono text-white outline-none"
                />
              </div>
            </div>

            <div className="flex-1 min-h-0 flex flex-col gap-1.5">
              <label
                htmlFor="admin-edit-prompt-text"
                className="text-xs sm:text-sm font-black text-lime-300"
              >
                טקסט הפרומפט המלא *
              </label>
              <textarea
                id="admin-edit-prompt-text"
                required
                maxLength={12000}
                value={adminPromptForm.promptText}
                onChange={(e) =>
                  setAdminPromptForm((prev) => ({
                    ...prev,
                    promptText: e.target.value,
                    isManualEdited: true,
                  }))
                }
                className="flex-1 min-h-[180px] w-full p-4 rounded-xl bg-[#0b1116] border border-slate-700 focus:border-cyan-400 text-slate-100 text-sm leading-relaxed focus:outline-none resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                disabled={isWorking}
                onClick={() => {
                  setPromptModalMode(null);
                  setEditingAdminPrompt(null);
                }}
                className="min-h-10 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-bold cursor-pointer"
              >
                ביטול
              </button>
              <button
                type="submit"
                disabled={isWorking}
                className="min-h-10 inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-lime-400 hover:bg-lime-300 text-slate-950 border-2 border-slate-950 text-xs sm:text-sm font-black cursor-pointer disabled:opacity-60"
              >
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {promptModalMode === 'create'
                    ? isWorking
                      ? 'מוסיף...'
                      : 'הוספת פרומפט למאגר'
                    : isWorking
                      ? 'שומר...'
                      : 'שמירת שינויים'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* מודאל העברה משלב 1 לתור האישור בשלב 2 (כולל העלאת תמונה מהמחשב) */}
      {pendingCanvasSite && isAuthorized && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="canvas-pending-site-title"
          onClick={(e) => {
            e.stopPropagation();
            if (e.target === e.currentTarget && !isWorking) {
              setPendingCanvasSite(null);
              setCanvasSiteModalError(null);
            }
          }}
          className="fixed inset-0 z-[80] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
        >
          <form
            onSubmit={handleApproveAddCanvasSite}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white border-2 border-slate-950 rounded-2xl shadow-[8px_8px_0px_#4f46e5] p-5 sm:p-6 space-y-4 text-slate-900"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-indigo-700">
                  <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>מעבר משלב 1 לשלב 2 · תור אישור אתרים</span>
                </div>
                <h3
                  id="canvas-pending-site-title"
                  className="font-display text-lg sm:text-xl font-black text-slate-950 mt-0.5"
                >
                  העברת התוצר לרשימת הממתינים לאישור
                </h3>
              </div>
              <button
                type="button"
                disabled={isWorking}
                aria-label="סגירת חלון ההעברה"
                onClick={() => {
                  setPendingCanvasSite(null);
                  setCanvasSiteModalError(null);
                }}
                className="w-9 h-9 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700 inline-flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {canvasSiteModalError && (
              <div
                role="alert"
                className="p-3 rounded-xl border border-rose-400 bg-rose-50 text-rose-950 text-xs sm:text-sm"
              >
                {canvasSiteModalError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-12 space-y-1">
                <label
                  htmlFor="canvas-pending-site-url"
                  className="block text-xs font-extrabold text-slate-800"
                >
                  קישור האתר שנוצר *
                </label>
                <input
                  id="canvas-pending-site-url"
                  type="url"
                  dir="ltr"
                  required
                  maxLength={500}
                  value={pendingCanvasSite.siteUrl}
                  onChange={(e) =>
                    setPendingCanvasSite((prev) =>
                      prev ? { ...prev, siteUrl: e.target.value } : prev
                    )
                  }
                  placeholder="https://gemini.google.com/share/... או https://sites.google.com/..."
                  className="w-full min-h-10 px-3 py-2 rounded-lg border border-slate-300 focus:border-indigo-600 bg-slate-50 text-xs sm:text-sm font-mono outline-none"
                />
              </div>

              <div className="sm:col-span-6 space-y-1">
                <label
                  htmlFor="canvas-pending-site-title"
                  className="block text-xs font-bold text-slate-700"
                >
                  שם האתר / היצירה *
                </label>
                <input
                  id="canvas-pending-site-title"
                  type="text"
                  required
                  maxLength={120}
                  value={pendingCanvasSite.title}
                  onChange={(e) =>
                    setPendingCanvasSite((prev) =>
                      prev ? { ...prev, title: e.target.value } : prev
                    )
                  }
                  className="w-full min-h-9 px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-bold outline-none"
                />
              </div>

              <div className="sm:col-span-3 space-y-1">
                <label
                  htmlFor="canvas-pending-site-creator"
                  className="block text-xs font-bold text-slate-700"
                >
                  יוצר/ת *
                </label>
                <input
                  id="canvas-pending-site-creator"
                  type="text"
                  required
                  maxLength={35}
                  value={pendingCanvasSite.creatorFirstName}
                  onChange={(e) =>
                    setPendingCanvasSite((prev) =>
                      prev ? { ...prev, creatorFirstName: e.target.value } : prev
                    )
                  }
                  className="w-full min-h-9 px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-bold outline-none"
                />
              </div>

              <div className="sm:col-span-3 space-y-1">
                <label
                  htmlFor="canvas-pending-site-class"
                  className="block text-xs font-bold text-slate-700"
                >
                  כיתה *
                </label>
                <input
                  id="canvas-pending-site-class"
                  type="text"
                  required
                  maxLength={30}
                  value={pendingCanvasSite.className}
                  onChange={(e) =>
                    setPendingCanvasSite((prev) =>
                      prev ? { ...prev, className: e.target.value } : prev
                    )
                  }
                  className="w-full min-h-9 px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-bold outline-none"
                />
              </div>

              <div className="sm:col-span-12 space-y-1.5">
                <span className="block text-xs font-bold text-slate-700">
                  תוויות הכרטיסייה *
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {SITE_TAGS.map((tag) => {
                    const active = pendingCanvasSite.tags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => togglePendingCanvasTag(tag)}
                        className={`min-h-8 px-2.5 py-1 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                          active
                            ? 'bg-slate-950 text-lime-300 border-slate-950'
                            : 'bg-slate-100 text-slate-700 border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-12 space-y-1">
                <label
                  htmlFor="canvas-pending-site-desc"
                  className="block text-xs font-bold text-slate-700"
                >
                  תיאור קצר לכרטיסייה
                </label>
                <textarea
                  id="canvas-pending-site-desc"
                  rows={2}
                  maxLength={1500}
                  value={pendingCanvasSite.description}
                  onChange={(e) =>
                    setPendingCanvasSite((prev) =>
                      prev ? { ...prev, description: e.target.value } : prev
                    )
                  }
                  className="w-full p-2.5 rounded-lg border border-slate-300 text-xs sm:text-sm outline-none"
                />
              </div>

              <div className="sm:col-span-12 p-3 rounded-xl border border-slate-200 bg-slate-50 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                <div className="sm:col-span-5 aspect-video rounded-lg overflow-hidden border border-slate-300 bg-slate-900">
                  <SitePreviewMedia
                    title={pendingCanvasSite.title || 'יצירה חדשה'}
                    creatorsText={pendingCanvasSite.creatorFirstName}
                    grade={pendingCanvasSite.className}
                    primaryTag={pendingCanvasSite.tags[0] || 'משחקים'}
                    siteUrl={pendingCanvasSite.siteUrl}
                    imageUrl={pendingCanvasSite.imageUrl}
                    variant="admin-preview"
                    onResolvedSourceChange={({ kind }) => setCanvasPreviewKind(kind)}
                  />
                </div>
                <div className="sm:col-span-7 space-y-2">
                  <div className="text-xs font-bold text-slate-800">
                    תמונת שער (
                    {canvasPreviewKind === 'saved'
                      ? 'תמונה מותאמת'
                      : canvasPreviewKind === 'screenshot'
                        ? 'צילום מסך'
                        : 'עטיפת נושא חכמה'}
                    )
                  </div>
                  <input
                    ref={canvasImageInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleCanvasImageSelected(e)}
                    className="sr-only"
                  />
                  <input
                    type="url"
                    dir="ltr"
                    maxLength={500}
                    value={pendingCanvasSite.imageUrl}
                    onChange={(e) =>
                      setPendingCanvasSite((prev) =>
                        prev ? { ...prev, imageUrl: e.target.value } : prev
                      )
                    }
                    placeholder="https://... (אופציונלי)"
                    className="w-full min-h-8 px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-mono outline-none"
                  />
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isGeneratingFormPreview}
                      onClick={() => canvasImageInputRef.current?.click()}
                      className="min-h-8 inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-950 bg-lime-400 text-slate-950 text-xs font-black hover:bg-lime-300 cursor-pointer disabled:opacity-50"
                    >
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isGeneratingFormPreview ? 'מעלה...' : 'העלאה מהמחשב'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isGeneratingFormPreview || !pendingCanvasSite.siteUrl.trim()}
                      onClick={handleApplyScreenshotToCanvasForm}
                      className="min-h-8 inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 bg-white text-slate-800 text-xs font-bold hover:bg-slate-100 cursor-pointer disabled:opacity-50"
                    >
                      <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>צילום מסך</span>
                    </button>
                    <button
                      type="button"
                      disabled={isGeneratingFormPreview}
                      onClick={() => void handleGenerateAndUploadForCanvasForm()}
                      className="min-h-8 inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-indigo-200 bg-indigo-50 text-indigo-900 text-xs font-bold hover:bg-indigo-100 cursor-pointer disabled:opacity-50"
                    >
                      <CloudUpload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>עטיפת נושא לענן</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
              <span className="text-xs font-semibold text-amber-800">
                יישמר בסטטוס: ממתין לאישור (שלב 2)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isWorking}
                  onClick={() => {
                    setPendingCanvasSite(null);
                    setCanvasSiteModalError(null);
                  }}
                  className="min-h-9 px-4 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-bold cursor-pointer"
                >
                  ביטול
                </button>
                <button
                  type="submit"
                  disabled={isWorking || isGeneratingFormPreview}
                  className="min-h-9 inline-flex items-center gap-1.5 px-5 py-1.5 rounded-lg border-2 border-slate-950 bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs sm:text-sm font-black cursor-pointer disabled:opacity-60"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{isWorking ? 'מעביר...' : 'העבר לממתינים לאישור'}</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
