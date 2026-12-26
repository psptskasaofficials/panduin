export type MathTextSegment =
  | { type: 'text'; value: string }
  | { type: 'math'; value: string; display: boolean };

export const normalizeLatex = (value: string): string =>
  value
    // Some imported banks contain an extra JSON-escape layer around TeX commands.
    .replace(/\\\\([A-Za-z]+)/g, '\\$1')
    .replace(/\u00a0/g, ' ');

export function splitMathSegments(source: string): MathTextSegment[] {
  const input = String(source ?? '');
  const segments: MathTextSegment[] = [];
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

  // Recover a trailing, unclosed math span only when the suffix clearly contains TeX.
  // This also handles old rows ending in a JSON-escaped line break such as "$24\\\\".
  if (segments.length === 1 && segments[0].type === 'text') {
    const tail = segments[0].value;
    const open = tail.lastIndexOf('$');
    if (open >= 0 && /\\[A-Za-z]+|\\{2,}|[\^_]/.test(tail.slice(open + 1))) {
      const plain = tail.slice(0, open);
      const expression = tail.slice(open + 1).replace(/\\{2,}\s*$/, '');
      return [
        ...(plain ? [{ type: 'text', value: plain } as MathTextSegment] : []),
        { type: 'math', value: normalizeLatex(expression), display: false },
      ];
    }
  }

  // Legacy banks may contain a TeX command without explicit math delimiters.
  if (segments.length === 1 && segments[0].type === 'text') {
    const commandStart = input.search(/\\(?:frac|dfrac|tfrac|sqrt|sum|prod|int|begin|end|left|right|times|cdot|div|pi|theta|alpha|beta|leq|geq|neq|infty)\b/);
    if (commandStart >= 0) {
      const plain = input.slice(0, commandStart);
      const expression = input.slice(commandStart);
      return [
        ...(plain ? [{ type: 'text', value: plain } as MathTextSegment] : []),
        { type: 'math', value: normalizeLatex(expression), display: false },
      ];
    }

    if (/[A-Za-z0-9]\s*[\^_]\s*[{A-Za-z0-9]/.test(input) && !/\s{2,}/.test(input)) {
      return [{ type: 'math', value: normalizeLatex(input), display: false }];
    }
  }

  return segments;
}
