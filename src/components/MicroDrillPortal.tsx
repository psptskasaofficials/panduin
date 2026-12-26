import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  HelpCircle,
  Star,
  ArrowRight,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Award,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  type AuditAnswerItem,
  buildCognitiveAnalysis,
  evaluateQuestionAnswer,
} from '../lib/cognitiveAnalysis';
import {
  buildDrillPackage,
  extractKategoriLabels,
  parseOptionContent,
  type NormalizedQuestion,
} from '../lib/questionPackage';
import { saveLatestDrillResult, type FocusMapel } from '../lib/focusMaterials';
import { MathText } from './MathText';
import { QuestionImage } from './QuestionImage';
import { StudentRankBadge } from './StudentRankBadge';
import { isEnglishHiddenForStudent, maskLevelTermsForStudent } from '../lib/studentRank';

interface MicroDrillPortalProps {
  student: any;
  studentSessionToken: string | null;
  schoolJenjang?: string;
  initialMapel?: FocusMapel;
  onDrillComplete?: (summary: { total_attempts: number; correct_attempts: number; total_stars: number }) => void;
}

const DrillStimulusBox: React.FC<{ type: string; data: any }> = ({ type, data }) => {
  if (!data || type === 'none') return null;

  if (type === 'text' || type === 'teks') {
    const body = typeof data === 'string' ? data : data.body || data.text || '';
    const imgUrl = typeof data === 'object' ? data.image_url || data.gambar_url || data.url : '';
    const extraImages: string[] = Array.isArray(data?.extra_images) ? data.extra_images : [];
    const allImgs = [imgUrl, ...extraImages].filter(Boolean);
    return (
      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
        {data.title && <p className="font-extrabold text-slate-900"><MathText text={data.title} /></p>}
        {allImgs.map((src, i) => (
          <QuestionImage
            key={i}
            src={src}
            alt={data.title ? `${data.title} (${i + 1})` : `Ilustrasi Latihan ${i + 1}`}
            className="max-h-60 max-w-full rounded-xl mx-auto border border-slate-200 bg-white p-1 object-contain"
          />
        ))}
        {body && <p className="text-slate-700 leading-relaxed whitespace-pre-line"><MathText text={body} /></p>}
      </div>
    );
  }

  if (type === 'gambar_url' && (data.url || data.gambar_url || data.image_url)) {
    const src = data.url || data.gambar_url || data.image_url;
    const extraImages: string[] = Array.isArray(data?.extra_images) ? data.extra_images : [];
    const allImgs = [src, ...extraImages].filter(Boolean);
    return (
      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2 text-center">
        {data.title && <p className="font-extrabold text-slate-900"><MathText text={data.title} /></p>}
        {allImgs.map((u, i) => (
          <QuestionImage
            key={i}
            src={u}
            alt={data.title ? `${data.title} (${i + 1})` : `Ilustrasi Latihan ${i + 1}`}
            className="max-h-64 max-w-full rounded-xl mx-auto border border-slate-200 bg-white p-1 object-contain"
          />
        ))}
        {data.caption && <p className="text-xs text-slate-500"><MathText text={data.caption} /></p>}
      </div>
    );
  }

  if (type === 'table' || type === 'tabel_json') {
    const headers: string[] = data.headers || [];
    const rows: string[][] = data.rows || [];
    return (
      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2 overflow-x-auto">
        {data.title && <p className="font-extrabold text-slate-900"><MathText text={data.title} /></p>}
        <table className="w-full border-collapse border border-slate-200 bg-white text-left">
          <thead>
            <tr className="bg-slate-100">
              {headers.map((h, i) => (
                <th key={i} className="p-2 border border-slate-200 font-bold text-slate-800">
                  <MathText text={h} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, ri) => (
              <tr key={ri}>
                {r.map((cell, ci) => (
                  <td key={ci} className="p-2 border border-slate-200 text-slate-700">
                    <MathText text={cell} />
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
      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2.5">
        {data.title && <p className="font-extrabold text-slate-900"><MathText text={data.title} /></p>}
        <div className="space-y-2 bg-white p-3 rounded-lg border border-slate-200">
          {bars.map((b, i) => {
            const pct = Math.round(((Number(b.value) || 0) / maxVal) * 100);
            return (
              <div key={i} className="space-y-0.5">
                <div className="flex justify-between text-xs font-semibold text-slate-700">
                  <span><MathText text={b.label} /></span>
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

export const MicroDrillPortal: React.FC<MicroDrillPortalProps> = ({
  student,
  studentSessionToken,
  schoolJenjang,
  initialMapel,
  onDrillComplete,
}) => {
  const hideEnglish = isEnglishHiddenForStudent(schoolJenjang, student?.jenjang);
  const safeInitialMapel: 'Bahasa Indonesia' | 'Matematika' | 'Bahasa Inggris' =
    hideEnglish && initialMapel === 'Bahasa Inggris'
      ? 'Bahasa Indonesia'
      : initialMapel || 'Bahasa Indonesia';

  const [mapel, setMapel] = useState<'Bahasa Indonesia' | 'Matematika' | 'Bahasa Inggris'>(
    safeInitialMapel
  );

  useEffect(() => {
    if (initialMapel) {
      if (hideEnglish && initialMapel === 'Bahasa Inggris') {
        setMapel('Bahasa Indonesia');
      } else {
        setMapel(initialMapel);
      }
    }
  }, [initialMapel, hideEnglish]);

  const effectiveMapel: 'Bahasa Indonesia' | 'Matematika' | 'Bahasa Inggris' =
    hideEnglish && mapel === 'Bahasa Inggris' ? 'Bahasa Indonesia' : mapel;
  const [questions, setQuestions] = useState<NormalizedQuestion[]>([]);
  const [targetLevel, setTargetLevel] = useState<string>('level_0');
  const [sessionNonce, setSessionNonce] = useState<number>(1);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedSingle, setSelectedSingle] = useState<number | null>(null);
  const [selectedMcma, setSelectedMcma] = useState<number[]>([]);
  const [selectedCat, setSelectedCat] = useState<Record<number, boolean>>({});
  const [showHint, setShowHint] = useState(false);
  const [checked, setChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [totalStars, setTotalStars] = useState(0);
  const [drillAudit, setDrillAudit] = useState<AuditAnswerItem[]>([]);
  const [drillCompleted, setDrillCompleted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingAnswer, setCheckingAnswer] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [answerError, setAnswerError] = useState<string | null>(null);

  const resetQuestionState = () => {
    setSelectedSingle(null);
    setSelectedMcma([]);
    setSelectedCat({});
    setShowHint(false);
    setChecked(false);
    setIsCorrect(false);
    setAnswerError(null);
  };

  const loadDrill = async (nonceOverride?: number) => {
    if (!student?.nisn) return;
    const activeNonce = nonceOverride ?? sessionNonce;
    setLoading(true);
    setLoadError(null);
    setCurrentIndex(0);
    setTotalStars(0);
    setDrillAudit([]);
    setDrillCompleted(false);
    resetQuestionState();

    const studentDefaultLevel =
      effectiveMapel === 'Bahasa Indonesia'
        ? student.active_level_bindo || 'level_0'
        : effectiveMapel === 'Bahasa Inggris'
        ? student.active_level_bing || 'level_0'
        : student.active_level_mtk || 'level_0';

    try {
      if (!studentSessionToken) {
        throw new Error('Sesi aman murid tidak tersedia. Silakan keluar lalu masuk kembali untuk melanjutkan Drill.');
      }
      const { data, error } = await supabase.rpc('student_get_drill_questions_secure', {
        p_student_session_token: studentSessionToken,
        p_mapel: effectiveMapel,
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.message || 'Paket Drill belum dapat dimuat.');
      const resolvedLevel = data?.target_level || studentDefaultLevel;
      const rawList = data?.success && Array.isArray(data.questions) ? data.questions : [];
      const packaged = buildDrillPackage(rawList, {
        nisn: student.nisn,
        mapel: effectiveMapel,
        targetLevel: resolvedLevel,
        sessionNonce: activeNonce,
        targetCount: 10,
        jenjang: schoolJenjang || student?.jenjang,
      });
      setTargetLevel(resolvedLevel);
      setQuestions(packaged);
    } catch (err) {
      console.error(err);
      // A network/RPC failure is not permission to substitute grade-agnostic local questions.
      setLoadError(err instanceof Error ? err.message : 'Tidak dapat memuat paket latihan dari server. Periksa koneksi lalu coba lagi.');
      setTargetLevel(studentDefaultLevel);
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDrill();
  }, [student?.nisn, studentSessionToken, effectiveMapel]);

  const currentQ = questions[currentIndex];

  const handleCheckAnswer = async () => {
    if (!currentQ || checked || checkingAnswer) return;

    const userAns =
      currentQ.question_type === 'pg_tunggal'
        ? selectedSingle
        : currentQ.question_type === 'pgk_mcma'
        ? selectedMcma
        : selectedCat;

    const hasAnswer =
      currentQ.question_type === 'pg_tunggal'
        ? Number.isInteger(selectedSingle)
        : currentQ.question_type === 'pgk_mcma'
        ? selectedMcma.length > 0
        : currentQ.question_type === 'pgk_kategori'
        ? Object.keys(selectedCat).length === (currentQ.options_json || []).length &&
          Object.values(selectedCat).every((value) => typeof value === 'boolean')
        : false;

    if (!hasAnswer) {
      setAnswerError('Pilih jawaban untuk semua pernyataan sebelum memeriksa.');
      return;
    }

    setCheckingAnswer(true);
    setAnswerError(null);
    try {
      let correct: boolean;
      let earnedStars = 0;

      if (currentQ.db_question_id) {
        if (!studentSessionToken) {
          throw new Error('Sesi aman murid telah berakhir. Silakan masuk kembali sebelum mengirim jawaban.');
        }
        const { data, error } = await supabase.rpc('student_submit_drill_attempt_secure', {
          p_student_session_token: studentSessionToken,
          p_question_id: currentQ.db_question_id,
          p_mapel: effectiveMapel,
          p_level_code: currentQ.level_code,
          p_user_answer: userAns,
        });
        if (error) throw error;
        if (!data?.success) throw new Error(data?.message || 'Jawaban belum dapat diperiksa.');
        correct = Boolean(data.is_correct);
        earnedStars = Number(data.stars_earned) || 0;
      } else {
        // Starter questions are bundled with the app; their answer keys are not database records.
        correct = evaluateQuestionAnswer(currentQ, userAns);
        earnedStars = correct ? 2 : 0;
      }

      setIsCorrect(correct);
      setChecked(true);
      if (earnedStars > 0) setTotalStars((s) => s + earnedStars);
      setDrillAudit((prev) => [
        ...prev,
        {
          no: currentIndex + 1,
          question_id: currentQ.db_question_id || currentQ.id,
          elemen: currentQ.elemen,
          sub_elemen: currentQ.sub_elemen,
          level_code: currentQ.level_code,
          question_type: currentQ.question_type,
          competency: currentQ.competency_indicator,
          user_answer: userAns,
          is_correct: correct,
        },
      ]);
    } catch (err: any) {
      setAnswerError(err?.message || 'Jawaban belum dapat diperiksa. Periksa koneksi lalu coba kembali.');
    } finally {
      setCheckingAnswer(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <span className="inline-flex items-center gap-1 text-xs font-extrabold uppercase bg-cyan-50 text-cyan-800 px-2.5 py-0.5 rounded-full">
            <Sparkles className="w-3 h-3" /> Menu Drill Adaptif • {questions.length} Soal Tersedia
          </span>
          <h3 className="font-extrabold text-sm text-slate-900 mt-1 flex flex-wrap items-center gap-2">
            <span>Penguatan Kompetensi • Target Rank:</span>
            <StudentRankBadge level={targetLevel} size="sm" />
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex flex-wrap bg-slate-100 p-1 rounded-xl text-xs font-bold gap-0.5">
            <button
              type="button"
              onClick={() => setMapel('Bahasa Indonesia')}
              className={`px-3 py-1.5 rounded-lg ${
                effectiveMapel === 'Bahasa Indonesia' ? 'bg-white text-[#1D63DC] shadow-2xs' : 'text-slate-600'
              }`}
            >
              B. Indonesia
            </button>
            <button
              type="button"
              onClick={() => setMapel('Matematika')}
              className={`px-3 py-1.5 rounded-lg ${
                effectiveMapel === 'Matematika' ? 'bg-white text-[#1D63DC] shadow-2xs' : 'text-slate-600'
              }`}
            >
              Matematika
            </button>
            {!hideEnglish && (
              <button
                type="button"
                onClick={() => setMapel('Bahasa Inggris')}
                className={`px-3 py-1.5 rounded-lg ${
                  effectiveMapel === 'Bahasa Inggris' ? 'bg-white text-[#1D63DC] shadow-2xs' : 'text-slate-600'
                }`}
              >
                B. Inggris
              </button>
            )}
          </div>

          <div className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 font-extrabold text-xs">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
            <span>{totalStars}</span>
          </div>
        </div>
      </div>

      {answerError && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{answerError}</div>}

      {loading ? (
        <p className="text-xs text-slate-400 py-8 text-center">Menyiapkan soal latihan adaptif sesuai jenjang dan level...</p>
      ) : drillCompleted ? (
        (() => {
          const drillAnalysis = buildCognitiveAnalysis({
            mapel: effectiveMapel,
            auditList: drillAudit,
            // A micro-drill is targeted at one selected mastery level, not a full sequential diagnostic.
            // Keep its displayed level anchored to that target instead of inferring lower untested levels.
            finalLevel: targetLevel,
          });
          return (
            <div className="p-5 rounded-2xl bg-slate-50 border border-emerald-200 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                    <Award className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900">
                      Sesi Drill {drillAudit.length} Soal Selesai!
                    </h4>
                    <p className="text-xs text-slate-600">
                      Ketepatan: <strong>{drillAnalysis.correctCount} / {drillAnalysis.totalCount}</strong> ({drillAnalysis.scorePct}%) • +{totalStars} Bintang
                    </p>
                  </div>
                </div>
                <StudentRankBadge level={drillAnalysis.finalLevel} size="sm" />
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-blue-200 space-y-2 text-xs">
                <p className="font-extrabold text-[#1D63DC] flex items-center gap-1.5 text-xs">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Analisis Belajar Sederhana:</span>
                </p>
                <p className="text-slate-800 leading-relaxed">
                  {maskLevelTermsForStudent(drillAnalysis.studentSimple.message)}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950">
                    <span className="font-extrabold block mb-0.5">Yang Sudah Bagus:</span>
                    <span>{maskLevelTermsForStudent(drillAnalysis.studentSimple.strengthText)}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950">
                    <span className="font-extrabold block mb-0.5">Fokus Latihan Berikutnya:</span>
                    <span>{maskLevelTermsForStudent(drillAnalysis.studentSimple.nextFocusText)}</span>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    const nextNonce = sessionNonce + 1;
                    setSessionNonce(nextNonce);
                    loadDrill(nextNonce);
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#1D63DC] hover:bg-blue-700 text-white font-bold text-xs"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Latihan Paket Baru ({questions.length} Soal)
                </button>
              </div>
            </div>
          );
        })()
      ) : questions.length === 0 ? (
        <div className="p-6 text-center text-xs text-slate-500 space-y-2">
          <p>{loadError || 'Belum ada soal latihan drill yang tersedia untuk mata uji ini.'}</p>
          <button
            type="button"
            onClick={() => loadDrill()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 font-bold text-slate-700"
          >
            <RotateCcw className="w-3.5 h-3.5" /> {loadError ? 'Coba Lagi' : 'Muat Ulang'}
          </button>
        </div>
      ) : currentQ ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              Latihan <strong>{currentIndex + 1}</strong> dari <strong>{questions.length}</strong>
            </span>
            {currentQ.hint_text && (
              <button
                type="button"
                onClick={() => setShowHint((h) => !h)}
                className="inline-flex items-center gap-1 font-bold text-amber-700 hover:underline"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                {showHint ? 'Sembunyikan Petunjuk' : 'Butuh Petunjuk?'}
              </button>
            )}
          </div>

          {showHint && currentQ.hint_text && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
              <strong>Petunjuk Belajar:</strong> <MathText text={currentQ.hint_text} />
            </div>
          )}

          {currentQ.stimulus_type && currentQ.stimulus_type !== 'none' && (
            <DrillStimulusBox type={currentQ.stimulus_type} data={currentQ.stimulus_data} />
          )}

          <p className="text-sm font-bold text-slate-900">
            <MathText text={currentQ.question_text} />
          </p>

          <div className="space-y-2">
            {(currentQ.options_json || []).map((opt: string, idx: number) => {
              const parsedOpt = parseOptionContent(opt);
              const [catTrueLabel, catFalseLabel] = extractKategoriLabels(currentQ);
              return (
                <div
                  key={idx}
                  onClick={() => {
                    if (checked) return;
                    if (currentQ.question_type === 'pg_tunggal') setSelectedSingle(idx);
                    if (currentQ.question_type === 'pgk_mcma') {
                      setSelectedMcma((prev) =>
                        prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
                      );
                    }
                  }}
                  className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-3 cursor-pointer transition ${
                    currentQ.question_type === 'pg_tunggal' && selectedSingle === idx
                      ? 'border-[#1D63DC] bg-blue-50 font-bold'
                      : currentQ.question_type === 'pgk_mcma' && selectedMcma.includes(idx)
                      ? 'border-[#1D63DC] bg-blue-50 font-bold'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="space-y-1.5">
                    {parsedOpt.text && (
                      <span>
                        <MathText text={parsedOpt.text} />
                      </span>
                    )}
                    {parsedOpt.images.map((imgSrc, imgIdx) => (
                      <QuestionImage
                        key={imgIdx}
                        src={imgSrc}
                        alt={`Gambar opsi ${idx + 1}`}
                        className="max-h-36 max-w-full rounded-lg border border-slate-200 bg-white p-1 object-contain"
                      />
                    ))}
                  </div>
                  {currentQ.question_type === 'pgk_kategori' && (
                    <div className="flex gap-1.5 shrink-0">
                      {[true, false].map((val) => (
                        <button
                          key={String(val)}
                          type="button"
                          disabled={checked}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCat((prev) => ({ ...prev, [idx]: val }));
                          }}
                          className={`px-2.5 py-1 rounded-lg font-bold text-xs border ${
                            selectedCat[idx] === val
                              ? 'bg-[#1D63DC] text-white border-[#1D63DC]'
                              : 'bg-white text-slate-600 border-slate-300'
                          }`}
                        >
                          {val ? catTrueLabel : catFalseLabel}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {checked && (
            <div
              className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                isCorrect
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              <p className="font-extrabold flex items-center gap-1.5">
                {isCorrect ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Hebat! Jawabanmu Tepat (+2 Bintang)
                  </>
                ) : (
                  <>
                    <XCircle className="w-4 h-4 text-rose-600" /> Belum Tepat, Yuk Pelajari Pembahasannya
                  </>
                )}
              </p>
              {currentQ.explanation_text && <p><MathText text={currentQ.explanation_text} /></p>}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            {!checked ? (
              <button
                type="button"
                onClick={handleCheckAnswer}
                disabled={checkingAnswer || !(
                  currentQ.question_type === 'pg_tunggal'
                    ? Number.isInteger(selectedSingle)
                    : currentQ.question_type === 'pgk_mcma'
                    ? selectedMcma.length > 0
                    : currentQ.question_type === 'pgk_kategori'
                    ? Object.keys(selectedCat).length === (currentQ.options_json || []).length &&
                      Object.values(selectedCat).every((value) => typeof value === 'boolean')
                    : false
                )}
                className="px-5 py-2.5 rounded-xl bg-[#1D63DC] text-white font-bold text-xs disabled:opacity-60"
              >
                {checkingAnswer ? 'Memeriksa...' : 'Periksa Jawaban'}
              </button>
            ) : currentIndex + 1 < questions.length ? (
              <button
                type="button"
                onClick={() => {
                  setCurrentIndex((i) => i + 1);
                  resetQuestionState();
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs"
              >
                Soal Berikutnya <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  saveLatestDrillResult(student?.nisn, {
                    mapel: effectiveMapel,
                    targetLevel,
                    auditList: drillAudit,
                  });
                  setDrillCompleted(true);
                  onDrillComplete?.({ total_attempts: drillAudit.length, correct_attempts: drillAudit.filter((item) => item.is_correct).length, total_stars: totalStars });
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs"
              >
                <Award className="w-3.5 h-3.5" /> Lihat Hasil &amp; Analisis (10 Soal)
              </button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};
