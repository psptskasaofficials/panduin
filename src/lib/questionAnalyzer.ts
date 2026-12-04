import { COGNITIVE_LEVELS, type CognitiveLevelKey, normalizeLevelCode } from './cognitiveAnalysis';

export interface BankLevelCoverage {
  key: CognitiveLevelKey;
  label: string;
  count: number;
  target: number;
  deficit: number;
}

export interface BankDimensionItem {
  name: string;
  count: number;
  pct: number;
}

export type StandardMapel = 'Bahasa Indonesia' | 'Matematika' | 'Bahasa Inggris';
export type StandardJenjang = 'SEMUA' | 'SD' | 'SMP' | 'SMA/SMK';

export interface PusmendikLevelBlueprint {
  key: CognitiveLevelKey;
  label: string;
  cognitiveDepth: string;
  stimulusGuide: string;
  formatGuide: string;
  distractorGuide: string;
}

/**
 * Empirically derived from 165+ Pusmendik TKA simulation items (SD, SMP Paket 1-2, SMA/SMK Paket 1-2):
 * captures cognitive demand, stimulus length/modality, and distractor design per mastery gate.
 */
export const PUSMENDIK_LEVEL_BLUEPRINTS: Record<CognitiveLevelKey, PusmendikLevelBlueprint> = {
  intervensi: {
    key: 'intervensi',
    label: 'Intervensi',
    cognitiveDepth: 'Mengenali informasi eksplisit tunggal atau operasi hitung dasar 1 langkah.',
    stimulusGuide: '1 paragraf pendek (40-80 kata) atau 1 gambar/tabel sederhana.',
    formatGuide: 'PG Tunggal (1 langkah langsung).',
    distractorGuide: 'Pengecoh berbeda angka/objek secara jelas namun tetap masuk konteks.',
  },
  level_0: {
    key: 'level_0',
    label: 'Level 0',
    cognitiveDepth: 'Pemahaman literal: menemukan fakta tersurat (apa/siapa/di mana), nilai tabel, atau sifat pangkat/desimal dasar.',
    stimulusGuide: 'Bacaan singkat (80-140 kata), tabel ringkas, atau grafik batang langsung.',
    formatGuide: 'PG Tunggal atau PGK MCMA sederhana (2 fakta tersurat).',
    distractorGuide: 'Pengecoh mengacu pada detail lain di teks atau salah baca baris/kolom.',
  },
  level_1_2: {
    key: 'level_1_2',
    label: 'Level 1-2',
    cognitiveDepth: 'Interpretasi & inferensi awal: urutan proses/alur, gagasan utama, rasio sederhana, atau perbandingan pola.',
    stimulusGuide: 'Wacana 120-220 kata dengan daftar istilah/gambar alur, atau grafik/tabel perbandingan.',
    formatGuide: 'PG Tunggal, PGK MCMA, dan pengenalan PGK Kategori.',
    distractorGuide: 'Pengecoh membalik sebab-akibat, menukar urutan tahap, atau keliru memilih satuan.',
  },
  cakap: {
    key: 'cakap',
    label: 'Cakap',
    cognitiveDepth: 'Penalaran terstandar TKA: pemodelan aljabar/SPLDV/kesebangunan, nilai tokoh, dan evaluasi 3 pernyataan bersyarat.',
    stimulusGuide: 'Teks informasional/eksposisi panjang (200-350 kata) atau stimulus klaster 2-3 soal (teks + bagan/tabel).',
    formatGuide: 'Seimbang antara PGK MCMA (~30%) dan PGK Kategori label kontekstual (Setuju/Tidak Setuju, Preparation/Breaks).',
    distractorGuide: 'Pengecoh berupa generalisasi berlebihan, asumsi tidak tertulis, atau langkah hitung parsial.',
  },
  mahir: {
    key: 'mahir',
    label: 'Mahir',
    cognitiveDepth: 'Evaluasi, refleksi kritis, optimasi multi-variabel, kendala Diophantine/peluang invers, dan sintesis lintas sumber.',
    stimulusGuide: 'Multi-stimulus (teks + infografis/tabel/grafik) dengan batasan syarat bertingkat.',
    formatGuide: 'Dominan PGK Kategori evaluatif & PGK MCMA bernalar kompleks (5 opsi pada SMA/SMK).',
    distractorGuide: 'Pengecoh sangat dekat secara logika/numerik (menguji ketelitian pada syarat batas).',
  },
};

export interface BankGapRecommendation {
  mapel: StandardMapel;
  jenjang: StandardJenjang;
  level_code: CognitiveLevelKey;
  level_label: string;
  elemen: string;
  question_type: 'pg_tunggal' | 'pgk_mcma' | 'pgk_kategori';
  stimulus_type: 'text' | 'table' | 'chart';
  reason: string;
  difficultyGuide: string;
}

export interface QuestionBankAnalysis {
  total: number;
  mapelCounts: { bindo: number; mtk: number; bing: number };
  levelCoverage: BankLevelCoverage[];
  elemenCoverage: BankDimensionItem[];
  typeCoverage: BankDimensionItem[];
  stimulusCoverage: BankDimensionItem[];
  pusmendikMix: { pgPct: number; mcmaPct: number; katPct: number; stimPct: number };
  topGap: BankGapRecommendation;
  readinessPct: number;
}

export interface AnalystGeneratedDraft {
  mapel: StandardMapel;
  jenjang: StandardJenjang;
  elemen: string;
  sub_elemen: string;
  level_code: CognitiveLevelKey;
  question_type: 'pg_tunggal' | 'pgk_mcma' | 'pgk_kategori';
  competency_indicator: string;
  stimulus_type: 'none' | 'text' | 'table' | 'chart';
  stimulus_data: any;
  question_text: string;
  options_json: string[];
  correct_answer: any;
  hint_text: string;
  explanation_text: string;
  analystNote: string;
}

export interface QuestionAuditIssue {
  questionId?: string;
  questionIndex: number;
  severity: 'warning' | 'review';
  message: string;
  suggestion?: string;
}

