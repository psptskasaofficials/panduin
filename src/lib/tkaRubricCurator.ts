export type CurationStatus = 'LAYAK' | 'PERLU REVISI' | 'TIDAK LAYAK';
export type RubricLevelKey = 'intervensi' | 'level_0' | 'level_1_2' | 'cakap' | 'mahir';

export interface RubricDimensionResult {
  key:
    | 'kesesuaian_kompetensi'
    | 'kualitas_stimulus'
    | 'konstruksi_opsi_kunci'
    | 'kedalaman_penalaran'
    | 'kebersihan_bahasa';
  label: string;
  score: 1 | 2 | 3 | 4;
  feedback: string;
}

export interface TkaRubricEvaluation {
  dimensions: RubricDimensionResult[];
  scoresMap: Record<string, number>;
  totalScore: number; // max 20
  status: CurationStatus;
  isEligibleForBank: boolean;
  suggestedLevel: RubricLevelKey;
  levelReason: string;
  revisionSuggestions: string[];
  summaryHeadline: string;
}

export interface CuratorDraftInput {
  mapel: string;
  jenjang: string;
  elemen?: string;
  targetLevel: string;
  questionType: 'pg_tunggal' | 'pgk_mcma' | 'pgk_kategori' | string;
  competencyIndicator: string;
  stimulusType: string;
  stimulusData: any;
  questionText: string;
  options: string[];
  correctAnswer: any;
  explanationText?: string;
}

const PLACEHOLDER_REGEX = /\b(lorem ipsum|contoh soal|tes doang|asdf|qwerty|xxx|isi disini|pilihan [a-d])\b/i;

/**
 * Mesin Analisis Kurasi Otomatis berbasis Rubrik Standar TKA (5 dimensi × skor 1–4 = 20 poin).
 * Ambang kelayakan sistem terkunci: Total >= 16 DAN setiap dimensi >= 3 => LAYAK.
 */
