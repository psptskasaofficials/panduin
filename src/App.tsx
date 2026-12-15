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
import { Dialog } from './components/Dialog';
import { Toaster } from './components/Toast';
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
import { StudentExamPortal } from './components/StudentExamPortal';
import { V11StudentDiagnosticPortal } from './components/V11StudentDiagnosticPortal';
import { MicroDrillPortal } from './components/MicroDrillPortal';
import { FocusMaterialView } from './components/FocusMaterialView';
import { ParentDashboard } from './components/ParentDashboard';
import { StudentIndependentPractice } from './components/StudentIndependentPractice';

const StaffHierarchyDashboard = React.lazy(() =>
  import('./components/StaffHierarchyDashboard').then((m) => ({
    default: m.StaffHierarchyDashboard,
  }))
);

const CuratorPortal = React.lazy(() =>
  import('./components/CuratorPortal').then((m) => ({ default: m.CuratorPortal }))
);

type ActiveRoleTab = 'student' | 'parent' | 'staff';
type StudentMenuTab = 'tes' | 'latihan' | 'drill' | 'fokus' | 'riwayat';

const AUTH_STORAGE_KEY = 'pandu_tka_auth_v1';
const STUDENT_SESSION_STORAGE_KEY = 'pandu_tka_student_session_v1';
const STUDENT_MENU_KEY = 'pandu_tka_student_menu_v1';
const V11_DIAGNOSTIC_UI_ENABLED = import.meta.env.VITE_PANDU_TKA_V1_1_DIAGNOSTIC_UI === 'true';

