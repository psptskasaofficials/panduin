export type CognitiveLevelKey =
  | 'intervensi'
  | 'level_0'
  | 'level_1_2'
  | 'cakap'
  | 'mahir';

export interface CognitiveLevelMeta {
  key: CognitiveLevelKey;
  label: string;
  cognitiveDomain: string;
  parentStageLabel: string;
  learningGroup: 'Kelompok Fokus' | 'Kelompok Terbimbing' | 'Kelompok Mandiri';
  simpleStudentDesc: string;
  teacherRecommendation: string;
  parentRecommendation: string;
}

export interface AuditAnswerItem {
  no?: number;
  question_id?: string;
  elemen?: string;
  sub_elemen?: string;
  level_code?: string;
  question_type?: string;
  competency?: string;
  competency_indicator?: string;
  user_answer?: any;
  is_correct: boolean;
}

export interface LevelBreakdownItem extends CognitiveLevelMeta {
  total: number;
  correct: number;
  pct: number;
  passed: boolean;
}

export interface ElementBreakdownItem {
  elemen: string;
  total: number;
  correct: number;
  pct: number;
}

export interface QuestionTypeBreakdownItem {
  type: string;
  label: string;
  total: number;
  correct: number;
  pct: number;
}

export interface CognitiveAnalysisResult {
  finalLevel: CognitiveLevelKey;
  levelLabel: string;
  learningGroup: 'Kelompok Fokus' | 'Kelompok Terbimbing' | 'Kelompok Mandiri';
  scorePct: number;
  correctCount: number;
  totalCount: number;
  levelBreakdown: LevelBreakdownItem[];
  elementBreakdown: ElementBreakdownItem[];
  questionTypeBreakdown: QuestionTypeBreakdownItem[];
  strengths: string[];
  weaknesses: string[];
  insufficientEvidence: string[];
  studentSimple: {
    headline: string;
    message: string;
    strengthText: string;
    nextFocusText: string;
  };
  teacherDetail: {
    summaryNarrative: string;
    learningGroup: string;
    recommendation: string;
    priorityIndicators: string[];
  };
  parentDetail: {
    stageLabel: string;
    summaryNarrative: string;
    strengthsList: string[];
    supportAreasList: string[];
    insufficientEvidenceList: string[];
    homeActionText: string;
  };
}

export const COGNITIVE_LEVELS: CognitiveLevelMeta[] = [
  {
    key: 'intervensi',
    label: 'Intervensi',
    cognitiveDomain: 'Prasyarat Dasar (Membaca/Berhitung Awal)',
    parentStageLabel: 'Tahap Penguatan Dasar',
    learningGroup: 'Kelompok Fokus',
    simpleStudentDesc: 'Yuk kuatkan dasar membaca dan berhitung pelan-pelan.',
    teacherRecommendation:
      'Masukkan ke Kelompok Fokus; berikan pendampingan konkret 1-on-1 untuk prasyarat membaca/berhitung dasar sebelum masuk soal teks panjang.',
    parentRecommendation:
      'Dampingi anak membaca nyaring 10 menit setiap sore dan ajak berdiskusi isi bacaan dengan pertanyaan sederhana (siapa, di mana, apa).',
  },
  {
    key: 'level_0',
    label: 'Level 0',
    cognitiveDomain: 'Pemahaman Literal & Konsep Inti',
    parentStageLabel: 'Tahap Pemahaman Awal (Level 0)',
    learningGroup: 'Kelompok Fokus',
    simpleStudentDesc: 'Kamu sedang membangun dasar konsep inti dengan mantap.',
    teacherRecommendation:
      'Masukkan ke Kelompok Fokus; latih mengidentifikasi informasi tersurat dan operasi hitung dasar bertahap dengan alat bantu visual.',
    parentRecommendation:
      'Biasakan anak menceritakan kembali 3 hal penting dari bacaan atau menghitung kembalian belanja harian bersama orang tua.',
  },
  {
    key: 'level_1_2',
    label: 'Level 1–2',
    cognitiveDomain: 'Inferensial & Interpretasi Data Dasar',
    parentStageLabel: 'Tahap Berkembang (Level 1–2)',
    learningGroup: 'Kelompok Terbimbing',
    simpleStudentDesc: 'Kamu sudah bisa memahami bacaan dan data sederhana.',
    teacherRecommendation:
      'Masukkan ke Kelompok Terbimbing; berikan latihan membaca tabel/grafik sederhana dan menarik simpulan hubungan sebab-akibat.',
    parentRecommendation:
      'Ajak anak membaca jadwal, resep, atau label kemasan di rumah lalu tanyakan perbandingan informasi di dalamnya.',
  },
  {
    key: 'cakap',
    label: 'Cakap',
    cognitiveDomain: 'Penalaran & Aplikasi Terstandar TKA',
    parentStageLabel: 'Tahap Cakap (Siap TKA)',
    learningGroup: 'Kelompok Mandiri',
    simpleStudentDesc: 'Hebat! Kemampuan bernalarmu sudah bagus, tinggal jaga ketelitian.',
    teacherRecommendation:
      'Masukkan ke Kelompok Mandiri; berikan variasi soal literasi informasi dan pemecahan masalah matematika multi-langkah.',
    parentRecommendation:
      'Berikan bacaan non-fiksi anak atau teka-teki logika singkat untuk melatih ketelitian dan kemandirian belajar.',
  },
  {
    key: 'mahir',
    label: 'Mahir',
    cognitiveDomain: 'Evaluasi, Refleksi & HOTS Multi-Langkah',
    parentStageLabel: 'Tahap Mahir (Sangat Matang)',
    learningGroup: 'Kelompok Mandiri',
    simpleStudentDesc: 'Luar biasa! Kamu sudah siap menghadapi soal tantangan tinggi.',
    teacherRecommendation:
      'Masukkan ke Kelompok Mandiri (Pengayaan); tugaskan sebagai tutor sebaya dan berikan tantangan soal HOTS evaluasi multi-variabel.',
    parentRecommendation:
      'Fasilitasi buku bacaan pengayaan atau proyek mini di rumah untuk mengasah penalaran kritis anak.',
  },
];

