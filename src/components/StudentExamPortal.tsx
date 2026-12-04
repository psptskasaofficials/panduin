import React, { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  BookOpen,
  Award,
  Send,
  Clock,
  LayoutGrid,
  HelpCircle,
  X,
  Sparkles
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  buildCognitiveAnalysis,
  type CognitiveAnalysisResult,
  computeMasteryLevel,
  evaluateQuestionAnswer,
} from '../lib/cognitiveAnalysis';
import {
  buildOfficialExamPackage,
  extractKategoriLabels,
  parseOptionContent,
  type NormalizedQuestion,
} from '../lib/questionPackage';
import { MathText } from './MathText';
import { StudentRankBadge } from './StudentRankBadge';
import { maskLevelTermsForStudent } from '../lib/studentRank';
import { loadExamSession, removeExamSession, saveExamSession } from '../lib/exam-storage';

interface StudentExamPortalProps {
  student: any;
  mapel: 'Bahasa Indonesia' | 'Matematika' | 'Bahasa Inggris';
  tokenCode: string;
  sessionToken: string;
  schoolJenjang?: string;
  onComplete: () => void;
  onCancel: () => void;
}

type FontScale = 'sm' | 'md' | 'lg';

const FONT_CONFIG: Record<
  FontScale,
  {
    stimulusBody: string;
    stimulusTitle: string;
    questionText: string;
    optionText: string;
    tableText: string;
  }
> = {
  sm: {
    stimulusBody: 'text-xs sm:text-[13px] leading-relaxed',
    stimulusTitle: 'text-sm font-extrabold',
    questionText: 'text-xs sm:text-sm font-bold leading-relaxed',
    optionText: 'text-xs leading-normal',
    tableText: 'text-[11px]',
  },
  md: {
    stimulusBody: 'text-sm sm:text-[15px] leading-relaxed',
    stimulusTitle: 'text-base font-extrabold',
    questionText: 'text-sm sm:text-base font-bold leading-relaxed',
    optionText: 'text-xs sm:text-sm leading-relaxed',
    tableText: 'text-xs',
  },
  lg: {
    stimulusBody: 'text-base sm:text-lg leading-relaxed',
    stimulusTitle: 'text-lg font-extrabold',
    questionText: 'text-base sm:text-lg font-bold leading-relaxed',
    optionText: 'text-sm sm:text-base leading-relaxed',
    tableText: 'text-sm',
  },
};

