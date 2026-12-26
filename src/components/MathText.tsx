import React from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface MathTextProps {
  text?: string | null;
  className?: string;
}

type MathSegment =
  | { type: 'text'; value: string }
  | { type: 'math'; value: string; display: boolean };

const normalizeLatex = (value: string) =>
  value
    // Some imported banks contain an extra JSON-escape layer around TeX commands.
    .replace(/\\\\([A-Za-z]+)/g, '\\$1')
    .replace(/\u00a0/g, ' ');

function splitMathSegments(source: string): MathSegment[] {
  const input = String(source ?? '');
  const segments: MathSegment[] = [];
  const delimiter = /\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)|\$\$([\s\S]*?)\$\$|\$([^$\n]+)\$/g;
  let cursor = 0;
  let match: RegExpExecArray | null;

  while ((match = delimiter.exec(input)) !== null) {
    if (match.index > cursor) {
      segments.push({ type: 'text', value: input.slice(cursor, match.index) });
    }
    const display = match[1] !== undefined || match[3] !== undefined;
    const value = match[1] ?? match[2] ?? match[3] ?? match[4] ?? '';
    segments.push({ type: 'math', value: normalizeLatex(value), display });
    cursor = match.index + match[0].length;
  }

  if (cursor < input.length) segments.push({ type: 'text', value: input.slice(cursor) });

  // Older banks sometimes omit delimiters around a complete TeX expression.
  if (
    segments.length === 1 &&
    segments[0].type === 'text' &&
    /\\(?:frac|dfrac|tfrac|sqrt|sum|prod|int|begin|end|left|right|times|cdot|div|pi|theta|alpha|beta|leq|geq|neq|infty)\b|[A-Za-z0-9]\s*[\^_]\s*[{A-Za-z0-9]/.test(input)
  ) {
    return [{ type: 'math', value: normalizeLatex(input), display: false }];
  }

  // Recover an unfinished trailing span only when it clearly contains TeX;
  // "$24" alone remains ordinary currency/text.
  const last = segments[segments.length - 1];
  if (last?.type === 'text') {
    const open = last.value.lastIndexOf('$');
    if (open >= 0 && /\\[A-Za-z]+|[\^_]/.test(last.value.slice(open + 1))) {
      const plain = last.value.slice(0, open);
      const expression = last.value.slice(open + 1).replace(/\\{2,}\s*$/, '');
      segments[segments.length - 1] = {
        type: 'math',
        value: normalizeLatex(expression),
        display: false,
      };
      if (plain) segments.splice(segments.length - 1, 0, { type: 'text', value: plain });
    }
  }

  return segments;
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
