import { useEffect, useState, type FormEvent } from "react";
import { LockKeyhole, LogOut, RefreshCw, ShieldCheck, School, Users, UserPlus, KeyRound, Pencil } from "lucide-react";
import "./manage.css";

type Staff = { id: string; nama_lengkap: string; login_id: string; role: string };
type Subscription = { id: string; status: string; starts_at: string | null; ends_at: string | null; activation_source?: string };
type SchoolRow = { id: string; npsn: string; nama_sekolah: string; jenjang?: string; is_active: boolean; premium_subscription: Subscription | null };
type ApplicationRow = { id: string; status: string; created_at: string; application_details?: { applicant_name?: string; applicant_whatsapp?: string; reason?: string; notes?: string | null }; school: { id: string; npsn: string; nama_sekolah: string; jenjang?: string; is_active: boolean } };
type PremiumMutation = "activate" | "extend" | "cancel" | "reject_application";
type PremiumEvent = { id: string; event_type: string; previous_status?: string | null; new_status: string; previous_starts_at?: string | null; previous_ends_at?: string | null; new_starts_at?: string | null; new_ends_at?: string | null; note?: string | null; created_at: string };
type AdminAccount = { id: string; login_id: string; nama_lengkap: string; jabatan?: string | null; is_active: boolean; created_at: string };

