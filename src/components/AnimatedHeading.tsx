import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useSiteConfig } from '../context/SiteConfigContext';
import type { HeadingAnimationType } from '../types/site';

interface Props {
  as?: 'h1' | 'h2' | 'h3';
  animationOverride?: HeadingAnimationType;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

export const AnimatedHeading: React.FC<Props> = ({
  as = 'h2',
  animationOverride,
  className = '',
  style,
  children,
}) => {
  const { pathname } = useLocation();
  const { getHeadingAnimationForRoute } = useSiteConfig();
  const anim = animationOverride || getHeadingAnimationForRoute(pathname);
  const ref = useRef<HTMLHeadingElement | null>(null);
  const [visible, setVisible] = useState(anim === 'none');

  useEffect(() => {
    if (anim === 'none') {
      setVisible(true);
      return;
    }
    setVisible(false);
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [anim, pathname]);

  const animClass = anim === 'none' ? '' : `wts-anim wts-anim--${anim} ${visible ? 'is-visible' : ''}`;
  const Tag = as;
  return (
    <Tag ref={ref} className={`${animClass} ${className}`.trim()} style={style}>
      {children}
    </Tag>
  );
};
