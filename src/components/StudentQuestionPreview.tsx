import React from 'react';
import {
  BookOpen,
  CheckCircle2,
  XCircle,
  KeyRound,
  HelpCircle,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  UserCheck,
} from 'lucide-react';
import { StimulusRenderer } from './StimulusRenderer';
import { QuestionImage } from './QuestionImage';
import { MathText } from './MathText';
import { extractKategoriLabels, parseOptionContent } from '../lib/questionPackage';

export interface PreviewQuestionData {
  id?: string;
  mapel?: string;
  jenjang?: string;
  elemen?: string;
  sub_elemen?: string;
  level_code?: string;
  question_type?: 'pg_tunggal' | 'pgk_mcma' | 'pgk_kategori' | string;
  competency_indicator?: string;
  stimulus_type?: string;
  stimulus_data?: any;
  stimulus_content?: any;
  stimulus_payload?: any;
  question_text?: string;
  pertanyaan?: string;
  options_json?: any[];
  correct_answer?: any;
  hint_text?: string;
  explanation_text?: string;
}

interface StudentQuestionPreviewProps {
  question?: PreviewQuestionData | null;
  currentIndex: number;
  totalCount: number;
  onPrev: () => void;
  onNext: () => void;
  /** Mode Audit Monitoring Murid (opsional): jawaban yang dipilih/diisi murid */
  studentAnswer?: any;
  isStudentCorrect?: boolean;
  auditFallbackCompetency?: string;
  auditFallbackLevel?: string;
  auditFallbackType?: string;
  loading?: boolean;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function formatCorrectKeySummary(q: PreviewQuestionData): string {
  const qType = q.question_type || 'pg_tunggal';
  const ans = q.correct_answer;
  if (qType === 'pg_tunggal') {
    const idx = Number(ans);
    if (!Number.isNaN(idx) && idx >= 0) {
      return `Opsi ${OPTION_LETTERS[idx] || idx + 1}`;
    }
    return String(ans ?? '-');
  }
  if (qType === 'pgk_mcma') {
    const arr = Array.isArray(ans) ? ans.map(Number) : [];
    return arr.length > 0
      ? arr.map((i) => `Opsi ${OPTION_LETTERS[i] || i + 1}`).join(', ')
      : '-';
  }
  const [tLbl, fLbl] = extractKategoriLabels(q as any);
  const bools = Array.isArray(ans) ? ans : [];
  return bools.length > 0
    ? bools.map((v, i) => `Pernyataan ${i + 1}: ${v ? tLbl : fLbl}`).join(' • ')
    : '-';
}

function formatStudentAnswerSummary(qType: string, ans: any, q?: PreviewQuestionData | null): string {
  if (ans === null || ans === undefined) return 'Tidak dijawab';
  if (qType === 'pg_tunggal') {
    const idx = Number(ans);
    return !Number.isNaN(idx) && idx >= 0 ? `Opsi ${OPTION_LETTERS[idx] || idx + 1}` : String(ans);
  }
  if (qType === 'pgk_mcma') {
    const arr = Array.isArray(ans) ? ans.map(Number) : [];
    return arr.length > 0
      ? arr.map((i) => `Opsi ${OPTION_LETTERS[i] || i + 1}`).join(', ')
      : 'Tidak ada pilihan';
  }
  const [tLbl, fLbl] = q ? extractKategoriLabels(q as any) : ['Benar', 'Salah'];
  if (Array.isArray(ans)) {
    return ans.map((v, i) => `${i + 1}: ${v ? tLbl : fLbl}`).join(' • ');
  }
  if (typeof ans === 'object') {
    const entries = Object.entries(ans).sort((a, b) => Number(a[0]) - Number(b[0]));
    return entries.length > 0
      ? entries.map(([k, v]) => `${Number(k) + 1}: ${v ? tLbl : fLbl}`).join(' • ')
      : 'Belum diisi';
  }
  return String(ans);
}

/** Pratinjau soal versi murid (stimulus + opsi + kunci jawaban + pembahasan + opsional jawaban murid). */
export const StudentQuestionPreview: React.FC<StudentQuestionPreviewProps> = ({
  question,
  currentIndex,
  totalCount,
  onPrev,
  onNext,
  studentAnswer,
  isStudentCorrect,
  auditFallbackCompetency,
  auditFallbackLevel,
  auditFallbackType,
  loading = false,
}) => {
  const hasStudentAudit = studentAnswer !== undefined || typeof isStudentCorrect === 'boolean';
  const qType = question?.question_type || auditFallbackType || 'pg_tunggal';
  const levelCode = question?.level_code || auditFallbackLevel || '-';
  const stimType = (question?.stimulus_type || 'none') as any;
  const stimulusSources = [question?.stimulus_payload, question?.stimulus_data, question?.stimulus_content]
    .filter((value: any) => value && typeof value === 'object' && !Array.isArray(value));
  const stimPayload = stimulusSources.length
    ? Object.assign({}, ...stimulusSources)
    : question?.stimulus_content || question?.stimulus_data || question?.stimulus_payload || null;
  const hasStimulus = Boolean(stimPayload && stimType !== 'none');
  const options: any[] = Array.isArray(question?.options_json) ? question.options_json : [];
  const [catTrueLabel, catFalseLabel] = question ? extractKategoriLabels(question as any) : ['Benar', 'Salah'];

  const isOptionSelectedByStudent = (idx: number): boolean => {
    if (!hasStudentAudit || studentAnswer === undefined || studentAnswer === null) return false;
    if (qType === 'pg_tunggal') return Number(studentAnswer) === idx;
    if (qType === 'pgk_mcma') return Array.isArray(studentAnswer) && studentAnswer.map(Number).includes(idx);
    return false;
  };

  const getStudentKategoriChoice = (idx: number): boolean | undefined => {
    if (!hasStudentAudit || studentAnswer === undefined || studentAnswer === null) return undefined;
    if (Array.isArray(studentAnswer)) return studentAnswer[idx];
    if (typeof studentAnswer === 'object' && idx in studentAnswer) return Boolean(studentAnswer[idx]);
    return undefined;
  };

  const isOptionCorrectKey = (idx: number): boolean => {
    if (!question) return false;
    if (qType === 'pg_tunggal') return Number(question.correct_answer) === idx;
    if (qType === 'pgk_mcma') {
      return Array.isArray(question.correct_answer) && question.correct_answer.map(Number).includes(idx);
    }
    return false;
  };

  const getKeyKategoriChoice = (idx: number): boolean | undefined => {
    if (!question || !Array.isArray(question.correct_answer)) return undefined;
    return typeof question.correct_answer[idx] === 'boolean' ? question.correct_answer[idx] : undefined;
  };

  return (
    <div className="space-y-4 text-xs">
      {/* HEADER BUTIR VERSI MURID */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#1868DB] text-white font-extrabold">
            <span>Soal</span>
            <span className="px-1.5 py-0.5 rounded bg-white text-[#1868DB] font-mono">
              {currentIndex + 1}
            </span>
            <span className="text-blue-100 font-normal">dari {totalCount}</span>
          </span>

          <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-bold text-slate-700">
            {qType === 'pg_tunggal'
              ? 'Pilihan Ganda'
              : qType === 'pgk_mcma'
              ? 'PG Kompleks (Pilih > 1)'
              : 'PG Kompleks Kategori'}
          </span>

          <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 font-extrabold uppercase">
            {levelCode}
          </span>

          {question?.mapel && (
            <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-800 font-bold">
              {question.mapel}
            </span>
          )}
          {question?.elemen && (
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 font-semibold">
              {question.elemen}
            </span>
          )}
        </div>

        {hasStudentAudit && (
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-extrabold ${
              isStudentCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
            }`}
          >
            {isStudentCorrect ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5" /> Jawaban Murid Tepat
              </>
            ) : (
              <>
                <XCircle className="w-3.5 h-3.5" /> Jawaban Murid Perlu Penguatan
              </>
            )}
          </span>
        )}
      </div>

      {/* INDIKATOR KOMPETENSI */}
      {(question?.competency_indicator || auditFallbackCompetency) && (
        <div className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
          <strong className="text-slate-800">Indikator Kompetensi:</strong>{' '}
          {question?.competency_indicator || auditFallbackCompetency}
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-slate-500 font-medium">
          Memuat pratinjau butir soal dari Bank Soal...
        </div>
      ) : !question ? (
        <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 space-y-2">
          <p className="font-bold">Detail narasi butir soal tidak tersedia di Bank Soal aktif.</p>
          <p className="text-xs leading-relaxed">
            Butir ini berasal dari riwayat sesi sebelumnya atau variasi generator otomatis sehingga tidak lagi tertaut ke satu ID tetap di Bank Soal.
          </p>
          {hasStudentAudit && (
            <p className="text-xs font-semibold">
              Jawaban terekam murid: <span className="font-mono">{formatStudentAnswerSummary(qType, studentAnswer, null)}</span>
            </p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* PANEL STIMULUS VERSI MURID */}
          {hasStimulus && (
            <div className="lg:col-span-6 space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#1868DB] bg-blue-50 border border-blue-100 px-2.5 py-1 rounded-lg">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Konteks / Stimulus Soal</span>
              </div>
              <StimulusRenderer type={stimType} payload={stimPayload} />
            </div>
          )}

          {/* PANEL PERTANYAAN & OPSI VERSI MURID */}
          <div className={`${hasStimulus ? 'lg:col-span-6' : 'lg:col-span-12'} space-y-3`}>
            <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3">
              {qType === 'pgk_mcma' && (
                <span className="inline-block text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-md">
                  Pilih lebih dari satu jawaban yang benar
                </span>
              )}
              {qType === 'pgk_kategori' && (
                <span className="inline-block text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-md">
                  Tentukan {catTrueLabel} atau {catFalseLabel} untuk setiap pernyataan
                </span>
              )}
              <p className="text-sm font-bold text-slate-900 leading-relaxed whitespace-pre-line">
                <MathText text={question.question_text || question.pertanyaan} />
              </p>

              <div className="space-y-2 pt-1">
                {options.map((rawOpt, idx) => {
                  const parsedOpt = parseOptionContent(String(rawOpt ?? ''));
                  const isKey = isOptionCorrectKey(idx);
                  const isStudentPicked = isOptionSelectedByStudent(idx);
                  const studentCatVal = getStudentKategoriChoice(idx);
                  const keyCatVal = getKeyKategoriChoice(idx);

                  let cardBorder = 'border-slate-200 bg-slate-50/40 text-slate-700';
                  if (qType !== 'pgk_kategori') {
                    if (isKey && isStudentPicked) {
                      cardBorder = 'border-emerald-400 bg-emerald-50/80 text-emerald-950 font-semibold';
                    } else if (isKey) {
                      cardBorder = 'border-emerald-300 bg-emerald-50/60 text-emerald-950 font-semibold';
                    } else if (isStudentPicked) {
                      cardBorder = 'border-rose-300 bg-rose-50/70 text-rose-950 font-semibold';
                    }
                  }

                  return (
                    <div
                      key={idx}
                      className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${cardBorder}`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0 flex-1">
                        {qType !== 'pgk_kategori' && (
                          <span
                            className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 ${
                              isKey
                                ? 'bg-emerald-600 text-white'
                                : isStudentPicked
                                ? 'bg-rose-600 text-white'
                                : 'bg-white border border-slate-300 text-slate-600'
                            }`}
                          >
                            {OPTION_LETTERS[idx] || idx + 1}
                          </span>
                        )}
                        <div className="space-y-1.5 min-w-0">
                          {parsedOpt.text && (
                            <span className="text-xs leading-relaxed block">
                              <MathText text={parsedOpt.text} />
                            </span>
                          )}
                          {parsedOpt.images?.map((imgSrc, imgIdx) => (
                            <QuestionImage
                              key={imgIdx}
                              src={imgSrc}
                              alt={`Opsi ${OPTION_LETTERS[idx] || idx + 1}`}
                              className="max-h-28 max-w-full rounded-lg border border-slate-200 bg-white p-1 object-contain"
                            />
                          ))}
                        </div>
                      </div>

                      {/* BADGE JAWABAN MURID vs KUNCI JAWABAN */}
                      {qType === 'pgk_kategori' ? (
                        <div className="flex flex-wrap items-center gap-1.5 shrink-0 text-xs font-bold">
                          <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200">
                            Kunci: {keyCatVal === undefined ? '-' : keyCatVal ? catTrueLabel : catFalseLabel}
                          </span>
                          {hasStudentAudit && (
                            <span
                              className={`px-2 py-0.5 rounded-md border ${
                                studentCatVal === keyCatVal
                                  ? 'bg-blue-100 text-blue-800 border-blue-200'
                                  : 'bg-rose-100 text-rose-800 border-rose-200'
                              }`}
                            >
                              Murid: {studentCatVal === undefined ? '-' : studentCatVal ? catTrueLabel : catFalseLabel}
                            </span>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 shrink-0 text-xs font-bold">
                          {isStudentPicked && (
                            <span
                              className={`px-2 py-0.5 rounded-md ${
                                isKey ? 'bg-blue-100 text-blue-800' : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              Pilihan Murid
                            </span>
                          )}
                          {isKey && (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                              Kunci Benar
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* RINGKASAN TERPISAH: JAWABAN MURID, KUNCI JAWABAN & PEMBAHASAN */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
              {hasStudentAudit && (
                <div className="flex items-start gap-2 text-xs">
                  <UserCheck className="w-4 h-4 text-[#1868DB] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-extrabold text-slate-900">Jawaban Murid: </span>
                    <span className="font-semibold text-slate-700">
                      {formatStudentAnswerSummary(qType, studentAnswer, question)}
                    </span>
                    {isStudentCorrect === false &&
                      qType !== 'pgk_kategori' &&
                      formatStudentAnswerSummary(qType, studentAnswer, question) ===
                        formatCorrectKeySummary(question) && (
                        <span className="block text-xs text-amber-800 mt-0.5">
                          Catatan: Urutan opsi pada sesi tes murid diacak otomatis per peserta, sehingga huruf opsi saat tes dapat berbeda dari urutan baku Bank Soal (status ketepatan tetap mengikuti evaluasi akurat saat ujian).
                        </span>
                      )}
                  </div>
                </div>
              )}

              <div className="flex items-start gap-2 text-xs">
                <KeyRound className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-extrabold text-emerald-900">Kunci Jawaban: </span>
                  <span className="font-bold text-emerald-800">
                    {formatCorrectKeySummary(question)}
                  </span>
                </div>
              </div>

              {question.hint_text && (
                <div className="flex items-start gap-2 text-xs text-slate-600">
                  <HelpCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    <strong>Petunjuk Soal:</strong> <MathText text={question.hint_text} />
                  </span>
                </div>
              )}

              <div className="pt-2 border-t border-slate-200 flex items-start gap-2 text-xs">
                <Sparkles className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <span className="font-extrabold text-slate-900 block">Pembahasan Verifikasi:</span>
                  <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                    <MathText text={question.explanation_text ||
                      'Belum ada catatan pembahasan tambahan pada butir soal ini.'} />
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* NAVIGASI SEBELUMNYA / BERIKUTNYA */}
      <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-200">
        <button
          type="button"
          onClick={onPrev}
          disabled={currentIndex <= 0}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-40 text-xs font-bold text-slate-700"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Sebelumnya</span>
        </button>

        <span className="text-xs font-bold text-slate-500">
          Butir {currentIndex + 1} / {totalCount}
        </span>

        <button
          type="button"
          onClick={onNext}
          disabled={currentIndex >= totalCount - 1}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1868DB] hover:bg-blue-700 disabled:opacity-40 text-xs font-bold text-white"
        >
          <span>Berikutnya</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
