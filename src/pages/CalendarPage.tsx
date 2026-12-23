import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Gift,
  Plus,
  Repeat,
  Search,
  Smartphone,
  User,
} from 'lucide-react';
import rawIndex from '../data/siteIndex.json';
import type { LiveAppEvent, SiteIndexItem } from '../types/site';
import { APP_URL } from '../components/Layout';
import { useSiteConfig } from '../context/SiteConfigContext';
import { AnimatedHeading } from '../components/AnimatedHeading';
import { PageHeroBanner } from '../components/HeroVideoLayer';
import { supabase } from '../services/supabase';

const siteIndex = rawIndex as SiteIndexItem[];

const HEB_DAYS_SHORT = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
const HEB_MONTHS = [
  'ינואר',
  'פברואר',
  'מרץ',
  'אפריל',
  'מאי',
  'יוני',
  'יולי',
  'אוגוסט',
  'ספטמבר',
  'אוקטובר',
  'נובמבר',
  'דצמבר',
];

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatTimeHeb(iso: string): string {
  return new Date(iso).toLocaleTimeString('he-IL', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getKindMeta(kind: LiveAppEvent['kind']): { label: string; color: string; bg: string } {
  if (kind === 'shishitrail') {
    return { label: 'שישיטרייל', color: '#FFFFFF', bg: '#E27056' };
  }
  if (kind === 'premium_event') {
    return { label: 'אירוע מיוחד', color: '#FFFFFF', bg: '#1C5E44' };
  }
  return { label: 'אימון אמצע שבוע', color: '#FFFFFF', bg: '#100836' };
}

export const CalendarPage: React.FC = () => {
  const [params] = useSearchParams();
  const { canViewItem } = useSiteConfig();
  const [liveEvents, setLiveEvents] = useState<LiveAppEvent[]>([]);
  const [loadingLive, setLoadingLive] = useState(true);

  // App-style Calendar UI state
  const [calView, setCalView] = useState<'strip' | 'month' | 'list'>('strip');
  const [kindFilter, setKindFilter] = useState<'all' | 'regular' | 'shishitrail' | 'premium_event'>('all');
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => toDateKey(new Date()));
  const [monthCursor, setMonthCursor] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  // Archive filters
  const [tab, setTab] = useState<'all' | 'shishitrail' | 'weekly' | 'club'>(
    params.get('tab') === 'weekly' ? 'weekly' : 'all'
  );
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    setLoadingLive(true);

    const loadEvents = async () => {
      let loaded: LiveAppEvent[] = [];
      // 1. Direct Supabase public RPC (instant, zero CORS/cache lag!)
      if (supabase) {
        try {
          const { data, error } = await supabase.rpc('get_public_website_events');
          if (!error && Array.isArray(data)) {
            loaded = data as LiveAppEvent[];
          }
        } catch {
          // fall through to API
        }
      }
      // 2. Fallback to WeTrailApp /api/public-events
      if (loaded.length === 0) {
        try {
          const r = await fetch(`${APP_URL}/api/public-events`);
          const d = await r.json();
          if (Array.isArray(d?.events)) {
            loaded = d.events;
          }
        } catch {
          // ignore
        }
      }

      if (!active) return;
      setLiveEvents(loaded);
      const todayKey = toDateKey(new Date());
      const hasToday = loaded.some(
        (ev: LiveAppEvent) => toDateKey(new Date(ev.starts_at)) === todayKey
      );
      if (!hasToday && loaded.length > 0) {
        const firstDate = new Date(loaded[0].starts_at);
        setSelectedDateKey(toDateKey(firstDate));
        setMonthCursor(new Date(firstDate.getFullYear(), firstDate.getMonth(), 1));
      }
      setLoadingLive(false);
    };

    void loadEvents();
    return () => {
      active = false;
    };
  }, []);

  const filteredLiveEvents = useMemo(() => {
    if (kindFilter === 'all') return liveEvents;
    return liveEvents.filter((e) => e.kind === kindFilter);
  }, [liveEvents, kindFilter]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, LiveAppEvent[]>();
    filteredLiveEvents.forEach((ev) => {
      const k = toDateKey(new Date(ev.starts_at));
      const arr = map.get(k) || [];
      arr.push(ev);
      map.set(k, arr);
    });
    return map;
  }, [filteredLiveEvents]);

  // 14-day horizontal strip (identical to WeTrailApp!)
  const stripDays = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Array.from({ length: 14 }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const key = toDateKey(d);
      return {
        date: d,
        key,
        dayName: HEB_DAYS_SHORT[d.getDay()],
        dayNum: d.getDate(),
        monthShort: HEB_MONTHS[d.getMonth()].slice(0, 3),
        events: eventsByDate.get(key) || [],
      };
    });
  }, [eventsByDate]);

  // Full Month Grid (Sunday..Saturday)
  const monthCells = useMemo(() => {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0=Sun..6=Sat
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: ({ date: Date; key: string; dayNum: number; events: LiveAppEvent[] } | null)[] = [];
    for (let i = 0; i < firstDayOfWeek; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      const dt = new Date(year, month, d);
      const key = toDateKey(dt);
      cells.push({
        date: dt,
        key,
        dayNum: d,
        events: eventsByDate.get(key) || [],
      });
    }
    return cells;
  }, [monthCursor, eventsByDate]);

  const selectedDayEvents = eventsByDate.get(selectedDateKey) || [];
  const selectedDayDate = useMemo(() => {
    const [y, m, d] = selectedDateKey.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  }, [selectedDateKey]);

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

  const renderLiveEventCard = (ev: LiveAppEvent) => {
    const km = getKindMeta(ev.kind);
    return (
      <article
        key={ev.id}
        className="wts-card"
        style={{ display: 'flex', flexDirection: 'column', background: '#FFFFFF' }}
      >
        {ev.cover_image_url ? (
          <img
            src={ev.cover_image_url}
            alt={ev.title}
            className="wts-card-img"
            style={{ height: 165 }}
          />
        ) : null}
        <div className="wts-card-body">
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <span
              className="wts-chip"
              style={{ background: km.bg, color: km.color }}
            >
              {km.label}
            </span>
            {ev.is_recurring ? (
              <span className="wts-chip" style={{ background: '#f0ecfa', color: '#100836' }}>
                <Repeat size={11} /> אימון שבועי קבוע
              </span>
            ) : null}
            {ev.grants_shishitrail_count ? (
              <span className="wts-chip">
                <Gift size={12} /> +{ev.grants_shishitrail_count} שישיטרייל
              </span>
            ) : null}
          </div>

          <h3 className="wts-card-title" style={{ marginTop: 4 }}>{ev.title}</h3>

          <div
            className="wts-card-meta"
            style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontWeight: 700, color: '#100836' }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Clock size={13} color="#e27056" />
              {formatTimeHeb(ev.starts_at)} – {formatTimeHeb(ev.ends_at)}
            </span>
            {ev.trainer_name ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <User size={13} color="#e27056" />
                {ev.trainer_name}
              </span>
            ) : null}
          </div>

          <div className="wts-card-meta">
            {new Date(ev.starts_at).toLocaleDateString('he-IL', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </div>

          {ev.description ? (
            <p className="wts-card-meta" style={{ flex: 1, margin: '4px 0 8px' }}>
              {ev.description.slice(0, 150)}
            </p>
          ) : null}

          <a
            href={ev.landing_url || APP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="wts-btn"
            style={{ marginTop: 'auto' }}
          >
            <Smartphone size={15} /> לפרטים, מיקום והרשמה באפליקציה
          </a>
        </div>
      </article>
    );
  };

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
            לוח אימונים ואירועים חי · מסונכרן עם WeTrailApp
          </span>
        </div>
        <AnimatedHeading as="h1">לוח אימונים, שישיטרייל ואירועים</AnimatedHeading>
        <p style={{ color: '#d6d2ec', maxWidth: 740, margin: 0 }}>
          כל אימוני אמצע השבוע הקבועים, השישיטרייל והאירועים המיוחדים מסונכרנים אוטומטית עם
          אפליקציית WeTrailApp. נקודות המפגש, ניווט Waze וקובצי ה-GPX זמינים באפליקציה למנויים ולזכאים.
        </p>
      </PageHeroBanner>

      {/* APP-STYLE LIVE CALENDAR SECTION DIRECTLY BELOW THE HEADER */}
      <section className="wts-section wts-section--warm" style={{ paddingTop: 32, paddingBottom: 42 }}>
        <div className="wts-container">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
              marginBottom: 18,
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: 28, fontWeight: 900, color: '#100836', display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <CalendarIcon size={24} color="#e27056" />
                לוח השנה הקרוב ({filteredLiveEvents.length} אימונים ואירועים)
              </h2>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <a
                href={APP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="wts-btn"
                style={{ padding: '8px 14px', fontSize: 13 }}
              >
                <Plus size={15} /> הוספת אימון קבוע / ניהול ב-WeTrailApp
              </a>
            </div>
          </div>

          {/* View Mode + Kind Filter Controls */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
              marginBottom: 16,
            }}
          >
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[
                { id: 'strip' as const, label: '📅 רצועת ימים (כמו באפליקציה)' },
                { id: 'month' as const, label: '🗓️ לוח חודשי מלא' },
                { id: 'list' as const, label: '📋 כל הקרובים ברשימה' },
              ].map((v) => (
                <button
                  key={v.id}
                  type="button"
                  className={`wts-pill ${calView === v.id ? 'active' : ''}`}
                  onClick={() => setCalView(v.id)}
                >
                  {v.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[
                { id: 'all' as const, label: 'הכול' },
                { id: 'regular' as const, label: 'אימוני אמצע שבוע' },
                { id: 'shishitrail' as const, label: 'שישיטרייל' },
                { id: 'premium_event' as const, label: 'אירועים מיוחדים' },
              ].map((kf) => (
                <button
                  key={kf.id}
                  type="button"
                  className={`wts-pill ${kindFilter === kf.id ? 'active' : ''}`}
                  style={{ fontSize: 12.5, padding: '5px 11px' }}
                  onClick={() => setKindFilter(kf.id)}
                >
                  {kf.label}
                </button>
              ))}
            </div>
          </div>

          {/* VIEW 1: APP-STYLE HORIZONTAL 14-DAY STRIP */}
          {calView === 'strip' ? (
            <div
              style={{
                background: '#100836',
                padding: '16px 14px',
                marginBottom: 18,
                overflowX: 'auto',
                display: 'flex',
                gap: 8,
              }}
            >
              {stripDays.map((day) => {
                const isSelected = day.key === selectedDateKey;
                const isToday = day.key === toDateKey(new Date());
                return (
                  <button
                    key={day.key}
                    type="button"
                    onClick={() => setSelectedDateKey(day.key)}
                    style={{
                      flex: '0 0 74px',
                      padding: '10px 6px',
                      border: isSelected
                        ? '2px solid #e27056'
                        : isToday
                          ? '1.5px solid rgba(255,255,255,0.45)'
                          : '1px solid rgba(255,255,255,0.14)',
                      background: isSelected ? '#e27056' : 'rgba(255,255,255,0.07)',
                      color: '#fff',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 3,
                      fontFamily: 'inherit',
                    }}
                  >
                    <span style={{ fontSize: 12, opacity: 0.85 }}>{day.dayName}</span>
                    <strong style={{ fontSize: 20, lineHeight: 1.1 }}>{day.dayNum}</strong>
                    <span style={{ fontSize: 11, opacity: 0.75 }}>{day.monthShort}</span>
                    <div style={{ display: 'flex', gap: 3, minHeight: 8, marginTop: 3 }}>
                      {day.events.slice(0, 4).map((ev) => (
                        <span
                          key={ev.id}
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: '50%',
                            background: isSelected
                              ? '#FFFFFF'
                              : ev.kind === 'shishitrail'
                                ? '#E27056'
                                : ev.kind === 'premium_event'
                                  ? '#4ADE80'
                                  : '#93C5FD',
                          }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          ) : null}

          {/* VIEW 2: FULL HEBREW MONTHLY CALENDAR GRID */}
          {calView === 'month' ? (
            <div className="wts-card" style={{ padding: 16, marginBottom: 18, background: '#FFFFFF' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 12,
                }}
              >
                <button
                  type="button"
                  className="wts-pill"
                  onClick={() =>
                    setMonthCursor(
                      new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1)
                    )
                  }
                >
                  <ChevronRight size={15} /> חודש קודם
                </button>
                <strong style={{ fontSize: 20, color: '#100836' }}>
                  {HEB_MONTHS[monthCursor.getMonth()]} {monthCursor.getFullYear()}
                </strong>
                <button
                  type="button"
                  className="wts-pill"
                  onClick={() =>
                    setMonthCursor(
                      new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1)
                    )
                  }
                >
                  חודש הבא <ChevronLeft size={15} />
                </button>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, 1fr)',
                  gap: 6,
                  textAlign: 'center',
                  marginBottom: 6,
                  fontWeight: 800,
                  fontSize: 13,
                  color: '#4b476a',
                }}
              >
                {HEB_DAYS_SHORT.map((d) => (
                  <div key={d} style={{ padding: '4px 0' }}>
                    {d}
                  </div>
                ))}
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, 1fr)',
                  gap: 6,
                }}
              >
                {monthCells.map((cell, idx) => {
                  if (!cell) return <div key={`empty-${idx}`} />;
                  const isSelected = cell.key === selectedDateKey;
                  const isToday = cell.key === toDateKey(new Date());
                  return (
                    <button
                      key={cell.key}
                      type="button"
                      onClick={() => setSelectedDateKey(cell.key)}
                      style={{
                        minHeight: 74,
                        padding: '6px 5px',
                        textAlign: 'right',
                        verticalAlign: 'top',
                        border: isSelected
                          ? '2px solid #e27056'
                          : isToday
                            ? '2px solid #100836'
                            : '1px solid var(--wts-border)',
                        background: isSelected
                          ? '#fdf1ed'
                          : cell.events.length > 0
                            ? '#f7f5fc'
                            : '#fff',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 3,
                        fontFamily: 'inherit',
                        overflow: 'hidden',
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 800,
                          fontSize: 13,
                          color: isSelected ? '#e27056' : '#100836',
                        }}
                      >
                        {cell.dayNum}
                      </span>
                      {cell.events.slice(0, 2).map((ev) => {
                        const km = getKindMeta(ev.kind);
                        return (
                          <span
                            key={ev.id}
                            style={{
                              fontSize: 10.5,
                              fontWeight: 700,
                              padding: '2px 4px',
                              background: km.bg,
                              color: km.color,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              width: '100%',
                            }}
                          >
                            {formatTimeHeb(ev.starts_at)} {ev.title}
                          </span>
                        );
                      })}
                      {cell.events.length > 2 ? (
                        <span style={{ fontSize: 10, color: '#4b476a', fontWeight: 700 }}>
                          +{cell.events.length - 2} נוספים
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {/* SELECTED DAY EVENTS OR FULL LIST */}
          {loadingLive ? (
            <div className="wts-card" style={{ padding: 20 }}>
              טוען לוח אימונים חי מאפליקציית WeTrailApp...
            </div>
          ) : calView === 'list' ? (
            filteredLiveEvents.length === 0 ? (
              <div className="wts-card" style={{ padding: 20 }}>
                אין כרגע אימונים או אירועים עתידיים המסומנים להצגה באתר. הוסיפי אימון קבוע או אירוע
                באפליקציית <strong>WeTrailApp</strong> וסמני <strong>"הצג גם באתר WeTrail"</strong> —
                וזה יופיע כאן אוטומטית!
              </div>
            ) : (
              <div className="wts-grid-3">
                {filteredLiveEvents.map(renderLiveEventCard)}
              </div>
            )
          ) : (
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 12,
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <strong style={{ fontSize: 18, color: '#100836' }}>
                  {selectedDayDate.toLocaleDateString('he-IL', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </strong>
                <span className="wts-chip wts-chip--navy">
                  {selectedDayEvents.length} אימונים / אירועים ביום זה
                </span>
              </div>

              {selectedDayEvents.length === 0 ? (
                <div className="wts-card" style={{ padding: 20, background: '#FFFFFF' }}>
                  <div style={{ fontWeight: 700, color: '#100836', marginBottom: 6 }}>
                    אין אימונים מתוכננים ביום זה.
                  </div>
                  <div className="wts-card-meta">
                    לחצי על יום מסומן בנקודה בלוח למעלה, או עברי לתצוגת{' '}
                    <button
                      type="button"
                      onClick={() => setCalView('list')}
                      style={{
                        background: 'none',
                        border: 0,
                        color: '#e27056',
                        fontWeight: 800,
                        cursor: 'pointer',
                        padding: 0,
                        fontFamily: 'inherit',
                      }}
                    >
                      כל הקרובים ברשימה ({filteredLiveEvents.length})
                    </button>
                    .
                  </div>
                </div>
              ) : (
                <div className="wts-grid-3">
                  {selectedDayEvents.map(renderLiveEventCard)}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* PAST EVENTS & ROUTES ARCHIVE */}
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
