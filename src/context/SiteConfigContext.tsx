import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../services/supabase';
import { STARTER_TEMPLATES } from '../data/builderTemplates';
import {
  DEFAULT_SITE_EVENT_TYPES,
  type CustomEventType,
  type GpxAccessPolicy,
  type HeadingAnimationType,
  type ItemAccessLevel,
  type SiteDesignConfig,
  type SiteIndexItem,
} from '../types/site';

const LOCAL_CONFIG_KEY = 'wetrail_site_design_config_v1';

export const DEFAULT_SITE_CONFIG: SiteDesignConfig = {
  hero: {
    videoUrl: 'https://youtu.be/O8xk9J5cTss',
    defaultInnerVideoUrl: 'https://youtu.be/O8xk9J5cTss',
    pageVideos: {},
    heightPx: 640,
    overlayOpacity: 0.42,
    badgeText: 'WeTrail · Run. Hike. Train',
    title: 'שטח זה אנחנו !',
    subtitle: 'שגרת אימונים שבועית / מסעות ומחנות אימונים בארץ ובעולם / הכוונה וליווי אישי',
    regions: 'פעילות באזור המרכז · באזור השפלה · באזור השרון',
    align: 'right',
    fontFamily: '',
    titleSizePx: 74,
    titleWeight: 900,
    titleColor: '#FFFFFF',
    subtitleSizePx: 22,
    subtitleWeight: 600,
    subtitleColor: '#F3EFFE',
    regionsSizePx: 15,
    regionsColor: '#F7C3B5',
  },
  headingMotion: {
    defaultAnimation: 'slide_up',
    distancePx: 38,
    durationMs: 650,
    perRouteOverrides: {},
  },
  buttons: {
    radiusPx: 4,
    bg: '#E27056',
    color: '#FFFFFF',
    hoverBg: '#C8583E',
    borderWidthPx: 0,
    borderColor: '#E27056',
  },
  search: {
    enabled: true,
    showTypes: {
      page: true,
      post: true,
      shishitrail: true,
      weekly_route: true,
      club_event: true,
      landing: true,
    },
  },
  infoBoxes: {
    eyebrow: 'בואו להיות חברים במועדון שלנו · צוות המאמנים מחכה לכם',
    heading: 'השטח והטבע אף פעם לא היו קרובים כל כך!',
    sectionBg: '#100836',
    cardBg: '#1B1152',
    cardBorderColor: 'rgba(255,255,255,0.18)',
    cardTextColor: '#FFFFFF',
    accentColor: '#E27056',
    cardRadiusPx: 0,
    showCardBorder: false,
    showIconBg: false,
    columns: 3,
    items: [
      {
        id: 'ib-1',
        icon: 'footprints',
        title: 'אימוני ריצה וטכניקה',
        text: 'אימוני שטח ללמידת טכניקת ריצה נכונה ואימוני סיבולת ומהירות באצטדיון.',
      },
      {
        id: 'ib-2',
        icon: 'mountain',
        title: 'ריצות שטח · שישיטרייל',
        text: 'בימי שישי אחת לשבוע ריצת שטח ארוכה בליווי המאמנים שלנו, בחלוקה לקבוצות לפי מרחקים וקצבים.',
      },
      {
        id: 'ib-3',
        icon: 'compass',
        title: 'הליכה ספורטיבית · Fast Trekking',
        text: 'אימוני הליכה ספורטיבית Fast Trekking ושיפור טכניקה ועליות בשטח.',
      },
      {
        id: 'ib-4',
        icon: 'sparkles',
        title: 'מסעות ומחנות אימונים',
        text: 'בארץ ובעולם — חוויות שטח יוצאות דופן באלפים, יוון, רמון ואילת עם זיכרונות לכל החיים.',
      },
      {
        id: 'ib-5',
        icon: 'dumbbell',
        title: 'מוביליטי וכוח',
        text: 'שיפור טווח התנועה ועבודה מדויקת על מכניקת השרירים הנמצאים תחת עומס בזמן הריצה.',
      },
      {
        id: 'ib-6',
        icon: 'users',
        title: 'אימוני מתיחות וקהילה',
        text: 'אימוני מתיחות להארכת השרירים ושמירה עליהם — בתוך קהילה חמה ומלווה.',
      },
    ],
  },
  recentPosts: {
    title: 'פוסטים, מסעות ומחנות אימונים אחרונים',
    bannerBg: '#E27056',
    bannerTextColor: '#FFFFFF',
    sectionBg: '#FFFFFF',
    cardBg: '#FFFFFF',
    cardBorderColor: '#DFDCEB',
    cardRadiusPx: 2,
    columns: 3,
    count: 6,
    filterTaxonomy: '',
  },
  recentShishi: {
    title: 'שישיטרייל אחרונים',
    bannerBg: '#100836',
    bannerTextColor: '#FFFFFF',
    sectionBg: '#F3EFFA',
    cardBg: '#FFFFFF',
    cardBorderColor: '#D6CEE8',
    cardRadiusPx: 2,
    columns: 3,
    count: 6,
  },
  weeklyRoutes: {
    title: 'מסלול אחד בשבוע · מסלולי שטח מומלצים',
    bannerBg: '#1C3F35',
    bannerTextColor: '#FFFFFF',
    sectionBg: '#EDF4F1',
    cardBg: '#FFFFFF',
    cardBorderColor: '#C5D9D1',
    cardRadiusPx: 2,
    columns: 3,
    count: 6,
  },
  gpxAccess: {
    shishitrailPolicy: 'admin_only',
    weeklyRoutePolicy: 'admin_only',
    activeMemberDays: 30,
    purchaseUrl: '',
    purchasePrice: 25,
    purchaseLabel: 'לרכישת קובץ המסלול (GPX) ב-UPay',
  },
  customCategories: [
    'פתוח לכולם',
    'מחנות אימונים',
    'מאמרים מקצועיים',
    'דפי תשלום',
    'למנויים בלבד',
    'למנהלת בלבד (מוסתר)',
  ],
  customEventTypes: DEFAULT_SITE_EVENT_TYPES,
  hiddenCoachIds: [],
  itemOverrides: {},
  builderPages: [
    {
      id: 'bp-home',
      title: 'דף הבית · אזורים מותאמים אישית',
      slug: '__home__',
      status: 'publish',
      accessLevel: 'public',
      categories: ['פתוח לכולם'],
      sections: [],
      updatedAt: '2026-12-23',
    },
  ],
  savedTemplates: STARTER_TEMPLATES,
};

