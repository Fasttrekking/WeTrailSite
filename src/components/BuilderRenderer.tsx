import React from 'react';
import { Link } from 'react-router-dom';
import type { BuilderElement, BuilderSection } from '../types/builder';
import { AnimatedHeading } from './AnimatedHeading';
import { EventRegistrationForm } from './EventRegistrationForm';
import { HeroVideoLayer, hasSupportedHeroVideo } from './HeroVideoLayer';

function buildCustomGridTemplate(columns: number, widths?: number[]): string | undefined {
  if (columns <= 1 || !widths || widths.length !== columns) return undefined;
  const clean = widths.map((w) => Math.max(10, Number(w) || Math.round(100 / columns)));
  return clean.map((w) => `minmax(0, ${w}fr)`).join(' ');
}

function hexToRgba(color: string, opacity?: number): string {
  const alpha = opacity === undefined ? 1 : Math.min(1, Math.max(0, opacity));
  if (alpha >= 0.999) return color;
  const clean = (color || '').trim();
  const m = clean.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return color;
  let hex = m[1];
  if (hex.length === 3) {
    hex = hex
      .split('')
      .map((c) => c + c)
      .join('');
  }
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function getVideoEmbedUrl(raw: string): string | null {
  if (!raw) return null;
  const yt = raw.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}?rel=0`;
  const vimeo = raw.match(/vimeo\.com\/(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return null;
}

/**
 * Safely renders inline formatting inside Page Builder text blocks:
 * - [מילה](https://... or /about/) -> clickable link
 * - **מילה מודגשת** -> <strong>
 * - __קו תחתון__ -> <u>
 */
function renderFormattedText(raw: string): React.ReactNode {
  const tokenRegex = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|__([^_]+)__/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = tokenRegex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      parts.push(raw.slice(lastIndex, match.index));
    }
    if (match[1] && match[2]) {
      const label = match[1];
      const href = match[2].trim();
      const isInternal = href.startsWith('/');
      const linkStyle: React.CSSProperties = {
        color: '#e27056',
        textDecoration: 'underline',
        fontWeight: 700,
      };
      parts.push(
        isInternal ? (
          <Link key={`lnk-${keyIdx++}`} to={href} style={linkStyle}>
            {label}
          </Link>
        ) : (
          <a
            key={`lnk-${keyIdx++}`}
            href={/^https?:\/\//i.test(href) ? href : `https://${href}`}
            target="_blank"
            rel="noopener noreferrer"
            style={linkStyle}
          >
            {label}
          </a>
        )
      );
    } else if (match[3]) {
      parts.push(<strong key={`b-${keyIdx++}`}>{match[3]}</strong>);
    } else if (match[4]) {
      parts.push(<u key={`u-${keyIdx++}`}>{match[4]}</u>);
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < raw.length) {
    parts.push(raw.slice(lastIndex));
  }
  return parts;
}

