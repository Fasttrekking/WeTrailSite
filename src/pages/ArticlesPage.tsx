import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import rawIndex from '../data/siteIndex.json';
import type { SiteIndexItem } from '../types/site';

const siteIndex = rawIndex as SiteIndexItem[];

export const ArticlesPage: React.FC = () => {
  const [query, setQuery] = useState('');

  const posts = useMemo(
    () => siteIndex.filter((i) => i.postType === 'post' && i.status === 'publish'),
    []
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return posts;
    return posts.filter(
      (p) => p.title.toLowerCase().includes(q) || p.summary.toLowerCase().includes(q)
    );
  }, [posts, query]);

  return (
    <div>
      <section className="wts-page-hero">
        <div className="wts-container">
          <span className="wts-chip" style={{ background: 'rgba(226,112,86,0.22)', color: '#ffd9cf' }}>
            ידע, ניסיון ואירועי עונה
          </span>
          <h1>מאמרים, טיפים ומחנות אימונים ({posts.length})</h1>
          <p style={{ color: '#d6d2ec', maxWidth: 680, margin: 0 }}>
            כל הפוסטים, המדריכים המקצועיים לריצת שטח והרים, ודפי המחנות והמסעות של WeTrail.
          </p>
        </div>
      </section>

      <section className="wts-section">
        <div className="wts-container">
          <div style={{ position: 'relative', maxWidth: 460, marginBottom: 24 }}>
            <Search
              size={18}
              style={{ position: 'absolute', right: 14, top: 14, color: '#4b476a' }}
            />
            <input
              className="wts-input"
              style={{ paddingRight: 40 }}
              placeholder="חיפוש מאמר או מחנה אימונים..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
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
