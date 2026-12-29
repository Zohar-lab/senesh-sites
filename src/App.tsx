import React, { useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  FileText,
  Gamepad2,
  Globe,
  Info,
  LayoutGrid,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import heroShowcaseImg from './assets/images/hero_sites_showcase_1795618553325.jpg';
import { AdminDashboardPage } from './components/admin/AdminDashboardPage';
import { GuideInfoButton } from './components/GuideInfoButton';
import { PortalGuideModal } from './components/PortalGuideModal';
import { PortalSitePlayer } from './components/PortalSitePlayer';
import {
  SiteAdminEditModal,
  SiteAdminSavePayload,
} from './components/SiteAdminEditModal';
import { SiteCard } from './components/SiteCard';
import { SitesCatalogPage } from './components/SitesCatalogPage';
import { SiteShowcaseModal } from './components/SiteShowcaseModal';
import {
  mapSiteStatusToWorkflow,
  StudentLibraryView,
} from './components/student/StudentLibraryView';
import { StudentPortalShell } from './components/student/StudentPortalShell';
import { StudentPromptWizard } from './components/student/StudentPromptWizard';
import { SubmitSiteModal } from './components/SubmitSiteModal';
import { DEMO_SITES, INITIAL_DEMO_FEEDBACK } from './data/mockSites';
import { GuideSectionId } from './data/portalGuide';
import { firebaseConfigError, isFirebaseConfigured } from './services/firebaseApp';
import {
  addFeedbackToFirestore,
  checkEditorAuthorization,
  createSiteInFirestore,
  deleteFeedbackFromFirestore,
  deleteGeneratedSiteInFirestore,
  deleteSiteInFirestore,
  subscribeAllPromptsForAdmin,
  subscribeAllSitesForAdmin,
  subscribeApprovedSites,
  subscribeFeedbacks,
  subscribeUserOwnedSites,
  subscribeUserPrompts,
  syncGeneratedSiteStatusInFirestore,
  updateFeedbackInFirestore,
  updateSiteInFirestore,
} from './services/firestorePortal';
import {
  formatGoogleAuthError,
  googleSignIn,
  initAuth,
  isOrgAccountEmail,
  isSuperAdminEmail,
  logout,
} from './services/googleAuth';
import {
  PortalPage,
  SavedGamePromptItem,
  SiteFeedback,
  SiteStatus,
  StudentSiteItem,
} from './types/portal';
import {
  extractPortalGeneratedSiteId,
  sanitizeStudentDisplayName,
  sortSites,
} from './utils/portalUtils';

interface AdminPopupAlert {
  id: string;
  kind: 'site' | 'prompt';
  title: string;
  subtitle: string;
  targetTab: 'sites' | 'prompts';
}

function resolveRouteFromHash(): { page: PortalPage; playSiteId: string | null } {
  if (typeof window === 'undefined') return { page: 'home', playSiteId: null };
  const rawHash = window.location.hash.replace(/^#\/?/, '');
  const lower = rawHash.toLowerCase();
  const pathname = window.location.pathname.toLowerCase();

  if (pathname.endsWith('/admin') || lower === 'admin' || lower.startsWith('admin/')) {
    return { page: 'admin', playSiteId: null };
  }
  if (lower === 'library' || lower.startsWith('library/')) {
    return { page: 'library', playSiteId: null };
  }
  if (lower === 'sites' || lower.startsWith('sites/')) {
    return { page: 'sites', playSiteId: null };
  }
  if (lower === 'generator' || lower.startsWith('generator/')) {
    return { page: 'generator', playSiteId: null };
  }
  const playMatch = rawHash.match(/^play\/([a-zA-Z0-9_-]{3,128})(?:[/?#]|$)/i);
  if (playMatch?.[1]) {
    return { page: 'play', playSiteId: playMatch[1] };
  }
  return { page: 'home', playSiteId: null };
}

function formatFirestoreLoadError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  let detail = raw;
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed?.error) detail = parsed.error;
  } catch {
    // שימוש בהודעה המקורית אם אינה JSON
  }

  const lower = detail.toLowerCase();
  if (lower.includes('quota exceeded')) {
    return 'מכסת הקריאות היומית של Firestore הסתיימה להיום ותתאפס מחר.';
  }
  if (lower.includes('permission') || lower.includes('insufficient')) {
    return 'חסימת הרשאה בקריאה מ-Firestore. בדקו את כללי האבטחה או את אישור הדומיין.';
  }
  if (lower.includes('offline') || lower.includes('unavailable') || lower.includes('network')) {
    return 'לא הצלחנו להתחבר למסד הנתונים ב-Firestore. בדקו את החיבור לרשת ונסו שוב.';
  }
  return 'טעינת אתרי התלמידים מ-Firestore נכשלה זמנית. מוצגים בינתיים אתרי פתיחה לדוגמה.';
}

export default function App() {
  const initialRoute = resolveRouteFromHash();
  const [activePage, setActivePage] = useState<PortalPage>(initialRoute.page);
  const [playSiteId, setPlaySiteId] = useState<string | null>(initialRoute.playSiteId);
  const [activePlayerState, setActivePlayerState] = useState<{
    generatedSiteId: string;
    linkedSite: StudentSiteItem | null;
  } | null>(null);

  const [firestoreSites, setFirestoreSites] = useState<StudentSiteItem[]>([]);
  const [hasLoadedFirestore, setHasLoadedFirestore] = useState<boolean>(false);
  const [firestoreLoadError, setFirestoreLoadError] = useState<string | null>(null);
  const [subscriptionNonce, setSubscriptionNonce] = useState<number>(0);
  const [firestoreFeedbacks, setFirestoreFeedbacks] = useState<Record<string, SiteFeedback[]>>({});
  const [localDemoSites, setLocalDemoSites] = useState<StudentSiteItem[]>(() => DEMO_SITES);
  const [localDemoFeedbacks, setLocalDemoFeedbacks] = useState<Record<string, SiteFeedback[]>>(
    () => INITIAL_DEMO_FEEDBACK
  );

  const [activeSite, setActiveSite] = useState<StudentSiteItem | null>(null);
  const [isSubmitOpen, setIsSubmitOpen] = useState<boolean>(false);
  const [guideSectionId, setGuideSectionId] = useState<GuideSectionId | null>(null);

  // מצב Google Auth (Firebase Auth בלבד) + עמוד ניהול (/admin) + היצירות שלי
  const [isAuthReady, setIsAuthReady] = useState<boolean>(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);
  const [isAdminAuthorized, setIsAdminAuthorized] = useState<boolean>(false);
  const [adminAllSites, setAdminAllSites] = useState<StudentSiteItem[]>([]);
  const [siteManagerState, setSiteManagerState] = useState<{
    isOpen: boolean;
    site: StudentSiteItem | null;
    initialTab: 'details' | 'feedbacks';
  }>({
    isOpen: false,
    site: null,
    initialTab: 'details',
  });
  const [adminPopupAlerts, setAdminPopupAlerts] = useState<AdminPopupAlert[]>([]);
  const [authError, setAuthError] = useState<string | null>(null);
  const [studentPrompts, setStudentPrompts] = useState<SavedGamePromptItem[]>([]);
  const [isStudentPromptsLoading, setIsStudentPromptsLoading] = useState<boolean>(false);
  const [studentPromptsError, setStudentPromptsError] = useState<string | null>(null);
  const [userOwnedSites, setUserOwnedSites] = useState<StudentSiteItem[]>([]);
  const [promptToLoadInGenerator, setPromptToLoadInGenerator] =
    useState<SavedGamePromptItem | null>(null);

  const knownAdminSiteIdsRef = useRef<Set<string> | null>(null);
  const knownAdminPromptIdsRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    const onHashChange = () => {
      const next = resolveRouteFromHash();
      setActivePage(next.page);
      setPlaySiteId(next.playSiteId);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateTo = (page: PortalPage, sectionAnchor?: string) => {
    setActivePage(page);
    if (page !== 'play') {
      setPlaySiteId(null);
    }
    if (page === 'sites' || page === 'generator' || page === 'library' || page === 'admin') {
      window.location.hash = page;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    window.location.hash = sectionAnchor || 'top';
    if (sectionAnchor) {
      requestAnimationFrame(() => {
        document.getElementById(sectionAnchor)?.scrollIntoView({ behavior: 'smooth' });
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const unsubscribe = initAuth((user) => {
      setAuthUser(user);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // האזנה בזמן אמת ל-Firestore לקטלוג אתרי התלמידים המאושרים ולמשובים
  useEffect(() => {
    if (!isAuthReady) return;
    if (!isFirebaseConfigured) {
      setFirestoreLoadError(null);
      setHasLoadedFirestore(true);
      return;
    }

    setFirestoreLoadError(null);

    const unsubSites = subscribeApprovedSites(
      (loaded) => {
        setFirestoreSites(loaded);
        setFirestoreLoadError(null);
        setHasLoadedFirestore(true);
      },
      (err) => {
        setFirestoreLoadError(formatFirestoreLoadError(err));
        setHasLoadedFirestore(true);
      }
    );

    const unsubFeedbacks = subscribeFeedbacks(
      (grouped) => {
        setFirestoreFeedbacks(grouped);
      },
      () => {
        // שמירה על תצוגה נקייה אם יש מגבלת רשת
      }
    );

    return () => {
      unsubSites();
      unsubFeedbacks();
    };
  }, [isAuthReady, subscriptionNonce]);

  // בדיקה האם המשתמש המחובר הוא מנהל / עורך מורשה (כפתורי ניהול מוצגים רק לאחר זיהוי מורשה)
  useEffect(() => {
    if (!isFirebaseConfigured || !authUser?.uid || !authUser?.email) {
      setIsAdminAuthorized(false);
      return;
    }

    const normalizedEmail = authUser.email.trim().toLowerCase();
    let cancelled = false;

    void (async () => {
      try {
        const allowed =
          Boolean(authUser.emailVerified && isSuperAdminEmail(normalizedEmail)) ||
          (await checkEditorAuthorization(normalizedEmail));
        if (cancelled) return;
        setIsAdminAuthorized(allowed);
      } catch {
        if (!cancelled) {
          setIsAdminAuthorized(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authUser]);

  // האזנה לפרומפטים ולאתרים המקושרים של המשתמש המחובר עבור "ספריית הפרומטים והאתרים שלי"
  useEffect(() => {
    if (!isFirebaseConfigured || !authUser?.uid) {
      setStudentPrompts([]);
      setUserOwnedSites([]);
      setIsStudentPromptsLoading(false);
      setStudentPromptsError(null);
      return;
    }

    setIsStudentPromptsLoading(true);
    setStudentPromptsError(null);

    const unsubPrompts = subscribeUserPrompts(
      authUser.uid,
      (items) => {
        setStudentPrompts(items);
        setIsStudentPromptsLoading(false);
        setStudentPromptsError(null);
      },
      (err) => {
        setIsStudentPromptsLoading(false);
        setStudentPromptsError(formatFirestoreLoadError(err));
      }
    );

    const unsubOwnedSites = subscribeUserOwnedSites(
      authUser.uid,
      (owned) => {
        setUserOwnedSites(owned);
      },
      () => {
        // תמיכה אחורה אם כללי האבטחה ב-Firestore טרם עודכנו ל-ownerUid
      }
    );

    return () => {
      unsubPrompts();
      unsubOwnedSites();
    };
  }, [authUser?.uid, subscriptionNonce]);

  // האזנה בזמן אמת בחשבון המנהל והקפצת התראה על הוספת אתר או פרומפט חדש
  useEffect(() => {
    if (!isFirebaseConfigured || !isAdminAuthorized) {
      knownAdminSiteIdsRef.current = null;
      knownAdminPromptIdsRef.current = null;
      setAdminPopupAlerts([]);
      setAdminAllSites([]);
      return;
    }

    const pushAlerts = (incoming: AdminPopupAlert[]) => {
      if (incoming.length === 0) return;
      setAdminPopupAlerts((prev) => {
        const existingIds = new Set(prev.map((a) => a.id));
        const uniqueIncoming = incoming.filter((a) => !existingIds.has(a.id));
        return [...uniqueIncoming, ...prev].slice(0, 6);
      });
    };

    const unsubAdminSites = subscribeAllSitesForAdmin(
      (allSites, hasPendingWrites) => {
        setAdminAllSites(allSites);
        const nextIds = new Set(allSites.map((s) => s.id));
        if (knownAdminSiteIdsRef.current === null) {
          knownAdminSiteIdsRef.current = nextIds;
          const pendingSites = allSites.filter((s) => s.status === 'ממתין');
          if (pendingSites.length > 0) {
            pushAlerts([
              {
                id: 'pending-sites-summary',
                kind: 'site',
                title:
                  pendingSites.length === 1
                    ? `אתר ממתין לאישור: "${pendingSites[0].title}"`
                    : `${pendingSites.length} אתרים ממתינים לאישור בפורטל`,
                subtitle:
                  pendingSites.length === 1
                    ? `יוצרים: ${pendingSites[0].creators.join(', ')} · כיתה ${pendingSites[0].grade}`
                    : `האחרון שנוסף: "${pendingSites[0].title}"`,
                targetTab: 'sites',
              },
            ]);
          }
          return;
        }

        if (hasPendingWrites) {
          return;
        }

        const prevIds = knownAdminSiteIdsRef.current;
        const addedSites = allSites.filter((s) => !prevIds.has(s.id));
        knownAdminSiteIdsRef.current = nextIds;

        if (addedSites.length > 0) {
          pushAlerts(
            addedSites.slice(0, 3).map((site) => ({
              id: `new-site-${site.id}`,
              kind: 'site' as const,
              title: `אתר חדש נוסף: "${site.title}"`,
              subtitle: `יוצרים: ${site.creators.join(', ')} · סטטוס: ${site.status}`,
              targetTab: 'sites' as const,
            }))
          );
        }
      },
      () => {
        // שמירה על יציבות אם חסרה הרשאת מנהל זמנית
      }
    );

    const unsubAdminPrompts = subscribeAllPromptsForAdmin(
      (allPrompts, hasPendingWrites) => {
        const nextIds = new Set(allPrompts.map((p) => p.id));
        if (knownAdminPromptIdsRef.current === null) {
          knownAdminPromptIdsRef.current = nextIds;
          const waitingPrompts = allPrompts.filter((p) => p.productionStatus === 'ממתין');
          if (waitingPrompts.length > 0) {
            pushAlerts([
              {
                id: 'waiting-prompts-summary',
                kind: 'prompt',
                title:
                  waitingPrompts.length === 1
                    ? `פרומפט ממתין להפקה: "${waitingPrompts[0].promptName}"`
                    : `${waitingPrompts.length} פרומפטים ממתינים להפקה`,
                subtitle:
                  waitingPrompts.length === 1
                    ? `יוצר/ת: ${waitingPrompts[0].creatorFirstName} · כיתה ${waitingPrompts[0].className}`
                    : `האחרון שנוסף: "${waitingPrompts[0].promptName}"`,
                targetTab: 'prompts',
              },
            ]);
          }
          return;
        }

        if (hasPendingWrites) {
          return;
        }

        const prevIds = knownAdminPromptIdsRef.current;
        const addedPrompts = allPrompts.filter((p) => !prevIds.has(p.id));
        knownAdminPromptIdsRef.current = nextIds;

        if (addedPrompts.length > 0) {
          pushAlerts(
            addedPrompts.slice(0, 3).map((prompt) => ({
              id: `new-prompt-${prompt.id}`,
              kind: 'prompt' as const,
              title: `פרומפט חדש נוסף: "${prompt.promptName}"`,
              subtitle: `יוצר/ת: ${prompt.creatorFirstName} (${prompt.className})`,
              targetTab: 'prompts' as const,
            }))
          );
        }
      },
      () => {
        // שמירה על יציבות אם חסרה הרשאת מנהל זמנית
      }
    );

    return () => {
      unsubAdminSites();
      unsubAdminPrompts();
    };
  }, [isAdminAuthorized, subscriptionNonce]);

  const handleRetryFirestoreLoad = () => {
    if (!isFirebaseConfigured) return;
    setHasLoadedFirestore(false);
    setFirestoreLoadError(null);
    setSubscriptionNonce((prev) => prev + 1);
  };

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const user = await googleSignIn();
      setAuthUser(user);
    } catch (err) {
      const friendly = formatGoogleAuthError(err);
      setAuthError(friendly);
      throw err;
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await logout();
    setAuthUser(null);
    setIsAdminAuthorized(false);
    if (activePage === 'admin') {
      navigateTo('home');
    }
  };

  const handleOpenPromptInGenerator = (prompt: SavedGamePromptItem) => {
    setPromptToLoadInGenerator(prompt);
    navigateTo('generator');
  };

  const needsRevisionCount = useMemo(
    () =>
      userOwnedSites.filter(
        (site) => mapSiteStatusToWorkflow(site.status) === 'needs_revision'
      ).length,
    [userOwnedSites]
  );

  const myCreationsCount = useMemo(() => {
    const promptIds = new Set(studentPrompts.map((p) => p.id));
    let unlinkedOwnedCount = 0;
    for (const s of userOwnedSites) {
      if (!s.sourcePromptId || !promptIds.has(s.sourcePromptId)) {
        unlinkedOwnedCount += 1;
      }
    }
    return promptIds.size + unlinkedOwnedCount;
  }, [studentPrompts, userOwnedSites]);

  const isLoading = !hasLoadedFirestore;
  const usingDemoFallback = hasLoadedFirestore && firestoreSites.length === 0;
  const sites = usingDemoFallback ? localDemoSites : firestoreSites;

  const feedbackBySite = useMemo(() => {
    if (usingDemoFallback) {
      return { ...localDemoFeedbacks, ...firestoreFeedbacks };
    }
    return firestoreFeedbacks;
  }, [usingDemoFallback, localDemoFeedbacks, firestoreFeedbacks]);

  const resolvedActiveSite = useMemo(() => {
    if (!activeSite) return null;
    return [...adminAllSites, ...sites].find((s) => s.id === activeSite.id) || activeSite;
  }, [activeSite, adminAllSites, sites]);

  const resolvedManagedSite = useMemo(() => {
    if (!siteManagerState.site) return null;
    return (
      [...adminAllSites, ...sites].find((s) => s.id === siteManagerState.site?.id) ||
      siteManagerState.site
    );
  }, [siteManagerState.site, adminAllSites, sites]);

  // בדף הראשי מפרסמים אתרים נבחרים בלבד
  const homeFeaturedSites = useMemo(() => {
    const marked = sites.filter((s) => s.isFeatured);
    return sortSites(marked, 'newest');
  }, [sites]);

  const handleOpenSiteManager = (
    site: StudentSiteItem | null,
    initialTab: 'details' | 'feedbacks' = 'details'
  ) => {
    if (!isAdminAuthorized) return;
    setSiteManagerState({ isOpen: true, site, initialTab });
  };

  const handleAdminSaveSite = async (
    payload: SiteAdminSavePayload,
    existingSite: StudentSiteItem | null
  ) => {
    if (!isAdminAuthorized) return;

    if (isFirebaseConfigured) {
      const existsInFirestore = Boolean(
        existingSite &&
          (adminAllSites.some((s) => s.id === existingSite.id) ||
            firestoreSites.some((s) => s.id === existingSite.id))
      );

      if (existsInFirestore && existingSite) {
        await updateSiteInFirestore(existingSite.id, payload);
      } else {
        await createSiteInFirestore(
          payload,
          existingSite ? existingSite.id : undefined
        );
      }

      const linkedGenId =
        extractPortalGeneratedSiteId(payload.siteUrl) ||
        extractPortalGeneratedSiteId(existingSite?.siteUrl);
      if (linkedGenId) {
        const nextStatus: SiteStatus =
          payload.status === 'מאושר' || payload.status === 'נדחה'
            ? payload.status
            : 'ממתין';
        try {
          await syncGeneratedSiteStatusInFirestore(linkedGenId, nextStatus);
        } catch {
          // ממשיכים גם אם המסמך המקושר הוסר ידנית
        }
      }

      setAdminAllSites((prev) => prev);
      return;
    }

    if (existingSite) {
      setLocalDemoSites((prev) =>
        prev.map((s) => (s.id === existingSite.id ? { ...s, ...payload } : s))
      );
    } else {
      const newLocal: StudentSiteItem = {
        ...payload,
        id: `demo-custom-${Date.now()}`,
        isDemo: true,
      };
      setLocalDemoSites((prev) => [newLocal, ...prev]);
    }
  };

  const handleAdminDeleteSite = async (site: StudentSiteItem) => {
    if (!isAdminAuthorized) return;

    if (isFirebaseConfigured) {
      const existsInFirestore =
        adminAllSites.some((s) => s.id === site.id) ||
        firestoreSites.some((s) => s.id === site.id);
      if (existsInFirestore) {
        await deleteSiteInFirestore(site.id);
        const linkedGenId = extractPortalGeneratedSiteId(site.siteUrl);
        if (linkedGenId) {
          try {
            await deleteGeneratedSiteInFirestore(linkedGenId);
          } catch {
            // ממשיכים גם אם המסמך המקושר כבר נמחק
          }
        }
      }
    }

    setLocalDemoSites((prev) => prev.filter((s) => s.id !== site.id));
    if (activeSite?.id === site.id) {
      setActiveSite(null);
    }
  };

  const findLinkedSiteForGeneratedId = (generatedSiteId: string): StudentSiteItem | null => {
    const pool = [...adminAllSites, ...sites, ...userOwnedSites];
    return (
      pool.find((s) => extractPortalGeneratedSiteId(s.siteUrl) === generatedSiteId) || null
    );
  };

  const handlePlayPortalSite = (
    generatedSiteId: string,
    site?: StudentSiteItem | null
  ) => {
    const resolvedLinked = site || findLinkedSiteForGeneratedId(generatedSiteId);
    setActivePlayerState({
      generatedSiteId,
      linkedSite: resolvedLinked,
    });
  };

  const handleAddFeedback = async (newItem: Omit<SiteFeedback, 'id' | 'createdAt'>) => {
    const existsInFirestore =
      firestoreSites.some((s) => s.id === newItem.siteId) ||
      adminAllSites.some((s) => s.id === newItem.siteId);

    if (isFirebaseConfigured && existsInFirestore) {
      await addFeedbackToFirestore(newItem);
      return;
    }

    const entry: SiteFeedback = {
      ...newItem,
      id: `fb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    setLocalDemoFeedbacks((prev) => {
      const existing = prev[newItem.siteId] || [];
      return {
        ...prev,
        [newItem.siteId]: [entry, ...existing],
      };
    });
  };

  const handleUpdateFeedback = async (
    feedbackId: string,
    input: {
      playerName: string;
      playerGrade?: string;
      rating: number;
      comment: string;
    }
  ) => {
    if (!isAdminAuthorized) return;
    const isFirestoreFb = Object.values(firestoreFeedbacks).some((list) =>
      list.some((fb) => fb.id === feedbackId)
    );

    if (isFirebaseConfigured && isFirestoreFb) {
      await updateFeedbackInFirestore(feedbackId, input);
      return;
    }

    setLocalDemoFeedbacks((prev) => {
      const next: Record<string, SiteFeedback[]> = {};
      for (const [sId, list] of Object.entries(prev)) {
        next[sId] = list.map((fb) =>
          fb.id === feedbackId
            ? {
                ...fb,
                playerName: input.playerName,
                playerGrade: input.playerGrade?.trim() || undefined,
                rating: input.rating,
                comment: input.comment,
              }
            : fb
        );
      }
      return next;
    });
  };

  const handleDeleteFeedback = async (feedbackId: string) => {
    if (!isAdminAuthorized) return;
    const isFirestoreFb = Object.values(firestoreFeedbacks).some((list) =>
      list.some((fb) => fb.id === feedbackId)
    );

    if (isFirebaseConfigured && isFirestoreFb) {
      await deleteFeedbackFromFirestore(feedbackId);
      return;
    }

    setLocalDemoFeedbacks((prev) => {
      const next: Record<string, SiteFeedback[]> = {};
      for (const [sId, list] of Object.entries(prev)) {
        next[sId] = list.filter((fb) => fb.id !== feedbackId);
      }
      return next;
    });
  };

  const renderMainStudentView = () => {
    if (activePage === 'sites') {
      return (
        <SitesCatalogPage
          sites={sites}
          isLoading={isLoading}
          isFirebaseConfigured={isFirebaseConfigured}
          firebaseConfigError={firebaseConfigError}
          firestoreLoadError={firestoreLoadError}
          usingDemoFallback={usingDemoFallback}
          feedbackBySite={feedbackBySite}
          onOpenSite={setActiveSite}
          onBackHome={() => navigateTo('home')}
          onOpenGenerator={() => navigateTo('generator')}
          onOpenSubmit={() => setIsSubmitOpen(true)}
          onRetryLoad={handleRetryFirestoreLoad}
          onOpenAdmin={isAdminAuthorized ? () => navigateTo('admin') : undefined}
          onOpenGuide={setGuideSectionId}
          isAdminAuthorized={isAdminAuthorized}
          adminAllSites={adminAllSites}
          onOpenSiteManager={isAdminAuthorized ? handleOpenSiteManager : undefined}
        />
      );
    }

    if (activePage === 'generator') {
      return (
        <StudentPromptWizard
          user={authUser}
          isSigningIn={isSigningIn}
          onSignIn={handleGoogleSignIn}
          initialPromptToLoad={promptToLoadInGenerator}
          onConsumedInitialPrompt={() => setPromptToLoadInGenerator(null)}
          onOpenLibrary={() => navigateTo('library')}
        />
      );
    }

    if (activePage === 'library') {
      return (
        <StudentLibraryView
          user={authUser}
          isSigningIn={isSigningIn}
          onSignIn={handleGoogleSignIn}
          prompts={studentPrompts}
          isPromptsLoading={isStudentPromptsLoading}
          promptsError={studentPromptsError}
          userOwnedSites={userOwnedSites}
          onOpenSiteInPortal={setActiveSite}
          onPlayPortalSite={handlePlayPortalSite}
          onOpenPromptInGenerator={handleOpenPromptInGenerator}
          onOpenNewGenerator={() => navigateTo('generator')}
        />
      );
    }

    if (activePage === 'play' && playSiteId) {
      return (
        <PortalSitePlayer
          generatedSiteId={playSiteId}
          mode="page"
          linkedSite={findLinkedSiteForGeneratedId(playSiteId)}
          isAdminAuthorized={isAdminAuthorized}
          onBack={() => navigateTo('sites')}
          onOpenFeedback={(linked) => setActiveSite(linked)}
          onManageSite={
            isAdminAuthorized
              ? (linked) => handleOpenSiteManager(linked, 'details')
              : undefined
          }
        />
      );
    }

    return (
      <>
        {/* פתיח פורטל חם ונקי לתלמידים */}
        <section className="border-b border-stone-200 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-4">
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-stone-500">
                    <span>בית הספר חנה סנש</span>
                    <span aria-hidden="true">·</span>
                    <span>כיתות א׳–ו׳</span>
                    <GuideInfoButton
                      sectionId="portal-overview"
                      onOpenGuide={setGuideSectionId}
                      label="מדריך ורציונל הפורטל למורים ולתלמידים"
                    />
                  </div>
                  <h1 className="font-display text-3xl sm:text-5xl font-bold text-stone-900 leading-tight">
                    פורטל המשחקים והאתרים של תלמידי חנה סנש
                  </h1>
                  <p className="text-sm sm:text-base text-stone-600 leading-relaxed max-w-2xl">
                    שחקו בתוצרים שיצרו חברים וחברות מכל השכבות, או בנו משחק ואתר משלכם באשף היצירה צעד אחר צעד.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => navigateTo('sites')}
                    className="min-h-11 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LayoutGrid className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>לשחק בכל האתרים ({sites.length})</span>
                    <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateTo('generator')}
                    className="min-h-11 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-stone-900 text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Gamepad2 className="w-4 h-4 shrink-0 text-amber-600" aria-hidden="true" />
                    <span>ליצור משחק חדש</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div className="relative h-52 sm:h-64 rounded-2xl border border-stone-200 overflow-hidden bg-stone-100">
                  <img
                    src={heroShowcaseImg}
                    alt="חלונות אתרי תלמידים בנושאי טבע, מדע, ספרים ויצירה"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>

            {firestoreLoadError ? (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-rose-50 text-rose-950 border border-rose-200 text-sm font-medium"
              >
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0" aria-hidden="true" />
                  <span>{firestoreLoadError}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleRetryFirestoreLoad}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-stone-900 text-xs font-bold hover:bg-stone-100 whitespace-nowrap cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>ניסיון טעינה מחדש</span>
                  </button>
                  {isAdminAuthorized && (
                    <button
                      type="button"
                      onClick={() => navigateTo('admin')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 whitespace-nowrap cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>מעבר למסוף הניהול</span>
                    </button>
                  )}
                </div>
              </div>
            ) : usingDemoFallback && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-amber-50 text-stone-900 border border-amber-200 text-sm font-medium"
              >
                <div className="flex items-center gap-2.5">
                  <Info className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                  <span>
                    {!isFirebaseConfigured && firebaseConfigError
                      ? 'תצורת Firebase חסרה בסביבה זו — מוצגים אתרי פתיחה לדוגמה במקום אתרי התלמידים השמורים.'
                      : isAdminAuthorized
                        ? 'מוצגים כעת אתרי פתיחה לדוגמה. היכנסו לניהול כדי לאשר אתרים שהגישו תלמידים.'
                        : 'מוצגים כעת אתרי פתיחה לדוגמה עד לאישור אתרי תלמידים חדשים בפורטל.'}
                  </span>
                </div>
                {isAdminAuthorized && (
                  <button
                    type="button"
                    onClick={() => navigateTo('admin')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 whitespace-nowrap cursor-pointer shrink-0"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>מעבר למסוף הניהול</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

            {/* בדף הראשי מפרסמים אתרים נבחרים בלבד */}
            <section
              aria-labelledby="home-featured-heading"
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-7"
            >
              <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-slate-950 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-amber-400 border-2 border-slate-950 shadow-[3px_3px_0px_#020617] text-slate-950 inline-flex items-center justify-center shrink-0">
                    <Star className="w-5 h-5 fill-slate-950" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2
                        id="home-featured-heading"
                        className="font-display text-2xl sm:text-3xl font-black text-slate-950"
                      >
                        אתרים נבחרים
                      </h2>
                      <GuideInfoButton
                        sectionId="catalog-browse"
                        onOpenGuide={setGuideSectionId}
                        label="הסבר על אתרים נבחרים ודף האתרים"
                      />
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-slate-600">
                      אתרי ה-Google Sites המומלצים של תלמידי חנה סנש
                    </p>
                    {isLoading && (
                      <p aria-live="polite" className="text-xs font-bold text-blue-700 mt-1">
                        טוען אתרי תלמידים ממסד הנתונים...
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => navigateTo('sites')}
                  className="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl border-2 border-slate-950 bg-lime-400 text-slate-950 text-sm font-extrabold shadow-[3px_3px_0px_#020617] hover:bg-lime-300 transition-colors cursor-pointer"
                >
                  <span>לכל האתרים והחיפוש לפי תוויות</span>
                  <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>

              {isLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3, 4, 5, 6].map((skeleton) => (
                    <div
                      key={skeleton}
                      className="bg-white border-2 border-slate-950 rounded-xl overflow-hidden animate-pulse"
                    >
                      <div className="aspect-video bg-slate-200" />
                      <div className="p-5 space-y-3">
                        <div className="h-5 bg-slate-200 rounded w-3/4" />
                        <div className="h-3.5 bg-slate-100 rounded w-1/2" />
                        <div className="h-10 bg-slate-100 rounded w-full" />
                        <div className="h-11 bg-slate-200 rounded-lg w-full" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : homeFeaturedSites.length === 0 ? (
                <div className="bg-white border-2 border-slate-950 rounded-xl shadow-[5px_5px_0px_#020617] p-10 text-center space-y-3">
                  <Star className="w-10 h-10 text-amber-500 mx-auto" aria-hidden="true" />
                  <h3 className="font-display text-lg font-bold text-slate-950">
                    עדיין לא נבחרו אתרים להצגה בדף הראשי
                  </h3>
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    מנהלי הפורטל יכולים לסמן אתרים כ&quot;נבחר&quot; במסוף הניהול. בינתיים אפשר לצפות בכל האתרים בדף האתרים המלא!
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateTo('sites')}
                    className="mt-2 min-h-10 inline-flex items-center gap-2 px-5 py-2 rounded-lg border-2 border-slate-950 bg-cyan-400 text-slate-950 text-sm font-extrabold shadow-[3px_3px_0px_#020617] hover:bg-cyan-300 cursor-pointer"
                  >
                    <span>לדף האתרים המלא</span>
                    <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {homeFeaturedSites.map((site) => {
                    const siteFeedbacks = feedbackBySite[site.id] || [];
                    const avg =
                      siteFeedbacks.length > 0
                        ? siteFeedbacks.reduce((sum, item) => sum + item.rating, 0) /
                          siteFeedbacks.length
                        : null;

                    return (
                      <SiteCard
                        key={site.id}
                        site={site}
                        feedbackCount={siteFeedbacks.length}
                        averageRating={avg}
                        onOpen={setActiveSite}
                        isAdminMode={isAdminAuthorized}
                        onManageSite={
                          isAdminAuthorized
                            ? (s) => handleOpenSiteManager(s, 'details')
                            : undefined
                        }
                      />
                    );
                  })}
                </div>
              )}

            </section>

            {/* מדריך פרסום והגשת אתרי Google Sites */}
            <section
              id="how-to-submit"
              className="bg-white border-t border-stone-200 mt-4"
            >
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className="font-display text-2xl sm:text-3xl font-bold text-stone-900">
                        בניתם אתר Google Sites? שתפו אותו עם כולם!
                      </h2>
                      <GuideInfoButton
                        sectionId="submit-site"
                        onOpenGuide={setGuideSectionId}
                        label="מדריך מפורט להגשת אתר ופרסום ציבורי"
                      />
                    </div>
                    <p className="mt-1.5 text-sm sm:text-base text-stone-600">
                      שלושה צעדים פשוטים מהחשבון הבית-ספרי אל הפורטל הפתוח של חנה סנש.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsSubmitOpen(true)}
                    className="min-h-11 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold shadow-xs transition-colors whitespace-nowrap shrink-0 self-start md:self-auto cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>הגשת אתר חדש</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="p-6 rounded-2xl bg-[#FAF8F4] border border-stone-200 space-y-2">
                    <div className="text-xs font-bold text-amber-700">01. מפרסמים לציבור</div>
                    <h3 className="font-display text-lg font-bold text-stone-900">
                      לוחצים &quot;פרסום&quot; ומאפשרים צפייה ציבורית
                    </h3>
                    <p className="text-sm text-stone-600 leading-relaxed">
                      ב-Google Sites לוחצים על <strong>פרסום</strong>, משנים את הרשאת הצפייה של האתר המפורסם ל<strong>&quot;כל אחד (ציבורי)&quot;</strong> ומעתיקים את הקישור לאתר שפורסם.
                    </p>
                  </div>

                  <div className="p-6 rounded-2xl bg-[#FAF8F4] border border-stone-200 space-y-2">
                    <div className="text-xs font-bold text-amber-700">02. תוויות והקדמה</div>
                    <h3 className="font-display text-lg font-bold text-stone-900">
                      בוחרים תוויות וכמה מילים מאת היוצר
                    </h3>
                    <p className="text-sm text-stone-600 leading-relaxed">
                      לוחצים על &quot;הגשת אתר חדש&quot;, מדביקים את הקישור, בוחרים תוויות מתאימות וכותבים הקדמה אישית שתוקרן לפני המעבר לאתר.
                    </p>
                  </div>

                  <div className="p-6 rounded-2xl bg-[#FAF8F4] border border-stone-200 space-y-2">
                    <div className="text-xs font-bold text-amber-700">03. בדיקת המורה</div>
                    <h3 className="font-display text-lg font-bold text-stone-900">
                      וידוא צפייה ציבורית ועלייה לגלריה
                    </h3>
                    <p className="text-sm text-stone-600 leading-relaxed">
                      קבוצת המצוינות והמורה בודקים שהאתר נפתח כראוי ושהתוכן מכבד. לאחר האישור — האתר עולה מיד לפורטל!
                    </p>
                  </div>
                </div>
              </div>
            </section>
      </>
    );
  };

  return (
    <>
      {activePage === 'admin' ? (
        <AdminDashboardPage
          user={authUser}
          isSigningIn={isSigningIn}
          isAdminAuthorized={isAdminAuthorized}
          onSignIn={handleGoogleSignIn}
          onSignOut={handleGoogleSignOut}
          onBackToPortal={() => navigateTo('home')}
          onEditSite={(site) => handleOpenSiteManager(site, 'details')}
          onPlayPortalSite={handlePlayPortalSite}
        />
      ) : (
        <StudentPortalShell
          activePage={activePage}
          onNavigate={navigateTo}
          user={authUser}
          isSigningIn={isSigningIn}
          onSignIn={handleGoogleSignIn}
          onSignOut={handleGoogleSignOut}
          isAdminAuthorized={isAdminAuthorized}
          needsRevisionCount={needsRevisionCount}
          myCreationsCount={myCreationsCount}
          onOpenGuide={setGuideSectionId}
        >
          {authError && (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
              <div
                role="alert"
                className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-rose-50 text-rose-900 border border-rose-200 text-xs sm:text-sm font-semibold"
              >
                <div className="flex items-center gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0" aria-hidden="true" />
                  <span>{authError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setAuthError(null)}
                  aria-label="סגירת הודעת שגיאת התחברות"
                  className="p-1 rounded-lg hover:bg-rose-100 text-rose-700 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {renderMainStudentView()}
        </StudentPortalShell>
      )}

      {/* מודאל מסך הקדמה + הפעלה בפורטל / Google Sites + משובים */}
      <SiteShowcaseModal
        site={resolvedActiveSite}
        feedbacks={resolvedActiveSite ? feedbackBySite[resolvedActiveSite.id] || [] : []}
        onAddFeedback={handleAddFeedback}
        onClose={() => setActiveSite(null)}
        onOpenGuide={setGuideSectionId}
        isAdminAuthorized={isAdminAuthorized}
        onManageSite={isAdminAuthorized ? handleOpenSiteManager : undefined}
        onUpdateFeedback={isAdminAuthorized ? handleUpdateFeedback : undefined}
        onDeleteFeedback={isAdminAuthorized ? handleDeleteFeedback : undefined}
        onPlayPortalSite={handlePlayPortalSite}
      />

      {/* נגן תוצר אינטראקטיבי מבודד בתוך הפורטל */}
      {activePlayerState && (
        <PortalSitePlayer
          generatedSiteId={activePlayerState.generatedSiteId}
          mode="modal"
          linkedSite={
            activePlayerState.linkedSite ||
            findLinkedSiteForGeneratedId(activePlayerState.generatedSiteId)
          }
          isAdminAuthorized={isAdminAuthorized}
          onBack={() => setActivePlayerState(null)}
          onOpenFeedback={(linked) => {
            setActivePlayerState(null);
            setActiveSite(linked);
          }}
          onManageSite={
            isAdminAuthorized
              ? (linked) => {
                  setActivePlayerState(null);
                  handleOpenSiteManager(linked, 'details');
                }
              : undefined
          }
        />
      )}

      {/* מודאל הגשת אתר Google Sites חדש לתלמידים */}
      <SubmitSiteModal
        isOpen={isSubmitOpen}
        onClose={() => setIsSubmitOpen(false)}
        onOpenGuide={setGuideSectionId}
      />

      {/* חלון ניהול ישיר של כרטיסיית פרסום, תמונה מהמחשב ומשובים */}
      {isAdminAuthorized && (
        <SiteAdminEditModal
          isOpen={siteManagerState.isOpen}
          site={resolvedManagedSite}
          feedbacks={
            resolvedManagedSite ? feedbackBySite[resolvedManagedSite.id] || [] : []
          }
          initialTab={siteManagerState.initialTab}
          onClose={() =>
            setSiteManagerState((prev) => ({ ...prev, isOpen: false }))
          }
          onSaveSite={handleAdminSaveSite}
          onDeleteSite={handleAdminDeleteSite}
          onAddFeedback={handleAddFeedback}
          onUpdateFeedback={handleUpdateFeedback}
          onDeleteFeedback={handleDeleteFeedback}
        />
      )}

      {/* מודאל המדריך האינטראקטיבי והרציונל הפדגוגי */}
      <PortalGuideModal
        isOpen={guideSectionId !== null}
        targetSectionId={guideSectionId}
        onClose={() => setGuideSectionId(null)}
      />

      {/* התראות מנהל צנועות כאשר איננו בעמוד /admin */}
      {isAdminAuthorized && activePage !== 'admin' && adminPopupAlerts.length > 0 && (
        <aside
          aria-label="התראות ניהול בזמן אמת"
          className="fixed bottom-4 end-4 z-[60] w-[calc(100vw-2rem)] max-w-sm space-y-2"
        >
          {adminPopupAlerts.slice(0, 2).map((alert) => (
            <div
              key={alert.id}
              role="alert"
              className="rounded-2xl border border-stone-200 bg-white text-stone-900 p-3.5 shadow-md space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    {alert.kind === 'site' ? (
                      <Globe className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <FileText className="w-4 h-4" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1 text-[11px] font-bold text-amber-700">
                      <Bell className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>עדכון למורה</span>
                    </div>
                    <p className="text-xs font-bold text-stone-900 leading-snug mt-0.5">
                      {alert.title}
                    </p>
                    <p className="text-[11px] text-stone-500 mt-0.5 truncate">
                      {alert.subtitle}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="סגירת התראה"
                  onClick={() =>
                    setAdminPopupAlerts((prev) => prev.filter((item) => item.id !== alert.id))
                  }
                  className="p-1 rounded-lg text-stone-400 hover:text-stone-700 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => {
                    navigateTo('admin');
                    setAdminPopupAlerts((prev) => prev.filter((item) => item.id !== alert.id));
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>מעבר לתור האישורים</span>
                </button>
              </div>
            </div>
          ))}
        </aside>
      )}
    </>
  );
}
