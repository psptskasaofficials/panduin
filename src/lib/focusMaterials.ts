import { type AuditAnswerItem, buildCognitiveAnalysis } from './cognitiveAnalysis';
import { getStudentRankMeta } from './studentRank';

export type FocusMapel = 'Bahasa Indonesia' | 'Matematika' | 'Bahasa Inggris';
export type FocusLevelBand = 'intervensi' | 'level_0' | 'level_1_2' | 'cakap' | 'mahir';

export interface FocusMaterialItem {
  id: string;
  mapel: FocusMapel;
  elemen: string;
  levelBand: FocusLevelBand;
  judul: string;
  prasyarat: string;
  intiKonsep: string;
  contohLangkah: string[];
  jebakanUmum: string[];
}

export interface StoredDrillSummary {
  mapel: FocusMapel;
  targetLevel: string;
  scorePct: number;
  determinedLevel: string;
  weakDomains: string[];
  strongDomains: string[];
  domainBreakdown: Array<{ elemen: string; benar: number; total: number; persen: number }>;
  completedAt: string;
}

export interface FocusRecommendation {
  material: FocusMaterialItem;
  bucket: 'perbaikan' | 'peningkatan';
  reason: string;
  sourceBadge: string;
  accuracyPct?: number;
}

export interface StudentFocusPlan {
  areaPerbaikan: FocusRecommendation[];
  areaPeningkatan: FocusRecommendation[];
  summaryNote: string;
}

