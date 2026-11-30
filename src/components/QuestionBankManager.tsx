import React, { useState, useEffect } from 'react';
import {
  BookOpen,
  Plus,
  Sparkles,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  ShieldAlert,
  BarChart3,
  Table as TableIcon,
  FileText
} from 'lucide-react';
import { supabase } from '../lib/supabase';

interface QuestionBankManagerProps {
  staffSession: any;
}

const LEVEL_OPTIONS = [
  { value: 'intervensi', label: 'Intervensi (Prasyarat Dasar)' },
  { value: 'level_0', label: 'Level 0 (Konsep Inti)' },
  { value: 'level_1_2', label: 'Level 1–2 (Inferensial & Data Dasar)' },
  { value: 'cakap', label: 'Cakap (Penalaran Terstandar TKA)' },
  { value: 'mahir', label: 'Mahir (Evaluasi & HOTS Multi-Langkah)' },
];

const GENERATOR_TEMPLATES = [
  {
    mapel: 'Matematika',
    level_code: 'cakap',
    question_type: 'pg_tunggal',
    competency_indicator: 'Menghitung selisih dan rata-rata data pada diagram batang',
    stimulus_type: 'chart',
    stimulus_data: {
      title: 'Hasil Tangkapan Ikan Nelayan Pantai Tamperan (kg)',
      unit: 'kg',
      bars: [
        { label: 'Senin', value: 45 },
        { label: 'Selasa', value: 60 },
        { label: 'Rabu', value: 35 },
        { label: 'Kamis', value: 80 },
      ],
    },
    question_text:
      'Berdasarkan diagram batang hasil tangkapan ikan di atas, berapakah rata-rata hasil tangkapan ikan setiap harinya?',
    options_json: ['45 kg', '50 kg', '55 kg', '60 kg'],
    correct_answer: 2,
    hint_text: 'Jumlahkan seluruh tangkapan dari Senin sampai Kamis (45 + 60 + 35 + 80), lalu bagi dengan 4 hari.',
    explanation_text: 'Total tangkapan = 45 + 60 + 35 + 80 = 220 kg. Rata-rata = 220 : 4 = 55 kg.',
  },
  {
    mapel: 'Bahasa Indonesia',
    level_code: 'level_1_2',
    question_type: 'pgk_mcma',
    competency_indicator: 'Menarik simpulan informasi dari tabel jadwal kegiatan sekolah',
    stimulus_type: 'table',
    stimulus_data: {
      title: 'Jadwal Kegiatan Literasi Pagi SD Negeri Pacitan',
      headers: ['Hari', 'Kegiatan Utama', 'Tempat', 'Durasi'],
      rows: [
        ['Senin', 'Membaca Buku Cerita Rakyat', 'Perpustakaan', '20 menit'],
        ['Rabu', 'Meringkas Berita Anak', 'Ruang Kelas', '25 menit'],
        ['Jumat', 'Bercerita di Depan Teman', 'Halaman Sekolah', '30 menit'],
      ],
    },
    question_text:
      'Pilihlah DUA pernyataan yang paling tepat berdasarkan tabel jadwal literasi pagi di atas!',
    options_json: [
      'Kegiatan dengan durasi paling lama dilaksanakan di halaman sekolah.',
      'Semua kegiatan literasi dilaksanakan di dalam perpustakaan.',
      'Pada hari Rabu, murid berlatih meringkas berita anak selama 25 menit.',
      'Durasi membaca buku cerita rakyat lebih lama dibandingkan bercerita.',
    ],
    correct_answer: [0, 2],
    hint_text: 'Bandingkan kolom Tempat dan Durasi pada baris hari Rabu dan hari Jumat.',
    explanation_text: 'Pada hari Jumat di halaman sekolah durasinya 30 menit (paling lama), dan pada hari Rabu murid meringkas berita selama 25 menit.',
  },
  {
    mapel: 'Matematika',
    level_code: 'mahir',
    question_type: 'pg_tunggal',
    competency_indicator: 'Memecahkan masalah perbandingan harga dan diskon pada tabel',
    stimulus_type: 'table',
    stimulus_data: {
      title: 'Daftar Harga Paket Alat Tulis Koperasi Sekolah',
      headers: ['Nama Paket', 'Isi Paket', 'Harga Normal', 'Potongan'],
      rows: [
        ['Paket Hemat', '5 Buku Tulis + 2 Pensil', 'Rp20.000', 'Rp2.000'],
        ['Paket Cerdas', '10 Buku Tulis + 4 Pensil', 'Rp38.000', 'Rp5.000'],
      ],
    },
    question_text:
      'Rani membutuhkan 10 buku tulis dan 4 pensil. Berapa rupiah yang dapat dihemat Rani jika membeli 1 Paket Cerdas dibandingkan membeli 2 Paket Hemat?',
    options_json: ['Rp2.000', 'Rp3.000', 'Rp4.000', 'Rp5.000'],
    correct_answer: 1,
    hint_text: 'Hitung harga bayar setelah potongan untuk 2 Paket Hemat, lalu bandingkan dengan 1 Paket Cerdas.',
    explanation_text: '1 Paket Hemat = Rp20.000 - Rp2.000 = Rp18.000 (2 paket = Rp36.000). 1 Paket Cerdas = Rp38.000 - Rp5.000 = Rp33.000. Selisih hemat = Rp36.000 - Rp33.000 = Rp3.000.',
  },
  {
    mapel: 'Bahasa Indonesia',
    level_code: 'cakap',
    question_type: 'pgk_kategori',
    competency_indicator: 'Menilai kesesuaian pernyataan (Benar/Salah) berdasarkan teks informasi',
    stimulus_type: 'text',
    stimulus_data: {
      title: 'Pelestarian Penyu di Pantai Taman Pacitan',
      body: 'Konservasi penyu di Pantai Taman membantu menjaga populasi penyu yang terancam punah. Telur penyu yang ditemukan di pesisir dipindahkan ke tempat penetasan semi-alami agar aman dari predator. Setelah menetas, tukik dirawat sementara sebelum dilepasliarkan kembali ke laut lepas.',
    },
    question_text:
      'Tentukan apakah setiap pernyataan berikut BENAR atau SALAH berdasarkan teks di atas!',
    options_json: [
      'Telur penyu dibiarkan di pasir pantai terbuka hingga menetas sendiri.',
      'Tukik dilepasliarkan kembali ke laut setelah dirawat sementara.',
      'Konservasi di Pantai Taman bertujuan menjaga populasi penyu.',
    ],
    correct_answer: [false, true, true],
    hint_text: 'Perhatikan kalimat kedua mengenai tempat penetasan semi-alami.',
    explanation_text: 'Pernyataan 1 Salah karena telur dipindahkan ke tempat penetasan semi-alami; Pernyataan 2 dan 3 Benar sesuai teks.',
  },
];

