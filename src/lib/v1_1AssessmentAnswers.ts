export type V11QuestionType = 'pg_tunggal' | 'pgk_mcma' | 'pgk_kategori';

export function decodeV11Answer(encoded: string | undefined): unknown {
  if (encoded === undefined) return null;
  try {
    return JSON.parse(encoded);
  } catch {
    return null;
  }
}

/**
 * Convert the student's UI selection into the exact index-based shape used by
 * question_bank.correct_answer. Invalid or incomplete answers become null so
 * they are not counted as incorrect evidence.
 */
export function serializeV11Answer(
  questionType: string | undefined,
  answer: unknown,
  optionCount: number,
): number | number[] | boolean[] | null {
  if (!Number.isInteger(optionCount) || optionCount < 1 || optionCount > 12) return null;

  if (questionType === 'pg_tunggal') {
    return Number.isInteger(answer) && Number(answer) >= 0 && Number(answer) < optionCount
      ? Number(answer)
      : null;
  }

  if (questionType === 'pgk_mcma') {
    if (!Array.isArray(answer) || answer.length === 0) return null;
    const values = answer.map(Number);
    if (values.some((value) => !Number.isInteger(value) || value < 0 || value >= optionCount)) return null;
    return [...new Set(values)].sort((a, b) => a - b);
  }

  if (questionType === 'pgk_kategori') {
    if (!answer || typeof answer !== 'object' || Array.isArray(answer)) return null;
    const value = answer as Record<string, unknown>;
    const keys = Array.from({ length: optionCount }, (_, index) => String(index));
    if (keys.some((key) => typeof value[key] !== 'boolean')) return null;
    return keys.map((key) => value[key] as boolean);
  }

  return null;
}
