import React from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { splitMathSegments } from '../lib/mathText.mjs';

interface MathTextProps {
  text?: string | null;
  className?: string;
}

function renderMath(value: string, display: boolean): string | null {
  try {
    return katex.renderToString(value, {
      displayMode: display,
      throwOnError: true,
      strict: 'ignore',
      trust: false,
      output: 'htmlAndMathml',
    });
  } catch {
    return null;
  }
}

/** Shared TeX renderer for question text, options, stimuli, hints, and explanations. */
export const MathText: React.FC<MathTextProps> = ({ text, className }) => {
  if (text === null || text === undefined || text === '') return null;

  const segments = splitMathSegments(String(text));
  const content = segments.map((segment, index) => {
    if (segment.type === 'text') {
      return <React.Fragment key={'text-' + index}>{segment.value}</React.Fragment>;
    }

    const html = renderMath(segment.value, segment.display);
    if (!html) {
      return (
        <span
          key={'math-error-' + index}
          className="text-amber-700"
          title="Rumus tidak dapat ditampilkan"
        >
          Rumus tidak dapat ditampilkan.
        </span>
      );
    }

    return (
      <span
        key={'math-' + index}
        className={segment.display ? 'my-2 block max-w-full overflow-x-auto text-center' : 'inline-block max-w-full align-middle'}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  });

  return <span className={className}>{content}</span>;
};
