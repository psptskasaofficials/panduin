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

export interface BankGapRecommendation {
  mapel: 'Bahasa Indonesia' | 'Matematika';
  level_code: CognitiveLevelKey;
  level_label: string;
  elemen: string;
  question_type: 'pg_tunggal' | 'pgk_mcma' | 'pgk_kategori';
  stimulus_type: 'text' | 'table' | 'chart';
  reason: string;
}

export interface QuestionBankAnalysis {
  total: number;
  mapelCounts: { bindo: number; mtk: number };
  levelCoverage: BankLevelCoverage[];
  elemenCoverage: BankDimensionItem[];
  typeCoverage: BankDimensionItem[];
  stimulusCoverage: BankDimensionItem[];
  topGap: BankGapRecommendation;
  readinessPct: number;
}

export interface AnalystGeneratedDraft {
  mapel: 'Bahasa Indonesia' | 'Matematika';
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

const TARGET_PER_LEVEL = 6;

const EXPECTED_ELEMENTS: Record<'Bahasa Indonesia' | 'Matematika', string[]> = {
  'Bahasa Indonesia': ['Teks Informasi', 'Teks Fiksi'],
  Matematika: ['Bilangan', 'Geometri dan Pengukuran', 'Data dan Ketidakpastian'],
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
  if (!val) return mapel === 'Matematika' ? 'Bilangan' : 'Teks Informasi';
  if (val.toLowerCase().includes('sastra')) return 'Teks Fiksi';
  if (val.toLowerCase().includes('data')) return 'Data dan Ketidakpastian';
  if (val.toLowerCase().includes('geometri')) return 'Geometri dan Pengukuran';
  return val;
}

/**
 * Analyze collected questions in the Bank Soal to map coverage across levels,
 * elements, question formats, and stimulus types, and pinpoint the highest-priority gap.
 */
export function analyzeQuestionBank(
  questions: any[],
  scopeMapel: 'Semua' | 'Bahasa Indonesia' | 'Matematika' = 'Semua'
): QuestionBankAnalysis {
  const bindoAll = questions.filter((q) => q.mapel === 'Bahasa Indonesia');
  const mtkAll = questions.filter((q) => q.mapel === 'Matematika');

  const activeMapel: 'Bahasa Indonesia' | 'Matematika' =
    scopeMapel === 'Semua'
      ? bindoAll.length <= mtkAll.length
        ? 'Bahasa Indonesia'
        : 'Matematika'
      : scopeMapel;

  const scoped =
    scopeMapel === 'Semua'
      ? questions
      : questions.filter((q) => q.mapel === scopeMapel);

  const mapelScoped = questions.filter((q) => q.mapel === activeMapel);
  const levelTarget = scopeMapel === 'Semua' ? TARGET_PER_LEVEL * 2 : TARGET_PER_LEVEL;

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

  const weakestType = EXPECTED_TYPES.map((tp) => ({
    tp,
    count: mapelScoped.filter((q) => (q.question_type || 'pg_tunggal') === tp).length,
  })).sort((a, b) => a.count - b.count)[0].tp;

  const stimCandidates: Array<'text' | 'table' | 'chart'> =
    activeMapel === 'Bahasa Indonesia' ? ['text', 'table', 'chart'] : ['chart', 'table', 'text'];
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

  const totalTarget = levelTarget * COGNITIVE_LEVELS.length;
  const cappedSum = levelCoverage.reduce((acc, l) => acc + Math.min(l.count, l.target), 0);
  const readinessPct = totalTarget > 0 ? Math.round((cappedSum / totalTarget) * 100) : 0;

  return {
    total: scoped.length,
    mapelCounts: { bindo: bindoAll.length, mtk: mtkAll.length },
    levelCoverage,
    elemenCoverage,
    typeCoverage,
    stimulusCoverage,
    readinessPct,
    topGap: {
      mapel: activeMapel,
      level_code: weakestLevel.key,
      level_label: weakestLevel.label,
      elemen: weakestElem,
      question_type: weakestType,
      stimulus_type: weakestStim,
      reason: `Prioritas tertinggi: ${activeMapel} • ${weakestLevel.label} (${mapelLevelCounts[0]?.count || 0}/${TARGET_PER_LEVEL} butir) • Elemen ${weakestElem} • Format ${weakestType.toUpperCase()}`,
    },
  };
}

/**
 * Generate a rich, curriculum-aligned question draft based on the bank's mapped gaps
 * and a variant seed so repeated clicks yield distinct items.
 */
export function generateAnalystDraftQuestion(
  questions: any[],
  preferredMapel: 'Semua' | 'Bahasa Indonesia' | 'Matematika' = 'Semua',
  variantCounter = 0
): AnalystGeneratedDraft {
  const analysis = analyzeQuestionBank(questions, preferredMapel);
  const gap = analysis.topGap;
  const v = (variantCounter % 3) + 1;

  if (gap.mapel === 'Matematika') {
    if (gap.level_code === 'mahir') {
      const hargaUnit = 6000 + v * 1000;
      const hargaPaket = hargaUnit * 5 - 4000;
      const hemat = hargaUnit * 6 - (hargaPaket + hargaUnit);
      if (gap.question_type === 'pgk_kategori') {
        return {
          mapel: 'Matematika',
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
          analystNote: gap.reason,
        };
      }
      return {
        mapel: 'Matematika',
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
        analystNote: `${gap.reason} (Jarak acuan ${40 + v * 10} km/jam → varian #${v})`,
      };
    }

    // Matematika level lainnya (intervensi / level_0 / level_1_2 / cakap)
    const a = 20 + v * 10;
    const b = 30 + v * 10;
    const c = 10 + v * 10;
    const d = 40 + v * 10;
    const avg = (a + b + c + d) / 4;
    return {
      mapel: 'Matematika',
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
      analystNote: gap.reason,
    };
  }

  // Bahasa Indonesia analyst blueprint matched to weakest level / elemen / format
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
        ? `Menilai kesesuaian pernyataan (Benar/Salah) pada ${chosen.elemen}`
        : gap.question_type === 'pgk_mcma'
        ? `Menyimpulkan dua gagasan/peristiwa tepat dari ${chosen.elemen}`
        : `Menentukan informasi dan simpulan tepat pada ${chosen.elemen}`,
    stimulus_type: 'text',
    stimulus_data: {
      title: chosen.title,
      body: chosen.body,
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
        : chosen.optPg,
    correct_answer:
      gap.question_type === 'pgk_kategori'
        ? chosen.ansKat
        : gap.question_type === 'pgk_mcma'
        ? chosen.ansMcma
        : chosen.ansPg,
    hint_text: chosen.hint,
    explanation_text: chosen.exp,
    analystNote: gap.reason,
  };
}
