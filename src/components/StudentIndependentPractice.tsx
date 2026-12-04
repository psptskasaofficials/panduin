import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Lock,
  Play,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { evaluateQuestionAnswer } from '../lib/cognitiveAnalysis';
import {
  extractKategoriLabels,
  normalizeQuestion,
  parseOptionContent,
  type NormalizedQuestion,
} from '../lib/questionPackage';
import { StimulusRenderer } from './StimulusRenderer';
import { MathText } from './MathText';
import { isEnglishHiddenForStudent, isEnglishMapel } from '../lib/studentRank';

interface StudentIndependentPracticeProps {
  student: any;
  school: any;
  onActiveChange?: (active: boolean) => void;
}

/**
 * Portal Latihan Soal Mandiri Tanpa Token langsung di halaman Murid PANDU TKA.
 * Memakai identitas & NPSN murid yang sedang login secara otomatis (tidak mengulang input data murid).
 */
export const StudentIndependentPractice: React.FC<StudentIndependentPracticeProps> = ({
  student,
  school,
  onActiveChange,
}) => {
  const hideEnglish = isEnglishHiddenForStudent(school?.jenjang, student?.jenjang);
  const [loading, setLoading] = useState(true);
  const [disabledMessage, setDisabledMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [myAttempts, setMyAttempts] = useState<any[]>([]);

  // Runner state
  const [activeSchedule, setActiveSchedule] = useState<any | null>(null);
  const [questions, setQuestions] = useState<NormalizedQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [startingId, setStartingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resultSummary, setResultSummary] = useState<{
    correct: number;
    total: number;
    scorePct: number;
    message?: string;
  } | null>(null);
  const [showExitDialog, setShowExitDialog] = useState(false);
  const [exitConfirmed, setExitConfirmed] = useState(false);
  const [showFinishDialog, setShowFinishDialog] = useState(false);
  const [finishConfirmed, setFinishConfirmed] = useState(false);

  const loadPracticeSchedules = async () => {
    const npsn = String(school?.npsn || '').trim();
    if (!npsn) {
      setDisabledMessage('Data NPSN sekolah Anda tidak ditemukan.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setDisabledMessage(null);
    setErrorMsg(null);
    try {
      const { data, error } = await supabase.rpc('student_get_practice_schedules', {
        p_npsn: npsn,
        p_student_nisn: String(student?.nisn || '').trim() || null,
      });
      if (error) throw error;

      if (!data?.success) {
        setDisabledMessage(
          data?.message || 'Layanan Latihan Mandiri NPSN sekolah Anda belum diaktifkan oleh Admin Dinas.'
        );
        setSchedules([]);
        setMyAttempts([]);
      } else {
        setSchedules(Array.isArray(data.schedules) ? data.schedules : []);
        setMyAttempts(Array.isArray(data.my_attempts) ? data.my_attempts : []);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memuat jadwal latihan mandiri.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPracticeSchedules();
  }, [school?.npsn, student?.nisn]);

  const handleStartPractice = async (sched: any) => {
    const npsn = String(school?.npsn || '').trim();
    if (!npsn || !sched?.id) return;
    setStartingId(sched.id);
    setErrorMsg(null);
    setResultSummary(null);
    setAnswers({});
    setCurrentIndex(0);
    try {
      const { data, error } = await supabase.rpc('student_start_practice_questions', {
        p_npsn: npsn,
        p_schedule_id: sched.id,
      });
      if (error) throw error;
      if (!data?.success) {
        setErrorMsg(data?.message || 'Gagal menyiapkan paket soal latihan mandiri.');
        return;
      }
      const rawList: any[] = Array.isArray(data.questions) ? data.questions : [];
      if (rawList.length === 0) {
        setErrorMsg(
          'Belum ada butir soal berstatus LAYAK pada bank latihan untuk mata pelajaran dan jenjang jadwal ini.'
        );
        return;
      }
      setActiveSchedule(sched);
      onActiveChange?.(true);
      setQuestions(rawList.map((r, i) => normalizeQuestion(r, i)));
    } catch (err: any) {
      setErrorMsg(err.message || 'Terjadi kesalahan saat memulai latihan mandiri.');
    } finally {
      setStartingId(null);
    }
  };

  const handleSubmitPractice = async () => {
    if (!activeSchedule || questions.length === 0) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const auditSummary = questions.map((q, i) => {
        const ans = answers[q.id];
        const ok = evaluateQuestionAnswer(q, ans);
        return { no: i + 1, question_id: q.id, level_code: q.level_code, is_correct: ok };
      });
      const correct = auditSummary.filter((a) => a.is_correct).length;
      const total = questions.length;
      const scorePct = Math.round((correct / Math.max(total, 1)) * 100);

      const { data, error } = await supabase.rpc('student_submit_practice_attempt', {
        p_npsn: String(school?.npsn || '').trim(),
        p_schedule_id: activeSchedule.id,
        p_student_nisn: String(student?.nisn || '').trim(),
        p_student_name: String(student?.nama_lengkap || '').trim(),
        p_mapel: activeSchedule.mapel,
        p_total_questions: total,
        p_correct_count: correct,
        p_score_percentage: scorePct,
        p_answers_summary: auditSummary,
      });

      if (error) throw error;

      setResultSummary({
        correct,
        total,
        scorePct,
        message: data?.message,
      });
      onActiveChange?.(false);
      await loadPracticeSchedules();
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal menyimpan hasil latihan mandiri.');
    } finally {
      setSubmitting(false);
    }
  };

  // Tampilan Runner Soal Latihan Mandiri
  if (activeSchedule) {
    if (resultSummary) {
      return (
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs text-center space-y-4 max-w-xl mx-auto">
          <Award className="w-12 h-12 text-emerald-600 mx-auto" />
          <div className="space-y-1">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase">
              Latihan Mandiri Selesai • Tanpa Token
            </span>
            <h3 className="font-extrabold text-lg text-slate-900">{activeSchedule.title}</h3>
          </div>

          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1">
            <p className="text-3xl font-extrabold text-emerald-700">{resultSummary.scorePct}%</p>
            <p className="text-xs font-bold text-emerald-950">
              Menjawab benar {resultSummary.correct} dari {resultSummary.total} soal ({activeSchedule.mapel})
            </p>
            <p className="text-[11px] text-slate-600">
              Peserta: <strong>{student?.nama_lengkap}</strong> (NISN {student?.nisn})
            </p>
          </div>

          <p className="text-[11px] text-slate-500">
            Nilai latihan mandiri ini membantu kesiapan belajarmu dan tidak mengubah level tes diagnosis resmi.
          </p>

          <button
            type="button"
            onClick={() => {
              setActiveSchedule(null);
              setQuestions([]);
              setResultSummary(null);
              onActiveChange?.(false);
            }}
            className="px-5 py-2.5 rounded-xl bg-[#1868DB] hover:bg-blue-700 text-white font-bold text-xs"
          >
            Kembali ke Daftar Latihan Mandiri
          </button>
        </div>
      );
    }

    const curQ = questions[currentIndex];
    if (!curQ) return null;
    const curAns = answers[curQ.id];
    const [catT, catF] = extractKategoriLabels(curQ);
    const hasStimulus = curQ.stimulus_type !== 'none' && curQ.stimulus_content;

    return (
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-extrabold text-sm text-slate-900">
                Soal {currentIndex + 1} dari {questions.length}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                {activeSchedule.mapel} • Tanpa Token
              </span>
              {curQ.context_key?.startsWith('linked:') && (
                <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-bold">
                  Soal Terkait (Urutan Terjaga)
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-500">
              {activeSchedule.title} • {student?.nama_lengkap} ({student?.nisn})
            </p>
          </div>

          <button type="button" onClick={() => { setExitConfirmed(false); setShowExitDialog(true); }} className="ml-3 px-3 py-1.5 rounded-lg border-2 border-rose-300 text-rose-700 font-extrabold hover:bg-rose-50">
            Keluar Latihan
          </button>
        </div>

        {/* Navigasi nomor cepat */}
        <div className="flex flex-wrap gap-1.5">
          {questions.map((q, idx) => {
            const answered =
              answers[q.id] !== undefined &&
              answers[q.id] !== null &&
              (!Array.isArray(answers[q.id]) || answers[q.id].length > 0);
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className={`w-7 h-7 rounded-lg font-bold text-[11px] border transition ${
                  idx === currentIndex
                    ? 'bg-[#1868DB] text-white border-[#1868DB]'
                    : answered
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {hasStimulus && (
            <div className="lg:col-span-6">
              <StimulusRenderer type={curQ.stimulus_type as any} payload={curQ.stimulus_content} />
            </div>
          )}

          <div className={`${hasStimulus ? 'lg:col-span-6' : 'lg:col-span-12'} space-y-3`}>
            <p className="text-sm font-bold text-slate-900 leading-relaxed whitespace-pre-line">
              <MathText text={curQ.question_text} />
            </p>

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
                        setAnswers((p) => ({ ...p, [curQ.id]: i }));
                      } else if (curQ.question_type === 'pgk_mcma') {
                        const arr: number[] = Array.isArray(curAns) ? curAns : [];
                        setAnswers((p) => ({
                          ...p,
                          [curQ.id]: arr.includes(i) ? arr.filter((x) => x !== i) : [...arr, i],
                        }));
                      }
                    }}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition ${
                      isSel
                        ? 'border-emerald-500 bg-emerald-50 font-bold'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="space-y-1">
                      {parsed.text && (
                        <span>
                          <MathText text={parsed.text} />
                        </span>
                      )}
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
                              setAnswers((p) => ({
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
            disabled={currentIndex <= 0}
            onClick={() => setCurrentIndex((i) => i - 1)}
            className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-300 font-bold disabled:opacity-40"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Sebelumnya
          </button>

          {currentIndex + 1 < questions.length ? (
            <button
              type="button"
              onClick={() => setCurrentIndex((i) => i + 1)}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#1868DB] text-white font-bold"
            >
              Berikutnya <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={() => { setFinishConfirmed(false); setShowFinishDialog(true); }}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{submitting ? 'Menyimpan...' : 'Selesaikan Latihan Mandiri'}</span>
            </button>
          )}
        </div>
        {showExitDialog && (
          <div className="fixed inset-0 z-[110] bg-slate-950/60 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl space-y-4">
              <div className="flex items-center gap-2 text-rose-700 font-extrabold"><ShieldAlert className="w-5 h-5" /> Keluar dari latihan?</div>
              <p className="text-xs text-slate-600">Latihan yang sedang dikerjakan akan dihentikan. Jawaban yang belum dikirim tidak akan masuk ke laporan hasil.</p>
              <label className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 cursor-pointer">
                <input type="checkbox" checked={exitConfirmed} onChange={(e) => setExitConfirmed(e.target.checked)} className="mt-0.5 h-4 w-4 accent-rose-600" />
                <span>Saya memahami bahwa keluar akan menghentikan latihan dan jawaban yang belum dikirim tidak dinilai.</span>
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowExitDialog(false)} className="px-4 py-2 rounded-xl border text-xs font-bold">Lanjut latihan</button>
                <button type="button" disabled={!exitConfirmed} onClick={() => { setShowExitDialog(false); setActiveSchedule(null); setQuestions([]); setAnswers({}); setCurrentIndex(0); onActiveChange?.(false); }} className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold disabled:opacity-40">Ya, keluar</button>
              </div>
            </div>
          </div>
        )}
        {showFinishDialog && (
          <div className="fixed inset-0 z-[110] bg-slate-950/60 flex items-center justify-center p-4" role="dialog" aria-modal="true">
            <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl space-y-4">
              <div className="flex items-center gap-2 text-emerald-700 font-extrabold"><CheckCircle2 className="w-5 h-5" /> Selesaikan latihan?</div>
              <p className="text-xs text-slate-600">Pastikan seluruh jawaban sudah diperiksa. Setelah dikirim, hasil latihan akan direkam.</p>
              <label className="flex items-start gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 cursor-pointer">
                <input type="checkbox" checked={finishConfirmed} onChange={(e) => setFinishConfirmed(e.target.checked)} className="mt-0.5 h-4 w-4 accent-emerald-600" />
                <span>Saya sudah memeriksa jawaban dan yakin ingin menyelesaikan latihan mandiri.</span>
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowFinishDialog(false)} className="px-4 py-2 rounded-xl border text-xs font-bold">Periksa lagi</button>
                <button type="button" disabled={!finishConfirmed || submitting} onClick={() => { setShowFinishDialog(false); void handleSubmitPractice(); }} className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold disabled:opacity-40">{submitting ? 'Menyimpan...' : 'Ya, selesaikan'}</button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase bg-emerald-50 text-emerald-800 px-2.5 py-0.5 rounded-full">
            <BookOpen className="w-3 h-3" /> Latihan Soal Mandiri • Tanpa Token
          </span>
          <h3 className="font-extrabold text-sm text-slate-900 mt-1">
            Paket Latihan Mandiri Sekolah ({school?.nama_sekolah || 'Sekolah Aktif'})
          </h3>
          <p className="text-[11px] text-slate-500">
            Menggunakan akun aktif <strong>{student?.nama_lengkap}</strong> (NISN {student?.nisn}) tanpa perlu mengisi ulang data murid.
          </p>
        </div>

        <button
          type="button"
          onClick={loadPracticeSchedules}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 font-bold text-slate-700"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Muat Ulang</span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <p className="text-slate-400 py-8 text-center">Memeriksa jadwal latihan mandiri sekolah...</p>
      ) : disabledMessage ? (
        <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
          <Lock className="w-7 h-7 text-slate-400 mx-auto" />
          <p className="font-bold text-slate-800">{disabledMessage}</p>
          <p className="text-[11px] text-slate-500">
            Anda tetap dapat mengerjakan <strong>Menu Test</strong> (bertoken), <strong>Drill</strong> (10 soal adaptif), dan membaca <strong>Materi Fokus</strong>.
          </p>
        </div>
      ) : (() => {
        const visibleSchedules = hideEnglish
          ? schedules.filter((sch) => !isEnglishMapel(sch?.mapel))
          : schedules;
        if (visibleSchedules.length === 0) {
          return (
            <div className="p-6 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center space-y-1.5">
              <Sparkles className="w-6 h-6 text-slate-400 mx-auto" />
              <p className="font-bold text-slate-700">Belum Ada Jadwal Latihan Mandiri Aktif</p>
              <p className="text-[11px] text-slate-500">
                Sekolah Anda belum menerbitkan jadwal latihan mandiri (10–30 soal) untuk hari ini. Anda dapat berlatih lewat menu <strong>Drill</strong>.
              </p>
            </div>
          );
        }
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {visibleSchedules.map((sch) => {
            const done = myAttempts.find((a) => a.schedule_id === sch.id);
            return (
              <div
                key={sch.id}
                className="p-4 rounded-2xl border border-slate-200 hover:border-emerald-300 bg-slate-50/70 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                      Tanpa Token • {sch.question_count} Soal
                    </span>
                    {done && (
                      <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-bold text-[10px]">
                        Sudah Dikerjakan • Skor {done.score_percentage}%
                      </span>
                    )}
                  </div>
                  <p className="font-extrabold text-sm text-slate-900">{sch.title}</p>
                  <p className="text-[11px] text-slate-600">
                    {sch.mapel} ({sch.jenjang}) • <Clock className="w-3 h-3 inline mr-0.5" /> {sch.duration_minutes} Menit
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Periode {sch.start_date} s.d. {sch.end_date}
                  </p>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={startingId === sch.id}
                    onClick={() => handleStartPractice(sch)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-white transition ${
                      done
                        ? 'bg-[#1868DB] hover:bg-blue-700'
                        : 'bg-emerald-600 hover:bg-emerald-700'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>
                      {startingId === sch.id
                        ? 'Menyiapkan Soal...'
                        : done
                        ? 'Latih Ulang'
                        : 'Mulai Latihan'}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
          </div>
        );
      })()}
    </div>
  );
};
