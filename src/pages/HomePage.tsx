import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Compass,
  Dumbbell,
  Footprints,
  Gift,
  Mountain,
  Smartphone,
  Sparkles,
  Users,
} from 'lucide-react';
import rawIndex from '../data/siteIndex.json';
import type { LiveAppEvent, SiteIndexItem } from '../types/site';
import { APP_URL } from '../components/Layout';

const siteIndex = rawIndex as SiteIndexItem[];

const CLUB_ACTIVITIES = [
  {
    icon: Footprints,
    title: 'אימוני ריצה וטכניקה',
    text: 'אימוני שטח ללמידת טכניקת ריצה נכונה ואימוני סיבולת ומהירות באצטדיון.',
  },
  {
    icon: Mountain,
    title: 'ריצות שטח · שישיטרייל',
    text: 'בימי שישי אחת לשבוע ריצת שטח ארוכה בליווי המאמנים שלנו, בחלוקה לקבוצות לפי מרחקים וקצבים.',
  },
  {
    icon: Compass,
    title: 'הליכה ספורטיבית · Fast Trekking',
    text: 'אימוני הליכה ספורטיבית Fast Trekking ושיפור טכניקה ועליות בשטח.',
  },
  {
    icon: Sparkles,
    title: 'מסעות ומחנות אימונים',
    text: 'בארץ ובעולם — חוויות שטח יוצאות דופן באלפים, יוון, רמון ואילת עם זיכרונות לכל החיים.',
  },
  {
    icon: Dumbbell,
    title: 'מוביליטי וכוח',
    text: 'שיפור טווח התנועה ועבודה מדויקת על מכניקת השרירים הנמצאים תחת עומס בזמן הריצה.',
  },
  {
    icon: Users,
    title: 'אימוני מתיחות וקהילה',
    text: 'אימוני מתיחות להארכת השרירים ושמירה עליהם — בתוך קהילה חמה ומלווה.',
  },
];

const COACH_SLUGS = [
  'ilan-frisch',
  'ety-frisch',
  'ayelet-tal',
  'yoav-koster',
  'arik-hoffman',
  'amit-assa',
  'אברהם-דייטש',
];