const LEVEL_META_MAP: Record<string, CognitiveLevelMeta> = Object.fromEntries(
  COGNITIVE_LEVELS.map((m) => [m.key, m])
);

const QUESTION_TYPE_LABELS: Record<string, string> = {
  pg_tunggal: 'PG Tunggal',
  pgk_mcma: 'PGK Multi-Jawaban (MCMA)',
  pgk_kategori: 'PGK Kategori (Benar/Salah)',
};

/** Normalize any unknown level code into one of the 5 standard PANDU TKA keys. */
export function normalizeLevelCode(level?: string | null): CognitiveLevelKey {
  if (level && level in LEVEL_META_MAP) {
    return level as CognitiveLevelKey;
  }
  return 'level_0';
}

/** Evaluate whether a student's answer matches the question key across PG, MCMA, and Kategori formats. */
export function evaluateQuestionAnswer(question: any, userAns: any): boolean {
  if (userAns === undefined || userAns === null) return false;
  if (question.question_type === 'pg_tunggal') {
    return Number(userAns) === Number(question.correct_answer);
  }
  if (question.question_type === 'pgk_mcma') {
    const expected = [...(question.correct_answer || [])].map(Number).sort((a, b) => a - b).join(',');
    const actual = [...(Array.isArray(userAns) ? userAns : [])]
      .map(Number)
      .sort((a, b) => a - b)
      .join(',');
    return expected.length > 0 && expected === actual;
  }
  if (question.question_type === 'pgk_kategori') {
    const expected: boolean[] = question.correct_answer || [];
    return (
      expected.length > 0 &&
      expected.every(
        (val, idx) => userAns?.[idx] !== undefined && Boolean(userAns[idx]) === Boolean(val)
      )
    );
  }
  return false;
}

/**
 * Compute sequential mastery level using the PANDU TKA Mastery Gate rule:
 * a level is passed when it has at least 2 evidence items and at least 50% (rounded up) are correct.
 */
export function computeMasteryLevel(auditList: AuditAnswerItem[]): CognitiveLevelKey {
  const byLevel: Record<CognitiveLevelKey, { total: number; correct: number }> = {
    intervensi: { total: 0, correct: 0 },
    level_0: { total: 0, correct: 0 },
    level_1_2: { total: 0, correct: 0 },
    cakap: { total: 0, correct: 0 },
    mahir: { total: 0, correct: 0 },
  };

  for (const item of auditList) {
    const lv = normalizeLevelCode(item.level_code);
    byLevel[lv].total += 1;
    if (item.is_correct) byLevel[lv].correct += 1;
  }

  // An untested level is not evidence of mastery. Require at least one answered item
  // before a level can pass; otherwise the sequential gate stops at that level.
  const pass = (lv: CognitiveLevelKey) =>
    byLevel[lv].total >= 2 &&
    byLevel[lv].correct >= Math.ceil(byLevel[lv].total * 0.5);

  if (!pass('intervensi')) return 'intervensi';
  if (!pass('level_0')) return 'level_0';
  if (!pass('level_1_2')) return 'level_1_2';
  if (!pass('cakap')) return 'cakap';
  return pass('mahir') && byLevel.mahir.correct > 0 ? 'mahir' : 'cakap';
}

/**
 * Build both simple student-facing and detailed teacher/parent cognitive analyses
 * from an audit array and optional server-provided overrides.
 */
