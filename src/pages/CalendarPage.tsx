import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Gift, Search, Smartphone } from 'lucide-react';
import rawIndex from '../data/siteIndex.json';
import type { LiveAppEvent, SiteIndexItem } from '../types/site';
import { APP_URL } from '../components/Layout';
import { useSiteConfig } from '../context/SiteConfigContext';
import { AnimatedHeading } from '../components/AnimatedHeading';

const siteIndex = rawIndex as SiteIndexItem[];

export const CalendarPage: React.FC = () => {
  const [params] = useSearchParams();
  const { canViewItem } = useSiteConfig();
  const [liveEvents, setLiveEvents] = useState<LiveAppEvent[]>([]);
  const [tab, setTab] = useState<'all' | 'shishitrail' | 'weekly' | 'club'>(
    params.get('tab') === 'weekly' ? 'weekly' : 'all'
  );
  const [query, setQuery] = useState('');

  useEffect(() => {
    fetch(`${APP_URL}/api/public-events`)
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d?.events)) setLiveEvents(d.events);
      })
      .catch(() => undefined);
  }, []);

  const allArchiveEvents = useMemo(
    () => siteIndex.filter((i) => i.postType === 'mec-events' && canViewItem(i)),
    [canViewItem]
  );

  const filteredArchive = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allArchiveEvents.filter((ev) => {
      if (tab === 'shishitrail' && ev.eventSubtype !== 'shishitrail') return false;
      if (tab === 'weekly' && ev.eventSubtype !== 'weekly_route') return false;
      if (tab === 'club' && ev.eventSubtype !== 'club_event') return false;
      if (!q) return true;
      return ev.title.toLowerCase().includes(q) || ev.summary.toLowerCase().includes(q);
    });
  }, [allArchiveEvents, tab, query]);

  return (
    <div>
      <section className="wts-page-hero">
        <div className="wts-container">
          <span className="wts-chip" style={{ background: 'rgba(226,112,86,0.22)', color: '#ffd9cf' }}>
            לוח אירועים וארכיון מסלולים WeTrail
          </span>
          <AnimatedHeading as="h1">לוח אירועים, שישיטרייל ומסלולים</AnimatedHeading>
          <p style={{ color: '#d6d2ec', maxWidth: 720, margin: 0 }}>
            האירועים הקרובים מסונכרנים חי מאפליקציית WeTrailApp. נקודות המפגש, ניווט Waze וקובצי
            ה-GPX זמינים באפליקציה למנויים ולזכאים.
          </p>
        </div>
      </section>

      <section className="wts-section wts-section--warm">
        <div className="wts-container">
          <div className="wts-section-head">
            <h2>אירועים קרובים להרשמה ({liveEvents.length})</h2>
            <a href={APP_URL} target="_blank" rel="noopener noreferrer" className="wts-btn">
              <Smartphone size={16} /> פתיחת WeTrailApp
            </a>
          </div>
          {liveEvents.length === 0 ? (
            <div className="wts-card" style={{ padding: 20 }}>
              אירועים עתידיים שיסומנו להצגה באתר מתוך WeTrailApp יופיעו כאן אוטומטית.
            </div>
          ) : (
            <div className="wts-grid-3">
              {liveEvents.map((ev) => (
                <article key={ev.id} className="wts-card">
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
                          <Gift size={12} /> +{ev.grants_shishitrail_count} שישיטרייל
                        </span>
                      ) : null}
                    </div>
                    <h3 className="wts-card-title">{ev.title}</h3>
                    <div className="wts-card-meta">
                      {new Date(ev.starts_at).toLocaleDateString('he-IL', {
                        weekday: 'long',
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </div>
                    <p className="wts-card-meta" style={{ flex: 1 }}>
                      {ev.description?.slice(0, 150)}
                    </p>
                    <a
                      href={ev.landing_url || APP_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="wts-btn"
                    >
                      לפרטים והרשמה
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="wts-section">
        <div className="wts-container">
          <h2 style={{ margin: '0 0 14px', fontSize: 30, fontWeight: 900 }}>
            ארכיון אירועים ומסלולי WeTrail ({filteredArchive.length})
          </h2>

          <div style={{ position: 'relative', maxWidth: 460 }}>
            <Search
              size={18}
              style={{ position: 'absolute', right: 14, top: 14, color: '#4b476a' }}
            />
            <input
              className="wts-input"
              style={{ paddingRight: 40 }}
              placeholder="חיפוש מסלול, אזור או שם אירוע (למשל: אורן, סטף, רמון)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="wts-pills">
            {[
              { id: 'all' as const, label: `הכול (${allArchiveEvents.length})` },
              { id: 'shishitrail' as const, label: 'שישיטרייל' },
              { id: 'weekly' as const, label: 'מסלול אחד בשבוע' },
              { id: 'club' as const, label: 'אימונים ואירועים נוספים' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                className={`wts-pill ${tab === p.id ? 'active' : ''}`}
                onClick={() => setTab(p.id)}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="wts-grid-3">
            {filteredArchive.slice(0, 60).map((ev) => (
              <Link key={ev.id} to={ev.routePath} className="wts-card">
                {ev.featuredImage ? (
                  <img src={ev.featuredImage} alt={ev.title} className="wts-card-img" />
                ) : null}
                <div className="wts-card-body">
                  <div className="wts-card-meta">
                    {ev.mecStartDate || ev.postDate.slice(0, 10)}
                  </div>
                  <h3 className="wts-card-title">{ev.title}</h3>
                  <p className="wts-card-meta" style={{ margin: 0 }}>
                    {ev.summary.slice(0, 115)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
          {filteredArchive.length > 60 ? (
            <p className="wts-card-meta" style={{ marginTop: 18 }}>
              מוצגים 60 תוצאות אחרונות מתוך {filteredArchive.length}. השתמשו בשורת החיפוש למעלה או
              עברו ל-<Link to="/studio" style={{ color: '#e27056', fontWeight: 700 }}>ספריית אילן לשכפול</Link> לצפייה בכל הארכיון.
            </p>
          ) : null}
        </div>
      </section>
    </div>
  );
};
