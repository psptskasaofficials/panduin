import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, RefreshCw, ShieldCheck } from "lucide-react";
import { supabase } from "../lib/supabase";
import { toUserFacingError } from "../lib/userFacingErrors";
import { parseOptionContent } from "../lib/questionPackage";
import { StimulusRenderer } from "./StimulusRenderer";
import { QuestionImage } from "./QuestionImage";
import { PaginationControls } from "./PaginationControls";

type ReviewItem = {
  question_id: string;
  jenjang: string;
  mapel: string;
  review_status: string;
  review_note: string | null;
  question: Record<string, any>;
};

const resolveStimulusType = (question: Record<string, any>, payload: any): "teks" | "tabel_json" | "chart_json" | "gambar_url" | "none" => {
  const allowed = ["teks", "tabel_json", "chart_json", "gambar_url", "none"];
  const explicit = String(question.stimulus_type || payload?.stimulus_type || payload?.type || "").toLowerCase();
  if (allowed.includes(explicit)) return explicit as "teks" | "tabel_json" | "chart_json" | "gambar_url" | "none";
  if (typeof payload === "string" || payload?.body || payload?.teks || payload?.text) return "teks";
  if (payload?.headers && payload?.rows) return "tabel_json";
  if (payload?.bars || (payload?.labels && payload?.values)) return "chart_json";
  if (payload?.gambar_url || payload?.image_url || payload?.url || payload?.extra_images?.length) return "gambar_url";
  return "none";
};

const formatAnswerKey = (value: any): string => {
  if (Array.isArray(value)) return value.map(formatAnswerKey).join(", ");
  if (typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 4) {
    return ["A", "B", "C", "D", "E"][value];
  }
  if (typeof value === "boolean") return value ? "Benar" : "Salah";
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (/^[0-4]$/.test(normalized)) return ["A", "B", "C", "D", "E"][Number(normalized)];
    if (normalized === "true") return "Benar";
    if (normalized === "false") return "Salah";
    return value;
  }
  if (value && typeof value === "object") {
    const mapped = Object.fromEntries(Object.entries(value).map(([key, nested]) => [key, formatAnswerKey(nested)]));
    return JSON.stringify(mapped);
  }
  return value == null ? "—" : String(value);
};

const decisions = [
  { value: "content_pass", label: "Lulus konten", style: "bg-emerald-600 text-white" },
  { value: "revised_pending_recheck", label: "Perlu cek ulang", style: "bg-amber-100 text-amber-900" },
  { value: "hold_visual", label: "Tahan: visual", style: "bg-slate-100 text-slate-800" },
  { value: "hold_source", label: "Tahan: sumber", style: "bg-slate-100 text-slate-800" },
  { value: "hold_evidence", label: "Tahan: bukti", style: "bg-slate-100 text-slate-800" },
  { value: "hold_safety", label: "Tahan: keamanan", style: "bg-rose-100 text-rose-800" },
];