const StimulusPreviewBox: React.FC<{ type: string; data: any }> = ({ type, data }) => {
  if (!data || type === 'none') return null;

  if (type === 'text' || type === 'teks') {
    return (
      <div className="p-3 rounded-xl bg-white border border-slate-200 text-xs space-y-1">
        {data.title && <p className="font-extrabold text-slate-900">{data.title}</p>}
        <p className="text-slate-700 leading-relaxed">{data.body}</p>
      </div>
    );
  }

  if (type === 'table' || type === 'tabel_json') {
    const headers: string[] = data.headers || [];
    const rows: string[][] = data.rows || [];
    return (
      <div className="p-3 rounded-xl bg-white border border-slate-200 text-xs space-y-2 overflow-x-auto">
        {data.title && <p className="font-extrabold text-slate-900">{data.title}</p>}
        <table className="w-full border-collapse border border-slate-200 text-left">
          <thead>
            <tr className="bg-slate-100">
              {headers.map((h, i) => (
                <th key={i} className="p-2 border border-slate-200 font-bold text-slate-800">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, ri) => (
              <tr key={ri}>
                {r.map((cell, ci) => (
                  <td key={ci} className="p-2 border border-slate-200 text-slate-700">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (type === 'chart' || type === 'chart_json') {
    const bars: { label: string; value: number }[] = data.bars || [];
    const maxVal = Math.max(...bars.map((b) => Number(b.value) || 0), 1);
    return (
      <div className="p-3 rounded-xl bg-white border border-slate-200 text-xs space-y-2.5">
        {data.title && <p className="font-extrabold text-slate-900">{data.title}</p>}
        <div className="space-y-2">
          {bars.map((b, i) => {
            const pct = Math.round(((Number(b.value) || 0) / maxVal) * 100);
            return (
              <div key={i} className="space-y-0.5">
                <div className="flex justify-between text-[11px] font-semibold text-slate-700">
                  <span>{b.label}</span>
                  <span>
                    {b.value} {data.unit || ''}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-[#1D63DC] rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return null;
};

export const QuestionBankManager: React.FC<QuestionBankManagerProps> = ({ staffSession }) => {
  const { staff } = staffSession;
  const [questions, setQuestions] = useState<any[]>([]);
  const [filterMapel, setFilterMapel] = useState<string>('Semua');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [mapel, setMapel] = useState('Bahasa Indonesia');
  const [levelCode, setLevelCode] = useState('level_0');
  const [questionType, setQuestionType] = useState<'pg_tunggal' | 'pgk_mcma' | 'pgk_kategori'>('pg_tunggal');
  const [competency, setCompetency] = useState('');
  const [stimulusType, setStimulusType] = useState<'none' | 'text' | 'table' | 'chart'>('none');

  const [stimTitle, setStimTitle] = useState('');
  const [stimBody, setStimBody] = useState('');
  const [tableHeadersText, setTableHeadersText] = useState('Kolom 1, Kolom 2, Kolom 3');
  const [tableRowsText, setTableRowsText] = useState('Data A1, Data A2, Data A3\nData B1, Data B2, Data B3');
  const [chartUnit, setChartUnit] = useState('buah');
  const [chartBarsText, setChartBarsText] = useState('Senin:40\nSelasa:65\nRabu:50');

  const [questionText, setQuestionText] = useState('');
  const [options, setOptions] = useState<string[]>(['Pilihan A', 'Pilihan B', 'Pilihan C', 'Pilihan D']);
  const [singleCorrect, setSingleCorrect] = useState<number>(0);
  const [mcmaCorrect, setMcmaCorrect] = useState<number[]>([0, 1]);
  const [catCorrect, setCatCorrect] = useState<boolean[]>([true, false, true]);
  const [hintText, setHintText] = useState('');
  const [explanationText, setExplanationText] = useState('');
  const [isOfficialExam, setIsOfficialExam] = useState(true);
  const [isDrillAvailable, setIsDrillAvailable] = useState(true);
  const [genIndex, setGenIndex] = useState(0);

  const loadQuestions = async () => {
    if (!staff?.id) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.rpc('staff_get_questions', {
        p_staff_id: staff.id,
        p_mapel: filterMapel,
      });
      if (error) throw error;
      if (data?.success) setQuestions(data.questions || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestions();
  }, [staff?.id, filterMapel]);

  const buildStimulusPayload = () => {
    if (stimulusType === 'none') return null;
    if (stimulusType === 'text') {
      return { title: stimTitle, body: stimBody };
    }
    if (stimulusType === 'table') {
      const headers = tableHeadersText.split(',').map((h) => h.trim()).filter(Boolean);
      const rows = tableRowsText
        .split('\n')
        .map((line) => line.split(',').map((c) => c.trim()))
        .filter((r) => r.length > 0 && r[0] !== '');
      return { title: stimTitle, headers, rows };
    }
    if (stimulusType === 'chart') {
      const bars = chartBarsText
        .split('\n')
        .map((line) => {
          const [label, val] = line.split(':');
          return { label: (label || '').trim(), value: Number(val) || 0 };
        })
        .filter((b) => b.label);
      return { title: stimTitle, unit: chartUnit, bars };
    }
    return null;
  };

  const applyGeneratedTemplate = () => {
    const tpl = GENERATOR_TEMPLATES[genIndex % GENERATOR_TEMPLATES.length];
    setGenIndex((prev) => prev + 1);

    setMapel(tpl.mapel);
    setLevelCode(tpl.level_code);
    setQuestionType(tpl.question_type as any);
    setCompetency(tpl.competency_indicator);
    setStimulusType(tpl.stimulus_type as any);
    setStimTitle((tpl.stimulus_data as any)?.title || '');

    if (tpl.stimulus_type === 'text') {
      setStimBody((tpl.stimulus_data as any)?.body || '');
    } else if (tpl.stimulus_type === 'table') {
      setTableHeadersText(((tpl.stimulus_data as any)?.headers || []).join(', '));
      setTableRowsText(
        ((tpl.stimulus_data as any)?.rows || []).map((r: string[]) => r.join(', ')).join('\n')
      );
    } else if (tpl.stimulus_type === 'chart') {
      setChartUnit((tpl.stimulus_data as any)?.unit || '');
      setChartBarsText(
        ((tpl.stimulus_data as any)?.bars || []).map((b: any) => `${b.label}:${b.value}`).join('\n')
      );
    }

    setQuestionText(tpl.question_text);
    setOptions(tpl.options_json);
    if (tpl.question_type === 'pg_tunggal') {
      setSingleCorrect(Number(tpl.correct_answer) || 0);
    } else if (tpl.question_type === 'pgk_mcma') {
      setMcmaCorrect((tpl.correct_answer as number[]) || [0]);
    } else {
      setCatCorrect((tpl.correct_answer as boolean[]) || [true, false, true]);
    }
    setHintText(tpl.hint_text);
    setExplanationText(tpl.explanation_text);
  };

  const openNewQuestionModal = () => {
    setEditingId(null);
    setCompetency('');
    setStimulusType('none');
    setStimTitle('');
    setStimBody('');
    setQuestionText('');
    setOptions(['', '', '', '']);
    setSingleCorrect(0);
    setHintText('');
    setExplanationText('');
    setIsOfficialExam(true);
    setIsDrillAvailable(true);
    setIsModalOpen(true);
  };

  const openEditQuestionModal = (q: any) => {
    setEditingId(q.id);
    setMapel(q.mapel);
    setLevelCode(q.level_code);
    setQuestionType(q.question_type);
    setCompetency(q.competency_indicator || '');
    setStimulusType(q.stimulus_type || 'none');
    setStimTitle(q.stimulus_data?.title || '');
    setStimBody(q.stimulus_data?.body || '');
    if (q.stimulus_type === 'table') {
      setTableHeadersText((q.stimulus_data?.headers || []).join(', '));
      setTableRowsText((q.stimulus_data?.rows || []).map((r: string[]) => r.join(', ')).join('\n'));
    } else if (q.stimulus_type === 'chart') {
      setChartUnit(q.stimulus_data?.unit || '');
      setChartBarsText((q.stimulus_data?.bars || []).map((b: any) => `${b.label}:${b.value}`).join('\n'));
    }
    setQuestionText(q.question_text || '');
    setOptions(q.options_json || ['', '', '', '']);
    if (q.question_type === 'pg_tunggal') setSingleCorrect(Number(q.correct_answer) || 0);
    if (q.question_type === 'pgk_mcma') setMcmaCorrect(q.correct_answer || [0]);
    if (q.question_type === 'pgk_kategori') setCatCorrect(q.correct_answer || [true, false, true]);
    setHintText(q.hint_text || '');
    setExplanationText(q.explanation_text || '');
    setIsOfficialExam(Boolean(q.is_official_exam));
    setIsDrillAvailable(Boolean(q.is_drill_available));
    setIsModalOpen(true);
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const cleanOptions = options.map((o) => o.trim()).filter(Boolean);
      const correctPayload =
        questionType === 'pg_tunggal'
          ? singleCorrect
          : questionType === 'pgk_mcma'
          ? mcmaCorrect
          : catCorrect.slice(0, cleanOptions.length);

      const { data, error } = await supabase.rpc('staff_upsert_question', {
        p_staff_id: staff.id,
        p_question_id: editingId,
        p_mapel: mapel,
        p_level_code: levelCode,
        p_question_type: questionType,
        p_competency_indicator: competency,
        p_stimulus_type: stimulusType,
        p_stimulus_data: buildStimulusPayload(),
        p_question_text: questionText,
        p_options_json: cleanOptions,
        p_correct_answer: correctPayload,
        p_hint_text: hintText,
        p_explanation_text: explanationText,
        p_is_official_exam: isOfficialExam,
        p_is_drill_available: isDrillAvailable,
      });
      if (error) throw error;
      if (!data.success) {
        setFeedback({ type: 'err', text: data.message });
      } else {
        setFeedback({ type: 'ok', text: data.message });
        setIsModalOpen(false);
        loadQuestions();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal menyimpan butir soal.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteQuestion = async (qId: string) => {
    if (!window.confirm('Hapus butir soal ini dari Bank Soal?')) return;
    const { data } = await supabase.rpc('staff_delete_question', {
      p_staff_id: staff.id,
      p_question_id: qId,
    });
    if (data?.success) {
      setFeedback({ type: 'ok', text: data.message });
      loadQuestions();
    }
  };

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#1D63DC]" />
            <span>Bank Soal Terkurasi & Generator Ilustrasi/Data ({questions.length} Butir)</span>
          </h3>
          <p className="text-xs text-slate-500">
            Digunakan untuk tes diagnosis bertoken maupun latihan drill adaptif murid
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterMapel}
            onChange={(e) => setFilterMapel(e.target.value)}
            className="text-xs font-bold border border-slate-200 rounded-xl px-3 py-2 bg-slate-50"
          >
            <option value="Semua">Semua Mata Uji</option>
            <option value="Bahasa Indonesia">Bahasa Indonesia</option>
            <option value="Matematika">Matematika</option>
          </select>

          <button
            type="button"
            onClick={openNewQuestionModal}
            className="inline-flex items-center gap-1.5 bg-[#1D63DC] hover:bg-blue-700 text-white font-bold text-xs px-4 py-2 rounded-xl"
          >
            <Plus className="w-4 h-4" />
            Buat / Generate Soal
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
            feedback.type === 'ok' ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
          }`}
        >
          {feedback.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {loading ? (
        <p className="text-xs text-slate-400 py-8 text-center">Memuat Bank Soal...</p>
      ) : questions.length === 0 ? (
        <div className="p-8 text-center border border-dashed border-slate-200 rounded-2xl space-y-2">
          <p className="text-xs font-bold text-slate-700">Belum ada butir soal di Bank Soal sekolah</p>
          <p className="text-[11px] text-slate-500">
            Klik "Buat / Generate Soal" lalu gunakan tombol Generator Ilustrasi/Data untuk membuat soal cepat.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {questions.map((q, idx) => (
            <div key={q.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                  <span className="px-2 py-0.5 rounded-md bg-slate-800 text-white">#{idx + 1}</span>
                  <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800">{q.mapel}</span>
                  <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 uppercase">
                    {q.level_code}
                  </span>
                  {q.stimulus_type !== 'none' && (
                    <span className="px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 inline-flex items-center gap-1">
                      {q.stimulus_type === 'chart' ? (
                        <BarChart3 className="w-3 h-3" />
                      ) : q.stimulus_type === 'table' ? (
                        <TableIcon className="w-3 h-3" />
                      ) : (
                        <FileText className="w-3 h-3" />
                      )}
                      Data {q.stimulus_type}
                    </span>
                  )}
                  {q.is_official_exam && (
                    <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                      Ujian Resmi
                    </span>
                  )}
                  {q.is_drill_available && (
                    <span className="px-2 py-0.5 rounded-md bg-cyan-100 text-cyan-800">
                      Drill Mandiri
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditQuestionModal(q)}
                    className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteQuestion(q.id)}
                    className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <p className="text-[11px] font-semibold text-slate-500">
                Indikator: {q.competency_indicator}
              </p>
              <p className="text-xs font-bold text-slate-900">{q.question_text}</p>
            </div>
          ))}
        </div>
      )}

      {/* MODAL POP-UP EDITOR & GENERATOR SOAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-2xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-2xl rounded-2xl border border-slate-200 shadow-xl overflow-hidden my-8">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-extrabold text-sm text-slate-900">
                {editingId ? 'Ubah Butir Bank Soal' : 'Buat / Generate Soal dengan Ilustrasi & Data'}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={applyGeneratedTemplate}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Generate Contoh Data/Grafik
                </button>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveQuestion} className="p-5 space-y-3.5 text-xs max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Mata Uji *</label>
                  <select
                    value={mapel}
                    onChange={(e) => setMapel(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                  >
                    <option value="Bahasa Indonesia">Bahasa Indonesia</option>
                    <option value="Matematika">Matematika</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Level TKA *</label>
                  <select
                    value={levelCode}
                    onChange={(e) => setLevelCode(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                  >
                    {LEVEL_OPTIONS.map((lv) => (
                      <option key={lv.value} value={lv.value}>
                        {lv.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Bentuk Soal *</label>
                  <select
                    value={questionType}
                    onChange={(e) => setQuestionType(e.target.value as any)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                  >
                    <option value="pg_tunggal">PG Tunggal (1 Benar)</option>
                    <option value="pgk_mcma">PGK MCMA (&gt;1 Benar)</option>
                    <option value="pgk_kategori">PGK Kategori (Benar/Salah)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Indikator Kompetensi TKA *</label>
                <input
                  type="text"
                  required
                  value={competency}
                  onChange={(e) => setCompetency(e.target.value)}
                  placeholder="Contoh: Menarik simpulan dari grafik batang sederhana"
                  className="w-full border border-slate-300 rounded-xl px-3 py-2"
                />
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800">Stimulus Ilustrasi / Data Pendukung</label>
                  <select
                    value={stimulusType}
                    onChange={(e) => setStimulusType(e.target.value as any)}
                    className="border border-slate-300 rounded-lg px-2.5 py-1 bg-white font-bold"
                  >
                    <option value="none">Tanpa Stimulus</option>
                    <option value="text">Teks Bacaan</option>
                    <option value="table">Tabel Data</option>
                    <option value="chart">Grafik Batang</option>
                  </select>
                </div>

                {stimulusType !== 'none' && (
                  <>
                    <input
                      type="text"
                      value={stimTitle}
                      onChange={(e) => setStimTitle(e.target.value)}
                      placeholder="Judul Teks / Tabel / Grafik"
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                    />
                    {stimulusType === 'text' && (
                      <textarea
                        rows={3}
                        value={stimBody}
                        onChange={(e) => setStimBody(e.target.value)}
                        placeholder="Tuliskan paragraf bacaan..."
                        className="w-full border border-slate-300 rounded-xl p-2.5 bg-white"
                      />
                    )}
                    {stimulusType === 'table' && (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={tableHeadersText}
                          onChange={(e) => setTableHeadersText(e.target.value)}
                          placeholder="Header kolom dipisah koma"
                          className="w-full border border-slate-300 rounded-xl px-3 py-1.5 bg-white font-mono"
                        />
                        <textarea
                          rows={3}
                          value={tableRowsText}
                          onChange={(e) => setTableRowsText(e.target.value)}
                          placeholder="Baris data dipisah koma, 1 baris per enter"
                          className="w-full border border-slate-300 rounded-xl p-2 bg-white font-mono"
                        />
                      </div>
                    )}
                    {stimulusType === 'chart' && (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={chartUnit}
                          onChange={(e) => setChartUnit(e.target.value)}
                          placeholder="Satuan grafik (misal: kg, siswa, buku)"
                          className="w-full border border-slate-300 rounded-xl px-3 py-1.5 bg-white"
                        />
                        <textarea
                          rows={3}
                          value={chartBarsText}
                          onChange={(e) => setChartBarsText(e.target.value)}
                          placeholder="Label:Nilai (contoh Senin:45)"
                          className="w-full border border-slate-300 rounded-xl p-2 bg-white font-mono"
                        />
                      </div>
                    )}

                    <div className="pt-1 space-y-1">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">
                        Pratinjau Tampilan Murid:
                      </span>
                      <StimulusPreviewBox type={stimulusType} data={buildStimulusPayload()} />
                    </div>
                  </>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Pertanyaan Soal *</label>
                <textarea
                  rows={2}
                  required
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl p-2.5"
                />
              </div>

              <div className="space-y-2">
                <label className="block font-bold text-slate-700">Pilihan Jawaban / Pernyataan & Kunci *</label>
                {options.map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    {questionType === 'pg_tunggal' && (
                      <input
                        type="radio"
                        name="singleCorrect"
                        checked={singleCorrect === idx}
                        onChange={() => setSingleCorrect(idx)}
                      />
                    )}
                    {questionType === 'pgk_mcma' && (
                      <input
                        type="checkbox"
                        checked={mcmaCorrect.includes(idx)}
                        onChange={(e) =>
                          setMcmaCorrect((prev) =>
                            e.target.checked ? [...prev, idx] : prev.filter((i) => i !== idx)
                          )
                        }
                      />
                    )}
                    {questionType === 'pgk_kategori' && (
                      <select
                        value={catCorrect[idx] ? 'true' : 'false'}
                        onChange={(e) => {
                          const next = [...catCorrect];
                          next[idx] = e.target.value === 'true';
                          setCatCorrect(next);
                        }}
                        className="border border-slate-300 rounded-lg px-2 py-1.5 bg-white font-bold"
                      >
                        <option value="true">Benar</option>
                        <option value="false">Salah</option>
                      </select>
                    )}
                    <input
                      type="text"
                      required={idx < 3}
                      value={opt}
                      onChange={(e) => {
                        const next = [...options];
                        next[idx] = e.target.value;
                        setOptions(next);
                      }}
                      placeholder={`Opsi / Pernyataan ${idx + 1}`}
                      className="flex-1 border border-slate-300 rounded-xl px-3 py-1.5"
                    />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Petunjuk (Hint untuk Drill)</label>
                  <input
                    type="text"
                    value={hintText}
                    onChange={(e) => setHintText(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Pembahasan Singkat</label>
                  <input
                    type="text"
                    value={explanationText}
                    onChange={(e) => setExplanationText(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="inline-flex items-center gap-2 font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={isOfficialExam}
                    onChange={(e) => setIsOfficialExam(e.target.checked)}
                  />
                  <span>Gunakan untuk Tes Diagnosis Resmi (Bertoken)</span>
                </label>
                <label className="inline-flex items-center gap-2 font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={isDrillAvailable}
                    onChange={(e) => setIsDrillAvailable(e.target.checked)}
                  />
                  <span>Gunakan untuk Latihan Drill Mandiri</span>
                </label>
              </div>

              <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-[#1D63DC] text-white font-bold"
                >
                  {submitting ? 'Menyimpan...' : 'Simpan ke Bank Soal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
