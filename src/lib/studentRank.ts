export type StudentRankKey = 'intervensi' | 'level_0' | 'level_1_2' | 'cakap' | 'mahir';

export interface StudentRankMeta {
  key: StudentRankKey;
  rankName: 'Warrior' | 'Master' | 'Epic' | 'Legend' | 'Mythic';
  uppercaseLabel: 'WARRIOR' | 'MASTER' | 'EPIC' | 'LEGEND' | 'MYTHIC';
  tierOrder: 1 | 2 | 3 | 4 | 5;
  colorSummary: string;
  studentDesc: string;
  tooltipText: string;
  pillClass: string;
  textClass: string;
}

export const STUDENT_RANK_ORDER: StudentRankKey[] = [
  'intervensi',
  'level_0',
  'level_1_2',
  'cakap',
  'mahir',
];

export const STUDENT_RANK_MAP: Record<StudentRankKey, StudentRankMeta> = {
  intervensi: {
    key: 'intervensi',
    rankName: 'Warrior',
    uppercaseLabel: 'WARRIOR',
    tierOrder: 1,
    colorSummary: 'Perunggu',
    studentDesc: 'Membangun fondasi membaca & berhitung inti langkah demi langkah.',
    tooltipText: 'Peringkat Warrior (Tahap 1/5 • Fondasi Awal): terus berlatih di Drill & Materi Fokus.',
    pillClass:
      'bg-gradient-to-r from-amber-900/10 via-orange-100/90 to-amber-100/80 text-amber-950 border-amber-700/35',
    textClass: 'text-amber-950',
  },
  level_0: {
    key: 'level_0',
    rankName: 'Master',
    uppercaseLabel: 'MASTER',
    tierOrder: 2,
    colorSummary: 'Silver',
    studentDesc: 'Menguasai konsep inti bertahap dengan pemahaman langsung yang mantap.',
    tooltipText: 'Peringkat Master (Tahap 2/5 • Penguasaan Konsep Inti): siap naik ke tantangan berikutnya.',
    pillClass:
      'bg-gradient-to-r from-slate-100 via-slate-200/85 to-slate-100 text-slate-800 border-slate-400/60',
    textClass: 'text-slate-800',
  },
  level_1_2: {
    key: 'level_1_2',
    rankName: 'Epic',
    uppercaseLabel: 'EPIC',
    tierOrder: 3,
    colorSummary: 'Hijau',
    studentDesc: 'Mampu menafsirkan bacaan, tabel, dan hubungan data secara tepat.',
    tooltipText: 'Peringkat Epic (Tahap 3/5 • Pemahaman & Analisis Data): terus pertajam ketelitian.',
    pillClass:
      'bg-gradient-to-r from-emerald-50 via-emerald-100/90 to-teal-50 text-emerald-900 border-emerald-500/45',
    textClass: 'text-emerald-900',
  },
  cakap: {
    key: 'cakap',
    rankName: 'Legend',
    uppercaseLabel: 'LEGEND',
    tierOrder: 4,
    colorSummary: 'Emas',
    studentDesc: 'Penalaran kuat dan konsisten menyelesaikan soal terstandar.',
    tooltipText: 'Peringkat Legend (Tahap 4/5 • Penalaran Terstandar): selangkah lagi menuju puncak!',
    pillClass:
      'bg-gradient-to-r from-amber-50 via-yellow-100/95 to-amber-100 text-amber-950 border-amber-500/60',
    textClass: 'text-amber-950',
  },
  mahir: {
    key: 'mahir',
    rankName: 'Mythic',
    uppercaseLabel: 'MYTHIC',
    tierOrder: 5,
    colorSummary: 'Silver & Ungu',
    studentDesc: 'Evaluasi mendalam dan pemecahan masalah kompleks tingkat tertinggi.',
    tooltipText: 'Peringkat Mythic (Tahap 5/5 • Puncak Evaluasi & Penalaran Kompleks): pertahankan prestasi!',
    pillClass:
      'bg-gradient-to-r from-slate-100 via-purple-100/90 to-violet-100 text-purple-950 border-purple-400/60',
    textClass: 'text-purple-950',
  },
};

/**
 * Normalisasi kode level database/sesi (termasuk 'prasyarat' -> 'intervensi') ke key rank murid.
 * Tidak mengubah data resmi yang tersimpan; hanya untuk tampilan antarmuka murid.
 */