async function requestJson(url: string, init?: RequestInit) {
  const response = await fetch(url, { ...init, credentials: "same-origin", headers: { "Content-Type": "application/json", ...(init?.headers || {}) } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data?.success === false) throw new Error(data?.message || "Permintaan gagal.");
  return data;
}
function dateLabel(value?: string | null) {
  if (!value) return "Belum ditetapkan";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Tanggal tidak valid" : new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(date);
}
function localDateTimeInput(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
function eventLabel(type: string) {
  return ({ activation: "Aktivasi", extension: "Perpanjangan", cancellation: "Pembatalan", application_rejected: "Pengajuan ditolak" } as Record<string, string>)[type] || type;
}

export default function ManageApp() {
  const [staff, setStaff] = useState<Staff | null>(null);
  const [activeTab, setActiveTab] = useState<"premium" | "admins">("premium");
  const [adminAccounts, setAdminAccounts] = useState<AdminAccount[]>([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState("");
  const [accountModal, setAccountModal] = useState(false);
  const [accountLoginId, setAccountLoginId] = useState("");
  const [accountFullName, setAccountFullName] = useState("");
  const [accountRole, setAccountRole] = useState<"admin_manager" | "super_admin">("admin_manager");
  const [editTarget, setEditTarget] = useState<AdminAccount | null>(null);
  const [editFullName, setEditFullName] = useState("");
  const [editActive, setEditActive] = useState(true);
  const [adminGeneratedPin, setAdminGeneratedPin] = useState("");
  const [adminGeneratedLabel, setAdminGeneratedLabel] = useState("");
  const [loginId, setLoginId] = useState("");
  const [pin, setPin] = useState("");
  const [schools, setSchools] = useState<SchoolRow[]>([]);
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [applicationQueueError, setApplicationQueueError] = useState("");
  const [generatedPin, setGeneratedPin] = useState("");
  const [generatedPinSchool, setGeneratedPinSchool] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mutationTarget, setMutationTarget] = useState<SchoolRow | null>(null);
  const [mutationKind, setMutationKind] = useState<PremiumMutation>("activate");
  const [mutationStartsAt, setMutationStartsAt] = useState("");
  const [mutationEndsAt, setMutationEndsAt] = useState("");
  const [mutationNote, setMutationNote] = useState("");
  const [auditTarget, setAuditTarget] = useState<SchoolRow | null>(null);
  const [auditEvents, setAuditEvents] = useState<PremiumEvent[]>([]);
  const [auditError, setAuditError] = useState("");

  async function loadAdminAccounts() {
    if (staff?.role !== "super_admin") return;
    setAdminLoading(true); setAdminError("");
    try {
      const data = await requestJson("/api/manage-admins");
      setAdminAccounts(Array.isArray(data.accounts) ? data.accounts : []);
    } catch (e) { setAdminError(e instanceof Error ? e.message : "Daftar Admin Manager gagal dimuat."); }
    finally { setAdminLoading(false); }
  }

  async function loadSchools() {
    setLoading(true); setError("");
    try {
      const schoolData = await requestJson("/api/manage-premium", { method: "POST", body: JSON.stringify({ action: "list" }) });
      setSchools(Array.isArray(schoolData.schools) ? schoolData.schools : []);
      if (staff?.role === "super_admin") {
        try {
          const applicationData = await requestJson("/api/manage-premium", { method: "POST", body: JSON.stringify({ action: "applications" }) });
          setApplications(Array.isArray(applicationData.applications) ? applicationData.applications : []);
          setApplicationQueueError("");
        } catch {
          setApplications([]);
          setApplicationQueueError("Antrean pengajuan belum tersedia. Migrasi Premium Application perlu diterapkan pada database Preview terlebih dahulu.");
        }
      } else {
        setApplications([]);
        setApplicationQueueError("");
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Data Premium gagal dimuat."); }
    finally { setLoading(false); }
  }
  useEffect(() => {
    requestJson("/api/manage-session").then(data => {
      setStaff(data.staff);
    }).catch(() => setStaff(null));
  }, []);
  useEffect(() => { if (staff) { void loadSchools(); if (staff.role === "super_admin") void loadAdminAccounts(); } }, [staff]);

  async function createManagedAccount(event: FormEvent) {
    event.preventDefault(); setBusy(true); setAdminError(""); setAdminGeneratedPin("");
    try {
      const data = await requestJson("/api/manage-admins", { method: "POST", body: JSON.stringify({
        action: "create", loginId: accountLoginId, fullName: accountFullName, role: accountRole,
      }) });
      setAdminGeneratedPin(data.generated_pin || "");
      setAdminGeneratedLabel(`${data.account?.nama_lengkap || accountFullName} · ${accountRole === "super_admin" ? "Super Admin" : "Admin Manager"}`);
      setAccountModal(false); setAccountLoginId(""); setAccountFullName(""); setAccountRole("admin_manager");
      await loadAdminAccounts();
    } catch (e) { setAdminError(e instanceof Error ? e.message : "Akun gagal dibuat."); }
    finally { setBusy(false); }
  }

  function openEditAccount(account: AdminAccount) {
    setEditTarget(account); setEditFullName(account.nama_lengkap); setEditActive(account.is_active);
  }

  async function saveManagedAccount(event: FormEvent) {
    event.preventDefault(); if (!editTarget) return; setBusy(true); setAdminError("");
    try {
      await requestJson("/api/manage-admins", { method: "POST", body: JSON.stringify({
        action: "update", staffId: editTarget.id, fullName: editFullName, isActive: editActive,
      }) });
      setEditTarget(null); await loadAdminAccounts();
    } catch (e) { setAdminError(e instanceof Error ? e.message : "Perubahan akun gagal disimpan."); }
    finally { setBusy(false); }
  }

  async function toggleManagedAccount(account: AdminAccount) {
    const nextActive = !account.is_active;
    const verb = nextActive ? "mengaktifkan kembali" : "menonaktifkan";
    if (!window.confirm(`Yakin ${verb} akun ${account.nama_lengkap}? ${nextActive ? "Akun dapat masuk Manage kembali." : "Akses login dan sesi aktif akun ini akan dihentikan."}`)) return;
    setBusy(true); setAdminError("");
    try {
      await requestJson("/api/manage-admins", { method: "POST", body: JSON.stringify({
        action: "update", staffId: account.id, fullName: account.nama_lengkap, isActive: nextActive,
      }) });
      await loadAdminAccounts();
    } catch (e) { setAdminError(e instanceof Error ? e.message : "Status akun gagal diubah."); }
    finally { setBusy(false); }
  }

  async function resetManagedPin(account: AdminAccount) {
    if (!window.confirm(`Buat PIN baru untuk ${account.nama_lengkap}? PIN lama dan semua sesi aktif akun ini akan dicabut.`)) return;
    setBusy(true); setAdminError(""); setAdminGeneratedPin("");
    try {
      const data = await requestJson("/api/manage-admins", { method: "POST", body: JSON.stringify({ action: "reset_pin", staffId: account.id }) });
      setAdminGeneratedPin(data.generated_pin || ""); setAdminGeneratedLabel(account.nama_lengkap);
    } catch (e) { setAdminError(e instanceof Error ? e.message : "Reset PIN gagal."); }
    finally { setBusy(false); }
  }

  async function signIn(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      const data = await requestJson("/api/manage-session", { method: "POST", body: JSON.stringify({ loginId, pin }) });
      setStaff(data.staff); setPin("");
    } catch (e) { setError(e instanceof Error ? e.message : "Login gagal."); }
    finally { setBusy(false); }
  }
  function openMutation(school: SchoolRow, mutation: PremiumMutation) {
    const now = new Date();
    const currentEnd = school.premium_subscription?.ends_at ? new Date(school.premium_subscription.ends_at) : now;
    const suggestedEnd = new Date(Math.max(currentEnd.getTime(), now.getTime()));
    suggestedEnd.setFullYear(suggestedEnd.getFullYear() + 1);
    setMutationTarget(school);
    setMutationKind(mutation);
    setMutationStartsAt(localDateTimeInput(now));
    setMutationEndsAt(localDateTimeInput(suggestedEnd));
    setMutationNote("");
    setError("");
  }

  async function submitMutation(event: FormEvent) {
    event.preventDefault();
    if (!mutationTarget) return;
    setBusy(true); setError("");
    try {
      const result = await requestJson("/api/manage-premium", {
        method: "POST",
        body: JSON.stringify({
          action: "mutate",
          mutation: mutationKind,
          schoolId: mutationTarget.id,
          startsAt: ["activate"].includes(mutationKind) ? new Date(mutationStartsAt).toISOString() : undefined,
          endsAt: ["activate", "extend"].includes(mutationKind) ? new Date(mutationEndsAt).toISOString() : undefined,
          internalNote: mutationNote,
        }),
      });
      setMutationTarget(null);
      await loadSchools();
      setError("");
      if (result?.success !== true) setError(result?.message || "Perubahan Premium gagal.");
    } catch (e) { setError(e instanceof Error ? e.message : "Perubahan Premium gagal."); }
    finally { setBusy(false); }
  }

  async function openAudit(school: SchoolRow) {
    setAuditTarget(school); setAuditEvents([]); setAuditError("");
    try {
      const data = await requestJson("/api/manage-premium", {
        method: "POST", body: JSON.stringify({ action: "audit", schoolId: school.id }),
      });
      setAuditEvents(Array.isArray(data.events) ? data.events : []);
    } catch (e) { setAuditError(e instanceof Error ? e.message : "Riwayat tidak dapat dimuat."); }
  }

  async function resetCuratorPin(school: SchoolRow) {
    const active = school.premium_subscription?.status === "active" && !!school.premium_subscription.starts_at && !!school.premium_subscription.ends_at && Date.parse(school.premium_subscription.starts_at) <= Date.now() && Date.parse(school.premium_subscription.ends_at) > Date.now();
    if (!school.is_active || !active) return;
    if (!window.confirm(`Buat PIN kurator baru untuk ${school.nama_sekolah}? PIN lama akan diganti dan sesi kurator sebelumnya dicabut.`)) return;
    setBusy(true); setError(""); setGeneratedPin(""); setGeneratedPinSchool("");
    try {
      const result = await requestJson("/api/manage-curator-pin", { method: "POST", body: JSON.stringify({ schoolId: school.id }) });
      setGeneratedPin(result.pin || ""); setGeneratedPinSchool(result.school_name || school.nama_sekolah);
    } catch (e) { setError(e instanceof Error ? e.message : "Reset PIN gagal."); }
    finally { setBusy(false); }
  }

  async function signOut() {
    setBusy(true);
    try { await requestJson("/api/manage-session", { method: "DELETE" }); } catch { /* local view still clears */ }
    setStaff(null); setSchools([]); setAdminAccounts([]); setPin(""); setGeneratedPin(""); setGeneratedPinSchool(""); setAdminGeneratedPin(""); setActiveTab("premium"); setBusy(false);
  }

  if (!staff) return (
    <main className="manage-shell">
      <section className="manage-login">
        <div className="manage-brand"><span className="manage-brand-mark"><ShieldCheck size={25} /></span><div><strong>KITAPANDU</strong><small>Manage • Premium</small></div></div>
        <div className="manage-login-copy"><span className="manage-eyebrow">PANEL PENGELOLAAN</span><h1>Masuk ke Manage</h1><p>Gunakan akun Super Admin atau Admin Manager yang telah dibuat melalui KITAPANDU Manage.</p></div>
        <form onSubmit={signIn} className="manage-form">
          <label>ID Login<input autoComplete="username" value={loginId} onChange={e => setLoginId(e.target.value)} required /></label>
          <label>PIN<input type="password" autoComplete="current-password" value={pin} onChange={e => setPin(e.target.value)} required /></label>
          {error && <p className="manage-error" role="alert">{error}</p>}
          <button disabled={busy}>{busy ? "Memverifikasi..." : <><LockKeyhole size={17} /> Masuk dengan aman</>}</button>
        </form>
        <p className="manage-footnote">Sesi dikelola server melalui cookie HttpOnly. PIN dan token tidak disimpan di penyimpanan browser.</p>
      </section>
    </main>
  );

  return (
    <main className="manage-shell manage-dashboard">
      <header className="manage-topbar"><div className="manage-brand"><span className="manage-brand-mark"><ShieldCheck size={24} /></span><div><strong>KITAPANDU</strong><small>Manage • Premium</small></div></div><div className="manage-user"><span>{staff.nama_lengkap} · {staff.role === "super_admin" ? "Super Admin" : "Admin Manager"}</span><button className="manage-logout" onClick={signOut} disabled={busy}><LogOut size={16} /> Keluar</button></div></header>
      <section className="manage-heading"><div><span className="manage-eyebrow">{staff.role === "super_admin" ? "SUPER ADMIN" : "ADMIN MANAGER"}</span><h1>{activeTab === "admins" ? "Admin Manager" : "Pengelolaan Premium"}</h1><p>{activeTab === "admins" ? "Buat dan kelola akun Admin Manager. Perubahan dicatat dalam audit." : "Lihat status dan pengajuan Premium sekolah. Keputusan aktivasi hanya oleh Super Admin."}</p></div><button className="manage-refresh" onClick={() => activeTab === "admins" ? void loadAdminAccounts() : void loadSchools()} disabled={loading || adminLoading}><RefreshCw size={16} /> Muat ulang</button></section>
      <nav className="manage-tabs" aria-label="Menu Manage">
        <button type="button" className={activeTab === "premium" ? "active" : ""} onClick={() => setActiveTab("premium")}><ShieldCheck size={16}/> Premium</button>
        {staff.role === "super_admin" && <button type="button" className={activeTab === "admins" ? "active" : ""} onClick={() => { setActiveTab("admins"); void loadAdminAccounts(); }}><Users size={16}/> Admin Manager</button>}
      </nav>
      <div className="manage-stats"><article><School size={20} /><span>Sekolah aktif</span><strong>{schools.length}</strong></article><article><ShieldCheck size={20} /><span>Premium aktif</span><strong>{schools.filter(s => s.premium_subscription?.status === "active" && !!s.premium_subscription.ends_at && Date.parse(s.premium_subscription.ends_at) > Date.now() && !!s.premium_subscription.starts_at && Date.parse(s.premium_subscription.starts_at) <= Date.now()).length}</strong></article></div>
      {error && <p className="manage-error manage-banner" role="alert">{error}</p>}{adminError && <p className="manage-error manage-banner" role="alert">{adminError}</p>}
      {adminGeneratedPin && <section className="manage-pin-result" aria-live="polite"><div><strong>PIN awal / PIN baru · {adminGeneratedLabel}</strong><p>PIN ditampilkan satu kali. Simpan di tempat aman. PIN tidak disimpan dalam bentuk teks dan sesi lama sudah dicabut bila reset.</p></div><code>{adminGeneratedPin}</code><button type="button" onClick={() => { void navigator.clipboard?.writeText(adminGeneratedPin); }}>Salin PIN</button><button type="button" className="manage-pin-close" onClick={() => setAdminGeneratedPin("")}>Tutup</button></section>}{generatedPin && <section className="manage-pin-result" aria-live="polite"><div><strong>PIN baru untuk {generatedPinSchool}</strong><p>PIN ini hanya ditampilkan sekarang. Catat dan sampaikan melalui jalur aman. PIN lama dan sesi kurator sebelumnya sudah dicabut.</p></div><code>{generatedPin}</code><button type="button" onClick={() => { void navigator.clipboard?.writeText(generatedPin); }}>Salin PIN</button><button type="button" className="manage-pin-close" onClick={() => { setGeneratedPin(""); setGeneratedPinSchool(""); }}>Tutup</button></section>}
      {activeTab === "premium" && <><section className="manage-panel"><div className="manage-panel-head"><div><h2>Status sekolah</h2><p>Daftar sekolah aktif dan status langganan terakhir yang tercatat.</p></div><span className="manage-readonly">{staff.role === "super_admin" ? "Aksi Super Admin" : "Hanya baca"}</span></div>
        {loading ? <div className="manage-empty">Memuat daftar sekolah...</div> : schools.length === 0 ? <div className="manage-empty">Belum ada data sekolah untuk ditampilkan.</div> : <div className="manage-table-wrap"><table className="manage-table"><thead><tr><th>Sekolah</th><th>NPSN</th><th>Status Premium</th><th>Mulai</th><th>Berakhir</th><th>Aksi</th></tr></thead><tbody>{schools.map(s => { const sub = s.premium_subscription; const valid = s.is_active && sub?.status === "active" && !!sub.starts_at && !!sub.ends_at && Date.parse(sub.starts_at) <= Date.now() && Date.parse(sub.ends_at) > Date.now(); return <tr key={s.id}><td><strong>{s.nama_sekolah}</strong><small>{s.jenjang || "Jenjang belum diisi"}</small></td><td>{s.npsn}</td><td><span className={valid ? "manage-status active" : "manage-status"}>{valid ? "Aktif" : sub?.status === "pending" ? "Menunggu" : sub?.status === "cancelled" ? "Dibatalkan" : "Nonaktif"}</span></td><td>{dateLabel(sub?.starts_at)}</td><td>{dateLabel(sub?.ends_at)}</td><td><div className="manage-row-actions">
                      {staff.role === "super_admin" ? <>{valid ? <>
                        <button type="button" className="manage-action-button" disabled={busy} onClick={() => openMutation(s, "extend")}>Perpanjang</button>
                        <button type="button" className="manage-danger-button" disabled={busy} onClick={() => openMutation(s, "cancel")}>Batalkan</button>
                        <button type="button" className="manage-pin-button" disabled={busy} onClick={() => void resetCuratorPin(s)}>Reset PIN</button>
                      </> : <button type="button" className="manage-action-button" disabled={!s.is_active || busy} onClick={() => openMutation(s, "activate")}>Aktifkan</button>}
                      <button type="button" className="manage-history-button" disabled={busy} onClick={() => void openAudit(s)}>Riwayat</button></> : <span className="manage-status">Hanya baca</span>}
                    </div></td></tr>; })}</tbody></table></div>}
      </section>
      {staff.role === "super_admin" && <section className="manage-panel"><div className="manage-panel-head"><div><h2>Pengajuan dari Kepala Sekolah</h2><p>Permohonan yang dikirim dari akun KS PANDU TKA V1.1.</p></div><span className="manage-readonly">{applications.length} menunggu</span></div>
        {applicationQueueError ? <p className="manage-error manage-banner">{applicationQueueError}</p> : loading ? <div className="manage-empty">Memuat pengajuan...</div> : applications.length === 0 ? <div className="manage-empty">Belum ada pengajuan Premium dari sekolah.</div> : <div className="manage-application-list">{applications.map(app => <article className="manage-application" key={app.id}><div><strong>{app.school.nama_sekolah}</strong><small>NPSN {app.school.npsn} · {app.school.jenjang || "Jenjang belum diisi"}</small><small>Pengaju: {app.application_details?.applicant_name || "—"} · WA: {app.application_details?.applicant_whatsapp || "—"}</small><p>{app.application_details?.reason || "Tidak ada uraian kebutuhan."}</p>{app.application_details?.notes && <p>Catatan: {app.application_details.notes}</p>}</div>{staff.role === "super_admin" && <div className="manage-application-actions">
              <button type="button" className="manage-action-button" disabled={busy || !app.school.is_active} onClick={() => openMutation({ ...app.school, premium_subscription: null }, "activate")}>Setujui &amp; Aktifkan</button>
              <button type="button" className="manage-danger-button" disabled={busy} onClick={() => openMutation({ ...app.school, premium_subscription: null }, "reject_application")}>Tolak</button>
            </div>}<span className="manage-status">Menunggu verifikasi</span></article>)}</div>}
      </section>}
      {mutationTarget && <div className="manage-modal-backdrop"><section className="manage-modal" role="dialog" aria-modal="true" aria-labelledby="manage-mutation-title">
        <div className="manage-modal-head"><div><span className="manage-eyebrow">PERUBAHAN PREMIUM</span><h2 id="manage-mutation-title">{mutationKind === "activate" ? "Aktifkan Premium" : mutationKind === "extend" ? "Perpanjang Premium" : mutationKind === "cancel" ? "Batalkan Premium" : "Tolak Pengajuan"}</h2><p>{mutationTarget.nama_sekolah} · NPSN {mutationTarget.npsn}</p></div><button type="button" className="manage-history-button" onClick={() => setMutationTarget(null)} disabled={busy}>Tutup</button></div>
        <form onSubmit={submitMutation} className="manage-mutation-form">
          {mutationKind === "activate" && <label>Mulai Premium<input type="datetime-local" value={mutationStartsAt} onChange={e => setMutationStartsAt(e.target.value)} required /></label>}
          {["activate", "extend"].includes(mutationKind) && <label>{mutationKind === "extend" ? "Tanggal akhir baru" : "Berakhir Premium"}<input type="datetime-local" value={mutationEndsAt} onChange={e => setMutationEndsAt(e.target.value)} required /></label>}
          <label>{mutationKind === "reject_application" ? "Alasan penolakan (wajib)" : mutationKind === "cancel" ? "Alasan pembatalan (wajib)" : "Catatan internal (opsional)"}<textarea value={mutationNote} onChange={e => setMutationNote(e.target.value)} rows={3} maxLength={1000} required={["cancel", "reject_application"].includes(mutationKind)} placeholder="Catatan untuk audit internal..." /></label>
          <p className="manage-modal-note">Perubahan disimpan dalam satu transaksi database dan dicatat pada riwayat audit.</p>
          <div className="manage-modal-actions"><button type="button" className="manage-history-button" onClick={() => setMutationTarget(null)} disabled={busy}>Kembali</button><button type="submit" className={["cancel", "reject_application"].includes(mutationKind) ? "manage-danger-button" : "manage-action-button"} disabled={busy}>{busy ? "Menyimpan..." : "Konfirmasi perubahan"}</button></div>
        </form>
      </section></div>}
      {auditTarget && <div className="manage-modal-backdrop"><section className="manage-modal" role="dialog" aria-modal="true" aria-labelledby="manage-audit-title">
        <div className="manage-modal-head"><div><span className="manage-eyebrow">AUDIT PREMIUM</span><h2 id="manage-audit-title">Riwayat perubahan</h2><p>{auditTarget.nama_sekolah} · NPSN {auditTarget.npsn}</p></div><button type="button" className="manage-history-button" onClick={() => setAuditTarget(null)}>Tutup</button></div>
        {auditError ? <p className="manage-error">{auditError}</p> : auditEvents.length === 0 ? <div className="manage-empty">Belum ada riwayat perubahan Premium.</div> : <div className="manage-audit-list">{auditEvents.map(event => <article key={event.id}><strong>{eventLabel(event.event_type)}</strong><time>{dateLabel(event.created_at)}</time><p>{event.previous_status || "—"} → {event.new_status}</p><small>{dateLabel(event.previous_ends_at)} → {dateLabel(event.new_ends_at)}</small>{event.note && <p>{event.note}</p>}</article>)}</div>}
      </section></div>}
      </>}
      {activeTab === "admins" && staff.role === "super_admin" && <section className="manage-panel">
        <div className="manage-panel-head"><div><h2>Daftar Admin Manager</h2><p>Admin Manager dapat masuk ke Manage untuk pemantauan, tetapi tidak dapat mengubah atau mengaktifkan Premium.</p></div><button type="button" className="manage-action-button" onClick={() => setAccountModal(true)}><UserPlus size={15}/> Tambah akun</button></div>
        {adminLoading ? <div className="manage-empty">Memuat akun...</div> : adminAccounts.length === 0 ? <div className="manage-empty">Belum ada akun Admin Manager.</div> : <div className="manage-table-wrap"><table className="manage-table"><thead><tr><th>Nama</th><th>ID Login</th><th>Status</th><th>Dibuat</th><th>Aksi</th></tr></thead><tbody>{adminAccounts.map(account => <tr key={account.id}><td><strong>{account.nama_lengkap}</strong><small>Admin Manager</small></td><td>{account.login_id}</td><td><span className={account.is_active ? "manage-status active" : "manage-status"}>{account.is_active ? "Aktif" : "Nonaktif"}</span></td><td>{dateLabel(account.created_at)}</td><td><div className="manage-row-actions"><button type="button" className="manage-history-button" disabled={busy} onClick={() => openEditAccount(account)}><Pencil size={13}/> Edit</button><button type="button" className={account.is_active ? "manage-danger-button" : "manage-action-button"} disabled={busy} onClick={() => void toggleManagedAccount(account)}>{account.is_active ? "Nonaktifkan" : "Aktifkan"}</button><button type="button" className="manage-pin-button" disabled={busy} onClick={() => void resetManagedPin(account)}><KeyRound size={13}/> Reset PIN</button></div></td></tr>)}</tbody></table></div>}
      </section>}
      {accountModal && <div className="manage-modal-backdrop"><section className="manage-modal" role="dialog" aria-modal="true" aria-labelledby="manage-account-create-title"><div className="manage-modal-head"><div><span className="manage-eyebrow">AKUN BARU</span><h2 id="manage-account-create-title">Tambah akun pengelola</h2><p>PIN dibuat otomatis, di-hash, dan hanya ditampilkan sekali.</p></div><button type="button" className="manage-history-button" onClick={() => setAccountModal(false)} disabled={busy}>Tutup</button></div><form className="manage-mutation-form" onSubmit={createManagedAccount}><label>Nama lengkap<input value={accountFullName} onChange={e => setAccountFullName(e.target.value)} minLength={3} maxLength={100} required/></label><label>ID Login<input value={accountLoginId} onChange={e => setAccountLoginId(e.target.value)} minLength={4} maxLength={30} pattern="[A-Za-z0-9._-]+" required/></label><label>Role<select value={accountRole} onChange={e => setAccountRole(e.target.value as "admin_manager" | "super_admin")}><option value="admin_manager">Admin Manager</option><option value="super_admin">Super Admin</option></select></label><p className="manage-modal-note">Akun Super Admin memiliki kewenangan penuh termasuk aktivasi Premium. Berikan role ini hanya kepada pengelola yang benar-benar berwenang.</p><div className="manage-modal-actions"><button type="button" className="manage-history-button" onClick={() => setAccountModal(false)} disabled={busy}>Batal</button><button type="submit" className="manage-action-button" disabled={busy}>{busy ? "Membuat..." : "Buat akun"}</button></div></form></section></div>}
      {editTarget && <div className="manage-modal-backdrop"><section className="manage-modal" role="dialog" aria-modal="true" aria-labelledby="manage-account-edit-title"><div className="manage-modal-head"><div><span className="manage-eyebrow">ADMIN MANAGER</span><h2 id="manage-account-edit-title">Ubah akun</h2><p>{editTarget.login_id} · Role tetap Admin Manager</p></div><button type="button" className="manage-history-button" onClick={() => setEditTarget(null)} disabled={busy}>Tutup</button></div><form className="manage-mutation-form" onSubmit={saveManagedAccount}><label>Nama lengkap<input value={editFullName} onChange={e => setEditFullName(e.target.value)} minLength={3} maxLength={100} required/></label><label className="manage-checkbox-label"><input type="checkbox" checked={editActive} onChange={e => setEditActive(e.target.checked)}/> Akun aktif</label><p className="manage-modal-note">Menonaktifkan akun akan membuat sesi aktifnya tidak dapat digunakan lagi.</p><div className="manage-modal-actions"><button type="button" className="manage-history-button" onClick={() => setEditTarget(null)} disabled={busy}>Batal</button><button type="submit" className="manage-action-button" disabled={busy}>{busy ? "Menyimpan..." : "Simpan perubahan"}</button></div></form></section></div>}
      <p className="manage-notice">Admin Manager hanya memiliki akses baca. Aktivasi, perpanjangan, pembatalan, penolakan pengajuan, dan pengelolaan akun tetap khusus Super Admin aktif serta dicatat dalam audit.</p>
    </main>
  );
}