function inferMathElement(question: any): string | null {
  const stimulus = question.stimulus_content || question.stimulus_data || question.stimulus_payload || {};
  const indicator = String(question.competency_indicator || '').toLowerCase();
  const content = [
    question.question_text,
    question.pertanyaan,
    stimulus.title,
    stimulus.body,
    stimulus.text,
    ...(Array.isArray(question.options_json) ? question.options_json : []),
  ].filter(Boolean).join(' ').toLowerCase();

  // Prefer the competency being assessed over incidental words in the story.
  if (/piktogram|diagram batang|diagram lingkaran|grafik|tabel data|rata-rata|rata rata|median|modus|frekuensi|peluang|probabilitas|statistik|membaca data|menafsirkan data/.test(indicator)) {
    return 'Data dan Ketidakpastian';
  }
  if (/luas|keliling|volume bangun|bangun datar|bangun ruang|sudut|pengukuran|konversi satuan|panjang|massa|berat|kapasitas|waktu|jarak|kecepatan|skala peta/.test(indicator)) {
    return 'Geometri dan Pengukuran';
  }
  if (/pecahan|desimal|persen|persentase|operasi hitung|kpk|fpb|faktor|kelipatan|bilangan prima|bilangan bulat|bilangan ganjil|bilangan genap|aritmetika|pembagian bilangan|perkalian bilangan/.test(indicator)) {
    return 'Bilangan';
  }
  if (/fungsi|pola bilangan|barisan|persamaan|pertidaksamaan|bentuk aljabar|sistem persamaan|rasio|perbandingan senilai|perbandingan berbalik|proporsi/.test(indicator)) {
    return 'Aljabar & Perbandingan';
  }

  // Fall back to content only when the competency indicator is inconclusive.
  if (/trapesium|layang-layang|sudut|kubus|balok|jaring-jaring|jaring jaring|keliling|luas|volume|liter|jerigen|skala peta|akuarium|tiang lampu|\bcm\b|\bkm\b/.test(content)) {
    return 'Geometri dan Pengukuran';
  }
  if (/piktogram|diagram batang|diagram lingkaran|grafik|tabel frekuensi|frekuensi|rata-rata|rata rata|median|modus|hasil panen|jumlah siswa|data tanaman|pemungutan suara|hasil penghitungan suara|nilai ulangan|sumatif|ukuran sepatu/.test(content)) {
    return 'Data dan Ketidakpastian';
  }
  if (/kpk|fpb|pecahan|persen|persentase|desimal|operasi hitung|hasil dari|perkalian|pembagian|penjumlahan|pengurangan|bilangan|uang|membayar|kembalian|harga|\brp\b/.test(content)) {
    return 'Bilangan';
  }
  if (/fungsi|pola bilangan|barisan|persamaan|pertidaksamaan|bentuk aljabar|sistem persamaan|rasio|perbandingan|proporsi/.test(content)) {
    return 'Aljabar & Perbandingan';
  }
  return null;
}

/** Non-destructive quality checks for source labels, metadata mapping, answers, math and image payloads. */
export function auditQuestionBank(questions: any[]): QuestionAuditIssue[] {
  const issues: QuestionAuditIssue[] = [];
  const exactContent = new Map<string, number>();
  const normalizeText = (value: unknown) => String(value ?? '').normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
  const validHttpUrl = (value: unknown) => {
    try { const url = new URL(String(value || '').trim()); return url.protocol === 'https:' || url.protocol === 'http:'; }
    catch { return false; }
  };
  const add = (q: any, questionIndex: number, severity: 'warning' | 'review', message: string, suggestion: string) =>
    issues.push({ questionId: q.id, questionIndex, severity, message, suggestion });

  questions.forEach((q, questionIndex) => {
    const indicator = String(q.competency_indicator || '');
    const questionText = String(q.question_text || q.pertanyaan || '');
    const stimulus = q.stimulus_content || q.stimulus_data || q.stimulus_payload || {};
    const options: string[] = Array.isArray(q.options_json) ? q.options_json.map((v: unknown) => String(v ?? '')) : [];
    const stimulusText = [stimulus.title, stimulus.body, stimulus.text, stimulus.teks].filter((v) => typeof v === 'string').join(' ');
    const combined = [questionText, stimulusText, ...options].join(' ');
    const questionType = q.question_type || 'pg_tunggal';
    const optionCount = options.length;

    if (/defantri|pusmendik|model\s+[a-z0-9]+\s+no\.?\s*\d+/i.test(indicator))
      add(q, questionIndex, 'warning', 'Indikator masih memuat nama sumber atau nomor paket.', 'Ganti dengan kompetensi yang benar-benar diukur oleh butir.');
    if (q.mapel === 'Matematika') {
      const inferred = inferMathElement(q);
      if (inferred && q.elemen !== inferred)
        add(q, questionIndex, 'review', 'Elemen saat ini "' + (q.elemen || 'belum diisi') + '" tidak selaras dengan topik butir.', 'Tinjau pemetaan ke "' + inferred + '" sebelum mengubah metadata.');
    }
    if (String(q.sub_elemen || '').toLowerCase().includes('defantri sd') && q.jenjang !== 'SD')
      add(q, questionIndex, 'review', 'Butir dari paket SD tersimpan pada jenjang berbeda.', 'Periksa kembali kesesuaian jenjang; sumber paket ini ditujukan untuk SD.');

    const level = normalizeLevelCode(q.level_code);
    if (!COGNITIVE_LEVELS.some((item) => item.key === level))
      add(q, questionIndex, 'warning', 'Kode level kognitif tidak dikenali.', 'Gunakan level Intervensi, Level 0, Level 1–2, Cakap, atau Mahir.');
    if (!questionText.trim())
      add(q, questionIndex, 'warning', 'Pokok soal kosong.', 'Lengkapi pertanyaan sebelum butir digunakan.');
    else if (questionText.trim().length < 12)
      add(q, questionIndex, 'review', 'Pokok soal sangat singkat dan perlu ditinjau dalam konteks stimulus.', 'Pastikan pertanyaan jelas dan dapat dipahami tanpa menebak maksud penulis.');

    const optionTexts = options.map((raw) => raw.replace(/\[IMG:https?:\/\/[^\]]+\]/gi, '').replace(/\s+/g, ' ').trim().toLowerCase());
    if (optionCount < (questionType === 'pgk_kategori' ? 2 : 3))
      add(q, questionIndex, 'warning', 'Jumlah opsi/pernyataan terlalu sedikit untuk tipe soal ini.', 'Lengkapi opsi atau pernyataan dan periksa kembali kuncinya.');
    if (new Set(optionTexts.filter(Boolean)).size !== optionTexts.filter(Boolean).length)
      add(q, questionIndex, 'warning', 'Ditemukan opsi atau pernyataan yang sama dalam satu butir.', 'Periksa opsi duplikat; setiap opsi harus memiliki fungsi yang berbeda.');

    if (q.correct_answer === null || q.correct_answer === undefined || (Array.isArray(q.correct_answer) && q.correct_answer.length === 0)) {
      add(q, questionIndex, 'warning', 'Kunci jawaban belum tersedia.', 'Verifikasi kunci sebelum butir digunakan.');
    } else if (questionType === 'pg_tunggal') {
      const idx = Number(q.correct_answer);
      if (!Number.isInteger(idx) || idx < 0 || idx >= optionCount)
        add(q, questionIndex, 'warning', 'Indeks kunci pilihan ganda berada di luar daftar opsi.', 'Sesuaikan kunci dengan nomor opsi yang tersedia.');
    } else if (questionType === 'pgk_mcma') {
      const indices = Array.isArray(q.correct_answer) ? q.correct_answer.map((v: unknown) => Number(v)) : [];
      if (!indices.length || indices.some((v: number) => !Number.isInteger(v) || v < 0 || v >= optionCount))
        add(q, questionIndex, 'warning', 'Kunci PG kompleks tidak sesuai dengan indeks opsi.', 'Periksa kembali seluruh opsi yang menjadi kunci.');
      else if (new Set(indices).size !== indices.length)
        add(q, questionIndex, 'warning', 'Kunci PG kompleks memuat indeks jawaban ganda.', 'Hapus indeks yang berulang pada kunci jawaban.');
    } else if (questionType === 'pgk_kategori') {
      const answers: unknown[] = Array.isArray(q.correct_answer) ? q.correct_answer : [];
      if (answers.length !== optionCount || answers.some((v) => typeof v !== 'boolean'))
        add(q, questionIndex, 'warning', 'Jumlah atau format kunci kategori tidak sesuai dengan opsi.', 'Pastikan setiap pernyataan memiliki tepat satu nilai boolean.');
    } else {
      add(q, questionIndex, 'warning', 'Tipe soal tidak dikenali oleh pemeriksa.', 'Gunakan PG Tunggal, PGK MCMA, atau PGK Kategori.');
    }

    const referencesStimulus = /\b(teks|bacaan|stimulus|gambar|tabel|grafik|ilustrasi)\s+(tersebut|di atas|di bawah|berikut)/i.test(questionText);
    const hasStimulus = Boolean(stimulusText.trim() || stimulus.url || stimulus.gambar_url || stimulus.image_url ||
      (Array.isArray(stimulus.rows) && stimulus.rows.length) || (Array.isArray(stimulus.bars) && stimulus.bars.length));
    if (referencesStimulus && !hasStimulus)
      add(q, questionIndex, 'warning', 'Pertanyaan merujuk stimulus yang tidak ditemukan pada data butir.', 'Pulihkan bacaan/gambar/tabel/grafik atau revisi rujukan pada pertanyaan.');

    const imageSource = stimulus.url || stimulus.gambar_url || stimulus.image_url;
    if (q.stimulus_type === 'gambar_url' && !imageSource)
      add(q, questionIndex, 'warning', 'Tipe stimulus gambar tidak memiliki URL gambar.', 'Unggah ulang gambar atau ubah tipe stimulus jika tidak diperlukan.');
    if (imageSource && !validHttpUrl(imageSource))
      add(q, questionIndex, 'warning', 'Alamat gambar stimulus tidak valid.', 'Gunakan URL HTTP/HTTPS yang dapat diakses atau unggah ulang gambar.');

    options.forEach((raw, optionIndex) => {
      const tokens = [...raw.matchAll(/\[IMG:([^\]]+)\]/gi)];
      tokens.forEach((match) => {
        if (!validHttpUrl(match[1]))
          add(q, questionIndex, 'warning', 'URL gambar pada opsi ' + (optionIndex + 1) + ' tidak valid.', 'Perbaiki tautan gambar atau unggah ulang gambar tersebut.');
      });
      if (raw.includes('[IMG:') && tokens.length === 0)
        add(q, questionIndex, 'warning', 'Format gambar pada opsi ' + (optionIndex + 1) + ' rusak.', 'Gunakan format [IMG:https://alamat-gambar] atau hapus token gambar yang tidak lengkap.');
    });

    if ((combined.match(/\$/g) || []).length % 2 === 1)
      add(q, questionIndex, 'warning', 'Notasi matematika memiliki pembatas $ yang tidak berpasangan.', 'Periksa pasangan pembatas notasi matematika.');
    if ((combined.match(/\\\(/g) || []).length !== (combined.match(/\\\)/g) || []).length ||
        (combined.match(/\\\[/g) || []).length !== (combined.match(/\\\]/g) || []).length)
      add(q, questionIndex, 'warning', 'Pembatas notasi matematika LaTeX tidak berpasangan.', 'Lengkapi pasangan \\( ... \\) atau \\[ ... \\].');

    const placeholderText = combined.replace(/\[IMG:https?:\/\/[^\]]+\]/gi, '');
    if (/\b(lorem ipsum|asdf|qwerty|xxx|isi di sini|teks contoh)\b/i.test(placeholderText))
      add(q, questionIndex, 'warning', 'Terdeteksi teks placeholder pada butir.', 'Ganti teks sementara dengan stimulus, pertanyaan, atau opsi final.');
    if (!String(q.explanation_text || '').trim())
      add(q, questionIndex, 'review', 'Pembahasan belum tersedia.', 'Tambahkan alasan kunci benar dan, bila perlu, alasan opsi lain tidak tepat.');

    // Compare complete item data, not a generic stem that may validly recur across different stimuli.
    const fingerprint = [normalizeText(questionText), normalizeText(stimulusText),
      normalizeText(JSON.stringify(stimulus.rows || [])), normalizeText(JSON.stringify(stimulus.bars || [])),
      ...optionTexts, normalizeText(JSON.stringify(q.correct_answer))].join('|');
    if (fingerprint.replace(/\|/g, '').length > 40) {
      const previousIndex = exactContent.get(fingerprint);
      if (previousIndex !== undefined)
        add(q, questionIndex, 'review', 'Isi butir sama persis dengan soal #' + (previousIndex + 1) + '.', 'Bandingkan stimulus dan kunci; jangan menonaktifkan butir tanpa verifikasi.');
      else exactContent.set(fingerprint, questionIndex);
    }
  });
  return issues;
}

