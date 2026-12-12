import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCircle2, XCircle, RefreshCw, ShieldCheck, AlertCircle, Sparkles, Pencil, Ban, Save } from "lucide-react";
import { supabase } from "../lib/supabase";
import { toUserFacingError } from "../lib/userFacingErrors";
import { useConfirm } from "./ConfirmDialog";
import { StimulusRenderer } from "./StimulusRenderer";
import { MathText } from "./MathText";
import { QuestionImage } from "./QuestionImage";
import { PaginationControls } from "./PaginationControls";
import { parseOptionContent } from "../lib/questionPackage";

type UnmappedItem = {
  question: any;
  contentGateStatus: string;
  framework: { version_label: string; source_name: string; source_url: string | null } | null;
  options: Array<{ id: string; code: string; label: string; node_type: string }>;
};

type MappingItem = {
  id: string;
  competency_node_id: string;
  mapping_status: "proposed" | "approved" | "rejected" | "withdrawn";
  confidence: number | null;
  rationale: string | null;
  evidence_note: string | null;
  review_note?: string | null;
  updated_at: string;
  contentGateStatus: string;
  question: any;
  competency: { code: string; label: string; node_type: string };
  framework: { version_label: string; source_name: string; source_url: string | null };
};

interface Props {
  adminSessionToken: string;
  onOpenContentReview?: (questionId: string) => void;
}

