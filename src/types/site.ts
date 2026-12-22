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

export interface LiveAppEvent {
  id: string;
  kind: 'regular' | 'shishitrail' | 'premium_event';
  title: string;
  description?: string;
  starts_at: string;
  ends_at: string;
  cover_image_url?: string | null;
  landing_url?: string | null;
  price_regular?: number | null;
  price_member?: number | null;
  grants_shishitrail_count?: number;
  featured?: boolean;
}
