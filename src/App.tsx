import React, { useState, useEffect } from 'react';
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
  Search,
  Bell,
  Home,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  User,
  X,
  Megaphone,
  Languages,
  Compass,
  FileCheck2
} from 'lucide-react';
import { supabase } from './lib/supabase';
import { toUserFacingError } from './lib/userFacingErrors';
import { buildCognitiveAnalysis } from './lib/cognitiveAnalysis';
import { getBannerTheme } from './lib/bannerThemes';
import { isValidImageSrc } from './lib/imageUpload';
import { type FocusMapel } from './lib/focusMaterials';
import {
  getStudentRankMeta,
  isEnglishHiddenForStudent,
  isEnglishMapel,
  maskLevelTermsForStudent,
} from './lib/studentRank';
import { PanduLogo } from './components/PanduLogo';
import { StudentRankBadge } from './components/StudentRankBadge';
import { StaffHierarchyDashboard } from './components/StaffHierarchyDashboard';
import { StudentExamPortal } from './components/StudentExamPortal';
import { V11StudentDiagnosticPortal } from './components/V11StudentDiagnosticPortal';
import { MicroDrillPortal } from './components/MicroDrillPortal';
import { FocusMaterialView } from './components/FocusMaterialView';
import { ParentDashboard } from './components/ParentDashboard';
import { CuratorPortal } from './components/CuratorPortal';
import { StudentIndependentPractice } from './components/StudentIndependentPractice';

type ActiveRoleTab = 'student' | 'parent' | 'staff';
type StudentMenuTab = 'tes' | 'latihan' | 'drill' | 'fokus';

const AUTH_STORAGE_KEY = 'pandu_tka_auth_v1';
const STUDENT_MENU_KEY = 'pandu_tka_student_menu_v1';
const V11_DIAGNOSTIC_UI_ENABLED = import.meta.env.VITE_PANDU_TKA_V1_1_DIAGNOSTIC_UI === 'true';

interface StoredAuthPayload {
  role: ActiveRoleTab;
  studentData?: any;
  parentSession?: any;
  parentCreds?: { nisn: string; accessCode: string };
}

function sanitizeStoredAuthPayload(payload: StoredAuthPayload | null): StoredAuthPayload | null {
  if (!payload) return null;

  if (payload.role === 'student' && payload.studentData && typeof payload.studentData === 'object') {
    // Keep the student profile resumable, but never persist a reusable password.
    const studentData = { ...payload.studentData };
    delete studentData.activePassword;
    return { ...payload, studentData };
  }

  if (payload.role === 'parent') {
    // Parent access codes are reusable credentials, not session/profile data.
    const safePayload = { ...payload };
    delete safePayload.parentCreds;
    if (safePayload.parentSession?.student && typeof safePayload.parentSession.student === 'object') {
      const student = { ...safePayload.parentSession.student };
      delete student.parent_access_code;
      safePayload.parentSession = { ...safePayload.parentSession, student };
    }
    return safePayload;
  }

  return payload;
}

function readStoredAuth(): StoredAuthPayload | null {
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.role) return null;
    const safePayload = sanitizeStoredAuthPayload(parsed as StoredAuthPayload);
    // Clean legacy records that may contain a plaintext student password.
    if (JSON.stringify(safePayload) !== JSON.stringify(parsed)) {
      if (safePayload) window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(safePayload));
      else window.localStorage.removeItem(AUTH_STORAGE_KEY);
    }
    return safePayload;
  } catch {
    return null;
  }
}

function writeStoredAuth(payload: StoredAuthPayload | null) {
  try {
    const safePayload = sanitizeStoredAuthPayload(payload);
    if (!safePayload) {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } else {
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(safePayload));
    }
  } catch {
    // ignore storage errors
  }
}

