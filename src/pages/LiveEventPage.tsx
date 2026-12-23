import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Clock,
  ExternalLink,
  Gift,
  Lock,
  Mountain,
  Send,
  ShoppingBag,
  Smartphone,
  User,
} from 'lucide-react';
import { DEFAULT_SITE_EVENT_TYPES, type LiveAppEvent } from '../types/site';
import { APP_URL } from '../components/Layout';
import { useSiteConfig } from '../context/SiteConfigContext';
import { AnimatedHeading } from '../components/AnimatedHeading';
import { PageHeroBanner } from '../components/HeroVideoLayer';
import { supabase } from '../services/supabase';

export const LiveEventPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { config, canViewGpx } = useSiteConfig();
  const [event, setEvent] = useState<LiveAppEvent | null>(null);
  const [loading, setLoading] = useState(true);

  // GPX purchase / email delivery request mini-form
  const [buyerName, setBuyerName] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [gpxSent, setGpxSent] = useState(false);
  const [gpxSending, setGpxSending] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!id) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);

    const load = async () => {
      let found: LiveAppEvent | null = null;
      if (supabase) {
        try {
          const { data, error } = await supabase.rpc('get_public_event_by_id', { p_id: id });
          if (!error && Array.isArray(data) && data.length > 0) {
            found = data[0] as LiveAppEvent;
          }
        } catch {
          // fallback
        }
      }
      if (!found) {
        try {
          const r = await fetch(`${APP_URL}/api/public-events?id=${encodeURIComponent(id)}`);
          const d = await r.json();
          if (d?.event) found = d.event as LiveAppEvent;
        } catch {
          // ignore
        }
      }
      if (!active) return;
      setEvent(found);
      if (found) document.title = `${found.title} · WeTrail`;
      setLoading(false);
    };

    void load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="wts-container" style={{ padding: '120px 20px', textAlign: 'center' }}>
        טוען פרטי אירוע...
      </div>
    );
  }

  if (!event) {
    return (
      <div className="wts-container" style={{ padding: '120px 20px', textAlign: 'center' }}>
        <AnimatedHeading as="h1" style={{ color: '#100836' }}>
          האירוע לא נמצא
        </AnimatedHeading>
        <p style={{ color: '#4b476a' }}>ייתכן שהאירוע בוטל או הוסר מפרסום באתר.</p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 18 }}>
          <Link to="/calendar/" className="wts-btn">
            ללוח האירועים
          </Link>
          <Link to="/archive/" className="wts-btn wts-btn--dark-outline">
            לארכיון האירועים
          </Link>
        </div>
      </div>
    );
  }

  const slug =
    event.event_type_slug || (event.kind === 'premium_event' ? 'other_events' : event.kind);
  const allTypes = [
    ...DEFAULT_SITE_EVENT_TYPES,
    ...(config.customEventTypes || []).filter(
      (ct) => !DEFAULT_SITE_EVENT_TYPES.some((d) => d.slug === ct.slug)
    ),
  ];
  const typeLabel = allTypes.find((t) => t.slug === slug)?.label || 'אירוע WeTrail';
  const isPast = new Date(event.ends_at).getTime() < Date.now();
  const isWeeklyRoute = slug === 'weekly_route';
  const gpxAllowed = canViewGpx(event.starts_at, isWeeklyRoute);
  const routes = Array.isArray(event.route_summaries)
    ? event.route_summaries.filter((r) => r.label || r.distanceKm || r.elevationGainM)
    : [];

  const handleRequestGpxEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyerEmail.trim() || !buyerName.trim()) return;
    setGpxSending(true);
    try {
      await fetch(
        `${APP_URL}/api/event-registration?event=${encodeURIComponent(`רכישת GPX - ${event.title}`)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventName: `רכישת GPX - ${event.title}`,
            eventDate: event.starts_at.slice(0, 10),
            source: 'רכישת קובץ GPX מהאתר',
            fullName: buyerName.trim(),
            email: buyerEmail.trim(),
            phone: buyerPhone.trim(),
            notes: `מבקש/ת לקבל קובץ GPX למייל לאחר תשלום · מחיר: ₪${config.gpxAccess.purchasePrice}`,
          }),
        }
      );
      setGpxSent(true);
    } finally {
      setGpxSending(false);
    }
  };

  return (
    <div>
      <PageHeroBanner>
        <Link
          to={isPast ? `/archive/${encodeURIComponent(slug)}/` : '/calendar/'}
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
          <ArrowRight size={15} />
          {isPast ? `חזרה לארכיון ${typeLabel}` : 'חזרה ללוח האירועים השבועי'}
        </Link>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
          <span className="wts-chip" style={{ background: 'rgba(226,112,86,0.28)', color: '#ffd9cf' }}>
            {typeLabel}
          </span>
          <span className="wts-chip" style={{ background: 'rgba(255,255,255,0.16)', color: '#fff' }}>
            {isPast ? 'ארכיון פעילות WeTrail' : 'אירוע עתידי להרשמה'}
          </span>
          {event.grants_shishitrail_count ? (
            <span className="wts-chip" style={{ background: '#E27056', color: '#fff' }}>
              <Gift size={12} /> +{event.grants_shishitrail_count} שישיטרייל במתנה
            </span>
          ) : null}
        </div>
        <AnimatedHeading as="h1">{event.title}</AnimatedHeading>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', color: '#d6d2ec', fontSize: 15, fontWeight: 600 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Calendar size={15} color="#e27056" />
            {new Date(event.starts_at).toLocaleDateString('he-IL', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Clock size={15} color="#e27056" />
            {new Date(event.starts_at).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}
            {' – '}
            {new Date(event.ends_at).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}
          </span>
          {event.trainer_name ? (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <User size={15} color="#e27056" />
              מאמנים: {event.trainer_name}
            </span>
          ) : null}
        </div>
      </PageHeroBanner>

      <section className="wts-section" style={{ paddingTop: 34 }}>
        <div className="wts-container" style={{ maxWidth: 900 }}>
          {event.cover_image_url ? (
            <img
              src={event.cover_image_url}
              alt={event.title}
              style={{
                width: '100%',
                maxHeight: 460,
                objectFit: 'cover',
                marginBottom: 24,
                borderRadius: 4,
              }}
            />
          ) : null}

          {/* Partial Public Teaser Description */}
          {event.description ? (
            <div className="wts-card" style={{ padding: 24, marginBottom: 22 }}>
              <h2 style={{ margin: '0 0 10px', fontSize: 22, color: '#100836' }}>על הפעילות והמסלול</h2>
              <p style={{ margin: 0, fontSize: 16.5, lineHeight: 1.8, color: '#1e1938', whiteSpace: 'pre-wrap' }}>
                {event.description}
              </p>
            </div>
          ) : null}

          {/* Public Route Distance & Elevation Teaser (NO GPX/Waze links exposed!) */}
          {routes.length > 0 ? (
            <div className="wts-card" style={{ padding: 22, marginBottom: 22 }}>
              <h3 style={{ margin: '0 0 12px', color: '#100836', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Mountain size={18} color="#e27056" />
                קבוצות ומרחקים באירוע (תצוגה חלקית להתרשמות)
              </h3>
              <div className="wts-grid-3">
                {routes.map((rg, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: 14,
                      background: '#f5f2fb',
                      borderRight: '4px solid #e27056',
                    }}
                  >
                    <strong style={{ color: '#100836', fontSize: 15.5 }}>{rg.label || `מסלול ${idx + 1}`}</strong>
                    <div className="wts-card-meta" style={{ marginTop: 6 }}>
                      {rg.distanceKm ? `מרחק: ${rg.distanceKm} ק״מ` : ''}
                      {rg.distanceKm && rg.elevationGainM ? ' · ' : ''}
                      {rg.elevationGainM ? `גובה מצטבר: ${rg.elevationGainM} מ׳` : ''}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {/* UPCOMING EVENT REGISTRATION CTA -> WETRAILAPP */}
          {!isPast ? (
            <div
              style={{
                background: '#100836',
                color: '#fff',
                padding: 26,
                marginBottom: 22,
                borderRight: '5px solid #e27056',
              }}
            >
              <h3 style={{ margin: '0 0 8px', fontSize: 22 }}>
                רוצים להצטרף לאירוע? ההרשמה, נקודת המפגש, Waze וה-GPX מחכים באפליקציה!
              </h3>
              <p style={{ margin: '0 0 18px', color: '#d6d2ec', fontSize: 15 }}>
                מטעמי בטיחות ושמירה על חברי המועדון, נקודת המפגש המדויקת, קישור ה-Waze וקובצי המסלול
                זמינים למנויים ולנרשמים בתוך אפליקציית <strong>WeTrailApp</strong> בלבד.
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <a
                  href={APP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="wts-btn"
                  style={{ padding: '12px 22px', fontSize: 15.5 }}
                >
                  <Smartphone size={17} /> לרישום וקבלת פרטים ב-WeTrailApp
                </a>
                {event.landing_url ? (
                  <a
                    href={event.landing_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="wts-btn wts-btn--outline"
                  >
                    <ExternalLink size={16} /> לדף הנחיתה המלא של האירוע
                  </a>
                ) : null}
              </div>
            </div>
          ) : null}

          {/* GPX PROTECTION & PURCHASE CARD (Members within subscription period -> App | Others -> Purchase GPX!) */}
          <div
            className="wts-card"
            style={{
              padding: 24,
              background: '#fdf1ed',
              borderColor: '#e27056',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Lock size={20} color="#e27056" />
              <h3 style={{ margin: 0, color: '#100836', fontSize: 20 }}>
                קובץ המסלול (GPX) ונקודת מפגש
              </h3>
            </div>

            {gpxAllowed ? (
              <div>
                <p style={{ margin: '0 0 14px', color: '#146c43', fontWeight: 700 }}>
                  ✅ המנוי שלך בתוקף לתאריך האירוע! קובץ ה-GPX והניווט פתוחים עבורך להורדה ישירה
                  באפליקציית WeTrailApp.
                </p>
                <a
                  href={APP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="wts-btn"
                >
                  <Smartphone size={16} /> פתיחת האירוע להורדת GPX ב-WeTrailApp
                </a>
              </div>
            ) : (
              <div>
                <p style={{ margin: '0 0 14px', color: '#4b476a', fontSize: 15 }}>
                  הורדת קובץ ה-GPX פתוחה בחינם באפליקציה אך ורק למנויים שהמנוי שלהם היה בתוקף בתאריך
                  האירוע.{' '}
                  <strong>מעוניינים במסלול? ניתן לרכוש את קובץ ה-GPX להורדה / משלוח למייל!</strong>
                </p>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
                  {config.gpxAccess.purchaseUrl ? (
                    <a
                      href={config.gpxAccess.purchaseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="wts-btn"
                    >
                      <ShoppingBag size={16} /> {config.gpxAccess.purchaseLabel} (₪
                      {config.gpxAccess.purchasePrice})
                    </a>
                  ) : null}
                  <a
                    href={APP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="wts-btn wts-btn--dark-outline"
                  >
                    <Smartphone size={16} /> מנויים פעילים? היכנסו לאפליקציה
                  </a>
                </div>

                {gpxSent ? (
                  <div
                    style={{
                      padding: 14,
                      background: 'rgba(20,108,67,0.12)',
                      color: '#146c43',
                      fontWeight: 700,
                      borderRadius: 4,
                    }}
                  >
                    ✅ הבקשה התקבלה! לאחר אישור התשלום קובץ ה-GPX של "{event.title}" יישלח ישירות
                    למייל שלך.
                  </div>
                ) : (
                  <form
                    onSubmit={handleRequestGpxEmail}
                    style={{
                      paddingTop: 14,
                      borderTop: '1px solid rgba(226,112,86,0.3)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <strong style={{ fontSize: 14, color: '#100836' }}>
                      לקבלת קובץ ה-GPX למייל (₪{config.gpxAccess.purchasePrice}):
                    </strong>
                    <div className="wts-grid-3">
                      <input
                        className="wts-input"
                        required
                        placeholder="שם מלא *"
                        value={buyerName}
                        onChange={(e) => setBuyerName(e.target.value)}
                      />
                      <input
                        className="wts-input"
                        type="email"
                        dir="ltr"
                        required
                        placeholder="אימייל למשלוח ה-GPX *"
                        value={buyerEmail}
                        onChange={(e) => setBuyerEmail(e.target.value)}
                      />
                      <input
                        className="wts-input"
                        type="tel"
                        dir="ltr"
                        placeholder="טלפון נייד"
                        value={buyerPhone}
                        onChange={(e) => setBuyerPhone(e.target.value)}
                      />
                    </div>
                    <div>
                      <button type="submit" className="wts-btn" disabled={gpxSending}>
                        <Send size={14} /> {gpxSending ? 'שולח...' : 'שליחת בקשה לקבלת קובץ GPX למייל'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