const TARGET_PER_LEVEL = 6;

const EXPECTED_ELEMENTS: Record<StandardMapel, string[]> = {
  'Bahasa Indonesia': ['Teks Informasi', 'Teks Fiksi'],
  Matematika: ['Bilangan', 'Geometri dan Pengukuran', 'Data dan Ketidakpastian'],
  'Bahasa Inggris': ['Reading Comprehension', 'Vocabulary & Grammar', 'Functional & Multimodal Text'],
};

const EXPECTED_TYPES: Array<'pg_tunggal' | 'pgk_mcma' | 'pgk_kategori'> = [
  'pg_tunggal',
  'pgk_mcma',
  'pgk_kategori',
];

function normalizeStimulusBucket(rawType?: string): string {
  if (!rawType || rawType === 'none') return 'Tanpa Stimulus';
  if (rawType === 'text' || rawType === 'teks') return 'Teks Bacaan';
  if (rawType === 'table' || rawType === 'tabel_json') return 'Tabel Data';
  if (rawType === 'chart' || rawType === 'chart_json') return 'Grafik / Diagram';
  if (rawType === 'gambar_url') return 'Gambar / Ilustrasi';
  return rawType;
}

function normalizeElemenBucket(rawElemen: string | undefined, mapel: string): string {
  const val = (rawElemen || '').trim();
  if (!val) {
    if (mapel === 'Matematika') return 'Bilangan';
    if (mapel === 'Bahasa Inggris') return 'Reading Comprehension';
    return 'Teks Informasi';
  }
  const lower = val.toLowerCase();
  if (lower.includes('sastra')) return 'Teks Fiksi';
  if (lower.includes('data')) return 'Data dan Ketidakpastian';
  if (lower.includes('geometri')) return 'Geometri dan Pengukuran';
  if (lower.includes('grammar') || lower.includes('vocab')) return 'Vocabulary & Grammar';
  if (lower.includes('functional') || lower.includes('notice') || lower.includes('multimodal')) {
    return 'Functional & Multimodal Text';
  }
  if (lower.includes('reading') || mapel === 'Bahasa Inggris') return 'Reading Comprehension';
  return val;
}

