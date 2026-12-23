import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Archive, ArrowLeft, ArrowRight, Calendar, Lock, Search } from 'lucide-react';
import rawIndex from '../data/siteIndex.json';
import {
  DEFAULT_SITE_EVENT_TYPES,
  type CustomEventType,
  type LiveAppEvent,
  type SiteIndexItem,
} from '../types/site';
import { APP_URL } from '../components/Layout';
import { useSiteConfig } from '../context/SiteConfigContext';
import { AnimatedHeading } from '../components/AnimatedHeading';
import { PageHeroBanner } from '../components/HeroVideoLayer';
import { supabase } from '../services/supabase';

const siteIndex = rawIndex as SiteIndexItem[];

function matchesArchiveType(item: SiteIndexItem, typeSlug: string, customCats: string[]): boolean {
  if (typeSlug === 'shishitrail') {
    return item.eventSubtype === 'shishitrail';
  }
  if (typeSlug === 'weekly_route') {
    return item.eventSubtype === 'weekly_route';
  }
  if (typeSlug === 'other_events') {
    return item.eventSubtype === 'club_event' || (!item.eventSubtype && item.postType === 'mec-events');
  }
  if (typeSlug === 'regular') {
    return customCats.some((c) => c.includes('רגיל') || c === 'אימונים רגילים');
  }
  // Custom event types match by category / tag / title keyword!
  const slugLower = typeSlug.toLowerCase();
  return (
    customCats.some((c) => c.toLowerCase().includes(slugLower)) ||
    item.title.toLowerCase().includes(slugLower) ||
    item.slug.toLowerCase().includes(slugLower)
  );
}

