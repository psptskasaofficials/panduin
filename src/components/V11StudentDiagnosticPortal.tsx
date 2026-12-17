import React, { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { decodeV11Answer, serializeV11Answer } from '../lib/v1_1AssessmentAnswers';
import { extractKategoriLabels, parseOptionContent } from '../lib/questionPackage';
import { MathText } from './MathText';
import { StimulusRenderer } from './StimulusRenderer';
import { QuestionImage } from './QuestionImage';
import { V11CompetencyTendencyReport } from './V11CompetencyTendencyReport';
import { friendlyError } from '../lib/errors';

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
  studentSessionToken: string | null;
  examToken: string;
  mapel: SupportedSubject;
  schoolJenjang?: string;
  studentName?: string;
  studentClass?: string;
  onClose: () => void;
}

/**
 * All question eligibility, student identity, answer keys, scoring and result ownership are
 * enforced by the V1.1 Edge Function/database path; this portal only renders safe question
 * payloads and submits serialized responses using the authenticated assessment token.
 */
export const V11StudentDiagnosticPortal: React.FC<V11StudentDiagnosticPortalProps> = ({
  nisn,
  studentSessionToken,
  examToken,
  mapel,
  schoolJenjang,
  studentName,
  studentClass,
  onClose,
}) => {
  const [assessmentToken, setAssessmentToken] = useState<string | null>(null);
  const [sessionMoved, setSessionMoved] = useState(false);
  const tabInstanceIdRef = useRef(typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const [assessment, setAssessment] = useState<ActiveAssessment | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<any>(null);
  const [resultMapel, setResultMapel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showQuestionNav, setShowQuestionNav] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [showStartConfirm, setShowStartConfirm] = useState(false);
  const [sureToSubmit, setSureToSubmit] = useState(false);
  const [flaggedItems, setFlaggedItems] = useState<Record<string, boolean>>({});
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [graceRemainingSeconds, setGraceRemainingSeconds] = useState(120);
  const [showGraceConfirm, setShowGraceConfirm] = useState(false);
  const [timeWarning, setTimeWarning] = useState<string | null>(null);
  const [autoSubmitRetryKey, setAutoSubmitRetryKey] = useState(0);
  const autoSubmitStarted = useRef(false);
  const warnedThresholds = useRef<Set<number>>(new Set());
  const autosaveQueue = useRef<Promise<void>>(Promise.resolve());
  const latestAnswers = useRef(answers);
  const dirtyAnswerIds = useRef<Set<string>>(new Set());
  latestAnswers.current = answers;

  const deadlineLabel = assessment?.expiresAt
    ? new Date(assessment.expiresAt).toLocaleString('id-ID')
    : null;
  const answeredCount = assessment
    ? assessment.items.filter((item) => answers[item.itemId] !== undefined).length
    : 0;
  const currentItem = assessment?.items[currentIndex] || null;
  const flaggedCount = assessment ? assessment.items.filter((item) => flaggedItems[item.itemId]).length : 0;
  const timeExpired = Boolean(assessment && remainingSeconds <= 0);
  const graceExpired = Boolean(assessment && timeExpired && graceRemainingSeconds <= 0);
  const countdownLabel = `${Math.floor(remainingSeconds / 60).toString().padStart(2, '0')}:${(remainingSeconds % 60).toString().padStart(2, '0')}`;
  const graceCountdownLabel = `${Math.floor(graceRemainingSeconds / 60).toString().padStart(2, '0')}:${(graceRemainingSeconds % 60).toString().padStart(2, '0')}`;

  const invoke = useCallback(async (body: Record<string, unknown>) => {
    const { data, error: invokeError } = await supabase.functions.invoke('pandu-tka-v1-1-assessment', { body });
    if (invokeError) {
      let payload: any = null;
      const context = (invokeError as any).context;
      if (context && typeof context.clone === 'function') {
        try { payload = await context.clone().json(); } catch { payload = null; }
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
    const loaded = data.assessment as ActiveAssessment;
    if (!Array.isArray(loaded?.items) || loaded.items.length !== 30) {
      throw new Error(`Paket ujian belum memenuhi 30 soal. Sistem menerima ${loaded?.items?.length || 0} soal; tes belum dapat dilanjutkan agar hasil diagnosis tidak bias.`);
    }
    setAssessment(loaded);
    const restoredAnswers = Array.isArray(data.savedAnswers)
      ? Object.fromEntries(data.savedAnswers
          .filter((entry: any) => entry.answer !== null && entry.answer !== undefined)
          .map((entry: any) => {
            const item = loaded.items.find((candidate) => candidate.itemId === entry.itemId);
            let answer = entry.answer;
            // The database stores pgk_kategori as a positional boolean array,
            // while the question UI reads a keyed object ("0", "1", ...).
            // Rehydrate the UI shape so each Benar/Salah choice renders pressed.
            if (item?.questionType === 'pgk_kategori' && Array.isArray(answer)) {
              answer = Object.fromEntries(answer.map((value: unknown, index: number) => [String(index), value]));
            }
            return [entry.itemId, JSON.stringify(answer)];
          }))
      : {};
    const restoredFlags = Array.isArray(data.savedAnswers)
      ? Object.fromEntries(data.savedAnswers.map((entry: any) => [entry.itemId, entry.isFlagged === true]))
      : {};
    dirtyAnswerIds.current.clear();
    setAnswers(restoredAnswers);
    setFlaggedItems(restoredFlags);
    const deadlineMs = new Date(loaded.expiresAt).getTime();
    setRemainingSeconds(Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000)));
    setGraceRemainingSeconds(Math.max(0, Math.ceil((deadlineMs + 120_000 - Date.now()) / 1000)));
    setShowGraceConfirm(false);
    setTimeWarning(null);
    autoSubmitStarted.current = false;
    warnedThresholds.current.clear();
    setCurrentIndex(0);
    setShowQuestionNav(false);
    setShowSubmitConfirm(false);
    setShowGraceConfirm(false);
    setSureToSubmit(false);
    setResult(null);
    setResultMapel(null);
    setNotice(null);
  };

  const startAssessment = async () => {
    if (!nisn || !examToken || !mapel || !studentSessionToken) {
      setError('Sesi login murid belum siap atau sudah berakhir. Silakan masuk kembali sebelum memulai tes.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const data = await invoke({ action: 'start_assessment', nisn, studentSessionToken, examToken, mapel });
      const token = data.assessmentToken;
      const assessmentId = data.assessment?.id || data.assessmentId;
      if (!token || !/^[a-f0-9]{64}$/i.test(token) || !assessmentId) {
        throw new Error('Sesi tes belum dapat disiapkan oleh server.');
      }
      const ownershipKey = `pandu-v11-assessment-owner:${nisn}:${examToken.trim().toUpperCase()}:${mapel}`;
      const ownershipMarker = JSON.stringify({ owner: tabInstanceIdRef.current, changedAt: Date.now() });
      try { window.localStorage.setItem(ownershipKey, ownershipMarker); } catch { /* server validation remains authoritative */ }
      try { const channel = new BroadcastChannel(ownershipKey); channel.postMessage({ type: 'takeover', owner: tabInstanceIdRef.current }); channel.close(); } catch { /* storage event fallback */ }
      setSessionMoved(false);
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
      setError(friendlyError(err, 'Tes belum dapat dimulai.'));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!assessment || result) return;
    const updateCountdown = () => {
      const deadlineMs = new Date(assessment.expiresAt).getTime();
      const nowMs = Date.now();
      setRemainingSeconds(Math.max(0, Math.ceil((deadlineMs - nowMs) / 1000)));
      setGraceRemainingSeconds(Math.max(0, Math.ceil((deadlineMs + 120_000 - nowMs) / 1000)));
    };
    updateCountdown();
    const timer = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(timer);
  }, [assessment, result]);

  useEffect(() => {
    if (!assessment || result || timeExpired || remainingSeconds <= 0) return;
    const warnings = [
      { seconds: 300, message: 'Waktu ujian tersisa 5 menit.' },
      { seconds: 60, message: 'Waktu ujian tersisa 1 menit.' },
      { seconds: 10, message: 'Waktu ujian tersisa 10 detik.' },
    ];
    const warning = warnings.find((item) =>
      remainingSeconds <= item.seconds && !warnedThresholds.current.has(item.seconds)
    );
    if (warning) {
      warnedThresholds.current.add(warning.seconds);
      setTimeWarning(warning.message);
    }
  }, [assessment, result, timeExpired, remainingSeconds]);

  useEffect(() => {
    if (!timeExpired) return;
    setShowSubmitConfirm(false);
    setSureToSubmit(false);
  }, [timeExpired]);

  // Cross-tab notification plus server-side polling fences sessions across tabs and devices.
  useEffect(() => {
    if (!assessment || !assessmentToken || result || sessionMoved) return;
    const ownershipKey = `pandu-v11-assessment-owner:${nisn}:${examToken.trim().toUpperCase()}:${mapel}`;
    const markMoved = (owner: unknown) => {
      if (typeof owner === 'string' && owner && owner !== tabInstanceIdRef.current) {
        setSessionMoved(true);
        dirtyAnswerIds.current.clear();
      }
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key !== ownershipKey || !event.newValue) return;
      try { markMoved(JSON.parse(event.newValue)?.owner); } catch { /* ignore malformed marker */ }
    };
    let channel: BroadcastChannel | null = null;
    try { channel = new BroadcastChannel(ownershipKey); channel.onmessage = (event) => { if (event.data?.type === 'takeover') markMoved(event.data.owner); }; } catch { /* storage event fallback */ }
    window.addEventListener('storage', onStorage);
    const validate = async () => {
      if (document.visibilityState === 'hidden') return;
      try { await invoke({ action: 'validate_assessment_session', assessmentToken, assessmentId: assessment.id }); }
      catch (err) {
        const code = (err as Error & { payload?: any }).payload?.code;
        if (code === 'ASSESSMENT_SESSION_REPLACED' || code === 'ASSESSMENT_SESSION_ENDED') {
          setSessionMoved(true);
          dirtyAnswerIds.current.clear();
        }
      }
    };
    const timer = window.setInterval(() => { void validate(); }, 5000);
    void validate();
    return () => { window.clearInterval(timer); window.removeEventListener('storage', onStorage); channel?.close(); };
  }, [assessment, assessmentToken, result, sessionMoved, nisn, examToken, mapel, invoke]);

  // Native browser confirmation protects an active test from accidental tab close/navigation.
  useEffect(() => {
    if (!assessment || result) return;
    const protectExit = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', protectExit);
    return () => window.removeEventListener('beforeunload', protectExit);
  }, [assessment, result]);

  useEffect(() => {
    if (!assessment || !assessmentToken || busy || sessionMoved || timeExpired || dirtyAnswerIds.current.size === 0) return;
    const timer = window.setTimeout(() => {
      autosaveQueue.current = autosaveQueue.current
        .catch(() => undefined)
        .then(async () => {
          if (sessionMoved) return;
          const pendingIds = Array.from(dirtyAnswerIds.current);
          const sentValues = new Map<string, string | undefined>();
          const snapshot = pendingIds.flatMap((itemId) => {
            const encoded = latestAnswers.current[itemId];
            const isFlagged = flaggedItems[itemId] === true;
            const item = assessment.items.find((candidate) => candidate.itemId === itemId);
            if (!item) return [];
            sentValues.set(itemId, encoded);
            return [{
              itemId,
              answer: typeof encoded === 'string' ? serializeV11Answer(item.questionType, decodeV11Answer(encoded), Array.isArray(item.options) ? item.options.length : 0) : null,
              isFlagged,
            }];
          });
          if (snapshot.length === 0) return;
          setNotice('Menyimpan perubahan jawaban...');
          if (sessionMoved) return;
          await invoke({ action: 'save_responses', assessmentToken, assessmentId: assessment.id, answers: snapshot });
          for (const [itemId, sentValue] of sentValues) {
            if (latestAnswers.current[itemId] === sentValue) dirtyAnswerIds.current.delete(itemId);
          }
          setNotice('Jawaban tersimpan otomatis.');
        })
        .catch((err) => {
          const code = (err as Error & { payload?: any }).payload?.code;
          if (code === 'ASSESSMENT_SESSION_REPLACED' || code === 'ASSESSMENT_SESSION_ENDED') {
            setSessionMoved(true);
            dirtyAnswerIds.current.clear();
            return;
          }
          setNotice('Penyimpanan otomatis tertunda: ' + friendlyError(err, 'gangguan koneksi') + '. Sistem akan mencoba kembali.');
        });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [assessment, answers, flaggedItems, assessmentToken, busy, invoke, sessionMoved, timeExpired]);

  const updateAnswer = (itemId: string, value: unknown) => {
    if (sessionMoved || timeExpired) return;
    dirtyAnswerIds.current.add(itemId);
    setAnswers((current) => ({ ...current, [itemId]: JSON.stringify(value) }));
  };

  const submitAssessment = async (duringGrace = false, automatic = false) => {
    if (!assessment || !assessmentToken || busy || sessionMoved || (!duringGrace && !sureToSubmit)) return;
    if (!duringGrace && flaggedCount > 0) {
      setError('Masih ada jawaban yang ragu, periksa kembali.');
      setShowQuestionNav(true);
      return;
    }
    if (duringGrace && !timeExpired) return;
    setBusy(true);
    setError(null);
    try {
      const answerPayload = assessment.items.map((item) => ({
        itemId: item.itemId,
        answer: serializeV11Answer(item.questionType, decodeV11Answer(latestAnswers.current[item.itemId]), Array.isArray(item.options) ? item.options.length : 0),
        isFlagged: flaggedItems[item.itemId] === true,
      }));
      if (duringGrace) {
        // The server ignores browser answers and submits only the last snapshot
        // committed before the deadline.
        await invoke({ action: 'submit_assessment', assessmentToken, assessmentId: assessment.id, answers: [] });
      } else {
        await autosaveQueue.current.catch(() => undefined);
        await invoke({ action: 'save_responses', assessmentToken, assessmentId: assessment.id, answers: answerPayload });
        await invoke({ action: 'submit_assessment', assessmentToken, assessmentId: assessment.id, answers: answerPayload });
      }
      const resultData = await invoke({ action: 'get_result', assessmentToken, assessmentId: assessment.id });
      const resultPayload = resultData.result?.result_payload;
      if (!resultPayload) throw new Error('Jawaban sudah diterima, tetapi laporan belum dapat dimuat. Coba buka kembali hasil asesmen.');
      dirtyAnswerIds.current.clear();
      setResult(resultPayload);
      setResultMapel(assessment.mapel);
      setAssessment(null);
      setAnswers({});
      setShowSubmitConfirm(false);
      setShowGraceConfirm(false);
    } catch (err) {
      const message = friendlyError(err, 'Jawaban belum dapat dikirim.');
      if (automatic) {
        setNotice('Pengiriman otomatis tertunda: ' + message + '. Sistem akan mencoba kembali.');
        window.setTimeout(() => {
          autoSubmitStarted.current = false;
          setAutoSubmitRetryKey((value) => value + 1);
        }, 3000);
      } else {
        setError(message);
      }
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (!assessment || !assessmentToken || !graceExpired || busy || sessionMoved || result || autoSubmitStarted.current) return;
    autoSubmitStarted.current = true;
    void submitAssessment(true, true);
  }, [assessment, assessmentToken, graceExpired, busy, sessionMoved, result, autoSubmitRetryKey]);

  const leaveBeforeStart = () => {
    if (assessment) return;
    onClose();
  };

  return (
    <section
      className={assessment && !result
        ? 'fixed inset-0 z-[100] overflow-y-auto bg-slate-50 p-3 sm:p-6'
        : !result
          ? 'fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-slate-950/55 p-3 sm:p-6'
          : 'rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4'}
      aria-label="Asesmen diagnostik V1.1"
      role={!assessment && !result ? 'dialog' : undefined}
      aria-modal={!assessment && !result ? true : undefined}
    >
      <div className={assessment && !result
        ? 'mx-auto max-w-5xl space-y-4'
        : !result
          ? 'mx-auto w-full max-w-xl space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl'
          : 'space-y-4'}>
        <header className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wide text-blue-700">PANDU TKA • Ujian Bertoken</p>
            <h3 className="mt-1 text-base font-extrabold text-slate-900">Asesmen Diagnostik Kompetensi</h3>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-600">
              {assessment && !result
                ? 'Mode ujian aktif. Menu lain disembunyikan; jawaban tersimpan otomatis.'
                : 'Tes menggunakan token resmi. Sesi hanya dibuat setelah token terverifikasi.'}
            </p>
          </div>
          {!assessment && !result && (
            <button type="button" onClick={leaveBeforeStart} disabled={busy} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50">
              Tutup
            </button>
          )}
        </header>

        {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{error}</div>}
        {notice && <div role="status" className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800">{notice}</div>}

        {result ? (
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <V11CompetencyTendencyReport result={result} title={`Hasil indikasi kompetensi${resultMapel ? ` — ${resultMapel}` : ''}`} />
            <button type="button" onClick={() => { setResult(null); setResultMapel(null); setError(null); }} className="rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-bold text-white">
              Kembali ke pilihan asesmen
            </button>
          </div>
        ) : assessment && currentItem ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
              <div>
                <p className="text-sm font-extrabold text-slate-900">{assessment.jenjang} • {assessment.mapel}</p>
                <p className="text-xs text-slate-500">Batas waktu: {deadlineLabel}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`rounded-lg px-3 py-2 text-xs font-extrabold tabular-nums ${remainingSeconds <= 60 ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-800'}`}>Sisa waktu {countdownLabel}</span>
                <span className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-extrabold text-blue-800">Terjawab {answeredCount}/{assessment.items.length}</span>
                <span className={`rounded-lg px-3 py-2 text-xs font-extrabold ${flaggedCount ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-600'}`}>Ragu {flaggedCount}</span>
                <button type="button" onClick={() => setShowQuestionNav((value) => !value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700">
                  {showQuestionNav ? 'Tutup nomor soal' : 'Daftar nomor soal'}
                </button>
              </div>
            </div>

            {!timeExpired && timeWarning && <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-bold text-amber-900">{timeWarning}</div>}
            {timeExpired && (
              <div role="alert" className="flex flex-col gap-3 rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs text-rose-900 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-extrabold">Waktu pengerjaan telah habis. Jawaban dikunci.</p>
                  <p className="mt-1">Sisa waktu toleransi: <strong className="tabular-nums">{graceCountdownLabel}</strong>. Hanya jawaban yang sudah tersimpan di server yang akan dikirim.</p>
                  {graceExpired && <p className="mt-1 font-bold">Masa toleransi berakhir. Sistem sedang mengirim jawaban tersimpan secara otomatis.</p>}
                </div>
                {!graceExpired && <button type="button" onClick={() => setShowGraceConfirm(true)} disabled={busy} className="min-h-10 shrink-0 rounded-lg bg-rose-700 px-4 py-2 font-extrabold text-white disabled:opacity-50">Kirim dan akhiri ujian</button>}
              </div>
            )}
            {showQuestionNav && (
              <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-3">
                <div className="flex flex-wrap gap-3 text-xs font-semibold text-slate-600">
                  <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded bg-blue-600" />Sedang dibuka</span>
                  <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded bg-emerald-500" />Sudah dijawab</span>
                  <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded border border-slate-300 bg-white" />Belum dijawab</span>
                  <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded bg-amber-400" />Ragu-ragu</span>
                </div>
                <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
                  {assessment.items.map((item, index) => {
                    const isCurrent = index === currentIndex;
                    const isAnswered = answers[item.itemId] !== undefined;
                    const isFlagged = flaggedItems[item.itemId] === true;
                    return (
                      <button key={item.itemId} type="button" onClick={() => { setCurrentIndex(index); setShowQuestionNav(false); }}
                        className={`h-10 rounded-lg border text-xs font-extrabold ${isCurrent ? 'border-blue-700 bg-blue-700 text-white ring-2 ring-blue-200' : isFlagged ? 'border-amber-500 bg-amber-400 text-amber-950' : isAnswered ? 'border-emerald-600 bg-emerald-500 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'}`}>
                        {index + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <article className={`rounded-xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4 ${timeExpired ? 'pointer-events-none opacity-60' : ''}`}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <p className="text-sm font-extrabold text-blue-700">Soal {currentIndex + 1} dari {assessment.items.length}</p>
                <span className="text-xs font-semibold text-slate-500">
                  {currentItem.questionType === 'pgk_mcma' ? 'Pilih lebih dari satu jawaban' : currentItem.questionType === 'pgk_kategori' ? 'Tentukan kategori tiap pernyataan' : 'Pilih satu jawaban'}
                </span>
              </div>

              <button type="button" aria-pressed={flaggedItems[currentItem.itemId] === true}
                onClick={() => { dirtyAnswerIds.current.add(currentItem.itemId); setFlaggedItems((current) => ({ ...current, [currentItem.itemId]: !current[currentItem.itemId] })); }}
                className={`rounded-lg border px-3 py-2 text-xs font-bold ${flaggedItems[currentItem.itemId] ? 'border-amber-500 bg-amber-100 text-amber-900' : 'border-slate-300 bg-white text-slate-700 hover:bg-amber-50'}`}>
                {flaggedItems[currentItem.itemId] ? '✓ Ditandai ragu-ragu' : '⚑ Tandai ragu-ragu'}
              </button>
              {currentItem.stimulus != null && (
                <StimulusRenderer type={(currentItem.stimulusType || 'none') as 'teks' | 'tabel_json' | 'chart_json' | 'gambar_url' | 'text' | 'table' | 'chart' | 'none'} payload={currentItem.stimulus} />
              )}
              <div className="text-sm font-semibold leading-relaxed text-slate-900">
                <MathText text={currentItem.questionText || 'Teks soal belum tersedia.'} />
              </div>

              {(() => {
                const options = Array.isArray(currentItem.options) ? currentItem.options : [];
                const currentAnswer = decodeV11Answer(answers[currentItem.itemId]);
                const categoryAnswers = currentAnswer && typeof currentAnswer === 'object' && !Array.isArray(currentAnswer) ? currentAnswer as Record<string, unknown> : {};
                const [trueLabel, falseLabel] = extractKategoriLabels({ question_text: currentItem.questionText, stimulus_content: currentItem.stimulus });
                return (
                  <div className="space-y-2">
                    {options.map((option, optionIndex) => {
                      const parsedOption = parseOptionContent(option);
                      const selectedSingle = currentItem.questionType === 'pg_tunggal' && currentAnswer === optionIndex;
                      const selectedMultiple = currentItem.questionType === 'pgk_mcma' && Array.isArray(currentAnswer) && currentAnswer.includes(optionIndex);
                      const selected = selectedSingle || selectedMultiple;
                      const optionContent = (
                        <>
                          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${selected ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700'}`}>
                            {String.fromCharCode(65 + optionIndex)}
                          </span>
                          <span className="min-w-0 flex-1 space-y-2 text-left text-sm leading-relaxed">
                            {parsedOption.text && <MathText text={parsedOption.text} />}
                            {parsedOption.images.map((imageUrl, imageIndex) => <QuestionImage key={imageIndex} src={imageUrl} alt={`Ilustrasi opsi ${optionIndex + 1}`} className="max-h-44 rounded-lg border border-slate-200 bg-white p-1 object-contain" />)}
                          </span>
                        </>
                      );
                      if (currentItem.questionType === 'pgk_kategori') {
                        const categoryValue = categoryAnswers[String(optionIndex)];
                        return (
                          <div key={optionIndex} className="rounded-xl border border-slate-200 p-3 space-y-3">
                            <div className="flex items-start gap-3">
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-extrabold text-slate-700">{optionIndex + 1}</span>
                              <div className="min-w-0 flex-1 text-sm leading-relaxed text-slate-800">{parsedOption.text && <MathText text={parsedOption.text} />}</div>
                            </div>
                            <div className="flex flex-wrap gap-2 pl-11">
                              {[true, false].map((value) => (
                                <button key={String(value)} type="button" aria-pressed={categoryValue === value}
                                  onClick={() => updateAnswer(currentItem.itemId, { ...categoryAnswers, [String(optionIndex)]: value })}
                                  className={`rounded-lg border px-4 py-2 text-xs font-bold ${categoryValue === value ? 'border-blue-700 bg-blue-700 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'}`}>
                                  {value ? trueLabel : falseLabel}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      }
                      return (
                        <button key={optionIndex} type="button" aria-pressed={selected}
                          onClick={() => {
                            if (currentItem.questionType === 'pg_tunggal') updateAnswer(currentItem.itemId, optionIndex);
                            else {
                              const previous = Array.isArray(currentAnswer) ? currentAnswer.filter(Number.isInteger) as number[] : [];
                              updateAnswer(currentItem.itemId, previous.includes(optionIndex) ? previous.filter((value) => value !== optionIndex) : [...previous, optionIndex]);
                            }
                          }}
                          className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${selected ? 'border-blue-600 bg-blue-50 text-slate-900 ring-2 ring-blue-200' : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-slate-50'}`}>
                          {optionContent}
                        </button>
                      );
                    })}
                  </div>
                );
              })()}
            </article>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button type="button" disabled={currentIndex === 0 || timeExpired} onClick={() => setCurrentIndex((value) => Math.max(0, value - 1))}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 disabled:opacity-40">Soal sebelumnya</button>
              {currentIndex < assessment.items.length - 1 ? (
                <button type="button" disabled={timeExpired} onClick={() => setCurrentIndex((value) => Math.min(assessment.items.length - 1, value + 1))}
                  className="rounded-xl bg-blue-700 px-5 py-2.5 text-xs font-extrabold text-white">Soal berikutnya</button>
              ) : (
                <button type="button" disabled={timeExpired} onClick={() => { setShowSubmitConfirm(true); setSureToSubmit(false); }}
                  className="rounded-xl bg-blue-700 px-5 py-2.5 text-xs font-extrabold text-white">Periksa & akhiri tes</button>
              )}
            </div>

            {showSubmitConfirm && (
              <div className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-slate-950/55 p-3 sm:p-5" role="presentation">
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="v11-submit-confirm-title"
                  aria-describedby="v11-submit-confirm-description"
                  className="my-auto w-full max-w-lg space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xl text-amber-800" aria-hidden="true">!</span>
                    <div className="min-w-0">
                      <h4 id="v11-submit-confirm-title" className="text-base font-extrabold text-slate-900">Konfirmasi pengiriman jawaban</h4>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">Pastikan pemeriksaan sudah selesai sebelum mengakhiri tes.</p>
                    </div>
                  </div>

                  <div id="v11-submit-confirm-description" className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3">
                    <div>
                      <p className="text-[11px] font-semibold text-slate-500">Sudah dijawab</p>
                      <p className="mt-1 text-lg font-extrabold tabular-nums text-emerald-700">{answeredCount} <span className="text-xs font-semibold text-slate-500">/ {assessment.items.length}</span></p>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold text-slate-500">Belum dijawab</p>
                      <p className="mt-1 text-lg font-extrabold tabular-nums text-slate-800">{assessment.items.length - answeredCount}</p>
                    </div>
                  </div>

                  {flaggedCount > 0 && (
                    <p role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs font-bold text-amber-900">
                      Masih ada {flaggedCount} soal yang ditandai ragu-ragu. Tutup popup ini dan periksa kembali sebelum mengirim.
                    </p>
                  )}

                  <p className="text-xs leading-relaxed text-slate-600">
                    Setelah jawaban dikirim, tes akan diakhiri dan jawaban tidak dapat diubah kembali.
                  </p>
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 text-xs font-semibold leading-relaxed text-slate-800 hover:bg-slate-50">
                    <input type="checkbox" checked={sureToSubmit} onChange={(event) => setSureToSubmit(event.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-blue-700" />
                    <span>Saya sudah memeriksa jawaban dan yakin ingin mengirim serta mengakhiri tes.</span>
                  </label>
                  <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <button type="button" onClick={() => { setShowSubmitConfirm(false); setSureToSubmit(false); }} disabled={busy}
                      className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                      Kembali periksa
                    </button>
                    <button type="button" onClick={() => { void submitAssessment(false, false); }} disabled={busy || !sureToSubmit || flaggedCount > 0 || timeExpired}
                      className="rounded-xl bg-blue-700 px-4 py-3 text-xs font-extrabold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40">
                      {busy ? 'Mengirim jawaban...' : 'Kirim dan akhiri tes'}
                    </button>
                  </div>
                </div>
              </div>
            )}
            {showGraceConfirm && timeExpired && (
              <div className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/60 p-3 sm:p-5" role="presentation">
                <div role="dialog" aria-modal="true" aria-labelledby="v11-grace-confirm-title" className="w-full max-w-md space-y-4 rounded-2xl bg-white p-5 shadow-2xl">
                  <h4 id="v11-grace-confirm-title" className="text-base font-extrabold text-slate-900">Konfirmasi kirim jawaban</h4>
                  <p className="text-sm leading-relaxed text-slate-600">Waktu pengerjaan utama sudah habis. Jawaban tidak dapat diubah lagi. Sistem akan mengirim jawaban terakhir yang berhasil tersimpan sebelum batas waktu.</p>
                  <p className="rounded-lg bg-amber-50 p-3 text-xs font-bold text-amber-900">Soal yang masih ditandai ragu-ragu akan ikut dikirim sesuai jawaban terakhir yang tersimpan.</p>
                  <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <button type="button" onClick={() => setShowGraceConfirm(false)} disabled={busy} className="rounded-xl border border-slate-300 px-4 py-3 text-xs font-bold text-slate-700">Belum, kembali</button>
                    <button type="button" onClick={() => { setShowGraceConfirm(false); void submitAssessment(true, false); }} disabled={busy} className="rounded-xl bg-rose-700 px-4 py-3 text-xs font-extrabold text-white disabled:opacity-50">{busy ? 'Mengirim...' : 'Ya, kirim jawaban'}</button>
                  </div>
                </div>
              </div>
            )}
            <p className="text-xs leading-relaxed text-slate-500">Jawaban tersimpan otomatis. Pilihan tunggal, pilihan majemuk, dan kategori benar/salah mengikuti format soal. Gunakan daftar nomor untuk meninjau jawaban sebelum mengakhiri tes.</p>
          </div>
        ) : (
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
            <div className="rounded-xl bg-slate-50 p-3 text-xs font-bold text-slate-800">{schoolJenjang || 'SD/SMP'} • {mapel} • Token ujian terverifikasi</div>
            <button type="button" disabled={busy} onClick={() => setShowStartConfirm(true)} className="w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-extrabold text-white disabled:opacity-50">
              {busy ? 'Menyiapkan asesmen...' : 'Mulai asesmen V1.1'}
            </button>
            <p className="text-xs leading-relaxed text-slate-500">Jika tes dengan token ini sudah pernah diselesaikan, hasil tersimpan akan dibuka kembali. Jika tes terputus, gunakan token yang sama untuk melanjutkan jawaban.</p>
          </div>
        )}
      </div>
      {showStartConfirm && !assessment && !result && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true" aria-labelledby="v11-start-confirm-title">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div><p className="text-[11px] font-extrabold uppercase tracking-wide text-blue-700">Konfirmasi Ujian Resmi</p><h3 id="v11-start-confirm-title" className="mt-1 text-lg font-extrabold text-slate-900">Pastikan data ujian benar</h3></div>
              <button type="button" onClick={() => setShowStartConfirm(false)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100">Tutup</button>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
              <div className="col-span-2 rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">Nama murid</dt><dd className="font-bold text-slate-900">{studentName || 'Murid'}</dd></div>
              <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">Kelas</dt><dd className="font-bold text-slate-900">{studentClass || '-'}</dd></div>
              <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">Mata ujian</dt><dd className="font-bold text-slate-900">{mapel}</dd></div>
              <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">Jumlah soal</dt><dd className="font-bold text-slate-900">30 soal</dd></div>
              <div className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-slate-500">Waktu pengerjaan</dt><dd className="font-bold text-slate-900">Sesuai durasi token</dd></div>
            </dl>
            <p className="mt-3 text-xs leading-relaxed text-slate-600">Waktu mulai dihitung setelah sesi ujian berhasil dibuat. Setelah dimulai, jawaban tersimpan otomatis dan waktu tidak berhenti saat halaman ditutup.</p>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setShowStartConfirm(false)} className="rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">Periksa kembali</button>
              <button type="button" disabled={busy} onClick={() => { setShowStartConfirm(false); void startAssessment(); }} className="rounded-xl bg-blue-700 px-4 py-3 text-sm font-extrabold text-white hover:bg-blue-800 disabled:opacity-50">{busy ? 'Menyiapkan...' : 'Ya, mulai ujian'}</button>
            </div>
          </div>
        </div>
      )}
      {sessionMoved && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center bg-slate-950/80 p-4" role="alertdialog" aria-modal="true" aria-labelledby="session-moved-title">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-2xl">
            <h2 id="session-moved-title" className="text-lg font-extrabold text-slate-900">Sesi ujian berpindah</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">Sesi ujian telah dibuka di tab atau perangkat lain. Gunakan tab terbaru untuk melanjutkan. Tab ini dikunci dan tidak dapat menyimpan atau mengirim jawaban.</p>
            <button type="button" onClick={onClose} className="mt-5 min-h-11 w-full rounded-xl bg-blue-700 px-4 py-3 text-sm font-bold text-white">Tutup tab ujian ini</button>
          </div>
        </div>
      )}
    </section>
  );
};
