import React, { useEffect, useMemo, useState } from 'react';
import { ImageOff, ExternalLink } from 'lucide-react';

interface QuestionImageProps {
  src: string;
  alt: string;
  className?: string;
}

type ImageCandidate = {
  src: string;
  referrerPolicy: 'strict-origin-when-cross-origin' | 'no-referrer';
};

/**
 * Render question images from official/external sources defensively.
 * Retries once without a Referer header for hosts that reject hotlinked images,
 * then exposes the original source link instead of leaving an unexplained blank.
 */
export const QuestionImage: React.FC<QuestionImageProps> = ({ src, alt, className = '' }) => {
  const candidates = useMemo((): ImageCandidate[] => {
    const clean = String(src || '').trim();
    if (!clean) return [];

    const urls = [clean];
    if (/blogger\\.googleusercontent\\.com/i.test(clean)) {
      if (/\\/s1600\\//i.test(clean)) urls.push(clean.replace(/\\/s1600\\//i, '/s0/'));
      if (/\\/s0\\//i.test(clean)) urls.push(clean.replace(/\\/s0\\//i, '/s1600/'));
      if (/\\/s\\d+\\//i.test(clean)) urls.push(clean.replace(/\\/s\\d+\\//i, '/s800/'));
    }

    const uniqueUrls = [...new Set(urls)];
    const normalCandidates = uniqueUrls.map((url) => ({
      src: url,
      referrerPolicy: 'strict-origin-when-cross-origin' as const,
    }));
    const noReferrerCandidates = /^https?:\\/\\//i.test(clean)
      ? [{ src: clean, referrerPolicy: 'no-referrer' as const }]
      : [];
    return [...normalCandidates, ...noReferrerCandidates];
  }, [src]);

  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setAttempt(0);
    setFailed(false);
  }, [src]);

  if (!candidates.length || failed) {
    const sourceUrl = /^https?:\\/\\//i.test(String(src || '').trim()) ? String(src).trim() : null;
    return (
      <div
        role="group"
        aria-label={alt + ' — gambar tidak dapat dimuat'}
        className={`inline-flex min-h-20 min-w-28 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-amber-300 bg-amber-50 px-3 py-4 text-center text-xs font-semibold text-amber-800 ${className}`}
      >
        <span className="inline-flex items-center gap-2">
          <ImageOff className="h-4 w-4 shrink-0" />
          <span>Gambar gagal dimuat</span>
        </span>
        {sourceUrl && (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-white px-2.5 py-1.5 font-semibold text-amber-900 underline underline-offset-2"
          >
            Buka sumber gambar <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
    );
  }

  const candidate = candidates[Math.min(attempt, candidates.length - 1)];

  return (
    <img
      src={candidate.src}
      alt={alt}
      className={className}
      loading="lazy"
      decoding="async"
      referrerPolicy={candidate.referrerPolicy}
      onError={() => {
        if (attempt + 1 < candidates.length) setAttempt((value) => value + 1);
        else setFailed(true);
      }}
    />
  );
};
