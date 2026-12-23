import React, { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import rawIndex from '../data/siteIndex.json';
import type { SiteIndexItem } from '../types/site';
import { useSiteConfig } from '../context/SiteConfigContext';
import { AnimatedHeading } from '../components/AnimatedHeading';
import { PageHeroBanner } from '../components/HeroVideoLayer';

const siteIndex = rawIndex as SiteIndexItem[];

export const SearchPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const { config, isItemVisibleInSearch, getItemAllCategories } = useSiteConfig();
  const [query, setQuery] = useState(params.get('q') || '');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [catFilter, setCatFilter] = useState<string>('');

  const visiblePool = useMemo(
    () => siteIndex.filter((item) => isItemVisibleInSearch(item)),
    [config, isItemVisibleInSearch]
  );

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    visiblePool.forEach((item) => getItemAllCategories(item).forEach((c) => set.add(c)));
    return [...set].sort();
  }, [visiblePool, getItemAllCategories]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visiblePool.filter((item) => {
      if (typeFilter === 'page' && item.postType !== 'page') return false;
      if (typeFilter === 'post' && item.postType !== 'post') return false;
      if (typeFilter === 'shishitrail' && item.eventSubtype !== 'shishitrail') return false;
      if (typeFilter === 'weekly_route' && item.eventSubtype !== 'weekly_route') return false;
      if (typeFilter === 'landing' && item.postType !== 'e-landing-page') return false;

      if (catFilter && !getItemAllCategories(item).includes(catFilter)) return false;

      if (!q) return true;
      const cats = getItemAllCategories(item).join(' ').toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        cats.includes(q)
      );
    });
  }, [visiblePool, query, typeFilter, catFilter, getItemAllCategories]);

  return (
    <div>
      <PageHeroBanner>
        <Link
          to="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            color: '#ffd9cf',
            fontSize: 14,
            fontWeight: 700,
            marginBottom: 10,
          }}
        >
          <ArrowRight size={15} /> חזרה לדף הבית
        </Link>
        <AnimatedHeading as="h1">חיפוש מידע באתר WeTrail</AnimatedHeading>
        <p style={{ color: '#d6d2ec', margin: 0 }}>
          חיפוש מהיר במאמרים, מחנות, מסלולי שטח ועמודי המועדון (מותאם לסוגי העמודים שאישרתם
          בהגדרות האתר).
        </p>
      </PageHeroBanner>

      <section className="wts-section">
        <div className="wts-container">
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 320px' }}>
              <Search
                size={18}
                style={{ position: 'absolute', right: 14, top: 13, color: '#4b476a' }}
              />
              <input
                className="wts-input"
                style={{ paddingRight: 40 }}
                placeholder="הקלידו מילת חיפוש (למשל: רמון, שטובאי, מקלות, כרמל, fast trekking)..."
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setParams(e.target.value ? { q: e.target.value } : {});
                }}
              />
            </div>

            <select
              className="wts-input"
              style={{ width: 'auto', minWidth: 200 }}
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
            >
              <option value="">כל הקטגוריות והתגיות</option>
              {availableCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="wts-pills">
            {[
              { id: 'all', label: `הכול (${visiblePool.length})`, enabled: true },
              { id: 'post', label: 'פוסטים ומחנות', enabled: config.search.showTypes.post },
              { id: 'page', label: 'עמודים', enabled: config.search.showTypes.page },
              { id: 'shishitrail', label: 'שישיטרייל', enabled: config.search.showTypes.shishitrail },
              { id: 'weekly_route', label: 'מסלול אחד בשבוע', enabled: config.search.showTypes.weekly_route },
              { id: 'landing', label: 'דפי נחיתה', enabled: config.search.showTypes.landing },
            ]
              .filter((x) => x.enabled)
              .map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`wts-pill ${typeFilter === p.id ? 'active' : ''}`}
                  onClick={() => setTypeFilter(p.id)}
                >
                  {p.label}
                </button>
              ))}
          </div>

          <div className="wts-card-meta" style={{ marginBottom: 14 }}>
            נמצאו <strong>{results.length}</strong> תוצאות
          </div>

          <div className="wts-grid-3">
            {results.slice(0, 48).map((item) => (
              <Link key={item.id} to={item.routePath} className="wts-card">
                {item.featuredImage ? (
                  <img src={item.featuredImage} alt={item.title} className="wts-card-img" />
                ) : null}
                <div className="wts-card-body">
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <span className="wts-chip wts-chip--navy">
                      {item.postType === 'post'
                        ? 'פוסט / מחנה'
                        : item.eventSubtype === 'weekly_route'
                          ? 'מסלול אחד בשבוע'
                          : item.eventSubtype === 'shishitrail'
                            ? 'שישיטרייל'
                            : 'עמוד'}
                    </span>
                    {getItemAllCategories(item)
                      .slice(0, 2)
                      .map((c) => (
                        <span key={c} className="wts-chip">
                          {c}
                        </span>
                      ))}
                  </div>
                  <h3 className="wts-card-title">{item.title}</h3>
                  <p className="wts-card-meta" style={{ margin: 0 }}>
                    {item.summary.slice(0, 120)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
