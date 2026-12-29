import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  PauseCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react';
import {
  GeneratedSiteItem,
  GradeFilter,
  StudentSiteItem,
} from '../../types/portal';
import {
  extractPortalGeneratedSiteId,
  matchesGradeFilter,
} from '../../utils/portalUtils';

interface PublishedSitesTabProps {
  publishedSites: StudentSiteItem[];
  generatedSitesById: Map<string, GeneratedSiteItem>;
  onSync: (siteId: string) => Promise<void>;
  onUnpublish: (siteId: string) => Promise<void>;
  onEditSite?: (site: StudentSiteItem) => void;
  onOpenCreateSite?: () => void;
}

const GRADE_OPTIONS: GradeFilter[] = ['כל השכבות', "א'-ב'", "ג'-ד'", "ה'-ו'"];

export const PublishedSitesTab: React.FC<PublishedSitesTabProps> = ({
  publishedSites,
  generatedSitesById,
  onSync,
  onUnpublish,
  onEditSite,
  onOpenCreateSite,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [gradeFilter, setGradeFilter] = useState<GradeFilter>('כל השכבות');
  const [busySiteId, setBusySiteId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filteredSites = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedSites.filter((site) => {
      if (!matchesGradeFilter(site.grade, gradeFilter)) return false;
      if (!q) return true;
      const haystack = [
        site.title,
        site.creators.join(' '),
        site.grade,
        site.tags.join(' '),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [publishedSites, searchQuery, gradeFilter]);

  const isGeneratedSiteOutOfSync = (site: StudentSiteItem): boolean => {
    const genId = extractPortalGeneratedSiteId(site.siteUrl);
    if (!genId) return false;
    const gen = generatedSitesById.get(genId);
    if (!gen) return false;
    return gen.status !== 'מאושר' && gen.status !== 'approved';
  };

  const handleSyncClick = async (siteId: string) => {
    setErrorMsg(null);
    setBusySiteId(siteId);
    try {
      await onSync(siteId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'סנכרון התוצר נכשל.');
    } finally {
      setBusySiteId(null);
    }
  };

  const handleUnpublishClick = async (siteId: string) => {
    setErrorMsg(null);
    setBusySiteId(siteId);
    try {
      await onUnpublish(siteId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'השהיית הפרסום נכשלה.');
    } finally {
      setBusySiteId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-stone-900">
            מאגר מפורסם
          </h2>
          <p className="text-sm text-stone-600 mt-0.5">
            אתרים מאושרים ומוצגים בפורטל ({publishedSites.length}).
          </p>
        </div>

        {onOpenCreateSite && (
          <button
            type="button"
            onClick={onOpenCreateSite}
            className="min-h-10 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs sm:text-sm font-bold shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>אתר / משחק חדש</span>
          </button>
        )}
      </div>

      {/* חיפוש וסינון לפי כיתה */}
      <div className="bg-white border border-stone-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            className="w-4 h-4 text-stone-400 absolute top-1/2 -translate-y-1/2 start-3.5"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="חיפוש לפי שם אתר, יוצרים או תגית..."
            className="w-full min-h-10 ps-10 pe-3.5 py-2 rounded-xl border border-stone-200 bg-stone-50 text-sm text-stone-900 focus:outline-none focus:bg-white focus:border-amber-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-stone-100 rounded-xl">
          {GRADE_OPTIONS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGradeFilter(g)}
              className={`min-h-9 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                gradeFilter === g
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {g}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-900"
        >
          {errorMsg}
        </div>
      )}

      {/* טבלה נקייה */}
      <div className="bg-white border border-stone-200 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50 text-xs font-bold text-stone-600">
                <th className="py-3 px-4">שם האתר</th>
                <th className="py-3 px-4">יוצרים</th>
                <th className="py-3 px-4">כיתה</th>
                <th className="py-3 px-4">סנכרון תוצר</th>
                <th className="py-3 px-4">פעולות</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredSites.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-sm text-stone-500">
                    לא נמצאו אתרים מפורסמים התואמים לסינון.
                  </td>
                </tr>
              ) : (
                filteredSites.map((site) => {
                  const outOfSync = isGeneratedSiteOutOfSync(site);
                  const isBusy = busySiteId === site.id;

                  return (
                    <tr
                      key={site.id}
                      className="hover:bg-stone-50/70 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-bold text-stone-900">{site.title}</div>
                        <div className="text-xs text-stone-500 mt-0.5">
                          {site.tags.join(' · ')}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-stone-700">
                        {site.creators.join(', ')}
                      </td>
                      <td className="py-3 px-4 text-xs text-stone-700 tabular-nums whitespace-nowrap">
                        {site.grade}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        {outOfSync ? (
                          <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>לא מסונכרן מול generatedSite</span>
                          </span>
                        ) : (
                          <span className="text-emerald-700 font-medium">מסונכרן</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap items-center gap-2">
                          {outOfSync && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleSyncClick(site.id)}
                              className="min-h-9 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold whitespace-nowrap cursor-pointer disabled:opacity-60"
                            >
                              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>סנכרן</span>
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleUnpublishClick(site.id)}
                            className="min-h-9 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-stone-800 text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-60"
                          >
                            <PauseCircle className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
                            <span>השהיה</span>
                          </button>

                          {onEditSite && (
                            <button
                              type="button"
                              onClick={() => onEditSite(site)}
                              className="min-h-9 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-100 text-stone-700 text-xs font-semibold whitespace-nowrap cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>עריכה</span>
                            </button>
                          )}

                          {site.siteUrl && (
                            <a
                              href={site.siteUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-9 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-stone-600 hover:text-stone-900 whitespace-nowrap"
                            >
                              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>קישור</span>
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