/**
 * Analyze collected questions in the Bank Soal to map coverage across levels,
 * elements, question formats, and stimulus types, and pinpoint the highest-priority gap.
 */
export function analyzeQuestionBank(
  questions: any[],
  scopeMapel: 'Semua' | StandardMapel = 'Semua',
  scopeJenjang: StandardJenjang = 'SEMUA'
): QuestionBankAnalysis {
  const jenjangFiltered =
    scopeJenjang === 'SEMUA'
      ? questions
      : questions.filter(
          (q) => !q.jenjang || q.jenjang === 'SEMUA' || q.jenjang === scopeJenjang
        );

  const bindoAll = jenjangFiltered.filter((q) => q.mapel === 'Bahasa Indonesia');
  const mtkAll = jenjangFiltered.filter((q) => q.mapel === 'Matematika');
  const bingAll = jenjangFiltered.filter((q) => q.mapel === 'Bahasa Inggris');

  const activeMapel: StandardMapel =
    scopeMapel === 'Semua'
      ? [
          { mapel: 'Bahasa Indonesia' as StandardMapel, count: bindoAll.length },
          { mapel: 'Matematika' as StandardMapel, count: mtkAll.length },
          { mapel: 'Bahasa Inggris' as StandardMapel, count: bingAll.length },
        ].sort((a, b) => a.count - b.count)[0].mapel
      : scopeMapel;

  const scoped =
    scopeMapel === 'Semua'
      ? jenjangFiltered
      : jenjangFiltered.filter((q) => q.mapel === scopeMapel);

  const mapelScoped = jenjangFiltered.filter((q) => q.mapel === activeMapel);
  const levelTarget = scopeMapel === 'Semua' ? TARGET_PER_LEVEL * 3 : TARGET_PER_LEVEL;

  const levelCoverage: BankLevelCoverage[] = COGNITIVE_LEVELS.map((lv) => {
    const count = scoped.filter((q) => normalizeLevelCode(q.level_code) === lv.key).length;
    return {
      key: lv.key,
      label: lv.label,
      count,
      target: levelTarget,
      deficit: Math.max(0, levelTarget - count),
    };
  });

  const buildDimList = (keys: string[]): BankDimensionItem[] => {
    const counts = new Map<string, number>();
    for (const k of keys) counts.set(k, (counts.get(k) || 0) + 1);
    const total = Math.max(keys.length, 1);
    return Array.from(counts.entries())
      .map(([name, count]) => ({
        name,
        count,
        pct: Math.round((count / total) * 100),
      }))
      .sort((a, b) => b.count - a.count);
  };

  const elemenCoverage = buildDimList(
    scoped.map((q) => normalizeElemenBucket(q.elemen, q.mapel || activeMapel))
  );
  const typeCoverage = buildDimList(
    scoped.map((q) =>
      q.question_type === 'pgk_mcma'
        ? 'PGK MCMA'
        : q.question_type === 'pgk_kategori'
        ? 'PGK Kategori'
        : 'PG Tunggal'
    )
  );
  const stimulusCoverage = buildDimList(
    scoped.map((q) => normalizeStimulusBucket(q.stimulus_type))
  );

  // Determine highest-priority gap on activeMapel
  const mapelLevelCounts = COGNITIVE_LEVELS.map((lv) => ({
    lv,
    count: mapelScoped.filter((q) => normalizeLevelCode(q.level_code) === lv.key).length,
  })).sort((a, b) => a.count - b.count);
  const weakestLevel = mapelLevelCounts[0]?.lv || COGNITIVE_LEVELS[1];

  const expectedElems = EXPECTED_ELEMENTS[activeMapel];
  const weakestElem = expectedElems
    .map((el) => ({
      el,
      count: mapelScoped.filter((q) => normalizeElemenBucket(q.elemen, activeMapel) === el).length,
    }))
    .sort((a, b) => a.count - b.count)[0].el;

  // Target proporsi format Pusmendik: ~50% PG Tunggal, ~25% PGK MCMA, ~25% PGK Kategori
  const mapelTotalSafe = Math.max(mapelScoped.length, 1);
  const typeTargets: Record<'pg_tunggal' | 'pgk_mcma' | 'pgk_kategori', number> = {
    pg_tunggal: activeMapel === 'Bahasa Inggris' ? 0.45 : 0.5,
    pgk_mcma: activeMapel === 'Bahasa Inggris' ? 0.35 : 0.25,
    pgk_kategori: activeMapel === 'Bahasa Inggris' ? 0.2 : 0.25,
  };
  const weakestType = EXPECTED_TYPES.map((tp) => {
    const actualRatio =
      mapelScoped.filter((q) => (q.question_type || 'pg_tunggal') === tp).length / mapelTotalSafe;
    return { tp, deficitRatio: typeTargets[tp] - actualRatio };
  }).sort((a, b) => b.deficitRatio - a.deficitRatio)[0].tp;

  const stimCandidates: Array<'text' | 'table' | 'chart'> =
    activeMapel === 'Matematika' ? ['chart', 'table', 'text'] : ['text', 'table', 'chart'];
  const weakestStim = stimCandidates
    .map((st) => ({
      st,
      count: mapelScoped.filter((q) => {
        const t = q.stimulus_type || 'none';
        return (
          t === st ||
          (st === 'text' && t === 'teks') ||
          (st === 'table' && t === 'tabel_json') ||
          (st === 'chart' && t === 'chart_json')
        );
      }).length,
    }))
    .sort((a, b) => a.count - b.count)[0].st;

  const scopedSafe = Math.max(scoped.length, 1);
  const pgCount = scoped.filter((q) => (q.question_type || 'pg_tunggal') === 'pg_tunggal').length;
  const mcmaCount = scoped.filter((q) => q.question_type === 'pgk_mcma').length;
  const katCount = scoped.filter((q) => q.question_type === 'pgk_kategori').length;
  const stimCount = scoped.filter((q) => q.stimulus_type && q.stimulus_type !== 'none').length;

  const totalTarget = levelTarget * COGNITIVE_LEVELS.length;
  const cappedSum = levelCoverage.reduce((acc, l) => acc + Math.min(l.count, l.target), 0);
  const readinessPct = totalTarget > 0 ? Math.round((cappedSum / totalTarget) * 100) : 0;
  const blueprint = PUSMENDIK_LEVEL_BLUEPRINTS[weakestLevel.key] || PUSMENDIK_LEVEL_BLUEPRINTS.level_0;
  const targetJenjang: StandardJenjang =
    scopeJenjang !== 'SEMUA'
      ? scopeJenjang
      : activeMapel === 'Bahasa Inggris'
      ? 'SMA/SMK'
      : 'SMP';

  return {
    total: scoped.length,
    mapelCounts: { bindo: bindoAll.length, mtk: mtkAll.length, bing: bingAll.length },
    levelCoverage,
    elemenCoverage,
    typeCoverage,
    stimulusCoverage,
    pusmendikMix: {
      pgPct: Math.round((pgCount / scopedSafe) * 100),
      mcmaPct: Math.round((mcmaCount / scopedSafe) * 100),
      katPct: Math.round((katCount / scopedSafe) * 100),
      stimPct: Math.round((stimCount / scopedSafe) * 100),
    },
    readinessPct,
    topGap: {
      mapel: activeMapel,
      jenjang: targetJenjang,
      level_code: weakestLevel.key,
      level_label: weakestLevel.label,
      elemen: weakestElem,
      question_type: weakestType,
      stimulus_type: weakestStim,
      reason: `Prioritas tertinggi: ${activeMapel} (${targetJenjang}) • ${weakestLevel.label} (${mapelLevelCounts[0]?.count || 0}/${TARGET_PER_LEVEL} butir) • Elemen ${weakestElem} • Format ${weakestType.toUpperCase()}`,
      difficultyGuide: `${blueprint.cognitiveDepth} Stimulus: ${blueprint.stimulusGuide}`,
    },
  };
}

