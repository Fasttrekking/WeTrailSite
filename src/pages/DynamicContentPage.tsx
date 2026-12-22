import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, ExternalLink, Lock, Smartphone } from 'lucide-react';
import rawIndex from '../data/siteIndex.json';
import type { SiteDetailItem, SiteIndexItem } from '../types/site';
import { APP_URL } from '../components/Layout';
import { EventRegistrationForm } from '../components/EventRegistrationForm';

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
  const [detail, setDetail] = useState<SiteDetailItem | null>(null);
  const [loading, setLoading] = useState(true);

  const normCurrent = normalizePath(pathname);
  const matched = siteIndex.find((item) => normalizePath(item.routePath) === normCurrent);

  useEffect(() => {
    window.scrollTo(0, 0);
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
  }, [matched?.id]);

  if (loading) {
    return (
      <div className="wts-container" style={{ padding: '64px 20px', textAlign: 'center' }}>
        טוען עמוד...
      </div>
    );
  }

  if (!matched || !detail) {
    return (
      <div className="wts-container" style={{ padding: '72px 20px', textAlign: 'center' }}>
        <h1 style={{ color: '#100836', fontSize: 34 }}>העמוד לא נמצא</h1>
        <p style={{ color: '#4b476a' }}>
          הכתובת שביקשתם אינה קיימת — תוכלו לעבור לדף הבית, ללוח האירועים או לספריית הארכיון.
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

  const isEvent = detail.postType === 'mec-events';
  const showRegForm =
    detail.slug.includes('tzur-kesher') ||
    detail.slug.includes('joinus') ||
    detail.slug.includes('new-member') ||
    detail.postType === 'e-landing-page' ||
    (detail.postType === 'post' && /2026|2027|camp|weekend|workshop/i.test(detail.slug));

  return (
    <div>
      <section className="wts-page-hero">
        <div className="wts-container">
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
                ? detail.eventSubtype === 'weekly_route'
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
          </div>
          <h1>{detail.title}</h1>
        </div>
      </section>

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
                borderRadius: 20,
                marginBottom: 26,
                display: 'block',
              }}
            />
          ) : null}

          {/* Hard Gate reminder on public Event pages (logistics live in WeTrailApp!) */}
          {isEvent ? (
            <div
              style={{
                background: '#100836',
                color: '#fff',
                borderRadius: 18,
                padding: 20,
                marginBottom: 26,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 16,
                flexWrap: 'wrap',
              }}
            >
              <div>
                <div style={{ fontWeight: 800, fontSize: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Lock size={17} color="#e27056" />
                  נקודת מפגש, ניווט Waze, פרופיל AllTrails והורדת GPX
                </div>
                <div style={{ color: '#d6d2ec', fontSize: 14, marginTop: 4 }}>
                  פתוחים אוטומטית באפליקציית WeTrailApp למנויים פעילים ולזכאי מתנות שישיטרייל.
                </div>
              </div>
              <a
                href={APP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="wts-btn"
              >
                <Smartphone size={16} /> כניסה לאפליקציה
              </a>
            </div>
          ) : null}

          {/* Main cleaned HTML content */}
          <article
            className="wts-prose"
            dangerouslySetInnerHTML={{ __html: detail.bodyHtml }}
          />

          {/* Extracted UPay / Action Buttons from Elementor if present */}
          {detail.extractedLinks.upayUrls.length > 0 ? (
            <div
              style={{
                marginTop: 28,
                padding: 20,
                borderRadius: 18,
                background: '#fdf1ed',
                border: '1.5px solid rgba(226,112,86,0.35)',
              }}
            >
              <h3 style={{ margin: '0 0 12px', color: '#100836' }}>קישורי תשלום והרשמה (UPay)</h3>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                {detail.extractedLinks.upayUrls.map((u, idx) => (
                  <a
                    key={u}
                    href={u}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="wts-btn"
                  >
                    <ExternalLink size={15} />
                    מעבר לתשלום ב-UPay {detail.extractedLinks.upayUrls.length > 1 ? `(${idx + 1})` : ''}
                  </a>
                ))}
              </div>
            </div>
          ) : null}

          {/* Built-in WeTrail Registration Form -> Google Sheets + Email Push! */}
          {showRegForm ? (
            <div style={{ marginTop: 34 }}>
              <EventRegistrationForm
                eventName={detail.title}
                eventDate={detail.mec?.startDate}
              />
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
};
