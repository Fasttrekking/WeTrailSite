import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Copy,
  ExternalLink,
  FileText,
  Lock,
  LogOut,
  MapPin,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Smartphone,
  Tag,
  Trash2,
} from 'lucide-react';
import rawIndex from '../data/siteIndex.json';
import {
  DEFAULT_SITE_EVENT_TYPES,
  type GpxAccessPolicy,
  type HeadingAnimationType,
  type ItemAccessLevel,
  type SectionBoxStyle,
  type SiteDesignConfig,
  type SiteDetailItem,
  type SiteIndexItem,
} from '../types/site';
import { APP_URL } from '../components/Layout';
import { useSiteConfig } from '../context/SiteConfigContext';
import { hasSupabaseConfig } from '../services/supabase';
import { AnimatedHeading } from '../components/AnimatedHeading';
import { PageBuilderPanel } from '../components/PageBuilderPanel';
import { convertSiteDetailToBuilderPage } from '../utils/convertItemToBuilder';
import { cloneSectionsWithFreshIds, uid } from '../data/builderTemplates';
import { buildCoachesBuilderPage, getCoachItems } from './CoachesPage';

const siteIndex = rawIndex as SiteIndexItem[];

type StudioTab = 'builder' | 'design' | 'gpx_search' | 'categories' | 'archive';