/**
 * Generate a rich, curriculum-aligned question draft based on the bank's mapped gaps,
 * Pusmendik TKA level/jenjang characteristics, and a variant seed so repeated clicks yield distinct items.
 */
export function generateAnalystDraftQuestion(
  questions: any[],
  preferredMapel: 'Semua' | StandardMapel = 'Semua',
  variantCounter = 0,
  preferredJenjang: StandardJenjang = 'SEMUA'
): AnalystGeneratedDraft {
  const analysis = analyzeQuestionBank(questions, preferredMapel, preferredJenjang);
  const gap = analysis.topGap;
  const activeJenjang: StandardJenjang =
    preferredJenjang !== 'SEMUA' ? preferredJenjang : gap.jenjang;
  const v = (variantCounter % 3) + 1;

  if (gap.mapel === 'Bahasa Inggris') {
    const englishContexts = [
      {
        elemen: 'Reading Comprehension',
        title: 'School Green Library Corner',
        body: 'Every Wednesday afternoon, students in the English Club gather at the Green Library Corner to exchange storybooks and write short book reviews. To reduce paper waste, each student submits their review on a reusable wooden board placed beside the reading shelf. The best review of the month earns two extra borrowing vouchers.',
        qPg: 'Why do students write their book reviews on a reusable wooden board?',
        optPg: [
          'To help reduce paper waste in the library corner.',
          'Because the school ran out of storybooks to read.',
          'To replace Wednesday afternoon English Club meetings.',
          'Because extra borrowing vouchers are only for teachers.',
        ],
        ansPg: 0,
        qMcma: 'Choose TWO statements that match the passage about the Green Library Corner!',
        optMcma: [
          'English Club students meet every Wednesday afternoon to exchange storybooks.',
          'The best monthly book review receives two extra borrowing vouchers.',
          'Students must throw away their wooden boards after each meeting.',
          'Book reviews are only written during weekend holidays.',
        ],
        ansMcma: [0, 1],
        qKat: 'Determine whether each statement below is TRUE (BENAR) or FALSE (SALAH) based on the text!',
        optKat: [
          'The Green Library Corner activity takes place every Wednesday afternoon.',
          'Each student prints ten copies of their book review on new paper.',
          'Reusable wooden boards are placed beside the reading shelf.',
        ],
        ansKat: [true, false, true],
        hint: 'Focus on the second sentence ("To reduce paper waste...") and the reward mentioned in the final sentence.',
        exp: 'The passage explicitly states the reusable wooden board is used to reduce paper waste, and the best review receives two extra borrowing vouchers.',
      },
      {
        elemen: 'Functional & Multimodal Text',
        title: 'Announcement: Science & English Fair',
        body: 'Attention all students! Our school will hold an Annual Science & English Fair on Saturday, November 14, from 08:30 to 13:00 in the Main Hall. Participants joining the Storytelling Booth must register at the Student Council desk no later than Tuesday afternoon. Visitors are encouraged to bring reusable water bottles.',
        qPg: 'When is the deadline for Storytelling Booth registration?',
        optPg: [
          'No later than Tuesday afternoon.',
          'Saturday morning at 08:30.',
          'After 13:00 in the Main Hall.',
          'Sunday afternoon after the fair.',
        ],
        ansPg: 0,
        qMcma: 'Select TWO accurate details from the Science & English Fair announcement!',
        optMcma: [
          'The event runs from 08:30 to 13:00 in the Main Hall on Saturday.',
          'Visitors are encouraged to bring reusable water bottles.',
          'Storytelling Booth registration happens inside the Main Hall on Saturday.',
          'Only science teachers are allowed to attend the fair.',
        ],
        ansMcma: [0, 1],
        qKat: 'Decide whether each statement is TRUE (BENAR) or FALSE (SALAH) according to the announcement!',
        optKat: [
          'The fair lasts for four and a half hours in the Main Hall.',
          'Registration for the Storytelling Booth closes on Saturday morning.',
          'The Student Council desk handles Storytelling Booth registration.',
        ],
        ansKat: [true, false, true],
        hint: 'Check the registration deadline ("no later than Tuesday afternoon") and calculate the duration between 08:30 and 13:00.',
        exp: '08:30 to 13:00 is 4.5 hours, and registration closes on Tuesday afternoon at the Student Council desk.',
      },
      {
        elemen: 'Vocabulary & Grammar',
        title: 'Healthy Morning Routine',
        body: 'Before walking to school, Rafi always checks his backpack carefully. Yesterday, he forgot his umbrella, so he got caught in a sudden drizzle. Since then, he has kept a compact raincoat inside the side pocket so he stays dry even when the weather changes unexpectedly.',
        qPg: 'What does the word "compact" most nearly mean in the text?',
        optPg: [
          'Small and easy to pack into a pocket.',
          'Very heavy and difficult to carry.',
          'Made of glass and easily broken.',
          'Brightly decorated with large posters.',
        ],
        ansPg: 0,
        qMcma: 'Choose TWO statements that accurately reflect Rafi’s habit and word meaning in the passage!',
        optMcma: [
          'Rafi keeps a small raincoat in his backpack pocket after getting caught in the rain.',
          'The phrase "unexpectedly" refers to weather that changes suddenly without warning.',
          'Rafi stopped walking to school every day after yesterday.',
          'The raincoat is too large to fit inside any part of the backpack.',
        ],
        ansMcma: [0, 1],
        qKat: 'Determine whether each statement is TRUE (BENAR) or FALSE (SALAH) based on the passage!',
        optKat: [
          'Rafi learned from forgetting his umbrella yesterday.',
          'Rafi puts the raincoat inside the side pocket of his backpack.',
          'The weather yesterday stayed sunny all day long.',
        ],
        ansKat: [true, true, false],
        hint: 'Look at where Rafi stores the raincoat ("inside the side pocket") to infer the meaning of "compact".',
        exp: 'Because the raincoat fits in a backpack side pocket, "compact" means small and easy to pack; yesterday had a sudden drizzle.',
      },
    ];

    const chosen =
      englishContexts.find((c) => c.elemen === gap.elemen) ||
      englishContexts[(v - 1) % englishContexts.length];

    return {
      mapel: 'Bahasa Inggris',
      jenjang: activeJenjang,
      elemen: chosen.elemen,
      sub_elemen:
        gap.level_code === 'mahir'
          ? 'Critical Evaluation & Inference'
          : gap.level_code === 'cakap'
          ? 'Inferential Meaning & Discourse'
          : 'Literal Comprehension & Context Clues',
      level_code: gap.level_code,
      question_type: gap.question_type,
      competency_indicator:
        gap.question_type === 'pgk_kategori'
          ? `Evaluating statements in ${chosen.elemen} (${activeJenjang})`
          : gap.question_type === 'pgk_mcma'
          ? `Identifying two accurate key ideas in ${chosen.elemen} (${activeJenjang})`
          : `Determining explicit meaning and inference in ${chosen.elemen} (${activeJenjang})`,
      stimulus_type: 'text',
      stimulus_data: {
        title: chosen.title,
        body: chosen.body,
        ...(gap.question_type === 'pgk_kategori'
          ? { kategori_labels: ['True', 'False'] }
          : {}),
      },
      question_text:
        gap.question_type === 'pgk_kategori'
          ? chosen.qKat
          : gap.question_type === 'pgk_mcma'
          ? chosen.qMcma
          : chosen.qPg,
      options_json:
        gap.question_type === 'pgk_kategori'
          ? chosen.optKat
          : gap.question_type === 'pgk_mcma'
          ? chosen.optMcma
          : activeJenjang === 'SMA/SMK' && chosen.optPg.length === 4
          ? [...chosen.optPg, 'All options contradict the main idea of the passage.']
          : chosen.optPg,
      correct_answer:
        gap.question_type === 'pgk_kategori'
          ? chosen.ansKat
          : gap.question_type === 'pgk_mcma'
          ? chosen.ansMcma
          : chosen.ansPg,
      hint_text: chosen.hint,
      explanation_text: chosen.exp,
      analystNote: `${gap.reason} | Karakteristik level ${gap.level_label}: ${gap.difficultyGuide}`,
    };
  }

  if (gap.mapel === 'Matematika') {
    if (gap.level_code === 'mahir') {
      const hargaUnit = 6000 + v * 1000;
      const hargaPaket = hargaUnit * 5 - 4000;
      const hemat = hargaUnit * 6 - (hargaPaket + hargaUnit);
      if (gap.question_type === 'pgk_kategori') {
        return {
          mapel: 'Matematika',
          jenjang: activeJenjang,
          elemen: 'Geometri dan Pengukuran',
          sub_elemen: 'Kecepatan, Jarak, dan Optimasi Waktu',
          level_code: 'mahir',
          question_type: 'pgk_kategori',
          competency_indicator:
            'Mengevaluasi pernyataan hubungan jarak, kecepatan, dan waktu tempuh dua kendaraan',
          stimulus_type: 'table',
          stimulus_data: {
            title: 'Catatan Perjalanan Sepeda Santai Pacitan',
            headers: ['Peserta', 'Kecepatan Rata-rata', 'Waktu Tempuh'],
            rows: [
              ['Riko', `${12 + v * 2} km/jam`, '2 jam'],
              ['Dina', `${15 + v * 2} km/jam`, '2 jam'],
            ],
          },
          question_text:
            'Tentukan BENAR atau SALAH setiap pernyataan berikut berdasarkan tabel di atas!',
          options_json: [
            `Jarak yang ditempuh Riko selama 2 jam adalah ${(12 + v * 2) * 2} km.`,
            `Dina menempuh jarak lebih pendek dibandingkan Riko.`,
            `Selisih jarak tempuh Dina dan Riko setelah 2 jam adalah 6 km.`,
          ],
          correct_answer: [true, false, true],
          hint_text: 'Gunakan rumus Jarak = Kecepatan × Waktu untuk masing-masing peserta.',
          explanation_text: `Jarak Riko = ${(12 + v * 2) * 2} km, jarak Dina = ${(15 + v * 2) * 2} km, selisihnya tepat 6 km.`,
          analystNote: `${gap.reason} | Karakteristik level ${gap.level_label}: ${gap.difficultyGuide}`,
        };
      }
      return {
        mapel: 'Matematika',
        jenjang: activeJenjang,
        elemen: gap.elemen,
        sub_elemen: 'Evaluasi Masalah Multi-Langkah',
        level_code: 'mahir',
        question_type: gap.question_type === 'pgk_mcma' ? 'pgk_mcma' : 'pg_tunggal',
        competency_indicator: 'Mengevaluasi pilihan paket paling hemat berdasarkan tabel harga',
        stimulus_type: 'table',
        stimulus_data: {
          title: `Promo Koperasi Tunas Karya (Varian ${v})`,
          headers: ['Paket', 'Isi', 'Harga'],
          rows: [
            ['Satuan', '1 Buku Tulis', `Rp${hargaUnit.toLocaleString('id-ID')}`],
            ['Paket Hemat 5', '5 Buku Tulis', `Rp${hargaPaket.toLocaleString('id-ID')}`],
          ],
        },
        question_text:
          gap.question_type === 'pgk_mcma'
            ? 'Pilihlah DUA pernyataan yang benar mengenai pembelian 6 buku tulis berdasarkan tabel promo di atas!'
            : 'Jika Sinta membeli 1 Paket Hemat 5 dan 1 buku satuan, berapa rupiah yang dihemat dibandingkan membeli 6 buku satuan?',
        options_json:
          gap.question_type === 'pgk_mcma'
            ? [
                `Membeli 1 Paket Hemat 5 + 1 satuan menghemat Rp${hemat.toLocaleString('id-ID')}.`,
                `Harga 6 buku satuan adalah Rp${(hargaUnit * 6).toLocaleString('id-ID')}.`,
                `Harga Paket Hemat 5 sama mahalnya dengan 5 buku satuan.`,
                `Total biaya 1 Paket Hemat 5 + 1 satuan adalah Rp${(hargaPaket + hargaUnit + 2000).toLocaleString('id-ID')}.`,
              ]
            : [
                `Rp${hemat.toLocaleString('id-ID')}`,
                `Rp${(hemat + 1000).toLocaleString('id-ID')}`,
                `Rp${(hemat + 2500).toLocaleString('id-ID')}`,
                `Rp2.000`,
              ],
        correct_answer: gap.question_type === 'pgk_mcma' ? [0, 1] : 0,
        hint_text: 'Hitung total harga 6 satuan lalu bandingkan dengan harga 1 Paket Hemat 5 + 1 satuan.',
        explanation_text: `6 satuan = Rp${(hargaUnit * 6).toLocaleString('id-ID')}; Paket 5 + 1 satuan = Rp${(hargaPaket + hargaUnit).toLocaleString('id-ID')}; hemat Rp${hemat.toLocaleString('id-ID')}.`,
        analystNote: `${gap.reason} | Karakteristik level ${gap.level_label}: ${gap.difficultyGuide}`,
      };
    }

    // Matematika Cakap/SMP: pemodelan aljabar linear & perbandingan berbalik nilai ala Pusmendik SMP
    if (gap.level_code === 'cakap' && (activeJenjang === 'SMP' || activeJenjang === 'SMA/SMK')) {
      const baseFee = 10000 + v * 2000;
      const ratePerKm = 3000 + v * 500;
      const budget = baseFee + ratePerKm * 6;
      return {
        mapel: 'Matematika',
        jenjang: activeJenjang,
        elemen: 'Aljabar & Perbandingan',
        sub_elemen: `Model Pertidaksamaan Linear (${activeJenjang})`,
        level_code: 'cakap',
        question_type: gap.question_type,
        competency_indicator: 'Memodelkan dan mengevaluasi pertidaksamaan linear dari konteks tarif bertingkat',
        stimulus_type: 'text',
        stimulus_data: {
          title: `Tarif Jasa Kurir Lokal (Varian ${v})`,
          body: `Sebuah layanan kurir sekolah menetapkan biaya tetap pemesanan sebesar Rp${baseFee.toLocaleString('id-ID')} ditambah biaya pengantaran Rp${ratePerKm.toLocaleString('id-ID')} per kilometer. Seorang pelanggan memiliki anggaran paling banyak Rp${budget.toLocaleString('id-ID')} untuk satu kali pengantaran.`,
          ...(gap.question_type === 'pgk_kategori' ? { kategori_labels: ['Benar', 'Salah'] } : {}),
        },
        question_text:
          gap.question_type === 'pgk_kategori'
            ? 'Tentukan BENAR atau SALAH setiap pernyataan berikut mengenai batasan jarak pengantaran!'
            : gap.question_type === 'pgk_mcma'
            ? 'Pilihlah DUA pernyataan yang benar mengenai model matematis biaya kurir tersebut!'
            : 'Berapakah jarak maksimum (km) yang dapat dipilih pelanggan agar biaya tidak melebihi anggaran?',
        options_json:
          gap.question_type === 'pgk_kategori'
            ? [
                `Jika x menyatakan jarak (km), model pertidaksamaannya adalah ${ratePerKm}x + ${baseFee} ≤ ${budget}.`,
                `Jarak pengantaran sejauh 7 km masih mencukupi anggaran pelanggan.`,
                `Jarak maksimum yang dapat dipilih pelanggan adalah tepat 6 km.`,
              ]
            : gap.question_type === 'pgk_mcma'
            ? [
                `Pertidaksamaan yang memodelkan kondisi tersebut adalah ${ratePerKm}x + ${baseFee} ≤ ${budget}.`,
                `Jarak tempuh maksimum yang dapat ditempuh adalah 6 km.`,
                `Setiap penambahan 1 km jarak akan menambah biaya sebesar Rp${(baseFee + ratePerKm).toLocaleString('id-ID')}.`,
                `Anggaran pelanggan masih cukup untuk jarak sejauh 8 km.`,
              ]
            : ['6 km', '5 km', '7 km', '8 km'],
        correct_answer:
          gap.question_type === 'pgk_kategori'
            ? [true, false, true]
            : gap.question_type === 'pgk_mcma'
            ? [0, 1]
            : 0,
        hint_text: 'Kurangi anggaran dengan biaya tetap pemesanan terlebih dahulu, lalu bagi dengan tarif per kilometer.',
        explanation_text: `Sisa anggaran untuk jarak = Rp${budget.toLocaleString('id-ID')} - Rp${baseFee.toLocaleString('id-ID')} = Rp${(budget - baseFee).toLocaleString('id-ID')}, sehingga x ≤ (${budget - baseFee})/${ratePerKm} = 6 km.`,
        analystNote: `${gap.reason} | Karakteristik level ${gap.level_label}: ${gap.difficultyGuide}`,
      };
    }

    // Matematika level lainnya (intervensi / level_0 / level_1_2)
    const a = 20 + v * 10;
    const b = 30 + v * 10;
    const c = 10 + v * 10;
    const d = 40 + v * 10;
    const avg = (a + b + c + d) / 4;
    return {
      mapel: 'Matematika',
      jenjang: activeJenjang,
      elemen: gap.elemen,
      sub_elemen:
        gap.level_code === 'intervensi'
          ? 'Konsep Dasar & Operasi Hitung'
          : gap.level_code === 'level_0'
          ? 'Pemahaman Konsep Inti'
          : gap.level_code === 'level_1_2'
          ? 'Interpretasi Data & Perbandingan'
          : 'Penalaran Terstandar TKA',
      level_code: gap.level_code,
      question_type: gap.question_type,
      competency_indicator:
        gap.level_code === 'cakap'
          ? 'Menghitung rata-rata dan selisih data dari diagram batang'
          : 'Menafsirkan informasi dan perbandingan nilai pada sajian data',
      stimulus_type: 'chart',
      stimulus_data: {
        title: `Data Pengunjung Pojok Baca Sekolah (Minggu ${v})`,
        unit: 'siswa',
        bars: [
          { label: 'Senin', value: a },
          { label: 'Selasa', value: b },
          { label: 'Rabu', value: c },
          { label: 'Kamis', value: d },
        ],
      },
      question_text:
        gap.question_type === 'pgk_kategori'
          ? 'Tentukan BENAR atau SALAH setiap pernyataan berikut berdasarkan diagram batang di atas!'
          : gap.question_type === 'pgk_mcma'
          ? 'Pilihlah DUA pernyataan yang sesuai dengan diagram batang pengunjung pojok baca di atas!'
          : 'Berapakah rata-rata pengunjung pojok baca setiap hari dari Senin hingga Kamis?',
      options_json:
        gap.question_type === 'pgk_kategori'
          ? [
              `Pengunjung paling banyak terjadi pada hari Kamis yaitu ${d} siswa.`,
              `Selisih pengunjung hari Kamis dan Rabu adalah ${d - c + 5} siswa.`,
              `Jumlah seluruh pengunjung selama 4 hari adalah ${a + b + c + d} siswa.`,
            ]
          : gap.question_type === 'pgk_mcma'
          ? [
              `Total pengunjung dari Senin sampai Kamis adalah ${a + b + c + d} siswa.`,
              `Rata-rata pengunjung per hari adalah ${avg} siswa.`,
              `Hari Rabu memiliki pengunjung lebih banyak daripada hari Selasa.`,
              `Selisih hari Kamis dan Senin adalah ${d - a + 10} siswa.`,
            ]
          : [`${avg} siswa`, `${avg - 5} siswa`, `${avg + 5} siswa`, `${d} siswa`],
      correct_answer:
        gap.question_type === 'pgk_kategori'
          ? [true, false, true]
          : gap.question_type === 'pgk_mcma'
          ? [0, 1]
          : 0,
      hint_text: 'Perhatikan tinggi setiap batang dan jumlahkan nilainya sebelum dibagi 4 hari.',
      explanation_text: `Total = ${a} + ${b} + ${c} + ${d} = ${a + b + c + d} siswa; rata-rata = ${avg} siswa.`,
      analystNote: `${gap.reason} | Karakteristik level ${gap.level_label}: ${gap.difficultyGuide}`,
    };
  }

  // Bahasa Indonesia analyst blueprint matched to weakest level / elemen / format / jenjang
  const contexts = [
    {
      elemen: 'Teks Informasi',
      title: 'Kebun Bibit Sekolah Ramah Lingkungan',
      body: 'Siswa kelas VI SD Nusantara merawat kebun bibit tanaman obat di sudut halaman sekolah. Setiap pagi, regu piket menyiram tanaman menggunakan air tampungan hujan agar lebih hemat air bersih. Hasil panen jahe dan kunyit dimanfaatkan untuk membuat minuman sehat saat kegiatan Jumat Bersih.',
      qPg: 'Mengapa siswa menggunakan air tampungan hujan untuk menyiram kebun bibit?',
      optPg: [
        'Agar lebih hemat penggunaan air bersih.',
        'Karena tanaman obat tidak boleh terkena air sumur.',
        'Agar jahe dan kunyit cepat dipanen setiap hari.',
        'Karena tidak ada saluran air di sekolah.',
      ],
      ansPg: 0,
      qMcma: 'Pilihlah DUA pernyataan yang sesuai dengan teks Kebun Bibit Sekolah di atas!',
      optMcma: [
        'Regu piket menyiram tanaman pada pagi hari memakai air tampungan hujan.',
        'Seluruh siswa kelas I hingga VI wajib menjual jahe ke pasar.',
        'Hasil panen dimanfaatkan menjadi minuman sehat saat Jumat Bersih.',
      ],
      ansMcma: [0, 2],
      qKat: 'Tentukan BENAR atau SALAH setiap pernyataan berikut berdasarkan teks!',
      optKat: [
        'Kebun bibit tanaman obat dirawat oleh siswa kelas VI.',
        'Minuman sehat dari hasil panen dibagikan setiap hari Senin.',
        'Penggunaan air tampungan hujan membantu menghemat air bersih.',
      ],
      ansKat: [true, false, true],
      hint: 'Perhatikan kalimat kedua tentang alasan penggunaan air hujan dan kalimat ketiga tentang pemanfaatan panen.',
      exp: 'Air tampungan hujan dipakai untuk menghemat air bersih, dan panen jahe/kunyit diolah saat Jumat Bersih.',
    },
    {
      elemen: 'Teks Fiksi',
      title: 'Sepeda Pinjaman untuk Bimo',
      body: 'Rantai sepeda Bimo putus tepat di depan gerbang sekolah padahal ia harus mengantar buku tugas ke rumah Nenek. Melihat Bimo kebingungan, Taufik segera meminjamkan sepedanya sambil menawarkan diri membantu memperbaiki rantai sepeda Bimo sepulang sekolah. Bimo merasa sangat terbantu dan berjanji menjaga sepeda Taufik dengan hati-hati.',
      qPg: 'Nilai teladan apa yang ditunjukkan oleh tokoh Taufik dalam cerita tersebut?',
      optPg: [
        'Suka menolong teman yang sedang kesulitan.',
        'Suka memamerkan sepeda barunya di sekolah.',
        'Selalu menunda perbaikan sepeda yang rusak.',
        'Enggan meminjamkan barang milik pribadi.',
      ],
      ansPg: 0,
      qMcma: 'Pilihlah DUA sikap baik yang tampak dalam cerita Sepeda Pinjaman untuk Bimo!',
      optMcma: [
        'Taufik tulus membantu teman yang mengalami kesulitan.',
        'Bimo bertanggung jawab menjaga barang pinjaman dengan hati-hati.',
        'Bimo meninggalkan sepedanya tanpa memberi tahu siapa pun.',
      ],
      ansMcma: [0, 1],
      qKat: 'Tentukan BENAR atau SALAH setiap pernyataan berikut berdasarkan cerita!',
      optKat: [
        'Taufik meminjamkan sepedanya karena melihat Bimo kebingungan.',
        'Rantai sepeda Bimo putus saat sudah tiba di rumah Nenek.',
        'Bimo berjanji menjaga sepeda Taufik dengan hati-hati.',
      ],
      ansKat: [true, false, true],
      hint: 'Cek lokasi kejadian putusnya rantai sepeda pada kalimat pertama dan sikap kedua tokoh.',
      exp: 'Rantai sepeda putus di depan gerbang sekolah (bukan rumah Nenek); Taufik suka menolong dan Bimo bertanggung jawab.',
    },
  ];

  const chosen =
    contexts.find((c) => c.elemen === gap.elemen) || contexts[(v - 1) % contexts.length];

  return {
    mapel: 'Bahasa Indonesia',
    jenjang: activeJenjang,
    elemen: chosen.elemen,
    sub_elemen:
      gap.level_code === 'mahir'
        ? 'Evaluasi dan Apresiasi Teks'
        : gap.level_code === 'cakap'
        ? 'Penalaran Inferensial'
        : 'Pemahaman Tekstual',
    level_code: gap.level_code,
    question_type: gap.question_type,
    competency_indicator:
      gap.question_type === 'pgk_kategori'
        ? `Menilai kesesuaian pernyataan pada ${chosen.elemen} (${activeJenjang})`
        : gap.question_type === 'pgk_mcma'
        ? `Menyimpulkan dua gagasan/peristiwa tepat dari ${chosen.elemen} (${activeJenjang})`
        : `Menentukan informasi dan simpulan tepat pada ${chosen.elemen} (${activeJenjang})`,
    stimulus_type: 'text',
    stimulus_data: {
      title: chosen.title,
      body: chosen.body,
      ...(gap.question_type === 'pgk_kategori'
        ? {
            kategori_labels:
              gap.level_code === 'cakap' || gap.level_code === 'mahir'
                ? ['Tepat', 'Tidak Tepat']
                : ['Benar', 'Salah'],
          }
        : {}),
    },
    question_text:
      gap.question_type === 'pgk_kategori'
        ? gap.level_code === 'cakap' || gap.level_code === 'mahir'
          ? 'Tentukan Tepat atau Tidak Tepat setiap pernyataan berikut berdasarkan teks!'
          : chosen.qKat
        : gap.question_type === 'pgk_mcma'
        ? chosen.qMcma
        : chosen.qPg,
    options_json:
      gap.question_type === 'pgk_kategori'
        ? chosen.optKat
        : gap.question_type === 'pgk_mcma'
        ? chosen.optMcma
        : chosen.optPg,
    correct_answer:
      gap.question_type === 'pgk_kategori'
        ? chosen.ansKat
        : gap.question_type === 'pgk_mcma'
        ? chosen.ansMcma
        : chosen.ansPg,
    hint_text: chosen.hint,
    explanation_text: chosen.exp,
    analystNote: `${gap.reason} | Karakteristik level ${gap.level_label}: ${gap.difficultyGuide}`,
  };
}