const ElementRenderer: React.FC<{ el: BuilderElement }> = ({ el }) => {
  switch (el.type) {
    case 'heading': {
      const headingNode = (
        <AnimatedHeading
          as={el.tag}
          animationOverride={el.animation === 'default' ? undefined : el.animation}
          style={{
            margin: 0,
            textAlign: el.align,
            color: el.color,
            fontFamily: el.fontFamily ? `'${el.fontFamily}', 'Heebo', sans-serif` : undefined,
            fontSize: `clamp(${Math.max(18, Math.round(el.fontSizePx * 0.72))}px, 3.6vw, ${el.fontSizePx}px)`,
            fontWeight: el.fontWeight ?? 900,
            fontStyle: el.italic ? 'italic' : undefined,
            textDecoration: el.underline ? 'underline' : undefined,
            lineHeight: 1.2,
          }}
        >
          {el.text}
        </AnimatedHeading>
      );
      if (el.linkUrl?.trim()) {
        const href = el.linkUrl.trim();
        return href.startsWith('/') ? (
          <Link to={href}>{headingNode}</Link>
        ) : (
          <a
            href={/^https?:\/\//i.test(href) ? href : `https://${href}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {headingNode}
          </a>
        );
      }
      return headingNode;
    }

    case 'text':
      return (
        <div
          style={{
            textAlign: el.align,
            color: el.color,
            fontFamily: el.fontFamily ? `'${el.fontFamily}', 'Heebo', sans-serif` : undefined,
            fontSize: `${el.fontSizePx}px`,
            fontWeight: el.fontWeight ?? 400,
            fontStyle: el.italic ? 'italic' : undefined,
            lineHeight: 1.75,
            whiteSpace: 'pre-wrap',
          }}
        >
          {renderFormattedText(el.content)}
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
      const aspect = el.aspectRatio || 'auto';
      const fit = el.objectFit || (aspect === 'auto' ? 'contain' : 'cover');
      const pos =
        el.objectPosition === 'top'
          ? 'center top'
          : el.objectPosition === 'bottom'
            ? 'center bottom'
            : 'center center';
      const framePad = el.framePaddingPx ?? 0;
      const borderW = el.borderWidthPx ?? 0;

      const imgStyle: React.CSSProperties =
        aspect === 'auto'
          ? {
              width: fit === 'cover' ? '100%' : 'auto',
              maxWidth: '100%',
              height: fit === 'cover' ? `${el.maxHeightPx}px` : 'auto',
              maxHeight: `${el.maxHeightPx}px`,
              objectFit: fit,
              objectPosition: pos,
              borderRadius: `${Math.max(0, el.borderRadiusPx - (framePad > 0 ? 2 : 0))}px`,
              display: 'block',
              margin: el.align === 'center' ? '0 auto' : undefined,
            }
          : {
              width: '100%',
              height: '100%',
              objectFit: fit,
              objectPosition: pos,
              borderRadius: `${Math.max(0, el.borderRadiusPx - (framePad > 0 ? 2 : 0))}px`,
              display: 'block',
            };

      const frameNode = (
        <figure
          style={{
            margin: 0,
            width: `${el.widthPct}%`,
            maxWidth: '100%',
            background: el.frameBg && (framePad > 0 || el.caption) ? el.frameBg : undefined,
            padding: framePad > 0 ? `${framePad}px` : undefined,
            border:
              borderW > 0
                ? `${borderW}px solid ${el.borderColor || '#E27056'}`
                : undefined,
            borderRadius: `${el.borderRadiusPx}px`,
            boxShadow: el.shadow ? '0 10px 28px rgba(16, 8, 54, 0.16)' : undefined,
            overflow: 'hidden',
          }}
        >
          <div
            style={
              aspect !== 'auto'
                ? {
                    width: '100%',
                    aspectRatio: aspect,
                    maxHeight: `${el.maxHeightPx}px`,
                    overflow: 'hidden',
                    background: el.frameBg || '#f5f2fb',
                  }
                : {
                    display: 'flex',
                    justifyContent: justify,
                  }
            }
          >
            <img src={el.url} alt={el.alt || 'WeTrail'} style={imgStyle} />
          </div>
          {el.caption?.trim() ? (
            <figcaption
              style={{
                fontSize: 13.5,
                color: '#4b476a',
                textAlign: el.align,
                padding: framePad > 0 ? '8px 2px 0' : '8px 6px 2px',
                fontWeight: 600,
              }}
            >
              {el.caption}
            </figcaption>
          ) : null}
        </figure>
      );

      return (
        <div style={{ display: 'flex', justifyContent: justify }}>
          {el.linkUrl?.trim() ? (
            el.linkUrl.trim().startsWith('/') ? (
              <Link
                to={el.linkUrl.trim()}
                style={{ width: '100%', display: 'flex', justifyContent: justify }}
              >
                {frameNode}
              </Link>
            ) : (
              <a
                href={
                  /^https?:\/\//i.test(el.linkUrl.trim())
                    ? el.linkUrl.trim()
                    : `https://${el.linkUrl.trim()}`
                }
                target="_blank"
                rel="noopener noreferrer"
                style={{ width: '100%', display: 'flex', justifyContent: justify }}
              >
                {frameNode}
              </a>
            )
          ) : (
            frameNode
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

    case 'spacer': {
      const justify =
        el.align === 'center' ? 'center' : el.align === 'left' ? 'flex-end' : 'flex-start';
      const thickness = el.dividerThicknessPx ?? 2;
      const widthPct = el.dividerWidthPct ?? 100;
      const styleType = el.dividerStyle ?? 'solid';
      return (
        <div
          style={{
            height: `${el.heightPx}px`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: justify,
          }}
        >
          {el.showDivider ? (
            <hr
              style={{
                width: `${widthPct}%`,
                border: 0,
                borderTop: `${thickness}px ${styleType} ${el.dividerColor || '#E27056'}`,
                margin: 0,
              }}
            />
          ) : null}
        </div>
      );
    }

    case 'box': {
      const accentBorderStyle: React.CSSProperties =
        el.accentSide === 'right'
          ? { borderRight: `6px solid ${el.accentColor || '#E27056'}` }
          : el.accentSide === 'top'
            ? { borderTop: `6px solid ${el.accentColor || '#E27056'}` }
            : {};
      return (
        <div
          style={{
            background: hexToRgba(el.bgColor, el.bgOpacity),
            color: el.textColor,
            border:
              el.borderWidthPx > 0
                ? `${el.borderWidthPx}px solid ${el.borderColor || '#E27056'}`
                : undefined,
            ...accentBorderStyle,
            borderRadius: `${el.borderRadiusPx}px`,
            padding: `${el.paddingPx}px`,
            minHeight: el.minHeightPx ? `${el.minHeightPx}px` : undefined,
            boxShadow: el.shadow ? '0 10px 26px rgba(16, 8, 54, 0.14)' : undefined,
            textAlign: el.align,
          }}
        >
          {el.title?.trim() ? (
            <div style={{ fontSize: 20, fontWeight: 900, marginBottom: el.content?.trim() ? 8 : 0 }}>
              {el.title}
            </div>
          ) : null}
          {el.content?.trim() ? (
            <div style={{ fontSize: 15.5, lineHeight: 1.75, whiteSpace: 'pre-wrap' }}>
              {renderFormattedText(el.content)}
            </div>
          ) : null}
        </div>
      );
    }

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

    case 'inner_section': {
      const customTpl = buildCustomGridTemplate(el.columns, el.columnWidthsPct);
      return (
        <div
          className={customTpl ? 'wts-custom-grid' : `wts-grid-cols-${el.columns}`}
          style={{
            ...(customTpl ? ({ '--wts-custom-cols': customTpl } as React.CSSProperties) : {}),
            background: hexToRgba(el.backgroundColor, el.backgroundOpacity),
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
              backgroundColor: hexToRgba(sec.backgroundColor, sec.backgroundOpacity),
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
                (() => {
                  const customTpl = buildCustomGridTemplate(sec.columns, sec.columnWidthsPct);
                  return (
                    <div
                      className={customTpl ? 'wts-custom-grid' : `wts-grid-cols-${sec.columns}`}
                      style={{
                        ...(customTpl
                          ? ({ '--wts-custom-cols': customTpl } as React.CSSProperties)
                          : {}),
                        gap: `${sec.gapPx}px`,
                        alignItems: 'start',
                      }}
                    >
                      {Array.from({ length: sec.columns }, (_, colIdx) => {
                        const colEls = sec.elements.filter((el, elIdx) => {
                          const assigned =
                            el.columnIndex !== undefined
                              ? Math.min(el.columnIndex, sec.columns - 1)
                              : elIdx % sec.columns;
                          return assigned === colIdx;
                        });
                        const colStyle = sec.columnStyles?.[colIdx];
                        const hasColBg = Boolean(colStyle?.bgColor && (colStyle?.bgOpacity ?? 1) > 0);
                        return (
                          <div
                            key={`col-${colIdx}`}
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              gap: `${sec.gapPx}px`,
                              width: '100%',
                              background: hasColBg
                                ? hexToRgba(colStyle!.bgColor!, colStyle?.bgOpacity)
                                : undefined,
                              padding: hasColBg ? `${colStyle?.paddingPx ?? 18}px` : undefined,
                              borderRadius: hasColBg ? '4px' : undefined,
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
                  );
                })()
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
