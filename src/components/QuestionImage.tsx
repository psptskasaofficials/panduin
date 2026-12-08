import React, { useEffect, useMemo, useState } from 'react';
import { ImageOff } from 'lucide-react';

interface QuestionImageProps {
  src: string;
  alt: string;
  className?: string;
}

/**
 * Render external question images defensively. Blogger CDN variants are tried
 * before showing an explicit unavailable state, so a failed image never leaves
 * an unexplained blank space in the question.
 */
export const QuestionImage: React.FC<QuestionImageProps> = ({ src, alt, className = '' }) => {
  const candidates = useMemo(() => {
    const clean = String(src || '').trim();
    if (!clean) return [];
    const values = [clean];
    if (/blogger\.googleusercontent\.com/i.test(clean)) {
      if (/\/s1600\//i.test(clean)) values.push(clean.replace(/\/s1600\//i, '/s0/'));
      if (/\/s0\//i.test(clean)) values.push(clean.replace(/\/s0\//i, '/s1600/'));
      if (/\/s\d+\//i.test(clean)) values.push(clean.replace(/\/s\d+\//i, '/s800/'));
    }
    return [...new Set(values)];
  }, [src]);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setAttempt(0);
    setFailed(false);
  }, [src]);

  if (!candidates.length || failed) {
    return (
      <div
        role="img"
        aria-label={alt + ' — gambar tidak tersedia'}
        className={`inline-flex min-h-20 min-w-28 items-center justify-center gap-2 rounded-lg border border-dashed border-amber-300 bg-amber-50 px-3 py-4 text-center text-xs font-semibold text-amber-800 ${className}`}
      >
        <ImageOff className="h-4 w-4 shrink-0" />
        <span>Gambar tidak tersedia</span>
      </div>
    );
  }

  return (
    <img
      src={candidates[attempt]}
      alt={alt}
      className={className}
      loading="lazy"
      decoding="async"
      referrerPolicy="strict-origin-when-cross-origin"
      onError={() => {
        if (attempt + 1 < candidates.length) setAttempt((value) => value + 1);
        else setFailed(true);
      }}
    />
  );
};
