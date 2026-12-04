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

// Keep student identifiers and token codes out of readable localStorage keys.
function hashIdentity(value: string): string {
  let hashA = 0x811c9dc5;
  let hashB = 0x9e3779b9;

  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    hashA = Math.imul(hashA ^ code, 0x01000193);
    hashB = Math.imul(hashB ^ code, 0x85ebca6b);
  }

  return `${(hashA >>> 0).toString(36)}${(hashB >>> 0).toString(36)}`;
}

function getStorageKey(identity: ExamSessionIdentity): string {
  const identityValue = [
    identity.nisn.trim(),
    identity.tokenCode.trim(),
    identity.mapel,
  ].join('|');

  return `${STORAGE_PREFIX}${hashIdentity(identityValue)}`;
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
      questionIds: session.questionIds,
      answers: session.answers,
      raguMap: session.raguMap,
      currentIndex: session.currentIndex,
      updatedAt: session.updatedAt,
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

  const storageKey = getStorageKey(identity);
  try {
    const raw = storage.getItem(storageKey);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (
      parsed?.version !== 1 ||
      !Array.isArray(parsed.questionIds) ||
      parsed.questionIds.length !== identity.questionIds.length ||
      parsed.questionIds.some((id: unknown, index: number) => id !== identity.questionIds[index]) ||
      !parsed.answers ||
      typeof parsed.answers !== 'object' ||
      Array.isArray(parsed.answers) ||
      !parsed.raguMap ||
      typeof parsed.raguMap !== 'object' ||
      Array.isArray(parsed.raguMap) ||
      !Number.isInteger(parsed.currentIndex)
    ) {
      storage.removeItem(storageKey);
      return null;
    }

    return {
      ...identity,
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
