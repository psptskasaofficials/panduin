import React, { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  ShieldAlert,
  BookOpen,
  Award,
  Send,
  X
} from 'lucide-react';
import { supabase } from '../lib/supabase';

interface StudentExamPortalProps {
  student: any;
  mapel: 'Bahasa Indonesia' | 'Matematika';
  tokenCode: string;
  onComplete: () => void;
  onCancel: () => void;
}

const LEVEL_LABELS: Record<string, string> = {
  intervensi: 'Intervensi',
  level_0: 'Level 0',
  level_1_2: 'Level 1–2',
  cakap: 'Cakap',
  mahir: 'Mahir',
};

const ExamStimulusViewer: React.FC<{ type: string; content: any }> = ({ type, content }) => {
  if (!content || !type || type === 'none') return null;

  if (type === 'text' || type === 'teks') {
    const title = typeof content === 'object' ? content.title : null;
    const body = typeof content === 'string' ? content : content.body || content.text || '';
    if (!title && !body) return null;

    return (
      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-800 space-y-2">
        {title && <h4 className="font-extrabold text-slate-900">{title}</h4>}
        <p className="leading-relaxed whitespace-pre-line">{body}</p>
      </div>
    );
  }

  if (type === 'table' || type === 'tabel_json') {
    const headers: string[] = content.headers || [];
    const rows: string[][] = content.rows || [];
    return (
      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2 overflow-x-auto">
        {content.title && <h4 className="font-extrabold text-sm text-slate-900">{content.title}</h4>}
        <table className="w-full border-collapse border border-slate-300 bg-white text-left">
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
      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-3">
        {content.title && <h4 className="font-extrabold text-sm text-slate-900">{content.title}</h4>}
        <div className="space-y-2.5 bg-white p-3.5 rounded-xl border border-slate-200">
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
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-[#1D63DC] rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (type === 'gambar_url' && content.url) {
    return (
      <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
        {content.title && <p className="font-bold text-xs text-slate-800">{content.title}</p>}
        <img src={content.url} alt={content.title || 'Ilustrasi Soal'} className="max-h-64 rounded-xl mx-auto" />
      </div>
    );
  }

  return null;
};

export const StudentExamPortal: React.FC<StudentExamPortalProps> = ({
  student,
  mapel,
  tokenCode,
  onComplete,
  onCancel,
}) => {
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Simpan jawaban semua nomor berdasarkan question.id
  const [answersMap, setAnswersMap] = useState<Record<string, any>>({});
  const [resultSummary, setResultSummary] = useState<{
    finalLevel: string;
    scorePct: number;
    correctCount: number;
    totalCount: number;
  } | null>(null);

  useEffect(() => {
    const loadExamQuestions = async () => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const { data, error } = await supabase.rpc('student_get_official_exam_questions', {
          p_nisn: student.nisn,
          p_mapel: mapel,
        });

        if (error) throw error;
        if (!data?.success) {
          setErrorMsg(data?.message || 'Gagal memuat paket soal resmi.');
          return;
        }

        setQuestions(data.questions || []);
        setCurrentIndex(0);
      } catch (err: any) {
        setErrorMsg(err.message || 'Terjadi kesalahan saat mengambil soal.');
      } finally {
        setLoading(false);
      }
    };

    loadExamQuestions();
  }, [student?.nisn, mapel]);

  const evaluateQuestion = (q: any, userAns: any): boolean => {
    if (userAns === undefined || userAns === null) return false;
    if (q.question_type === 'pg_tunggal') {
      return Number(userAns) === Number(q.correct_answer);
    }
    if (q.question_type === 'pgk_mcma') {
      const expected = [...(q.correct_answer || [])].map(Number).sort().join(',');
      const actual = [...(userAns || [])].map(Number).sort().join(',');
      return expected.length > 0 && expected === actual;
    }
    if (q.question_type === 'pgk_kategori') {
      const expected: boolean[] = q.correct_answer || [];
      return (
        expected.length > 0 &&
        expected.every((val, idx) => Boolean(userAns?.[idx]) === Boolean(val) && userAns?.[idx] !== undefined)
      );
    }
    return false;
  };

  // Perhitungan 5 Level Kesiapan dengan Mastery Gate Berjenjang
  const computeMasteryLevel = (auditList: any[]): string => {
    const byLevel: Record<string, { total: number; correct: number }> = {
      intervensi: { total: 0, correct: 0 },
      level_0: { total: 0, correct: 0 },
      level_1_2: { total: 0, correct: 0 },
      cakap: { total: 0, correct: 0 },
      mahir: { total: 0, correct: 0 },
    };

    for (const item of auditList) {
      const lv = byLevel[item.level_code] ? item.level_code : 'level_0';
      byLevel[lv].total += 1;
      if (item.is_correct) byLevel[lv].correct += 1;
    }

    const pass = (lv: string) =>
      byLevel[lv].total === 0 || byLevel[lv].correct >= Math.ceil(byLevel[lv].total * 0.5);

    if (!pass('intervensi')) return 'intervensi';
    if (!pass('level_0')) return 'level_0';
    if (!pass('level_1_2')) return 'level_1_2';
    if (!pass('cakap')) return 'cakap';
    return pass('mahir') && byLevel.mahir.correct > 0 ? 'mahir' : 'cakap';
  };

  const handleSubmitExam = async () => {
    if (questions.length === 0) return;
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
        const isCorrect = evaluateQuestion(q, userAns);
        return {
          no: i + 1,
          question_id: q.id,
          level_code: q.level_code,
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

      setResultSummary({
        finalLevel,
        scorePct,
        correctCount,
        totalCount: questions.length,
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal menyelesaikan ujian resmi.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-xs text-slate-500">
        Memuat seluruh paket soal diagnosis resmi {mapel}...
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

  // TAMPILAN RINGKASAN SETELAH SELESAI & TOKEN TERKUNCI
  if (resultSummary) {
    return (
      <div className="bg-white rounded-2xl p-6 border border-emerald-200 shadow-2xs max-w-xl mx-auto text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
          <Award className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <span className="inline-block px-3 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-extrabold text-[11px]">
            Tes Resmi Selesai • Token Terkunci (1x Pakai)
          </span>
          <h3 className="font-extrabold text-lg text-slate-900">
            Pemetaan {mapel} Berhasil Disimpan
          </h3>
          <p className="text-xs text-slate-500">
            Capaian kesiapan belajar Anda telah diteruskan ke Guru dan Orang Tua.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 text-left bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs">
          <div>
            <span className="text-slate-500 block">Tingkat Kesiapan</span>
            <strong className="text-sm text-[#1D63DC]">
              {LEVEL_LABELS[resultSummary.finalLevel] || resultSummary.finalLevel}
            </strong>
          </div>
          <div>
            <span className="text-slate-500 block">Ketepatan Jawaban</span>
            <strong className="text-sm text-slate-900">
              {resultSummary.correctCount} / {resultSummary.totalCount} Butir ({resultSummary.scorePct}%)
            </strong>
          </div>
        </div>

        <button
          type="button"
          onClick={onComplete}
          className="w-full py-3 rounded-xl bg-[#1D63DC] hover:bg-blue-700 text-white font-bold text-xs"
        >
          Selesai &amp; Kembali ke Beranda Murid
        </button>
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  const currentAns = answersMap[currentQ.id];
  const answeredCount = Object.keys(answersMap).length;

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-5">
      {/* Navigasi Nomor Soal (Semua Butir Terload) */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2 text-xs">
          <BookOpen className="w-4 h-4 text-[#1D63DC]" />
          <span className="font-extrabold text-slate-900">
            Soal {currentIndex + 1} dari {questions.length}
          </span>
          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-bold text-[10px]">
            Terjawab: {answeredCount}/{questions.length}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {questions.map((q, idx) => {
            const isAnswered = answersMap[q.id] !== undefined;
            const isCurrent = idx === currentIndex;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className={`w-7 h-7 rounded-lg text-xs font-extrabold transition ${
                  isCurrent
                    ? 'bg-[#1D63DC] text-white ring-2 ring-blue-200'
                    : isAnswered
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Stimulus Teks Bacaan / Tabel / Grafik */}
      {currentQ.stimulus_type && currentQ.stimulus_type !== 'none' && (
        <ExamStimulusViewer
          type={currentQ.stimulus_type}
          content={currentQ.stimulus_content}
        />
      )}

      {/* Pertanyaan Soal */}
      <div className="space-y-3">
        <p className="text-sm sm:text-base font-bold text-slate-900 leading-relaxed">
          {currentQ.question_text}
        </p>

        <div className="space-y-2.5">
          {(currentQ.options_json || []).map((opt: string, idx: number) => {
            const isSingleSelected =
              currentQ.question_type === 'pg_tunggal' && Number(currentAns) === idx;
            const isMcmaSelected =
              currentQ.question_type === 'pgk_mcma' &&
              Array.isArray(currentAns) &&
              currentAns.includes(idx);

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
                className={`p-3.5 rounded-xl border text-xs sm:text-sm flex items-center justify-between gap-3 cursor-pointer transition ${
                  isSingleSelected || isMcmaSelected
                    ? 'border-[#1D63DC] bg-blue-50/80 font-bold text-slate-900'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                }`}
              >
                <div className="flex items-center gap-3">
                  {currentQ.question_type !== 'pgk_kategori' && (
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 ${
                        isSingleSelected || isMcmaSelected
                          ? 'bg-[#1D63DC] text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {String.fromCharCode(65 + idx)}
                    </span>
                  )}
                  <span>{opt}</span>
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
                              ? 'bg-[#1D63DC] text-white border-[#1D63DC]'
                              : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {val ? 'Benar' : 'Salah'}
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

      {/* Tombol Navigasi Bawah & Kumpulkan */}
      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={currentIndex === 0}
          onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 disabled:opacity-40 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Sebelumnya</span>
        </button>

        <div className="flex items-center gap-2">
          {currentIndex + 1 < questions.length ? (
            <button
              type="button"
              onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#1D63DC] hover:bg-blue-700 text-white text-xs font-bold"
            >
              <span>Berikutnya</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmitExam}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-2xs"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{submitting ? 'Menyimpan...' : 'Kumpulkan & Kunci Hasil'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
