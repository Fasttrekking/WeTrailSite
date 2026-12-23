import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, Copy, Menu, Pencil, Plus, Search, Sliders, Smartphone, X } from 'lucide-react';
import { useSiteConfig } from '../context/SiteConfigContext';
import { hasSupabaseConfig } from '../services/supabase';
import { DEFAULT_SITE_EVENT_TYPES } from '../types/site';

export const APP_URL = 'https://we-trail-app.vercel.app';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { config, isAdmin } = useSiteConfig();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const canShowEditBar = !hasSupabaseConfig || isAdmin;
  const isStudio = pathname.startsWith('/studio');
  const isHome = pathname === '/' || pathname === '';
  const isSpecialRoute =
    isStudio ||
    isHome ||
    pathname.startsWith('/calendar') ||
    pathname.startsWith('/archive') ||
    pathname.startsWith('/event/') ||
    pathname.startsWith('/articles') ||
    pathname.startsWith('/search');

  const editCurrentHref = isHome
    ? '/studio?tab=design'
    : !isSpecialRoute
      ? `/studio?edit=${encodeURIComponent(pathname)}`
      : '/studio';

  const duplicateCurrentHref = !isSpecialRoute
    ? `/studio?duplicate=${encodeURIComponent(pathname)}`
    : null;

  const editCurrentLabel = isHome
    ? 'עריכת דף הבית'
    : !isSpecialRoute
      ? 'עריכת עמוד זה'
      : 'עיצוב וניהול';

  const archiveSubmenu = [
    ...DEFAULT_SITE_EVENT_TYPES,
    ...(config.customEventTypes || []).filter(
      (ct) => !DEFAULT_SITE_EVENT_TYPES.some((d) => d.slug === ct.slug)
    ),
  ].map((et) => ({
    to: `/archive/${encodeURIComponent(et.slug)}/`,
    label: `ארכיון ${et.label}`,
  }));

  const navLinks: { to: string; label: string; children?: { to: string; label: string }[] }[] = [
    { to: '/', label: 'דף הבית' },
    {
      to: '/about/',
      label: 'אודות',
      children: [
        { to: '/about/', label: 'אודות המועדון' },
        { to: '/coaches/', label: 'צוות המאמנים שלנו' },
      ],
    },
    { to: '/calendar/', label: 'לוח אירועים' },
    {
      to: '/archive/',
      label: 'ארכיון',
      children: archiveSubmenu,
    },
    { to: '/articles/', label: 'מאמרים ומחנות' },
    { to: '/2tzur-kesher/', label: 'צור קשר' },
  ];

  const handleHeaderSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
    setMenuOpen(false);
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className={`wts-header ${scrolled || menuOpen || isStudio ? 'scrolled' : ''}`}>
        <div className="wts-header-inner">
          <Link to="/" style={{ direction: 'ltr', display: 'inline-flex', alignItems: 'center' }}>
            <img
              src="/icons/wetrail-logo.png"
              alt="WeTrail"
              style={{ height: 40, width: 'auto', display: 'block' }}
            />
          </Link>

          <nav className={`wts-nav ${menuOpen ? 'open' : ''}`} aria-label="תפריט ראשי">
            {navLinks.map((n) =>
              n.children ? (
                <div key={n.to} className="wts-nav-dropdown">
                  <Link
                    to={n.to}
                    className={
                      pathname === n.to || n.children.some((c) => pathname === c.to)
                        ? 'active wts-nav-dropdown-trigger'
                        : 'wts-nav-dropdown-trigger'
                    }
                    onClick={() => setMenuOpen(false)}
                  >
                    {n.label} <ChevronDown size={14} />
                  </Link>
                  <div className="wts-nav-submenu">
                    {n.children.map((sub) => (
                      <Link
                        key={sub.to}
                        to={sub.to}
                        className={pathname === sub.to ? 'active' : ''}
                        onClick={() => setMenuOpen(false)}
                      >
                        {sub.label}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : (
                <Link
                  key={n.to}
                  to={n.to}
                  className={pathname === n.to ? 'active' : ''}
                  onClick={() => setMenuOpen(false)}
                >
                  {n.label}
                </Link>
              )
            )}

            {config.search.enabled ? (
              <form className="wts-header-search" onSubmit={handleHeaderSearch}>
                <input
                  type="search"
                  placeholder="חיפוש באתר..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                <button type="submit" aria-label="חיפוש">
                  <Search size={15} />
                </button>
              </form>
            ) : null}

            <Link
              to="/studio"
              className={pathname === '/studio' ? 'active' : ''}
              onClick={() => setMenuOpen(false)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#ffd9cf' }}
            >
              <Sliders size={14} />
              {isAdmin ? 'עיצוב וניהול (אדמין)' : 'ניהול ועיצוב'}
            </Link>

            {menuOpen ? (
              <div style={{ display: 'flex', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
                <Link to="/2joinus/" className="wts-btn" onClick={() => setMenuOpen(false)}>
                  להצטרפות למועדון
                </Link>
                <a
                  href={APP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="wts-btn wts-btn--outline"
                >
                  <Smartphone size={15} /> WeTrailApp
                </a>
              </div>
            ) : null}
          </nav>

          <div className="wts-header-actions">
            <Link to={editCurrentHref} className="wts-btn wts-btn--outline" style={{ borderColor: '#e27056', color: '#ffd9cf' }}>
              <Pencil size={14} /> {editCurrentLabel}
            </Link>
            <Link to="/2joinus/" className="wts-btn">
              להצטרפות למועדון
            </Link>
            <a
              href={APP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="wts-btn wts-btn--outline"
            >
              <Smartphone size={15} /> כניסה לאפליקציה
            </a>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Link
              to={editCurrentHref}
              className="wts-mobile-toggle"
              aria-label={editCurrentLabel}
              style={{ gap: 5, fontSize: 12.5, fontWeight: 700, padding: '7px 10px', color: '#ffd9cf' }}
            >
              <Pencil size={14} /> {isHome ? 'עיצוב' : !isSpecialRoute ? 'ערוך דף' : 'עיצוב'}
            </Link>
            <button
              type="button"
              className="wts-mobile-toggle"
              aria-label="תפריט"
              onClick={() => setMenuOpen((v) => !v)}
            >
              {menuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>

      <main style={{ flex: 1 }}>{children}</main>

      {/* Floating Contextual Admin Edit Bar (like WordPress "Edit with Elementor" on every page!) */}
      {canShowEditBar && !isStudio ? (
        <div
          style={{
            position: 'fixed',
            bottom: 18,
            right: 18,
            zIndex: 150,
            display: 'flex',
            gap: 8,
            flexWrap: 'wrap',
            background: 'rgba(16, 8, 54, 0.96)',
            padding: '8px 10px',
            border: '1.5px solid #e27056',
            boxShadow: '0 10px 28px rgba(0,0,0,0.32)',
          }}
        >
          <Link
            to={editCurrentHref}
            className="wts-btn"
            style={{ padding: '7px 14px', fontSize: 13 }}
          >
            <Pencil size={14} /> {editCurrentLabel}
          </Link>
          {isHome ? (
            <Link
              to="/studio?homeBuilder=1"
              className="wts-btn wts-btn--outline"
              style={{ padding: '7px 12px', fontSize: 13 }}
            >
              <Plus size={14} /> הוספת אזור חדש לדף הבית
            </Link>
          ) : null}
          {duplicateCurrentHref ? (
            <Link
              to={duplicateCurrentHref}
              className="wts-btn wts-btn--outline"
              style={{ padding: '7px 12px', fontSize: 13 }}
            >
              <Copy size={14} /> שכפול עמוד זה
            </Link>
          ) : null}
          <Link
            to="/studio"
            className="wts-btn wts-btn--outline"
            style={{ padding: '7px 10px', fontSize: 12.5 }}
            title="פתיחת סטודיו העיצוב והארכיון"
          >
            <Sliders size={14} /> סטודיו
          </Link>
        </div>
      ) : null}

      <footer className="wts-footer">
        <div className="wts-container">
          <div className="wts-footer-grid">
            <div>
              <div style={{ direction: 'ltr', display: 'inline-block', marginBottom: 14 }}>
                <img
                  src="/icons/wetrail-logo.png"
                  alt="WeTrail"
                  style={{ height: 46, width: 'auto', display: 'block' }}
                />
              </div>
              <h2 style={{ margin: '0 0 8px', fontSize: 28, fontWeight: 900 }}>
                מתלבטים? רוצים לשמוע עלינו עוד? זה הרגע ליצור עימנו קשר
              </h2>
              <p style={{ color: '#d6d2ec', margin: '0 0 20px', fontSize: 16 }}>
                צוות המאמנים שלנו זמין לענות על כל השאלות שלכם — ריצות שטח, הליכה ספורטיבית Fast
                Trekking, שישיטרייל ומחנות אימונים בארץ ובעולם.
              </p>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <Link to="/2tzur-kesher/" className="wts-btn">
                  צרו קשר
                </Link>
                <a
                  href={APP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="wts-btn wts-btn--outline"
                >
                  <Smartphone size={16} /> כניסת מנויים לאפליקציה
                </a>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 14 }}>
              <div style={{ fontWeight: 800, color: '#e27056', fontSize: 15 }}>קישורים מהירים</div>
              <Link to="/about/">אודות המועדון</Link>
              <Link to="/coaches/">צוות המאמנים שלנו</Link>
              <Link to="/calendar/">לוח אירועים עתידיים (שבועי)</Link>
              <Link to="/archive/">ארכיון אירועים לפי סוג</Link>
              <Link to="/archive/shishitrail/">ארכיון שישיטרייל</Link>
              <Link to="/archive/weekly_route/">ארכיון מסלול אחד בשבוע</Link>
              <Link to="/wetrail-2026-27-season-events/">אירועי עונת 2026/27</Link>
              <Link to="/articles/">מאמרים, טיפים ומחנות</Link>
              <Link to="/search">חיפוש מידע באתר</Link>
              <Link to="/studio" style={{ color: '#e27056', fontWeight: 800 }}>
                🎨 ניהול ועיצוב האתר (Studio)
              </Link>
              <Link to="/שאלות-נפוצות-ריצת-שטח-והרים/">שאלות נפוצות · ריצת שטח והרים</Link>
              <Link to="/מדיניות-פרטיות/">מדיניות פרטיות</Link>
              <div style={{ display: 'flex', gap: 14, marginTop: 10, color: '#d6d2ec' }}>
                <a href="https://www.instagram.com/wetrail.club/?hl=en" target="_blank" rel="noreferrer">
                  Instagram
                </a>
                <a href="https://www.facebook.com/wetrail.club/" target="_blank" rel="noreferrer">
                  Facebook
                </a>
                <a
                  href="https://www.youtube.com/channel/UCUGfJIWBewxEI9obGFvSjTQ"
                  target="_blank"
                  rel="noreferrer"
                >
                  YouTube
                </a>
                <a href="https://www.linkedin.com/company/wetrailclub/" target="_blank" rel="noreferrer">
                  LinkedIn
                </a>
              </div>
            </div>
          </div>

          <div
            style={{
              marginTop: 34,
              paddingTop: 18,
              borderTop: '1px solid rgba(255,255,255,0.12)',
              fontSize: 13,
              color: '#b7b2d4',
              display: 'flex',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <span>© {new Date().getFullYear()} WeTrail · Run. Hike. Train</span>
            <span>מסונכרן עם WeTrailApp · ניהול ועיצוב עצמי דרך /studio</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
