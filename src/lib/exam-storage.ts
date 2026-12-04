export interface ExamSessionIdentity {
  nisn: string;
  tokenCode: string;
  mapel: string;
}

export interface StoredExamSession extends ExamSessionIdentity {
  questionIds: string[];
  answers: Record<string, unknown>;
  raguMap: Record<string, boolean>;
  currentIndex: number;
  updatedAt: string;
}

const STORAGE_PREFIX = 'panduin:official-exam:v1:';

function getStorageKey(identity: ExamSessionIdentity): string {
  const identityKey = [identity.nisn.trim(), identity.tokenCode.trim(), identity.mapel]
    .map((part) => encodeURIComponent(part))
    .join(':');
  return `${STORAGE_PREFIX}${identityKey}`;
}

function getLocalStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function saveExamSession(session: StoredExamSession): boolean {
  const storage = getLocalStorage();
  if (!storage) return false;

  try {
    storage.setItem(getStorageKey(session), JSON.stringify({
      version: 1,
      ...session,
    }));
    return true;
  } catch {
    // Browser storage can be disabled or full; the exam must remain usable.
    return false;
  }
}

export function loadExamSession(
  identity: ExamSessionIdentity & { questionIds: string[] },
): StoredExamSession | null {
  const storage = getLocalStorage();
  if (!storage) return null;

  try {
    const raw = storage.getItem(getStorageKey(identity));
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (
      parsed?.version !== 1 ||
      parsed.nisn !== identity.nisn ||
      parsed.tokenCode !== identity.tokenCode ||
      parsed.mapel !== identity.mapel ||
      !Array.isArray(parsed.questionIds) ||
      parsed.questionIds.length !== identity.questionIds.length ||
      parsed.questionIds.some((id: unknown, index: number) => id !== identity.questionIds[index]) ||
      !parsed.answers ||
      typeof parsed.answers !== 'object' ||
      !parsed.raguMap ||
      typeof parsed.raguMap !== 'object' ||
      !Number.isInteger(parsed.currentIndex)
    ) {
      storage.removeItem(getStorageKey(identity));
      return null;
    }

    return {
      nisn: parsed.nisn,
      tokenCode: parsed.tokenCode,
      mapel: parsed.mapel,
      questionIds: parsed.questionIds,
      answers: parsed.answers,
      raguMap: parsed.raguMap,
      currentIndex: Math.min(Math.max(parsed.currentIndex, 0), identity.questionIds.length - 1),
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date(0).toISOString(),
    };
  } catch {
    return null;
  }
}

export function removeExamSession(identity: ExamSessionIdentity): void {
  const storage = getLocalStorage();
  if (!storage) return;

  try {
    storage.removeItem(getStorageKey(identity));
  } catch {
    // Ignore storage failures; server completion remains authoritative.
  }
}