const ExamStimulusViewer: React.FC<{
  type: string;
  content: any;
  fontScale: FontScale;
}> = ({ type, content, fontScale }) => {
  const f = FONT_CONFIG[fontScale];
  if (!content || !type || type === 'none') return null;

  if (type === 'text' || type === 'teks') {
    const title = typeof content === 'object' ? content.title : null;
    const body = typeof content === 'string' ? content : content.body || content.text || '';
    const imgUrl = typeof content === 'object' ? content.image_url || content.gambar_url || content.url : '';
    const extraImages: string[] = Array.isArray(content?.extra_images) ? content.extra_images : [];
    const allImgs = [imgUrl, ...extraImages].filter(Boolean);
    if (!title && !body && allImgs.length === 0) return null;

    return (
      <div className="space-y-2.5 text-slate-800">
        {title && <h4 className={`${f.stimulusTitle} text-slate-900`}>{title}</h4>}
        {allImgs.map((src, i) => (
          <img
            key={i}
            src={src}
            alt={title ? `${title} (${i + 1})` : `Ilustrasi Bacaan ${i + 1}`}
            className="max-h-80 rounded-xl mx-auto border border-slate-200 bg-white p-1 object-contain"
          />
        ))}
        {body && (
          <p className={`${f.stimulusBody} whitespace-pre-line text-slate-800`}>
            <MathText text={body} />
          </p>
        )}
      </div>
    );
  }

  if (type === 'table' || type === 'tabel_json') {
    const headers: string[] = content.headers || [];
    const rows: string[][] = content.rows || [];
    return (
      <div className="space-y-2.5 overflow-x-auto">
        {content.title && <h4 className={`${f.stimulusTitle} text-slate-900`}>{content.title}</h4>}
        <table
          className={`w-full border-collapse border border-slate-300 bg-white text-left ${f.tableText}`}
        >
          <thead>
            <tr className="bg-slate-100">
              {headers.map((h, i) => (
                <th key={i} className="p-2.5 border border-slate-300 font-bold text-slate-800">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, ri) => (
              <tr key={ri}>
                {r.map((cell, ci) => (
                  <td key={ci} className="p-2.5 border border-slate-300 text-slate-700">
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
    const bars: { label: string; value: number }[] = content.bars || [];
    const maxVal = Math.max(...bars.map((b) => Number(b.value) || 0), 1);
    return (
      <div className="space-y-3">
        {content.title && <h4 className={`${f.stimulusTitle} text-slate-900`}>{content.title}</h4>}
        <div className={`space-y-2.5 bg-white p-3.5 rounded-xl border border-slate-200 ${f.tableText}`}>
          {bars.map((b, i) => {
            const pct = Math.round(((Number(b.value) || 0) / maxVal) * 100);
            return (
              <div key={i} className="space-y-1">
                <div className="flex justify-between font-bold text-slate-700">
                  <span>{b.label}</span>
                  <span>
                    {b.value} {content.unit || ''}
                  </span>
                </div>
                <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-[#1868DB] rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (type === 'gambar_url' && (content.url || content.gambar_url || content.image_url)) {
    const src = content.url || content.gambar_url || content.image_url;
    const extraImages: string[] = Array.isArray(content?.extra_images) ? content.extra_images : [];
    const allImgs = [src, ...extraImages].filter(Boolean);
    return (
      <div className="space-y-2.5">
        {content.title && <p className={`${f.stimulusTitle} text-slate-800`}>{content.title}</p>}
        {allImgs.map((u, i) => (
          <img
            key={i}
            src={u}
            alt={content.title ? `${content.title} (${i + 1})` : `Ilustrasi Soal ${i + 1}`}
            className="max-h-80 rounded-xl mx-auto border border-slate-200 bg-white p-1 object-contain"
          />
        ))}
        {content.caption && <p className="text-xs text-slate-500 text-center">{content.caption}</p>}
      </div>
    );
  }

  return null;
};

export const StudentExamPortal: React.FC<StudentExamPortalProps> = ({
  student,
  mapel,
  tokenCode,
  sessionToken,
  schoolJenjang,
  onComplete,
  onCancel,
}) => {
  const [questions, setQuestions] = useState<NormalizedQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const [answersMap, setAnswersMap] = useState<Record<string, any>>({});
  const [raguMap, setRaguMap] = useState<Record<string, boolean>>({});
  const [sessionRestored, setSessionRestored] = useState(false);
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [exitConfirmed, setExitConfirmed] = useState(false);
  const [submissionConfirmed, setSubmissionConfirmed] = useState(false);
  const [focusMode, setFocusMode] = useState(false);

  const [fontScale, setFontScale] = useState<FontScale>('md');
  const [showNavDrawer, setShowNavDrawer] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(60 * 60);

  const [resultSummary, setResultSummary] = useState<{
    analysis: CognitiveAnalysisResult;
  } | null>(null);

  useEffect(() => {
    const loadExamQuestions = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const { data, error } = await supabase.rpc('student_get_official_exam_questions', {
          p_nisn: student.nisn,
          p_mapel: mapel,
          p_token_code: tokenCode,
        });

        if (error) throw error;
        if (!data?.success) {
          setErrorMsg(data?.message || 'Gagal memuat 30 paket soal resmi.');
          return;
        }

        const rawList = Array.isArray(data.questions) ? data.questions : [];
        const packaged = buildOfficialExamPackage(rawList, {
          nisn: student.nisn,
          mapel,
          tokenCode,
          targetCount: 30,
          jenjang: schoolJenjang || student?.jenjang,
        });
        setQuestions(packaged);
        const questionIds = packaged.map((question) => question.id);
        const savedSession = loadExamSession({
          nisn: student.nisn,
          tokenCode,
          mapel,
          questionIds,
        });
        if (savedSession) {
          setAnswersMap(savedSession.answers);
          setRaguMap(savedSession.raguMap);
          setCurrentIndex(savedSession.currentIndex);
        } else {
          setCurrentIndex(0);
        }
        setSessionRestored(true);
      } catch (err: any) {
        setErrorMsg(err.message || 'Terjadi kesalahan saat mengambil soal.');
      } finally {
        setLoading(false);
      }
    };

    loadExamQuestions();
  }, [student?.nisn, mapel, tokenCode, schoolJenjang, student?.jenjang]);

  useEffect(() => {
    if (loading || questions.length === 0 || resultSummary) return;
    const protectExit = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', protectExit);
    return () => window.removeEventListener('beforeunload', protectExit);
  }, [loading, questions.length, resultSummary]);

  useEffect(() => {
    const syncFocusMode = () => setFocusMode(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', syncFocusMode);
    return () => document.removeEventListener('fullscreenchange', syncFocusMode);
  }, []);

  useEffect(() => {
    if (submissionConfirmed) setSubmissionConfirmed(false);
  }, [answersMap]);

  const toggleFocusMode = async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      setErrorMsg('Mode layar penuh tidak tersedia pada browser atau perangkat ini.');
    }
  };

  useEffect(() => {
    if (loading || !sessionRestored || questions.length === 0 || resultSummary) return;

    const session = {
      nisn: student.nisn,
      tokenCode,
      mapel,
      questionIds: questions.map((question) => question.id),
      answers: answersMap,
      raguMap,
      currentIndex,
      updatedAt: new Date().toISOString(),
    };

    const timeoutId = window.setTimeout(() => saveExamSession(session), 400);
    const saveOnPageHide = () => saveExamSession(session);
    window.addEventListener('pagehide', saveOnPageHide);

    return () => {
      window.clearTimeout(timeoutId);
      window.removeEventListener('pagehide', saveOnPageHide);
    };
  }, [
    loading,
    sessionRestored,
    questions,
    answersMap,
    raguMap,
    currentIndex,
    student.nisn,
    tokenCode,
    mapel,
    resultSummary,
  ]);

  // Heartbeat hanya mencatat kehadiran, tidak mengirim jawaban atau isi ujian.
  useEffect(() => {
    if (loading || resultSummary || questions.length === 0) return;

    const sendHeartbeat = () => {
      void supabase.rpc('student_exam_heartbeat', {
        p_session_token: sessionToken,
        p_is_visible: document.visibilityState === 'visible',
      });
    };

    sendHeartbeat();
    const heartbeatTimer = window.setInterval(sendHeartbeat, 30000);
    const onVisibilityChange = () => sendHeartbeat();
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.clearInterval(heartbeatTimer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [loading, resultSummary, questions.length, student.nisn, tokenCode, mapel, sessionToken]);

  useEffect(() => {
    if (loading || resultSummary || questions.length === 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [loading, resultSummary, questions.length]);

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleSubmitExam = async () => {
    if (questions.length === 0 || submitting || resultSummary) return;

    const raguCount = questions.filter((q) => raguMap[q.id]).length;
    if (raguCount > 0) {
      const proceedRagu = window.confirm(
        `Masih ada ${raguCount} soal yang ditandai RAGU-RAGU (berwarna kuning). Tetap kumpulkan dan kunci hasil tes?`
      );
      if (!proceedRagu) return;
    }

    const unanswered = questions.filter((q) => answersMap[q.id] === undefined).length;
    if (
      unanswered > 0 &&
      !window.confirm(
        `Masih ada ${unanswered} soal yang belum dijawab. Tetap kumpulkan dan kunci hasil ujian resmi?`
      )
    ) {
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const auditList = questions.map((q, i) => {
        const userAns = answersMap[q.id];
        const isCorrect = evaluateQuestionAnswer(q, userAns);
        return {
          no: i + 1,
          question_id: q.db_question_id || q.id,
          elemen: q.elemen || 'Umum',
          sub_elemen: q.sub_elemen || '',
          level_code: q.level_code,
          question_type: q.question_type,
          competency: q.competency_indicator,
          user_answer: userAns ?? null,
          is_correct: isCorrect,
        };
      });

      const correctCount = auditList.filter((a) => a.is_correct).length;
      const scorePct = Math.round((correctCount / questions.length) * 100);
      const finalLevel = computeMasteryLevel(auditList);

      const { data, error } = await supabase.rpc('student_complete_official_exam', {
        p_nisn: student.nisn,
        p_mapel: mapel,
        p_token_code: tokenCode,
        p_final_level: finalLevel,
        p_score_pct: scorePct,
        p_answers_audit: auditList,
      });

      if (error) throw error;
      if (!data?.success) {
        setErrorMsg(data?.message || 'Gagal menyimpan hasil ujian.');
        return;
      }

      const analysis = buildCognitiveAnalysis({
        mapel,
        auditList,
        finalLevel,
        scorePct,
        serverAnalysis: data?.cognitive_analysis,
      });

      removeExamSession({ nisn: student.nisn, tokenCode, mapel });
      setResultSummary({ analysis });
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal menyelesaikan ujian resmi.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-xs text-slate-500">
        Menyiapkan 30 butir soal diagnosis resmi {mapel} yang setara untuk Anda...
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="bg-white rounded-2xl p-6 border border-rose-200 space-y-4">
        <div className="flex items-center gap-2 text-rose-700 font-bold text-sm">
          <ShieldAlert className="w-5 h-5" />
          <span>{errorMsg}</span>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs"
        >
          Kembali
        </button>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-6 border border-slate-200 text-center space-y-3">
        <p className="text-xs font-bold text-slate-700">
          Belum ada soal ujian resmi yang aktif untuk mata uji {mapel}.
        </p>
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs"
        >
          Kembali
        </button>
      </div>
    );
  }

  if (resultSummary) {
    const { analysis } = resultSummary;
    return (
      <div className="bg-white rounded-2xl p-6 border border-emerald-200 shadow-2xs max-w-xl mx-auto text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
          <Award className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <span className="inline-block px-3 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-extrabold text-[11px]">
            Tes Resmi Selesai • Token Terkunci (1x Pakai Periode Ini)
          </span>
          <h3 className="font-extrabold text-lg text-slate-900">
            Pemetaan {mapel} Berhasil Disimpan
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-3 text-left bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs">
          <div>
            <span className="text-slate-500 block mb-1">Peringkat Belajarmu</span>
            <StudentRankBadge level={analysis.finalLevel} size="md" />
          </div>
          <div>
            <span className="text-slate-500 block mb-1">Ketepatan Jawaban</span>
            <strong className="text-sm text-slate-900">
              {analysis.correctCount} / {analysis.totalCount} Butir ({analysis.scorePct}%)
            </strong>
          </div>
        </div>

        {/* Analisis Kognitif Sederhana untuk Murid */}
        <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 text-left space-y-2.5">
          <p className="text-[11px] font-extrabold text-[#1868DB] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Analisis Belajar Sederhana Untukmu:</span>
          </p>
          <p className="text-xs text-slate-800 leading-relaxed font-medium">
            {maskLevelTermsForStudent(analysis.studentSimple.message)}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
            <div className="p-2.5 rounded-xl bg-emerald-50/90 border border-emerald-200 text-emerald-950">
              <span className="font-extrabold block mb-0.5">Yang Sudah Bagus:</span>
              <span>{maskLevelTermsForStudent(analysis.studentSimple.strengthText)}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-50/90 border border-amber-200 text-amber-950">
              <span className="font-extrabold block mb-0.5">Yuk Dilatih Lagi:</span>
              <span>{maskLevelTermsForStudent(analysis.studentSimple.nextFocusText)}</span>
            </div>
          </div>
          <p className="text-[11px] text-slate-500 pt-0.5">
            Analisis kognitif lengkap telah dikirimkan kepada Guru kelas dan Orang Tua / Walimu.
          </p>
        </div>

        <button
          type="button"
          onClick={onComplete}
          className="w-full py-3 rounded-xl bg-[#1868DB] hover:bg-blue-700 text-white font-bold text-xs"
        >
          Selesai &amp; Kembali ke Beranda Murid
        </button>
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  const currentAns = answersMap[currentQ.id];
  const isCurrentRagu = Boolean(raguMap[currentQ.id]);
  const answeredCount = Object.keys(answersMap).length;
  const hasStimulus = Boolean(
    currentQ.stimulus_type &&
      currentQ.stimulus_type !== 'none' &&
      currentQ.stimulus_content
  );
  const f = FONT_CONFIG[fontScale];

  const toggleRaguCurrent = () => {
    setRaguMap((prev) => ({ ...prev, [currentQ.id]: !prev[currentQ.id] }));
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden flex flex-col">
      <div className="bg-slate-50 border-b border-slate-200 px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#1868DB] text-white font-extrabold text-xs">
            <span>Soal Nomor</span>
            <span className="px-1.5 py-0.5 rounded bg-white text-[#1868DB] font-mono">
              {currentIndex + 1}
            </span>
            <span className="text-blue-100 font-normal">/ {questions.length}</span>
          </span>

          <span className="hidden sm:inline-block px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-slate-600">
            {currentQ.question_type === 'pg_tunggal'
              ? 'Pilihan Ganda'
              : currentQ.question_type === 'pgk_mcma'
              ? 'PG Kompleks (Pilih Lebih dari Satu)'
              : 'PG Kompleks Kategori (Benar/Salah)'}
          </span>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div
            className="inline-flex items-center bg-white border border-slate-200 rounded-xl p-0.5 text-xs"
            title="Ukuran Huruf Soal"
          >
            <button
              type="button"
              onClick={() => setFontScale('sm')}
              className={`px-2 py-1 rounded-lg font-bold transition ${
                fontScale === 'sm' ? 'bg-[#1868DB] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => setFontScale('md')}
              className={`px-2 py-1 rounded-lg font-bold transition ${
                fontScale === 'md' ? 'bg-[#1868DB] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              A
            </button>
            <button
              type="button"
              onClick={() => setFontScale('lg')}
              className={`px-2 py-1 rounded-lg font-bold transition ${
                fontScale === 'lg' ? 'bg-[#1868DB] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              A+
            </button>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-[#1868DB] font-mono font-extrabold text-xs">
            <Clock className="w-3.5 h-3.5" />
            <span>{formatTimer(secondsLeft)}</span>
          </div>

          <button
            type="button"
            onClick={toggleFocusMode}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-xs font-extrabold text-slate-800 shadow-2xs"
            title="Aktifkan atau keluar dari mode layar penuh"
          >
            <span>{focusMode ? 'Keluar Fokus' : 'Mode Fokus'}</span>
          </button>

          <button
            type="button"
            onClick={() => { setExitConfirmed(false); setShowExitDialog(true); }}
            className="ml-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border-2 border-rose-300 hover:bg-rose-50 text-xs font-extrabold text-rose-700"
          >
            <X className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>

          <button
            type="button"
            onClick={() => setShowNavDrawer((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-xs font-extrabold text-slate-800 shadow-2xs"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-[#1868DB]" />
            <span className="hidden sm:inline">Daftar Soal</span>
            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px]">
              {answeredCount}/{questions.length}
            </span>
          </button>
        </div>
      </div>

      {showNavDrawer && (
        <div className="bg-slate-100/90 border-b border-slate-200 px-4 sm:px-5 py-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#1868DB] inline-block" /> Aktif
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-500 inline-block" /> Sudah Dijawab
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-amber-400 inline-block" /> Ragu-ragu
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-white border border-slate-300 inline-block" /> Belum Dijawab
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowNavDrawer(false)}
              className="text-slate-500 hover:text-slate-800 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {questions.map((q, idx) => {
              const isAnswered = answersMap[q.id] !== undefined;
              const isRagu = Boolean(raguMap[q.id]);
              const isCurrent = idx === currentIndex;

              let btnStyle = 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50';
              if (isCurrent) {
                btnStyle = 'bg-[#1868DB] text-white border-[#1868DB] ring-2 ring-blue-200';
              } else if (isRagu) {
                btnStyle = 'bg-amber-400 text-slate-950 border-amber-500';
              } else if (isAnswered) {
                btnStyle = 'bg-emerald-500 text-white border-emerald-600';
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    setCurrentIndex(idx);
                    setShowNavDrawer(false);
                  }}
                  className={`w-9 h-9 rounded-xl border text-xs font-extrabold transition ${btnStyle}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        {hasStimulus && (
          <div className="lg:col-span-6 p-5 sm:p-6 bg-slate-50/70 lg:max-h-[68vh] lg:overflow-y-auto space-y-3">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#1868DB] bg-blue-50 border border-blue-100 px-2.5 py-1 rounded-lg">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Konteks / Bacaan Stimulus</span>
            </div>

            <ExamStimulusViewer
              type={currentQ.stimulus_type}
              content={currentQ.stimulus_content}
              fontScale={fontScale}
            />
          </div>
        )}

        <div
          className={`${
            hasStimulus ? 'lg:col-span-6' : 'lg:col-span-12 max-w-4xl mx-auto w-full'
          } p-5 sm:p-6 lg:max-h-[68vh] lg:overflow-y-auto space-y-5`}
        >
          <div className="space-y-2">
            {currentQ.question_type === 'pgk_mcma' && (
              <span className="inline-block text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-md">
                Pilih lebih dari satu jawaban yang benar
              </span>
            )}
            {currentQ.question_type === 'pgk_kategori' && (
              <span className="inline-block text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-md">
                {(() => {
                  const [tLbl, fLbl] = extractKategoriLabels(currentQ);
                  return `Tentukan ${tLbl} atau ${fLbl} untuk setiap pernyataan`;
                })()}
              </span>
            )}
            <p className={`${f.questionText} text-slate-900`}>
              <MathText text={currentQ.question_text} />
            </p>
          </div>

          <div className="space-y-2.5">
            {(currentQ.options_json || []).map((opt: string, idx: number) => {
              const isSingleSelected =
                currentQ.question_type === 'pg_tunggal' && Number(currentAns) === idx;
              const isMcmaSelected =
                currentQ.question_type === 'pgk_mcma' &&
                Array.isArray(currentAns) &&
                currentAns.includes(idx);
              const parsedOpt = parseOptionContent(opt);
              const [catTrueLabel, catFalseLabel] = extractKategoriLabels(currentQ);

              return (
                <div
                  key={idx}
                  onClick={() => {
                    if (currentQ.question_type === 'pg_tunggal') {
                      setAnswersMap((prev) => ({ ...prev, [currentQ.id]: idx }));
                    } else if (currentQ.question_type === 'pgk_mcma') {
                      const prevArr: number[] = Array.isArray(currentAns) ? currentAns : [];
                      const nextArr = prevArr.includes(idx)
                        ? prevArr.filter((i) => i !== idx)
                        : [...prevArr, idx];
                      setAnswersMap((prev) => ({ ...prev, [currentQ.id]: nextArr }));
                    }
                  }}
                  className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition ${
                    f.optionText
                  } ${
                    isSingleSelected || isMcmaSelected
                      ? 'border-[#1868DB] bg-blue-50/80 font-bold text-slate-900 ring-1 ring-blue-200'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {currentQ.question_type !== 'pgk_kategori' && (
                      <span
                        className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 mt-0.5 ${
                          isSingleSelected || isMcmaSelected
                            ? 'bg-[#1868DB] text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                    )}
                    <div className="space-y-2">
                      {parsedOpt.text && (
                        <span>
                          <MathText text={parsedOpt.text} />
                        </span>
                      )}
                      {parsedOpt.images.map((imgSrc, imgIdx) => (
                        <img
                          key={imgIdx}
                          src={imgSrc}
                          alt={`Opsi ${String.fromCharCode(65 + idx)}`}
                          className="max-h-44 rounded-lg border border-slate-200 bg-white p-1 object-contain"
                        />
                      ))}
                    </div>
                  </div>

                  {currentQ.question_type === 'pgk_kategori' && (
                    <div className="flex gap-1.5 shrink-0">
                      {[true, false].map((val) => {
                        const catMap = currentAns || {};
                        const active = catMap[idx] === val;
                        return (
                          <button
                            key={String(val)}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setAnswersMap((prev) => ({
                                ...prev,
                                [currentQ.id]: { ...(prev[currentQ.id] || {}), [idx]: val },
                              }));
                            }}
                            className={`px-3 py-1.5 rounded-lg font-bold text-xs border transition ${
                              active
                                ? 'bg-[#1868DB] text-white border-[#1868DB]'
                                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            {val ? catTrueLabel : catFalseLabel}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {currentIndex === questions.length - 1 && (
        <label className="flex items-start gap-2.5 px-4 sm:px-6 py-3 bg-emerald-50 border-t border-emerald-200 text-xs text-emerald-950 cursor-pointer">
          <input
            type="checkbox"
            checked={submissionConfirmed}
            onChange={(event) => setSubmissionConfirmed(event.target.checked)}
            className="mt-0.5 h-4 w-4 accent-emerald-600"
          />
          <span className="font-semibold">Saya telah memeriksa jawaban dan yakin ingin mengumpulkan hasil pemetaan ini. Setelah dikumpulkan, token resmi tidak dapat digunakan kembali.</span>
        </label>
      )}

      <div className="bg-slate-50 border-t border-slate-200 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={currentIndex === 0}
          onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-slate-300 disabled:opacity-40 text-xs font-extrabold text-slate-700 hover:bg-slate-100 shadow-2xs transition"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Soal Sebelumnya</span>
        </button>

        <button
          type="button"
          onClick={toggleRaguCurrent}
          className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-extrabold transition shadow-2xs ${
            isCurrentRagu
              ? 'bg-amber-400 border-amber-500 text-slate-950 ring-2 ring-amber-200'
              : 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
          }`}
        >
          <input
            type="checkbox"
            checked={isCurrentRagu}
            onChange={() => {}}
            className="w-3.5 h-3.5 accent-amber-600 pointer-events-none"
          />
          <HelpCircle className="w-4 h-4 text-amber-700" />
          <span>Ragu-ragu</span>
        </button>

        {currentIndex + 1 < questions.length ? (
          <button
            type="button"
            onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#1868DB] hover:bg-blue-700 text-white text-xs font-extrabold shadow-2xs transition"
          >
            <span>Soal Berikutnya</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            disabled={submitting || !submissionConfirmed}
            onClick={handleSubmitExam}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-extrabold shadow-2xs transition"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{submitting ? 'Menyimpan...' : 'Selesai & Kumpulkan'}</span>
          </button>
        )}
      </div>

      {showExitDialog && (
        <div className="fixed inset-0 z-[100] bg-slate-950/60 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="exam-exit-title">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 id="exam-exit-title" className="font-extrabold text-slate-900">Keluar dari ujian?</h3>
                <p className="text-xs leading-relaxed text-slate-600">Jawaban yang tersimpan di perangkat akan tetap tersedia jika Anda kembali menggunakan identitas dan token yang sama. Pastikan perangkat ini tidak digunakan orang lain.</p>
              </div>
            </div>
            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 cursor-pointer">
              <input type="checkbox" checked={exitConfirmed} onChange={(event) => setExitConfirmed(event.target.checked)} className="mt-0.5 h-4 w-4 accent-rose-600" />
              <span>Saya memahami bahwa keluar akan menghentikan sesi ujian saat ini. Jawaban lokal dapat dipulihkan jika saya masuk kembali dengan identitas dan token yang sama.</span>
            </label>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <button type="button" onClick={() => setShowExitDialog(false)} className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50">Lanjut mengerjakan</button>
              <button type="button" disabled={!exitConfirmed} onClick={() => { setShowExitDialog(false); if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); onCancel(); }} className="px-4 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed">Ya, keluar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
