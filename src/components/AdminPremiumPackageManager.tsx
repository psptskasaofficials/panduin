import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarClock, CheckCircle2, Package, RefreshCw, Search, ShieldAlert } from "lucide-react";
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
    if (!q) return schools;
    return schools.filter((school) =>
      String(school.npsn || "").toLowerCase().includes(q) ||
      String(school.nama_sekolah || "").toLowerCase().includes(q)
    );
  }, [schools, search]);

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

  const generateCuratorPin = async (showError = true) => {
    if (!selectedSchool) return false;
    setPinBusy(true);
    setError(null);
    setCuratorPin(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("panduin-api", {
        body: { action: "admin_generate_curator_pin", adminSessionToken, schoolId: selectedSchool.id },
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
      if (currentState !== "Aktif") {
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

  const deactivatePackage = async () => {
    if (!selectedSchool?.premium_subscription) {
      setError("Sekolah ini belum memiliki paket Premium.");
      return;
    }
    if (!window.confirm("Nonaktifkan paket Premium untuk " + selectedSchool.nama_sekolah + "?")) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("panduin-api", {
        body: {
          action: "admin_set_school_premium_subscription",
          adminSessionToken,
          npsn: selectedNpsn,
          status: "cancelled",
          internalNote: "Dinonaktifkan manual oleh Admin.",
        },
      });
      if (invokeError) throw invokeError;
      if (!data?.success) throw new Error(data?.message || "Paket Premium gagal dinonaktifkan.");
      setMessage(data.message || "Paket Premium dinonaktifkan.");
      await load();
    } catch (e: any) {
      setError(e?.message || "Paket Premium gagal dinonaktifkan.");
    } finally {
      setSaving(false);
    }
  };

  const activeCount = schools.filter((school) => subscriptionState(school.premium_subscription) === "Aktif").length;
  const scheduledCount = schools.filter((school) => subscriptionState(school.premium_subscription) === "Terjadwal").length;

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5">
        <div>
          <div className="flex items-center gap-2 text-blue-700"><Package className="h-5 w-5" /><span className="text-xs font-bold uppercase tracking-wide">Manajemen Layanan</span></div>
          <h3 className="mt-1 text-lg font-extrabold text-slate-900">Manage Paket Premium</h3>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">Daftarkan sekolah berdasarkan NPSN, atur tanggal mulai dan akhir, serta pantau masa aktif akses Studio Kurator.</p>
        </div>
        <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
          <RefreshCw className={"h-4 w-4 " + (loading ? "animate-spin" : "")} /> Muat ulang
        </button>
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Sekolah terdaftar</p><p className="mt-1 text-2xl font-extrabold text-slate-900">{schools.length}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Premium aktif</p><p className="mt-1 text-2xl font-extrabold text-emerald-700">{activeCount}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4"><p className="text-xs text-slate-500">Mulai mendatang</p><p className="mt-1 text-2xl font-extrabold text-blue-700">{scheduledCount}</p></div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(280px,0.85fr)_minmax(0,1.4fr)]">
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
          <div><h4 className="font-bold text-sm text-slate-900">Daftarkan / Perbarui Paket</h4><p className="mt-1 text-xs text-slate-500">NPSN harus sudah terdaftar di menu Data Sekolah NPSN dan sekolah berstatus aktif.</p></div>
          <label className="block space-y-1"><span className="text-xs font-semibold text-slate-700">Sekolah (NPSN)</span>
            <select value={selectedNpsn} onChange={(e) => { const found = schools.find((school) => school.npsn === e.target.value); if (found) chooseSchool(found); }} className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm" disabled={!schools.length}>
              {schools.map((school) => <option key={school.id} value={school.npsn}>{school.nama_sekolah} • {school.npsn}</option>)}
            </select>
          </label>
          {selectedSchool && <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-600"><p className="font-bold text-slate-800">{selectedSchool.nama_sekolah}</p><p>NPSN {selectedSchool.npsn} • {selectedSchool.jenjang}</p><p>Status sekolah: {selectedSchool.is_active ? "Aktif" : "Nonaktif"}</p></div>}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block space-y-1"><span className="text-xs font-semibold text-slate-700">Mulai berlaku</span><input type="date" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm" /></label>
            <label className="block space-y-1"><span className="text-xs font-semibold text-slate-700">Berakhir</span><input type="date" value={endsAt} min={startsAt} onChange={(e) => setEndsAt(e.target.value)} className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm" /></label>
          </div>
          <label className="block space-y-1"><span className="text-xs font-semibold text-slate-700">Catatan Admin (opsional)</span><textarea value={internalNote} onChange={(e) => setInternalNote(e.target.value)} rows={2} maxLength={1000} placeholder="Contoh: aktivasi setelah verifikasi pembayaran" className="w-full rounded-lg border border-slate-300 p-3 text-sm" /></label>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void savePackage()} disabled={saving || loading || !selectedSchool || !startsAt || !endsAt} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-sm font-bold text-white hover:bg-blue-800 disabled:opacity-50"><CheckCircle2 className="h-4 w-4" />{saving ? "Menyimpan..." : "Simpan Paket Premium"}</button>
            <button type="button" onClick={() => void deactivatePackage()} disabled={saving || !selectedSchool?.premium_subscription} className="min-h-11 rounded-xl border border-rose-200 px-4 py-2 text-sm font-bold text-rose-700 hover:bg-rose-50 disabled:opacity-40">Nonaktifkan</button>
          </div>
          {selectedSchool?.premium_subscription && <p className="text-xs text-slate-500">Masa aktif saat ini: {formatDate(selectedSchool.premium_subscription.starts_at)} – {formatDate(selectedSchool.premium_subscription.ends_at)}.</p>}
          {selectedSchool && <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-3 space-y-2">
            <div><p className="text-sm font-bold text-indigo-950">PIN Studio Kurator</p><p className="text-xs text-indigo-800">PIN ini terpisah dari PIN login sekolah. Reset PIN Studio tidak mengubah PIN login sekolah.</p></div>
            <button type="button" onClick={() => void generateCuratorPin()} disabled={pinBusy || saving || subscriptionState(selectedSchool.premium_subscription) !== "Aktif"} className="min-h-10 rounded-lg bg-indigo-700 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{pinBusy ? "Memproses..." : "Buat / Reset PIN Studio"}</button>
            {curatorPin && <div className="rounded-lg border border-indigo-200 bg-white p-3"><p className="text-xs text-slate-600">PIN baru (ditampilkan satu kali):</p><p className="mt-1 font-mono text-2xl font-extrabold tracking-[0.2em] text-slate-900">{curatorPin}</p><button type="button" onClick={() => { void navigator.clipboard?.writeText(curatorPin); }} className="mt-2 text-xs font-bold text-indigo-700 underline">Salin PIN</button></div>}
          </div>}
        </div>

        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><h4 className="font-bold text-sm text-slate-900">Daftar Status Paket Sekolah</h4><p className="mt-1 text-xs text-slate-500">Status dihitung dari tanggal mulai dan tanggal berakhir di zona waktu WIB.</p></div><CalendarClock className="h-5 w-5 text-slate-400" /></div>
          <label className="relative block"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama sekolah atau NPSN..." className="min-h-10 w-full rounded-lg border border-slate-300 pl-9 pr-3 text-sm" /></label>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[620px] text-left text-xs">
              <thead className="bg-slate-50 text-slate-600"><tr><th className="p-3 font-bold">Sekolah / NPSN</th><th className="p-3 font-bold">Masa Aktif</th><th className="p-3 font-bold">Status</th><th className="p-3 text-right font-bold">Aksi</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSchools.map((school) => {
                  const state = subscriptionState(school.premium_subscription);
                  const selected = school.npsn === selectedNpsn;
                  const badge = state === "Aktif" ? "bg-emerald-50 text-emerald-700" : state === "Terjadwal" ? "bg-blue-50 text-blue-700" : state === "Kedaluwarsa" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600";
                  return <tr key={school.id} className={selected ? "bg-blue-50/50" : "hover:bg-slate-50"}>
                    <td className="p-3"><p className="font-bold text-slate-800">{school.nama_sekolah}</p><p className="font-mono text-slate-500">{school.npsn} • {school.jenjang}</p></td>
                    <td className="p-3 text-slate-600">{school.premium_subscription ? <>{formatDate(school.premium_subscription.starts_at)} – {formatDate(school.premium_subscription.ends_at)}</> : "Belum ada paket"}</td>
                    <td className="p-3"><span className={"inline-flex rounded-full px-2 py-1 font-bold " + badge}>{state}</span></td>
                    <td className="p-3 text-right"><button type="button" onClick={() => chooseSchool(school)} className="min-h-9 rounded-lg border border-slate-200 px-3 font-bold text-blue-700 hover:bg-blue-50">Kelola</button></td>
                  </tr>;
                })}
                {!filteredSchools.length && <tr><td colSpan={4} className="p-6 text-center text-slate-500">Sekolah tidak ditemukan.</td></tr>}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">Jika NPSN belum muncul, daftarkan sekolah terlebih dahulu melalui menu Data Sekolah NPSN.</p>
        </div>
      </div>

      {(error || message) && <div role={error ? "alert" : "status"} className={"flex items-start gap-2 rounded-xl border p-3 text-sm " + (error ? "border-rose-200 bg-rose-50 text-rose-800" : "border-emerald-200 bg-emerald-50 text-emerald-800")}>
        {error ? <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}
        <span>{error || message}</span>
      </div>}
    </section>
  );
};
