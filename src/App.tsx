import React, { useState } from 'react';
import {
  GraduationCap,
  Users,
  ShieldCheck,
  KeyRound,
  BookOpen,
  Calculator,
  Sparkles,
  LogOut,
  CheckCircle2,
  ShieldAlert,
  ArrowRight,
  Lock,
  Award,
  Star,
  History,
  UserCheck,
  Compass,
  Layers,
  BarChart3,
  ChevronRight
} from 'lucide-react';
import { supabase } from './lib/supabase';
import { PanduLogo } from './components/PanduLogo';
import { StaffHierarchyDashboard } from './components/StaffHierarchyDashboard';
import { StudentExamPortal } from './components/StudentExamPortal';
import { MicroDrillPortal } from './components/MicroDrillPortal';
import { ParentDashboard } from './components/ParentDashboard';

type ActiveRoleTab = 'student' | 'parent' | 'staff';
type StudentMenuTab = 'tes' | 'drill';

const LEVEL_INFO: Record<string, { label: string; desc: string; badge: string }> = {
  intervensi: {
    label: 'Intervensi',
    desc: 'Penguatan prasyarat dasar & pendampingan intensif',
    badge: 'bg-rose-100 text-rose-700',
  },
  level_0: {
    label: 'Level 0',
    desc: 'Penguasaan konsep inti bertahap',
    badge: 'bg-orange-100 text-orange-700',
  },
  level_1_2: {
    label: 'Level 1–2',
    desc: 'Pemahaman inferensial & pembacaan data sederhana',
    badge: 'bg-amber-100 text-amber-800',
  },
  cakap: {
    label: 'Cakap',
    desc: 'Penalaran terstandar kompetensi TKA',
    badge: 'bg-emerald-100 text-emerald-700',
  },
  mahir: {
    label: 'Mahir',
    desc: 'Evaluasi mendalam & pemecahan masalah kompleks',
    badge: 'bg-blue-100 text-blue-700',
  },
};

