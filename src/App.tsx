import React, { useState } from 'react';
import {
  Home,
  Compass,
  Award,
  User,
  Search,
  Bell,
  Clock,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  ClipboardCheck,
  Users,
  BarChart3,
  BookOpen,
  LogIn,
  LogOut,
  Calendar,
  FileText
} from 'lucide-react';
import { supabase } from './lib/supabase';
import { PanduLogo } from './components/PanduLogo';
import { StudentExamPortal } from './components/StudentExamPortal';
import { StaffHierarchyDashboard } from './components/StaffHierarchyDashboard';
import { ParentDashboard } from './components/ParentDashboard';

type ActiveTab = 'beranda' | 'misi' | 'progres' | 'notifikasi' | 'profil';
type UserMode = 'guest' | 'student' | 'parent' | 'staff';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('beranda');
  const [userMode, setUserMode] = useState<UserMode>(() => {
    if (localStorage.getItem('pandu_staff_session')) return 'staff';
    if (localStorage.getItem('pandu_parent_session')) return 'parent';
    if (localStorage.getItem('pandu_exam_payload')) return 'student';
    return 'guest';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [roleSubmenuOpen, setRoleSubmenuOpen] = useState(true);

  // State Login
  const [loginType, setLoginType] = useState<'student' | 'parent' | 'staff'>('staff');
  const [loginId, setLoginId] = useState('');
  const [secretCode, setSecretCode] = useState('');
  const [mapel, setMapel] = useState<'Bahasa Indonesia' | 'Matematika'>('Bahasa Indonesia');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [parentCreds, setParentCreds] = useState<{ nisn: string; accessCode: string }>(() => {
    const saved = localStorage.getItem('pandu_parent_creds');
    return saved ? JSON.parse(saved) : { nisn: '', accessCode: '' };
  });

  const [sessionData, setSessionData] = useState<any>(() => {
    const staffSaved = localStorage.getItem('pandu_staff_session');
    if (staffSaved) return JSON.parse(staffSaved);
    const parentSaved = localStorage.getItem('pandu_parent_session');
    if (parentSaved) return JSON.parse(parentSaved);
    const examSaved = localStorage.getItem('pandu_exam_payload');
    if (examSaved) return JSON.parse(examSaved);
    return null;
  });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    try {
      if (loginType === 'student') {
        const { data, error } = await supabase.rpc('student_start_exam', {
          p_nisn: loginId,
          p_token: secretCode || 'PANDU26',
          p_mapel: mapel,
        });
        if (error) throw error;
        if (!data.success) {
          setErrorMsg(data.message);
        } else {
          localStorage.setItem('pandu_active_mapel', mapel);
          localStorage.setItem('pandu_exam_payload', JSON.stringify(data));
          setSessionData(data);
          setUserMode('student');
          setActiveTab('misi');
        }
      } else if (loginType === 'parent') {
        const { data, error } = await supabase.rpc('parent_get_dashboard', {
          p_nisn: loginId,
          p_access_code: secretCode,
        });
        if (error) throw error;
        if (!data.success) {
          setErrorMsg(data.message);
        } else {
          const creds = { nisn: loginId.trim(), accessCode: secretCode.trim() };
          localStorage.setItem('pandu_parent_creds', JSON.stringify(creds));
          localStorage.setItem('pandu_parent_session', JSON.stringify(data));
          setParentCreds(creds);
          setSessionData(data);
          setUserMode('parent');
          setActiveTab('progres');
        }
      } else {
        const { data, error } = await supabase.rpc('staff_login', {
          p_login_id: loginId,
          p_pin: secretCode,
        });
        if (error) throw error;
        if (!data.success) {
          setErrorMsg(data.message);
        } else {
          localStorage.setItem('pandu_staff_session', JSON.stringify(data));
          setSessionData(data);
          setUserMode('staff');
          setActiveTab('misi');
        }
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal terhubung ke server Supabase.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('pandu_exam_payload');
    localStorage.removeItem('pandu_active_mapel');
    localStorage.removeItem('pandu_staff_session');
    localStorage.removeItem('pandu_parent_session');
    localStorage.removeItem('pandu_parent_creds');
    setSessionData(null);
    setUserMode('guest');
    setProfileMenuOpen(false);
    setActiveTab('beranda');
  };

  const displayName =
    userMode === 'staff'
      ? sessionData?.staff?.nama_lengkap
      : userMode === 'student' || userMode === 'parent'
      ? sessionData?.student?.nama_siswa
      : 'Tamu';

  const displaySub =
    userMode === 'staff'
      ? `${sessionData?.staff?.jabatan || sessionData?.staff?.role} (${sessionData?.staff?.login_id})`
      : userMode === 'student'
      ? `Murid • NISN ${sessionData?.student?.nisn}`
      : userMode === 'parent'
      ? `Wali Murid • ${sessionData?.student?.nama_siswa}`
      : 'Silakan masuk ke akun Anda';

  const avatarInitial = displayName ? displayName.charAt(0).toUpperCase() : 'P';

  const roleLabelMap: Record<string, string> = {
    super_admin: 'Koordinator Dinas',
    supervisor: 'Pengawas Sekolah',
    headmaster: 'Kepala Sekolah',
    teacher: 'Guru Kelas / Mapel',
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex flex-col text-slate-800">
      {/* TOP NAVBAR ALA RUANG GTK */}
      <header
        className={`sticky top-0 z-40 border-b transition-colors ${
          userMode === 'staff'
            ? 'bg-white border-slate-200 text-slate-800'
            : 'bg-[#1D63DC] border-blue-700 text-white'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 lg:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab('beranda')}
              className="flex items-center gap-2.5 text-left focus:outline-none"
            >
              <div className="bg-white p-1.5 rounded-xl shadow-xs border border-slate-100">
                <PanduLogo className="w-7 h-7" />
              </div>
              <div>
                <span
                  className={`font-extrabold text-base lg:text-lg tracking-tight block leading-none ${
                    userMode === 'staff' ? 'text-[#0F3D8A]' : 'text-white'
                  }`}
                >
                  PANDU TKA Pacitan
                </span>
                <span
                  className={`text-[11px] block mt-0.5 ${
                    userMode === 'staff' ? 'text-slate-500' : 'text-blue-100'
                  }`}
                >
                  Pemetaan & Pendampingan Terpadu
                </span>
              </div>
            </button>

            <div
              className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ml-2 ${
                userMode === 'staff'
                  ? 'bg-purple-100 text-purple-800'
                  : 'bg-white/15 text-white border border-white/25'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Siklus 1 • 2026</span>
            </div>
          </div>

          <div className="flex items-center gap-4 lg:gap-6">
            <button
              onClick={() => setActiveTab('beranda')}
              className={`hidden sm:inline text-sm font-semibold transition ${
                userMode === 'staff'
                  ? 'text-slate-700 hover:text-blue-600'
                  : 'text-white/90 hover:text-white'
              }`}
            >
              Beranda
            </button>
            <button
              onClick={() => setActiveTab('notifikasi')}
              className={`hidden sm:inline text-sm font-semibold transition ${
                userMode === 'staff'
                  ? 'text-slate-700 hover:text-blue-600'
                  : 'text-white/90 hover:text-white'
              }`}
            >
              Pemberitahuan
            </button>

            <div className="relative">
              <button
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                className="flex items-center gap-2 focus:outline-none"
              >
                <div className="w-9 h-9 rounded-full bg-purple-700 text-white font-bold text-sm flex items-center justify-center shadow-xs border-2 border-white/80">
                  {avatarInitial}
                </div>
                <span
                  className={`hidden lg:inline text-sm font-semibold ${
                    userMode === 'staff' ? 'text-slate-700' : 'text-white'
                  }`}
                >
                  {userMode === 'guest' ? 'Masuk Akun' : displayName}
                </span>
                <ChevronDown className="w-4 h-4 opacity-80" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 py-4 px-4 text-slate-800 z-50">
                  <div className="flex flex-col items-center text-center pb-3 border-b border-slate-100">
                    <div className="w-14 h-14 rounded-full bg-purple-700 text-white font-bold text-xl flex items-center justify-center mb-2">
                      {avatarInitial}
                    </div>
                    <p className="font-bold text-sm text-slate-900">{displayName}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{displaySub}</p>
                  </div>

                  <div className="py-2 space-y-1 text-sm">
                    <button
                      onClick={() => {
                        setActiveTab('profil');
                        setProfileMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-50 font-medium text-slate-700"
                    >
                      {userMode === 'guest' ? 'Masuk ke Aplikasi' : 'Lihat profil saya'}
                    </button>
                    <button
                      onClick={() => {
                        setActiveTab('beranda');
                        setProfileMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-50 font-medium text-slate-700"
                    >
                      Panduan & Pusat Bantuan
                    </button>
                  </div>

                  {userMode !== 'guest' && (
                    <div className="pt-2 border-t border-slate-100">
                      <button
                        onClick={handleLogout}
                        className="w-full text-left px-3 py-2 rounded-xl hover:bg-rose-50 font-semibold text-rose-600 text-sm flex items-center gap-2"
                      >
                        <LogOut className="w-4 h-4" /> Keluar
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {userMode !== 'staff' && activeTab === 'beranda' && (
          <div className="bg-[#1D63DC] px-4 lg:px-6 pb-6 pt-1">
            <div className="max-w-5xl mx-auto">
              <div className="flex items-center bg-white rounded-xl overflow-hidden shadow-sm">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari layanan pemetaan, modul belajar, atau panduan TKA..."
                  className="w-full px-4 py-3 text-sm text-slate-800 placeholder-slate-400 focus:outline-none"
                />
                <button
                  type="button"
                  className="px-4 py-3 text-blue-600 hover:bg-blue-50 border-l border-slate-100"
                >
                  <Search className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* BODY UTAMA */}
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        {/* SIDEBAR DESKTOP */}
        <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-slate-200 py-5 px-3 space-y-1">
          <button
            onClick={() => setActiveTab('beranda')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
              activeTab === 'beranda'
                ? 'bg-slate-100 text-slate-900'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Home className="w-5 h-5 text-slate-700" />
            <span>Beranda</span>
          </button>

          <div className="pt-1">
            <button
              onClick={() => setRoleSubmenuOpen(!roleSubmenuOpen)}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <span className="flex items-center gap-3">
                <Users className="w-5 h-5 text-slate-700" />
                <span>
                  {userMode === 'staff'
                    ? roleLabelMap[sessionData?.staff?.role] || 'Pendidik'
                    : userMode === 'parent'
                    ? 'Wali Murid'
                    : 'Ruang Belajar'}
                </span>
              </span>
              {roleSubmenuOpen ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {roleSubmenuOpen && (
              <div className="pl-11 pr-2 py-1 space-y-1">
                <button
                  onClick={() => setActiveTab('misi')}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition ${
                    activeTab === 'misi'
                      ? 'bg-blue-50 text-blue-700 font-semibold'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {userMode === 'staff' ? 'Kelola Data & Akun' : 'Tes & Misi Drill'}
                </button>
                <button
                  onClick={() => setActiveTab('progres')}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition ${
                    activeTab === 'progres'
                      ? 'bg-blue-50 text-blue-700 font-semibold'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {userMode === 'parent' ? 'Pendampingan Rumah' : 'Peta Capaian Level'}
                </button>
              </div>
            )}
          </div>

          <button
            onClick={() => setActiveTab('notifikasi')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
              activeTab === 'notifikasi'
                ? 'bg-slate-100 text-slate-900'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <span className="flex items-center gap-3">
              <Bell className="w-5 h-5 text-slate-700" />
              <span>Notifikasi</span>
            </span>
            <span className="text-xs font-bold bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full">
              2
            </span>
          </button>

          <button
            onClick={() => setActiveTab('progres')}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            <Clock className="w-5 h-5 text-slate-700" />
            <span>Riwayat Siklus</span>
          </button>

          <button
            onClick={() => setActiveTab('profil')}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            <HelpCircle className="w-5 h-5 text-slate-700" />
            <span>Akun & Bantuan</span>
          </button>
        </aside>

        {/* AREA KONTEN UTAMA */}
        <main className="flex-1 p-4 lg:p-7 pb-24 lg:pb-10 space-y-6">
          {/* TAB BERANDA */}
          {activeTab === 'beranda' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-[#DCEBFE] border border-blue-200 rounded-2xl p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                      Pemetaan Akademik 2026
                    </span>
                    <h2 className="font-extrabold text-lg text-[#0F3D8A] leading-snug">
                      Siklus 1 Pemetaan Kesiapan TKA Pacitan Telah Dimulai!
                    </h2>
                    <p className="text-xs text-blue-900/80">
                      Lakukan asesmen diagnostik untuk memetakan level kesiapan dan rencana pendampingan.
                    </p>
                  </div>
                  <div>
                    <button
                      onClick={() => setActiveTab('profil')}
                      className="bg-[#1D63DC] hover:bg-blue-700 text-white font-semibold text-xs px-4 py-2.5 rounded-xl shadow-xs transition"
                    >
                      Mulai Sekarang
                    </button>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-[#026AA7] to-[#004E89] rounded-2xl p-5 text-white flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-sky-200">
                      Sinergi Sekolah & Keluarga
                    </span>
                    <h2 className="font-extrabold text-lg leading-snug">
                      Pendampingan Terpadu Guru, Murid & Orang Tua
                    </h2>
                    <p className="text-xs text-sky-100">
                      Kelola data sekolah (NPSN), guru (NUPTK), peserta TKA, hingga panduan belajar harian di rumah.
                    </p>
                  </div>
                  <div>
                    <button
                      onClick={() => {
                        setLoginType('staff');
                        setActiveTab('profil');
                      }}
                      className="bg-[#FACC15] hover:bg-yellow-300 text-slate-900 font-bold text-xs px-4 py-2.5 rounded-xl shadow-xs transition"
                    >
                      Masuk Portal Pendidik
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0 mt-0.5">
                    <Bell className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-bold text-sm text-slate-900">
                      Alur Pendataan Berjenjang PANDU TKA Pacitan
                    </h3>
                    <ul className="text-xs text-slate-600 list-disc pl-4 space-y-0.5">
                      <li>Admin Dinas mengelola akun Pengawas Sekolah (NIP).</li>
                      <li>Pengawas mendaftarkan satuan pendidikan (NPSN) & Kepala Sekolah.</li>
                      <li>Kepala Sekolah mendaftarkan Guru (NUPTK), lalu Guru mendaftarkan Peserta TKA & Orang Tua.</li>
                    </ul>
                  </div>
                </div>
                <button
                  onClick={() => {
                    if (userMode === 'staff') {
                      setActiveTab('misi');
                    } else if (userMode === 'parent') {
                      setActiveTab('progres');
                    } else {
                      setActiveTab('profil');
                    }
                  }}
                  className="shrink-0 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition self-start sm:self-center"
                >
                  {userMode !== 'guest' ? 'Buka Ruang Kerja' : 'Kelola Akun'}
                </button>
              </div>

              <div className="space-y-3">
                <h3 className="font-bold text-slate-900 text-base">Layanan yang Tersedia</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white rounded-2xl p-4 border border-slate-200 divide-y divide-slate-100">
                    <button
                      onClick={() => {
                        if (userMode === 'student') {
                          setActiveTab('misi');
                        } else {
                          setLoginType('student');
                          setActiveTab('profil');
                        }
                      }}
                      className="w-full py-3 flex items-center gap-3.5 text-left hover:bg-slate-50 rounded-xl px-2 transition"
                    >
                      <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                        <ClipboardCheck className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm text-slate-800">Tes Diagnosis TKA (CBT)</p>
                        <p className="text-xs text-slate-500 truncate">
                          Pemetaan level kemampuan akademik terstandar
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </button>

                    <button
                      onClick={() => {
                        if (userMode === 'parent') {
                          setActiveTab('progres');
                        } else {
                          setLoginType('parent');
                          setActiveTab('profil');
                        }
                      }}
                      className="w-full py-3 flex items-center gap-3.5 text-left hover:bg-slate-50 rounded-xl px-2 transition"
                    >
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                        <Users className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm text-slate-800">Portal Pendampingan Orang Tua</p>
                        <p className="text-xs text-slate-500 truncate">
                          Panduan aksi 10 menit di rumah & buku penghubung digital
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </button>
                  </div>

                  <div className="bg-white rounded-2xl p-4 border border-slate-200 divide-y divide-slate-100">
                    <button
                      onClick={() => {
                        if (userMode === 'staff') {
                          setActiveTab('misi');
                        } else {
                          setLoginType('staff');
                          setActiveTab('profil');
                        }
                      }}
                      className="w-full py-3 flex items-center gap-3.5 text-left hover:bg-slate-50 rounded-xl px-2 transition"
                    >
                      <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                        <BookOpen className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm text-slate-800">Dasbor Guru, KS & Pengawas</p>
                        <p className="text-xs text-slate-500 truncate">
                          Pendataan berjenjang, modul mikro & rekapitulasi hasil
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </button>

                    <button
                      onClick={() => {
                        setLoginType('staff');
                        setActiveTab('profil');
                      }}
                      className="w-full py-3 flex items-center gap-3.5 text-left hover:bg-slate-50 rounded-xl px-2 transition"
                    >
                      <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm text-slate-800">Bank Soal Terkurasi & Berita Acara</p>
                        <p className="text-xs text-slate-500 truncate">
                          Kisi-kisi Pusmendik, stimulus visual & cetak PDF resmi
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB MISI / PORTAL CBT & DASBOR KERJA BERJENJANG */}
          {activeTab === 'misi' && (
            <div>
              {userMode === 'student' && sessionData ? (
                <StudentExamPortal
                  examPayload={sessionData}
                  onExitExam={() => {
                    setSessionData(null);
                    setUserMode('guest');
                    setActiveTab('beranda');
                  }}
                />
              ) : userMode === 'staff' && sessionData ? (
                <StaffHierarchyDashboard staffSession={sessionData} />
              ) : (
                <div className="bg-white rounded-2xl p-6 border border-slate-200 text-center space-y-3 max-w-md mx-auto">
                  <Compass className="w-10 h-10 text-blue-600 mx-auto" />
                  <h3 className="font-bold text-slate-800 text-base">
                    Belum Ada Sesi Aktif
                  </h3>
                  <p className="text-xs text-slate-500">
                    Masuk sebagai Murid menggunakan NISN dan Token Sesi untuk memulai tes, atau masuk sebagai Pendidik untuk mengelola data sekolah, guru, dan peserta.
                  </p>
                  <button
                    onClick={() => setActiveTab('profil')}
                    className="px-4 py-2.5 bg-[#1D63DC] hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition"
                  >
                    Masuk Sekarang
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB PROGRES & PORTAL ORANG TUA */}
          {activeTab === 'progres' && (
            <div>
              {userMode === 'parent' && sessionData ? (
                <ParentDashboard
                  parentSession={sessionData}
                  accessCredentials={parentCreds}
                  onRefreshSession={(updated) => {
                    localStorage.setItem('pandu_parent_session', JSON.stringify(updated));
                    setSessionData(updated);
                  }}
                />
              ) : (
                <div className="bg-white rounded-2xl p-6 border border-slate-200 text-center space-y-3 max-w-lg mx-auto">
                  <BarChart3 className="w-10 h-10 text-blue-600 mx-auto" />
                  <h3 className="font-bold text-slate-800 text-base">
                    Peta Progres & Pendampingan Keluarga
                  </h3>
                  <p className="text-xs text-slate-500">
                    {sessionData
                      ? `Akun aktif: ${displayName}. Silakan gunakan menu di samping untuk melihat rekapitulasi kelas.`
                      : 'Orang Tua dapat masuk menggunakan NISN dan Kode Wali untuk melihat perkembangan anak serta panduan belajar di rumah.'}
                  </p>
                  {!sessionData && (
                    <button
                      onClick={() => {
                        setLoginType('parent');
                        setActiveTab('profil');
                      }}
                      className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl transition"
                    >
                      Masuk sebagai Orang Tua
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB NOTIFIKASI */}
          {activeTab === 'notifikasi' && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 text-center space-y-2 max-w-lg mx-auto">
              <Bell className="w-10 h-10 text-blue-600 mx-auto" />
              <h3 className="font-bold text-slate-800 text-base">
                Pemberitahuan & Aktivitas Pendampingan
              </h3>
              <p className="text-xs text-slate-500">
                Belum ada pemberitahuan baru pada siklus pemetaan saat ini.
              </p>
            </div>
          )}

          {/* TAB PROFIL / GERBANG LOGIN TERPADU BERJENJANG */}
          {activeTab === 'profil' && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs max-w-md mx-auto">
              <div className="flex items-center gap-3 mb-5">
                <PanduLogo className="w-9 h-9" />
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    Masuk PANDU TKA Pacitan
                  </h3>
                  <p className="text-xs text-slate-500">
                    Gunakan identitas terdaftar sesuai peran Anda
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl mb-5">
                {[
                  { id: 'staff', label: 'Pendidik / KS' },
                  { id: 'student', label: 'Murid' },
                  { id: 'parent', label: 'Orang Tua' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setLoginType(tab.id as any);
                      setLoginId('');
                      setSecretCode('');
                      setErrorMsg('');
                    }}
                    className={`py-2 text-xs font-bold rounded-lg transition ${
                      loginType === tab.id
                        ? 'bg-white text-[#1D63DC] shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {errorMsg && (
                <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {loginType === 'staff'
                      ? 'NIP (Pengawas) / NPSN (KS) / NUPTK (Guru)'
                      : 'NISN Murid'}
                  </label>
                  <input
                    type="text"
                    required
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    placeholder={
                      loginType === 'staff'
                        ? 'Contoh: 197501012000031001'
                        : 'Masukkan 10 digit NISN'
                    }
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {loginType === 'staff'
                      ? 'PIN / Kata Sandi'
                      : loginType === 'student'
                      ? 'Token Sesi Tes'
                      : 'Kode Akses Orang Tua'}
                  </label>
                  <input
                    type={loginType === 'staff' ? 'password' : 'text'}
                    required
                    value={secretCode}
                    onChange={(e) => setSecretCode(e.target.value)}
                    placeholder={
                      loginType === 'staff'
                        ? '••••••'
                        : loginType === 'student'
                        ? 'PANDU26'
                        : 'Kode dari Guru'
                    }
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                {loginType === 'student' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Mata Uji TKA
                    </label>
                    <select
                      value={mapel}
                      onChange={(e) => setMapel(e.target.value as any)}
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    >
                      <option value="Bahasa Indonesia">Bahasa Indonesia</option>
                      <option value="Matematika">Matematika</option>
                    </select>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#1D63DC] hover:bg-blue-700 disabled:bg-blue-300 text-white font-bold text-sm py-3 rounded-xl shadow-xs flex items-center justify-center gap-2 transition"
                >
                  <LogIn className="w-4 h-4" />
                  {loading ? 'Memproses...' : 'Masuk Sekarang'}
                </button>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* BOTTOM NAVIGATION BAR (Mobile View < 1024px) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 z-40 px-2 py-1.5 shadow-lg">
        <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
          {[
            { id: 'beranda', label: 'Beranda', icon: Home },
            { id: 'misi', label: 'Misi', icon: Compass },
            { id: 'progres', label: 'Progres', icon: Award },
            { id: 'profil', label: 'Akun', icon: User },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as ActiveTab)}
                className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition ${
                  isActive ? 'text-[#1D63DC] font-bold' : 'text-slate-400 hover:text-slate-600'
                }`}
              >
                <Icon className={`w-5 h-5 mb-0.5 ${isActive ? 'stroke-[2.5]' : ''}`} />
                <span className="text-[11px]">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
