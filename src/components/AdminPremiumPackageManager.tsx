import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarClock, CheckCircle2, KeyRound, MoreHorizontal, Package, PauseCircle, PlayCircle, Pencil, RefreshCw, Search, ShieldAlert } from "lucide-react";
import { supabase } from "../lib/supabase";

type PremiumSubscription = {
  id: string;
  status: string;
  starts_at: string | null;
  ends_at: string | null;
  activation_source?: string;
};
type PremiumSchool = {
  id: string;
  npsn: string;
  nama_sekolah: string;
  jenjang: string;
  is_active: boolean;
  premium_subscription: PremiumSubscription | null;
};

function jakartaDateInput() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());
}
function dateAtJakartaStart(value: string) {
  return new Date(value + "T00:00:00+07:00").toISOString();
}
function dateAtJakartaEnd(value: string) {
  return new Date(value + "T23:59:59+07:00").toISOString();
}
function subscriptionState(sub: PremiumSubscription | null) {
  if (!sub) return "Belum Premium";
  if (sub.status === "suspended") return sub.ends_at && Date.parse(sub.ends_at) <= Date.now() ? "Kedaluwarsa" : "Ditangguhkan";
  if (sub.status === "cancelled") return "Nonaktif";
  if (sub.status !== "active") return sub.status;
  const now = Date.now();
  const starts = sub.starts_at ? Date.parse(sub.starts_at) : 0;
  const ends = sub.ends_at ? Date.parse(sub.ends_at) : Number.POSITIVE_INFINITY;
  if (starts > now) return "Terjadwal";
  if (ends < now) return "Kedaluwarsa";
  return "Aktif";
}
function formatDate(value?: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta", day: "2-digit", month: "short", year: "numeric",
  }).format(new Date(value));
}

