import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  ArrowRight,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Gift,
  Plus,
  Repeat,
  Smartphone,
  User,
} from 'lucide-react';
import { DEFAULT_SITE_EVENT_TYPES, type LiveAppEvent } from '../types/site';
import { APP_URL } from '../components/Layout';
import { useSiteConfig } from '../context/SiteConfigContext';
import { AnimatedHeading } from '../components/AnimatedHeading';
import { PageHeroBanner } from '../components/HeroVideoLayer';
import { supabase } from '../services/supabase';

const HEB_DAYS_SHORT = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];
const HEB_DAYS_FULL = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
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

function getStartOfWeekSunday(d: Date): Date {
  const copy = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  copy.setDate(copy.getDate() - copy.getDay());
  return copy;
}

function formatTimeHeb(iso: string): string {
  return new Date(iso).toLocaleTimeString('he-IL', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getEventTypeSlug(ev: LiveAppEvent): string {
  if (ev.event_type_slug) return ev.event_type_slug;
  if (ev.kind === 'premium_event') return 'other_events';
  return ev.kind;
}

function getTypeStyle(slug: string): { bg: string; color: string; dot: string } {
  if (slug === 'shishitrail') return { bg: '#E27056', color: '#FFFFFF', dot: '#E27056' };
  if (slug === 'weekly_route') return { bg: '#1C5E44', color: '#FFFFFF', dot: '#4ADE80' };
  if (slug === 'regular') return { bg: '#100836', color: '#FFFFFF', dot: '#93C5FD' };
  return { bg: '#5B21B6', color: '#FFFFFF', dot: '#C4B5FD' };
}

export const CalendarPage: React.FC = () => {
  const { config } = useSiteConfig();
  const [liveEvents, setLiveEvents] = useState<LiveAppEvent[]>([]);
  const [loadingLive, setLoadingLive] = useState(true);

  // Weekly resolution (default) + optional full upcoming list
  const [viewMode, setViewMode] = useState<'week' | 'list'>('week');
  const [weekStart, setWeekStart] = useState<Date>(() => getStartOfWeekSunday(new Date()));
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null); // null = show whole week!
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const eventTypes = useMemo(() => {
    const list = [...DEFAULT_SITE_EVENT_TYPES];
    (config.customEventTypes || []).forEach((ct) => {
      if (!list.some((x) => x.slug === ct.slug)) list.push(ct);
    });
    return list;
  }, [config.customEventTypes]);

  const getTypeLabel = (slug: string) =>
    eventTypes.find((t) => t.slug === slug)?.label || 'אימונים ואירועים אחרים';

  useEffect(() => {
    let active = true;
    setLoadingLive(true);

    const loadEvents = async () => {
      let loaded: LiveAppEvent[] = [];
      if (supabase) {
        try {
          const { data, error } = await supabase.rpc('get_public_website_events');
          if (!error && Array.isArray(data)) {
            loaded = data as LiveAppEvent[];
          }
        } catch {
          // fallback below
        }
      }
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
      // Strictly upcoming future events only!
      const nowMs = Date.now();
      const upcomingOnly = loaded
        .filter((ev) => new Date(ev.ends_at).getTime() >= nowMs)
        .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());

      setLiveEvents(upcomingOnly);

      // If current week has no upcoming events yet, jump smoothly to the week of the first upcoming event
      const curStart = getStartOfWeekSunday(new Date());
      const curEnd = new Date(curStart);
      curEnd.setDate(curEnd.getDate() + 7);
      const hasThisWeek = upcomingOnly.some((ev) => {
        const t = new Date(ev.starts_at).getTime();
        return t >= curStart.getTime() && t < curEnd.getTime();
      });
      if (!hasThisWeek && upcomingOnly.length > 0) {
        setWeekStart(getStartOfWeekSunday(new Date(upcomingOnly[0].starts_at)));
      }
      setLoadingLive(false);
    };

    void loadEvents();
    return () => {
      active = false;
    };
  }, []);

  const filteredUpcoming = useMemo(() => {
    if (typeFilter === 'all') return liveEvents;
    return liveEvents.filter((ev) => getEventTypeSlug(ev) === typeFilter);
  }, [liveEvents, typeFilter]);

  // "All Upcoming" list view excludes regular weekly trainings by default (unless user explicitly picks 'אימונים רגילים')
  const listModeEvents = useMemo(() => {
    if (typeFilter === 'all') {
      return liveEvents.filter((ev) => getEventTypeSlug(ev) !== 'regular');
    }
    return filteredUpcoming;
  }, [liveEvents, filteredUpcoming, typeFilter]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, LiveAppEvent[]>();
    filteredUpcoming.forEach((ev) => {
      const k = toDateKey(new Date(ev.starts_at));
      const arr = map.get(k) || [];
      arr.push(ev);
      map.set(k, arr);
    });
    return map;
  }, [filteredUpcoming]);

  // 7 days of the currently selected week (Sunday .. Saturday)
  const weekDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      const key = toDateKey(d);
      return {
        date: d,
        key,
        dayShort: HEB_DAYS_SHORT[d.getDay()],
        dayFull: HEB_DAYS_FULL[d.getDay()],
        dayNum: d.getDate(),
        monthName: HEB_MONTHS[d.getMonth()],
        events: eventsByDate.get(key) || [],
      };
    });
  }, [weekStart, eventsByDate]);

  const weekEnd = weekDays[6].date;
  const weekRangeLabel =
    weekStart.getMonth() === weekEnd.getMonth()
      ? `${weekStart.getDate()}–${weekEnd.getDate()} ב${HEB_MONTHS[weekStart.getMonth()]} ${weekStart.getFullYear()}`
      : `${weekStart.getDate()} ב${HEB_MONTHS[weekStart.getMonth()]} – ${weekEnd.getDate()} ב${HEB_MONTHS[weekEnd.getMonth()]} ${weekEnd.getFullYear()}`;

  const weekEventsTotal = weekDays.reduce((sum, d) => sum + d.events.length, 0);

  const visibleDaysInWeek = useMemo(() => {
    if (selectedDayKey) {
      return weekDays.filter((d) => d.key === selectedDayKey);
    }
    return weekDays.filter((d) => d.events.length > 0);
  }, [weekDays, selectedDayKey]);

  const shiftWeek = (deltaWeeks: number) => {
    const next = new Date(weekStart);
    next.setDate(next.getDate() + deltaWeeks * 7);
    setWeekStart(next);
    setSelectedDayKey(null);
  };

  const renderEventCard = (ev: LiveAppEvent) => {
    const slug = getEventTypeSlug(ev);
    const st = getTypeStyle(slug);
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
            style={{ height: 170 }}
          />
        ) : null}
        <div className="wts-card-body">
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="wts-chip" style={{ background: st.bg, color: st.color }}>
              {getTypeLabel(slug)}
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

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 'auto' }}>
            <Link
              to={`/event/${ev.id}/`}
              className="wts-btn"
              style={{ flex: 1 }}
            >
              לפרטים על האירוע
            </Link>
            <a
              href={ev.landing_url || APP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="wts-btn wts-btn--dark-outline"
              style={{ padding: '9px 12px', fontSize: 13 }}
              title="לרישום וניווט באפליקציית WeTrailApp"
            >
              <Smartphone size={15} /> רישום באפליקציה
            </a>
          </div>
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
            לוח אימונים ואירועים עתידיים · מסונכרן עם WeTrailApp
          </span>
        </div>
        <AnimatedHeading as="h1">לוח אירועים ואימונים שבועי</AnimatedHeading>
        <p style={{ color: '#d6d2ec', maxWidth: 740, margin: 0 }}>
          תצוגה שבועית של כל האימונים והאירועים העתידיים של המועדון. נקודות המפגש, ניווט Waze
          וקובצי ה-GPX זמינים באפליקציית WeTrailApp למנויים ולזכאים.
        </p>
      </PageHeroBanner>

      {/* WEEKLY UPCOMING EVENTS CALENDAR */}
      <section className="wts-section wts-section--warm" style={{ paddingTop: 32, paddingBottom: 54 }}>
        <div className="wts-container">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
              marginBottom: 16,
            }}
          >
            <h2
              style={{
                margin: 0,
                fontSize: 28,
                fontWeight: 900,
                color: '#100836',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <CalendarIcon size={24} color="#e27056" />
              אירועים עתידיים ({viewMode === 'list' ? listModeEvents.length : filteredUpcoming.length})
            </h2>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Link
                to="/archive/"
                className="wts-btn wts-btn--dark-outline"
                style={{ padding: '8px 14px', fontSize: 13 }}
              >
                <Archive size={15} /> לארכיון האירועים לפי סוג
              </Link>
              <a
                href={APP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="wts-btn"
                style={{ padding: '8px 14px', fontSize: 13 }}
              >
                <Plus size={15} /> ניהול / הוספה ב-WeTrailApp
              </a>
            </div>
          </div>

          {/* Category Filter Pills (Regular / ShishiTrail / Weekly Route / Other / Custom) */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              flexWrap: 'wrap',
              marginBottom: 18,
            }}
          >
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`wts-pill ${typeFilter === 'all' ? 'active' : ''}`}
                onClick={() => setTypeFilter('all')}
              >
                הכול
              </button>
              {eventTypes.map((et) => (
                <button
                  key={et.slug}
                  type="button"
                  className={`wts-pill ${typeFilter === et.slug ? 'active' : ''}`}
                  onClick={() => setTypeFilter(et.slug)}
                >
                  {et.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className={`wts-pill ${viewMode === 'week' ? 'active' : ''}`}
                onClick={() => setViewMode('week')}
              >
                📅 תצוגה שבועית
              </button>
              <button
                type="button"
                className={`wts-pill ${viewMode === 'list' ? 'active' : ''}`}
                onClick={() => setViewMode('list')}
              >
                📋 כל העתידיים ({listModeEvents.length})
              </button>
            </div>
          </div>

          {/* WEEKLY VIEW (DEFAULT) */}
          {viewMode === 'week' ? (
            <>
              {/* Week Navigation Header */}
              <div
                style={{
                  background: '#100836',
                  color: '#fff',
                  padding: '14px 16px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <button
                  type="button"
                  className="wts-btn wts-btn--outline"
                  style={{ padding: '7px 12px', fontSize: 13 }}
                  onClick={() => shiftWeek(-1)}
                >
                  <ChevronRight size={15} /> שבוע קודם
                </button>

                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 19, fontWeight: 900 }}>{weekRangeLabel}</div>
                  <div style={{ fontSize: 12.5, color: '#ffd9cf' }}>
                    {weekEventsTotal} אימונים ואירועים השבוע
                    {selectedDayKey ? (
                      <>
                        {' · '}
                        <button
                          type="button"
                          onClick={() => setSelectedDayKey(null)}
                          style={{
                            background: 'none',
                            border: 0,
                            color: '#fff',
                            textDecoration: 'underline',
                            cursor: 'pointer',
                            fontFamily: 'inherit',
                            fontWeight: 700,
                            padding: 0,
                          }}
                        >
                          הצג את כל השבוע
                        </button>
                      </>
                    ) : null}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="wts-btn wts-btn--outline"
                    style={{ padding: '7px 11px', fontSize: 12.5 }}
                    onClick={() => {
                      setWeekStart(getStartOfWeekSunday(new Date()));
                      setSelectedDayKey(null);
                    }}
                  >
                    השבוע
                  </button>
                  <button
                    type="button"
                    className="wts-btn wts-btn--outline"
                    style={{ padding: '7px 12px', fontSize: 13 }}
                    onClick={() => shiftWeek(1)}
                  >
                    שבוע הבא <ChevronLeft size={15} />
                  </button>
                </div>
              </div>

              {/* 7-Day Week Strip (Sunday..Saturday) */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
                  gap: 6,
                  background: '#19104c',
                  padding: '10px 12px 14px',
                  marginBottom: 22,
                }}
              >
                {weekDays.map((day) => {
                  const isToday = day.key === toDateKey(new Date());
                  const isSelected = selectedDayKey === day.key;
                  const hasEv = day.events.length > 0;
                  return (
                    <button
                      key={day.key}
                      type="button"
                      onClick={() => setSelectedDayKey(isSelected ? null : day.key)}
                      style={{
                        padding: '10px 4px',
                        border: isSelected
                          ? '2px solid #e27056'
                          : isToday
                            ? '1.5px solid rgba(255,255,255,0.55)'
                            : '1px solid rgba(255,255,255,0.14)',
                        background: isSelected
                          ? '#e27056'
                          : hasEv
                            ? 'rgba(255,255,255,0.12)'
                            : 'rgba(255,255,255,0.04)',
                        color: '#fff',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 3,
                        fontFamily: 'inherit',
                      }}
                    >
                      <span style={{ fontSize: 12, opacity: 0.85 }}>{day.dayShort}</span>
                      <strong style={{ fontSize: 20, lineHeight: 1.1 }}>{day.dayNum}</strong>
                      <div style={{ display: 'flex', gap: 3, minHeight: 8, marginTop: 2 }}>
                        {day.events.slice(0, 4).map((ev) => (
                          <span
                            key={ev.id}
                            style={{
                              width: 7,
                              height: 7,
                              borderRadius: '50%',
                              background: isSelected ? '#fff' : getTypeStyle(getEventTypeSlug(ev)).dot,
                            }}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Events of this Week grouped cleanly by Day */}
              {loadingLive ? (
                <div className="wts-card" style={{ padding: 20, background: '#fff' }}>
                  טוען לוח שבועי חי מאפליקציית WeTrailApp...
                </div>
              ) : visibleDaysInWeek.length === 0 ? (
                <div className="wts-card" style={{ padding: 24, background: '#fff', textAlign: 'center' }}>
                  <div style={{ fontWeight: 800, color: '#100836', fontSize: 17, marginBottom: 6 }}>
                    אין אירועים או אימונים מתוכננים ב{selectedDayKey ? 'יום זה' : 'שבוע זה'}.
                  </div>
                  <div className="wts-card-meta" style={{ marginBottom: 14 }}>
                    אפשר לעבור לשבוע הבא או לצפות בכל האירועים הקרובים.
                  </div>
                  <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
                    <button type="button" className="wts-btn" onClick={() => shiftWeek(1)}>
                      מעבר לשבוע הבא <ChevronLeft size={15} />
                    </button>
                    {listModeEvents.length > 0 ? (
                      <button
                        type="button"
                        className="wts-btn wts-btn--dark-outline"
                        onClick={() => setViewMode('list')}
                      >
                        לכל האירועים העתידיים ({listModeEvents.length})
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
                  {visibleDaysInWeek.map((day) => (
                    <div key={day.key}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          borderBottom: '2px solid #100836',
                          paddingBottom: 6,
                          marginBottom: 14,
                        }}
                      >
                        <strong style={{ fontSize: 19, color: '#100836' }}>
                          יום {day.dayFull}, {day.dayNum} ב{day.monthName}
                        </strong>
                        <span className="wts-chip wts-chip--navy">{day.events.length} אימונים/אירועים</span>
                      </div>
                      <div className="wts-grid-3">
                        {day.events.map(renderEventCard)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            /* ALL UPCOMING LIST (Excludes regular weekly trainings by default unless explicitly filtered!) */
            loadingLive ? (
              <div className="wts-card" style={{ padding: 20, background: '#fff' }}>
                טוען אירועים עתידיים...
              </div>
            ) : listModeEvents.length === 0 ? (
              <div className="wts-card" style={{ padding: 20, background: '#fff' }}>
                אין כרגע אירועים מיוחדים או שישיטרייל עתידיים בקטגוריה שנבחרה.
                {typeFilter === 'all' ? ' (אימונים רגילים שבועיים מוצגים בתצוגה השבועית או בסינון "אימונים רגילים".)' : ''}
              </div>
            ) : (
              <>
                {typeFilter === 'all' ? (
                  <div className="wts-card-meta" style={{ marginBottom: 12 }}>
                    מוצגים כל האירועים העתידיים (שישיטרייל, מסלול אחד בשבוע ואירועים מיוחדים — ללא אימונים רגילים שבועיים).
                  </div>
                ) : null}
                <div className="wts-grid-3">
                  {listModeEvents.map(renderEventCard)}
                </div>
              </>
            )
          )}
        </div>
      </section>
    </div>
  );
};