export const FOCUS_MATERIAL_CATALOG: FocusMaterialItem[] = [
  // ===================== BAHASA INDONESIA =====================
  {
    id: 'bi-ti-dasar',
    mapel: 'Bahasa Indonesia',
    elemen: 'Teks Informasi',
    levelBand: 'intervensi',
    judul: 'Menemukan Fakta Tersurat & Kata Kunci Bacaan',
    prasyarat: 'Membaca kalimat utuh dan menandai kata tanya Apa, Siapa, Kapan, Di mana',
    intiKonsep:
      'Jawaban soal informasi dasar hampir selalu tertulis jelas di satu kalimat atau satu sel tabel. Jangan menebak dari ingatan pribadi, melainkan cocokkan kata kunci soal dengan kalimat bacaan.',
    contohLangkah: [
      'Baca pertanyaan lebih dulu, lalu lingkari kata kunci (misalnya tahun, nama tempat, atau jumlah).',
      'Pindai bacaan baris demi baris untuk mencari kata kunci atau sinonimnya.',
      'Baca satu kalimat penuh di sekitar kata kunci untuk memastikan konteks tidak dibalik kata "kecuali" atau "bukan".',
    ],
    jebakanUmum: [
      'Tertipu oleh pilihan jawaban yang memakai kata dari teks tetapi tidak sesuai pertanyaan.',
      'Melewatkan kata penyangkal seperti "tidak", "belum", atau "kecuali" di akhir kalimat soal.',
    ],
  },
  {
    id: 'bi-tf-dasar',
    mapel: 'Bahasa Indonesia',
    elemen: 'Teks Fiksi',
    levelBand: 'level_0',
    judul: 'Memahami Watak Tokoh & Latar Cerita dari Tindakan',
    prasyarat: 'Membedakan tokoh utama, ucapan dialog, dan peristiwa pembuka cerita',
    intiKonsep:
      'Watak tokoh tidak selalu ditulis langsung sebagai kata sifat (seperti "jujur" atau "keras kepala"), melainkan ditunjukkan lewat dialog, keputusan saat menghadapi masalah, dan reaksi tokoh lain.',
    contohLangkah: [
      'Temukan peristiwa inti atau konflik yang dihadapi tokoh dalam paragraf.',
      'Amati tindakan nyata tokoh untuk menyelesaikan konflik tersebut.',
      'Tarik satu kata sifat yang paling tepat menggambarkan alasan tindakan tokoh itu.',
    ],
    jebakanUmum: [
      'Menyimpulkan watak tokoh hanya dari satu kejadian kecil di awal cerita tanpa melihat akhir cerita.',
      'Tertukar antara perasaan sementara tokoh (sedih/panik) dengan sifat dasarnya.',
    ],
  },
  {
    id: 'bi-ti-inferensi',
    mapel: 'Bahasa Indonesia',
    elemen: 'Teks Informasi',
    levelBand: 'level_1_2',
    judul: 'Menyimpulkan Ide Pokok, Sebab-Akibat & Makna Grafik',
    prasyarat: 'Menemukan kalimat utama paragraf dan membaca sumbu tabel/infografis',
    intiKonsep:
      'Pada Level 1–2 hingga Cakap, soal menuntut penggabungan 2 informasi yang terpisah di paragraf atau grafik untuk menyimpulkan gagasan utama dan hubungan sebab-akibat.',
    contohLangkah: [
      'Gabungkan gagasan kalimat pertama dan kalimat penegas di akhir tiap paragraf.',
      'Untuk infografis/tabel, cek judul, satuan angka, dan baris pembanding sebelum menghitung selisih.',
      'Untuk soal PGK (banyak pilihan benar/Salah-Benar), uji setiap pernyataan satu per satu ke dalam teks.',
    ],
    jebakanUmum: [
      'Mengira contoh rincian di tengah paragraf adalah gagasan utama seluruh bacaan.',
      'Pada soal PGK Benar/Salah, hanya membaca separuh kalimat pernyataan yang memang benar lalu mengabaikan separuh sisanya yang keliru.',
    ],
  },
  {
    id: 'bi-eval-mahir',
    mapel: 'Bahasa Indonesia',
    elemen: 'Teks Fiksi',
    levelBand: 'cakap',
    judul: 'Evaluasi Pesan Moral, Sudut Pandang & Perbandingan Dua Teks',
    prasyarat: 'Mampu menyimpulkan amanat implisit dan membandingkan fakta antarparagraf',
    intiKonsep:
      'Soal Cakap/Mahir menguji kemampuan mengevaluasi keakuratan argumen, perbedaan penyajian dua teks, serta relevansi amanat cerita terhadap kehidupan nyata.',
    contohLangkah: [
      'Buat daftar kesamaan dan perbedaan antara Teks 1 dan Teks 2 (topik, sudut pandang, nada penulisan).',
      'Evaluasi apakah simpulan didukung data/bukti di teks atau sekadar opini penulis.',
      'Pilih pernyataan yang paling menyeluruh tanpa menambah asumsi di luar teks.',
    ],
    jebakanUmum: [
      'Memilih jawaban yang terdengar paling bijak secara umum tetapi tidak memiliki bukti di dalam teks.',
    ],
  },

  // ===================== MATEMATIKA =====================
  {
    id: 'mtk-bil-dasar',
    mapel: 'Matematika',
    elemen: 'Bilangan',
    levelBand: 'intervensi',
    judul: 'Operasi Hitung Bertahap, Pecahan Sederhana & Satuan Uang/Waktu',
    prasyarat: 'Penjumlahan, pengurangan, perkalian dasar, serta makna pembilang dan penyebut',
    intiKonsep:
      'Kunci soal bilangan adalah urutan operasi dan konsistensi satuan. Selalu ubah pecahan, desimal, atau persen ke bentuk yang sama sebelum membandingkan atau menjumlahkan.',
    contohLangkah: [
      'Tuliskan diketahui dan ditanya dengan satuannya (kg/gram, jam/menit, rupiah).',
      'Samakan penyebut untuk pecahan penjumlahan/pengurangan, atau ubah ke desimal/persen.',
      'Kerjakan perkalian/pembagian terlebih dahulu sebelum penjumlahan/pengurangan.',
    ],
    jebakanUmum: [
      'Menjumlahkan pembilang dan penyebut pecahan secara langsung (1/2 + 1/3 bukan 2/5!).',
      'Lupa mengonversi satuan waktu atau berat sebelum menghitung sisa/selisih.',
    ],
  },
  {
    id: 'mtk-alj-dasar',
    mapel: 'Matematika',
    elemen: 'Aljabar & Perbandingan',
    levelBand: 'level_0',
    judul: 'Pola Bilangan, Rasio Senilai & Model Kalimat Matematika',
    prasyarat: 'Mengenali selisih antar suku pola dan konsep perbandingan A : B',
    intiKonsep:
      'Soal cerita aljabar berubah menjadi mudah jika setiap hal yang belum diketahui diberi simbol/kotak sederhana, lalu hubungan antarbesaran ditulis sebagai persamaan atau tabel perbandingan.',
    contohLangkah: [
      'Cek selisih tetap (+ / -) atau rasio tetap (× / ÷) pada minimal 3 suku awal pola bilangan.',
      'Untuk perbandingan bagian-terhadap-total, jumlahkan angka perbandingan terlebih dahulu sebagai penyebut.',
      'Masukkan kembali hasil angka ke soal cerita untuk memastikan logikanya benar.',
    ],
    jebakanUmum: [
      'Menggunakan angka selisih perbandingan ketika yang diketahui adalah jumlah total (atau sebaliknya).',
    ],
  },
  {
    id: 'mtk-geo-aplikasi',
    mapel: 'Matematika',
    elemen: 'Geometri dan Pengukuran',
    levelBand: 'level_1_2',
    judul: 'Keliling, Luas Bangun Gabungan & Volume Bangun Ruang Kontekstual',
    prasyarat: 'Rumus luas/keliling persegi, persegi panjang, segitiga, lingkaran, serta kubus/balok',
    intiKonsep:
      'Pada bangun gabungan, keliling adalah panjang tepi paling luar saja (garis sekutu di dalam tidak ikut dijumlahkan!), sedangkan luas adalah jumlah luas masing-masing potongan bangun.',
    contohLangkah: [
      'Pecah gambar bangun gabungan menjadi bentuk sederhana yang ukurannya jelas.',
      'Cari panjang sisi yang tersembunyi dengan mengurangi sisi total terhadap sisi yang sejajar.',
      'Periksa apakah yang ditanya luas, keliling pagar, atau banyak keramik/biaya pemasangan.',
    ],
    jebakanUmum: [
      'Ikut menjumlahkan garis pembatas di tengah bangun saat menghitung keliling total.',
      'Tertukar antara jari-jari (r) dan diameter (d) pada bangun lingkaran/tabung.',
    ],
  },
  {
    id: 'mtk-data-mahir',
    mapel: 'Matematika',
    elemen: 'Data dan Ketidakpastian',
    levelBand: 'cakap',
    judul: 'Interpretasi Diagram, Mean/Median/Modus & Peluang Majemuk',
    prasyarat: 'Membaca diagram batang/lingkaran dan menghitung nilai rata-rata gabungan',
    intiKonsep:
      'Untuk data rata-rata (mean), selalu ingat rumus Total Nilai = Rata-rata × Banyak Data. Pada soal PGK Matematika, uji setiap opsi dengan perhitungan akurat, jangan dikira-kira.',
    contohLangkah: [
      'Jika rata-rata diketahui, hitung dulu jumlah nilai keseluruhan sebelum menambah atau mengurangi anggota.',
      'Urutkan seluruh data dari kecil ke besar terlebih dahulu sebelum mencari median.',
      'Pada diagram lingkaran persen/derajat, konversi dulu ke nilai mutlak memakai total 100% atau 360°.',
    ],
    jebakanUmum: [
      'Mencari median dari tabel frekuensi tanpa mengurutkan atau tanpa menjumlahkan frekuensi kumulatif.',
      'Langsung merata-ratakan dua rata-rata kelas tanpa memperhitungkan jumlah murid tiap kelas.',
    ],
  },

  // ===================== BAHASA INGGRIS =====================
  {
    id: 'bing-read-dasar',
    mapel: 'Bahasa Inggris',
    elemen: 'Reading Comprehension',
    levelBand: 'intervensi',
    judul: 'Scanning Specific Information & Main Idea in Short Texts',
    prasyarat: 'Mengenali kata tanya WH-Questions (What, Where, When, Who, How many)',
    intiKonsep:
      'Dalam soal Bahasa Inggris, banyak kata menggunakan parafrase (sinonim). Cocokkan inti pertanyaan dengan bagian paragraf yang membahas topik yang sama, lalu cek makna kalimat di sekitarnya.',
    contohLangkah: [
      'Identifikasi jenis teks lebih dulu (announcement, recount, procedure, narrative, atau report).',
      'Garis bawahi kata kunci pertanyaan dan cari kata bermakna mirip (synonym) di bacaan.',
      'Perhatikan kata hubung penting seperti "however", "although", dan "instead" karena sering mengubah makna.',
    ],
    jebakanUmum: [
      'Memilih opsi hanya karena satu katanya persis muncul di teks, padahal konteks kalimatnya berlawanan.',
    ],
  },
  {
    id: 'bing-voc-grammar',
    mapel: 'Bahasa Inggris',
    elemen: 'Vocabulary & Grammar',
    levelBand: 'level_0',
    judul: 'Pronoun Reference, Synonym in Context & Tense Signals',
    prasyarat: 'Subjek/objek pronomina (it, they, them, whose) dan penanda waktu lampau/kini',
    intiKonsep:
      'Makna kata atau rujukan kata ganti ("the word \'it\' refers to...") ditentukan oleh kalimat tepat sebelum kata tersebut muncul. Pastikan jumlah (tunggal/jamak) sesuai dengan kata penggantinya.',
    contohLangkah: [
      'Untuk soal "refers to", baca 1–2 kalimat sebelumnya dan cek kata benda tunggal vs jamak (singular/plural).',
      'Untuk kosakata sulit, ganti kata target dengan masing-masing opsi jawaban lalu nilai mana yang paling masuk akal.',
      'Cek penanda waktu (yesterday, since, every day, next week) sebelum memilih bentuk kata kerja.',
    ],
    jebakanUmum: [
      'Mengartikan kata secara harfiah satu per satu tanpa melihat konteks kalimat.',
    ],
  },
  {
    id: 'bing-func-infer',
    mapel: 'Bahasa Inggris',
    elemen: 'Functional & Multimodal Text',
    levelBand: 'level_1_2',
    judul: 'Author Purpose, Tone, & Drawing Inference from Notices/Charts',
    prasyarat: 'Memahami tujuan komunikatif teks fungsional dan deskripsi analitik',
    intiKonsep:
      'Soal Cakap/Mahir menanyakan maksud tersirat penulis ("What can be inferred...", "Why did the writer..."). Jawaban yang tepat harus merangkum maksud bacaan tanpa klaim berlebihan.',
    contohLangkah: [
      'Tanyakan pada diri sendiri: mengapa penulis membuat teks ini? (mengajak, memperingatkan, menjelaskan, atau menghibur).',
      'Pada notice/chart/schedule, periksa catatan kaki, batas waktu, dan pengecualian.',
      'Hindari opsi dengan kata ekstrem seperti "always", "never", atau "all" jika teks memakai kata "mostly" atau "some".',
    ],
    jebakanUmum: [
      'Tertarik pada opsi yang terlalu luas cakupannya atau menambah informasi di luar bacaan.',
    ],
  },
  {
    id: 'bing-eval-mahir',
    mapel: 'Bahasa Inggris',
    elemen: 'Reading Comprehension',
    levelBand: 'cakap',
    judul: 'Critical Argument Evaluation & Multi-Text Comparison',
    prasyarat: 'Menemukan gagasan tersirat dan membedakan fakta vs opini dalam teks eksposisi',
    intiKonsep:
      'Soal Bahasa Inggris tingkat Cakap dan Mahir menguji kemampuan membandingkan dua sudut pandang, mengevaluasi bukti argumen penulis, dan menentukan pernyataan PGK Benar/Salah.',
    contohLangkah: [
      'Identifikasi klaim utama dan bukti pendukung yang dipakai penulis pada setiap paragraf.',
      'Pada perbandingan dua teks, petakan bagian yang sejalan dan bagian yang kontras.',
      'Verifikasi setiap pernyataan PGK satu per satu dengan bukti eksplisit atau inferensi logis yang kuat.',
    ],
    jebakanUmum: [
      'Menganggap opini salah satu narasumber di teks sebagai fakta mutlak atau kesimpulan seluruh bacaan.',
    ],
  },
];

