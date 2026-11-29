import React, { useState, useEffect } from 'react';
import {
  Building2,
  UserPlus,
  Users,
  GraduationCap,
  CheckCircle2,
  Copy,
  RefreshCw,
  ShieldAlert,
  KeyRound,
  Pencil,
  Trash2,
  X,
  UserCheck,
  Layers,
  MessageSquareHeart,
  Upload,
  Send,
  Download
} from 'lucide-react';
import { supabase } from '../lib/supabase';

interface StaffHierarchyDashboardProps {
  staffSession: any;
}

const LEVEL_BADGE: Record<string, { label: string; cls: string }> = {
  intervensi: { label: 'Intervensi', cls: 'bg-rose-100 text-rose-700' },
  level_0: { label: 'Level 0', cls: 'bg-orange-100 text-orange-700' },
  level_1_2: { label: 'Level 1–2', cls: 'bg-amber-100 text-amber-800' },
  cakap: { label: 'Cakap', cls: 'bg-emerald-100 text-emerald-700' },
  mahir: { label: 'Mahir', cls: 'bg-blue-100 text-blue-700' },
};

export const StaffHierarchyDashboard: React.FC<StaffHierarchyDashboardProps> = ({
  staffSession,
}) => {
  const { staff, school } = staffSession;
  const role: string = staff?.role || 'teacher';

  const [loadingList, setLoadingList] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Sub-tab khusus Guru / KS
  const [teacherSubTab, setTeacherSubTab] = useState<'peserta' | 'kelompok' | 'checkin'>('peserta');
  const [groupMapel, setGroupMapel] = useState<'bindo' | 'mtk'>('bindo');

  // Data daftar bawahan sesuai jenjang peran
  const [supervisorsList, setSupervisorsList] = useState<any[]>([]);
  const [schoolsList, setSchoolsList] = useState<any[]>([]);
  const [teachersList, setTeachersList] = useState<any[]>([]);
  const [studentsList, setStudentsList] = useState<any[]>([]);
  const [checkinsList, setCheckinsList] = useState<any[]>([]);

  // Form Super Admin -> CRUD Pengawas
  const [editingSupervisorId, setEditingSupervisorId] = useState<string | null>(null);
  const [supNip, setSupNip] = useState('');
  const [supNama, setSupNama] = useState('');
  const [supJabatan, setSupJabatan] = useState('Pengawas Sekolah');
  const [supPin, setSupPin] = useState('123456');

  // Form Pengawas -> Tambah Sekolah & KS
  const [npsn, setNpsn] = useState('');
  const [namaSekolah, setNamaSekolah] = useState('');
  const [jenjang, setJenjang] = useState('SD');
  const [kecamatan, setKecamatan] = useState('Pacitan');
  const [namaKs, setNamaKs] = useState('');
  const [nipKs, setNipKs] = useState('');
  const [pinKs, setPinKs] = useState('123456');

  // Form Kepala Sekolah -> Tambah Guru (NUPTK)
  const [nuptk, setNuptk] = useState('');
  const [namaGuru, setNamaGuru] = useState('');
  const [kelasBinaan, setKelasBinaan] = useState('');
  const [pinGuru, setPinGuru] = useState('123456');

  // Form Guru -> Tambah Murid (NISN) & Orang Tua
  const [inputMode, setInputMode] = useState<'satuan' | 'csv'>('satuan');
  const [nisn, setNisn] = useState('');
  const [namaSiswa, setNamaSiswa] = useState('');
  const [kelasSiswa, setKelasSiswa] = useState(staff?.kelas_binaan || '');
  const [namaOrtu, setNamaOrtu] = useState('');
  const [noHpOrtu, setNoHpOrtu] = useState('');
  const [kodeWali, setKodeWali] = useState('');
  const [csvText, setCsvText] = useState('');

  // Balasan Guru pada Parent Check-In
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const fetchHierarchyData = async () => {
    if (!staff?.id) return;
    setLoadingList(true);
    try {
      const { data, error } = await supabase.rpc('staff_get_hierarchy_data', {
        p_staff_id: staff.id,
      });
      if (error) throw error;
      if (data?.success) {
        setSupervisorsList(data.supervisors || []);
        setSchoolsList(data.schools || []);
        setTeachersList(data.teachers || []);
        setStudentsList(data.students || []);
        setCheckinsList(data.checkins || []);
      }
    } catch (err) {
      console.error('Gagal memuat data hierarki:', err);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    fetchHierarchyData();
  }, [staff?.id, role]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(text);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  // =========================================================================
  // CRUD PENGAWAS (KHUSUS SUPER ADMIN)
  // =========================================================================
  const handleSaveSupervisor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('admin_upsert_supervisor', {
        p_admin_id: staff.id,
        p_supervisor_id: editingSupervisorId,
        p_nip: supNip,
        p_nama_lengkap: supNama,
        p_jabatan: supJabatan,
        p_pin: supPin || '123456',
      });
      if (error) throw error;
      if (!data.success) {
        setFeedback({ type: 'err', text: data.message });
      } else {
        setFeedback({ type: 'ok', text: data.message });
        resetSupervisorForm();
        fetchHierarchyData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal menyimpan data Pengawas.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSupervisor = (sp: any) => {
    setEditingSupervisorId(sp.id);
    setSupNip(sp.login_id);
    setSupNama(sp.nama_lengkap);
    setSupJabatan(sp.jabatan || 'Pengawas Sekolah');
    setSupPin(sp.pin_code || '123456');
    setFeedback(null);
  };

  const resetSupervisorForm = () => {
    setEditingSupervisorId(null);
    setSupNip('');
    setSupNama('');
    setSupJabatan('Pengawas Sekolah');
    setSupPin('123456');
  };

  const handleDeleteSupervisor = async (sp: any) => {
    const ok = window.confirm(
      `Hapus akun Pengawas "${sp.nama_lengkap}" (NIP: ${sp.login_id})?`
    );
    if (!ok) return;

    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('admin_delete_supervisor', {
        p_admin_id: staff.id,
        p_supervisor_id: sp.id,
      });
      if (error) throw error;
      if (!data.success) {
        setFeedback({ type: 'err', text: data.message });
      } else {
        setFeedback({ type: 'ok', text: data.message });
        if (editingSupervisorId === sp.id) resetSupervisorForm();
        fetchHierarchyData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal menghapus Pengawas.' });
    } finally {
      setSubmitting(false);
    }
  };

  // =========================================================================
  // SUBMIT PENGAWAS -> TAMBAH SEKOLAH (NPSN) + KEPALA SEKOLAH
  // =========================================================================
  const handleAddSchoolKs = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('supervisor_add_school_ks', {
        p_supervisor_id: staff.id,
        p_npsn: npsn,
        p_nama_sekolah: namaSekolah,
        p_jenjang: jenjang,
        p_kecamatan: kecamatan,
        p_nama_ks: namaKs,
        p_nip_ks: nipKs,
        p_pin_ks: pinKs || '123456',
      });
      if (error) throw error;
      if (!data.success) {
        setFeedback({ type: 'err', text: data.message });
      } else {
        setFeedback({ type: 'ok', text: data.message });
        setNpsn('');
        setNamaSekolah('');
        setNamaKs('');
        setNipKs('');
        fetchHierarchyData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal menyimpan data sekolah.' });
    } finally {
      setSubmitting(false);
    }
  };

  // =========================================================================
  // SUBMIT KEPALA SEKOLAH -> TAMBAH GURU (NUPTK)
  // =========================================================================
  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('ks_add_teacher', {
        p_ks_id: staff.id,
        p_nuptk: nuptk,
        p_nama_guru: namaGuru,
        p_kelas_binaan: kelasBinaan,
        p_pin_guru: pinGuru || '123456',
      });
      if (error) throw error;
      if (!data.success) {
        setFeedback({ type: 'err', text: data.message });
      } else {
        setFeedback({ type: 'ok', text: data.message });
        setNuptk('');
        setNamaGuru('');
        setKelasBinaan('');
        fetchHierarchyData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal menyimpan data guru.' });
    } finally {
      setSubmitting(false);
    }
  };

  // =========================================================================
  // SUBMIT GURU -> TAMBAH MURID SATUAN & IMPORT MASSAL CSV
  // =========================================================================
  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('teacher_add_student_parent', {
        p_teacher_id: staff.id,
        p_nisn: nisn,
        p_nama_siswa: namaSiswa,
        p_kelas: kelasSiswa,
        p_nama_ortu: namaOrtu,
        p_no_hp_ortu: noHpOrtu,
        p_kode_wali: kodeWali,
      });
      if (error) throw error;
      if (!data.success) {
        setFeedback({ type: 'err', text: data.message });
      } else {
        setFeedback({ type: 'ok', text: data.message });
        setNisn('');
        setNamaSiswa('');
        setNamaOrtu('');
        setNoHpOrtu('');
        setKodeWali('');
        fetchHierarchyData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal menyimpan peserta TKA.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleBulkCsvSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const lines = csvText
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.length > 0);

      if (lines.length === 0) {
        setFeedback({ type: 'err', text: 'Isi data CSV terlebih dahulu.' });
        setSubmitting(false);
        return;
      }

      const parsedRows = lines
        .filter((line) => !line.toLowerCase().startsWith('nisn'))
        .map((line) => {
          const sep = line.includes(';') ? ';' : ',';
          const cols = line.split(sep).map((c) => c.trim());
          return {
            nisn: cols[0] || '',
            nama_siswa: cols[1] || '',
            kelas: cols[2] || staff?.kelas_binaan || '6A',
            nama_orang_tua: cols[3] || '',
            no_hp_ortu: cols[4] || '',
          };
        })
        .filter((r) => r.nisn && r.nama_siswa);

      if (parsedRows.length === 0) {
        setFeedback({
          type: 'err',
          text: 'Format tidak terbaca. Pastikan setiap baris berisi minimal: NISN, Nama Murid, Kelas, Nama Orang Tua.',
        });
        setSubmitting(false);
        return;
      }

      const { data, error } = await supabase.rpc('teacher_bulk_import_students', {
        p_teacher_id: staff.id,
        p_students_json: parsedRows,
      });
      if (error) throw error;
      if (!data.success) {
        setFeedback({ type: 'err', text: data.message });
      } else {
        setFeedback({ type: 'ok', text: data.message });
        setCsvText('');
        fetchHierarchyData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal mengimpor data CSV.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileUploadCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setCsvText(String(ev.target?.result || ''));
    };
    reader.readAsText(file);
  };

  // =========================================================================
  // BALASAN GURU UNTUK PARENT CHECK-IN
  // =========================================================================
  const handleSendReply = async (checkinId: string) => {
    const text = (replyDrafts[checkinId] || '').trim();
    if (!text) return;

    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('teacher_reply_checkin', {
        p_teacher_id: staff.id,
        p_checkin_id: checkinId,
        p_reply_text: text,
      });
      if (error) throw error;
      if (!data.success) {
        setFeedback({ type: 'err', text: data.message });
      } else {
        setFeedback({ type: 'ok', text: data.message });
        setReplyDrafts((prev) => ({ ...prev, [checkinId]: '' }));
        fetchHierarchyData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal mengirim balasan.' });
    } finally {
      setSubmitting(false);
    }
  };

  // Pengelompokan 3 Kelompok Belajar Otomatis berdasarkan Level Hasil Tes
  const levelKey = groupMapel === 'bindo' ? 'active_level_bindo' : 'active_level_mtk';
  const kelompokFokus = studentsList.filter((s) =>
    ['intervensi', 'level_0'].includes(s[levelKey] || 'level_0')
  );
  const kelompokTerbimbing = studentsList.filter((s) => s[levelKey] === 'level_1_2');
  const kelompokMandiri = studentsList.filter((s) =>
    ['cakap', 'mahir'].includes(s[levelKey])
  );

  const unansweredCheckinsCount = checkinsList.filter((c) => !c.teacher_reply).length;

  return (
    <div className="space-y-6">
      {/* KARTU IDENTITAS PERAN AKTIF */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider bg-blue-50 text-[#1D63DC] px-2.5 py-0.5 rounded-full mb-1">
            {role === 'super_admin'
              ? 'Koordinator Dinas (Admin)'
              : role === 'supervisor'
              ? 'Pengawas Sekolah'
              : role === 'headmaster'
              ? 'Kepala Sekolah'
              : 'Guru Kelas / Mata Pelajaran'}
          </span>
          <h2 className="font-extrabold text-lg text-slate-900">{staff?.nama_lengkap}</h2>
          <p className="text-xs text-slate-500">
            ID Login: <span className="font-mono font-semibold text-slate-700">{staff?.login_id}</span>
            {school?.nama_sekolah ? ` • ${school.nama_sekolah} (NPSN: ${school.npsn})` : ''}
          </p>
        </div>

        <button
          onClick={fetchHierarchyData}
          disabled={loadingList}
          className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
          Muat Ulang Data
        </button>
      </div>

      {/* NOTIFIKASI STATUS SIMPAN */}
      {feedback && (
        <div
          className={`p-4 rounded-2xl border text-xs font-medium flex items-start gap-2.5 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
          ) : (
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* ===================================================================== */}
      {/* JENJANG 0: SUPER ADMIN -> CRUD DATA PENGAWAS SEKOLAH                  */}
      {/* ===================================================================== */}
      {role === 'super_admin' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveSupervisor}
            className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3.5 self-start"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    {editingSupervisorId ? 'Ubah Data Pengawas' : 'Tambah Pengawas Sekolah'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    NIP otomatis menjadi ID Login Pengawas
                  </p>
                </div>
              </div>
              {editingSupervisorId && (
                <button
                  type="button"
                  onClick={resetSupervisorForm}
                  className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" /> Batal
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                NIP Pengawas (ID Login) *
              </label>
              <input
                type="text"
                required
                value={supNip}
                onChange={(e) => setSupNip(e.target.value)}
                placeholder="18 digit NIP"
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Lengkap & Gelar *
              </label>
              <input
                type="text"
                required
                value={supNama}
                onChange={(e) => setSupNama(e.target.value)}
                placeholder="Contoh: Drs. Budi Santoso, M.Pd."
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Wilayah / Jabatan *
                </label>
                <input
                  type="text"
                  required
                  value={supJabatan}
                  onChange={(e) => setSupJabatan(e.target.value)}
                  placeholder="Pengawas Wilayah I"
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  PIN Login *
                </label>
                <input
                  type="text"
                  required
                  value={supPin}
                  onChange={(e) => setSupPin(e.target.value)}
                  placeholder="123456"
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#1D63DC] hover:bg-blue-700 text-white font-bold text-xs py-3 rounded-xl shadow-xs transition"
            >
              {submitting
                ? 'Menyimpan...'
                : editingSupervisorId
                ? 'Simpan Perubahan Pengawas'
                : 'Simpan Akun Pengawas'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
            <h3 className="font-bold text-sm text-slate-900">
              Daftar Pengawas Sekolah Kabupaten Pacitan ({supervisorsList.length})
            </h3>
            {supervisorsList.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                Belum ada akun Pengawas terdaftar.
              </p>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <th className="p-3 font-bold">NIP & PIN</th>
                      <th className="p-3 font-bold">Nama Pengawas</th>
                      <th className="p-3 font-bold text-center">Sekolah Binaan</th>
                      <th className="p-3 font-bold text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {supervisorsList.map((sp) => (
                      <tr key={sp.id} className="hover:bg-slate-50">
                        <td className="p-3">
                          <p className="font-mono font-bold text-blue-700">{sp.login_id}</p>
                          <p className="text-[11px] font-mono text-slate-500">PIN: {sp.pin_code}</p>
                        </td>
                        <td className="p-3">
                          <p className="font-bold text-slate-800">{sp.nama_lengkap}</p>
                          <p className="text-[11px] text-slate-500">{sp.jabatan}</p>
                        </td>
                        <td className="p-3 text-center">
                          <span className="inline-block px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold">
                            {sp.school_count || 0} Sekolah
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleEditSupervisor(sp)}
                              title="Ubah Pengawas"
                              className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSupervisor(sp)}
                              title="Hapus Pengawas"
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* JENJANG 1: PENGAWAS -> KELOLA SEKOLAH (NPSN) & KEPALA SEKOLAH         */}
      {/* ===================================================================== */}
      {role === 'supervisor' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleAddSchoolKs}
            className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3.5 self-start"
          >
            <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1D63DC] flex items-center justify-center">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900">
                  Daftarkan Sekolah & Kepala Sekolah
                </h3>
                <p className="text-[11px] text-slate-500">
                  NPSN otomatis menjadi ID Login Kepala Sekolah
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">NPSN *</label>
                <input
                  type="text"
                  required
                  value={npsn}
                  onChange={(e) => setNpsn(e.target.value)}
                  placeholder="20511xxx"
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Jenjang *</label>
                <select
                  value={jenjang}
                  onChange={(e) => setJenjang(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm bg-white"
                >
                  <option value="SD">SD / MI</option>
                  <option value="SMP">SMP / MTs</option>
                  <option value="SMA">SMA / MA</option>
                  <option value="SMK">SMK</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Satuan Pendidikan *
              </label>
              <input
                type="text"
                required
                value={namaSekolah}
                onChange={(e) => setNamaSekolah(e.target.value)}
                placeholder="Contoh: SD Negeri 1 Pacitan"
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kecamatan</label>
              <input
                type="text"
                value={kecamatan}
                onChange={(e) => setKecamatan(e.target.value)}
                placeholder="Pacitan"
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Kepala Sekolah *
              </label>
              <input
                type="text"
                required
                value={namaKs}
                onChange={(e) => setNamaKs(e.target.value)}
                placeholder="Nama lengkap beserta gelar"
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">NIP KS</label>
                <input
                  type="text"
                  value={nipKs}
                  onChange={(e) => setNipKs(e.target.value)}
                  placeholder="1970xxxx"
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  PIN Login KS *
                </label>
                <input
                  type="text"
                  required
                  value={pinKs}
                  onChange={(e) => setPinKs(e.target.value)}
                  placeholder="123456"
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#1D63DC] hover:bg-blue-700 text-white font-bold text-xs py-3 rounded-xl shadow-xs transition"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Sekolah & Akun KS'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
            <h3 className="font-bold text-sm text-slate-900">
              Daftar Satuan Pendidikan Binaan Anda ({schoolsList.length})
            </h3>
            {schoolsList.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                Belum ada sekolah binaan yang didaftarkan. Gunakan formulir di samping untuk menambahkan.
              </p>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <th className="p-3 font-bold">NPSN (Login KS)</th>
                      <th className="p-3 font-bold">Satuan Pendidikan</th>
                      <th className="p-3 font-bold">Kepala Sekolah</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {schoolsList.map((sc) => (
                      <tr key={sc.id} className="hover:bg-slate-50">
                        <td className="p-3 font-mono font-bold text-blue-700">{sc.npsn}</td>
                        <td className="p-3">
                          <p className="font-bold text-slate-800">{sc.nama_sekolah}</p>
                          <p className="text-[11px] text-slate-500">
                            {sc.jenjang} • Kec. {sc.kecamatan || '-'}
                          </p>
                        </td>
                        <td className="p-3 text-slate-700">{sc.nama_kepsek || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* JENJANG 2: KEPALA SEKOLAH -> KELOLA GURU MENGGUNAKAN NUPTK            */}
      {/* ===================================================================== */}
      {role === 'headmaster' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleAddTeacher}
            className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3.5 self-start"
          >
            <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100">
              <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <UserPlus className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-slate-900">
                  Daftarkan Guru (NUPTK)
                </h3>
                <p className="text-[11px] text-slate-500">
                  NUPTK digunakan guru untuk login & input murid
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                NUPTK Guru *
              </label>
              <input
                type="text"
                required
                value={nuptk}
                onChange={(e) => setNuptk(e.target.value)}
                placeholder="16 digit NUPTK"
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Lengkap Guru *
              </label>
              <input
                type="text"
                required
                value={namaGuru}
                onChange={(e) => setNamaGuru(e.target.value)}
                placeholder="Nama lengkap & gelar"
                className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Kelas / Rombel Binaan *
                </label>
                <input
                  type="text"
                  required
                  value={kelasBinaan}
                  onChange={(e) => setKelasBinaan(e.target.value)}
                  placeholder="Contoh: 6A / IX-B"
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  PIN Login Guru *
                </label>
                <input
                  type="text"
                  required
                  value={pinGuru}
                  onChange={(e) => setPinGuru(e.target.value)}
                  placeholder="123456"
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-[#1D63DC] hover:bg-blue-700 text-white font-bold text-xs py-3 rounded-xl shadow-xs transition"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Akun Guru'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
            <h3 className="font-bold text-sm text-slate-900">
              Daftar Guru Terdaftar ({teachersList.length})
            </h3>
            {teachersList.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                Belum ada akun guru. Daftarkan guru kelas/mapel menggunakan NUPTK.
              </p>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <th className="p-3 font-bold">NUPTK (ID Login)</th>
                      <th className="p-3 font-bold">Nama Guru</th>
                      <th className="p-3 font-bold">Rombel</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {teachersList.map((tc) => (
                      <tr key={tc.id} className="hover:bg-slate-50">
                        <td className="p-3 font-mono font-bold text-indigo-700">{tc.login_id}</td>
                        <td className="p-3 font-semibold text-slate-800">{tc.nama_lengkap}</td>
                        <td className="p-3 text-slate-600">{tc.kelas_binaan || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* JENJANG 3: GURU & KS -> PESERTA TKA, 3 KELOMPOK BELAJAR, & CHECK-IN   */}
      {/* ===================================================================== */}
      {(role === 'teacher' || role === 'headmaster') && (
        <div className="space-y-5">
          {/* Navigasi Sub-Tab Dasbor Guru */}
          <div className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-2xs flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setTeacherSubTab('peserta')}
              className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
                teacherSubTab === 'peserta'
                  ? 'bg-[#1D63DC] text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Peserta TKA ({studentsList.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setTeacherSubTab('kelompok')}
              className={`flex-1 min-w-[160px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
                teacherSubTab === 'kelompok'
                  ? 'bg-[#1D63DC] text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>3 Kelompok Belajar</span>
            </button>

            <button
              type="button"
              onClick={() => setTeacherSubTab('checkin')}
              className={`flex-1 min-w-[160px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
                teacherSubTab === 'checkin'
                  ? 'bg-[#1D63DC] text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <MessageSquareHeart className="w-4 h-4" />
              <span>Check-In Orang Tua</span>
              {unansweredCheckinsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-400 text-slate-900 font-extrabold">
                  {unansweredCheckinsCount}
                </span>
              )}
            </button>
          </div>

          {/* SUB-TAB 1: PENDATAAN PESERTA TKA (SATUAN / CSV) & DAFTAR AKUN */}
          {teacherSubTab === 'peserta' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {role === 'teacher' && (
                <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4 self-start">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                        <GraduationCap className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-bold text-sm text-slate-900">
                          Tambah Peserta TKA
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          Input satuan atau unggah massal CSV
                        </p>
                      </div>
                    </div>

                    <div className="flex bg-slate-100 p-0.5 rounded-lg text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setInputMode('satuan')}
                        className={`px-2.5 py-1 rounded-md transition ${
                          inputMode === 'satuan'
                            ? 'bg-white text-slate-900 shadow-2xs'
                            : 'text-slate-500'
                        }`}
                      >
                        Satuan
                      </button>
                      <button
                        type="button"
                        onClick={() => setInputMode('csv')}
                        className={`px-2.5 py-1 rounded-md transition ${
                          inputMode === 'csv'
                            ? 'bg-white text-slate-900 shadow-2xs'
                            : 'text-slate-500'
                        }`}
                      >
                        Import CSV
                      </button>
                    </div>
                  </div>

                  {inputMode === 'satuan' ? (
                    <form onSubmit={handleAddStudent} className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            NISN Murid *
                          </label>
                          <input
                            type="text"
                            required
                            value={nisn}
                            onChange={(e) => setNisn(e.target.value)}
                            placeholder="10 digit NISN"
                            className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Kelas *
                          </label>
                          <input
                            type="text"
                            required
                            value={kelasSiswa}
                            onChange={(e) => setKelasSiswa(e.target.value)}
                            placeholder="6A"
                            className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Nama Lengkap Murid *
                        </label>
                        <input
                          type="text"
                          required
                          value={namaSiswa}
                          onChange={(e) => setNamaSiswa(e.target.value)}
                          placeholder="Nama lengkap peserta TKA"
                          className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Nama Orang Tua / Wali *
                        </label>
                        <input
                          type="text"
                          required
                          value={namaOrtu}
                          onChange={(e) => setNamaOrtu(e.target.value)}
                          placeholder="Nama Ayah / Ibu / Wali"
                          className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            No. WhatsApp Wali
                          </label>
                          <input
                            type="text"
                            value={noHpOrtu}
                            onChange={(e) => setNoHpOrtu(e.target.value)}
                            placeholder="0812xxxx"
                            className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            Kode Wali (Opsional)
                          </label>
                          <input
                            type="text"
                            value={kodeWali}
                            onChange={(e) => setKodeWali(e.target.value)}
                            placeholder="Otomatis"
                            className="w-full border border-slate-300 rounded-xl px-3 py-2 text-sm uppercase font-mono"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-3 rounded-xl shadow-xs transition"
                      >
                        {submitting ? 'Menyimpan...' : 'Simpan Peserta & Buat Kode Wali'}
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleBulkCsvSubmit} className="space-y-3">
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-1">
                        <p className="font-bold text-slate-800">Format Baris CSV (pisahkan koma):</p>
                        <code className="block bg-white p-2 rounded-lg border border-slate-200 font-mono text-[10px]">
                          0141234568, Siti Aminah, 6A, Ibu Ratna, 08123456789
                        </code>
                      </div>

                      <div>
                        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer mb-1.5">
                          <Upload className="w-3.5 h-3.5" />
                          <span>Pilih File .CSV dari Perangkat</span>
                          <input
                            type="file"
                            accept=".csv,.txt"
                            onChange={handleFileUploadCsv}
                            className="hidden"
                          />
                        </label>
                        <textarea
                          rows={5}
                          required
                          value={csvText}
                          onChange={(e) => setCsvText(e.target.value)}
                          placeholder="Tempel baris data murid di sini..."
                          className="w-full border border-slate-300 rounded-xl p-3 text-xs font-mono focus:ring-2 focus:ring-blue-500 focus:outline-none"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full bg-[#1D63DC] hover:bg-blue-700 text-white font-bold text-xs py-3 rounded-xl shadow-xs transition"
                      >
                        {submitting ? 'Mengimpor...' : 'Proses Import Massal CSV'}
                      </button>
                    </form>
                  )}
                </div>
              )}

              <div
                className={`${
                  role === 'teacher' ? 'lg:col-span-7' : 'lg:col-span-12'
                } bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                    <Users className="w-4 h-4 text-blue-600" />
                    <span>Daftar Peserta TKA & Akses Orang Tua ({studentsList.length})</span>
                  </h3>
                </div>

                {studentsList.length === 0 ? (
                  <p className="text-xs text-slate-500 py-6 text-center">
                    Belum ada peserta TKA terdaftar pada kelas ini.
                  </p>
                ) : (
                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                          <th className="p-3 font-bold">Murid & NISN</th>
                          <th className="p-3 font-bold">Orang Tua & Kode Wali</th>
                          <th className="p-3 font-bold">Level B. Indo</th>
                          <th className="p-3 font-bold">Level Mat</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {studentsList.map((st) => {
                          const bIndo = LEVEL_BADGE[st.active_level_bindo] || LEVEL_BADGE.level_0;
                          const bMtk = LEVEL_BADGE[st.active_level_mtk] || LEVEL_BADGE.level_0;
                          return (
                            <tr key={st.id} className="hover:bg-slate-50">
                              <td className="p-3">
                                <p className="font-bold text-slate-800">{st.nama_siswa}</p>
                                <p className="text-[11px] font-mono text-slate-500">
                                  NISN: {st.nisn} • Kls {st.kelas}
                                </p>
                              </td>
                              <td className="p-3">
                                <p className="text-slate-700 font-medium">
                                  {st.nama_orang_tua || '-'}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => handleCopy(st.parent_access_code)}
                                  className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 font-mono font-bold text-[11px] hover:bg-purple-100"
                                >
                                  <KeyRound className="w-3 h-3" />
                                  <span>{st.parent_access_code}</span>
                                  <Copy className="w-3 h-3 ml-0.5" />
                                  {copiedCode === st.parent_access_code && (
                                    <span className="text-[10px] text-emerald-700 ml-1">
                                      Tersalin!
                                    </span>
                                  )}
                                </button>
                              </td>
                              <td className="p-3">
                                <span
                                  className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${bIndo.cls}`}
                                >
                                  {bIndo.label}
                                </span>
                              </td>
                              <td className="p-3">
                                <span
                                  className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${bMtk.cls}`}
                                >
                                  {bMtk.label}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SUB-TAB 2: PENGELOMPOKAN OTOMATIS 3 KELOMPOK BELAJAR ADAPTIF */}
          {teacherSubTab === 'kelompok' && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl p-4 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    Pemetaan Kelompok Belajar Adaptif
                  </h3>
                  <p className="text-xs text-slate-500">
                    Murid dikelompokkan otomatis berdasarkan hasil diagnosis terakhir untuk diferensiasi pendampingan
                  </p>
                </div>

                <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setGroupMapel('bindo')}
                    className={`px-3.5 py-1.5 rounded-lg transition ${
                      groupMapel === 'bindo'
                        ? 'bg-white text-[#1D63DC] shadow-2xs'
                        : 'text-slate-600'
                    }`}
                  >
                    Bahasa Indonesia
                  </button>
                  <button
                    type="button"
                    onClick={() => setGroupMapel('mtk')}
                    className={`px-3.5 py-1.5 rounded-lg transition ${
                      groupMapel === 'mtk'
                        ? 'bg-white text-[#1D63DC] shadow-2xs'
                        : 'text-slate-600'
                    }`}
                  >
                    Matematika
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* KELOMPOK 1: FOKUS */}
                <div className="bg-white rounded-2xl border-t-4 border-t-rose-500 border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-sm text-rose-700">
                      1. Kelompok Fokus
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold text-xs">
                      {kelompokFokus.length} Murid
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 bg-rose-50/70 p-2.5 rounded-xl leading-relaxed">
                    <strong>Strategi Guru:</strong> Pendampingan intensif menggunakan alat peraga konkret, paragraf pendek, dan latihan prasyarat dasar (Pos 1).
                  </p>
                  <div className="divide-y divide-slate-100">
                    {kelompokFokus.length === 0 ? (
                      <p className="text-xs text-slate-400 py-4 text-center">Tidak ada murid</p>
                    ) : (
                      kelompokFokus.map((st) => (
                        <div key={st.id} className="py-2 flex items-center justify-between text-xs">
                          <div>
                            <p className="font-bold text-slate-800">{st.nama_siswa}</p>
                            <p className="text-[10px] text-slate-500">Kls {st.kelas}</p>
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold text-[10px]">
                            {LEVEL_BADGE[st[levelKey] || 'level_0']?.label}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* KELOMPOK 2: TERBIMBING */}
                <div className="bg-white rounded-2xl border-t-4 border-t-amber-500 border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-sm text-amber-800">
                      2. Kelompok Terbimbing
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-xs">
                      {kelompokTerbimbing.length} Murid
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 bg-amber-50/70 p-2.5 rounded-xl leading-relaxed">
                    <strong>Strategi Guru:</strong> Diskusi berpasangan (*peer tutoring*) dan latihan menghubungkan informasi antar-paragraf atau tabel (Pos 2).
                  </p>
                  <div className="divide-y divide-slate-100">
                    {kelompokTerbimbing.length === 0 ? (
                      <p className="text-xs text-slate-400 py-4 text-center">Tidak ada murid</p>
                    ) : (
                      kelompokTerbimbing.map((st) => (
                        <div key={st.id} className="py-2 flex items-center justify-between text-xs">
                          <div>
                            <p className="font-bold text-slate-800">{st.nama_siswa}</p>
                            <p className="text-[10px] text-slate-500">Kls {st.kelas}</p>
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 font-bold text-[10px]">
                            Level 1–2
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* KELOMPOK 3: MANDIRI */}
                <div className="bg-white rounded-2xl border-t-4 border-t-emerald-500 border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-sm text-emerald-700">
                      3. Kelompok Mandiri
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs">
                      {kelompokMandiri.length} Murid
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 bg-emerald-50/70 p-2.5 rounded-xl leading-relaxed">
                    <strong>Strategi Guru:</strong> Pengayaan soal penalaran kompleks (HOTS), stimulus grafik multi-variabel, dan evaluasi mandiri (Pos 3).
                  </p>
                  <div className="divide-y divide-slate-100">
                    {kelompokMandiri.length === 0 ? (
                      <p className="text-xs text-slate-400 py-4 text-center">Tidak ada murid</p>
                    ) : (
                      kelompokMandiri.map((st) => (
                        <div key={st.id} className="py-2 flex items-center justify-between text-xs">
                          <div>
                            <p className="font-bold text-slate-800">{st.nama_siswa}</p>
                            <p className="text-[10px] text-slate-500">Kls {st.kelas}</p>
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                            {LEVEL_BADGE[st[levelKey]]?.label}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SUB-TAB 3: KOTAK MASUK & BALASAN PARENT CHECK-IN */}
          {teacherSubTab === 'checkin' && (
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
              <div>
                <h3 className="font-bold text-sm text-slate-900">
                  Laporan Pendampingan Orang Tua (Buku Penghubung Digital)
                </h3>
                <p className="text-xs text-slate-500">
                  Baca laporan aksi 10 menit di rumah dan berikan umpan balik singkat untuk wali murid
                </p>
              </div>

              {checkinsList.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">
                  Belum ada laporan Check-In pendampingan dari orang tua murid kelas ini.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {checkinsList.map((ci) => (
                    <div
                      key={ci.id}
                      className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-xs text-slate-900">
                            {ci.nama_siswa} <span className="font-normal text-slate-500">(Kls {ci.kelas})</span>
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Wali: {ci.nama_orang_tua || '-'} • {ci.checkin_date}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            ci.teacher_reply
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {ci.teacher_reply ? 'Sudah Dibalas' : 'Perlu Balasan'}
                        </span>
                      </div>

                      <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-1.5 text-xs">
                        <p className="font-semibold text-emerald-800">
                          ✓ {ci.completed_activity}
                        </p>
                        {ci.parent_note && (
                          <p className="text-slate-600 italic">"{ci.parent_note}"</p>
                        )}
                      </div>

                      {ci.teacher_reply ? (
                        <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-950">
                          <span className="font-bold block text-[11px] text-blue-700 mb-0.5">
                            Balasan Anda:
                          </span>
                          {ci.teacher_reply}
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={replyDrafts[ci.id] || ''}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({ ...prev, [ci.id]: e.target.value }))
                            }
                            placeholder="Tulis apresiasi / saran singkat untuk orang tua..."
                            className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={submitting || !(replyDrafts[ci.id] || '').trim()}
                            onClick={() => handleSendReply(ci.id)}
                            className="px-3.5 py-2 rounded-xl bg-[#1D63DC] hover:bg-blue-700 disabled:bg-slate-300 text-white text-xs font-bold flex items-center gap-1 transition"
                          >
                            <Send className="w-3.5 h-3.5" />
                            Kirim
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
