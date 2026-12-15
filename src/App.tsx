import React, { useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  BookOpen,
  FileText,
  FolderOpen,
  Gamepad2,
  Globe,
  Info,
  LayoutGrid,
  LogIn,
  LogOut,
  Menu,
  Minimize2,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import heroShowcaseImg from './assets/images/hero_sites_showcase_1795618553325.jpg';
import { AdminConsoleModal } from './components/AdminConsoleModal';
import { GamePromptGeneratorPage } from './components/GamePromptGeneratorPage';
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
import { StudentLibraryModal } from './components/StudentLibraryModal';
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
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState<boolean>(false);

  // מצב Google Auth (Firebase Auth בלבד) + מסוף ניהול למורשים + ספריית התלמיד
  const [isAuthReady, setIsAuthReady] = useState<boolean>(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);
  const [isAdminAuthorized, setIsAdminAuthorized] = useState<boolean>(false);
  const [isAdminOpen, setIsAdminOpen] = useState<boolean>(false);
  const [adminAllSites, setAdminAllSites] = useState<StudentSiteItem[]>([]);
  const [adminRefreshNonce, setAdminRefreshNonce] = useState<number>(0);
  const [siteManagerState, setSiteManagerState] = useState<{
    isOpen: boolean;
    site: StudentSiteItem | null;
    initialTab: 'details' | 'feedbacks';
  }>({
    isOpen: false,
    site: null,
    initialTab: 'details',
  });
  const [adminInitialTab, setAdminInitialTab] = useState<'prompts' | 'sites'>('prompts');
  const [adminPopupAlerts, setAdminPopupAlerts] = useState<AdminPopupAlert[]>([]);
  const [isOrgAlertCollapsed, setIsOrgAlertCollapsed] = useState<boolean>(false);
  const [orgAlertError, setOrgAlertError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLibraryOpen, setIsLibraryOpen] = useState<boolean>(false);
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
    setIsMobileMenuOpen(false);
    setActivePage(page);
    if (page !== 'play') {
      setPlaySiteId(null);
    }
    if (page === 'sites' || page === 'generator') {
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
      setIsAdminOpen(false);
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
        if (!allowed) {
          setIsAdminOpen(false);
        }
      } catch {
        if (!cancelled) {
          setIsAdminAuthorized(false);
          setIsAdminOpen(false);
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
    setOrgAlertError(null);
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

  const handleOrgAccountSignIn = async () => {
    setIsSigningIn(true);
    setOrgAlertError(null);
    setAuthError(null);
    try {
      const user = await googleSignIn();
      setAuthUser(user);
      if (!isOrgAccountEmail(user.email)) {
        setOrgAlertError(
          `נבחר החשבון "${user.email || 'לא מזוהה'}". התחברתם לזיהוי, אך מומלץ לבחור את חשבון משרד החינוך או בית הספר.`
        );
      }
    } catch (err) {
      const friendly = formatGoogleAuthError(err);
      setOrgAlertError(friendly);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await logout();
    setAuthUser(null);
    setIsAdminAuthorized(false);
    setIsAdminOpen(false);
  };

  const handleOpenPromptInGenerator = (prompt: SavedGamePromptItem) => {
    setPromptToLoadInGenerator(prompt);
    navigateTo('generator');
  };

  const isOrgAccount = isOrgAccountEmail(authUser?.email);
  const showNonOrgSideAlert = isFirebaseConfigured && isAuthReady && !isOrgAccount;

  const signedInShortLabel = useMemo(() => {
    if (!authUser) return '';
    return (
      sanitizeStudentDisplayName(authUser.displayName || '') ||
      (authUser.email || '').split('@')[0] ||
      'מחובר/ת'
    );
  }, [authUser]);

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

      setAdminRefreshNonce((prev) => prev + 1);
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
        setAdminRefreshNonce((prev) => prev + 1);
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

  return (
    <div dir="rtl" className="min-h-screen flex flex-col bg-street-concrete text-slate-950">
      {/* סרגל ניווט עליון מצומצם ונקי + תפריט נפתח במובייל */}
      <header className="sticky top-0 z-30 bg-slate-950/95 backdrop-blur-xs text-white border-b-2 border-lime-400">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-2 sm:gap-4">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              navigateTo('home');
            }}
            className="inline-flex items-center gap-2 font-display text-sm sm:text-base font-black text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lime-400 rounded-md"
          >
            <svg
              viewBox="0 0 24 24"
              className="w-7 h-7 shrink-0 border-2 border-white rounded-md shadow-[2px_2px_0px_#ec4899]"
              shapeRendering="crispEdges"
              aria-hidden="true"
            >
              <rect width="24" height="6" fill="#06b6d4" />
              <rect y="6" width="24" height="18" fill="#0f172a" />
              <rect x="3" y="2" width="3" height="2" fill="#facc15" />
              <rect x="8" y="2" width="3" height="2" fill="#a3e635" />
              <rect x="4" y="10" width="16" height="4" fill="#a3e635" />
              <rect x="4" y="17" width="10" height="3" fill="#ec4899" />
            </svg>
            <span className="text-lime-300">פורטל חנה סנש</span>
            <span className="hidden lg:inline text-xs font-bold text-slate-400">
              · אתרים ומשחקים
            </span>
          </a>

          <nav
            aria-label="ניווט ראשי"
            className="hidden md:flex items-center gap-3 lg:gap-5 text-xs lg:text-sm font-bold text-slate-200"
          >
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className={`hover:text-lime-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePage === 'home' ? 'text-lime-300 underline underline-offset-4' : ''
              }`}
            >
              דף ראשי
            </button>
            <button
              type="button"
              onClick={() => navigateTo('sites')}
              className={`hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePage === 'sites' ? 'text-cyan-300 underline underline-offset-4' : ''
              }`}
            >
              דף האתרים
            </button>
            <button
              type="button"
              onClick={() => navigateTo('generator')}
              className={`hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePage === 'generator' ? 'text-amber-300 underline underline-offset-4' : ''
              }`}
            >
              מחולל קסם
            </button>
            <button
              type="button"
              onClick={() => setGuideSectionId('portal-overview')}
              className="inline-flex items-center gap-1 hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0 text-cyan-300" aria-hidden="true" />
              <span>מדריך</span>
            </button>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                setIsLibraryOpen(true);
              }}
              aria-label="ספריית הפרומטים והאתרים שלי"
              className="hidden md:inline-flex min-h-9 items-center gap-1.5 px-2.5 lg:px-3 py-1.5 rounded-lg border-2 border-cyan-400 bg-slate-900 text-cyan-300 hover:bg-cyan-400 hover:text-slate-950 text-xs font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>ספריית הפרומטים והאתרים שלי</span>
              {authUser && studentPrompts.length > 0 && (
                <span className="px-1.5 py-0.2 rounded bg-cyan-400/20 text-[11px] font-black tabular-nums">
                  {studentPrompts.length}
                </span>
              )}
            </button>

            {isAdminAuthorized && (
              <button
                type="button"
                onClick={() => setIsAdminOpen(true)}
                aria-label={`ניהול הפורטל (מחובר: ${authUser?.email || ''})`}
                title={`מחובר כמנהל: ${authUser?.email || ''}`}
                className="hidden md:inline-flex min-h-9 items-center gap-1.5 px-2.5 py-1.5 rounded-lg border-2 border-amber-400 bg-amber-950/70 text-amber-300 hover:bg-amber-400 hover:text-slate-950 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>ניהול</span>
              </button>
            )}

            {authUser ? (
              <button
                type="button"
                onClick={() => void handleGoogleSignOut()}
                title={`מחובר: ${authUser.email || ''} — לחצו להתנתקות`}
                aria-label={`מחובר: ${authUser.email || ''} — התנתקות`}
                className="hidden md:inline-flex min-h-9 items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-emerald-400/70 bg-emerald-950/70 text-emerald-300 hover:bg-emerald-900 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden lg:inline">{signedInShortLabel}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={isSigningIn}
                onClick={() => {
                  void handleGoogleSignIn().catch(() => {});
                }}
                className="hidden md:inline-flex min-h-9 items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-600 bg-slate-900 text-slate-100 hover:border-lime-400 hover:text-lime-300 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{isSigningIn ? 'מתחבר...' : 'התחברות'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                setIsSubmitOpen(true);
              }}
              className="min-h-9 inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-lg border-2 border-slate-950 bg-lime-400 text-slate-950 text-xs sm:text-sm font-extrabold shadow-[2px_2px_0px_#ec4899] hover:bg-lime-300 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">הגשת אתר</span>
              <span className="sm:hidden">הגשה</span>
            </button>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              aria-expanded={isMobileMenuOpen}
              aria-label={isMobileMenuOpen ? 'סגירת תפריט' : 'פתיחת תפריט ניווט'}
              className="md:hidden min-w-9 min-h-9 inline-flex items-center justify-center rounded-lg border-2 border-slate-700 bg-slate-900 text-slate-100 hover:border-cyan-400 cursor-pointer"
            >
              {isMobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* תפריט מובייל קומפקטי */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-slate-800 bg-slate-950 px-3 py-3 space-y-1.5">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className={`min-h-10 px-3 py-2 rounded-lg text-xs font-extrabold text-right cursor-pointer ${
                  activePage === 'home'
                    ? 'bg-lime-400 text-slate-950'
                    : 'bg-slate-900 text-slate-200 border border-slate-800'
                }`}
              >
                דף ראשי
              </button>
              <button
                type="button"
                onClick={() => navigateTo('sites')}
                className={`min-h-10 px-3 py-2 rounded-lg text-xs font-extrabold text-right cursor-pointer ${
                  activePage === 'sites'
                    ? 'bg-cyan-400 text-slate-950'
                    : 'bg-slate-900 text-slate-200 border border-slate-800'
                }`}
              >
                דף האתרים ({sites.length})
              </button>
              <button
                type="button"
                onClick={() => navigateTo('generator')}
                className={`min-h-10 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-extrabold text-right cursor-pointer ${
                  activePage === 'generator'
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-900 text-amber-300 border border-slate-800'
                }`}
              >
                <Gamepad2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>מחולל קסם</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  setGuideSectionId('portal-overview');
                }}
                className="min-h-10 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-cyan-300 text-xs font-extrabold cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>מדריך ופדגוגיה</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsMobileMenuOpen(false);
                setIsLibraryOpen(true);
              }}
              className="w-full min-h-10 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-cyan-400/15 border border-cyan-400 text-cyan-300 text-xs font-extrabold cursor-pointer"
            >
              <FolderOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>ספריית הפרומטים והאתרים שלי</span>
            </button>

            {authUser ? (
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  void handleGoogleSignOut();
                }}
                className="w-full min-h-10 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-950/70 border border-emerald-400/60 text-emerald-300 text-xs font-bold cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>מחובר/ת: {authUser.email || signedInShortLabel} · התנתקות</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={isSigningIn}
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  void handleGoogleSignIn().catch(() => {});
                }}
                className="w-full min-h-10 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-4 h-4 text-lime-300 shrink-0" aria-hidden="true" />
                <span>{isSigningIn ? 'מתחבר...' : 'התחברות עם Google'}</span>
              </button>
            )}

            {isAdminAuthorized && (
              <button
                type="button"
                onClick={() => {
                  setIsMobileMenuOpen(false);
                  setIsAdminOpen(true);
                }}
                className="w-full min-h-10 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-amber-950/70 border border-amber-400 text-amber-300 text-xs font-bold cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>מסוף ניהול ומורשים ({authUser?.email || ''})</span>
              </button>
            )}
          </div>
        )}
      </header>

      <main id="top" className="flex-1">
        {authError && (
          <div className="sticky top-16 z-30 max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-3">
            <div
              role="alert"
              className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-rose-950 text-rose-100 border-2 border-rose-400 shadow-[4px_4px_0px_#e11d48] text-xs sm:text-sm font-bold"
            >
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0" aria-hidden="true" />
                <span>{authError}</span>
              </div>
              <button
                type="button"
                onClick={() => setAuthError(null)}
                aria-label="סגירת הודעת שגיאת התחברות"
                className="p-1 rounded-lg hover:bg-rose-900 text-rose-200 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
        {activePage === 'sites' ? (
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
            onOpenAdmin={isAdminAuthorized ? () => setIsAdminOpen(true) : undefined}
            onOpenGuide={setGuideSectionId}
            isAdminAuthorized={isAdminAuthorized}
            adminAllSites={adminAllSites}
            onOpenSiteManager={isAdminAuthorized ? handleOpenSiteManager : undefined}
          />
        ) : activePage === 'generator' ? (
          <GamePromptGeneratorPage
            user={authUser}
            isSigningIn={isSigningIn}
            onSignIn={handleGoogleSignIn}
            onSignOut={handleGoogleSignOut}
            onBackHome={() => navigateTo('home')}
            onOpenCatalog={() => navigateTo('sites')}
            onOpenSubmit={() => setIsSubmitOpen(true)}
            onOpenGuide={setGuideSectionId}
            approvedSites={firestoreSites}
            userOwnedSites={userOwnedSites}
            onOpenSiteInPortal={setActiveSite}
            initialPromptToLoad={promptToLoadInGenerator}
            onConsumedInitialPrompt={() => setPromptToLoadInGenerator(null)}
          />
        ) : activePage === 'play' && playSiteId ? (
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
        ) : (
          <>
            {/* קיר פתיחה אורבני + כותרת MINECRAFT */}
            <section className="relative overflow-hidden bg-dark-wall text-white border-b-4 border-slate-950">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -start-24 w-96 h-96 rounded-full bg-cyan-500/20 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/3 end-1/4 w-80 h-80 rounded-full bg-pink-500/20 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 start-1/3 w-80 h-80 rounded-full bg-lime-400/15 blur-3xl"
              />

              <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-9 space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-7 space-y-4">
                    <div className="space-y-3">
                      <h1 className="space-y-2">
                        <span className="block minecraft-title text-3xl sm:text-5xl xl:text-6xl leading-none tracking-tight">
                          פורטל אתרים ומשחקים
                        </span>

                        <span className="inline-flex flex-wrap items-center gap-2.5 pt-1">
                          <span className="inline-block px-3.5 py-1 rounded-lg border-2 border-white bg-amber-400 text-slate-950 font-display text-xl sm:text-2xl font-black shadow-[4px_4px_0px_#ec4899] -rotate-1">
                            חנה סנש
                          </span>
                          <span className="text-xs sm:text-sm font-bold text-slate-300">
                            אתרי Google Sites ומשחקים משיעורי המחשבים · כיתות א׳–ו׳
                          </span>
                          <GuideInfoButton
                            sectionId="portal-overview"
                            onOpenGuide={setGuideSectionId}
                            variant="neon"
                            label="מדריך ורציונל הפורטל למורים ולתלמידים"
                          />
                        </span>
                      </h1>

                      <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl">
                        המשחקים גם הם אתרים — כל תוצר נבדק על־ידי קבוצת המצויינות לצפייה ציבורית בטוחה.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => navigateTo('sites')}
                        className="min-h-11 inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-xl border-2 border-white bg-cyan-400 text-slate-950 text-xs sm:text-sm font-black shadow-[3px_3px_0px_#ec4899] hover:bg-cyan-300 transition-all cursor-pointer"
                      >
                        <LayoutGrid className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>לכל האתרים ({sites.length})</span>
                        <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => navigateTo('generator')}
                        className="min-h-11 inline-flex items-center gap-2 px-4 sm:px-5 py-2 rounded-xl border-2 border-white bg-amber-400 text-slate-950 text-xs sm:text-sm font-black shadow-[3px_3px_0px_#06b6d4] hover:bg-amber-300 transition-all cursor-pointer"
                      >
                        <Gamepad2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>מחולל קסם</span>
                      </button>
                    </div>
                  </div>

                  {/* איור קיר רחוב וחלונות אתרים */}
                  <div className="lg:col-span-5">
                    <div className="relative h-44 sm:h-64 lg:h-64 rounded-2xl border-2 border-lime-400 shadow-[6px_6px_0px_#ec4899] overflow-hidden bg-slate-900">
                      <img
                        src={heroShowcaseImg}
                        alt="ציור קיר צבעוני של חלונות אתרי תלמידים בנושאי טבע, מדע, ספרים ויצירה"
                        className="w-full h-full object-cover"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-2 flex"
                      >
                        <span className="flex-1 bg-lime-400" />
                        <span className="flex-1 bg-cyan-400" />
                        <span className="flex-1 bg-amber-400" />
                        <span className="flex-1 bg-pink-500" />
                        <span className="flex-1 bg-blue-500" />
                      </div>
                    </div>
                  </div>
                </div>

                {firestoreLoadError ? (
                  <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-rose-50 text-rose-950 border-2 border-rose-500 shadow-[4px_4px_0px_#e11d48] text-sm font-medium"
                  >
                    <div className="flex items-center gap-2.5">
                      <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0" aria-hidden="true" />
                      <span>{firestoreLoadError}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={handleRetryFirestoreLoad}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-2 border-slate-950 bg-white text-slate-950 text-xs font-extrabold hover:bg-slate-100 whitespace-nowrap cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>ניסיון טעינה מחדש</span>
                      </button>
                      {isAdminAuthorized && (
                        <button
                          type="button"
                          onClick={() => setIsAdminOpen(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-2 border-slate-950 bg-lime-400 text-slate-950 text-xs font-extrabold hover:bg-lime-300 whitespace-nowrap cursor-pointer"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>פתיחת מסוף הניהול</span>
                        </button>
                      )}
                    </div>
                  </div>
                ) : usingDemoFallback && (
                  <div
                    role="status"
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-amber-400 text-slate-950 border-2 border-white shadow-[4px_4px_0px_#06b6d4] text-sm font-medium"
                  >
                    <div className="flex items-center gap-2.5">
                      <Info className="w-4 h-4 text-slate-950 shrink-0" aria-hidden="true" />
                      <span>
                        {!isFirebaseConfigured && firebaseConfigError
                          ? 'תצורת Firebase חסרה בסביבה זו — מוצגים אתרי פתיחה לדוגמה במקום אתרי התלמידים השמורים.'
                          : isAdminAuthorized
                            ? 'מוצגים כעת אתרי פתיחה לדוגמה. היכנסו למסוף הניהול כדי לאשר אתרי Google Sites שהגישו תלמידים או לייבא קובץ CSV.'
                            : 'מוצגים כעת אתרי פתיחה לדוגמה עד לאישור אתרי תלמידים חדשים בפורטל.'}
                      </span>
                    </div>
                    {isAdminAuthorized && (
                      <button
                        type="button"
                        onClick={() => setIsAdminOpen(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-2 border-slate-950 bg-lime-400 text-slate-950 text-xs font-extrabold hover:bg-lime-300 whitespace-nowrap cursor-pointer shrink-0"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>פתיחת מסוף הניהול</span>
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
              className="bg-dark-wall text-white border-t-4 border-slate-950 mt-4"
            >
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className="font-display text-2xl sm:text-3xl font-black text-white">
                        בניתם אתר Google Sites? שתפו אותו עם כולם!
                      </h2>
                      <GuideInfoButton
                        sectionId="submit-site"
                        onOpenGuide={setGuideSectionId}
                        variant="neon"
                        label="מדריך מפורט להגשת אתר ופרסום ציבורי"
                      />
                    </div>
                    <p className="mt-1.5 text-sm sm:text-base text-slate-300">
                      שלושה צעדים פשוטים מהחשבון הבית-ספרי אל הפורטל הפתוח של חנה סנש.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsSubmitOpen(true)}
                    className="min-h-11 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border-2 border-white bg-pink-500 text-white text-sm font-extrabold shadow-[4px_4px_0px_#a3e635] hover:bg-pink-400 hover:-translate-y-0.5 transition-all whitespace-nowrap shrink-0 self-start md:self-auto cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>מעבר לטופס הגשת אתר</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="p-6 rounded-xl bg-slate-900 border-2 border-cyan-400 shadow-[5px_5px_0px_#06b6d4] space-y-2">
                    <div className="text-sm font-black text-cyan-300">01. מפרסמים לציבור</div>
                    <h3 className="font-display text-lg font-extrabold text-white">
                      לוחצים &quot;פרסום&quot; ומאפשרים צפייה ציבורית
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      ב-Google Sites לוחצים על <strong>פרסום</strong>, משנים את הרשאת הצפייה של האתר המפורסם ל<strong>&quot;כל אחד (ציבורי)&quot;</strong> ומעתיקים את הקישור לאתר שפורסם (לא קישור עריכה).
                    </p>
                  </div>

                  <div className="p-6 rounded-xl bg-slate-900 border-2 border-amber-400 shadow-[5px_5px_0px_#facc15] space-y-2">
                    <div className="text-sm font-black text-amber-300">02. תוויות והקדמה</div>
                    <h3 className="font-display text-lg font-extrabold text-white">
                      בוחרים תוויות וכמה מילים מאת היוצר
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      לוחצים על &quot;הגשת אתר חדש&quot;, מדביקים את הקישור, בוחרים תוויות מתאימות וכותבים הקדמה אישית שתוקרן לפני המעבר לאתר.
                    </p>
                  </div>

                  <div className="p-6 rounded-xl bg-slate-900 border-2 border-lime-400 shadow-[5px_5px_0px_#a3e635] space-y-2">
                    <div className="text-sm font-black text-lime-300">03. בדיקת קבוצת המצויינות</div>
                    <h3 className="font-display text-lg font-extrabold text-white">
                      וידוא צפייה ציבורית ועלייה לגלריה
                    </h3>
                    <p className="text-sm text-slate-300 leading-relaxed">
                      קבוצת המצויינות והמורה בודקים שהאתר נפתח כראוי גם מחוץ לחשבון הארגוני ושהתוכן מכבד. לאחר האישור — האתר עולה מיד לפורטל!
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {/* כותרת תחתונה */}
      <footer
        id="about-portal"
        className="bg-slate-950 text-slate-300 border-t border-slate-800"
      >
        <div aria-hidden="true" className="h-2 flex">
          <span className="flex-1 bg-lime-400" />
          <span className="flex-1 bg-cyan-400" />
          <span className="flex-1 bg-amber-400" />
          <span className="flex-1 bg-pink-500" />
          <span className="flex-1 bg-blue-500" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm">
          <div>
            <p className="font-display font-bold text-white">פורטל אתרים ומשחקים · בית הספר חנה סנש</p>
            <p className="text-slate-400 text-xs mt-1">
              אתרי Google Sites ומשחקי תלמידים (המשחקים גם הם אתרים) · צפייה ציבורית פתוחה לכולם
            </p>
            <p className="text-slate-300 text-xs mt-1.5">
              נבנה על-ידי זוהר רבינוביץ במסגרת חקר מישחוק של תהליכי למידה.{' '}
              <a
                href="mailto:zoharrb@gmail.com"
                dir="ltr"
                className="text-cyan-300 hover:text-lime-300 underline underline-offset-2 font-semibold"
              >
                zoharrb@gmail.com
              </a>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-400">
            <button
              type="button"
              onClick={() => navigateTo('home')}
              className="hover:text-lime-300 transition-colors cursor-pointer"
            >
              דף ראשי
            </button>
            <button
              type="button"
              onClick={() => navigateTo('sites')}
              className="hover:text-cyan-300 transition-colors cursor-pointer"
            >
              דף האתרים
            </button>
            <button
              type="button"
              onClick={() => navigateTo('generator')}
              className="hover:text-amber-300 transition-colors cursor-pointer"
            >
              מחולל קסם
            </button>
            <button
              type="button"
              onClick={() => setIsLibraryOpen(true)}
              className="hover:text-cyan-300 transition-colors cursor-pointer"
            >
              ספריית הפרומטים והאתרים שלי
            </button>
            <button
              type="button"
              onClick={() => setGuideSectionId('portal-overview')}
              className="hover:text-cyan-300 transition-colors cursor-pointer"
            >
              מדריך ורציונל פדגוגי
            </button>
            {isAdminAuthorized && (
              <button
                type="button"
                onClick={() => setIsAdminOpen(true)}
                className="hover:text-amber-300 transition-colors cursor-pointer"
              >
                ניהול ומורשים
              </button>
            )}
          </div>
        </div>
      </footer>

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

      {/* מודאל ספריית הפרומפטים והאתרים שלי לתלמידים */}
      <StudentLibraryModal
        isOpen={isLibraryOpen}
        onClose={() => setIsLibraryOpen(false)}
        user={authUser}
        isSigningIn={isSigningIn}
        onSignIn={handleGoogleSignIn}
        onSignOut={handleGoogleSignOut}
        prompts={studentPrompts}
        isPromptsLoading={isStudentPromptsLoading}
        promptsError={studentPromptsError}
        userOwnedSites={userOwnedSites}
        approvedSites={firestoreSites}
        onOpenSiteInPortal={setActiveSite}
        onPlayPortalSite={handlePlayPortalSite}
        onOpenPromptInGenerator={handleOpenPromptInGenerator}
        onOpenNewGenerator={() => navigateTo('generator')}
        onOpenSubmitSite={() => setIsSubmitOpen(true)}
      />

      {/* מסוף ניהול הפורטל (למנהלים ומורשים בלבד) */}
      {isAdminAuthorized && (
        <AdminConsoleModal
          isOpen={isAdminOpen}
          onClose={() => setIsAdminOpen(false)}
          user={authUser}
          isSigningIn={isSigningIn}
          onSignIn={handleGoogleSignIn}
          onSignOut={handleGoogleSignOut}
          onOpenGuide={setGuideSectionId}
          initialTab={adminInitialTab}
          onOpenSiteManager={handleOpenSiteManager}
          onPlayPortalSite={handlePlayPortalSite}
          adminRefreshNonce={adminRefreshNonce}
        />
      )}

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

      {/* מודאל המדריך האינטראקטיבי והרציונל הפדגוגי עם חיפוש ואינדקס */}
      <PortalGuideModal
        isOpen={guideSectionId !== null}
        targetSectionId={guideSectionId}
        onClose={() => setGuideSectionId(null)}
      />

      {/* התראה בצד המסך לתלמידים כל עוד אינם מחוברים לזיהוי בחשבון הארגוני / משרד החינוך */}
      {showNonOrgSideAlert && (
        <aside
          role="alert"
          aria-live="polite"
          className="fixed bottom-4 start-4 z-40 max-w-[calc(100vw-2rem)]"
        >
          {isOrgAlertCollapsed ? (
            <button
              type="button"
              onClick={() => setIsOrgAlertCollapsed(false)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border-2 border-amber-400 bg-slate-950 text-amber-300 shadow-[4px_4px_0px_#ec4899] text-xs font-black hover:bg-slate-900 cursor-pointer"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" aria-hidden="true" />
              <span>לא מחוברים לזיהוי ארגוני</span>
            </button>
          ) : (
            <div className="w-80 sm:w-96 rounded-2xl border-4 border-amber-400 bg-slate-950 text-white shadow-[6px_6px_0px_#ec4899] p-4 sm:p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 border-2 border-white flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-display text-sm sm:text-base font-black text-amber-300 leading-tight">
                      {authUser
                        ? 'מחוברים לחשבון פרטי (לא ארגוני)'
                        : 'שימו לב! אינכם מחוברים לזיהוי תלמיד'}
                    </p>
                    <p className="text-[11px] font-bold text-slate-300 mt-0.5" dir="ltr">
                      {authUser?.email ? authUser.email : 'חשבון בית הספר / משרד החינוך'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOrgAlertCollapsed(true)}
                  aria-label="מזעור התראת התחברות"
                  title="מזעור"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer shrink-0"
                >
                  <Minimize2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                ההתחברות היא <strong className="text-lime-300">לשם זיהוי התלמיד בלבד</strong> (ללא גישה לדרייב), כדי לשמור את הפרומפטים שלכם בספריית בית הספר המרכזית תחת שמכם. התחברו עם חשבון בית הספר או משרד החינוך.
              </p>

              {orgAlertError && (
                <div className="p-2.5 rounded-xl bg-rose-950/80 border border-rose-500 text-rose-100 text-xs font-bold">
                  {orgAlertError}
                </div>
              )}

              <button
                type="button"
                disabled={isSigningIn}
                onClick={() => void handleOrgAccountSignIn()}
                className="w-full min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border-2 border-slate-950 bg-lime-400 hover:bg-lime-300 text-slate-950 text-xs sm:text-sm font-black shadow-[3px_3px_0px_#06b6d4] transition-all cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {isSigningIn
                    ? 'פותח חלון התחברות...'
                    : authUser
                      ? 'החלף לחשבון משרד החינוך / בית הספר'
                      : 'התחברות עם חשבון משרד החינוך / בית הספר'}
                </span>
              </button>
            </div>
          )}
        </aside>
      )}

      {/* התראות קופצות בחשבון המנהל בעת הוספת אתר או פרומפט חדש */}
      {isAdminAuthorized && adminPopupAlerts.length > 0 && (
        <aside
          aria-label="התראות ניהול בזמן אמת"
          className="fixed top-16 end-4 z-[80] w-[calc(100vw-2rem)] max-w-sm space-y-2.5"
        >
          {adminPopupAlerts.map((alert) => (
            <div
              key={alert.id}
              role="alert"
              className={`rounded-2xl border-2 bg-slate-950 text-white p-3.5 shadow-[5px_5px_0px_#06b6d4] space-y-2 ${
                alert.kind === 'site' ? 'border-lime-400' : 'border-pink-400'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      alert.kind === 'site'
                        ? 'bg-lime-400 text-slate-950'
                        : 'bg-pink-400 text-slate-950'
                    }`}
                  >
                    {alert.kind === 'site' ? (
                      <Globe className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <FileText className="w-4 h-4" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wide text-amber-300">
                      <Bell className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>
                        {alert.kind === 'site' ? 'התראת מנהל · אתר' : 'התראת מנהל · פרומפט'}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm font-black text-white leading-snug mt-0.5">
                      {alert.title}
                    </p>
                    <p className="text-[11px] text-slate-300 mt-0.5 truncate">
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
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAdminInitialTab(alert.targetTab);
                    setIsAdminOpen(true);
                    setAdminPopupAlerts((prev) => prev.filter((item) => item.id !== alert.id));
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-black text-slate-950 cursor-pointer ${
                    alert.kind === 'site'
                      ? 'bg-lime-400 hover:bg-lime-300'
                      : 'bg-pink-400 hover:bg-pink-300'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {alert.kind === 'site' ? 'פתח באישור אתרים' : 'פתח בניהול פרומפטים'}
                  </span>
                </button>
              </div>
            </div>
          ))}
        </aside>
      )}
    </div>
  );
}
