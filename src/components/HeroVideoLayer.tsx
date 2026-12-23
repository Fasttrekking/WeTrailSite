import React from 'react';
import { useLocation } from 'react-router-dom';
import { useSiteConfig } from '../context/SiteConfigContext';

export function extractYoutubeId(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  const m = rawUrl.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/
  );
  return m ? m[1] : null;
}

export function normalizeHeroRoute(raw: string): string {
  let p = raw || '/';
  try {
    p = decodeURIComponent(p);
  } catch {
    // keep raw
  }
  p = p.replace(/\/+$/, '');
  return (p || '/').toLowerCase();
}

export const HeroVideoLayer: React.FC<{
  videoUrl?: string;
  overlayOpacity?: number;
}> = ({ videoUrl, overlayOpacity = 0.48 }) => {
  const ytId = extractYoutubeId(videoUrl);
  if (!ytId) return null;

  return (
    <>
      <div className="wts-hero-video-wrap" aria-hidden="true">
        <iframe
          className="wts-hero-video-iframe"
          src={`https://www.youtube.com/embed/${ytId}?autoplay=1&mute=1&loop=1&playlist=${ytId}&controls=0&showinfo=0&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3`}
          title="WeTrail Background Video"
          allow="autoplay; encrypted-media"
        />
      </div>
      <div
        className="wts-hero-overlay"
        style={{
          background: `linear-gradient(180deg, rgba(16,8,54,${overlayOpacity}) 0%, rgba(16,8,54,${Math.min(
            0.88,
            overlayOpacity + 0.16
          )}) 100%)`,
        }}
      />
    </>
  );
};

/**
 * Reusable inner-page Hero banner that automatically displays a full-bleed
 * YouTube background video if configured for this route (or globally for inner pages).
 */
export const PageHeroBanner: React.FC<{
  routePath?: string;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ routePath, children, style }) => {
  const { pathname } = useLocation();
  const { config } = useSiteConfig();

  const normCurrent = normalizeHeroRoute(routePath || pathname);
  const pageVideos = config.hero.pageVideos || {};
  const matchedEntry = Object.entries(pageVideos).find(
    ([route]) => normalizeHeroRoute(route) === normCurrent
  );
  const activeVideoUrl = (matchedEntry?.[1] || config.hero.defaultInnerVideoUrl || '').trim();
  const hasVideo = Boolean(extractYoutubeId(activeVideoUrl));

  return (
    <section
      className="wts-page-hero"
      style={{
        ...(hasVideo ? { minHeight: 320, display: 'flex', alignItems: 'center' } : {}),
        ...style,
      }}
    >
      {hasVideo ? (
        <HeroVideoLayer videoUrl={activeVideoUrl} overlayOpacity={config.hero.overlayOpacity} />
      ) : null}
      <div className="wts-container" style={{ position: 'relative', zIndex: 2, width: '100%' }}>
        {children}
      </div>
    </section>
  );
};