interface Props { adminSessionToken: string; }
export const AdminPremiumPackageManager: React.FC<Props> = ({ adminSessionToken }) => {
  const [schools, setSchools] = useState<PremiumSchool[]>([]);
  const [selectedNpsn, setSelectedNpsn] = useState("");
  const [startsAt, setStartsAt] = useState(jakartaDateInput);
  const [endsAt, setEndsAt] = useState("");
  const [internalNote, setInternalNote] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Semua");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [curatorPin, setCuratorPin] = useState<string | null>(null);
  const [pinBusy, setPinBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("panduin-api", {
        body: { action: "admin_list_school_premium_subscriptions", adminSessionToken },
      });
      if (invokeError) throw invokeError;
      if (!data?.success) throw new Error(data?.message || "Daftar sekolah Premium gagal dimuat.");
      const rows = (data.schools || []) as PremiumSchool[];
      setSchools(rows);
      if (!selectedNpsn && rows.length) setSelectedNpsn(rows[0].npsn);
    } catch (e: any) {
      setError(e?.message || "Gagal memuat daftar sekolah.");
    } finally {
      setLoading(false);
    }
  }, [adminSessionToken, selectedNpsn]);

  useEffect(() => { void load(); }, [load]);

  const filteredSchools = useMemo(() => {
    const q = search.trim().toLowerCase();
    return schools.filter((school) => {
      const matchesSearch = !q ||
        String(school.npsn || "").toLowerCase().includes(q) ||
        String(school.nama_sekolah || "").toLowerCase().includes(q);
      const state = subscriptionState(school.premium_subscription);
      const matchesStatus = statusFilter === "Semua" ||
        (statusFilter === "Aktif" && state === "Aktif") ||
        (statusFilter === "Terjadwal" && state === "Terjadwal") ||
        (statusFilter === "Ditangguhkan" && state === "Ditangguhkan") ||
        (statusFilter === "Kedaluwarsa" && state === "Kedaluwarsa") ||
        (statusFilter === "Belum Premium" && state === "Belum Premium");
      return matchesSearch && matchesStatus;
    });
  }, [schools, search, statusFilter]);

  const selectedSchool = schools.find((school) => school.npsn === selectedNpsn) || null;

  const chooseSchool = (school: PremiumSchool) => {
    setSelectedNpsn(school.npsn);
    setStartsAt(school.premium_subscription?.starts_at
      ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(school.premium_subscription.starts_at))
      : jakartaDateInput());
    setEndsAt(school.premium_subscription?.ends_at
      ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(school.premium_subscription.ends_at))
      : "");
    setMessage(null);
    setError(null);
    setCuratorPin(null);
  };

  const generateCuratorPin = async (showError = true, schoolOverride?: PremiumSchool) => {
    const targetSchool = schoolOverride || selectedSchool;
    if (!targetSchool) return false;
    setPinBusy(true);
    setError(null);
    setCuratorPin(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("panduin-api", {
        body: { action: "admin_generate_curator_pin", adminSessionToken, schoolId: targetSchool.id },
      });
      if (invokeError) throw invokeError;
      if (!data?.success || !data?.pin) throw new Error(data?.message || "PIN Studio Kurator gagal dibuat.");
      setCuratorPin(String(data.pin));
      setMessage(data.message || "PIN Studio Kurator berhasil dibuat.");
      return true;
    } catch (e: any) {
      if (showError) setError(e?.message || "PIN Studio Kurator gagal dibuat.");
      return false;
    } finally {
      setPinBusy(false);
    }
  };

  const savePackage = async () => {
    if (!selectedSchool) {
      setError("Pilih sekolah yang sudah terdaftar berdasarkan NPSN.");
      return;
    }
    if (!startsAt || !endsAt || startsAt > endsAt) {
      setError("Tanggal mulai dan akhir wajib diisi. Tanggal akhir tidak boleh sebelum tanggal mulai.");
      return;
    }
    const currentState = subscriptionState(selectedSchool.premium_subscription);
    if (currentState === "Aktif" && selectedSchool.premium_subscription) {
      const currentStart = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(selectedSchool.premium_subscription.starts_at!));
      const currentEnd = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(selectedSchool.premium_subscription.ends_at!));
      if (startsAt !== currentStart) {
        setError("Tanggal mulai Premium yang sedang aktif tidak dapat diubah. Pertahankan tanggal mulai saat ini.");
        return;
      }
      if (endsAt <= currentEnd) {
        setError("Premium masih aktif sampai " + formatDate(selectedSchool.premium_subscription.ends_at) + ". Untuk memperpanjang, pilih tanggal akhir setelah tanggal tersebut.");
        return;
      }
    }
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("panduin-api", {
        body: {
          action: "admin_set_school_premium_subscription",
          adminSessionToken,
          npsn: selectedNpsn,
          status: "active",
          startsAt: dateAtJakartaStart(startsAt),
          endsAt: dateAtJakartaEnd(endsAt),
          internalNote: internalNote.trim() || "Aktivasi manual oleh Admin.",
        },
      });
      if (invokeError) throw invokeError;
      if (!data?.success) throw new Error(data?.message || "Paket Premium gagal disimpan.");
      setMessage(data.message || "Masa aktif Premium berhasil diperbarui.");
      setInternalNote("");
      if (!selectedSchool.premium_subscription || selectedSchool.premium_subscription.status === "pending") {
        const pinCreated = await generateCuratorPin(false);
        if (!pinCreated) setMessage("Premium berhasil diaktifkan, tetapi PIN Studio Kurator belum berhasil dibuat. Gunakan tombol Buat / Reset PIN Studio.");
      }
      await load();
    } catch (e: any) {
      setError(e?.message || "Paket Premium gagal disimpan.");
    } finally {
      setSaving(false);
    }
  };

  const suspendPackage = async (schoolOverride?: PremiumSchool) => {
    const targetSchool = schoolOverride || selectedSchool;
    if (!targetSchool?.premium_subscription || subscriptionState(targetSchool.premium_subscription) !== "Aktif") {
      setError("Hanya Premium yang sedang aktif yang dapat disuspend.");
      return;
    }
    if (!window.confirm("Suspend Premium untuk " + targetSchool.nama_sekolah + "? Sekolah tetap dapat login ke PANDU TKA, tetapi akses Studio Kurator akan ditutup.")) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("panduin-api", {
        body: {
          action: "admin_set_school_premium_subscription",
          adminSessionToken,
          npsn: targetSchool.npsn,
          status: "suspended",
          internalNote: "Premium disuspend oleh Admin. Login sekolah tetap aktif.",
        },
      });
      if (invokeError) throw invokeError;
      if (!data?.success) throw new Error(data?.message || "Premium gagal disuspend.");
      setMessage(data.message || "Premium disuspend. Login sekolah tetap aktif.");
      await load();
    } catch (e: any) {
      setError(e?.message || "Paket Premium gagal dinonaktifkan.");
    } finally {
      setSaving(false);
    }
  };

  const activeCount = schools.filter((school) => subscriptionState(school.premium_subscription) === "Aktif").length;
  const suspendedCount = schools.filter((school) => subscriptionState(school.premium_subscription) === "Ditangguhkan").length;
  const scheduledCount = schools.filter((school) => subscriptionState(school.premium_subscription) === "Terjadwal").length;

  return (
    <section className="overflow-hidden rounded-md border border-[#c3c4c7] bg-[#f0f0f1] text-[#1d2327] shadow-sm">
      <div className="flex min-h-12 items-center justify-between gap-3 bg-[#1d2327] px-4 py-2 text-white">
        <div className="flex items-center gap-2 text-sm font-semibold"><Package className="h-4 w-4" /> PANDU TKA <span className="text-white/50">/</span> Manajemen Premium</div>
        <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex min-h-8 items-center gap-2 rounded border border-white/25 px-3 text-xs font-semibold hover:bg-white/10 disabled:opacity-50"><RefreshCw className={"h-3.5 w-3.5 " + (loading ? "animate-spin" : "")} /> Muat ulang</button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-[190px_minmax(0,1fr)]">
        <aside className="bg-[#1d2327] p-3 text-sm text-[#c3c4c7]">
          <p className="px-2 pb-2 text-[10px] font-bold uppercase tracking-widest text-[#8c8f94]">Administrasi</p>
          <div className="flex items-center gap-2 rounded px-3 py-2.5 font-semibold text-white md:bg-[#2271b1]"><Package className="h-4 w-4" /> Paket Premium</div>
          <div className="mt-1 flex items-center gap-2 rounded px-3 py-2.5"><KeyRound className="h-4 w-4" /> PIN Studio Kurator</div>
          <div className="mt-1 flex items-center gap-2 rounded px-3 py-2.5"><CalendarClock className="h-4 w-4" /> Riwayat Aktivasi</div>
          <div className="mt-4 border-t border-white/10 pt-3 text-[11px] leading-relaxed text-[#8c8f94]">Hak akses Premium mengatur Studio Kurator. PIN login sekolah tetap dikelola secara terpisah.</div>
        </aside>
        <main className="min-w-0 p-3 sm:p-5">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div><p className="text-xs font-semibold uppercase tracking-wide text-[#646970]">Manajemen layanan sekolah</p><h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#1d2327]">Paket Premium</h2><p className="mt-1 text-sm text-[#646970]">Kelola aktivasi, perpanjangan, penangguhan, dan PIN Studio per sekolah.</p></div>
            <div className="flex flex-wrap gap-2"><span className="rounded border border-[#c3c4c7] bg-white px-3 py-2 text-xs text-[#50575e]">Total: <strong>{schools.length}</strong></span><span className="rounded border border-[#b8e6c7] bg-[#edfaef] px-3 py-2 text-xs text-[#116329]">Aktif: <strong>{activeCount}</strong></span><span className="rounded border border-[#f0d58c] bg-[#fcf9e8] px-3 py-2 text-xs text-[#8a6116]">Suspend: <strong>{suspendedCount}</strong></span></div>
          </div>
          {(error || message) && <div role={error ? "alert" : "status"} className={"mb-4 flex items-start gap-2 rounded border p-3 text-sm " + (error ? "border-[#d63638] bg-[#fcf0f1] text-[#8a2424]" : "border-[#00a32a] bg-[#edfaef] text-[#116329]")}>{error ? <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}<span>{error || message}</span></div>}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#c3c4c7]">
            <nav className="-mb-px flex flex-wrap gap-4 text-sm">{["Semua", "Aktif", "Terjadwal", "Ditangguhkan", "Kedaluwarsa", "Belum Premium"].map((tab) => <button key={tab} type="button" onClick={() => setStatusFilter(tab)} className={"border-b-2 px-1 py-2.5 text-xs font-semibold " + (statusFilter === tab ? "border-[#2271b1] text-[#1d2327]" : "border-transparent text-[#646970] hover:text-[#2271b1]")}>{tab}</button>)}</nav>
            <span className="pb-2 text-xs text-[#646970]">{filteredSchools.length} sekolah ditampilkan</span>
          </div>
          <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <label className="relative block w-full sm:max-w-sm"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8c8f94]" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama sekolah atau NPSN…" className="min-h-9 w-full rounded border border-[#8c8f94] bg-white pl-9 pr-3 text-sm focus:border-[#2271b1] focus:outline-none focus:ring-1 focus:ring-[#2271b1]" /></label>
            <button type="button" onClick={() => { setStatusFilter("Semua"); setSearch(""); }} className="min-h-9 rounded border border-[#c3c4c7] bg-white px-3 text-xs font-semibold text-[#50575e] hover:border-[#2271b1] hover:text-[#2271b1]">Reset filter</button>
          </div>
          <div className="overflow-visible rounded border border-[#c3c4c7] bg-white">
            <div className="overflow-x-auto"><table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead className="bg-[#f6f7f7] text-[#50575e]"><tr className="border-b border-[#c3c4c7]"><th className="p-3 font-semibold">Sekolah</th><th className="p-3 font-semibold">NPSN</th><th className="p-3 font-semibold">Masa Premium (WIB)</th><th className="p-3 font-semibold">Status</th><th className="p-3 text-right font-semibold">Tindakan</th></tr></thead>
              <tbody className="divide-y divide-[#f0f0f1]">
                {filteredSchools.map((school) => {
                  const state = subscriptionState(school.premium_subscription);
                  const selected = school.npsn === selectedNpsn;
                  const badge = state === "Aktif" ? "bg-[#edfaef] text-[#116329]" : state === "Terjadwal" ? "bg-[#eef6fc] text-[#135e96]" : state === "Ditangguhkan" ? "bg-[#fcf9e8] text-[#8a6116]" : state === "Kedaluwarsa" ? "bg-[#fcf0ef] text-[#b32d2e]" : "bg-[#f0f0f1] text-[#50575e]";
                  return <tr key={school.id} className={selected ? "bg-[#f0f6fc]" : "hover:bg-[#f6f7f7]"}>
                    <td className="p-3"><button type="button" onClick={() => chooseSchool(school)} className="text-left font-semibold text-[#2271b1] hover:text-[#135e96] hover:underline">{school.nama_sekolah}</button><p className="mt-1 text-[11px] text-[#646970]">{school.jenjang} · {school.is_active ? "Sekolah aktif" : "Sekolah nonaktif"}</p></td>
                    <td className="p-3 font-mono text-[#50575e]">{school.npsn}</td><td className="p-3 text-[#50575e]">{school.premium_subscription ? <>{formatDate(school.premium_subscription.starts_at)} – {formatDate(school.premium_subscription.ends_at)}</> : "Belum ada paket"}</td>
                    <td className="p-3"><span className={"inline-flex rounded-sm px-2 py-1 font-semibold " + badge}>{state}</span></td>
                    <td className="p-3 text-right"><details className="relative inline-block text-left"><summary className="inline-flex min-h-8 cursor-pointer list-none items-center gap-1 rounded border border-[#8c8f94] bg-white px-2.5 font-semibold text-[#2271b1] hover:border-[#2271b1]"><MoreHorizontal className="h-4 w-4" /> Kelola</summary>
                      <div className="absolute right-0 z-30 mt-1 w-52 rounded border border-[#c3c4c7] bg-white p-1 text-left shadow-lg">
                        <button type="button" onClick={() => chooseSchool(school)} className="flex w-full items-center gap-2 rounded px-3 py-2 text-left text-xs hover:bg-[#f0f6fc]"><Pencil className="h-4 w-4" /> Ubah masa Premium</button>
                        {(state === "Belum Premium" || state === "Kedaluwarsa" || state === "Nonaktif") && <button type="button" onClick={() => { chooseSchool(school); setStartsAt(jakartaDateInput()); setEndsAt(""); }} className="flex w-full items-center gap-2 rounded px-3 py-2 text-left text-xs text-[#116329] hover:bg-[#edfaef]"><PlayCircle className="h-4 w-4" /> Aktifkan</button>}
                        {state === "Ditangguhkan" && <button type="button" onClick={() => chooseSchool(school)} className="flex w-full items-center gap-2 rounded px-3 py-2 text-left text-xs text-[#116329] hover:bg-[#edfaef]"><PlayCircle className="h-4 w-4" /> Aktifkan kembali</button>}
                        {state === "Aktif" && <button type="button" onClick={() => chooseSchool(school)} className="flex w-full items-center gap-2 rounded px-3 py-2 text-left text-xs text-[#135e96] hover:bg-[#eef6fc]"><RefreshCw className="h-4 w-4" /> Renew / Perpanjang</button>}
                        <button type="button" onClick={() => { chooseSchool(school); void generateCuratorPin(true, school); }} disabled={pinBusy || state !== "Aktif"} className="flex w-full items-center gap-2 rounded px-3 py-2 text-left text-xs text-[#5051a5] hover:bg-[#f0f0ff] disabled:opacity-40"><KeyRound className="h-4 w-4" /> Reset PIN Studio</button>
                        {state === "Aktif" && <button type="button" onClick={() => void suspendPackage(school)} disabled={saving} className="flex w-full items-center gap-2 rounded px-3 py-2 text-left text-xs text-[#8a6116] hover:bg-[#fcf9e8] disabled:opacity-40"><PauseCircle className="h-4 w-4" /> Suspend Premium</button>}
                      </div></details></td>
                  </tr>;
                })}
                {!filteredSchools.length && <tr><td colSpan={5} className="p-8 text-center text-sm text-[#646970]">{loading ? "Memuat daftar sekolah…" : "Tidak ada sekolah yang sesuai filter."}</td></tr>}
              </tbody>
            </table></div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#c3c4c7] bg-[#f6f7f7] px-3 py-2 text-[11px] text-[#646970]"><span>Menampilkan {filteredSchools.length} dari {schools.length} sekolah</span><span>Zona waktu: Asia/Jakarta (WIB)</span></div>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
            <div className="rounded border border-[#c3c4c7] bg-white">
              <div className="border-b border-[#c3c4c7] bg-[#f6f7f7] px-4 py-3"><h3 className="text-sm font-semibold">Detail sekolah & masa Premium</h3><p className="mt-1 text-xs text-[#646970]">Pilih sekolah melalui nama atau menu Kelola pada tabel.</p></div>
              <div className="space-y-3 p-4">
                {selectedSchool ? <>
                  <div className="rounded border border-[#dcdcde] bg-[#f6f7f7] p-3 text-xs"><p className="font-semibold text-[#1d2327]">{selectedSchool.nama_sekolah}</p><p className="mt-1 text-[#646970]">NPSN {selectedSchool.npsn} · {selectedSchool.jenjang} · Status sekolah: {selectedSchool.is_active ? "Aktif" : "Nonaktif"}</p><p className="mt-1 text-[#646970]">Status Premium: <strong>{subscriptionState(selectedSchool.premium_subscription)}</strong></p></div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="block space-y-1 text-xs font-semibold">Mulai berlaku<input type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className="min-h-9 w-full rounded border border-[#8c8f94] bg-white px-3 font-normal" /></label>
                    <label className="block space-y-1 text-xs font-semibold">Berakhir<input type="date" value={endsAt} min={startsAt} onChange={(e) => setEndsAt(e.target.value)} className="min-h-9 w-full rounded border border-[#8c8f94] bg-white px-3 font-normal" /></label>
                  </div>
                  <label className="block space-y-1 text-xs font-semibold">Catatan Admin (opsional)<textarea value={internalNote} onChange={(e) => setInternalNote(e.target.value)} rows={2} maxLength={1000} placeholder="Catatan aktivasi atau perpanjangan…" className="w-full rounded border border-[#8c8f94] bg-white p-3 font-normal" /></label>
                  <div className="flex flex-wrap gap-2"><button type="button" onClick={() => void savePackage()} disabled={saving || loading || !startsAt || !endsAt} className="min-h-9 rounded border border-[#135e96] bg-[#2271b1] px-3 text-xs font-semibold text-white hover:bg-[#135e96] disabled:opacity-50">{saving ? "Menyimpan…" : "Simpan perubahan"}</button><button type="button" onClick={() => void suspendPackage()} disabled={saving || subscriptionState(selectedSchool.premium_subscription) !== "Aktif"} className="min-h-9 rounded border border-[#dba617] bg-white px-3 text-xs font-semibold text-[#8a6116] disabled:opacity-40">Suspend Premium</button></div>
                  <p className="text-[11px] text-[#646970]">PIN login sekolah tidak berubah saat masa Premium atau PIN Studio dikelola.</p>
                </> : <p className="text-sm text-[#646970]">Pilih sekolah untuk mengelola Premium.</p>}
              </div>
            </div>
            <div className="rounded border border-[#c3c4c7] bg-white">
              <div className="border-b border-[#c3c4c7] bg-[#f6f7f7] px-4 py-3"><h3 className="text-sm font-semibold">PIN Studio Kurator</h3><p className="mt-1 text-xs text-[#646970]">Kredensial terpisah dari PIN login sekolah.</p></div>
              <div className="space-y-3 p-4">
                <div className="rounded border border-[#dcdcde] bg-[#f6f7f7] p-3 text-xs text-[#50575e]">{selectedSchool ? selectedSchool.nama_sekolah : "Belum ada sekolah dipilih"}</div>
                <button type="button" onClick={() => void generateCuratorPin()} disabled={pinBusy || saving || subscriptionState(selectedSchool?.premium_subscription || null) !== "Aktif"} className="min-h-9 w-full rounded border border-[#135e96] bg-[#2271b1] px-3 text-xs font-semibold text-white disabled:opacity-40">{pinBusy ? "Memproses…" : "Buat / Reset PIN Studio"}</button>
                {curatorPin && <div className="rounded border border-[#b8e6c7] bg-[#edfaef] p-3"><p className="text-xs font-semibold text-[#116329]">PIN baru · tampil satu kali</p><p className="mt-2 font-mono text-2xl font-bold tracking-[0.2em]">{curatorPin}</p><button type="button" onClick={() => { void navigator.clipboard?.writeText(curatorPin); }} className="mt-2 text-xs font-semibold text-[#2271b1] underline">Salin PIN</button></div>}
                <p className="text-[11px] leading-relaxed text-[#646970]">Reset PIN Studio akan mengganti kredensial Studio dan mencabut sesi Studio sebelumnya. PIN login sekolah tetap sama.</p>
              </div>
            </div>
          </div>
        </main>
      </div>
    </section>
  );
};
