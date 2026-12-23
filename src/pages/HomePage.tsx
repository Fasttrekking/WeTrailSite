import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Compass,
  Dumbbell,
  Footprints,
  Gift,
  Lock,
  Mountain,
  Smartphone,
  Sparkles,
  Users,
} from 'lucide-react';
import rawIndex from '../data/siteIndex.json';
import { DEFAULT_SITE_EVENT_TYPES, type InfoBoxItem, type LiveAppEvent, type SiteIndexItem } from '../types/site';
import { APP_URL } from '../components/Layout';
import { useSiteConfig } from '../context/SiteConfigContext';
import { AnimatedHeading } from '../components/AnimatedHeading';
import { BuilderRenderer } from '../components/BuilderRenderer';
import { HeroVideoLayer } from '../components/HeroVideoLayer';
import { supabase } from '../services/supabase';

const siteIndex = rawIndex as SiteIndexItem[];

const ICON_MAP: Record<InfoBoxItem['icon'], React.FC<{ size?: number }>> = {
  footprints: Footprints,
  mountain: Mountain,
  compass: Compass,
  sparkles: Sparkles,
  dumbbell: Dumbbell,
  users: Users,
};

export const HomePage: React.FC = () => {
  const { config, canViewItem, getItemAllCategories } = useSiteConfig();
  const [liveEvents, setLiveEvents] = useState<LiveAppEvent[]>([]);

  useEffect(() => {
    let active = true;
    const loadEvents = async () => {
      let loaded: LiveAppEvent[] = [];
      if (supabase) {
        try {
          const { data, error } = await supabase.rpc('get_public_website_events');
          if (!error && Array.isArray(data)) loaded = data as LiveAppEvent[];
        } catch {
          // fallback
        }
      }
      if (loaded.length === 0) {
        try {
          const r = await fetch(`${APP_URL}/api/public-events`);
          const d = await r.json();
          if (Array.isArray(d?.events)) loaded = d.events;
        } catch {
          // ignore
        }
      }
      if (active) setLiveEvents(loaded);
    };
    void loadEvents();
    return () => {
      active = false;
    };
  }, []);

  const publishedPosts = siteIndex
    .filter((i) => i.postType === 'post' && canViewItem(i))
    .filter((i) => {
      const f = config.recentPosts.filterTaxonomy.trim();
      if (!f) return true;
      return getItemAllCategories(i).includes(f);
    })
    .slice(0, config.recentPosts.count);

  const recentShishi = siteIndex
    .filter(
      (i) => i.postType === 'mec-events' && i.eventSubtype === 'shishitrail' && canViewItem(i)
    )
    .slice(0, config.recentShishi.count);

  const weeklyRoutes = siteIndex
    .filter(
      (i) => i.postType === 'mec-events' && i.eventSubtype === 'weekly_route' && canViewItem(i)
    )
    .slice(0, config.weeklyRoutes.count);

  const customHomePage = config.builderPages?.find((p) => p.slug === '__home__');
  const customHomeSections = customHomePage?.sections || [];

  const fallbackBg = publishedPosts[0]?.featuredImage || recentShishi[0]?.featuredImage || '';

  return (
    <div>
      {/* 1. FULL-BLEED HERO WITH 100% COVER VIDEO (Desktop + Mobile iOS/Android) */}
      <section className="wts-hero" style={{ minHeight: `${config.hero.heightPx}px` }}>
        <HeroVideoLayer
          videoUrl={config.hero.videoUrl}
          overlayOpacity={config.hero.overlayOpacity}
          fallbackImage={fallbackBg}
        />

        <div
          className="wts-hero-content"
          style={{
            textAlign: config.hero.align || 'right',
            fontFamily: config.hero.fontFamily
              ? `'${config.hero.fontFamily}', 'Heebo', sans-serif`
              : undefined,
          }}
        >
          {(config.hero.badgeText ?? 'WeTrail · Run. Hike. Train').trim() ? (
            <span
              className="wts-chip"
              style={{ background: 'rgba(226,112,86,0.28)', color: '#ffd9cf', marginBottom: 14 }}
            >
              {config.hero.badgeText ?? 'WeTrail · Run. Hike. Train'}
            </span>
          ) : null}
          <AnimatedHeading
            as="h1"
            style={{
              color: config.hero.titleColor || '#FFFFFF',
              fontWeight: config.hero.titleWeight ?? 900,
              fontSize: `clamp(${Math.max(30, Math.round((config.hero.titleSizePx ?? 74) * 0.56))}px, 6.5vw, ${config.hero.titleSizePx ?? 74}px)`,
            }}
          >
            {config.hero.title}
          </AnimatedHeading>
          {config.hero.subtitle?.trim() ? (
            <p
              className="wts-hero-sub"
              style={{
                color: config.hero.subtitleColor || '#F3EFFE',
                fontWeight: config.hero.subtitleWeight ?? 600,
                fontSize: `clamp(${Math.max(15, Math.round((config.hero.subtitleSizePx ?? 22) * 0.78))}px, 2.3vw, ${config.hero.subtitleSizePx ?? 22}px)`,
                marginInline: config.hero.align === 'center' ? 'auto' : undefined,
              }}
            >
              {config.hero.subtitle}
            </p>
          ) : null}
          {config.hero.regions?.trim() ? (
            <div
              className="wts-hero-regions"
              style={{
                color: config.hero.regionsColor || '#F7C3B5',
                fontSize: `${config.hero.regionsSizePx ?? 15}px`,
              }}
            >
              {config.hero.regions}
            </div>
          ) : null}
          <div
            style={{
              display: 'flex',
              gap: 12,
              flexWrap: 'wrap',
              justifyContent:
                config.hero.align === 'center'
                  ? 'center'
                  : config.hero.align === 'left'
                    ? 'flex-end'
                    : 'flex-start',
            }}
          >
            <Link to="/2joinus/" className="wts-btn" style={{ padding: '13px 26px', fontSize: 16 }}>
              להצטרפות למועדון
            </Link>
            <Link
              to="/calendar/"
              className="wts-btn wts-btn--outline"
              style={{ padding: '13px 24px', fontSize: 16 }}
            >
              <Calendar size={18} /> לוח אירועים ושישיטרייל
            </Link>
            <a
              href={APP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="wts-btn wts-btn--outline"
              style={{ padding: '13px 24px', fontSize: 16 }}
            >
              <Smartphone size={18} /> כניסה ל-WeTrailApp
            </a>
          </div>
        </div>
      </section>

      {/* 2. CONFIGURABLE INFO BOXES UNDER HERO (#6) */}
      <section
        id="אודות"
        className="wts-section"
        style={{ background: config.infoBoxes.sectionBg, color: config.infoBoxes.cardTextColor }}
      >
        <div className="wts-container">
          <div style={{ textAlign: 'center', maxWidth: 780, margin: '0 auto 38px' }}>
            <div
              style={{
                color: config.infoBoxes.accentColor,
                fontWeight: 800,
                fontSize: 15,
                marginBottom: 8,
              }}
            >
              {config.infoBoxes.eyebrow}
            </div>
            <AnimatedHeading
              as="h2"
              style={{ margin: '0 0 10px', fontSize: 'clamp(28px, 4vw, 44px)', fontWeight: 900 }}
            >
              {config.infoBoxes.heading}
            </AnimatedHeading>
          </div>

          <div className={`wts-grid-cols-${config.infoBoxes.columns}`}>
            {config.infoBoxes.items.map((item) => {
              const Icon = ICON_MAP[item.icon] || Mountain;
              const showBorder = Boolean(config.infoBoxes.showCardBorder);
              const showIconBg = Boolean(config.infoBoxes.showIconBg);
              return (
                <div
                  key={item.id}
                  style={{
                    background: config.infoBoxes.cardBg,
                    color: config.infoBoxes.cardTextColor,
                    border: showBorder
                      ? `1.5px solid ${config.infoBoxes.cardBorderColor}`
                      : 'none',
                    borderRadius: `${config.infoBoxes.cardRadiusPx}px`,
                    padding: 24,
                  }}
                >
                  <div
                    style={
                      showIconBg
                        ? {
                            width: 46,
                            height: 46,
                            borderRadius: `${Math.min(config.infoBoxes.cardRadiusPx, 6)}px`,
                            background: 'rgba(226,112,86,0.18)',
                            color: config.infoBoxes.accentColor,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginBottom: 14,
                          }
                        : {
                            color: config.infoBoxes.accentColor,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            marginBottom: 14,
                          }
                    }
                  >
                    <Icon size={showIconBg ? 24 : 30} />
                  </div>
                  <h3 style={{ margin: '0 0 8px', fontSize: 20, fontWeight: 800 }}>{item.title}</h3>
                  <p style={{ margin: 0, fontSize: 15, opacity: 0.88 }}>{item.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CUSTOM USER-BUILT SECTIONS ADDED TO HOMEPAGE VIA PAGE BUILDER */}
      {customHomeSections.length > 0 ? <BuilderRenderer sections={customHomeSections} /> : null}

      {/* LIVE UPCOMING EVENTS FOR THE NEXT 7 DAYS ONLY (SYNCED FROM WETRAILAPP) */}
      {(() => {
        const nowMs = Date.now();
        const weekAheadMs = nowMs + 7 * 24 * 60 * 60 * 1000;
        const thisWeekEvents = liveEvents.filter((ev) => {
          const startMs = new Date(ev.starts_at).getTime();
          const endMs = new Date(ev.ends_at).getTime();
          return endMs >= nowMs && startMs <= weekAheadMs;
        });
        if (thisWeekEvents.length === 0) return null;

        const allTypes = [
          ...DEFAULT_SITE_EVENT_TYPES,
          ...(config.customEventTypes || []).filter(
            (ct) => !DEFAULT_SITE_EVENT_TYPES.some((d) => d.slug === ct.slug)
          ),
        ];
        const getEvLabel = (ev: LiveAppEvent) => {
          const slug = ev.event_type_slug || (ev.kind === 'premium_event' ? 'other_events' : ev.kind);
          return allTypes.find((t) => t.slug === slug)?.label || 'אירוע WeTrail';
        };

        return (
          <section className="wts-section wts-section--warm">
            <div className="wts-container">
              <div className="wts-section-head">
                <div>
                  <span className="wts-chip wts-chip--ok" style={{ marginBottom: 6 }}>
                    מסונכרן חי עם WeTrailApp · 7 הימים הקרובים
                  </span>
                  <AnimatedHeading as="h2">אימונים ואירועים בשבוע הקרוב</AnimatedHeading>
                </div>
                <Link to="/calendar/" className="wts-btn wts-btn--dark-outline">
                  לכל לוח האירועים <ArrowLeft size={16} />
                </Link>
              </div>
              <div className="wts-grid-3">
                {thisWeekEvents.map((ev) => (
                  <article
                    key={ev.id}
                    className="wts-card"
                    style={{ borderRadius: `${config.recentShishi.cardRadiusPx}px` }}
                  >
                    {ev.cover_image_url ? (
                      <img src={ev.cover_image_url} alt={ev.title} className="wts-card-img" />
                    ) : null}
                    <div className="wts-card-body">
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <span className="wts-chip wts-chip--navy">
                          {getEvLabel(ev)}
                        </span>
                        {ev.grants_shishitrail_count ? (
                          <span className="wts-chip">
                            <Gift size={12} /> +{ev.grants_shishitrail_count} שישיטרייל במתנה
                          </span>
                        ) : null}
                      </div>
                      <h3 className="wts-card-title">{ev.title}</h3>
                      <div className="wts-card-meta">
                        {new Date(ev.starts_at).toLocaleDateString('he-IL', {
                          weekday: 'long',
                          day: 'numeric',
                          month: 'long',
                        })}{' '}
                        ·{' '}
                        {new Date(ev.starts_at).toLocaleTimeString('he-IL', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                        {ev.trainer_name ? ` · ${ev.trainer_name}` : ''}
                      </div>
                      <p className="wts-card-meta" style={{ flex: 1 }}>
                        {ev.description?.slice(0, 140)}
                      </p>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 'auto' }}>
                        <Link
                          to={`/event/${ev.id}/`}
                          className="wts-btn"
                          style={{ flex: 1 }}
                        >
                          לפרטים על האירוע
                        </Link>
                        <a
                          href={ev.landing_url || APP_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="wts-btn wts-btn--dark-outline"
                          style={{ padding: '10px 12px' }}
                          title="רישום באפליקציה"
                        >
                          <Smartphone size={15} />
                        </a>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        );
      })()}

      {/* 3. RECENT POSTS BY CATEGORY/TAG (#7) */}
      <div
        className="wts-section-banner"
        style={{
          background: config.recentPosts.bannerBg,
          color: config.recentPosts.bannerTextColor,
        }}
      >
        <AnimatedHeading as="h2">
          {config.recentPosts.title}
          {config.recentPosts.filterTaxonomy ? ` · ${config.recentPosts.filterTaxonomy}` : ''}
        </AnimatedHeading>
      </div>
      <section className="wts-section" style={{ background: config.recentPosts.sectionBg }}>
        <div className="wts-container">
          <div className={`wts-grid-cols-${config.recentPosts.columns}`}>
            {publishedPosts.map((post) => (
              <Link
                key={post.id}
                to={post.routePath}
                className="wts-card"
                style={{
                  background: config.recentPosts.cardBg,
                  borderColor: config.recentPosts.cardBorderColor,
                  borderRadius: `${config.recentPosts.cardRadiusPx}px`,
                }}
              >
                {post.featuredImage ? (
                  <img src={post.featuredImage} alt={post.title} className="wts-card-img" />
                ) : null}
                <div className="wts-card-body">
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {getItemAllCategories(post)
                      .slice(0, 2)
                      .map((c) => (
                        <span key={c} className="wts-chip">
                          {c}
                        </span>
                      ))}
                  </div>
                  <h3 className="wts-card-title">{post.title}</h3>
                  <div className="wts-card-meta">{post.postDate.slice(0, 10)}</div>
                  <p className="wts-card-meta" style={{ margin: 0, flex: 1 }}>
                    {post.summary}
                  </p>
                  <span style={{ color: '#e27056', fontWeight: 800, fontSize: 14, marginTop: 6 }}>
                    לקריאה מלאה ←
                  </span>
                </div>
              </Link>
            ))}
          </div>
          <div style={{ textAlign: 'center', marginTop: 28 }}>
            <Link to="/articles/" className="wts-btn wts-btn--dark-outline">
              לכל הפוסטים, המחנות והמאמרים <ArrowLeft size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. RECENT SHISHITRAIL SECTION WITH DISTINCT COLOR BANNER & OUTER SEPARATION (#8) */}
      <div
        className="wts-section-banner"
        style={{
          background: config.recentShishi.bannerBg,
          color: config.recentShishi.bannerTextColor,
        }}
      >
        <AnimatedHeading as="h2">{config.recentShishi.title}</AnimatedHeading>
      </div>
      <section className="wts-section" style={{ background: config.recentShishi.sectionBg }}>
        <div className="wts-container">
          <div className={`wts-grid-cols-${config.recentShishi.columns}`}>
            {recentShishi.map((ev) => (
              <Link
                key={ev.id}
                to={ev.routePath}
                className="wts-card"
                style={{
                  background: config.recentShishi.cardBg,
                  borderColor: config.recentShishi.cardBorderColor,
                  borderRadius: `${config.recentShishi.cardRadiusPx}px`,
                }}
              >
                {ev.featuredImage ? (
                  <img src={ev.featuredImage} alt={ev.title} className="wts-card-img" />
                ) : null}
                <div className="wts-card-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                    <span className="wts-chip wts-chip--navy">
                      שישיטרייל · {ev.mecStartDate || ev.postDate.slice(0, 10)}
                    </span>
                    {ev.hasGpx ? (
                      <span className="wts-chip">
                        <Lock size={11} /> GPX מוגן
                      </span>
                    ) : null}
                  </div>
                  <h3 className="wts-card-title">{ev.title}</h3>
                  <p className="wts-card-meta" style={{ margin: 0 }}>
                    {ev.summary.slice(0, 115)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
          <div style={{ textAlign: 'center', marginTop: 26 }}>
            <Link to="/archive/shishitrail/" className="wts-btn wts-btn--dark-outline">
              לכל ארכיון שישיטרייל <ArrowLeft size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. WEEKLY ROUTES ("מסלול אחד בשבוע") WITH DISTINCT COLOR BANNER & OUTER SEPARATION (#9) */}
      <div
        className="wts-section-banner"
        style={{
          background: config.weeklyRoutes.bannerBg,
          color: config.weeklyRoutes.bannerTextColor,
        }}
      >
        <AnimatedHeading as="h2">{config.weeklyRoutes.title}</AnimatedHeading>
      </div>
      <section className="wts-section" style={{ background: config.weeklyRoutes.sectionBg }}>
        <div className="wts-container">
          <div className={`wts-grid-cols-${config.weeklyRoutes.columns}`}>
            {weeklyRoutes.map((r) => (
              <Link
                key={r.id}
                to={r.routePath}
                className="wts-card"
                style={{
                  background: config.weeklyRoutes.cardBg,
                  borderColor: config.weeklyRoutes.cardBorderColor,
                  borderRadius: `${config.weeklyRoutes.cardRadiusPx}px`,
                }}
              >
                {r.featuredImage ? (
                  <img src={r.featuredImage} alt={r.title} className="wts-card-img" />
                ) : null}
                <div className="wts-card-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                    <span className="wts-chip wts-chip--ok">מסלול אחד בשבוע</span>
                    {r.hasGpx ? (
                      <span className="wts-chip">
                        <Lock size={11} /> GPX מוגן
                      </span>
                    ) : null}
                  </div>
                  <h3 className="wts-card-title">{r.title}</h3>
                  <p className="wts-card-meta" style={{ margin: 0 }}>
                    {r.summary.slice(0, 115)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
          <div style={{ textAlign: 'center', marginTop: 26 }}>
            <Link to="/archive/weekly_route/" className="wts-btn wts-btn--dark-outline">
              לכל ארכיון מסלול אחד בשבוע <ArrowLeft size={16} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
