import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, RefreshCw, Send, ShieldAlert, XCircle } from "lucide-react";
import { supabase } from "../lib/supabase";
import { toUserFacingError } from "../lib/userFacingErrors";

type Item = { id: string; author_name: string; jenjang: string; mapel: string; question_payload: any; ai_evaluation: any; ai_status: string; school_status: string; central_status: string; school_review_note?: string | null; created_at: string };
type Props = { staffSessionToken: string; role: "teacher" | "headmaster"; schoolJenjang?: string };

export const SchoolQuestionWorkspace: React.FC<Props> = ({ staffSessionToken, role, schoolJenjang = "SD" }) => {
  const [items, setItems] = useState<Item[]>([]);
  const [mapel, setMapel] = useState("Bahasa Indonesia");
  const [element, setElement] = useState("");
  const [subElement, setSubElement] = useState("");
  const [competency, setCompetency] = useState("");
  const [questionText, setQuestionText] = useState("");
  const [optionsText, setOptionsText] = useState("Pilihan A\nPilihan B\nPilihan C\nPilihan D");
  const [answerIndex, setAnswerIndex] = useState("0");
  const [notes, setNotes] = useState<Record<string,string>>({});
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploadingDocx, setUploadingDocx] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const invoke = async (body: Record<string, unknown>) => {
    const { data, error: invokeError } = await supabase.functions.invoke("panduin-api", { body: { ...body, staffSessionToken } });
    if (invokeError) throw invokeError;
    if (!data?.success) throw new Error(toUserFacingError(data?.message, "Permintaan gagal diproses."));
    return data;
  };

  const load = useCallback(async () => {
    if (role !== "headmaster") return;
    setLoading(true); setError(null);
    try { const data = await invoke({ action: "staff_list_school_questions" }); setItems(data.items || []); }
    catch (e: any) { setError(toUserFacingError(e, "Antrean KS gagal dimuat.")); }
    finally { setLoading(false); }
  }, [staffSessionToken, role]);

  useEffect(() => { void load(); }, [load]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError(null); setMessage(null);
    try {
      const options = optionsText.split("\n").map(x => x.trim()).filter(Boolean);
      const correctAnswer = Number(answerIndex);
      if (options.length < 3 || !Number.isInteger(correctAnswer) || correctAnswer < 0 || correctAnswer >= options.length) throw new Error("Isi minimal tiga opsi dan pilih indeks kunci jawaban yang valid.");
      const data = await invoke({ action: "staff_submit_school_question", question: {
        mapel, elemen: element, subElemen: subElement, questionType: "pg_tunggal", targetLevel: "level_0",
        competencyIndicator: competency, stimulusType: "none", questionText, options, correctAnswer,
        hintText: "", explanationText: "",
      }});
      setMessage(data.message || "Soal masuk antrean KS."); setQuestionText(""); setElement(""); setSubElement(""); setCompetency("");
      if (role === "headmaster") await load();
    } catch (e: any) { setError(toUserFacingError(e, "Gagal mengirim soal.")); }
    finally { setBusy(false); }
  };

  const decide = async (item: Item, decision: "school_approved" | "school_rejected") => {
    const reviewNote = (notes[item.id] || "").trim();
    if (reviewNote.length < 8) { setError("Catatan KS minimal 8 karakter."); return; }
    setBusy(true); setError(null); setMessage(null);
    try { const data = await invoke({ action: "staff_review_school_question", questionId: item.id, decision, reviewNote }); setMessage(data.message || "Keputusan tersimpan."); await load(); }
    catch (e: any) { setError(toUserFacingError(e, "Keputusan KS gagal disimpan.")); }
    finally { setBusy(false); }
  };

  return <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5">
    <header className="flex items-center justify-between gap-3">
      <div><h3 className="font-bold text-sm text-slate-900">{role === "headmaster" ? "Antrean Verifikasi Soal Sekolah" : "Studio Soal Premium"}</h3>
      <p className="text-xs text-slate-500 mt-1">{role === "headmaster" ? "Periksa soal yang dikirim Guru. Persetujuan KS membuka soal untuk latihan mandiri sekolah." : "Buat soal dan kirim ke Kepala Sekolah untuk verifikasi."}</p></div>
      {role === "headmaster" && <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 border rounded-lg px-3 py-2 text-xs font-bold"><RefreshCw className={loading ? "animate-spin" : ""} size={14}/>Muat ulang</button>}
    </header>
    {role === "teacher" && <form onSubmit={submit} className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 space-y-3">
      <h4 className="font-bold text-sm">Tambah soal</h4>
      <select value={mapel} onChange={e => setMapel(e.target.value)} className="w-full border rounded-lg p-2 text-sm bg-white"><option>Bahasa Indonesia</option><option>Matematika</option></select>
      <input required value={element} onChange={e => setElement(e.target.value)} placeholder="Elemen" className="w-full border rounded-lg p-2 text-sm bg-white"/>
      <input value={subElement} onChange={e => setSubElement(e.target.value)} placeholder="Subelemen (opsional)" className="w-full border rounded-lg p-2 text-sm bg-white"/>
      <input value={competency} onChange={e => setCompetency(e.target.value)} placeholder="Indikator/kompetensi (opsional)" className="w-full border rounded-lg p-2 text-sm bg-white"/>
      <textarea required minLength={10} value={questionText} onChange={e => setQuestionText(e.target.value)} rows={4} placeholder="Tulis pertanyaan..." className="w-full border rounded-lg p-3 text-sm bg-white"/>
      <textarea value={optionsText} onChange={e => setOptionsText(e.target.value)} rows={4} placeholder="Satu pilihan per baris" className="w-full border rounded-lg p-3 text-sm bg-white"/>
      <label className="block text-xs font-semibold text-slate-600">Indeks kunci jawaban (mulai dari 0)</label>
      <input type="number" min="0" max="4" value={answerIndex} onChange={e => setAnswerIndex(e.target.value)} className="w-28 border rounded-lg p-2 text-sm bg-white"/>
      <button disabled={busy} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 text-white px-4 py-2.5 text-xs font-bold disabled:opacity-50"><Send size={14}/>{busy ? "Mengirim..." : "Kirim ke KS"}</button>
    </form>}
    {role === "teacher" && <div className="rounded-xl border border-dashed border-slate-300 p-4 space-y-2">
      <h4 className="font-bold text-sm">Upload soal dari DOCX</h4>
      <p className="text-xs text-slate-500">Gunakan Template Penyusunan Soal TKA PANDU TKA. Maksimal 8 MB.</p>
      <input type="file" accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document" disabled={uploadingDocx} onChange={async e => {
        const file = e.target.files?.[0]; e.target.value = "";
        if (!file) return;
        if (!file.name.toLowerCase().endsWith(".docx") || file.size > 8 * 1024 * 1024) { setError("Pilih file DOCX maksimal 8 MB."); return; }
        setUploadingDocx(true); setError(null); setMessage(null);
        try {
          const bytes = new Uint8Array(await file.arrayBuffer()); let binary = "";
          for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
          const result = await invoke({ action: "staff_import_school_docx", docxBase64: btoa(binary) });
          setMessage(result.message || "Impor DOCX selesai.");
          if (role === "headmaster") await load();
        } catch (err: any) { setError(toUserFacingError(err, "Impor DOCX gagal.")); }
        finally { setUploadingDocx(false); }
      }} className="block w-full text-xs"/>
      {uploadingDocx && <p className="text-xs text-indigo-700">Dokumen sedang diproses...</p>}
    </div>
    {role === "teacher" && </div>}
    {role === "headmaster" && <div className="space-y-3">
      <h4 className="font-bold text-sm">Menunggu verifikasi ({items.filter(x => x.school_status === "pending_school_review").length})</h4>
      {items.map(item => { const q = item.question_payload || {}; return <article key={item.id} className="border rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap gap-2 text-xs"><strong>{item.jenjang} • {item.mapel}</strong><span className="rounded-full bg-amber-50 text-amber-800 px-2 py-1">{item.school_status}</span><span className="text-slate-500">Pengirim: {item.author_name}</span></div>
        <p className="text-sm font-semibold whitespace-pre-wrap">{q.questionText}</p>
        <ol className="list-[upper-alpha] pl-5 text-xs space-y-1">{(q.options || []).map((x: string, i: number) => <li key={i}>{x}</li>)}</ol>
        <div className="rounded-lg bg-slate-50 p-3 text-xs"><strong>Review AI: {item.ai_evaluation?.status || item.ai_status} • {item.ai_evaluation?.totalScore ?? "—"}/20</strong><p>{item.ai_evaluation?.summaryHeadline || "Belum ada ringkasan."}</p></div>
        {item.school_status === "pending_school_review" && <><textarea rows={2} value={notes[item.id] || ""} onChange={e => setNotes(v => ({...v,[item.id]:e.target.value}))} placeholder="Catatan KS minimal 8 karakter" className="w-full border rounded-lg p-2 text-xs"/><div className="flex justify-end gap-2"><button type="button" disabled={busy} onClick={() => void decide(item,"school_rejected")} className="inline-flex items-center gap-1 border border-rose-200 text-rose-700 rounded-lg px-3 py-2 text-xs font-bold"><XCircle size={14}/>Kembalikan/Tolak</button><button type="button" disabled={busy} onClick={() => void decide(item,"school_approved")} className="inline-flex items-center gap-1 bg-emerald-600 text-white rounded-lg px-3 py-2 text-xs font-bold"><CheckCircle2 size={14}/>Setujui</button></div></>}
      </article>; })}
      {!loading && items.length === 0 && <p className="border rounded-lg p-4 text-center text-xs text-slate-500">Belum ada soal di antrean sekolah.</p>}
    </div>}
    {error && <div className="flex gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"><ShieldAlert size={14}/>{error}</div>}
    {message && <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">{message}</p>}
    <p className="text-[11px] text-slate-500">Jenjang sekolah: {schoolJenjang}. Persetujuan KS hanya berlaku untuk bank privat sekolah, bukan otomatis masuk Bank Soal Bersama.</p>
  </section>;
};
