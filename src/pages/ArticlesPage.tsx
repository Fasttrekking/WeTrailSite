import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import rawIndex from '../data/siteIndex.json';
import type { SiteIndexItem } from '../types/site';
import { useSiteConfig } from '../context/SiteConfigContext';
import { AnimatedHeading } from '../components/AnimatedHeading';
import { PageHeroBanner } from '../components/HeroVideoLayer';

const siteIndex = rawIndex as SiteIndexItem[];

export const ArticlesPage: React.FC = () => {
  const { canViewItem, getItemAllCategories } = useSiteConfig();
  const [query, setQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState('');

  const posts = useMemo(
    () => siteIndex.filter((i) => i.postType === 'post' && canViewItem(i)),
    [canViewItem]
  );

  const postCategories = useMemo(() => {
    const s = new Set<string>();
    posts.forEach((p) => getItemAllCategories(p).forEach((c) => s.add(c)));
    return [...s].sort();
  }, [posts, getItemAllCategories]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((p) => {
      if (selectedCat && !getItemAllCategories(p).includes(selectedCat)) return false;
      if (!q) return true;
      return p.title.toLowerCase().includes(q) || p.summary.toLowerCase().includes(q);
    });
  }, [posts, query, selectedCat, getItemAllCategories]);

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
        <div>
          <span className="wts-chip" style={{ background: 'rgba(226,112,86,0.22)', color: '#ffd9cf' }}>
            ידע, ניסיון ואירועי עונה
          </span>
        </div>
        <AnimatedHeading as="h1">מאמרים, טיפים ומחנות אימונים ({posts.length})</AnimatedHeading>
        <p style={{ color: '#d6d2ec', maxWidth: 680, margin: 0 }}>
          כל הפוסטים, המדריכים המקצועיים לריצת שטח והרים, ודפי המחנות והמסעות של WeTrail.
        </p>
      </PageHeroBanner>

      <section className="wts-section">
        <div className="wts-container">
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 24 }}>
            <div style={{ position: 'relative', flex: '1 1 300px', maxWidth: 460 }}>
              <Search
                size={18}
                style={{ position: 'absolute', right: 14, top: 13, color: '#4b476a' }}
              />
              <input
                className="wts-input"
                style={{ paddingRight: 40 }}
                placeholder="חיפוש מאמר או מחנה אימונים..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <select
              className="wts-input"
              style={{ width: 'auto', minWidth: 200 }}
              value={selectedCat}
              onChange={(e) => setSelectedCat(e.target.value)}
            >
              <option value="">כל הקטגוריות והתגיות</option>
              {postCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="wts-grid-3">
            {filtered.map((post) => (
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
                    לפתיחת העמוד ←
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
