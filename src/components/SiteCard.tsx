import React from 'react';
import {
  BookOpenText,
  Calculator,
  Coins,
  Compass,
  Cpu,
  ExternalLink,
  FlaskConical,
  Gamepad2,
  Globe,
  HeartHandshake,
  HelpCircle,
  KeyRound,
  Landmark,
  Languages,
  LayoutGrid,
  Megaphone,
  PenTool,
  Presentation,
  Settings2,
  Star,
  Users,
} from 'lucide-react';
import { StudentSiteItem } from '../types/portal';
import { SitePreviewMedia } from './SitePreviewMedia';

interface SiteCardProps {
  site: StudentSiteItem;
  feedbackCount?: number;
  averageRating?: number | null;
  onOpen: (site: StudentSiteItem) => void;
  isAdminMode?: boolean;
  onManageSite?: (site: StudentSiteItem) => void;
}

interface TagStyle {
  badgeBg: string;
  badgeText: string;
  hoverShadow: string;
  bottomAccent: string;
  icon: React.ReactNode;
}

function getTagStyle(tag: string): TagStyle {
  switch (tag) {
    case 'משחקים':
      return {
        badgeBg: 'bg-amber-400',
        badgeText: 'text-slate-950',
        hoverShadow: 'hover:shadow-[6px_6px_0px_#f59e0b]',
        bottomAccent: 'bg-amber-400',
        icon: <Gamepad2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      };
    case 'חדר בריחה':
      return {
        badgeBg: 'bg-purple-600',
        badgeText: 'text-white',
        hoverShadow: 'hover:shadow-[6px_6px_0px_#9333ea]',
        bottomAccent: 'bg-purple-600',
        icon: <KeyRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      };
    case 'חידון וטריוויה':
      return {
        badgeBg: 'bg-orange-400',
        badgeText: 'text-slate-950',
        hoverShadow: 'hover:shadow-[6px_6px_0px_#fb923c]',
        bottomAccent: 'bg-orange-400',
        icon: <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      };
    case 'סיפור ויצירה':
      return {
        badgeBg: 'bg-fuchsia-500',
        badgeText: 'text-white',
        hoverShadow: 'hover:shadow-[6px_6px_0px_#d946ef]',
        bottomAccent: 'bg-fuchsia-500',
        icon: <BookOpenText className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      };
    case 'מצגת נושא':
      return {
        badgeBg: 'bg-cyan-400',
        badgeText: 'text-slate-950',
        hoverShadow: 'hover:shadow-[6px_6px_0px_#06b6d4]',
        bottomAccent: 'bg-cyan-400',
        icon: <Presentation className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      };
    case 'כרזה ומידע':
      return {
        badgeBg: 'bg-sky-400',
        badgeText: 'text-slate-950',
        hoverShadow: 'hover:shadow-[6px_6px_0px_#0ea5e9]',
        bottomAccent: 'bg-sky-400',
        icon: <LayoutGrid className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      };
    case 'מיני-מוזיאון':
      return {
        badgeBg: 'bg-teal-400',
        badgeText: 'text-slate-950',
        hoverShadow: 'hover:shadow-[6px_6px_0px_#14b8a6]',
        bottomAccent: 'bg-teal-400',
        icon: <Landmark className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      };
    case 'מדעים':
      return {
        badgeBg: 'bg-emerald-500',
        badgeText: 'text-white',
        hoverShadow: 'hover:shadow-[6px_6px_0px_#10b981]',
        bottomAccent: 'bg-emerald-500',
        icon: <FlaskConical className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      };
    case 'שפה':
      return {
        badgeBg: 'bg-indigo-500',
        badgeText: 'text-white',
        hoverShadow: 'hover:shadow-[6px_6px_0px_#6366f1]',
        bottomAccent: 'bg-indigo-500',
        icon: <PenTool className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      };
    case 'אנגלית':
      return {
        badgeBg: 'bg-sky-600',
        badgeText: 'text-white',
        hoverShadow: 'hover:shadow-[6px_6px_0px_#0284c7]',
        bottomAccent: 'bg-sky-600',
        icon: <Languages className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      };
    case 'מפתח הלב':
      return {
        badgeBg: 'bg-rose-500',
        badgeText: 'text-white',
        hoverShadow: 'hover:shadow-[6px_6px_0px_#f43f5e]',
        bottomAccent: 'bg-rose-500',
        icon: <HeartHandshake className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      };
    case 'מתמטיקה ד׳–ו׳':
      return {
        badgeBg: 'bg-orange-500',
        badgeText: 'text-white',
        hoverShadow: 'hover:shadow-[6px_6px_0px_#f97316]',
        bottomAccent: 'bg-orange-500',
        icon: <Calculator className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      };
    case 'חינוך פיננסי':
      return {
        badgeBg: 'bg-yellow-400',
        badgeText: 'text-slate-950',
        hoverShadow: 'hover:shadow-[6px_6px_0px_#facc15]',
        bottomAccent: 'bg-yellow-400',
        icon: <Coins className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      };
    case 'חקר ומדע':
      return {
        badgeBg: 'bg-lime-400',
        badgeText: 'text-slate-950',
        hoverShadow: 'hover:shadow-[6px_6px_0px_#84cc16]',
        bottomAccent: 'bg-lime-400',
        icon: <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      };
    case 'חברה וקהילה':
      return {
        badgeBg: 'bg-pink-500',
        badgeText: 'text-white',
        hoverShadow: 'hover:shadow-[6px_6px_0px_#ec4899]',
        bottomAccent: 'bg-pink-500',
        icon: <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      };
    case 'מועצת תלמידים':
      return {
        badgeBg: 'bg-violet-600',
        badgeText: 'text-white',
        hoverShadow: 'hover:shadow-[6px_6px_0px_#7c3aed]',
        bottomAccent: 'bg-violet-600',
        icon: <Megaphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      };
    case 'מחשבים ורשת':
      return {
        badgeBg: 'bg-blue-600',
        badgeText: 'text-white',
        hoverShadow: 'hover:shadow-[6px_6px_0px_#2563eb]',
        bottomAccent: 'bg-blue-600',
        icon: <Cpu className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      };
    default:
      return {
        badgeBg: 'bg-slate-900',
        badgeText: 'text-white',
        hoverShadow: 'hover:shadow-[6px_6px_0px_#06b6d4]',
        bottomAccent: 'bg-cyan-500',
        icon: <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />,
      };
  }
}