function mergeConfig(saved?: Partial<SiteDesignConfig> | null): SiteDesignConfig {
  if (!saved || typeof saved !== 'object') return DEFAULT_SITE_CONFIG;
  return {
    ...DEFAULT_SITE_CONFIG,
    ...saved,
    hero: {
      ...DEFAULT_SITE_CONFIG.hero,
      ...(saved.hero || {}),
      pageVideos: {
        ...(DEFAULT_SITE_CONFIG.hero.pageVideos || {}),
        ...(saved.hero?.pageVideos || {}),
      },
    },
    headingMotion: {
      ...DEFAULT_SITE_CONFIG.headingMotion,
      ...(saved.headingMotion || {}),
      perRouteOverrides: {
        ...DEFAULT_SITE_CONFIG.headingMotion.perRouteOverrides,
        ...(saved.headingMotion?.perRouteOverrides || {}),
      },
    },
    buttons: { ...DEFAULT_SITE_CONFIG.buttons, ...(saved.buttons || {}) },
    search: {
      ...DEFAULT_SITE_CONFIG.search,
      ...(saved.search || {}),
      showTypes: {
        ...DEFAULT_SITE_CONFIG.search.showTypes,
        ...(saved.search?.showTypes || {}),
      },
    },
    infoBoxes: {
      ...DEFAULT_SITE_CONFIG.infoBoxes,
      ...(saved.infoBoxes || {}),
      items:
        Array.isArray(saved.infoBoxes?.items) && saved.infoBoxes.items.length > 0
          ? saved.infoBoxes.items
          : DEFAULT_SITE_CONFIG.infoBoxes.items,
    },
    recentPosts: { ...DEFAULT_SITE_CONFIG.recentPosts, ...(saved.recentPosts || {}) },
    recentShishi: { ...DEFAULT_SITE_CONFIG.recentShishi, ...(saved.recentShishi || {}) },
    weeklyRoutes: { ...DEFAULT_SITE_CONFIG.weeklyRoutes, ...(saved.weeklyRoutes || {}) },
    gpxAccess: { ...DEFAULT_SITE_CONFIG.gpxAccess, ...(saved.gpxAccess || {}) },
    customCategories:
      Array.isArray(saved.customCategories) && saved.customCategories.length > 0
        ? saved.customCategories
        : DEFAULT_SITE_CONFIG.customCategories,
    customEventTypes: (() => {
      const merged: CustomEventType[] = [...DEFAULT_SITE_EVENT_TYPES];
      (saved.customEventTypes || []).forEach((ct) => {
        if (ct?.slug && ct?.label && !merged.some((m) => m.slug === ct.slug)) {
          merged.push(ct);
        }
      });
      return merged;
    })(),
    hiddenCoachIds: Array.isArray(saved.hiddenCoachIds) ? saved.hiddenCoachIds : [],
    itemOverrides: { ...(saved.itemOverrides || {}) },
    builderPages:
      Array.isArray(saved.builderPages) && saved.builderPages.length > 0
        ? saved.builderPages
        : DEFAULT_SITE_CONFIG.builderPages,
    savedTemplates:
      Array.isArray(saved.savedTemplates) && saved.savedTemplates.length > 0
        ? saved.savedTemplates
        : STARTER_TEMPLATES,
  };
}

