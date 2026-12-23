import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Download, ExternalLink, Lock, Map, Navigation, ShoppingBag, Smartphone } from 'lucide-react';
import rawIndex from '../data/siteIndex.json';
import type { SiteDetailItem, SiteIndexItem } from '../types/site';
import { APP_URL } from '../components/Layout';
import { EventRegistrationForm } from '../components/EventRegistrationForm';
import { useSiteConfig } from '../context/SiteConfigContext';
import { AnimatedHeading } from '../components/AnimatedHeading';
import { BuilderRenderer } from '../components/BuilderRenderer';
import { PageHeroBanner } from '../components/HeroVideoLayer';

const siteIndex = rawIndex as SiteIndexItem[];

function normalizePath(raw: string): string {
  let p = raw;
  try {
    p = decodeURIComponent(p);
  } catch {
    // keep raw
  }
  p = p.replace(/\/+$/, '');
  return (p || '/').toLowerCase();
}

export const DynamicContentPage: React.FC = () => {
  const { pathname } = useLocation();
  const {
    config,
    isAdmin,
    isActiveMember,
    canViewItem,
    getItemAccessLevel,
    getItemAllCategories,
    canViewGpx,
  } = useSiteConfig();
  const [detail, setDetail] = useState<SiteDetailItem | null>(null);
  const [loading, setLoading] = useState(true);

  const normCurrent = normalizePath(pathname);
  const customBuilderPage = (config.builderPages || []).find(
    (p) => p.slug !== '__home__' && normalizePath(`/${p.slug}/`) === normCurrent
  );
  const matched = siteIndex.find((item) => normalizePath(item.routePath) === normCurrent);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (customBuilderPage) {
      document.title = `${customBuilderPage.title} · WeTrail`;
      setLoading(false);
      return;
    }
    if (!matched) {
      setDetail(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetch(`/content/${matched.contentFile}`)
      .then((r) => r.json())
      .then((d: SiteDetailItem) => {
        setDetail(d);
        document.title = `${d.title} · WeTrail`;
      })
      .catch(() => setDetail(null))
      .finally(() => setLoading(false));
  }, [matched?.id, customBuilderPage?.id]);

  // Render custom page created in WeTrail Page Builder!
  if (customBuilderPage) {
    const allowed =
      isAdmin ||
      (customBuilderPage.status === 'publish' &&
        (customBuilderPage.accessLevel === 'public' ||
          (customBuilderPage.accessLevel === 'members_only' && isActiveMember)));
    if (!allowed) {
      return (
        <div className="wts-container" style={{ padding: '112px 20px 72px', maxWidth: 640, textAlign: 'center' }}>
          <div style={{ background: '#100836', color: '#fff', padding: 32 }}>
            <Lock size={40} color="#e27056" style={{ marginBottom: 12 }} />
            <AnimatedHeading as="h1" style={{ margin: '0 0 10px', fontSize: 28 }}>
              עמוד זה מוגן בהרשאת גישה
            </AnimatedHeading>
            <Link to="/" className="wts-btn">
              חזרה לדף הבית
            </Link>
          </div>
        </div>
      );
    }
    const firstSec = customBuilderPage.sections[0];
    const firstSecOnlyHeaderEls =
      Boolean(firstSec) &&
      firstSec.elements.every((e) => e.type === 'heading' || e.type === 'text' || e.type === 'spacer');
    const firstSecIsHeader =
      firstSecOnlyHeaderEls &&
      (firstSec.name.includes('כותרת') || firstSec.backgroundColor.toLowerCase() === '#100836');

    const heroHeadingEl = firstSecIsHeader
      ? firstSec.elements.find((e) => e.type === 'heading')
      : undefined;
    const heroSubtitleEls = firstSecIsHeader
      ? firstSec.elements.filter((e) => e.type === 'text')
      : [];
    const remainingSections = firstSecIsHeader
      ? customBuilderPage.sections.slice(1)
      : customBuilderPage.sections;

    const backTo =
      matched?.postType === 'mec-events'
        ? '/calendar/'
        : matched?.postType === 'post'
          ? '/articles/'
          : '/';
    const backLabel =
      matched?.postType === 'mec-events'
        ? 'חזרה ללוח האירועים'
        : matched?.postType === 'post'
          ? 'חזרה לכל הפוסטים'
          : 'חזרה לדף הבית';

    const displayTitle =
      heroHeadingEl && heroHeadingEl.type === 'heading'
        ? heroHeadingEl.text
        : customBuilderPage.title;

    return (
      <div style={{ background: customBuilderPage.pageBgColor || undefined, minHeight: '60vh' }}>
        <PageHeroBanner
          videoUrlOverride={
            customBuilderPage.heroVideoUrl ||
            (firstSecIsHeader ? firstSec.backgroundVideoUrl : undefined)
          }
          overlayOpacityOverride={firstSecIsHeader ? firstSec.backgroundVideoOverlay : undefined}
          backgroundColor={firstSecIsHeader ? firstSec.backgroundColor : undefined}
        >
          <Link
            to={backTo}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              color: '#ffd9cf',
              fontSize: 14,
              fontWeight: 700,
              marginBottom: 12,
            }}
          >
            <ArrowRight size={15} />
            {backLabel}
          </Link>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
            <span className="wts-chip" style={{ background: 'rgba(226,112,86,0.24)', color: '#ffd9cf' }}>
              {matched?.postType === 'mec-events'
                ? 'שישיטרייל / אירוע WeTrail'
                : matched?.postType === 'post'
                  ? 'פוסט / מחנה WeTrail'
                  : 'WeTrail'}
            </span>
            {(customBuilderPage.categories || []).slice(0, 3).map((cat) => (
              <span
                key={cat}
                className="wts-chip"
                style={{ background: 'rgba(255,255,255,0.14)', color: '#fff' }}
              >
                {cat}
              </span>
            ))}
          </div>
          <AnimatedHeading
            as="h1"
            style={
              heroHeadingEl && heroHeadingEl.type === 'heading'
                ? { color: heroHeadingEl.color, textAlign: heroHeadingEl.align }
                : undefined
            }
          >
            {displayTitle}
          </AnimatedHeading>
          {heroSubtitleEls.map((sub) =>
            sub.type === 'text' ? (
              <p
                key={sub.id}
                style={{
                  margin: '8px 0 0',
                  color: sub.color || '#d6d2ec',
                  fontSize: `${sub.fontSizePx || 16}px`,
                  textAlign: sub.align,
                  whiteSpace: 'pre-wrap',
                }}
              >
                {sub.content}
              </p>
            ) : null
          )}
        </PageHeroBanner>

        <BuilderRenderer sections={remainingSections} />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="wts-container" style={{ padding: '64px 20px', textAlign: 'center' }}>
        טוען עמוד...
      </div>
    );
  }

  if (!matched || !detail) {
    return (
      <div className="wts-container" style={{ padding: '112px 20px 72px', textAlign: 'center' }}>
        <AnimatedHeading as="h1" style={{ color: '#100836', fontSize: 34 }}>
          העמוד לא נמצא
        </AnimatedHeading>
        <p style={{ color: '#4b476a' }}>
          הכתובת שביקשתם אינה קיימת — תוכלו לעבור לדף הבית, לחיפוש או ללוח האירועים.
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', marginTop: 20 }}>
          <Link to="/" className="wts-btn">
            חזרה לדף הבית
          </Link>
          <Link to="/calendar/" className="wts-btn wts-btn--dark-outline">
            לוח אירועים
          </Link>
        </div>
      </div>
    );
  }

  // Enforce page/post access rules (admin_only / members_only)
  const accessLevel = getItemAccessLevel(matched);
  if (!canViewItem(matched)) {
    return (
      <div className="wts-container" style={{ padding: '72px 20px', maxWidth: 640, textAlign: 'center' }}>
        <div
          style={{
            background: '#100836',
            color: '#fff',
            padding: 32,
            borderRadius: `${config.buttons.radiusPx}px`,
          }}
        >
          <Lock size={40} color="#e27056" style={{ marginBottom: 12 }} />
          <AnimatedHeading as="h1" style={{ margin: '0 0 10px', fontSize: 28 }}>
            {accessLevel === 'members_only'
              ? 'תוכן בלעדי למנויים פעילים ב-WeTrail'
              : 'עמוד זה אינו פתוח לצפייה ציבורית'}
          </AnimatedHeading>
          <p style={{ color: '#d6d2ec', marginBottom: 22 }}>
            {accessLevel === 'members_only'
              ? 'הגישה לעמוד זה פתוחה למנויי המועדון הפעילים בלבד. התחברו דרך WeTrailApp או הצטרפו למועדון.'
              : 'הגישה לעמוד זה מוגבלת להנהלת המועדון בלבד.'}
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            <a href={APP_URL} target="_blank" rel="noopener noreferrer" className="wts-btn">
              <Smartphone size={16} /> כניסה ל-WeTrailApp
            </a>
            <Link to="/studio" className="wts-btn wts-btn--outline">
              התחברות מנהל / מנוי
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isEvent = detail.postType === 'mec-events';
  const isWeeklyRoute = detail.eventSubtype === 'weekly_route';
  const eventDateForPolicy = detail.mec?.startDate || detail.postDate;
  const gpxAllowed = canViewGpx(eventDateForPolicy, isWeeklyRoute);
  const hasAnyLogistics =
    detail.extractedLinks.gpxUrls.length > 0 ||
    detail.extractedLinks.allTrailsUrls.length > 0 ||
    detail.extractedLinks.wazeUrls.length > 0;

  const activePolicy = isWeeklyRoute
    ? config.gpxAccess.weeklyRoutePolicy
    : config.gpxAccess.shishitrailPolicy;

  const showRegForm =
    detail.slug.includes('tzur-kesher') ||
    detail.slug.includes('joinus') ||
    detail.slug.includes('new-member') ||
    detail.postType === 'e-landing-page' ||
    (detail.postType === 'post' && /2026|2027|camp|weekend|workshop/i.test(detail.slug));

  return (
    <div>
      <PageHeroBanner>
        <Link
          to={isEvent ? '/calendar/' : detail.postType === 'post' ? '/articles/' : '/'}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            color: '#ffd9cf',
            fontSize: 14,
            fontWeight: 700,
            marginBottom: 12,
          }}
        >
          <ArrowRight size={15} />
          {isEvent ? 'חזרה ללוח האירועים' : detail.postType === 'post' ? 'חזרה לכל הפוסטים' : 'חזרה לדף הבית'}
        </Link>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
          <span className="wts-chip" style={{ background: 'rgba(226,112,86,0.24)', color: '#ffd9cf' }}>
            {isEvent
              ? isWeeklyRoute
                ? 'מסלול אחד בשבוע'
                : 'שישיטרייל / אירוע WeTrail'
              : detail.postType === 'post'
                ? 'פוסט / מחנה WeTrail'
                : 'WeTrail'}
          </span>
          {detail.mec?.startDate ? (
            <span className="wts-chip" style={{ background: 'rgba(255,255,255,0.14)', color: '#fff' }}>
              תאריך: {detail.mec.startDate}
            </span>
          ) : null}
          {getItemAllCategories(matched)
            .slice(0, 3)
            .map((cat) => (
              <span
                key={cat}
                className="wts-chip"
                style={{ background: 'rgba(255,255,255,0.14)', color: '#fff' }}
              >
                {cat}
              </span>
            ))}
        </div>
        <AnimatedHeading as="h1">{detail.title}</AnimatedHeading>
      </PageHeroBanner>

      <section className="wts-section" style={{ paddingTop: 34 }}>
        <div className="wts-container" style={{ maxWidth: 900 }}>
          {detail.featuredImage ? (
            <img
              src={detail.featuredImage}
              alt={detail.title}
              style={{
                width: '100%',
                maxHeight: 440,
                objectFit: 'cover',
                borderRadius: `${config.recentShishi.cardRadiusPx}px`,
                marginBottom: 26,
                display: 'block',
              }}
            />
          ) : null}

          {/* FLEXIBLE GPX & LOGISTICS ACCESS GATE (#8 & #9) */}
          {isEvent ? (
            gpxAllowed && hasAnyLogistics ? (
              <div
                style={{
                  background: '#100836',
                  color: '#fff',
                  borderRadius: `${config.recentShishi.cardRadiusPx}px`,
                  padding: 20,
                  marginBottom: 26,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                  <strong style={{ fontSize: 16 }}>
                    קבצי מסלול GPX, AllTrails וניווט Waze ({isAdmin ? 'גישת אדמין' : 'מנוי פעיל'})
                  </strong>
                  <span className="wts-chip wts-chip--ok">גישה מאושרת ✓</span>
                </div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {detail.extractedLinks.wazeUrls.map((u, i) => (
                    <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="wts-btn wts-btn--outline">
                      <Navigation size={15} /> Waze {detail.extractedLinks.wazeUrls.length > 1 ? i + 1 : ''}
                    </a>
                  ))}
                  {detail.extractedLinks.allTrailsUrls.map((u, i) => (
                    <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="wts-btn wts-btn--outline">
                      <Map size={15} /> AllTrails {detail.extractedLinks.allTrailsUrls.length > 1 ? i + 1 : ''}
                    </a>
                  ))}
                  {detail.extractedLinks.gpxUrls.map((u, i) => (
                    <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="wts-btn">
                      <Download size={15} /> הורדת GPX {detail.extractedLinks.gpxUrls.length > 1 ? i + 1 : ''}
                    </a>
                  ))}
                </div>
              </div>
            ) : (
              <div
                style={{
                  background: '#100836',
                  color: '#fff',
                  borderRadius: `${config.recentShishi.cardRadiusPx}px`,
                  padding: 22,
                  marginBottom: 26,
                }}
              >
                <div style={{ fontWeight: 800, fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Lock size={18} color="#e27056" />
                  קבצי המסלול (GPX), AllTrails ונקודת המפגש מוגנים
                </div>
                <p style={{ color: '#d6d2ec', fontSize: 14.5, margin: '8px 0 16px' }}>
                  {activePolicy === 'active_member_last_days'
                    ? `מנויים פעילים מקבלים גישה לקובצי GPX של ${config.gpxAccess.activeMemberDays} הימים האחרונים בלבד. מסלולים מארכיון זמינים לרכישה בנפרד או למנהלי המועדון.`
                    : 'קובצי המסלול (GPX) של WeTrail סגורים להורדה חופשית וזמינים לרכישה או למנויים באפליקציית WeTrailApp.'}
                </p>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {config.gpxAccess.purchaseUrl ? (
                    <a
                      href={config.gpxAccess.purchaseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="wts-btn"
                    >
                      <ShoppingBag size={16} />
                      {config.gpxAccess.purchaseLabel}
                      {config.gpxAccess.purchasePrice > 0 ? ` (₪${config.gpxAccess.purchasePrice})` : ''}
                    </a>
                  ) : (
                    <Link to="/2tzur-kesher/" className="wts-btn">
                      <ShoppingBag size={16} />
                      לרכישת קובץ המסלול (GPX)
                      {config.gpxAccess.purchasePrice > 0 ? ` · ₪${config.gpxAccess.purchasePrice}` : ''}
                    </Link>
                  )}
                  <a href={APP_URL} target="_blank" rel="noopener noreferrer" className="wts-btn wts-btn--outline">
                    <Smartphone size={16} /> כניסה למנויים ב-WeTrailApp
                  </a>
                </div>
              </div>
            )
          ) : null}

          {/* Main cleaned HTML content (GPX/Waze/AllTrails already stripped on event pages!) */}
          <article className="wts-prose" dangerouslySetInnerHTML={{ __html: detail.bodyHtml }} />

          {detail.extractedLinks.upayUrls.length > 0 ? (
            <div
              style={{
                marginTop: 28,
                padding: 20,
                borderRadius: `${config.recentPosts.cardRadiusPx}px`,
                background: '#fdf1ed',
                border: '1.5px solid rgba(226,112,86,0.35)',
              }}
            >
              <h3 style={{ margin: '0 0 12px', color: '#100836' }}>קישורי תשלום והרשמה (UPay)</h3>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {detail.extractedLinks.upayUrls.map((u, idx) => (
                  <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="wts-btn">
                    <ExternalLink size={15} />
                    מעבר לתשלום ב-UPay {detail.extractedLinks.upayUrls.length > 1 ? `(${idx + 1})` : ''}
                  </a>
                ))}
              </div>
            </div>
          ) : null}

          {showRegForm ? (
            <div style={{ marginTop: 34 }}>
              <EventRegistrationForm eventName={detail.title} eventDate={detail.mec?.startDate} />
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
};
