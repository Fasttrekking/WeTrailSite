import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, ExternalLink, FileText, MapPin, Search, Smartphone } from 'lucide-react';
import rawIndex from '../data/siteIndex.json';
import type { SiteDetailItem, SiteIndexItem } from '../types/site';
import { APP_URL } from '../components/Layout';

const siteIndex = rawIndex as SiteIndexItem[];

export const IlanStudioPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'mec-events' | 'post' | 'page' | 'e-landing-page' | 'draft'>('all');
  const [selectedDetail, setSelectedDetail] = useState<SiteDetailItem | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((c) => (c === msg ? null : c)), 3200);
  };

  const filtered = useMemo(() => {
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
    if (detail.extractedLinks.wazeUrls.length) {
      lines.push(`Waze:\n${detail.extractedLinks.wazeUrls.join('\n')}`);
    }
    if (detail.extractedLinks.allTrailsUrls.length) {
      lines.push(`AllTrails:\n${detail.extractedLinks.allTrailsUrls.join('\n')}`);
    }
    if (detail.extractedLinks.gpxUrls.length) {
      lines.push(`GPX:\n${detail.extractedLinks.gpxUrls.join('\n')}`);
    }
    if (detail.extractedLinks.upayUrls.length) {
      lines.push(`UPay:\n${detail.extractedLinks.upayUrls.join('\n')}`);
    }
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

  return (
    <div>
      {toast ? <div className="wts-toast">{toast}</div> : null}

      <section className="wts-page-hero">
        <div className="wts-container">
          <span className="wts-chip" style={{ background: 'rgba(226,112,86,0.24)', color: '#ffd9cf' }}>
            ספריית ארכיון ומחזור תוכן · אילן ואתי
          </span>
          <h1>כל העמודים, הפוסטים ואירועי העבר ({siteIndex.length})</h1>
          <p style={{ color: '#d6d2ec', maxWidth: 740, margin: 0 }}>
            חיפוש מהיר בכל הארכיון ההיסטורי של WeTrail — להעתקת טקסטים, מחזור פוסטים, ושליפת
            קישורי Waze, AllTrails ו-GPX של מסלולי עבר בלחיצה אחת.
          </p>
        </div>
      </section>

      <section className="wts-section">
        <div className="wts-container">
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 320px' }}>
              <Search
                size={18}
                style={{ position: 'absolute', right: 14, top: 14, color: '#4b476a' }}
              />
              <input
                className="wts-input"
                style={{ paddingRight: 40 }}
                placeholder="חיפוש לפי שם אירוע, מסלול, פוסט או כתובת URL..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <a href={APP_URL} target="_blank" rel="noopener noreferrer" className="wts-btn">
              <Smartphone size={16} /> פתיחת פאנל הניהול של WeTrailApp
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
                label: `טיוטות / פרטי (${siteIndex.filter((i) => i.status !== 'publish').length})`,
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

          {/* Selected Detail Quick Copy Panel */}
          {selectedDetail ? (
            <div
              className="wts-card"
              style={{
                padding: 20,
                marginBottom: 24,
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
                <button
                  type="button"
                  className="wts-pill"
                  onClick={() => setSelectedDetail(null)}
                >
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
                      <strong>GPX:</strong>{' '}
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
            {filtered.slice(0, 100).map((item) => (
              <div key={item.id} className="wts-card" style={{ padding: 16 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ flex: '1 1 320px' }}>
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
                      {item.status !== 'publish' ? (
                        <span className="wts-chip">{item.status}</span>
                      ) : null}
                      {item.hasWaze ? <span className="wts-chip wts-chip--ok">Waze</span> : null}
                      {item.hasAllTrails ? <span className="wts-chip wts-chip--ok">AllTrails</span> : null}
                      {item.hasGpx ? <span className="wts-chip wts-chip--ok">GPX</span> : null}
                      {item.hasUpay ? <span className="wts-chip">UPay</span> : null}
                    </div>
                    <div style={{ fontWeight: 800, fontSize: 17, color: '#100836' }}>{item.title}</div>
                    <div className="wts-card-meta">
                      {item.mecStartDate || item.postDate.slice(0, 10)} ·{' '}
                      <span dir="ltr">{item.routePath}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="wts-btn"
                      style={{ padding: '8px 14px', fontSize: 13 }}
                      disabled={loadingId === item.id}
                      onClick={() => copyPlainText(item)}
                    >
                      <Copy size={14} /> העתקת טקסט
                    </button>
                    {item.hasWaze || item.hasAllTrails || item.hasGpx || item.hasUpay ? (
                      <button
                        type="button"
                        className="wts-btn wts-btn--dark-outline"
                        style={{ padding: '8px 14px', fontSize: 13 }}
                        disabled={loadingId === item.id}
                        onClick={() => copyRoutesAndLinks(item)}
                      >
                        <MapPin size={14} /> העתקת מסלולים וקישורים
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="wts-pill"
                      onClick={() => loadDetail(item)}
                    >
                      <FileText size={14} style={{ verticalAlign: 'middle' }} /> תצוגה
                    </button>
                    {item.status === 'publish' ? (
                      <Link to={item.routePath} className="wts-pill">
                        <ExternalLink size={14} style={{ verticalAlign: 'middle' }} /> פתיחה
                      </Link>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}
          </div>
          {filtered.length > 100 ? (
            <p className="wts-card-meta" style={{ marginTop: 14 }}>
              מוצגים 100 הפריטים הראשונים מתוך {filtered.length} — השתמשו בשורת החיפוש לסינון מיידי.
            </p>
          ) : null}
        </div>
      </section>
    </div>
  );
};
