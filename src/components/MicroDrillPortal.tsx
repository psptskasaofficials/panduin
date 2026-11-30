import React, { useState, useEffect } from 'react';
import { Sparkles, HelpCircle, Star, ArrowRight, CheckCircle2, XCircle, RotateCcw } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface MicroDrillPortalProps {
  student: any;
}

const DrillStimulusBox: React.FC<{ type: string; data: any }> = ({ type, data }) => {
  if (!data || type === 'none') return null;

  if (type === 'text' || type === 'teks') {
    return (
      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
        {data.title && <p className="font-extrabold text-slate-900">{data.title}</p>}
        <p className="text-slate-700 leading-relaxed">{data.body}</p>
      </div>
    );
  }

  if (type === 'table' || type === 'tabel_json') {
    const headers: string[] = data.headers || [];
    const rows: string[][] = data.rows || [];
    return (
      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2 overflow-x-auto">
        {data.title && <p className="font-extrabold text-slate-900">{data.title}</p>}
        <table className="w-full border-collapse border border-slate-200 bg-white text-left">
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
      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2.5">
        {data.title && <p className="font-extrabold text-slate-900">{data.title}</p>}
        <div className="space-y-2 bg-white p-3 rounded-lg border border-slate-200">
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

export const MicroDrillPortal: React.FC<MicroDrillPortalProps> = ({ student }) => {
  const [mapel, setMapel] = useState<'Bahasa Indonesia' | 'Matematika'>('Bahasa Indonesia');
  const [questions, setQuestions] = useState<any[]>([]);
  const [targetLevel, setTargetLevel] = useState<string>('level_0');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedSingle, setSelectedSingle] = useState<number | null>(null);
  const [selectedMcma, setSelectedMcma] = useState<number[]>([]);
  const [selectedCat, setSelectedCat] = useState<Record<number, boolean>>({});
  const [showHint, setShowHint] = useState(false);
  const [checked, setChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [totalStars, setTotalStars] = useState(0);
  const [loading, setLoading] = useState(false);

  const resetQuestionState = () => {
    setSelectedSingle(null);
    setSelectedMcma([]);
    setSelectedCat({});
    setShowHint(false);
    setChecked(false);
    setIsCorrect(false);
  };

  const loadDrill = async () => {
    if (!student?.nisn) return;
    setLoading(true);
    setCurrentIndex(0);
    setTotalStars(0);
    resetQuestionState();
    try {
      const { data, error } = await supabase.rpc('student_get_drill_questions', {
        p_nisn: student.nisn,
        p_mapel: mapel,
      });
      if (error) throw error;
      if (data?.success) {
        setTargetLevel(data.target_level || 'level_0');
        setQuestions(data.questions || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDrill();
  }, [student?.nisn, mapel]);

  const currentQ = questions[currentIndex];

  const handleCheckAnswer = async () => {
    if (!currentQ) return;
    let correct = false;

    if (currentQ.question_type === 'pg_tunggal') {
      correct = selectedSingle === Number(currentQ.correct_answer);
    } else if (currentQ.question_type === 'pgk_mcma') {
      const ans = [...(currentQ.correct_answer || [])].sort().join(',');
      const usr = [...selectedMcma].sort().join(',');
      correct = ans === usr;
    } else if (currentQ.question_type === 'pgk_kategori') {
      const expected: boolean[] = currentQ.correct_answer || [];
      correct = expected.every((val, i) => selectedCat[i] === val);
    }

    setIsCorrect(correct);
    setChecked(true);
    if (correct) setTotalStars((s) => s + 2);

    await supabase.rpc('student_submit_drill_attempt', {
      p_nisn: student.nisn,
      p_question_id: currentQ.id,
      p_mapel: mapel,
      p_level_code: currentQ.level_code,
      p_is_correct: correct,
    });
  };

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase bg-cyan-50 text-cyan-800 px-2.5 py-0.5 rounded-full">
            <Sparkles className="w-3 h-3" /> Latihan Drill Mandiri (Tanpa Token Resmi)
          </span>
          <h3 className="font-extrabold text-sm text-slate-900 mt-1">
            Penguatan Kompetensi • Target Level: {targetLevel.toUpperCase()}
          </h3>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold">
            <button
              type="button"
              onClick={() => setMapel('Bahasa Indonesia')}
              className={`px-3 py-1.5 rounded-lg ${
                mapel === 'Bahasa Indonesia' ? 'bg-white text-[#1D63DC] shadow-2xs' : 'text-slate-600'
              }`}
            >
              B. Indonesia
            </button>
            <button
              type="button"
              onClick={() => setMapel('Matematika')}
              className={`px-3 py-1.5 rounded-lg ${
                mapel === 'Matematika' ? 'bg-white text-[#1D63DC] shadow-2xs' : 'text-slate-600'
              }`}
            >
              Matematika
            </button>
          </div>

          <div className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 font-extrabold text-xs">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
            <span>{totalStars}</span>
          </div>
        </div>
      </div>

      {loading ? (
        <p className="text-xs text-slate-400 py-8 text-center">Menyiapkan soal latihan adaptif...</p>
      ) : questions.length === 0 ? (
        <div className="p-6 text-center text-xs text-slate-500 space-y-2">
          <p>Belum ada soal latihan drill yang tersedia untuk mata uji ini.</p>
          <button
            type="button"
            onClick={loadDrill}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 font-bold text-slate-700"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Muat Ulang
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
              <strong>Petunjuk Belajar:</strong> {currentQ.hint_text}
            </div>
          )}

          {currentQ.stimulus_type && currentQ.stimulus_type !== 'none' && (
            <DrillStimulusBox type={currentQ.stimulus_type} data={currentQ.stimulus_data} />
          )}

          <p className="text-sm font-bold text-slate-900">{currentQ.question_text}</p>

          <div className="space-y-2">
            {(currentQ.options_json || []).map((opt: string, idx: number) => (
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
                <span>{opt}</span>
                {currentQ.question_type === 'pgk_kategori' && (
                  <div className="flex gap-1.5">
                    {[true, false].map((val) => (
                      <button
                        key={String(val)}
                        type="button"
                        disabled={checked}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedCat((prev) => ({ ...prev, [idx]: val }));
                        }}
                        className={`px-2.5 py-1 rounded-lg font-bold text-[11px] border ${
                          selectedCat[idx] === val
                            ? 'bg-[#1D63DC] text-white border-[#1D63DC]'
                            : 'bg-white text-slate-600 border-slate-300'
                        }`}
                      >
                        {val ? 'Benar' : 'Salah'}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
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
              {currentQ.explanation_text && <p>{currentQ.explanation_text}</p>}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            {!checked ? (
              <button
                type="button"
                onClick={handleCheckAnswer}
                className="px-5 py-2.5 rounded-xl bg-[#1D63DC] text-white font-bold text-xs"
              >
                Periksa Jawaban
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
                onClick={loadDrill}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-slate-800 text-white font-bold text-xs"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Latihan Paket Baru
              </button>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
};
