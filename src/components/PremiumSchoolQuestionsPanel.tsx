import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, RefreshCw, Send, ShieldAlert, XCircle } from "lucide-react";
import { supabase } from "../lib/supabase";
import { toUserFacingError } from "../lib/userFacingErrors";

type PremiumQuestion = {
  id: string; mapel: string; jenjang: string; question_payload: any; ai_evaluation: any;
  ai_status: string; school_status: string; school_review_note?: string | null;
  central_status: string; created_at: string;
};

interface Props { sessionToken: string; authorName?: string; }

export const PremiumSchoolQuestionsPanel: React.FC<Props> = ({ sessionToken, authorName }) => {
  const [items, setItems] = useState<PremiumQuestion[]>([]);
  const [premiumRequired, setPremiumRequired] = useState(false);
  const [requestingPremium, setRequestingPremium] = useState(false);
  const [mapel, setMapel] = useState("Bahasa Indonesia");
  const [questionText, setQuestionText] = useState("");
  const [optionsText, setOptionsText] = useState("Pilihan A\nPilihan B\nPilihan C\nPilihan D");
  const [answerIndex, setAnswerIndex] = useState("0");
  const [competency, setCompetency] = useState("");
  const [element, setElement] = useState("");
  const [subElement, setSubElement] = useState("");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!sessionToken) return;
    setLoading(true); setError(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("panduin-api", {
        body: { action: "premium_list_school_questions", sessionToken },
      });
      if (invokeError) throw invokeError;
      if (!data?.success) {
        const message = toUserFacingError(data?.message, "Ruang Premium belum dapat dimuat.");
        if (message.toLowerCase().includes("paket premium")) setPremiumRequired(true);
        throw new Error(message);
      }
      setPremiumRequired(false);
      setItems(data.items || []);
    } catch (err: any) {
      setError(toUserFacingError(err, "Gagal memuat ruang Premium."));
    } finally { setLoading(false); }
  }, [sessionToken]);

  useEffect(() => { void load(); }, [load]);

  const requestPremium = async () => {
    setRequestingPremium(true); setError(null); setMessage(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("panduin-api", {
        body: { action: "school_request_premium", sessionToken },
      });
      if (invokeError) throw invokeError;
      if (!data?.success) throw new Error(toUserFacingError(data?.message, "Pengajuan Premium gagal."));
      setMessage(data.message || "Pengajuan Premium terkirim.");
    } catch (err: any) { setError(toUserFacingError(err, "Pengajuan Premium gagal.")); }
    finally { setRequestingPremium(false); }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setSubmitting(true); setError(null); setMessage(null);
    try {
      const options = optionsText.split("\n").map(x => x.trim()).filter(Boolean);
      const correctAnswer = Number(answerIndex);
      if (options.length < 3 || !Number.isInteger(correctAnswer) || correctAnswer < 0 || correctAnswer >= options.length) {
        throw new Error("Isi minimal tiga opsi dan pilih indeks kunci jawaban yang valid.");
      }
      const { data, error: invokeError } = await supabase.functions.invoke("panduin-api", {
        body: {
          action: "premium_submit_school_question", sessionToken, authorName,
          question: {
            mapel, elemen: element, subElemen: subElement, questionType: "pg_tunggal", targetLevel: "level_0",
            competencyIndicator: competency, stimulusType: "none", questionText,
            options, correctAnswer, hintText: "", explanationText: "",
          },
        },
      });
      if (invokeError) throw invokeError;
      if (!data?.success) throw new Error(toUserFacingError(data?.message, "Review AI gagal dijalankan."));
      setMessage(data.message || "Soal dikirim untuk review.");
      setQuestionText(""); setCompetency(""); setElement(""); setSubElement("");
      await load();
    } catch (err: any) { setError(toUserFacingError(err, "Gagal mengirim soal.")); }
    finally { setSubmitting(false); }
  };

  const decide = async (item: PremiumQuestion, decision: "school_approved" | "school_rejected") => {
    const note = (notes[item.id] || "").trim();
    if (note.length < 8) { setError("Catatan persetujuan/penolakan minimal 8 karakter."); return; }
    setBusyId(item.id); setError(null); setMessage(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("panduin-api", {
        body: { action: "premium_review_school_question", sessionToken, questionId: item.id, decision, reviewNote: note },
      });
      if (invokeError) throw invokeError;
      if (!data?.success) throw new Error(toUserFacingError(data?.message, "Keputusan sekolah gagal disimpan."));
      setMessage(data.message || "Keputusan sekolah tersimpan.");
      await load();
    } catch (err: any) { setError(toUserFacingError(err, "Keputusan sekolah gagal disimpan.")); }
    finally { setBusyId(null); }
  };

  const statusLabel = (value: string) => ({
    pending_school_review: "Menunggu sekolah", school_approved: "Disetujui sekolah",
    school_rejected: "Ditolak sekolah", queued: "Antrean Admin", approved_for_shared_curation: "Lolos ke kurasi bersama",
    rejected: "Ditolak Admin",
  } as Record<string,string>)[value] || value;

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-sm text-slate-900">Bank Soal Privat Premium</h3>
          <p className="text-xs text-slate-500 mt-1">Soal hanya milik sekolah ini. Review AI bukan persetujuan otomatis.</p>
        </div>
        <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 border rounded-lg px-3 py-2 text-xs font-bold">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Muat ulang
        </button>
      </header>

      {premiumRequired && <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-2">
        <h4 className="font-bold text-sm text-amber-900">Paket Premium belum aktif</h4>
        <p className="text-xs text-amber-800">Ajukan paket Premium dari sini. Fitur input soal akan terbuka setelah Admin Dinas memverifikasi pembayaran dan mengaktifkan masa langganan.</p>
        <button type="button" onClick={() => void requestPremium()} disabled={requestingPremium} className="rounded-lg bg-amber-600 text-white px-4 py-2.5 text-xs font-bold disabled:opacity-50">
          {requestingPremium ? "Mengirim pengajuan..." : "Ajukan Paket Premium"}
        </button>
      </div>}
      {!premiumRequired && <form onSubmit={submit} className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 space-y-3">
        <h4 className="font-bold text-sm text-slate-900">Input soal sendiri + review AI</h4>
        <select value={mapel} onChange={e => setMapel(e.target.value)} className="w-full border rounded-lg p-2 text-sm bg-white">
          <option>Bahasa Indonesia</option><option>Matematika</option>
        </select>
        <input value={element} onChange={e => setElement(e.target.value)} placeholder="Elemen soal (wajib untuk filter elemen)" className="w-full border rounded-lg p-2 text-sm bg-white" />
        <input value={subElement} onChange={e => setSubElement(e.target.value)} placeholder="Subelemen soal (opsional)" className="w-full border rounded-lg p-2 text-sm bg-white" />
        <input value={competency} onChange={e => setCompetency(e.target.value)} placeholder="Indikator/kompetensi yang dituju" className="w-full border rounded-lg p-2 text-sm bg-white" />
        <textarea required minLength={10} value={questionText} onChange={e => setQuestionText(e.target.value)} rows={4} placeholder="Tulis pertanyaan..." className="w-full border rounded-lg p-3 text-sm bg-white" />
        <textarea value={optionsText} onChange={e => setOptionsText(e.target.value)} rows={4} placeholder="Satu opsi per baris" className="w-full border rounded-lg p-3 text-sm bg-white" />
        <label className="block text-xs font-semibold text-slate-600">Nomor opsi yang benar (mulai dari 0)</label>
        <input type="number" min="0" max="4" value={answerIndex} onChange={e => setAnswerIndex(e.target.value)} className="w-28 border rounded-lg p-2 text-sm bg-white" />
        <p className="text-xs text-slate-500">AI akan memeriksa kualitas soal. Setelah itu, soal menunggu keputusan sekolah dan tetap tercatat pada antrean Admin pusat.</p>
        <button disabled={submitting} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 text-white px-4 py-2.5 text-xs font-bold disabled:opacity-50">
          <Send className="w-4 h-4" /> {submitting ? "AI sedang mereview..." : "Kirim untuk Review AI"}
        </button>
      </form>}

      {error && <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 flex gap-2"><ShieldAlert className="w-4 h-4 shrink-0" />{error}</div>}
      {message && <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">{message}</div>}
      <div className="space-y-3">
        <h4 className="font-bold text-sm">Soal sekolah ({items.length})</h4>
        {items.map(item => {
          const q = item.question_payload || {}, ev = item.ai_evaluation || {};
          return <article key={item.id} className="border rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="font-bold">{item.jenjang} • {item.mapel}</span>
              <span className="rounded-full bg-slate-100 px-2 py-1">{statusLabel(item.school_status)}</span>
              <span className="rounded-full bg-blue-50 text-blue-700 px-2 py-1">{statusLabel(item.central_status)}</span>
            </div>
            <p className="text-sm font-semibold whitespace-pre-wrap">{q.questionText}</p>
            <ol className="list-[upper-alpha] pl-5 text-xs space-y-1">{(q.options || []).map((x: string, i: number) => <li key={i}>{x}</li>)}</ol>
            <div className="rounded-lg bg-slate-50 p-3 text-xs">
              <strong>Hasil AI: {ev.status || item.ai_status} • {ev.totalScore ?? "—"}/20</strong>
              <p className="mt-1">{ev.summaryHeadline || "Review AI tersimpan."}</p>
              {(ev.revisionSuggestions || []).map((x: string, i: number) => <p key={i}>• {x}</p>)}
            </div>
            {item.school_status === "pending_school_review" && <>
              <textarea rows={2} value={notes[item.id] || ""} onChange={e => setNotes(prev => ({...prev,[item.id]:e.target.value}))} placeholder="Catatan sekolah (minimal 8 karakter)" className="w-full border rounded-lg p-2 text-xs" />
              <div className="flex justify-end gap-2">
                <button type="button" disabled={busyId === item.id} onClick={() => void decide(item,"school_rejected")} className="inline-flex items-center gap-1 rounded-lg border border-rose-200 text-rose-700 px-3 py-2 text-xs font-bold"><XCircle className="w-4 h-4"/>Tolak</button>
                <button type="button" disabled={busyId === item.id} onClick={() => void decide(item,"school_approved")} className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 text-white px-3 py-2 text-xs font-bold"><CheckCircle2 className="w-4 h-4"/>Approve privat</button>
              </div>
            </>}
          </article>;
        })}
        {!loading && items.length === 0 && <p className="text-xs text-slate-500 border rounded-lg p-4 text-center">Belum ada soal Premium untuk sekolah ini.</p>}
      </div>
    </section>
  );
};
