import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, RefreshCw, RotateCcw, ShieldAlert, XCircle } from "lucide-react";
import { supabase } from "../lib/supabase";
import { toUserFacingError } from "../lib/userFacingErrors";

interface Props { staffSessionToken: string; }

export const HeadmasterCuratorDraftReviewPanel: React.FC<Props> = ({ staffSessionToken }) => {
  const [items, setItems] = useState<any[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!staffSessionToken) { setError("Sesi Kepala Sekolah tidak tersedia."); return; }
    setLoading(true); setError(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("panduin-api", {
        body: { action: "school_list_curator_drafts", staffSessionToken },
      });
      if (invokeError) throw invokeError;
      if (!data?.success) throw new Error(toUserFacingError(data?.message, "Draf soal sekolah gagal dimuat."));
      setItems(data.items || []);
    } catch (err: any) { setError(toUserFacingError(err, "Gagal memuat draf soal sekolah.")); }
    finally { setLoading(false); }
  }, [staffSessionToken]);

  useEffect(() => { void load(); }, [load]);

  const decide = async (item: any, decision: "approved" | "revision" | "rejected") => {
    const note = (notes[item.id] || "").trim();
    if (decision !== "approved" && note.length < 8) {
      setError("Catatan revisi atau penolakan minimal 8 karakter."); return;
    }
    setBusyId(item.id); setError(null); setMessage(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("panduin-api", {
        body: { action: "school_review_curator_draft", staffSessionToken, draftId: item.id, decision, reviewNote: note },
      });
      if (invokeError) throw invokeError;
      if (!data?.success) throw new Error(toUserFacingError(data?.message, "Keputusan KS gagal disimpan."));
      setMessage(data.message || "Keputusan KS tersimpan.");
      await load();
    } catch (err: any) { setError(toUserFacingError(err, "Keputusan KS gagal disimpan.")); }
    finally { setBusyId(null); }
  };

  const statusLabel: Record<string, string> = {
    pending: "Menunggu persetujuan KS", approved: "Disetujui KS",
    revision: "Perlu revisi", rejected: "Ditolak KS",
  };

  return <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="font-bold text-sm text-slate-900">Review Soal dari Guru / Kurator</h2>
        <p className="text-xs text-slate-500 mt-1">Soal yang disetujui langsung tersedia di Latihan Mandiri sekolah dan diteruskan ke Review Konten Admin. Persetujuan KS tidak menerbitkan soal ke Bank Soal.</p>
      </div>
      <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 border rounded-lg px-3 py-2 text-xs font-bold disabled:opacity-50">
        <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Muat ulang
      </button>
    </header>
    {error && <div role="alert" className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 flex gap-2"><ShieldAlert className="w-4 h-4 shrink-0"/>{error}</div>}
    {message && <div role="status" className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">{message}</div>}
    <p className="text-xs text-slate-500">{items.length} draf tercatat</p>
    {items.map((item) => <article key={item.id} className="border border-slate-200 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap gap-2 items-center text-xs">
        <strong>{item.jenjang} • {item.mapel}</strong>
        <span className="rounded-full bg-slate-100 px-2 py-1">{statusLabel[item.ks_review_status] || item.ks_review_status}</span>
        <span className="text-slate-500">{item.author_name} • {new Date(item.created_at).toLocaleString("id-ID")}</span>
      </div>
      {item.elemen && <p className="text-xs text-slate-500">Elemen: {item.elemen}</p>}
      {item.stimulus_data && <div className="rounded-lg bg-slate-50 p-3 text-xs whitespace-pre-wrap"><strong>Stimulus</strong><p>{typeof item.stimulus_data === "string" ? item.stimulus_data : JSON.stringify(item.stimulus_data, null, 2)}</p></div>}
      <p className="text-sm font-semibold whitespace-pre-wrap">{item.question_text}</p>
      <ol className="list-[upper-alpha] pl-5 text-xs space-y-1">{(item.options_json || []).map((option: any, index: number) => <li key={index}>{typeof option === "string" ? option : JSON.stringify(option)}</li>)}</ol>
      <div className="rounded-lg bg-amber-50 p-3 text-xs space-y-1">
        <p><strong>Kunci:</strong> {JSON.stringify(item.correct_answer)}</p>
        <p><strong>Indikator:</strong> {item.competency_indicator || "—"}</p>
        <p><strong>Pembahasan:</strong> {item.explanation_text || "—"}</p>
      </div>
      {item.ks_review_note && <p className="text-xs text-slate-600">Catatan sebelumnya: {item.ks_review_note}</p>}
      {item.ks_review_status !== "approved" && <textarea rows={2} value={notes[item.id] || ""} onChange={(e) => setNotes((prev) => ({ ...prev, [item.id]: e.target.value }))} placeholder="Catatan revisi / penolakan (minimal 8 karakter)" className="w-full border rounded-lg p-2 text-xs"/>}
      {item.ks_review_status !== "approved" && <div className="flex flex-wrap justify-end gap-2">
        <button type="button" disabled={busyId === item.id} onClick={() => void decide(item, "rejected")} className="inline-flex items-center gap-1 border border-rose-200 text-rose-700 rounded-lg px-3 py-2 text-xs font-bold disabled:opacity-50"><XCircle className="w-4 h-4"/>Tolak</button>
        <button type="button" disabled={busyId === item.id} onClick={() => void decide(item, "revision")} className="inline-flex items-center gap-1 border border-amber-200 text-amber-800 rounded-lg px-3 py-2 text-xs font-bold disabled:opacity-50"><RotateCcw className="w-4 h-4"/>Kembalikan untuk revisi</button>
        <button type="button" disabled={busyId === item.id} onClick={() => void decide(item, "approved")} className="inline-flex items-center gap-1 bg-emerald-600 text-white rounded-lg px-3 py-2 text-xs font-bold disabled:opacity-50"><CheckCircle2 className="w-4 h-4"/>Setujui untuk Latihan Mandiri & Review Admin</button>
      </div>}
    </article>)}
    {!loading && items.length === 0 && <div className="rounded-lg border p-5 text-center text-xs text-slate-500">Belum ada draf soal dari Guru / Kurator.</div>}
  </section>;
};
