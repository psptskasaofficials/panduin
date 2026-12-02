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
  FileText,
  Image as ImageIcon,
  Upload,
  Brain,
  Eye
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { compressImageFileToDataUrl, isValidImageSrc } from '../lib/imageUpload';
import {
  analyzeQuestionBank,
  generateAnalystDraftQuestion,
  type StandardJenjang,
  type StandardMapel,
} from '../lib/questionAnalyzer';
import { StudentQuestionPreview } from './StudentQuestionPreview';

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

const ELEMEN_OPTIONS: Record<string, string[]> = {
  'Bahasa Indonesia': ['Teks Informasi', 'Teks Fiksi', 'Teks Sastra'],
  Matematika: ['Bilangan', 'Geometri dan Pengukuran', 'Data dan Ketidakpastian', 'Aljabar & Perbandingan'],
  'Bahasa Inggris': ['Reading Comprehension', 'Vocabulary & Grammar', 'Functional & Multimodal Text'],
};

const JENJANG_OPTIONS = [
  { value: 'SEMUA', label: 'Semua Jenjang (Lintas Level)' },
  { value: 'SD', label: 'SD / MI' },
  { value: 'SMP', label: 'SMP / MTs' },
  { value: 'SMA/SMK', label: 'SMA / SMK / MA' },
];

const normalizeStimTypeForForm = (
  rawType?: string
): 'none' | 'text' | 'table' | 'chart' | 'gambar_url' => {
  if (rawType === 'teks' || rawType === 'text') return 'text';
  if (rawType === 'tabel_json' || rawType === 'table') return 'table';
  if (rawType === 'chart_json' || rawType === 'chart') return 'chart';
  if (rawType === 'gambar_url') return 'gambar_url';
  return 'none';
};