export const SiteCard: React.FC<SiteCardProps> = ({
  site,
  feedbackCount = 0,
  averageRating = null,
  onOpen,
  isAdminMode = false,
  onManageSite,
}) => {
  const primaryTag = site.tags[0] || site.category || 'כרזה ומידע';
  const tagStyle = getTagStyle(primaryTag);
  const creatorsText = site.creators.join(', ');
  const tagsLine = (site.tags.length > 0 ? site.tags : [primaryTag]).join(' · ');

  return (
    <article
      onClick={() => onOpen(site)}
      className={`group flex flex-col bg-white border-2 border-slate-950 rounded-xl overflow-hidden cursor-pointer shadow-[5px_5px_0px_#020617] transition-all duration-200 hover:-translate-y-1 ${tagStyle.hoverShadow} focus-within:ring-2 focus-within:ring-cyan-400 focus-within:ring-offset-2`}
    >
      {/* 16:9 תמונת שער או תצוגה מקדימה חכמה של האתר */}
      <div className="relative aspect-video w-full overflow-hidden bg-slate-900 border-b-2 border-slate-950">
        <SitePreviewMedia
          title={site.title}
          creatorsText={creatorsText}
          grade={site.grade}
          primaryTag={primaryTag}
          siteUrl={site.siteUrl}
          imageUrl={site.imageUrl}
          variant="card"
          imgClassName="transition-transform duration-300 group-hover:scale-[1.04]"
          alt={`תצוגה מקדימה של האתר ${site.title}`}
        />

        {/* תגית ראשית אחת בלבד על התמונה */}
        <div
          className={`absolute top-3 start-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border-2 border-slate-950 shadow-[2px_2px_0px_#020617] text-xs font-extrabold -rotate-2 group-hover:rotate-0 transition-transform ${tagStyle.badgeBg} ${tagStyle.badgeText}`}
        >
          {tagStyle.icon}
          <span className="whitespace-nowrap">{primaryTag}</span>
        </div>

        <div className="absolute top-3 end-3 flex items-center gap-1.5">
          {isAdminMode && site.status !== 'מאושר' && (
            <div
              className={`inline-flex items-center px-2 py-1 rounded-md border-2 border-slate-950 shadow-[2px_2px_0px_#020617] text-[11px] font-black ${
                site.status === 'ממתין'
                  ? 'bg-amber-300 text-slate-950'
                  : 'bg-rose-600 text-white'
              }`}
            >
              {site.status === 'ממתין' ? 'ממתין לאישור' : 'נדחה'}
            </div>
          )}
          {site.isFeatured && (
            <div className="inline-flex items-center gap-1 px-2 py-1 rounded-md border-2 border-slate-950 bg-white text-slate-950 shadow-[2px_2px_0px_#020617] text-[11px] font-black">
              <Star className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" aria-hidden="true" />
              <span>נבחר</span>
            </div>
          )}
        </div>
      </div>

      {/* גוף הכרטיס */}
      <div className="flex flex-col flex-1 p-5 gap-3">
        <div>
          <h3 className="font-display text-lg font-black text-slate-950 leading-snug line-clamp-1 group-hover:text-blue-700 transition-colors">
            {site.title}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-600">
            <span className="line-clamp-1">מאת {creatorsText}</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">שכבת {site.grade}</span>
          </div>
          <div className="mt-1 text-xs font-bold text-slate-500 line-clamp-1">
            {tagsLine}
          </div>
        </div>

        <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">
          {site.description}
        </p>

        <div className="mt-auto pt-2 space-y-2.5">
          {feedbackCount > 0 && averageRating !== null && (
            <div className="flex items-center gap-1.5 text-xs text-slate-600 tabular-nums">
              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" aria-hidden="true" />
              <span className="font-bold text-slate-900">{averageRating.toFixed(1)}</span>
              <span aria-hidden="true">·</span>
              <span>{feedbackCount} תגובות מבקרים</span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpen(site);
              }}
              className="flex-1 min-h-11 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border-2 border-slate-950 bg-slate-950 text-lime-300 text-sm font-extrabold shadow-[2px_2px_0px_#06b6d4] hover:bg-lime-400 hover:text-slate-950 active:translate-y-0.5 transition-all whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>כניסה להקדמה ולאתר</span>
            </button>

            {isAdminMode && onManageSite && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onManageSite(site);
                }}
                aria-label={`ניהול ועריכת הכרטיסייה ${site.title}`}
                title="עריכת פרטי כרטיסייה, תמונה ומשובים"
                className="min-h-11 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border-2 border-slate-950 bg-amber-300 hover:bg-amber-200 text-slate-950 text-xs font-black shadow-[2px_2px_0px_#020617] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Settings2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>ניהול</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div aria-hidden="true" className={`h-1.5 w-full ${tagStyle.bottomAccent}`} />
    </article>
  );
};
