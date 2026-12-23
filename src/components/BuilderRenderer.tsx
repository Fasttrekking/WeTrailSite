import React from 'react';
import { Link } from 'react-router-dom';
import type { BuilderElement, BuilderSection } from '../types/builder';
import { AnimatedHeading } from './AnimatedHeading';
import { EventRegistrationForm } from './EventRegistrationForm';
import { HeroVideoLayer, hasSupportedHeroVideo } from './HeroVideoLayer';

function getVideoEmbedUrl(raw: string): string | null {
  if (!raw) return null;
  const yt = raw.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}?rel=0`;
  const vimeo = raw.match(/vimeo\.com\/(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return null;
}

const ElementRenderer: React.FC<{ el: BuilderElement }> = ({ el }) => {
  switch (el.type) {
    case 'heading':
      return (
        <AnimatedHeading
          as={el.tag}
          animationOverride={el.animation === 'default' ? undefined : el.animation}
          style={{
            margin: 0,
            textAlign: el.align,
            color: el.color,
            fontSize: `clamp(${Math.max(18, Math.round(el.fontSizePx * 0.72))}px, 3.6vw, ${el.fontSizePx}px)`,
            fontWeight: 900,
            lineHeight: 1.2,
          }}
        >
          {el.text}
        </AnimatedHeading>
      );

    case 'text':
      return (
        <div
          style={{
            textAlign: el.align,
            color: el.color,
            fontSize: `${el.fontSizePx}px`,
            lineHeight: 1.75,
            whiteSpace: 'pre-wrap',
          }}
        >
          {el.content}
        </div>
      );

    case 'image': {
      if (!el.url) {
        return (
          <div
            style={{
              padding: 28,
              border: '1.5px dashed rgba(16,8,54,0.25)',
              textAlign: 'center',
              color: '#4b476a',
              fontSize: 13,
            }}
          >
            תמונה (העלי תמונה או הדביקי קישור בעורך)
          </div>
        );
      }
      const justify =
        el.align === 'center' ? 'center' : el.align === 'left' ? 'flex-end' : 'flex-start';
      const imgNode = (
        <img
          src={el.url}
          alt={el.alt || 'WeTrail'}
          style={{
            width: `${el.widthPct}%`,
            maxHeight: `${el.maxHeightPx}px`,
            objectFit: 'cover',
            borderRadius: `${el.borderRadiusPx}px`,
            display: 'block',
          }}
        />
      );
      return (
        <div style={{ display: 'flex', justifyContent: justify }}>
          {el.linkUrl ? (
            <a href={el.linkUrl} target="_blank" rel="noopener noreferrer" style={{ width: '100%', display: 'flex', justifyContent: justify }}>
              {imgNode}
            </a>
          ) : (
            imgNode
          )}
        </div>
      );
    }

    case 'video': {
      const embed = getVideoEmbedUrl(el.url);
      const padBottom =
        el.aspectRatio === '4:3' ? '75%' : el.aspectRatio === '9:16' ? '177.78%' : '56.25%';
      return (
        <div
          style={{
            position: 'relative',
            width: '100%',
            paddingBottom: padBottom,
            borderRadius: `${el.borderRadiusPx}px`,
            overflow: 'hidden',
            background: '#100836',
          }}
        >
          {embed ? (
            <iframe
              src={embed}
              title="WeTrail Video"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
            />
          ) : (
            <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: '#fff', fontSize: 13 }}>
              הדביקי קישור YouTube או Vimeo תקין
            </div>
          )}
        </div>
      );
    }

    case 'form':
      return (
        <div id="registration-form">
          <EventRegistrationForm
            eventName={el.eventName || 'אירוע WeTrail'}
            heading={el.heading}
            buttonText={el.buttonText}
            showNationalId={el.showNationalId}
            showCity={el.showCity}
            showShirtSize={el.showShirtSize}
            showNotes={el.showNotes}
            customFields={el.customFields || []}
          />
        </div>
      );

    case 'spacer':
      return (
        <div
          style={{
            height: `${el.heightPx}px`,
            display: 'flex',
            alignItems: 'center',
          }}
        >
          {el.showDivider ? (
            <hr
              style={{
                width: '100%',
                border: 0,
                borderTop: `1.5px solid ${el.dividerColor || '#d9d4e8'}`,
                margin: 0,
              }}
            />
          ) : null}
        </div>
      );

    case 'button': {
      const justify =
        el.align === 'center' ? 'center' : el.align === 'left' ? 'flex-end' : 'flex-start';
      const btnStyle: React.CSSProperties = {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: el.bgColor,
        color: el.textColor,
        borderRadius: `${el.radiusPx}px`,
        padding: '12px 24px',
        fontWeight: 800,
        fontSize: 15,
      };
      const isInternal = el.url.startsWith('/');
      return (
        <div style={{ display: 'flex', justifyContent: justify }}>
          {isInternal ? (
            <Link to={el.url} style={btnStyle}>
              {el.label}
            </Link>
          ) : (
            <a
              href={el.url || '#'}
              target={el.openInNewTab ? '_blank' : undefined}
              rel={el.openInNewTab ? 'noopener noreferrer' : undefined}
              style={btnStyle}
            >
              {el.label}
            </a>
          )}
        </div>
      );
    }

    case 'inner_section':
      return (
        <div
          className={`wts-grid-cols-${el.columns}`}
          style={{
            background: el.backgroundColor,
            border: el.borderColor ? `1.5px solid ${el.borderColor}` : undefined,
            borderRadius: `${el.borderRadiusPx}px`,
            padding: `${el.paddingPx}px`,
            gap: `${el.gapPx}px`,
            alignItems: 'start',
          }}
        >
          {el.children.map((child) => (
            <div key={child.id}>
              <ElementRenderer el={child} />
            </div>
          ))}
        </div>
      );
  }
};

export const BuilderRenderer: React.FC<{
  sections: BuilderSection[];
  isStandalonePage?: boolean;
}> = ({ sections, isStandalonePage = false }) => {
  if (!sections || sections.length === 0) return null;

  return (
    <>
      {sections.map((sec, idx) => {
        const hasBgVideo = hasSupportedHeroVideo(sec.backgroundVideoUrl);
        const topPad =
          isStandalonePage && idx === 0
            ? Math.max(sec.paddingTopPx, 108)
            : sec.paddingTopPx;
        return (
          <section
            key={sec.id}
            style={{
              position: 'relative',
              overflow: hasBgVideo ? 'hidden' : undefined,
              minHeight: hasBgVideo ? 280 : undefined,
              backgroundColor: sec.backgroundColor,
              backgroundImage:
                !hasBgVideo && sec.backgroundImage ? `url(${sec.backgroundImage})` : undefined,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              color: sec.textColor,
              paddingTop: `${topPad}px`,
              paddingBottom: `${sec.paddingBottomPx}px`,
              borderRadius: `${sec.borderRadiusPx}px`,
            }}
          >
            {hasBgVideo ? (
              <HeroVideoLayer
                videoUrl={sec.backgroundVideoUrl}
                overlayOpacity={sec.backgroundVideoOverlay ?? 0.48}
              />
            ) : null}
            <div
              className={sec.maxWidth === 'boxed' ? 'wts-container' : undefined}
              style={{
                position: 'relative',
                zIndex: 2,
                ...(sec.maxWidth === 'full' ? { padding: '0 20px' } : {}),
              }}
            >
              {sec.columns > 1 ? (
                <div
                  className={`wts-grid-cols-${sec.columns}`}
                  style={{ gap: `${sec.gapPx}px`, alignItems: 'start' }}
                >
                  {Array.from({ length: sec.columns }, (_, colIdx) => {
                    const colEls = sec.elements.filter((el, elIdx) => {
                      const assigned =
                        el.columnIndex !== undefined
                          ? Math.min(el.columnIndex, sec.columns - 1)
                          : elIdx % sec.columns;
                      return assigned === colIdx;
                    });
                    return (
                      <div
                        key={`col-${colIdx}`}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: `${sec.gapPx}px`,
                          width: '100%',
                        }}
                      >
                        {colEls.map((el) => (
                          <div key={el.id} style={{ width: '100%' }}>
                            <ElementRenderer el={el} />
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: `${sec.gapPx}px`,
                  }}
                >
                  {sec.elements.map((el) => (
                    <div key={el.id} style={{ width: '100%' }}>
                      <ElementRenderer el={el} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        );
      })}
    </>
  );
};