export function evaluateQuestionWithTkaRubric(input: CuratorDraftInput): TkaRubricEvaluation {
  const stem = String(input.questionText || '').trim();
  const ind = String(input.competencyIndicator || '').trim();
  const exp = String(input.explanationText || '').trim();
  const cleanOpts = (input.options || []).map((o) => String(o || '').trim()).filter(Boolean);
  const revisionSuggestions: string[] = [];

  // 1. Kesesuaian Kompetensi & Elemen (1-4)
  let dim1Score: 1 | 2 | 3 | 4 = 1;
  let dim1Feedback = 'Indikator kompetensi masih kosong atau belum mencerminkan kemampuan TKA.';
  if (ind.length >= 25 && input.elemen) {
    dim1Score = 4;
    dim1Feedback = `Indikator kompetensi spesifik dan selaras dengan elemen "${input.elemen}" (${input.mapel}).`;
  } else if (ind.length >= 12) {
    dim1Score = 3;
    dim1Feedback = 'Indikator kompetensi sudah ada, namun dapat diperjelas dengan kata kerja operasional spesifik.';
  } else if (ind.length > 0) {
    dim1Score = 2;
    dim1Feedback = 'Indikator kompetensi terlalu singkat; cantumkan proses kognitif dan konteks materi.';
    revisionSuggestions.push('Lengkapi indikator kompetensi minimal 3–5 kata kerja + objek materi.');
  } else {
    revisionSuggestions.push('Isi Indikator Kompetensi sesuai kisi-kisi elemen mata uji.');
  }

  // 2. Kualitas Stimulus & Konteks (1-4)
  let dim2Score: 1 | 2 | 3 | 4 = 1;
  let dim2Feedback = 'Stimulus tidak memadai untuk soal literasi/numerasi TKA.';
  const stim = input.stimulusData || {};
  const stimBody = String(stim.body || stim.text || '').trim();
  const stimRows = Array.isArray(stim.rows) ? stim.rows.length : 0;
  const stimBars = Array.isArray(stim.bars) ? stim.bars.length : 0;
  const stimImg = Boolean(stim.url || stim.gambar_url || stim.image_url);

  if (input.stimulusType === 'none' || !input.stimulusData) {
    dim2Score = stem.length >= 90 ? 3 : 2;
    dim2Feedback =
      stem.length >= 90
        ? 'Soal tidak memakai panel stimulus terpisah, namun narasi konteks cukup informatif di stem pertanyaan.'
        : 'Soal masih berdiri tanpa stimulus teks/tabel/grafik/gambar yang kaya konteks.';
    if (dim2Score < 3) {
      revisionSuggestions.push('Tambahkan stimulus teks, tabel data, grafik, atau gambar agar sesuai standar literasi/numerasi TKA.');
    }
  } else if (
    (input.stimulusType === 'text' && stimBody.length >= 100) ||
    (input.stimulusType === 'table' && stimRows >= 2) ||
    (input.stimulusType === 'chart' && stimBars >= 2) ||
    (input.stimulusType === 'gambar_url' && stimImg)
  ) {
    dim2Score = 4;
    dim2Feedback = 'Stimulus kontekstual tersusun lengkap dan langsung mendukung pemecahan masalah soal.';
  } else if (stimBody.length >= 35 || stimRows >= 1 || stimBars >= 1) {
    dim2Score = 3;
    dim2Feedback = 'Stimulus tersedia dan relevan; memperkaya detail konteks akan meningkatkan kualitas literasi.';
  } else {
    dim2Score = 1;
    dim2Feedback = 'Tipe stimulus dipilih, tetapi isi bacaan/tabel/grafik/gambar belum terisi valid.';
    revisionSuggestions.push('Lengkapi isi stimulus (teks minimal 1 paragraf bermakna atau tabel/grafik minimal 2 entri data).');
  }

  // 3. Konstruksi Pertanyaan & Opsi/Kunci (1-4)
  let dim3Score: 1 | 2 | 3 | 4 = 1;
  let dim3Feedback = 'Konstruksi stem atau opsi jawaban belum memenuhi standar soal.';
  const uniqueOpts = new Set(cleanOpts.map((o) => o.toLowerCase()));
  let validKey = false;
  if (input.questionType === 'pg_tunggal') {
    const idx = Number(input.correctAnswer);
    validKey = !Number.isNaN(idx) && idx >= 0 && idx < cleanOpts.length;
  } else if (input.questionType === 'pgk_mcma') {
    const arr = Array.isArray(input.correctAnswer) ? input.correctAnswer.map(Number) : [];
    validKey = arr.length >= 1 && arr.every((i) => i >= 0 && i < cleanOpts.length);
  } else if (input.questionType === 'pgk_kategori') {
    const arr = Array.isArray(input.correctAnswer) ? input.correctAnswer : [];
    validKey = arr.length >= cleanOpts.length && cleanOpts.length >= 2;
  }

  const minReqOpts = input.questionType === 'pgk_kategori' ? 2 : 3;
  if (stem.length >= 15 && cleanOpts.length >= minReqOpts && uniqueOpts.size === cleanOpts.length && validKey) {
    const hasStemEnd = /[?.:!]$/.test(stem);
    dim3Score = cleanOpts.length >= 4 && hasStemEnd ? 4 : 3;
    dim3Feedback =
      dim3Score === 4
        ? 'Pertanyaan lugas, pengecoh homogen/unik, dan kunci jawaban terdefinisi valid.'
        : 'Konstruksi pertanyaan & kunci valid; lengkapi 4 opsi (atau tanda baca akhir) untuk ketajaman distraktor.';
  } else if (stem.length >= 10 && cleanOpts.length >= 2 && validKey) {
    dim3Score = 2;
    dim3Feedback =
      uniqueOpts.size < cleanOpts.length
        ? 'Ditemukan opsi/pernyataan duplikat atau jumlah pengecoh terlalu sedikit.'
        : 'Jumlah opsi atau kejelasan pertanyaan masih minim (minimal 3–4 opsi unik).';
    revisionSuggestions.push('Pastikan terdapat minimal 3–4 opsi unik tanpa pengulangan dan kunci jawaban valid.');
  } else {
    revisionSuggestions.push('Perbaiki pokok soal, tambahkan minimal 3 opsi/pernyataan, dan pastikan kunci jawaban tercentang.');
  }

  // 4. Kedalaman Penalaran & Klasifikasi Level Kognitif (1-4)
  const lowerAll = `${stem} ${ind} ${stimBody}`.toLowerCase();
  const isHots =
    /(evaluasi|kritik|bandingkan|mengapa|analisis|sintesis|simpulkan|prediksi|ketidakpastian|peluang|kombinasi|strategi|evaluative|infer)/i.test(
      lowerAll
    );
  const isApplication =
    /(hitung|persen|selisih|grafik|tabel|sebab|akibat|hubungan|tujuan|makna|mengidentifikasi|perbandingan)/i.test(
      lowerAll
    );
  let suggestedLevel: RubricLevelKey = 'level_0';
  let levelReason = 'Soal menguji pemahaman informasi inti atau operasi dasar satu langkah.';

  if (isHots && (input.questionType !== 'pg_tunggal' || dim2Score >= 3)) {
    suggestedLevel = stem.length > 90 && input.questionType !== 'pg_tunggal' ? 'mahir' : 'cakap';
    levelReason = 'Mengandung indikator inferensi kompleks / evaluasi / perbandingan antar-informasi dengan konteks kaya.';
  } else if (isHots || (isApplication && dim2Score >= 3)) {
    suggestedLevel = 'level_1_2';
    levelReason = 'Menuntut penarikan kesimpulan atau aplikasi hubungan antar-data dari stimulus.';
  } else if (stem.length < 30 && input.stimulusType === 'none') {
    suggestedLevel = 'intervensi';
    levelReason = 'Fokus pada prasyarat dasar / ingatan langsung tanpa penalaran majemuk.';
  }

  let dim4Score: 1 | 2 | 3 | 4 = 2;
  let dim4Feedback = 'Kedalaman penalaran perlu disesuaikan dengan target level kompetensi.';
  if (stem.length === 0) {
    dim4Score = 1;
  } else if (suggestedLevel === input.targetLevel || (isApplication && input.targetLevel !== 'intervensi')) {
    dim4Score = isHots || dim2Score >= 3 ? 4 : 3;
    dim4Feedback = `Kedalaman penalaran selaras dengan sasaran level (Saran klasifikasi: ${suggestedLevel.toUpperCase()}).`;
  } else {
    dim4Score = 3;
    dim4Feedback = `Butir cenderung mengarah ke level ${suggestedLevel.toUpperCase()} dibandingkan target awal ${input.targetLevel.toUpperCase()}.`;
  }

  // 5. Kebersihan Bahasa & Kelayakan Tampil (1-4)
  let dim5Score: 1 | 2 | 3 | 4 = 1;
  let dim5Feedback = 'Teks mengandung indikasi placeholder atau belum siap tampil ke peserta didik.';
  const combinedRaw = `${stem} ${cleanOpts.join(' ')} ${stimBody}`;
  const hasPlaceholder = PLACEHOLDER_REGEX.test(combinedRaw);

  if (!hasPlaceholder && stem.length >= 15 && exp.length >= 20) {
    dim5Score = 4;
    dim5Feedback = 'Bahasa komunikatif, bebas teks contoh/placeholder, serta dilengkapi pembahasan verifikasi.';
  } else if (!hasPlaceholder && stem.length >= 12) {
    dim5Score = 3;
    dim5Feedback = 'Kalimat terbaca rapi; tambahkan Pembahasan singkat agar guru dan murid mendapat umpan balik jelas.';
    if (exp.length < 15) {
      revisionSuggestions.push('Isi kolom Pembahasan singkat sebagai acuan umpan balik saat soal ditinjau.');
    }
  } else if (stem.length >= 5) {
    dim5Score = 2;
    dim5Feedback = hasPlaceholder
      ? 'Terdeteksi teks placeholder/contoh pada stem atau opsi jawaban.'
      : 'Kalimat soal masih terlalu pendek atau belum rapi secara kaidah.';
    revisionSuggestions.push('Bersihkan kata contoh/placeholder dan perjelas struktur kalimat soal.');
  } else {
    revisionSuggestions.push('Tuliskan narasi pertanyaan yang lengkap dan bersih.');
  }

  const dimensions: RubricDimensionResult[] = [
    { key: 'kesesuaian_kompetensi', label: '1. Kesesuaian Kompetensi & Elemen', score: dim1Score, feedback: dim1Feedback },
    { key: 'kualitas_stimulus', label: '2. Kualitas Stimulus & Konteks', score: dim2Score, feedback: dim2Feedback },
    { key: 'konstruksi_opsi_kunci', label: '3. Konstruksi Soal, Opsi & Kunci', score: dim3Score, feedback: dim3Feedback },
    { key: 'kedalaman_penalaran', label: '4. Kedalaman Penalaran & Level', score: dim4Score, feedback: dim4Feedback },
    { key: 'kebersihan_bahasa', label: '5. Kebersihan Bahasa & Pembahasan', score: dim5Score, feedback: dim5Feedback },
  ];

  const scoresMap: Record<string, number> = {};
  for (const d of dimensions) {
    scoresMap[d.key] = d.score;
  }

  const totalScore = dimensions.reduce((acc, d) => acc + d.score, 0);
  const minScore = Math.min(...dimensions.map((d) => d.score));

  let status: CurationStatus = 'PERLU REVISI';
  let isEligibleForBank = false;
  let summaryHeadline = `Skor Kurasi ${totalScore}/20 • PERLU REVISI`;

  if (totalScore >= 16 && minScore >= 3 && stem.length > 0 && cleanOpts.length >= 2) {
    status = 'LAYAK';
    isEligibleForBank = true;
    summaryHeadline = `Skor Kurasi ${totalScore}/20 • LAYAK (Masuk Bank Soal Latihan)`;
  } else if (totalScore <= 10 || minScore <= 1 || stem.length === 0) {
    status = 'TIDAK LAYAK';
    isEligibleForBank = false;
    summaryHeadline = `Skor Kurasi ${totalScore}/20 • TIDAK LAYAK (Wajib Diperbaiki)`;
  }

  return {
    dimensions,
    scoresMap,
    totalScore,
    status,
    isEligibleForBank,
    suggestedLevel,
    levelReason,
    revisionSuggestions,
    summaryHeadline,
  };
}
