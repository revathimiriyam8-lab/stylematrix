import React, { useEffect, useRef, useState } from 'react';

export const RevealBlock: React.FC<{
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
}> = ({ children, className = '', delayMs = 0 }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: `${delayMs}ms`,
        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className={`reveal-block transition-[opacity,transform] duration-700 ${
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
      } ${className}`}
    >
      {children}
    </div>
  );
};

export const TaglineReveal: React.FC<{
  lines: string[];
  className?: string;
}> = ({ lines, className = '' }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const allWords = lines.flatMap((line, lineIdx) =>
    line.split(' ').map((word, wordIdx) => ({ word, lineIdx, wordIdx })),
  );
  const totalWords = allWords.length;
  const [activeCount, setActiveCount] = useState(0);

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setActiveCount(totalWords);
      return;
    }

    let rafId = 0;
    const update = () => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const start = vh * 0.88;
      const end = vh * 0.34;
      const rawProgress = (start - rect.top) / Math.max(1, start - end);
      const progress = Math.max(0, Math.min(1, rawProgress));
      setActiveCount(Math.round(progress * totalWords));
    };

    const onScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [totalWords]);

  let runningIndex = 0;

  return (
    <div ref={containerRef} className={className}>
      <h2 className="heading-2 max-w-[680px] text-[#302923]">
        {lines.map((line, lIdx) => (
          <span key={lIdx} className="block">
            {line.split(' ').map((word, wIdx) => {
              const current = runningIndex++;
              const isActive = current < activeCount;
              return (
                <span
                  key={`${lIdx}-${wIdx}`}
                  style={{ transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)' }}
                  className={`tagline-word inline-block mr-[0.26em] transition-opacity duration-500 ${
                    isActive ? 'opacity-100' : 'opacity-30'
                  }`}
                >
                  {word}
                </span>
              );
            })}
          </span>
        ))}
      </h2>
    </div>
  );
};
