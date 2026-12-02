import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  CheckCircle2,
  ShieldAlert,
  Link2,
  Unlink,
  Eye,
  Plus,
  CalendarClock,
  Play,
  ArrowLeft,
  ArrowRight,
  Lock,
  Layers,
  Award,
  LogOut,
  FileCheck2,
  Pencil,
  Upload,
  X,
  RefreshCw,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { compressImageFileToDataUrl, isValidImageSrc } from '../lib/imageUpload';
import { evaluateQuestionAnswer } from '../lib/cognitiveAnalysis';
import { extractKategoriLabels, normalizeQuestion, parseOptionContent, type NormalizedQuestion } from '../lib/questionPackage';
import { evaluateQuestionWithTkaRubric, type TkaRubricEvaluation } from '../lib/tkaRubricCurator';
import { StimulusRenderer } from './StimulusRenderer';
import { StudentQuestionPreview } from './StudentQuestionPreview';

interface CuratorPortalProps {
  initialNpsn?: string;
  initialAuthorName?: string;
  initialMode?: 'curator' | 'student_practice';
  onBackToMain: () => void;
}

type CuratorTab = 'compose' | 'drafts' | 'schedules' | 'practice';

const ELEMEN_MAP: Record<string, string[]> = {
  'Bahasa Indonesia': ['Teks Informasi', 'Teks Fiksi', 'Teks Sastra'],
  Matematika: ['Bilangan', 'Aljabar & Perbandingan', 'Geometri dan Pengukuran', 'Data dan Ketidakpastian'],
  'Bahasa Inggris': ['Reading Comprehension', 'Vocabulary & Grammar', 'Functional & Multimodal Text'],
};

const LEVEL_CHOICES = [
  { value: 'intervensi', label: 'Intervensi (Prasyarat Dasar)' },
  { value: 'level_0', label: 'Level 0 (Konsep Inti)' },
  { value: 'level_1_2', label: 'Level 1–2 (Aplikasi & Inferensi)' },
  { value: 'cakap', label: 'Cakap (Standar TKA)' },
  { value: 'mahir', label: 'Mahir (Evaluasi & HOTS)' },
];

/**
 * Sub-sistem Kurator Soal & Latihan Mandiri TKA (Identitas UI Studio Independen).
 * Terpisah total dari jadwal ujian resmi, mapping_cycles, token, dan level resmi siswa.
 */