export const HomePage: React.FC = () => {
  const [liveEvents, setLiveEvents] = useState<LiveAppEvent[]>([]);

  useEffect(() => {
    fetch(`${APP_URL}/api/public-events`)
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d?.events)) setLiveEvents(d.events);
      })
      .catch(() => undefined);
  }, []);

  const publishedPosts = siteIndex
    .filter((i) => i.postType === 'post' && i.status === 'publish')
    .slice(0, 6);

  const recentShishi = siteIndex
    .filter(
      (i) =>
        i.postType === 'mec-events' &&
        i.status === 'publish' &&
        i.eventSubtype === 'shishitrail'
    )
    .slice(0, 6);

  const weeklyRoutes = siteIndex
    .filter(
      (i) =>
        i.postType === 'mec-events' &&
        i.status === 'publish' &&
        i.eventSubtype === 'weekly_route'
    )
    .slice(0, 6);

  const coaches = COACH_SLUGS.map((slug) =>
    siteIndex.find((i) => i.postType === 'page' && i.slug === slug)
  ).filter((x): x is SiteIndexItem => Boolean(x));

  const heroBg = publishedPosts[0]?.featuredImage || recentShishi[0]?.featuredImage || '';

  return (
    <div>
      {/* 1. HERO SECTION */}
      <section className="wts-hero">
        {heroBg ? <img src={heroBg} alt="WeTrail" className="wts-hero-bg" /> : null}
        <div className="wts-hero-content">
          <span
            className="wts-chip"
            style={{ background: 'rgba(226,112,86,0.24)', color: '#ffd9cf', marginBottom: 14 }}
          >
            WeTrail · Run. Hike. Train
          </span>
          <h1>שטח זה אנחנו !</h1>
          <p className="wts-hero-sub">
            שגרת אימונים שבועית / מסעות ומחנות אימונים בארץ ובעולם / הכוונה וליווי אישי
          </p>
          <div className="wts-hero-regions">
            פעילות באזור המרכז · באזור השפלה · באזור השרון
          </div>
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
              <Smartphone size={18} /> כניסה לאפליקציית WeTrailApp
            </a>
          </div>
        </div>
      </section>

      {/* 2. LIVE SYNCED UPCOMING EVENTS FROM WETRAILAPP */}
      {liveEvents.length > 0 ? (
        <section className="wts-section wts-section--warm">
          <div className="wts-container">
            <div className="wts-section-head">
              <div>
                <span className="wts-chip wts-chip--ok" style={{ marginBottom: 6 }}>
                  מסונכרן חי עם WeTrailApp
                </span>
                <h2>אירועים קרובים ושישיטרייל</h2>
              </div>
              <Link to="/calendar/" className="wts-btn wts-btn--dark-outline">
                לכל לוח האירועים <ArrowLeft size={16} />
              </Link>
            </div>
            <div className="wts-grid-3">
              {liveEvents.slice(0, 6).map((ev) => {
                const dateLabel = new Date(ev.starts_at).toLocaleDateString('he-IL', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                });
                const isInternal =
                  ev.landing_url &&
                  (ev.landing_url.startsWith('/') || ev.landing_url.includes('wetrail.co.il'));
                const internalPath = isInternal
                  ? ev.landing_url!.replace(/^https?:\/\/(?:www\.)?wetrail\.co\.il/i, '') || '/'
                  : null;

                return (
                  <article key={ev.id} className="wts-card">
                    {ev.cover_image_url ? (
                      <img src={ev.cover_image_url} alt={ev.title} className="wts-card-img" />
                    ) : null}
                    <div className="wts-card-body">
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <span className="wts-chip wts-chip--navy">
                          {ev.kind === 'shishitrail' ? 'שישיטרייל' : 'אירוע מיוחד WeTrail'}
                        </span>
                        {ev.grants_shishitrail_count && ev.grants_shishitrail_count > 0 ? (
                          <span className="wts-chip">
                            <Gift size={12} /> +{ev.grants_shishitrail_count} שישיטרייל במתנה
                          </span>
                        ) : null}
                      </div>
                      <h3 className="wts-card-title">{ev.title}</h3>
                      <div className="wts-card-meta">{dateLabel}</div>
                      {ev.description ? (
                        <p className="wts-card-meta" style={{ margin: '4px 0 10px', flex: 1 }}>
                          {ev.description.slice(0, 140)}
                        </p>
                      ) : null}
                      {internalPath ? (
                        <Link to={internalPath} className="wts-btn" style={{ width: '100%' }}>
                          לפרטים והרשמה
                        </Link>
                      ) : (
                        <a
                          href={ev.landing_url || APP_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="wts-btn"
                          style={{ width: '100%' }}
                        >
                          לפרטים והרשמה באפליקציה
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      ) : null}

      {/* 3. CLUB PROGRAMS (6 CARDS ON DARK NAVY) */}
      <section id="אודות" className="wts-section wts-section--navy">
        <div className="wts-container">
          <div style={{ textAlign: 'center', maxWidth: 760, margin: '0 auto 38px' }}>
            <div style={{ color: '#e27056', fontWeight: 800, fontSize: 15, marginBottom: 8 }}>
              בואו להיות חברים במועדון שלנו · צוות המאמנים מחכה לכם
            </div>
            <h2 style={{ margin: '0 0 10px', fontSize: 'clamp(28px, 4vw, 44px)', fontWeight: 900 }}>
              השטח והטבע אף פעם לא היו קרובים כל כך!
            </h2>
          </div>

          <div className="wts-grid-3">
            {CLUB_ACTIVITIES.map((act) => {
              const Icon = act.icon;
              return (
                <div key={act.title} className="wts-card wts-card--dark" style={{ padding: 24 }}>
                  <div
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 14,
                      background: 'rgba(226,112,86,0.18)',
                      color: '#e27056',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 14,
                    }}
                  >
                    <Icon size={24} />
                  </div>
                  <h3 className="wts-card-title" style={{ marginBottom: 8 }}>
                    {act.title}
                  </h3>
                  <p className="wts-card-meta" style={{ margin: 0, fontSize: 15 }}>
                    {act.text}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. RECENT POSTS & SEASON CAMPS (CORAL BANNER + 3x2 GRID) */}
      <div className="wts-coral-banner">
        <h2>פוסטים, מסעות ומחנות אימונים אחרונים</h2>
      </div>
      <section className="wts-section">
        <div className="wts-container">
          <div className="wts-grid-3">
            {publishedPosts.map((post) => (
              <Link key={post.id} to={post.routePath} className="wts-card">
                {post.featuredImage ? (
                  <img src={post.featuredImage} alt={post.title} className="wts-card-img" />
                ) : null}
                <div className="wts-card-body">
                  <div className="wts-card-meta">{post.postDate.slice(0, 10)}</div>
                  <h3 className="wts-card-title">{post.title}</h3>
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
              לכל 38 הפוסטים, המחנות והמאמרים <ArrowLeft size={16} />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. RECENT SHISHITRAIL EVENTS */}
      <section className="wts-section wts-section--warm">
        <div className="wts-container">
          <div className="wts-section-head">
            <h2>שישיטרייל אחרונים</h2>
            <Link to="/calendar/" className="wts-btn wts-btn--dark-outline">
              לארכיון ולוח האירועים <ArrowLeft size={16} />
            </Link>
          </div>
          <div className="wts-grid-3">
            {recentShishi.map((ev) => (
              <Link key={ev.id} to={ev.routePath} className="wts-card">
                {ev.featuredImage ? (
                  <img src={ev.featuredImage} alt={ev.title} className="wts-card-img" />
                ) : null}
                <div className="wts-card-body">
                  <span className="wts-chip">שישיטרייל · {ev.mecStartDate || ev.postDate.slice(0, 10)}</span>
                  <h3 className="wts-card-title">{ev.title}</h3>
                  <p className="wts-card-meta" style={{ margin: 0 }}>
                    {ev.summary.slice(0, 120)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 6. WEEKLY ROUTES ("מסלול אחד בשבוע") */}
      <section className="wts-section">
        <div className="wts-container">
          <div className="wts-section-head">
            <h2>מסלול אחד בשבוע · מסלולי שטח מומלצים</h2>
            <Link to="/calendar/?tab=weekly" className="wts-btn wts-btn--dark-outline">
              לכל המסלולים <ArrowLeft size={16} />
            </Link>
          </div>
          <div className="wts-grid-3">
            {weeklyRoutes.map((r) => (
              <Link key={r.id} to={r.routePath} className="wts-card">
                {r.featuredImage ? (
                  <img src={r.featuredImage} alt={r.title} className="wts-card-img" />
                ) : null}
                <div className="wts-card-body">
                  <span className="wts-chip wts-chip--navy">מסלול אחד בשבוע</span>
                  <h3 className="wts-card-title">{r.title}</h3>
                  <p className="wts-card-meta" style={{ margin: 0 }}>
                    {r.summary.slice(0, 115)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 7. COACH TEAM */}
      {coaches.length > 0 ? (
        <section className="wts-section wts-section--warm">
          <div className="wts-container">
            <div className="wts-section-head">
              <h2>צוות המאמנים של WeTrail</h2>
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