export function App() {
  const [loginTab, setLoginTab] = useState<ActiveRoleTab>('student');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form Login Murid (NISN + Password Default NISN)
  const [nisnInput, setNisnInput] = useState('');
  const [studentPassInput, setStudentPassInput] = useState('');

  // Form Login Orang Tua / Wali
  const [parentCodeInput, setParentCodeInput] = useState('');

  // Form Login Staf
  const [staffLoginId, setStaffLoginId] = useState('');
  const [staffPin, setStaffPin] = useState('');

  // Sesi Terautentikasi
  const [studentData, setStudentData] = useState<{
    student: any;
    school: any;
    sessions: any[];
    drill_summary: { total_attempts?: number; correct_attempts?: number; total_stars?: number };
    activePassword: string;
  } | null>(null);
  const [parentSession, setParentSession] = useState<any | null>(null);
  const [staffSession, setStaffSession] = useState<any | null>(null);

  // Navigasi Menu Murid (Tes vs Drill)
  const [studentMenu, setStudentMenu] = useState<StudentMenuTab>('tes');
  const [selectedMapel, setSelectedMapel] = useState<'Bahasa Indonesia' | 'Matematika'>('Bahasa Indonesia');
  const [tokenInput, setTokenInput] = useState('');
  const [verifyingToken, setVerifyingToken] = useState(false);
  const [activeOfficialExam, setActiveOfficialExam] = useState<{
    mapel: 'Bahasa Indonesia' | 'Matematika';
    tokenCode: string;
  } | null>(null);

  // Modal Ubah Password Murid
  const [showPassModal, setShowPassModal] = useState(false);
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [passFeedback, setPassFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // =========================================================================
  // HANDLER LOGIN MURID (NISN & PASSWORD DEFAULT NISN)
  // =========================================================================
  const handleStudentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const cleanNisn = nisnInput.trim();
      const cleanPass = studentPassInput.trim();

      const { data, error } = await supabase.rpc('student_login_and_profile', {
        p_nisn: cleanNisn,
        p_password: cleanPass,
      });

      if (error) throw error;
      if (!data?.success) {
        setErrorMsg(data?.message || 'NISN atau Password murid tidak sesuai.');
        return;
      }

      setStudentData({
        student: data.student,
        school: data.school,
        sessions: data.sessions || [],
        drill_summary: data.drill_summary || { total_attempts: 0, correct_attempts: 0, total_stars: 0 },
        activePassword: cleanPass,
      });
      setStudentMenu('tes');
      setActiveOfficialExam(null);
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal masuk ke portal murid.');
    } finally {
      setLoading(false);
    }
  };

  const refreshStudentDashboard = async () => {
    if (!studentData) return;
    const { data } = await supabase.rpc('student_login_and_profile', {
      p_nisn: studentData.student.nisn,
      p_password: studentData.activePassword,
    });
    if (data?.success) {
      setStudentData((prev) =>
        prev
          ? {
              ...prev,
              student: data.student,
              school: data.school,
              sessions: data.sessions || [],
              drill_summary: data.drill_summary || prev.drill_summary,
            }
          : null
      );
    }
    setActiveOfficialExam(null);
    setTokenInput('');
  };

  const handleChangeStudentPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentData) return;
    setPassFeedback(null);
    const { data, error } = await supabase.rpc('student_change_password', {
      p_nisn: studentData.student.nisn,
      p_old_password: oldPass,
      p_new_password: newPass,
    });
    if (error) {
      setPassFeedback({ type: 'err', text: error.message });
      return;
    }
    if (!data?.success) {
      setPassFeedback({ type: 'err', text: data.message });
      return;
    }
    setStudentData((prev) => (prev ? { ...prev, activePassword: newPass.trim() } : null));
    setPassFeedback({ type: 'ok', text: data.message });
    setOldPass('');
    setNewPass('');
    setTimeout(() => {
      setShowPassModal(false);
      setPassFeedback(null);
    }, 1200);
  };

  // =========================================================================
  // HANDLER VERIFIKASI TOKEN RESMI PADA MENU TES
  // =========================================================================
  const handleStartOfficialExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentData?.student?.nisn) return;
    setVerifyingToken(true);
    setErrorMsg(null);

    try {
      const cleanToken = tokenInput.trim().toUpperCase();
      if (!cleanToken) {
        setErrorMsg('Masukkan kode Token Ujian Resmi dari Guru terlebih dahulu.');
        setVerifyingToken(false);
        return;
      }

      const { data, error } = await supabase.rpc('student_verify_exam_token', {
        p_nisn: studentData.student.nisn,
        p_token_code: cleanToken,
        p_mapel: selectedMapel,
      });

      if (error) throw error;
      if (!data?.success) {
        setErrorMsg(data?.message || 'Token tidak valid, sudah kedaluwarsa, atau sudah dipakai.');
        return;
      }

      setActiveOfficialExam({
        mapel: selectedMapel,
        tokenCode: cleanToken,
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memverifikasi token ujian.');
    } finally {
      setVerifyingToken(false);
    }
  };

  // =========================================================================
  // HANDLER LOGIN ORANG TUA / WALI
  // =========================================================================
  const handleParentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const cleanCode = parentCodeInput.trim().toUpperCase();
      const { data, error } = await supabase
        .from('students')
        .select('*, schools(nama_sekolah, npsn, jenjang)')
        .eq('parent_access_code', cleanCode)
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        setErrorMsg('Kode Akses Wali tidak ditemukan. Periksa kembali kartu akses dari Guru.');
        return;
      }

      setParentSession(data);
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal masuk ke portal orang tua.');
    } finally {
      setLoading(false);
    }
  };

  // =========================================================================
  // HANDLER LOGIN STAF (ADMIN, PENGAWAS, KEPALA SEKOLAH, GURU)
  // =========================================================================
  const handleStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const { data, error } = await supabase
        .from('staff_accounts')
        .select('*, schools(*)')
        .eq('login_id', staffLoginId.trim())
        .eq('pin_code', staffPin.trim())
        .eq('is_active', true)
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        setErrorMsg('ID Login (NIP / NPSN / NUPTK) atau PIN salah.');
        return;
      }

      setStaffSession({
        staff: data,
        school: data.schools || null,
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memverifikasi akun pendidik.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setStudentData(null);
    setParentSession(null);
    setStaffSession(null);
    setActiveOfficialExam(null);
    setErrorMsg(null);
    setTokenInput('');
  };

  const isAuthenticated = Boolean(studentData || parentSession || staffSession);

  return (
    <div className="min-h-screen bg-[#F4F7FB] text-slate-900 flex flex-col font-sans">
      {/* =================================================================== */}
      {/* TOP NAVIGATION BAR ALA RUANG GTK KEMENDIKDASMEN                     */}
      {/* =================================================================== */}
      <header className="bg-white border-b border-slate-200/90 sticky top-0 z-40 shadow-2xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <PanduLogo />
            <div className="h-7 w-px bg-slate-200 hidden sm:block" />
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base sm:text-lg tracking-tight text-[#0F2A56]">
                  PANDU TKA
                </span>
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1D63DC] border border-blue-100">
                  Ruang Layanan Pacitan
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Pemetaan Analisis &amp; Pendampingan Terpadu Tes Kemampuan Akademik
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {!isAuthenticated ? (
              <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-full">
                <Compass className="w-3.5 h-3.5 text-[#1D63DC]" />
                <span>Ekosistem Asesmen Diagnostik</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-xs font-bold text-slate-700 shadow-2xs transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar Sesi</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* =================================================================== */}
      {/* HERO BANNER RUANG GTK (TAMPIL DI HALAMAN LANDING / LOGIN)           */}
      {/* =================================================================== */}
      {!isAuthenticated && (
        <section className="bg-gradient-to-br from-[#1D63DC] via-[#1552B8] to-[#0D3B8E] text-white relative overflow-hidden">
          {/* Aksen Dekoratif Geometris Halus khas Ruang GTK */}
          <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-white/5 pointer-events-none" />
          <div className="absolute right-24 -bottom-20 w-56 h-56 rounded-full bg-sky-400/10 pointer-events-none" />

          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-9 sm:py-11 relative z-10">
            <div className="max-w-2xl space-y-2.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-2xs text-[11px] font-bold tracking-wide text-blue-50">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Terintegrasi Pembelajaran Terdiferensiasi &amp; Buku Penghubung Wali</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug">
                Selamat Datang di Portal PANDU TKA
              </h1>
              <p className="text-xs sm:text-sm text-blue-100 leading-relaxed">
                Platform pemetaan kesiapan belajar Literasi &amp; Numerasi berjenjang yang menghubungkan
                Murid, Orang Tua, Guru, Kepala Sekolah, dan Pengawas dalam satu ekosistem pendampingan terpadu.
              </p>
            </div>
          </div>
        </section>
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* ================================================================= */}
        {/* HALAMAN LANDING & LOGIN BERGAYA RUANG GTK                         */}
        {/* ================================================================= */}
        {!isAuthenticated && (
          <div className="-mt-10 sm:-mt-12 relative z-20 space-y-8">
            {/* 3 KARTU PEMILIH PORTAL LAYANAN (GRID KARTU RUANG GTK) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                type="button"
                onClick={() => {
                  setLoginTab('student');
                  setErrorMsg(null);
                }}
                className={`text-left p-5 rounded-2xl border transition-all flex items-start gap-4 ${
                  loginTab === 'student'
                    ? 'bg-white border-[#1D63DC] ring-4 ring-blue-500/15 shadow-md'
                    : 'bg-white/95 border-slate-200 hover:border-blue-300 shadow-xs'
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition ${
                    loginTab === 'student'
                      ? 'bg-[#1D63DC] text-white'
                      : 'bg-blue-50 text-[#1D63DC]'
                  }`}
                >
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-sm text-slate-900">Portal Murid</span>
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 ${
                        loginTab === 'student' ? 'text-[#1D63DC]' : 'text-slate-400'
                      }`}
                    />
                  </div>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Masuk dengan NISN untuk melihat profil capaian, Tes Resmi bertoken, &amp; Latihan Drill.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setLoginTab('parent');
                  setErrorMsg(null);
                }}
                className={`text-left p-5 rounded-2xl border transition-all flex items-start gap-4 ${
                  loginTab === 'parent'
                    ? 'bg-white border-[#1D63DC] ring-4 ring-blue-500/15 shadow-md'
                    : 'bg-white/95 border-slate-200 hover:border-blue-300 shadow-xs'
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition ${
                    loginTab === 'parent'
                      ? 'bg-[#1D63DC] text-white'
                      : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  <Users className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-sm text-slate-900">Portal Orang Tua</span>
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 ${
                        loginTab === 'parent' ? 'text-[#1D63DC]' : 'text-slate-400'
                      }`}
                    />
                  </div>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Pantau perkembangan anak &amp; kirim laporan pendampingan belajar 10 menit di rumah.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setLoginTab('staff');
                  setErrorMsg(null);
                }}
                className={`text-left p-5 rounded-2xl border transition-all flex items-start gap-4 ${
                  loginTab === 'staff'
                    ? 'bg-white border-[#1D63DC] ring-4 ring-blue-500/15 shadow-md'
                    : 'bg-white/95 border-slate-200 hover:border-blue-300 shadow-xs'
                }`}
              >
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition ${
                    loginTab === 'staff'
                      ? 'bg-[#1D63DC] text-white'
                      : 'bg-indigo-50 text-indigo-700'
                  }`}
                >
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-sm text-slate-900">Ruang Pendidik</span>
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 ${
                        loginTab === 'staff' ? 'text-[#1D63DC]' : 'text-slate-400'
                      }`}
                    />
                  </div>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Dasbor terpadu Pengawas, Kepala Sekolah, &amp; Guru (Bank Soal, Token, &amp; Monitoring).
                  </p>
                </div>
              </button>
            </div>

            {/* KOTAK FORMULIR MASUK & RINGKASAN EKOSISTEM */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Form Login Aktif */}
              <div className="lg:col-span-5 bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-xs space-y-5">
                <div className="space-y-1 border-b border-slate-100 pb-4">
                  <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1D63DC]">
                    {loginTab === 'student'
                      ? 'Autentikasi Peserta Didik'
                      : loginTab === 'parent'
                      ? 'Akses Wali Murid'
                      : 'Autentikasi GTK & Pengawas'}
                  </span>
                  <h2 className="font-extrabold text-lg text-slate-900">
                    {loginTab === 'student' && 'Masuk ke Portal Murid'}
                    {loginTab === 'parent' && 'Masuk ke Portal Orang Tua'}
                    {loginTab === 'staff' && 'Masuk ke Ruang Pendidik'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {loginTab === 'student' &&
                      'Gunakan 10 digit NISN Anda. Password bawaan sama dengan NISN.'}
                    {loginTab === 'parent' &&
                      'Masukkan Kode Akses Wali yang tercantum pada kartu penghubung dari Guru.'}
                    {loginTab === 'staff' &&
                      'Gunakan NIP (Pengawas), NPSN (Kepala Sekolah), atau NUPTK (Guru).'}
                  </p>
                </div>

                {errorMsg && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                    <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {/* FORM LOGIN MURID: NISN + PASSWORD DEFAULT NISN */}
                {loginTab === 'student' && (
                  <form onSubmit={handleStudentLogin} className="space-y-4 text-xs">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1.5">
                        Nomor Induk Siswa Nasional (NISN) *
                      </label>
                      <input
                        type="text"
                        required
                        value={nisnInput}
                        onChange={(e) => setNisnInput(e.target.value)}
                        placeholder="Contoh: 0141234561"
                        className="w-full border border-slate-300 rounded-xl px-3.5 py-3 font-mono text-sm bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#1D63DC]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1.5">
                        Password Murid *
                      </label>
                      <input
                        type="password"
                        required
                        value={studentPassInput}
                        onChange={(e) => setStudentPassInput(e.target.value)}
                        placeholder="Password default adalah NISN Anda"
                        className="w-full border border-slate-300 rounded-xl px-3.5 py-3 font-mono text-sm bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#1D63DC]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3.5 rounded-xl bg-[#1D63DC] hover:bg-blue-700 text-white font-bold text-sm shadow-xs flex items-center justify-center gap-2 transition"
                    >
                      <span>{loading ? 'Memeriksa Akun Murid...' : 'Masuk Portal Murid'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                )}

                {/* FORM LOGIN ORANG TUA */}
                {loginTab === 'parent' && (
                  <form onSubmit={handleParentLogin} className="space-y-4 text-xs">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1.5">
                        Kode Akses Orang Tua / Wali *
                      </label>
                      <input
                        type="text"
                        required
                        value={parentCodeInput}
                        onChange={(e) => setParentCodeInput(e.target.value)}
                        placeholder="Contoh: WALI4561"
                        className="w-full border border-slate-300 rounded-xl px-3.5 py-3 font-mono uppercase text-sm bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#1D63DC]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3.5 rounded-xl bg-[#1D63DC] hover:bg-blue-700 text-white font-bold text-sm shadow-xs flex items-center justify-center gap-2 transition"
                    >
                      <span>{loading ? 'Memeriksa Kode Wali...' : 'Masuk Portal Orang Tua'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                )}

                {/* FORM LOGIN PENDIDIK */}
                {loginTab === 'staff' && (
                  <form onSubmit={handleStaffLogin} className="space-y-4 text-xs">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1.5">
                        ID Login (NIP / NPSN / NUPTK) *
                      </label>
                      <input
                        type="text"
                        required
                        value={staffLoginId}
                        onChange={(e) => setStaffLoginId(e.target.value)}
                        placeholder="Masukkan NIP, NPSN, atau NUPTK"
                        className="w-full border border-slate-300 rounded-xl px-3.5 py-3 font-mono text-sm bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#1D63DC]"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1.5">PIN Keamanan *</label>
                      <input
                        type="password"
                        required
                        value={staffPin}
                        onChange={(e) => setStaffPin(e.target.value)}
                        placeholder="••••••"
                        className="w-full border border-slate-300 rounded-xl px-3.5 py-3 font-mono text-sm bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#1D63DC]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3.5 rounded-xl bg-[#1D63DC] hover:bg-blue-700 text-white font-bold text-sm shadow-xs flex items-center justify-center gap-2 transition"
                    >
                      <span>{loading ? 'Memverifikasi Akun...' : 'Masuk Ruang Pendidik'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                )}
              </div>

              {/* Panel Informasi Fitur Khas Ruang GTK */}
              <div className="lg:col-span-7 space-y-4">
                <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-2xs space-y-4">
                  <h3 className="font-extrabold text-sm text-slate-900">
                    Alur Layanan Terpadu PANDU TKA
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                    <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100 space-y-1.5">
                      <div className="w-8 h-8 rounded-xl bg-[#1D63DC] text-white flex items-center justify-center">
                        <KeyRound className="w-4 h-4" />
                      </div>
                      <h4 className="font-extrabold text-slate-900">1. Tes Diagnosis Bertoken</h4>
                      <p className="text-slate-600 leading-relaxed">
                        Pemetaan terstandar 5 tingkat kesiapan (Intervensi hingga Mahir) dengan token sesi 1 kali pakai dari Guru.
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-100 space-y-1.5">
                      <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <h4 className="font-extrabold text-slate-900">2. Latihan Drill Adaptif</h4>
                      <p className="text-slate-600 leading-relaxed">
                        Latihan mandiri dengan bantuan petunjuk bertahap dan pengumpulan bintang sesuai level kesiapan murid.
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-100 space-y-1.5">
                      <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center">
                        <Layers className="w-4 h-4" />
                      </div>
                      <h4 className="font-extrabold text-slate-900">3. 3 Kelompok Belajar Kelas</h4>
                      <p className="text-slate-600 leading-relaxed">
                        Pengelompokan otomatis ke Kelompok Fokus, Terbimbing, dan Mandiri untuk pembelajaran terdiferensiasi.
                      </p>
                    </div>

                    <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 space-y-1.5">
                      <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                        <BarChart3 className="w-4 h-4" />
                      </div>
                      <h4 className="font-extrabold text-slate-900">4. Monitoring &amp; Laporan</h4>
                      <p className="text-slate-600 leading-relaxed">
                        Grafik sebaran sekolah binaan untuk Pengawas/KS serta rapor diagnostik individu per butir kompetensi.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* HALAMAN MURID: PROFIL, REKAM PENCAPAIAN, MENU TES & MENU DRILL    */}
        {/* ================================================================= */}
        {studentData && (
          <div className="space-y-5">
            {/* 1. KARTU PROFIL MURID */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#1D63DC] flex items-center justify-center shrink-0">
                  <UserCheck className="w-6 h-6" />
                </div>
                <div>
                  <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider bg-blue-50 text-[#1D63DC] px-2.5 py-0.5 rounded-full mb-1">
                    Profil Peserta Didik TKA
                  </span>
                  <h2 className="font-extrabold text-lg text-slate-900">
                    {studentData.student.nama_siswa}
                  </h2>
                  <p className="text-xs text-slate-600">
                    NISN: <span className="font-mono font-bold">{studentData.student.nisn}</span> • Kelas{' '}
                    <strong>{studentData.student.kelas}</strong>
                    {studentData.school?.nama_sekolah
                      ? ` • ${studentData.school.nama_sekolah} (NPSN: ${studentData.school.npsn})`
                      : ''}
                  </p>
                  {studentData.student.nama_orang_tua && (
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Orang Tua / Wali: {studentData.student.nama_orang_tua}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setPassFeedback(null);
                  setShowPassModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700"
              >
                <KeyRound className="w-3.5 h-3.5 text-slate-500" />
                <span>Ubah Password</span>
              </button>
            </div>

            {/* 2. REKAM PENCAPAIAN MURID */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#1D63DC]" />
                  <span>Rekam Pencapaian Belajar</span>
                </h3>
                <span className="text-[11px] text-slate-500">
                  Pembaruan otomatis setelah Tes Resmi &amp; Drill
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-xs">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-600 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-[#1D63DC]" /> Bahasa Indonesia
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-extrabold text-[11px] ${
                        (LEVEL_INFO[studentData.student.active_level_bindo] || LEVEL_INFO.level_0).badge
                      }`}
                    >
                      {(LEVEL_INFO[studentData.student.active_level_bindo] || LEVEL_INFO.level_0).label}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {(LEVEL_INFO[studentData.student.active_level_bindo] || LEVEL_INFO.level_0).desc}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-600 flex items-center gap-1.5">
                      <Calculator className="w-3.5 h-3.5 text-[#1D63DC]" /> Matematika
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-extrabold text-[11px] ${
                        (LEVEL_INFO[studentData.student.active_level_mtk] || LEVEL_INFO.level_0).badge
                      }`}
                    >
                      {(LEVEL_INFO[studentData.student.active_level_mtk] || LEVEL_INFO.level_0).label}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {(LEVEL_INFO[studentData.student.active_level_mtk] || LEVEL_INFO.level_0).desc}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-900 flex items-center gap-1.5">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" /> Bintang Latihan Drill
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-200/80 text-amber-950 font-extrabold text-xs">
                      ★ {studentData.drill_summary?.total_stars || 0}
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-800">
                    Menjawab tepat <strong>{studentData.drill_summary?.correct_attempts || 0}</strong> dari{' '}
                    <strong>{studentData.drill_summary?.total_attempts || 0}</strong> soal latihan mandiri.
                  </p>
                </div>
              </div>

              {studentData.sessions.length > 0 && (
                <div className="pt-1 space-y-2">
                  <p className="text-[11px] font-bold text-slate-600 flex items-center gap-1.5">
                    <History className="w-3.5 h-3.5 text-slate-400" />
                    <span>Riwayat Tes Diagnosis Resmi Terakhir:</span>
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                    {studentData.sessions.slice(0, 6).map((ses) => {
                      const info = LEVEL_INFO[ses.determined_level] || LEVEL_INFO.level_0;
                      return (
                        <div
                          key={ses.id}
                          className="p-3 rounded-xl border border-slate-200 bg-white flex items-center justify-between"
                        >
                          <div>
                            <p className="font-bold text-slate-800">{ses.mapel}</p>
                            <p className="text-[10px] text-slate-500">
                              {new Date(ses.created_at).toLocaleDateString('id-ID')} • Ketepatan{' '}
                              {ses.score_percentage}%
                            </p>
                          </div>
                          <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${info.badge}`}>
                            {info.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* 3. MENU UTAMA MURID: MENU TES vs MENU DRILL */}
            {!activeOfficialExam && (
              <div className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-2xs grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setStudentMenu('tes');
                    setErrorMsg(null);
                  }}
                  className={`py-3.5 px-4 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition ${
                    studentMenu === 'tes'
                      ? 'bg-[#1D63DC] text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <KeyRound className="w-4 h-4" />
                  <span>Menu Tes (Resmi Bertoken)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStudentMenu('drill');
                    setErrorMsg(null);
                  }}
                  className={`py-3.5 px-4 rounded-xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition ${
                    studentMenu === 'drill'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Menu Drill (Latihan Mandiri)</span>
                </button>
              </div>
            )}

            {/* KONTEN MENU TES */}
            {studentMenu === 'tes' && (
              <>
                {!activeOfficialExam ? (
                  <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs max-w-xl mx-auto space-y-5">
                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase bg-amber-50 text-amber-800 px-2.5 py-0.5 rounded-full">
                        <Lock className="w-3 h-3" /> Sesi Resmi Terjadwal • 1 Kali Pakai
                      </span>
                      <h3 className="font-extrabold text-base text-slate-900">
                        Tes Diagnosis Kemampuan Akademik
                      </h3>
                      <p className="text-xs text-slate-500">
                        Pilih mata uji dan masukkan kode Token Ujian Resmi yang diberikan oleh Guru kelas Anda.
                      </p>
                    </div>

                    {errorMsg && (
                      <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                        <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                        <span>{errorMsg}</span>
                      </div>
                    )}

                    <form onSubmit={handleStartOfficialExam} className="space-y-4 text-xs">
                      <div>
                        <label className="block font-bold text-slate-700 mb-2">
                          1. Pilih Mata Uji TKA *
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            onClick={() => setSelectedMapel('Bahasa Indonesia')}
                            className={`p-3.5 rounded-xl border text-left transition flex items-center gap-2.5 ${
                              selectedMapel === 'Bahasa Indonesia'
                                ? 'border-[#1D63DC] bg-blue-50/70 text-[#1D63DC] font-extrabold'
                                : 'border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold'
                            }`}
                          >
                            <BookOpen className="w-4 h-4 shrink-0" />
                            <span>Bahasa Indonesia</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setSelectedMapel('Matematika')}
                            className={`p-3.5 rounded-xl border text-left transition flex items-center gap-2.5 ${
                              selectedMapel === 'Matematika'
                                ? 'border-[#1D63DC] bg-blue-50/70 text-[#1D63DC] font-extrabold'
                                : 'border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold'
                            }`}
                          >
                            <Calculator className="w-4 h-4 shrink-0" />
                            <span>Matematika</span>
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-700 mb-1.5">
                          2. Masukkan Kode Token Resmi dari Guru *
                        </label>
                        <input
                          type="text"
                          required
                          value={tokenInput}
                          onChange={(e) => setTokenInput(e.target.value.toUpperCase())}
                          placeholder="Contoh: TKA-07892"
                          className="w-full border border-slate-300 rounded-xl px-4 py-3 font-mono font-extrabold text-base tracking-widest uppercase focus:outline-none focus:border-[#1D63DC]"
                        />
                        <p className="text-[11px] text-slate-500 mt-1">
                          Token hanya berlaku selama masa aktif sesi dan 1 kali pakai per mata uji.
                        </p>
                      </div>

                      <button
                        type="submit"
                        disabled={verifyingToken}
                        className="w-full py-3 rounded-xl bg-[#1D63DC] hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-2xs transition"
                      >
                        <span>{verifyingToken ? 'Memverifikasi Token...' : 'Mulai Tes Sekarang'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </form>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="bg-emerald-50 border border-emerald-200 px-4 py-2.5 rounded-xl flex items-center justify-between text-xs text-emerald-900">
                      <span className="inline-flex items-center gap-1.5 font-bold">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Sesi Tes Resmi Aktif • Token: <span className="font-mono">{activeOfficialExam.tokenCode}</span>
                      </span>
                      <span className="font-bold">{activeOfficialExam.mapel}</span>
                    </div>

                    <StudentExamPortal
                      student={studentData.student}
                      mapel={activeOfficialExam.mapel}
                      tokenCode={activeOfficialExam.tokenCode}
                      onComplete={refreshStudentDashboard}
                      onCancel={() => setActiveOfficialExam(null)}
                    />
                  </div>
                )}
              </>
            )}

            {/* KONTEN MENU DRILL */}
            {studentMenu === 'drill' && (
              <div className="space-y-3">
                <MicroDrillPortal student={studentData.student} />
              </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* PORTAL ORANG TUA / WALI                                           */}
        {/* ================================================================= */}
        {parentSession && (
          <ParentDashboard
            parentSession={parentSession}
            accessCredentials={{
              nisn: parentSession.nisn || '',
              accessCode: parentSession.parent_access_code || parentCodeInput.trim().toUpperCase(),
            }}
            onRefreshSession={(updatedData) => setParentSession(updatedData)}
          />
        )}

        {/* ================================================================= */}
        {/* DASBOR PENDIDIK BERJENJANG                                        */}
        {/* ================================================================= */}
        {staffSession && <StaffHierarchyDashboard staffSession={staffSession} />}
      </main>

      {/* =================================================================== */}
      {/* FOOTER RESMI ALA RUANG GTK                                          */}
      {/* =================================================================== */}
      <footer className="bg-white border-t border-slate-200 mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <p className="font-semibold text-slate-700">
            PANDU TKA • Pemetaan Analisis &amp; Pendampingan Terpadu Tes Kemampuan Akademik
          </p>
          <p>Kabupaten Pacitan • Jawa Timur</p>
        </div>
      </footer>

      {/* MODAL POP-UP UBAH PASSWORD MURID */}
      {showPassModal && studentData && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-slate-900">Ubah Password Murid</h3>
              <button
                type="button"
                onClick={() => setShowPassModal(false)}
                className="text-slate-400 hover:text-slate-700 text-xs font-bold"
              >
                Tutup
              </button>
            </div>
            <form onSubmit={handleChangeStudentPassword} className="p-5 space-y-3 text-xs">
              {passFeedback && (
                <div
                  className={`p-3 rounded-xl font-medium ${
                    passFeedback.type === 'ok'
                      ? 'bg-emerald-50 text-emerald-800'
                      : 'bg-rose-50 text-rose-800'
                  }`}
                >
                  {passFeedback.text}
                </div>
              )}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Password Lama (Default NISN) *</label>
                <input
                  type="password"
                  required
                  value={oldPass}
                  onChange={(e) => setOldPass(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Password Baru (Min. 4 karakter) *</label>
                <input
                  type="password"
                  required
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 font-mono"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowPassModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#1D63DC] text-white font-bold"
                >
                  Simpan Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
