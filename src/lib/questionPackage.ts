import { type CognitiveLevelKey, COGNITIVE_LEVELS, normalizeLevelCode } from './cognitiveAnalysis';

export interface NormalizedQuestion {
  id: string;
  db_question_id?: string | null;
  mapel: string;
  jenjang?: string;
  elemen: string;
  sub_elemen: string;
  level_code: CognitiveLevelKey;
  question_type: 'pg_tunggal' | 'pgk_mcma' | 'pgk_kategori';
  competency_indicator: string;
  stimulus_type: string;
  stimulus_content?: any;
  stimulus_data?: any;
  question_text: string;
  options_json: string[];
  correct_answer: any;
  hint_text?: string;
  explanation_text?: string;
  is_variant?: boolean;
  context_key?: string;
  original_order?: number;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(val: unknown): val is string {
  return typeof val === 'string' && UUID_REGEX.test(val);
}

/** Extract clean text + optional embedded image URLs (`[IMG:https://...]`) from an option string. */
export function parseOptionContent(raw: unknown): { text: string; images: string[] } {
  const str = String(raw || '');
  const images: string[] = [];
  const cleanedText = str
    .replace(/\[IMG:(https?:\/\/[^\]]+)\]/gi, (_, url) => {
      images.push(url.trim());
      return '';
    })
    .replace(/\s+/g, ' ')
    .trim();
  return { text: cleanedText, images };
}

/** Resolve the two semantic category button labels (`[trueLabel, falseLabel]`) for a PGK Kategori item. */
export function extractKategoriLabels(question: {
  question_text?: string;
  stimulus_content?: any;
  stimulus_data?: any;
}): [string, string] {
  const payload = question?.stimulus_content || question?.stimulus_data;
  if (Array.isArray(payload?.kategori_labels) && payload.kategori_labels.length >= 2) {
    return [String(payload.kategori_labels[0]), String(payload.kategori_labels[1])];
  }
  const q = (question?.question_text || '').toLowerCase();
  if (q.includes('setuju atau tidak setuju')) return ['Setuju', 'Tidak Setuju'];
  if (q.includes('tepat atau tidak tepat')) return ['Tepat', 'Tidak Tepat'];
  if (q.includes('sesuai atau tidak sesuai')) return ['Sesuai', 'Tidak Sesuai'];
  if (q.includes('mungkin atau tidak mungkin')) return ['Mungkin', 'Tidak Mungkin'];
  if (q.includes('fungsi atau bukan fungsi')) return ['Fungsi', 'Bukan Fungsi'];
  if (q.includes('bisa ditanami') && q.includes('tidak bisa ditanami')) {
    return ['Bisa Ditanami', 'Tidak Bisa'];
  }
  if (q.includes('similarity or difference') || q.includes('similarities or differences')) {
    return ['Similarity', 'Difference'];
  }
  if (q.includes('preparation or breaks')) return ['Preparation', 'Breaks'];
  if (q.includes('conservation or relaxation')) return ['Conservation', 'Relaxation'];
  if (q.includes('time management or self management')) {
    return ['Time Management', 'Self Management'];
  }
  if (q.includes('short-term') && q.includes('long-term')) {
    return ['Short-term', 'Long-term'];
  }
  return ['Benar', 'Salah'];
}

