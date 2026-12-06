import React, { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { decodeV11Answer, serializeV11Answer } from '../lib/v1_1AssessmentAnswers';
import { extractKategoriLabels, parseOptionContent } from '../lib/questionPackage';
import { MathText } from './MathText';
import { V11CompetencyTendencyReport } from './V11CompetencyTendencyReport';

type SupportedSubject = 'Bahasa Indonesia' | 'Matematika';

interface AssessmentItem {
  itemId: string;
  position: number;
  questionId?: string;
  questionType?: string;
  stimulusType?: string;
  stimulus?: unknown;
  questionText?: string;
  options?: string[];
  competencyLabel?: string;
}

interface ActiveAssessment {
  id: string;
  mapel: SupportedSubject;
  jenjang: string;
  expiresAt: string;
  items: AssessmentItem[];
}

interface V11StudentDiagnosticPortalProps {
  nisn: string;
  examToken: string;
  mapel: SupportedSubject;
  schoolJenjang?: string;
  onClose: () => void;
}

const displayStimulus = (stimulus: unknown): string => {
  if (typeof stimulus === 'string') return stimulus;
  if (stimulus == null) return '';
  if (typeof stimulus === 'object') {
    const value = stimulus as Record<string, unknown>;
    const text = value.text ?? value.content ?? value.body ?? value.description;
    if (typeof text === 'string') return text;
    return JSON.stringify(stimulus);
  }
  return String(stimulus);
};

/**
 * Isolated V1.1 student assessment UI.
 * All question eligibility, student identity, answer keys, scoring and result ownership
 * are enforced by the V1.1 Edge Function/database path. This component never scores locally.
 */
export const V11StudentDiagnosticPortal: React.FC<V11StudentDiagnosticPortalProps> = ({
  nisn,
  examToken,
  mapel,
  schoolJenjang,
  onClose,
}) => {
  const [assessmentToken, setAssessmentToken] = useState<string | null>(null);
  const [assessment, setAssessment] = useState<ActiveAssessment | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<any>(null);
  const [resultMapel, setResultMapel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const autosaveQueue = useRef<Promise<void>>(Promise.resolve());
  const latestAnswers = useRef(answers);
  const dirtyAnswerIds = useRef<Set<string>>(new Set());
  latestAnswers.current = answers;

  const deadlineLabel = assessment?.expiresAt
    ? new Date(assessment.expiresAt).toLocaleString('id-ID')
    : null;

  const invoke = useCallback(async (body: Record<string, unknown>) => {
    const { data, error: invokeError } = await supabase.functions.invoke('pandu-tka-v1-1-assessment', { body });
    if (invokeError) {
      let payload: any = null;
      const context = (invokeError as any).context;
      if (context && typeof context.clone === 'function') {
        try {
          payload = await context.clone().json();
        } catch {
          payload = null;
        }
      }
      const err = new Error(payload?.message || invokeError.message || 'Layanan asesmen V1.1 belum dapat dihubungi.');
      (err as Error & { payload?: any }).payload = payload;
      throw err;
    }
    if (!data?.success) {
      const err = new Error(data?.message || 'Layanan asesmen V1.1 belum dapat memproses permintaan.');
      (err as Error & { payload?: any }).payload = data;
      throw err;
    }
    return data;
  }, []);

  const loadAssessment = async (assessmentId: string, token: string) => {
    const data = await invoke({ action: 'get_assessment', assessmentToken: token, assessmentId });
    setAssessment(data.assessment as ActiveAssessment);
    const restoredAnswers = Array.isArray(data.savedAnswers)
      ? Object.fromEntries(data.savedAnswers.map((entry: any) => [entry.itemId, JSON.stringify(entry.answer)]))
      : {};
    dirtyAnswerIds.current.clear();
    setAnswers(restoredAnswers);
    setResult(null);
    setResultMapel(null);
    setNotice(null);
  };

  const startAssessment = async () => {
    if (!nisn || !examToken || !mapel) {
      setError('Data murid atau token ujian belum lengkap. Masukkan kembali token ujian.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const data = await invoke({ action: 'start_assessment', nisn, examToken, mapel });
      const token = data.assessmentToken;
      const assessmentId = data.assessment?.id || data.assessmentId;
      if (!token || !/^[a-f0-9]{64}$/i.test(token) || !assessmentId) {
        throw new Error('Sesi tes belum dapat disiapkan oleh server.');
      }
      setAssessmentToken(token);
      if (data.alreadySubmitted) {
        const resultData = await invoke({ action: 'get_result', assessmentToken: token, assessmentId });
        const resultPayload = resultData.result?.result_payload;
        if (!resultPayload) throw new Error('Hasil tes yang sudah selesai belum dapat dimuat.');
        setResult(resultPayload);
        setResultMapel(mapel);
        setNotice('Tes ini sudah selesai. Hasil tersimpan berhasil dibuka kembali.');
        return;
      }
      await loadAssessment(assessmentId, token);
      if (data.resumed) setNotice('Tes sebelumnya ditemukan. Jawaban tersimpan berhasil dipulihkan.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Tes belum dapat dimulai.');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!assessment || !assessmentToken || busy || dirtyAnswerIds.current.size === 0) return;
    const timer = window.setTimeout(() => {
      autosaveQueue.current = autosaveQueue.current
        .catch(() => undefined)
        .then(async () => {
          const pendingIds = Array.from(dirtyAnswerIds.current);
          const sentValues = new Map<string, string>();
          const snapshot = pendingIds.flatMap((itemId) => {
            const encoded = latestAnswers.current[itemId];
            if (typeof encoded !== 'string') return [];
            const item = assessment.items.find((candidate) => candidate.itemId === itemId);
            if (!item) return [];
            sentValues.set(itemId, encoded);
            return [{
              itemId,
              answer: serializeV11Answer(
                item.questionType,
                decodeV11Answer(encoded),
                Array.isArray(item.options) ? item.options.length : 0,
              ),
            }];
          });
          if (snapshot.length === 0) return;
          setNotice('Menyimpan perubahan jawaban...');
          await invoke({ action: 'save_responses', assessmentToken, assessmentId: assessment.id, answers: snapshot });
          for (const [itemId, sentValue] of sentValues) {
            if (latestAnswers.current[itemId] === sentValue) dirtyAnswerIds.current.delete(itemId);
          }
          setNotice('Perubahan jawaban tersimpan otomatis. Anda dapat melanjutkan jika terjadi kendala.');
        })
        .catch((err) => {
          setNotice(err instanceof Error
            ? 'Penyimpanan otomatis tertunda: ' + err.message + '. Perubahan akan dicoba kembali pada penyimpanan berikutnya.'
            : 'Penyimpanan otomatis tertunda. Periksa koneksi internet Anda.');
        });
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [assessment, answers, assessmentToken, busy, invoke]);
  const updateAnswer = (itemId: string, value: unknown) => {
    dirtyAnswerIds.current.add(itemId);
    setAnswers((current) => ({ ...current, [itemId]: JSON.stringify(value) }));
  };

  const loadLatestResult = async () => {
    if (!assessmentToken || busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const data = await invoke({ action: 'get_latest_result', assessmentToken });
      const payload = data.result?.result_payload;
      if (!payload) throw new Error('Hasil diagnosis terakhir belum memiliki laporan.');
      setResult(payload);
      setResultMapel(data.result?.mapel || null);
      setAssessment(null);
      dirtyAnswerIds.current.clear();
      setAnswers({});
    } catch (err) {
      const payload = (err as Error & { payload?: any }).payload;
      if (payload?.code === 'NO_DIAGNOSTIC_RESULT') {
        setNotice('Belum ada hasil diagnosis yang tersimpan pada akun ini.');
      } else {
        setError(err instanceof Error ? err.message : 'Hasil diagnosis terakhir belum dapat dimuat.');
      }
    } finally {
      setBusy(false);
    }
  };

  const submitAssessment = async () => {
    if (!assessment || !assessmentToken || busy) return;
    setBusy(true);
    setError(null);
    try {
      await autosaveQueue.current.catch(() => undefined);
      const answerPayload = assessment.items.map((item) => ({
        itemId: item.itemId,
        answer: serializeV11Answer(
          item.questionType,
          decodeV11Answer(answers[item.itemId]),
          Array.isArray(item.options) ? item.options.length : 0,
        ),
      }));
      await invoke({
        action: 'submit_assessment',
        assessmentToken,
        assessmentId: assessment.id,
        answers: answerPayload,
      });
      const resultData = await invoke({
        action: 'get_result',
        assessmentToken,
        assessmentId: assessment.id,
      });
      const resultPayload = resultData.result?.result_payload;
      if (!resultPayload) throw new Error('Jawaban sudah diterima, tetapi laporan belum dapat dimuat. Coba buka kembali hasil asesmen.');
      dirtyAnswerIds.current.clear();
      setResult(resultPayload);
      setResultMapel(assessment.mapel);
      setAssessment(null);
      setAnswers({});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Jawaban belum dapat dikirim.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4" aria-label="Asesmen diagnostik V1.1">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-wide text-blue-700">Jalur terpisah V1.1</p>
          <h3 className="mt-1 text-base font-extrabold text-slate-900">Asesmen Diagnostik Kompetensi</h3>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-600">Tes menggunakan token resmi. Sesi pengerjaan hanya dibuat setelah token terverifikasi; jawaban disimpan otomatis dan dapat dilanjutkan.</p>
        </div>
        <button type="button" onClick={onClose} disabled={busy} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50">Tutup</button>
      </header>

      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{error}</div>}
      {notice && <div role="status" className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800">{notice}</div>}

      {result ? (
        <div className="space-y-3">
          <V11CompetencyTendencyReport result={result} title={`Hasil indikasi kompetensi${resultMapel ? ` — ${resultMapel}` : ''}`} />
          <button type="button" onClick={() => { setResult(null); setResultMapel(null); setError(null); }} className="rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-bold text-white">Kembali ke pilihan asesmen</button>
        </div>
      ) : assessment ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 text-xs">
            <span className="font-bold text-slate-800">{assessment.jenjang} • {assessment.mapel} • {assessment.items.length} soal</span>
            <span className="font-semibold text-slate-600">Batas waktu: {deadlineLabel}</span>
          </div>
          {assessment.items.map((item, index) => {
            const options = Array.isArray(item.options) ? item.options : [];
            const currentAnswer = decodeV11Answer(answers[item.itemId]);
            const categoryAnswers = currentAnswer && typeof currentAnswer === 'object' && !Array.isArray(currentAnswer)
              ? currentAnswer as Record<string, unknown>
              : {};
            const [trueLabel, falseLabel] = extractKategoriLabels({
              question_text: item.questionText,
              stimulus_content: item.stimulus,
            });

            return (
              <article key={item.itemId} className="rounded-xl border border-slate-200 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-blue-700">Soal {item.position || index + 1}</p>
                  <span className="text-[10px] font-semibold text-slate-500">
                    {item.questionType === 'pgk_mcma' ? 'Pilih lebih dari satu' : item.questionType === 'pgk_kategori' ? 'Tentukan kategori tiap pernyataan' : 'Pilih satu jawaban'}
                  </span>
                </div>
                {item.stimulus != null && (
                  <div className="rounded-lg bg-slate-50 p-3 text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">{displayStimulus(item.stimulus)}</div>
                )}
                <div className="text-sm font-semibold leading-relaxed text-slate-900">
                  <MathText text={item.questionText || 'Teks soal belum tersedia.'} />
                </div>
                <div className="space-y-2">
                  {options.map((option, optionIndex) => {
                    const parsedOption = parseOptionContent(option);
                    const selectedSingle = item.questionType === 'pg_tunggal' && currentAnswer === optionIndex;
                    const selectedMultiple = item.questionType === 'pgk_mcma' && Array.isArray(currentAnswer) && currentAnswer.includes(optionIndex);
                    const categoryValue = categoryAnswers[String(optionIndex)];

                    return (
                      <div key={optionIndex} className="rounded-lg border border-slate-200 p-3 space-y-2">
                        <div className="flex items-start gap-2">
                          {item.questionType !== 'pgk_kategori' && (
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-bold text-slate-700">
                              {String.fromCharCode(65 + optionIndex)}
                            </span>
                          )}
                          <div className="min-w-0 flex-1 space-y-2 text-sm leading-relaxed text-slate-800">
                            {parsedOption.text && <MathText text={parsedOption.text} />}
                            {parsedOption.images.map((imageUrl, imageIndex) => (
                              <img key={imageIndex} src={imageUrl} alt={`Ilustrasi opsi ${optionIndex + 1}`} className="max-h-44 rounded-lg border border-slate-200 bg-white p-1 object-contain" />
                            ))}
                          </div>
                        </div>

                        {item.questionType === 'pgk_kategori' ? (
                          <div className="flex flex-wrap gap-2 pl-8">
                            {[true, false].map((value) => (
                              <button
                                key={String(value)}
                                type="button"
                                aria-pressed={categoryValue === value}
                                onClick={() => updateAnswer(item.itemId, { ...categoryAnswers, [String(optionIndex)]: value })}
                                className={`rounded-lg border px-3 py-2 text-xs font-bold ${categoryValue === value ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'}`}
                              >
                                {value ? trueLabel : falseLabel}
                              </button>
                            ))}
                          </div>
                        ) : item.questionType === 'pgk_mcma' ? (
                          <label className="flex cursor-pointer items-center gap-2 pl-8 text-xs font-semibold text-slate-700">
                            <input
                              type="checkbox"
                              checked={selectedMultiple}
                              onChange={() => {
                                const previous = Array.isArray(currentAnswer) ? currentAnswer.filter(Number.isInteger) as number[] : [];
                                const next = previous.includes(optionIndex)
                                  ? previous.filter((value) => value !== optionIndex)
                                  : [...previous, optionIndex];
                                updateAnswer(item.itemId, next);
                              }}
                            />
                            Pilih opsi ini
                          </label>
                        ) : (
                          <label className="flex cursor-pointer items-center gap-2 pl-8 text-xs font-semibold text-slate-700">
                            <input
                              type="radio"
                              name={`answer-${item.itemId}`}
                              checked={selectedSingle}
                              onChange={() => updateAnswer(item.itemId, optionIndex)}
                            />
                            Pilih jawaban ini
                          </label>
                        )}
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}
          <button type="button" disabled={busy || assessment.items.length === 0} onClick={submitAssessment} className="w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? 'Mengirim jawaban...' : 'Kirim jawaban dan lihat hasil'}
          </button>
          <p className="text-[10px] leading-relaxed text-slate-500">Pilihan tunggal, pilihan majemuk, dan kategori benar/salah mengikuti format jawaban resmi. Jawaban kosong atau kategori yang belum lengkap tidak dihitung sebagai bukti benar maupun salah.</p>
          {notice && <p role="status" className="text-[11px] font-semibold text-blue-700">{notice}</p>}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl bg-slate-50 p-3 text-xs font-bold text-slate-800">
            {schoolJenjang || 'SD/SMP'} • {mapel} • Token ujian terverifikasi
          </div>
          <button type="button" disabled={busy} onClick={startAssessment} className="w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-extrabold text-white disabled:opacity-50">
            {busy ? 'Menyiapkan asesmen...' : 'Mulai asesmen V1.1'}
          </button>
          <button type="button" disabled={busy} onClick={loadLatestResult} className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            Lihat hasil diagnosis terakhir
          </button>
          <p className="text-[10px] leading-relaxed text-slate-500">Fitur hanya berjalan jika layanan V1.1 dan skema khususnya telah diaktifkan pada lingkungan terpisah. Jika belum siap, sistem akan menolak permintaan tanpa mengubah ujian V1.</p>
        </div>
      )}
    </section>
  );
};