interface StoredAuthPayload {
  role: ActiveRoleTab;
  studentData?: any;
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
    // Parent dashboard data can contain private student details; keep the entire
    // parent session memory-only and require sign-in again after a page reload.
    return null;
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

interface StoredStudentSession {
  token: string;
  expiresAt: string;
}

function readStoredStudentSession(): StoredStudentSession | null {
  try {
    const raw = window.sessionStorage.getItem(STUDENT_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.token !== 'string' || !/^[a-f0-9]{64}$/i.test(parsed.token) ||
        typeof parsed?.expiresAt !== 'string' || !Number.isFinite(Date.parse(parsed.expiresAt))) {
      return null;
    }
    return { token: parsed.token, expiresAt: parsed.expiresAt };
  } catch {
    return null;
  }
}

function writeStoredStudentSession(token: string | null, expiresAt: string | null) {
  try {
    if (!token || !/^[a-f0-9]{64}$/i.test(token) || !expiresAt || !Number.isFinite(Date.parse(expiresAt))) {
      window.sessionStorage.removeItem(STUDENT_SESSION_STORAGE_KEY);
      return;
    }
    window.sessionStorage.setItem(STUDENT_SESSION_STORAGE_KEY, JSON.stringify({ token, expiresAt }));
  } catch {
    // A storage failure must not turn a successful login into a client crash.
  }
}

function clearStoredStudentSession() {
  try {
    window.sessionStorage.removeItem(STUDENT_SESSION_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function App() {
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [slideIndex, setSlideIndex] = useState(0);
  const [serviceSearch, setServiceSearch] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);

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
  // Form Login Staf
  const [staffLoginId, setStaffLoginId] = useState('');
  const [staffPin, setStaffPin] = useState('');

  // Restore the cached profile only after the server confirms its opaque login session.
  const [studentData, setStudentData] = useState<{
    student: any;
    school: any;
    sessions: any[];
    drill_summary: { total_attempts?: number; correct_attempts?: number; total_stars?: number };
    activePassword?: string;
  } | null>(null);
  const [studentSessionRestoring, setStudentSessionRestoring] = useState(() => readStoredAuth()?.role === 'student');
  const [parentSession, setParentSession] = useState<any | null>(null);
  const [parentSessionRestoring, setParentSessionRestoring] = useState(true);
  const [staffSession, setStaffSession] = useState<any | null>(null);
  const [staffSessionRestoring, setStaffSessionRestoring] = useState(true);
  // The opaque token is tab-scoped: it survives refreshes, but is cleared when the tab session ends.
  const [studentSessionToken, setStudentSessionToken] = useState<string | null>(() => readStoredStudentSession()?.token || null);
  const [studentSessionExpiresAt, setStudentSessionExpiresAt] = useState<string | null>(() => readStoredStudentSession()?.expiresAt || null);
  // Navigasi Menu Murid (Menu Test, Latihan Mandiri, Drill, Materi Fokus, Exit)
  const [studentMenu, setStudentMenuState] = useState<StudentMenuTab>(() => {
    try {
      const p = new URLSearchParams(window.location.search).get('portal');
      if (p === 'latihan') return 'latihan';
      const saved = window.localStorage.getItem(STUDENT_MENU_KEY);
      if (saved === 'tes' || saved === 'latihan' || saved === 'drill' || saved === 'fokus' || saved === 'riwayat') return saved;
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
  const [legacyExamHistory, setLegacyExamHistory] = useState<any[]>([]);
  const [legacyHistoryLoading, setLegacyHistoryLoading] = useState(false);
  const [legacyHistoryError, setLegacyHistoryError] = useState<string | null>(null);

  useEffect(() => {
    if (studentMenu !== 'riwayat') return;
    if (!studentSessionToken) {
      setLegacyHistoryError('Sesi murid tidak tersedia. Silakan masuk kembali untuk melihat riwayat.');
      setLegacyExamHistory([]);
      return;
    }
    let cancelled = false;
    setLegacyHistoryLoading(true);
    setLegacyHistoryError(null);
    void supabase.rpc('student_get_legacy_exam_history', {
      p_student_session_token: studentSessionToken,
    }).then(({ data, error }) => {
      if (cancelled) return;
      if (error || !data?.success) {
        setLegacyHistoryError(data?.message || toUserFacingError(error, 'Riwayat ujian lama belum dapat dimuat.'));
        setLegacyExamHistory([]);
        return;
      }
      setLegacyExamHistory(Array.isArray(data.sessions) ? data.sessions : []);
    }).catch((error: any) => {
      if (!cancelled) {
        setLegacyHistoryError(toUserFacingError(error, 'Riwayat ujian lama belum dapat dimuat.'));
        setLegacyExamHistory([]);
      }
    }).finally(() => {
      if (!cancelled) setLegacyHistoryLoading(false);
    });
    return () => { cancelled = true; };
  }, [studentMenu, studentSessionToken]);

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
            subtitle: 'Dasbor Admin, Korwil, Kepala Sekolah, Guru, dan Buku Penghubung Orang Tua.',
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
          subtitle: 'Dasbor Admin, Korwil, Kepala Sekolah, Guru, dan Buku Penghubung Orang Tua.',
          cta_label: 'Cek selengkapnya',
          target_role: 'staff',
          theme_style: 'deep_blue',
        },
      ]);
    }
  };

  useEffect(() => {
    loadAnnouncements();

    let cancelled = false;
    void fetch('/api/parent-session', { method: 'GET', credentials: 'same-origin', headers: { Accept: 'application/json' } })
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (!response.ok || payload?.success !== true || !payload?.parentSession?.student) return;
        if (!cancelled) setParentSession(payload.parentSession);
      })
      .catch(() => { /* Keep the browser cookie when the service is temporarily unavailable. */ })
      .finally(() => { if (!cancelled) setParentSessionRestoring(false); });

    void fetch('/api/staff-session', { method: 'GET', credentials: 'same-origin', headers: { Accept: 'application/json' } })
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (!response.ok || payload?.success !== true || !payload?.staff?.id || !payload?.session_token) return;
        if (!cancelled) setStaffSession({ staff: payload.staff, school: payload.school || null, session_token: payload.session_token, session_expires_at: payload.session_expires_at || null });
      })
      .catch(() => { /* Temporary network failure must not erase the server cookie. */ })
      .finally(() => { if (!cancelled) setStaffSessionRestoring(false); });

    const stored = readStoredAuth();
    if (!stored) {
      setStudentSessionRestoring(false);
      return () => { cancelled = true; };
    }

    if (stored.role === 'staff') {
      // Legacy staff PINs and bearer tokens were persisted by older builds.
      // Remove the entire legacy payload; staff sessions are memory-only.
      writeStoredAuth(null);
      setStaffSession(null);
      setStudentSessionRestoring(false);
      return () => { cancelled = true; };
    }

    if (stored.role !== 'student' || !stored.studentData?.student?.nisn) {
      setStudentSessionRestoring(false);
      return () => { cancelled = true; };
    }

    const savedSession = readStoredStudentSession();
    const savedExpiry = savedSession?.expiresAt ? Date.parse(savedSession.expiresAt) : 0;
    if (!savedSession?.token || !Number.isFinite(savedExpiry) || savedExpiry <= Date.now()) {
      clearStoredStudentSession();
      writeStoredAuth(null);
      setStudentSessionToken(null);
      setStudentSessionExpiresAt(null);
      setErrorMsg('Sesi login murid telah berakhir. Silakan masuk kembali.');
      setLoginTab('student');
      setLoginModalOpen(true);
      setStudentSessionRestoring(false);
      return;
    }

    void supabase.functions.invoke('pandu-tka-v1-1-assessment', {
      body: {
        action: 'validate_student_session',
        nisn: String(stored.studentData.student.nisn),
        studentSessionToken: savedSession.token,
      },
    }).then(({ data, error }) => {
      if (cancelled) return;
      if (error) throw error;
      if (data?.success === true && String(data.student_id) === String(stored.studentData.student.id)) {
        setStudentData(stored.studentData);
        setStudentSessionToken(savedSession.token);
        const verifiedExpiry = typeof data.expires_at === 'string' ? data.expires_at : savedSession.expiresAt;
        setStudentSessionExpiresAt(verifiedExpiry);
        writeStoredStudentSession(savedSession.token, verifiedExpiry);
        return;
      }

      clearStoredStudentSession();
      writeStoredAuth(null);
      setStudentSessionToken(null);
      setStudentSessionExpiresAt(null);
      setErrorMsg(data?.message || 'Sesi login murid tidak valid. Silakan masuk kembali.');
      setLoginTab('student');
      setLoginModalOpen(true);
    }).catch(() => {
      if (cancelled) return;
      // Keep the cached session for retry; a temporary network error is not a logout.
      setErrorMsg('Sesi murid belum dapat diverifikasi karena koneksi layanan terganggu. Periksa koneksi lalu muat ulang halaman.');
      setLoginTab('student');
      setLoginModalOpen(true);
    }).finally(() => {
      if (!cancelled) setStudentSessionRestoring(false);
    });

    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (curatorPortalOpen) return;
    const base = 'PANDU TKA Pacitan';
    if (studentData) {
      document.title = `Portal Murid • ${base}`;
    } else if (parentSession) {
      document.title = `Buku Penghubung Orang Tua • ${base}`;
    } else if (staffSession) {
      document.title = `Ruang Pendidik & Korwil • ${base}`;
    } else {
      document.title = `${base} — Pemetaan & Pendampingan Belajar`;
    }
  }, [studentData, parentSession, staffSession, curatorPortalOpen]);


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
      const nextSessionToken = typeof data.student_session_token === 'string' ? data.student_session_token : null;
      const nextSessionExpiry = typeof data.student_session_expires_at === 'string' ? data.student_session_expires_at : null;
      setStudentSessionToken(nextSessionToken);
      setStudentSessionExpiresAt(nextSessionExpiry);
      writeStoredStudentSession(nextSessionToken, nextSessionExpiry);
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
        const nextSessionToken = typeof data.student_session_token === 'string' ? data.student_session_token : null;
        const nextSessionExpiry = typeof data.student_session_expires_at === 'string' ? data.student_session_expires_at : null;
        setStudentSessionToken(nextSessionToken);
        setStudentSessionExpiresAt(nextSessionExpiry);
        writeStoredStudentSession(nextSessionToken, nextSessionExpiry);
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
    if (!studentSessionToken) {
      setPassFeedback({ type: 'err', text: 'Sesi murid tidak tersedia atau telah berakhir. Silakan keluar dan masuk kembali sebelum mengubah kata sandi.' });
      return;
    }
    setPassFeedback(null);
    const { data, error } = await supabase.rpc('student_change_password', {
      p_student_session_token: studentSessionToken,
      p_old_password: oldPass,
      p_new_password: newPass,
    });
    if (error) {
      setPassFeedback({ type: 'err', text: toUserFacingError(error, 'Kata sandi gagal diubah. Silakan coba kembali.') });
      return;
    }
    if (!data?.success) {
      setPassFeedback({ type: 'err', text: data.message });
      return;
    }
    const updatedStudent = { ...studentData, activePassword: newPass.trim() };
    setStudentData(updatedStudent);
    setStudentSessionToken(null);
    setStudentSessionExpiresAt(null);
    clearStoredStudentSession(); // Password changes revoke all existing sessions.
    writeStoredAuth({ role: 'student', studentData: updatedStudent });
    setPassFeedback({ type: 'ok', text: data.message || 'Password murid berhasil diperbarui. Silakan masuk kembali.' });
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
        const refreshedExpiry = typeof refreshedLogin.student_session_expires_at === 'string' ? refreshedLogin.student_session_expires_at : null;
        setStudentSessionToken(currentStudentSessionToken);
        setStudentSessionExpiresAt(refreshedExpiry);
        writeStoredStudentSession(currentStudentSessionToken, refreshedExpiry);
      }

      const { data, error } = await supabase.functions.invoke('pandu-tka-v1-1-assessment', {
        body: {
          action: 'verify_exam_token',
          nisn: studentData.student.nisn,
          studentSessionToken: currentStudentSessionToken,
          examToken: cleanToken,
          mapel: effectiveSelectedMapel,
        },
      });
      if (error) throw error;
      if (!data?.success) {
        setErrorMsg(
          data?.message ||
            'Token tidak valid, belum memasuki masa berlaku, atau tidak sesuai jadwal KS/Guru.'
        );
        return;
      }

      // Batasi 1 kali per periode jadwal (schedule_id / cycle_id) jika server mengembalikan schedule_id.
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

      setActiveOfficialExam({
        mapel: effectiveSelectedMapel,
        tokenCode: cleanToken,
      });
    } catch (err: any) {
      setErrorMsg(toUserFacingError(err, 'Gagal memverifikasi token ujian. Silakan coba kembali.'));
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

      const response = await fetch('/api/parent-session', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ nisn: cleanNisn, accessCode: cleanCode }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success || !data?.parentSession?.student) {
        setErrorMsg(
          data?.message ||
            'Kombinasi NISN Murid dan Kode Akses Wali tidak sesuai. Periksa kembali kartu akses dari Guru.'
        );
        return;
      }

      setParentSession(data.parentSession);
      setParentNisnInput('');
      setParentCodeInput('');
      writeStoredAuth(null);
      setLoginModalOpen(false);
    } catch (err: any) {
      setErrorMsg(toUserFacingError(err, 'Gagal masuk ke portal orang tua. Silakan periksa data masuk dan coba lagi.'));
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
      const response = await fetch('/api/staff-session', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ loginId: cleanLoginId, pin: cleanPin }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.success) {
        setErrorMsg(toUserFacingError(data?.message, 'ID Login atau PIN tidak sesuai.'));
        return;
      }

      const nextStaff = {
        staff: data.staff,
        school: data.school || null,
        session_token: data.session_token,
        session_expires_at: data.session_expires_at,
      };
      // Admin always lands on the PANDU TKA Admin dashboard after a fresh login.
      // Do not restore a previously opened V1.1 question-review subtab from localStorage.
      if (data.staff?.role === 'super_admin' && data.staff?.id) {
        try {
          window.localStorage.removeItem(`pandu_tka_staff_tab_${data.staff.id}`);
        } catch {
          // Ignore storage errors; the dashboard still defaults to its master tab.
        }
      }
      // The opaque session is held in an HttpOnly cookie by the Pages Function;
      // only its in-memory copy is exposed to existing staff RPC call sites.
      setStaffSession(nextStaff);
      writeStoredAuth(null);
      setLoginModalOpen(false);
    } catch (err: any) {
      setErrorMsg(toUserFacingError(err, 'Gagal memverifikasi akun pendidik. Silakan periksa ID Login dan PIN.'));
    } finally {
      setLoading(false);
    }
  };

  const requestLogout = () => {
    setProfileMenuOpen(false);
    setLogoutConfirmOpen(true);
  };

  const handleLogout = async () => {
    const staffToken = staffSession?.session_token;
    let staffRevokeFailed = false;
    let parentRevokeFailed = false;

    try {
      if (staffToken) {
        const response = await fetch('/api/staff-session', {
          method: 'DELETE',
          credentials: 'same-origin',
          headers: { Accept: 'application/json' },
        });
        staffRevokeFailed = !response.ok;
      }
      if (parentSession) {
        const response = await fetch('/api/parent-session', {
          method: 'DELETE',
          credentials: 'same-origin',
          headers: { Accept: 'application/json' },
        });
        parentRevokeFailed = !response.ok;
      }
    } catch {
      staffRevokeFailed = Boolean(staffToken);
      parentRevokeFailed = Boolean(parentSession);
    } finally {
      // Always clear local state, even if the server cannot be reached.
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
      clearStoredStudentSession();
      setStudentData(null);
      setParentSession(null);
      setStaffSession(null);
      setActiveOfficialExam(null);
      setErrorMsg(
        staffRevokeFailed || parentRevokeFailed
          ? 'Sesi lokal telah ditutup, tetapi pencabutan sesi server belum terkonfirmasi. Silakan masuk kembali dan hubungi Admin jika masalah berulang.'
          : null,
      );
      setTokenInput('');
      setProfileMenuOpen(false);
      setLogoutConfirmOpen(false);
      loadAnnouncements();
    }
  };

  const isAuthenticated = Boolean((studentData && !studentSessionRestoring) || (parentSession && !parentSessionRestoring) || staffSession);
  // ROUTING BERBASIS HASH (deep link, back/forward, share link):
  // #/  -> landing, #/murid -> portal murid, #/wali -> buku wali, #/guru -> ruang pendidik, #/kurator -> studio kurator
  const parseHashTarget = (): 'landing' | 'murid' | 'wali' | 'guru' | 'kurator' | null => {
    const h = window.location.hash.replace(/^#\/?/, '').trim();
    if (h === 'kurator') return 'kurator';
    if (h === 'murid') return 'murid';
    if (h === 'wali') return 'wali';
    if (h === 'guru') return 'guru';
    if (h === '' || h === 'landing') return 'landing';
    return null;
  };

  useEffect(() => {
    const onHashChange = () => {
      if (studentSessionRestoring || parentSessionRestoring || staffSessionRestoring) return;
      const target = parseHashTarget();
      if (target === 'kurator') {
        setCuratorPortalOpen(true);
      } else if (target === 'murid') {
        if (!isAuthenticated) openLoginWithRole('student');
      } else if (target === 'wali') {
        if (!isAuthenticated) openLoginWithRole('parent');
      } else if (target === 'guru') {
        if (!isAuthenticated) openLoginWithRole('staff');
      }
    };
    onHashChange();
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [isAuthenticated, studentSessionRestoring, parentSessionRestoring, staffSessionRestoring]);

  useEffect(() => {
    const target: 'landing' | 'murid' | 'wali' | 'guru' | 'kurator' =
      curatorPortalOpen
        ? 'kurator'
        : isAuthenticated
          ? studentData
            ? 'murid'
            : parentSession
              ? 'wali'
              : 'guru'
          : (parseHashTarget() ?? 'landing');
    const expected = target === 'landing' ? '#/' : `#/${target}`;
    if (window.location.hash !== expected) {
      window.history.replaceState(null, '', expected);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [curatorPortalOpen, isAuthenticated, studentData, parentSession, staffSession]);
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
    ? `NISN: ${parentStudent?.nisn || '-'}`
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
      title: 'Ruang Pendidik & Korwil',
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
      <React.Suspense
        fallback={
          <div className="min-h-screen grid place-items-center bg-[#F5F7FA] text-sm text-slate-500">
            Memuat Studio Kurator…
          </div>
        }
      >
        <CuratorPortal
          initialNpsn={curatorInitialNpsn}
          initialAuthorName={staffSession?.staff?.nama_lengkap || ''}
          onBackToMain={() => setCuratorPortalOpen(false)}
        />
      </React.Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-slate-900 flex flex-col pb-24 md:pb-0 font-sans">
      <a
        href="#layanan"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:px-4 focus:py-2.5 focus:rounded-xl focus:bg-white focus:text-[#1868DB] focus:font-bold focus:text-sm focus:shadow-xl"
      >
        Lewati ke konten utama
      </a>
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
              <span className="text-[10px] text-blue-100 hidden sm:block">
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
              onClick={() => setNotificationsOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={notificationsOpen}
              className="hidden md:inline-flex items-center gap-1.5 text-white/95 hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-white/10 transition"
            >
              <Bell className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Pemberitahuan</span>
            </button>

              </>
            )}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((o) => !o)}
                aria-haspopup="menu"
                aria-expanded={profileMenuOpen}
                aria-controls="profile-menu"
                aria-label={isAuthenticated ? `Menu akun ${activeUserName}` : 'Masuk ke layanan'}
                className="inline-flex items-center gap-2 bg-white text-[#0B4EA2] hover:bg-blue-50 px-2.5 sm:px-3 py-1.5 rounded-full border border-white/70 shadow-2xs transition"
              >
                <span className="w-6 h-6 rounded-full bg-amber-400 text-slate-900 flex items-center justify-center font-extrabold text-[11px]">
                  {isAuthenticated ? activeUserName.charAt(0).toUpperCase() : <User className="w-3.5 h-3.5" />}
                </span>
                <span className="hidden sm:inline max-w-[130px] truncate">
                  {isAuthenticated ? activeUserName : 'Masuk'}
                </span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              {profileMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10 cursor-default"
                    aria-hidden="true"
                    onClick={() => setProfileMenuOpen(false)}
                  />
                  <div
                    id="profile-menu"
                    role="menu"
                    aria-label="Menu akun"
                    className="absolute right-0 mt-2 w-64 bg-white text-slate-800 rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-20"
                  >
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
                        role="menuitem"
                        className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-blue-50 font-bold text-slate-700 hover:text-[#1868DB] flex items-center gap-2"
                      >
                        <GraduationCap className="w-4 h-4 text-[#1868DB]" />
                        <span>Masuk sebagai Murid (NISN)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openLoginWithRole('parent')}
                        role="menuitem"
                        className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-emerald-50 font-bold text-slate-700 hover:text-emerald-700 flex items-center gap-2"
                      >
                        <Users className="w-4 h-4 text-emerald-600" />
                        <span>Masuk sebagai Orang Tua</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openLoginWithRole('staff')}
                        role="menuitem"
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
                          role="menuitem"
                          className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-slate-50 font-semibold text-slate-700"
                        >
                          Ubah Password Murid
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={requestLogout}
                        role="menuitem"
                        className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-rose-50 font-bold text-rose-600 flex items-center gap-2"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Keluar</span>
                      </button>
                    </div>
                  )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* SEARCH BAR LAYANAN TUNGGAL ALA RUANG GTK (TANPA TOMBOL MASUK DI SAMPINGNYA) */}
        {!isAuthenticated && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-5 pt-1">
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                document.getElementById('layanan')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="flex items-center bg-white rounded-xl overflow-hidden shadow-2xs border border-blue-400/30"
            >
              <label htmlFor="service-search" className="sr-only">
                Cari layanan PANDU TKA
              </label>
              <input
                id="service-search"
                type="search"
                value={serviceSearch}
                onChange={(e) => setServiceSearch(e.target.value)}
                placeholder="Cari Layanan.."
                className="flex-1 min-w-0 px-4 py-3 text-sm text-slate-800 placeholder:text-slate-500 focus:outline-none"
              />
              {serviceSearch && (
                <button
                  type="button"
                  onClick={() => setServiceSearch('')}
                  className="px-3 py-3 text-slate-400 hover:text-slate-700"
                  aria-label="Hapus kata pencarian"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="submit"
                className="px-4 py-3 text-[#1868DB] hover:bg-blue-50 border-l border-slate-100"
                aria-label="Cari layanan"
              >
                <Search className="w-4 h-4" />
              </button>
            </form>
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
              <div className="flex items-center justify-center gap-1 mt-2">
                {announcements.map((_, i) => {
                  const active = slideIndex % announcements.length === i;
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setSlideIndex(i)}
                      className="w-11 h-11 flex items-center justify-center"
                      aria-label={`Tampilkan pengumuman ${i + 1} dari ${announcements.length}`}
                      aria-current={active ? 'true' : undefined}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-2 rounded-full transition-all ${
                          active ? 'w-5 bg-[#1868DB]' : 'w-2 bg-slate-300'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* KONTEN UTAMA */}
      <main
        id="layanan"
        tabIndex={-1}
        className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-4 sm:py-6 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-6 focus:outline-none"
      >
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

              {servicesList.length === 0 ? (
                <div role="status" className="px-5 py-10 text-center">
                  <Search className="w-8 h-8 text-slate-300 mx-auto mb-2" aria-hidden="true" />
                  <p className="font-bold text-sm text-slate-800">
                    Layanan “{serviceSearch.trim()}” tidak ditemukan
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Coba kata kunci lain seperti “murid”, “orang tua”, “guru”, atau “bank soal”.
                  </p>
                  <button
                    type="button"
                    onClick={() => setServiceSearch('')}
                    className="mt-3 px-3.5 py-2 rounded-xl bg-[#1868DB] text-white text-xs font-bold hover:bg-blue-700"
                  >
                    Tampilkan semua layanan
                  </button>
                </div>
              ) : (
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
                            <IconComp className="w-5 h-5" aria-hidden="true" />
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
                        <ChevronRight
                          className="w-4 h-4 text-slate-400 group-hover:text-[#1868DB] shrink-0"
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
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
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700"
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
                        className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border text-xs font-bold transition ${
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
              <div className="hidden md:grid bg-white p-1.5 rounded-2xl border border-slate-200 shadow-2xs grid-cols-6 gap-1.5">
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
                  aria-current={studentMenu === 'latihan' ? 'page' : undefined}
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
                  aria-current={studentMenu === 'drill' ? 'page' : undefined}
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
                  aria-current={studentMenu === 'fokus' ? 'page' : undefined}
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
                  aria-current={studentMenu === 'riwayat' ? 'page' : undefined}
                  onClick={() => {
                    setStudentMenu('riwayat');
                    setErrorMsg(null);
                  }}
                  className={'py-3 px-3 rounded-xl text-xs lg:text-sm font-extrabold flex items-center justify-center gap-2 transition ' + (studentMenu === 'riwayat' ? 'bg-sky-600 text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-50')}
                >
                  <History className="w-4 h-4 shrink-0" />
                  <span>Riwayat Ujian</span>
                </button>

                <button
                  type="button"
                  onClick={requestLogout}
                  className="py-3 px-3 rounded-xl text-xs lg:text-sm font-extrabold flex items-center justify-center gap-2 text-rose-600 hover:bg-rose-50 transition"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span>Keluar</span>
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
                      <div
                        role="alert"
                        className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2"
                      >
                        <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" aria-hidden="true" />
                        <span>{errorMsg}</span>
                      </div>
                    )}

                    <form onSubmit={handleStartOfficialExam} className="space-y-4 text-xs">
                      <div>
                        <span id="mapel-label" className="block font-bold text-slate-700 mb-2">
                          1. Pilih Mata Uji TKA *
                        </span>
                        <div
                          role="group"
                          aria-labelledby="mapel-label"
                          className={`grid grid-cols-1 ${hideEnglishForStudent ? 'sm:grid-cols-2' : 'sm:grid-cols-3'} gap-3`}
                        >
                          <button
                            type="button"
                            aria-pressed={effectiveSelectedMapel === 'Bahasa Indonesia'}
                            onClick={() => setSelectedMapel('Bahasa Indonesia')}
                            className={`p-3.5 rounded-xl border text-left transition flex items-center gap-2.5 ${
                              effectiveSelectedMapel === 'Bahasa Indonesia'
                                ? 'border-[#1868DB] bg-blue-50/70 text-[#1868DB] font-extrabold'
                                : 'border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold'
                            }`}
                          >
                            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Bahasa Indonesia</span>
                          </button>

                          <button
                            type="button"
                            aria-pressed={effectiveSelectedMapel === 'Matematika'}
                            onClick={() => setSelectedMapel('Matematika')}
                            className={`p-3.5 rounded-xl border text-left transition flex items-center gap-2.5 ${
                              effectiveSelectedMapel === 'Matematika'
                                ? 'border-[#1868DB] bg-blue-50/70 text-[#1868DB] font-extrabold'
                                : 'border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold'
                            }`}
                          >
                            <Calculator className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Matematika</span>
                          </button>

                          {!hideEnglishForStudent && (
                            <button
                              type="button"
                              aria-pressed={effectiveSelectedMapel === 'Bahasa Inggris'}
                              onClick={() => setSelectedMapel('Bahasa Inggris')}
                              className={`p-3.5 rounded-xl border text-left transition flex items-center gap-2.5 ${
                                effectiveSelectedMapel === 'Bahasa Inggris'
                                  ? 'border-[#1868DB] bg-blue-50/70 text-[#1868DB] font-extrabold'
                                  : 'border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold'
                              }`}
                            >
                              <Languages className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>Bahasa Inggris</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div>
                        <label htmlFor="exam-token" className="block font-bold text-slate-700 mb-1.5">
                          2. Masukkan Kode Token Resmi dari Guru *
                        </label>
                        <input
                          id="exam-token"
                          name="exam-token"
                          type="text"
                          required
                          autoComplete="one-time-code"
                          value={tokenInput}
                          onChange={(e) => setTokenInput(e.target.value.toUpperCase())}
                          placeholder="Contoh: TKA-07892"
                          className="w-full border border-slate-300 rounded-xl px-4 py-3 font-mono font-extrabold text-base tracking-widest uppercase focus:outline-none focus:border-[#1868DB]"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={verifyingToken}
                        className="w-full py-3 rounded-xl bg-[#1868DB] hover:bg-blue-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-2xs transition disabled:opacity-60"
                      >
                        <span>{verifyingToken ? 'Memverifikasi Token...' : 'Mulai Tes Sekarang'}</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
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
                        studentName={studentData.student?.nama_siswa || studentData.student?.nama_lengkap}
                        studentClass={studentData.student?.kelas}
                        onClose={() => setActiveOfficialExam(null)}
                      />
                    ) : (
                      <StudentExamPortal
                        student={studentData.student}
                        studentSessionToken={studentSessionToken}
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
                  studentSessionToken={studentSessionToken}
                  schoolJenjang={studentData.school?.jenjang}
                  initialMapel={drillInitialMapel}
                  onDrillComplete={(summary) => {
                    setStudentData((current) => current ? {
                      ...current,
                      drill_summary: {
                        total_attempts: (current.drill_summary?.total_attempts || 0) + summary.total_attempts,
                        correct_attempts: (current.drill_summary?.correct_attempts || 0) + summary.correct_attempts,
                        total_stars: (current.drill_summary?.total_stars || 0) + summary.total_stars,
                      },
                    } : current)}
                  }
                />
              </div>
            )}

            {studentMenu === 'riwayat' && (() => {
              const currentSessions = (studentData.sessions || []).map((session: any) => ({
                ...session,
                origin: session.origin || 'V1.2',
                is_historical: false,
              }));
              const combinedHistory = [...legacyExamHistory, ...currentSessions]
                .filter((session: any) => !hideEnglishForStudent || !isEnglishMapel(session?.mapel))
                .sort((a: any, b: any) => {
                  const aTime = Date.parse(a.completed_at || '');
                  const bTime = Date.parse(b.completed_at || '');
                  return (Number.isFinite(bTime) ? bTime : 0) - (Number.isFinite(aTime) ? aTime : 0);
                });
              return (
                <section className="bg-white rounded-2xl border border-slate-200 shadow-2xs p-4 sm:p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-extrabold text-base text-slate-900 flex items-center gap-2">
                        <History className="w-5 h-5 text-[#1868DB]" />
                        Riwayat Ujian
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        Arsip ujian V1 dan hasil ujian V1.2 ditampilkan terpisah dari sesi yang sedang berlangsung.
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-blue-50 text-[#1868DB] px-2.5 py-1 text-xs font-extrabold">
                      {combinedHistory.length} ujian
                    </span>
                  </div>
                  {legacyHistoryLoading && <div className="py-6 text-center text-sm text-slate-500">Memuat arsip ujian...</div>}
                  {legacyHistoryError && (
                    <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
                      {legacyHistoryError}
                    </div>
                  )}
                  {!legacyHistoryLoading && !legacyHistoryError && combinedHistory.length === 0 && (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
                      <History className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      <p className="text-sm font-bold text-slate-700">Belum ada riwayat ujian</p>
                      <p className="text-xs text-slate-500 mt-1">Hasil ujian yang sudah selesai akan muncul di halaman ini.</p>
                    </div>
                  )}
                  <div className="space-y-2.5">
                    {combinedHistory.map((session: any, index: number) => {
                      const answers = Array.isArray(session.answers_detail) ? session.answers_detail : [];
                      const score = session.score_percentage ?? session.score;
                      const completedAt = session.completed_at ? new Date(session.completed_at) : null;
                      const dateLabel = completedAt && Number.isFinite(completedAt.getTime())
                        ? completedAt.toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })
                        : 'Tanggal tidak tersedia';
                      return (
                        <details key={(session.origin || 'exam') + '-' + (session.id || session.source_session_id || index)} className="rounded-xl border border-slate-200 bg-white">
                          <summary className="list-none cursor-pointer p-3.5 flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-extrabold text-sm text-slate-900">{session.mapel || 'Ujian'}</span>
                                <span className={'rounded-full px-2 py-0.5 text-[10px] font-extrabold ' + (session.is_historical ? 'bg-slate-100 text-slate-600' : 'bg-blue-50 text-blue-700')}>{session.origin || 'V1.2'}</span>
                              </div>
                              <p className="text-xs text-slate-500 mt-1">{dateLabel}</p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="font-extrabold text-base text-[#1868DB]">{score !== null && score !== undefined ? String(score) + '%' : '—'}</p>
                              <p className="text-[10px] text-slate-500">{answers.length} butir</p>
                            </div>
                          </summary>
                          <div className="border-t border-slate-100 p-3.5 space-y-3">
                            <div className="flex flex-wrap gap-2 text-xs">
                              {session.determined_level && <span className="rounded-lg bg-indigo-50 text-indigo-700 px-2.5 py-1">Level: {session.determined_level}</span>}
                              {session.student_class && <span className="rounded-lg bg-slate-100 text-slate-600 px-2.5 py-1">Kelas: {session.student_class}</span>}
                              {session.school_name && <span className="rounded-lg bg-slate-100 text-slate-600 px-2.5 py-1">{session.school_name}</span>}
                            </div>
                            {answers.length > 0 ? (
                              <div className="space-y-2">
                                <p className="text-xs font-extrabold text-slate-700">Rekam jawaban per butir</p>
                                {answers.map((answer: any, answerIndex: number) => (
                                  <div key={String(answer.question_id || answer.no || answerIndex)} className="rounded-lg bg-slate-50 border border-slate-100 p-2.5 flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                      <p className="text-xs font-bold text-slate-800">Butir {answer.no || answerIndex + 1}</p>
                                      <p className="text-[11px] text-slate-500 mt-0.5 break-words">{answer.competency || answer.sub_elemen || answer.elemen || 'Kompetensi belum dipetakan'}</p>
                                      {answer.user_answer !== null && answer.user_answer !== undefined && (
                                        <p className="text-[11px] text-slate-600 mt-1">Jawaban tersimpan: <span className="font-semibold">{String(answer.user_answer)}</span></p>
                                      )}
                                    </div>
                                    <span className={'shrink-0 rounded-md px-2 py-1 text-[10px] font-extrabold ' + (answer.is_correct === true ? 'bg-emerald-100 text-emerald-800' : answer.is_correct === false ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-600')}>
                                      {answer.is_correct === true ? 'Benar' : answer.is_correct === false ? 'Belum tepat' : 'Tersimpan'}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-xs text-slate-500">Rincian jawaban per butir tidak tersedia untuk sesi ini.</p>
                            )}
                            {session.is_historical && <p className="text-[10px] text-slate-400">Arsip historis V1. Data ini tidak dihitung sebagai sesi ujian aktif V1.2.</p>}
                          </div>
                        </details>
                      );
                    })}
                  </div>
                </section>
              );
            })()}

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
            onRefreshSession={(updatedData) => {
              setParentSession(updatedData);
            }}
          />
        )}

        {/* DASBOR PENDIDIK BERJENJANG */}
        {staffSession && (
          <React.Suspense
            fallback={
              <div className="p-10 text-center text-sm text-slate-500">Memuat ruang pendidik…</div>
            }
          >
            <StaffHierarchyDashboard
              staffSession={staffSession}
              onOpenCuratorPortal={(npsn) =>
                openCuratorPortal(npsn || staffSession?.school?.npsn || '')
              }
            />
          </React.Suspense>
        )}
      </main>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 shadow-[0_-2px_10px_rgba(0,0,0,0.05)] pb-[env(safe-area-inset-bottom)]">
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
          <div className="grid grid-cols-6 h-16 text-[10px] font-bold">
            <button
              type="button"
              aria-current={studentMenu === 'tes' ? 'page' : undefined}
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
              aria-current={studentMenu === 'latihan' ? 'page' : undefined}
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
              aria-current={studentMenu === 'drill' ? 'page' : undefined}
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
              aria-current={studentMenu === 'fokus' ? 'page' : undefined}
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
              aria-current={studentMenu === 'riwayat' ? 'page' : undefined}
              onClick={() => {
                setStudentMenu('riwayat');
                setActiveOfficialExam(null);
              }}
              className={'flex flex-col items-center justify-center gap-1 ' + (studentMenu === 'riwayat' ? 'text-sky-600' : 'text-slate-500')}
            >
              <History className="w-4 h-4" />
              <span className="truncate max-w-full px-0.5">Riwayat</span>
            </button>
            <button
              type="button"
              onClick={requestLogout}
              className="flex flex-col items-center justify-center gap-1 text-rose-600"
            >
              <LogOut className="w-4 h-4" />
              <span>Keluar</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 h-16 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="flex flex-col items-center justify-center gap-1 text-[#1868DB]"
            >
              <Home className="w-5 h-5" aria-hidden="true" />
              <span>Dasbor</span>
            </button>
            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              aria-haspopup="dialog"
              className="flex flex-col items-center justify-center gap-1 text-slate-600"
            >
              <Bell className="w-5 h-5" aria-hidden="true" />
              <span>Pemberitahuan</span>
            </button>
            {staffSession && (
              <button
                type="button"
                onClick={() => openCuratorPortal(staffSession?.school?.npsn || '')}
                className="flex flex-col items-center justify-center gap-1 text-emerald-700"
              >
                <FileCheck2 className="w-5 h-5" aria-hidden="true" />
                <span>Kurator</span>
              </button>
            )}
            <button
              type="button"
              onClick={requestLogout}
              className="flex flex-col items-center justify-center gap-1 text-rose-600"
            >
              <LogOut className="w-5 h-5" aria-hidden="true" />
              <span>Keluar</span>
            </button>
          </div>
        )}
      </nav>

      {/* MODAL POP-UP LOGIN TERPADU */}
      <Dialog
        open={loginModalOpen && !isAuthenticated}
        onClose={() => setLoginModalOpen(false)}
        labelledBy="login-dialog-title"
        align="sheet"
        className="max-w-md"
      >
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <h2 id="login-dialog-title" className="font-extrabold text-sm text-slate-900">
                Masuk Layanan PANDU TKA
              </h2>
              <button
                type="button"
                onClick={() => setLoginModalOpen(false)}
                aria-label="Tutup dialog masuk"
                className="p-2 -mr-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <div
                role="tablist"
                aria-label="Pilih jenis akun"
                className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-2xl text-xs font-bold"
              >
                <button
                  type="button"
                  role="tab"
                  id="login-tab-student"
                  aria-selected={loginTab === 'student'}
                  aria-controls="login-panel"
                  onClick={() => {
                    setLoginTab('student');
                    setErrorMsg(null);
                  }}
                  className={`py-2.5 px-2 rounded-xl flex items-center justify-center gap-1.5 transition ${
                    loginTab === 'student'
                      ? 'bg-white text-[#1868DB] shadow-2xs'
                      : 'text-slate-600'
                  }`}
                >
                  <GraduationCap className="w-4 h-4" aria-hidden="true" />
                  <span>Murid</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  id="login-tab-parent"
                  aria-selected={loginTab === 'parent'}
                  aria-controls="login-panel"
                  onClick={() => {
                    setLoginTab('parent');
                    setErrorMsg(null);
                  }}
                  className={`py-2.5 px-2 rounded-xl flex items-center justify-center gap-1.5 transition ${
                    loginTab === 'parent'
                      ? 'bg-white text-[#1868DB] shadow-2xs'
                      : 'text-slate-600'
                  }`}
                >
                  <Users className="w-4 h-4" aria-hidden="true" />
                  <span>Orang Tua</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  id="login-tab-staff"
                  aria-selected={loginTab === 'staff'}
                  aria-controls="login-panel"
                  onClick={() => {
                    setLoginTab('staff');
                    setErrorMsg(null);
                  }}
                  className={`py-2.5 px-2 rounded-xl flex items-center justify-center gap-1.5 transition ${
                    loginTab === 'staff'
                      ? 'bg-white text-[#1868DB] shadow-2xs'
                      : 'text-slate-600'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Pendidik</span>
                </button>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {loginTab === 'student' && (
                <form
                  id="login-panel"
                  role="tabpanel"
                  aria-labelledby="login-tab-student"
                  onSubmit={handleStudentLogin}
                  className="space-y-3.5 text-xs"
                >
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">NISN Murid *</label>
                    <input
                      type="text"
                      required
                      autoComplete="username"
                      inputMode="numeric"
                      value={nisnInput}
                      onChange={(e) => setNisnInput(e.target.value)}
                      placeholder="Masukkan 10 digit NISN"
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Password (Default NISN) *
                    </label>
                    <input
                      type="password"
                      required
                      autoComplete="current-password"
                      value={studentPassInput}
                      onChange={(e) => setStudentPassInput(e.target.value)}
                      placeholder="Ketik NISN Anda"
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 font-mono text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 rounded-xl bg-[#1868DB] hover:bg-blue-700 text-white font-bold text-sm disabled:opacity-60"
                  >
                    {loading ? 'Memeriksa...' : 'Masuk Portal Murid'}
                  </button>
                </form>
              )}

              {loginTab === 'parent' && (
                <form
                  id="login-panel"
                  role="tabpanel"
                  aria-labelledby="login-tab-parent"
                  onSubmit={handleParentLogin}
                  className="space-y-3.5 text-xs"
                >
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">NISN Murid *</label>
                    <input
                      type="text"
                      required
                      inputMode="numeric"
                      value={parentNisnInput}
                      onChange={(e) => setParentNisnInput(e.target.value)}
                      placeholder="Masukkan NISN anak (contoh: 0141234567)"
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Kode Akses Wali *</label>
                    <input
                      type="text"
                      required
                      autoComplete="one-time-code"
                      value={parentCodeInput}
                      onChange={(e) => setParentCodeInput(e.target.value)}
                      placeholder="Contoh: WALI26"
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 font-mono uppercase text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 rounded-xl bg-[#1868DB] hover:bg-blue-700 text-white font-bold text-sm disabled:opacity-60"
                  >
                    {loading ? 'Memeriksa...' : 'Masuk Portal Orang Tua'}
                  </button>
                </form>
              )}

              {loginTab === 'staff' && (
                <form
                  id="login-panel"
                  role="tabpanel"
                  aria-labelledby="login-tab-staff"
                  onSubmit={handleStaffLogin}
                  className="space-y-3.5 text-xs"
                >
                  <div>
                    <label htmlFor="staff-login-id" className="block font-bold text-slate-700 mb-1">
                      ID Login (NIP / NPSN / NUPTK) *
                    </label>
                    <input
                      type="text"
                      required
                      autoComplete="username"
                      value={staffLoginId}
                      onChange={(e) => setStaffLoginId(e.target.value)}
                      placeholder="NIP, NPSN, atau NUPTK"
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">PIN Keamanan *</label>
                    <input
                      type="password"
                      required
                      autoComplete="current-password"
                      value={staffPin}
                      onChange={(e) => setStaffPin(e.target.value)}
                      placeholder="••••••"
                      className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 font-mono text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3 rounded-xl bg-[#1868DB] hover:bg-blue-700 text-white font-bold text-sm disabled:opacity-60"
                  >
                    {loading ? 'Memverifikasi...' : 'Masuk Ruang Pendidik'}
                  </button>
                </form>
              )}
            </div>
      </Dialog>

      {/* MODAL UBAH PASSWORD MURID */}
      <Dialog
        open={showPassModal && Boolean(studentData)}
        onClose={() => setShowPassModal(false)}
        labelledBy="pass-dialog-title"
        className="max-w-sm rounded-2xl"
      >
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <h3 id="pass-dialog-title" className="font-extrabold text-sm text-slate-900">
                Ubah Password Murid
              </h3>
              <button
                type="button"
                onClick={() => setShowPassModal(false)}
                className="p-2 -mr-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60"
                aria-label="Tutup ubah password"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <form onSubmit={handleChangeStudentPassword} className="p-5 space-y-3 text-xs">
              {passFeedback && (
                <div
                  role={passFeedback.type === 'ok' ? 'status' : 'alert'}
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
                  id="old-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={oldPass}
                  onChange={(e) => setOldPass(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label htmlFor="new-password" className="block font-bold text-slate-700 mb-1">
                  Password Baru (Min. 4 karakter) *
                </label>
                <input
                  id="new-password"
                  type="password"
                  required
                  minLength={4}
                  autoComplete="new-password"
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
      </Dialog>

      {/* MODAL KONFIRMASI KELUAR AKUN */}
      <Dialog
        open={logoutConfirmOpen && isAuthenticated}
        onClose={() => setLogoutConfirmOpen(false)}
        labelledBy="logout-confirm-title"
        className="max-w-sm"
      >
            <div className="px-5 py-4 border-b border-slate-100 bg-rose-50/70 flex items-center justify-between">
              <div className="flex items-center gap-2 text-rose-700 font-extrabold text-sm">
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <h3 id="logout-confirm-title" className="text-sm font-extrabold">
                  Konfirmasi Keluar Akun
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLogoutConfirmOpen(false)}
                className="p-2 -mr-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60"
                aria-label="Tutup konfirmasi keluar"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 space-y-3 text-xs text-slate-700">
              <p className="leading-relaxed">
                Apakah Anda yakin ingin keluar dari sesi{' '}
                <strong className="text-slate-900">{activeUserName}</strong>?
              </p>
              {activeOfficialExam && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-2 text-[11px]">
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
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ya, Keluar</span>
                </button>
              </div>
            </div>
      </Dialog>
      {/* PANEL PEMBERITAHUAN */}
      <Dialog
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        labelledBy="notifications-title"
        className="max-w-lg"
      >
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
          <h3
            id="notifications-title"
            className="font-extrabold text-sm text-slate-900 flex items-center gap-2"
          >
            <Bell className="w-4 h-4 text-[#1868DB]" aria-hidden="true" />
            Pemberitahuan &amp; Pengumuman
          </h3>
          <button
            type="button"
            onClick={() => setNotificationsOpen(false)}
            aria-label="Tutup pemberitahuan"
            className="p-2 -mr-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-3">
          {announcements.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-6">
              Belum ada pemberitahuan baru.
            </p>
          ) : (
            announcements.map((ann) => (
              <article
                key={ann.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs"
              >
                <p className="font-extrabold text-sm text-slate-900">{ann.title}</p>
                {ann.subtitle && (
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{ann.subtitle}</p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setNotificationsOpen(false);
                    handleAnnouncementAction(ann);
                  }}
                  className="mt-3 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 text-[#1868DB] hover:bg-blue-100 text-xs font-bold"
                >
                  <span>{ann.cta_label || 'Cek selengkapnya'}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </article>
            ))
          )}
        </div>
      </Dialog>

      <Toaster />
    </div>
  );
}

export default App;
