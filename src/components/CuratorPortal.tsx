import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  CheckCircle2,
  ShieldAlert,
  Link2,
  Unlink,
  Eye,
  Plus,
  CalendarClock,
  ArrowLeft,
  Lock,
  Layers,
  Award,
  LogOut,
  FileCheck2,
  Pencil,
  Upload,
  FileUp,
  X,
  RefreshCw,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { toUserFacingError } from '../lib/userFacingErrors';
import { compressImageFileToDataUrl, estimateDataUrlKb, isValidImageSrc } from '../lib/imageUpload';
import type { TkaRubricEvaluation } from '../lib/tkaRubricCurator';
import { StudentQuestionPreview } from './StudentQuestionPreview';
import { MathNotationToolbar } from './MathNotationToolbar';
import { MathText } from './MathText';

interface CuratorPortalProps {
  initialNpsn?: string;
  initialAuthorName?: string;
  onBackToMain: () => void;
}

type CuratorTab = 'compose' | 'drafts' | 'ai_drafts' | 'schedules' | 'import';

const ELEMEN_MAP: Record<string, string[]> = {
  'Bahasa Indonesia': ['Teks Informasi', 'Teks Fiksi', 'Teks Sastra'],
  Matematika: ['Bilangan', 'Aljabar & Perbandingan', 'Geometri dan Pengukuran', 'Data dan Ketidakpastian'],
  'Bahasa Inggris': ['Reading Comprehension', 'Vocabulary & Grammar', 'Functional & Multimodal Text'],
};

const CURATOR_SESSION_KEY = 'panduin_curator_session_token';

const LEVEL_CHOICES = [
  { value: 'intervensi', label: 'Intervensi (Prasyarat Dasar)' },
  { value: 'level_0', label: 'Level 0 (Konsep Inti)' },
  { value: 'level_1_2', label: 'Level 1–2 (Aplikasi & Inferensi)' },
  { value: 'cakap', label: 'Cakap (Standar TKA)' },
  { value: 'mahir', label: 'Mahir (Evaluasi & HOTS)' },
];

/**
 * Sub-sistem Kurator & Bank Soal TKA (Identitas UI Studio Independen).
 * Terpisah total dari jadwal ujian resmi, mapping_cycles, token, dan level resmi siswa.
 * Eksekusi latihan soal mandiri siswa tetap berada pada menu Latihan Mandiri di halaman Murid PANDU TKA.
 */
