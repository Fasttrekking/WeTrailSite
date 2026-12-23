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
import type { InfoBoxItem, LiveAppEvent, SiteIndexItem } from '../types/site';
import { APP_URL } from '../components/Layout';
import { useSiteConfig } from '../context/SiteConfigContext';
import { AnimatedHeading } from '../components/AnimatedHeading';
import { BuilderRenderer } from '../components/BuilderRenderer';

const siteIndex = rawIndex as SiteIndexItem[];

const ICON_MAP: Record<InfoBoxItem['icon'], React.FC<{ size?: number }>> = {
  footprints: Footprints,
  mountain: Mountain,
  compass: Compass,
  sparkles: Sparkles,
  dumbbell: Dumbbell,
  users: Users,
};

const COACH_SLUGS = [
  'ilan-frisch',
  'ety-frisch',
  'ayelet-tal',
  'yoav-koster',
  'arik-hoffman',
  'amit-assa',
  'אברהם-דייטש',
];

function extractYoutubeId(rawUrl: string): string | null {
  if (!rawUrl) return null;
  const m = rawUrl.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/
  );
  return m ? m[1] : null;
}

export const HomePage: React.FC = () => {
  const { config, canViewItem, getItemAllCategories } = useSiteConfig();
  const [liveEvents, setLiveEvents] = useState<LiveAppEvent[]>([]);

  useEffect(() => {
    fetch(`${APP_URL}/api/public-events`)
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d?.events)) setLiveEvents(d.events);
      })
      .catch(() => undefined);
  }, []);

  const ytId = extractYoutubeId(config.hero.videoUrl);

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

  const coaches = COACH_SLUGS.map((slug) =>
    siteIndex.find((i) => i.postType === 'page' && i.slug === slug && canViewItem(i))
  ).filter((x): x is SiteIndexItem => Boolean(x));

  const customHomePage = config.builderPages?.find((p) => p.slug === '__home__');
  const customHomeSections = customHomePage?.sections || [];

  const fallbackBg = publishedPosts[0]?.featuredImage || recentShishi[0]?.featuredImage || '';

  return (
    <div>
      {/* 1. FULL-BLEED HERO WITH 100% COVER VIDEO */}
      <section className="wts-hero" style={{ minHeight: `${config.hero.heightPx}px` }}>
        {ytId ? (
          <div className="wts-hero-video-wrap" aria-hidden="true">
            <iframe
              className="wts-hero-video-iframe"
              src={`https://www.youtube.com/embed/${ytId}?autoplay=1&mute=1&loop=1&playlist=${ytId}&controls=0&showinfo=0&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3`}
              title="WeTrail Hero Video"
              allow="autoplay; encrypted-media"
            />
          </div>
        ) : fallbackBg ? (
          <img src={fallbackBg} alt="WeTrail" className="wts-hero-bg" />
        ) : null}

        <div
          className="wts-hero-overlay"
          style={{
            background: `linear-gradient(180deg, rgba(16,8,54,${config.hero.overlayOpacity}) 0%, rgba(16,8,54,${Math.min(
              0.88,
              config.hero.overlayOpacity + 0.16
            )}) 100%)`,
          }}
        />

        <div className="wts-hero-content">
          <span
            className="wts-chip"
            style={{ background: 'rgba(226,112,86,0.28)', color: '#ffd9cf', marginBottom: 14 }}
          >
            WeTrail · Run. Hike. Train
          </span>
          <AnimatedHeading as="h1">{config.hero.title}</AnimatedHeading>
          <p className="wts-hero-sub">{config.hero.subtitle}</p>
          <div className="wts-hero-regions">{config.hero.regions}</div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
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
              return (
                <div
                  key={item.id}
                  style={{
                    background: config.infoBoxes.cardBg,
                    color: config.infoBoxes.cardTextColor,
                    border: `1.5px solid ${config.infoBoxes.cardBorderColor}`,
                    borderRadius: `${config.infoBoxes.cardRadiusPx}px`,
                    padding: 24,
                  }}
                >
                  <div
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: `${Math.min(config.infoBoxes.cardRadiusPx, 6)}px`,
                      background: 'rgba(226,112,86,0.18)',
                      color: config.infoBoxes.accentColor,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 14,
                    }}
                  >
                    <Icon size={24} />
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

      {/* LIVE UPCOMING EVENTS SYNCED FROM WETRAILAPP */}
      {liveEvents.length > 0 ? (
        <section className="wts-section wts-section--warm">
          <div className="wts-container">
            <div className="wts-section-head">
              <div>
                <span className="wts-chip wts-chip--ok" style={{ marginBottom: 6 }}>
                  מסונכרן חי עם WeTrailApp
                </span>
                <AnimatedHeading as="h2">אירועים קרובים להרשמה</AnimatedHeading>
              </div>
              <Link to="/calendar/" className="wts-btn wts-btn--dark-outline">
                לכל לוח האירועים <ArrowLeft size={16} />
              </Link>
            </div>
            <div className="wts-grid-3">
              {liveEvents.slice(0, 6).map((ev) => (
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
                        {ev.kind === 'shishitrail' ? 'שישיטרייל' : 'אירוע מיוחד'}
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
                      })}
                    </div>
                    <p className="wts-card-meta" style={{ flex: 1 }}>
                      {ev.description?.slice(0, 140)}
                    </p>
                    <a
                      href={ev.landing_url || APP_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="wts-btn"
                      style={{ width: '100%' }}
                    >
                      לפרטים והרשמה
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      ) : null}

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
            <Link to="/calendar/" className="wts-btn wts-btn--dark-outline">
              לכל ארכיון שישיטרייל ולוח האירועים <ArrowLeft size={16} />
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
            <Link to="/calendar/?tab=weekly" className="wts-btn wts-btn--dark-outline">
              לכל סדרת מסלול אחד בשבוע <ArrowLeft size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* 6. COACH TEAM */}
      {coaches.length > 0 ? (
        <section className="wts-section" style={{ background: '#FFFFFF' }}>
          <div className="wts-container">
            <div className="wts-section-head">
              <AnimatedHeading as="h2">צוות המאמנים של WeTrail</AnimatedHeading>
              <Link to="/about/" className="wts-btn wts-btn--dark-outline">
                עוד על המועדון <ArrowLeft size={16} />
              </Link>
            </div>
            <div className="wts-grid-4">
              {coaches.map((c) => (
                <Link key={c.id} to={c.routePath} className="wts-card">
                  {c.featuredImage ? (
                    <img
                      src={c.featuredImage}
                      alt={c.title}
                      className="wts-card-img"
                      style={{ height: 210, objectPosition: 'top' }}
                    />
                  ) : null}
                  <div className="wts-card-body">
                    <h3 className="wts-card-title">{c.title}</h3>
                    <span style={{ color: '#e27056', fontWeight: 700, fontSize: 13 }}>
                      להיכרות עם המאמן/ת ←
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
};