const LEVEL_RANK: Record<string, number> = {
  intervensi: 0,
  level_0: 1,
  level_1_2: 2,
  cakap: 3,
  mahir: 4,
};

function normalizeMapel(raw?: string): FocusMapel {
  const low = String(raw || '').toLowerCase();
  if (low.includes('matematika') || low === 'mtk') return 'Matematika';
  if (low.includes('inggris') || low === 'bing') return 'Bahasa Inggris';
  return 'Bahasa Indonesia';
}

export function saveLatestDrillResult(
  nisn: string,
  params: {
    mapel: FocusMapel;
    targetLevel: string;
    auditList: AuditAnswerItem[];
  }
) {
  if (!nisn || !Array.isArray(params.auditList) || params.auditList.length === 0) return;
  try {
    const analysis = buildCognitiveAnalysis({
      mapel: params.mapel,
      auditList: params.auditList,
      finalLevel: params.targetLevel,
    });
    const key = `pandu_tka_drill_latest_${nisn}`;
    const existingRaw = window.localStorage.getItem(key);
    const existing: Record<string, StoredDrillSummary> = existingRaw ? JSON.parse(existingRaw) : {};
    const weakDomains = (analysis.elementBreakdown || [])
      .filter((d) => d.pct < 70)
      .map((d) => d.elemen);
    const strongDomains = (analysis.elementBreakdown || [])
      .filter((d) => d.pct >= 70)
      .map((d) => d.elemen);

    existing[params.mapel] = {
      mapel: params.mapel,
      targetLevel: params.targetLevel,
      scorePct: analysis.scorePct,
      determinedLevel: analysis.finalLevel,
      weakDomains,
      strongDomains,
      domainBreakdown: (analysis.elementBreakdown || []).map((d) => ({
        elemen: d.elemen,
        benar: d.correct,
        total: d.total,
        persen: d.pct,
      })),
      completedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(key, JSON.stringify(existing));
  } catch {
    // ignore storage errors
  }
}

export function loadLatestDrillResults(nisn?: string): Record<string, StoredDrillSummary> {
  if (!nisn) return {};
  try {
    const raw = window.localStorage.getItem(`pandu_tka_drill_latest_${nisn}`);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function loadFocusReadProgress(nisn?: string): Record<string, boolean> {
  if (!nisn) return {};
  try {
    const raw = window.localStorage.getItem(`pandu_tka_focus_progress_${nisn}`);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function toggleFocusReadProgress(nisn: string, itemId: string): Record<string, boolean> {
  const current = loadFocusReadProgress(nisn);
  const next = { ...current, [itemId]: !current[itemId] };
  try {
    window.localStorage.setItem(`pandu_tka_focus_progress_${nisn}`, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

/**
 * Menyusun rencana Materi Fokus secara dinamis per siswa dari hasil tes resmi & drill terakhir.
 * Ringan di client-side tanpa beban kueri tambahan ke Supabase.
 */
export function buildStudentFocusPlan(params: {
  student: any;
  sessions: any[];
  drillHistory: Record<string, StoredDrillSummary>;
  includeEnglish?: boolean;
}): StudentFocusPlan {
  const { student, sessions, drillHistory, includeEnglish = true } = params;
  const areaPerbaikan: FocusRecommendation[] = [];
  const areaPeningkatan: FocusRecommendation[] = [];
  const usedIds = new Set<string>();

  const mapels: FocusMapel[] = includeEnglish
    ? ['Bahasa Indonesia', 'Matematika', 'Bahasa Inggris']
    : ['Bahasa Indonesia', 'Matematika'];

  for (const mapel of mapels) {
    const latestOfficial = (sessions || []).find(
      (s) => normalizeMapel(s.mapel) === mapel
    );
    const latestDrill = drillHistory?.[mapel];

    const studentActiveLevel =
      mapel === 'Bahasa Indonesia'
        ? student?.active_level_bindo || 'level_0'
        : mapel === 'Bahasa Inggris'
        ? student?.active_level_bing || 'level_0'
        : student?.active_level_mtk || 'level_0';

    const resolvedLevel =
      latestOfficial?.determined_level || latestDrill?.determinedLevel || studentActiveLevel;
    const rank = LEVEL_RANK[resolvedLevel] ?? 1;

    // Ekstrak breakdown domain dari hasil tes resmi & drill
    const domainList: Array<{ elemen: string; persen: number; source: string }> = [];
    const officialDomains = latestOfficial?.cognitive_analysis?.domain_breakdown;
    if (Array.isArray(officialDomains)) {
      for (const d of officialDomains) {
        if (d?.elemen) {
          domainList.push({
            elemen: String(d.elemen),
            persen: Number(d.persen ?? d.pct ?? 0),
            source: `Tes Resmi (${latestOfficial.score_percentage ?? 0}%)`,
          });
        }
      }
    } else if (Array.isArray(latestOfficial?.answers_detail) && latestOfficial.answers_detail.length > 0) {
      const parsed = buildCognitiveAnalysis({
        mapel,
        auditList: latestOfficial.answers_detail,
        finalLevel: resolvedLevel,
        scorePct: latestOfficial.score_percentage,
      });
      for (const d of parsed.elementBreakdown) {
        domainList.push({
          elemen: d.elemen,
          persen: d.pct,
          source: `Tes Resmi (${parsed.scorePct}%)`,
        });
      }
    }

    if (Array.isArray(latestDrill?.domainBreakdown)) {
      for (const d of latestDrill.domainBreakdown) {
        domainList.push({
          elemen: d.elemen,
          persen: d.persen,
          source: `Latihan Drill (${latestDrill.scorePct}%)`,
        });
      }
    }

    const catalogForMapel = FOCUS_MATERIAL_CATALOG.filter((m) => m.mapel === mapel);
    const weakDomains = domainList
      .filter((d) => d.persen < 70)
      .sort((a, b) => a.persen - b.persen);
    const strongDomains = domainList
      .filter((d) => d.persen >= 70)
      .sort((a, b) => b.persen - a.persen);

    const resolvedRankName = getStudentRankMeta(resolvedLevel).rankName;

    // 1. Area Perbaikan: domain terlemah (<70%) atau level fondasi/menengah
    if (weakDomains.length > 0) {
      for (const wd of weakDomains.slice(0, 2)) {
        const matched =
          catalogForMapel.find(
            (item) =>
              !usedIds.has(item.id) &&
              item.elemen.toLowerCase().includes(wd.elemen.toLowerCase().slice(0, 6))
          ) ||
          catalogForMapel.find(
            (item) => !usedIds.has(item.id) && (LEVEL_RANK[item.levelBand] ?? 1) <= Math.max(rank, 1)
          );
        if (matched && !usedIds.has(matched.id)) {
          usedIds.add(matched.id);
          areaPerbaikan.push({
            material: matched,
            bucket: 'perbaikan',
            reason: `Ketepatan pada elemen "${wd.elemen}" baru ${wd.persen}%. Perkuat konsep dasar & contoh langkah di sini sebelum lanjut ke soal bertahap.`,
            sourceBadge: wd.source,
            accuracyPct: wd.persen,
          });
        }
      }
    } else if (rank <= 1) {
      // Belum ada breakdown domain atau masih di Intervensi / Level 0
      const foundational = catalogForMapel.find(
        (item) => !usedIds.has(item.id) && (item.levelBand === 'intervensi' || item.levelBand === 'level_0')
      );
      if (foundational) {
        usedIds.add(foundational.id);
        areaPerbaikan.push({
          material: foundational,
          bucket: 'perbaikan',
          reason:
            latestOfficial || latestDrill
              ? `Posisi saat ini di Rank ${resolvedRankName}. Materi prasyarat ini membantu mengunci konsep inti ${mapel}.`
              : `Belum ada riwayat tes ${mapel}. Mulai dari penguatan prasyarat inti agar siap menghadapi Tes Resmi maupun Drill.`,
          sourceBadge: latestOfficial
            ? `Tes Resmi (${latestOfficial.score_percentage ?? 0}%)`
            : latestDrill
            ? `Latihan Drill (${latestDrill.scorePct}%)`
            : `Rank Aktif: ${resolvedRankName}`,
        });
      }
    }

    // 2. Area Peningkatan: naik level berikutnya (Level 1-2 -> Cakap -> Mahir) atau domain kuat siap HOTS
    const remainingForMapel = catalogForMapel
      .filter((item) => !usedIds.has(item.id))
      .sort((a, b) => (LEVEL_RANK[b.levelBand] ?? 0) - (LEVEL_RANK[a.levelBand] ?? 0));
    const nextMaterial =
      remainingForMapel.find(
        (item) => (LEVEL_RANK[item.levelBand] ?? 2) >= Math.min(rank + 1, 3)
      ) ||
      remainingForMapel[0];

    if (nextMaterial) {
      usedIds.add(nextMaterial.id);
      const topStrong = strongDomains[0];
      const nextRankName = getStudentRankMeta(nextMaterial.levelBand).rankName;
      areaPeningkatan.push({
        material: nextMaterial,
        bucket: 'peningkatan',
        reason: topStrong
          ? `Kamu sudah menguasai "${topStrong.elemen}" (${topStrong.persen}%). Tingkatkan ketelitian menuju Rank ${nextRankName} lewat materi pengayaan ini.`
          : `Materi target naik rank untuk menguasai tipe soal penalaran dan PGK pada ${mapel}.`,
        sourceBadge: latestOfficial
          ? `Target Naik Rank • ${resolvedRankName}`
          : latestDrill
          ? `Dari Drill Terakhir (${latestDrill.scorePct}%)`
          : `Jalur Pengayaan ${mapel}`,
        accuracyPct: topStrong?.persen,
      });
    }
  }

  const hasHistory =
    (sessions && sessions.length > 0) || Object.keys(drillHistory || {}).length > 0;

  return {
    areaPerbaikan,
    areaPeningkatan,
    summaryNote: hasHistory
      ? 'Daftar di bawah otomatis disusun dari kombinasi hasil Tes Resmi dan Latihan Drill terakhirmu (tersimpan ringan di perangkat ini).'
      : includeEnglish
      ? 'Kamu belum memiliki riwayat tes. Kami menampilkan peta materi awal Bahasa Indonesia, Matematika, & Bahasa Inggris agar kamu bisa bersiap sebelum tes.'
      : 'Kamu belum memiliki riwayat tes. Kami menampilkan peta materi awal Bahasa Indonesia & Matematika agar kamu bisa bersiap sebelum tes.',
  };
}
