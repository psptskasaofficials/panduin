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
import { friendlyError } from '../lib/errors';
import { useConfirm } from './ConfirmDialog';
import { supabase } from '../lib/supabase';
import {
  buildCognitiveAnalysis,
  type CognitiveAnalysisResult,
} from '../lib/cognitiveAnalysis';
import {
  buildOfficialExamPackage,
  extractKategoriLabels,
  parseOptionContent,
  type NormalizedQuestion,
} from '../lib/questionPackage';
import { MathText } from './MathText';
import { MarkdownTextWithTables } from './MarkdownTextWithTables';
import { QuestionImage } from './QuestionImage';
import { StudentRankBadge } from './StudentRankBadge';
import { maskLevelTermsForStudent } from '../lib/studentRank';

interface StudentExamPortalProps {
  student: any;
  studentSessionToken: string | null;
  mapel: 'Bahasa Indonesia' | 'Matematika' | 'Bahasa Inggris';
  tokenCode: string;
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
    tableText: 'text-xs',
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
          <QuestionImage
            key={i}
            src={src}
            alt={title ? `${title} (${i + 1})` : `Ilustrasi Bacaan ${i + 1}`}
            className="max-h-80 rounded-xl mx-auto border border-slate-200 bg-white p-1 object-contain"
          />
        ))}
        {body && (
          <p className={`${f.stimulusBody} whitespace-pre-line text-slate-800`}>
            <MarkdownTextWithTables text={body} className={f.stimulusBody} />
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
          <QuestionImage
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
  studentSessionToken,
  mapel,
  tokenCode,
  schoolJenjang,
  onComplete,
  onCancel,
}) => {
  const [questions, setQuestions] = useState<NormalizedQuestion[]>([]);
  const [examSessionToken, setExamSessionToken] = useState<string | null>(null);
  const [examExpiresAt, setExamExpiresAt] = useState<string | null>(null);
  const [sessionVersion, setSessionVersion] = useState(1);
  const [progressReady, setProgressReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [autoSubmitTriggered, setAutoSubmitTriggered] = useState(false);
  const [autoSubmitError, setAutoSubmitError] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const [answersMap, setAnswersMap] = useState<Record<string, any>>({});
  const [raguMap, setRaguMap] = useState<Record<string, boolean>>({});

  const [fontScale, setFontScale] = useState<FontScale>('md');
  const [showNavDrawer, setShowNavDrawer] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(60 * 60);

  const [resultSummary, setResultSummary] = useState<{
    analysis: CognitiveAnalysisResult;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loadExamQuestions = async () => {
      setLoading(true);
      setErrorMsg(null);
      setQuestions([]);
      setExamSessionToken(null);
      setProgressReady(false);
      try {
        if (!studentSessionToken) {
          throw new Error('Sesi login murid tidak tersedia. Silakan masuk kembali sebelum memulai tes.');
        }

        const storageKey = `pandu_exam_session:${student.nisn}:${tokenCode}:${mapel}`;
        const versionStorageKey = `${storageKey}:version`;
        let activeExamSessionToken = window.localStorage.getItem(storageKey);
        let activeSessionVersion = Number(window.localStorage.getItem(versionStorageKey)) || 1;
        let progressData: any = null;
        if (activeExamSessionToken) {
          const resumed = await supabase.rpc('student_get_exam_progress_versioned_secure', {
            p_nisn: student.nisn,
            p_student_session_token: studentSessionToken,
            p_exam_session_token: activeExamSessionToken,
            p_mapel: mapel,
            p_session_version: activeSessionVersion,
          });
          if (resumed.error) {
            const rpcCode = String((resumed.error as { code?: unknown }).code || '');
            if (rpcCode !== 'PGRST202' && rpcCode !== '42883') throw resumed.error;
            // Legacy progress reads are used only when the version-aware RPC is absent.
            const legacyProgress = await supabase.rpc('student_get_exam_progress_secure', {
              p_nisn: student.nisn,
              p_student_session_token: studentSessionToken,
              p_exam_session_token: activeExamSessionToken,
            });
            if (legacyProgress.error) throw legacyProgress.error;
            if (!legacyProgress.data?.success) throw new Error(legacyProgress.data?.message || 'Progres ujian belum dapat dipulihkan.');
            progressData = legacyProgress.data;
          } else if (resumed.data?.code === 'SESSION_MOVED') {
            setErrorMsg(resumed.data.message || 'Sesi ujian telah dipindahkan ke perangkat lain. Lanjutkan dari perangkat terbaru.');
            return;
          } else if (!resumed.data?.success) {
            throw new Error(resumed.data?.message || 'Sesi ujian tidak dapat dipulihkan.');
          } else {
            progressData = resumed.data;
            activeSessionVersion = Number(resumed.data.session_version) || activeSessionVersion;
            window.localStorage.setItem(versionStorageKey, String(activeSessionVersion));
          }
        }
        if (!activeExamSessionToken) {
          let { data: sessionData, error: sessionError } = await supabase.rpc(
            'student_start_exam_monitoring_session_secure',
            {
              p_nisn: student.nisn,
              p_token_code: tokenCode,
              p_mapel: mapel,
              p_student_session_token: studentSessionToken,
            }
          );
          if (sessionError) {
            const rpcCode = String((sessionError as { code?: unknown }).code || '');
            const secureRpcMissing = rpcCode === 'PGRST202' || rpcCode === '42883';
            if (!secureRpcMissing) throw sessionError;

            // Backward compatibility is intentionally limited to an absent RPC.
            // Invalid tokens, expired sessions, and permission errors must not fall back.
            const legacySession = await supabase.rpc('student_start_exam_monitoring_session_legacy', {
              p_nisn: student.nisn,
              p_token_code: tokenCode,
              p_mapel: mapel,
            });
            if (legacySession.error) throw legacySession.error;
            sessionData = legacySession.data;
            sessionError = null;
          }
          if (!sessionData?.success || typeof sessionData.exam_session_token !== 'string') {
            throw new Error(
              sessionData?.message ||
              'Sesi ujian aman belum tersedia. Fallback lama tidak menghasilkan token sesi yang aman; ujian tidak dimulai.'
            );
          }
          activeExamSessionToken = sessionData.exam_session_token;
          activeSessionVersion = Number(sessionData.session_version) || 1;
          window.localStorage.setItem(storageKey, sessionData.exam_session_token);
          window.localStorage.setItem(versionStorageKey, String(activeSessionVersion));
          const initialProgress = await supabase.rpc('student_get_exam_progress_versioned_secure', {
            p_nisn: student.nisn,
            p_student_session_token: studentSessionToken,
            p_exam_session_token: activeExamSessionToken,
            p_mapel: mapel,
            p_session_version: activeSessionVersion,
          });
          if (initialProgress.error) {
            const rpcCode = String((initialProgress.error as { code?: unknown }).code || '');
            if (rpcCode !== 'PGRST202' && rpcCode !== '42883') throw initialProgress.error;
            const legacyProgress = await supabase.rpc('student_get_exam_progress_secure', {
              p_nisn: student.nisn,
              p_student_session_token: studentSessionToken,
              p_exam_session_token: activeExamSessionToken,
            });
            if (legacyProgress.error) throw legacyProgress.error;
            if (!legacyProgress.data?.success) throw new Error(legacyProgress.data?.message || 'Progres ujian belum dapat dipulihkan.');
            progressData = legacyProgress.data;
          } else if (initialProgress.data?.code === 'SESSION_MOVED') {
            setErrorMsg(initialProgress.data.message || 'Sesi ujian telah dipindahkan ke perangkat lain. Lanjutkan dari perangkat terbaru.');
            return;
          } else if (!initialProgress.data?.success) {
            throw new Error(initialProgress.data?.message || 'Progres ujian belum dapat dipulihkan.');
          } else {
            progressData = initialProgress.data;
            activeSessionVersion = Number(initialProgress.data.session_version) || activeSessionVersion;
            window.localStorage.setItem(versionStorageKey, String(activeSessionVersion));
          }
        }
        if (cancelled) return;

        if (!activeExamSessionToken) {
          throw new Error('Token sesi ujian tidak tersedia. Silakan mulai ulang proses masuk ujian.');
        }

        const { data, error } = await supabase.rpc('student_get_official_exam_questions_secure', {
          p_nisn: student.nisn,
          p_mapel: mapel,
          p_token_code: tokenCode,
          p_student_session_token: studentSessionToken,
          p_exam_session_token: activeExamSessionToken,
        });

        if (error) throw error;
        if (!data?.success) {
          throw new Error(data?.message || 'Gagal memuat 30 paket soal resmi.');
        }

        const rawList = Array.isArray(data.questions) ? data.questions : [];
        const packaged = buildOfficialExamPackage(rawList, {
          nisn: student.nisn,
          mapel,
          tokenCode,
          targetCount: 30,
          jenjang: schoolJenjang || student?.jenjang,
          serverGraded: true,
        });
        if (packaged.length !== 30) {
          setQuestions([]);
          setErrorMsg(
            `Paket ujian belum memenuhi 30 soal yang sesuai jenjang dan level kompetensi. Saat ini tersedia ${packaged.length} soal. Ujian belum dimulai agar hasil diagnosis tidak bias. Bank soal perlu dilengkapi terlebih dahulu.`
          );
          return;
        }
        if (cancelled) return;
        setExamSessionToken(activeExamSessionToken);
        setSessionVersion(activeSessionVersion);
        setQuestions(packaged);
        const saved = progressData?.progress;
        setAnswersMap(saved?.answers && typeof saved.answers === 'object' ? saved.answers : {});
        setRaguMap(saved?.ragu_flags && typeof saved.ragu_flags === 'object' ? saved.ragu_flags : {});
        setCurrentIndex(Math.min(29, Math.max(0, Number(saved?.current_index) || 0)));
        setExamExpiresAt(progressData?.expires_at || null);
        if (progressData?.expires_at) {
          setSecondsLeft(Math.max(0, Math.ceil((new Date(progressData.expires_at).getTime() - Date.now()) / 1000)));
        }
        setProgressReady(true);
      } catch (err: any) {
        if (!cancelled) setErrorMsg(friendlyError(err, 'Terjadi kesalahan saat mengambil soal.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadExamQuestions();
    return () => { cancelled = true; };
  }, [student?.nisn, studentSessionToken, mapel, tokenCode, schoolJenjang, student?.jenjang]);

  useEffect(() => {
    if (loading || resultSummary || questions.length === 0 || !examExpiresAt) return;
    const updateTimer = () => setSecondsLeft(Math.max(0, Math.ceil((new Date(examExpiresAt).getTime() - Date.now()) / 1000)));
    updateTimer();
    const timer = window.setInterval(updateTimer, 1000);
    return () => window.clearInterval(timer);
  }, [loading, resultSummary, questions.length, examExpiresAt]);

  useEffect(() => {
    if (!progressReady || loading || !examSessionToken || !studentSessionToken || resultSummary || errorMsg) return;
    const timer = window.setTimeout(async () => {
      const payload = {
        p_nisn: student.nisn,
        p_student_session_token: studentSessionToken,
        p_exam_session_token: examSessionToken,
        p_mapel: mapel,
        p_session_version: sessionVersion,
        p_answers: answersMap,
        p_ragu_flags: raguMap,
        p_current_index: currentIndex,
      };
      const saved = await supabase.rpc('student_save_exam_progress_versioned_secure', payload);
      if (saved.error) {
        const rpcCode = String((saved.error as { code?: unknown }).code || '');
        if (rpcCode === 'PGRST202' || rpcCode === '42883') {
          const legacy = await supabase.rpc('student_save_exam_progress_secure', {
            p_nisn: student.nisn,
            p_student_session_token: studentSessionToken,
            p_exam_session_token: examSessionToken,
            p_answers: answersMap,
            p_ragu_flags: raguMap,
            p_current_index: currentIndex,
          });
          if (legacy.error) console.error('Gagal menyimpan progres ujian:', legacy.error);
        } else {
          console.error('Gagal menyimpan progres ujian:', saved.error);
        }
        return;
      }
      if (saved.data?.code === 'SESSION_MOVED') {
        setErrorMsg(saved.data.message || 'Sesi ujian telah dipindahkan ke perangkat lain. Jawaban pada perangkat ini dikunci.');
      } else if (saved.data?.code === 'EXAM_DEADLINE_REACHED') {
        setSecondsLeft(0);
      } else if (!saved.data?.success) {
        console.error('Gagal menyimpan progres ujian:', saved.data?.message || 'Respons penyimpanan tidak valid.');
      }
    }, 500);
    return () => window.clearTimeout(timer);
  }, [answersMap, raguMap, currentIndex, progressReady, loading, examSessionToken, studentSessionToken, student?.nisn, resultSummary, errorMsg, mapel, sessionVersion]);

  // Poll the authoritative session version so a device that was displaced
  // receives a visible lock notice even when the student has not changed an answer.
  // This also covers a resume from another browser/device where localStorage events
  // cannot notify this tab.
  useEffect(() => {
    if (!progressReady || loading || !examSessionToken || !studentSessionToken ||
        resultSummary || errorMsg || !questions.length) return;

    let stopped = false;
    const checkSessionOwnership = async () => {
      const { data, error } = await supabase.rpc('student_get_exam_progress_versioned_secure', {
        p_nisn: student.nisn,
        p_student_session_token: studentSessionToken,
        p_exam_session_token: examSessionToken,
        p_mapel: mapel,
        p_session_version: sessionVersion,
      });
      if (stopped || error) return;

      if (data?.code === 'SESSION_MOVED') {
        setErrorMsg(data.message || 'Sesi ujian telah dipindahkan ke perangkat lain. Jawaban pada perangkat ini dikunci. Silakan lanjutkan dari perangkat terbaru.');
        return;
      }
      if (data?.code === 'EXAM_ALREADY_SUBMITTED' || data?.code === 'EXAM_SUBMISSION_LOCKED') {
        setErrorMsg(data.message || 'Sesi ujian telah dikunci atau dikumpulkan dari perangkat lain.');
        return;
      }
      if (data?.success && data?.deadline_reached === true) {
        setSecondsLeft(0);
      }
    };

    void checkSessionOwnership();
    const ownershipTimer = window.setInterval(() => { void checkSessionOwnership(); }, 10000);
    return () => {
      stopped = true;
      window.clearInterval(ownershipTimer);
    };
  }, [progressReady, loading, examSessionToken, studentSessionToken, resultSummary, errorMsg,
      questions.length, student?.nisn, mapel, sessionVersion]);

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const { confirm, node: confirmNode } = useConfirm();

  const handleSubmitExam = async (autoSubmit = false) => {
    if (questions.length === 0 || submitting || resultSummary) return;

    const raguCount = questions.filter((q) => raguMap[q.id]).length;
    if (!autoSubmit && raguCount > 0) {
      const proceedRagu = await confirm({
        title: 'Kumpulkan Hasil Tes?',
        message: `Masih ada ${raguCount} soal yang ditandai RAGU-RAGU (berwarna kuning). Tetap kumpulkan dan kunci hasil tes?`,
        confirmText: 'Ya, Kumpulkan',
      });
      if (!proceedRagu) return;
    }

    const unanswered = questions.filter((q) => answersMap[q.id] === undefined).length;
    if (!autoSubmit && unanswered > 0) {
      const proceedSubmit = await confirm({
        title: 'Kunci Hasil Tes?',
        message: `Masih ada ${unanswered} soal yang belum dijawab. Tetap kumpulkan dan kunci hasil ujian resmi?`,
        confirmText: 'Ya, Kunci',
        danger: true,
      });
      if (!proceedSubmit) return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    if (autoSubmit) setAutoSubmitError(null);
    try {
      if (!examSessionToken) {
        throw new Error('Sesi ujian tidak ditemukan. Silakan masukkan kembali token ujian.');
      }
      const submittedAnswers = questions.map((q, i) => ({
        no: i + 1,
        question_id: q.db_question_id || q.id,
        elemen: q.elemen || 'Umum',
        sub_elemen: q.sub_elemen || '',
        level_code: q.level_code,
        question_type: q.question_type,
        competency: q.competency_indicator,
        user_answer: answersMap[q.id] ?? null,
      }));
      const autoSubmitAnswers = Object.fromEntries(
        questions.map((q) => [q.db_question_id || q.id, answersMap[q.id] ?? null])
      );

      // The secure database function recalculates correctness and mastery from the
      // original question bank. Client-side score/key calculations are intentionally omitted.
      const { data, error } = autoSubmit
        ? await supabase.rpc('student_auto_complete_official_exam_secure', {
            p_nisn: student.nisn,
            p_mapel: mapel,
            p_token_code: tokenCode,
            p_student_session_token: studentSessionToken,
            p_exam_session_token: examSessionToken,
            p_answers: autoSubmitAnswers,
            p_ragu_flags: raguMap,
            p_current_index: currentIndex,
            p_final_level: 'cakap',
            p_score_pct: 0,
            p_answers_audit: submittedAnswers,
          })
        : await supabase.rpc('student_complete_official_exam_secure', {
            p_nisn: student.nisn,
            p_mapel: mapel,
            p_token_code: tokenCode,
            p_final_level: 'cakap',
            p_score_pct: 0,
            p_answers_audit: submittedAnswers,
            p_exam_session_token: examSessionToken,
          });

      if (error) throw error;
      if (!data?.success) {
        const message = data?.message || 'Gagal menyimpan hasil ujian.';
        if (autoSubmit) setAutoSubmitError(message);
        else setErrorMsg(message);
        return;
      }

      const verifiedAnswers = Array.isArray(data?.verified_answers) ? data.verified_answers : null;
      if (!verifiedAnswers || verifiedAnswers.length !== 30) {
        throw new Error('Server belum mengembalikan audit 30 jawaban yang tervalidasi. Hasil belum dapat ditampilkan.');
      }
      const scorePct = Number(data.score_percentage);
      const finalLevel = String(data.determined_level || 'cakap');
      const analysis = buildCognitiveAnalysis({
        mapel,
        auditList: verifiedAnswers,
        finalLevel,
        scorePct,
        serverAnalysis: data?.cognitive_analysis,
      });

      window.localStorage.removeItem(`pandu_exam_session:${student.nisn}:${tokenCode}:${mapel}`);
      setResultSummary({ analysis });
    } catch (err: any) {
      const message = friendlyError(err, 'Gagal menyelesaikan ujian resmi.');
      if (autoSubmit) setAutoSubmitError(message);
      else setErrorMsg(message);
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (
      secondsLeft !== 0 ||
      !progressReady ||
      questions.length !== 30 ||
      submitting ||
      resultSummary ||
      autoSubmitTriggered
    ) return;
    setAutoSubmitTriggered(true);
    void handleSubmitExam(true);
  }, [secondsLeft, progressReady, questions.length, submitting, resultSummary, autoSubmitTriggered]);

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
          <span className="inline-block px-3 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-extrabold text-xs">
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
          <p className="text-xs font-extrabold text-[#1868DB] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Analisis Belajar Sederhana Untukmu:</span>
          </p>
          <p className="text-xs text-slate-800 leading-relaxed font-medium">
            {maskLevelTermsForStudent(analysis.studentSimple.message)}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-xl bg-emerald-50/90 border border-emerald-200 text-emerald-950">
              <span className="font-extrabold block mb-0.5">Yang Sudah Bagus:</span>
              <span>{maskLevelTermsForStudent(analysis.studentSimple.strengthText)}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-50/90 border border-amber-200 text-amber-950">
              <span className="font-extrabold block mb-0.5">Yuk Dilatih Lagi:</span>
              <span>{maskLevelTermsForStudent(analysis.studentSimple.nextFocusText)}</span>
            </div>
          </div>
          <p className="text-xs text-slate-500 pt-0.5">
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
      {confirmNode}
      {secondsLeft === 0 && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4" role="alertdialog" aria-modal="true" aria-labelledby="exam-timeout-title">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl border border-rose-200 space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-700">
              <Clock className="h-6 w-6" />
            </div>
            <h2 id="exam-timeout-title" className="text-base font-extrabold text-slate-900">Waktu Ujian Habis</h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Jawaban telah dikunci. Sistem sedang mengumpulkan jawaban secara otomatis.
            </p>
            {autoSubmitError ? (
              <>
                <p className="text-xs leading-relaxed text-rose-700">{autoSubmitError}</p>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSubmitExam(true)}
                  className="w-full rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-extrabold text-white disabled:opacity-50"
                >
                  {submitting ? 'Mencoba kembali…' : 'Coba Kirim Ulang'}
                </button>
              </>
            ) : (
              <p className="text-xs font-bold text-rose-700">
                {submitting ? 'Menyimpan hasil ujian…' : 'Menyiapkan pengumpulan otomatis…'}
              </p>
            )}
          </div>
        </div>
      )}
      <div className="bg-slate-50 border-b border-slate-200 px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#1868DB] text-white font-extrabold text-xs">
            <span>Soal Nomor</span>
            <span className="px-1.5 py-0.5 rounded bg-white text-[#1868DB] font-mono">
              {currentIndex + 1}
            </span>
            <span className="text-blue-100 font-normal">/ {questions.length}</span>
          </span>

          <span className="hidden sm:inline-block px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-600">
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
            onClick={() => setShowNavDrawer((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-xs font-extrabold text-slate-800 shadow-2xs"
          >
            <LayoutGrid className="w-3.5 h-3.5 text-[#1868DB]" />
            <span className="hidden sm:inline">Daftar Soal</span>
            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-xs">
              {answeredCount}/{questions.length}
            </span>
          </button>
        </div>
      </div>

      {showNavDrawer && (
        <div className="bg-slate-100/90 border-b border-slate-200 px-4 sm:px-5 py-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-slate-600">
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
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#1868DB] bg-blue-50 border border-blue-100 px-2.5 py-1 rounded-lg">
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
              <span className="inline-block text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-md">
                Pilih lebih dari satu jawaban yang benar
              </span>
            )}
            {currentQ.question_type === 'pgk_kategori' && (
              <span className="inline-block text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-md">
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
                    if (secondsLeft <= 0 || autoSubmitTriggered) return;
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
                      ? 'border-blue-500 bg-blue-50 font-bold text-slate-900 ring-2 ring-blue-200 shadow-sm'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    {currentQ.question_type !== 'pgk_kategori' && (
                      <>
                        <input
                          type={currentQ.question_type === 'pgk_mcma' ? 'checkbox' : 'radio'}
                          name={currentQ.question_type === 'pg_tunggal' ? `answer-${currentQ.id}` : undefined}
                          checked={currentQ.question_type === 'pg_tunggal' ? isSingleSelected : isMcmaSelected}
                          disabled={secondsLeft <= 0 || autoSubmitTriggered}
                          onClick={(event) => event.stopPropagation()}
                          onChange={() => {
                            if (secondsLeft <= 0 || autoSubmitTriggered) return;
                            if (currentQ.question_type === 'pg_tunggal') {
                              setAnswersMap((prev) => ({ ...prev, [currentQ.id]: idx }));
                            } else if (currentQ.question_type === 'pgk_mcma') {
                              setAnswersMap((prev) => {
                                const selected: number[] = Array.isArray(prev[currentQ.id])
                                  ? prev[currentQ.id]
                                  : [];
                                const next = selected.includes(idx)
                                  ? selected.filter((item) => item !== idx)
                                  : [...selected, idx];
                                return { ...prev, [currentQ.id]: next };
                              });
                            }
                          }}
                          aria-label={`Pilih jawaban ${String.fromCharCode(65 + idx)}`}
                          className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[#1868DB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1868DB]"
                        />
                        <span
                        className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 mt-0.5 ${
                          isSingleSelected || isMcmaSelected
                            ? 'bg-[#1868DB] text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      </>
                    )}
                    <div className="space-y-2 min-w-0">
                      {parsedOpt.text && (
                        <span>
                          <MathText text={parsedOpt.text} />
                        </span>
                      )}
                      {parsedOpt.images.map((imgSrc, imgIdx) => (
                        <QuestionImage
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
                            disabled={secondsLeft <= 0 || autoSubmitTriggered}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (secondsLeft <= 0 || autoSubmitTriggered) return;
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

      <div className="bg-slate-50 border-t border-slate-200 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onCancel} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 py-2.5 text-xs font-extrabold text-rose-700 hover:bg-rose-50"><X className="h-4 w-4" /><span>Keluar Tes</span></button>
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
          disabled={secondsLeft <= 0 || autoSubmitTriggered}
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
            disabled={submitting}
            onClick={() => void handleSubmitExam(false)}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-2xs transition"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{submitting ? 'Menyimpan...' : 'Selesai & Kumpulkan'}</span>
          </button>
        )}
      </div>
    </div>
  );
};