export const IlanStudioPage: React.FC = () => {
  const {
    config,
    saveConfig,
    resetConfig,
    authUser,
    isAdmin,
    sendLoginOtp,
    verifyLoginOtp,
    logoutSite,
    getItemAccessLevel,
    getItemAllCategories,
  } = useSiteConfig();

  const [searchParams, setSearchParams] = useSearchParams();
  const [draft, setDraft] = useState<SiteDesignConfig>(config);
  const [studioTab, setStudioTab] = useState<StudioTab>('builder');
  const [builderJumpPageId, setBuilderJumpPageId] = useState<string | null>(null);
  const [handledParamKey, setHandledParamKey] = useState<string>('');
  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Admin Supabase OTP login inside /studio
  const [loginEmail, setLoginEmail] = useState('');
  const [loginCode, setLoginCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  // Per-route animation override inputs
  const [overrideRoute, setOverrideRoute] = useState('/about/');
  const [overrideAnim, setOverrideAnim] = useState<HeadingAnimationType>('slide_up');

  // Per-route Hero video inputs
  const [videoRoute, setVideoRoute] = useState('/about/');
  const [videoUrlInput, setVideoUrlInput] = useState('');

  // Custom category creator
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newEventTypeName, setNewEventTypeName] = useState('');
  const [catSearch, setCatSearch] = useState('');

  // Archive tab state
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'mec-events' | 'post' | 'page' | 'e-landing-page' | 'draft'>('all');
  const [selectedDetail, setSelectedDetail] = useState<SiteDetailItem | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((c) => (c === msg ? null : c)), 4000);
  };

  // All available categories & tags across the site (for Recent Posts dropdown)
  const allTaxonomies = useMemo(() => {
    const s = new Set<string>(draft.customCategories);
    siteIndex.forEach((i) => {
      (i.categories || []).forEach((c) => c && c !== 'Uncategorized' && s.add(c));
      (i.tags || []).forEach((t) => t && s.add(t));
    });
    return [...s].sort();
  }, [draft.customCategories]);

  // Keep draft synced when remote Supabase config loads
  React.useEffect(() => {
    setDraft(config);
  }, [config]);

  // Contextual "Edit This Page" / "Duplicate This Page" / "Edit Homepage" deep-link handler
  React.useEffect(() => {
    const tabParam = searchParams.get('tab');
    const homeBuilder = searchParams.get('homeBuilder');
    const editRoute = searchParams.get('edit');
    const dupRoute = searchParams.get('duplicate');
    const paramKey = `${tabParam || ''}|${homeBuilder || ''}|${editRoute || ''}|${dupRoute || ''}`;
    if (!paramKey || paramKey === '|||' || paramKey === handledParamKey) return;
    setHandledParamKey(paramKey);

    if (homeBuilder === '1') {
      const homePage = config.builderPages.find((p) => p.slug === '__home__');
      if (homePage) setBuilderJumpPageId(homePage.id);
      setStudioTab('builder');
      showToast('נפתח עורך האזורים של דף הבית — לחצי "+ הוספת אזור חדש" או "ייבוא מתבנית"!');
      setSearchParams({}, { replace: true });
      return;
    }

    if (tabParam === 'design') {
      setStudioTab('design');
      return;
    }

    const targetRoute = editRoute || dupRoute;
    const mode: 'edit_existing' | 'duplicate' = dupRoute ? 'duplicate' : 'edit_existing';
    if (!targetRoute) return;

    const norm = (raw: string) => {
      let s = raw;
      try {
        s = decodeURIComponent(s);
      } catch {
        // keep
      }
      return (s.replace(/\/+$/, '') || '/').toLowerCase();
    };

    const normTarget = norm(targetRoute);

    // 1. Check if already in builderPages
    const existingBuilder = config.builderPages.find(
      (p) => p.slug !== '__home__' && norm(`/${p.slug}/`) === normTarget
    );
    if (existingBuilder) {
      if (mode === 'edit_existing') {
        setBuilderJumpPageId(existingBuilder.id);
        setStudioTab('builder');
        showToast(`נפתח "${existingBuilder.title}" לעריכה!`);
        setSearchParams({}, { replace: true });
        return;
      }
      // Duplicate an existing custom builder page!
      const dupPage = {
        ...existingBuilder,
        id: uid('bp'),
        title: `${existingBuilder.title} (עותק לעריכה)`,
        slug: `${existingBuilder.slug.replace(/^events\//, '')}-copy-${Date.now().toString(36).slice(-3)}`,
        sections: cloneSectionsWithFreshIds(existingBuilder.sections),
        updatedAt: new Date().toISOString(),
      };
      setDraft((prev) => ({ ...prev, builderPages: [...prev.builderPages, dupPage] }));
      setBuilderJumpPageId(dupPage.id);
      setStudioTab('builder');
      showToast(`שוכפל "${existingBuilder.title}" לעותק חדש בבונה העמודים!`);
      setSearchParams({}, { replace: true });
      return;
    }

    // 1b. Special built-in /coaches/ page -> convert into editable BuilderPage!
    if (normTarget === '/coaches') {
      const converted = buildCoachesBuilderPage(mode);
      setDraft((prev) => ({ ...prev, builderPages: [...prev.builderPages, converted] }));
      setBuilderJumpPageId(converted.id);
      setStudioTab('builder');
      showToast(
        mode === 'duplicate'
          ? 'שוכפל עמוד צוות המאמנים לעותק חדש!'
          : 'נפתח עמוד צוות המאמנים לעריכה ישירה — עדכני ולחצי שמירה ופרסום!'
      );
      setSearchParams({}, { replace: true });
      return;
    }

    // 2. Look up in the 357 existing WordPress items and convert directly into Page Builder!
    const matchedItem = siteIndex.find((item) => norm(item.routePath) === normTarget);
    if (matchedItem) {
      fetch(`/content/${matchedItem.contentFile}`)
        .then((r) => r.json())
        .then((detail: SiteDetailItem) => {
          const existingHeroVid =
            Object.entries(config.hero.pageVideos || {}).find(
              ([rt]) => norm(rt) === norm(detail.routePath)
            )?.[1] ||
            config.hero.defaultInnerVideoUrl ||
            '';
          const converted = convertSiteDetailToBuilderPage(detail, mode, existingHeroVid);
          let targetId = converted.id;
          setDraft((prev) => {
            const already =
              mode === 'edit_existing'
                ? prev.builderPages.find((p) => norm(`/${p.slug}/`) === norm(`/${converted.slug}/`))
                : undefined;
            if (already) {
              targetId = already.id;
              return prev;
            }
            return { ...prev, builderPages: [...prev.builderPages, converted] };
          });
          setBuilderJumpPageId(targetId);
          setStudioTab('builder');
          showToast(
            mode === 'duplicate'
              ? `שוכפל "${matchedItem.title}" לעותק חדש בבונה העמודים!`
              : `נפתח "${matchedItem.title}" לעריכה ישירה — עדכני ולחצי שמירה ופרסום!`
          );
          setSearchParams({}, { replace: true });
        })
        .catch(() => showToast('לא ניתן היה לטעון את העמוד לעריכה'));
    }
  }, [searchParams, config.builderPages, handledParamKey, setSearchParams]);

  const handleSave = async () => {
    setSaving(true);
    const res = await saveConfig(draft);
    setSaving(false);
    showToast(res.message);
  };

  // Security gate: when Supabase is connected in production, require Admin login to edit/view GPX archive!
  const canAccessStudio = !hasSupabaseConfig || isAdmin;

  const filteredArchive = useMemo(() => {
    const q = query.trim().toLowerCase();
    return siteIndex.filter((item) => {
      if (filter === 'draft') {
        if (item.status === 'publish') return false;
      } else if (filter !== 'all' && item.postType !== filter) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q)
      );
    });
  }, [query, filter]);

  const filteredCategoryItems = useMemo(() => {
    const q = catSearch.trim().toLowerCase();
    return siteIndex
      .filter((i) => i.status === 'publish')
      .filter((i) => {
        if (!q) return true;
        return i.title.toLowerCase().includes(q) || i.routePath.toLowerCase().includes(q);
      })
      .slice(0, 50);
  }, [catSearch]);

  const loadDetail = async (item: SiteIndexItem): Promise<SiteDetailItem | null> => {
    setLoadingId(item.id);
    try {
      const res = await fetch(`/content/${item.contentFile}`);
      const data = (await res.json()) as SiteDetailItem;
      setSelectedDetail(data);
      return data;
    } catch {
      showToast('לא ניתן לטעון את פרטי הפריט');
      return null;
    } finally {
      setLoadingId(null);
    }
  };

  const duplicateArchiveItemToBuilder = async (item: SiteIndexItem) => {
    const detail = selectedDetail?.id === item.id ? selectedDetail : await loadDetail(item);
    if (!detail) return;
    const newPage = convertSiteDetailToBuilderPage(detail, 'duplicate');
    setDraft((prev) => ({ ...prev, builderPages: [...prev.builderPages, newPage] }));
    setBuilderJumpPageId(newPage.id);
    setStudioTab('builder');
    showToast(`שוכפל "${item.title}" ישירות לבונה העמודים!`);
  };

  const copyPlainText = async (item: SiteIndexItem) => {
    const detail = selectedDetail?.id === item.id ? selectedDetail : await loadDetail(item);
    if (!detail) return;
    try {
      await navigator.clipboard.writeText(`${detail.title}\n\n${detail.plainText}`);
      showToast('הטקסט המלא הועתק ללוח — מוכן להדבקה ושכפול!');
    } catch {
      showToast('פתחו את התצוגה המקדימה להעתקה');
    }
  };

  const copyRoutesAndLinks = async (item: SiteIndexItem) => {
    const detail = selectedDetail?.id === item.id ? selectedDetail : await loadDetail(item);
    if (!detail) return;
    const lines = [`אירוע: ${detail.title}`];
    if (detail.extractedLinks.wazeUrls.length) lines.push(`Waze:\n${detail.extractedLinks.wazeUrls.join('\n')}`);
    if (detail.extractedLinks.allTrailsUrls.length)
      lines.push(`AllTrails:\n${detail.extractedLinks.allTrailsUrls.join('\n')}`);
    if (detail.extractedLinks.gpxUrls.length) lines.push(`GPX:\n${detail.extractedLinks.gpxUrls.join('\n')}`);
    if (detail.extractedLinks.upayUrls.length) lines.push(`UPay:\n${detail.extractedLinks.upayUrls.join('\n')}`);
    if (lines.length === 1) {
      showToast('אין קישורי Waze / AllTrails / GPX בפריט זה');
      return;
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n\n'));
      showToast('כל קישורי המסלול (Waze / AllTrails / GPX) הועתקו ללוח!');
    } catch {
      showToast('הקישורים מוצגים בחלון התצוגה המקדימה');
    }
  };

  const renderSectionStyleEditor = (
    heading: string,
    sectionKey: 'recentPosts' | 'recentShishi' | 'weeklyRoutes',
    extraNode?: React.ReactNode
  ) => {
    const sec = draft[sectionKey];
    const updateSec = (patch: Partial<SectionBoxStyle>) =>
      setDraft((prev) => ({ ...prev, [sectionKey]: { ...prev[sectionKey], ...patch } }));

    return (
      <div className="wts-card" style={{ padding: 20, marginBottom: 18 }}>
        <h3 style={{ margin: '0 0 12px', color: '#100836' }}>{heading}</h3>
        <label className="wts-label">כותרת האזור</label>
        <input
          className="wts-input"
          value={sec.title}
          onChange={(e) => updateSec({ title: e.target.value })}
        />
        {extraNode}
        <div className="wts-grid-4" style={{ marginTop: 10 }}>
          <div>
            <label className="wts-label">צבע פס הכותרת</label>
            <input
              type="color"
              value={sec.bannerBg}
              onChange={(e) => updateSec({ bannerBg: e.target.value })}
              style={{ width: '100%', height: 38, border: 0, cursor: 'pointer' }}
            />
          </div>
          <div>
            <label className="wts-label">צבע רקע חיצוני לאזור (הפרדה)</label>
            <input
              type="color"
              value={sec.sectionBg}
              onChange={(e) => updateSec({ sectionBg: e.target.value })}
              style={{ width: '100%', height: 38, border: 0, cursor: 'pointer' }}
            />
          </div>
          <div>
            <label className="wts-label">צבע רקע כרטיס / תיבה</label>
            <input
              type="color"
              value={sec.cardBg}
              onChange={(e) => updateSec({ cardBg: e.target.value })}
              style={{ width: '100%', height: 38, border: 0, cursor: 'pointer' }}
            />
          </div>
          <div>
            <label className="wts-label">צבע מסגרת כרטיס</label>
            <input
              type="color"
              value={sec.cardBorderColor}
              onChange={(e) => updateSec({ cardBorderColor: e.target.value })}
              style={{ width: '100%', height: 38, border: 0, cursor: 'pointer' }}
            />
          </div>
        </div>

        <div className="wts-grid-3" style={{ marginTop: 10 }}>
          <div>
            <label className="wts-label">עיגול פינות הכרטיס: {sec.cardRadiusPx}px</label>
            <input
              type="range"
              min={0}
              max={24}
              value={sec.cardRadiusPx}
              onChange={(e) => updateSec({ cardRadiusPx: Number(e.target.value) })}
              style={{ width: '100%' }}
            />
          </div>
          <div>
            <label className="wts-label">מספר עמודות</label>
            <select
              className="wts-input"
              value={sec.columns}
              onChange={(e) => updateSec({ columns: Number(e.target.value) as 2 | 3 | 4 })}
            >
              <option value={2}>2 עמודות</option>
              <option value={3}>3 עמודות</option>
              <option value={4}>4 עמודות</option>
            </select>
          </div>
          <div>
            <label className="wts-label">כמות פריטים להצגה</label>
            <select
              className="wts-input"
              value={sec.count}
              onChange={(e) => updateSec({ count: Number(e.target.value) })}
            >
              <option value={3}>3</option>
              <option value={6}>6</option>
              <option value={9}>9</option>
              <option value={12}>12</option>
            </select>
          </div>
        </div>
      </div>
    );
  };

  if (!canAccessStudio) {
    return (
      <div className="wts-container" style={{ padding: '112px 20px 64px', maxWidth: 480 }}>
        {toast ? <div className="wts-toast">{toast}</div> : null}
        <div className="wts-card" style={{ padding: 28, background: '#100836', color: '#fff' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
            <Lock size={24} color="#e27056" />
            <h1 style={{ margin: 0, fontSize: 24 }}>כניסת אדמין · ניהול ועיצוב האתר</h1>
          </div>
          <p style={{ color: '#d6d2ec', fontSize: 14 }}>
            פאנל העיצוב, ניהול הקטגוריות וארכיון קובצי ה-GPX פתוחים למנהלי WeTrail בלבד (אותו
            אימייל אדמין של WeTrailApp).
          </p>

          {!otpSent ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setAuthBusy(true);
                const r = await sendLoginOtp(loginEmail);
                setAuthBusy(false);
                if (r.ok) {
                  setOtpSent(true);
                  showToast('נשלח קוד אימות למייל האדמין!');
                } else {
                  showToast(r.error || 'שגיאה בשליחת קוד');
                }
              }}
            >
              <label className="wts-label" style={{ color: '#fff' }}>
                אימייל אדמין (או מנוי פעיל)
              </label>
              <input
                type="email"
                dir="ltr"
                required
                className="wts-input"
                placeholder="ety.frisch@gmail.com"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
              />
              <button type="submit" className="wts-btn" style={{ width: '100%', marginTop: 14 }} disabled={authBusy}>
                <ShieldCheck size={16} /> {authBusy ? 'שולח קוד...' : 'שליחת קוד אימות למייל'}
              </button>
            </form>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setAuthBusy(true);
                const r = await verifyLoginOtp(loginEmail, loginCode);
                setAuthBusy(false);
                if (!r.ok) showToast(r.error || 'קוד שגוי');
              }}
            >
              <label className="wts-label" style={{ color: '#fff' }}>
                הקלידי את הקוד מהמייל
              </label>
              <input
                type="text"
                inputMode="numeric"
                dir="ltr"
                required
                className="wts-input"
                placeholder="קוד אימות"
                value={loginCode}
                onChange={(e) => setLoginCode(e.target.value)}
              />
              <button type="submit" className="wts-btn" style={{ width: '100%', marginTop: 14 }} disabled={authBusy}>
                {authBusy ? 'מאמת...' : 'כניסה לניהול ועיצוב האתר'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div>
      {toast ? <div className="wts-toast">{toast}</div> : null}

      <section className="wts-page-hero">
        <div className="wts-container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <span className="wts-chip" style={{ background: 'rgba(226,112,86,0.24)', color: '#ffd9cf' }}>
                ניהול ועיצוב עצמי · WeTrailSite Studio
              </span>
              <AnimatedHeading as="h1">עיצוב האתר, הרשאות GPX וארכיון אילן</AnimatedHeading>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="wts-btn" onClick={handleSave} disabled={saving}>
                <Save size={16} /> {saving ? 'שומר...' : 'שמירת כל השינויים'}
              </button>
              <Link to="/" className="wts-btn wts-btn--outline">
                צפייה בדף הבית
              </Link>
              {authUser ? (
                <button type="button" className="wts-btn wts-btn--outline" onClick={logoutSite}>
                  <LogOut size={15} /> יציאה ({authUser.name})
                </button>
              ) : null}
            </div>
          </div>

          {!hasSupabaseConfig ? (
            <div
              style={{
                marginTop: 14,
                padding: '10px 14px',
                background: 'rgba(226,112,86,0.2)',
                border: '1px solid rgba(226,112,86,0.5)',
                fontSize: 13,
                color: '#ffe5dc',
              }}
            >
              💡 כרגע האתר במצב תצוגה מקדימה (שינויים נשמרים בדפדפן שלך). כדי שהעיצוב, ההרשאות
              והגנת האדמין יישמרו לכל הגולשים — הוסיפי ב-Vercel של <code>WeTrailSite</code> את שני
              המשתנים <code>VITE_SUPABASE_URL</code> ו-<code>VITE_SUPABASE_ANON_KEY</code> (זהים ל-WeTrailApp).
            </div>
          ) : null}
        </div>
      </section>

      <section className="wts-section" style={{ paddingTop: 28 }}>
        <div className="wts-container">
          <div className="wts-pills" style={{ marginTop: 0 }}>
            {[
              { id: 'builder' as const, label: '🧱 בונה עמודים ותבניות (כמו אלמנטור)', icon: Palette },
              { id: 'design' as const, label: '🎨 עיצוב, Hero, כפתורים ואזורים', icon: Palette },
              { id: 'gpx_search' as const, label: '🔒 גישת GPX למכירה/מנויים + חיפוש', icon: Lock },
              { id: 'categories' as const, label: '🏷️ קטגוריות והרשאות עמודים ופוסטים', icon: Tag },
              { id: 'archive' as const, label: `📋 ארכיון אילן לשכפול (${siteIndex.length})`, icon: FileText },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                className={`wts-pill ${studioTab === t.id ? 'active' : ''}`}
                onClick={() => setStudioTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* TAB 0: ELEMENTOR-STYLE PAGE & SECTION BUILDER + REUSABLE TEMPLATES */}
          {studioTab === 'builder' ? (
            <PageBuilderPanel
              draft={draft}
              setDraft={setDraft}
              onSaveAll={handleSave}
              saving={saving}
              showToast={showToast}
              externalSelectedPageId={builderJumpPageId}
              onClearExternalPageId={() => setBuilderJumpPageId(null)}
            />
          ) : null}

          {/* TAB 1: FULL VISUAL CUSTOMIZER (#1, #2, #3, #6, #7, #8, #9) */}
          {studioTab === 'design' ? (
            <div>
              {/* Quick shortcut to add any custom Elementor-style section to the Homepage */}
              <div
                className="wts-card"
                style={{
                  padding: '16px 20px',
                  marginBottom: 18,
                  background: '#100836',
                  color: '#fff',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 14,
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ fontWeight: 900, fontSize: 16 }}>
                    רוצה להוסיף אזור חדש לדף הבית (תמונה, טקסט, כותרת, וידאו, טופס, אזור פנימי או תבנית)?
                  </div>
                  <div style={{ fontSize: 13, color: '#d6d2ec', marginTop: 2 }}>
                    למטה עורכים את האזורים הקבועים של דף הבית — וכאן מוסיפים אזורים חדשים עם כל האפשרויות.
                  </div>
                </div>
                <button
                  type="button"
                  className="wts-btn"
                  onClick={() => {
                    const homePage = draft.builderPages.find((p) => p.slug === '__home__');
                    if (homePage) setBuilderJumpPageId(homePage.id);
                    setStudioTab('builder');
                  }}
                >
                  <Plus size={16} /> הוספת אזור חדש לדף הבית (בונה עמודים)
                </button>
              </div>

              {/* #1 HERO */}
              <div className="wts-card" style={{ padding: 20, marginBottom: 18 }}>
                <h3 style={{ margin: '0 0 12px', color: '#100836' }}>1. אזור Hero וידאו מלא</h3>
                <div className="wts-grid-2">
                  <div>
                    <label className="wts-label">קישור וידאו YouTube ברקע (מכסה 100% מהאזור)</label>
                    <input
                      className="wts-input"
                      dir="ltr"
                      value={draft.hero.videoUrl}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, hero: { ...p.hero, videoUrl: e.target.value } }))
                      }
                    />
                  </div>
                  <div>
                    <label className="wts-label">כותרת ראשית (H1)</label>
                    <input
                      className="wts-input"
                      value={draft.hero.title}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, hero: { ...p.hero, title: e.target.value } }))
                      }
                    />
                  </div>
                </div>
                <label className="wts-label">תת-כותרת</label>
                <input
                  className="wts-input"
                  value={draft.hero.subtitle}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, hero: { ...p.hero, subtitle: e.target.value } }))
                  }
                />
                <div className="wts-grid-2">
                  <div>
                    <label className="wts-label">תגית עליונה קטנה (השאירי ריק להסתרה)</label>
                    <input
                      className="wts-input"
                      value={draft.hero.badgeText ?? 'WeTrail · Run. Hike. Train'}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, hero: { ...p.hero, badgeText: e.target.value } }))
                      }
                    />
                  </div>
                  <div>
                    <label className="wts-label">שורת אזורי פעילות</label>
                    <input
                      className="wts-input"
                      value={draft.hero.regions}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, hero: { ...p.hero, regions: e.target.value } }))
                      }
                    />
                  </div>
                </div>

                {/* FULL HERO HEADING TYPOGRAPHY & COLOR DESIGNER */}
                <div
                  style={{
                    marginTop: 14,
                    padding: 14,
                    background: '#f5f2fb',
                    border: '1px solid var(--wts-border)',
                  }}
                >
                  <div style={{ fontWeight: 800, color: '#100836', marginBottom: 10 }}>
                    ✏️ עיצוב כותרות ה-Hero (פונט, גודל, הדגש, צבע ויישור)
                  </div>

                  <div className="wts-grid-3">
                    <div>
                      <label className="wts-label" style={{ marginTop: 0 }}>פונט (גופן) ל-Hero</label>
                      <select
                        className="wts-input"
                        value={draft.hero.fontFamily || ''}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            hero: { ...p.hero, fontFamily: e.target.value },
                          }))
                        }
                      >
                        <option value="">Heebo (ברירת מחדל)</option>
                        <option value="Assistant">Assistant (אלגנטי)</option>
                        <option value="Rubik">Rubik (ספורטיבי)</option>
                        <option value="Secular One">Secular One (עוצמתי)</option>
                        <option value="Frank Ruhl Libre">Frank Ruhl Libre (קלאסי)</option>
                        <option value="Varela Round">Varela Round (רך ועגול)</option>
                      </select>
                    </div>
                    <div>
                      <label className="wts-label" style={{ marginTop: 0 }}>יישור כל הטקסט ב-Hero</label>
                      <select
                        className="wts-input"
                        value={draft.hero.align || 'right'}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            hero: {
                              ...p.hero,
                              align: e.target.value as 'right' | 'center' | 'left',
                            },
                          }))
                        }
                      >
                        <option value="right">ימין</option>
                        <option value="center">מרכז</option>
                        <option value="left">שמאל</option>
                      </select>
                    </div>
                    <div>
                      <label className="wts-label" style={{ marginTop: 0 }}>
                        הדגש (עובי) כותרת ראשית
                      </label>
                      <select
                        className="wts-input"
                        value={draft.hero.titleWeight ?? 900}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            hero: {
                              ...p.hero,
                              titleWeight: Number(e.target.value) as 400 | 500 | 700 | 800 | 900,
                            },
                          }))
                        }
                      >
                        <option value={400}>רגיל (400)</option>
                        <option value={500}>בינוני (500)</option>
                        <option value={700}>מודגש · Bold (700)</option>
                        <option value={800}>מודגש חזק (800)</option>
                        <option value={900}>עבה מאוד (900)</option>
                      </select>
                    </div>
                  </div>

                  <div className="wts-grid-4" style={{ marginTop: 10 }}>
                    <div>
                      <label className="wts-label" style={{ marginTop: 0 }}>
                        גודל כותרת ראשית: {draft.hero.titleSizePx ?? 74}px
                      </label>
                      <input
                        type="range"
                        min={32}
                        max={104}
                        step={2}
                        value={draft.hero.titleSizePx ?? 74}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            hero: { ...p.hero, titleSizePx: Number(e.target.value) },
                          }))
                        }
                        style={{ width: '100%' }}
                      />
                    </div>
                    <div>
                      <label className="wts-label" style={{ marginTop: 0 }}>צבע כותרת ראשית</label>
                      <input
                        type="color"
                        value={draft.hero.titleColor || '#FFFFFF'}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            hero: { ...p.hero, titleColor: e.target.value },
                          }))
                        }
                        style={{ width: '100%', height: 36, border: 0, cursor: 'pointer' }}
                      />
                    </div>
                    <div>
                      <label className="wts-label" style={{ marginTop: 0 }}>
                        גודל תת-כותרת: {draft.hero.subtitleSizePx ?? 22}px
                      </label>
                      <input
                        type="range"
                        min={14}
                        max={40}
                        value={draft.hero.subtitleSizePx ?? 22}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            hero: { ...p.hero, subtitleSizePx: Number(e.target.value) },
                          }))
                        }
                        style={{ width: '100%' }}
                      />
                    </div>
                    <div>
                      <label className="wts-label" style={{ marginTop: 0 }}>צבע תת-כותרת</label>
                      <input
                        type="color"
                        value={draft.hero.subtitleColor || '#F3EFFE'}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            hero: { ...p.hero, subtitleColor: e.target.value },
                          }))
                        }
                        style={{ width: '100%', height: 36, border: 0, cursor: 'pointer' }}
                      />
                    </div>
                  </div>

                  <div className="wts-grid-3" style={{ marginTop: 10 }}>
                    <div>
                      <label className="wts-label" style={{ marginTop: 0 }}>הדגש תת-כותרת</label>
                      <select
                        className="wts-input"
                        value={draft.hero.subtitleWeight ?? 600}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            hero: {
                              ...p.hero,
                              subtitleWeight: Number(e.target.value) as
                                | 400
                                | 500
                                | 600
                                | 700
                                | 800
                                | 900,
                            },
                          }))
                        }
                      >
                        <option value={400}>רגיל (400)</option>
                        <option value={500}>בינוני (500)</option>
                        <option value={600}>חצי-מודגש (600)</option>
                        <option value={700}>מודגש · Bold (700)</option>
                        <option value={800}>מודגש חזק (800)</option>
                      </select>
                    </div>
                    <div>
                      <label className="wts-label" style={{ marginTop: 0 }}>
                        גודל שורת אזורים: {draft.hero.regionsSizePx ?? 15}px
                      </label>
                      <input
                        type="range"
                        min={12}
                        max={28}
                        value={draft.hero.regionsSizePx ?? 15}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            hero: { ...p.hero, regionsSizePx: Number(e.target.value) },
                          }))
                        }
                        style={{ width: '100%' }}
                      />
                    </div>
                    <div>
                      <label className="wts-label" style={{ marginTop: 0 }}>צבע שורת אזורים</label>
                      <input
                        type="color"
                        value={draft.hero.regionsColor || '#F7C3B5'}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            hero: { ...p.hero, regionsColor: e.target.value },
                          }))
                        }
                        style={{ width: '100%', height: 36, border: 0, cursor: 'pointer' }}
                      />
                    </div>
                  </div>

                  {/* Live Hero Heading Mini-Preview */}
                  <div
                    style={{
                      marginTop: 12,
                      padding: 18,
                      background: '#100836',
                      textAlign: draft.hero.align || 'right',
                      fontFamily: draft.hero.fontFamily
                        ? `'${draft.hero.fontFamily}', 'Heebo', sans-serif`
                        : undefined,
                    }}
                  >
                    <div
                      style={{
                        color: draft.hero.titleColor || '#FFFFFF',
                        fontWeight: draft.hero.titleWeight ?? 900,
                        fontSize: `${Math.min(46, Math.round((draft.hero.titleSizePx ?? 74) * 0.65))}px`,
                        lineHeight: 1.15,
                      }}
                    >
                      {draft.hero.title}
                    </div>
                    <div
                      style={{
                        color: draft.hero.subtitleColor || '#F3EFFE',
                        fontWeight: draft.hero.subtitleWeight ?? 600,
                        fontSize: `${Math.min(24, draft.hero.subtitleSizePx ?? 22)}px`,
                        marginTop: 6,
                      }}
                    >
                      {draft.hero.subtitle}
                    </div>
                    <div
                      style={{
                        color: draft.hero.regionsColor || '#F7C3B5',
                        fontSize: `${draft.hero.regionsSizePx ?? 15}px`,
                        fontWeight: 700,
                        marginTop: 6,
                      }}
                    >
                      {draft.hero.regions}
                    </div>
                  </div>
                </div>
                <div className="wts-grid-2" style={{ marginTop: 8 }}>
                  <div>
                    <label className="wts-label">גובה ה-Hero: {draft.hero.heightPx}px</label>
                    <input
                      type="range"
                      min={420}
                      max={900}
                      step={20}
                      value={draft.hero.heightPx}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          hero: { ...p.hero, heightPx: Number(e.target.value) },
                        }))
                      }
                      style={{ width: '100%' }}
                    />
                  </div>
                  <div>
                    <label className="wts-label">
                      כהות שכבת רקע על הוידאו: {Math.round(draft.hero.overlayOpacity * 100)}%
                    </label>
                    <input
                      type="range"
                      min={0.1}
                      max={0.85}
                      step={0.05}
                      value={draft.hero.overlayOpacity}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          hero: { ...p.hero, overlayOpacity: Number(e.target.value) },
                        }))
                      }
                      style={{ width: '100%' }}
                    />
                  </div>
                </div>

                {/* Global + Per-Page Hero Video on ALL Pages */}
                <div
                  style={{
                    marginTop: 18,
                    paddingTop: 16,
                    borderTop: '1px solid var(--wts-border)',
                  }}
                >
                  <div style={{ fontWeight: 800, color: '#100836', marginBottom: 6 }}>
                    🎬 וידאו רקע בעמודים הפנימיים (בכל העמודים באתר)
                  </div>
                  <div className="wts-card-meta" style={{ marginBottom: 10 }}>
                    אפשר להפעיל וידאו רקע אוטומטי לכל העמודים הפנימיים, להגדיר וידאו ייעודי לכל
                    עמוד בנפרד כאן למטה, או להוסיף וידאו רקע ישירות בתוך כל אזור בבונה העמודים.
                  </div>

                  <label className="wts-label">
                    וידאו רקע ברירת מחדל לכל העמודים הפנימיים (השאירי ריק לרקע כהה קלאסי)
                  </label>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                    <input
                      className="wts-input"
                      dir="ltr"
                      style={{ flex: '1 1 280px' }}
                      placeholder="https://youtu.be/... (אופציונלי — יופיע בראש כל העמודים הפנימיים)"
                      value={draft.hero.defaultInnerVideoUrl || ''}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          hero: { ...p.hero, defaultInnerVideoUrl: e.target.value },
                        }))
                      }
                    />
                    <button
                      type="button"
                      className="wts-btn wts-btn--dark-outline"
                      style={{ padding: '9px 14px', fontSize: 13 }}
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          hero: { ...p.hero, defaultInnerVideoUrl: p.hero.videoUrl },
                        }))
                      }
                    >
                      הפעל וידאו דף הבית בכל העמודים
                    </button>
                    {draft.hero.defaultInnerVideoUrl ? (
                      <button
                        type="button"
                        className="wts-pill"
                        style={{ color: '#b42318' }}
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            hero: { ...p.hero, defaultInnerVideoUrl: '' },
                          }))
                        }
                      >
                        נקה
                      </button>
                    ) : null}
                  </div>

                  <label className="wts-label" style={{ marginTop: 14 }}>
                    וידאו רקע ייעודי לעמוד ספציפי (למשל /about/ , /coaches/ , /calendar/ או כל עמוד/פוסט/אירוע)
                  </label>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                    <input
                      className="wts-input"
                      dir="ltr"
                      list="wetrail-video-routes"
                      style={{ flex: '0 1 210px' }}
                      placeholder="/about/"
                      value={videoRoute}
                      onChange={(e) => setVideoRoute(e.target.value)}
                    />
                    <datalist id="wetrail-video-routes">
                      <option value="/about/" />
                      <option value="/coaches/" />
                      <option value="/calendar/" />
                      <option value="/articles/" />
                      <option value="/2joinus/" />
                      <option value="/2tzur-kesher/" />
                      <option value="/search" />
                    </datalist>
                    <input
                      className="wts-input"
                      dir="ltr"
                      style={{ flex: '1 1 240px' }}
                      placeholder="קישור YouTube לעמוד זה"
                      value={videoUrlInput}
                      onChange={(e) => setVideoUrlInput(e.target.value)}
                    />
                    <button
                      type="button"
                      className="wts-pill"
                      onClick={() => setVideoUrlInput(draft.hero.videoUrl)}
                    >
                      וידאו דף הבית
                    </button>
                    <button
                      type="button"
                      className="wts-btn"
                      style={{ padding: '9px 14px', fontSize: 13 }}
                      onClick={() => {
                        const rt = videoRoute.trim();
                        const url = videoUrlInput.trim();
                        if (!rt || !url) return;
                        setDraft((p) => ({
                          ...p,
                          hero: {
                            ...p.hero,
                            pageVideos: { ...(p.hero.pageVideos || {}), [rt]: url },
                          },
                        }));
                        setVideoUrlInput('');
                        showToast(`נוסף וידאו רקע לעמוד ${rt} — לחצי שמירה ופרסום!`);
                      }}
                    >
                      <Plus size={14} /> הוסף לעמוד
                    </button>
                  </div>

                  {Object.keys(draft.hero.pageVideos || {}).length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
                      {Object.entries(draft.hero.pageVideos || {}).map(([rt, url]) => (
                        <div
                          key={rt}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                            padding: '7px 12px',
                            background: '#f5f2fb',
                            fontSize: 13,
                          }}
                        >
                          <div dir="ltr" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            <strong>{rt}</strong> → {url}
                          </div>
                          <button
                            type="button"
                            className="wts-pill"
                            style={{ color: '#b42318', padding: '3px 9px', fontSize: 12 }}
                            onClick={() =>
                              setDraft((p) => {
                                const next = { ...(p.hero.pageVideos || {}) };
                                delete next[rt];
                                return { ...p, hero: { ...p.hero, pageVideos: next } };
                              })
                            }
                          >
                            <Trash2 size={12} /> הסר
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>

              {/* #2 HEADING SLIDE-UP ANIMATIONS */}
              <div className="wts-card" style={{ padding: 20, marginBottom: 18 }}>
                <h3 style={{ margin: '0 0 12px', color: '#100836' }}>
                  2. גלישת כותרות (בכל האתר + שליטה פרטנית לכל עמוד)
                </h3>
                <div className="wts-grid-3">
                  <div>
                    <label className="wts-label">אפקט כניסת כותרת (ברירת מחדל)</label>
                    <select
                      className="wts-input"
                      value={draft.headingMotion.defaultAnimation}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          headingMotion: {
                            ...p.headingMotion,
                            defaultAnimation: e.target.value as HeadingAnimationType,
                          },
                        }))
                      }
                    >
                      <option value="slide_up">גלישה מלמטה למעלה (Slide Up)</option>
                      <option value="slide_right">גלישה מימין לשמאל</option>
                      <option value="fade">הופעה רכה (Fade)</option>
                      <option value="none">ללא אנימציה</option>
                    </select>
                  </div>
                  <div>
                    <label className="wts-label">
                      מרחק הגלישה: {draft.headingMotion.distancePx}px
                    </label>
                    <input
                      type="range"
                      min={10}
                      max={90}
                      value={draft.headingMotion.distancePx}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          headingMotion: { ...p.headingMotion, distancePx: Number(e.target.value) },
                        }))
                      }
                      style={{ width: '100%' }}
                    />
                  </div>
                  <div>
                    <label className="wts-label">
                      מהירות הגלישה: {draft.headingMotion.durationMs}ms
                    </label>
                    <input
                      type="range"
                      min={200}
                      max={1400}
                      step={50}
                      value={draft.headingMotion.durationMs}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          headingMotion: { ...p.headingMotion, durationMs: Number(e.target.value) },
                        }))
                      }
                      style={{ width: '100%' }}
                    />
                  </div>
                </div>

                <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--wts-border)' }}>
                  <label className="wts-label">קביעת גלישה שונה לעמוד ספציפי (למשל /about/ או /stubai-2027/)</label>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <input
                      className="wts-input"
                      dir="ltr"
                      style={{ flex: '1 1 200px' }}
                      placeholder="/about/"
                      value={overrideRoute}
                      onChange={(e) => setOverrideRoute(e.target.value)}
                    />
                    <select
                      className="wts-input"
                      style={{ width: 'auto' }}
                      value={overrideAnim}
                      onChange={(e) => setOverrideAnim(e.target.value as HeadingAnimationType)}
                    >
                      <option value="slide_up">גלישה מלמטה</option>
                      <option value="slide_right">גלישה מהצד</option>
                      <option value="fade">הופעה רכה</option>
                      <option value="none">ללא אנימציה</option>
                    </select>
                    <button
                      type="button"
                      className="wts-btn"
                      onClick={() => {
                        const clean = overrideRoute.trim().replace(/\/+$/, '') || '/';
                        setDraft((p) => ({
                          ...p,
                          headingMotion: {
                            ...p.headingMotion,
                            perRouteOverrides: {
                              ...p.headingMotion.perRouteOverrides,
                              [clean]: overrideAnim,
                            },
                          },
                        }));
                        showToast(`הוגדרה גלישה מותאמת לעמוד ${clean}`);
                      }}
                    >
                      + הוספה לעמוד
                    </button>
                  </div>
                  {Object.keys(draft.headingMotion.perRouteOverrides).length > 0 ? (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                      {Object.entries(draft.headingMotion.perRouteOverrides).map(([r, a]) => (
                        <span key={r} className="wts-chip wts-chip--navy">
                          {r}: {a}
                          <button
                            type="button"
                            onClick={() =>
                              setDraft((p) => {
                                const copy = { ...p.headingMotion.perRouteOverrides };
                                delete copy[r];
                                return {
                                  ...p,
                                  headingMotion: { ...p.headingMotion, perRouteOverrides: copy },
                                };
                              })
                            }
                            style={{ background: 'none', border: 0, color: '#fff', cursor: 'pointer' }}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>

              {/* #3 BUTTON STYLING */}
              <div className="wts-card" style={{ padding: 20, marginBottom: 18 }}>
                <h3 style={{ margin: '0 0 12px', color: '#100836' }}>
                  3. עיצוב ומבנה הכפתורים (עיגול פינות, צבע, שוליים)
                </h3>
                <div className="wts-grid-4">
                  <div>
                    <label className="wts-label">עיגול פינות: {draft.buttons.radiusPx}px (0 = מרובע חד)</label>
                    <input
                      type="range"
                      min={0}
                      max={32}
                      value={draft.buttons.radiusPx}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          buttons: { ...p.buttons, radiusPx: Number(e.target.value) },
                        }))
                      }
                      style={{ width: '100%' }}
                    />
                  </div>
                  <div>
                    <label className="wts-label">צבע רקע כפתור</label>
                    <input
                      type="color"
                      value={draft.buttons.bg}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, buttons: { ...p.buttons, bg: e.target.value } }))
                      }
                      style={{ width: '100%', height: 38, border: 0 }}
                    />
                  </div>
                  <div>
                    <label className="wts-label">צבע טקסט כפתור</label>
                    <input
                      type="color"
                      value={draft.buttons.color}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, buttons: { ...p.buttons, color: e.target.value } }))
                      }
                      style={{ width: '100%', height: 38, border: 0 }}
                    />
                  </div>
                  <div>
                    <label className="wts-label">עובי שוליים/מסגרת: {draft.buttons.borderWidthPx}px</label>
                    <input
                      type="range"
                      min={0}
                      max={4}
                      value={draft.buttons.borderWidthPx}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          buttons: { ...p.buttons, borderWidthPx: Number(e.target.value) },
                        }))
                      }
                      style={{ width: '100%' }}
                    />
                  </div>
                </div>
                <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span className="wts-card-meta">תצוגה מקדימה של הכפתור:</span>
                  <button
                    type="button"
                    style={{
                      background: draft.buttons.bg,
                      color: draft.buttons.color,
                      borderRadius: `${draft.buttons.radiusPx}px`,
                      border: `${draft.buttons.borderWidthPx}px solid ${draft.buttons.borderColor}`,
                      padding: '10px 20px',
                      fontWeight: 800,
                      fontFamily: 'inherit',
                    }}
                  >
                    להצטרפות למועדון WeTrail
                  </button>
                </div>
              </div>

              {/* #6 INFO BOXES UNDER HERO */}
              <div className="wts-card" style={{ padding: 20, marginBottom: 18 }}>
                <h3 style={{ margin: '0 0 12px', color: '#100836' }}>
                  6. קוביות המידע מתחת ל-Hero (מבנה, שוליים, צבע ותוכן בפנים)
                </h3>
                <div className="wts-grid-4">
                  <div>
                    <label className="wts-label">צבע רקע האזור</label>
                    <input
                      type="color"
                      value={draft.infoBoxes.sectionBg}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          infoBoxes: { ...p.infoBoxes, sectionBg: e.target.value },
                        }))
                      }
                      style={{ width: '100%', height: 38, border: 0 }}
                    />
                  </div>
                  <div>
                    <label className="wts-label">צבע רקע הקוביות</label>
                    <input
                      type="color"
                      value={draft.infoBoxes.cardBg}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          infoBoxes: { ...p.infoBoxes, cardBg: e.target.value },
                        }))
                      }
                      style={{ width: '100%', height: 38, border: 0 }}
                    />
                  </div>
                  <div>
                    <label className="wts-label">
                      עיגול פינות קוביות: {draft.infoBoxes.cardRadiusPx}px (0 = מרובע לגמרי)
                    </label>
                    <input
                      type="range"
                      min={0}
                      max={24}
                      value={draft.infoBoxes.cardRadiusPx}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          infoBoxes: { ...p.infoBoxes, cardRadiusPx: Number(e.target.value) },
                        }))
                      }
                      style={{ width: '100%' }}
                    />
                  </div>
                  <div>
                    <label className="wts-label">מספר עמודות</label>
                    <select
                      className="wts-input"
                      value={draft.infoBoxes.columns}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          infoBoxes: { ...p.infoBoxes, columns: Number(e.target.value) as 2 | 3 | 6 },
                        }))
                      }
                    >
                      <option value={2}>2 עמודות</option>
                      <option value={3}>3 עמודות</option>
                      <option value={6}>6 עמודות בשורה</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginTop: 12 }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 13.5, fontWeight: 700, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={Boolean(draft.infoBoxes.showCardBorder)}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          infoBoxes: { ...p.infoBoxes, showCardBorder: e.target.checked },
                        }))
                      }
                    />
                    הצג מסגרת סביב הקוביות
                  </label>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 13.5, fontWeight: 700, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={Boolean(draft.infoBoxes.showIconBg)}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          infoBoxes: { ...p.infoBoxes, showIconBg: e.target.checked },
                        }))
                      }
                    />
                    הצג רקע צבעוני מאחורי האייקונים
                  </label>
                </div>

                <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {draft.infoBoxes.items.map((box, idx) => (
                    <div
                      key={box.id}
                      style={{
                        padding: 12,
                        border: '1px solid var(--wts-border)',
                        background: '#fafafa',
                        display: 'grid',
                        gridTemplateColumns: '1fr 2fr auto',
                        gap: 8,
                        alignItems: 'center',
                      }}
                    >
                      <input
                        className="wts-input"
                        placeholder={`כותרת קובייה ${idx + 1}`}
                        value={box.title}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            infoBoxes: {
                              ...p.infoBoxes,
                              items: p.infoBoxes.items.map((it) =>
                                it.id === box.id ? { ...it, title: e.target.value } : it
                              ),
                            },
                          }))
                        }
                      />
                      <input
                        className="wts-input"
                        placeholder="תוכן הקובייה..."
                        value={box.text}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            infoBoxes: {
                              ...p.infoBoxes,
                              items: p.infoBoxes.items.map((it) =>
                                it.id === box.id ? { ...it, text: e.target.value } : it
                              ),
                            },
                          }))
                        }
                      />
                      <button
                        type="button"
                        className="wts-pill"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            infoBoxes: {
                              ...p.infoBoxes,
                              items: p.infoBoxes.items.filter((it) => it.id !== box.id),
                            },
                          }))
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  className="wts-btn wts-btn--dark-outline"
                  style={{ marginTop: 10 }}
                  onClick={() =>
                    setDraft((p) => ({
                      ...p,
                      infoBoxes: {
                        ...p.infoBoxes,
                        items: [
                          ...p.infoBoxes.items,
                          {
                            id: `ib-${Date.now()}`,
                            icon: 'mountain',
                            title: 'קוביית מידע חדשה',
                            text: 'הקלידי כאן את התיאור...',
                          },
                        ],
                      },
                    }))
                  }
                >
                  <Plus size={15} /> הוספת קוביית מידע
                </button>
              </div>

              {/* #7 RECENT POSTS BY CATEGORY/TAG */}
              {renderSectionStyleEditor(
                '7. אזור פוסטים אחרונים (סינון לפי תגית/קטגוריה + עיצוב תיבות)',
                'recentPosts',
                <>
                  <label className="wts-label">סינון פוסטים אחרונים לפי קטגוריה או תגית</label>
                  <select
                    className="wts-input"
                    value={draft.recentPosts.filterTaxonomy}
                    onChange={(e) =>
                      setDraft((p) => ({
                        ...p,
                        recentPosts: { ...p.recentPosts, filterTaxonomy: e.target.value },
                      }))
                    }
                  >
                    <option value="">הצג את כל הפוסטים האחרונים (ללא סינון)</option>
                    {allTaxonomies.map((t) => (
                      <option key={t} value={t}>
                        רק פוסטים בקטגוריה / תגית: {t}
                      </option>
                    ))}
                  </select>
                </>
              )}

              {/* #8 RECENT SHISHITRAIL */}
              {renderSectionStyleEditor(
                '8. אזור שישיטרייל אחרונים (כותרת בצבע שונה + הפרדת רקע חיצונית + עיצוב תיבה)',
                'recentShishi'
              )}

              {/* #9 WEEKLY ROUTES */}
              {renderSectionStyleEditor(
                '9. אזור מסלול אחד בשבוע (כותרת בצבע שונה + הפרדת רקע חיצונית + עיצוב תיבה)',
                'weeklyRoutes'
              )}

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button type="button" className="wts-btn" onClick={handleSave} disabled={saving}>
                  <Save size={16} /> {saving ? 'שומר...' : 'שמירת כל העיצוב'}
                </button>
                <button
                  type="button"
                  className="wts-btn wts-btn--dark-outline"
                  onClick={async () => {
                    await resetConfig();
                    showToast('העיצוב אופס לברירת המחדל');
                  }}
                >
                  <RotateCcw size={15} /> איפוס לברירת מחדל
                </button>
              </div>
            </div>
          ) : null}

          {/* TAB 2: GPX ACCESS POLICY & SITE SEARCH (#4, #8, #9) */}
          {studioTab === 'gpx_search' ? (
            <div>
              <div className="wts-card" style={{ padding: 20, marginBottom: 18 }}>
                <h3 style={{ margin: '0 0 10px', color: '#100836' }}>
                  🔒 שליטה גמישה בקובצי GPX (מכירה ב-UPay או מנוי פעיל לחודש אחרון)
                </h3>
                <p className="wts-card-meta" style={{ marginTop: 0 }}>
                  קובצי GPX מוסרים אוטומטית מהקוד הציבורי של כל עמודי האירועים. כאן תוכלי לקבוע בכל
                  רגע מי רשאי להוריד GPX (אדמין תמיד רואה הכול).
                </p>

                <div className="wts-grid-2">
                  <div>
                    <label className="wts-label">מדיניות GPX · אזור שישיטרייל</label>
                    <select
                      className="wts-input"
                      value={draft.gpxAccess.shishitrailPolicy}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          gpxAccess: {
                            ...p.gpxAccess,
                            shishitrailPolicy: e.target.value as GpxAccessPolicy,
                          },
                        }))
                      }
                    >
                      <option value="admin_only">אדמין בלבד (סגור לציבור — למכירה בלבד)</option>
                      <option value="active_member_last_days">
                        מנוי פעיל — קבצי {draft.gpxAccess.activeMemberDays} הימים האחרונים בלבד
                      </option>
                      <option value="active_member_all">מנוי פעיל — גישה לכל ארכיון ה-GPX</option>
                    </select>
                  </div>

                  <div>
                    <label className="wts-label">מדיניות GPX · אזור מסלול אחד בשבוע</label>
                    <select
                      className="wts-input"
                      value={draft.gpxAccess.weeklyRoutePolicy}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          gpxAccess: {
                            ...p.gpxAccess,
                            weeklyRoutePolicy: e.target.value as GpxAccessPolicy,
                          },
                        }))
                      }
                    >
                      <option value="admin_only">אדמין בלבד (סגור לציבור — למכירה בלבד)</option>
                      <option value="active_member_last_days">
                        מנוי פעיל — קבצי {draft.gpxAccess.activeMemberDays} הימים האחרונים בלבד
                      </option>
                      <option value="active_member_all">מנוי פעיל — גישה לכל ארכיון ה-GPX</option>
                    </select>
                  </div>
                </div>

                <div className="wts-grid-3" style={{ marginTop: 10 }}>
                  <div>
                    <label className="wts-label">חלון ימים למנוי פעיל (ברירת מחדל: 30 = חודש אחרון)</label>
                    <input
                      type="number"
                      min={1}
                      max={365}
                      className="wts-input"
                      value={draft.gpxAccess.activeMemberDays}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          gpxAccess: { ...p.gpxAccess, activeMemberDays: Number(e.target.value) || 30 },
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className="wts-label">מחיר מכירת קובץ GPX (₪)</label>
                    <input
                      type="number"
                      min={0}
                      className="wts-input"
                      value={draft.gpxAccess.purchasePrice}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          gpxAccess: { ...p.gpxAccess, purchasePrice: Number(e.target.value) || 0 },
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className="wts-label">טקסט כפתור רכישה</label>
                    <input
                      className="wts-input"
                      value={draft.gpxAccess.purchaseLabel}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          gpxAccess: { ...p.gpxAccess, purchaseLabel: e.target.value },
                        }))
                      }
                    />
                  </div>
                </div>

                <label className="wts-label">קישור דף תשלום UPay למכירת קובצי GPX</label>
                <input
                  className="wts-input"
                  dir="ltr"
                  placeholder="https://app.upay.co.il/..."
                  value={draft.gpxAccess.purchaseUrl}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      gpxAccess: { ...p.gpxAccess, purchaseUrl: e.target.value },
                    }))
                  }
                />
              </div>

              <div className="wts-card" style={{ padding: 20, marginBottom: 18 }}>
                <h3 style={{ margin: '0 0 10px', color: '#100836' }}>
                  4. הגדרות תיבת החיפוש באתר (אילו סוגי עמודים להציג)
                </h3>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, marginBottom: 12 }}>
                  <input
                    type="checkbox"
                    checked={draft.search.enabled}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, search: { ...p.search, enabled: e.target.checked } }))
                    }
                  />
                  הצג תיבת חיפוש בתפריט העליון של האתר
                </label>

                <div className="wts-grid-3">
                  {(
                    [
                      ['page', 'עמודי תדמית ואודות'],
                      ['post', 'פוסטים, מאמרים ומחנות'],
                      ['shishitrail', 'אירועי שישיטרייל'],
                      ['weekly_route', 'מסלול אחד בשבוע'],
                      ['club_event', 'אימונים ואירועים נוספים'],
                      ['landing', 'דפי נחיתה'],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
                      <input
                        type="checkbox"
                        checked={draft.search.showTypes[key]}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            search: {
                              ...p.search,
                              showTypes: { ...p.search.showTypes, [key]: e.target.checked },
                            },
                          }))
                        }
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>

              <button type="button" className="wts-btn" onClick={handleSave} disabled={saving}>
                <Save size={16} /> שמירת הגדרות GPX וחיפוש
              </button>
            </div>
          ) : null}

          {/* TAB 3: CATEGORIES & PAGE ACCESS CONTROL (#5) */}
          {studioTab === 'categories' ? (
            <div>
              {/* Custom Event Types & Dedicated Archive Pages Manager */}
              <div className="wts-card" style={{ padding: 20, marginBottom: 18, borderColor: '#e27056' }}>
                <h3 style={{ margin: '0 0 8px', color: '#100836' }}>
                  📂 סוגי אימונים ואירועים + עמודי ארכיון נפרדים (מסונכרן עם WeTrailApp)
                </h3>
                <p className="wts-card-meta" style={{ marginTop: 0 }}>
                  כל סוג אירוע כאן מקבל אוטומטית עמוד ארכיון נפרד באתר ותת-תפריט תחת <strong>ארכיון</strong>.
                </p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                  <input
                    className="wts-input"
                    style={{ flex: '1 1 260px' }}
                    placeholder="הוספת סוג אימון/אירוע חדש (למשל: ריצות לילה / מחנות אימונים / סדנאות)..."
                    value={newEventTypeName}
                    onChange={(e) => setNewEventTypeName(e.target.value)}
                  />
                  <button
                    type="button"
                    className="wts-btn"
                    onClick={() => {
                      const label = newEventTypeName.trim();
                      if (!label) return;
                      const slug =
                        label
                          .toLowerCase()
                          .replace(/[^\u0590-\u05ffa-z0-9]+/g, '-')
                          .replace(/^-+|-+$/g, '') || `type-${Date.now().toString(36).slice(-4)}`;
                      const cur = draft.customEventTypes || DEFAULT_SITE_EVENT_TYPES;
                      if (cur.some((t) => t.slug === slug)) return;
                      setDraft((p) => ({
                        ...p,
                        customEventTypes: [
                          ...(p.customEventTypes || DEFAULT_SITE_EVENT_TYPES),
                          { slug, label, description: `ארכיון ייעודי עבור ${label}` },
                        ],
                      }));
                      setNewEventTypeName('');
                      showToast(`נוסף סוג חדש "${label}" עם עמוד ארכיון /archive/${slug}/!`);
                    }}
                  >
                    <Plus size={15} /> הוספת סוג + עמוד ארכיון
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {(draft.customEventTypes || DEFAULT_SITE_EVENT_TYPES).map((et) => {
                    const isBuiltIn = DEFAULT_SITE_EVENT_TYPES.some((d) => d.slug === et.slug);
                    return (
                      <div
                        key={et.slug}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 8,
                          flexWrap: 'wrap',
                          padding: '8px 12px',
                          background: '#f5f2fb',
                          fontSize: 13.5,
                        }}
                      >
                        <div>
                          <strong>{et.label}</strong>{' '}
                          <span dir="ltr" style={{ color: '#4b476a', fontSize: 12 }}>
                            (/archive/{et.slug}/)
                          </span>
                        </div>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <Link
                            to={`/archive/${encodeURIComponent(et.slug)}/`}
                            className="wts-pill"
                            style={{ fontSize: 12, padding: '3px 9px' }}
                          >
                            פתיחת עמוד ארכיון ↗
                          </Link>
                          {!isBuiltIn ? (
                            <button
                              type="button"
                              className="wts-pill"
                              style={{ color: '#b42318', fontSize: 12, padding: '3px 9px' }}
                              onClick={() =>
                                setDraft((p) => ({
                                  ...p,
                                  customEventTypes: (
                                    p.customEventTypes || DEFAULT_SITE_EVENT_TYPES
                                  ).filter((x) => x.slug !== et.slug),
                                }))
                              }
                            >
                              <Trash2 size={12} /> הסר
                            </button>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Coaches Visibility Toggle (Hide/Draft without deleting) */}
              <div className="wts-card" style={{ padding: 20, marginBottom: 18 }}>
                <h3 style={{ margin: '0 0 8px', color: '#100836' }}>
                  👥 ניהול תצוגת צוות המאמנים (הסתרה לטיוטה בלי למחוק)
                </h3>
                <p className="wts-card-meta" style={{ marginTop: 0 }}>
                  סמני אילו מאמנים יוצגו בעמוד <strong>צוות המאמנים שלנו</strong> (`/coaches/`). מאמן
                  לא מסומן עובר לטיוטה ומוסתר מהגולשים בלי להימחק.
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {getCoachItems().map((coach) => {
                    const isHidden = (draft.hiddenCoachIds || []).includes(coach.id);
                    return (
                      <label
                        key={coach.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '8px 12px',
                          background: isHidden ? '#f8f5f5' : '#f5f2fb',
                          cursor: 'pointer',
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                          <input
                            type="checkbox"
                            checked={!isHidden}
                            onChange={(e) => {
                              const show = e.target.checked;
                              setDraft((p) => {
                                const cur = p.hiddenCoachIds || [];
                                return {
                                  ...p,
                                  hiddenCoachIds: show
                                    ? cur.filter((id) => id !== coach.id)
                                    : [...new Set([...cur, coach.id])],
                                };
                              });
                            }}
                          />
                          <strong>{coach.title}</strong>
                        </span>
                        <span
                          className="wts-chip"
                          style={{
                            background: isHidden ? '#fee2e2' : '#dcfce7',
                            color: isHidden ? '#991b1b' : '#166534',
                          }}
                        >
                          {isHidden ? 'מוסתר (טיוטה)' : 'מוצג באתר'}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="wts-card" style={{ padding: 20, marginBottom: 18 }}>
                <h3 style={{ margin: '0 0 10px', color: '#100836' }}>
                  5. ניהול קטגוריות מותאמות אישית
                </h3>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
                  <input
                    className="wts-input"
                    style={{ flex: '1 1 240px' }}
                    placeholder="שם קטגוריה חדשה (למשל: מסלולים למכירה, חו״ל 2027)..."
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                  />
                  <button
                    type="button"
                    className="wts-btn"
                    onClick={() => {
                      const clean = newCategoryName.trim();
                      if (!clean) return;
                      if (!draft.customCategories.includes(clean)) {
                        setDraft((p) => ({
                          ...p,
                          customCategories: [...p.customCategories, clean],
                        }));
                      }
                      setNewCategoryName('');
                    }}
                  >
                    <Plus size={15} /> הוספת קטגוריה
                  </button>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {draft.customCategories.map((cat) => (
                    <span key={cat} className="wts-chip wts-chip--navy">
                      {cat}
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((p) => ({
                            ...p,
                            customCategories: p.customCategories.filter((c) => c !== cat),
                          }))
                        }
                        style={{ background: 'none', border: 0, color: '#fff', cursor: 'pointer' }}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="wts-card" style={{ padding: 20 }}>
                <h3 style={{ margin: '0 0 10px', color: '#100836' }}>
                  שיוך קטגוריות והרשאות גישה לכל עמוד או פוסט
                </h3>
                <input
                  className="wts-input"
                  style={{ marginBottom: 14 }}
                  placeholder="חפשי עמוד או פוסט לפי שם או URL..."
                  value={catSearch}
                  onChange={(e) => setCatSearch(e.target.value)}
                />

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {filteredCategoryItems.map((item) => {
                    const currentLevel =
                      draft.itemOverrides[item.id]?.accessLevel || getItemAccessLevel(item);
                    const currentCustomCats = draft.itemOverrides[item.id]?.categories || [];

                    return (
                      <div
                        key={item.id}
                        style={{
                          padding: 12,
                          border: '1px solid var(--wts-border)',
                          background: currentLevel === 'admin_only' ? '#fff4f2' : '#fff',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                          <div>
                            <strong style={{ color: '#100836' }}>{item.title}</strong>
                            <div className="wts-card-meta" dir="ltr" style={{ textAlign: 'right' }}>
                              {item.routePath} · {getItemAllCategories(item).join(', ')}
                            </div>
                          </div>
                          <select
                            className="wts-input"
                            style={{ width: 'auto', minWidth: 195 }}
                            value={currentLevel}
                            onChange={(e) =>
                              setDraft((p) => ({
                                ...p,
                                itemOverrides: {
                                  ...p.itemOverrides,
                                  [item.id]: {
                                    ...(p.itemOverrides[item.id] || {}),
                                    accessLevel: e.target.value as ItemAccessLevel,
                                  },
                                },
                              }))
                            }
                          >
                            <option value="public">🌐 פתוח לכולם</option>
                            <option value="members_only">🔐 למנויים פעילים בלבד</option>
                            <option value="admin_only">⛔ חסום לציבור (למנהלת בלבד)</option>
                          </select>
                        </div>

                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                          {draft.customCategories.map((cat) => {
                            const active = currentCustomCats.includes(cat);
                            return (
                              <button
                                key={cat}
                                type="button"
                                className={`wts-pill ${active ? 'active' : ''}`}
                                style={{ padding: '4px 10px', fontSize: 12 }}
                                onClick={() =>
                                  setDraft((p) => {
                                    const prevCats = p.itemOverrides[item.id]?.categories || [];
                                    const nextCats = prevCats.includes(cat)
                                      ? prevCats.filter((c) => c !== cat)
                                      : [...prevCats, cat];
                                    return {
                                      ...p,
                                      itemOverrides: {
                                        ...p.itemOverrides,
                                        [item.id]: {
                                          ...(p.itemOverrides[item.id] || {}),
                                          categories: nextCats,
                                        },
                                      },
                                    };
                                  })
                                }
                              >
                                {active ? '✓ ' : '+ '}
                                {cat}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  className="wts-btn"
                  style={{ marginTop: 16 }}
                  onClick={handleSave}
                  disabled={saving}
                >
                  <Save size={16} /> שמירת קטגוריות והרשאות גישה
                </button>
              </div>
            </div>
          ) : null}

          {/* TAB 4: ILAN REUSE & COPY ARCHIVE */}
          {studioTab === 'archive' ? (
            <div>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ position: 'relative', flex: '1 1 320px' }}>
                  <Search
                    size={18}
                    style={{ position: 'absolute', right: 14, top: 13, color: '#4b476a' }}
                  />
                  <input
                    className="wts-input"
                    style={{ paddingRight: 40 }}
                    placeholder="חיפוש בכל 357 הפריטים לפי שם מסלול, פוסט או URL..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </div>
                <a href={APP_URL} target="_blank" rel="noopener noreferrer" className="wts-btn">
                  <Smartphone size={16} /> פתיחת WeTrailApp
                </a>
              </div>

              <div className="wts-pills">
                {[
                  { id: 'all' as const, label: `הכול (${siteIndex.length})` },
                  {
                    id: 'mec-events' as const,
                    label: `אירועי עבר (${siteIndex.filter((i) => i.postType === 'mec-events').length})`,
                  },
                  {
                    id: 'post' as const,
                    label: `פוסטים ומחנות (${siteIndex.filter((i) => i.postType === 'post').length})`,
                  },
                  {
                    id: 'page' as const,
                    label: `עמודים (${siteIndex.filter((i) => i.postType === 'page').length})`,
                  },
                  {
                    id: 'e-landing-page' as const,
                    label: `דפי נחיתה (${siteIndex.filter((i) => i.postType === 'e-landing-page').length})`,
                  },
                  {
                    id: 'draft' as const,
                    label: `טיוטות (${siteIndex.filter((i) => i.status !== 'publish').length})`,
                  },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`wts-pill ${filter === f.id ? 'active' : ''}`}
                    onClick={() => setFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {selectedDetail ? (
                <div
                  className="wts-card"
                  style={{
                    padding: 20,
                    marginBottom: 22,
                    borderColor: '#e27056',
                    borderWidth: 2,
                    background: '#fdf1ed',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                    <div>
                      <h3 style={{ margin: '0 0 4px', color: '#100836' }}>{selectedDetail.title}</h3>
                      <div className="wts-card-meta" dir="ltr" style={{ textAlign: 'right' }}>
                        {selectedDetail.routePath} · {selectedDetail.status}
                      </div>
                    </div>
                    <button type="button" className="wts-pill" onClick={() => setSelectedDetail(null)}>
                      סגירת תצוגה
                    </button>
                  </div>
                  <textarea
                    readOnly
                    className="wts-input"
                    rows={6}
                    style={{ marginTop: 12, fontSize: 13.5 }}
                    value={selectedDetail.plainText}
                  />
                  {selectedDetail.extractedLinks.wazeUrls.length > 0 ||
                  selectedDetail.extractedLinks.allTrailsUrls.length > 0 ||
                  selectedDetail.extractedLinks.gpxUrls.length > 0 ? (
                    <div style={{ marginTop: 12, fontSize: 13, lineHeight: 1.7 }}>
                      {selectedDetail.extractedLinks.wazeUrls.map((u) => (
                        <div key={u}>
                          <strong>Waze:</strong>{' '}
                          <a href={u} target="_blank" rel="noreferrer" dir="ltr" style={{ color: '#c94c31' }}>
                            {u}
                          </a>
                        </div>
                      ))}
                      {selectedDetail.extractedLinks.allTrailsUrls.map((u) => (
                        <div key={u}>
                          <strong>AllTrails:</strong>{' '}
                          <a href={u} target="_blank" rel="noreferrer" dir="ltr" style={{ color: '#c94c31' }}>
                            {u}
                          </a>
                        </div>
                      ))}
                      {selectedDetail.extractedLinks.gpxUrls.map((u) => (
                        <div key={u}>
                          <strong>GPX (לאדמין):</strong>{' '}
                          <a href={u} target="_blank" rel="noreferrer" dir="ltr" style={{ color: '#c94c31' }}>
                            {u}
                          </a>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {filteredArchive.slice(0, 100).map((item) => (
                  <div key={item.id} className="wts-card" style={{ padding: 14 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 12,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ flex: '1 1 300px' }}>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                          <span className="wts-chip wts-chip--navy">
                            {item.postType === 'mec-events'
                              ? 'אירוע'
                              : item.postType === 'post'
                                ? 'פוסט / מחנה'
                                : item.postType === 'e-landing-page'
                                  ? 'דף נחיתה'
                                  : 'עמוד'}
                          </span>
                          {item.hasWaze ? <span className="wts-chip wts-chip--ok">Waze</span> : null}
                          {item.hasAllTrails ? <span className="wts-chip wts-chip--ok">AllTrails</span> : null}
                          {item.hasGpx ? <span className="wts-chip wts-chip--ok">GPX</span> : null}
                          {item.hasUpay ? <span className="wts-chip">UPay</span> : null}
                        </div>
                        <div style={{ fontWeight: 800, fontSize: 16.5, color: '#100836' }}>{item.title}</div>
                        <div className="wts-card-meta">
                          {item.mecStartDate || item.postDate.slice(0, 10)} ·{' '}
                          <span dir="ltr">{item.routePath}</span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="wts-btn"
                          style={{ padding: '7px 12px', fontSize: 13 }}
                          disabled={loadingId === item.id}
                          onClick={() => duplicateArchiveItemToBuilder(item)}
                        >
                          <Copy size={14} /> שכפל לבונה העמודים
                        </button>
                        <button
                          type="button"
                          className="wts-btn wts-btn--dark-outline"
                          style={{ padding: '7px 12px', fontSize: 13 }}
                          disabled={loadingId === item.id}
                          onClick={() => copyPlainText(item)}
                        >
                          העתקת טקסט
                        </button>
                        {item.hasWaze || item.hasAllTrails || item.hasGpx || item.hasUpay ? (
                          <button
                            type="button"
                            className="wts-btn wts-btn--dark-outline"
                            style={{ padding: '7px 12px', fontSize: 13 }}
                            disabled={loadingId === item.id}
                            onClick={() => copyRoutesAndLinks(item)}
                          >
                            <MapPin size={14} /> העתקת מסלולים
                          </button>
                        ) : null}
                        <button type="button" className="wts-pill" onClick={() => loadDetail(item)}>
                          תצוגה
                        </button>
                        {item.status === 'publish' ? (
                          <Link to={item.routePath} className="wts-pill">
                            <ExternalLink size={14} />
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
};
