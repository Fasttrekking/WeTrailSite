import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Users } from 'lucide-react';
import rawIndex from '../data/siteIndex.json';
import type { SiteIndexItem } from '../types/site';
import type { BuilderElement, BuilderPage } from '../types/builder';
import { useSiteConfig } from '../context/SiteConfigContext';
import { hasSupabaseConfig } from '../services/supabase';
import { AnimatedHeading } from '../components/AnimatedHeading';
import { BuilderRenderer } from '../components/BuilderRenderer';
import { PageHeroBanner } from '../components/HeroVideoLayer';
import { uid } from '../data/builderTemplates';

const siteIndex = rawIndex as SiteIndexItem[];

export const COACH_SLUGS = [
  'ilan-frisch',
  'ety-frisch',
  'ayelet-tal',
  'yoav-koster',
  'arik-hoffman',
  'amit-assa',
  'אברהם-דייטש',
];

function safeHttps(url?: string): string {
  if (!url) return '';
  return url.replace(/^http:\/\/(www\.)?wetrail\.co\.il/i, 'https://www.wetrail.co.il');
}

export function getCoachItems(): SiteIndexItem[] {
  return COACH_SLUGS.map((slug) =>
    siteIndex.find((i) => i.postType === 'page' && i.slug === slug)
  ).filter((x): x is SiteIndexItem => Boolean(x));
}

export function buildCoachesBuilderPage(mode: 'edit_existing' | 'duplicate'): BuilderPage {
  const isDup = mode === 'duplicate';
  const coaches = getCoachItems();
  const coachCards: BuilderElement[] = coaches.map((c) => ({
    id: uid('el'),
    type: 'inner_section',
    columns: 1,
    gapPx: 10,
    backgroundColor: '#FFFFFF',
    borderColor: '#E5DFEE',
    paddingPx: 16,
    borderRadiusPx: 4,
    children: [
      ...(c.featuredImage
        ? [
            {
              id: uid('el'),
              type: 'image' as const,
              url: safeHttps(c.featuredImage),
              alt: c.title,
              widthPct: 100,
              maxHeightPx: 260,
              borderRadiusPx: 2,
              align: 'center' as const,
              linkUrl: c.routePath,
            },
          ]
        : []),
      {
        id: uid('el'),
        type: 'heading' as const,
        text: c.title,
        tag: 'h3' as const,
        align: 'right' as const,
        color: '#100836',
        fontSizePx: 20,
        animation: 'none' as const,
      },
      {
        id: uid('el'),
        type: 'button' as const,
        label: 'להיכרות עם המאמן/ת ←',
        url: c.routePath,
        align: 'right' as const,
        bgColor: '#E27056',
        textColor: '#FFFFFF',
        radiusPx: 4,
        openInNewTab: false,
      },
    ],
  }));

  return {
    id: uid('bp'),
    title: isDup ? 'צוות המאמנים של WeTrail (עותק)' : 'צוות המאמנים של WeTrail',
    slug: isDup ? `coaches-copy-${Date.now().toString(36).slice(-3)}` : 'coaches',
    status: 'publish',
    accessLevel: 'public',
    categories: ['אודות'],
    updatedAt: new Date().toISOString(),
    sections: [
      {
        id: uid('sec'),
        name: 'כותרת צוות המאמנים',
        backgroundColor: '#100836',
        textColor: '#FFFFFF',
        paddingTopPx: 48,
        paddingBottomPx: 42,
        maxWidth: 'boxed',
        columns: 1,
        gapPx: 10,
        borderRadiusPx: 0,
        elements: [
          {
            id: uid('el'),
            type: 'heading',
            text: 'צוות המאמנים של WeTrail',
            tag: 'h1',
            align: 'right',
            color: '#FFFFFF',
            fontSizePx: 42,
            animation: 'slide_up',
          },
          {
            id: uid('el'),
            type: 'text',
            content:
              'הכירו את צוות המאמנים המנוסה שלנו — ריצת שטח והרים, Fast Trekking, שישיטרייל וליווי אישי בארץ ובחו״ל.',
            align: 'right',
            color: '#D6D2EC',
            fontSizePx: 17,
          },
        ],
      },
      {
        id: uid('sec'),
        name: 'רשת המאמנים',
        backgroundColor: '#FDF1ED',
        textColor: '#100836',
        paddingTopPx: 44,
        paddingBottomPx: 52,
        maxWidth: 'boxed',
        columns: 3,
        gapPx: 20,
        borderRadiusPx: 0,
        elements: coachCards,
      },
    ],
  };
}