export interface SiteAuthUser {
  id: string;
  email: string;
  name: string;
  role: 'member' | 'trainer' | 'admin';
  isActiveSubscriber: boolean;
  subscriptionPeriods?: { startDate: string; endDate?: string; active: boolean }[];
}

interface SiteConfigContextValue {
  config: SiteDesignConfig;
  saveConfig: (next: SiteDesignConfig) => Promise<{ ok: boolean; message: string }>;
  resetConfig: () => Promise<void>;
  authUser: SiteAuthUser | null;
  authLoading: boolean;
  isAdmin: boolean;
  isActiveMember: boolean;
  sendLoginOtp: (email: string) => Promise<{ ok: boolean; error?: string }>;
  verifyLoginOtp: (email: string, code: string) => Promise<{ ok: boolean; error?: string }>;
  logoutSite: () => Promise<void>;
  getHeadingAnimationForRoute: (routePath: string) => HeadingAnimationType;
  getItemAccessLevel: (item: SiteIndexItem) => ItemAccessLevel;
  getItemAllCategories: (item: SiteIndexItem) => string[];
  canViewItem: (item: SiteIndexItem) => boolean;
  canViewGpx: (eventDateIso?: string, isWeeklyRoute?: boolean) => boolean;
  isItemVisibleInSearch: (item: SiteIndexItem) => boolean;
}

const SiteConfigContext = createContext<SiteConfigContextValue | null>(null);