export const CuratorPortal: React.FC<CuratorPortalProps> = ({
  initialNpsn = '',
  initialAuthorName = '',
  initialMode = 'curator',
  onBackToMain,
}) => {
  const [portalMode, setPortalMode] = useState<'curator' | 'student_practice'>(initialMode);
  const [npsnInput, setNpsnInput] = useState(initialNpsn);
  const [authorNameInput, setAuthorNameInput] = useState(initialAuthorName);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [schoolInfo, setSchoolInfo] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<CuratorTab>(
    initialMode === 'student_practice' ? 'practice' : 'compose'
  );
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [drafts, setDrafts] = useState<any[]>([]);
  const [practiceSchedules, setPracticeSchedules] = useState<any[]>([]);
  const [practiceAttempts, setPracticeAttempts] = useState<any[]>([]);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Composer state + AI Rubric
  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
  const [mapel, setMapel] = useState('Bahasa Indonesia');
  const [jenjang, setJenjang] = useState('SD');
  const [elemen, setElemen] = useState('Teks Informasi');
  const [targetLevel, setTargetLevel] = useState('level_0');
  const [questionType, setQuestionType] = useState<'pg_tunggal' | 'pgk_mcma' | 'pgk_kategori'>('pg_tunggal');
  const [competency, setCompetency] = useState('');
  const [stimulusType, setStimulusType] = useState<'none' | 'text' | 'table' | 'chart' | 'gambar_url'>('text');
  const [stimTitle, setStimTitle] = useState('');
  const [stimBody, setStimBody] = useState('');
  const [stimImageUrl, setStimImageUrl] = useState('');
  const [tableHeadersText, setTableHeadersText] = useState('Kategori, Data 1, Data 2');
  const [tableRowsText, setTableRowsText] = useState('Baris A, 12, 18\nBaris B, 20, 25');
  const [chartUnit, setChartUnit] = useState('buah');
  const [chartBarsText, setChartBarsText] = useState('Senin:40\nSelasa:65\nRabu:50');
  const [questionText, setQuestionText] = useState('');
  const [options, setOptions] = useState<string[]>(['', '', '', '']);
  const [singleCorrect, setSingleCorrect] = useState<number>(0);
  const [mcmaCorrect, setMcmaCorrect] = useState<number[]>([0, 1]);
  const [catCorrect, setCatCorrect] = useState<boolean[]>([true, false, true, false]);
  const [hintText, setHintText] = useState('');
  const [explanationText, setExplanationText] = useState('');

  // State "Kaitkan Soal"
  const [linkedGroupId, setLinkedGroupId] = useState<string | null>(null);
  const [linkedOrder, setLinkedOrder] = useState<number>(1);
  const [showLinkPicker, setShowLinkPicker] = useState(false);

  const [submittingDraft, setSubmittingDraft] = useState(false);
  const [lastEvaluation, setLastEvaluation] = useState<TkaRubricEvaluation | null>(null);

  // Filter & Preview state untuk Daftar Draf
  const [draftFilterMapel, setDraftFilterMapel] = useState<string>('ALL');
  const [draftFilterStatus, setDraftFilterStatus] = useState<string>('ALL');
  const [previewIdx, setPreviewIdx] = useState<number | null>(null);

  // Form Jadwal Latihan Mandiri (10-30 Soal Tanpa Token)
  const [schedTitle, setSchedTitle] = useState('Latihan Mandiri TKA Kelas');
  const [schedMapel, setSchedMapel] = useState('Bahasa Indonesia');
  const [schedCount, setSchedCount] = useState(15);
  const [schedDuration, setSchedDuration] = useState(30);
  const [schedStart, setSchedStart] = useState(() => new Date().toISOString().slice(0, 10));
  const [schedEnd, setSchedEnd] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  });
  const [schedSource, setSchedSource] = useState<'mixed' | 'curator_school' | 'bank_kurasi'>('mixed');
  const [savingSched, setSavingSched] = useState(false);

  // State Runner Latihan Mandiri Siswa (Tanpa Token)
  const [practiceStudentName, setPracticeStudentName] = useState('');
  const [practiceStudentNisn, setPracticeStudentNisn] = useState('');
  const [activePracticeSched, setActivePracticeSched] = useState<any | null>(null);
  const [practiceQuestions, setPracticeQuestions] = useState<NormalizedQuestion[]>([]);
  const [practiceIdx, setPracticeIdx] = useState(0);
  const [practiceAnswers, setPracticeAnswers] = useState<Record<string, any>>({});
  const [practiceResult, setPracticeResult] = useState<{
    correct: number;
    total: number;
    scorePct: number;
  } | null>(null);
  const [loadingPractice, setLoadingPractice] = useState(false);

  const loadWorkspace = async (targetNpsn: string) => {
    setWorkspaceLoading(true);
    try {
      const { data, error } = await supabase.rpc('curator_get_workspace', {
        p_npsn: targetNpsn.trim(),
      });
      if (error) throw error;
      if (!data?.success) {
        setAuthError(data?.message || 'Akses NPSN tidak aktif.');
        setSchoolInfo(null);
        return;
      }
      setSchoolInfo(data.school);
      setJenjang(data.school?.jenjang || 'SD');
      setDrafts(data.drafts || []);
      setPracticeSchedules(data.schedules || []);
      setPracticeAttempts(data.attempts || []);
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal memuat workspace kurator.' });
    } finally {
      setWorkspaceLoading(false);
    }
  };

  const loadStudentPracticePortal = async (targetNpsn: string) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const { data, error } = await supabase.rpc('public_get_school_practice_portal', {
        p_npsn: targetNpsn.trim(),
      });
      if (error) throw error;
      if (!data?.success) {
        setAuthError(data?.message || 'Portal latihan NPSN ini belum aktif.');
        setSchoolInfo(null);
      } else {
        setSchoolInfo(data.school);
        setPracticeSchedules(data.schedules || []);
        setActiveTab('practice');
      }
    } catch (err: any) {
      setAuthError(err.message || 'Gagal memverifikasi NPSN.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCuratorNpsnLogin = async (e?: React.FormEvent, overrideNpsn?: string) => {
    if (e) e.preventDefault();
    const target = (overrideNpsn ?? npsnInput).trim();
    if (!target) return;
    if (portalMode === 'student_practice') {
      await loadStudentPracticePortal(target);
      return;
    }

    setAuthLoading(true);
    setAuthError(null);
    try {
      const { data, error } = await supabase.rpc('curator_login_by_npsn', {
        p_npsn: target,
        p_author_name: authorNameInput.trim() || 'Pendidik Sekolah',
      });
      if (error) throw error;
      if (!data?.success) {
        setAuthError(data?.message || 'NPSN belum diaktifkan Admin.');
        setSchoolInfo(null);
      } else {
        setSchoolInfo(data.school);
        setAuthorNameInput(data.author_name || authorNameInput);
        await loadWorkspace(target);
      }
    } catch (err: any) {
      setAuthError(err.message || 'Gagal memverifikasi akses NPSN.');
    } finally {
      setAuthLoading(false);
    }
  };

  useEffect(() => {
    if (initialNpsn) {
      handleCuratorNpsnLogin(undefined, initialNpsn);
    }
  }, [initialNpsn]);

  const buildStimPayload = () => {
    if (stimulusType === 'none') return null;
    if (stimulusType === 'text') {
      return {
        title: stimTitle.trim(),
        body: stimBody.trim(),
        ...(stimImageUrl.trim() ? { image_url: stimImageUrl.trim() } : {}),
      };
    }
    if (stimulusType === 'gambar_url') {
      return { title: stimTitle.trim(), url: stimImageUrl.trim() };
    }
    if (stimulusType === 'table') {
      return {
        title: stimTitle.trim(),
        headers: tableHeadersText.split(',').map((h) => h.trim()).filter(Boolean),
        rows: tableRowsText
          .split('\n')
          .map((line) => line.split(',').map((c) => c.trim()))
          .filter((row) => row.some(Boolean)),
      };
    }
    return {
      title: stimTitle.trim(),
      unit: chartUnit.trim(),
      bars: chartBarsText
        .split('\n')
        .map((line) => {
          const [lbl, val] = line.split(':');
          return { label: (lbl || '').trim(), value: Number((val || '0').trim()) || 0 };
        })
        .filter((b) => b.label),
    };
  };

  const resetComposer = (keepLinkGroup = false, nextOrder = 1) => {
    setEditingDraftId(null);
    setCompetency('');
    setQuestionText('');
    setOptions(['', '', '', '']);
    setSingleCorrect(0);
    setMcmaCorrect([0, 1]);
    setCatCorrect([true, false, true, false]);
    setHintText('');
    setExplanationText('');
    setLastEvaluation(null);
    if (!keepLinkGroup) {
      setStimTitle('');
      setStimBody('');
      setStimImageUrl('');
      setLinkedGroupId(null);
      setLinkedOrder(1);
    } else {
      setLinkedOrder(nextOrder);
    }
  };

  const handleLinkToGroup = (groupId: string, baseDraft?: any) => {
    const groupItems = drafts.filter((d) => d.linked_group_id === groupId);
    const maxOrder = groupItems.reduce((m, d) => Math.max(m, Number(d.linked_order || 1)), 0);
    setLinkedGroupId(groupId);
    setLinkedOrder(maxOrder + 1);
    if (baseDraft) {
      setMapel(baseDraft.mapel || mapel);
      setJenjang(baseDraft.jenjang || jenjang);
      setElemen(baseDraft.elemen || elemen);
      if (baseDraft.stimulus_type && baseDraft.stimulus_type !== 'none') {
        const s = baseDraft.stimulus_data || {};
        setStimulusType(baseDraft.stimulus_type);
        setStimTitle(s.title || '');
        setStimBody(s.body || s.text || '');
        setStimImageUrl(s.image_url || s.url || '');
      }
    }
    setShowLinkPicker(false);
    setFeedback({
      type: 'ok',
      text: `Soal dikaitkan pada rantai urutan ke-${maxOrder + 1}. Urutan tidak akan dipisahkan saat latihan.`,
    });
  };

  const handleStartNewLinkedChain = () => {
    const newGrp =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `grp-${Date.now()}`;
    setLinkedGroupId(newGrp);
    setLinkedOrder(1);
    setShowLinkPicker(false);
    setFeedback({
      type: 'ok',
      text: 'Rantai "Kaitkan Soal" baru dimulai pada urutan #1. Anda dapat mengaitkan soal #2, #3 setelah menyimpannya.',
    });
  };

  const handleLoadDraftForRevision = (d: any) => {
    setEditingDraftId(d.id);
    setMapel(d.mapel || 'Bahasa Indonesia');
    setJenjang(d.jenjang || schoolInfo?.jenjang || 'SD');
    setElemen(d.elemen || ELEMEN_MAP[d.mapel]?.[0] || 'Teks Informasi');
    setTargetLevel(d.target_level || 'level_0');
    setQuestionType(d.question_type || 'pg_tunggal');
    setCompetency(d.competency_indicator || '');
    const st = d.stimulus_type || 'none';
    setStimulusType(st as any);
    const sd = d.stimulus_data || {};
    setStimTitle(sd.title || '');
    setStimBody(sd.body || sd.text || '');
    setStimImageUrl(sd.image_url || sd.url || '');
    if (st === 'table') {
      setTableHeadersText((sd.headers || []).join(', '));
      setTableRowsText((sd.rows || []).map((r: string[]) => r.join(', ')).join('\n'));
    } else if (st === 'chart') {
      setChartUnit(sd.unit || '');
      setChartBarsText((sd.bars || []).map((b: any) => `${b.label}:${b.value}`).join('\n'));
    }
    setQuestionText(d.question_text || '');
    setOptions(Array.isArray(d.options_json) && d.options_json.length > 0 ? d.options_json : ['', '', '', '']);
    if (d.question_type === 'pg_tunggal') setSingleCorrect(Number(d.correct_answer) || 0);
    if (d.question_type === 'pgk_mcma') setMcmaCorrect(Array.isArray(d.correct_answer) ? d.correct_answer : [0]);
    if (d.question_type === 'pgk_kategori') setCatCorrect(Array.isArray(d.correct_answer) ? d.correct_answer : [true, false]);
    setHintText(d.hint_text || '');
    setExplanationText(d.explanation_text || '');
    setLinkedGroupId(d.linked_group_id || null);
    setLinkedOrder(Number(d.linked_order || 1));
    setLastEvaluation(null);
    setActiveTab('compose');
  };

  const handleUploadStimImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file, {
        maxWidth: 800,
        maxHeight: 600,
        quality: 0.8,
      });
      setStimImageUrl(dataUrl);
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal memproses gambar.' });
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmitDraftWithRubric = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolInfo?.npsn) return;
    setSubmittingDraft(true);
    setFeedback(null);
    try {
      const cleanOpts = options.map((o) => o.trim()).filter(Boolean);
      const correctPayload =
        questionType === 'pg_tunggal'
          ? singleCorrect
          : questionType === 'pgk_mcma'
          ? mcmaCorrect
          : catCorrect.slice(0, cleanOpts.length);
      const stimPayload = buildStimPayload();

      const rubricEval = evaluateQuestionWithTkaRubric({
        mapel,
        jenjang,
        elemen,
        targetLevel,
        questionType,
        competencyIndicator: competency,
        stimulusType,
        stimulusData: stimPayload,
        questionText,
        options: cleanOpts,
        correctAnswer: correctPayload,
        explanationText,
      });

      const { data, error } = await supabase.rpc('curator_submit_draft', {
        p_npsn: schoolInfo.npsn,
        p_draft_id: editingDraftId,
        p_author_name: authorNameInput.trim() || 'Pendidik Sekolah',
        p_author_role: 'teacher',
        p_mapel: mapel,
        p_jenjang: jenjang,
        p_elemen: elemen,
        p_sub_elemen: competency.slice(0, 120),
        p_target_level: targetLevel,
        p_suggested_level: rubricEval.suggestedLevel,
        p_question_type: questionType,
        p_competency_indicator: competency,
        p_stimulus_type: stimulusType,
        p_stimulus_data: stimPayload,
        p_question_text: questionText,
        p_options_json: cleanOpts,
        p_correct_answer: correctPayload,
        p_hint_text: hintText,
        p_explanation_text: explanationText,
        p_linked_group_id: linkedGroupId,
        p_linked_order: linkedOrder,
        p_rubric_scores_json: rubricEval.scoresMap,
        p_rubric_total_score: rubricEval.totalScore,
        p_curation_status: rubricEval.status,
        p_ai_feedback_json: {
          headline: rubricEval.summaryHeadline,
          dimensions: rubricEval.dimensions,
          level_reason: rubricEval.levelReason,
          suggestions: rubricEval.revisionSuggestions,
        },
      });

      if (error) throw error;
      if (!data?.success) {
        setFeedback({ type: 'err', text: data?.message || 'Gagal menyimpan draf kurasi.' });
      } else {
        setEditingDraftId(data.draft_id || editingDraftId);
        setLastEvaluation(rubricEval);
        setFeedback({ type: rubricEval.isEligibleForBank ? 'ok' : 'err', text: data.message });
        await loadWorkspace(schoolInfo.npsn);
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Terjadi kesalahan saat analisis kurasi.' });
    } finally {
      setSubmittingDraft(false);
    }
  };

  const handleCreatePracticeSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolInfo?.npsn) return;
    setSavingSched(true);
    setFeedback(null);
    try {
      const clampedCount = Math.max(10, Math.min(30, Number(schedCount) || 15));
      const { data, error } = await supabase.rpc('curator_manage_practice_schedule', {
        p_npsn: schoolInfo.npsn,
        p_action: 'create',
        p_title: schedTitle,
        p_mapel: schedMapel,
        p_jenjang: schoolInfo.jenjang || 'SD',
        p_question_count: clampedCount,
        p_duration_minutes: schedDuration,
        p_start_date: schedStart,
        p_end_date: schedEnd,
        p_question_source: schedSource,
      });
      if (error) throw error;
      setFeedback({ type: data?.success ? 'ok' : 'err', text: data?.message || 'Status jadwal.' });
      if (data?.success) await loadWorkspace(schoolInfo.npsn);
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSavingSched(false);
    }
  };

  const handleTogglePracticeSchedule = async (sch: any) => {
    if (!schoolInfo?.npsn) return;
    const { data, error } = await supabase.rpc('curator_manage_practice_schedule', {
      p_npsn: schoolInfo.npsn,
      p_action: 'toggle',
      p_schedule_id: sch.id,
      p_is_active: !sch.is_active,
    });
    if (!error && data?.success) {
      setFeedback({ type: 'ok', text: data.message });
      loadWorkspace(schoolInfo.npsn);
    }
  };

  const handleStartPracticeSession = async (sched: any) => {
    if (!schoolInfo?.npsn) return;
    setLoadingPractice(true);
    setPracticeResult(null);
    setPracticeAnswers({});
    setPracticeIdx(0);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('student_start_practice_questions', {
        p_npsn: schoolInfo.npsn,
        p_schedule_id: sched.id,
      });
      if (error) throw error;
      if (!data?.success) {
        setFeedback({ type: 'err', text: data?.message || 'Gagal memuat soal latihan mandiri.' });
      } else {
        const rawList: any[] = Array.isArray(data.questions) ? data.questions : [];
        if (rawList.length === 0) {
          setFeedback({
            type: 'err',
            text: 'Belum ada butir soal berstatus LAYAK yang tersedia untuk mapel & jenjang jadwal ini.',
          });
          return;
        }
        const normalized = rawList.map((r, i) => normalizeQuestion(r, i));
        setActivePracticeSched(sched);
        setPracticeQuestions(normalized);
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal memulai latihan mandiri.' });
    } finally {
      setLoadingPractice(false);
    }
  };

  const handleFinishPracticeSession = async () => {
    if (!activePracticeSched || practiceQuestions.length === 0) return;
    const auditSummary = practiceQuestions.map((q, i) => {
      const ans = practiceAnswers[q.id];
      const ok = evaluateQuestionAnswer(q, ans);
      return { no: i + 1, question_id: q.id, level_code: q.level_code, is_correct: ok };
    });
    const correct = auditSummary.filter((a) => a.is_correct).length;
    const total = practiceQuestions.length;
    const scorePct = Math.round((correct / Math.max(total, 1)) * 100);

    setPracticeResult({ correct, total, scorePct });

    await supabase.rpc('student_submit_practice_attempt', {
      p_npsn: schoolInfo.npsn,
      p_schedule_id: activePracticeSched.id,
      p_student_nisn: practiceStudentNisn.trim() || 'LATIHAN',
      p_student_name: practiceStudentName.trim() || 'Peserta Latihan',
      p_mapel: activePracticeSched.mapel,
      p_total_questions: total,
      p_correct_count: correct,
      p_score_percentage: scorePct,
      p_answers_summary: auditSummary,
    });
    if (portalMode === 'curator') {
      loadWorkspace(schoolInfo.npsn);
    }
  };

  const filteredDrafts = drafts.filter((d) => {
    if (draftFilterMapel !== 'ALL' && d.mapel !== draftFilterMapel) return false;
    if (draftFilterStatus !== 'ALL' && d.curation_status !== draftFilterStatus) return false;
    return true;
  });

  const existingLinkGroups = Array.from(
    new Map(
      drafts
        .filter((d) => d.linked_group_id)
        .map((d) => [d.linked_group_id, d])
    ).values()
  );

  return (
    <div className="min-h-screen bg-slate-950/5">
      {/* HEADER KHUSUS SUB-SISTEM KURATOR (BERBEDA DARI UI UTAMA PANDU TKA) */}
      <header className="bg-slate-900 text-white border-b border-indigo-500/30 shadow-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-emerald-500 flex items-center justify-center shadow">
              <FileCheck2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-500/30 text-indigo-200 border border-indigo-400/30">
                Studio Kurator &amp; Bank Soal Latihan TKA
              </span>
              <h1 className="font-extrabold text-sm sm:text-base text-white">
                Ruang Penyusunan Soal AI-Rubric &amp; Latihan Mandiri Tanpa Token
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {schoolInfo && (
              <button
                type="button"
                onClick={() => {
                  setSchoolInfo(null);
                  setActivePracticeSched(null);
                  setLastEvaluation(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Ganti NPSN</span>
              </button>
            )}
            <button
              type="button"
              onClick={onBackToMain}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white border border-white/15"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Portal PANDU TKA</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 space-y-5">
        {/* BANNER PEMISAHAN DATA AMAN */}
        <div className="rounded-2xl bg-indigo-950 text-indigo-100 px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2 shadow-2xs">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              <strong>Isolasi Aman Terjamin:</strong> Penyusunan kurator &amp; jadwal latihan mandiri (10–30 soal tanpa token) terpisah total dari jadwal ujian resmi, token resmi, siklus pengawas, maupun level resmi siswa.
            </span>
          </div>
          {schoolInfo && (
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-mono font-bold text-[11px] border border-emerald-400/30">
              NPSN AKTIF: {schoolInfo.npsn} • {schoolInfo.nama_sekolah} ({schoolInfo.jenjang})
            </span>
          )}
        </div>

        {/* GERBANG LOGIN NPSN */}
        {!schoolInfo ? (
          <div className="max-w-lg mx-auto bg-white rounded-3xl border border-slate-200 shadow-lg overflow-hidden">
            <div className="bg-slate-900 px-6 py-5 text-white space-y-2">
              <div className="flex bg-slate-800 p-1 rounded-xl text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setPortalMode('curator');
                    setAuthError(null);
                  }}
                  className={`flex-1 py-2 rounded-lg transition ${
                    portalMode === 'curator'
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Login Pendidik / Kurator (NPSN)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPortalMode('student_practice');
                    setAuthError(null);
                  }}
                  className={`flex-1 py-2 rounded-lg transition ${
                    portalMode === 'student_practice'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Latihan Mandiri Murid (Tanpa Token)
                </button>
              </div>
              <h2 className="font-extrabold text-base pt-1">
                {portalMode === 'curator'
                  ? 'Masuk Studio Kurator & Bank Soal Latihan TKA'
                  : 'Akses Latihan Mandiri Sekolah Tanpa Token'}
              </h2>
              <p className="text-xs text-slate-300">
                Hanya sekolah dengan checkbox NPSN aktif di halaman Admin Dinas yang dapat masuk ke ruang ini.
              </p>
            </div>

            <form onSubmit={(e) => handleCuratorNpsnLogin(e)} className="p-6 space-y-4 text-xs">
              {authError && (
                <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2 font-medium">
                  <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">NPSN Sekolah *</label>
                <input
                  type="text"
                  required
                  value={npsnInput}
                  onChange={(e) => setNpsnInput(e.target.value)}
                  placeholder="Contoh: 20511257"
                  className="w-full border border-slate-300 rounded-xl px-4 py-2.5 font-mono font-bold text-sm focus:outline-none focus:border-indigo-600"
                />
              </div>

              {portalMode === 'curator' && (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nama Pendidik / Penyusun Soal
                  </label>
                  <input
                    type="text"
                    value={authorNameInput}
                    onChange={(e) => setAuthorNameInput(e.target.value)}
                    placeholder="Contoh: Ibu Rina, S.Pd."
                    className="w-full border border-slate-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-indigo-600"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm transition"
              >
                {authLoading
                  ? 'Memeriksa Status Aktif NPSN...'
                  : portalMode === 'curator'
                  ? 'Masuk ke Sub-sistem Kurator TKA'
                  : 'Lihat Jadwal Latihan Sekolah'}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-5">
            {/* NAVIGASI TAB SUB-SISTEM KURATOR */}
            {portalMode === 'curator' && (
              <div className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-2xs grid grid-cols-2 lg:grid-cols-4 gap-1.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setActiveTab('compose')}
                  className={`py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition ${
                    activeTab === 'compose'
                      ? 'bg-indigo-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Susun &amp; Kurasi AI</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('drafts')}
                  className={`py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition ${
                    activeTab === 'drafts'
                      ? 'bg-indigo-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Layers className="w-4 h-4" />
                  <span>Bank Terkurasi ({drafts.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('schedules')}
                  className={`py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition ${
                    activeTab === 'schedules'
                      ? 'bg-indigo-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <CalendarClock className="w-4 h-4" />
                  <span>Jadwal Mandiri ({practiceSchedules.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('practice')}
                  className={`py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition ${
                    activeTab === 'practice'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Play className="w-4 h-4" />
                  <span>Tes Latihan (10–30 Soal)</span>
                </button>
              </div>
            )}

            {feedback && (
              <div
                className={`p-3.5 rounded-2xl border text-xs font-medium flex items-center justify-between gap-2 ${
                  feedback.type === 'ok'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-rose-50 border-rose-200 text-rose-900'
                }`}
              >
                <div className="flex items-center gap-2">
                  {feedback.type === 'ok' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span>{feedback.text}</span>
                </div>
                <button type="button" onClick={() => setFeedback(null)}>
                  <X className="w-4 h-4 text-slate-400" />
                </button>
              </div>
            )}

            {/* TAB 1: PENYUSUNAN & KURASI RUBRIK AI (5 DIMENSI × 1-4 = 20 POIN) */}
            {portalMode === 'curator' && activeTab === 'compose' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <form
                  onSubmit={handleSubmitDraftWithRubric}
                  className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-xs shadow-2xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div>
                      <h2 className="font-extrabold text-sm text-slate-900">
                        {editingDraftId ? 'Revisi Draf Soal Kurasi' : 'Susun Butir Soal Baru (Dinilai AI Rubrik TKA)'}
                      </h2>
                      <p className="text-[11px] text-slate-500">
                        Ambang otomatis sistem: total ≥ 16/20 dan tiap dimensi ≥ 3 poin → status <strong>LAYAK</strong>.
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setShowLinkPicker((v) => !v)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold border transition ${
                          linkedGroupId
                            ? 'bg-indigo-50 text-indigo-700 border-indigo-300'
                            : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                        }`}
                      >
                        <Link2 className="w-3.5 h-3.5" />
                        <span>{linkedGroupId ? `Terkait (#${linkedOrder})` : 'Kaitkan Soal'}</span>
                      </button>
                      {editingDraftId && (
                        <button
                          type="button"
                          onClick={() => resetComposer(false)}
                          className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-slate-600 font-bold"
                        >
                          Draf Baru
                        </button>
                      )}
                    </div>
                  </div>

                  {/* PANEL KAITKAN SOAL */}
                  {(showLinkPicker || linkedGroupId) && (
                    <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-extrabold text-indigo-900 flex items-center gap-1.5">
                          <Link2 className="w-3.5 h-3.5" />
                          <span>
                            {linkedGroupId
                              ? `Terhubung ke Rantai Soal • Urutan Ke-${linkedOrder} (tidak diacak terpisah)`
                              : 'Pilih Rantai Soal untuk Dihubungkan'}
                          </span>
                        </span>
                        {linkedGroupId && (
                          <button
                            type="button"
                            onClick={() => {
                              setLinkedGroupId(null);
                              setLinkedOrder(1);
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 hover:underline"
                          >
                            <Unlink className="w-3 h-3" /> Lepas Kaitan
                          </button>
                        )}
                      </div>

                      {showLinkPicker && (
                        <div className="space-y-2 pt-1">
                          <button
                            type="button"
                            onClick={handleStartNewLinkedChain}
                            className="w-full py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-left flex items-center justify-between"
                          >
                            <span>+ Mulai Rantai Soal Terkait Baru (Urutan #1)</span>
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          {existingLinkGroups.length > 0 && (
                            <div className="space-y-1 max-h-36 overflow-y-auto">
                              <span className="text-[10px] font-bold text-slate-600 block">
                                Atau lanjutkan rantai stimulus yang sudah ada:
                              </span>
                              {existingLinkGroups.map((g) => (
                                <button
                                  key={g.linked_group_id}
                                  type="button"
                                  onClick={() => handleLinkToGroup(g.linked_group_id, g)}
                                  className="w-full p-2 rounded-lg bg-white border border-indigo-200 hover:bg-indigo-100/50 text-left flex items-center justify-between gap-2"
                                >
                                  <span className="truncate font-semibold text-slate-800">
                                    [{g.mapel}] {(g.stimulus_data?.title || g.question_text || '').slice(0, 60)}
                                  </span>
                                  <span className="text-[10px] font-bold text-indigo-700 shrink-0">
                                    + Kaitkan Berikutnya
                                  </span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* METADATA SOAL */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Mata Uji *</label>
                      <select
                        value={mapel}
                        onChange={(e) => {
                          setMapel(e.target.value);
                          setElemen(ELEMEN_MAP[e.target.value]?.[0] || 'Teks Informasi');
                        }}
                        className="w-full border border-slate-300 rounded-xl px-2.5 py-2 bg-white"
                      >
                        <option value="Bahasa Indonesia">Bahasa Indonesia</option>
                        <option value="Matematika">Matematika</option>
                        <option value="Bahasa Inggris">Bahasa Inggris</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Jenjang</label>
                      <select
                        value={jenjang}
                        onChange={(e) => setJenjang(e.target.value)}
                        className="w-full border border-slate-300 rounded-xl px-2.5 py-2 bg-white"
                      >
                        <option value="SD">SD</option>
                        <option value="SMP">SMP</option>
                        <option value="SMA/SMK">SMA/SMK</option>
                        <option value="SEMUA">Lintas Jenjang</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Elemen</label>
                      <select
                        value={elemen}
                        onChange={(e) => setElemen(e.target.value)}
                        className="w-full border border-slate-300 rounded-xl px-2.5 py-2 bg-white"
                      >
                        {(ELEMEN_MAP[mapel] || ['Umum']).map((el) => (
                          <option key={el} value={el}>
                            {el}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Target Level</label>
                      <select
                        value={targetLevel}
                        onChange={(e) => setTargetLevel(e.target.value)}
                        className="w-full border border-slate-300 rounded-xl px-2.5 py-2 bg-white"
                      >
                        {LEVEL_CHOICES.map((lv) => (
                          <option key={lv.value} value={lv.value}>
                            {lv.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Bentuk Soal TKA *</label>
                      <select
                        value={questionType}
                        onChange={(e) => setQuestionType(e.target.value as any)}
                        className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                      >
                        <option value="pg_tunggal">Pilihan Ganda Tunggal</option>
                        <option value="pgk_mcma">PG Kompleks (Banyak Pilihan Benar)</option>
                        <option value="pgk_kategori">PG Kompleks Kategori (Benar / Salah)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Indikator Kompetensi *</label>
                      <input
                        type="text"
                        required
                        value={competency}
                        onChange={(e) => setCompetency(e.target.value)}
                        placeholder="Misal: Menyimpulkan informasi tersirat pada teks bacaan"
                        className="w-full border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                  </div>

                  {/* STIMULUS */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="font-bold text-slate-800">Stimulus Soal</label>
                      <select
                        value={stimulusType}
                        onChange={(e) => setStimulusType(e.target.value as any)}
                        className="border border-slate-300 rounded-lg px-2.5 py-1 bg-white font-semibold"
                      >
                        <option value="text">Teks Bacaan (+ Opsional Gambar)</option>
                        <option value="table">Tabel Data Terstruktur</option>
                        <option value="chart">Grafik Batang SVG</option>
                        <option value="gambar_url">Gambar / Ilustrasi</option>
                        <option value="none">Tanpa Stimulus Terpisah</option>
                      </select>
                    </div>

                    {stimulusType !== 'none' && (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={stimTitle}
                          onChange={(e) => setStimTitle(e.target.value)}
                          placeholder="Judul stimulus..."
                          className="w-full border border-slate-300 rounded-lg px-3 py-1.5 bg-white"
                        />
                        {stimulusType === 'text' && (
                          <textarea
                            rows={3}
                            value={stimBody}
                            onChange={(e) => setStimBody(e.target.value)}
                            placeholder="Tuliskan bacaan kontekstual minimal 1 paragraf bermakna..."
                            className="w-full border border-slate-300 rounded-lg px-3 py-1.5 bg-white"
                          />
                        )}
                        {stimulusType === 'table' && (
                          <>
                            <input
                              type="text"
                              value={tableHeadersText}
                              onChange={(e) => setTableHeadersText(e.target.value)}
                              placeholder="Header dipisah koma"
                              className="w-full border border-slate-300 rounded-lg px-3 py-1.5 bg-white font-mono"
                            />
                            <textarea
                              rows={3}
                              value={tableRowsText}
                              onChange={(e) => setTableRowsText(e.target.value)}
                              placeholder="Satu baris per row, kolom dipisah koma"
                              className="w-full border border-slate-300 rounded-lg px-3 py-1.5 bg-white font-mono"
                            />
                          </>
                        )}
                        {stimulusType === 'chart' && (
                          <div className="space-y-2">
                            <input
                              type="text"
                              value={chartUnit}
                              onChange={(e) => setChartUnit(e.target.value)}
                              placeholder="Satuan grafik (misal: buku, kg)"
                              className="w-full border border-slate-300 rounded-lg px-3 py-1.5 bg-white"
                            />
                            <textarea
                              rows={3}
                              value={chartBarsText}
                              onChange={(e) => setChartBarsText(e.target.value)}
                              placeholder="Label:Angka per baris (Senin:40)"
                              className="w-full border border-slate-300 rounded-lg px-3 py-1.5 bg-white font-mono"
                            />
                          </div>
                        )}
                        {(stimulusType === 'text' || stimulusType === 'gambar_url') && (
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={stimImageUrl}
                              onChange={(e) => setStimImageUrl(e.target.value)}
                              placeholder="URL gambar https://... atau upload file"
                              className="flex-1 min-w-[180px] border border-slate-300 rounded-lg px-3 py-1.5 bg-white text-[11px]"
                            />
                            <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-300 font-bold cursor-pointer hover:bg-slate-100">
                              <Upload className="w-3.5 h-3.5 text-indigo-600" />
                              <span>Upload</span>
                              <input type="file" accept="image/*" onChange={handleUploadStimImage} className="hidden" />
                            </label>
                          </div>
                        )}
                        {isValidImageSrc(stimImageUrl) && (
                          <img
                            src={stimImageUrl}
                            alt="Preview stimulus"
                            className="max-h-36 rounded-lg border border-slate-200 bg-white p-1"
                          />
                        )}
                      </div>
                    )}
                  </div>

                  {/* PERTANYAAN & OPSI */}
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Pokok Pertanyaan *</label>
                    <textarea
                      rows={2}
                      required
                      value={questionText}
                      onChange={(e) => setQuestionText(e.target.value)}
                      placeholder="Tuliskan pertanyaan yang jelas dan kontekstual..."
                      className="w-full border border-slate-300 rounded-xl px-3 py-2"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="font-bold text-slate-700">
                        {questionType === 'pgk_kategori'
                          ? 'Pernyataan & Kunci Benar/Salah *'
                          : 'Opsi Jawaban & Kunci Benar *'}
                      </label>
                      {options.length < 5 && (
                        <button
                          type="button"
                          onClick={() => {
                            setOptions((p) => [...p, '']);
                            setCatCorrect((p) => [...p, true]);
                          }}
                          className="text-[11px] font-bold text-indigo-600 hover:underline"
                        >
                          + Tambah Opsi
                        </button>
                      )}
                    </div>
                    {options.map((opt, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        {questionType === 'pg_tunggal' && (
                          <input
                            type="radio"
                            name="curatorSingle"
                            checked={singleCorrect === idx}
                            onChange={() => setSingleCorrect(idx)}
                          />
                        )}
                        {questionType === 'pgk_mcma' && (
                          <input
                            type="checkbox"
                            checked={mcmaCorrect.includes(idx)}
                            onChange={() =>
                              setMcmaCorrect((prev) =>
                                prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
                              )
                            }
                          />
                        )}
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => {
                            const next = [...options];
                            next[idx] = e.target.value;
                            setOptions(next);
                          }}
                          placeholder={`Opsi / Pernyataan ${idx + 1}`}
                          className="flex-1 border border-slate-300 rounded-xl px-3 py-1.5"
                        />
                        {questionType === 'pgk_kategori' && (
                          <select
                            value={catCorrect[idx] ? 'true' : 'false'}
                            onChange={(e) => {
                              const next = [...catCorrect];
                              next[idx] = e.target.value === 'true';
                              setCatCorrect(next);
                            }}
                            className="border border-slate-300 rounded-xl px-2.5 py-1.5 bg-white font-bold"
                          >
                            <option value="true">Benar</option>
                            <option value="false">Salah</option>
                          </select>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Petunjuk Soal (Opsional)</label>
                      <input
                        type="text"
                        value={hintText}
                        onChange={(e) => setHintText(e.target.value)}
                        placeholder="Kata kunci pemandu murid"
                        className="w-full border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Pembahasan Verifikasi *</label>
                      <input
                        type="text"
                        value={explanationText}
                        onChange={(e) => setExplanationText(e.target.value)}
                        placeholder="Jelaskan alasan jawaban benar..."
                        className="w-full border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end pt-2 border-t border-slate-100">
                    <button
                      type="submit"
                      disabled={submittingDraft}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs shadow"
                    >
                      <Sparkles className="w-4 h-4" />
                      <span>
                        {submittingDraft ? 'Menganalisis dengan Rubrik AI TKA...' : 'Submit Draf & Analisis Kurasi AI'}
                      </span>
                    </button>
                  </div>
                </form>

                {/* PANEL HASIL RUBRIK AI TKA */}
                <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-xs shadow-2xs">
                  <div className="border-b border-slate-100 pb-3">
                    <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                      <Award className="w-4 h-4 text-indigo-600" />
                      <span>Hasil Kurasi AI • Rubrik TKA (20 Poin)</span>
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      5 dimensi penilaian × skor 1–4. Status LAYAK membuka akses masuk Bank Soal Latihan Sekolah.
                    </p>
                  </div>

                  {!lastEvaluation ? (
                    <div className="p-6 rounded-2xl bg-slate-50 border border-dashed border-slate-300 text-center space-y-2">
                      <Sparkles className="w-7 h-7 text-indigo-500 mx-auto" />
                      <p className="font-bold text-slate-800">Belum Ada Draf Dianalisis</p>
                      <p className="text-[11px] text-slate-500">
                        Lengkapi formulir soal di sebelah kiri lalu klik <strong>Submit Draf &amp; Analisis Kurasi AI</strong> untuk melihat skor rubrik 20 poin dan umpan balik perbaikan.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      <div
                        className={`p-3.5 rounded-2xl border space-y-1 ${
                          lastEvaluation.status === 'LAYAK'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                            : lastEvaluation.status === 'PERLU REVISI'
                            ? 'bg-amber-50 border-amber-200 text-amber-950'
                            : 'bg-rose-50 border-rose-200 text-rose-950'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-extrabold text-sm">{lastEvaluation.status}</span>
                          <span className="px-2.5 py-0.5 rounded-full bg-white font-mono font-extrabold text-xs border">
                            {lastEvaluation.totalScore} / 20 Poin
                          </span>
                        </div>
                        <p className="text-[11px]">
                          <strong>Saran Level AI:</strong>{' '}
                          <span className="uppercase font-bold">{lastEvaluation.suggestedLevel}</span> —{' '}
                          {lastEvaluation.levelReason}
                        </p>
                      </div>

                      <div className="space-y-2">
                        {lastEvaluation.dimensions.map((dim) => (
                          <div key={dim.key} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                            <div className="flex items-center justify-between font-bold text-slate-800">
                              <span>{dim.label}</span>
                              <span
                                className={`px-2 py-0.5 rounded-md font-mono text-[11px] ${
                                  dim.score >= 3
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : dim.score === 2
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {dim.score}/4
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-600">{dim.feedback}</p>
                          </div>
                        ))}
                      </div>

                      {lastEvaluation.revisionSuggestions.length > 0 && (
                        <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1">
                          <span className="font-extrabold text-amber-900 block">Rekomendasi Revisi Spesifik:</span>
                          <ul className="list-disc list-inside space-y-1 text-[11px] text-amber-950">
                            {lastEvaluation.revisionSuggestions.map((s, i) => (
                              <li key={i}>{s}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {lastEvaluation.isEligibleForBank && (
                        <button
                          type="button"
                          onClick={() => {
                            const grp =
                              linkedGroupId ||
                              (typeof crypto !== 'undefined' && crypto.randomUUID
                                ? crypto.randomUUID()
                                : `grp-${Date.now()}`);
                            setLinkedGroupId(grp);
                            resetComposer(true, linkedGroupId ? linkedOrder + 1 : 2);
                          }}
                          className="w-full py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-800 font-bold flex items-center justify-center gap-1.5"
                        >
                          <Link2 className="w-3.5 h-3.5" />
                          <span>Kaitkan Soal Berikutnya ke Rantai Ini</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: DAFTAR DRAF & BANK SOAL TERKURASI */}
            {portalMode === 'curator' && activeTab === 'drafts' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900">
                      Bank Soal Latihan &amp; Riwayat Kurasi ({filteredDrafts.length})
                    </h3>
                    <p className="text-xs text-slate-500">
                      Butir berstatus LAYAK otomatis masuk pool Bank Soal Latihan Mandiri sekolah Anda.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <select
                      value={draftFilterMapel}
                      onChange={(e) => setDraftFilterMapel(e.target.value)}
                      className="border border-slate-300 rounded-xl px-3 py-1.5 bg-slate-50 font-bold"
                    >
                      <option value="ALL">Semua Mapel</option>
                      <option value="Bahasa Indonesia">Bahasa Indonesia</option>
                      <option value="Matematika">Matematika</option>
                      <option value="Bahasa Inggris">Bahasa Inggris</option>
                    </select>
                    <select
                      value={draftFilterStatus}
                      onChange={(e) => setDraftFilterStatus(e.target.value)}
                      className="border border-slate-300 rounded-xl px-3 py-1.5 bg-slate-50 font-bold"
                    >
                      <option value="ALL">Semua Status</option>
                      <option value="LAYAK">LAYAK (Bank Latihan)</option>
                      <option value="PERLU REVISI">PERLU REVISI</option>
                      <option value="TIDAK LAYAK">TIDAK LAYAK</option>
                    </select>
                  </div>
                </div>

                {workspaceLoading ? (
                  <p className="text-xs text-slate-400 py-8 text-center">Memuat draf kurasi...</p>
                ) : filteredDrafts.length === 0 ? (
                  <p className="text-xs text-slate-400 py-8 text-center">
                    Belum ada butir kurasi pada filter ini.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {filteredDrafts.map((d, idx) => (
                      <div key={d.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded-full font-extrabold text-[10px] ${
                                d.curation_status === 'LAYAK'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : d.curation_status === 'PERLU REVISI'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {d.curation_status} ({d.rubric_total_score}/20)
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 font-bold text-[10px]">
                              {d.mapel} • {d.jenjang}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-700 font-bold text-[10px] uppercase">
                              Saran: {d.suggested_level || d.target_level}
                            </span>
                            {d.linked_group_id && (
                              <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800 font-bold text-[10px] inline-flex items-center gap-1">
                                <Link2 className="w-3 h-3" /> Rantai #{d.linked_order}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPreviewIdx(idx)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 font-bold"
                            >
                              <Eye className="w-3.5 h-3.5" /> Lihat Soal
                            </button>
                            <button
                              type="button"
                              onClick={() => handleLoadDraftForRevision(d)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 font-bold"
                            >
                              <Pencil className="w-3.5 h-3.5" /> Revisi
                            </button>
                            {d.linked_group_id && (
                              <button
                                type="button"
                                onClick={() => {
                                  resetComposer(true);
                                  handleLinkToGroup(d.linked_group_id, d);
                                  setActiveTab('compose');
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold"
                              >
                                <Link2 className="w-3.5 h-3.5" /> + Kaitkan Lanjutan
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="font-bold text-slate-900">{d.question_text}</p>
                        <p className="text-[11px] text-slate-500">
                          Penyusun: {d.author_name} • Indikator: {d.competency_indicator}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: JADWAL LATIHAN MANDIRI (10-30 SOAL TANPA TOKEN) */}
            {portalMode === 'curator' && activeTab === 'schedules' && (
              <div className="space-y-5">
                <form
                  onSubmit={handleCreatePracticeSchedule}
                  className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-xs shadow-2xs"
                >
                  <div className="pb-2 border-b border-slate-100">
                    <h3 className="font-extrabold text-sm text-slate-900">
                      Buat Jadwal Latihan / Ujian Mandiri Sekolah (10–30 Soal Tanpa Token)
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Khusus latihan internal NPSN {schoolInfo.npsn}. Tidak memakai token, tidak masuk pemetaan siklus pengawas, dan tidak mengubah level resmi siswa.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Judul Latihan Mandiri *</label>
                      <input
                        type="text"
                        required
                        value={schedTitle}
                        onChange={(e) => setSchedTitle(e.target.value)}
                        className="w-full border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Mata Pelajaran *</label>
                      <select
                        value={schedMapel}
                        onChange={(e) => setSchedMapel(e.target.value)}
                        className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                      >
                        <option value="Bahasa Indonesia">Bahasa Indonesia</option>
                        <option value="Matematika">Matematika</option>
                        <option value="Bahasa Inggris">Bahasa Inggris</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Jumlah Soal (10–30) *</label>
                      <input
                        type="number"
                        min={10}
                        max={30}
                        required
                        value={schedCount}
                        onChange={(e) => setSchedCount(Number(e.target.value))}
                        className="w-full border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Sumber Butir Soal</label>
                      <select
                        value={schedSource}
                        onChange={(e) => setSchedSource(e.target.value as any)}
                        className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                      >
                        <option value="mixed">Campuran (Kurator Sekolah + Bank Kurasi)</option>
                        <option value="curator_school">Khusus Soal LAYAK Kurator Sekolah</option>
                        <option value="bank_kurasi">Bank Soal Terstandar</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Tanggal Mulai</label>
                      <input
                        type="date"
                        value={schedStart}
                        onChange={(e) => setSchedStart(e.target.value)}
                        className="w-full border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Tanggal Selesai</label>
                      <input
                        type="date"
                        value={schedEnd}
                        onChange={(e) => setSchedEnd(e.target.value)}
                        className="w-full border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Durasi Latihan (Menit)</label>
                      <input
                        type="number"
                        min={10}
                        max={120}
                        value={schedDuration}
                        onChange={(e) => setSchedDuration(Number(e.target.value))}
                        className="w-full border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingSched}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{savingSched ? 'Menyimpan...' : 'Terbitkan Jadwal Latihan Tanpa Token'}</span>
                    </button>
                  </div>
                </form>

                {/* DAFTAR JADWAL & REKAP LATIHAN MANDIRI */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-xs">
                    <h4 className="font-extrabold text-sm text-slate-900">
                      Jadwal Latihan Mandiri Aktif ({practiceSchedules.length})
                    </h4>
                    {practiceSchedules.length === 0 ? (
                      <p className="text-slate-400 py-6 text-center">Belum ada jadwal latihan mandiri.</p>
                    ) : (
                      practiceSchedules.map((sch) => (
                        <div key={sch.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-extrabold text-slate-900">{sch.title}</p>
                              <p className="text-[11px] text-slate-600">
                                {sch.mapel} ({sch.jenjang}) • <strong>{sch.question_count} Soal</strong> • Tanpa Token
                              </p>
                              <p className="text-[10px] text-slate-500">
                                Periode {sch.start_date} s.d. {sch.end_date} • {sch.attempt_count || 0} Pengerjaan
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleTogglePracticeSchedule(sch)}
                              className={`px-2.5 py-1 rounded-full font-bold text-[10px] ${
                                sch.is_active
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {sch.is_active ? 'Aktif' : 'Nonaktif'}
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-xs">
                    <div className="flex items-center justify-between">
                      <h4 className="font-extrabold text-sm text-slate-900">
                        Riwayat Latihan Mandiri Murid ({practiceAttempts.length})
                      </h4>
                      <button
                        type="button"
                        onClick={() => loadWorkspace(schoolInfo.npsn)}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    {practiceAttempts.length === 0 ? (
                      <p className="text-slate-400 py-6 text-center">Belum ada murid mengerjakan latihan mandiri.</p>
                    ) : (
                      <div className="space-y-2 max-h-72 overflow-y-auto">
                        {practiceAttempts.map((at) => (
                          <div key={at.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                            <div>
                              <p className="font-bold text-slate-900">{at.student_name}</p>
                              <p className="text-[10px] text-slate-500">
                                NISN {at.student_nisn} • {at.mapel} • {at.correct_count}/{at.total_questions} Benar
                              </p>
                            </div>
                            <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-extrabold">
                              {at.score_percentage}%
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: SIMULASI / UJIAN LATIHAN MANDIRI TANPA TOKEN (10-30 SOAL) */}
            {activeTab === 'practice' && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs text-xs">
                {!activePracticeSched ? (
                  <div className="space-y-4">
                    <div className="border-b border-slate-100 pb-3">
                      <h3 className="font-extrabold text-sm text-slate-900">
                        Latihan Mandiri Tanpa Token • {schoolInfo.nama_sekolah} (NPSN: {schoolInfo.npsn})
                      </h3>
                      <p className="text-slate-500">
                        Pilih jadwal latihan mandiri aktif (10–30 soal) tanpa memerlukan token. Urutan soal terkait tetap terjaga.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Nama Peserta *</label>
                        <input
                          type="text"
                          value={practiceStudentName}
                          onChange={(e) => setPracticeStudentName(e.target.value)}
                          placeholder="Nama lengkap murid"
                          className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">NISN (Opsional)</label>
                        <input
                          type="text"
                          value={practiceStudentNisn}
                          onChange={(e) => setPracticeStudentNisn(e.target.value)}
                          placeholder="Nomor NISN"
                          className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white font-mono"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {practiceSchedules.filter((s) => s.is_active).length === 0 ? (
                        <p className="text-slate-400 py-6 text-center md:col-span-2">
                          Belum ada jadwal latihan mandiri aktif pada sekolah ini.
                        </p>
                      ) : (
                        practiceSchedules
                          .filter((s) => s.is_active)
                          .map((sch) => (
                            <div
                              key={sch.id}
                              className="p-4 rounded-2xl border border-slate-200 hover:border-emerald-300 bg-slate-50/60 flex items-center justify-between gap-3"
                            >
                              <div>
                                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                                  Tanpa Token • {sch.question_count} Soal
                                </span>
                                <p className="font-extrabold text-sm text-slate-900 mt-1">{sch.title}</p>
                                <p className="text-[11px] text-slate-600">
                                  {sch.mapel} ({sch.jenjang}) • {sch.duration_minutes} Menit
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={loadingPractice}
                                onClick={() => handleStartPracticeSession(sch)}
                                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shrink-0"
                              >
                                <Play className="w-3.5 h-3.5" />
                                <span>Mulai</span>
                              </button>
                            </div>
                          ))
                      )}
                    </div>
                  </div>
                ) : practiceResult ? (
                  <div className="max-w-lg mx-auto text-center space-y-4 py-6">
                    <Award className="w-12 h-12 text-emerald-600 mx-auto" />
                    <h3 className="font-extrabold text-lg text-slate-900">
                      Latihan Mandiri Selesai!
                    </h3>
                    <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1">
                      <p className="text-3xl font-extrabold text-emerald-700">{practiceResult.scorePct}%</p>
                      <p className="text-xs font-bold text-emerald-900">
                        Menjawab benar {practiceResult.correct} dari {practiceResult.total} soal ({activePracticeSched.mapel})
                      </p>
                      <p className="text-[11px] text-slate-600">
                        Tercatat pada rekap latihan mandiri sekolah (terpisah dari siklus resmi PANDU TKA).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActivePracticeSched(null);
                        setPracticeResult(null);
                      }}
                      className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-bold"
                    >
                      Kembali ke Daftar Jadwal Latihan
                    </button>
                  </div>
                ) : (
                  (() => {
                    const curQ = practiceQuestions[practiceIdx];
                    if (!curQ) return null;
                    const curAns = practiceAnswers[curQ.id];
                    const [catT, catF] = extractKategoriLabels(curQ);
                    return (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                          <div>
                            <span className="font-extrabold text-sm text-slate-900">
                              Soal {practiceIdx + 1} dari {practiceQuestions.length} • {activePracticeSched.title}
                            </span>
                            {curQ.context_key?.startsWith('linked:') && (
                              <span className="ml-2 px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[10px] font-bold">
                                Soal Terkait (Urutan Terjaga)
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => setActivePracticeSched(null)}
                            className="text-rose-700 font-bold hover:underline"
                          >
                            Batalkan Latihan
                          </button>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                          {curQ.stimulus_type !== 'none' && curQ.stimulus_content && (
                            <div className="lg:col-span-6">
                              <StimulusRenderer type={curQ.stimulus_type as any} payload={curQ.stimulus_content} />
                            </div>
                          )}
                          <div className={`${curQ.stimulus_type !== 'none' && curQ.stimulus_content ? 'lg:col-span-6' : 'lg:col-span-12'} space-y-3`}>
                            <p className="text-sm font-bold text-slate-900 leading-relaxed">{curQ.question_text}</p>
                            <div className="space-y-2">
                              {(curQ.options_json || []).map((rawOpt, i) => {
                                const parsed = parseOptionContent(String(rawOpt));
                                const isSel =
                                  curQ.question_type === 'pg_tunggal'
                                    ? Number(curAns) === i
                                    : Array.isArray(curAns) && curAns.includes(i);
                                return (
                                  <div
                                    key={i}
                                    onClick={() => {
                                      if (curQ.question_type === 'pg_tunggal') {
                                        setPracticeAnswers((p) => ({ ...p, [curQ.id]: i }));
                                      } else if (curQ.question_type === 'pgk_mcma') {
                                        const arr: number[] = Array.isArray(curAns) ? curAns : [];
                                        setPracticeAnswers((p) => ({
                                          ...p,
                                          [curQ.id]: arr.includes(i) ? arr.filter((x) => x !== i) : [...arr, i],
                                        }));
                                      }
                                    }}
                                    className={`p-3 rounded-xl border flex items-center justify-between gap-2 cursor-pointer ${
                                      isSel ? 'border-emerald-500 bg-emerald-50 font-bold' : 'border-slate-200 hover:bg-slate-50'
                                    }`}
                                  >
                                    <div className="space-y-1">
                                      {parsed.text && <span>{parsed.text}</span>}
                                      {parsed.images?.map((src, k) => (
                                        <img key={k} src={src} alt="opsi" className="max-h-24 rounded border bg-white p-1" />
                                      ))}
                                    </div>
                                    {curQ.question_type === 'pgk_kategori' && (
                                      <div className="flex gap-1.5 shrink-0">
                                        {[true, false].map((val) => (
                                          <button
                                            key={String(val)}
                                            type="button"
                                            onClick={(ev) => {
                                              ev.stopPropagation();
                                              const curObj = (typeof curAns === 'object' && curAns) || {};
                                              setPracticeAnswers((p) => ({
                                                ...p,
                                                [curQ.id]: { ...curObj, [i]: val },
                                              }));
                                            }}
                                            className={`px-2.5 py-1 rounded-lg border font-bold text-[11px] ${
                                              curAns?.[i] === val
                                                ? 'bg-emerald-600 text-white border-emerald-600'
                                                : 'bg-white text-slate-600 border-slate-300'
                                            }`}
                                          >
                                            {val ? catT : catF}
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                          <button
                            type="button"
                            disabled={practiceIdx <= 0}
                            onClick={() => setPracticeIdx((i) => i - 1)}
                            className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-300 font-bold disabled:opacity-40"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" /> Sebelumnya
                          </button>

                          {practiceIdx + 1 < practiceQuestions.length ? (
                            <button
                              type="button"
                              onClick={() => setPracticeIdx((i) => i + 1)}
                              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-indigo-600 text-white font-bold"
                            >
                              Berikutnya <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={handleFinishPracticeSession}
                              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                            >
                              <CheckCircle2 className="w-4 h-4" /> Selesaikan Latihan Mandiri
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })()
                )}
              </div>
            )}
          </div>
        )}

        {/* MODAL PRATINJAU "LIHAT SOAL" DRAF KURATOR */}
        {previewIdx !== null && filteredDrafts[previewIdx] && (
          <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-2xs flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white w-full max-w-4xl rounded-2xl border border-slate-200 shadow-2xl overflow-hidden my-6 flex flex-col max-h-[90vh]">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                <h4 className="font-extrabold text-sm text-slate-900">
                  Pratinjau Butir Kurator #{previewIdx + 1} dari {filteredDrafts.length}
                </h4>
                <button
                  type="button"
                  onClick={() => setPreviewIdx(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 overflow-y-auto">
                <StudentQuestionPreview
                  question={{
                    ...filteredDrafts[previewIdx],
                    level_code: filteredDrafts[previewIdx].target_level,
                  }}
                  currentIndex={previewIdx}
                  totalCount={filteredDrafts.length}
                  onPrev={() => setPreviewIdx((i) => (i !== null && i > 0 ? i - 1 : i))}
                  onNext={() =>
                    setPreviewIdx((i) => (i !== null && i < filteredDrafts.length - 1 ? i + 1 : i))
                  }
                />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