export const ArchivePage: React.FC = () => {
  const { typeSlug } = useParams<{ typeSlug?: string }>();
  const navigate = useNavigate();
  const { config, canViewItem, getItemAllCategories } = useSiteConfig();
  const [query, setQuery] = useState('');
  const [livePastEvents, setLivePastEvents] = useState<LiveAppEvent[]>([]);

  // Auto-grow Archive with all past events created in WeTrailApp!
  useEffect(() => {
    let active = true;
    const loadPast = async () => {
      let loaded: LiveAppEvent[] = [];
      if (supabase) {
        try {
          const { data, error } = await supabase.rpc('get_public_archive_events');
          if (!error && Array.isArray(data)) loaded = data as LiveAppEvent[];
        } catch {
          // fallback
        }
      }
      if (loaded.length === 0) {
        try {
          const r = await fetch(`${APP_URL}/api/public-events?scope=archive`);
          const d = await r.json();
          if (Array.isArray(d?.events)) loaded = d.events;
        } catch {
          // ignore
        }
      }
      if (active) setLivePastEvents(loaded);
    };
    void loadPast();
    return () => {
      active = false;
    };
  }, []);

  const eventTypes: CustomEventType[] = useMemo(() => {
    const list = [...DEFAULT_SITE_EVENT_TYPES];
    (config.customEventTypes || []).forEach((ct) => {
      if (!list.some((x) => x.slug === ct.slug)) list.push(ct);
    });
    return list;
  }, [config.customEventTypes]);

  const activeType = useMemo(() => {
    if (!typeSlug) return null;
    const decoded = decodeURIComponent(typeSlug).replace(/^\/+|\/+$/g, '').toLowerCase();
    return eventTypes.find((t) => t.slug.toLowerCase() === decoded) || {
      slug: decoded,
      label: decoded,
      description: 'ארכיון אירועים ייעודי',
    };
  }, [typeSlug, eventTypes]);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = activeType
      ? `ארכיון ${activeType.label} · WeTrail`
      : 'ארכיון אירועים ומסלולים · WeTrail';
  }, [activeType]);

  const allArchiveItems = useMemo(() => {
    const wpItems = siteIndex.filter((i) => i.postType === 'mec-events' && canViewItem(i));
    const liveAsArchive: SiteIndexItem[] = livePastEvents.map((ev) => {
      const slug = ev.event_type_slug || (ev.kind === 'premium_event' ? 'other_events' : ev.kind);
      return {
        id: `live-${ev.id}`,
        postType: 'mec-events',
        status: 'publish',
        title: ev.title,
        slug,
        routePath: `/event/${ev.id}/`,
        postDate: ev.starts_at,
        mecStartDate: ev.starts_at.slice(0, 10),
        featuredImage: ev.cover_image_url || '',
        summary: ev.description || '',
        categories: [slug],
        eventSubtype:
          slug === 'shishitrail'
            ? 'shishitrail'
            : slug === 'weekly_route'
              ? 'weekly_route'
              : 'club_event',
        hasWaze: false,
        hasGpx: Boolean(ev.has_gpx),
        hasAllTrails: false,
        hasUpay: false,
        contentFile: '',
      };
    });
    return [...liveAsArchive, ...wpItems];
  }, [canViewItem, livePastEvents]);

  const countForType = (slug: string) =>
    allArchiveItems.filter((item) =>
      matchesArchiveType(item, slug, getItemAllCategories(item))
    ).length;

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = activeType
      ? allArchiveItems.filter((item) =>
          matchesArchiveType(item, activeType.slug, getItemAllCategories(item))
        )
      : allArchiveItems;

    return base.filter((ev) => {
      if (!q) return true;
      return (
        ev.title.toLowerCase().includes(q) ||
        ev.summary.toLowerCase().includes(q) ||
        getItemAllCategories(ev).join(' ').toLowerCase().includes(q)
      );
    });
  }, [allArchiveItems, activeType, query, getItemAllCategories]);

  return (
    <div>
      <PageHeroBanner>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, flexWrap: 'wrap' }}>
          <Link
            to="/"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#ffd9cf', fontSize: 14, fontWeight: 700 }}
          >
            <ArrowRight size={15} /> חזרה לדף הבית
          </Link>
          {activeType ? (
            <>
              <span style={{ color: '#9e97be' }}>/</span>
              <Link to="/archive/" style={{ color: '#ffd9cf', fontSize: 14, fontWeight: 700 }}>
                ארכיון אירועים
              </Link>
            </>
          ) : null}
          <span style={{ color: '#9e97be' }}>/</span>
          <span className="wts-chip" style={{ background: 'rgba(226,112,86,0.28)', color: '#ffd9cf' }}>
            <Archive size={13} /> {activeType ? activeType.label : 'כל סוגי האירועים'}
          </span>
        </div>

        <AnimatedHeading as="h1">
          {activeType ? `ארכיון ${activeType.label}` : 'ארכיון אירועים ומסלולי WeTrail'}
        </AnimatedHeading>
        <p style={{ color: '#d6d2ec', maxWidth: 720, margin: 0 }}>
          {activeType?.description ||
            'בחרו סוג אירוע כדי לפתוח את עמוד הארכיון הייעודי שלו. קובצי ה-GPX מוגנים לפי מדיניות הגישה שהוגדרה באתר.'}
        </p>
      </PageHeroBanner>

      {/* DEDICATED TYPE SELECTOR (EACH SELECTION OPENS ITS OWN SEPARATE PAGE URL!) */}
      <section className="wts-section wts-section--warm" style={{ paddingTop: 28, paddingBottom: 28 }}>
        <div className="wts-container">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
              marginBottom: 14,
            }}
          >
            <strong style={{ fontSize: 17, color: '#100836' }}>
              בחירת עמוד ארכיון לפי סוג אירוע (כל בחירה פותחת עמוד ייעודי נפרד):
            </strong>
            <Link to="/calendar/" className="wts-btn wts-btn--dark-outline" style={{ padding: '7px 14px', fontSize: 13 }}>
              <Calendar size={14} /> ללוח האירועים העתידיים
            </Link>
          </div>

          <div className="wts-grid-4">
            {eventTypes.map((et) => {
              const isCurrent = activeType?.slug === et.slug;
              const cnt = countForType(et.slug);
              return (
                <button
                  key={et.slug}
                  type="button"
                  onClick={() => navigate(`/archive/${encodeURIComponent(et.slug)}/`)}
                  className="wts-card"
                  style={{
                    padding: 16,
                    textAlign: 'right',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    background: isCurrent ? '#100836' : '#FFFFFF',
                    color: isCurrent ? '#FFFFFF' : '#100836',
                    borderColor: isCurrent ? '#E27056' : 'var(--wts-border)',
                    borderWidth: isCurrent ? 2 : 1,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                    <strong style={{ fontSize: 16 }}>{et.label}</strong>
                    <span
                      className="wts-chip"
                      style={{
                        background: isCurrent ? '#E27056' : '#f0ecfa',
                        color: isCurrent ? '#FFFFFF' : '#100836',
                      }}
                    >
                      {cnt}
                    </span>
                  </div>
                  <div
                    style={{
                      fontSize: 12.5,
                      marginTop: 6,
                      color: isCurrent ? '#d6d2ec' : '#4b476a',
                    }}
                  >
                    {et.description || `עמוד ארכיון ייעודי עבור ${et.label}`}
                  </div>
                  <div
                    style={{
                      marginTop: 10,
                      fontSize: 12.5,
                      fontWeight: 800,
                      color: '#E27056',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                    }}
                  >
                    {isCurrent ? 'את צופה בעמוד זה ✓' : 'פתיחת עמוד ארכיון'}
                    {!isCurrent ? <ArrowLeft size={13} /> : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* FILTERED ARCHIVE LIST */}
      <section className="wts-section">
        <div className="wts-container">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
              marginBottom: 20,
            }}
          >
            <h2 style={{ margin: 0, fontSize: 26, fontWeight: 900, color: '#100836' }}>
              {activeType ? `${activeType.label} (${filteredItems.length})` : `כל הארכיון (${filteredItems.length})`}
            </h2>

            <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: 440 }}>
              <Search
                size={18}
                style={{ position: 'absolute', right: 14, top: 13, color: '#4b476a' }}
              />
              <input
                className="wts-input"
                style={{ paddingRight: 40 }}
                placeholder="חיפוש מסלול, אזור או שם אירוע בארכיון..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="wts-card" style={{ padding: 28, textAlign: 'center' }}>
              <div style={{ fontWeight: 800, color: '#100836', fontSize: 17, marginBottom: 6 }}>
                אין עדיין פריטי ארכיון תחת "{activeType?.label || 'החיפוש'}".
              </div>
              <div className="wts-card-meta">
                אירועים שתקיימי תחת סוג זה יופיעו אוטומטית בעמוד הארכיון הייעודי הזה.
              </div>
            </div>
          ) : (
            <div className="wts-grid-3">
              {filteredItems.map((ev) => (
                <Link key={ev.id} to={ev.routePath} className="wts-card">
                  {ev.featuredImage ? (
                    <img src={ev.featuredImage} alt={ev.title} className="wts-card-img" />
                  ) : null}
                  <div className="wts-card-body">
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
                      <span className="wts-chip wts-chip--navy">
                        {ev.mecStartDate || ev.postDate.slice(0, 10)}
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
          )}
        </div>
      </section>
    </div>
  );
};