export const CuratorPortal: React.FC<CuratorPortalProps> = ({
  initialNpsn = '',
  initialAuthorName = '',
  onBackToMain,
}) => {
  const [npsnInput, setNpsnInput] = useState(initialNpsn);
  const [credentialInput, setCredentialInput] = useState('');
  const [authorNameInput, setAuthorNameInput] = useState(initialAuthorName);
  // Curator bearer token is memory-only; re-authentication is required after reload.
  const [sessionToken, setSessionToken] = useState<string>('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [schoolInfo, setSchoolInfo] = useState<any | null>(null);
  const [activeTab, setActiveTab] = useState<CuratorTab>('compose');
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [drafts, setDrafts] = useState<any[]>([]);
  const [schoolPracticeQuestions, setSchoolPracticeQuestions] = useState<any[]>([]);
  const [practiceSchedules, setPracticeSchedules] = useState<any[]>([]);
  const [practiceAttempts, setPracticeAttempts] = useState<any[]>([]);
  const [aiDrafts, setAiDrafts] = useState<any[]>([]);
  const [aiDraftEvents, setAiDraftEvents] = useState<any[]>([]);
  const [aiDraftLoading, setAiDraftLoading] = useState(false);
  const [aiReviewNotes, setAiReviewNotes] = useState<Record<string, string>>({});
  const [aiReviewingId, setAiReviewingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [importFile, setImportFile] = useState<File | null>(null);
  const [importQuestions, setImportQuestions] = useState<any[]>([]);
  const [importImages, setImportImages] = useState<Array<{ base64: string; contentType: string }>>([]);
  const [importLoading, setImportLoading] = useState(false);
  const [importSubmitting, setImportSubmitting] = useState(false);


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
  const [schedSelectedElements, setSchedSelectedElements] = useState<string[]>([]);
  const [schedSelectedSubElements, setSchedSelectedSubElements] = useState<string[]>([]);
  const [savingSched, setSavingSched] = useState(false);

  // Refs & state bantuan penulisan notasi matematika pada Bacaan, Pertanyaan, & Opsi
  const stimBodyRef = useRef<HTMLTextAreaElement | null>(null);
  const questionTextRef = useRef<HTMLTextAreaElement | null>(null);
  const optionInputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const [activeOptionIdx, setActiveOptionIdx] = useState<number>(0);

  const insertAtCursor = (
    el: HTMLTextAreaElement | HTMLInputElement | null,
    currentValue: string,
    snippet: string,
    onApply: (nextVal: string) => void
  ) => {
    if (!el || typeof el.selectionStart !== 'number') {
      onApply(`${currentValue}${snippet}`);
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd ?? start;
    const nextVal = `${currentValue.slice(0, start)}${snippet}${currentValue.slice(end)}`;
    onApply(nextVal);
    requestAnimationFrame(() => {
      el.focus();
      const caret = start + snippet.length;
      el.setSelectionRange(caret, caret);
    });
  };

  const loadWorkspace = async (token: string) => {
    if (!token) return;
    setWorkspaceLoading(true);
    try {
      const { data, error } = await supabase.rpc('curator_get_workspace', {
        p_session_token: token,
      });
      if (error) throw error;
      if (!data?.success) {
        setAuthError(toUserFacingError(data?.message, 'Sesi kurator tidak valid. Silakan masuk kembali menggunakan NPSN dan PIN sekolah.'));
        setSchoolInfo(null);
        setSessionToken('');
        return;
      }
      setSchoolInfo(data.school);
      setJenjang(data.school?.jenjang || 'SD');
      setDrafts(data.drafts || []);
      const { data: practiceCompetencies } = await supabase.rpc('curator_get_school_practice_competencies', {
        p_session_token: token,
      });
      setSchoolPracticeQuestions((practiceCompetencies?.success ? practiceCompetencies.questions : []) || []);
      setPracticeSchedules(data.schedules || []);
      setPracticeAttempts(data.attempts || []);
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Gagal memuat workspace kurator.') });
    } finally {
      setWorkspaceLoading(false);
    }
  };

  const loadAiDrafts = async (token: string) => {
    if (!token) return;
    setAiDraftLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('panduin-api', {
        body: { action: 'list_drafts_v1_1', sessionToken: token },
      });
      if (error) throw error;
      if (!data?.success) throw new Error(toUserFacingError(data?.message, 'Gagal memuat draf AI V1.1.'));
      setAiDrafts(data.drafts || []);
      setAiDraftEvents(data.events || []);
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Gagal memuat ruang kurasi AI V1.1.') });
    } finally {
      setAiDraftLoading(false);
    }
  };

  const handleReviewAiDraft = async (draftId: string, status: string) => {
    const reviewNote = (aiReviewNotes[draftId] || '').trim();
    if (reviewNote.length < 8) {
      setFeedback({ type: 'err', text: 'Catatan review minimal 8 karakter sebelum status dapat diubah.' });
      return;
    }
    setAiReviewingId(draftId);
    setFeedback(null);
    try {
      const { data, error } = await supabase.functions.invoke('panduin-api', {
        body: { action: 'review_draft_v1_1', sessionToken, draftId, status, reviewNote },
      });
      if (error) throw error;
      if (!data?.success) throw new Error(toUserFacingError(data?.message, 'Review draf AI gagal disimpan.'));
      setFeedback({ type: 'ok', text: data.message || 'Status review draf AI diperbarui.' });
      await loadAiDrafts(sessionToken);
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Review draf AI gagal disimpan.') });
    } finally {
      setAiReviewingId(null);
    }
  };

  useEffect(() => {
    if (activeTab === 'ai_drafts' && sessionToken) loadAiDrafts(sessionToken);
  }, [activeTab, sessionToken]);

  const handleCuratorNpsnLogin = async (e?: React.FormEvent, overrideNpsn?: string) => {
    if (e) e.preventDefault();
    const target = (overrideNpsn ?? npsnInput).trim();
    const credential = credentialInput.trim();
    if (!target || !credential) {
      setAuthError('NPSN dan PIN sekolah 6 digit wajib diisi.');
      return;
    }

    setAuthLoading(true);
    setAuthError(null);
    try {
      const { data, error } = await supabase.rpc('curator_login_with_access', {
        p_npsn: target,
        p_credential: credential,
        p_login_method: 'pin',
        p_author_name: authorNameInput.trim() || 'Pendidik Sekolah',
      });
      if (error) throw error;
      if (!data?.success) {
        setAuthError(
          toUserFacingError(data?.message, 'Akses Di Tolak : Silahkan hubungi Admin untuk membuka akses')
        );
        setSchoolInfo(null);
      } else if (!data.session_token) {
        throw new Error('Server tidak mengembalikan token sesi kurator. Silakan coba kembali.');
      } else {
        setSessionToken(data.session_token);
        setSchoolInfo(data.school);
        await loadWorkspace(data.session_token);
      }
    } catch (err: any) {
      setAuthError(toUserFacingError(err, 'Gagal memverifikasi NPSN dan PIN sekolah.'));
    } finally {
      setAuthLoading(false);
    }
  };

  useEffect(() => {
    const previous = document.title;
    document.title = 'Studio Kurator & Bank Soal TKA \u2022 PANDU TKA Pacitan';

    try {
      sessionStorage.removeItem(CURATOR_SESSION_KEY);
    } catch {
      // Ignore unavailable storage.
    }

    return () => {
      document.title = previous;
    };
  }, []);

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
        maxWidth: 640,
        maxHeight: 480,
        quality: 0.68,
        maxBytes: 3 * 1024 * 1024,
        maxOutputBytes: 65 * 1024,
      });
      setStimImageUrl(dataUrl);
      setFeedback({
        type: 'ok',
        text: `Gambar berhasil dikompres otomatis (${estimateDataUrlKb(dataUrl)} KB • hemat penyimpanan).`,
      });
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Gagal memproses gambar.') });
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmitDraftWithRubric = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolInfo?.npsn || !sessionToken) return;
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

      const { data, error } = await supabase.functions.invoke('panduin-api', {
        body: {
          action: 'save',
          sessionToken,
          draftId: editingDraftId,
          authorName: authorNameInput.trim() || 'Pendidik Sekolah',
          question: {
            mapel, jenjang, elemen, targetLevel, questionType,
            competencyIndicator: competency,
            stimulusType, stimulusData: stimPayload,
            questionText, options: cleanOpts, correctAnswer: correctPayload,
            hintText, explanationText, linkedGroupId, linkedOrder,
          },
        },
      });
      if (error) throw error;
      if (!data?.success) {
        setFeedback({ type: 'err', text: toUserFacingError(data?.message, 'Gagal menyimpan draf kurasi.') });
      } else {
        const rubricEval = data.evaluation as TkaRubricEvaluation;
        setEditingDraftId(data.saved?.draft_id || editingDraftId);
        setLastEvaluation(rubricEval);
        setFeedback({
          type: rubricEval?.isEligibleForBank ? 'ok' : 'err',
          text: data.saved?.message || 'Analisis kurasi selesai.',
        });
        await loadWorkspace(sessionToken);
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Terjadi kesalahan saat analisis kurasi.') });
    } finally {
      setSubmittingDraft(false);
    }
  };


  const optimizeDocxImage = async (image: { base64: string; contentType: string }) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(String(image.contentType).toLowerCase())) return image;
    try {
      const sourceBlob = await (await fetch("data:" + image.contentType + ";base64," + image.base64)).blob();
      const bitmap = await createImageBitmap(sourceBlob);
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) return image;
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const optimized = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.78));
      if (!optimized || optimized.size >= sourceBlob.size) return image;
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Gambar gagal dikompres."));
        reader.onload = () => { const value = String(reader.result || ""); const comma = value.indexOf(","); if (comma < 0) reject(new Error("Hasil kompresi gambar tidak valid.")); else resolve(value.slice(comma + 1)); };
        reader.readAsDataURL(optimized);
      });
      return { base64, contentType: "image/webp" };
    } catch { return image; }
  };
  const handlePreviewDocxImport = async () => {
    if (!importFile || !sessionToken) {
      setFeedback({ type: "err", text: "Pilih dokumen DOCX terlebih dahulu." });
      return;
    }
    if (!importFile.name.toLowerCase().endsWith(".docx") || importFile.size > 8 * 1024 * 1024) {
      setFeedback({ type: "err", text: "File harus berformat DOCX dan berukuran maksimal 8 MB." });
      return;
    }
    setImportLoading(true);
    setFeedback(null);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("File gagal dibaca."));
        reader.onload = () => {
          const value = String(reader.result || "");
          const comma = value.indexOf(",");
          if (comma < 0) reject(new Error("Format file tidak dapat dibaca."));
          else resolve(value.slice(comma + 1));
        };
        reader.readAsDataURL(importFile);
      });
      const { data, error } = await supabase.functions.invoke("panduin-api", {
        body: { action: "school_docx_import_preview", sessionToken, docxBase64: base64 },
      });
      if (error) throw error;
      if (!data?.success) throw new Error(toUserFacingError(data?.message, "Ekstraksi DOCX gagal."));
      setImportQuestions(data.questions || []);
      const extractedImages = (data.images || []) as Array<{ base64: string; contentType: string }>;
      const optimizedImages = await Promise.all(extractedImages.map((image) => optimizeDocxImage(image)));
      setImportImages(optimizedImages);
      setFeedback({ type: "ok", text: data.message || "Pratinjau DOCX berhasil dibuat. Periksa seluruh soal sebelum dikirim." });
    } catch (err: any) {
      setFeedback({ type: "err", text: toUserFacingError(err, "Dokumen DOCX gagal diproses.") });
      setImportQuestions([]);
      setImportImages([]);
    } finally {
      setImportLoading(false);
    }
  };

  const handleSubmitDocxImport = async () => {
    if (!sessionToken || !importQuestions.length) return;
    if (authorNameInput.trim().length < 2) {
      setFeedback({ type: "err", text: "Isi nama pendidik/penyusun soal terlebih dahulu." });
      return;
    }
    if (!window.confirm("Kirim " + importQuestions.length + " soal ke antrean verifikasi Kepala Sekolah?")) return;
    setImportSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.functions.invoke("panduin-api", {
        body: { action: "school_docx_import_submit", sessionToken, authorName: authorNameInput.trim(), questions: importQuestions, images: importImages },
      });
      if (error) throw error;
      if (!data?.success) throw new Error(toUserFacingError(data?.message, "Pengiriman soal gagal."));
      setFeedback({ type: "ok", text: data.message || "Soal berhasil dikirim ke Kepala Sekolah." });
      setImportQuestions([]);
      setImportImages([]);
      setImportFile(null);
    } catch (err: any) {
      setFeedback({ type: "err", text: toUserFacingError(err, "Pengiriman soal gagal.") });
    } finally {
      setImportSubmitting(false);
    }
  };

  const handleCreatePracticeSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolInfo?.npsn) return;
    setSavingSched(true);
    setFeedback(null);
    try {
      const clampedCount = Math.max(10, Math.min(30, Number(schedCount) || 15));
      const { data, error } = await supabase.rpc('curator_manage_practice_schedule_v2', {
        p_session_token: sessionToken,
        p_action: 'create',
        p_title: schedTitle,
        p_mapel: schedMapel,
        p_jenjang: schoolInfo.jenjang || 'SD',
        p_question_count: clampedCount,
        p_duration_minutes: schedDuration,
        p_start_date: schedStart,
        p_end_date: schedEnd,
        p_question_source: schedSource,
        p_selected_elements: schedSelectedElements,
        p_selected_sub_elements: schedSelectedSubElements,
      });
      if (error) throw error;
      setFeedback({ type: data?.success ? 'ok' : 'err', text: toUserFacingError(data?.message, 'Status jadwal.') });
      if (data?.success) await loadWorkspace(sessionToken);
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Gagal menyimpan status jadwal.') });
    } finally {
      setSavingSched(false);
    }
  };

  const handleTogglePracticeSchedule = async (sch: any) => {
    if (!schoolInfo?.npsn) return;
    const { data, error } = await supabase.rpc('curator_manage_practice_schedule', {
      p_session_token: sessionToken,
      p_action: 'toggle',
      p_schedule_id: sch.id,
      p_is_active: !sch.is_active,
    });
    if (!error && data?.success) {
      setFeedback({ type: 'ok', text: data.message });
      loadWorkspace(sessionToken);
    }
  };

  const scheduleCompetencyDrafts = [
    ...drafts.filter((d: any) => d.mapel === schedMapel && d.is_active !== false),
    ...schoolPracticeQuestions
      .filter((q: any) => q.mapel === schedMapel)
      .map((q: any) => ({ elemen: q.elemen, sub_elemen: q.sub_elemen, is_active: true })),
  ];
  const availableScheduleElements = Array.from(new Set(
    scheduleCompetencyDrafts.map((d: any) => String(d.elemen || '').trim()).filter(Boolean)
  )).sort();
  const activeScheduleElements = schedSelectedElements.length
    ? schedSelectedElements
    : availableScheduleElements;
  const availableScheduleSubElements = Array.from(new Set(
    scheduleCompetencyDrafts
      .filter((d: any) => activeScheduleElements.length === 0 || activeScheduleElements.includes(String(d.elemen || '').trim()))
      .map((d: any) => String(d.sub_elemen || '').trim()).filter(Boolean)
  )).sort();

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
              <span className="inline-block text-xs font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-500/30 text-indigo-200 border border-indigo-400/30">
                Studio Kurator &amp; Bank Soal TKA
              </span>
              <h1 className="font-extrabold text-sm sm:text-base text-white">
                Ruang Penyusunan Soal dan Pengaturan Latihan TKA Mandiri
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {schoolInfo && (
              <button
                type="button"
                onClick={async () => {
                  if (sessionToken) await supabase.rpc('curator_logout', { p_session_token: sessionToken });
                  setSessionToken('');
                  setSchoolInfo(null);
                  setDrafts([]);
                  setPracticeSchedules([]);
                  setPracticeAttempts([]);
                  setLastEvaluation(null);
                  setCredentialInput('');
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
              <strong>Isolasi Aman Terjamin:</strong> Penyusunan soal kurator dan paket soal latihan aktif dapat langsung dikerjakan Murid di menu <strong>Latihan Mandiri</strong> portal PANDU TKA.
            </span>
          </div>
          {schoolInfo && (
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-mono font-bold text-xs border border-emerald-400/30">
              NPSN AKTIF: {schoolInfo.npsn} • {schoolInfo.nama_sekolah} ({schoolInfo.jenjang})
            </span>
          )}
        </div>

        {/* GERBANG LOGIN NPSN */}
        {!schoolInfo ? (
          <div className="max-w-lg mx-auto bg-white rounded-3xl border border-slate-200 shadow-lg overflow-hidden">
            <div className="bg-slate-900 px-6 py-5 text-white space-y-1.5">
              <span className="inline-block text-xs font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-500/30 text-indigo-200">
                Login Penyusun Soal
              </span>
              <h2 className="font-extrabold text-base pt-1">
                Masuk Studio Kurator &amp; Bank Soal TKA
              </h2>
            </div>

            <form onSubmit={(e) => handleCuratorNpsnLogin(e)} className="p-6 space-y-4 text-xs">
              {authError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2 font-medium"
                >
                  <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{authError}</span>
                </div>
              )}

              <div>
                <label htmlFor="curator-npsn" className="block font-bold text-slate-700 mb-1">
                  NPSN Sekolah *
                </label>
                <input
                  id="curator-npsn"
                  name="npsn"
                  type="text"
                  required
                  inputMode="numeric"
                  autoComplete="username"
                  value={npsnInput}
                  onChange={(e) => setNpsnInput(e.target.value)}
                  placeholder="Contoh: 20511257"
                  className="w-full border border-slate-300 rounded-xl px-4 py-2.5 font-mono font-bold text-sm focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div>
                <label htmlFor="curator-credential" className="block font-bold text-slate-700 mb-2">
                  PIN Premium Sekolah *
                </label>
                <input
                  id="curator-credential"
                  name="credential"
                  type="password"
                  required
                  inputMode="numeric"
                  autoComplete="current-password"
                  maxLength={6}
                  value={credentialInput}
                  onChange={(e) => setCredentialInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Masukkan PIN sekolah 6 digit"
                  className="w-full border border-slate-300 rounded-xl px-4 py-2.5 font-mono text-sm focus:outline-none focus:border-indigo-600"
                />
                <p className="mt-1 text-[11px] text-slate-500">Gunakan PIN sekolah yang dikelola Admin/Pengawas melalui Manajemen Sekolah. PIN Premium tidak dibuat terpisah.</p>
              </div>

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-sm transition disabled:opacity-60"
              >
                {authLoading ? 'Memverifikasi akses...' : 'Masuk'}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-5">
            {/* NAVIGASI TAB SUB-SISTEM KURATOR */}
            <div className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-2xs grid grid-cols-1 sm:grid-cols-5 gap-1.5 text-xs font-bold">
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
                onClick={() => setActiveTab('ai_drafts')}
                className={`py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition ${
                  activeTab === 'ai_drafts'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <ShieldAlert className="w-4 h-4" />
                <span>Draf AI V1.1 ({aiDrafts.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('import')}
                className={`py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition ${
                  activeTab === 'import'
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <FileUp className="w-4 h-4" />
                <span>Import Soal</span>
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
                <span>Jadwal Latihan Sekolah ({practiceSchedules.length})</span>
              </button>
            </div>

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
            {activeTab === 'compose' && (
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
                      <p className="text-xs text-slate-500">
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

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Nama Pendidik / Penyusun Soal</label>
                    <input
                      type="text"
                      value={authorNameInput}
                      onChange={(e) => setAuthorNameInput(e.target.value)}
                      placeholder="Contoh: Ibu Rina, S.Pd."
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-indigo-600"
                    />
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
                            className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 hover:underline"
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
                              <span className="text-xs font-bold text-slate-600 block">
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
                                  <span className="text-xs font-bold text-indigo-700 shrink-0">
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
                          <div className="space-y-1.5">
                            <MathNotationToolbar
                              label="Notasi Matematika Bacaan"
                              previewText={stimBody}
                              onInsert={(snip) =>
                                insertAtCursor(stimBodyRef.current, stimBody, snip, setStimBody)
                              }
                            />
                            <textarea
                              ref={stimBodyRef}
                              rows={3}
                              value={stimBody}
                              onChange={(e) => setStimBody(e.target.value)}
                              placeholder="Tuliskan bacaan kontekstual minimal 1 paragraf bermakna (bisa sisipkan notasi matematika)..."
                              className="w-full border border-slate-300 rounded-lg px-3 py-1.5 bg-white"
                            />
                          </div>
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
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="text"
                                value={stimImageUrl}
                                onChange={(e) => setStimImageUrl(e.target.value)}
                                placeholder="URL gambar https://... atau upload file"
                                className="flex-1 min-w-[180px] border border-slate-300 rounded-lg px-3 py-1.5 bg-white text-xs"
                              />
                              <label className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-300 font-bold cursor-pointer hover:bg-slate-100">
                                <Upload className="w-3.5 h-3.5 text-indigo-600" />
                                <span>Upload</span>
                                <input type="file" accept="image/*" onChange={handleUploadStimImage} className="hidden" />
                              </label>
                            </div>
                            <p className="text-xs text-slate-500">
                              File maks. 3 MB • otomatis dikompres ≤ 65 KB (maks. 640×480 px) agar tidak memenuhi penyimpanan.
                              {stimImageUrl.startsWith('data:image/') && (
                                <span className="ml-1.5 font-bold text-emerald-700">
                                  (Terkompres: {estimateDataUrlKb(stimImageUrl)} KB)
                                </span>
                              )}
                            </p>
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
                  <div className="space-y-1.5">
                    <label className="block font-bold text-slate-700">Pokok Pertanyaan *</label>
                    <MathNotationToolbar
                      label="Notasi Matematika Pertanyaan"
                      previewText={questionText}
                      onInsert={(snip) =>
                        insertAtCursor(questionTextRef.current, questionText, snip, setQuestionText)
                      }
                    />
                    <textarea
                      ref={questionTextRef}
                      rows={2}
                      required
                      value={questionText}
                      onChange={(e) => setQuestionText(e.target.value)}
                      placeholder="Tuliskan pertanyaan yang jelas dan kontekstual (dapat menyisipkan notasi matematika)..."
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
                          className="text-xs font-bold text-indigo-600 hover:underline"
                        >
                          + Tambah Opsi
                        </button>
                      )}
                    </div>
                    <MathNotationToolbar
                      label={`Notasi Matematika Opsi ${activeOptionIdx + 1}`}
                      previewText={options[activeOptionIdx] || ''}
                      onInsert={(snip) => {
                        const targetIdx = Math.min(activeOptionIdx, Math.max(options.length - 1, 0));
                        insertAtCursor(
                          optionInputRefs.current[targetIdx] || null,
                          options[targetIdx] || '',
                          snip,
                          (nextVal) => {
                            const next = [...options];
                            next[targetIdx] = nextVal;
                            setOptions(next);
                          }
                        );
                      }}
                    />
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
                          ref={(el) => {
                            optionInputRefs.current[idx] = el;
                          }}
                          type="text"
                          value={opt}
                          onFocus={() => setActiveOptionIdx(idx)}
                          onChange={(e) => {
                            const next = [...options];
                            next[idx] = e.target.value;
                            setOptions(next);
                          }}
                          placeholder={`Opsi / Pernyataan ${idx + 1} (bisa sisipkan notasi matematika)`}
                          className={`flex-1 border rounded-xl px-3 py-1.5 ${
                            activeOptionIdx === idx ? 'border-indigo-400 ring-1 ring-indigo-200' : 'border-slate-300'
                          }`}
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
                        {submittingDraft ? 'Menyimpan & Mengkurasi Soal...' : 'Simpan dan Kurasi Soal'}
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
                    <p className="text-xs text-slate-500">
                      5 dimensi penilaian × skor 1–4. Status LAYAK membuka akses masuk Bank Soal Latihan Sekolah.
                    </p>
                  </div>

                  {!lastEvaluation ? (
                    <div className="p-6 rounded-2xl bg-slate-50 border border-dashed border-slate-300 text-center space-y-2">
                      <Sparkles className="w-7 h-7 text-indigo-500 mx-auto" />
                      <p className="font-bold text-slate-800">Belum Ada Draf Dianalisis</p>
                      <p className="text-xs text-slate-500">
                        Lengkapi formulir soal di sebelah kiri lalu klik <strong>Simpan dan Kurasi Soal</strong> untuk melihat skor rubrik 20 poin dan umpan balik perbaikan.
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
                        <p className="text-xs">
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
                                className={`px-2 py-0.5 rounded-md font-mono text-xs ${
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
                            <p className="text-xs text-slate-600">{dim.feedback}</p>
                          </div>
                        ))}
                      </div>

                      {lastEvaluation.revisionSuggestions.length > 0 && (
                        <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1">
                          <span className="font-extrabold text-amber-900 block">Rekomendasi Revisi Spesifik:</span>
                          <ul className="list-disc list-inside space-y-1 text-xs text-amber-950">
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
            {activeTab === 'drafts' && (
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
                              className={`px-2 py-0.5 rounded-full font-extrabold text-xs ${
                                d.curation_status === 'LAYAK'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : d.curation_status === 'PERLU REVISI'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {d.curation_status} ({d.rubric_total_score}/20)
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 font-bold text-xs">
                              {d.mapel} • {d.jenjang}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-700 font-bold text-xs uppercase">
                              Saran: {d.suggested_level || d.target_level}
                            </span>
                            {d.linked_group_id && (
                              <span className="px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800 font-bold text-xs inline-flex items-center gap-1">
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
                        <p className="font-bold text-slate-900">
                          <MathText text={d.question_text} />
                        </p>
                        <p className="text-xs text-slate-500">
                          Penyusun: {d.author_name} • Indikator: {d.competency_indicator}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}


            {activeTab === 'import' && (
              <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-2xs">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                  <FileUp className="w-5 h-5 text-indigo-600" />
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900">Import Soal DOCX</h3>
                    <p className="text-xs text-slate-500">Akses bersama melalui NPSN + PIN sekolah. Hasil impor masuk ke antrean Kepala Sekolah.</p>
                  </div>
                </div>
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-2 text-xs text-slate-700">
                  <p className="font-extrabold text-slate-900">Format dokumen yang didukung</p>
                  <p>Setiap butir diawali <strong>SOAL 1</strong>, lalu gunakan label MAPEL, ELEMEN, BENTUK, STIMULUS, PERTANYAAN, opsi A–E, KUNCI, dan PEMBAHASAN. Label harus ditulis sebagai teks biasa.</p>
                  <p>Mapel saat ini: Bahasa Indonesia atau Matematika (SD/SMP). Bentuk: PG Tunggal, PG Kompleks, atau PG Kategori. Kunci PG tunggal: A. Kunci PG kompleks: A,C. Kunci kategori: A:Benar; B:Salah; dan seterusnya.</p>
                  <p className="text-amber-800 font-semibold">Gunakan penanda soal dan label dengan konsisten. Dokumen yang tidak lengkap akan ditolak, bukan dilengkapi otomatis oleh AI.</p>
                  <details className="rounded-lg border border-indigo-200 bg-white p-3">
                    <summary className="cursor-pointer font-bold text-indigo-800">Lihat contoh format satu soal</summary>
                    <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-[11px] leading-5 text-slate-700">{"SOAL 1\nMAPEL: Bahasa Indonesia\nELEMEN: Teks Informasi\nBENTUK: PG Tunggal\nSTIMULUS:\nTuliskan bacaan atau stimulus di sini. Sisipkan gambar pada bagian ini jika diperlukan.\nPERTANYAAN:\nApa gagasan utama bacaan tersebut?\nA. Pilihan jawaban pertama\nB. Pilihan jawaban kedua\nC. Pilihan jawaban ketiga\nD. Pilihan jawaban keempat\nKUNCI: B\nINDIKATOR: Menentukan gagasan utama teks informasi.\nPEMBAHASAN:\nTuliskan alasan mengapa pilihan B merupakan jawaban yang tepat."}</pre>
                  </details>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
                  <div className="flex-1">
                    <label className="block text-xs font-bold text-slate-700 mb-1">Dokumen DOCX (maksimal 8 MB)</label>
                    <input type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      onChange={(e) => { setImportFile(e.target.files?.[0] || null); setImportQuestions([]); setImportImages([]); }}
                      className="block w-full text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-100 file:px-3 file:py-2 file:font-bold file:text-indigo-800" />
                    {importFile && <p className="mt-1 text-xs text-slate-500">{importFile.name} • {(importFile.size / 1024 / 1024).toFixed(2)} MB</p>}
                  </div>
                  <button type="button" onClick={handlePreviewDocxImport} disabled={!importFile || importLoading || importSubmitting}
                    className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-extrabold disabled:opacity-50">
                    {importLoading ? "Mengekstrak..." : "Ekstrak & Pratinjau"}
                  </button>
                </div>
                {importQuestions.length > 0 && (
                  <div className="space-y-3 border-t border-slate-200 pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="font-extrabold text-sm text-slate-900">Pratinjau hasil ekstraksi ({importQuestions.length} soal)</h4>
                        <p className="text-xs text-slate-500">{importImages.length} gambar ditemukan. Gambar baru disimpan ke GitHub setelah tombol kirim ditekan.</p>
                      </div>
                      <button type="button" onClick={() => { setImportQuestions([]); setImportImages([]); }}
                        className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-600">Hapus pratinjau</button>
                    </div>
                    <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1">
                      {importQuestions.map((q, index) => (
                        <article key={q.sourceNumber || index} className="rounded-xl border border-slate-200 p-4 space-y-2">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-indigo-700">
                            <span>SOAL {q.sourceNumber}</span><span>•</span><span>{q.mapel}</span><span>•</span><span>{q.questionType}</span>
                          </div>
                          {q.stimulusData?.body && <div className="rounded-lg bg-slate-50 p-3 text-xs whitespace-pre-wrap"><strong>Stimulus:</strong>{"\n"}{q.stimulusData.body}</div>}
                          {Array.isArray(q.imageIndexes) && q.imageIndexes.map((imageIndex: number) => {
                            const img = importImages[imageIndex];
                            return img ? <img key={imageIndex} src={"data:" + img.contentType + ";base64," + img.base64} alt={"Gambar stimulus " + (imageIndex + 1)} className="max-h-48 max-w-full rounded-lg border border-slate-200 object-contain" /> : null;
                          })}
                          <p className="text-sm font-bold text-slate-900 whitespace-pre-wrap">{q.questionText}</p>
                          <ol className="list-[upper-alpha] pl-5 space-y-1 text-xs text-slate-700">
                            {q.options.map((option: string, optionIndex: number) => <li key={optionIndex}>{option}</li>)}
                          </ol>
                          <p className="text-xs font-bold text-emerald-700">Kunci: {q.questionType === "pg_tunggal" ? String.fromCharCode(65 + Number(q.correctAnswer)) : q.questionType === "pgk_mcma" ? q.correctAnswer.map((n: number) => String.fromCharCode(65 + n)).join(", ") : q.correctAnswer.map((v: boolean, n: number) => String.fromCharCode(65 + n) + ":" + (v ? "Benar" : "Salah")).join("; ")}</p>
                          {q.explanationText && <p className="text-xs text-slate-600 whitespace-pre-wrap"><strong>Pembahasan:</strong> {q.explanationText}</p>}
                        </article>
                      ))}
                    </div>
                    <div className="rounded-xl bg-slate-50 p-4 space-y-2">
                      <label className="block text-xs font-bold text-slate-700">Nama Pendidik / Penyusun Soal</label>
                      <input type="text" value={authorNameInput} onChange={(e) => setAuthorNameInput(e.target.value)}
                        placeholder="Nama guru/penyusun" className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm" />
                      <button type="button" onClick={handleSubmitDocxImport} disabled={importSubmitting || importLoading}
                        className="w-full rounded-xl bg-emerald-600 px-4 py-3 text-xs font-extrabold text-white disabled:opacity-50">
                        {importSubmitting ? "Mengirim ke Kepala Sekolah..." : "Kirim " + importQuestions.length + " Soal ke Kepala Sekolah"}
                      </button>
                      <p className="text-[11px] text-slate-500">Setelah dikirim, soal berstatus menunggu verifikasi KS. Belum otomatis masuk bank bersama.</p>
                    </div>
                  </div>
                )}
              </section>
            )}

            {activeTab === 'ai_drafts' && (
              <section className="bg-white rounded-2xl border border-indigo-200 p-5 space-y-4 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="font-extrabold text-sm text-slate-900">Ruang Review Draf AI V1.1 ({aiDrafts.length})</h3>
                    <p className="text-xs text-slate-600 mt-1">
                      Ruang terpisah dari bank latihan V1. Setiap soal wajib diperiksa manusia. Persetujuan tidak memindahkan soal ke bank latihan atau bank ujian.
                    </p>
                  </div>
                  <button type="button" onClick={() => loadAiDrafts(sessionToken)} disabled={aiDraftLoading}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold hover:bg-slate-50 disabled:opacity-50">
                    {aiDraftLoading ? 'Memuat...' : 'Muat ulang'}
                  </button>
                </div>
                {aiDraftLoading ? (
                  <p className="text-xs text-slate-500 py-8 text-center">Memuat draf AI V1.1...</p>
                ) : aiDrafts.length === 0 ? (
                  <div className="rounded-xl bg-slate-50 p-5 text-center">
                    <p className="text-sm font-bold text-slate-700">Belum ada draf AI V1.1</p>
                    <p className="text-xs text-slate-500 mt-1">Draf yang dihasilkan melalui alur V1.1 akan muncul di sini setelah tersimpan.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {aiDrafts.map((draft) => {
                      const payload = draft.question_payload || {};
                      const events = aiDraftEvents.filter((event) => event.draft_id === draft.id);
                      const answerLabel = payload.questionType === 'pg_tunggal'
                        ? `${String.fromCharCode(65 + Number(payload.correctAnswer || 0))}. ${payload.options?.[Number(payload.correctAnswer || 0)] || ''}`
                        : payload.questionType === 'pgk_mcma'
                        ? (Array.isArray(payload.correctAnswer) ? payload.correctAnswer : []).map((index: number) => `${String.fromCharCode(65 + index)}. ${payload.options?.[index] || ''}`).join('; ')
                        : (Array.isArray(payload.correctAnswer) ? payload.correctAnswer : []).map((isCorrect: boolean, index: number) => `${String.fromCharCode(65 + index)}: ${isCorrect ? 'Benar' : 'Salah'}`).join('; ');
                      const statusLabels: Record<string, string> = {
                        generated_unreviewed: 'Belum ditinjau',
                        in_review: 'Sedang ditinjau',
                        revision_requested: 'Perlu revisi',
                        approved: 'Disetujui kurator',
                        rejected: 'Ditolak',
                      };
                      const terminal = ['approved', 'rejected'].includes(draft.status);
                      return (
                        <article key={draft.id} className="rounded-2xl border border-slate-200 p-4 space-y-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <p className="text-xs uppercase tracking-wide font-bold text-slate-500">{draft.jenjang} • {draft.mapel} • {draft.target_mastery_level}</p>
                              <p className="text-sm font-extrabold text-slate-900 mt-1">{payload.questionText || 'Pertanyaan belum tersedia'}</p>
                            </div>
                            <span className="rounded-full px-2.5 py-1 text-xs font-extrabold bg-indigo-50 text-indigo-800">{statusLabels[draft.status] || draft.status}</span>
                          </div>
                          {payload.stimulusData && (
                            <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                              {payload.stimulusData.title && <p className="font-bold mb-1">{payload.stimulusData.title}</p>}
                              <p>{payload.stimulusData.body || payload.stimulusData.text || payload.stimulusData.url || ''}</p>
                            </div>
                          )}
                          {payload.stimulusData?.headers && payload.stimulusData?.rows && (
                            <div className="overflow-x-auto rounded-xl border border-slate-200">
                              <table className="w-full text-xs">
                                <thead><tr>{payload.stimulusData.headers.map((header: string, index: number) => <th key={index} className="p-2 bg-slate-50 text-left">{header}</th>)}</tr></thead>
                                <tbody>{payload.stimulusData.rows.map((row: string[], rowIndex: number) => <tr key={rowIndex}>{row.map((cell: string, cellIndex: number) => <td key={cellIndex} className="p-2 border-t border-slate-100">{cell}</td>)}</tr>)}</tbody>
                              </table>
                            </div>
                          )}
                          {Array.isArray(payload.stimulusData?.bars) && (
                            <ul className="text-xs text-slate-700 list-disc pl-5">{payload.stimulusData.bars.map((bar: any, index: number) => <li key={index}>{bar.label}: {bar.value} {payload.stimulusData.unit || ''}</li>)}</ul>
                          )}
                          {Array.isArray(payload.options) && payload.options.length > 0 && (
                            <ol className="list-[upper-alpha] pl-5 space-y-1 text-xs text-slate-700">
                              {payload.options.map((option: string, index: number) => <li key={index}>{option}</li>)}
                            </ol>
                          )}
                          <div className="rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-xs text-emerald-900 space-y-1">
                            <p><strong>Kunci jawaban:</strong> {answerLabel || 'Belum terdefinisi'}</p>
                            {payload.hintText && <p><strong>Petunjuk:</strong> {payload.hintText}</p>}
                            {payload.explanationText && <p><strong>Pembahasan:</strong> {payload.explanationText}</p>}
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-500">
                            <p>ID: <span className="font-mono">{draft.id}</span></p>
                            <p>Dibuat: {new Date(draft.created_at).toLocaleString('id-ID')}</p>
                            <p>Framework: <span className="font-mono">{draft.framework_version_id}</span></p>
                            <p>Kompetensi: <span className="font-mono">{draft.competency_node_id}</span></p>
                          </div>
                          {events.length > 0 && (
                            <details className="text-xs">
                              <summary className="cursor-pointer font-bold text-slate-700">Riwayat audit ({events.length})</summary>
                              <ol className="mt-2 space-y-1 border-l-2 border-slate-200 pl-3">
                                {events.map((event) => (
                                  <li key={event.id}>
                                    <span className="font-semibold">{event.event_type === 'generated' ? 'Draf dibuat' : `${event.previous_status || '—'} → ${event.new_status}`}</span>
                                    <span className="text-slate-500"> · {new Date(event.created_at).toLocaleString('id-ID')}</span>
                                    {event.note && <p className="text-slate-600">{event.note}</p>}
                                  </li>
                                ))}
                              </ol>
                            </details>
                          )}
                          {draft.review_note && <p className="text-xs text-slate-600"><strong>Catatan review terakhir:</strong> {draft.review_note}</p>}
                          {!terminal && (
                            <div className="border-t border-slate-100 pt-3 space-y-2">
                              <label className="block text-xs font-bold text-slate-700">Catatan kurator (minimal 8 karakter)</label>
                              <textarea value={aiReviewNotes[draft.id] || ''} onChange={(e) => setAiReviewNotes((prev) => ({ ...prev, [draft.id]: e.target.value }))}
                                rows={2} maxLength={2000} placeholder="Tuliskan alasan penilaian, koreksi, atau dasar persetujuan..."
                                className="w-full border border-slate-300 rounded-xl p-3 text-xs" />
                              <div className="flex flex-wrap gap-2">
                                {draft.status === 'generated_unreviewed' && (
                                  <button type="button" disabled={aiReviewingId === draft.id} onClick={() => handleReviewAiDraft(draft.id, 'in_review')}
                                    className="px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold disabled:opacity-50">Mulai review</button>
                                )}
                                {(draft.status === 'generated_unreviewed' || draft.status === 'in_review') && (
                                  <button type="button" disabled={aiReviewingId === draft.id} onClick={() => handleReviewAiDraft(draft.id, 'revision_requested')}
                                    className="px-3 py-2 rounded-lg bg-amber-100 text-amber-900 text-xs font-bold disabled:opacity-50">Minta revisi</button>
                                )}
                                {(draft.status === 'in_review' || draft.status === 'revision_requested') && (
                                  <button type="button" disabled={aiReviewingId === draft.id} onClick={() => handleReviewAiDraft(draft.id, draft.status === 'revision_requested' ? 'in_review' : 'approved')}
                                    className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold disabled:opacity-50">
                                    {draft.status === 'revision_requested' ? 'Lanjutkan review' : 'Setujui draf'}
                                  </button>
                                )}
                                {draft.status !== 'rejected' && (
                                  <button type="button" disabled={aiReviewingId === draft.id} onClick={() => handleReviewAiDraft(draft.id, 'rejected')}
                                    className="px-3 py-2 rounded-lg border border-rose-300 text-rose-700 text-xs font-bold disabled:opacity-50">Tolak draf</button>
                                )}
                              </div>
                            </div>
                          )}
                          {terminal && <p className="text-xs text-slate-500 border-t border-slate-100 pt-2">Status akhir. Draf tetap tersimpan sebagai arsip review dan tidak dipromosikan otomatis ke bank soal.</p>}
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* TAB 3: PENGATURAN JADWAL LATIHAN SEKOLAH (MUNCUL DI PORTAL MURID PANDU TKA) */}
            {activeTab === 'schedules' && (
              <div className="space-y-5">
                <form
                  onSubmit={handleCreatePracticeSchedule}
                  className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-xs shadow-2xs"
                >
                  <div className="pb-2 border-b border-slate-100">
                    <h3 className="font-extrabold text-sm text-slate-900">
                      Buat Jadwal Latihan Sekolah untuk Halaman Murid PANDU TKA (10–30 Soal)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Jadwal aktif otomatis tampil pada menu <strong>Latihan Mandiri</strong> murid di PANDU TKA NPSN {schoolInfo.npsn} tanpa token, tanpa mengisi ulang data murid, dan tidak mengubah siklus atau level resmi siswa.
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
                        onChange={(e) => { setSchedMapel(e.target.value); setSchedSelectedElements([]); setSchedSelectedSubElements([]); }}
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
                      <label className="block font-bold text-slate-700 mb-1">Sumber Soal</label>
                      <select
                        value={schedSource}
                        onChange={(e) => setSchedSource(e.target.value as any)}
                        className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                      >
                        <option value="bank_kurasi">Bank Soal Bersama</option>
                        <option value="curator_school">Soal Latihan Mandiri Sekolah</option>
                        <option value="mixed">Gabungan Keduanya</option>
                      </select>
                    </div>
                    <div className="md:col-span-2 rounded-xl border border-slate-200 p-3 space-y-3">
                      <div>
                        <p className="font-bold text-slate-700">Pilih Elemen</p>
                        <p className="text-xs text-slate-500">Centang elemen yang ingin diujikan. Tanpa pilihan khusus, semua elemen digunakan.</p>
                      </div>
                      {availableScheduleElements.length ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {availableScheduleElements.map((element) => {
                            const selected = schedSelectedElements.length === 0 || schedSelectedElements.includes(element);
                            return <label key={element} className="flex items-start gap-2 text-xs p-2 rounded-lg bg-slate-50">
                              <input type="checkbox" checked={selected} onChange={(e) => {
                                const current = schedSelectedElements.length ? schedSelectedElements : availableScheduleElements;
                                const next = e.target.checked ? [...current, element] : current.filter((x) => x !== element);
                                const normalized = Array.from(new Set(next));
                                setSchedSelectedElements(normalized.length === availableScheduleElements.length ? [] : normalized);
                                if (!e.target.checked) setSchedSelectedSubElements((prev) => prev.filter((sub) =>
                                  scheduleCompetencyDrafts.some((d: any) =>
                                    String(d.sub_elemen || '').trim() === sub &&
                                    normalized.includes(String(d.elemen || '').trim())
                                  )
                                ));
                              }} />
                              <span>{element}</span>
                            </label>;
                          })}
                        </div>
                      ) : <p className="text-xs text-amber-700">Belum ada elemen pada bank soal sekolah untuk mata pelajaran ini.</p>}
                      <div className="border-t border-slate-100 pt-3 space-y-2">
                        <p className="font-bold text-slate-700">Pilih Sub Elemen</p>
                        {availableScheduleSubElements.length ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {availableScheduleSubElements.map((subElement) => {
                              const selected = schedSelectedSubElements.length === 0 || schedSelectedSubElements.includes(subElement);
                              return <label key={subElement} className="flex items-start gap-2 text-xs p-2 rounded-lg bg-slate-50">
                                <input type="checkbox" checked={selected} onChange={(e) => {
                                  const current = schedSelectedSubElements.length ? schedSelectedSubElements : availableScheduleSubElements;
                                  const next = e.target.checked ? [...current, subElement] : current.filter((x) => x !== subElement);
                                  const normalized = Array.from(new Set(next));
                                  setSchedSelectedSubElements(normalized.length === availableScheduleSubElements.length ? [] : normalized);
                                }} />
                                <span>{subElement}</span>
                              </label>;
                            })}
                          </div>
                        ) : <p className="text-xs text-slate-500">Subelemen belum tersedia untuk elemen terpilih.</p>}
                      </div>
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
                              <p className="text-xs text-slate-600">
                                {sch.mapel} ({sch.jenjang}) • <strong>{sch.question_count} Soal</strong> • Tanpa Token
                              </p>
                              <p className="text-xs text-slate-500">
                                Periode {sch.start_date} s.d. {sch.end_date} • {sch.attempt_count || 0} Pengerjaan
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleTogglePracticeSchedule(sch)}
                              className={`px-2.5 py-1 rounded-full font-bold text-xs ${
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
                        onClick={() => loadWorkspace(sessionToken)}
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
                              <p className="text-xs text-slate-500">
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
