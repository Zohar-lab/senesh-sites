import {
  MagicCreationType,
  SavedGamePromptItem,
  StudentSiteItem,
} from '../types/portal';

export type StudentSiteDisplayStatus = 'מאושר' | 'ממתין' | 'נדחה' | 'הופק';

export interface StudentProducedSiteEntry {
  key: string;
  title: string;
  siteUrl: string;
  status: StudentSiteDisplayStatus;
  portalSite?: StudentSiteItem;
  sourcePrompt?: SavedGamePromptItem;
  creationType?: MagicCreationType;
  grade?: string;
  tags: string[];
  createdAt?: string;
}

export interface PromptSiteResolution {
  siteUrl: string;
  siteStatus: StudentSiteDisplayStatus | null;
  portalSite?: StudentSiteItem;
}

export function normalizeSiteUrlForMatch(rawUrl?: string): string {
  const cleaned = (rawUrl || '').trim().toLowerCase();
  if (!cleaned) return '';
  return cleaned.replace(/\/+$/, '');
}

export function getStudentSiteStatusMeta(status: StudentSiteDisplayStatus): {
  label: string;
  badgeClass: string;
} {
  switch (status) {
    case 'מאושר':
      return {
        label: 'מאושר ומפורסם בפורטל',
        badgeClass: 'bg-emerald-400 text-slate-950',
      };
    case 'ממתין':
      return {
        label: 'ממתין לאישור בפורטל',
        badgeClass: 'bg-amber-400 text-slate-950',
      };
    case 'נדחה':
      return {
        label: 'נדחה (נדרש תיקון)',
        badgeClass: 'bg-rose-500 text-white',
      };
    case 'הופק':
    default:
      return {
        label: 'הופק אתר מהפרומפט',
        badgeClass: 'bg-cyan-400 text-slate-950',
      };
  }
}

export function resolvePromptSiteMatch(
  prompt: SavedGamePromptItem,
  userOwnedSites: StudentSiteItem[],
  approvedSites: StudentSiteItem[]
): PromptSiteResolution {
  const promptUrlKey = normalizeSiteUrlForMatch(prompt.createdSiteUrl);

  const ownedByPromptId = userOwnedSites.find((s) => s.sourcePromptId === prompt.id);
  const ownedByUrl = promptUrlKey
    ? userOwnedSites.find((s) => normalizeSiteUrlForMatch(s.siteUrl) === promptUrlKey)
    : undefined;
  const matchedOwned = ownedByPromptId || ownedByUrl;

  const matchedApproved =
    (matchedOwned?.status === 'מאושר' ? matchedOwned : undefined) ||
    approvedSites.find((s) => {
      if (s.sourcePromptId && s.sourcePromptId === prompt.id) return true;
      const urlKey = normalizeSiteUrlForMatch(s.siteUrl);
      if (promptUrlKey && urlKey === promptUrlKey) return true;
      if (matchedOwned && urlKey && urlKey === normalizeSiteUrlForMatch(matchedOwned.siteUrl)) {
        return true;
      }
      return false;
    });

  const resolvedUrl =
    matchedApproved?.siteUrl ||
    matchedOwned?.siteUrl ||
    prompt.createdSiteUrl ||
    '';

  if (matchedApproved) {
    return {
      siteUrl: resolvedUrl,
      siteStatus: 'מאושר',
      portalSite: matchedApproved,
    };
  }

  if (matchedOwned) {
    const st: StudentSiteDisplayStatus =
      matchedOwned.status === 'נדחה'
        ? 'נדחה'
        : matchedOwned.status === 'מאושר'
          ? 'מאושר'
          : 'ממתין';
    return {
      siteUrl: resolvedUrl,
      siteStatus: st,
    };
  }

  if (resolvedUrl) {
    return {
      siteUrl: resolvedUrl,
      siteStatus: 'הופק',
    };
  }

  return {
    siteUrl: '',
    siteStatus: null,
  };
}

export function buildStudentProducedSites(
  prompts: SavedGamePromptItem[],
  userOwnedSites: StudentSiteItem[],
  approvedSites: StudentSiteItem[]
): StudentProducedSiteEntry[] {
  const approvedByUrl = new Map<string, StudentSiteItem>();
  for (const s of approvedSites) {
    const key = normalizeSiteUrlForMatch(s.siteUrl);
    if (key) approvedByUrl.set(key, s);
  }

  const promptById = new Map<string, SavedGamePromptItem>();
  const promptByUrl = new Map<string, SavedGamePromptItem>();
  for (const p of prompts) {
    promptById.set(p.id, p);
    const key = normalizeSiteUrlForMatch(p.createdSiteUrl);
    if (key) promptByUrl.set(key, p);
  }

  const entries: StudentProducedSiteEntry[] = [];
  const seenUrlKeys = new Set<string>();
  const seenPromptIds = new Set<string>();

  for (const site of userOwnedSites) {
    const urlKey = normalizeSiteUrlForMatch(site.siteUrl);
    if (urlKey) seenUrlKeys.add(urlKey);
    if (site.sourcePromptId) seenPromptIds.add(site.sourcePromptId);

    const approvedMatch = urlKey ? approvedByUrl.get(urlKey) : undefined;
    const sourcePrompt =
      (site.sourcePromptId ? promptById.get(site.sourcePromptId) : undefined) ||
      (urlKey ? promptByUrl.get(urlKey) : undefined);

    const status: StudentSiteDisplayStatus = approvedMatch
      ? 'מאושר'
      : site.status === 'מאושר'
        ? 'מאושר'
        : site.status === 'נדחה'
          ? 'נדחה'
          : 'ממתין';

    entries.push({
      key: `site-${site.id}`,
      title: approvedMatch?.title || site.title,
      siteUrl: approvedMatch?.siteUrl || site.siteUrl,
      status,
      portalSite: approvedMatch || (status === 'מאושר' ? site : undefined),
      sourcePrompt,
      creationType: sourcePrompt?.creationType || sourcePrompt?.wizardState?.creationType,
      grade: site.grade,
      tags: site.tags || [],
      createdAt: site.createdAt,
    });
  }

  for (const prompt of prompts) {
    if (seenPromptIds.has(prompt.id)) continue;
    const urlKey = normalizeSiteUrlForMatch(prompt.createdSiteUrl);
    if (!urlKey || seenUrlKeys.has(urlKey)) continue;

    seenUrlKeys.add(urlKey);
    const approvedMatch = approvedByUrl.get(urlKey);
    entries.push({
      key: `prompt-site-${prompt.id}`,
      title: approvedMatch?.title || prompt.gameName || prompt.promptName,
      siteUrl: approvedMatch?.siteUrl || prompt.createdSiteUrl,
      status: approvedMatch ? 'מאושר' : 'הופק',
      portalSite: approvedMatch,
      sourcePrompt: prompt,
      creationType: prompt.creationType || prompt.wizardState?.creationType,
      grade: approvedMatch?.grade || prompt.className,
      tags: approvedMatch?.tags || [],
      createdAt: prompt.updatedAt || prompt.createdAt,
    });
  }

  return entries;
}
