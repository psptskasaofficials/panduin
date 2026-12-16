import React, { useState, useEffect, useRef } from 'react';
import {
  BookOpen,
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
  Eye,
  ChevronDown
} from 'lucide-react';
import { useConfirm } from './ConfirmDialog';
import { supabase } from '../lib/supabase';
import { toUserFacingError, withTimeout } from '../lib/userFacingErrors';
import { compressImageFileToDataUrl, isValidImageSrc } from '../lib/imageUpload';
import { uploadQuestionAssetToGitHub, uploadQuestionDataUrlToGitHub } from '../lib/githubQuestionAssets';
import {
  analyzeQuestionBank,
  auditQuestionBank,
  type StandardJenjang,
} from '../lib/questionAnalyzer';
import { StudentQuestionPreview } from './StudentQuestionPreview';
import { QuestionImage } from './QuestionImage';
import { MathText } from './MathText';
import { MarkdownTextWithTables } from './MarkdownTextWithTables';
import { MathNotationToolbar } from './MathNotationToolbar';
import { PaginationControls } from './PaginationControls';

interface QuestionBankManagerProps {
  staffSession: any;
  onOpenCuratorPortal?: (npsn?: string) => void;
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
        <QuestionImage
          src={attachedImg}
          alt={data.title || 'Ilustrasi Soal'}
          className="max-h-56 max-w-full rounded-xl mx-auto border border-slate-200 object-contain"
        />
      </div>
    );
  }

  if (type === 'text' || type === 'teks') {
    return (
      <div className="p-3 rounded-xl bg-white border border-slate-200 text-xs space-y-2">
        {data.title && <p className="font-extrabold text-slate-900">{data.title}</p>}
        {isValidImageSrc(attachedImg) && (
          <QuestionImage
            src={attachedImg}
            alt={data.title || 'Gambar Pendukung'}
            className="max-h-44 max-w-full rounded-lg mx-auto border border-slate-200 object-contain"
          />
        )}
        <MarkdownTextWithTables text={data.body || data.text || ''} className="text-slate-700 leading-relaxed" />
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
                <div className="flex justify-between text-xs font-semibold text-slate-700">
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

export const QuestionBankManager: React.FC<QuestionBankManagerProps> = ({
  staffSession,
  onOpenCuratorPortal,
}) => {
  const { staff, school } = staffSession;
  const role: string = staff?.role || 'teacher';
  const canModifyExisting = role === 'super_admin' || role === 'supervisor';
  const { confirm, node: confirmNode } = useConfirm();
  const [questions, setQuestions] = useState<any[]>([]);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const [returnToPreviewId, setReturnToPreviewId] = useState<string | null>(null);
  const [filterMapel, setFilterMapel] = useState<string>('Semua');
  const [filterJenjang, setFilterJenjang] = useState<string>('SEMUA');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 10;
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [showAuditScope, setShowAuditScope] = useState(false);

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
  const [migratingEmbeddedImage, setMigratingEmbeddedImage] = useState(false);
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

  const stimBodyRef = useRef<HTMLTextAreaElement | null>(null);
  const questionTextRef = useRef<HTMLTextAreaElement | null>(null);
  const optionInputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const hintTextRef = useRef<HTMLInputElement | null>(null);
  const explanationTextRef = useRef<HTMLInputElement | null>(null);

  const insertAtCursor = (
    el: HTMLTextAreaElement | HTMLInputElement | null,
    currentValue: string,
    snippet: string,
    onApply: (nextValue: string) => void
  ) => {
    if (!el || typeof el.selectionStart !== 'number') {
      onApply(`${currentValue}${snippet}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd ?? start;
    const nextValue = `${currentValue.slice(0, start)}${snippet}${currentValue.slice(end)}`;
    onApply(nextValue);
    requestAnimationFrame(() => {
      el.focus();
      const caret = start + snippet.length;
      el.setSelectionRange(caret, caret);
    });
  };
  const [isOfficialExam, setIsOfficialExam] = useState(true);
  const [isDrillAvailable, setIsDrillAvailable] = useState(true);

  const loadQuestions = async () => {
    if (!staff?.id) return;
    setLoading(true);
    setLoadError(null);
    try {
      const { data, error } = await withTimeout(supabase.rpc('staff_get_questions_v2_secure', {
        p_session_token: staffSession?.session_token,
        p_mapel: filterMapel,
        p_jenjang: filterJenjang,
      }), 15000);
      if (error) throw error;
      if (!data?.success) throw new Error(data?.message || 'Bank soal belum dapat dimuat.');
      setQuestions(data.questions || []);
    } catch (err) {
      console.error('Gagal memuat bank soal:', err);
      setLoadError(toUserFacingError(err, 'Bank soal belum dapat dimuat. Periksa koneksi atau hak akses, lalu coba lagi.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestions();
  }, [staff?.id, filterMapel, filterJenjang]);

  useEffect(() => {
    if (!returnToPreviewId || loading) return;
    const updatedIndex = questions.findIndex((question) => question.id === returnToPreviewId);
    if (updatedIndex >= 0) setPreviewIndex(updatedIndex);
    setReturnToPreviewId(null);
  }, [questions, loading, returnToPreviewId]);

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
      if (role === 'super_admin') {
        const uploaded = await uploadQuestionAssetToGitHub(file);
        setStimImageUrl(uploaded.path);
        setImageUploadError(null);
        setFeedback({
          type: 'ok',
          text: `Gambar tersimpan di GitHub sebagai WebP (${Math.round(uploaded.outputBytes / 1024)} KB; hemat ${uploaded.savedPercent}%).`,
        });
      } else {
        // School/staff-authored content keeps its existing isolated upload behavior.
        const dataUrl = await compressImageFileToDataUrl(file);
        setStimImageUrl(dataUrl);
      }
    } catch (err: any) {
      setImageUploadError(toUserFacingError(err, 'Gagal memproses atau menyimpan gambar.'));
    } finally {
      e.target.value = '';
    }
  };

  const handleMigrateEmbeddedImage = async () => {
    if (role !== 'super_admin' || !stimImageUrl.startsWith('data:image/')) return;
    setMigratingEmbeddedImage(true);
    setImageUploadError(null);
    try {
      const uploaded = await uploadQuestionDataUrlToGitHub(stimImageUrl);
      setStimImageUrl(uploaded.path);
      setFeedback({
        type: 'ok',
        text: `Gambar tertanam berhasil dipindahkan ke GitHub sebagai WebP (${Math.round(uploaded.outputBytes / 1024)} KB). Klik Simpan untuk memperbarui referensi soal.`,
      });
    } catch (err: any) {
      setImageUploadError(toUserFacingError(err, 'Gagal memindahkan gambar ke GitHub.'));
    } finally {
      setMigratingEmbeddedImage(false);
    }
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

      const { data, error } = await supabase.rpc('staff_upsert_question_v3_secure', {
        p_session_token: staffSession?.session_token,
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
        if (editingId) setReturnToPreviewId(editingId);
        loadQuestions();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Gagal menyimpan butir soal.') });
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
    const proceedDelete = await confirm({ message: 'Hapus butir soal ini dari Bank Soal?' });
    if (!proceedDelete) return;
    const { data, error } = await supabase.rpc('staff_delete_question_secure', {
      p_session_token: staffSession?.session_token,
      p_question_id: qId,
    });
    if (error) {
      setFeedback({ type: 'err', text: toUserFacingError(error, 'Gagal menghapus butir soal.') });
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
  const bankAuditIssues = auditQuestionBank(questions);
  const filteredQuestions = questions.map((question, index) => ({ question, index })).filter(({ question }) => {
    const query = searchQuery.trim().toLocaleLowerCase('id');
    const searchable = [
      question.id, question.question_text, question.pertanyaan, question.mapel,
      question.jenjang, question.elemen, question.sub_elemen, question.competency_indicator,
      typeof question.stimulus_content === 'string' ? question.stimulus_content : JSON.stringify(question.stimulus_content || question.stimulus_data || ''),
    ].filter(Boolean).join(' ').toLocaleLowerCase('id');
    return (!query || searchable.includes(query)) &&
      (filterMapel === 'Semua' || question.mapel === filterMapel) &&
      (filterJenjang === 'SEMUA' || question.jenjang === filterJenjang);
  });
  const pageQuestions = filteredQuestions.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
      {confirmNode}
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
            onChange={(e) => { setFilterMapel(e.target.value); setCurrentPage(1); }}
            className="text-xs font-bold border border-slate-200 rounded-xl px-3 py-2 bg-slate-50"
          >
            <option value="Semua">Semua Mata Uji</option>
            <option value="Bahasa Indonesia">Bahasa Indonesia</option>
            <option value="Matematika">Matematika</option>
            <option value="Bahasa Inggris">Bahasa Inggris</option>
          </select>

          <select
            value={filterJenjang}
            onChange={(e) => { setFilterJenjang(e.target.value); setCurrentPage(1); }}
            className="text-xs font-bold border border-slate-200 rounded-xl px-3 py-2 bg-slate-50"
          >
            <option value="SEMUA">Semua Jenjang</option>
            <option value="SD">Jenjang SD</option>
            <option value="SMP">Jenjang SMP</option>
            <option value="SMA/SMK">Jenjang SMA/SMK</option>
          </select>

          <button
            type="button"
            disabled={filteredQuestions.length === 0}
            onClick={() => setPreviewIndex(filteredQuestions[0]?.index ?? 0)}
            className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold text-xs px-3.5 py-2 rounded-xl"
          >
            <Eye className="w-4 h-4" />
            Lihat Soal (1 per 1)
          </button>

          {onOpenCuratorPortal && (
            <button
              type="button"
              onClick={() => onOpenCuratorPortal(school?.npsn)}
              className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl"
            >
              <Sparkles className="w-4 h-4" />
              Buka Sub-sistem Kurator TKA
            </button>
          )}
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
            <span className="text-xs font-bold text-purple-800 bg-purple-100 px-2.5 py-0.5 rounded-full">
              {bankAnalysis.topGap.reason}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {bankAnalysis.levelCoverage.map((lv) => (
              <div key={lv.key} className="p-2.5 rounded-xl bg-white border border-slate-200 text-center">
                <span className="text-xs font-bold text-slate-500 block">{lv.label}</span>
                <strong className="text-sm text-slate-900">
                  {lv.count} / {lv.target}
                </strong>
                <span
                  className={`block text-xs font-bold mt-0.5 ${
                    lv.deficit === 0 ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {lv.deficit === 0 ? 'Terpenuhi' : `Kurang ${lv.deficit}`}
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs">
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

          <div className="p-3 rounded-xl bg-white border border-purple-200 flex flex-wrap items-center justify-between gap-2 text-xs">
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

      {!loading && questions.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <strong className="text-slate-900">Audit Kualitas Butir</strong>
            <span className="rounded-full bg-white px-2.5 py-1 font-bold text-amber-800 border border-amber-200">
              {bankAuditIssues.length} temuan perlu ditinjau
            </span>
            <div className="flex gap-1.5 text-xs font-bold">
              <span className="rounded-full bg-rose-100 text-rose-800 px-2 py-1">{bankAuditIssues.filter((item) => item.severity === 'warning').length} peringatan</span>
              <span className="rounded-full bg-blue-100 text-blue-800 px-2 py-1">{bankAuditIssues.filter((item) => item.severity === 'review').length} telaah</span>
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              aria-expanded={showAuditScope}
              onClick={() => setShowAuditScope((current) => !current)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-amber-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-amber-50"
            >
              {showAuditScope ? 'Sembunyikan cakupan audit' : 'Lihat cakupan audit'}
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showAuditScope ? 'rotate-180' : ''}`} />
            </button>
          </div>
          {showAuditScope && (
            <p className="rounded-xl border border-amber-100 bg-white/80 p-3 text-xs leading-relaxed text-slate-600">
              Audit mencakup pemetaan, jenjang, level, kunci, opsi duplikat, stimulus yang dirujuk, URL gambar pada stimulus maupun opsi, placeholder, notasi matematika, dan pembahasan. Kemiripan kalimat umum tidak otomatis dianggap duplikat; saran pemetaan tidak mengubah soal otomatis.
            </p>
          )}
          {bankAuditIssues.length === 0 ? (
            <p className="rounded-xl bg-white p-3 text-emerald-800 font-semibold">Tidak ditemukan masalah metadata dasar pada butir yang sedang dimuat.</p>
          ) : (
            <div className="space-y-1.5">
              {bankAuditIssues.slice(0, 20).map((issue, index) => (
                <button
                  key={`${issue.questionId || issue.questionIndex}-${index}`}
                  type="button"
                  onClick={() => setPreviewIndex(issue.questionIndex)}
                  className="w-full rounded-xl border border-amber-100 bg-white p-2.5 text-left hover:border-amber-300"
                >
                  <span className="font-bold text-slate-800">Soal #{issue.questionIndex + 1}:</span>{' '}
                  <span className={issue.severity === 'warning' ? 'text-rose-700 font-semibold' : 'text-blue-700 font-semibold'}>{issue.severity === 'warning' ? 'Peringatan: ' : 'Perlu telaah: '}</span>
                  <span className="text-slate-700">{issue.message}</span>
                  {issue.suggestion && <span className="mt-1 block text-xs text-slate-500">Saran: {issue.suggestion}</span>}
                </button>
              ))}
              {bankAuditIssues.length > 8 && (
                <p className="px-1 text-xs text-slate-500">Menampilkan 20 dari {bankAuditIssues.length} temuan. Gunakan filter mata uji/jenjang untuk meninjau kelompok lainnya.</p>
              )}
            </div>
          )}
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
          role={feedback.type === 'err' ? 'alert' : 'status'}
          aria-live={feedback.type === 'err' ? 'assertive' : 'polite'}
          className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
            feedback.type === 'ok' ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
          }`}
        >
          {feedback.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {loading ? (
        <div role="status" aria-live="polite" className="py-8 space-y-3">
          <div className="h-3 w-2/3 mx-auto rounded bg-slate-100 animate-pulse" />
          <div className="h-3 w-1/2 mx-auto rounded bg-slate-100 animate-pulse" />
          <p className="text-xs text-slate-500 text-center">Memuat Bank Soal...</p>
        </div>
      ) : loadError ? (
        <div role="alert" aria-live="assertive" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-center space-y-3">
          <p className="text-sm text-rose-800">{loadError}</p>
          <button type="button" onClick={() => void loadQuestions()} className="min-h-11 px-4 rounded-lg bg-[#1868DB] text-white text-sm font-bold">Coba lagi</button>
        </div>
      ) : questions.length === 0 ? (
        <div className="p-8 text-center border border-dashed border-slate-200 rounded-2xl space-y-2">
          <p className="text-xs font-bold text-slate-700">Belum ada butir soal di Bank Soal terstandar</p>
          <p className="text-xs text-slate-500">
            Penyusunan, analisis kurasi rubrik AI, dan latihan penyusunan soal berpusat di Sub-sistem Kurator &amp; Bank Soal Latihan TKA.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <input type="search" value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              aria-label="Cari item bank soal" placeholder="Cari soal, ID, elemen, atau kompetensi..."
              className="min-w-[220px] flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs" />
            <span className="text-xs text-slate-500">{filteredQuestions.length} hasil</span>
          </div>
          {filteredQuestions.length === 0 && <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-500">Tidak ada item Bank Soal yang cocok dengan pencarian atau filter.</p>}
          {pageQuestions.map(({ question: q, index: idx }) => (
            <div key={q.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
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
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 text-[#1D63DC] hover:bg-blue-100 text-xs font-bold"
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

              <p className="text-xs font-semibold text-slate-500">
                <span className="text-slate-700">Indikator:</span>{' '}
                <MathText text={q.competency_indicator} />
              </p>
              <p className="text-xs font-bold text-slate-900">
                <MathText text={q.question_text || q.pertanyaan} />
              </p>
            </div>
          ))}
          <PaginationControls page={currentPage} pageSize={PAGE_SIZE} totalItems={filteredQuestions.length} onPageChange={setCurrentPage} />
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
                <p className="text-xs text-slate-500">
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
                {canModifyExisting && (
                  <button
                    type="button"
                    onClick={() => {
                      const selectedQuestion = questions[previewIndex];
                      setReturnToPreviewId(selectedQuestion.id);
                      setPreviewIndex(null);
                      openEditQuestionModal(selectedQuestion);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-100 text-amber-800 hover:bg-amber-200 text-xs font-bold"
                    title="Edit butir soal ini"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit Soal
                  </button>
                )}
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

      {/* MODAL EDIT BUTIR SOAL (KHUSUS PENGAWAS / ADMIN DINAS) */}
      {canModifyExisting && isModalOpen && editingId && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-2xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-2xl rounded-2xl border border-slate-200 shadow-xl overflow-hidden my-8">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-extrabold text-sm text-slate-900">
                Ubah Butir Bank Soal Terkurasi
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveQuestion} className="p-5 space-y-3.5 text-xs max-h-[80vh] overflow-y-auto">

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
                      <>
                        <MathNotationToolbar
                          label="Notasi pada Stimulus"
                          previewText={stimBody}
                          onInsert={(snippet) => insertAtCursor(stimBodyRef.current, stimBody, snippet, setStimBody)}
                        />
                        <textarea
                          ref={stimBodyRef}
                          rows={3}
                          value={stimBody}
                          onChange={(e) => setStimBody(e.target.value)}
                          placeholder="Tuliskan paragraf bacaan..."
                          className="w-full border border-slate-300 rounded-xl p-2.5 bg-white"
                        />
                      </>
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
                          className="w-full border border-slate-300 rounded-xl px-3 py-1.5 text-xs"
                        />
                        {imageUploadError && (
                          <p className="text-xs text-rose-600 font-semibold">{imageUploadError}</p>
                        )}
                        {role === 'super_admin' && stimImageUrl.startsWith('data:image/') && (
                          <button
                            type="button"
                            onClick={handleMigrateEmbeddedImage}
                            disabled={migratingEmbeddedImage}
                            className="px-3 py-2 rounded-lg bg-indigo-50 text-indigo-700 font-bold disabled:opacity-50"
                          >
                            {migratingEmbeddedImage ? 'Memindahkan ke GitHub...' : 'Pindahkan gambar tertanam ke GitHub (WebP)'}
                          </button>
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
                      <span className="text-xs font-bold uppercase text-slate-400 block">
                        Pratinjau Tampilan Murid:
                      </span>
                      <StimulusPreviewBox type={stimulusType} data={buildStimulusPayload()} />
                    </div>
                  </>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Pertanyaan Soal *</label>
                <MathNotationToolbar
                  label="Notasi pada Pertanyaan"
                  previewText={questionText}
                  onInsert={(snippet) => insertAtCursor(questionTextRef.current, questionText, snippet, setQuestionText)}
                />
                <textarea
                  ref={questionTextRef}
                  rows={3}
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
                    <div className="flex-1 min-w-0 space-y-1">
                      <input
                        ref={(el) => { optionInputRefs.current[idx] = el; }}
                        type="text"
                        required={idx < 3}
                        value={opt}
                        onChange={(e) => {
                          const next = [...options];
                          next[idx] = e.target.value;
                          setOptions(next);
                        }}
                        placeholder={`Opsi / Pernyataan ${idx + 1}`}
                        className="w-full border border-slate-300 rounded-xl px-3 py-1.5"
                      />
                      <MathNotationToolbar
                        label={`Notasi Opsi ${idx + 1}`}
                        previewText={opt}
                        onInsert={(snippet) => insertAtCursor(optionInputRefs.current[idx], opt, snippet, (value) => {
                          const next = [...options]; next[idx] = value; setOptions(next);
                        })}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Petunjuk (Hint untuk Drill)</label>
                  <input
                    ref={hintTextRef}
                    type="text"
                    value={hintText}
                    onChange={(e) => setHintText(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                  <MathNotationToolbar
                    label="Notasi Petunjuk"
                    previewText={hintText}
                    onInsert={(snippet) => insertAtCursor(hintTextRef.current, hintText, snippet, setHintText)}
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Pembahasan Singkat</label>
                  <input
                    ref={explanationTextRef}
                    type="text"
                    value={explanationText}
                    onChange={(e) => setExplanationText(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                  <MathNotationToolbar
                    label="Notasi Pembahasan"
                    previewText={explanationText}
                    onInsert={(snippet) => insertAtCursor(explanationTextRef.current, explanationText, snippet, setExplanationText)}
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