export function App() {
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [slideIndex, setSlideIndex] = useState(0);
  const [serviceSearch, setServiceSearch] = useState('');

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginTab, setLoginTab] = useState<ActiveRoleTab>('student');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form Login Murid (NISN + kata sandi akun murid)
  const [nisnInput, setNisnInput] = useState('');
  const [studentPassInput, setStudentPassInput] = useState('');

  // Form Login Orang Tua / Wali (kombinasi NISN Murid + Kode Akses Wali)
  const [parentNisnInput, setParentNisnInput] = useState('');
  const [parentCodeInput, setParentCodeInput] = useState('');
  const [parentCreds, setParentCreds] = useState<{ nisn: string; accessCode: string } | null>(
    () => readStoredAuth()?.parentCreds || null
  );

  // Form Login Staf
  const [staffLoginId, setStaffLoginId] = useState('');
  const [staffPin, setStaffPin] = useState('');

  // Sesi Terautentikasi (dipulihkan dari localStorage agar tidak keluar saat refresh)
  const [studentData, setStudentData] = useState<{
    student: any;
    school: any;
    sessions: any[];
    drill_summary: { total_attempts?: number; correct_attempts?: number; total_stars?: number };
    activePassword: string;
  } | null>(() => {
    const stored = readStoredAuth();
    return stored?.role === 'student' ? stored.studentData || null : null;
  });
  const [parentSession, setParentSession] = useState<any | null>(() => {
    const stored = readStoredAuth();
    return stored?.role === 'parent' ? stored.parentSession || null : null;
  });
  const [staffSession, setStaffSession] = useState<any | null>(null); // Wait for a fresh server-issued token before mounting staff data views.
  // Login token is memory-only; never include it in the persisted student profile.
  const [studentSessionToken, setStudentSessionToken] = useState<string | null>(null);
  const [studentSessionExpiresAt, setStudentSessionExpiresAt] = useState<string | null>(null);
  // Navigasi Menu Murid (Menu Test, Latihan Mandiri, Drill, Materi Fokus, Exit)
  const [studentMenu, setStudentMenuState] = useState<StudentMenuTab>(() => {
    try {
      const p = new URLSearchParams(window.location.search).get('portal');
      if (p === 'latihan') return 'latihan';
      const saved = window.localStorage.getItem(STUDENT_MENU_KEY);
      if (saved === 'tes' || saved === 'latihan' || saved === 'drill' || saved === 'fokus') return saved;
    } catch {
      // ignore storage errors
    }
    return 'tes';
  });
  const setStudentMenu = (tab: StudentMenuTab) => {
    setStudentMenuState(tab);
    try {
      window.localStorage.setItem(STUDENT_MENU_KEY, tab);
    } catch {
      // ignore storage errors
    }
  };
  const [drillInitialMapel, setDrillInitialMapel] = useState<FocusMapel | undefined>(undefined);
  const [curatorPortalOpen, setCuratorPortalOpen] = useState<boolean>(() => {
    try {
      const p = new URLSearchParams(window.location.search).get('portal');
      return p === 'kurator';
    } catch {
      return false;
    }
  });
  const [curatorInitialNpsn, setCuratorInitialNpsn] = useState('');
  const openCuratorPortal = (npsn = '') => {
    setCuratorInitialNpsn(npsn);
    setCuratorPortalOpen(true);
  };
  const hideEnglishForStudent = isEnglishHiddenForStudent(
    studentData?.school?.jenjang,
    studentData?.student?.jenjang
  );
  const [selectedMapel, setSelectedMapel] = useState<'Bahasa Indonesia' | 'Matematika' | 'Bahasa Inggris'>('Bahasa Indonesia');
  const effectiveSelectedMapel: 'Bahasa Indonesia' | 'Matematika' | 'Bahasa Inggris' =
    hideEnglishForStudent && selectedMapel === 'Bahasa Inggris'
      ? 'Bahasa Indonesia'
      : selectedMapel;
  const [tokenInput, setTokenInput] = useState('');
  const [verifyingToken, setVerifyingToken] = useState(false);
  const [activeOfficialExam, setActiveOfficialExam] = useState<{
    mapel: 'Bahasa Indonesia' | 'Matematika' | 'Bahasa Inggris';
    tokenCode: string;
  } | null>(null);
  const [completedPeriodKeys, setCompletedPeriodKeys] = useState<string[]>([]);
  const [selectedHistorySessionId, setSelectedHistorySessionId] = useState<string | null>(null);
  const [expandedSummaryMapels, setExpandedSummaryMapels] = useState<Record<string, boolean>>({});
  const [showTestHistory, setShowTestHistory] = useState(false);

  // Modal Ubah Password Murid & Konfirmasi Logout
  const [showPassModal, setShowPassModal] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [passFeedback, setPassFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadAnnouncements = async () => {
    try {
      const { data } = await supabase.rpc('public_get_hero_announcements');
      if (data?.success && Array.isArray(data.announcements) && data.announcements.length > 0) {
        setAnnouncements(data.announcements);
      } else {
        setAnnouncements([
          {
            id: 'default-1',
            title: 'Pemetaan Kesiapan TKA 2026 Telah Dimulai!',
            subtitle: 'Ikuti asesmen diagnostik bertoken atau latihan drill mandiri sesuai levelmu.',
            cta_label: 'Mulai Sekarang',
            target_role: 'student',
            theme_style: 'light_blue',
          },
          {
            id: 'default-2',
            title: 'Sinergi Pendampingan Belajar Terpadu Kab. Pacitan',
            subtitle: 'Dasbor Admin, Pengawas, Kepala Sekolah, Guru, dan Buku Penghubung Orang Tua.',
            cta_label: 'Cek selengkapnya',
            target_role: 'staff',
            theme_style: 'deep_blue',
          },
        ]);
      }
    } catch {
      setAnnouncements([
        {
          id: 'default-1',
          title: 'Pemetaan Kesiapan TKA 2026 Telah Dimulai!',
          subtitle: 'Ikuti asesmen diagnostik bertoken atau latihan drill mandiri sesuai levelmu.',
          cta_label: 'Mulai Sekarang',
          target_role: 'student',
          theme_style: 'light_blue',
        },
        {
          id: 'default-2',
          title: 'Sinergi Pendampingan Belajar Terpadu Kab. Pacitan',
          subtitle: 'Dasbor Admin, Pengawas, Kepala Sekolah, Guru, dan Buku Penghubung Orang Tua.',
          cta_label: 'Cek selengkapnya',
          target_role: 'staff',
          theme_style: 'deep_blue',
        },
      ]);
    }
  };

  useEffect(() => {
    loadAnnouncements();

    // Sinkronisasi ulang sesi tersimpan di latar belakang setelah halaman di-refresh
    const stored = readStoredAuth();
    if (!stored) return;

    if (stored.role === 'parent' && stored.parentCreds?.nisn && stored.parentCreds?.accessCode) {
      supabase
        .rpc('parent_get_dashboard', {
          p_nisn: stored.parentCreds.nisn,
          p_access_code: stored.parentCreds.accessCode,
        })
        .then(({ data }) => {
          if (data?.success) {
            setParentSession(data);
            writeStoredAuth({
              role: 'parent',
              parentSession: data,
              parentCreds: stored.parentCreds,
            });
          } else if (data && data.success === false) {
            writeStoredAuth(null);
            setParentSession(null);
          }
        }, () => undefined);
    } else if (stored.role === 'staff') {
      // Legacy staff PINs and bearer tokens were persisted by older builds.
      // Remove the entire legacy payload; staff sessions are memory-only.
      writeStoredAuth(null);
      setStaffSession(null);
    }
  }, []);

  const openLoginWithRole = (role: ActiveRoleTab, preferredStudentTab?: StudentMenuTab) => {
    setErrorMsg(null);
    setLoginTab(role);
    if (preferredStudentTab) setStudentMenu(preferredStudentTab);
    setLoginModalOpen(true);
    setProfileMenuOpen(false);
  };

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
        setErrorMsg(toUserFacingError(data?.message, 'NISN atau kata sandi tidak sesuai.'));
        return;
      }

      const nextStudentData = {
        student: data.student,
        school: data.school,
        sessions: data.sessions || [],
        drill_summary: data.drill_summary || { total_attempts: 0, correct_attempts: 0, total_stars: 0 },
        activePassword: cleanPass,
      };
      setStudentData(nextStudentData);
      setStudentSessionToken(typeof data.student_session_token === 'string' ? data.student_session_token : null);
      setStudentSessionExpiresAt(typeof data.student_session_expires_at === 'string' ? data.student_session_expires_at : null);
      writeStoredAuth({ role: 'student', studentData: nextStudentData });
      setActiveOfficialExam(null);
      setLoginModalOpen(false);
    } catch (err: any) {
      setErrorMsg(toUserFacingError(err, 'Gagal masuk ke portal murid. Silakan periksa data masuk dan coba lagi.'));
    } finally {
      setLoading(false);
    }
  };

  const refreshStudentDashboard = async () => {
    if (!studentData) return;
    if (activeOfficialExam) {
      const doneKey = `${studentData.student.nisn}|${activeOfficialExam.mapel}|${activeOfficialExam.tokenCode}`;
      setCompletedPeriodKeys((prev) => (prev.includes(doneKey) ? prev : [...prev, doneKey]));
    }
    if (studentData.activePassword) {
      const { data } = await supabase.rpc('student_login_and_profile', {
        p_nisn: studentData.student.nisn,
        p_password: studentData.activePassword,
      });
      if (data?.success) {
        setStudentSessionToken(typeof data.student_session_token === 'string' ? data.student_session_token : null);
        setStudentSessionExpiresAt(typeof data.student_session_expires_at === 'string' ? data.student_session_expires_at : null);
        const updated = {
          ...studentData,
          student: data.student,
          school: data.school,
          sessions: data.sessions || [],
          drill_summary: data.drill_summary || studentData.drill_summary,
        };
        setStudentData(updated);
        writeStoredAuth({ role: 'student', studentData: updated });
      }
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
      setPassFeedback({ type: 'err', text: toUserFacingError(error, 'Perubahan kata sandi belum berhasil. Silakan coba lagi.') });
      return;
    }
    if (!data?.success) {
      setPassFeedback({ type: 'err', text: data.message });
      return;
    }
    const updatedStudent = { ...studentData, activePassword: newPass.trim() };
    setStudentData(updatedStudent);
    setStudentSessionToken(null); // Password changes may revoke old sessions; re-authenticate at next test start.
    setStudentSessionExpiresAt(null);
    writeStoredAuth({ role: 'student', studentData: updatedStudent });
    setPassFeedback({ type: 'ok', text: data.message });
    setOldPass('');
    setNewPass('');
    setTimeout(() => {
      setShowPassModal(false);
      setPassFeedback(null);
    }, 1200);
  };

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

      const periodKey = `${studentData.student.nisn}|${effectiveSelectedMapel}|${cleanToken}`;
      const alreadyUsedTokenLocal =
        completedPeriodKeys.includes(periodKey) ||
        studentData.sessions.some(
          (s: any) =>
            s.mapel === effectiveSelectedMapel &&
            s.token_code &&
            String(s.token_code).toUpperCase() === cleanToken
        );

      if (alreadyUsedTokenLocal) {
        setErrorMsg(
          `Token ${cleanToken} untuk mata uji ${effectiveSelectedMapel} sudah Anda gunakan. Penggunaan token dibatasi 1 kali dalam periode jadwal aktif.`
        );
        setVerifyingToken(false);
        return;
      }

      const { data, error } = await supabase.rpc('student_verify_exam_token', {
        p_nisn: studentData.student.nisn,
        p_token_code: cleanToken,
        p_mapel: effectiveSelectedMapel,
      });

      if (error) throw error;
      if (!data?.success) {
        setErrorMsg(
          data?.message ||
            'Token tidak valid, berada di luar jadwal KS/Guru, atau sudah dipakai pada periode ini.'
        );
        return;
      }

      // Batasi 1 kali per periode jadwal (schedule_id / cycle_id) jika server mengembalikan schedule_id
      if (
        data?.schedule_id &&
        studentData.sessions.some(
          (s: any) => s.mapel === effectiveSelectedMapel && s.schedule_id === data.schedule_id
        )
      ) {
        setErrorMsg(
          `Anda sudah mengikuti Tes Resmi ${effectiveSelectedMapel} pada periode jadwal ini (maksimal 1 kali per jadwal dari KS / Guru).`
        );
        return;
      }

      const expiryMs = studentSessionExpiresAt ? Date.parse(studentSessionExpiresAt) : 0;
      let currentStudentSessionToken = studentSessionToken;
      if (!currentStudentSessionToken || !Number.isFinite(expiryMs) || expiryMs <= Date.now()) {
        if (!studentData.activePassword) {
          setErrorMsg('Sesi login murid perlu diperbarui. Silakan masuk kembali.');
          return;
        }
        const { data: refreshedLogin, error: refreshedLoginError } = await supabase.rpc('student_login_and_profile', {
          p_nisn: studentData.student.nisn,
          p_password: studentData.activePassword,
        });
        if (refreshedLoginError || !refreshedLogin?.success || typeof refreshedLogin.student_session_token !== 'string') {
          setErrorMsg('Sesi login murid belum dapat diperbarui. Silakan keluar dan masuk kembali.');
          return;
        }
        currentStudentSessionToken = refreshedLogin.student_session_token;
        setStudentSessionToken(currentStudentSessionToken);
        setStudentSessionExpiresAt(typeof refreshedLogin.student_session_expires_at === 'string' ? refreshedLogin.student_session_expires_at : null);
      }

      setActiveOfficialExam({
        mapel: effectiveSelectedMapel,
        tokenCode: cleanToken,
      });
    } catch (err: any) {
      setErrorMsg(toUserFacingError(err, 'Gagal memverifikasi token ujian. Silakan coba lagi.'));
    } finally {
      setVerifyingToken(false);
    }
  };

  const handleParentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const cleanNisn = parentNisnInput.trim();
      const cleanCode = parentCodeInput.trim().toUpperCase();
      if (!cleanNisn || !cleanCode) {
        setErrorMsg('Masukkan kombinasi NISN Murid dan Kode Akses Wali.');
        setLoading(false);
        return;
      }

      const { data, error } = await supabase.rpc('parent_get_dashboard', {
        p_nisn: cleanNisn,
        p_access_code: cleanCode,
      });

      if (error) throw error;
      if (!data?.success) {
        setErrorMsg(
          data?.message ||
            'Kombinasi NISN Murid dan Kode Akses Wali tidak sesuai. Periksa kembali kartu akses dari Guru.'
        );
        return;
      }

      const creds = { nisn: cleanNisn, accessCode: cleanCode };
      setParentCreds(creds);
      setParentSession(data);
      writeStoredAuth({ role: 'parent', parentSession: data, parentCreds: creds });
      setLoginModalOpen(false);
    } catch (err: any) {
      setErrorMsg(toUserFacingError(err, 'Gagal masuk ke portal orang tua. Periksa NISN dan Kode Akses, lalu coba lagi.'));
    } finally {
      setLoading(false);
    }
  };

  const handleStaffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const cleanLoginId = staffLoginId.trim();
      const cleanPin = staffPin.trim();
      const { data, error } = await supabase.rpc('staff_login_with_pin', {
        p_login_id: cleanLoginId,
        p_pin: cleanPin,
      });

      if (error) throw error;
      if (!data?.success) {
        setErrorMsg(toUserFacingError(data?.message, 'ID Login atau PIN tidak sesuai.'));
        return;
      }

      const nextStaff = {
        staff: data.staff,
        school: data.school || null,
        session_token: data.session_token,
        session_expires_at: data.session_expires_at,
      };
      // Keep the bearer token in React memory only. Re-authentication is
      // required after reload until a reviewed server-managed refresh flow exists.
      setStaffSession(nextStaff);
      writeStoredAuth(null);
      setLoginModalOpen(false);
    } catch (err: any) {
      setErrorMsg(toUserFacingError(err, 'Gagal memverifikasi akun pendidik. Periksa ID Login dan PIN, lalu coba lagi.'));
    } finally {
      setLoading(false);
    }
  };

  const requestLogout = () => {
    setProfileMenuOpen(false);
    setLogoutConfirmOpen(true);
  };

  const handleLogout = () => {
    writeStoredAuth(null);
    try {
      window.localStorage.removeItem(STUDENT_MENU_KEY);
      if (staffSession?.staff?.id) {
        window.localStorage.removeItem(`pandu_tka_staff_tab_${staffSession.staff.id}`);
      }
    } catch {
      // ignore storage errors
    }
    setStudentSessionToken(null);
    setStudentSessionExpiresAt(null);
    setStudentData(null);
    setParentSession(null);
    setParentCreds(null);
    setStaffSession(null);
    setActiveOfficialExam(null);
    setErrorMsg(null);
    setTokenInput('');
    setProfileMenuOpen(false);
    setLogoutConfirmOpen(false);
    loadAnnouncements();
  };

  const isAuthenticated = Boolean(studentData || parentSession || staffSession);
  const parentStudent = parentSession?.student || parentSession;

  const activeUserName = studentData
    ? studentData.student.nama_siswa
    : parentSession
    ? `Wali: ${parentStudent?.nama_siswa || '-'}`
    : staffSession
    ? staffSession.staff.nama_lengkap
    : 'Belum Masuk';

  const activeUserSub = studentData
    ? `NISN: ${studentData.student.nisn} • Kelas ${studentData.student.kelas}`
    : parentSession
    ? `Kode Wali: ${parentStudent?.parent_access_code || parentCodeInput.trim().toUpperCase()}`
    : staffSession
    ? `ID: ${staffSession.staff.login_id}`
    : 'Masuk untuk mengakses layanan';

  const servicesList = [
    {
      id: 'tes-tka',
      title: 'Menu Test • Diagnosis TKA (Bertoken)',
      desc: 'Asesmen pemetaan kesiapan Literasi & Numerasi berjenjang dengan token resmi dari Guru kelas.',
      icon: KeyRound,
      iconBg: 'bg-blue-100 text-[#1868DB]',
      onClick: () => openLoginWithRole('student', 'tes'),
    },
    {
      id: 'latihan-mandiri',
      title: 'Latihan Mandiri (Tanpa Token)',
      desc: 'Latihan terstruktur 10–30 soal dari sekolah langsung di portal murid tanpa token.',
      icon: BookOpen,
      iconBg: 'bg-emerald-100 text-emerald-700',
      onClick: () => openLoginWithRole('student', 'latihan'),
    },
    {
      id: 'drill-mandiri',
      title: 'Menu Drill Adaptif (10 Soal)',
      desc: 'Latihan adaptif harian tanpa token dengan petunjuk bertahap dan pengumpulan bintang capaian.',
      icon: Sparkles,
      iconBg: 'bg-amber-100 text-amber-700',
      onClick: () => openLoginWithRole('student', 'drill'),
    },
    {
      id: 'buku-wali',
      title: 'Buku Penghubung Orang Tua',
      desc: 'Pantau level kesiapan anak & kirim laporan pendampingan belajar 10 menit di rumah.',
      icon: Users,
      iconBg: 'bg-emerald-100 text-emerald-700',
      onClick: () => openLoginWithRole('parent'),
    },
    {
      id: 'ruang-pendidik',
      title: 'Ruang Pendidik & Pengawas',
      desc: 'Kelola Bank Soal, terbitkan Token Ujian, bagi 3 Kelompok Belajar, & pantau grafik sekolah binaan.',
      icon: ShieldCheck,
      iconBg: 'bg-indigo-100 text-indigo-700',
      onClick: () => openLoginWithRole('staff'),
    },
    {
      id: 'kurator-soal',
      title: 'Studio Kurator & Bank Soal TKA (NPSN)',
      desc: 'Ruang penyusunan soal AI-Rubric 20 poin, rantai "Kaitkan Soal", & jadwal soal latihan sekolah.',
      icon: FileCheck2,
      iconBg: 'bg-slate-900 text-emerald-400',
      onClick: () => openCuratorPortal(staffSession?.school?.npsn || ''),
    },
  ].filter(
    (s) =>
      !serviceSearch.trim() ||
      s.title.toLowerCase().includes(serviceSearch.toLowerCase()) ||
      s.desc.toLowerCase().includes(serviceSearch.toLowerCase())
  );

  const visibleSlides =
    announcements.length === 0
      ? []
      : announcements.length === 1
      ? [announcements[0]]
      : [
          announcements[slideIndex % announcements.length],
          announcements[(slideIndex + 1) % announcements.length],
        ];

  const handleAnnouncementAction = (ann: any) => {
    const rawUrl = typeof ann?.cta_url === 'string' ? ann.cta_url.trim() : '';
    if (rawUrl) {
      if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) {
        window.open(rawUrl, '_blank', 'noopener,noreferrer');
        return;
      }
      if (rawUrl.startsWith('#')) {
        const el = document.querySelector(rawUrl);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      }
    }
    const targetRole: ActiveRoleTab =
      ann.target_role === 'parent'
        ? 'parent'
        : ann.target_role === 'staff'
        ? 'staff'
        : 'student';
    openLoginWithRole(targetRole);
  };

  if (curatorPortalOpen) {
    return (
      <CuratorPortal
        initialNpsn={curatorInitialNpsn}
        initialAuthorName={staffSession?.staff?.nama_lengkap || ''}
        onBackToMain={() => setCuratorPortalOpen(false)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-slate-900 flex flex-col pb-24 md:pb-0 font-sans">
      {/* TOP BAR BIRU SOLID KHAS RUANG GTK (#1868DB) */}
      <header className="bg-[#1868DB] text-white sticky top-0 z-40 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4">
          <div
            onClick={() => {
              if (!isAuthenticated) {
                setServiceSearch('');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            className="flex items-center gap-3 cursor-pointer"
          >
            <div className="bg-white p-1 rounded-lg shadow-2xs">
              <PanduLogo />
            </div>
            <div>
              <span className="font-extrabold text-sm sm:text-base tracking-tight block leading-tight">
                PANDU TKA • Ruang Pemetaan &amp; Pendampingan
              </span>
              <span className="text-xs text-blue-100 hidden sm:block">
                Kabupaten Pacitan • Jawa Timur
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-bold">
            {!isAuthenticated && (
              <>

            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="hidden md:inline-flex items-center gap-1.5 text-white/95 hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-white/10 transition"
            >
              <span>Beranda</span>
            </button>

            <button
              type="button"
              onClick={() => openCuratorPortal(staffSession?.school?.npsn || '')}
              className="hidden sm:inline-flex items-center gap-1.5 bg-slate-900/80 hover:bg-slate-900 text-emerald-300 border border-emerald-400/30 px-3 py-1.5 rounded-lg transition"
            >
              <FileCheck2 className="w-3.5 h-3.5" />
              <span>Studio Kurator NPSN</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!isAuthenticated) openLoginWithRole('student');
              }}
              className="hidden md:inline-flex items-center gap-1.5 text-white/95 hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-white/10 transition"
            >
              <span>Pemberitahuan</span>
            </button>

              </>
            )}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((o) => !o)}
                className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 px-3 py-1.5 rounded-full border border-white/25 transition"
              >
                <div className="w-6 h-6 rounded-full bg-amber-400 text-slate-900 flex items-center justify-center font-extrabold text-xs">
                  {isAuthenticated ? activeUserName.charAt(0).toUpperCase() : <User className="w-3.5 h-3.5" />}
                </div>
                <span className="hidden sm:inline max-w-[130px] truncate">
                  {isAuthenticated ? activeUserName : 'Masuk'}
                </span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white text-slate-800 rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-50">
                  <div className="p-4 text-center border-b border-slate-100 bg-slate-50/70">
                    <div className="w-12 h-12 rounded-full bg-[#1868DB] text-white font-extrabold text-lg flex items-center justify-center mx-auto mb-2 shadow-2xs">
                      {isAuthenticated ? activeUserName.charAt(0).toUpperCase() : <User className="w-6 h-6" />}
                    </div>
                    <p className="font-extrabold text-sm text-slate-900 truncate">{activeUserName}</p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">{activeUserSub}</p>
                  </div>

                  {!isAuthenticated ? (
                    <div className="p-2 space-y-1 text-xs">
                      <button
                        type="button"
                        onClick={() => openLoginWithRole('student')}
                        className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-blue-50 font-bold text-slate-700 hover:text-[#1868DB] flex items-center gap-2"
                      >
                        <GraduationCap className="w-4 h-4 text-[#1868DB]" />
                        <span>Masuk sebagai Murid (NISN)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openLoginWithRole('parent')}
                        className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-emerald-50 font-bold text-slate-700 hover:text-emerald-700 flex items-center gap-2"
                      >
                        <Users className="w-4 h-4 text-emerald-600" />
                        <span>Masuk sebagai Orang Tua</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openLoginWithRole('staff')}
                        className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-indigo-50 font-bold text-slate-700 hover:text-indigo-700 flex items-center gap-2"
                      >
                        <ShieldCheck className="w-4 h-4 text-indigo-600" />
                        <span>Masuk Ruang Pendidik</span>
                      </button>
                    </div>
                  ) : (
                    <div className="p-2 space-y-1 text-xs">
                      {studentData && (
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            setShowPassModal(true);
                          }}
                          className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-slate-50 font-semibold text-slate-700"
                        >
                          Ubah Password Murid
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={requestLogout}
                        className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-rose-50 font-bold text-rose-600 flex items-center gap-2"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Keluar</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* SEARCH BAR LAYANAN TUNGGAL ALA RUANG GTK (TANPA TOMBOL MASUK DI SAMPINGNYA) */}
        {!isAuthenticated && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-5 pt-1">
            <div className="flex items-center bg-white rounded-xl overflow-hidden shadow-2xs border border-blue-400/30">
              <input
                type="text"
                value={serviceSearch}
                onChange={(e) => setServiceSearch(e.target.value)}
                placeholder="Cari Layanan.."
                className="flex-1 px-4 py-2.5 sm:py-3 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                className="px-4 py-2.5 sm:py-3 text-[#1868DB] hover:bg-blue-50 border-l border-slate-100"
                aria-label="Cari"
              >
                <Search className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* CAROUSEL HERO BANNER PENGUMUMAN (BERANDA) */}
      {!isAuthenticated && (
        <section className="relative min-h-[188px] sm:min-h-[210px]">
          <div className="bg-[#1868DB] h-36 sm:h-44 w-full absolute top-0 left-0 z-0" />

          <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-2 pb-4 relative z-10">
            <div className="relative flex items-center gap-1.5 sm:gap-0">
              {announcements.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setSlideIndex((prev) => (prev - 1 + announcements.length) % announcements.length)
                  }
                  className="flex -ml-1 sm:-ml-4 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white text-slate-700 shadow-md border border-slate-200 items-center justify-center hover:bg-slate-50 z-20 shrink-0"
                  aria-label="Sebelumnya"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
                {visibleSlides.length === 0 && (
                  <>
                    <div className="rounded-2xl p-5 sm:p-6 min-h-[184px] bg-[#DCEBFF] border border-[#1868DB]/20 shadow-sm animate-pulse" />
                    <div className="hidden md:block rounded-2xl p-5 sm:p-6 min-h-[184px] bg-[#0B4EA2] border border-[#0B4EA2] shadow-sm animate-pulse" />
                  </>
                )}
                {visibleSlides.map((ann, idx) => {
                  const theme = getBannerTheme(ann.theme_style);
                  const hasImage = isValidImageSrc(ann.image_url);

                  return (
                    <div
                      key={`${ann.id || idx}-${slideIndex}`}
                      className={`rounded-2xl p-5 sm:p-6 min-h-[210px] flex flex-col justify-between shadow-sm border transition ${
                        idx === 1 ? 'hidden md:flex' : 'flex'
                      } ${theme.cardCls}`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="space-y-2 flex-1 min-w-0">
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${theme.badgeCls}`}
                          >
                            <Megaphone className="w-3 h-3" /> Pengumuman
                          </span>
                          <h2 className="text-lg sm:text-xl font-extrabold leading-snug">
                            {ann.title}
                          </h2>
                          {ann.subtitle && (
                            <p className={`text-xs leading-relaxed ${theme.subtitleCls}`}>
                              {ann.subtitle}
                            </p>
                          )}
                        </div>

                        {hasImage && (
                          <img
                            src={ann.image_url}
                            alt={ann.title}
                            className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl object-cover border border-white/30 shadow-xs shrink-0 bg-white/20"
                          />
                        )}
                      </div>

                      <div className="pt-4">
                        <button
                          type="button"
                          onClick={() => handleAnnouncementAction(ann)}
                          className={`px-5 py-2.5 rounded-xl font-extrabold text-xs shadow-2xs transition ${theme.ctaCls}`}
                        >
                          {ann.cta_label || 'Mulai Sekarang'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {announcements.length > 1 && (
                <button
                  type="button"
                  onClick={() => setSlideIndex((prev) => (prev + 1) % announcements.length)}
                  className="flex -mr-1 sm:-mr-4 w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white text-slate-700 shadow-md border border-slate-200 items-center justify-center hover:bg-slate-50 z-20 shrink-0"
                  aria-label="Berikutnya"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {announcements.length > 1 && (
              <div className="flex items-center justify-center gap-1.5 mt-3">
                {announcements.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSlideIndex(i)}
                    className={`h-2 rounded-full transition-all ${
                      slideIndex % announcements.length === i
                        ? 'w-5 bg-[#1868DB]'
                        : 'w-2 bg-slate-300'
                    }`}
                    aria-label={`Slide ${i + 1}`}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* KONTEN UTAMA */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-4 sm:py-6">
        {!isAuthenticated && (
          <div className="space-y-4">
            <h2 className="font-extrabold text-base sm:text-lg text-slate-900">
              Layanan yang Tersedia
            </h2>

            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70">
                <span className="font-extrabold text-xs sm:text-sm text-slate-800">
                  Asesmen Diagnostik &amp; Pendampingan Belajar
                </span>
              </div>

              <div className="divide-y divide-slate-100">
                {servicesList.map((srv) => {
                  const IconComp = srv.icon;
                  return (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={srv.onClick}
                      className="w-full text-left px-5 py-4 hover:bg-blue-50/40 transition flex items-center justify-between gap-4 group"
                    >
                      <div className="flex items-start sm:items-center gap-4">
                        <div
                          className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${srv.iconBg}`}
                        >
                          <IconComp className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-extrabold text-sm text-slate-900 group-hover:text-[#1868DB] transition">
                            {srv.title}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                            {srv.desc}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#1868DB] shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* HALAMAN MURID */}
        {studentData && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#1868DB] flex items-center justify-center shrink-0">
                  <UserCheck className="w-6 h-6" />
                </div>
                <div>
                  <span className="inline-block text-xs font-extrabold uppercase tracking-wider bg-blue-50 text-[#1868DB] px-2.5 py-0.5 rounded-full mb-1">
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
                    <p className="text-xs text-slate-500 mt-0.5">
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

            {(() => {
              const visibleStudentSessions = (studentData.sessions || []).filter(
                (ses: any) => !hideEnglishForStudent || !isEnglishMapel(ses?.mapel)
              );

              const achievementItems: Array<{
                mapel: 'Bahasa Indonesia' | 'Matematika' | 'Bahasa Inggris';
                level: string | undefined;
                icon: React.ReactNode;
              }> = [
                {
                  mapel: 'Bahasa Indonesia',
                  level: studentData.student.active_level_bindo,
                  icon: <BookOpen className="w-3.5 h-3.5 text-[#1868DB]" />,
                },
                {
                  mapel: 'Matematika',
                  level: studentData.student.active_level_mtk,
                  icon: <Calculator className="w-3.5 h-3.5 text-[#1868DB]" />,
                },
                ...(!hideEnglishForStudent
                  ? [
                      {
                        mapel: 'Bahasa Inggris' as const,
                        level: studentData.student.active_level_bing,
                        icon: <Languages className="w-3.5 h-3.5 text-[#1868DB]" />,
                      },
                    ]
                  : []),
              ];

              const chosenHistorySession =
                visibleStudentSessions.find((s: any) => s.id === selectedHistorySessionId) ||
                visibleStudentSessions[0] ||
                null;
              const chosenHistorySimple = chosenHistorySession
                ? buildCognitiveAnalysis({
                    mapel: chosenHistorySession.mapel,
                    auditList: Array.isArray(chosenHistorySession.answers_detail)
                      ? chosenHistorySession.answers_detail
                      : [],
                    finalLevel: chosenHistorySession.determined_level,
                    scorePct: chosenHistorySession.score_percentage,
                    serverAnalysis: chosenHistorySession.cognitive_analysis,
                  })
                : null;
              const chosenHistoryRank = chosenHistorySession
                ? getStudentRankMeta(chosenHistorySession.determined_level)
                : null;

              return (
                <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                    <div>
                      <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                        <Award className="w-4 h-4 text-[#1868DB]" />
                        <span>Rekam Pencapaian Belajar</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Klik kartu mata pelajaran untuk membuka detail ringkasan belajar
                      </p>
                    </div>

                    {visibleStudentSessions.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => setShowTestHistory((prev) => !prev)}
                        aria-expanded={showTestHistory}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition ${
                          showTestHistory
                            ? 'bg-blue-50 border-[#1868DB] text-[#1868DB]'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <History className="w-3.5 h-3.5" />
                        <span>Riwayat Test</span>
                        <span className="px-1.5 py-0.2 rounded-full bg-white border border-slate-200 text-xs font-extrabold text-slate-700">
                          {visibleStudentSessions.length}
                        </span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform ${
                            showTestHistory ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                    ) : (
                      <span className="text-xs text-slate-500">
                        Pembaruan otomatis setelah Tes Resmi &amp; Drill
                      </span>
                    )}
                  </div>

                  <div
                    className={`grid grid-cols-1 ${
                      hideEnglishForStudent ? 'sm:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-4'
                    } gap-3.5 text-xs items-start`}
                  >
                    {achievementItems.map((item) => {
                      const isActive = Boolean(expandedSummaryMapels[item.mapel]);
                      const latestSession =
                        visibleStudentSessions.find((s: any) => s.mapel === item.mapel) || null;
                      const resolvedLevel =
                        latestSession?.determined_level || item.level || 'level_0';
                      const rankMeta = getStudentRankMeta(resolvedLevel);
                      const cardAnalysis = buildCognitiveAnalysis({
                        mapel: item.mapel,
                        auditList: Array.isArray(latestSession?.answers_detail)
                          ? latestSession.answers_detail
                          : [],
                        finalLevel: resolvedLevel,
                        scorePct: latestSession?.score_percentage,
                        serverAnalysis: latestSession?.cognitive_analysis,
                      });

                      return (
                        <div
                          key={item.mapel}
                          className={`rounded-2xl border transition overflow-hidden ${
                            isActive
                              ? 'bg-blue-50/40 border-[#1868DB] ring-2 ring-[#1868DB]/15 shadow-2xs'
                              : 'bg-slate-50 border-slate-200 hover:border-blue-300 hover:bg-blue-50/20'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedSummaryMapels((prev) => ({
                                ...prev,
                                [item.mapel]: !prev[item.mapel],
                              }))
                            }
                            aria-expanded={isActive}
                            className="w-full p-4 text-left flex flex-col justify-between gap-2 cursor-pointer"
                          >
                            <div className="space-y-2 w-full">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-slate-700 flex items-center gap-1.5">
                                  {item.icon} {item.mapel}
                                </span>
                                <StudentRankBadge level={item.level} size="sm" />
                              </div>
                              <p className="text-xs text-slate-500 leading-relaxed">
                                {rankMeta.studentDesc}
                              </p>
                            </div>
                            <div className="flex items-center justify-between pt-1 border-t border-slate-200/70 text-xs font-bold text-[#1868DB]">
                              <span>
                                {isActive ? 'Tutup ringkasan belajar' : 'Lihat ringkasan belajar'}
                              </span>
                              <ChevronDown
                                className={`w-3.5 h-3.5 transition-transform ${
                                  isActive ? 'rotate-180' : ''
                                }`}
                              />
                            </div>
                          </button>

                          {isActive && (
                            <div className="px-4 pb-4 pt-3 border-t border-blue-200/80 bg-white/85 space-y-2.5 text-xs">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-extrabold text-[#1868DB]">
                                  Ringkasan Belajar • {item.mapel}
                                </span>
                                {latestSession && (
                                  <span className="text-xs font-bold text-slate-500">
                                    {new Date(latestSession.created_at).toLocaleDateString('id-ID')} •{' '}
                                    {latestSession.score_percentage}%
                                  </span>
                                )}
                              </div>

                              <p className="text-slate-700 leading-relaxed">
                                {maskLevelTermsForStudent(cardAnalysis.studentSimple.message)}
                              </p>

                              {latestSession ? (
                                <div className="space-y-2">
                                  <div className="p-2.5 rounded-xl bg-emerald-50/90 border border-emerald-200 text-emerald-950">
                                    <span className="font-extrabold block mb-0.5">
                                      Yang Sudah Bagus:
                                    </span>
                                    <span>
                                      {maskLevelTermsForStudent(
                                        cardAnalysis.studentSimple.strengthText
                                      )}
                                    </span>
                                  </div>
                                  <div className="p-2.5 rounded-xl bg-amber-50/90 border border-amber-200 text-amber-950">
                                    <span className="font-extrabold block mb-0.5">
                                      Yuk Dilatih Lagi:
                                    </span>
                                    <span>
                                      {maskLevelTermsForStudent(
                                        cardAnalysis.studentSimple.nextFocusText
                                      )}
                                    </span>
                                  </div>
                                </div>
                              ) : (
                                <p className="text-slate-600">
                                  Belum ada riwayat Tes Resmi untuk {item.mapel}. Peringkat saat ini
                                  berada di <strong>{rankMeta.rankName}</strong>; kamu bisa berlatih
                                  di menu <strong>Drill</strong> atau <strong>Materi Fokus</strong>.
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-amber-900 flex items-center gap-1.5">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" /> Bintang Latihan Drill
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-200/80 text-amber-950 font-extrabold text-xs">
                          ★ {studentData.drill_summary?.total_stars || 0}
                        </span>
                      </div>
                      <p className="text-xs text-amber-800 leading-relaxed">
                        Menjawab tepat <strong>{studentData.drill_summary?.correct_attempts || 0}</strong> dari{' '}
                        <strong>{studentData.drill_summary?.total_attempts || 0}</strong> soal latihan mandiri.
                      </p>
                    </div>
                  </div>

                  {showTestHistory && visibleStudentSessions.length > 0 && (
                    <div className="pt-2 border-t border-slate-100 space-y-2.5">
                      <p className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
                        <History className="w-3.5 h-3.5 text-slate-400" />
                        <span>Riwayat Tes Diagnosis Resmi Terakhir (Klik sesi untuk detail):</span>
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                        {visibleStudentSessions.slice(0, 6).map((ses: any) => {
                          const isSelected = chosenHistorySession?.id === ses.id;
                          return (
                            <button
                              key={ses.id}
                              type="button"
                              onClick={() => setSelectedHistorySessionId(ses.id)}
                              className={`p-3 rounded-xl border text-left flex items-center justify-between gap-2 transition ${
                                isSelected
                                  ? 'border-[#1868DB] bg-blue-50/60'
                                  : 'border-slate-200 bg-white hover:bg-slate-50'
                              }`}
                            >
                              <div>
                                <p className="font-bold text-slate-800">{ses.mapel}</p>
                                <p className="text-xs text-slate-500">
                                  {new Date(ses.created_at).toLocaleDateString('id-ID')} • Ketepatan{' '}
                                  {ses.score_percentage}%
                                </p>
                              </div>
                              <StudentRankBadge level={ses.determined_level} size="xs" />
                            </button>
                          );
                        })}
                      </div>

                      {chosenHistorySession && chosenHistorySimple && chosenHistoryRank && (
                        <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs space-y-1">
                          <p className="font-extrabold text-[#1868DB] text-xs flex items-center gap-1.5 flex-wrap">
                            <span>
                              Detail Riwayat Tes ({chosenHistorySession.mapel} • Rank {chosenHistoryRank.rankName}):
                            </span>
                          </p>
                          <p className="text-slate-800">
                            {maskLevelTermsForStudent(chosenHistorySimple.studentSimple.message)}
                          </p>
                          <p className="text-xs text-slate-600">
                            {maskLevelTermsForStudent(chosenHistorySimple.studentSimple.strengthText)}{' '}
                            {maskLevelTermsForStudent(chosenHistorySimple.studentSimple.nextFocusText)}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            {!activeOfficialExam && (
              <div className="hidden md:grid bg-white p-1.5 rounded-2xl border border-slate-200 shadow-2xs grid-cols-5 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setStudentMenu('tes');
                    setErrorMsg(null);
                  }}
                  className={`py-3 px-3 rounded-xl text-xs lg:text-sm font-extrabold flex items-center justify-center gap-2 transition ${
                    studentMenu === 'tes'
                      ? 'bg-[#1868DB] text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <KeyRound className="w-4 h-4 shrink-0" />
                  <span>Menu Test</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStudentMenu('latihan');
                    setErrorMsg(null);
                  }}
                  className={`py-3 px-3 rounded-xl text-xs lg:text-sm font-extrabold flex items-center justify-center gap-2 transition ${
                    studentMenu === 'latihan'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>Latihan Mandiri</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStudentMenu('drill');
                    setErrorMsg(null);
                  }}
                  className={`py-3 px-3 rounded-xl text-xs lg:text-sm font-extrabold flex items-center justify-center gap-2 transition ${
                    studentMenu === 'drill'
                      ? 'bg-amber-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Drill</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStudentMenu('fokus');
                    setErrorMsg(null);
                  }}
                  className={`py-3 px-3 rounded-xl text-xs lg:text-sm font-extrabold flex items-center justify-center gap-2 transition ${
                    studentMenu === 'fokus'
                      ? 'bg-indigo-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Compass className="w-4 h-4 shrink-0" />
                  <span>Materi Fokus</span>
                </button>

                <button
                  type="button"
                  onClick={requestLogout}
                  className="py-3 px-3 rounded-xl text-xs lg:text-sm font-extrabold flex items-center justify-center gap-2 text-rose-600 hover:bg-rose-50 transition"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span>Exit</span>
                </button>
              </div>
            )}

            {studentMenu === 'tes' && (
              <>
                {!activeOfficialExam ? (
                  <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs max-w-xl mx-auto space-y-5">
                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold uppercase bg-amber-50 text-amber-800 px-2.5 py-0.5 rounded-full">
                        <Lock className="w-3 h-3" /> Sesi Resmi Terjadwal • 1 Kali Pakai per Jadwal
                      </span>
                      <h3 className="font-extrabold text-base text-slate-900">
                        Tes Diagnosis Kemampuan Akademik (30 Soal)
                      </h3>
                      <p className="text-xs text-slate-500">
                        Setiap murid mendapat 30 soal berbeda yang setara tingkatnya. Token hanya berlaku 1 kali dalam periode jadwal aktif dari Kepala Sekolah / Guru.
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
                        <div className={`grid grid-cols-1 ${hideEnglishForStudent ? 'sm:grid-cols-2' : 'sm:grid-cols-3'} gap-3`}>
                          <button
                            type="button"
                            onClick={() => setSelectedMapel('Bahasa Indonesia')}
                            className={`p-3.5 rounded-xl border text-left transition flex items-center gap-2.5 ${
                              effectiveSelectedMapel === 'Bahasa Indonesia'
                                ? 'border-[#1868DB] bg-blue-50/70 text-[#1868DB] font-extrabold'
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
                              effectiveSelectedMapel === 'Matematika'
                                ? 'border-[#1868DB] bg-blue-50/70 text-[#1868DB] font-extrabold'
                                : 'border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold'
                            }`}
                          >
                            <Calculator className="w-4 h-4 shrink-0" />
                            <span>Matematika</span>
                          </button>

                          {!hideEnglishForStudent && (
                            <button
                              type="button"
                              onClick={() => setSelectedMapel('Bahasa Inggris')}
                              className={`p-3.5 rounded-xl border text-left transition flex items-center gap-2.5 ${
                                effectiveSelectedMapel === 'Bahasa Inggris'
                                  ? 'border-[#1868DB] bg-blue-50/70 text-[#1868DB] font-extrabold'
                                  : 'border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold'
                              }`}
                            >
                              <Languages className="w-4 h-4 shrink-0" />
                              <span>Bahasa Inggris</span>
                            </button>
                          )}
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
                          className="w-full border border-slate-300 rounded-xl px-4 py-3 font-mono font-extrabold text-base tracking-widest uppercase focus:outline-none focus:border-[#1868DB]"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={verifyingToken}
                        className="w-full py-3 rounded-xl bg-[#1868DB] hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-2xs transition"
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

                    {V11_DIAGNOSTIC_UI_ENABLED && activeOfficialExam.mapel !== 'Bahasa Inggris' ? (
                      <V11StudentDiagnosticPortal
                        nisn={studentData.student.nisn}
                        studentSessionToken={studentSessionToken}
                        examToken={activeOfficialExam.tokenCode}
                        mapel={activeOfficialExam.mapel}
                        schoolJenjang={studentData.school?.jenjang}
                        onClose={() => setActiveOfficialExam(null)}
                      />
                    ) : (
                      <StudentExamPortal
                        student={studentData.student}
                        mapel={activeOfficialExam.mapel}
                        tokenCode={activeOfficialExam.tokenCode}
                        schoolJenjang={studentData.school?.jenjang}
                        onComplete={refreshStudentDashboard}
                        onCancel={() => setActiveOfficialExam(null)}
                      />
                    )}
                  </div>
                )}
              </>
            )}

            {studentMenu === 'latihan' && (
              <div className="space-y-3">
                <StudentIndependentPractice
                  student={studentData.student}
                  school={studentData.school}
                />
              </div>
            )}

            {studentMenu === 'drill' && (
              <div className="space-y-3">
                <MicroDrillPortal
                  student={studentData.student}
                  schoolJenjang={studentData.school?.jenjang}
                  initialMapel={drillInitialMapel}
                />
              </div>
            )}

            {studentMenu === 'fokus' && (
              <div className="space-y-3">
                <FocusMaterialView
                  student={studentData.student}
                  sessions={studentData.sessions || []}
                  schoolJenjang={studentData.school?.jenjang}
                  onGoToDrill={(targetMapel) => {
                    const safeMapel =
                      hideEnglishForStudent && targetMapel === 'Bahasa Inggris'
                        ? 'Bahasa Indonesia'
                        : targetMapel;
                    setDrillInitialMapel(safeMapel);
                    setStudentMenu('drill');
                    setActiveOfficialExam(null);
                  }}
                />
              </div>
            )}
          </div>
        )}

        {/* PORTAL ORANG TUA / WALI */}
        {parentSession && (
          <ParentDashboard
            parentSession={parentSession}
            accessCredentials={{
              nisn: parentCreds?.nisn || parentStudent?.nisn || '',
              accessCode:
                parentCreds?.accessCode ||
                parentStudent?.parent_access_code ||
                parentCodeInput.trim().toUpperCase(),
            }}
            onRefreshSession={(updatedData) => {
              setParentSession(updatedData);
              const creds = parentCreds || {
                nisn: updatedData?.student?.nisn || parentStudent?.nisn || '',
                accessCode:
                  updatedData?.student?.parent_access_code ||
                  parentStudent?.parent_access_code ||
                  parentCodeInput.trim().toUpperCase(),
              };
              writeStoredAuth({ role: 'parent', parentSession: updatedData, parentCreds: creds });
            }}
          />
        )}

        {/* DASBOR PENDIDIK BERJENJANG */}
        {staffSession && (
          <StaffHierarchyDashboard
            staffSession={staffSession}
            onOpenCuratorPortal={(npsn) =>
              openCuratorPortal(npsn || staffSession?.school?.npsn || '')
            }
          />
        )}
      </main>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 shadow-[0_-2px_10px_rgba(0,0,0,0.05)]">
        {!isAuthenticated ? (
          <div className="grid grid-cols-4 h-16 text-xs font-bold">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="flex flex-col items-center justify-center gap-1 text-[#1868DB]"
            >
              <Home className="w-5 h-5" />
              <span>Beranda</span>
            </button>
            <button
              type="button"
              onClick={() => openLoginWithRole('student')}
              className="flex flex-col items-center justify-center gap-1 text-slate-600 hover:text-[#1868DB]"
            >
              <GraduationCap className="w-5 h-5" />
              <span>Murid</span>
            </button>
            <button
              type="button"
              onClick={() => openLoginWithRole('parent')}
              className="flex flex-col items-center justify-center gap-1 text-slate-600 hover:text-[#1868DB]"
            >
              <Users className="w-5 h-5" />
              <span>Orang Tua</span>
            </button>
            <button
              type="button"
              onClick={() => openLoginWithRole('staff')}
              className="flex flex-col items-center justify-center gap-1 text-slate-600 hover:text-[#1868DB]"
            >
              <ShieldCheck className="w-5 h-5" />
              <span>Pendidik</span>
            </button>
          </div>
        ) : studentData ? (
          <div className="grid grid-cols-5 h-16 text-xs font-bold">
            <button
              type="button"
              onClick={() => {
                setStudentMenu('tes');
                setActiveOfficialExam(null);
              }}
              className={`flex flex-col items-center justify-center gap-1 ${
                studentMenu === 'tes' ? 'text-[#1868DB]' : 'text-slate-500'
              }`}
            >
              <KeyRound className="w-4 h-4" />
              <span>Menu Test</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setStudentMenu('latihan');
                setActiveOfficialExam(null);
              }}
              className={`flex flex-col items-center justify-center gap-1 ${
                studentMenu === 'latihan' ? 'text-emerald-600' : 'text-slate-500'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span className="truncate max-w-full px-0.5">Latihan</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setStudentMenu('drill');
                setActiveOfficialExam(null);
              }}
              className={`flex flex-col items-center justify-center gap-1 ${
                studentMenu === 'drill' ? 'text-amber-600' : 'text-slate-500'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>Drill</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setStudentMenu('fokus');
                setActiveOfficialExam(null);
              }}
              className={`flex flex-col items-center justify-center gap-1 ${
                studentMenu === 'fokus' ? 'text-indigo-600' : 'text-slate-500'
              }`}
            >
              <Compass className="w-4 h-4" />
              <span className="truncate max-w-full px-0.5">Fokus</span>
            </button>
            <button
              type="button"
              onClick={requestLogout}
              className="flex flex-col items-center justify-center gap-1 text-rose-600"
            >
              <LogOut className="w-4 h-4" />
              <span>Exit</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 h-16 text-xs font-bold">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="flex flex-col items-center justify-center gap-1 text-[#1868DB]"
            >
              <Bell className="w-5 h-5" />
              <span>Dasbor Aktif</span>
            </button>
            <button
              type="button"
              onClick={requestLogout}
              className="flex flex-col items-center justify-center gap-1 text-rose-600"
            >
              <LogOut className="w-5 h-5" />
              <span>Keluar Sesi</span>
            </button>
          </div>
        )}
      </nav>

      {/* MODAL POP-UP LOGIN TERPADU */}
      {loginModalOpen && !isAuthenticated && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-2xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <span className="font-extrabold text-sm text-slate-900">Masuk Layanan PANDU TKA</span>
              <button
                type="button"
                onClick={() => setLoginModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-2xl text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setLoginTab('student');
                    setErrorMsg(null);
                  }}
                  className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition ${
                    loginTab === 'student'
                      ? 'bg-white text-[#1868DB] shadow-2xs'
                      : 'text-slate-600'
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
                  className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition ${
                    loginTab === 'parent'
                      ? 'bg-white text-[#1868DB] shadow-2xs'
                      : 'text-slate-600'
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
                  className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition ${
                    loginTab === 'staff'
                      ? 'bg-white text-[#1868DB] shadow-2xs'
                      : 'text-slate-600'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Pendidik</span>
                </button>
              </div>

              {errorMsg && (
                <div role="alert" aria-live="assertive" className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {loginTab === 'student' && (
                <form onSubmit={handleStudentLogin} className="space-y-3.5 text-xs">
                  <div>
                    <label htmlFor="student-login-nisn" className="block font-bold text-slate-700 mb-1">NISN Murid *</label>
                    <input
                      id="student-login-nisn"
                      type="text"
                      required
                      value={nisnInput}
                      onChange={(e) => setNisnInput(e.target.value)}
                      placeholder="Masukkan 10 digit NISN"
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="student-login-password" className="block font-bold text-slate-700 mb-1">
                      Kata sandi (akun awal: gunakan NISN) *
                    </label>
                    <input
                      id="student-login-password"
                      type="password"
                      required
                      value={studentPassInput}
                      onChange={(e) => setStudentPassInput(e.target.value)}
                      placeholder="Ketik NISN Anda"
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 font-mono text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 rounded-xl bg-[#1868DB] hover:bg-blue-700 text-white font-bold text-sm"
                  >
                    {loading ? 'Memeriksa...' : 'Masuk Portal Murid'}
                  </button>
                </form>
              )}

              {loginTab === 'parent' && (
                <form onSubmit={handleParentLogin} className="space-y-3.5 text-xs">
                  <div>
                    <label htmlFor="parent-login-nisn" className="block font-bold text-slate-700 mb-1">NISN Murid *</label>
                    <input
                      id="parent-login-nisn"
                      type="text"
                      required
                      value={parentNisnInput}
                      onChange={(e) => setParentNisnInput(e.target.value)}
                      placeholder="Masukkan NISN anak (contoh: 0141234567)"
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="parent-login-code" className="block font-bold text-slate-700 mb-1">Kode Akses Wali *</label>
                    <input
                      id="parent-login-code"
                      type="text"
                      required
                      value={parentCodeInput}
                      onChange={(e) => setParentCodeInput(e.target.value)}
                      placeholder="Contoh: WALI26"
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 font-mono uppercase text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 rounded-xl bg-[#1868DB] hover:bg-blue-700 text-white font-bold text-sm"
                  >
                    {loading ? 'Memeriksa...' : 'Masuk Portal Orang Tua'}
                  </button>
                </form>
              )}

              {loginTab === 'staff' && (
                <form onSubmit={handleStaffLogin} className="space-y-3.5 text-xs">
                  <div>
                    <label htmlFor="staff-login-id" className="block font-bold text-slate-700 mb-1">
                      ID Login (NIP / NPSN / NUPTK) *
                    </label>
                    <input
                      id="staff-login-id"
                      type="text"
                      required
                      value={staffLoginId}
                      onChange={(e) => setStaffLoginId(e.target.value)}
                      placeholder="NIP, NPSN, atau NUPTK"
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="staff-login-pin" className="block font-bold text-slate-700 mb-1">PIN Keamanan *</label>
                    <input
                      id="staff-login-pin"
                      type="password"
                      required
                      value={staffPin}
                      onChange={(e) => setStaffPin(e.target.value)}
                      placeholder="••••••"
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 font-mono text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 rounded-xl bg-[#1868DB] hover:bg-blue-700 text-white font-bold text-sm"
                  >
                    {loading ? 'Memverifikasi...' : 'Masuk Ruang Pendidik'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL UBAH PASSWORD MURID */}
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
                <label className="block font-bold text-slate-700 mb-1">Kata sandi lama *</label>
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
                  className="px-4 py-2 rounded-xl bg-[#1868DB] text-white font-bold"
                >
                  Simpan Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI KELUAR AKUN */}
      {logoutConfirmOpen && isAuthenticated && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-2xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="logout-confirm-title"
        >
          <div className="bg-white w-full max-w-sm rounded-3xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 bg-rose-50/70 flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-700 font-extrabold text-sm">
                <LogOut className="w-4 h-4" />
                <h3 id="logout-confirm-title" className="text-sm font-extrabold">
                  Konfirmasi Keluar Akun
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLogoutConfirmOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
                aria-label="Tutup konfirmasi keluar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs text-slate-700">
              <p className="leading-relaxed">
                Apakah Anda yakin ingin keluar dari sesi{' '}
                <strong className="text-slate-900">{activeUserName}</strong>?
              </p>
              {activeOfficialExam && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2 text-xs">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                  <span>
                    Perhatian: Sesi Tes Resmi sedang berlangsung ({activeOfficialExam.mapel}). Progres yang belum dikirim tidak akan tersimpan jika Anda keluar sekarang.
                  </span>
                </div>
              )}
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setLogoutConfirmOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 font-bold text-slate-600"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold inline-flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Ya, Keluar</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
