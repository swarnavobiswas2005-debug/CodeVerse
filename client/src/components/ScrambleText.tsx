import React, { useEffect, useState } from 'react';

const GLYPHS = '0123456789ABCDEF/_-+#';

interface ScrambleTextProps {
  text: string;
  className?: string;
  triggerOnHover?: boolean;
}

/**
 * Crisp hex/glyph decryption text effect for technical monospace labels.
 */
export const ScrambleText: React.FC<ScrambleTextProps> = ({
  text,
  className = '',
  triggerOnHover = true,
}) => {
  const [display, setDisplay] = useState(text);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplay(text);
      return;
    }

    let frame = 0;
    const total = text.length * 2;
    const id = setInterval(() => {
      frame += 1;
      const resolved = Math.floor(frame / 2);
      const next = text
        .split('')
        .map((ch, idx) => {
          if (ch === ' ') return ' ';
          if (idx < resolved) return text[idx];
          return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        })
        .join('');
      setDisplay(next);
      if (frame >= total) {
        setDisplay(text);
        clearInterval(id);
      }
    }, 32);

    return () => clearInterval(id);
  }, [text, tick]);

  return (
    <span
      className={className}
      onMouseEnter={triggerOnHover ? () => setTick((t) => t + 1) : undefined}
    >
      {display}
    </span>
  );
};
