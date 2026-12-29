import React, { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowRight,
  CheckSquare,
  FileText,
  Globe,
  LogIn,
  LogOut,
  Plus,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  createSiteInFirestore,
  deleteGeneratedSiteInFirestore,
  deleteSiteInFirestore,
  fetchGeneratedSitesByIds,
  formatFirestoreErrorMessage,
  subscribeAllPromptsForAdmin,
  subscribeAllSitesForAdmin,
  syncGeneratedSiteStatusInFirestore,
  updateSiteInFirestore,
} from '../../services/firestorePortal';
import {
  GeneratedSiteItem,
  SavedGamePromptItem,
  StudentSiteItem,
} from '../../types/portal';
import {
  extractPortalGeneratedSiteId,
  inspectGoogleSiteUrl,
  normalizeTags,
  sanitizeStudentDisplayName,
} from '../../utils/portalUtils';
import { AdminCreateSiteDrawer, NewSitePayload } from './AdminCreateSiteDrawer';
import { PendingQueueTab } from './PendingQueueTab';
import { PromptsLibraryTab } from './PromptsLibraryTab';
import { PublishedSitesTab } from './PublishedSitesTab';
import { TeamSettingsTab } from './TeamSettingsTab';

type AdminTabId = 'pending' | 'published' | 'prompts' | 'team';

interface AdminDashboardPageProps {
  user: User | null;
  isSigningIn: boolean;
  isAdminAuthorized: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onBackToPortal: () => void;
  onEditSite?: (site: StudentSiteItem) => void;
  onPlayPortalSite?: (generatedSiteId: string, site?: StudentSiteItem) => void;
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  user,
  isSigningIn,
  isAdminAuthorized,
  onSignIn,
  onSignOut,
  onBackToPortal,
  onEditSite,
  onPlayPortalSite,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTabId>('pending');
  const [isCreateDrawerOpen, setIsCreateDrawerOpen] = useState(false);
  const [allSites, setAllSites] = useState<StudentSiteItem[]>([]);
  const [allPrompts, setAllPrompts] = useState<SavedGamePromptItem[]>([]);
  const [generatedSites, setGeneratedSites] = useState<GeneratedSiteItem[]>([]);

  useEffect(() => {
    if (!isAdminAuthorized) {
      setAllSites([]);
      setAllPrompts([]);
      setGeneratedSites([]);
      return;
    }

    const unsubSites = subscribeAllSitesForAdmin((sites) => {
      setAllSites(sites);
    });
    const unsubPrompts = subscribeAllPromptsForAdmin((prompts) => {
      setAllPrompts(prompts);
    });

    return () => {
      unsubSites();
      unsubPrompts();
    };
  }, [isAdminAuthorized]);

  const linkedGeneratedIdsKey = useMemo(() => {
    const ids = Array.from(
      new Set(
        allSites
          .map((s) => extractPortalGeneratedSiteId(s.siteUrl))
          .filter((id): id is string => Boolean(id))
      )
    ).sort();
    return ids.join(',');
  }, [allSites]);

