export type MathTextSegment =
  | { type: 'text'; value: string }
  | { type: 'math'; value: string; display: boolean };

export function normalizeLatex(value: string): string;
export function splitMathSegments(source: string): MathTextSegment[];