export function buildCognitiveAnalysis(params: {
  mapel: string;
  auditList: AuditAnswerItem[];
  finalLevel?: string;
  scorePct?: number;
  serverAnalysis?: any;
}): CognitiveAnalysisResult {
  const { mapel, auditList = [], serverAnalysis } = params;
  const computedLevel = params.finalLevel
    ? normalizeLevelCode(params.finalLevel)
    : computeMasteryLevel(auditList);
  const meta = LEVEL_META_MAP[computedLevel] || LEVEL_META_MAP.level_0;

  const totalCount = auditList.length;
  const correctCount = auditList.filter((a) => a.is_correct).length;
  const scorePct =
    typeof params.scorePct === 'number'
      ? params.scorePct
      : totalCount > 0
      ? Math.round((correctCount / totalCount) * 100)
      : 0;

  const levelBreakdown: LevelBreakdownItem[] = COGNITIVE_LEVELS.map((lv) => {
    const items = auditList.filter((a) => normalizeLevelCode(a.level_code) === lv.key);
    const correct = items.filter((a) => a.is_correct).length;
    const total = items.length;
    const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
    const passed = total >= 2 && correct >= Math.ceil(total * 0.5);
    return { ...lv, total, correct, pct, passed };
  });

  const elementStats = new Map<string, { total: number; correct: number }>();
  const typeStats = new Map<string, { total: number; correct: number }>();
  const indicatorStats = new Map<string, { total: number; correct: number }>();

  for (const item of auditList) {
    const elemen = (item.elemen || 'Umum').trim() || 'Umum';
    const eEntry = elementStats.get(elemen) || { total: 0, correct: 0 };
    eEntry.total += 1;
    if (item.is_correct) eEntry.correct += 1;
    elementStats.set(elemen, eEntry);

    const qType = item.question_type || 'pg_tunggal';
    const tEntry = typeStats.get(qType) || { total: 0, correct: 0 };
    tEntry.total += 1;
    if (item.is_correct) tEntry.correct += 1;
    typeStats.set(qType, tEntry);

    const indicator = (item.competency || item.competency_indicator || '').trim();
    if (indicator) {
      const iEntry = indicatorStats.get(indicator) || { total: 0, correct: 0 };
      iEntry.total += 1;
      if (item.is_correct) iEntry.correct += 1;
      indicatorStats.set(indicator, iEntry);
    }
  }

  // One response is not enough to label a competency as a strength or weakness.
  const indicatorEntries = Array.from(indicatorStats.entries()).sort(
    (a, b) => b[1].total - a[1].total || a[0].localeCompare(b[0])
  );
  const strengths = indicatorEntries
    .filter(([, stats]) => stats.total >= 2 && stats.correct / stats.total >= 0.8)
    .map(([indicator]) => indicator)
    .slice(0, 5);
  const weaknesses = indicatorEntries
    .filter(([, stats]) => stats.total >= 2 && stats.correct / stats.total < 0.6)
    .sort((a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total)
    .map(([indicator]) => indicator)
    .slice(0, 6);
  const insufficientEvidence = indicatorEntries.length === 0
    ? ['Belum ada indikator kompetensi yang dapat dinilai']
    : indicatorEntries
        .filter(([, stats]) => stats.total < 2 || (stats.correct / stats.total >= 0.6 && stats.correct / stats.total < 0.8))
        .map(([indicator]) => indicator);
  const fallbackStrengths = strengths;

  const elementBreakdown: ElementBreakdownItem[] = Array.from(elementStats.entries()).map(
    ([elemen, st]) => ({
      elemen,
      total: st.total,
      correct: st.correct,
      pct: st.total > 0 ? Math.round((st.correct / st.total) * 100) : 0,
    })
  );

  const questionTypeBreakdown: QuestionTypeBreakdownItem[] = Array.from(typeStats.entries()).map(
    ([type, st]) => ({
      type,
      label: QUESTION_TYPE_LABELS[type] || type,
      total: st.total,
      correct: st.correct,
      pct: st.total > 0 ? Math.round((st.correct / st.total) * 100) : 0,
    })
  );

  const topPassedLevel = [...levelBreakdown].reverse().find((l) => l.total > 0 && l.passed);
  const firstPendingLevel = levelBreakdown.find((l) => l.total > 0 && !l.passed);

  const strengthText =
    fallbackStrengths.length > 0
      ? `Kamu sudah bagus pada: ${fallbackStrengths.slice(0, 2).join('; ')}.`
      : insufficientEvidence.length > 0
      ? 'Bukti jawaban untuk menetapkan kekuatan kompetensimu masih terbatas. Kita perlu beberapa latihan tambahan.'
      : topPassedLevel
      ? `Kamu sudah menguasai soal tingkat ${topPassedLevel.label}.`
      : 'Kamu sudah berani menyelesaikan seluruh rangkaian latihan dengan baik.';

  const nextFocusText =
    weaknesses.length > 0
      ? `Yuk latihan lagi di Menu Drill untuk materi: ${weaknesses.slice(0, 2).join('; ')}.`
      : insufficientEvidence.length > 0
      ? 'Belum cukup bukti untuk menetapkan kelemahan kompetensi tertentu. Lanjutkan latihan agar hasil pemetaan lebih akurat.'
      : firstPendingLevel
      ? `Fokus latihan berikutnya: tantangan tingkat ${firstPendingLevel.label}.`
      : 'Pertahankan ketelitianmu dengan rutin mengerjakan Menu Drill!';

  const serverSimpleMsg =
    typeof serverAnalysis?.student_simple === 'string' && serverAnalysis.student_simple.trim()
      ? serverAnalysis.student_simple.trim()
      : totalCount === 0
      ? meta.simpleStudentDesc
      : `${meta.simpleStudentDesc} Ketepatanmu ${scorePct}% (${correctCount} dari ${totalCount} soal).`;

  const passedLabels = levelBreakdown
    .filter((l) => l.total > 0 && l.passed)
    .map((l) => `${l.label} (${l.correct}/${l.total})`);

  const pendingLabels = levelBreakdown
    .filter((l) => l.total > 0 && !l.passed)
    .map((l) => `${l.label} (${l.correct}/${l.total})`);

  const teacherSummaryNarrative =
    typeof serverAnalysis?.teacher_detail === 'string' && serverAnalysis.teacher_detail.trim()
      ? serverAnalysis.teacher_detail.trim()
      : totalCount === 0
      ? `Pada mata uji ${mapel}, murid saat ini berada pada level aktif ${meta.label} (${meta.cognitiveDomain}) dan masuk dalam ${meta.learningGroup}. Rincian audit butir akan tampil setelah murid menyelesaikan sesi tes resmi.`
      : `Pada mata uji ${mapel}, murid berada pada capaian ${meta.label} (${meta.cognitiveDomain}) dengan ketepatan ${scorePct}% (${correctCount}/${totalCount} butir) dan masuk dalam ${meta.learningGroup}. ` +
        (passedLabels.length > 0
          ? `Mastery gate terpenuhi pada: ${passedLabels.join(', ')}. `
          : 'Belum ada mastery gate level yang terpenuhi (>=50%). ') +
        (pendingLabels.length > 0
          ? `Penguatan prioritas diperlukan pada: ${pendingLabels.join(', ')}.`
          : 'Seluruh jenjang level yang diujikan telah terpenuhi.');

  const parentSummaryNarrative =
    typeof serverAnalysis?.parent_detail === 'string' && serverAnalysis.parent_detail.trim()
      ? serverAnalysis.parent_detail.trim()
      : totalCount === 0
      ? `Pada mata uji ${mapel}, Ananda saat ini berada di ${meta.parentStageLabel} (${meta.cognitiveDomain}). ${meta.parentRecommendation}`
      : `Pada mata uji ${mapel}, Ananda saat ini berada di ${meta.parentStageLabel} (${meta.cognitiveDomain}) dengan ketepatan ${scorePct}% (${correctCount} dari ${totalCount} soal). ` +
        (weaknesses.length > 0
          ? `Ananda sudah menunjukkan kemajuan yang baik, namun masih perlu latihan terarah pada beberapa bagian seperti ${weaknesses.slice(0, 2).join(' dan ')}.`
          : insufficientEvidence.length > 0
          ? 'Bukti jawaban yang tersedia belum cukup untuk menyimpulkan seluruh kekuatan dan area yang perlu ditingkatkan. Latihan tambahan diperlukan agar pemetaan kemampuan lebih akurat.'
          : 'Ananda menunjukkan pemahaman yang konsisten pada seluruh indikator yang memiliki bukti memadai.');

  return {
    finalLevel: computedLevel,
    levelLabel: meta.label,
    learningGroup: meta.learningGroup,
    scorePct,
    correctCount,
    totalCount,
    levelBreakdown,
    elementBreakdown,
    questionTypeBreakdown,
    strengths: fallbackStrengths,
    weaknesses,
    insufficientEvidence,
    studentSimple: {
      headline: `Kesiapan ${mapel}: ${meta.label}`,
      message: serverSimpleMsg,
      strengthText,
      nextFocusText,
    },
    teacherDetail: {
      summaryNarrative: teacherSummaryNarrative,
      learningGroup: meta.learningGroup,
      recommendation: meta.teacherRecommendation,
      priorityIndicators: weaknesses,
    },
    parentDetail: {
      stageLabel: meta.parentStageLabel,
      summaryNarrative: parentSummaryNarrative,
      strengthsList: fallbackStrengths,
      supportAreasList: weaknesses,
      insufficientEvidenceList: insufficientEvidence,
      homeActionText: meta.parentRecommendation,
    },
  };
}