/** Compute deterministic 32-bit seed from a string key. */
export function hashStringToSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministic PRNG (Mulberry32) for repeatable per-student randomization. */
export function createRng(seedStr: string): () => number {
  let state = hashStringToSeed(seedStr) || 1;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Return a deterministically shuffled copy of an array. */
export function seededShuffle<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Shuffle options and remap correct_answer indices accurately per question type. */
export function permuteQuestionOptions(
  q: NormalizedQuestion,
  rng: () => number
): NormalizedQuestion {
  const opts = Array.isArray(q.options_json) ? [...q.options_json] : [];
  if (opts.length <= 1) return q;

  const indices = opts.map((_, idx) => idx);
  const permuted = seededShuffle(indices, rng);
  const newOptions = permuted.map((oldIdx) => opts[oldIdx]);

  let newCorrect = q.correct_answer;
  if (q.question_type === 'pg_tunggal') {
    const oldCorrect = Number(q.correct_answer);
    const mapped = permuted.indexOf(oldCorrect);
    newCorrect = mapped >= 0 ? mapped : 0;
  } else if (q.question_type === 'pgk_mcma') {
    const oldSet = new Set((Array.isArray(q.correct_answer) ? q.correct_answer : []).map(Number));
    newCorrect = permuted
      .map((oldIdx, newIdx) => (oldSet.has(oldIdx) ? newIdx : -1))
      .filter((idx) => idx >= 0);
  } else if (q.question_type === 'pgk_kategori') {
    const oldArr = Array.isArray(q.correct_answer) ? q.correct_answer : [];
    newCorrect = permuted.map((oldIdx) => Boolean(oldArr[oldIdx]));
  }

  return {
    ...q,
    options_json: newOptions,
    correct_answer: newCorrect,
  };
}

/** Normalize raw DB or template questions so both Exam and Drill portals share one schema. */
export function normalizeQuestion(raw: any, fallbackIndex: number): NormalizedQuestion {
  const stimulusSources = [raw.stimulus_payload, raw.stimulus_data, raw.stimulus_content]
    .filter((value: any) => value && typeof value === 'object' && !Array.isArray(value));
  const stimPayload = stimulusSources.length
    ? Object.assign({}, ...stimulusSources)
    : raw.stimulus_content ?? raw.stimulus_data ?? raw.stimulus_payload ?? null;
  const rawId = raw.id ? String(raw.id) : `q-${fallbackIndex}`;
  const dbUuid = isUuid(raw.db_question_id)
    ? raw.db_question_id
    : isUuid(raw.id)
    ? raw.id
    : null;

  const fallbackElemen =
    raw.mapel === 'Matematika'
      ? 'Bilangan'
      : raw.mapel === 'Bahasa Inggris'
      ? 'Reading Comprehension'
      : 'Teks Informasi';

  return {
    id: rawId,
    db_question_id: dbUuid,
    mapel: raw.mapel || 'Bahasa Indonesia',
    jenjang: raw.jenjang ? String(raw.jenjang) : undefined,
    elemen: raw.elemen || fallbackElemen,
    sub_elemen: raw.sub_elemen || '',
    level_code: normalizeLevelCode(raw.level_code),
    question_type: raw.question_type || 'pg_tunggal',
    competency_indicator: raw.competency_indicator || raw.competency || 'Pemahaman kompetensi TKA',
    stimulus_type: raw.stimulus_type || 'none',
    stimulus_content: stimPayload,
    stimulus_data: stimPayload,
    question_text: raw.question_text || '',
    options_json: Array.isArray(raw.options_json) ? raw.options_json : [],
    correct_answer: raw.correct_answer,
    hint_text: raw.hint_text || '',
    explanation_text: raw.explanation_text || '',
    is_variant: Boolean(raw.is_variant),
    context_key: raw.linked_group_id
      ? `linked:${raw.linked_group_id}`
      : raw.context_key || undefined,
    original_order:
      typeof raw.linked_order === 'number' && raw.linked_group_id
        ? raw.linked_order
        : typeof raw.original_order === 'number'
        ? raw.original_order
        : fallbackIndex,
  };
}

/**
 * Derive a stable context grouping key from a question's stimulus so questions
 * sharing the same reading passage, table, chart, or image stay grouped together.
 */
export function getQuestionContextKey(q: NormalizedQuestion): string {
  if (q.context_key) return q.context_key;
  if (!q.stimulus_type || q.stimulus_type === 'none' || !q.stimulus_content) {
    return `solo:${q.id}`;
  }
  const c = q.stimulus_content;
  if (typeof c === 'string') {
    return `ctx:${hashStringToSeed(c.slice(0, 180))}`;
  }
  const title = String(c.title || c.judul || '').trim();
  const body = String(c.body || c.teks || c.text || '').trim().slice(0, 160);
  const url = String(c.url || c.gambar_url || c.image_url || '').trim().slice(0, 120);
  const extra = Array.isArray(c.headers)
    ? c.headers.join('|')
    : Array.isArray(c.bars)
    ? c.bars.map((b: any) => b.label).join('|')
    : '';
  const sig = `${title}|${body}|${url}|${extra}`.replace(/\s+/g, ' ').trim();
  return sig ? `ctx:${hashStringToSeed(sig)}` : `solo:${q.id}`;
}

/**
 * Build a per-student cluster ranking map and sort questions so items belonging to
 * the same context cluster remain together and preserve their original sequential order.
 */
function orderPreservingContextGroups(
  items: NormalizedQuestion[],
  rng: () => number
): NormalizedQuestion[] {
  const clusterMap = new Map<string, NormalizedQuestion[]>();
  for (const q of items) {
    const key = getQuestionContextKey(q);
    const bucket = clusterMap.get(key) || [];
    bucket.push(q);
    clusterMap.set(key, bucket);
  }

  const orderedClusters = seededShuffle(Array.from(clusterMap.values()), rng).map((group) =>
    [...group].sort((a, b) => (a.original_order ?? 0) - (b.original_order ?? 0))
  );
  return orderedClusters.flat();
}

/**
 * Sort a candidate pool using shuffled context clusters while preserving each
 * cluster's internal question sequence so multi-question stimuli are selected coherently.
 */
function sortPoolByShuffledClusters(
  pool: NormalizedQuestion[],
  clusterOrderMap: Map<string, number>
): NormalizedQuestion[] {
  return [...pool].sort((a, b) => {
    const rankA = clusterOrderMap.get(getQuestionContextKey(a)) ?? 0;
    const rankB = clusterOrderMap.get(getQuestionContextKey(b)) ?? 0;
    if (rankA !== rankB) return rankA - rankB;
    return (a.original_order ?? 0) - (b.original_order ?? 0);
  });
}

function buildClusterOrderMap(
  pool: NormalizedQuestion[],
  rng: () => number
): Map<string, number> {
  const keys = Array.from(new Set(pool.map((q) => getQuestionContextKey(q))));
  const shuffledKeys = seededShuffle(keys, rng);
  return new Map(shuffledKeys.map((k, idx) => [k, idx]));
}

/**
 * Generate parametric Matematika questions by level so each student receives
 * fresh numeric values of identical cognitive difficulty.
 */
function createMathParametricTemplates(
  level: CognitiveLevelKey,
  rng: () => number,
  seedTag: string
): NormalizedQuestion[] {
  const names = ['Dina', 'Bima', 'Sari', 'Raka', 'Lani', 'Fajar', 'Nadia', 'Bagas'];
  const name = names[Math.floor(rng() * names.length)];

  if (level === 'intervensi') {
    const a = 12 + Math.floor(rng() * 18);
    const b = 11 + Math.floor(rng() * 17);
    const ans = a + b;
    return [
      normalizeQuestion(
        {
          id: `gen-mtk-int-${seedTag}-1`,
          mapel: 'Matematika',
          elemen: 'Bilangan',
          level_code: 'intervensi',
          question_type: 'pg_tunggal',
          competency_indicator: 'Menentukan hasil penjumlahan dua bilangan cacah dua angka',
          stimulus_type: 'none',
          question_text: `${name} memiliki ${a} kelereng biru dan ${b} kelereng merah. Berapa jumlah seluruh kelereng ${name}?`,
          options_json: [`${ans} butir`, `${ans - 2} butir`, `${ans + 3} butir`, `${ans - 5} butir`],
          correct_answer: 0,
          hint_text: 'Jumlahkan bilangan satuan terlebih dahulu, lalu jumlahkan puluhannya.',
          explanation_text: `${a} + ${b} = ${ans} butir kelereng.`,
          is_variant: true,
        },
        1
      ),
      normalizeQuestion(
        {
          id: `gen-mtk-int-${seedTag}-2`,
          mapel: 'Matematika',
          elemen: 'Bilangan',
          level_code: 'intervensi',
          question_type: 'pg_tunggal',
          competency_indicator: 'Menentukan hasil pengurangan bilangan cacah dalam konteks sehari-hari',
          stimulus_type: 'none',
          question_text: `Di meja ada ${a + b} buku tulis. Sebanyak ${b} buku sudah dibagikan ke teman sekelas. Berapa sisa buku di meja?`,
          options_json: [`${a} buku`, `${a + 4} buku`, `${a - 3} buku`, `${b} buku`],
          correct_answer: 0,
          hint_text: 'Kurangkan jumlah awal dengan jumlah buku yang sudah dibagikan.',
          explanation_text: `${a + b} - ${b} = ${a} buku.`,
          is_variant: true,
        },
        2
      ),
    ];
  }

  if (level === 'level_0') {
    const packCount = 3 + Math.floor(rng() * 5);
    const perPack = 4 + Math.floor(rng() * 5);
    const extra = 2 + Math.floor(rng() * 6);
    const total = packCount * perPack + extra;
    const width = 4 + Math.floor(rng() * 6);
    const length = width + 3 + Math.floor(rng() * 5);
    const perimeter = 2 * (length + width);

    return [
      normalizeQuestion(
        {
          id: `gen-mtk-l0-${seedTag}-1`,
          mapel: 'Matematika',
          elemen: 'Bilangan',
          level_code: 'level_0',
          question_type: 'pg_tunggal',
          competency_indicator: 'Menyelesaikan operasi hitung campuran perkalian dan penjumlahan',
          stimulus_type: 'none',
          question_text: `${name} membeli ${packCount} kotak pensil. Setiap kotak berisi ${perPack} pensil, lalu guru memberi tambahan ${extra} pensil. Berapa jumlah pensil ${name} sekarang?`,
          options_json: [
            `${total} pensil`,
            `${total - extra} pensil`,
            `${packCount + perPack + extra} pensil`,
            `${total + perPack} pensil`,
          ],
          correct_answer: 0,
          hint_text: 'Kalikan banyak kotak dengan isi tiap kotak terlebih dahulu, baru tambahkan sisa pensil.',
          explanation_text: `(${packCount} × ${perPack}) + ${extra} = ${packCount * perPack} + ${extra} = ${total} pensil.`,
          is_variant: true,
        },
        3
      ),
      normalizeQuestion(
        {
          id: `gen-mtk-l0-${seedTag}-2`,
          mapel: 'Matematika',
          elemen: 'Geometri & Pengukuran',
          level_code: 'level_0',
          question_type: 'pg_tunggal',
          competency_indicator: 'Menghitung keliling bangun datar persegi panjang dari ukuran sisi',
          stimulus_type: 'none',
          question_text: `Kebun sekolah berbentuk persegi panjang dengan panjang ${length} meter dan lebar ${width} meter. Berapa meter keliling kebun tersebut?`,
          options_json: [
            `${perimeter} meter`,
            `${length + width} meter`,
            `${length * width} meter`,
            `${perimeter + 4} meter`,
          ],
          correct_answer: 0,
          hint_text: 'Keliling persegi panjang = 2 × (panjang + lebar).',
          explanation_text: `2 × (${length} + ${width}) = 2 × ${length + width} = ${perimeter} meter.`,
          is_variant: true,
        },
        4
      ),
    ];
  }

  if (level === 'level_1_2') {
    const mon = 20 + Math.floor(rng() * 15);
    const tue = 25 + Math.floor(rng() * 15);
    const wed = 15 + Math.floor(rng() * 15);
    const thu = 30 + Math.floor(rng() * 15);
    const total = mon + tue + wed + thu;
    const maxDay = Math.max(mon, tue, wed, thu);
    const minDay = Math.min(mon, tue, wed, thu);
    const diff = maxDay - minDay;

    return [
      normalizeQuestion(
        {
          id: `gen-mtk-l12-${seedTag}-1`,
          mapel: 'Matematika',
          elemen: 'Data & Ketidakpastian',
          level_code: 'level_1_2',
          question_type: 'pg_tunggal',
          competency_indicator: 'Menentukan selisih nilai tertinggi dan terendah pada diagram batang',
          stimulus_type: 'chart',
          stimulus_content: {
            title: `Pengunjung Perpustakaan Sekolah (${name} Mencatat)`,
            unit: 'siswa',
            bars: [
              { label: 'Senin', value: mon },
              { label: 'Selasa', value: tue },
              { label: 'Rabu', value: wed },
              { label: 'Kamis', value: thu },
            ],
          },
          question_text:
            'Berdasarkan grafik batang di atas, berapakah selisih pengunjung terbanyak dan tersedikit?',
          options_json: [`${diff} siswa`, `${diff + 5} siswa`, `${total} siswa`, `${minDay} siswa`],
          correct_answer: 0,
          hint_text: 'Cari batang paling tinggi dan paling rendah, lalu hitung selisihnya.',
          explanation_text: `Tertinggi ${maxDay} siswa dan terendah ${minDay} siswa. Selisih = ${maxDay} - ${minDay} = ${diff} siswa.`,
          is_variant: true,
        },
        5
      ),
      normalizeQuestion(
        {
          id: `gen-mtk-l12-${seedTag}-2`,
          mapel: 'Matematika',
          elemen: 'Data & Ketidakpastian',
          level_code: 'level_1_2',
          question_type: 'pgk_mcma',
          competency_indicator: 'Menilai dua pernyataan benar berdasarkan data tabel kunjungan',
          stimulus_type: 'table',
          stimulus_content: {
            title: 'Catatan Peminjaman Buku Kelas',
            headers: ['Hari', 'Jumlah Buku'],
            rows: [
              ['Senin', `${mon} buku`],
              ['Selasa', `${tue} buku`],
              ['Rabu', `${wed} buku`],
              ['Kamis', `${thu} buku`],
            ],
          },
          question_text: 'Pilihlah DUA pernyataan yang benar sesuai tabel di atas!',
          options_json: [
            `Total buku yang dipinjam selama 4 hari adalah ${total} buku.`,
            `Jumlah buku pada hari Kamis adalah ${thu} buku.`,
            `Jumlah peminjaman hari Senin lebih besar daripada ${mon + 10} buku.`,
            `Total peminjaman Senin dan Rabu adalah ${mon + wed + 7} buku.`,
          ],
          correct_answer: [0, 1],
          hint_text: 'Jumlahkan keempat hari lalu cocokan dengan angka pada hari Kamis.',
          explanation_text: `Total = ${mon}+${tue}+${wed}+${thu} = ${total} buku, dan hari Kamis tepat ${thu} buku.`,
          is_variant: true,
        },
        6
      ),
    ];
  }

  if (level === 'cakap') {
    const base = 10 + Math.floor(rng() * 10);
    const v1 = base * 2;
    const v2 = base * 3;
    const v3 = base * 4;
    const v4 = base * 3;
    const avg = (v1 + v2 + v3 + v4) / 4;
    const whole = 24 + Math.floor(rng() * 3) * 12;
    const partQuarter = whole / 4;
    const remain = whole - partQuarter;

    return [
      normalizeQuestion(
        {
          id: `gen-mtk-ck-${seedTag}-1`,
          mapel: 'Matematika',
          elemen: 'Data & Ketidakpastian',
          level_code: 'cakap',
          question_type: 'pg_tunggal',
          competency_indicator: 'Menghitung nilai rata-rata dari sajian diagram batang',
          stimulus_type: 'chart',
          stimulus_content: {
            title: 'Hasil Panen Kebun Sekolah (kg)',
            unit: 'kg',
            bars: [
              { label: 'Minggu 1', value: v1 },
              { label: 'Minggu 2', value: v2 },
              { label: 'Minggu 3', value: v3 },
              { label: 'Minggu 4', value: v4 },
            ],
          },
          question_text: 'Berapakah rata-rata hasil panen setiap minggu berdasarkan diagram di atas?',
          options_json: [`${avg} kg`, `${avg - 5} kg`, `${avg + 5} kg`, `${v3} kg`],
          correct_answer: 0,
          hint_text: 'Jumlahkan keempat minggu lalu bagi dengan 4.',
          explanation_text: `(${v1} + ${v2} + ${v3} + ${v4}) : 4 = ${v1 + v2 + v3 + v4} : 4 = ${avg} kg.`,
          is_variant: true,
        },
        7
      ),
      normalizeQuestion(
        {
          id: `gen-mtk-ck-${seedTag}-2`,
          mapel: 'Matematika',
          elemen: 'Bilangan',
          level_code: 'cakap',
          question_type: 'pg_tunggal',
          competency_indicator: 'Menyelesaikan masalah pecahan dalam konteks pembagian barang',
          stimulus_type: 'none',
          question_text: `${name} membawa ${whole} jeruk. Sebanyak 1/4 bagian diberikan kepada tetangga. Berapa buah sisa jeruk ${name}?`,
          options_json: [`${remain} buah`, `${partQuarter} buah`, `${remain - 4} buah`, `${whole - 2} buah`],
          correct_answer: 0,
          hint_text: 'Hitung dahulu 1/4 dari jumlah awal, lalu kurangkan dari jumlah awal.',
          explanation_text: `1/4 × ${whole} = ${partQuarter} buah. Sisa = ${whole} - ${partQuarter} = ${remain} buah.`,
          is_variant: true,
        },
        8
      ),
    ];
  }

  // mahir
  const priceSingle = 6000 + Math.floor(rng() * 4) * 1000;
  const bundlePrice = priceSingle * 5 - 3000;
  const sixSingle = priceSingle * 6;
  const bundlePlusOne = bundlePrice + priceSingle;
  const saved = sixSingle - bundlePlusOne;

  const speed = 40 + Math.floor(rng() * 3) * 10;
  const hours = 2 + Math.floor(rng() * 2);
  const dist = speed * hours;

  return [
    normalizeQuestion(
      {
        id: `gen-mtk-mh-${seedTag}-1`,
        mapel: 'Matematika',
        elemen: 'Aljabar & Perbandingan',
        level_code: 'mahir',
        question_type: 'pg_tunggal',
        competency_indicator: 'Mengevaluasi strategi pembelian paling hemat pada tabel promo',
        stimulus_type: 'table',
        stimulus_content: {
          title: 'Daftar Harga Koperasi Sekolah',
          headers: ['Pilihan Beli', 'Keterangan', 'Harga'],
          rows: [
            ['Satuan', '1 Buku Tulis', `Rp${priceSingle.toLocaleString('id-ID')}`],
            ['Paket 5', '5 Buku Tulis', `Rp${bundlePrice.toLocaleString('id-ID')}`],
          ],
        },
        question_text: `${name} membutuhkan 6 buku tulis. Berapa rupiah yang dihemat jika membeli 1 Paket 5 ditambah 1 Satuan dibandingkan membeli 6 buku satuan?`,
        options_json: [
          `Rp${saved.toLocaleString('id-ID')}`,
          `Rp${(saved + 2000).toLocaleString('id-ID')}`,
          `Rp${(saved + 1000).toLocaleString('id-ID')}`,
          `Rp1.500`,
        ],
        correct_answer: 0,
        hint_text: 'Bandingkan harga 6 satuan dengan harga (1 Paket 5 + 1 Satuan).',
        explanation_text: `6 satuan = Rp${sixSingle.toLocaleString('id-ID')}. Paket 5 + 1 satuan = Rp${bundlePlusOne.toLocaleString('id-ID')}. Hemat = Rp${saved.toLocaleString('id-ID')}.`,
        is_variant: true,
      },
      9
    ),
    normalizeQuestion(
      {
        id: `gen-mtk-mh-${seedTag}-2`,
        mapel: 'Matematika',
        elemen: 'Geometri & Pengukuran',
        level_code: 'mahir',
        question_type: 'pgk_kategori',
        competency_indicator: 'Mengevaluasi hubungan kecepatan, jarak, dan waktu tempuh',
        stimulus_type: 'text',
        stimulus_content: {
          title: 'Perjalanan Studi Wisata',
          body: `Bus sekolah melaju dengan kecepatan tetap ${speed} km/jam menuju museum selama ${hours} jam tanpa berhenti.`,
        },
        question_text: 'Tentukan BENAR atau SALAH untuk setiap pernyataan berdasarkan situasi di atas!',
        options_json: [
          `Jarak tempuh bus dari sekolah ke museum adalah ${dist} km.`,
          `Dalam 1 jam pertama, bus baru menempuh jarak ${speed + 15} km.`,
          `Jika kecepatan tetap, waktu yang diperlukan untuk setengah jarak adalah ${hours / 2} jam.`,
        ],
        correct_answer: [true, false, true],
        hint_text: 'Gunakan rumus Jarak = Kecepatan × Waktu.',
        explanation_text: `Jarak = ${speed} × ${hours} = ${dist} km (Benar); 1 jam = ${speed} km (Pernyataan 2 Salah); setengah jarak butuh ${hours / 2} jam (Benar).`,
        is_variant: true,
      },
      10
    ),
  ];
}

/** Built-in curated TKA question templates covering Bahasa Indonesia & Matematika across all 5 levels. */
const CURATED_BASE_BANK: Omit<NormalizedQuestion, 'id' | 'stimulus_data'>[] = [
  // ================= BAHASA INDONESIA =================
  {
    mapel: 'Bahasa Indonesia',
    elemen: 'Teks Sastra',
    sub_elemen: 'Informasi Tersurat',
    level_code: 'intervensi',
    question_type: 'pg_tunggal',
    competency_indicator: 'Mengidentifikasi tokoh dan tempat dalam cerita pendek sederhana',
    stimulus_type: 'text',
    stimulus_content: {
      title: 'Pagi di Kebun Kakek',
      body: 'Setiap hari Minggu pagi, Riko membantu Kakek menyiram tanaman tomat di kebun belakang rumah. Riko memakai topi kuning agar tidak kepanasan.',
    },
    question_text: 'Di manakah Riko membantu Kakek menyiram tanaman tomat?',
    options_json: ['Di kebun belakang rumah', 'Di halaman sekolah', 'Di pasar desa', 'Di tepi pantai'],
    correct_answer: 0,
    hint_text: 'Baca kembali kalimat pertama pada cerita.',
    explanation_text: 'Dalam kalimat pertama disebutkan bahwa Riko menyiram tanaman tomat di kebun belakang rumah.',
  },
  {
    mapel: 'Bahasa Indonesia',
    elemen: 'Teks Informasi',
    sub_elemen: 'Kosakata Dasar',
    level_code: 'intervensi',
    question_type: 'pg_tunggal',
    competency_indicator: 'Menemukan informasi tersurat tentang manfaat kegiatan dalam bacaan pendek',
    stimulus_type: 'text',
    stimulus_content: {
      title: 'Rajin Mencuci Tangan',
      body: 'Sebelum makan siang, Ani selalu mencuci tangan dengan sabun dan air mengalir. Kebiasaan ini membuat tangan bersih dan terhindar dari kuman penyakit.',
    },
    question_text: 'Mengapa Ani mencuci tangan sebelum makan siang?',
    options_json: [
      'Agar tangan bersih dan terhindar dari kuman',
      'Agar makanan cepat habis',
      'Karena disuruh teman bermain',
      'Agar bisa bermain air lebih lama',
    ],
    correct_answer: 0,
    hint_text: 'Perhatikan kalimat kedua tentang akibat mencuci tangan.',
    explanation_text: 'Teks menyatakan mencuci tangan membuat tangan bersih dan terhindar dari kuman penyakit.',
  },
  {
    mapel: 'Bahasa Indonesia',
    elemen: 'Teks Informasi',
    sub_elemen: 'Fakta Tersurat',
    level_code: 'intervensi',
    question_type: 'pgk_kategori',
    competency_indicator: 'Membedakan pernyataan sesuai dan tidak sesuai dengan bacaan pendek',
    stimulus_type: 'text',
    stimulus_content: {
      title: 'Kucing Peliharaan Sinta',
      body: 'Sinta memelihara seekor kucing berwarna putih bernama Milo. Milo suka makan ikan rebus dan tidur di keranjang biru.',
    },
    question_text: 'Tentukan BENAR atau SALAH pernyataan berikut sesuai bacaan!',
    options_json: [
      'Nama kucing peliharaan Sinta adalah Milo.',
      'Bulu Milo berwarna hitam polos.',
      'Milo gemar makan ikan rebus.',
    ],
    correct_answer: [true, false, true],
    hint_text: 'Cocokkan warna bulu dan makanan Milo dengan teks.',
    explanation_text: 'Milo berbulu putih, bukan hitam polos.',
  },
  {
    mapel: 'Bahasa Indonesia',
    elemen: 'Teks Informasi',
    sub_elemen: 'Ide Pokok Paragraf',
    level_code: 'level_0',
    question_type: 'pg_tunggal',
    competency_indicator: 'Menentukan ide pokok paragraf tunggal teks informasi',
    stimulus_type: 'text',
    stimulus_content: {
      title: 'Manfaat Pohon di Sekitar Sekolah',
      body: 'Pohon rindang di halaman sekolah memberikan banyak manfaat bagi warga sekolah. Daunnya yang lebat membuat udara terasa sejuk saat jam istirahat. Selain itu, akar pohon membantu menyerap air hujan agar halaman tidak tergenang.',
    },
    question_text: 'Apa gagasan utama paragraf di atas?',
    options_json: [
      'Manfaat pohon rindang di halaman sekolah',
      'Cara menanam pohon saat jam istirahat',
      'Penyebab halaman sekolah sering banjir',
      'Jenis daun yang mudah gugur di sekolah',
    ],
    correct_answer: 0,
    hint_text: 'Perhatikan kalimat pertama yang merangkum seluruh kalimat penjelas.',
    explanation_text: 'Kalimat pertama menjadi kalimat utama yang menjelaskan manfaat pohon di halaman sekolah.',
  },
  {
    mapel: 'Bahasa Indonesia',
    elemen: 'Teks Sastra',
    sub_elemen: 'Watak Tokoh',
    level_code: 'level_0',
    question_type: 'pg_tunggal',
    competency_indicator: 'Mengidentifikasi sifat tokoh berdasarkan tindakan dalam cerita',
    stimulus_type: 'text',
    stimulus_content: {
      title: 'Payung untuk Teman',
      body: 'Hujan turun deras saat pulang sekolah. Tono melihat Bayu berdiri kebingungan karena tidak membawa payung. Tono segera menghampiri dan mengajak Bayu berbagi payung sampai ke persimpangan jalan.',
    },
    question_text: 'Sifat tokoh Tono yang tampak pada cerita tersebut adalah...',
    options_json: ['Suka menolong', 'Ceroboh', 'Pemalu', 'Pemarah'],
    correct_answer: 0,
    hint_text: 'Lihat sikap Tono saat melihat Bayu tidak membawa payung.',
    explanation_text: 'Tono mau berbagi payung dengan Bayu, menunjukkan sikap suka menolong.',
  },
  {
    mapel: 'Bahasa Indonesia',
    elemen: 'Teks Informasi',
    sub_elemen: 'Makna Kata',
    level_code: 'level_0',
    question_type: 'pg_tunggal',
    competency_indicator: 'Menentukan makna kata dalam konteks kalimat sederhana',
    stimulus_type: 'text',
    stimulus_content: {
      title: 'Kerja Bakti Kampung',
      body: 'Warga bergotong royong membersihkan selokan yang tersumbat agar aliran air kembali lancar saat musim hujan.',
    },
    question_text: 'Arti kata "tersumbat" pada kalimat di atas adalah...',
    options_json: ['Tertutup atau terhalang', 'Mengalir sangat deras', 'Berubah menjadi jernih', 'Bertambah lebar'],
    correct_answer: 0,
    hint_text: 'Perhatikan kata "agar aliran air kembali lancar" sebagai petunjuk.',
    explanation_text: 'Selokan tersumbat berarti salurannya tertutup/terhalang sampah atau lumpur.',
  },
  {
    mapel: 'Bahasa Indonesia',
    elemen: 'Teks Informasi',
    sub_elemen: 'Interpretasi Tabel',
    level_code: 'level_1_2',
    question_type: 'pgk_mcma',
    competency_indicator: 'Menarik simpulan informasi dari tabel jadwal kegiatan sekolah',
    stimulus_type: 'table',
    stimulus_content: {
      title: 'Jadwal Piket Kebersihan Kelas V',
      headers: ['Hari', 'Regu', 'Tugas Utama'],
      rows: [
        ['Senin', 'Melati', 'Menyapu lantai dan merapikan buku'],
        ['Rabu', 'Mawar', 'Membersihkan kaca jendela dan papan tulis'],
        ['Jumat', 'Anggrek', 'Menyiram taman depan kelas'],
      ],
    },
    question_text: 'Pilih DUA pernyataan yang sesuai dengan tabel jadwal piket di atas!',
    options_json: [
      'Regu Mawar bertugas membersihkan kaca jendela pada hari Rabu.',
      'Pada hari Jumat, Regu Anggrek bertugas menyiram taman depan kelas.',
      'Regu Melati bertugas pada hari Jumat.',
      'Semua regu bertugas menyiram taman.',
    ],
    correct_answer: [0, 1],
    hint_text: 'Cocokkan nama regu dengan hari dan tugas pada baris masing-masing.',
    explanation_text: 'Baris 2 menyebut Regu Mawar hari Rabu, dan baris 3 menyebut Regu Anggrek hari Jumat.',
  },
  {
    mapel: 'Bahasa Indonesia',
    elemen: 'Teks Informasi',
    sub_elemen: 'Hubungan Sebab-Akibat',
    level_code: 'level_1_2',
    question_type: 'pg_tunggal',
    competency_indicator: 'Menyimpulkan hubungan sebab-akibat tersirat dalam teks informasi',
    stimulus_type: 'text',
    stimulus_content: {
      title: 'Hemat Listrik di Siang Hari',
      body: 'Sekolah mulai membuka jendela kelas lebar-lebar sejak pagi. Cahaya matahari masuk menerangi ruangan sehingga lampu ruang kelas tidak perlu dinyalakan sampai siang.',
    },
    question_text: 'Apa akibat langsung dari dibukanya jendela kelas sejak pagi?',
    options_json: [
      'Pemakaian listrik lampu kelas menjadi lebih hemat',
      'Semua siswa belajar di halaman sekolah',
      'Lampu kelas harus diganti setiap minggu',
      'Ruang kelas menjadi gelap saat siang hari',
    ],
    correct_answer: 0,
    hint_text: 'Hubungkan cahaya matahari yang masuk dengan penggunaan lampu kelas.',
    explanation_text: 'Karena ruangan terang oleh cahaya matahari, lampu tidak perlu dinyalakan sehingga listrik hemat.',
  },
  {
    mapel: 'Bahasa Indonesia',
    elemen: 'Teks Informasi',
    sub_elemen: 'Interpretasi Grafik',
    level_code: 'level_1_2',
    question_type: 'pg_tunggal',
    competency_indicator: 'Menafsirkan perbandingan data pada diagram batang bacaan',
    stimulus_type: 'chart',
    stimulus_content: {
      title: 'Jumlah Buku Terbaca Siswa Bulan Oktober',
      unit: 'buku',
      bars: [
        { label: 'Kelas 4', value: 24 },
        { label: 'Kelas 5', value: 38 },
        { label: 'Kelas 6', value: 31 },
      ],
    },
    question_text: 'Simpulan yang tepat berdasarkan grafik di atas adalah...',
    options_json: [
      'Siswa Kelas 5 membaca buku paling banyak dibandingkan Kelas 4 dan Kelas 6.',
      'Siswa Kelas 4 membaca buku lebih banyak daripada Kelas 6.',
      'Jumlah buku yang dibaca Kelas 6 lebih banyak daripada Kelas 5.',
      'Semua kelas membaca jumlah buku yang sama.',
    ],
    correct_answer: 0,
    hint_text: 'Bandingkan tinggi batang Kelas 4 (24), Kelas 5 (38), dan Kelas 6 (31).',
    explanation_text: 'Batang tertinggi adalah Kelas 5 dengan 38 buku.',
  },
  {
    mapel: 'Bahasa Indonesia',
    elemen: 'Teks Informasi',
    sub_elemen: 'Kesesuaian Pernyataan',
    level_code: 'cakap',
    question_type: 'pgk_kategori',
    competency_indicator: 'Menilai kesesuaian pernyataan (Benar/Salah) berdasarkan teks informasi',
    stimulus_type: 'text',
    stimulus_content: {
      title: 'Pelestarian Penyu di Pantai Taman',
      body: 'Konservasi penyu di Pantai Taman membantu menjaga populasi penyu yang terancam punah. Telur penyu yang ditemukan di pesisir dipindahkan ke tempat penetasan semi-alami agar aman dari predator. Setelah menetas, tukik dirawat sementara sebelum dilepasliarkan kembali ke laut lepas.',
    },
    question_text: 'Tentukan BENAR atau SALAH setiap pernyataan berikut berdasarkan teks!',
    options_json: [
      'Telur penyu dibiarkan di pasir pantai terbuka hingga menetas sendiri.',
      'Tukik dilepasliarkan kembali ke laut setelah dirawat sementara.',
      'Konservasi bertujuan menjaga populasi penyu yang terancam punah.',
    ],
    correct_answer: [false, true, true],
    hint_text: 'Perhatikan perlakuan terhadap telur penyu pada kalimat kedua.',
    explanation_text: 'Telur penyu dipindahkan ke tempat penetasan semi-alami agar aman dari predator.',
  },
  {
    mapel: 'Bahasa Indonesia',
    elemen: 'Teks Sastra',
    sub_elemen: 'Amanat & Nilai Moral',
    level_code: 'cakap',
    question_type: 'pg_tunggal',
    competency_indicator: 'Menyimpulkan amanat dan pesan tersirat cerita fiksi',
    stimulus_type: 'text',
    stimulus_content: {
      title: 'Benih Padi Milik Pak Karto',
      body: 'Ketika musim kemarau tiba, banyak petani kehabisan benih unggul. Pak Karto memilih membagikan sebagian benih simpanannya kepada tetangga agar sawah di seluruh desa tetap bisa ditanami bersama. Saat panen tiba, hama tikus tidak hanya menyerang satu petak sawah saja karena semua petak ditanami serempak.',
    },
    question_text: 'Pesan moral yang paling tepat dari cerita tersebut adalah...',
    options_json: [
      'Berbagi dan bekerja sama justru mendatangkan manfaat bagi semua pihak.',
      'Menyimpan benih sendiri lebih menguntungkan saat musim kemarau.',
      'Menanam padi sebaiknya dilakukan pada waktu yang berbeda-beda.',
      'Hama tikus hanya muncul jika petani tidak membagi hasil panen.',
    ],
    correct_answer: 0,
    hint_text: 'Perhatikan dampak positif ketika seluruh sawah ditanami serempak berkat sikap Pak Karto.',
    explanation_text: 'Tindakan berbagi Pak Karto memungkinkan tanam serempak yang melindungi seluruh desa.',
  },
  {
    mapel: 'Bahasa Indonesia',
    elemen: 'Teks Informasi',
    sub_elemen: 'Ringkasan Teks',
    level_code: 'cakap',
    question_type: 'pg_tunggal',
    competency_indicator: 'Menentukan ringkasan yang mencakup seluruh gagasan teks multi-paragraf',
    stimulus_type: 'text',
    stimulus_content: {
      title: 'Mengolah Sampah Organik Menjadi Kompos',
      body: 'Sampah sisa sayuran dan daun kering sering menumpuk di lingkungan rumah. Jika dibiarkan membusuk sembarangan, sampah tersebut dapat menimbulkan bau tidak sedap.\n\nMelalui proses pengomposan sederhana di dalam wadah tertutup, sampah organik dapat diurai menjadi pupuk alami yang menyuburkan tanaman di pekarangan.',
    },
    question_text: 'Ringkasan yang paling tepat untuk kedua paragraf tersebut adalah...',
    options_json: [
      'Sampah organik yang berpotensi menimbulkan bau dapat diolah menjadi pupuk kompos yang menyuburkan tanaman.',
      'Daun kering tidak boleh dibuang ke tempat sampah umum karena sulit terurai oleh tanah.',
      'Pupuk kompos hanya bisa dibuat dari sisa sayuran yang sudah busuk di pekarangan.',
      'Wadah tertutup digunakan agar tanaman di pekarangan tidak terkena bau sampah.',
    ],
    correct_answer: 0,
    hint_text: 'Gabungkan masalah di paragraf 1 dan solusi di paragraf 2.',
    explanation_text: 'Paragraf 1 membahas masalah penumpukan sampah organik; paragraf 2 membahas solusi menjadikannya pupuk kompos.',
  },
  {
    mapel: 'Bahasa Indonesia',
    elemen: 'Teks Informasi',
    sub_elemen: 'Evaluasi & Refleksi',
    level_code: 'mahir',
    question_type: 'pgk_mcma',
    competency_indicator: 'Mengevaluasi keakuratan argumen dan bukti pendukung dalam dua sudut pandang teks',
    stimulus_type: 'text',
    stimulus_content: {
      title: 'Pro Kontra Kantin Bebas Kemasan Plastik',
      body: 'Mulai semester ini, sekolah menerapkan kebijakan membawa kotak makan dan botol minum sendiri. Kebijakan ini berhasil menurunkan timbulan sampah plastik harian sekolah dari 18 kg menjadi 4 kg per minggu. Namun, beberapa murid kelas bawah mengaku kesulitan membawa wadah tambahan jika lupa mencucinya di rumah sehingga sekolah menyediakan wadah pinjam di kantin.',
    },
    question_text: 'Pilih DUA simpulan evaluatif yang paling akurat berdasarkan teks di atas!',
    options_json: [
      'Kebijakan bebas plastik terbukti efektif menekan volume sampah plastik mingguan sekolah.',
      'Sekolah mengambil solusi adaptif dengan menyediakan wadah pinjam bagi murid yang terkendala.',
      'Kebijakan tersebut gagal total karena seluruh murid tidak mampu membawa wadah sendiri.',
      'Sampah plastik sekolah meningkat menjadi 18 kg setiap hari setelah aturan berlaku.',
    ],
    correct_answer: [0, 1],
    hint_text: 'Perhatikan bukti angka penurunan sampah dan langkah sekolah mengatasi kendala murid.',
    explanation_text: 'Penurunan 18 kg ke 4 kg menunjukkan efektivitas kebijakan, dan wadah pinjam adalah solusi adaptif.',
  },
  {
    mapel: 'Bahasa Indonesia',
    elemen: 'Teks Informasi',
    sub_elemen: 'Evaluasi Data & Teks',
    level_code: 'mahir',
    question_type: 'pg_tunggal',
    competency_indicator: 'Menilai relevansi tindak lanjut berdasarkan gabungan teks dan data tabel',
    stimulus_type: 'table',
    stimulus_content: {
      title: 'Audit Kebiasaan Sarapan & Konsentrasi Kelas',
      headers: ['Kelompok Murid', 'Kebiasaan Sarapan', 'Rata-rata Ketuntasan Tugas'],
      rows: [
        ['Kelompok A (15 anak)', 'Rutin sarapan di rumah', '90%'],
        ['Kelompok B (10 anak)', 'Kadang sarapan', '72%'],
        ['Kelompok C (5 anak)', 'Jarang sarapan sebelum berangkat', '54%'],
      ],
    },
    question_text:
      'Berdasarkan tabel di atas, program sekolah manakah yang paling tepat untuk mendongkrak ketuntasan Kelompok C?',
    options_json: [
      'Mengadakan edukasi gizi keluarga dan pojok sarapan sehat pagi sebelum jam pertama.',
      'Mengurangi jam pelajaran pagi khusus untuk Kelompok A.',
      'Melarang Kelompok B membawa bekal ke sekolah.',
      'Menghapus seluruh tugas pagi bagi semua kelompok murid.',
    ],
    correct_answer: 0,
    hint_text: 'Lihat faktor pembeda utama Kelompok C (jarang sarapan) dengan Kelompok A.',
    explanation_text: 'Kelompok C jarang sarapan dan ketuntasannya paling rendah (54%), sehingga dukungan sarapan & edukasi keluarga paling relevan.',
  },
  {
    mapel: 'Bahasa Indonesia',
    elemen: 'Teks Sastra',
    sub_elemen: 'Perbandingan Karakter',
    level_code: 'mahir',
    question_type: 'pgk_kategori',
    competency_indicator: 'Mengevaluasi perbedaan sudut pandang dan perubahan karakter tokoh',
    stimulus_type: 'text',
    stimulus_content: {
      title: 'Lomba Mading Kelas',
      body: 'Awalnya, Dimas ingin mengerjakan seluruh hiasan mading seorang diri agar hasilnya sesuai seleranya. Namun, hingga dua hari menjelang penilaian, mading masih setengah jadi. Ketika Lala dan Edo menawarkan bantuan menata gambar dan menyunting tulisan, Dimas pun sadar bahwa membagi peran justru membuat mading selesai lebih rapi tepat waktu.',
    },
    question_text: 'Tentukan BENAR atau SALAH setiap pernyataan evaluatif berikut!',
    options_json: [
      'Perubahan sikap Dimas terjadi setelah ia mengalami keterbatasan waktu saat bekerja sendiri.',
      'Keterlibatan Lala dan Edo menurunkan kerapian hasil akhir mading kelas.',
      'Cerita menekankan pentingnya kolaborasi dan pembagian peran dalam tim.',
    ],
    correct_answer: [true, false, true],
    hint_text: 'Perhatikan kalimat terakhir mengenai hasil setelah membagi peran.',
    explanation_text: 'Kolaborasi membuat mading selesai lebih rapi tepat waktu (pernyataan 2 Salah).',
  },

  // ================= MATEMATIKA =================
  {
    mapel: 'Matematika',
    elemen: 'Bilangan',
    sub_elemen: 'Nilai Tempat',
    level_code: 'intervensi',
    question_type: 'pg_tunggal',
    competency_indicator: 'Menentukan nilai tempat puluhan dan satuan pada bilangan cacah',
    stimulus_type: 'none',
    question_text: 'Pada bilangan 74, angka 7 menempati nilai tempat...',
    options_json: ['Puluhan', 'Satuan', 'Ratusan', 'Ribuan'],
    correct_answer: 0,
    hint_text: '74 = 70 + 4.',
    explanation_text: 'Angka 7 bernilai 70 sehingga menempati nilai tempat puluhan.',
  },
  {
    mapel: 'Matematika',
    elemen: 'Geometri & Pengukuran',
    sub_elemen: 'Bangun Datar Dasar',
    level_code: 'intervensi',
    question_type: 'pgk_kategori',
    competency_indicator: 'Mengenali ciri dasar bangun datar segitiga dan persegi',
    stimulus_type: 'none',
    question_text: 'Tentukan BENAR atau SALAH pernyataan tentang bangun datar berikut!',
    options_json: [
      'Bangun persegi memiliki 4 sisi yang sama panjang.',
      'Segitiga memiliki 4 buah titik sudut.',
      'Lingkaran tidak memiliki titik sudut.',
    ],
    correct_answer: [true, false, true],
    hint_text: 'Hitung jumlah sisi dan sudut pada gambar segitiga dan persegi.',
    explanation_text: 'Segitiga memiliki 3 titik sudut, bukan 4.',
  },
  {
    mapel: 'Matematika',
    elemen: 'Bilangan',
    sub_elemen: 'Perkalian & Pembagian Dasar',
    level_code: 'level_0',
    question_type: 'pg_tunggal',
    competency_indicator: 'Menyelesaikan pembagian bilangan bulat sebagai pengelompokan sama banyak',
    stimulus_type: 'none',
    question_text: 'Ibu guru menyiapkan 48 pensil warna untuk dibagikan sama rata kepada 6 kelompok. Berapa pensil yang diterima setiap kelompok?',
    options_json: ['8 pensil', '6 pensil', '7 pensil', '9 pensil'],
    correct_answer: 0,
    hint_text: 'Cari bilangan yang jika dikali 6 hasilnya 48.',
    explanation_text: '48 : 6 = 8 pensil per kelompok.',
  },
  {
    mapel: 'Matematika',
    elemen: 'Bilangan',
    sub_elemen: 'Pecahan Sederhana',
    level_code: 'level_0',
    question_type: 'pgk_mcma',
    competency_indicator: 'Mengidentifikasi pecahan senilai sederhana dalam konteks bagian benda',
    stimulus_type: 'none',
    question_text: 'Sebuah kue dipotong menjadi 8 bagian sama besar. Pilih DUA pernyataan yang senilai dengan 4 potong kue tersebut!',
    options_json: ['4/8 bagian kue', '1/2 bagian kue', '1/4 bagian kue', '3/8 bagian kue'],
    correct_answer: [0, 1],
    hint_text: '4 dari 8 bagian sama dengan setengah kue.',
    explanation_text: '4/8 jika disederhanakan dibagi 4 menjadi 1/2.',
  },
  {
    mapel: 'Matematika',
    elemen: 'Data & Ketidakpastian',
    sub_elemen: 'Membaca Tabel',
    level_code: 'level_1_2',
    question_type: 'pg_tunggal',
    competency_indicator: 'Menghitung total dan selisih data sederhana pada tabel buah',
    stimulus_type: 'table',
    stimulus_content: {
      title: 'Persediaan Buah Koperasi Sehat',
      headers: ['Jenis Buah', 'Hari Senin', 'Hari Selasa'],
      rows: [
        ['Apel', '18 buah', '22 buah'],
        ['Jeruk', '25 buah', '15 buah'],
        ['Pisang', '12 buah', '18 buah'],
      ],
    },
    question_text: 'Berapa jumlah seluruh buah yang tersedia pada hari Senin?',
    options_json: ['55 buah', '50 buah', '60 buah', '45 buah'],
    correct_answer: 0,
    hint_text: 'Jumlahkan angka pada kolom Hari Senin.',
    explanation_text: '18 + 25 + 12 = 55 buah.',
  },
  {
    mapel: 'Matematika',
    elemen: 'Geometri & Pengukuran',
    sub_elemen: 'Konversi Satuan Waktu',
    level_code: 'level_1_2',
    question_type: 'pg_tunggal',
    competency_indicator: 'Menghitung lama waktu kegiatan dalam jam dan menit',
    stimulus_type: 'none',
    question_text: 'Lomba membaca dimulai pukul 08.15 dan selesai pukul 09.45. Berapa menit lama lomba tersebut berlangsung?',
    options_json: ['90 menit', '75 menit', '105 menit', '60 menit'],
    correct_answer: 0,
    hint_text: 'Dari 08.15 ke 09.15 adalah 60 menit, lalu tambahkan ke 09.45.',
    explanation_text: '1 jam 30 menit = 60 + 30 = 90 menit.',
  },
  {
    mapel: 'Matematika',
    elemen: 'Data & Ketidakpastian',
    sub_elemen: 'Rata-rata Data',
    level_code: 'cakap',
    question_type: 'pg_tunggal',
    competency_indicator: 'Menghitung selisih dan rata-rata data pada diagram batang',
    stimulus_type: 'chart',
    stimulus_content: {
      title: 'Hasil Tangkapan Ikan Nelayan (kg)',
      unit: 'kg',
      bars: [
        { label: 'Senin', value: 45 },
        { label: 'Selasa', value: 60 },
        { label: 'Rabu', value: 35 },
        { label: 'Kamis', value: 80 },
      ],
    },
    question_text: 'Berdasarkan diagram batang di atas, berapakah rata-rata hasil tangkapan ikan setiap hari?',
    options_json: ['55 kg', '45 kg', '50 kg', '60 kg'],
    correct_answer: 0,
    hint_text: 'Jumlahkan seluruh nilai dari Senin sampai Kamis lalu bagi 4.',
    explanation_text: '(45 + 60 + 35 + 80) : 4 = 220 : 4 = 55 kg.',
  },
  {
    mapel: 'Matematika',
    elemen: 'Geometri & Pengukuran',
    sub_elemen: 'Luas & Keliling Gabungan',
    level_code: 'cakap',
    question_type: 'pgk_mcma',
    competency_indicator: 'Menentukan luas dan keliling taman persegi panjang pada masalah kontekstual',
    stimulus_type: 'none',
    question_text: 'Sebuah aula berbentuk persegi panjang berukuran panjang 12 meter dan lebar 8 meter. Pilihlah DUA pernyataan yang benar!',
    options_json: [
      'Luas lantai aula tersebut adalah 96 m².',
      'Keliling lantai aula tersebut adalah 40 meter.',
      'Luas aula adalah 40 m².',
      'Keliling aula adalah 20 meter.',
    ],
    correct_answer: [0, 1],
    hint_text: 'Luas = p × l, sedangkan Keliling = 2 × (p + l).',
    explanation_text: 'Luas = 12 × 8 = 96 m²; Keliling = 2 × (12 + 8) = 40 m.',
  },
  {
    mapel: 'Matematika',
    elemen: 'Aljabar & Perbandingan',
    sub_elemen: 'Optimasi & Diskon',
    level_code: 'mahir',
    question_type: 'pg_tunggal',
    competency_indicator: 'Memecahkan masalah perbandingan harga dan diskon pada tabel',
    stimulus_type: 'table',
    stimulus_content: {
      title: 'Daftar Harga Paket Alat Tulis Koperasi Sekolah',
      headers: ['Nama Paket', 'Isi Paket', 'Harga Normal', 'Potongan'],
      rows: [
        ['Paket Hemat', '5 Buku Tulis + 2 Pensil', 'Rp20.000', 'Rp2.000'],
        ['Paket Cerdas', '10 Buku Tulis + 4 Pensil', 'Rp38.000', 'Rp5.000'],
      ],
    },
    question_text:
      'Rani membutuhkan 10 buku tulis dan 4 pensil. Berapa rupiah yang dapat dihemat Rani jika membeli 1 Paket Cerdas dibandingkan membeli 2 Paket Hemat?',
    options_json: ['Rp3.000', 'Rp2.000', 'Rp4.000', 'Rp5.000'],
    correct_answer: 0,
    hint_text: 'Hitung harga bayar setelah potongan untuk 2 Paket Hemat lalu bandingkan dengan 1 Paket Cerdas.',
    explanation_text:
      '2 Paket Hemat = 2 × (20.000 - 2.000) = Rp36.000. 1 Paket Cerdas = 38.000 - 5.000 = Rp33.000. Hemat = Rp3.000.',
  },
  {
    mapel: 'Matematika',
    elemen: 'Bilangan & Penalaran',
    sub_elemen: 'Masalah Multi-Langkah',
    level_code: 'mahir',
    question_type: 'pg_tunggal',
    competency_indicator: 'Menyelesaikan soal penalaran multi-langkah menggunakan pecahan dan persentase',
    stimulus_type: 'none',
    question_text:
      'Sebuah tangki berisi 120 liter air. Sebanyak 25% air dipakai menyiram kebun, lalu 1/3 dari sisanya dipakai mencuci. Berapa liter air yang masih tersisa di tangki?',
    options_json: ['60 liter', '90 liter', '45 liter', '30 liter'],
    correct_answer: 0,
    hint_text: 'Kurangi dulu 25% dari 120 liter, lalu hitung 1/3 dari sisa tersebut.',
    explanation_text:
      '25% × 120 = 30 liter terpakai -> sisa 90 liter. Lalu 1/3 × 90 = 30 liter terpakai -> sisa akhir 60 liter.',
  },
  // ==================== BAHASA INGGRIS CURATED BANK (ALL 5 LEVELS) ====================
  {
    mapel: 'Bahasa Inggris',
    elemen: 'Vocabulary & Grammar',
    sub_elemen: 'Basic Daily Vocabulary',
    level_code: 'intervensi',
    question_type: 'pg_tunggal',
    competency_indicator: 'Mengidentifikasi makna kosakata benda kelas dasar',
    stimulus_type: 'none',
    question_text: 'You use a ____ to write words in your notebook.',
    options_json: ['pencil', 'window', 'pillow', 'shoe'],
    correct_answer: 0,
    hint_text: 'Pilih alat tulis yang biasa digunakan di atas kertas.',
    explanation_text: 'A pencil is a writing tool used for notebooks.',
  },
  {
    mapel: 'Bahasa Inggris',
    elemen: 'Functional & Multimodal Text',
    sub_elemen: 'Simple Classroom Notice',
    level_code: 'intervensi',
    question_type: 'pg_tunggal',
    competency_indicator: 'Memahami arti instruksi singkat di ruang sekolah',
    stimulus_type: 'text',
    stimulus_content: {
      title: 'Library Sign',
      body: 'KEEP QUIET PLEASE. STUDENTS ARE READING.',
    },
    question_text: 'What should students do when they see this sign in the library?',
    options_json: [
      'Speak softly or stay silent.',
      'Sing loudly with friends.',
      'Run around the bookshelves.',
      'Turn off all the lights.',
    ],
    correct_answer: 0,
    hint_text: '"Keep quiet" berarti menjaga ketenangan.',
    explanation_text: '"Keep quiet" asks visitors to stay silent while others are reading.',
  },
  {
    mapel: 'Bahasa Inggris',
    elemen: 'Reading Comprehension',
    sub_elemen: 'Literal Information',
    level_code: 'intervensi',
    question_type: 'pgk_kategori',
    competency_indicator: 'Menentukan benar/salah fakta sederhana dari teks pendek',
    stimulus_type: 'text',
    stimulus_content: {
      title: 'My Pet Cat',
      body: 'Nadia has a white cat named Snowy. Snowy likes drinking warm milk every morning and sleeping near the sunny window.',
    },
    question_text: 'Determine TRUE or FALSE for each statement based on the text!',
    options_json: [
      'Snowy is a white cat owned by Nadia.',
      'Snowy likes drinking cold coffee every morning.',
      'Snowy enjoys sleeping near the sunny window.',
    ],
    correct_answer: [true, false, true],
    hint_text: 'Cocokkan warna kucing dan minuman kesukaannya pada kalimat kedua.',
    explanation_text: 'Snowy is white, drinks warm milk (not coffee), and sleeps near the sunny window.',
  },
  {
    mapel: 'Bahasa Inggris',
    elemen: 'Vocabulary & Grammar',
    sub_elemen: 'Present Simple & Pronouns',
    level_code: 'level_0',
    question_type: 'pg_tunggal',
    competency_indicator: 'Menggunakan bentuk kata kerja yang tepat untuk kebiasaan sehari-hari',
    stimulus_type: 'none',
    question_text: 'Every morning, Dimas and his sister ____ to school together by bicycle.',
    options_json: ['ride', 'rides', 'riding', 'rode yesterday'],
    correct_answer: 0,
    hint_text: 'Subjek jamak ("Dimas and his sister") memakai bentuk kata kerja dasar untuk kebiasaan rutin.',
    explanation_text: 'Plural subject + present simple routine uses base verb "ride".',
  },
  {
    mapel: 'Bahasa Inggris',
    elemen: 'Reading Comprehension',
    sub_elemen: 'Explicit Details',
    level_code: 'level_0',
    question_type: 'pg_tunggal',
    competency_indicator: 'Menemukan informasi tersurat waktu dan kegiatan pada paragraf deskriptif',
    stimulus_type: 'text',
    stimulus_content: {
      title: 'Saturday Gardening Club',
      body: 'At seven in the morning, twelve students meet behind the canteen to water the vegetable beds. Miss Rina brings small trowels and organic compost for planting spinach.',
    },
    question_text: 'Where do the students meet for the Saturday Gardening Club?',
    options_json: [
      'Behind the canteen.',
      'Inside the computer lab.',
      'At Miss Rina’s house.',
      'In front of the main gate.',
    ],
    correct_answer: 0,
    hint_text: 'Cari keterangan tempat pada kalimat pertama teks.',
    explanation_text: 'The text states the students meet "behind the canteen".',
  },
  {
    mapel: 'Bahasa Inggris',
    elemen: 'Reading Comprehension',
    sub_elemen: 'Explicit Details',
    level_code: 'level_0',
    question_type: 'pgk_mcma',
    competency_indicator: 'Memilih dua informasi faktual dari teks yang sama',
    stimulus_type: 'text',
    stimulus_content: {
      title: 'Saturday Gardening Club',
      body: 'At seven in the morning, twelve students meet behind the canteen to water the vegetable beds. Miss Rina brings small trowels and organic compost for planting spinach.',
    },
    question_text: 'Choose TWO true details from the Saturday Gardening Club passage!',
    options_json: [
      'Twelve students gather at 07:00 in the morning.',
      'Miss Rina brings small trowels and organic compost.',
      'The students plant apple trees on the school roof.',
      'The club meets late at night.',
    ],
    correct_answer: [0, 1],
    hint_text: 'Perhatikan jumlah siswa, waktu pertemuan, dan barang yang dibawa Miss Rina.',
    explanation_text: 'Twelve students meet at 7 a.m. and Miss Rina brings trowels and organic compost for spinach.',
  },
  {
    mapel: 'Bahasa Inggris',
    elemen: 'Functional & Multimodal Text',
    sub_elemen: 'Schedule & Table Interpretation',
    level_code: 'level_1_2',
    question_type: 'pg_tunggal',
    competency_indicator: 'Menafsirkan informasi jadwal ekstrakurikuler dari tabel',
    stimulus_type: 'table',
    stimulus_content: {
      title: 'School Club Weekly Schedule',
      headers: ['Club Name', 'Day', 'Time', 'Room'],
      rows: [
        ['English Debate', 'Tuesday', '15:00 - 16:30', 'Room 204'],
        ['Robotics Lab', 'Thursday', '15:30 - 17:00', 'STEM Studio'],
        ['Choir Practice', 'Friday', '14:00 - 15:30', 'Music Hall'],
      ],
    },
    question_text: 'Which club finishes earliest in the afternoon according to the table?',
    options_json: ['Choir Practice', 'English Debate', 'Robotics Lab', 'All finish at 17:00'],
    correct_answer: 0,
    hint_text: 'Bandingkan jam selesai masing-masing klub pada kolom Time.',
    explanation_text: 'Choir Practice finishes at 15:30, earlier than English Debate (16:30) and Robotics Lab (17:00).',
  },
  {
    mapel: 'Bahasa Inggris',
    elemen: 'Vocabulary & Grammar',
    sub_elemen: 'Contextual Connectors',
    level_code: 'level_1_2',
    question_type: 'pg_tunggal',
    competency_indicator: 'Melengkapi kalimat dengan kata hubung sebab-akibat yang tepat',
    stimulus_type: 'none',
    question_text:
      'Siti practiced her English speech every evening ____ she felt confident during the school competition.',
    options_json: ['so', 'although', 'unless', 'because of'],
    correct_answer: 0,
    hint_text: 'Klausa kedua adalah hasil atau akibat dari latihan rutin pada klausa pertama.',
    explanation_text: '"so" connects an action (practicing every evening) to its result (feeling confident).',
  },
  {
    mapel: 'Bahasa Inggris',
    elemen: 'Functional & Multimodal Text',
    sub_elemen: 'Notice & Comparison',
    level_code: 'level_1_2',
    question_type: 'pgk_kategori',
    competency_indicator: 'Mengevaluasi kesesuaian pernyataan berdasarkan jadwal klub',
    stimulus_type: 'table',
    stimulus_content: {
      title: 'School Club Weekly Schedule',
      headers: ['Club Name', 'Day', 'Time', 'Room'],
      rows: [
        ['English Debate', 'Tuesday', '15:00 - 16:30', 'Room 204'],
        ['Robotics Lab', 'Thursday', '15:30 - 17:00', 'STEM Studio'],
        ['Choir Practice', 'Friday', '14:00 - 15:30', 'Music Hall'],
      ],
    },
    question_text: 'Decide whether each statement is TRUE or FALSE based on the schedule!',
    options_json: [
      'English Debate runs for 90 minutes on Tuesday.',
      'Robotics Lab takes place in Room 204.',
      'All three clubs meet on different days of the week.',
    ],
    correct_answer: [true, false, true],
    hint_text: 'Hitung selisih 15:00-16:30 dan periksa ruang Robotics Lab.',
    explanation_text: '15:00 to 16:30 is 90 minutes; Robotics Lab is in STEM Studio; Tuesday, Thursday, and Friday are three distinct days.',
  },
  {
    mapel: 'Bahasa Inggris',
    elemen: 'Reading Comprehension',
    sub_elemen: 'Inference & Main Idea',
    level_code: 'cakap',
    question_type: 'pg_tunggal',
    competency_indicator: 'Menyimpulkan gagasan utama paragraf teks eksplanasi',
    stimulus_type: 'text',
    stimulus_content: {
      title: 'Why Urban Parks Matter',
      body: 'Green parks inside crowded cities do more than beautify neighborhoods. Dense tree canopies absorb excess rainwater, lower street temperatures during dry afternoons, and give families safe open areas to walk and exercise without leaving the district.',
    },
    question_text: 'What is the main idea of the passage?',
    options_json: [
      'City parks provide environmental and social benefits beyond visual beauty.',
      'Crowded cities should replace all streets with forests.',
      'Families prefer exercising indoors during dry afternoons.',
      'Tree canopies increase street temperatures in residential districts.',
    ],
    correct_answer: 0,
    hint_text: 'Perhatikan kalimat topik pertama dan rincian manfaat ekologis serta sosial sesudahnya.',
    explanation_text: 'The passage highlights environmental (water absorption, cooling) and social (walking/exercise space) benefits of urban parks.',
  },
  {
    mapel: 'Bahasa Inggris',
    elemen: 'Vocabulary & Grammar',
    sub_elemen: 'Word Meaning in Context',
    level_code: 'cakap',
    question_type: 'pgk_mcma',
    competency_indicator: 'Menafsirkan makna kosakata dan hubungan ide dalam teks eksplanasi',
    stimulus_type: 'text',
    stimulus_content: {
      title: 'Why Urban Parks Matter',
      body: 'Green parks inside crowded cities do more than beautify neighborhoods. Dense tree canopies absorb excess rainwater, lower street temperatures during dry afternoons, and give families safe open areas to walk and exercise without leaving the district.',
    },
    question_text: 'Select TWO accurate inferences supported by the passage!',
    options_json: [
      'Trees in urban parks can help reduce local heat on hot afternoons.',
      'The word "excess" means more than the usual or needed amount.',
      'Urban parks are only useful for decorative photos.',
      'Families must travel far outside their district to use green parks.',
    ],
    correct_answer: [0, 1],
    hint_text: 'Hubungkan frasa "lower street temperatures" dan konteks kata "excess rainwater".',
    explanation_text: 'Tree canopies cool hot streets, and "excess rainwater" refers to extra/surplus rain beyond normal amounts.',
  },
  {
    mapel: 'Bahasa Inggris',
    elemen: 'Functional & Multimodal Text',
    sub_elemen: 'Announcement Analysis',
    level_code: 'cakap',
    question_type: 'pg_tunggal',
    competency_indicator: 'Menganalisis syarat dan tujuan dalam pengumuman sekolah',
    stimulus_type: 'text',
    stimulus_content: {
      title: 'Notice: Digital Literacy Workshop',
      body: 'Students wishing to join Friday’s Digital Literacy Workshop must submit the parent consent slip to the counseling office before Thursday at 15:00. Because lab seats are limited to 30 participants, applications will be confirmed in order of submission.',
    },
    question_text: 'What is the most likely consequence if a student submits the form on Thursday at 16:00?',
    options_json: [
      'The student may miss the deadline and lose eligibility to join.',
      'The counseling office will move the workshop to Saturday.',
      'Extra lab seats will automatically be added for late applicants.',
      'Parent consent is no longer required after 15:00.',
    ],
    correct_answer: 0,
    hint_text: 'Batas waktu pengumpulan formulir adalah "before Thursday at 15:00".',
    explanation_text: 'Submitting at 16:00 passes the 15:00 deadline, risking rejection due to both deadline and seat limit.',
  },
  {
    mapel: 'Bahasa Inggris',
    elemen: 'Reading Comprehension',
    sub_elemen: 'Critical Evaluation & Author Purpose',
    level_code: 'mahir',
    question_type: 'pgk_kategori',
    competency_indicator: 'Mengevaluasi argumen dan implikasi teks argumentatif singkat',
    stimulus_type: 'text',
    stimulus_content: {
      title: 'Rethinking Single-Use Canteen Packaging',
      body: 'Switching a school canteen from plastic wrap to washable stainless trays requires a higher upfront budget in the first semester. However, schools that tracked waste bills over two years found that eliminating daily plastic purchases offset the tray cost within eight months while cutting landfill trash by 70%.',
    },
    question_text: 'Evaluate each conclusion below as TRUE or FALSE based on the text!',
    options_json: [
      'Washable trays appear cost-effective within the first school year despite initial expenses.',
      'The passage claims plastic wrap reduces landfill trash faster than washable trays.',
      'The author uses two-year waste tracking evidence to support long-term sustainability.',
    ],
    correct_answer: [true, false, true],
    hint_text: 'Perhatikan kalimat kedua: "offset the tray cost within eight months" dan pengurangan sampah 70%.',
    explanation_text: 'Eight months is within a year, trash drops by 70%, and the two-year tracking supports the shift.',
  },
  {
    mapel: 'Bahasa Inggris',
    elemen: 'Reading Comprehension',
    sub_elemen: 'Synthesizing Arguments',
    level_code: 'mahir',
    question_type: 'pg_tunggal',
    competency_indicator: 'Menentukan tujuan utama penulis dalam teks argumentatif berbasis bukti',
    stimulus_type: 'text',
    stimulus_content: {
      title: 'Rethinking Single-Use Canteen Packaging',
      body: 'Switching a school canteen from plastic wrap to washable stainless trays requires a higher upfront budget in the first semester. However, schools that tracked waste bills over two years found that eliminating daily plastic purchases offset the tray cost within eight months while cutting landfill trash by 70%.',
    },
    question_text: 'Why does the author mention the "higher upfront budget in the first semester" first?',
    options_json: [
      'To acknowledge a common financial concern before showing data that refutes long-term loss.',
      'To discourage schools from ever buying stainless trays.',
      'To prove that plastic wrap is completely free for all canteens.',
      'To argue that two-year studies are always unreliable.',
    ],
    correct_answer: 0,
    hint_text: 'Kata hubung "However" menandakan pengakuan kontra-argumen sebelum menyajikan bukti tandingan.',
    explanation_text: 'Starting with the counter-concern and pivoting with "However" strengthens a balanced persuasive argument.',
  },
  {
    mapel: 'Bahasa Inggris',
    elemen: 'Vocabulary & Grammar',
    sub_elemen: 'Complex Clause & Precision',
    level_code: 'mahir',
    question_type: 'pgk_mcma',
    competency_indicator: 'Menganalisis kesepadanan struktur dan makna kalimat kompleks',
    stimulus_type: 'none',
    question_text:
      'Choose TWO sentences that use clear, grammatically accurate academic English!',
    options_json: [
      'Had the team verified the survey data earlier, fewer errors would have appeared in the report.',
      'Not only did the students collect local rainfall records, but they also compared them with last year’s figures.',
      'Despite of the heavy rain yesterday, the outdoor presentation continued as planned.',
      'Each of the participants were asked to submit their digital portfolios before noon.',
    ],
    correct_answer: [0, 1],
    hint_text: 'Waspadai kesalahan preposisi "Despite of" dan subject-verb agreement pada "Each of...".',
    explanation_text: 'Inverted third conditional (Had...) and parallel correlative conjunction (Not only... but also...) are accurate; "Despite of" and "Each... were" are ungrammatical.',
  },
];

/**
 * Create a variant copy of a question with a unique ID and shuffled options
 * while preserving the source question's DB UUID (if any) and level equivalence.
 */
function makeVariantQuestion(
  base: NormalizedQuestion,
  variantIdx: number,
  rng: () => number
): NormalizedQuestion {
  return permuteQuestionOptions(
    {
      ...base,
      id: `${base.id}__v${variantIdx}`,
      is_variant: true,
    },
    rng
  );
}

/**
 * Build a balanced, deterministic 30-question Official Exam package per student:
 * - Every student receives a different ordering and option permutation (seeded by nisn + tokenCode + mapel)
 * - Equivalent difficulty across all 5 cognitive levels (target 6 items per level = 30 items).
 */
function filterQuestionsByJenjang(questions: NormalizedQuestion[], jenjang?: string): NormalizedQuestion[] {
  if (!jenjang) return [];
  if (jenjang.toUpperCase() === 'SEMUA' || jenjang.toUpperCase() === 'ALL') {
    return questions;
  }
  const requestedLevel = jenjang.trim().toUpperCase();
  return questions.filter((q) => {
    const questionLevel = (q.jenjang || '').trim().toUpperCase();
    return questionLevel === 'SEMUA' || questionLevel === requestedLevel;
  });
}

export function buildOfficialExamPackage(
  rawQuestions: any[],
  params: { nisn: string; mapel: string; tokenCode: string; targetCount?: number; jenjang?: string; serverGraded?: boolean }
): NormalizedQuestion[] {
  const targetCount = params.targetCount ?? 30;
  const seedKey = `official|${params.nisn}|${params.mapel}|${params.tokenCode}`;
  const rng = createRng(seedKey);

  const normalizedDb = filterQuestionsByJenjang(
    rawQuestions.map((q, idx) => normalizeQuestion(q, idx)),
    params.jenjang
  );

  // Secure RPC responses deliberately omit answer keys. Keep original option indexes
  // so the server grades the exact choices submitted by the student. Never supplement
  // a server-graded exam with locally bundled or generated questions.
  if (params.serverGraded) {
    const databaseQuestions = normalizedDb.filter((q) => Boolean(q.db_question_id));
    return orderPreservingContextGroups(databaseQuestions.slice(0, targetCount), rng);
  }

  const curatedPool = CURATED_BASE_BANK.filter((q) => {
    if (q.mapel !== params.mapel) return false;
    if (!params.jenjang) return false;
    if (['SEMUA', 'ALL'].includes(params.jenjang.trim().toUpperCase())) return true;
    const curatedLevel = String((q as any).jenjang || '').trim().toUpperCase();
    return curatedLevel === params.jenjang.trim().toUpperCase() || curatedLevel === 'SEMUA';
  }).map((q, idx) =>
    normalizeQuestion({ ...q, id: `curated-${params.mapel}-${idx}` }, idx)
  );
  const dbClusterOrder = buildClusterOrderMap(normalizedDb, rng);
  const curatedClusterOrder = buildClusterOrderMap(curatedPool, rng);

  // Allocate the requested count across levels without borrowing items from another level.
  const perLevelQuota = Math.floor(targetCount / COGNITIVE_LEVELS.length);
  const remainder = targetCount % COGNITIVE_LEVELS.length;
  const selected: NormalizedQuestion[] = [];

  COGNITIVE_LEVELS.forEach((lv, lvIdx) => {
    const levelQuota = perLevelQuota + (lvIdx < remainder ? 1 : 0);
    const dbForLevel = sortPoolByShuffledClusters(
      normalizedDb.filter((q) => q.level_code === lv.key),
      dbClusterOrder
    );
    const levelBucket: NormalizedQuestion[] = [];

    for (const q of dbForLevel) {
      if (levelBucket.length >= levelQuota) break;
      levelBucket.push(permuteQuestionOptions(q, rng));
    }

    // Fill remaining slots in this level with equivalent parametric / curated items
    if (levelBucket.length < levelQuota) {
      const mathGen =
        params.mapel === 'Matematika' && (!!params.jenjang && ['SEMUA', 'ALL'].includes(params.jenjang.trim().toUpperCase()))
          ? createMathParametricTemplates(lv.key, rng, `${hashStringToSeed(seedKey)}-${lvIdx}`)
          : [];
      const curatedForLevel = sortPoolByShuffledClusters(
        curatedPool.filter((q) => q.level_code === lv.key),
        curatedClusterOrder
      );
      const supplementPool = [...mathGen, ...curatedForLevel];

      let supIdx = 0;
      while (levelBucket.length < levelQuota && supplementPool.length > 0) {
        const candidate = supplementPool[supIdx % supplementPool.length];
        if (supIdx < supplementPool.length) {
          levelBucket.push(permuteQuestionOptions(candidate, rng));
        } else {
          // If still fewer than quota, create variant from DB items of same level first, then supplement
          const variantBase =
            dbForLevel.length > 0
              ? dbForLevel[supIdx % dbForLevel.length]
              : candidate;
          levelBucket.push(makeVariantQuestion(variantBase, supIdx, rng));
        }
        supIdx++;
      }

      // Do not fill a missing cognitive-level quota with an item from another level.
    }

    selected.push(...levelBucket);
  });

  // Return only evidence-backed level coverage. The caller decides whether a short package is usable.

  return orderPreservingContextGroups(selected.slice(0, targetCount), rng);
}

/**
 * Build a balanced, deterministic 10-question Micro-Drill package per student session:
 * - Centered on the student's targetLevel (6 items at targetLevel, 2 foundation, 2 challenge)
 * - Returns only items that match the requested jenjang and mastery-level evidence; the package may be shorter than targetCount.
 */
export function buildDrillPackage(
  rawQuestions: any[],
  params: {
    nisn: string;
    mapel: string;
    targetLevel: string;
    sessionNonce: string | number;
    targetCount?: number;
    jenjang?: string;
  }
): NormalizedQuestion[] {
  const targetCount = params.targetCount ?? 10;
  const targetLv = normalizeLevelCode(params.targetLevel);
  const seedKey = `drill|${params.nisn}|${params.mapel}|${targetLv}|${params.sessionNonce}`;
  const rng = createRng(seedKey);

  const normalizedDb = filterQuestionsByJenjang(
    rawQuestions.map((q, idx) => normalizeQuestion(q, idx)),
    params.jenjang
  );
  const curatedPool = CURATED_BASE_BANK.filter((q) => {
    if (q.mapel !== params.mapel) return false;
    if (!params.jenjang) return false;
    if (['SEMUA', 'ALL'].includes(params.jenjang.trim().toUpperCase())) return true;
    const curatedLevel = String((q as any).jenjang || '').trim().toUpperCase();
    return curatedLevel === params.jenjang.trim().toUpperCase() || curatedLevel === 'SEMUA';
  }).map((q, idx) =>
    normalizeQuestion({ ...q, id: `curated-drill-${params.mapel}-${idx}` }, idx)
  );
  const dbClusterOrder = buildClusterOrderMap(normalizedDb, rng);
  const curatedClusterOrder = buildClusterOrderMap(curatedPool, rng);

  const levelOrder: CognitiveLevelKey[] = [
    'intervensi',
    'level_0',
    'level_1_2',
    'cakap',
    'mahir',
  ];
  const idx = levelOrder.indexOf(targetLv);
  const prevLv = levelOrder[Math.max(0, idx - 1)];
  const nextLv = levelOrder[Math.min(levelOrder.length - 1, idx + 1)];

  const quotas: Array<{ level: CognitiveLevelKey; count: number }> = [
    { level: prevLv, count: 2 },
    { level: targetLv, count: Math.max(1, targetCount - 4) },
    { level: nextLv, count: 2 },
  ];

  const usedIds = new Set<string>();
  const selected: NormalizedQuestion[] = [];

  quotas.forEach((slot, slotIdx) => {
    const dbCandidates = sortPoolByShuffledClusters(
      normalizedDb.filter((q) => q.level_code === slot.level && !usedIds.has(q.id)),
      dbClusterOrder
    );
    let added = 0;

    for (const q of dbCandidates) {
      if (added >= slot.count) break;
      usedIds.add(q.id);
      // Database-backed answers are checked by the server using the original option indexes.
      // Only bundled starter questions may be permuted and checked locally.
      selected.push(q.db_question_id ? q : permuteQuestionOptions(q, rng));
      added++;
    }

    if (added < slot.count) {
      const mathGen =
        params.mapel === 'Matematika' && (!!params.jenjang && ['SEMUA', 'ALL'].includes(params.jenjang.trim().toUpperCase()))
          ? createMathParametricTemplates(
              slot.level,
              rng,
              `${hashStringToSeed(seedKey)}-${slotIdx}`
            )
          : [];
      const curatedCandidates = sortPoolByShuffledClusters(
        curatedPool.filter((q) => q.level_code === slot.level && !usedIds.has(q.id)),
        curatedClusterOrder
      );
      const supplement = [...mathGen, ...curatedCandidates];
      let supIdx = 0;

      while (added < slot.count && supplement.length > 0) {
        const base = supplement[supIdx % supplement.length];
        const item =
          supIdx < supplement.length && !usedIds.has(base.id)
            ? permuteQuestionOptions(base, rng)
            : makeVariantQuestion(base, supIdx + slotIdx * 10, rng);
        usedIds.add(item.id);
        selected.push(item);
        added++;
        supIdx++;
      }
    }
  });

  // Never pad a drill with questions from unrelated mastery levels.

  return orderPreservingContextGroups(selected.slice(0, targetCount), rng);
}

/**
 * Mengambil pratinjau butir bawaan (curated) jika question_id pada audit sesi berasal dari bank starter lokal.
 */
export function findCuratedPreviewQuestion(questionId?: string): NormalizedQuestion | null {
  if (!questionId) return null;
  const match = /^curated-(.+)-(\d+)(?:-v\d+)?$/i.exec(String(questionId).trim());
  if (!match) return null;
  const mapelName = match[1];
  const idx = Number(match[2]);
  const pool = CURATED_BASE_BANK.filter((q) => q.mapel === mapelName);
  const raw = pool[idx];
  if (!raw) return null;
  return normalizeQuestion({ ...raw, id: questionId }, idx);
}