export function normalizeStudentRankKey(rawLevel?: string | null): StudentRankKey {
  const clean = String(rawLevel || '').trim().toLowerCase();
  if (clean === 'intervensi' || clean === 'prasyarat' || clean === 'warrior') return 'intervensi';
  if (clean === 'level_0' || clean === 'master') return 'level_0';
  if (clean === 'level_1_2' || clean === 'level_1' || clean === 'level_2' || clean === 'epic') {
    return 'level_1_2';
  }
  if (clean === 'cakap' || clean === 'legend') return 'cakap';
  if (clean === 'mahir' || clean === 'mythic') return 'mahir';
  return 'level_0';
}

export function getStudentRankMeta(rawLevel?: string | null): StudentRankMeta {
  return STUDENT_RANK_MAP[normalizeStudentRankKey(rawLevel)];
}

/**
 * Mengganti kemunculan istilah level resmi menjadi nama rank ramah murid pada teks naratif
 * (misalnya ringkasan belajar sederhana atau alasan materi fokus), tanpa menyentuh laporan pendidik.
 */
export function maskLevelTermsForStudent(text?: string | null): string {
  if (!text) return '';
  return String(text)
    .replace(/\bIntervensi\s*\(Prasyarat(?:\s*Dasar)?\)/gi, 'Warrior')
    .replace(/\bLevel\s*0\s*\(Dasar\)/gi, 'Master')
    .replace(/\bLevel\s*1[–-]2\s*\(Aplikasi\)/gi, 'Epic')
    .replace(/\bCakap\s*\(Standar\s*TKA\)/gi, 'Legend')
    .replace(/\bMahir\s*\(HOTS\)/gi, 'Mythic')
    .replace(/\b(?:tahap|level|tingkat)\s+intervensi\b/gi, 'peringkat Warrior')
    .replace(/\b(?:tahap|level|tingkat)\s+level[_\s]?0\b/gi, 'peringkat Master')
    .replace(/\b(?:tahap|level|tingkat)\s+level[_\s]?1[–_-]?2\b/gi, 'peringkat Epic')
    .replace(/\b(?:tahap|level|tingkat)\s+cakap\b/gi, 'peringkat Legend')
    .replace(/\b(?:tahap|level|tingkat)\s+mahir\b/gi, 'peringkat Mythic')
    .replace(/\bintervensi\b/gi, 'Warrior')
    .replace(/\blevel[_\s]?0\b/gi, 'Master')
    .replace(/\blevel[_\s]?1[–_-]?2\b/gi, 'Epic')
    .replace(/\bcakap\b/gi, 'Legend')
    .replace(/\bmahir\b/gi, 'Mythic');
}

const ELEMENTARY_JUNIOR_TOKENS = new Set([
  'SD',
  'MI',
  'SDN',
  'SDI',
  'SDS',
  'SDIT',
  'MIN',
  'MIS',
  'SMP',
  'MTS',
  'SMPN',
  'SMPS',
  'SMPIT',
  'MTSN',
  'MTSS',
]);

/**
 * Deteksi apakah murid termasuk jenjang SD/MI atau SMP/MTs berdasarkan metadata jenjang sekolah/akun.
 * Jika jenjang belum terdeteksi secara eksplisit (kosong/SEMUA/tidak dikenali), mengembalikan false
 * agar fallback tetap aman dan tidak menyembunyikan opsi secara keliru.
 */
export function isEnglishHiddenForStudent(
  schoolJenjang?: string | null,
  studentJenjang?: string | null
): boolean {
  const candidates = [schoolJenjang, studentJenjang]
    .map((v) => String(v || '').trim().toUpperCase())
    .filter(Boolean);

  for (const raw of candidates) {
    const tokens = raw.split(/[^A-Z0-9]+/).filter(Boolean);
    if (tokens.some((tok) => ELEMENTARY_JUNIOR_TOKENS.has(tok))) {
      return true;
    }
    if (tokens.some((tok) => tok === 'SMA' || tok === 'SMK' || tok === 'MA' || tok === 'MAK')) {
      return false;
    }
  }

  return false;
}

/** Alias semantik untuk komponen Guru/Kepala Sekolah berdasarkan jenjang sekolah. */
export const isEnglishHiddenForJenjang = (jenjang?: string | null): boolean =>
  isEnglishHiddenForStudent(jenjang, null);

export function isEnglishMapel(mapel?: string | null): boolean {
  const low = String(mapel || '').trim().toLowerCase();
  return low.includes('inggris') || low === 'bing';
}