const StimulusPreviewBox: React.FC<{ type: string; data: any }> = ({ type, data }) => {
  if (!data || type === 'none') return null;

  const attachedImg = data.url || data.gambar_url || data.image_url;

  if (type === 'gambar_url' && isValidImageSrc(attachedImg)) {
    return (
      <div className="p-3 rounded-xl bg-white border border-slate-200 text-xs space-y-2 text-center">
        {data.title && <p className="font-extrabold text-slate-900">{data.title}</p>}
        <img
          src={attachedImg}
          alt={data.title || 'Ilustrasi Soal'}
          className="max-h-56 rounded-xl mx-auto border border-slate-200 object-contain"
        />
      </div>
    );
  }

  if (type === 'text' || type === 'teks') {
    return (
      <div className="p-3 rounded-xl bg-white border border-slate-200 text-xs space-y-2">
        {data.title && <p className="font-extrabold text-slate-900">{data.title}</p>}
        {isValidImageSrc(attachedImg) && (
          <img
            src={attachedImg}
            alt={data.title || 'Gambar Pendukung'}
            className="max-h-44 rounded-lg mx-auto border border-slate-200 object-contain"
          />
        )}
        <p className="text-slate-700 leading-relaxed whitespace-pre-line">{data.body || data.text}</p>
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
  const role: string = staff?.role || 'teacher';
  const canModifyExisting = role === 'super_admin' || role === 'supervisor';
  const [questions, setQuestions] = useState<any[]>([]);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const [filterMapel, setFilterMapel] = useState<string>('Semua');
  const [filterJenjang, setFilterJenjang] = useState<string>('SEMUA');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [mapel, setMapel] = useState('Bahasa Indonesia');
  const [jenjang, setJenjang] = useState('SEMUA');
  const [elemen, setElemen] = useState('Teks Informasi');
  const [subElemen, setSubElemen] = useState('');
  const [levelCode, setLevelCode] = useState('level_0');
  const [questionType, setQuestionType] = useState<'pg_tunggal' | 'pgk_mcma' | 'pgk_kategori'>('pg_tunggal');
  const [competency, setCompetency] = useState('');
  const [stimulusType, setStimulusType] = useState<'none' | 'text' | 'table' | 'chart' | 'gambar_url'>('none');

  const [stimTitle, setStimTitle] = useState('');
  const [stimBody, setStimBody] = useState('');
  const [stimImageUrl, setStimImageUrl] = useState('');
  const [stimKategoriLabels, setStimKategoriLabels] = useState<string[] | null>(null);
  const [stimExtraImages, setStimExtraImages] = useState<string[]>([]);
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);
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
  const [analystBanner, setAnalystBanner] = useState<string | null>(null);

  const loadQuestions = async () => {
    if (!staff?.id) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.rpc('staff_get_questions_v2', {
        p_staff_id: staff.id,
        p_mapel: filterMapel,
        p_jenjang: filterJenjang,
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
  }, [staff?.id, filterMapel, filterJenjang]);

  const buildStimulusPayload = () => {
    const cleanImg = stimImageUrl.trim();
    const metaExtras = {
      ...(stimExtraImages.length > 0 ? { extra_images: stimExtraImages } : {}),
      ...(questionType === 'pgk_kategori' && stimKategoriLabels && stimKategoriLabels.length >= 2
        ? { kategori_labels: stimKategoriLabels }
        : {}),
    };
    if (stimulusType === 'none') {
      return Object.keys(metaExtras).length > 0 ? metaExtras : null;
    }
    if (stimulusType === 'gambar_url') {
      return { title: stimTitle, url: cleanImg, ...metaExtras };
    }
    if (stimulusType === 'text') {
      return cleanImg
        ? { title: stimTitle, body: stimBody, image_url: cleanImg, ...metaExtras }
        : { title: stimTitle, body: stimBody, ...metaExtras };
    }
    if (stimulusType === 'table') {
      const headers = tableHeadersText.split(',').map((h) => h.trim()).filter(Boolean);
      const rows = tableRowsText
        .split('\n')
        .map((line) => line.split(',').map((c) => c.trim()))
        .filter((r) => r.length > 0 && r[0] !== '');
      return cleanImg
        ? { title: stimTitle, headers, rows, image_url: cleanImg, ...metaExtras }
        : { title: stimTitle, headers, rows, ...metaExtras };
    }
    if (stimulusType === 'chart') {
      const bars = chartBarsText
        .split('\n')
        .map((line) => {
          const [label, val] = line.split(':');
          return { label: (label || '').trim(), value: Number(val) || 0 };
        })
        .filter((b) => b.label);
      return cleanImg
        ? { title: stimTitle, unit: chartUnit, bars, image_url: cleanImg, ...metaExtras }
        : { title: stimTitle, unit: chartUnit, bars, ...metaExtras };
    }
    return null;
  };

  const handleStimulusFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageUploadError(null);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      setStimImageUrl(dataUrl);
    } catch (err: any) {
      setImageUploadError(err.message || 'Gagal memproses gambar.');
    } finally {
      e.target.value = '';
    }
  };

  const applyGeneratedTemplate = (
    preferredScope?: 'Semua' | StandardMapel,
    preferredJenjang?: StandardJenjang
  ) => {
    const scope =
      preferredScope ||
      (filterMapel === 'Bahasa Indonesia' ||
      filterMapel === 'Matematika' ||
      filterMapel === 'Bahasa Inggris'
        ? filterMapel
        : 'Semua');
    const targetJenjang =
      preferredJenjang ||
      ((filterJenjang as StandardJenjang) || 'SEMUA');
    const draft = generateAnalystDraftQuestion(questions, scope, genIndex, targetJenjang);
    setGenIndex((prev) => prev + 1);
    setAnalystBanner(draft.analystNote);

    setMapel(draft.mapel);
    setJenjang(draft.jenjang || targetJenjang || 'SEMUA');
    setElemen(draft.elemen);
    setSubElemen(draft.sub_elemen);
    setLevelCode(draft.level_code);
    setQuestionType(draft.question_type);
    setCompetency(draft.competency_indicator);
    setStimulusType(draft.stimulus_type);
    setStimTitle(draft.stimulus_data?.title || '');
    setStimImageUrl('');
    setStimKategoriLabels(
      Array.isArray(draft.stimulus_data?.kategori_labels) ? draft.stimulus_data.kategori_labels : null
    );
    setStimExtraImages(
      Array.isArray(draft.stimulus_data?.extra_images) ? draft.stimulus_data.extra_images : []
    );
    setImageUploadError(null);

    if (draft.stimulus_type === 'text') {
      setStimBody(draft.stimulus_data?.body || '');
    } else if (draft.stimulus_type === 'table') {
      setTableHeadersText((draft.stimulus_data?.headers || []).join(', '));
      setTableRowsText(
        (draft.stimulus_data?.rows || []).map((r: string[]) => r.join(', ')).join('\n')
      );
    } else if (draft.stimulus_type === 'chart') {
      setChartUnit(draft.stimulus_data?.unit || '');
      setChartBarsText(
        (draft.stimulus_data?.bars || []).map((b: any) => `${b.label}:${b.value}`).join('\n')
      );
    }

    setQuestionText(draft.question_text);
    setOptions(draft.options_json);
    if (draft.question_type === 'pg_tunggal') {
      setSingleCorrect(Number(draft.correct_answer) || 0);
    } else if (draft.question_type === 'pgk_mcma') {
      setMcmaCorrect((draft.correct_answer as number[]) || [0]);
    } else {
      setCatCorrect((draft.correct_answer as boolean[]) || [true, false, true]);
    }
    setHintText(draft.hint_text);
    setExplanationText(draft.explanation_text);
  };

  const openNewQuestionModal = (autoGenerate = false) => {
    setEditingId(null);
    setAnalystBanner(null);
    setImageUploadError(null);
    setIsModalOpen(true);
    if (autoGenerate) {
      applyGeneratedTemplate();
      return;
    }
    const defaultMapel =
      filterMapel === 'Matematika'
        ? 'Matematika'
        : filterMapel === 'Bahasa Inggris'
        ? 'Bahasa Inggris'
        : 'Bahasa Indonesia';
    setMapel(defaultMapel);
    setJenjang(filterJenjang || 'SEMUA');
    setElemen(ELEMEN_OPTIONS[defaultMapel]?.[0] || 'Teks Informasi');
    setSubElemen('');
    setCompetency('');
    setStimulusType('none');
    setStimTitle('');
    setStimBody('');
    setStimImageUrl('');
    setStimKategoriLabels(null);
    setStimExtraImages([]);
    setQuestionText('');
    setOptions(['', '', '', '']);
    setSingleCorrect(0);
    setHintText('');
    setExplanationText('');
    setIsOfficialExam(true);
    setIsDrillAvailable(true);
  };

  const openEditQuestionModal = (q: any) => {
    if (!canModifyExisting) {
      setFeedback({
        type: 'err',
        text: 'Akses ditolak: Guru dan Kepala Sekolah tidak dapat mengubah butir soal yang sudah ada.',
      });
      return;
    }
    const stimObj = q.stimulus_data || q.stimulus_content || {};
    const formStimType = normalizeStimTypeForForm(q.stimulus_type);
    setEditingId(q.id);
    setAnalystBanner(null);
    setImageUploadError(null);
    setMapel(q.mapel);
    setJenjang(q.jenjang || 'SEMUA');
    setElemen(q.elemen || ELEMEN_OPTIONS[q.mapel]?.[0] || 'Teks Informasi');
    setSubElemen(q.sub_elemen || '');
    setLevelCode(q.level_code);
    setQuestionType(q.question_type);
    setCompetency(q.competency_indicator || '');
    setStimulusType(formStimType);
    setStimTitle(stimObj.title || '');
    setStimBody(stimObj.body || stimObj.text || '');
    setStimImageUrl(stimObj.url || stimObj.gambar_url || stimObj.image_url || '');
    setStimKategoriLabels(
      Array.isArray(stimObj.kategori_labels) ? stimObj.kategori_labels : null
    );
    setStimExtraImages(
      Array.isArray(stimObj.extra_images) ? stimObj.extra_images : []
    );
    if (formStimType === 'table') {
      setTableHeadersText((stimObj.headers || []).join(', '));
      setTableRowsText((stimObj.rows || []).map((r: string[]) => r.join(', ')).join('\n'));
    } else if (formStimType === 'chart') {
      setChartUnit(stimObj.unit || '');
      setChartBarsText((stimObj.bars || []).map((b: any) => `${b.label}:${b.value}`).join('\n'));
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

      const { data, error } = await supabase.rpc('staff_upsert_question_v3', {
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
        p_elemen: elemen,
        p_sub_elemen: subElemen,
        p_jenjang: jenjang || 'SEMUA',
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
    if (!canModifyExisting) {
      setFeedback({
        type: 'err',
        text: 'Akses ditolak: Guru dan Kepala Sekolah tidak dapat menghapus butir soal.',
      });
      return;
    }
    if (!window.confirm('Hapus butir soal ini dari Bank Soal?')) return;
    const { data, error } = await supabase.rpc('staff_delete_question', {
      p_staff_id: staff.id,
      p_question_id: qId,
    });
    if (error) {
      setFeedback({ type: 'err', text: error.message || 'Gagal menghapus butir soal.' });
      return;
    }
    if (data?.success) {
      setFeedback({ type: 'ok', text: data.message });
      loadQuestions();
    } else if (data?.message) {
      setFeedback({ type: 'err', text: data.message });
    }
  };

  const bankAnalysis = analyzeQuestionBank(
    questions,
    filterMapel === 'Bahasa Indonesia' ||
      filterMapel === 'Matematika' ||
      filterMapel === 'Bahasa Inggris'
      ? filterMapel
      : 'Semua',
    (filterJenjang as StandardJenjang) || 'SEMUA'
  );

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#1D63DC]" />
            <span>Bank Soal Terkurasi &amp; Analis Generator Soal ({questions.length} Butir)</span>
          </h3>
          <p className="text-xs text-slate-500">
            Mendukung lampiran gambar, pemetaan kekosongan kisi-kisi, dan generator otomatis layaknya analis soal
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
            <option value="Bahasa Inggris">Bahasa Inggris</option>
          </select>

          <select
            value={filterJenjang}
            onChange={(e) => setFilterJenjang(e.target.value)}
            className="text-xs font-bold border border-slate-200 rounded-xl px-3 py-2 bg-slate-50"
          >
            <option value="SEMUA">Semua Jenjang</option>
            <option value="SD">Jenjang SD</option>
            <option value="SMP">Jenjang SMP</option>
            <option value="SMA/SMK">Jenjang SMA/SMK</option>
          </select>

          <button
            type="button"
            disabled={questions.length === 0}
            onClick={() => setPreviewIndex(0)}
            className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold text-xs px-3.5 py-2 rounded-xl"
          >
            <Eye className="w-4 h-4" />
            Lihat Soal (1 per 1)
          </button>

          <button
            type="button"
            onClick={() => openNewQuestionModal(true)}
            className="inline-flex items-center gap-1.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl"
          >
            <Brain className="w-4 h-4" />
            Generate Sesuai Analis
          </button>

          <button
            type="button"
            onClick={() => openNewQuestionModal(false)}
            className="inline-flex items-center gap-1.5 bg-[#1D63DC] hover:bg-blue-700 text-white font-bold text-xs px-4 py-2 rounded-xl"
          >
            <Plus className="w-4 h-4" />
            Buat Soal Manual
          </button>
        </div>
      </div>

      {/* PANEL PEMETAAN & ANALIS SOAL */}
      {!loading && questions.length > 0 && (
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Brain className="w-4 h-4 text-purple-600" />
              <span className="font-extrabold text-slate-900">
                Pemetaan Analis Bank Soal (Kesiapan Paket 30 Soal: {bankAnalysis.readinessPct}%)
              </span>
            </div>
            <span className="text-[11px] font-bold text-purple-800 bg-purple-100 px-2.5 py-0.5 rounded-full">
              {bankAnalysis.topGap.reason}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {bankAnalysis.levelCoverage.map((lv) => (
              <div key={lv.key} className="p-2.5 rounded-xl bg-white border border-slate-200 text-center">
                <span className="text-[10px] font-bold text-slate-500 block">{lv.label}</span>
                <strong className="text-sm text-slate-900">
                  {lv.count} / {lv.target}
                </strong>
                <span
                  className={`block text-[10px] font-bold mt-0.5 ${
                    lv.deficit === 0 ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {lv.deficit === 0 ? 'Terpenuhi' : `Kurang ${lv.deficit}`}
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px]">
            <div className="p-2.5 rounded-xl bg-white border border-slate-200">
              <span className="font-extrabold text-slate-700 block mb-1">Sebaran Elemen:</span>
              <div className="flex flex-wrap gap-1">
                {bankAnalysis.elemenCoverage.slice(0, 5).map((e) => (
                  <span key={e.name} className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold">
                    {e.name}: {e.count}
                  </span>
                ))}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-slate-200">
              <span className="font-extrabold text-slate-700 block mb-1">Sebaran Bentuk Soal:</span>
              <div className="flex flex-wrap gap-1">
                {bankAnalysis.typeCoverage.map((t) => (
                  <span key={t.name} className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 font-semibold">
                    {t.name}: {t.count}
                  </span>
                ))}
              </div>
            </div>
              <div className="p-2.5 rounded-xl bg-white border border-slate-200">
              <span className="font-extrabold text-slate-700 block mb-1">Sebaran Stimulus:</span>
              <div className="flex flex-wrap gap-1">
                {bankAnalysis.stimulusCoverage.map((s) => (
                  <span key={s.name} className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-800 font-semibold">
                    {s.name}: {s.count}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-white border border-purple-200 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="text-slate-700">
              <strong className="text-purple-900">Pola Pusmendik ({bankAnalysis.topGap.jenjang}):</strong>{' '}
              {bankAnalysis.topGap.difficultyGuide}
            </div>
            <div className="flex flex-wrap gap-1.5 font-bold">
              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                PG {bankAnalysis.pusmendikMix.pgPct}%
              </span>
              <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800">
                MCMA {bankAnalysis.pusmendikMix.mcmaPct}%
              </span>
              <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-800">
                Kategori {bankAnalysis.pusmendikMix.katPct}%
              </span>
            </div>
          </div>
        </div>
      )}

      {!canModifyExisting && (
        <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-200 text-xs text-blue-900 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-[#1D63DC] shrink-0" />
          <span>
            <strong>Integritas Bank Soal Aktif:</strong> Aksi Edit dan Hapus dinonaktifkan untuk peran Guru dan Kepala Sekolah. Gunakan tombol <strong>Lihat Soal</strong> untuk meninjau butir soal 1 per 1 beserta kunci jawaban dan pembahasan.
          </span>
        </div>
      )}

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
                  <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-800">
                    {q.jenjang && q.jenjang !== 'SEMUA' ? q.jenjang : 'Semua Jenjang'}
                  </span>
                  {q.elemen && (
                    <span className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-700">{q.elemen}</span>
                  )}
                  <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 uppercase">
                    {q.level_code}
                  </span>
                  {q.stimulus_type !== 'none' && (
                    <span className="px-2 py-0.5 rounded-md bg-purple-100 text-purple-800 inline-flex items-center gap-1">
                      {q.stimulus_type === 'chart' || q.stimulus_type === 'chart_json' ? (
                        <BarChart3 className="w-3 h-3" />
                      ) : q.stimulus_type === 'table' || q.stimulus_type === 'tabel_json' ? (
                        <TableIcon className="w-3 h-3" />
                      ) : q.stimulus_type === 'gambar_url' ? (
                        <ImageIcon className="w-3 h-3" />
                      ) : (
                        <FileText className="w-3 h-3" />
                      )}
                      {q.stimulus_type === 'gambar_url' ? 'Gambar' : `Data ${q.stimulus_type}`}
                    </span>
                  )}
                  {(q.stimulus_data?.image_url || q.stimulus_content?.image_url) && (
                    <span className="px-2 py-0.5 rounded-md bg-pink-100 text-pink-800 inline-flex items-center gap-1">
                      <ImageIcon className="w-3 h-3" /> +Gambar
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
                    onClick={() => setPreviewIndex(idx)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 text-[#1D63DC] hover:bg-blue-100 text-[11px] font-bold"
                    title="Lihat Soal versi murid 1 per 1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Lihat Soal</span>
                  </button>
                  {canModifyExisting && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditQuestionModal(q)}
                        className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                        title="Edit Butir Soal"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(q.id)}
                        className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
                        title="Hapus Butir Soal"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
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

      {/* MODAL PRATINJAU "LIHAT SOAL" 1 PER 1 VERSI MURID */}
      {previewIndex !== null && questions[previewIndex] && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-2xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-4xl rounded-2xl border border-slate-200 shadow-2xl overflow-hidden my-6 flex flex-col max-h-[90vh]">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                  <Eye className="w-4 h-4 text-[#1D63DC]" />
                  <span>Pratinjau Butir Bank Soal (Tampilan Murid + Verifikasi Kunci)</span>
                </h3>
                <p className="text-[11px] text-slate-500">
                  Menampilkan soal ke-{previewIndex + 1} dari {questions.length} butir terfilter
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={previewIndex}
                  onChange={(e) => setPreviewIndex(Number(e.target.value))}
                  className="text-xs font-bold border border-slate-300 rounded-xl px-2.5 py-1.5 bg-white text-slate-800"
                  aria-label="Lompat ke nomor soal"
                >
                  {questions.map((item, i) => (
                    <option key={item.id || i} value={i}>
                      Soal #{i + 1} • {item.mapel} ({item.level_code})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setPreviewIndex(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70"
                  aria-label="Tutup pratinjau soal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 overflow-y-auto">
              <StudentQuestionPreview
                question={questions[previewIndex]}
                currentIndex={previewIndex}
                totalCount={questions.length}
                onPrev={() => setPreviewIndex((i) => (i !== null && i > 0 ? i - 1 : i))}
                onNext={() =>
                  setPreviewIndex((i) => (i !== null && i < questions.length - 1 ? i + 1 : i))
                }
              />
            </div>
          </div>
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
                  onClick={() =>
                    applyGeneratedTemplate(
                      (mapel as StandardMapel) || 'Bahasa Indonesia',
                      (jenjang as StandardJenjang) || 'SEMUA'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Generate Analis Soal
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
              {analystBanner && (
                <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 text-[11px] flex items-start gap-2">
                  <Brain className="w-4 h-4 shrink-0 text-purple-600 mt-0.5" />
                  <div>
                    <span className="font-extrabold block">Pemetaan Analis Soal:</span>
                    <span>{analystBanner}</span>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Mata Uji *</label>
                  <select
                    value={mapel}
                    onChange={(e) => {
                      const nextMapel = e.target.value;
                      setMapel(nextMapel);
                      setElemen(ELEMEN_OPTIONS[nextMapel]?.[0] || 'Teks Informasi');
                    }}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                  >
                    <option value="Bahasa Indonesia">Bahasa Indonesia</option>
                    <option value="Matematika">Matematika</option>
                    <option value="Bahasa Inggris">Bahasa Inggris</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Jenjang *</label>
                  <select
                    value={jenjang}
                    onChange={(e) => setJenjang(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                  >
                    {JENJANG_OPTIONS.map((jn) => (
                      <option key={jn.value} value={jn.value}>
                        {jn.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Elemen / Domain *</label>
                  <select
                    value={elemen}
                    onChange={(e) => setElemen(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                  >
                    {(ELEMEN_OPTIONS[mapel] || ELEMEN_OPTIONS['Bahasa Indonesia']).map((el) => (
                      <option key={el} value={el}>
                        {el}
                      </option>
                    ))}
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
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Sub-Elemen (Opsional)</label>
                  <input
                    type="text"
                    value={subElemen}
                    onChange={(e) => setSubElemen(e.target.value)}
                    placeholder="Contoh: Pemahaman Inferensial"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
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
                    <option value="text">Teks Bacaan (+ Opsional Gambar)</option>
                    <option value="gambar_url">Gambar / Ilustrasi</option>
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
                      placeholder="Judul Teks / Gambar / Tabel / Grafik"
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
                    {(stimulusType === 'gambar_url' || stimulusType === 'text') && (
                      <div className="p-3 rounded-xl bg-white border border-dashed border-slate-300 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-slate-700 inline-flex items-center gap-1.5">
                            <ImageIcon className="w-3.5 h-3.5 text-[#1D63DC]" />
                            {stimulusType === 'gambar_url'
                              ? 'Lampirkan Gambar Stimulus *'
                              : 'Lampirkan Gambar Pendukung (Opsional)'}
                          </span>
                          <div className="flex items-center gap-2">
                            <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#1D63DC] font-bold">
                              <Upload className="w-3.5 h-3.5" />
                              <span>Unggah File Gambar</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleStimulusFileChange}
                                className="hidden"
                              />
                            </label>
                            {stimImageUrl && (
                              <button
                                type="button"
                                onClick={() => setStimImageUrl('')}
                                className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold"
                              >
                                Hapus
                              </button>
                            )}
                          </div>
                        </div>
                        <input
                          type="text"
                          value={stimImageUrl}
                          onChange={(e) => setStimImageUrl(e.target.value)}
                          placeholder="Atau tempel URL gambar (https://...)"
                          className="w-full border border-slate-300 rounded-xl px-3 py-1.5 text-[11px]"
                        />
                        {imageUploadError && (
                          <p className="text-[11px] text-rose-600 font-semibold">{imageUploadError}</p>
                        )}
                      </div>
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