export const V11MappingApprovalPanel: React.FC<Props> = ({ adminSessionToken, onOpenContentReview }) => {
  const [items, setItems] = useState<MappingItem[]>([]);
  const [unmappedItems, setUnmappedItems] = useState<UnmappedItem[]>([]);
  const [showUnmapped, setShowUnmapped] = useState(false);
  const [unmappedForms, setUnmappedForms] = useState<Record<string, { nodeId: string; rationale: string; evidence: string; note: string }>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [selectedMappingIds, setSelectedMappingIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [jenjang, setJenjang] = useState("ALL");
  const [mapel, setMapel] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [unmappedPage, setUnmappedPage] = useState(1);
  const PAGE_SIZE = 10;
  const [statusFilter, setStatusFilter] = useState<"proposed" | "approved" | "rejected" | "withdrawn">("proposed");
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [analyzingId, setAnalyzingId] = useState<string | null>(null);
  const [analysisById, setAnalysisById] = useState<Record<string, any>>({});
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editOptions, setEditOptions] = useState<Array<{ id: string; code: string; label: string; node_type: string }>>([]);
  const [editNodeId, setEditNodeId] = useState("");
  const [editRationale, setEditRationale] = useState("");
  const [editEvidence, setEditEvidence] = useState("");
  const [editNote, setEditNote] = useState("");
  const [editLoadingId, setEditLoadingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!adminSessionToken) {
      setError("Sesi Admin tidak tersedia. Silakan masuk kembali.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [mappingResponse, unmappedResponse] = await Promise.all([
        supabase.functions.invoke("panduin-api", { body: { action: "admin_list_v1_1_mapping_approvals", adminSessionToken } }),
        supabase.functions.invoke("panduin-api", { body: { action: "admin_list_v1_1_unmapped_questions", adminSessionToken } }),
      ]);
      if (mappingResponse.error) throw mappingResponse.error;
      if (unmappedResponse.error) throw unmappedResponse.error;
      if (!mappingResponse.data?.success) throw new Error(toUserFacingError(mappingResponse.data?.message, "Antrean mapping gagal dimuat."));
      if (!unmappedResponse.data?.success) throw new Error(toUserFacingError(unmappedResponse.data?.message, "Antrean soal tanpa mapping gagal dimuat."));
      setItems(mappingResponse.data.items || []);
      setUnmappedItems(unmappedResponse.data.items || []);
      setSelectedMappingIds([]);
      setAnalysisById({});
    } catch (err: any) {
      setError(toUserFacingError(err, "Antrean persetujuan gagal dimuat."));
    } finally {
      setLoading(false);
    }
  }, [adminSessionToken]);

  useEffect(() => { void load(); }, [load]);

  const filtered = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase("id");
    return items.filter((item) => {
      const q = item.question || {};
      const searchable = [
        q.id, q.question_text, q.pertanyaan, q.elemen, q.sub_elemen,
        item.competency?.code, item.competency?.label, item.framework?.version_label,
        item.rationale, item.evidence_note,
      ].filter(Boolean).join(" ").toLocaleLowerCase("id");
      return item.mapping_status === statusFilter &&
        (jenjang === "ALL" || q.jenjang === jenjang) &&
        (mapel === "ALL" || q.mapel === mapel) &&
        (!query || searchable.includes(query));
    });
  }, [items, jenjang, mapel, searchQuery, statusFilter]);

  const filteredUnmapped = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase("id");
    return unmappedItems.filter((item) => {
      const q = item.question || {};
      const searchable = [
        q.id, q.question_text, q.pertanyaan, q.elemen, q.sub_elemen,
        q.competency_indicator, q.explanation_text,
        typeof q.stimulus_content === "string" ? q.stimulus_content : JSON.stringify(q.stimulus_content || q.stimulus_data || ""),
      ].filter(Boolean).join(" ").toLocaleLowerCase("id");
      return (jenjang === "ALL" || q.jenjang === jenjang) &&
        (mapel === "ALL" || q.mapel === mapel) &&
        (!query || searchable.includes(query));
    });
  }, [unmappedItems, jenjang, mapel, searchQuery]);

  const pageFiltered = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const pageUnmapped = filteredUnmapped.slice((unmappedPage - 1) * PAGE_SIZE, unmappedPage * PAGE_SIZE);

  const validationSummary = useMemo(() => ({
    totalQuestions: new Set(items.map((item) => item.question?.id).filter(Boolean)).size + unmappedItems.length,
    mappedQuestions: new Set(items.map((item) => item.question?.id).filter(Boolean)).size,
    unmappedQuestions: unmappedItems.length,
    proposed: items.filter((item) => item.mapping_status === "proposed").length,
    parentNode: items.filter((item) => !["subkompetensi", "subelemen"].includes(item.competency?.node_type || "")).length,
    lowConfidence: items.filter((item) => typeof item.confidence === "number" && item.confidence < 0.7).length,
    contentBlocked: items.filter((item) => item.contentGateStatus !== "content_pass").length,
  }), [items, unmappedItems]);

  const saveUnmapped = async (item: UnmappedItem) => {
    const q = item.question;
    const form = unmappedForms[q.id];
    if (!form?.nodeId) {
      setError("Pilih kompetensi resmi terlebih dahulu.");
      return;
    }
    setBusyId(q.id); setError(null); setMessage(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("panduin-api", {
        body: { action: "admin_create_v1_1_mapping", adminSessionToken, questionId: q.id,
          competencyNodeId: form.nodeId, rationale: form.rationale.trim(),
          evidenceNote: form.evidence.trim(), reviewNote: form.note.trim() },
      });
      if (invokeError) throw invokeError;
      if (!data?.success) throw new Error(toUserFacingError(data?.message, "Usulan mapping gagal dibuat."));
      setMessage(data.message || "Usulan mapping berhasil dibuat.");
      setUnmappedItems((current) => current.filter((row) => row.question.id !== q.id));
      setUnmappedForms((current) => { const next = { ...current }; delete next[q.id]; return next; });
      await load();
    } catch (err: any) { setError(toUserFacingError(err, "Usulan mapping gagal dibuat.")); }
    finally { setBusyId(null); }
  };

  const analyzeMapping = async (item: MappingItem) => {
    setAnalyzingId(item.id);
    setError(null);
    setMessage(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("panduin-api", {
        body: {
          action: "admin_analyze_v1_1_mapping",
          adminSessionToken,
          questionId: item.question?.id,
          mappingId: item.id,
        },
      });
      if (invokeError) throw invokeError;
      if (!data?.success) throw new Error(toUserFacingError(data?.message, "Analisis AI gagal dijalankan."));
      setAnalysisById((current) => ({ ...current, [item.id]: data }));
    } catch (err: any) {
      setError(toUserFacingError(err, "Analisis AI gagal dijalankan."));
    } finally {
      setAnalyzingId(null);
    }
  };

  const startEdit = async (item: MappingItem) => {
    setEditLoadingId(item.id);
    setError(null);
    setMessage(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("panduin-api", {
        body: {
          action: "admin_list_v1_1_mapping_competency_options",
          adminSessionToken,
          mappingId: item.id,
        },
      });
      if (invokeError) throw invokeError;
      if (!data?.success || !Array.isArray(data.options)) {
        throw new Error(toUserFacingError(data?.message, "Daftar kompetensi resmi gagal dimuat."));
      }
      setEditingId(item.id);
      setEditOptions(data.options);
      setEditNodeId(item.competency_node_id || data.options[0]?.id || "");
      setEditRationale(item.rationale || "");
      setEditEvidence(item.evidence_note || "");
      setEditNote("");
    } catch (err: any) {
      setError(toUserFacingError(err, "Form edit mapping gagal dibuka."));
    } finally {
      setEditLoadingId(null);
    }
  };

  const saveEdit = async (item: MappingItem) => {
    if (!editNodeId) {
      setError("Pilih kompetensi resmi terlebih dahulu.");
      return;
    }
    setBusyId(item.id);
    setError(null);
    setMessage(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("panduin-api", {
        body: {
          action: "admin_edit_v1_1_mapping",
          adminSessionToken,
          mappingId: item.id,
          competencyNodeId: editNodeId,
          rationale: editRationale.trim(),
          evidenceNote: editEvidence.trim(),
          reviewNote: editNote.trim(),
          expectedUpdatedAt: item.updated_at,
        },
      });
      if (invokeError) throw invokeError;
      if (!data?.success) throw new Error(toUserFacingError(data?.message, "Perubahan mapping gagal disimpan."));
      const savedNodeId = data.mapping?.competency_node_id || editNodeId;
      const savedNode = editOptions.find((option) => option.id === savedNodeId);
      if (!savedNode) throw new Error("Kompetensi tersimpan tetapi detail kompetensi tidak ditemukan. Muat ulang antrean untuk menyinkronkan tampilan.");
      setEditingId(null);
      setEditOptions([]);
      setItems((current) => current.map((row) => row.id === item.id
        ? { ...row, competency_node_id: savedNodeId, competency: savedNode,
            mapping_status: "proposed", rationale: editRationale.trim(), evidence_note: editEvidence.trim(),
            review_note: data.mapping?.review_note, updated_at: data.mapping?.updated_at || new Date().toISOString() }
        : row));
      setSelectedMappingIds((current) => current.filter((id) => id !== item.id));
      setCurrentPage(1);
      setStatusFilter("proposed");
      await load();
      setStatusFilter("proposed");
      setMessage(data.message || "Kompetensi mapping berhasil diperbarui. Keputusan sebelumnya dicabut dan kembali ke Usulan untuk persetujuan ulang.");
    } catch (err: any) {
      setError(toUserFacingError(err, "Perubahan mapping gagal disimpan."));
    } finally {
      setBusyId(null);
    }
  };

  const withdrawMapping = async (item: MappingItem) => {
    const reviewNote = (notes[item.id] || "").trim();
    if (reviewNote.length < 12) {
      setError("Alasan pembatalan wajib diisi minimal 12 karakter pada kolom Catatan Admin.");
      return;
    }
    const proceed = await confirm({
      title: "Batalkan Usulan Mapping",
      message: "Usulan ini akan dikeluarkan dari antrean. Data mapping dan riwayat audit tetap disimpan; tidak ada penghapusan permanen.",
      confirmText: "Ya, Batalkan",
      danger: true,
    });
    if (!proceed) return;
    setBusyId(item.id);
    setError(null);
    setMessage(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("panduin-api", {
        body: {
          action: "admin_withdraw_v1_1_mapping",
          adminSessionToken,
          mappingId: item.id,
          reviewNote,
          expectedUpdatedAt: item.updated_at,
        },
      });
      if (invokeError) throw invokeError;
      if (!data?.success) throw new Error(toUserFacingError(data?.message, "Usulan mapping gagal dibatalkan."));
      if (data?.mapping?.mapping_status !== "withdrawn") throw new Error("Status pembatalan belum terkonfirmasi dari database. Muat ulang antrean.");
      setItems((current) => current.map((row) => row.id === item.id ? { ...row, mapping_status: "withdrawn", updated_at: data.mapping.updated_at } : row));
      setSelectedMappingIds((current) => current.filter((id) => id !== item.id));
      setMessage(data.message || "Usulan dibatalkan dan riwayat tetap tersimpan.");
    } catch (err: any) {
      setError(toUserFacingError(err, "Usulan mapping gagal dibatalkan."));
    } finally {
      setBusyId(null);
    }
  };

  const { confirm, node: confirmDialog } = useConfirm();

  const decide = async (item: MappingItem, decision: "approved" | "rejected") => {
    const reviewNote = (notes[item.id] || "").trim();
    const verb = decision === "approved" ? "menyetujui" : "menolak";
    const proceed = await confirm({
      title: decision === "approved" ? "Approve Mapping" : "Tolak Mapping",
      message: `Anda akan ${verb} mapping kompetensi ini. Lanjutkan?`,
      confirmText: decision === "approved" ? "Ya, Approve" : "Ya, Tolak",
      danger: decision === "rejected",
    });
    if (!proceed) return;
    setBusyId(item.id);
    setError(null);
    setMessage(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("panduin-api", {
        body: {
          action: "admin_review_v1_1_mapping",
          adminSessionToken,
          mappingId: item.id,
          decision,
          reviewNote,
        },
      });
      if (invokeError) throw invokeError;
      if (!data?.success) throw new Error(toUserFacingError(data?.message, "Keputusan Admin gagal disimpan."));
      if (data?.mapping?.mapping_status !== decision) throw new Error("Status keputusan belum terkonfirmasi dari database. Muat ulang antrean.");
      // Update the visible item immediately, then reconcile with the authoritative
      // server list so the proposed/approved/rejected counts and tabs cannot go stale.
      setItems((current) => current.map((row) => row.id === item.id
        ? { ...row, mapping_status: decision, review_note: data.mapping.review_note, updated_at: data.mapping.updated_at }
        : row));
      setSelectedMappingIds((current) => current.filter((id) => id !== item.id));
      // After each confirmed decision, return to the Usulan queue. The local
      // status is updated above immediately; reload then reconciles it with the
      // server so a decided mapping cannot remain visible as proposed.
      setCurrentPage(1);
      setStatusFilter("proposed");
      await load();
      setStatusFilter("proposed");
      setMessage(data.message || (decision === "approved"
        ? "Mapping berhasil dipindahkan dari Usulan ke Disetujui."
        : "Mapping berhasil dipindahkan dari Usulan ke Ditolak."));
    } catch (err: any) {
      setError(toUserFacingError(err, "Keputusan Admin gagal disimpan."));
    } finally {
      setBusyId(null);
    }
  };

  const toggleMappingSelection = (mappingId: string, checked: boolean) => {
    setSelectedMappingIds((current) => checked
      ? current.includes(mappingId) ? current : [...current, mappingId]
      : current.filter((id) => id !== mappingId));
  };

  const approveSelected = async () => {
    // Send every selected proposed mapping. The server validates each record
    // independently and commits eligible rows even when another row fails.
    const selected = filtered.filter((item) => selectedMappingIds.includes(item.id) && item.mapping_status === "proposed");
    if (!selected.length) { setError("Pilih minimal satu mapping berstatus Usulan."); return; }
    if (selected.length > 25) { setError("Maksimal 25 mapping dalam satu proses."); return; }
    const proceed = await confirm({
      title: "Approve Mapping Terpilih",
      message: `${selected.length} mapping akan diperiksa satu per satu. Mapping yang lolos akan disetujui; mapping yang tidak lolos tetap menjadi Usulan dan tidak menghentikan item lainnya.`,
      confirmText: `Proses ${selected.length} Mapping`,
    });
    if (!proceed) return;
    setBulkBusy(true); setError(null); setMessage(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("panduin-api", {
        body: { action: "admin_bulk_review_v1_1_mapping", adminSessionToken, mappingIds: selected.map((item) => item.id), decision: "approved" },
      });
      if (invokeError) throw invokeError;
      if (!data?.success || !Array.isArray(data.results)) throw new Error(toUserFacingError(data?.message, "Approve masal gagal diproses."));
      const successfulMappings = new Map<string, any>(data.results
        .filter((result: any) => result.success)
        .map((result: any): [string, any] => [result.mappingId, result.mapping]));
      const succeeded = Array.from(successfulMappings.keys());
      const failed = data.results.filter((result: any) => !result.success);
      setItems((current) => current.map((row) => successfulMappings.has(row.id)
        ? { ...row, ...successfulMappings.get(row.id) } : row));
      setSelectedMappingIds([]);
      setCurrentPage(1);
      setStatusFilter("proposed");
      // Re-fetch authoritative statuses. Failed/ineligible records remain in
      // Usulan; successful records disappear from this queue.
      await load();
      setStatusFilter("proposed");
      setMessage(`${succeeded.length} mapping disetujui; ${failed.length} dilewati karena tidak memenuhi syarat. Mapping yang gagal tetap berada di Usulan.`);
      if (failed.length) setError(failed.slice(0, 8).map((result: any) => `${result.mappingId}: ${result.message}`).join(" • "));
    } catch (err: any) { setError(toUserFacingError(err, "Approve masal gagal diproses.")); }
    finally { setBulkBusy(false); }
  };

  const questionText = (q: any) => q.question_text || q.pertanyaan || "Teks soal tidak tersedia.";
  const answerLabel = (q: any) => {
    const answer = q.correct_answer;
    if (q.question_type === "pg_tunggal" && typeof answer === "number" && Number.isInteger(answer)) {
      return String.fromCharCode(65 + Number(answer));
    }
    if (q.question_type === "pgk_mcma" && Array.isArray(answer)) {
      return answer.map((index: number) => String.fromCharCode(65 + Number(index))).join(", ");
    }
    if (q.question_type === "pgk_kategori" && Array.isArray(answer)) {
      return answer.map((value: boolean, index: number) => `${index + 1}. ${value ? "Benar" : "Salah"}`).join("; ");
    }
    return "Perlu pemeriksaan manual";
  };
  const options = (q: any) => Array.isArray(q.options_json) ? q.options_json :
    Array.isArray(q.opsi_kunci_json?.opsi) ? q.opsi_kunci_json.opsi :
    Array.isArray(q.opsi_kunci_json) ? q.opsi_kunci_json : [];
  const stimulus = (q: any) => {
    const sources = [q.stimulus_payload, q.stimulus_data, q.stimulus_content]
      .filter((value: any) => value && typeof value === "object" && !Array.isArray(value));
    return sources.length
      ? Object.assign({}, ...sources)
      : q.stimulus_content ?? q.stimulus_data ?? q.stimulus_payload ?? null;
  };
  const needsVisualStimulus = (q: any) => /gambar|ilustrasi|grafik|diagram|tabel|bagan/i.test(questionText(q));

  return (
    <section className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#1868DB]" /> Ruang Validasi Kompetensi TKA
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Validasi satu per satu terhadap kerangka resmi SD/SMP. Persetujuan hanya tersedia setelah soal lulus gerbang kualitas konten.
          </p>
        </div>
        <button type="button" onClick={() => void load()} disabled={loading}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold disabled:opacity-50">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} /> Muat Ulang
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2" aria-label="Ringkasan validasi 304 soal">
        {[
          ["Total soal dalam cakupan", validationSummary.totalQuestions],
          ["Soal sudah memiliki mapping", validationSummary.mappedQuestions],
          ["Soal belum dipetakan", validationSummary.unmappedQuestions],
          ["Usulan mapping", validationSummary.proposed],
          ["Mapping masih node induk", validationSummary.parentNode],
          ["Keyakinan di bawah 0,70", validationSummary.lowConfidence],
          ["Gate konten belum lulus", validationSummary.contentBlocked],
        ].map(([label, count]) => (
          <div key={String(label)} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="text-xl font-bold tabular-nums text-slate-900">{count}</div>
            <div className="text-[11px] leading-snug text-slate-600">{label}</div>
          </div>
        ))}
      </div>
      <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
        Ringkasan membedakan soal unik dari baris mapping. Soal tanpa mapping tersedia pada tab terpisah. Klasifikasi kognitif resmi juga harus diperiksa terpisah: Matematika (Pengetahuan dan Pemahaman, Aplikasi, Penalaran) dan Bahasa Indonesia (Pemahaman Tekstual, Pemahaman Inferensial, Evaluasi dan Apresiasi). Nilai cognitive_level internal bukan pengganti klasifikasi resmi tersebut.
      </p>

      <div className="flex flex-wrap gap-2 items-center">
        <button type="button" onClick={() => { setShowUnmapped(false); setCurrentPage(1); }} aria-pressed={!showUnmapped}
          className={`rounded-lg border px-3 py-2 text-xs font-bold ${!showUnmapped ? "border-blue-700 bg-blue-700 text-white" : "border-slate-200 bg-white text-slate-700"}`}>Mapping yang sudah ada ({items.length})</button>
        <button type="button" onClick={() => { setShowUnmapped(true); setUnmappedPage(1); }} aria-pressed={showUnmapped}
          className={`rounded-lg border px-3 py-2 text-xs font-bold ${showUnmapped ? "border-amber-600 bg-amber-600 text-white" : "border-slate-200 bg-white text-slate-700"}`}>Belum dipetakan ({unmappedItems.length})</button>
      </div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Status mapping">
        {([
          ["proposed", "Usulan"],
          ["approved", "Disetujui"],
          ["rejected", "Ditolak"],
          ["withdrawn", "Dibatalkan"],
        ] as const).map(([status, label]) => {
          const count = items.filter((item) => item.mapping_status === status).length;
          const active = statusFilter === status;
          return (
            <button key={status} type="button" role="tab" aria-selected={active}
              onClick={() => { setStatusFilter(status); setCurrentPage(1); }}
              className={`rounded-lg border px-3 py-2 text-xs font-bold transition-colors ${
                active ? "border-blue-700 bg-blue-700 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}>
              {label} <span className={active ? "text-blue-100" : "text-slate-500"}>({count})</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <select aria-label="Filter jenjang" value={jenjang} onChange={(e) => { setJenjang(e.target.value); setCurrentPage(1); setUnmappedPage(1); }}
          className="border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white">
          <option value="ALL">Semua jenjang</option><option value="SD">SD</option><option value="SMP">SMP</option>
        </select>
        <select aria-label="Filter mata pelajaran" value={mapel} onChange={(e) => { setMapel(e.target.value); setCurrentPage(1); setUnmappedPage(1); }}
          className="border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white">
          <option value="ALL">Semua mata pelajaran</option>
          <option value="Bahasa Indonesia">Bahasa Indonesia</option><option value="Matematika">Matematika</option>
        </select>
        <input type="search" value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); setUnmappedPage(1); }}
          aria-label="Cari mapping kompetensi" placeholder="Cari teks soal, kompetensi, atau kode..."
          className="min-w-[220px] flex-1 border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white" />
        <span className="text-xs text-slate-500">{showUnmapped ? filteredUnmapped.length + " soal belum dipetakan" : filtered.length + " mapping ditampilkan"}</span>
      </div>

      {!showUnmapped && statusFilter === "proposed" && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-100 bg-blue-50/60 p-3">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input type="checkbox" checked={pageFiltered.length > 0 && pageFiltered.filter((item) => item.contentGateStatus === "content_pass").every((item) => selectedMappingIds.includes(item.id))}
              onChange={(event) => {
                const ids = pageFiltered.filter((item) => item.contentGateStatus === "content_pass").map((item) => item.id);
                setSelectedMappingIds((current) => event.target.checked ? Array.from(new Set([...current, ...ids])) : current.filter((id) => !ids.includes(id)));
              }} />
            Pilih semua yang memenuhi syarat di halaman ini
          </label>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-600">{selectedMappingIds.length} dipilih</span>
            <button type="button" onClick={() => void approveSelected()} disabled={bulkBusy || selectedMappingIds.length === 0}
              className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{bulkBusy ? "Memproses..." : "Approve Terpilih"}</button>
          </div>
        </div>
      )}
      {error && <div role="alert" aria-live="assertive" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 flex gap-2"><AlertCircle className="w-4 h-4 shrink-0" />{error}</div>}
      {message && <div role="status" aria-live="polite" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">{message}</div>}
      {loading && <p className="text-xs text-slate-500">Memuat antrean mapping...</p>}
      {!loading && filtered.length === 0 && !error && (
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-5 text-center text-xs text-slate-500">
          {statusFilter === "proposed" ? "Tidak ada usulan mapping yang menunggu persetujuan pada filter ini." : statusFilter === "approved" ? "Belum ada mapping yang disetujui pada filter ini." : statusFilter === "rejected" ? "Belum ada mapping yang ditolak pada filter ini." : "Belum ada usulan mapping yang dibatalkan pada filter ini."}
        </div>
      )}

      {showUnmapped ? (
        <div className="space-y-3">
          {pageUnmapped.map((item) => {
            const q = item.question || {};
            const choices = options(q);
            const form = unmappedForms[q.id] || { nodeId: "", rationale: "", evidence: "", note: "" };
            const updateForm = (patch: Partial<typeof form>) => setUnmappedForms((current) => ({ ...current, [q.id]: { ...(current[q.id] || form), ...patch } }));
            return (
              <article key={q.id} className="rounded-xl border border-amber-200 p-4 space-y-3">
                <div className="flex flex-wrap gap-2 items-center text-xs"><strong>{q.jenjang} • {q.mapel}</strong><span className="text-amber-700 font-semibold">Belum memiliki mapping utama</span><span className="text-slate-500">Gate konten: {item.contentGateStatus}</span></div>
                {q.elemen && <p className="text-xs text-slate-500">Elemen: {q.elemen}</p>}
                {stimulus(q) && <StimulusRenderer type={q.stimulus_type || "none"} payload={stimulus(q)} />}
                {!stimulus(q) && needsVisualStimulus(q) && <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">Stimulus visual belum tampak pada data soal. Verifikasi sumber sebelum menyetujui.</p>}
                <div className="text-sm font-semibold whitespace-pre-wrap"><MathText text={questionText(q)} /></div>
                {choices.length > 0 && <ol className="list-[upper-alpha] pl-5 space-y-1 text-xs">{choices.map((choice: any, index: number) => { const parsed = parseOptionContent(choice); return <li key={index}>{parsed.text && <MathText text={parsed.text} />}{parsed.images.map((src, imageIndex) => <QuestionImage key={imageIndex} src={src} alt="Gambar pilihan jawaban" className="max-h-32 rounded-lg" />)}</li>; })}</ol>}
                <div className="rounded-lg bg-slate-50 p-3 text-xs"><strong>Kunci jawaban (review Admin):</strong> {answerLabel(q)}{q.explanation_text && <p className="mt-1"><MathText text={q.explanation_text} /></p>}</div>
                <div className="space-y-2 rounded-lg border border-slate-200 p-3">
                  <label className="block space-y-1"><span className="text-xs font-semibold">Kompetensi resmi — {item.framework?.version_label || "kerangka belum tersedia"}</span>
                    <select value={form.nodeId} onChange={(e) => updateForm({ nodeId: e.target.value })} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"><option value="">Pilih subkompetensi/subelemen</option>{item.options.map((option) => <option key={option.id} value={option.id}>{option.code} — {option.label}</option>)}</select>
                  </label>
                  <label className="block space-y-1"><span className="text-xs font-semibold">Alasan pemetaan</span><textarea value={form.rationale} onChange={(e) => updateForm({ rationale: e.target.value })} rows={2} maxLength={3000} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" placeholder="Mengapa tuntutan soal sesuai dengan kompetensi ini?" /></label>
                  <label className="block space-y-1"><span className="text-xs font-semibold">Bukti dari soal</span><textarea value={form.evidence} onChange={(e) => updateForm({ evidence: e.target.value })} rows={2} maxLength={3000} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" placeholder="Bukti spesifik pada stimulus, pertanyaan, atau proses berpikir." /></label>
                  <label className="block space-y-1"><span className="text-xs font-semibold">Catatan audit Admin</span><textarea value={form.note} onChange={(e) => updateForm({ note: e.target.value })} rows={2} maxLength={2000} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" placeholder="Catatan tambahan (opsional)." /></label>
                  <div className="flex justify-end"><button type="button" disabled={busyId === q.id || !item.options.length} onClick={() => void saveUnmapped(item)} className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{busyId === q.id ? "Menyimpan..." : "Buat Usulan Mapping"}</button></div>
                  <p className="text-[11px] text-slate-500">Status yang dibuat hanya proposed. Tidak menyetujui mapping dan tidak membuka soal untuk diagnosis.</p>
                </div>
              </article>
            );
          })}
          {!loading && filteredUnmapped.length === 0 && <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center text-xs text-slate-600">{unmappedItems.length === 0 ? "Tidak ada soal tanpa mapping pada cakupan aktif SD/SMP." : "Tidak ada item yang cocok dengan pencarian atau filter."}</div>}
          <PaginationControls page={unmappedPage} pageSize={PAGE_SIZE} totalItems={filteredUnmapped.length} onPageChange={setUnmappedPage} />
        </div>
      ) : (
      <div className="space-y-3">
        {pageFiltered.map((item) => {
          const q = item.question || {};
          const choices = options(q);
          return (
            <article key={item.id} className="rounded-xl border border-slate-200 p-4 space-y-3">
              {statusFilter === "proposed" && <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600">
                <input type="checkbox" checked={selectedMappingIds.includes(item.id)} disabled={item.contentGateStatus !== "content_pass" || bulkBusy}
                  onChange={(event) => toggleMappingSelection(item.id, event.target.checked)} />
                Pilih untuk approve masal
              </label>}
              <div className="flex flex-wrap gap-2 items-center text-xs">
                <span className="font-bold text-slate-700">{q.jenjang} • {q.mapel}</span>
                <span className="text-slate-400">|</span>
                <span className={item.contentGateStatus === "content_pass" ? "text-emerald-700 font-semibold" : "text-amber-700 font-semibold"}>
                  Gate konten: {item.contentGateStatus === "content_pass" ? "Lulus" : item.contentGateStatus === "missing" ? "Belum tercatat" : "Belum lulus"}
                </span>
                <span className="text-slate-400">|</span>
                <span className={`font-bold ${
                  item.mapping_status === "approved" ? "text-emerald-700" :
                  item.mapping_status === "rejected" ? "text-rose-700" :
                  item.mapping_status === "withdrawn" ? "text-amber-700" : "text-blue-700"
                }`}>{item.mapping_status === "approved" ? "Disetujui" :
                  item.mapping_status === "rejected" ? "Ditolak" :
                  item.mapping_status === "withdrawn" ? "Dibatalkan" : "Menunggu persetujuan"}</span>
                <span className="text-slate-400">|</span>
                <span className="text-slate-500">Kerangka: {item.framework?.version_label || "Terverifikasi"}</span>
              </div>
              {item.competency?.node_type && !["subkompetensi", "subelemen"].includes(item.competency.node_type) && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800">Mapping saat ini menunjuk node induk ({item.competency.node_type}). Arahkan ke subkompetensi/subelemen yang paling spesifik sebelum persetujuan.</p>
              )}
              {item.contentGateStatus !== "content_pass" && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 space-y-1">
                  <p className="font-bold">Belum dapat di-approve: gerbang konten belum lulus.</p>
                  <p>Status gerbang saat ini: <strong>{item.contentGateStatus === "missing" ? "Belum ada pemeriksaan konten" : item.contentGateStatus === "revised_pending_recheck" ? "Menunggu pemeriksaan ulang setelah revisi" : item.contentGateStatus === "hold_visual" ? "Tertahan: stimulus visual" : item.contentGateStatus === "hold_source" ? "Tertahan: sumber soal" : item.contentGateStatus === "hold_evidence" ? "Tertahan: bukti soal" : item.contentGateStatus === "hold_safety" ? "Tertahan: keamanan konten" : item.contentGateStatus}</strong>.</p>
                  <p>Mapping tetap berada di Usulan dan tombol persetujuan dinonaktifkan sampai Review Konten menetapkan status <strong>content_pass</strong>. Periksa atau perbaiki soal terlebih dahulu.</p>
                  <button type="button" onClick={() => onOpenContentReview?.(String(q.id || item.question?.id || ""))}
                    disabled={!onOpenContentReview || !q.id}
                    className="mt-2 inline-flex items-center gap-2 rounded-lg bg-amber-700 px-3 py-2 text-xs font-bold text-white hover:bg-amber-800 disabled:opacity-50">
                    Buka Review Konten untuk soal ini
                  </button>
                </div>
              )}
              {q.elemen && <p className="text-xs text-slate-500">Elemen: {q.elemen}</p>}
              {stimulus(q)
                ? <StimulusRenderer type={q.stimulus_type || "none"} payload={stimulus(q)} />
                : needsVisualStimulus(q)
                  ? <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">Stimulus visual yang dirujuk soal belum tersedia. Jangan setujui mapping sebelum sumber visual diperiksa.</p>
                  : null}
              <div className="text-sm font-semibold text-slate-900 whitespace-pre-wrap"><MathText text={questionText(q)} /></div>
              {choices.length > 0 && (
                <ol className="list-[upper-alpha] pl-5 space-y-1 text-xs text-slate-700">
                  {choices.map((choice: any, index: number) => {
                    const parsed = parseOptionContent(choice);
                    return <li key={index} className="space-y-1">
                      {parsed.text && <MathText text={parsed.text} />}
                      {parsed.images.length > 0 && <div className="flex flex-wrap gap-2">{parsed.images.map((src, imageIndex) =>
                        <QuestionImage key={imageIndex} src={src} alt={`Pilihan ${String.fromCharCode(65 + index)} gambar ${imageIndex + 1}`} className="max-h-40 max-w-full rounded-lg border border-slate-200 bg-white object-contain" />
                      )}</div>}
                    </li>;
                  })}
                </ol>
              )}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1">
                <p className="text-xs font-bold text-slate-800">Kunci jawaban (khusus review Admin)</p>
                <p className="text-sm font-semibold text-slate-900">{answerLabel(q)}</p>
                {q.explanation_text && <p className="text-xs leading-relaxed text-slate-700"><MathText text={q.explanation_text} /></p>}
              </div>
              {item.review_note && <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-3 space-y-1">
                <p className="text-xs font-bold text-emerald-900">Catatan keputusan Admin</p>
                <p className="text-xs text-emerald-800 whitespace-pre-wrap">{item.review_note}</p>
              </div>}
              <div className="rounded-lg border border-blue-100 bg-blue-50/60 p-3 space-y-1">
                <p className="text-xs font-bold text-blue-900">Mapping yang direkomendasikan</p>
                <p className="text-sm font-bold text-slate-900">{item.competency?.code} — {item.competency?.label}</p>
                <p className="text-xs text-slate-700">Alasan: {item.rationale || "Tidak ada alasan yang dicatat."}</p>
                <p className="text-xs text-slate-600">Bukti: {item.evidence_note || "Tidak ada bukti tambahan yang dicatat."}</p>
              </div>
              {editingId === item.id && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3 space-y-3">
                  <div>
                    <p className="text-xs font-bold text-amber-900">Edit mapping</p>
                    <p className="text-[11px] text-slate-600 mt-1">Jika mapping telah disetujui atau ditolak, revisi akan mencabut keputusan sebelumnya dan mengembalikannya ke Menunggu Persetujuan. Riwayat tetap tersimpan.</p>
                  </div>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-700">Kompetensi resmi</span>
                    <select value={editNodeId} onChange={(e) => setEditNodeId(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white" required>
                      <option value="">Pilih kompetensi</option>
                      {editOptions.map((option) => (
                        <option key={option.id} value={option.id}>{option.code} — {option.label} ({option.node_type})</option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-700">Alasan pemetaan</span>
                    <textarea value={editRationale} onChange={(e) => setEditRationale(e.target.value)}
                      rows={3} maxLength={3000} placeholder="Jelaskan alasan kesesuaian kompetensi dengan tuntutan soal..."
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white" />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-700">Bukti dari soal</span>
                    <textarea value={editEvidence} onChange={(e) => setEditEvidence(e.target.value)}
                      rows={3} maxLength={3000} placeholder="Tuliskan bukti spesifik dari stimulus, pertanyaan, atau proses berpikir..."
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white" />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-700">Catatan perubahan (opsional)</span>
                    <textarea value={editNote} onChange={(e) => setEditNote(e.target.value)}
                      rows={2} maxLength={2000} placeholder="Catatan perubahan (opsional)."
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white" />
                  </label>
                  <div className="flex flex-wrap justify-end gap-2">
                    <button type="button" onClick={() => { setEditingId(null); setEditOptions([]); }}
                      disabled={busyId === item.id}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-50">Batal Edit</button>
                    <button type="button" onClick={() => void saveEdit(item)}
                      disabled={busyId === item.id || !editOptions.length}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">
                      <Save className="w-4 h-4" /> {busyId === item.id ? "Menyimpan..." : "Simpan Perubahan"}
                    </button>
                  </div>
                </div>
              )}
              {analysisById[item.id]?.analysis && (
                <div className="rounded-lg border border-violet-200 bg-violet-50/60 p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-violet-900">Hasil analisis AI — rekomendasi, bukan keputusan</p>
                    <span className="text-xs font-bold text-violet-800">
                      Tingkat keyakinan AI {(Number(analysisById[item.id].analysis.confidence || 0) * 100).toFixed(0)}%
                    </span>
                  </div>
                  {analysisById[item.id].analysis.recommendedNode ? (
                    <>
                      <p className="text-sm font-bold text-slate-900">
                        {analysisById[item.id].analysis.recommendedNode.code} — {analysisById[item.id].analysis.recommendedNode.label}
                      </p>
                      <p className="text-xs text-slate-700">
                        {analysisById[item.id].analysis.assessment === "supports_proposed"
                          ? "AI mendukung mapping yang sedang diajukan."
                          : analysisById[item.id].analysis.assessment === "suggests_alternative"
                            ? "AI menyarankan node berbeda dari mapping yang sedang diajukan. Jangan setujui mapping saat ini sebelum ditelaah."
                            : "Bukti belum cukup untuk rekomendasi."}
                      </p>
                    </>
                  ) : (
                    <p className="text-xs font-semibold text-amber-800">Belum ada rekomendasi yang cukup kuat. Minta pemeriksaan manual atau bukti tambahan.</p>
                  )}
                  <p className="text-xs text-slate-700"><strong>Alasan:</strong> {analysisById[item.id].analysis.rationale}</p>
                  <p className="text-xs text-slate-700"><strong>Rujukan bukti dari AI (cocokkan dengan soal asli):</strong> {analysisById[item.id].analysis.evidenceNote || "Belum ada bukti spesifik."}</p>
                  {analysisById[item.id].analysis.alternatives?.length > 0 && (
                    <div className="text-xs text-slate-700">
                      <strong>Alternatif:</strong>
                      <ul className="list-disc pl-5 mt-1 space-y-1">
                        {analysisById[item.id].analysis.alternatives.map((alt: any) => (
                          <li key={alt.node.id}>{alt.node.code} — {alt.node.label}: {alt.rationale}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {analysisById[item.id].analysis.uncertaintyNotes?.length > 0 && (
                    <ul className="list-disc pl-5 text-xs text-amber-800">
                      {analysisById[item.id].analysis.uncertaintyNotes.map((note: string, index: number) => <li key={index}>{note}</li>)}
                    </ul>
                  )}
                  <p className="text-xs text-violet-800">
                    Provider: {analysisById[item.id].aiProvider === "groq" ? "Groq (cadangan)" : "Cloudflare Workers AI"}{analysisById[item.id].fallbackUsed ? " • failover aktif" : ""}. Mode limited. Kerangka: {analysisById[item.id].framework?.version_label || item.framework?.version_label}. Confidence bukan skor validitas. Analisis tidak mengubah soal atau mapping.
                  </p>
                </div>
              )}
              {["proposed", "approved", "rejected"].includes(statusFilter) && <div className="flex flex-wrap justify-end gap-2">
                <button type="button" disabled={Boolean(analyzingId) || busyId === item.id || editLoadingId === item.id}
                  onClick={() => void analyzeMapping(item)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-violet-200 px-3 py-2 text-xs font-bold text-violet-800 disabled:opacity-50">
                  <Sparkles className="w-4 h-4" /> {analyzingId === item.id ? "Menganalisis..." : "Bantu Analisis AI"}
                </button>
                <button type="button" disabled={busyId === item.id || editLoadingId === item.id}
                  onClick={() => void startEdit(item)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 px-3 py-2 text-xs font-bold text-blue-800 disabled:opacity-50">
                  <Pencil className="w-4 h-4" /> {editLoadingId === item.id ? "Memuat..." : "Edit"}
                </button>
              </div>}
              {statusFilter === "proposed" && <>
              <div className="space-y-1">
                <textarea value={notes[item.id] || ""} onChange={(e) => { setNotes((prev) => ({ ...prev, [item.id]: e.target.value })); setError(null); }}
                  rows={2} maxLength={2000} aria-label="Catatan Admin untuk keputusan mapping"
                  placeholder="Catatan Admin (opsional untuk approve/tolak; wajib minimal 12 karakter untuk membatalkan usulan)"
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs" />
                <p className="text-[11px] text-slate-500">Opsional untuk approve atau tolak. Jika membatalkan usulan, isi minimal 12 karakter.</p>
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                <button type="button" disabled={busyId === item.id || editingId === item.id} onClick={() => void withdrawMapping(item)}
                  title="Batalkan usulan tanpa menghapus data atau riwayat"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 px-3 py-2 text-xs font-bold text-amber-800 disabled:opacity-50">
                  <Ban className="w-4 h-4" /> {busyId === item.id ? "Menyimpan..." : "Batalkan Usulan"}
                </button>
                <button type="button" disabled={busyId === item.id || editingId === item.id} onClick={() => void decide(item, "rejected")}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700 disabled:opacity-50">
                  <XCircle className="w-4 h-4" /> {busyId === item.id ? "Menyimpan..." : "Tolak"}
                </button>
                <button type="button" disabled={busyId === item.id || editingId === item.id || item.contentGateStatus !== "content_pass"} title={item.contentGateStatus !== "content_pass" ? "Tidak aktif: soal harus lulus Review Content (content_pass) terlebih dahulu." : "Setujui mapping"}
                  onClick={() => void decide(item, "approved")}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">
                  <CheckCircle2 className="w-4 h-4" /> {busyId === item.id ? "Menyimpan..." : item.contentGateStatus !== "content_pass" ? "Menunggu Gate Konten" : "Approve"}
                </button>
              </div>
              </>}
            </article>
          );
        })}
        <PaginationControls page={currentPage} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setCurrentPage} />
      </div>
      )}
      {confirmDialog}
    </section>
  );
};