export const V11ContentReviewPanel: React.FC<{ adminSessionToken: string; initialQuestionId?: string | null }> = ({ adminSessionToken, initialQuestionId }) => {
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [schoolItems, setSchoolItems] = useState<any[]>([]);
  const [schoolNotes, setSchoolNotes] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [jenjang, setJenjang] = useState("ALL");
  const [mapel, setMapel] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 10;
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!adminSessionToken) { setError("Sesi Admin tidak tersedia."); return; }
    setLoading(true); setError(null);
    try {
      const [contentResult, schoolResult] = await Promise.all([
        supabase.functions.invoke("panduin-api", { body: { action: "admin_list_v1_1_content_reviews", adminSessionToken } }),
        supabase.functions.invoke("panduin-api", { body: { action: "admin_list_school_premium_questions", adminSessionToken } }),
      ]);
      if (contentResult.error) throw contentResult.error;
      if (schoolResult.error) throw schoolResult.error;
      if (!contentResult.data?.success) throw new Error(toUserFacingError(contentResult.data?.message, "Antrean pemeriksaan konten gagal dimuat."));
      if (!schoolResult.data?.success) throw new Error(toUserFacingError(schoolResult.data?.message, "Soal kiriman sekolah gagal dimuat."));
      setItems(contentResult.data.items || []);
      setSchoolItems(schoolResult.data.items || []);
    } catch (err: any) {
      setError(toUserFacingError(err, "Antrean pemeriksaan konten gagal dimuat."));
    } finally { setLoading(false); }
  }, [adminSessionToken]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (!initialQuestionId) return;
    setSearchQuery(initialQuestionId);
    setCurrentPage(1);
    setJenjang("ALL");
    setMapel("ALL");
  }, [initialQuestionId]);

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase("id");
    return items.filter((item) => {
      const q = item.question || {};
      const searchable = [
        item.question_id, item.jenjang, item.mapel, q.question_text, q.pertanyaan,
        q.elemen, q.sub_elemen, q.competency_indicator, q.explanation_text,
        typeof q.stimulus_content === "string" ? q.stimulus_content : JSON.stringify(q.stimulus_content || q.stimulus_data || ""),
      ].filter(Boolean).join(" ").toLocaleLowerCase("id");
      return (jenjang === "ALL" || item.jenjang === jenjang) &&
        (mapel === "ALL" || item.mapel === mapel) &&
        (!query || searchable.includes(query));
    });
  }, [items, jenjang, mapel, searchQuery]);

  const pageItems = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const decide = async (item: ReviewItem, decision: string) => {
    const note = (notes[item.question_id] || "").trim();
    setBusyId(item.question_id); setError(null); setMessage(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("panduin-api", {
        body: { action: "admin_review_v1_1_question_content", adminSessionToken,
          questionId: item.question_id, decision, reviewNote: note },
      });
      if (invokeError) throw invokeError;
      if (!data?.success) throw new Error(toUserFacingError(data?.message, "Keputusan pemeriksaan gagal disimpan."));
      if (data?.review?.review_status !== decision) {
        throw new Error("Status keputusan belum terkonfirmasi dari database. Muat ulang antrean sebelum melanjutkan.");
      }
      setMessage(data.message || "Keputusan pemeriksaan tersimpan dan tercatat.");
      // Re-fetch the authoritative queue so a stale/failed database update cannot be
      // mistaken for a successful removal from the review list.
      await load();
    } catch (err: any) {
      setError(toUserFacingError(err, "Keputusan pemeriksaan gagal disimpan."));
    } finally { setBusyId(null); }
  };

  const decideSchoolQuestion = async (item: any, decision: "approved_for_shared_curation" | "rejected") => {
    const note = (schoolNotes[item.id] || "").trim();
    if (note.length < 8) { setError("Catatan Admin minimal 8 karakter."); return; }
    setBusyId(item.id); setError(null); setMessage(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("panduin-api", {
        body: { action: "admin_review_school_premium_question", adminSessionToken, questionId: item.id, decision, reviewNote: note },
      });
      if (invokeError) throw invokeError;
      if (!data?.success) throw new Error(toUserFacingError(data?.message, "Keputusan soal sekolah gagal disimpan."));
      setMessage(data.message || "Keputusan soal sekolah tersimpan.");
      await load();
    } catch (err: any) { setError(toUserFacingError(err, "Keputusan soal sekolah gagal disimpan.")); }
    finally { setBusyId(null); }
  };

  const questionText = (q: Record<string, any>) => q.question_text || q.pertanyaan || "Teks soal tidak tersedia.";
  const options = (q: Record<string, any>) => Array.isArray(q.options_json) ? q.options_json :
    (Array.isArray(q.opsi_kunci_json) ? q.opsi_kunci_json : []);
  const stimulus = (q: Record<string, any>) => q.stimulus_content ?? q.stimulus_data ?? q.stimulus_payload ?? null;

  return (
    <section className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#1868DB]" /> Pemeriksaan Konten Soal V1.1
          </h2>
          <p className="text-xs text-slate-500 mt-1">Periksa stimulus, konstruksi soal, opsi, kunci, pembahasan, sumber, dan keamanan. Keputusan ini terpisah dari persetujuan mapping.</p>
        </div>
        <button type="button" onClick={() => void load()} disabled={loading}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold disabled:opacity-50">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Muat Ulang
        </button>
      </div>
      <div className="flex flex-wrap gap-2 items-center">
        <select aria-label="Filter jenjang pemeriksaan" value={jenjang} onChange={(e) => { setJenjang(e.target.value); setCurrentPage(1); }} className="border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white">
          <option value="ALL">Semua jenjang</option><option value="SD">SD</option><option value="SMP">SMP</option><option value="SMA/SMK">SMA/SMK</option>
        </select>
        <select aria-label="Filter mata pelajaran pemeriksaan" value={mapel} onChange={(e) => { setMapel(e.target.value); setCurrentPage(1); }} className="border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white">
          <option value="ALL">Semua mata pelajaran</option><option value="Bahasa Indonesia">Bahasa Indonesia</option><option value="Matematika">Matematika</option><option value="Bahasa Inggris">Bahasa Inggris</option>
        </select>
        <input type="search" value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
          aria-label="Cari soal untuk pemeriksaan konten" placeholder="Cari teks soal, elemen, atau ID..."
          className="min-w-[220px] flex-1 border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white" />
        <span className="text-xs text-slate-500">{filtered.length} dari {items.length} soal pada antrean</span>
      </div>
      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 flex gap-2"><AlertCircle className="w-4 h-4 shrink-0" />{error}</div>}
      {message && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">{message}</div>}
      {loading && <p className="text-xs text-slate-500">Memuat antrean pemeriksaan...</p>}
      {!loading && !filtered.length && !error && <div className="rounded-xl bg-slate-50 border border-slate-200 p-5 text-center text-xs text-slate-500">
        {initialQuestionId ? <>Soal dengan ID <strong>{initialQuestionId}</strong> tidak ditemukan pada antrean Review Konten. Muat ulang antrean atau pastikan soal masih aktif dan termasuk Bank Soal Bersama.</> : "Tidak ada soal pada antrean/filter ini."}
      </div>}
      <div className="space-y-3">
        {pageItems.map((item) => {
          const q = item.question || {};
          const choices = options(q);
          const stimulusPayload = stimulus(q);
          return (
            <article key={item.question_id} className="rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="flex flex-wrap gap-2 items-center text-xs">
                <strong>{item.jenjang} • {item.mapel}</strong><span className="text-slate-500">Status: {item.review_status}</span>
                {q.elemen && <span className="text-slate-500">Elemen: {q.elemen}</span>}
              </div>
              {stimulusPayload != null && (
                <div className="space-y-2">
                  <strong className="text-xs text-slate-600">Stimulus:</strong>
                  <StimulusRenderer type={resolveStimulusType(q, stimulusPayload)} payload={stimulusPayload} />
                </div>
              )}
              <div className="text-sm font-semibold text-slate-900 whitespace-pre-wrap">{questionText(q)}</div>
              {choices.length > 0 && <ol className="list-[upper-alpha] pl-5 space-y-2 text-xs text-slate-700">{choices.map((choice: any, index: number) => {
                const parsed = parseOptionContent(typeof choice === "string" ? choice : JSON.stringify(choice));
                return <li key={index} className="space-y-1">
                  {parsed.text && <span className="whitespace-pre-wrap">{parsed.text}</span>}
                  {parsed.images.map((src, imageIndex) => <QuestionImage key={imageIndex} src={src} alt={`Gambar opsi ${index + 1}`} className="max-h-36 max-w-full rounded-lg border border-slate-200 bg-white p-1 object-contain" />)}
                </li>;
              })}</ol>}
              <div className="rounded-lg border border-amber-100 bg-amber-50/60 p-3 space-y-1 text-xs">
                <p><strong>Kunci jawaban:</strong> {formatAnswerKey(q.correct_answer ?? q.opsi_kunci_json ?? null)}</p>
                <p><strong>Petunjuk:</strong> {q.hint_text || q.petunjuk_visual || "—"}</p>
                <p><strong>Pembahasan:</strong> {q.explanation_text || "—"}</p>
                <p><strong>Indikator:</strong> {q.competency_indicator || q.sub_elemen || "—"}</p>
              </div>
              <textarea value={notes[item.question_id] || ""} onChange={(e) => setNotes((prev) => ({ ...prev, [item.question_id]: e.target.value }))}
                rows={3} maxLength={2000} placeholder="Catatan hasil pemeriksaan (opsional). Jelaskan alasan keputusan atau bukti jika diperlukan."
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
              <div className="flex flex-wrap gap-2">
                {decisions.map((decision) => <button key={decision.value} type="button" disabled={busyId === item.question_id}
                  onClick={() => void decide(item, decision.value)}
                  className={`rounded-lg px-3 py-2 text-xs font-bold disabled:opacity-50 ${decision.style}`}>
                  {busyId === item.question_id ? "Menyimpan..." : decision.label}
                </button>)}
              </div>
            </article>
          );
        })}
        <PaginationControls page={currentPage} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setCurrentPage} />
      <div className="mt-6 border-t border-slate-200 pt-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><h3 className="font-bold text-sm text-slate-900">Soal Kiriman Sekolah</h3>
            <p className="text-xs text-slate-500 mt-1">Terintegrasi dalam Review Konten. Soal yang disetujui KS tetap tersedia untuk latihan mandiri sekolah; pemeriksaan Admin menentukan apakah soal diteruskan ke kurasi Bank Soal Bersama.</p></div>
          <span className="text-xs text-slate-500">{schoolItems.length} soal menunggu review</span>
        </div>
        {schoolItems.map((item) => {
          const q = item.question_payload || {}, ev = item.ai_evaluation || {};
          return <article key={`school-${item.id}`} className="rounded-xl border border-indigo-200 bg-indigo-50/30 p-4 space-y-3">
            <div className="flex flex-wrap gap-2 items-center text-xs"><strong>{item.school?.nama_sekolah || "Sekolah tidak ditemukan"}</strong>
              <span className="text-slate-500">NPSN {item.npsn}</span><span className="text-slate-500">{item.jenjang} • {item.mapel}</span>
              <span className="rounded-full bg-indigo-100 text-indigo-800 px-2 py-1">Kiriman sekolah • Disetujui KS</span></div>
            <div className="text-sm font-semibold whitespace-pre-wrap">{q.questionText || "Teks soal tidak tersedia."}</div>
            {Array.isArray(q.options) && q.options.length > 0 && <ol className="list-[upper-alpha] pl-5 space-y-1 text-xs">{q.options.map((option: any, index: number) => <li key={index}>{typeof option === "string" ? option : JSON.stringify(option)}</li>)}</ol>}
            <div className="rounded-lg border border-slate-200 bg-white p-3 text-xs space-y-1">
              <p><strong>Penyusun:</strong> {item.author_name || "—"}</p><p><strong>Catatan KS:</strong> {item.school_review_note || "—"}</p>
              <p><strong>Evaluasi AI:</strong> {ev.summaryHeadline || (item.ai_status === "not_evaluated" ? "Belum dinilai AI." : ev.status || item.ai_status || "—")}</p>
              <p><strong>Status latihan mandiri:</strong> Disetujui KS; mengikuti masa aktif Premium sekolah.</p></div>
            <textarea value={schoolNotes[item.id] || ""} onChange={(e) => setSchoolNotes((prev) => ({ ...prev, [item.id]: e.target.value }))} rows={2} placeholder="Catatan Admin (minimal 8 karakter)" className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white" />
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busyId === item.id} onClick={() => void decideSchoolQuestion(item, "rejected")} className="rounded-lg border border-rose-200 text-rose-700 px-3 py-2 text-xs font-bold disabled:opacity-50">Tolak dari kurasi bersama</button>
              <button type="button" disabled={busyId === item.id} onClick={() => void decideSchoolQuestion(item, "approved_for_shared_curation")} className="rounded-lg bg-emerald-600 text-white px-3 py-2 text-xs font-bold disabled:opacity-50">Teruskan ke kurasi bersama</button>
            </div>
          </article>;
        })}
        {!loading && schoolItems.length === 0 && <p className="rounded-xl border border-slate-200 p-4 text-center text-xs text-slate-500">Belum ada kiriman sekolah yang menunggu pemeriksaan Admin.</p>}
      </div>
      </div>
    </section>
  );
};
