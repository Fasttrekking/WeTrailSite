import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useSiteConfig } from '../context/SiteConfigContext';

export function extractYoutubeId(rawUrl?: string): string | null {
  if (!rawUrl) return null;
  const m = rawUrl.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/
  );
  return m ? m[1] : null;
}

export function isDirectVideoUrl(rawUrl?: string): boolean {
  if (!rawUrl) return false;
  return /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(rawUrl.trim());
}

export function hasSupportedHeroVideo(rawUrl?: string): boolean {
  return Boolean(extractYoutubeId(rawUrl) || isDirectVideoUrl(rawUrl));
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
  fallbackImage?: string;
}> = ({ videoUrl, overlayOpacity = 0.48, fallbackImage }) => {
  const ytId = extractYoutubeId(videoUrl);
  const isMp4 = !ytId && isDirectVideoUrl(videoUrl);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [ytPlaying, setYtPlaying] = useState(false);

  // Reset playing state whenever video ID changes
  useEffect(() => {
    setYtPlaying(false);
  }, [ytId]);

  // Trigger muted autoplay on iOS/Android for native MP4/WebM videos
  useEffect(() => {
    if (!isMp4 || !videoRef.current) return;
    const v = videoRef.current;
    v.muted = true;
    v.play().catch(() => undefined);
    const kick = () => {
      v.muted = true;
      v.play().catch(() => undefined);
    };
    window.addEventListener('touchstart', kick, { once: true, passive: true });
    return () => window.removeEventListener('touchstart', kick);
  }, [isMp4, videoUrl]);

  // YouTube IFrame postMessage bridge: guarantees mute + playVideo on iOS/Android & fades in only when playing
  useEffect(() => {
    if (!ytId) return;

    const sendCommand = (func: string) => {
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      try {
        win.postMessage(JSON.stringify({ event: 'listening' }), '*');
        win.postMessage(JSON.stringify({ event: 'command', func, args: '' }), '*');
      } catch {
        // ignore cross-origin restrictions
      }
    };

    const onMessage = (ev: MessageEvent) => {
      if (typeof ev.data !== 'string' || !ev.origin.includes('youtube')) return;
      try {
        const payload = JSON.parse(ev.data);
        if (payload?.event === 'onReady') {
          sendCommand('mute');
          sendCommand('playVideo');
        }
        const state = payload?.info?.playerState;
        if (state === 1) {
          setYtPlaying(true);
        }
      } catch {
        // non-JSON message
      }
    };

    const kickMobilePlayback = () => {
      sendCommand('mute');
      sendCommand('playVideo');
    };

    window.addEventListener('message', onMessage);
    window.addEventListener('touchstart', kickMobilePlayback, { passive: true });
    window.addEventListener('click', kickMobilePlayback, { passive: true });

    const t1 = window.setTimeout(kickMobilePlayback, 600);
    const t2 = window.setTimeout(kickMobilePlayback, 1800);

    return () => {
      window.removeEventListener('message', onMessage);
      window.removeEventListener('touchstart', kickMobilePlayback);
      window.removeEventListener('click', kickMobilePlayback);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [ytId]);

  const origin =
    typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '';

  const posterUrl = ytId
    ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`
    : fallbackImage || '';

  if (!ytId && !isMp4 && !fallbackImage) return null;

  return (
    <>
      <div className="wts-hero-video-wrap" aria-hidden="true">
        {/* Crisp full-bleed poster underneath so mobile NEVER shows a blank/black hero */}
        {posterUrl ? (
          <img
            src={posterUrl}
            alt=""
            className="wts-hero-bg"
            style={{ transform: 'scale(1.04)' }}
          />
        ) : null}

        {isMp4 && videoUrl ? (
          <video
            ref={videoRef}
            className="wts-hero-bg"
            src={videoUrl.trim()}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
          />
        ) : null}

        {ytId ? (
          <iframe
            ref={iframeRef}
            className="wts-hero-video-iframe"
            style={{
              opacity: ytPlaying ? 1 : 0.01,
              transition: 'opacity 0.55s ease',
            }}
            src={`https://www.youtube.com/embed/${ytId}?autoplay=1&mute=1&loop=1&playlist=${ytId}&controls=0&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&disablekb=1&fs=0&enablejsapi=1${
              origin ? `&origin=${encodeURIComponent(origin)}` : ''
            }`}
            title="WeTrail Background Video"
            allow="autoplay; encrypted-media; accelerometer; gyroscope; picture-in-picture"
            onLoad={() => {
              const win = iframeRef.current?.contentWindow;
              if (!win) return;
              try {
                win.postMessage(JSON.stringify({ event: 'listening' }), '*');
                win.postMessage(JSON.stringify({ event: 'command', func: 'mute', args: '' }), '*');
                win.postMessage(JSON.stringify({ event: 'command', func: 'playVideo', args: '' }), '*');
              } catch {
                // ignore
              }
            }}
          />
        ) : null}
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
 * YouTube / MP4 background video if configured for this route (or globally for inner pages).
 */
export const PageHeroBanner: React.FC<{
  routePath?: string;
  videoUrlOverride?: string;
  overlayOpacityOverride?: number;
  backgroundColor?: string;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({
  routePath,
  videoUrlOverride,
  overlayOpacityOverride,
  backgroundColor,
  children,
  style,
}) => {
  const { pathname } = useLocation();
  const { config } = useSiteConfig();

  const normCurrent = normalizeHeroRoute(routePath || pathname);
  const pageVideos = config.hero.pageVideos || {};
  const matchedEntry = Object.entries(pageVideos).find(
    ([route]) => normalizeHeroRoute(route) === normCurrent
  );
  const activeVideoUrl = (
    videoUrlOverride ||
    matchedEntry?.[1] ||
    config.hero.defaultInnerVideoUrl ||
    ''
  ).trim();
  const hasVideo = hasSupportedHeroVideo(activeVideoUrl);
  const overlayOp = overlayOpacityOverride ?? config.hero.overlayOpacity;

  return (
    <section
      className="wts-page-hero"
      style={{
        ...(backgroundColor ? { background: backgroundColor } : {}),
        ...(hasVideo ? { minHeight: 340, display: 'flex', alignItems: 'center' } : {}),
        ...style,
      }}
    >
      {hasVideo ? (
        <HeroVideoLayer videoUrl={activeVideoUrl} overlayOpacity={overlayOp} />
      ) : null}
      <div className="wts-container" style={{ position: 'relative', zIndex: 2, width: '100%' }}>
        {children}
      </div>
    </section>
  );
};
