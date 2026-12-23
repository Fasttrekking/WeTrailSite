import type { BuilderPage, BuilderTemplate } from './builder';

export interface SiteIndexItem {
  id: string;
  postType: 'page' | 'post' | 'mec-events' | 'e-landing-page';
  status: string;
  title: string;
  slug: string;
  routePath: string;
  postDate: string;
  mecStartDate: string;
  featuredImage: string;
  summary: string;
  categories: string[];
  tags?: string[];
  eventSubtype?: 'shishitrail' | 'weekly_route' | 'club_event';
  hasWaze: boolean;
  hasGpx: boolean;
  hasAllTrails: boolean;
  hasUpay: boolean;
  contentFile: string;
}

export interface SiteDetailItem {
  id: string;
  postType: 'page' | 'post' | 'mec-events' | 'e-landing-page';
  status: string;
  title: string;
  slug: string;
  routePath: string;
  postDate: string;
  featuredImage: string | null;
  categories: { domain: string; slug: string; label: string }[];
  eventSubtype?: 'shishitrail' | 'weekly_route' | 'club_event';
  mec?: {
    startDate: string;
    startHour: string;
    startMin: string;
    startAmPm: string;
    endDate: string;
    endHour: string;
    endMin: string;
    endAmPm: string;
    moreInfo: string;
    cost: string;
  };
  bodyHtml: string;
  plainText: string;
  images: string[];
  buttons: { label: string; url: string }[];
  videos: string[];
  extractedLinks: {
    upayUrls: string[];
    wazeUrls: string[];
    allTrailsUrls: string[];
    gpxUrls: string[];
  };
}

export interface CustomEventType {
  slug: string;
  label: string;
  description?: string;
}

export const DEFAULT_SITE_EVENT_TYPES: CustomEventType[] = [
  { slug: 'regular', label: 'אימונים רגילים', description: 'אימוני אמצע שבוע ואימוני שגרה קבועים' },
  { slug: 'shishitrail', label: 'שישיטרייל', description: 'ריצות שטח ארוכות בימי שישי עם מאמני WeTrail' },
  { slug: 'weekly_route', label: 'מסלול אחד בשבוע', description: 'מסלולי שטח מומלצים מבית WeTrail' },
  { slug: 'other_events', label: 'אימונים ואירועים אחרים', description: 'מחנות אימונים, מסעות, סדנאות ואירועים מיוחדים' },
];

export interface LiveAppEvent {
  id: string;
  kind: 'regular' | 'shishitrail' | 'premium_event';
  event_type_slug?: string;
  title: string;
  description?: string;
  trainer_name?: string;
  starts_at: string;
  ends_at: string;
  is_recurring?: boolean;
  cover_image_url?: string | null;
  landing_url?: string | null;
  price_regular?: number | null;
  price_member?: number | null;
  grants_shishitrail_count?: number;
  featured?: boolean;
  has_gpx?: boolean;
  route_summaries?: { label: string; distanceKm?: string; elevationGainM?: string }[];
}

export type HeadingAnimationType = 'slide_up' | 'slide_right' | 'fade' | 'none';
export type ItemAccessLevel = 'public' | 'members_only' | 'admin_only';
export type GpxAccessPolicy = 'admin_only' | 'active_member_last_days' | 'active_member_all';

export interface InfoBoxItem {
  id: string;
  icon: 'footprints' | 'mountain' | 'compass' | 'sparkles' | 'dumbbell' | 'users';
  title: string;
  text: string;
}

export interface SectionBoxStyle {
  title: string;
  bannerBg: string;
  bannerTextColor: string;
  sectionBg: string;
  cardBg: string;
  cardBorderColor: string;
  cardRadiusPx: number;
  columns: 2 | 3 | 4;
  count: number;
}

export interface SiteDesignConfig {
  hero: {
    videoUrl: string;
    defaultInnerVideoUrl?: string;
    pageVideos?: Record<string, string>;
    heightPx: number;
    overlayOpacity: number;
    badgeText?: string;
    title: string;
    subtitle: string;
    regions: string;
    align?: 'right' | 'center' | 'left';
    fontFamily?: string;
    titleSizePx?: number;
    titleWeight?: 400 | 500 | 700 | 800 | 900;
    titleColor?: string;
    subtitleSizePx?: number;
    subtitleWeight?: 400 | 500 | 600 | 700 | 800 | 900;
    subtitleColor?: string;
    regionsSizePx?: number;
    regionsColor?: string;
  };
  headingMotion: {
    defaultAnimation: HeadingAnimationType;
    distancePx: number;
    durationMs: number;
    perRouteOverrides: Record<string, HeadingAnimationType>;
  };
  buttons: {
    radiusPx: number;
    bg: string;
    color: string;
    hoverBg: string;
    borderWidthPx: number;
    borderColor: string;
  };
  search: {
    enabled: boolean;
    showTypes: {
      page: boolean;
      post: boolean;
      shishitrail: boolean;
      weekly_route: boolean;
      club_event: boolean;
      landing: boolean;
    };
  };
  infoBoxes: {
    eyebrow: string;
    heading: string;
    sectionBg: string;
    cardBg: string;
    cardBorderColor: string;
    cardTextColor: string;
    accentColor: string;
    cardRadiusPx: number;
    showCardBorder?: boolean;
    showIconBg?: boolean;
    columns: 2 | 3 | 6;
    items: InfoBoxItem[];
  };
  recentPosts: SectionBoxStyle & {
    filterTaxonomy: string; // '' = all, or any category/tag/custom category
  };
  recentShishi: SectionBoxStyle;
  weeklyRoutes: SectionBoxStyle;
  gpxAccess: {
    shishitrailPolicy: GpxAccessPolicy;
    weeklyRoutePolicy: GpxAccessPolicy;
    activeMemberDays: number;
    purchaseUrl: string;
    purchasePrice: number;
    purchaseLabel: string;
  };
  customCategories: string[];
  customEventTypes?: CustomEventType[];
  hiddenCoachIds?: string[];
  itemOverrides: Record<
    string,
    {
      categories?: string[];
      accessLevel?: ItemAccessLevel;
    }
  >;
  builderPages: BuilderPage[];
  savedTemplates: BuilderTemplate[];
}