export const SiteConfigProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [config, setConfig] = useState<SiteDesignConfig>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_CONFIG_KEY);
      if (raw) return mergeConfig(JSON.parse(raw));
    } catch {
      // ignore
    }
    return DEFAULT_SITE_CONFIG;
  });

  const [authUser, setAuthUser] = useState<SiteAuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(Boolean(supabase));

  // Apply live CSS variables whenever design settings change
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--wts-btn-radius', `${config.buttons.radiusPx}px`);
    root.style.setProperty('--wts-btn-bg', config.buttons.bg);
    root.style.setProperty('--wts-btn-color', config.buttons.color);
    root.style.setProperty('--wts-btn-hover-bg', config.buttons.hoverBg);
    root.style.setProperty('--wts-btn-border-width', `${config.buttons.borderWidthPx}px`);
    root.style.setProperty('--wts-btn-border-color', config.buttons.borderColor);
    root.style.setProperty('--wts-anim-dist', `${config.headingMotion.distancePx}px`);
    root.style.setProperty('--wts-anim-dur', `${config.headingMotion.durationMs}ms`);
  }, [config]);

  // Load shared siteConfig from Supabase settings.texts.siteConfig (public read!)
  useEffect(() => {
    if (!supabase) return;
    void supabase
      .from('settings')
      .select('texts')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => {
        const texts = (data?.texts || {}) as any;
        const remote = texts?.siteConfig;
        const appCustomTypes = Array.isArray(texts?.customEventTypes)
          ? texts.customEventTypes
          : [];
        if ((remote && typeof remote === 'object') || appCustomTypes.length > 0) {
          const combined = {
            ...(remote || {}),
            customEventTypes: [
              ...(remote?.customEventTypes || []),
              ...appCustomTypes.map((ct: any) => ({
                slug: ct.slug,
                label: ct.label,
                description: ct.description || `ארכיון ייעודי עבור ${ct.label}`,
              })),
            ],
          };
          const merged = mergeConfig(combined);
          setConfig(merged);
          try {
            localStorage.setItem(LOCAL_CONFIG_KEY, JSON.stringify(merged));
          } catch {
            // ignore
          }
        }
      });
  }, []);

  // Track Supabase Auth session (Admin / Active Subscriber for GPX & Restricted Pages)
  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }
    let active = true;

    const loadProfile = async (uid: string | null, email?: string) => {
      if (!active) return;
      if (!uid) {
        setAuthUser(null);
        setAuthLoading(false);
        return;
      }
      try {
        const [{ data: member }, { data: subs }] = await Promise.all([
          supabase!.from('members').select('id, email, name, role').eq('id', uid).maybeSingle(),
          supabase!
            .from('subscriptions')
            .select('id, status, payment_verified, start_date, paid_through, ends_at')
            .eq('member_id', uid)
            .eq('payment_verified', true),
        ]);
        if (!active) return;
        const verifiedSubs = Array.isArray(subs) ? subs : [];
        const hasActiveSub = verifiedSubs.some(
          (s: any) => s.status === 'active' || s.status === 'cancellation_pending'
        );
        setAuthUser({
          id: uid,
          email: member?.email || email || '',
          name: member?.name || (email ? email.split('@')[0] : 'משתמש'),
          role: (member?.role as SiteAuthUser['role']) || 'member',
          isActiveSubscriber: hasActiveSub,
          subscriptionPeriods: verifiedSubs.map((s: any) => ({
            startDate: s.start_date,
            endDate: s.paid_through || s.ends_at || undefined,
            active: s.status === 'active' || s.status === 'cancellation_pending',
          })),
        });
      } catch {
        if (active) setAuthUser(null);
      } finally {
        if (active) setAuthLoading(false);
      }
    };

    const { data: sub } = supabase.auth.onAuthStateChange((_ev, session) => {
      const uid = session?.user?.id ?? null;
      const email = session?.user?.email ?? undefined;
      window.setTimeout(() => void loadProfile(uid, email), 0);
    });

    supabase.auth
      .getSession()
      .then(({ data }) => {
        const uid = data.session?.user?.id ?? null;
        const email = data.session?.user?.email ?? undefined;
        window.setTimeout(() => void loadProfile(uid, email), 0);
      })
      .catch(() => {
        if (active) setAuthLoading(false);
      });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const isAdmin = authUser?.role === 'admin';
  const isActiveMember = Boolean(authUser?.isActiveSubscriber || isAdmin);

  const saveConfig = async (next: SiteDesignConfig): Promise<{ ok: boolean; message: string }> => {
    setConfig(next);
    try {
      localStorage.setItem(LOCAL_CONFIG_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }

    if (!supabase) {
      return {
        ok: true,
        message: 'נשמר מקומית בדפדפן (לשמירה לכל הגולשים יש לחבר VITE_SUPABASE_URL ו-ANON_KEY ב-Vercel).',
      };
    }

    if (!isAdmin) {
      return {
        ok: true,
        message: 'נשמר בתצוגה מקומית בלבד. כדי לפרסם לכל הגולשים באתר יש להתחבר כאדמין.',
      };
    }

    const { data: curr } = await supabase
      .from('settings')
      .select('texts')
      .eq('id', 1)
      .maybeSingle();
    const existingTexts = curr?.texts && typeof curr.texts === 'object' ? curr.texts : {};
    const { error } = await supabase
      .from('settings')
      .update({ texts: { ...existingTexts, siteConfig: next } })
      .eq('id', 1);

    if (error) {
      return { ok: false, message: `שגיאה בשמירה ל-Supabase: ${error.message}` };
    }
    return { ok: true, message: 'העיצוב וההגדרות נשמרו ופורסמו לכל הגולשים באתר!' };
  };

  const resetConfig = async () => {
    await saveConfig(DEFAULT_SITE_CONFIG);
  };

  const sendLoginOtp = async (email: string) => {
    if (!supabase) return { ok: false, error: 'Supabase אינו מוגדר עדיין ב-Vercel עבור האתר' };
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { shouldCreateUser: false, emailRedirectTo: window.location.origin + '/studio' },
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  };

  const verifyLoginOtp = async (email: string, code: string) => {
    if (!supabase) return { ok: false, error: 'Supabase אינו מוגדר עדיין' };
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: code.trim(),
      type: 'email',
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  };

  const logoutSite = async () => {
    if (supabase) await supabase.auth.signOut();
    setAuthUser(null);
  };

  const getHeadingAnimationForRoute = (routePath: string): HeadingAnimationType => {
    const clean = routePath.replace(/\/+$/, '') || '/';
    return config.headingMotion.perRouteOverrides[clean] || config.headingMotion.defaultAnimation;
  };

  const getItemAccessLevel = (item: SiteIndexItem): ItemAccessLevel => {
    return config.itemOverrides[item.id]?.accessLevel || 'public';
  };

  const getItemAllCategories = (item: SiteIndexItem): string[] => {
    const custom = config.itemOverrides[item.id]?.categories || [];
    const base = [...(item.categories || []), ...(item.tags || [])];
    return [...new Set([...custom, ...base])].filter((c) => c && c !== 'Uncategorized');
  };

  const canViewItem = (item: SiteIndexItem): boolean => {
    if (isAdmin) return true;
    if (item.status !== 'publish') return false;
    const lvl = getItemAccessLevel(item);
    if (lvl === 'admin_only') return false;
    if (lvl === 'members_only') return isActiveMember;
    return true;
  };

  const canViewGpx = (eventDateIso?: string, isWeeklyRoute = false): boolean => {
    if (isAdmin) return true;
    const policy: GpxAccessPolicy = isWeeklyRoute
      ? config.gpxAccess.weeklyRoutePolicy
      : config.gpxAccess.shishitrailPolicy;

    if (policy === 'admin_only') return false;
    if (!isActiveMember) return false;

    // Enforce exact subscription validity period: event date MUST fall within a verified subscription window!
    const periods = authUser?.subscriptionPeriods || [];
    if (eventDateIso && periods.length > 0) {
      const evTime = new Date(eventDateIso).getTime();
      if (!Number.isNaN(evTime)) {
        const covered = periods.some((p) => {
          const s = new Date(p.startDate).getTime();
          const e = p.endDate ? new Date(p.endDate).getTime() : p.active ? Date.now() : s;
          return evTime >= s && evTime <= e + 86400000;
        });
        if (!covered) return false;
      }
    }

    if (policy === 'active_member_all') return true;

    // active_member_last_days: ONLY events from the last N days (e.g. 30 days)
    if (!eventDateIso) return false;
    const evTime = new Date(eventDateIso).getTime();
    if (Number.isNaN(evTime)) return false;
    const days = Math.max(1, Number(config.gpxAccess.activeMemberDays) || 30);
    const cutoff = Date.now() - days * 86400000;
    return evTime >= cutoff;
  };

  const isItemVisibleInSearch = (item: SiteIndexItem): boolean => {
    if (!canViewItem(item)) return false;
    const st = config.search.showTypes;
    if (item.postType === 'page') return st.page;
    if (item.postType === 'post') return st.post;
    if (item.postType === 'e-landing-page') return st.landing;
    if (item.postType === 'mec-events') {
      if (item.eventSubtype === 'shishitrail') return st.shishitrail;
      if (item.eventSubtype === 'weekly_route') return st.weekly_route;
      return st.club_event;
    }
    return true;
  };

  return (
    <SiteConfigContext.Provider
      value={{
        config,
        saveConfig,
        resetConfig,
        authUser,
        authLoading,
        isAdmin,
        isActiveMember,
        sendLoginOtp,
        verifyLoginOtp,
        logoutSite,
        getHeadingAnimationForRoute,
        getItemAccessLevel,
        getItemAllCategories,
        canViewItem,
        canViewGpx,
        isItemVisibleInSearch,
      }}
    >
      {children}
    </SiteConfigContext.Provider>
  );
};

export function useSiteConfig(): SiteConfigContextValue {
  const ctx = useContext(SiteConfigContext);
  if (!ctx) throw new Error('useSiteConfig must be used inside SiteConfigProvider');
  return ctx;
}
