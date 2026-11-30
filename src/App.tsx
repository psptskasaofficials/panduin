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
  Lock
} from 'lucide-react';
import { supabase } from './lib/supabase';
import { PanduLogo } from './components/PanduLogo';
import { StaffHierarchyDashboard } from './components/StaffHierarchyDashboard';
import { StudentExamPortal } from './components/StudentExamPortal';
import { MicroDrillPortal } from './components/MicroDrillPortal';
import { ParentDashboard } from './components/ParentDashboard';

type ActiveRoleTab = 'student' | 'parent' | 'staff';
type StudentModeTab = 'official_exam' | 'micro_drill';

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
  // Navigasi Login Awal
  const [loginTab, setLoginTab] = useState<ActiveRoleTab>('student');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form Login Siswa
  const [nisnInput, setNisnInput] = useState('');

  // Form Login Orang Tua / Wali
  const [parentCodeInput, setParentCodeInput] = useState('');

  // Form Login Staf (Admin, Pengawas, KS, Guru)
  const [staffLoginId, setStaffLoginId] = useState('');
  const [staffPin, setStaffPin] = useState('');

  // Sesi Terautentikasi
  const [studentSession, setStudentSession] = useState<any | null>(null);
  const [parentSession, setParentSession] = useState<any | null>(null);
  const [staffSession, setStaffSession] = useState<any | null>(null);

  // State Portal Siswa (Tes Resmi Bertoken vs Latihan Drill Mandiri)
  const [studentMode, setStudentMode] = useState<StudentModeTab>('official_exam');
  const [selectedMapel, setSelectedMapel] = useState<'Bahasa Indonesia' | 'Matematika'>('Bahasa Indonesia');
  const [tokenInput, setTokenInput] = useState('');
  const [verifyingToken, setVerifyingToken] = useState(false);
  const [activeOfficialExam, setActiveOfficialExam] = useState<{
    mapel: 'Bahasa Indonesia' | 'Matematika';
    tokenCode: string;
    tokenId?: string;
    cycleId?: string;
  } | null>(null);

  // =========================================================================
  // HANDLER LOGIN SISWA (NISN)
  // =========================================================================
  const handleStudentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const cleanNisn = nisnInput.trim();
      const { data, error } = await supabase
        .from('students')
        .select('*, schools(nama_sekolah, npsn, jenjang)')
        .eq('nisn', cleanNisn)
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        setErrorMsg('NISN tidak ditemukan. Pastikan Anda sudah terdaftar oleh Guru kelas.');
        return;
      }

      setStudentSession(data);
      setStudentMode('official_exam');
      setActiveOfficialExam(null);
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal masuk ke portal siswa.');
    } finally {
      setLoading(false);
    }
  };

  // =========================================================================
  // HANDLER VERIFIKASI TOKEN RESMI SEBELUM MEMBUKA UJIAN
  // =========================================================================
  const handleStartOfficialExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentSession?.nisn) return;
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
        p_nisn: studentSession.nisn,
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
        tokenId: data.token_id,
        cycleId: data.cycle_id,
      });
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memverifikasi token ujian.');
    } finally {
      setVerifyingToken(false);
    }
  };

  // Segarkan profil level siswa setelah menyelesaikan ujian resmi
  const refreshStudentProfile = async () => {
    if (!studentSession?.nisn) return;
    const { data } = await supabase
      .from('students')
      .select('*, schools(nama_sekolah, npsn, jenjang)')
      .eq('nisn', studentSession.nisn)
      .maybeSingle();
    if (data) setStudentSession(data);
    setActiveOfficialExam(null);
    setTokenInput('');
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
    setStudentSession(null);
    setParentSession(null);
    setStaffSession(null);
    setActiveOfficialExam(null);
    setErrorMsg(null);
    setTokenInput('');
  };

  const isAuthenticated = Boolean(studentSession || parentSession || staffSession);

  return (
    <div className="min-h-screen bg-[#F4F6FA] text-slate-900 flex flex-col">
      {/* HEADER UTAMA ALA RUANG GTK */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <PanduLogo />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-base sm:text-lg tracking-tight text-slate-900">
                  PANDU TKA
                </h1>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-blue-50 text-[#1D63DC]">
                  Kab. Pacitan
                </span>
              </div>
              <p className="text-[11px] text-slate-500 hidden sm:block">
                Pemetaan Analisis &amp; Pendampingan Terpadu Tes Kemampuan Akademik
              </p>
            </div>
          </div>

          {isAuthenticated && (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-xs font-bold text-slate-700 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          )}
        </div>
      </header>

      {/* KONTEN UTAMA */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
        {/* ================================================================= */}
        {/* HALAMAN LOGIN BERJENJANG (BELUM MASUK)                            */}
        {/* ================================================================= */}
        {!isAuthenticated && (
          <div className="max-w-md mx-auto mt-4 space-y-5">
            <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs space-y-5">
              <div className="text-center space-y-1">
                <h2 className="font-extrabold text-lg text-slate-900">
                  Masuk ke Layanan PANDU TKA
                </h2>
                <p className="text-xs text-slate-500">
                  Pilih peran Anda untuk melanjutkan pemetaan atau pendampingan belajar
                </p>
              </div>

              {/* Tab Pemilih Peran */}
              <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1.5 rounded-2xl text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setLoginTab('student');
                    setErrorMsg(null);
                  }}
                  className={`py-2.5 px-2 rounded-xl flex items-center justify-center gap-1.5 transition ${
                    loginTab === 'student'
                      ? 'bg-white text-[#1D63DC] shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>Murid</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setLoginTab('parent');
                    setErrorMsg(null);
                  }}
                  className={`py-2.5 px-2 rounded-xl flex items-center justify-center gap-1.5 transition ${
                    loginTab === 'parent'
                      ? 'bg-white text-[#1D63DC] shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Orang Tua</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setLoginTab('staff');
                    setErrorMsg(null);
                  }}
                  className={`py-2.5 px-2 rounded-xl flex items-center justify-center gap-1.5 transition ${
                    loginTab === 'staff'
                      ? 'bg-white text-[#1D63DC] shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Pendidik</span>
                </button>
              </div>

              {errorMsg && (
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Form Siswa */}
              {loginTab === 'student' && (
                <form onSubmit={handleStudentLogin} className="space-y-4 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1.5">
                      Nomor Induk Siswa Nasional (NISN)
                    </label>
                    <input
                      type="text"
                      required
                      value={nisnInput}
                      onChange={(e) => setNisnInput(e.target.value)}
                      placeholder="Contoh: 0141234561"
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-3 font-mono text-sm focus:outline-none focus:border-[#1D63DC]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 rounded-xl bg-[#1D63DC] hover:bg-blue-700 text-white font-bold text-sm shadow-2xs transition"
                  >
                    {loading ? 'Memeriksa NISN...' : 'Masuk Portal Murid'}
                  </button>
                </form>
              )}

              {/* Form Orang Tua */}
              {loginTab === 'parent' && (
                <form onSubmit={handleParentLogin} className="space-y-4 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1.5">
                      Kode Akses Orang Tua / Wali
                    </label>
                    <input
                      type="text"
                      required
                      value={parentCodeInput}
                      onChange={(e) => setParentCodeInput(e.target.value)}
                      placeholder="Contoh: WALI4561"
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-3 font-mono uppercase text-sm focus:outline-none focus:border-[#1D63DC]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 rounded-xl bg-[#1D63DC] hover:bg-blue-700 text-white font-bold text-sm shadow-2xs transition"
                  >
                    {loading ? 'Memeriksa Kode Wali...' : 'Masuk Portal Orang Tua'}
                  </button>
                </form>
              )}

              {/* Form Pendidik / Staf */}
              {loginTab === 'staff' && (
                <form onSubmit={handleStaffLogin} className="space-y-4 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1.5">
                      ID Login (NIP / NPSN / NUPTK)
                    </label>
                    <input
                      type="text"
                      required
                      value={staffLoginId}
                      onChange={(e) => setStaffLoginId(e.target.value)}
                      placeholder="Masukkan NIP, NPSN, atau NUPTK"
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-3 font-mono text-sm focus:outline-none focus:border-[#1D63DC]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1.5">PIN Keamanan</label>
                    <input
                      type="password"
                      required
                      value={staffPin}
                      onChange={(e) => setStaffPin(e.target.value)}
                      placeholder="••••••"
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-3 font-mono text-sm focus:outline-none focus:border-[#1D63DC]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 rounded-xl bg-[#1D63DC] hover:bg-blue-700 text-white font-bold text-sm shadow-2xs transition"
                  >
                    {loading ? 'Memverifikasi Akun...' : 'Masuk Dasbor Pendidik'}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* PORTAL MURID: TES RESMI BERTOKEN & LATIHAN DRILL MANDIRI          */}
        {/* ================================================================= */}
        {studentSession && (
          <div className="space-y-5">
            {/* Kartu Profil Murid */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="inline-block text-[11px] font-bold uppercase bg-blue-50 text-[#1D63DC] px-2.5 py-0.5 rounded-full mb-1">
                  Peserta TKA Terdaftar
                </span>
                <h2 className="font-extrabold text-lg text-slate-900">{studentSession.nama_siswa}</h2>
                <p className="text-xs text-slate-500">
                  NISN: <span className="font-mono font-bold text-slate-700">{studentSession.nisn}</span> • Kelas{' '}
                  <strong>{studentSession.kelas}</strong>
                  {studentSession.schools?.nama_sekolah
                    ? ` • ${studentSession.schools.nama_sekolah}`
                    : ''}
                </p>
              </div>

              <div className="flex flex-wrap gap-2 text-xs">
                <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 block">Bahasa Indonesia</span>
                  <span
                    className={`inline-block mt-0.5 px-2 py-0.5 rounded-full font-bold text-[11px] ${
                      (LEVEL_INFO[studentSession.active_level_bindo] || LEVEL_INFO.level_0).badge
                    }`}
                  >
                    {(LEVEL_INFO[studentSession.active_level_bindo] || LEVEL_INFO.level_0).label}
                  </span>
                </div>
                <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 block">Matematika</span>
                  <span
                    className={`inline-block mt-0.5 px-2 py-0.5 rounded-full font-bold text-[11px] ${
                      (LEVEL_INFO[studentSession.active_level_mtk] || LEVEL_INFO.level_0).badge
                    }`}
                  >
                    {(LEVEL_INFO[studentSession.active_level_mtk] || LEVEL_INFO.level_0).label}
                  </span>
                </div>
              </div>
            </div>

            {/* Navigasi Pemisah Jalur Ujian Resmi vs Latihan Drill Mandiri */}
            {!activeOfficialExam && (
              <div className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-2xs grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setStudentMode('official_exam');
                    setErrorMsg(null);
                  }}
                  className={`py-3 px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition ${
                    studentMode === 'official_exam'
                      ? 'bg-[#1D63DC] text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <KeyRound className="w-4 h-4" />
                  <span>Tes Diagnosis Resmi (Pakai Token)</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStudentMode('micro_drill');
                    setErrorMsg(null);
                  }}
                  className={`py-3 px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition ${
                    studentMode === 'micro_drill'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Latihan Drill Mandiri (Tanpa Token)</span>
                </button>
              </div>
            )}

            {/* JALUR 1: TES DIAGNOSIS RESMI MENGGUNAKAN TOKEN GURU */}
            {studentMode === 'official_exam' && (
              <>
                {!activeOfficialExam ? (
                  <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs max-w-xl mx-auto space-y-5">
                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase bg-amber-50 text-amber-800 px-2.5 py-0.5 rounded-full">
                        <Lock className="w-3 h-3" /> Sesi Resmi Terjadwal • 1 Kali Pakai
                      </span>
                      <h3 className="font-extrabold text-base text-slate-900">
                        Mulai Tes Diagnosis Resmi
                      </h3>
                      <p className="text-xs text-slate-500">
                        Pilih mata uji dan masukkan kode Token Ujian yang dibagikan oleh Guru kelas Anda.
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
                          placeholder="Contoh: TKA-9A2B1"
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
                        <span>{verifyingToken ? 'Memverifikasi Token...' : 'Verifikasi & Mulai Tes Resmi'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </form>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="bg-emerald-50 border border-emerald-200 px-4 py-2.5 rounded-xl flex items-center justify-between text-xs text-emerald-900">
                      <span className="inline-flex items-center gap-1.5 font-bold">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Sesi Resmi Terverifikasi • Token: <span className="font-mono">{activeOfficialExam.tokenCode}</span>
                      </span>
                      <span className="font-bold">{activeOfficialExam.mapel}</span>
                    </div>

                    <StudentExamPortal
                      student={studentSession}
                      mapel={activeOfficialExam.mapel}
                      tokenCode={activeOfficialExam.tokenCode}
                      onComplete={refreshStudentProfile}
                      onCancel={() => setActiveOfficialExam(null)}
                    />
                  </div>
                )}
              </>
            )}

            {/* JALUR 2: LATIHAN DRILL MANDIRI TANPA TOKEN */}
            {studentMode === 'micro_drill' && (
              <MicroDrillPortal student={studentSession} />
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* PORTAL ORANG TUA / WALI                                           */}
        {/* ================================================================= */}
        {parentSession && (
          <ParentDashboard student={parentSession} />
        )}

        {/* ================================================================= */}
        {/* DASBOR PENDIDIK BERJENJANG (ADMIN, PENGAWAS, KS, GURU)            */}
        {/* ================================================================= */}
        {staffSession && (
          <StaffHierarchyDashboard staffSession={staffSession} />
        )}
      </main>
    </div>
  );
}

export default App;