export const CoachesPage: React.FC = () => {
  const { config, saveConfig, isAdmin, canViewItem } = useSiteConfig();
  const [showHiddenInAdmin, setShowHiddenInAdmin] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const canManageCoaches = !hasSupabaseConfig || isAdmin;
  const hiddenIds = config.hiddenCoachIds || [];

  const toggleCoachVisibility = async (coach: SiteIndexItem) => {
    setBusyId(coach.id);
    const isCurrentlyHidden = hiddenIds.includes(coach.id);
    const nextHidden = isCurrentlyHidden
      ? hiddenIds.filter((id) => id !== coach.id)
      : [...hiddenIds, coach.id];
    const res = await saveConfig({ ...config, hiddenCoachIds: nextHidden });
    setBusyId(null);
    const msg = res.ok
      ? isCurrentlyHidden
        ? `"${coach.title}" הוחזר/ה לתצוגה באתר!`
        : `"${coach.title}" הוסתר/ה מהתצוגה (נשמר כטיוטה, לא נמחק)!`
      : res.message;
    setToast(msg);
    window.setTimeout(() => setToast((c) => (c === msg ? null : c)), 3500);
  };

  const customBuilderPage = (config.builderPages || []).find(
    (p) => p.slug.replace(/^\/+|\/+$/g, '').toLowerCase() === 'coaches'
  );

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = `${customBuilderPage?.title || 'צוות המאמנים'} · WeTrail`;
  }, [customBuilderPage?.title]);

  if (customBuilderPage) {
    const firstSec = customBuilderPage.sections[0];
    const firstSecIsHeader =
      Boolean(firstSec) &&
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
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <Link to="/" style={{ color: '#ffd9cf', fontSize: 14, fontWeight: 700 }}>
              חזרה לדף הבית
            </Link>
            <span style={{ color: '#9e97be' }}>/</span>
            <Link to="/about/" style={{ color: '#ffd9cf', fontSize: 14, fontWeight: 700 }}>
              אודות
            </Link>
            <span style={{ color: '#9e97be' }}>/</span>
            <span className="wts-chip" style={{ background: 'rgba(226,112,86,0.28)', color: '#ffd9cf' }}>
              <Users size={13} /> צוות המאמנים
            </span>
          </div>
          <AnimatedHeading as="h1">
            {heroHeadingEl && heroHeadingEl.type === 'heading'
              ? heroHeadingEl.text
              : customBuilderPage.title}
          </AnimatedHeading>
          {heroSubtitleEls.map((sub) =>
            sub.type === 'text' ? (
              <p key={sub.id} style={{ margin: '8px 0 0', maxWidth: 680, color: sub.color || '#d6d2ec', fontSize: 17 }}>
                {sub.content}
              </p>
            ) : null
          )}
        </PageHeroBanner>
        <BuilderRenderer sections={remainingSections} />
      </div>
    );
  }

  const allCoaches = getCoachItems();
  const visibleCoaches = allCoaches.filter(
    (c) => !hiddenIds.includes(c.id) && canViewItem(c)
  );
  const hiddenCoaches = allCoaches.filter((c) => hiddenIds.includes(c.id));

  return (
    <div>
      {toast ? <div className="wts-toast">{toast}</div> : null}
      <PageHeroBanner>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
          <Link
            to="/"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#ffd9cf', fontSize: 14, fontWeight: 700 }}
          >
            <ArrowRight size={15} /> חזרה לדף הבית
          </Link>
          <span style={{ color: '#9e97be' }}>/</span>
          <Link to="/about/" style={{ color: '#ffd9cf', fontSize: 14, fontWeight: 700 }}>
            אודות
          </Link>
          <span style={{ color: '#9e97be' }}>/</span>
          <span className="wts-chip" style={{ background: 'rgba(226,112,86,0.28)', color: '#ffd9cf' }}>
            <Users size={13} /> צוות המאמנים
          </span>
        </div>
        <AnimatedHeading as="h1">צוות המאמנים של WeTrail</AnimatedHeading>
        <p style={{ margin: 0, maxWidth: 680, color: '#d6d2ec', fontSize: 17 }}>
          הכירו את המאמנות והמאמנים שמובילים את האימונים, השישיטרייל, ההליכה הספורטיבית ומחנות
          הריצה שלנו בארץ ובחו״ל.
        </p>
      </PageHeroBanner>

      <section className="wts-section wts-section--warm">
        <div className="wts-container">
          {canManageCoaches ? (
            <div
              className="wts-card"
              style={{
                padding: '12px 16px',
                marginBottom: 22,
                background: '#100836',
                color: '#fff',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ fontSize: 13.5 }}>
                <strong>ניהול תצוגת מאמנים (אדמין):</strong> לחצי על <strong>"הסתר מהתצוגה"</strong>{' '}
                בכל כרטיס מאמן כדי להעביר אותו לטיוטה בלי למחוק אותו. מוצגים:{' '}
                <strong>{visibleCoaches.length}</strong> · מוסתרים (טיוטה):{' '}
                <strong>{hiddenCoaches.length}</strong>
              </div>
              {hiddenCoaches.length > 0 ? (
                <button
                  type="button"
                  className="wts-btn wts-btn--outline"
                  style={{ padding: '6px 12px', fontSize: 12.5 }}
                  onClick={() => setShowHiddenInAdmin((v) => !v)}
                >
                  {showHiddenInAdmin
                    ? `הסתר טיוטות מהמסך (${hiddenCoaches.length})`
                    : `הצג מאמנים מוסתרים (${hiddenCoaches.length})`}
                </button>
              ) : null}
            </div>
          ) : null}

          <div className="wts-grid-4">
            {visibleCoaches.map((c) => (
              <div
                key={c.id}
                className="wts-card"
                style={{ borderRadius: `${config.recentPosts.cardRadiusPx}px`, display: 'flex', flexDirection: 'column' }}
              >
                <Link to={c.routePath} style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                  {c.featuredImage ? (
                    <img
                      src={safeHttps(c.featuredImage)}
                      alt={c.title}
                      className="wts-card-img"
                      style={{ height: 240, objectPosition: 'top' }}
                    />
                  ) : null}
                  <div className="wts-card-body">
                    <h3 className="wts-card-title">{c.title}</h3>
                    <span style={{ color: '#e27056', fontWeight: 800, fontSize: 14, marginTop: 'auto' }}>
                      להיכרות עם המאמן/ת ←
                    </span>
                  </div>
                </Link>
                {canManageCoaches ? (
                  <div style={{ padding: '0 14px 12px' }}>
                    <button
                      type="button"
                      className="wts-pill"
                      disabled={busyId === c.id}
                      onClick={() => toggleCoachVisibility(c)}
                      style={{
                        width: '100%',
                        fontSize: 12,
                        padding: '6px 10px',
                        color: '#b42318',
                        borderColor: 'rgba(180,35,24,0.35)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 5,
                      }}
                    >
                      <EyeOff size={13} /> {busyId === c.id ? 'שומר...' : 'הסתר מהתצוגה (טיוטה)'}
                    </button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>

          {/* Admin-only Hidden / Draft Coaches section so she can restore any coach in 1 click */}
          {canManageCoaches && showHiddenInAdmin && hiddenCoaches.length > 0 ? (
            <div style={{ marginTop: 34 }}>
              <h3 style={{ margin: '0 0 12px', color: '#4b476a', fontSize: 18 }}>
                מאמנים מוסתרים / בטיוטה ({hiddenCoaches.length}) — גלויים רק לך כאדמין:
              </h3>
              <div className="wts-grid-4">
                {hiddenCoaches.map((c) => (
                  <div
                    key={c.id}
                    className="wts-card"
                    style={{
                      opacity: 0.72,
                      borderStyle: 'dashed',
                      borderColor: '#9e97be',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    {c.featuredImage ? (
                      <img
                        src={safeHttps(c.featuredImage)}
                        alt={c.title}
                        className="wts-card-img"
                        style={{ height: 190, objectPosition: 'top', filter: 'grayscale(55%)' }}
                      />
                    ) : null}
                    <div className="wts-card-body">
                      <span className="wts-chip" style={{ alignSelf: 'flex-start', marginBottom: 4 }}>
                        מוסתר מהגולשים (טיוטה)
                      </span>
                      <h3 className="wts-card-title">{c.title}</h3>
                      <button
                        type="button"
                        className="wts-btn"
                        disabled={busyId === c.id}
                        onClick={() => toggleCoachVisibility(c)}
                        style={{ marginTop: 'auto', padding: '7px 12px', fontSize: 12.5 }}
                      >
                        <Eye size={14} /> {busyId === c.id ? 'שומר...' : 'החזר לתצוגה באתר'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div style={{ textAlign: 'center', marginTop: 34, display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/about/" className="wts-btn wts-btn--dark-outline">
              חזרה לעמוד אודות <ArrowLeft size={16} />
            </Link>
            <Link to="/2joinus/" className="wts-btn">
              להצטרפות למועדון
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