  useEffect(() => {
    if (!isAdminAuthorized || !linkedGeneratedIdsKey) {
      setGeneratedSites([]);
      return;
    }

    let cancelled = false;
    const ids = linkedGeneratedIdsKey.split(',').filter(Boolean);
    void fetchGeneratedSitesByIds(ids).then((items) => {
      if (!cancelled) {
        setGeneratedSites(items);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [isAdminAuthorized, linkedGeneratedIdsKey]);

  const generatedSitesById = useMemo(() => {
    const map = new Map<string, GeneratedSiteItem>();
    for (const item of generatedSites) {
      map.set(item.id, item);
    }
    return map;
  }, [generatedSites]);

  const pendingSites = useMemo(
    () =>
      allSites.filter(
        (s) => s.status === 'pending' || s.status === 'ממתין'
      ),
    [allSites]
  );

  const publishedSites = useMemo(
    () =>
      allSites.filter(
        (s) => s.status === 'approved' || s.status === 'מאושר'
      ),
    [allSites]
  );

  const handleApprove = async (siteId: string) => {
    const target = allSites.find((s) => s.id === siteId);
    const linkedGenId = extractPortalGeneratedSiteId(target?.siteUrl);
    await updateSiteInFirestore(siteId, { status: 'approved', teacherNote: '' });
    if (linkedGenId) {
      await syncGeneratedSiteStatusInFirestore(linkedGenId, 'approved');
      setGeneratedSites((prev) =>
        prev.map((item) =>
          item.id === linkedGenId ? { ...item, status: 'מאושר' } : item
        )
      );
    }
  };

  const handleRequestRevision = async (siteId: string, teacherNote: string) => {
    const target = allSites.find((s) => s.id === siteId);
    const linkedGenId = extractPortalGeneratedSiteId(target?.siteUrl);
    await updateSiteInFirestore(siteId, {
      status: 'needs_revision',
      teacherNote,
    });
    if (linkedGenId) {
      try {
        await syncGeneratedSiteStatusInFirestore(linkedGenId, 'נדחה');
        setGeneratedSites((prev) =>
          prev.map((item) =>
            item.id === linkedGenId ? { ...item, status: 'נדחה' } : item
          )
        );
      } catch {
        // ממשיכים גם אם אין תוצר מקושר
      }
    }
  };

  const handleDelete = async (siteId: string) => {
    const target = allSites.find((s) => s.id === siteId);
    const linkedGenId = extractPortalGeneratedSiteId(target?.siteUrl);
    await deleteSiteInFirestore(siteId);
    if (linkedGenId) {
      try {
        await deleteGeneratedSiteInFirestore(linkedGenId);
        setGeneratedSites((prev) => prev.filter((item) => item.id !== linkedGenId));
      } catch {
        // ignore if already deleted
      }
    }
  };

  const handleUnpublish = async (siteId: string) => {
    const target = allSites.find((s) => s.id === siteId);
    const linkedGenId = extractPortalGeneratedSiteId(target?.siteUrl);
    await updateSiteInFirestore(siteId, { status: 'draft' });
    if (linkedGenId) {
      try {
        await syncGeneratedSiteStatusInFirestore(linkedGenId, 'נדחה');
        setGeneratedSites((prev) =>
          prev.map((item) =>
            item.id === linkedGenId ? { ...item, status: 'נדחה' } : item
          )
        );
      } catch {
        // ignore
      }
    }
  };

  const handleSync = async (siteId: string) => {
    const target = allSites.find((s) => s.id === siteId);
    const linkedGenId = extractPortalGeneratedSiteId(target?.siteUrl);
    if (!linkedGenId) return;
    await syncGeneratedSiteStatusInFirestore(linkedGenId, 'approved');
    setGeneratedSites((prev) =>
      prev.map((item) =>
        item.id === linkedGenId ? { ...item, status: 'מאושר' } : item
      )
    );
  };

  const handleUpdateSiteUrl = async (siteId: string, nextUrl: string) => {
    await updateSiteInFirestore(siteId, { siteUrl: nextUrl });
  };

  const handleCreateNewSite = async (payload: NewSitePayload) => {
    const linkCheck = inspectGoogleSiteUrl(payload.url, false);
    if (!linkCheck.isValid) {
      throw new Error(
        linkCheck.errorMessage || 'יש להזין קישור תקין לאתר (https://...).'
      );
    }

    const cleanTitle = payload.title.trim().slice(0, 120);
    const cleanCreator =
      sanitizeStudentDisplayName(payload.studentName).slice(0, 35) || 'צוות המורים';
    const cleanGrade = payload.grade.trim().slice(0, 30) || "ה'";
    const parsedTags = normalizeTags(payload.tags, 'משחקים');
    const cleanDescription = (
      payload.description.trim() ||
      `${cleanTitle} — פורסם על ידי ${cleanCreator} (${cleanGrade === 'כללי' ? 'כללי' : `כיתה ${cleanGrade}`}).`
    ).slice(0, 1500);

    try {
      await createSiteInFirestore({
        title: cleanTitle,
        creators: [cleanCreator],
        creatorNote: `פורסם ממסוף הניהול עבור ${cleanCreator}.`,
        grade: cleanGrade,
        category: parsedTags[0],
        tags: parsedTags,
        isFeatured: false,
        description: cleanDescription,
        siteUrl: linkCheck.normalizedUrl,
        imageUrl: '',
        status: 'מאושר',
        ownerUid: user?.uid,
      });
    } catch (err) {
      throw new Error(
        formatFirestoreErrorMessage(
          err,
          'פרסום האתר נכשל. בדקו את ההרשאות ונסו שוב.'
        )
      );
    }
  };

  if (!user || !isAdminAuthorized) {
    return (
      <div
        dir="rtl"
        className="min-h-screen bg-[#FAF8F4] text-stone-900 flex items-center justify-center p-6"
      >
        <div className="max-w-md w-full bg-white border border-stone-200 rounded-2xl p-8 text-center space-y-4">
          <ShieldCheck className="w-10 h-10 text-amber-600 mx-auto" aria-hidden="true" />
          <h1 className="font-display text-2xl font-bold text-stone-900">
            ממשק ניהול הצוות
          </h1>
          <p className="text-sm text-stone-600 leading-relaxed">
            {user
              ? `החשבון המחובר (${user.email}) אינו מופיע ברשימת המורים והעורכים המורשים.`
              : 'התחברו עם חשבון Google המורשה של צוות בית הספר כדי לגשת לתור האישורים.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {!user ? (
              <button
                type="button"
                disabled={isSigningIn}
                onClick={() => void onSignIn().catch(() => {})}
                className="min-h-11 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>{isSigningIn ? 'מתחבר...' : 'התחברות צוות'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="min-h-11 inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-stone-200 bg-white text-stone-700 text-sm font-semibold cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>החלף חשבון</span>
              </button>
            )}
            <button
              type="button"
              onClick={onBackToPortal}
              className="min-h-11 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-800 text-sm font-semibold cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
              <span>חזרה לפורטל</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const navItems: Array<{
    id: AdminTabId;
    label: string;
    count?: number;
    icon: React.ReactNode;
  }> = [
    {
      id: 'pending',
      label: 'תור אישורים',
      count: pendingSites.length,
      icon: <CheckSquare className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'published',
      label: 'מאגר מפורסם',
      count: publishedSites.length,
      icon: <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'prompts',
      label: 'ספריית פרומפטים',
      count: allPrompts.length,
      icon: <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
    {
      id: 'team',
      label: 'צוות והגדרות',
      icon: <Users className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
  ];

  return (
    <div dir="rtl" className="min-h-screen bg-[#FAF8F4] text-stone-900 flex flex-col lg:flex-row">
      {/* תפריט צד קבוע (RTL) */}
      <aside className="lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-white border-b lg:border-b-0 lg:border-e border-stone-200 flex flex-col justify-between">
        <div className="p-4 sm:p-5 space-y-5">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-stone-100">
            <div className="space-y-0.5 min-w-0">
              <div className="font-display text-base font-bold text-stone-900 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
                <span>ניהול הפורטל</span>
              </div>
              <p className="text-xs text-stone-500 truncate" dir="ltr">
                {user.email}
              </p>
            </div>
          </div>

          <nav aria-label="תפריט ניהול" className="flex lg:flex-col gap-1.5 overflow-x-auto">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-11 flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-amber-600 text-white shadow-xs'
                      : 'text-stone-700 hover:bg-stone-100'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && (
                    <span
                      className={`tabular-nums text-xs ${
                        isActive ? 'text-amber-100' : 'text-stone-500'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setIsCreateDrawerOpen(true)}
            className="min-h-11 w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
            <span>אתר / משחק חדש</span>
          </button>
        </div>

        <div className="p-4 border-t border-stone-100 flex lg:flex-col gap-2">
          <button
            type="button"
            onClick={onBackToPortal}
            className="min-h-10 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-800 text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span>חזרה לפורטל התלמידים</span>
          </button>

          <button
            type="button"
            onClick={() => void onSignOut()}
            className="min-h-10 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-stone-500 hover:text-stone-900 hover:bg-stone-100 text-xs font-semibold whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>התנתקות</span>
          </button>
        </div>
      </aside>

      {/* תוכן מרכזי */}
      <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto">
        {activeTab === 'pending' && (
          <PendingQueueTab
            pendingSites={pendingSites}
            prompts={allPrompts}
            generatedSitesById={generatedSitesById}
            user={user}
            onApprove={handleApprove}
            onRequestRevision={handleRequestRevision}
            onDelete={handleDelete}
            onUpdateSiteUrl={handleUpdateSiteUrl}
            onPlayPortalSite={onPlayPortalSite}
          />
        )}

        {activeTab === 'published' && (
          <PublishedSitesTab
            publishedSites={publishedSites}
            generatedSitesById={generatedSitesById}
            onSync={handleSync}
            onUnpublish={handleUnpublish}
            onEditSite={onEditSite}
            onOpenCreateSite={() => setIsCreateDrawerOpen(true)}
          />
        )}

        {activeTab === 'prompts' && <PromptsLibraryTab prompts={allPrompts} />}

        {activeTab === 'team' && (
          <TeamSettingsTab
            currentUserEmail={user.email}
            allSites={allSites}
          />
        )}
      </main>

      <AdminCreateSiteDrawer
        isOpen={isCreateDrawerOpen}
        onClose={() => setIsCreateDrawerOpen(false)}
        onSave={handleCreateNewSite}
      />
    </div>
  );
};
