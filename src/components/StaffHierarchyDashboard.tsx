import React, { useState, useEffect } from 'react';
import {
  Users,
  CheckCircle2,
  Copy,
  RefreshCw,
  Search,
  ShieldAlert,
  KeyRound,
  Pencil,
  Trash2,
  X,
  Layers,
  MessageSquareHeart,
  Upload,
  Send,
  Download,
  CalendarClock,
  Lock,
  Unlock,
  Plus,
  BookOpen,
  BarChart3,
  Megaphone,
  FileText,
  Eye,
  School,
  Home
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { toUserFacingError } from '../lib/userFacingErrors';
import { isEnglishHiddenForJenjang, isEnglishMapel } from '../lib/studentRank';
import { useConfirm } from './ConfirmDialog';
import { QuestionBankManager } from './QuestionBankManager';
import { MonitoringAnalyticsView } from './MonitoringAnalyticsView';
import { ScopedReportPanel } from './ScopedReportPanel';
import { V11MappingApprovalPanel } from './V11MappingApprovalPanel';
import { V11ContentReviewPanel } from './V11ContentReviewPanel';
import { AdminPremiumQuestionQueue } from './AdminPremiumQuestionQueue';
import { ArticleManager } from './ArticleManager';
import { ExamRecoveryAdminPanel } from './ExamRecoveryAdminPanel';
import { RoleSidebar, type RoleSidebarGroup } from './RoleSidebar';

interface StaffHierarchyDashboardProps {
  staffSession: any;
  onOpenCuratorPortal?: (npsn?: string) => void;
}

const LEVEL_BADGE: Record<string, { label: string; cls: string }> = {
  intervensi: { label: 'Intervensi', cls: 'bg-rose-100 text-rose-700' },
  level_0: { label: 'Level 0', cls: 'bg-orange-100 text-orange-700' },
  level_1_2: { label: 'Level 1–2', cls: 'bg-amber-100 text-amber-800' },
  cakap: { label: 'Cakap', cls: 'bg-emerald-100 text-emerald-700' },
  mahir: { label: 'Mahir', cls: 'bg-blue-100 text-blue-700' },
};

function getJakartaNowParts(): { dateStr: string; timeStr: string } {
  const now = new Date();
  const dateStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
  const timeStr = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(now);
  return { dateStr, timeStr };
}

const STANDARD_MAPELS = ['Bahasa Indonesia', 'Matematika', 'Bahasa Inggris'] as const;

function getScheduleMapels(schedule?: any): string[] {
  const raw = Array.isArray(schedule?.mapel_list) ? schedule.mapel_list : [];
  const valid = raw.filter((m: any) =>
    (STANDARD_MAPELS as readonly string[]).includes(String(m))
  );
  return valid.length > 0 ? valid : ['Bahasa Indonesia', 'Matematika'];
}

function clampDateToRange(target: string, minDate?: string, maxDate?: string): string {
  if (!minDate || !maxDate) return target;
  if (target < minDate) return minDate;
  if (target > maxDate) return maxDate;
  return target;
}

export const StaffHierarchyDashboard: React.FC<StaffHierarchyDashboardProps> = ({
  staffSession,
  onOpenCuratorPortal,
}) => {
  const { staff, school } = staffSession;
  const role: string = staff?.role || '';
  const { confirm, node: confirmNode } = useConfirm();
  const hideEnglishForStaffSchool =
    (role === 'teacher' || role === 'headmaster') &&
    isEnglishHiddenForJenjang(school?.jenjang);
  const visibleStaffMapels: string[] = hideEnglishForStaffSchool
    ? STANDARD_MAPELS.filter((m) => !isEnglishMapel(m))
    : [...STANDARD_MAPELS];

  const [loadingList, setLoadingList] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  type StaffTab =
    | 'dashboard'
    | 'master'
    | 'murid'
    | 'sekolah_npsn'
    | 'laporan'
    | 'monitoring'
    | 'jadwal_token'
    | 'pengumuman'
    | 'bank_soal'
    | 'kelompok'
    | 'checkin'
    | 'mapping_v1_1'
    | 'content_review_v1_1'
    | 'premium_school_questions'
    | 'pemulihan';
  const staffTabStorageKey = `pandu_tka_staff_tab_${staff?.id || 'default'}`;
  const [contentReviewQuestionId, setContentReviewQuestionId] = useState<string | null>(null);
  const [activeTab, setActiveTabState] = useState<StaffTab>('dashboard');
  const setActiveTab = (tab: StaffTab) => {
    setActiveTabState(tab);
    try {
      window.localStorage.setItem(staffTabStorageKey, tab);
    } catch {
      // ignore storage errors
    }
  };
  const [groupMapel, setGroupMapel] = useState<'bindo' | 'mtk' | 'bing'>('bindo');
  const [schoolFilterJenjang, setSchoolFilterJenjang] = useState<'ALL' | 'SD' | 'SMP' | 'SMA/SMK'>('ALL');

  const [supervisorsList, setSupervisorsList] = useState<any[]>([]);
  const [schoolsList, setSchoolsList] = useState<any[]>([]);
  const [teachersList, setTeachersList] = useState<any[]>([]);
  const [studentsList, setStudentsList] = useState<any[]>([]);
  const [headmasterStudentSearch, setHeadmasterStudentSearch] = useState('');
  const [headmasterStudentPage, setHeadmasterStudentPage] = useState(1);
  const HEADMASTER_STUDENTS_PER_PAGE = 20;
  const [checkinsList, setCheckinsList] = useState<any[]>([]);
  const [cyclesList, setCyclesList] = useState<any[]>([]);
  const [schedulesList, setSchedulesList] = useState<any[]>([]);
  const [tokensList, setTokensList] = useState<any[]>([]);
  const [recoveryQuery, setRecoveryQuery] = useState('');
  const [recoveryResults, setRecoveryResults] = useState<any[]>([]);
  const [recoverySearched, setRecoverySearched] = useState(false);
  const [recoveryLoading, setRecoveryLoading] = useState(false);
  const [cleanedTokensCount, setCleanedTokensCount] = useState(0);

  const [modalType, setModalType] = useState<
    null | 'supervisor' | 'school' | 'teacher' | 'student' | 'csv_import' | 'cycle' | 'schedule' | 'token'
  >(null);

  // State Kontrol Akses Sekolah (NPSN) Admin
  const [adminSchoolFilterJenjang, setAdminSchoolFilterJenjang] = useState<'ALL' | 'SD' | 'SMP' | 'SMA/SMK'>('ALL');
  const [adminSchoolSearch, setAdminSchoolSearch] = useState('');
  const [adminSchoolModalOpen, setAdminSchoolModalOpen] = useState(false);
  const [editingAdminSchoolId, setEditingAdminSchoolId] = useState<string | null>(null);
  const [admSchoolNpsn, setAdmSchoolNpsn] = useState('');
  const [admSchoolNama, setAdmSchoolNama] = useState('');
  const [admSchoolJenjang, setAdmSchoolJenjang] = useState<'SD' | 'SMP' | 'SMA/SMK'>('SD');
  const [admSchoolKec, setAdmSchoolKec] = useState('Pacitan');
  const [admSchoolKab, setAdmSchoolKab] = useState('Pacitan');
  const [admSchoolKepsek, setAdmSchoolKepsek] = useState('');
  const [admSchoolNipKepsek, setAdmSchoolNipKepsek] = useState('');
  const [admSchoolSupId, setAdmSchoolSupId] = useState('');
  const [admSchoolActive, setAdmSchoolActive] = useState(true);
  const [admSchoolCuratorActive, setAdmSchoolCuratorActive] = useState(false);
  const [generatedCuratorPin, setGeneratedCuratorPin] = useState<{ schoolName: string; npsn: string; pin: string } | null>(null);

  // Form Modal Super Admin -> Korwil
  const [editingSupervisorId, setEditingSupervisorId] = useState<string | null>(null);
  const [supNip, setSupNip] = useState('');
  const [supNama, setSupNama] = useState('');
  const [supJabatan, setSupJabatan] = useState('Korwil');
  const [supPin, setSupPin] = useState('123456');

  // Form Modal Korwil -> Sekolah & KS (Tambah & Edit)
  const [editingSchoolId, setEditingSchoolId] = useState<string | null>(null);
  const [npsn, setNpsn] = useState('');
  const [namaSekolah, setNamaSekolah] = useState('');
  const [jenjang, setJenjang] = useState('SD');
  const [kecamatan, setKecamatan] = useState('Pacitan');
  const [namaKs, setNamaKs] = useState('');
  const [nipKs, setNipKs] = useState('');
  const [pinKs, setPinKs] = useState('123456');

  // Form Modal KS -> Guru
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [nuptk, setNuptk] = useState('');
  const [namaGuru, setNamaGuru] = useState('');
  const [kelasBinaan, setKelasBinaan] = useState('');
  const [pinGuru, setPinGuru] = useState('123456');

  // Form Modal Guru -> Murid & CSV
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [nisn, setNisn] = useState('');
  const [namaSiswa, setNamaSiswa] = useState('');
  const [kelasSiswa, setKelasSiswa] = useState(staff?.kelas_binaan || '6A');
  const [namaOrtu, setNamaOrtu] = useState('');
  const [noHpOrtu, setNoHpOrtu] = useState('');
  const [kodeWali, setKodeWali] = useState('');
  const [csvText, setCsvText] = useState('');

  // Form Modal Siklus, Jadwal, & Token
  const [editingCycleId, setEditingCycleId] = useState<string | null>(null);
  const [cycleName, setCycleName] = useState('Siklus Pemetaan Minggu 1');
  const [cycleStart, setCycleStart] = useState('');
  const [cycleEnd, setCycleEnd] = useState('');
  const [cycleNotes, setCycleNotes] = useState('');
  const [detailCycleId, setDetailCycleId] = useState<string | null>(null);
  const [detailScheduleId, setDetailScheduleId] = useState<string | null>(null);

  const [sessionLabel, setSessionLabel] = useState('Sesi Utama Pemetaan TKA');
  const [examDate, setExamDate] = useState('');
  const [startTime, setStartTime] = useState('07:30');
  const [endTime, setEndTime] = useState('12:00');
  const [scheduleMapels, setScheduleMapels] = useState<string[]>([
    'Bahasa Indonesia',
    'Matematika',
    'Bahasa Inggris',
  ]);

  const [selectedScheduleId, setSelectedScheduleId] = useState('');
  const [tokenLabel, setTokenLabel] = useState('Token Sesi Utama');
  const [tokenMapelScope, setTokenMapelScope] = useState('Bahasa Indonesia');
  const [tokenDuration, setTokenDuration] = useState(90);
  const [tokenValidityDuration, setTokenValidityDuration] = useState(60);
  const [tokenExtendDuration, setTokenExtendDuration] = useState(15);

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [editingReplyId, setEditingReplyId] = useState<string | null>(null);
  const [journalFilterStatus, setJournalFilterStatus] = useState<'all' | 'pending' | 'replied'>('all');
  const [journalSearch, setJournalSearch] = useState('');
  const [showNewJournalForm, setShowNewJournalForm] = useState(false);
  const [newJournalStudentId, setNewJournalStudentId] = useState('');
  const [newJournalActivity, setNewJournalActivity] = useState('Pendampingan Belajar Terarah (10 Menit di Rumah)');
  const [newJournalNote, setNewJournalNote] = useState('');

  // State Detail Sekolah Binaan Korwil (Admin) & Laporan Berjenjang
  const [selectedSupervisorDetailId, setSelectedSupervisorDetailId] = useState<string>('ALL');
  const [adminDetailCycleId, setAdminDetailCycleId] = useState<string>('');
  const [reportsList, setReportsList] = useState<any[]>([]);
  const [reportFilterSupervisor, setReportFilterSupervisor] = useState<string>('ALL');
  const [adminReportCycleId, setAdminReportCycleId] = useState<string>('');
  const [adminReportSchoolId, setAdminReportSchoolId] = useState<string>('ALL');
  const [reportSelectedCycleId, setReportSelectedCycleId] = useState<string>('');
  const [reportSelectedScheduleId, setReportSelectedScheduleId] = useState<string>('');
  const [reportTitle, setReportTitle] = useState('');
  const [reportPeriod, setReportPeriod] = useState('Minggu 1 • Pemetaan TKA');
  const [reportSchoolId, setReportSchoolId] = useState('');
  const [reportCycleId, setReportCycleId] = useState('');
  const [reportFindings, setReportFindings] = useState('');
  const [reportFollowUp, setReportFollowUp] = useState('');
  const [adminReplyDrafts, setAdminReplyDrafts] = useState<Record<string, string>>({});
  const [adminStatusDrafts, setAdminStatusDrafts] = useState<Record<string, string>>({});
  const [reportPage, setReportPage] = useState(1);
  const [adminReportTab, setAdminReportTab] = useState<'summary' | 'reports'>('reports');

  const fetchAllData = async () => {
    if (!staff?.id || !staffSession?.session_token) return;
    setLoadingList(true);
    try {
      const [hierRes, govRes, repRes] = await Promise.all([
        supabase.rpc('staff_get_hierarchy_data', { p_session_token: staffSession?.session_token }),
        supabase.rpc('staff_get_governance_data', { p_session_token: staffSession?.session_token }),
        role === 'super_admin' || role === 'supervisor'
          ? supabase.rpc('staff_get_supervisor_reports', { p_session_token: staffSession?.session_token })
          : Promise.resolve({ data: null }),
      ]);

      if (hierRes.data?.success) {
        setSupervisorsList(hierRes.data.supervisors || []);
        setSchoolsList(hierRes.data.schools || []);
        setTeachersList(hierRes.data.teachers || []);
        const sts = hierRes.data.students || [];
        setStudentsList(sts);
        if (sts.length > 0 && !newJournalStudentId) {
          setNewJournalStudentId(sts[0].id);
        }
        setCheckinsList(hierRes.data.checkins || []);
      }

      if (govRes.data?.success) {
        const cyc = govRes.data.cycles || [];
        const sch = govRes.data.schedules || [];
        setCyclesList(cyc);
        setSchedulesList(sch);
        setTokensList(govRes.data.tokens || []);
        setCleanedTokensCount(Number(govRes.data.cleaned_tokens_count || 0));

        const activeCyc = cyc.find((c: any) => c.status === 'active');
        if (activeCyc && !reportCycleId) setReportCycleId(activeCyc.id);
        if (!reportSelectedCycleId && cyc.length > 0) {
          setReportSelectedCycleId(activeCyc?.id || cyc[0].id);
        }

        const { dateStr: jktToday, timeStr: jktTime } = getJakartaNowParts();
        const releasable = sch.find(
          (s: any) =>
            s.is_active !== false &&
            s.exam_date === jktToday &&
            jktTime >= (s.start_time || '00:00:00') &&
            jktTime <= (s.end_time || '23:59:59')
        );
        if (releasable) setSelectedScheduleId(releasable.id);
        else if (sch.length > 0) setSelectedScheduleId(sch[0].id);

        if (!reportSelectedScheduleId && sch.length > 0) {
          const activeSch = sch.find((s: any) => s.is_active !== false);
          setReportSelectedScheduleId(activeSch?.id || sch[0].id);
        }
      }

      if (repRes?.data?.success) {
        setReportsList(repRes.data.reports || []);
      }
    } catch (err) {
      console.error('Gagal memuat data:', err);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [staff?.id, staffSession?.session_token, role]);

  // Sinkronisasi berkala pada tab Jadwal & Token agar token di luar jadwal otomatis hilang di layar
  useEffect(() => {
    if (!staff?.id || !staffSession?.session_token || activeTab !== 'jadwal_token' || (role !== 'teacher' && role !== 'headmaster')) {
      return;
    }
    const timer = window.setInterval(async () => {
      const { data } = await supabase.rpc('staff_get_governance_data', { p_session_token: staffSession?.session_token });
      if (data?.success) {
        setCyclesList(data.cycles || []);
        setSchedulesList(data.schedules || []);
        setTokensList(data.tokens || []);
        setCleanedTokensCount(Number(data.cleaned_tokens_count || 0));
      }
    }, 60000);
    return () => window.clearInterval(timer);
  }, [staff?.id, staffSession?.session_token, role, activeTab]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(text);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  // =========================================================================
  // HANDLER SUPER ADMIN -> KORWIL & PENGUMUMAN BANNER
  // =========================================================================
  const openSupervisorModal = (sp?: any) => {
    setFeedback(null);
    if (sp) {
      setEditingSupervisorId(sp.id);
      setSupNip(sp.login_id);
      setSupNama(sp.nama_lengkap);
      setSupJabatan(sp.jabatan || 'Korwil');
      setSupPin(sp.pin_code || '123456');
    } else {
      setEditingSupervisorId(null);
      setSupNip('');
      setSupNama('');
      setSupJabatan('Korwil');
      setSupPin('123456');
    }
    setModalType('supervisor');
  };

  const handleSaveSupervisor = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('admin_upsert_supervisor_secure', {
        p_session_token: staffSession?.session_token,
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
        setModalType(null);
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Gagal menyimpan data Korwil.') });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSupervisor = async (sp: any) => {
    const proceedDelete = await confirm({
      title: 'Hapus Akun Korwil',
      message: `Hapus akun Korwil "${sp.nama_lengkap}" (NIP: ${sp.login_id})?`,
      confirmText: 'Ya, Hapus',
      danger: true,
    });
    if (!proceedDelete) return;
    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('admin_delete_supervisor_secure', {
        p_session_token: staffSession?.session_token,
        p_supervisor_id: sp.id,
      });
      if (error) throw error;
      setFeedback({ type: data.success ? 'ok' : 'err', text: data.message });
      if (data.success) fetchAllData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Terjadi kendala. Coba lagi.') });
    } finally {
      setSubmitting(false);
    }
  };

  const openAdminSchoolModal = (existing?: any) => {
    setFeedback(null);
    if (existing) {
      setEditingAdminSchoolId(existing.id);
      setAdmSchoolNpsn(existing.npsn || '');
      setAdmSchoolNama(existing.nama_sekolah || '');
      setAdmSchoolJenjang((existing.jenjang as any) || 'SD');
      setAdmSchoolKec(existing.kecamatan || 'Pacitan');
      setAdmSchoolKab(existing.kabupaten || 'Pacitan');
      setAdmSchoolKepsek(existing.nama_kepsek || '');
      setAdmSchoolNipKepsek(existing.nip_kepsek || '');
      setAdmSchoolSupId(existing.supervisor_id || '');
      setAdmSchoolActive(existing.is_active !== false);
      setAdmSchoolCuratorActive(Boolean(existing.curator_access_active));
    } else {
      setEditingAdminSchoolId(null);
      setAdmSchoolNpsn('');
      setAdmSchoolNama('');
      setAdmSchoolJenjang('SD');
      setAdmSchoolKec('Pacitan');
      setAdmSchoolKab('Pacitan');
      setAdmSchoolKepsek('');
      setAdmSchoolNipKepsek('');
      setAdmSchoolSupId(supervisorsList[0]?.id || '');
      setAdmSchoolActive(true);
      setAdmSchoolCuratorActive(false);
    }
    setAdminSchoolModalOpen(true);
  };

  const handleToggleSchoolCuratorAccess = async (sc: any) => {
    setSubmitting(true);
    setFeedback(null);
    try {
      const nextVal = !sc.curator_access_active;
      const { data, error } = await supabase.functions.invoke('panduin-api', {
        body: {
          action: 'admin_manage_school_npsn',
          adminSessionToken: staffSession.session_token,
          schoolAction: 'toggle_curator_access',
          schoolId: sc.id,
          curatorAccessActive: nextVal,
        },
      });
      if (error) throw error;
      setFeedback({ type: data?.success ? 'ok' : 'err', text: toUserFacingError(data?.message, 'Status diperbarui.') });
      if (data?.success) fetchAllData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Terjadi kendala. Coba lagi.') });
    } finally {
      setSubmitting(false);
    }
  };

  const handleGenerateCuratorPin = async (sc: any) => {
    if (!sc?.id || !sc.curator_access_active) return;
    const proceedPin = await confirm({
      title: 'Reset PIN Kurator',
      message: `Buat atau reset PIN akses kurator untuk ${sc.nama_sekolah}? PIN lama akan langsung tidak berlaku dan sesi kurator aktif akan dicabut.`,
      confirmText: 'Ya, Reset',
    });
    if (!proceedPin) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.functions.invoke('panduin-api', {
        body: {
          action: 'admin_generate_curator_pin',
          adminSessionToken: staffSession.session_token,
          schoolId: sc.id,
        },
      });
      if (error) throw error;
      if (!data?.success || !data?.pin) {
        setFeedback({ type: 'err', text: toUserFacingError(data?.message, 'Gagal membuat PIN kurator.') });
        return;
      }
      setGeneratedCuratorPin({ schoolName: data.school_name || sc.nama_sekolah, npsn: data.npsn || sc.npsn, pin: data.pin });
      setFeedback({ type: 'ok', text: data.message || 'PIN kurator berhasil dibuat.' });
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Gagal membuat PIN kurator.') });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleSchoolActive = async (sc: any) => {
    setSubmitting(true);
    try {
      const nextVal = !(sc.is_active !== false);
      const { data, error } = await supabase.functions.invoke('panduin-api', {
        body: {
          action: 'admin_manage_school_npsn',
          adminSessionToken: staffSession.session_token,
          schoolAction: 'toggle_active',
          schoolId: sc.id,
          isActive: nextVal,
        },
      });
      if (error) throw error;
      setFeedback({ type: data?.success ? 'ok' : 'err', text: toUserFacingError(data?.message, 'Status sekolah diperbarui.') });
      if (data?.success) fetchAllData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Terjadi kendala. Coba lagi.') });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveAdminSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.functions.invoke('panduin-api', {
        body: {
          action: 'admin_manage_school_npsn',
          adminSessionToken: staffSession.session_token,
          schoolAction: 'upsert',
          schoolId: editingAdminSchoolId,
          npsn: admSchoolNpsn,
          namaSekolah: admSchoolNama,
          jenjang: admSchoolJenjang,
          kecamatan: admSchoolKec,
          kabupaten: admSchoolKab,
          namaKepsek: admSchoolKepsek,
          nipKepsek: admSchoolNipKepsek,
          supervisorId: admSchoolSupId || null,
          isActive: admSchoolActive,
        },
      });
      if (error) throw error;
      setFeedback({ type: data?.success ? 'ok' : 'err', text: toUserFacingError(data?.message, 'Tersimpan.') });
      if (data?.success) {
        setAdminSchoolModalOpen(false);
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Terjadi kendala. Coba lagi.') });
    } finally {
      setSubmitting(false);
    }
  };


  const openSchoolModal = (sc?: any) => {
    setFeedback(null);
    if (sc) {
      setEditingSchoolId(sc.id);
      setNpsn(sc.npsn || '');
      setNamaSekolah(sc.nama_sekolah || '');
      setJenjang(sc.jenjang || 'SD');
      setKecamatan(sc.kecamatan || 'Pacitan');
      setNamaKs(sc.nama_kepsek || '');
      setNipKs(sc.nip_kepsek || '');
      setPinKs(sc.pin_kepsek || '123456');
    } else {
      setEditingSchoolId(null);
      setNpsn('');
      setNamaSekolah('');
      setJenjang('SD');
      setKecamatan('Pacitan');
      setNamaKs('');
      setNipKs('');
      setPinKs('123456');
    }
    setModalType('school');
  };

  const handleSaveSchoolKs = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('supervisor_upsert_school_ks_secure', {
        p_session_token: staffSession?.session_token,
        p_school_id: editingSchoolId,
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
        setEditingSchoolId(null);
        setModalType(null);
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Gagal menyimpan data sekolah & KS.') });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSchoolKs = async (sc: any) => {
    const proceedDeleteSchool = await confirm({
      title: 'Hapus Sekolah & KS',
      message: `Hapus sekolah "${sc.nama_sekolah}" (NPSN: ${sc.npsn}) beserta akun Kepala Sekolahnya?`,
      confirmText: 'Ya, Hapus',
      danger: true,
    });
    if (!proceedDeleteSchool) return;
    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('supervisor_delete_school_ks_secure', {
        p_session_token: staffSession?.session_token,
        p_school_id: sc.id,
      });
      if (error) throw error;
      setFeedback({ type: data.success ? 'ok' : 'err', text: data.message });
      if (data.success) fetchAllData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Gagal menghapus data sekolah.') });
    } finally {
      setSubmitting(false);
    }
  };

  // =========================================================================
  // HANDLER KEPALA SEKOLAH -> GURU
  // =========================================================================
  const openTeacherModal = (tc?: any) => {
    setFeedback(null);
    if (tc) {
      setEditingTeacherId(tc.id);
      setNuptk(tc.login_id);
      setNamaGuru(tc.nama_lengkap);
      setKelasBinaan(tc.kelas_binaan || '');
      setPinGuru(tc.pin_code || '123456');
    } else {
      setEditingTeacherId(null);
      setNuptk('');
      setNamaGuru('');
      setKelasBinaan('');
      setPinGuru('123456');
    }
    setModalType('teacher');
  };

  const handleSaveTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('ks_upsert_teacher_secure', {
        p_session_token: staffSession?.session_token,
        p_teacher_id: editingTeacherId,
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
        setModalType(null);
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Gagal menyimpan data guru.') });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTeacher = async (tc: any) => {
    const proceedDeleteTeacher = await confirm({
      title: 'Hapus Akun Guru',
      message: `Hapus akun Guru "${tc.nama_lengkap}" (NUPTK: ${tc.login_id})?`,
      confirmText: 'Ya, Hapus',
      danger: true,
    });
    if (!proceedDeleteTeacher) return;
    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('ks_delete_teacher_secure', {
        p_session_token: staffSession?.session_token,
        p_teacher_id: tc.id,
      });
      if (error) throw error;
      setFeedback({ type: data.success ? 'ok' : 'err', text: data.message });
      if (data.success) fetchAllData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Terjadi kendala. Coba lagi.') });
    } finally {
      setSubmitting(false);
    }
  };

  // =========================================================================
  // HANDLER GURU -> MURID & CSV
  // =========================================================================
  const openStudentModal = (st?: any) => {
    setFeedback(null);
    if (st) {
      setEditingStudentId(st.id);
      setNisn(st.nisn);
      setNamaSiswa(st.nama_siswa);
      setKelasSiswa(st.kelas || staff?.kelas_binaan || '6A');
      setNamaOrtu(st.nama_orang_tua || '');
      setNoHpOrtu(st.no_hp_ortu || '');
      setKodeWali(st.parent_access_code || '');
    } else {
      setEditingStudentId(null);
      setNisn('');
      setNamaSiswa('');
      setKelasSiswa(staff?.kelas_binaan || '6A');
      setNamaOrtu('');
      setNoHpOrtu('');
      setKodeWali('');
    }
    setModalType('student');
  };

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('teacher_upsert_student_secure', {
        p_session_token: staffSession?.session_token,
        p_student_id: editingStudentId,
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
        setModalType(null);
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Gagal menyimpan data peserta TKA.') });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteStudent = async (st: any) => {
    const proceedDeleteStudent = await confirm({
      title: 'Hapus Peserta TKA',
      message: `Hapus Peserta TKA "${st.nama_siswa}" (NISN: ${st.nisn})?`,
      confirmText: 'Ya, Hapus',
      danger: true,
    });
    if (!proceedDeleteStudent) return;
    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('teacher_delete_student_secure', {
        p_session_token: staffSession?.session_token,
        p_student_id: st.id,
      });
      if (error) throw error;
      setFeedback({ type: data.success ? 'ok' : 'err', text: data.message });
      if (data.success) fetchAllData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Terjadi kendala. Coba lagi.') });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadCsvTemplate = () => {
    const header = 'nisn,nama_siswa,kelas,nama_orang_tua,no_hp_ortu,kode_wali';
    const sample1 = `0141234561,Ahmad Fauzi,${staff?.kelas_binaan || '6A'},Bapak Slamet,081234567801,WALI4561`;
    const sample2 = `0141234562,Siti Nurhaliza,${staff?.kelas_binaan || '6A'},Ibu Suryani,081234567802,WALI4562`;
    const blob = new Blob([`${header}\n${sample1}\n${sample2}\n`], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Template_Peserta_TKA_${staff?.kelas_binaan || 'Kelas'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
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

  const handleBulkCsvSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const lines = csvText
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l.length > 0);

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
            parent_access_code: cols[5] || '',
          };
        })
        .filter((r) => r.nisn && r.nama_siswa);

      if (parsedRows.length === 0) {
        setFeedback({ type: 'err', text: 'Data CSV kosong atau format kolom tidak sesuai template.' });
        setSubmitting(false);
        return;
      }

      const { data, error } = await supabase.rpc('teacher_bulk_import_students_secure', {
        p_session_token: staffSession?.session_token,
        p_students_json: parsedRows,
      });
      if (error) throw error;
      if (!data.success) {
        setFeedback({ type: 'err', text: data.message });
      } else {
        setFeedback({ type: 'ok', text: data.message });
        setCsvText('');
        setModalType(null);
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Gagal mengimpor file CSV.') });
    } finally {
      setSubmitting(false);
    }
  };

  // =========================================================================
  // HANDLER SIKLUS, JADWAL, & TOKEN RESMI
  // =========================================================================
  const openCycleModal = (existing?: any) => {
    setFeedback(null);
    if (existing) {
      setEditingCycleId(existing.id);
      setCycleName(existing.cycle_name || '');
      setCycleStart(existing.start_date || '');
      setCycleEnd(existing.end_date || '');
      setCycleNotes(existing.notes || '');
    } else {
      setEditingCycleId(null);
      setCycleName(`Siklus Pemetaan Minggu ${cyclesList.length + 1}`);
      setCycleStart('');
      setCycleEnd('');
      setCycleNotes('');
    }
    setModalType('cycle');
  };

  const handleCreateCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('supervisor_manage_cycle_secure', {
        p_session_token: staffSession?.session_token,
        p_action: editingCycleId ? 'update' : 'create',
        p_cycle_name: cycleName,
        p_start_date: cycleStart,
        p_end_date: cycleEnd,
        p_notes: cycleNotes,
        p_cycle_id: editingCycleId,
      });
      if (error) throw error;
      setFeedback({ type: data.success ? 'ok' : 'err', text: data.message });
      if (data.success) {
        setEditingCycleId(null);
        setModalType(null);
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Terjadi kendala. Coba lagi.') });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseCycle = async (cycleId: string) => {
    const proceedClose = await confirm({
      title: 'Tutup Siklus',
      message: 'Tutup periode siklus ini? Token ujian di dalam siklus ini tidak lagi aktif.',
      confirmText: 'Ya, Tutup',
      danger: true,
    });
    if (!proceedClose) return;
    setSubmitting(true);
    try {
      const { data } = await supabase.rpc('supervisor_manage_cycle_secure', {
        p_session_token: staffSession?.session_token,
        p_action: 'close',
        p_cycle_name: null,
        p_start_date: null,
        p_end_date: null,
        p_notes: null,
        p_cycle_id: cycleId,
      });
      if (data?.success) {
        setFeedback({ type: 'ok', text: data.message });
        fetchAllData();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleReopenCycle = async (cycleId: string) => {
    const proceedReopen = await confirm({
      title: 'Aktifkan Kembali Siklus',
      message: 'Aktifkan kembali siklus ini? Siklus lain yang sedang aktif akan otomatis ditutup.',
      confirmText: 'Ya, Aktifkan',
    });
    if (!proceedReopen) return;
    setSubmitting(true);
    try {
      const { data } = await supabase.rpc('supervisor_manage_cycle_secure', {
        p_session_token: staffSession?.session_token,
        p_action: 'reopen',
        p_cycle_name: null,
        p_start_date: null,
        p_end_date: null,
        p_notes: null,
        p_cycle_id: cycleId,
      });
      if (data) {
        setFeedback({ type: data.success ? 'ok' : 'err', text: data.message });
        if (data.success) fetchAllData();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCycle = async (cy: any) => {
    const proceedDeleteCycle = await confirm({
      title: 'Hapus Siklus',
      message: `Hapus siklus "${cy.cycle_name}"? Hanya siklus tanpa jadwal/sesi terkait yang dapat dihapus.`,
      confirmText: 'Ya, Hapus',
      danger: true,
    });
    if (!proceedDeleteCycle) return;
    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('supervisor_manage_cycle_secure', {
        p_session_token: staffSession?.session_token,
        p_action: 'delete',
        p_cycle_name: null,
        p_start_date: null,
        p_end_date: null,
        p_notes: null,
        p_cycle_id: cy.id,
      });
      if (error) throw error;
      setFeedback({ type: data.success ? 'ok' : 'err', text: data.message });
      if (data.success) {
        if (detailCycleId === cy.id) setDetailCycleId(null);
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Terjadi kendala. Coba lagi.') });
    } finally {
      setSubmitting(false);
    }
  };

  const openScheduleModal = () => {
    setFeedback(null);
    if (!activeCycle) {
      setFeedback({
        type: 'err',
        text: 'Menunggu Korwil membuka periode siklus aktif terlebih dahulu.',
      });
      return;
    }
    const { dateStr } = getJakartaNowParts();
    setExamDate(clampDateToRange(dateStr, activeCycle.start_date, activeCycle.end_date));
    setSessionLabel('Sesi Utama Pemetaan TKA');
    setStartTime('07:30');
    setEndTime('12:00');
    setScheduleMapels([...visibleStaffMapels]);
    setModalType('schedule');
  };

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!activeCycle) {
      setFeedback({
        type: 'err',
        text: 'Siklus aktif dari Korwil belum tersedia.',
      });
      return;
    }
    if (!examDate || examDate < activeCycle.start_date || examDate > activeCycle.end_date) {
      setFeedback({
        type: 'err',
        text: `Tanggal uji sekolah hanya dapat ditentukan dalam rentang tanggal Korwil (${activeCycle.start_date} s.d. ${activeCycle.end_date}).`,
      });
      return;
    }
    if (endTime <= startTime) {
      setFeedback({
        type: 'err',
        text: 'Jam selesai ujian harus lebih akhir dari jam mulai.',
      });
      return;
    }
    if (scheduleMapels.length === 0) {
      setFeedback({
        type: 'err',
        text: 'Pilih minimal 1 mata pelajaran yang diujikan pada jadwal ini.',
      });
      return;
    }
    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('ks_create_exam_schedule_v2_secure', {
        p_session_token: staffSession?.session_token,
        p_cycle_id: activeCycle.id,
        p_session_label: sessionLabel,
        p_exam_date: examDate,
        p_start_time: startTime,
        p_end_time: endTime,
        p_mapel_list: scheduleMapels,
      });
      if (error) throw error;
      setFeedback({ type: data.success ? 'ok' : 'err', text: data.message });
      if (data.success) {
        setModalType(null);
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Terjadi kendala. Coba lagi.') });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSchedule = async (sc: any) => {
    const proceedDeleteSchedule = await confirm({
      title: 'Hapus Jadwal Uji',
      message: `Hapus jadwal "${sc.session_label}" (${sc.exam_date})? Seluruh token di bawah jadwal ini juga akan otomatis terhapus.`,
      confirmText: 'Ya, Hapus',
      danger: true,
    });
    if (!proceedDeleteSchedule) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('ks_manage_exam_schedule_secure', {
        p_session_token: staffSession?.session_token,
        p_schedule_id: sc.id,
        p_action: 'delete',
      });
      if (error) throw error;
      setFeedback({ type: data?.success ? 'ok' : 'err', text: toUserFacingError(data?.message, 'Jadwal diperbarui.') });
      if (data?.success) fetchAllData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Gagal menghapus jadwal.') });
    } finally {
      setSubmitting(false);
    }
  };

  const openTokenModal = () => {
    setFeedback(null);
    if (releasableSchedules.length === 0) {
      setFeedback({
        type: 'err',
        text: `Token hanya bisa dirilis tepat pada tanggal & jam jadwal Kepala Sekolah (${todayJakarta} WIB).`,
      });
      return;
    }
    const firstSchedule = releasableSchedules[0];
    const allowedMapels = getScheduleMapels(firstSchedule);
    setSelectedScheduleId(firstSchedule.id);
    setTokenMapelScope(allowedMapels[0] || 'Bahasa Indonesia');
    setModalType('token');
  };

  const handleGenerateToken = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const chosenSchedule = releasableSchedules.find((s) => s.id === selectedScheduleId);
    if (!chosenSchedule) {
      setFeedback({
        type: 'err',
        text: `Token hanya bisa dirilis sesuai tanggal dan jam jadwal Kepala Sekolah (${todayJakarta} WIB).`,
      });
      return;
    }
    const allowedMapels = getScheduleMapels(chosenSchedule);
    if (!allowedMapels.includes(tokenMapelScope)) {
      setFeedback({
        type: 'err',
        text: `Mata uji ${tokenMapelScope} tidak termasuk jadwal Kepala Sekolah untuk sesi ini (${allowedMapels.join(', ')}).`,
      });
      return;
    }
    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('teacher_generate_exam_token_with_windows_secure', {
        p_session_token: staffSession?.session_token,
        p_schedule_id: chosenSchedule.id,
        p_token_label: tokenLabel,
        p_mapel_scope: tokenMapelScope,
        p_exam_duration_minutes: tokenDuration,
        p_token_validity_minutes: tokenValidityDuration,
      });
      if (error) throw error;
      setFeedback({ type: data.success ? 'ok' : 'err', text: data.message });
      if (data.success) {
        setModalType(null);
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Terjadi kendala. Coba lagi.') });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleToken = async (tokenId: string, nextOpen: boolean) => {
    if (!nextOpen) {
      const proceed = await confirm({
        title: 'Tutup Token Ujian?',
        message: 'Token tidak dapat digunakan oleh murid baru setelah ditutup. Murid yang sudah memiliki sesi aktif tetap dapat menyimpan progres dan menyelesaikan ujian.',
        confirmText: 'Ya, Tutup Token',
        danger: true,
      });
      if (!proceed) return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = nextOpen
        ? await supabase.rpc('teacher_reopen_exam_token_secure', {
            p_session_token: staffSession?.session_token,
            p_token_id: tokenId,
            p_duration_minutes: tokenExtendDuration,
          })
        : await supabase.rpc('teacher_toggle_exam_token_secure', {
            p_session_token: staffSession?.session_token,
            p_token_id: tokenId,
            p_is_open: false,
          });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.message || 'Status token tidak berhasil diperbarui.');
      setFeedback({ type: 'ok', text: data.message });
      await fetchAllData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Gagal memperbarui status token.') });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSearchExamRecovery = async () => {
    const query = recoveryQuery.trim();
    if (query.length < 3) {
      setRecoverySearched(false);
      setRecoveryResults([]);
      setFeedback({ type: 'err', text: 'Masukkan minimal 3 karakter nama atau NISN murid.' });
      return;
    }
    setRecoveryLoading(true);
    setRecoverySearched(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('teacher_search_exam_recovery_secure', {
        p_session_token: staffSession?.session_token,
        p_query: query,
        p_limit: 30,
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.message || 'Pencarian pemulihan gagal.');
      setRecoveryResults(data.results || []);
    } catch (err: any) {
      setRecoveryResults([]);
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Tidak dapat mencari status pengerjaan murid.') });
    } finally {
      setRecoveryLoading(false);
    }
  };

  const handleResetExamSession = async (item: any) => {
    const proceed = await confirm({
      title: 'Reset Sesi Ujian Murid',
      message: `Reset sesi ${item.nama_siswa} (NISN ${item.nisn}) untuk ${item.mapel}? Sesi lama akan dinonaktifkan. Progres yang tersimpan di server tidak dihapus dan akan dipulihkan saat murid memasukkan token kembali. Hasil final tidak dapat direset.`,
      confirmText: 'Ya, Reset Sesi',
      danger: true,
    });
    if (!proceed) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('teacher_reset_exam_session_secure', {
        p_session_token: staffSession?.session_token,
        p_student_id: item.student_id,
        p_token_id: item.token_id,
        p_reason: 'Pemulihan oleh Guru dari halaman Token',
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.message || 'Reset sesi tidak berhasil.');
      setFeedback({ type: 'ok', text: data.message });
      await handleSearchExamRecovery();
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Gagal mereset sesi ujian.') });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReply = async (checkinId: string) => {
    const text = (replyDrafts[checkinId] || '').trim();
    if (!text) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('teacher_reply_checkin_secure', {
        p_session_token: staffSession?.session_token,
        p_checkin_id: checkinId,
        p_reply_text: text,
      });
      if (error) throw error;
      if (data?.success) {
        setFeedback({ type: 'ok', text: data.message });
        setReplyDrafts((prev) => ({ ...prev, [checkinId]: '' }));
        setEditingReplyId(null);
        fetchAllData();
      } else {
        setFeedback({ type: 'err', text: toUserFacingError(data?.message, 'Gagal menyimpan balasan.') });
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Terjadi kendala. Coba lagi.') });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateJournalEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newJournalStudentId || !newJournalNote.trim()) {
      setFeedback({ type: 'err', text: 'Pilih murid dan tulis pesan pendampingan guru terlebih dahulu.' });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('teacher_create_journal_entry_secure', {
        p_session_token: staffSession?.session_token,
        p_student_id: newJournalStudentId,
        p_activity: newJournalActivity,
        p_teacher_note: newJournalNote,
      });
      if (error) throw error;
      if (!data?.success) {
        setFeedback({ type: 'err', text: toUserFacingError(data?.message, 'Gagal mengirim catatan jurnal.') });
      } else {
        setFeedback({ type: 'ok', text: data.message });
        setNewJournalNote('');
        setShowNewJournalForm(false);
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Gagal menyimpan catatan jurnal.') });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitSupervisorReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('supervisor_submit_report_secure', {
        p_session_token: staffSession?.session_token,
        p_school_id: reportSchoolId || null,
        p_cycle_id: reportCycleId || null,
        p_report_title: reportTitle,
        p_report_period: reportPeriod,
        p_summary_findings: reportFindings,
        p_follow_up_plan: reportFollowUp,
      });
      if (error) throw error;
      if (!data?.success) {
        setFeedback({ type: 'err', text: toUserFacingError(data?.message, 'Gagal mengirim laporan Korwil.') });
      } else {
        setFeedback({ type: 'ok', text: data.message });
        setReportTitle('');
        setReportFindings('');
        setReportFollowUp('');
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Gagal mengirim laporan.') });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminReviewReport = async (reportId: string) => {
    const feedbackText = (adminReplyDrafts[reportId] || '').trim();
    const nextStatus = adminStatusDrafts[reportId] || 'ditinjau';
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('admin_review_supervisor_report_secure', {
        p_session_token: staffSession?.session_token,
        p_report_id: reportId,
        p_status: nextStatus,
        p_admin_feedback: feedbackText,
      });
      if (error) throw error;
      if (!data?.success) {
        setFeedback({ type: 'err', text: toUserFacingError(data?.message, 'Gagal menanggapi laporan.') });
      } else {
        setFeedback({ type: 'ok', text: data.message });
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Gagal menyimpan tanggapan.') });
    } finally {
      setSubmitting(false);
    }
  };

  const unreviewedReportsCount = reportsList.filter((r) => r.status === 'terkirim').length;
  const adminSupervisedSchools =
    selectedSupervisorDetailId === 'ALL'
      ? schoolsList
      : schoolsList.filter((sc) => sc.supervisor_id === selectedSupervisorDetailId);
  const selectedSupervisorObj = supervisorsList.find((sp) => sp.id === selectedSupervisorDetailId) || null;
  const filteredReports = reportsList.filter((r) => {
    if (role === 'super_admin') {
      if (reportFilterSupervisor !== 'ALL' && r.supervisor_id !== reportFilterSupervisor) return false;
      if (adminReportCycleId && r.cycle_id !== adminReportCycleId) return false;
      if (adminReportSchoolId !== 'ALL' && r.school_id !== adminReportSchoolId) return false;
    }
    return true;
  });
  const reportPageSize = 20;
  const reportPageCount = Math.max(1, Math.ceil(filteredReports.length / reportPageSize));
  const paginatedReports = filteredReports.slice((reportPage - 1) * reportPageSize, reportPage * reportPageSize);
  const filteredCheckins = checkinsList.filter((ci) => {
    const matchStatus =
      journalFilterStatus === 'all'
        ? true
        : journalFilterStatus === 'pending'
        ? !ci.teacher_reply
        : Boolean(ci.teacher_reply);
    const q = journalSearch.trim().toLowerCase();
    const matchQuery =
      !q ||
      String(ci.nama_siswa || '').toLowerCase().includes(q) ||
      String(ci.nisn || '').toLowerCase().includes(q) ||
      String(ci.nama_orang_tua || '').toLowerCase().includes(q) ||
      String(ci.completed_activity || '').toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });

  const getHeadmasterStudentTeacherName = (student: any) =>
    teachersList.find((teacher) => teacher.id === student.teacher_id)?.nama_lengkap || 'Belum ditetapkan';

  const filteredHeadmasterStudents = studentsList.filter((student) => {
    const q = headmasterStudentSearch.trim().toLowerCase();
    return !q || [student.nama_siswa, student.nisn, student.kelas, getHeadmasterStudentTeacherName(student)]
      .some((value) => String(value ?? '').toLowerCase().includes(q));
  });
  const headmasterStudentTotalPages = Math.ceil(filteredHeadmasterStudents.length / HEADMASTER_STUDENTS_PER_PAGE);
  const paginatedHeadmasterStudents = filteredHeadmasterStudents.slice(
    (headmasterStudentPage - 1) * HEADMASTER_STUDENTS_PER_PAGE,
    headmasterStudentPage * HEADMASTER_STUDENTS_PER_PAGE
  );

  const effectiveGroupMapel: 'bindo' | 'mtk' | 'bing' =
    hideEnglishForStaffSchool && groupMapel === 'bing' ? 'bindo' : groupMapel;
  const levelKey =
    effectiveGroupMapel === 'bindo'
      ? 'active_level_bindo'
      : effectiveGroupMapel === 'bing'
      ? 'active_level_bing'
      : 'active_level_mtk';
  const kelompokFokus = studentsList.filter((s) =>
    ['intervensi', 'level_0'].includes(s[levelKey] || 'level_0')
  );
  const kelompokTerbimbing = studentsList.filter((s) => s[levelKey] === 'level_1_2');
  const kelompokMandiri = studentsList.filter((s) =>
    ['cakap', 'mahir'].includes(s[levelKey])
  );
  const unansweredCheckinsCount = checkinsList.filter((c) => !c.teacher_reply).length;
  const activeCycle = cyclesList.find((c) => c.status === 'active');
  const { dateStr: todayJakarta, timeStr: timeJakarta } = getJakartaNowParts();
  const isTodayWithinCycle = Boolean(
    activeCycle && todayJakarta >= activeCycle.start_date && todayJakarta <= activeCycle.end_date
  );
  const todaySchedules = schedulesList.filter(
    (s) => s.is_active !== false && s.exam_date === todayJakarta
  );
  const releasableSchedules = todaySchedules.filter((s) => {
    if (!isTodayWithinCycle) return false;
    const startT = s.start_time || '00:00:00';
    const endT = s.end_time || '23:59:59';
    return timeJakarta >= startT && timeJakarta <= endT;
  });

  const sidebarGroups: RoleSidebarGroup[] = role === 'super_admin'
    ? [
        { items: [{ key: 'dashboard', label: 'Dashboard', icon: Home }] },
        { title: 'Data Wilayah', icon: Users, items: [
          { key: 'master', label: 'Data Korwil', icon: Users, badge: supervisorsList.length },
          { key: 'sekolah_npsn', label: 'Data Sekolah', icon: School, badge: schoolsList.length },
        ] },
        { title: 'Monitoring & Laporan', icon: BarChart3, items: [
          { key: 'monitoring', label: 'Monitoring', icon: Eye },
          { key: 'pemulihan', label: 'Pemulihan Sesi', icon: RefreshCw },
          { key: 'laporan', label: 'Laporan', icon: FileText, badge: reportsList.length },
        ] },
        { title: 'Bank Soal', icon: BookOpen, items: [
          { key: 'bank_soal', label: 'Bank Soal Bersama', icon: BookOpen },
          { key: 'content_review_v1_1', label: 'Review Konten', icon: CheckCircle2 },
          { key: 'mapping_v1_1', label: 'Approve Mapping', icon: Layers },
        ] },
        { title: 'Informasi', icon: Megaphone, items: [
          { key: 'pengumuman', label: 'Berita & Artikel', icon: BookOpen },
        ] },
      ]
    : role === 'supervisor'
    ? [
        { items: [{ key: 'dashboard', label: 'Dashboard', icon: Home }] },
        { title: 'Wilayah', icon: School, items: [{ key: 'master', label: 'Sekolah Binaan', icon: School, badge: schoolsList.length }] },
        { title: 'Pemantauan', icon: BarChart3, items: [
          { key: 'monitoring', label: 'Monitoring', icon: Eye },
          { key: 'pemulihan', label: 'Pemulihan Sesi', icon: RefreshCw },
          { key: 'jadwal_token', label: 'Siklus Wilayah', icon: CalendarClock },
          { key: 'laporan', label: 'Laporan Wilayah', icon: FileText, badge: reportsList.length },
        ] },
      ]
    : role === 'headmaster'
    ? [
        { items: [{ key: 'dashboard', label: 'Dashboard', icon: Home }] },
        { title: 'Sekolah', icon: Users, items: [
          { key: 'master', label: 'Guru', icon: Users, badge: teachersList.length },
          { key: 'murid', label: 'Murid', icon: School, badge: studentsList.length },
        ] },
        { title: 'Operasional', icon: CalendarClock, items: [
          { key: 'monitoring', label: 'Monitoring', icon: Eye },
          { key: 'jadwal_token', label: 'Jadwal Uji', icon: CalendarClock },
          { key: 'pemulihan', label: 'Cari Murid & Pulihkan Sesi', icon: RefreshCw },
          { key: 'laporan', label: 'Laporan', icon: FileText },
        ] },
        { title: 'Pembelajaran', icon: BookOpen, items: [
          { key: 'bank_soal', label: 'Bank Soal', icon: BookOpen },
          { key: 'kelompok', label: 'Kelompok Belajar', icon: Layers },
          { key: 'checkin', label: 'Jurnal Pendampingan', icon: MessageSquareHeart, badge: unansweredCheckinsCount },
        ] },
      ]
    : [
        { items: [{ key: 'dashboard', label: 'Dashboard', icon: Home }] },
        { title: 'Kelas', icon: Users, items: [{ key: 'master', label: 'Data Murid', icon: Users, badge: studentsList.length }] },
        { title: 'Pembelajaran', icon: BookOpen, items: [
          { key: 'monitoring', label: 'Monitoring', icon: Eye },
          { key: 'jadwal_token', label: 'Token Ujian', icon: KeyRound, badge: tokensList.length },
          { key: 'pemulihan', label: 'Cari Murid & Pulihkan Sesi', icon: RefreshCw },
          { key: 'kelompok', label: 'Kelompok Belajar', icon: Layers },
          { key: 'checkin', label: 'Jurnal Pendampingan', icon: MessageSquareHeart, badge: unansweredCheckinsCount },
          { key: 'laporan', label: 'Laporan', icon: FileText },
        ] },
      ];

  const dashboardCards = role === 'super_admin'
    ? [
        { label: 'Koordinator Wilayah', value: supervisorsList.length, note: 'Data Korwil', target: 'master' as StaffTab, icon: Users },
        { label: 'Sekolah', value: schoolsList.length, note: 'Terdaftar di sistem', target: 'sekolah_npsn' as StaffTab, icon: School },
        { label: 'Laporan', value: reportsList.length, note: 'Laporan masuk', target: 'laporan' as StaffTab, icon: FileText },
        { label: 'Review Konten', value: 'V1.1', note: 'Pemeriksaan soal dan mapping', target: 'content_review_v1_1' as StaffTab, icon: BookOpen },
      ]
    : role === 'supervisor'
    ? [
        { label: 'Sekolah Binaan', value: schoolsList.length, note: 'Dalam wilayah Anda', target: 'master' as StaffTab, icon: School },
        { label: 'Siklus Aktif', value: activeCycle ? 1 : 0, note: activeCycle?.cycle_name || 'Belum ada siklus aktif', target: 'jadwal_token' as StaffTab, icon: CalendarClock },
        { label: 'Laporan', value: reportsList.length, note: 'Laporan wilayah', target: 'laporan' as StaffTab, icon: FileText },
      ]
    : role === 'headmaster'
    ? [
        { label: 'Guru', value: teachersList.length, note: 'Tenaga pendidik', target: 'master' as StaffTab, icon: Users },
        { label: 'Murid', value: studentsList.length, note: 'Peserta terdaftar', target: 'master' as StaffTab, icon: School },
        { label: 'Jadwal Uji', value: schedulesList.length, note: 'Jadwal sekolah', target: 'jadwal_token' as StaffTab, icon: CalendarClock },
        { label: 'Laporan', value: reportsList.length, note: 'Hasil dan evaluasi sekolah', target: 'laporan' as StaffTab, icon: FileText },
      ]
    : [
        { label: 'Murid', value: studentsList.length, note: 'Dalam tanggung jawab Anda', target: 'master' as StaffTab, icon: Users },
        { label: 'Token Ujian', value: tokensList.length, note: 'Token yang tersedia', target: 'jadwal_token' as StaffTab, icon: KeyRound },
        { label: 'Kelompok Belajar', value: 3, note: 'Pemetaan adaptif', target: 'kelompok' as StaffTab, icon: Layers },
        { label: 'Jurnal Pendampingan', value: unansweredCheckinsCount, note: 'Menunggu respons', target: 'checkin' as StaffTab, icon: MessageSquareHeart },
      ];

  useEffect(() => {
    if (role === 'teacher' && activeTab === 'bank_soal') setActiveTab('dashboard');
  }, [role, activeTab]);

  const allowedStaffRoles = ['super_admin', 'supervisor', 'headmaster', 'teacher'];
  if (!allowedStaffRoles.includes(role)) {
    return (
      <section role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
        <h2 className="font-bold">Akses staf tidak dikenali</h2>
        <p className="mt-1">Sesi ini tidak memiliki peran PANDU TKA yang valid. Silakan keluar dan masuk kembali atau hubungi Admin.</p>
      </section>
    );
  }

  return (
    <RoleSidebar
      roleTitle={role === 'super_admin' ? 'Admin' : role === 'supervisor' ? 'Pengawas / Korwil' : role === 'headmaster' ? 'Kepala Sekolah' : 'Guru'}
      userName={staff?.nama_lengkap}
      activeKey={activeTab}
      groups={sidebarGroups}
      onNavigate={(key) => setActiveTab(key as StaffTab)}
    >
    <div className="min-h-[calc(100vh-4rem)] space-y-5 bg-[#f0f0f1] p-4 pb-20 sm:p-6 sm:pb-6 lg:p-8">
      {confirmNode}
      {/* KARTU IDENTITAS PERAN AKTIF */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-block text-xs font-bold uppercase tracking-wider bg-blue-50 text-[#1868DB] px-2.5 py-0.5 rounded-full mb-1">
            {role === 'super_admin'
              ? 'Admin PANDU TKA'
              : role === 'supervisor'
              ? 'Korwil'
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
          type="button"
          onClick={fetchAllData}
          disabled={loadingList}
          className="inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
          Muat Ulang Data
        </button>
      </div>

      {/* NOTIFIKASI STATUS */}
      {feedback && (
        <div
          role={feedback.type === 'err' ? 'alert' : 'status'}
          aria-live={feedback.type === 'err' ? 'assertive' : 'polite'}
          className={`p-4 rounded-2xl border text-xs font-medium flex items-center justify-between gap-3 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" aria-hidden="true" />
            ) : (
              <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Tutup notifikasi"
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-800 hover:bg-white/60"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {activeTab === 'dashboard' && (
        <section className="space-y-5" aria-labelledby="role-dashboard-title">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-700">Ringkasan peran</p>
              <h2 id="role-dashboard-title" className="mt-1 text-xl font-extrabold text-slate-900">Dashboard {role === 'super_admin' ? 'Admin' : role === 'supervisor' ? 'Pengawas / Korwil' : role === 'headmaster' ? 'Kepala Sekolah' : 'Guru'}</h2>
              <p className="mt-1 text-sm text-slate-500">Ringkasan aktivitas dan akses cepat sesuai kewenangan Anda.</p>
            </div>
            <button type="button" onClick={fetchAllData} disabled={loadingList} className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"><RefreshCw className={`mr-2 inline h-4 w-4 ${loadingList ? 'animate-spin' : ''}`} />Perbarui</button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {dashboardCards.map((card) => { const Icon = card.icon; return (
              <button key={card.label} type="button" onClick={() => setActiveTab(card.target)} className="min-h-32 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
                <div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-slate-500">{card.label}</span><span className="rounded-xl bg-blue-50 p-2 text-blue-700"><Icon className="h-5 w-5" /></span></div>
                <div className="mt-3 text-2xl font-extrabold text-slate-900">{card.value}</div>
                <div className="mt-1 text-xs text-slate-500">{card.note}</div>
              </button>
            ); })}
          </div>
          {role === 'super_admin' && unreviewedReportsCount > 0 && <button type="button" onClick={() => setActiveTab('laporan')} className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-left text-sm font-semibold text-amber-900"><span>{unreviewedReportsCount} laporan memerlukan pemeriksaan.</span><span>Lihat laporan →</span></button>}
        </section>
      )}

      {activeTab === 'content_review_v1_1' && role === 'super_admin' && (
        <V11ContentReviewPanel adminSessionToken={staffSession?.session_token || ''} initialQuestionId={contentReviewQuestionId} />
      )}

      {activeTab === 'mapping_v1_1' && role === 'super_admin' && (
        <V11MappingApprovalPanel
          adminSessionToken={staffSession?.session_token || ''}
          onOpenContentReview={(questionId) => {
            setContentReviewQuestionId(questionId);
            setActiveTab('content_review_v1_1');
          }}
        />
      )}

      {activeTab === 'premium_school_questions' && role === 'super_admin' && (
        <AdminPremiumQuestionQueue adminSessionToken={staffSession?.session_token || ''} />
      )}

      {/* TAB 1: MASTER DATA */}
      {activeTab === 'master' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                {role === 'super_admin' && `Daftar Korwil (${supervisorsList.length})`}
                {role === 'supervisor' && `Daftar Sekolah Binaan & Kepala Sekolah (${schoolsList.length})`}
                {role === 'headmaster' && `Daftar Guru Satuan Pendidikan (${teachersList.length})`}
                {role === 'teacher' && `Daftar Peserta TKA & Akses Orang Tua (${studentsList.length})`}
              </h3>
              <p className="text-xs text-slate-500">
                Klik tombol tambah atau ikon ubah untuk membuka formulir modal pop-up
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {role === 'super_admin' && (
                <button
                  type="button"
                  onClick={() => openSupervisorModal()}
                  className="inline-flex items-center gap-1.5 bg-[#1868DB] hover:bg-blue-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-2xs transition"
                >
                  <Plus className="w-4 h-4" />
                  Tambah Korwil
                </button>
              )}

              {role === 'supervisor' && (
                <button
                  type="button"
                  onClick={() => openSchoolModal()}
                  className="inline-flex items-center gap-1.5 bg-[#1868DB] hover:bg-blue-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-2xs transition"
                >
                  <Plus className="w-4 h-4" />
                  Daftarkan Sekolah & KS
                </button>
              )}

              {role === 'headmaster' && (
                <button
                  type="button"
                  onClick={() => openTeacherModal()}
                  className="inline-flex items-center gap-1.5 bg-[#1868DB] hover:bg-blue-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-2xs transition"
                >
                  <Plus className="w-4 h-4" />
                  Tambah Guru (NIP/NUPTK)
                </button>
              )}

              {role === 'teacher' && (
                <>
                  <button
                    type="button"
                    onClick={handleDownloadCsvTemplate}
                    className="inline-flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs px-3.5 py-2.5 rounded-xl transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Template CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFeedback(null);
                      setModalType('csv_import');
                    }}
                    className="inline-flex items-center gap-1.5 bg-blue-50 hover:bg-blue-100 text-[#1868DB] font-bold text-xs px-3.5 py-2.5 rounded-xl transition"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Upload CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => openStudentModal()}
                    className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-2xs transition"
                  >
                    <Plus className="w-4 h-4" />
                    Tambah Murid
                  </button>
                </>
              )}
            </div>
          </div>

          {role === 'super_admin' && (
            <div className="space-y-5">
              <div tabIndex={0} role="region" aria-label="Tabel data, geser ke samping untuk melihat kolom lain" className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <th className="p-3 font-bold">NIP &amp; PIN</th>
                      <th className="p-3 font-bold">Nama Korwil</th>
                      <th className="p-3 font-bold text-center">Sekolah Binaan</th>
                      <th className="p-3 font-bold text-center">Laporan</th>
                      <th className="p-3 font-bold text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {supervisorsList.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-6 text-center text-slate-400">
                          Belum ada data Korwil. Klik "Tambah Korwil".
                        </td>
                      </tr>
                    ) : (
                      supervisorsList.map((sp) => {
                        const isSelected = selectedSupervisorDetailId === sp.id;
                        return (
                          <tr
                            key={sp.id}
                            className={isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'}
                          >
                            <td className="p-3">
                              <p className="font-mono font-bold text-blue-700">{sp.login_id}</p>
                              <p className="text-xs font-mono text-slate-500">PIN: {sp.pin_code}</p>
                            </td>
                            <td className="p-3">
                              <p className="font-bold text-slate-800">{sp.nama_lengkap}</p>
                              <p className="text-xs text-slate-500">{sp.jabatan}</p>
                            </td>
                            <td className="p-3 text-center">
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedSupervisorDetailId(isSelected ? 'ALL' : sp.id)
                                }
                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-bold transition ${
                                  isSelected
                                    ? 'bg-[#1868DB] text-white'
                                    : 'bg-blue-50 text-[#1868DB] hover:bg-blue-100'
                                }`}
                                title="Lihat detail sekolah binaan Korwil ini"
                              >
                                <School className="w-3.5 h-3.5" />
                                <span>{sp.school_count || 0} Sekolah</span>
                              </button>
                            </td>
                            <td className="p-3 text-center">
                              <button
                                type="button"
                                onClick={() => {
                                  setReportFilterSupervisor(sp.id);
                                  setReportPage(1);
                                  setAdminReportTab('reports');
                                  setActiveTab('laporan');
                                }}
                                className="px-2.5 py-0.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                              >
                                {sp.report_count || 0} Laporan
                              </button>
                            </td>
                            <td className="p-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setSelectedSupervisorDetailId(isSelected ? 'ALL' : sp.id)
                                  }
                                  className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg bg-blue-50 text-[#1868DB] hover:bg-blue-100"
                                  title="Lihat Detail Sekolah Binaan"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openSupervisorModal(sp)}
                                  className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                                  title="Edit Korwil"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSupervisor(sp)}
                                  className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
                                  title="Hapus Korwil"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* DETAIL SEKOLAH BINAAN KORWIL (ADMIN PANDU TKA) */}
              <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                      <School className="w-4 h-4 text-[#1868DB]" />
                      <span>
                        Detail Sekolah Binaan{' '}
                        {selectedSupervisorObj
                          ? `• ${selectedSupervisorObj.nama_lengkap}`
                          : '(Seluruh Korwil)'}
                      </span>
                    </h4>
                    <p className="text-xs text-slate-600">
                      Menampilkan {adminSupervisedSchools.length} satuan pendidikan binaan beserta kepala sekolah, guru, murid, dan progres pemetaan TKA.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <select
                      value={selectedSupervisorDetailId}
                      onChange={(e) => setSelectedSupervisorDetailId(e.target.value)}
                      className="border border-slate-300 rounded-xl px-3 py-1.5 bg-white font-semibold text-slate-700"
                    >
                      <option value="ALL">Semua Korwil ({schoolsList.length} Sekolah)</option>
                      {supervisorsList.map((sp) => (
                        <option key={sp.id} value={sp.id}>
                          {sp.nama_lengkap} ({sp.school_count || 0} Sekolah)
                        </option>
                      ))}
                    </select>

                    <select
                      value={adminDetailCycleId}
                      onChange={(e) => setAdminDetailCycleId(e.target.value)}
                      className="border border-slate-300 rounded-xl px-3 py-1.5 bg-white font-semibold text-slate-700"
                    >
                      <option value="">Siklus Aktif Masing-Masing Korwil</option>
                      {cyclesList
                        .filter(
                          (c) =>
                            selectedSupervisorDetailId === 'ALL' ||
                            c.supervisor_id === selectedSupervisorDetailId
                        )
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.cycle_name} ({c.supervisor_nama || 'Korwil'}) {c.status === 'active' ? '• Aktif' : ''}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div tabIndex={0} role="region" aria-label="Tabel data, geser ke samping untuk melihat kolom lain" className="overflow-x-auto bg-white border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                        <th className="p-3 font-bold">NPSN &amp; Sekolah</th>
                        <th className="p-3 font-bold">Kepala Sekolah</th>
                        <th className="p-3 font-bold">Korwil Pembina</th>
                        <th className="p-3 font-bold text-center">Guru</th>
                        <th className="p-3 font-bold text-center">Murid</th>
                        <th className="p-3 font-bold text-center">Sudah Tes TKA</th>
                        <th className="p-3 font-bold text-center">Jadwal Aktif</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {adminSupervisedSchools.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="p-6 text-center text-slate-400">
                            Korwil ini belum mendaftarkan sekolah binaan.
                          </td>
                        </tr>
                      ) : (
                        adminSupervisedSchools.map((sc) => (
                          <tr key={sc.id} className="hover:bg-slate-50">
                            <td className="p-3">
                              <p className="font-bold text-slate-900">{sc.nama_sekolah}</p>
                              <p className="text-xs text-slate-500 font-mono">
                                NPSN: {sc.npsn} • {sc.jenjang} • Kec. {sc.kecamatan || '-'}
                              </p>
                            </td>
                            <td className="p-3">
                              <p className="font-semibold text-slate-800">{sc.nama_kepsek || '-'}</p>
                              {sc.nip_kepsek && (
                                <p className="text-xs font-mono text-slate-500">
                                  NIP: {sc.nip_kepsek}
                                </p>
                              )}
                            </td>
                            <td className="p-3">
                              <p className="font-semibold text-blue-800">{sc.supervisor_nama || '-'}</p>
                              {sc.supervisor_nip && (
                                <p className="text-xs font-mono text-slate-500">
                                  {sc.supervisor_nip}
                                </p>
                              )}
                            </td>
                            <td className="p-3 text-center font-bold text-slate-700">
                              {sc.teacher_count ?? 0}
                            </td>
                            <td className="p-3 text-center font-bold text-slate-700">
                              {sc.student_count ?? 0}
                            </td>
                            <td className="p-3 text-center">
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">
                                {sc.assessed_count ?? 0} / {sc.student_count ?? 0}
                              </span>
                            </td>
                            <td className="p-3 text-center">
                              <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold">
                                {sc.schedule_count ?? 0} Jadwal
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <ScopedReportPanel
                  staffId={staff.id}
                  sessionToken={staffSession?.session_token}
                  role="super_admin"
                  cycleId={adminDetailCycleId || null}
                  supervisorId={selectedSupervisorDetailId}
                  title={`Rekap Capaian Sekolah Binaan per Siklus${
                    selectedSupervisorObj ? ` • ${selectedSupervisorObj.nama_lengkap}` : ''
                  }`}
                  compact
                />
              </div>
            </div>
          )}

          {role === 'supervisor' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-600">
                  Filter Jenjang Sekolah Binaan:
                </span>
                <div className="flex flex-wrap gap-1.5 text-xs font-bold">
                  {(['ALL', 'SD', 'SMP', 'SMA/SMK'] as const).map((jn) => (
                    <button
                      key={jn}
                      type="button"
                      onClick={() => setSchoolFilterJenjang(jn)}
                      className={`px-3 py-1 rounded-full transition ${
                        schoolFilterJenjang === jn
                          ? 'bg-[#1868DB] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {jn === 'ALL' ? 'Semua Jenjang' : jn}
                    </button>
                  ))}
                </div>
              </div>
              <div tabIndex={0} role="region" aria-label="Tabel data, geser ke samping untuk melihat kolom lain" className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <th className="p-3 font-bold">NPSN (Login KS)</th>
                      <th className="p-3 font-bold">Satuan Pendidikan</th>
                      <th className="p-3 font-bold">Kepala Sekolah</th>
                      <th className="p-3 font-bold text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {schoolsList.filter((sc) =>
                      schoolFilterJenjang === 'ALL' ? true : (sc.jenjang || 'SD') === schoolFilterJenjang
                    ).length === 0 ? (
                      <tr>
                        <td colSpan={4} className="p-6 text-center text-slate-400">
                          Belum ada sekolah binaan pada filter ini. Klik "Daftarkan Sekolah & KS".
                        </td>
                      </tr>
                    ) : (
                      schoolsList
                        .filter((sc) =>
                          schoolFilterJenjang === 'ALL' ? true : (sc.jenjang || 'SD') === schoolFilterJenjang
                        )
                        .map((sc) => (
                          <tr key={sc.id} className="hover:bg-slate-50">
                            <td className="p-3 font-mono font-bold text-blue-700">{sc.npsn}</td>
                            <td className="p-3">
                              <p className="font-bold text-slate-800">{sc.nama_sekolah}</p>
                              <p className="text-xs text-slate-500">
                                {sc.jenjang} • Kec. {sc.kecamatan || '-'}
                              </p>
                            </td>
                            <td className="p-3">
                              <p className="font-semibold text-slate-800">{sc.nama_kepsek || '-'}</p>
                              {sc.nip_kepsek && (
                                <p className="text-xs font-mono text-slate-500">NIP: {sc.nip_kepsek}</p>
                              )}
                            </td>
                            <td className="p-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openSchoolModal(sc)}
                                  className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                                  title="Edit Sekolah & Kepala Sekolah"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSchoolKs(sc)}
                                  className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
                                  title="Hapus Sekolah & Kepala Sekolah"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {role === 'headmaster' && (
            <div tabIndex={0} role="region" aria-label="Tabel data, geser ke samping untuk melihat kolom lain" className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <th className="p-3 font-bold">NUPTK & PIN</th>
                    <th className="p-3 font-bold">Nama Guru</th>
                    <th className="p-3 font-bold">Rombel Binaan</th>
                    <th className="p-3 font-bold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {teachersList.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-6 text-center text-slate-400">
                        Belum ada data Guru. Klik "Tambah Guru (NIP/NUPTK)".
                      </td>
                    </tr>
                  ) : (
                    teachersList.map((tc) => (
                      <tr key={tc.id} className="hover:bg-slate-50">
                        <td className="p-3">
                          <p className="font-mono font-bold text-indigo-700">{tc.login_id}</p>
                          <p className="text-xs font-mono text-slate-500">PIN: {tc.pin_code}</p>
                        </td>
                        <td className="p-3 font-semibold text-slate-800">{tc.nama_lengkap}</td>
                        <td className="p-3 text-slate-600">{tc.kelas_binaan || '-'}</td>
                        <td className="p-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openTeacherModal(tc)}
                              className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                              title="Edit Guru"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTeacher(tc)}
                              className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
                              title="Hapus Guru"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {role === 'teacher' && (
            <div tabIndex={0} role="region" aria-label="Tabel data, geser ke samping untuk melihat kolom lain" className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <th className="p-3 font-bold">Murid & NISN</th>
                    <th className="p-3 font-bold">Orang Tua & Kode Wali</th>
                    <th className="p-3 font-bold">B. Indonesia</th>
                    <th className="p-3 font-bold">Matematika</th>
                    {!hideEnglishForStaffSchool && <th className="p-3 font-bold">B. Inggris</th>}
                    <th className="p-3 font-bold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {studentsList.length === 0 ? (
                    <tr>
                      <td colSpan={hideEnglishForStaffSchool ? 5 : 6} className="p-6 text-center text-slate-400">
                        Belum ada peserta TKA terdaftar. Gunakan "Tambah Murid" atau "Upload CSV".
                      </td>
                    </tr>
                  ) : (
                    studentsList.map((st) => {
                      const bIndo = LEVEL_BADGE[st.active_level_bindo] || LEVEL_BADGE.level_0;
                      const bMtk = LEVEL_BADGE[st.active_level_mtk] || LEVEL_BADGE.level_0;
                      const bBing = LEVEL_BADGE[st.active_level_bing] || LEVEL_BADGE.level_0;
                      return (
                        <tr key={st.id} className="hover:bg-slate-50">
                          <td className="p-3">
                            <p className="font-bold text-slate-800">{st.nama_siswa}</p>
                            <p className="text-xs font-mono text-slate-500">
                              NISN: {st.nisn} • Kls {st.kelas}
                            </p>
                          </td>
                          <td className="p-3">
                            <p className="text-slate-700 font-medium">{st.nama_orang_tua || '-'}</p>
                            <button
                              type="button"
                              onClick={() => handleCopy(st.parent_access_code)}
                              className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 font-mono font-bold text-xs hover:bg-purple-100"
                            >
                              <KeyRound className="w-3 h-3" />
                              <span>{st.parent_access_code}</span>
                              <Copy className="w-3 h-3 ml-0.5" />
                              {copiedCode === st.parent_access_code && (
                                <span className="text-xs text-emerald-700 ml-1">Tersalin!</span>
                              )}
                            </button>
                          </td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded-full font-bold text-xs ${bIndo.cls}`}>
                              {bIndo.label}
                            </span>
                          </td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded-full font-bold text-xs ${bMtk.cls}`}>
                              {bMtk.label}
                            </span>
                          </td>
                          {!hideEnglishForStaffSchool && (
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-full font-bold text-xs ${bBing.cls}`}>
                                {bBing.label}
                              </span>
                            </td>
                          )}
                          <td className="p-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openStudentModal(st)}
                                className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                                title="Edit Murid"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteStudent(st)}
                                className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
                                title="Hapus Murid"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB KEPALA SEKOLAH: DAFTAR MURID (READ-ONLY) */}
      {activeTab === 'murid' && role === 'headmaster' && (
        <section className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-base text-slate-900">Daftar Murid ({studentsList.length})</h3>
              <p className="text-xs text-slate-500 mt-1">Data murid satuan pendidikan. Halaman ini hanya untuk melihat data.</p>
            </div>
            <button type="button" onClick={fetchAllData} disabled={loadingList} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
              <RefreshCw className={`h-3.5 w-3.5 ${loadingList ? 'animate-spin' : ''}`} /> Muat Ulang
            </button>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <p className="text-xs text-slate-500">Total murid terdaftar: <strong className="text-slate-800">{studentsList.length}</strong></p>
            <input type="search" value={headmasterStudentSearch} onChange={(e) => { setHeadmasterStudentSearch(e.target.value); setHeadmasterStudentPage(1); }} placeholder="Cari nama, NISN, kelas, atau guru..." aria-label="Cari murid" className="w-full sm:w-80 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
          </div>
          <div tabIndex={0} role="region" aria-label="Daftar murid, geser ke samping untuk melihat kolom lain" className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-600"><tr>
                <th className="px-3 py-3 font-bold">No.</th><th className="px-3 py-3 font-bold">Nama Murid</th><th className="px-3 py-3 font-bold">NISN</th><th className="px-3 py-3 font-bold">Kelas</th><th className="px-3 py-3 font-bold">Nama Guru Kelas</th>
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedHeadmasterStudents.map((student, index) => (
                  <tr key={student.id} className="hover:bg-slate-50">
                    <td className="px-3 py-3 text-slate-500">{(headmasterStudentPage - 1) * HEADMASTER_STUDENTS_PER_PAGE + index + 1}</td>
                    <td className="px-3 py-3 font-semibold text-slate-800">{student.nama_siswa || '-'}</td><td className="px-3 py-3 font-mono text-slate-600">{student.nisn || '-'}</td><td className="px-3 py-3 text-slate-700">{student.kelas || '-'}</td><td className="px-3 py-3 text-slate-700">{getHeadmasterStudentTeacherName(student)}</td>
                  </tr>
                ))}
                {filteredHeadmasterStudents.length === 0 && <tr><td colSpan={5} className="px-3 py-8 text-center text-slate-400">{studentsList.length === 0 ? 'Belum ada data murid.' : 'Murid tidak ditemukan.'}</td></tr>}
              </tbody>
            </table>
          </div>
          {filteredHeadmasterStudents.length > 0 && <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-xs text-slate-500">Menampilkan {(headmasterStudentPage - 1) * HEADMASTER_STUDENTS_PER_PAGE + 1}–{Math.min(headmasterStudentPage * HEADMASTER_STUDENTS_PER_PAGE, filteredHeadmasterStudents.length)} dari {filteredHeadmasterStudents.length} murid</p>
            {headmasterStudentTotalPages > 1 && <nav aria-label="Navigasi halaman daftar murid" className="flex items-center justify-center gap-2">
              <button type="button" onClick={() => setHeadmasterStudentPage((page) => Math.max(1, page - 1))} disabled={headmasterStudentPage === 1} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40">Sebelumnya</button>
              <span className="min-w-[90px] text-center text-xs font-semibold text-slate-600">Halaman {headmasterStudentPage} / {headmasterStudentTotalPages}</span>
              <button type="button" onClick={() => setHeadmasterStudentPage((page) => Math.min(headmasterStudentTotalPages, page + 1))} disabled={headmasterStudentPage >= headmasterStudentTotalPages} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-40">Berikutnya</button>
            </nav>}
          </div>}
          <p className="text-[11px] text-slate-400">Kepala Sekolah tidak dapat mengubah atau menghapus data murid dari halaman ini.</p>
        </section>
      )}

      {/* TAB KHUSUS ADMIN: BERITA & ARTIKEL */}
      {activeTab === 'pengumuman' && role === 'super_admin' && (
        <ArticleManager adminSessionToken={staffSession?.session_token || ''} />
      )}

      {/* TAB 2: MONITORING CHART & LAPORAN DIAGNOSTIK PER MURID */}
      {activeTab === 'monitoring' && (
        <MonitoringAnalyticsView staffSession={staffSession} schedules={schedulesList.filter((schedule) => schedule.is_active !== false)} />
      )}

      {/* TAB ADMIN: DATA SEKOLAH (NPSN) & CHECKBOX AKSES KURATOR + JADWAL MANDIRI */}
      {activeTab === 'sekolah_npsn' && role === 'super_admin' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <School className="w-4 h-4 text-[#1868DB]" />
                <span>Manajemen Data Sekolah (NPSN) &amp; Izin Akses Latihan Mandiri</span>
              </h3>
              <p className="text-xs text-slate-500">
                Checkbox <strong>Aktif NPSN</strong> berlaku ganda: mengatur izin login sekolah ke Sub-sistem Bank Soal Latihan TKA sekaligus izin membuat jadwal latihan mandiri (10–30 soal tanpa token).
              </p>
            </div>
            <button
              type="button"
              onClick={() => openAdminSchoolModal()}
              className="inline-flex items-center gap-1.5 bg-[#1868DB] hover:bg-blue-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl"
            >
              <Plus className="w-4 h-4" />
              Tambah Sekolah (NPSN)
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap gap-1.5 font-bold">
              {(['ALL', 'SD', 'SMP', 'SMA/SMK'] as const).map((jn) => (
                <button
                  key={jn}
                  type="button"
                  onClick={() => setAdminSchoolFilterJenjang(jn)}
                  className={`px-3 py-1.5 rounded-xl border transition ${
                    adminSchoolFilterJenjang === jn
                      ? 'bg-[#1868DB] text-white border-[#1868DB]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {jn === 'ALL' ? 'Semua Jenjang' : jn}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={adminSchoolSearch}
              onChange={(e) => setAdminSchoolSearch(e.target.value)}
              placeholder="Cari NPSN atau nama sekolah..."
              className="border border-slate-300 rounded-xl px-3.5 py-2 bg-slate-50 min-w-[230px]"
            />
          </div>

          <div tabIndex={0} role="region" aria-label="Tabel data, geser ke samping untuk melihat kolom lain" className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <th className="p-3 font-bold">NPSN &amp; Satuan Pendidikan</th>
                  <th className="p-3 font-bold text-center">Jenjang</th>
                  <th className="p-3 font-bold">Korwil &amp; Kepsek</th>
                  <th className="p-3 font-bold text-center">Status Sekolah</th>
                  <th className="p-3 font-bold text-center">Checkbox Aktif Kurator &amp; Latihan Mandiri</th>
                  <th className="p-3 font-bold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {schoolsList
                  .filter((sc) => {
                    if (
                      adminSchoolFilterJenjang !== 'ALL' &&
                      (sc.jenjang || 'SD') !== adminSchoolFilterJenjang
                    ) {
                      return false;
                    }
                    const q = adminSchoolSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      String(sc.npsn || '').toLowerCase().includes(q) ||
                      String(sc.nama_sekolah || '').toLowerCase().includes(q)
                    );
                  })
                  .map((sc) => {
                    const isSchoolActive = sc.is_active !== false;
                    const isCuratorActive = Boolean(sc.curator_access_active);
                    return (
                      <tr key={sc.id} className="hover:bg-slate-50">
                        <td className="p-3">
                          <p className="font-bold text-slate-900">{sc.nama_sekolah}</p>
                          <p className="font-mono text-xs text-blue-700 font-bold">
                            NPSN: {sc.npsn}
                          </p>
                          <p className="text-xs text-slate-500">
                            Kec. {sc.kecamatan || '-'}, {sc.kabupaten || 'Pacitan'}
                          </p>
                        </td>
                        <td className="p-3 text-center">
                          <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 font-bold text-xs">
                            {sc.jenjang || 'SD'}
                          </span>
                        </td>
                        <td className="p-3">
                          <p className="font-semibold text-slate-800">{sc.supervisor_nama || 'Belum ditautkan'}</p>
                          <p className="text-xs text-slate-500">KS: {sc.nama_kepsek || '-'}</p>
                        </td>
                        <td className="p-3 text-center">
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleToggleSchoolActive(sc)}
                            className={`px-2.5 py-1 rounded-full font-bold text-xs transition ${
                              isSchoolActive
                                ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'
                                : 'bg-rose-100 text-rose-700 hover:bg-rose-200'
                            }`}
                          >
                            {isSchoolActive ? 'Aktif' : 'Nonaktif'}
                          </button>
                        </td>
                        <td className="p-3">
                          <label className="inline-flex items-center justify-center gap-2 cursor-pointer select-none px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-blue-50/50 w-full">
                            <input
                              type="checkbox"
                              checked={isCuratorActive}
                              disabled={submitting}
                              onChange={() => handleToggleSchoolCuratorAccess(sc)}
                              className="w-4 h-4 accent-[#1868DB]"
                            />
                            <span
                              className={`text-xs font-extrabold ${
                                isCuratorActive ? 'text-emerald-700' : 'text-slate-500'
                              }`}
                            >
                              {isCuratorActive ? 'Aktif (Boleh Login & Buat Jadwal)' : 'Nonaktif (Terkunci)'}
                            </span>
                          </label>
                        </td>
                        <td className="p-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openAdminSchoolModal(sc)}
                              className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                              title="Ubah Data Sekolah NPSN"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            {isCuratorActive && (
                              <button
                                type="button"
                                onClick={() => handleGenerateCuratorPin(sc)}
                                disabled={submitting}
                                className="px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 font-bold text-xs disabled:opacity-50"
                                title="Buat atau reset PIN login alternatif untuk sekolah tanpa NIP"
                              >
                                Buat/Reset PIN
                              </button>
                            )}
                            {isCuratorActive && onOpenCuratorPortal && (
                              <button
                                type="button"
                                onClick={() => onOpenCuratorPortal(sc.npsn)}
                                className="px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold text-xs"
                              >
                                Buka Kurator
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>

          {adminSchoolModalOpen && (
            <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-2xs flex items-center justify-center p-4">
              <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                  <h4 className="font-extrabold text-sm text-slate-900">
                    {editingAdminSchoolId ? 'Ubah Data Sekolah (NPSN)' : 'Tambah Data Sekolah (NPSN)'}
                  </h4>
                  <button
                    type="button"
                    onClick={() => setAdminSchoolModalOpen(false)}
                    className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <form onSubmit={handleSaveAdminSchool} className="p-5 space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">NPSN *</label>
                      <input
                        type="text"
                        required
                        value={admSchoolNpsn}
                        onChange={(e) => setAdmSchoolNpsn(e.target.value)}
                        className="w-full border border-slate-300 rounded-xl px-3 py-2 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Jenjang *</label>
                      <select
                        value={admSchoolJenjang}
                        onChange={(e) => setAdmSchoolJenjang(e.target.value as any)}
                        className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                      >
                        <option value="SD">SD</option>
                        <option value="SMP">SMP</option>
                        <option value="SMA/SMK">SMA/SMK</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Nama Sekolah *</label>
                    <input
                      type="text"
                      required
                      value={admSchoolNama}
                      onChange={(e) => setAdmSchoolNama(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Kecamatan</label>
                      <input
                        type="text"
                        value={admSchoolKec}
                        onChange={(e) => setAdmSchoolKec(e.target.value)}
                        className="w-full border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Korwil Pembina</label>
                      <select
                        value={admSchoolSupId}
                        onChange={(e) => setAdmSchoolSupId(e.target.value)}
                        className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                      >
                        <option value="">-- Pilih Korwil --</option>
                        {supervisorsList.map((sp) => (
                          <option key={sp.id} value={sp.id}>
                            {sp.nama_lengkap}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Nama Kepala Sekolah</label>
                      <input
                        type="text"
                        value={admSchoolKepsek}
                        onChange={(e) => setAdmSchoolKepsek(e.target.value)}
                        className="w-full border border-slate-300 rounded-xl px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">NIP Kepala Sekolah</label>
                      <input
                        type="text"
                        value={admSchoolNipKepsek}
                        onChange={(e) => setAdmSchoolNipKepsek(e.target.value)}
                        className="w-full border border-slate-300 rounded-xl px-3 py-2 font-mono"
                      />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 font-bold text-slate-700 pt-1">
                    <input
                      type="checkbox"
                      checked={admSchoolActive}
                      onChange={(e) => setAdmSchoolActive(e.target.checked)}
                    />
                    <span>Status Sekolah Aktif</span>
                  </label>
                  <label className="flex items-center gap-2 font-bold text-indigo-800 bg-indigo-50 p-2.5 rounded-xl border border-indigo-200">
                    <input
                      type="checkbox"
                      checked={editingAdminSchoolId ? admSchoolCuratorActive : false}
                      disabled
                      aria-label="Status akses Kurator dan Jadwal Mandiri dikelola melalui Manage"
                    />
                    <span>Aktifkan Akses NPSN Kurator &amp; Jadwal Mandiri Tanpa Token</span>
                  </label>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setAdminSchoolModalOpen(false)}
                      className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-4 py-2 rounded-xl bg-[#1868DB] text-white font-bold"
                    >
                      {submitting ? 'Menyimpan...' : 'Simpan Sekolah'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {generatedCuratorPin && (
            <div className="fixed inset-0 z-[70] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="w-full max-w-sm rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
                <div className="px-5 py-4 bg-emerald-50 border-b border-emerald-100">
                  <h4 className="font-extrabold text-sm text-emerald-900">PIN Kurator Berhasil Dibuat</h4>
                  <p className="text-xs text-emerald-800 mt-1">{generatedCuratorPin.schoolName} · NPSN {generatedCuratorPin.npsn}</p>
                </div>
                <div className="p-5 space-y-3">
                  <p className="text-xs text-slate-600">Sampaikan PIN ini kepada Kepala Sekolah. PIN hanya ditampilkan sekarang dan tidak dapat dilihat kembali. Pembuatan PIN baru akan membatalkan PIN dan sesi sebelumnya.</p>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-center">
                    <div className="font-mono text-3xl font-black tracking-[0.35em] text-slate-900">{generatedCuratorPin.pin}</div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(generatedCuratorPin.pin);
                        setFeedback({ type: 'ok', text: 'PIN berhasil disalin.' });
                      } catch {
                        setFeedback({ type: 'err', text: 'Tidak dapat menyalin otomatis. Silakan salin PIN yang tampil.' });
                      }
                    }}
                    className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Salin PIN
                  </button>
                  <button
                    type="button"
                    onClick={() => setGeneratedCuratorPin(null)}
                    className="w-full rounded-xl bg-[#1868DB] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-blue-700"
                  >
                    Saya Sudah Mencatat PIN
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: TATA KELOLA SIKLUS, JADWAL, & TOKEN RESMI */}
      {activeTab === 'jadwal_token' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
          {role === 'supervisor' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    Periode Siklus Pemetaan (Kendali Waktu Korwil)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Tetapkan rentang waktu siklus (misal 1 minggu) sebagai acuan jadwal sekolah binaan
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openCycleModal()}
                  className="inline-flex items-center gap-1.5 bg-[#1868DB] hover:bg-blue-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl"
                >
                  <Plus className="w-4 h-4" />
                  Buka Siklus Baru
                </button>
              </div>

              <div className="space-y-3">
                {cyclesList.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    Belum ada periode siklus. Klik "Buka Siklus Baru" untuk memulai.
                  </p>
                ) : (
                  cyclesList.map((cy) => {
                    const isDetailOpen = detailCycleId === cy.id;
                    return (
                      <div
                        key={cy.id}
                        className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-slate-900">{cy.cycle_name}</span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-xs font-bold uppercase ${
                                  cy.status === 'active'
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : 'bg-slate-200 text-slate-600'
                                }`}
                              >
                                {cy.status === 'active' ? 'Aktif' : 'Ditutup'}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 mt-0.5">
                              Periode: <strong>{cy.start_date}</strong> s.d. <strong>{cy.end_date}</strong>
                            </p>
                            {cy.notes && <p className="text-xs text-slate-500 mt-1">{cy.notes}</p>}
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDetailCycleId(isDetailOpen ? null : cy.id)}
                              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                                isDetailOpen
                                  ? 'bg-[#1868DB] text-white'
                                  : 'bg-blue-50 text-[#1868DB] hover:bg-blue-100'
                              }`}
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>{isDetailOpen ? 'Tutup Detail' : 'Detail Siklus'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => openCycleModal(cy)}
                              className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                              title="Edit Siklus"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>

                            {cy.status === 'active' ? (
                              <button
                                type="button"
                                onClick={() => handleCloseCycle(cy.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-bold"
                                title="Tutup Siklus"
                              >
                                <Lock className="w-3.5 h-3.5" />
                                <span>Tutup</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleReopenCycle(cy.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-bold"
                                title="Aktifkan Kembali Siklus"
                              >
                                <Unlock className="w-3.5 h-3.5" />
                                <span>Aktifkan</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleDeleteCycle(cy)}
                              className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
                              title="Hapus Siklus Kosong"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {isDetailOpen && (
                          <ScopedReportPanel
                            staffId={staff.id}
                  sessionToken={staffSession?.session_token}
                            role="supervisor"
                            cycleId={cy.id}
                            title={`Detail Siklus: ${cy.cycle_name}`}
                            subtitle={`Laporan per sekolah binaan pada periode ${cy.start_date} s.d. ${cy.end_date}`}
                            compact
                          />
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}

          {role === 'headmaster' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    Jadwal Uji Satuan Pendidikan
                  </h3>
                  <p className="text-xs text-slate-500">
                    {activeCycle
                      ? `Rentang Tanggal Korwil (${activeCycle.cycle_name}): ${activeCycle.start_date} s.d. ${activeCycle.end_date}`
                      : 'Menunggu Korwil membuka periode siklus aktif'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!activeCycle}
                  onClick={openScheduleModal}
                  className="inline-flex items-center gap-1.5 bg-[#1868DB] hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold text-xs px-4 py-2.5 rounded-xl"
                >
                  <Plus className="w-4 h-4" />
                  Tetapkan Jadwal Sekolah
                </button>
              </div>

              <div className="space-y-2.5">
                {schedulesList.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    Belum ada jadwal uji sekolah yang ditetapkan pada siklus ini.
                  </p>
                ) : (
                  schedulesList.map((sc) => {
                    const isOutOfCycle =
                      activeCycle &&
                      (sc.exam_date < activeCycle.start_date || sc.exam_date > activeCycle.end_date);
                    const isTodaySched = sc.exam_date === todayJakarta;
                    const isDetailOpen = detailScheduleId === sc.id;
                    return (
                      <div
                        key={sc.id}
                        className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="space-y-1">
                            <p className="font-bold text-slate-900">{sc.session_label}</p>
                            <p className="text-slate-600">
                              Tanggal: <strong>{sc.exam_date}</strong> • Pukul {sc.start_time} – {sc.end_time} WIB
                            </p>
                            <div className="flex flex-wrap gap-1 pt-0.5">
                              {getScheduleMapels(sc)
                                .filter((m) => !hideEnglishForStaffSchool || !isEnglishMapel(m))
                                .map((m) => (
                                  <span
                                    key={m}
                                    className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 border border-blue-100 font-bold text-xs"
                                  >
                                    {m}
                                  </span>
                                ))}
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setDetailScheduleId(isDetailOpen ? null : sc.id)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-xs transition ${
                                isDetailOpen
                                  ? 'bg-[#1868DB] text-white'
                                  : 'bg-blue-50 text-[#1868DB] hover:bg-blue-100'
                              }`}
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>{isDetailOpen ? 'Tutup Detail' : 'Detail Jadwal'}</span>
                            </button>
                            <span
                              className={`px-2.5 py-1 rounded-full font-bold text-xs ${
                                isOutOfCycle
                                  ? 'bg-amber-100 text-amber-800'
                                  : isTodaySched
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-blue-100 text-blue-800'
                              }`}
                            >
                              {isOutOfCycle
                                ? 'Di Luar Rentang Siklus'
                                : isTodaySched
                                ? 'Aktif Hari Ini'
                                : 'Terjadwal'}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteSchedule(sc)}
                              className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
                              title="Hapus Jadwal Sekolah"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {isDetailOpen && (
                          <ScopedReportPanel
                            staffId={staff.id}
                  sessionToken={staffSession?.session_token}
                            role="headmaster"
                            scheduleId={sc.id}
                            schoolJenjang={school?.jenjang}
                            title={`Detail Jadwal Uji: ${sc.session_label}`}
                            subtitle={`Laporan per kelas (${sc.exam_date})`}
                            compact
                          />
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}

          {role === 'teacher' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    Token Ujian Resmi Kelas ({tokensList.length} Token Aktif pada Siklus Berjalan)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Token hanya dapat dirilis tepat pada tanggal, jam, dan mata uji dari jadwal Kepala Sekolah ({todayJakarta} WIB), otomatis terhapus saat berada di luar jadwal, membatasi murid maksimal 1 kali tes per mata uji per siklus, dan menghasilkan 30 soal setara berbeda tiap murid.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={releasableSchedules.length === 0}
                  onClick={openTokenModal}
                  className="inline-flex items-center gap-1.5 bg-[#1868DB] hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold text-xs px-4 py-2.5 rounded-xl"
                >
                  <KeyRound className="w-4 h-4" />
                  Terbitkan Token Resmi
                </button>
              </div>

              {cleanedTokensCount > 0 && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                  <strong>{cleanedTokensCount} token</strong> di luar jadwal Kepala Sekolah telah dihapus otomatis dari sistem.
                </div>
              )}

              {schedulesList.length === 0 ? (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                  Kepala Sekolah belum menetapkan jadwal uji aktif pada siklus berjalan.
                </div>
              ) : releasableSchedules.length === 0 ? (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 space-y-1">
                  <p className="font-bold">
                    Rilis token belum dapat dilakukan pada tanggal/jam saat ini ({todayJakarta} • {timeJakarta.slice(0, 5)} WIB).
                  </p>
                  <p>
                    {todaySchedules.length > 0
                      ? `Jadwal sekolah hari ini (${todaySchedules
                          .map((s) => `${s.start_time?.slice(0, 5)}–${s.end_time?.slice(0, 5)} WIB`)
                          .join(', ')}) belum dimulai atau sudah berakhir.`
                      : `Jadwal sekolah yang ditetapkan Kepala Sekolah: ${schedulesList
                          .slice(0, 3)
                          .map((s) => `${s.exam_date} (${s.start_time?.slice(0, 5)}–${s.end_time?.slice(0, 5)} WIB)`)
                          .join(', ')}. Tombol rilis token otomatis aktif tepat pada tanggal & jam jadwal tersebut.`}
                  </p>
                </div>
              ) : null}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {tokensList.map((tk) => (
                  <div
                    key={tk.id}
                    className={`p-4 rounded-2xl border space-y-2.5 ${
                      tk.is_open ? 'bg-blue-50/40 border-blue-200' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-600">{tk.token_label}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                          tk.is_open
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {tk.is_open ? 'Terbuka' : 'Ditutup'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-slate-200">
                      <span className="font-mono font-extrabold text-base text-[#1868DB] tracking-wider">
                        {tk.token_code}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(tk.token_code)}
                        className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-600"
                        title="Salin Token"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="text-xs text-slate-600 space-y-0.5">
                      <p>Mata Uji: <strong>{tk.mapel_scope}</strong></p>
                      <p>Terpakai: <strong>{tk.usage_count || 0} sesi murid</strong></p>
                      <p>Durasi Pengerjaan: <strong>{tk.exam_duration_minutes || 90} menit</strong></p>
                      <p className="text-xs text-slate-500">
                        Masa Aktif Token berakhir: {new Date(tk.valid_until).toLocaleString('id-ID')}
                      </p>
                    </div>

                    {tk.is_open ? (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void handleToggleToken(tk.id, false)}
                        className="w-full py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-rose-50 text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                      >
                        <Lock className="w-3.5 h-3.5" /> Tutup Token
                      </button>
                    ) : (
                      <div className="space-y-2">
                        <label className="block text-[11px] font-bold text-slate-600">Tambahan masa aktif untuk mulai ujian</label>
                        <select
                          value={tokenExtendDuration}
                          onChange={(event) => setTokenExtendDuration(Number(event.target.value))}
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                          aria-label="Durasi perpanjangan token"
                        >
                          {[5, 15, 30, 60, 90, 120].map((minutes) => (
                            <option key={minutes} value={minutes}>{minutes} menit</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => void handleToggleToken(tk.id, true)}
                          className="w-full py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <Unlock className="w-3.5 h-3.5" /> Buka &amp; Perpanjang
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>


            </>
          )}
        </div>
      )}

      {activeTab === 'pemulihan' && (role === 'teacher' || role === 'headmaster') && (
        <div className="space-y-3">
              <section className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 space-y-3">
                <div>
                  <h4 className="text-sm font-extrabold text-slate-900">Cari Murid &amp; Pulihkan Sesi</h4>
                  <p className="mt-1 text-xs text-slate-600">
                    Gunakan saat murid mengalami kendala. Cari berdasarkan nama atau NISN; daftar seluruh murid tidak ditampilkan.
                  </p>
                </div>
                <form
                  className="flex flex-col sm:flex-row gap-2"
                  onSubmit={(event) => { event.preventDefault(); void handleSearchExamRecovery(); }}
                >
                  <input
                    type="search"
                    value={recoveryQuery}
                    onChange={(event) => { setRecoveryQuery(event.target.value); setRecoverySearched(false); setRecoveryResults([]); }}
                    placeholder="Ketik nama murid atau NISN (min. 3 karakter)"
                    className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm"
                    aria-label="Cari nama atau NISN murid"
                  />
                  <button
                    type="submit"
                    disabled={recoveryLoading || recoveryQuery.trim().length < 3}
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50"
                  >
                    <Search className="h-4 w-4" />
                    {recoveryLoading ? 'Mencari…' : 'Cari Murid'}
                  </button>
                </form>
                {recoverySearched && !recoveryLoading && (
                  recoveryResults.length === 0 ? (
                    <p className="rounded-xl bg-white p-3 text-xs text-slate-600">Tidak ada data sesi yang cocok dengan pencarian ini.</p>
                  ) : (
                    <div className="space-y-2">
                      {recoveryResults.map((item) => {
                        const status = item.work_status || 'not_started';
                        const isFinalized = status === 'submitted' || status === 'completed_auto';
                        const statusLabel = status === 'submitted' ? 'Selesai'
                          : status === 'completed_auto' ? 'Selesai otomatis karena waktu habis'
                          : status === 'needs_review' ? 'Perlu pemeriksaan'
                          : status === 'in_progress' ? 'Sedang mengerjakan'
                          : status === 'interrupted' ? 'Perlu pemulihan' : 'Belum mulai';
                        const resetAlreadyApplied = Boolean(item.last_reset_at && item.session_created_at && new Date(item.last_reset_at).getTime() >= new Date(item.session_created_at).getTime());
                        const canReset = (status === 'in_progress' || status === 'interrupted') && !resetAlreadyApplied;
                        return (
                          <article key={item.token_id + ':' + item.student_id} className="rounded-xl border border-slate-200 bg-white p-3">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-slate-900">{item.nama_siswa}</p>
                                <p className="text-xs text-slate-500">NISN {item.nisn} · Kelas {item.kelas || '-'}</p>
                                <p className="mt-1 text-xs text-slate-700">{item.mapel} · {item.session_label || item.token_label || 'Sesi ujian'}</p>
                                <p className="text-[11px] text-slate-500">
                                  {item.exam_date ? new Date(item.exam_date + 'T00:00:00').toLocaleDateString('id-ID') : 'Tanggal tidak tersedia'}
                                  {' · '}Token {item.token_code}
                                </p>
                              </div>
                              <div className="flex shrink-0 flex-wrap items-center gap-2">
                                <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                                  status === 'submitted' || status === 'completed_auto' ? 'bg-emerald-100 text-emerald-700'
                                  : status === 'needs_review' ? 'bg-rose-100 text-rose-700'
                                  : status === 'in_progress' ? 'bg-blue-100 text-blue-700'
                                  : status === 'interrupted' ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-100 text-slate-600'
                                }`}>{statusLabel}</span>
                                {canReset && (
                                  <button
                                    type="button"
                                    disabled={submitting}
                                    onClick={() => void handleResetExamSession(item)}
                                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                                  >
                                    <RefreshCw className="h-3.5 w-3.5" /> Reset Sesi
                                  </button>
                                )}
                              </div>
                            </div>
                            {!isFinalized && (
                              <p className="mt-2 text-[11px] text-slate-500">
                                Progres tersimpan: {item.answered_count || 0} jawaban
                                {item.progress_updated_at ? ` · terakhir ${new Date(item.progress_updated_at).toLocaleString('id-ID')}` : ''}
                              </p>
                            )}
                            {isFinalized && <p className="mt-2 text-[11px] text-emerald-700">{status === 'completed_auto' ? 'Hasil difinalisasi otomatis karena waktu habis.' : 'Hasil sudah final.'} Reset dinonaktifkan.</p>}
                          </article>
                        );
                      })}
                    </div>
                  )
                )}
              </section>
        </div>
      )}

      {activeTab === 'pemulihan' && (role === 'super_admin' || role === 'supervisor') && (
        <ExamRecoveryAdminPanel
          staffSession={staffSession}
          role={role}
          schools={schoolsList}
          supervisors={supervisorsList}
        />
      )}

      {/* TAB 4: BANK SOAL TERSTANDAR */}
      {activeTab === 'bank_soal' && (
        <QuestionBankManager
          staffSession={staffSession}
          onOpenCuratorPortal={onOpenCuratorPortal}
        />
      )}

      {/* TAB 5: 3 KELOMPOK BELAJAR ADAPTIF */}
      {activeTab === 'kelompok' && (role === 'teacher' || role === 'headmaster') && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                Pemetaan 3 Kelompok Belajar Adaptif
              </h3>
              <p className="text-xs text-slate-500">
                Diferensiasi otomatis berdasarkan hasil diagnosis terakhir
              </p>
            </div>

            <div className="flex flex-wrap bg-slate-100 p-1 rounded-xl text-xs font-bold gap-0.5">
              <button
                type="button"
                onClick={() => setGroupMapel('bindo')}
                className={`px-3.5 py-1.5 rounded-lg transition ${
                  effectiveGroupMapel === 'bindo' ? 'bg-white text-[#1868DB] shadow-2xs' : 'text-slate-600'
                }`}
              >
                Bahasa Indonesia
              </button>
              <button
                type="button"
                onClick={() => setGroupMapel('mtk')}
                className={`px-3.5 py-1.5 rounded-lg transition ${
                  effectiveGroupMapel === 'mtk' ? 'bg-white text-[#1868DB] shadow-2xs' : 'text-slate-600'
                }`}
              >
                Matematika
              </button>
              {!hideEnglishForStaffSchool && (
                <button
                  type="button"
                  onClick={() => setGroupMapel('bing')}
                  className={`px-3.5 py-1.5 rounded-lg transition ${
                    effectiveGroupMapel === 'bing' ? 'bg-white text-[#1868DB] shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  Bahasa Inggris
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border-t-4 border-t-rose-500 border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-sm text-rose-700">1. Kelompok Fokus</span>
                <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold text-xs">
                  {kelompokFokus.length} Murid
                </span>
              </div>
              <p className="text-xs text-slate-600 bg-rose-50/70 p-2.5 rounded-xl">
                Pendampingan intensif prasyarat dasar & konsep konkret (Intervensi & Level 0).
              </p>
              <div className="divide-y divide-slate-100">
                {kelompokFokus.map((st) => (
                  <div key={st.id} className="py-2 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{st.nama_siswa}</span>
                    <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold text-xs">
                      {LEVEL_BADGE[st[levelKey] || 'level_0']?.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border-t-4 border-t-amber-500 border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-sm text-amber-800">2. Kelompok Terbimbing</span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 font-bold text-xs">
                  {kelompokTerbimbing.length} Murid
                </span>
              </div>
              <p className="text-xs text-slate-600 bg-amber-50/70 p-2.5 rounded-xl">
                Latihan terbimbing menghubungkan informasi & data sederhana (Level 1–2).
              </p>
              <div className="divide-y divide-slate-100">
                {kelompokTerbimbing.map((st) => (
                  <div key={st.id} className="py-2 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{st.nama_siswa}</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 font-bold text-xs">
                      Level 1–2
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl border-t-4 border-t-emerald-500 border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-sm text-emerald-700">3. Kelompok Mandiri</span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs">
                  {kelompokMandiri.length} Murid
                </span>
              </div>
              <p className="text-xs text-slate-600 bg-emerald-50/70 p-2.5 rounded-xl">
                Pengayaan penalaran kompleks & soal HOTS multi-variabel (Cakap & Mahir).
              </p>
              <div className="divide-y divide-slate-100">
                {kelompokMandiri.map((st) => (
                  <div key={st.id} className="py-2 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{st.nama_siswa}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-xs">
                      {LEVEL_BADGE[st[levelKey]]?.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MENU REPORT BERJENJANG UNTUK ADMIN, KORWIL, KS, DAN GURU */}
      {activeTab === 'laporan' &&
        (role === 'super_admin' || role === 'supervisor' || role === 'headmaster' || role === 'teacher') && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-5">
          {role === 'headmaster' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    Menu Report Jadwal Ujian Satuan Pendidikan
                  </h3>
                  <p className="text-xs text-slate-500">
                    Pilih jadwal ujian untuk meninjau partisipasi, rata-rata skor, dan sebaran level kognitif per kelas.
                  </p>
                </div>
                <select
                  value={reportSelectedScheduleId}
                  onChange={(e) => setReportSelectedScheduleId(e.target.value)}
                  className="border border-slate-300 rounded-xl px-3.5 py-2 text-xs bg-white font-semibold text-slate-800"
                >
                  {schedulesList.length === 0 ? (
                    <option value="">Belum Ada Jadwal Uji</option>
                  ) : (
                    schedulesList.map((sch) => (
                      <option key={sch.id} value={sch.id}>
                        {sch.session_label} ({sch.exam_date}){sch.is_active === false ? ' • Nonaktif' : ' • Aktif'}
                      </option>
                    ))
                  )}
                </select>
              </div>

              <ScopedReportPanel
                staffId={staff.id}
                  sessionToken={staffSession?.session_token}
                role="headmaster"
                scheduleId={reportSelectedScheduleId || null}
                schoolJenjang={school?.jenjang}
                title="Laporan Per Kelas pada Jadwal Uji Terpilih"
              />
            </div>
          )}

          {role === 'teacher' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Menu Report Guru</h3>
                  <p className="text-xs text-slate-500">
                    Unduh hasil diagnosis kompetensi murid yang berada dalam cakupan kelas binaan Anda.
                  </p>
                </div>
                <select
                  value={reportSelectedScheduleId}
                  onChange={(e) => setReportSelectedScheduleId(e.target.value)}
                  className="border border-slate-300 rounded-xl px-3.5 py-2 text-xs bg-white font-semibold text-slate-800"
                >
                  <option value="">Semua jadwal / riwayat V1.1</option>
                  {schedulesList.map((sch) => (
                    <option key={sch.id} value={sch.id}>
                      {sch.session_label} ({sch.exam_date}){sch.is_active === false ? ' • Nonaktif' : ' • Aktif'}
                    </option>
                  ))}
                </select>
              </div>
              <ScopedReportPanel
                staffId={staff.id}
                sessionToken={staffSession?.session_token}
                role="teacher"
                scheduleId={reportSelectedScheduleId || null}
                schoolJenjang={school?.jenjang}
                title="Laporan Per Murid dan Kompetensi V1.1"
                subtitle="Hanya murid dalam cakupan guru; hasil diagnosis per mata pelajaran dan rekomendasi belajar"
              />
            </div>
          )}

          {role === 'supervisor' && (
            <>
              <div>
                <h3 className="font-bold text-sm text-slate-900">
                  Kirim Laporan Pengawasan ke Admin PANDU TKA
                </h3>
                <p className="text-xs text-slate-500">
                  Laporkan hasil pendampingan sekolah binaan, kendala asesmen, serta rencana tindak lanjut agar terbaca oleh Admin PANDU TKA.
                </p>
              </div>

              <ScopedReportPanel
                staffId={staff.id}
                sessionToken={staffSession?.session_token}
                role="supervisor"
                schoolId={reportSchoolId || null}
                title="Laporan Diagnosis V1.1 Wilayah Binaan"
                subtitle="Hasil diagnosis kompetensi per murid dan rekap seluruh sekolah binaan"
              />

              <form
                onSubmit={handleSubmitSupervisorReport}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs"
              >
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">Judul Laporan *</label>
                  <input
                    type="text"
                    required
                    value={reportTitle}
                    onChange={(e) => setReportTitle(e.target.value)}
                    placeholder="Contoh: Laporan Supervisi Kesiapan TKA SD Binaan Minggu 1"
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2 bg-white"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Sekolah Binaan Terkait</label>
                  <select
                    value={reportSchoolId}
                    onChange={(e) => setReportSchoolId(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2 bg-white"
                  >
                    <option value="">Seluruh Sekolah Binaan ({schoolsList.length})</option>
                    {schoolsList.map((sc) => (
                      <option key={sc.id} value={sc.id}>
                        {sc.nama_sekolah} ({sc.npsn})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Periode / Siklus</label>
                  <input
                    type="text"
                    value={reportPeriod}
                    onChange={(e) => setReportPeriod(e.target.value)}
                    placeholder="Contoh: Minggu 1 • Nov–Des 2026"
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2 bg-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Ringkasan Temuan &amp; Kondisi Binaan *
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={reportFindings}
                    onChange={(e) => setReportFindings(e.target.value)}
                    placeholder="Tuliskan hasil pemantauan literasi/numerasi, keterlaksanaan jadwal kepala sekolah, dan kendala di lapangan..."
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2 bg-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">
                    Rencana Tindak Lanjut / Rekomendasi
                  </label>
                  <textarea
                    rows={2}
                    value={reportFollowUp}
                    onChange={(e) => setReportFollowUp(e.target.value)}
                    placeholder="Contoh: Pendampingan kelompok fokus di SD Binaan & verifikasi penguatan soal level Mahir..."
                    className="w-full border border-slate-300 rounded-xl px-3.5 py-2 bg-white"
                  />
                </div>

                <div className="sm:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#1868DB] hover:bg-blue-700 text-white font-bold"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{submitting ? 'Mengirim...' : 'Kirim Laporan ke Admin PANDU TKA'}</span>
                  </button>
                </div>
              </form>
            </>
          )}

          {role === 'super_admin' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">Report Korwil</h3>
                  <p className="text-xs text-slate-500">Ringkasan pemetaan dan laporan masuk dari seluruh Korwil.</p>
                </div>
                <span className="px-3 py-1.5 rounded-lg bg-blue-50 text-[#1868DB] text-xs font-bold">
                  {filteredReports.length} laporan ditemukan
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
                <button type="button" onClick={() => setAdminReportTab('summary')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition ${adminReportTab === 'summary' ? 'bg-[#1868DB] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                  Ringkasan
                </button>
                <button type="button" onClick={() => { setAdminReportTab('reports'); setReportPage(1); }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition ${adminReportTab === 'reports' ? 'bg-[#1868DB] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                  Laporan Korwil
                </button>
              </div>

              {adminReportTab === 'summary' && (
                <ScopedReportPanel
                  staffId={staff.id}
                  sessionToken={staffSession?.session_token}
                  role="super_admin"
                  cycleId={adminReportCycleId || null}
                  supervisorId={reportFilterSupervisor}
                  schoolId={adminReportSchoolId}
                  title="Ringkasan Hasil Diagnosis dan Kompetensi"
                />
              )}

              {adminReportTab === 'reports' && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                  <label className="space-y-1">
                    <span className="font-bold text-slate-600">Siklus</span>
                    <select value={adminReportCycleId} onChange={(e) => { setAdminReportCycleId(e.target.value); setReportPage(1); }}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white font-semibold text-slate-700">
                      <option value="">Semua / Siklus Aktif</option>
                      {cyclesList.filter((c) => reportFilterSupervisor === 'ALL' || c.supervisor_id === reportFilterSupervisor).map((c) => (
                        <option key={c.id} value={c.id}>{c.cycle_name} ({c.supervisor_nama || 'Korwil'})</option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-slate-600">Korwil</span>
                    <select value={reportFilterSupervisor} onChange={(e) => { setReportFilterSupervisor(e.target.value); setAdminReportSchoolId('ALL'); setReportPage(1); }}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white font-semibold text-slate-700">
                      <option value="ALL">Semua Korwil</option>
                      {supervisorsList.map((sp) => <option key={sp.id} value={sp.id}>{sp.nama_lengkap}</option>)}
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="font-bold text-slate-600">Sekolah</span>
                    <select value={adminReportSchoolId} onChange={(e) => { setAdminReportSchoolId(e.target.value); setReportPage(1); }}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 bg-white font-semibold text-slate-700">
                      <option value="ALL">Semua Sekolah</option>
                      {schoolsList.filter((sc) => reportFilterSupervisor === 'ALL' || sc.supervisor_id === reportFilterSupervisor).map((sc) => (
                        <option key={sc.id} value={sc.id}>{sc.nama_sekolah} ({sc.npsn})</option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
            </div>
          )}

          {role !== 'headmaster' && (role !== 'super_admin' || adminReportTab === 'reports') && (
          <div className="space-y-3">
            {filteredReports.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">
                {role === 'supervisor'
                  ? 'Anda belum mengirim laporan ke Admin PANDU TKA.'
                  : 'Belum ada laporan yang masuk dari Korwil.'}
              </p>
            ) : (
              paginatedReports.map((rp) => {
                const statusBadge =
                  rp.status === 'selesai'
                    ? 'bg-emerald-100 text-emerald-700'
                    : rp.status === 'ditinjau'
                    ? 'bg-blue-100 text-blue-800'
                    : 'bg-amber-100 text-amber-800';
                return (
                  <div
                    key={rp.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-extrabold text-sm text-slate-900">{rp.report_title}</p>
                        <p className="text-xs text-slate-600">
                          {rp.supervisor_nama ? `Korwil: ${rp.supervisor_nama} • ` : ''}
                          Sekolah: <strong>{rp.nama_sekolah}</strong>
                          {rp.report_period ? ` • ${rp.report_period}` : ''} •{' '}
                          {new Date(rp.created_at).toLocaleDateString('id-ID')}
                        </p>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full font-bold text-xs uppercase ${statusBadge}`}>
                        {rp.status}
                      </span>
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-1.5">
                      <p className="text-slate-800 leading-relaxed whitespace-pre-line">
                        <strong className="text-slate-900 block">Temuan Utama:</strong>
                        {rp.summary_findings}
                      </p>
                      {rp.follow_up_plan && (
                        <p className="text-slate-700 leading-relaxed pt-1 border-t border-slate-100">
                          <strong className="text-slate-900 block">Rencana Tindak Lanjut:</strong>
                          {rp.follow_up_plan}
                        </p>
                      )}
                    </div>

                    {rp.admin_feedback && (
                      <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-950">
                        <span className="font-bold block text-xs text-blue-800">
                          Tanggapan Admin PANDU TKA:
                        </span>
                        {rp.admin_feedback}
                      </div>
                    )}

                    {role === 'super_admin' && (
                      <div className="pt-1 flex flex-wrap items-center gap-2">
                        <select
                          value={adminStatusDrafts[rp.id] || (rp.status === 'terkirim' ? 'ditinjau' : rp.status)}
                          onChange={(e) =>
                            setAdminStatusDrafts((prev) => ({ ...prev, [rp.id]: e.target.value }))
                          }
                          className="border border-slate-300 rounded-xl px-2.5 py-1.5 bg-white font-semibold"
                        >
                          <option value="ditinjau">Ditinjau</option>
                          <option value="selesai">Selesai / Disetujui</option>
                          <option value="perlu_revisi">Perlu Tindak Lanjut</option>
                        </select>
                        <input
                          type="text"
                          value={adminReplyDrafts[rp.id] ?? rp.admin_feedback ?? ''}
                          onChange={(e) =>
                            setAdminReplyDrafts((prev) => ({ ...prev, [rp.id]: e.target.value }))
                          }
                          placeholder="Tulis arahan / tanggapan dari Admin PANDU TKA untuk Korwil..."
                          className="flex-1 min-w-[200px] border border-slate-300 rounded-xl px-3 py-1.5 bg-white"
                        />
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleAdminReviewReport(rp.id)}
                          className="px-4 py-1.5 rounded-xl bg-[#1868DB] hover:bg-blue-700 text-white font-bold inline-flex items-center gap-1"
                        >
                          <Send className="w-3.5 h-3.5" /> Simpan Tanggapan
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
            {filteredReports.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
                <span className="text-slate-500">Menampilkan {(reportPage - 1) * reportPageSize + 1}–{Math.min(reportPage * reportPageSize, filteredReports.length)} dari {filteredReports.length} laporan</span>
                <div className="flex items-center gap-1.5">
                  <button type="button" disabled={reportPage <= 1} onClick={() => setReportPage((p) => Math.max(1, p - 1))} className="px-3 py-1.5 rounded-lg border border-slate-200 font-bold disabled:opacity-40">Sebelumnya</button>
                  <span className="px-2 font-bold text-slate-700">Halaman {reportPage} / {reportPageCount}</span>
                  <button type="button" disabled={reportPage >= reportPageCount} onClick={() => setReportPage((p) => Math.min(reportPageCount, p + 1))} className="px-3 py-1.5 rounded-lg border border-slate-200 font-bold disabled:opacity-40">Berikutnya</button>
                </div>
              </div>
            )}
          </div>
          )}
        </div>
      )}

      {/* TAB 6: JURNAL PENDAMPINGAN MURID & ORANG TUA */}
      {activeTab === 'checkin' && (role === 'teacher' || role === 'headmaster') && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                Jurnal Pendampingan Murid, Orang Tua &amp; Guru ({filteredCheckins.length})
              </h3>
              <p className="text-xs text-slate-500">
                Pantau laporan aksi 10 menit orang tua di rumah, tulis catatan baru ke wali murid, dan berikan respon balasan guru.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNewJournalForm((v) => !v)}
              className="inline-flex items-center gap-1.5 bg-[#1868DB] hover:bg-blue-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-2xs"
            >
              <Plus className="w-4 h-4" />
              <span>{showNewJournalForm ? 'Tutup Form Jurnal' : 'Tulis Jurnal ke Orang Tua'}</span>
            </button>
          </div>

          {showNewJournalForm && (
            <form
              onSubmit={handleCreateJournalEntry}
              className="p-4 rounded-2xl bg-blue-50/50 border border-blue-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs"
            >
              <div>
                <label className="block font-bold text-slate-700 mb-1">Pilih Murid &amp; Orang Tua *</label>
                <select
                  required
                  value={newJournalStudentId}
                  onChange={(e) => setNewJournalStudentId(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                >
                  {studentsList.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.nama_siswa} (Kls {st.kelas} • Wali: {st.nama_orang_tua || '-'})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Topik Pendampingan</label>
                <input
                  type="text"
                  value={newJournalActivity}
                  onChange={(e) => setNewJournalActivity(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-700 mb-1">
                  Catatan / Saran Pendampingan Guru untuk Orang Tua *
                </label>
                <textarea
                  rows={2}
                  required
                  value={newJournalNote}
                  onChange={(e) => setNewJournalNote(e.target.value)}
                  placeholder="Contoh: Mohon Bapak/Ibu mendampingi Ananda membaca teks informasi 10 menit di rumah pekan ini..."
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                />
              </div>
              <div className="sm:col-span-2 flex justify-end gap-2">
                <button
                  type="submit"
                  disabled={submitting || studentsList.length === 0}
                  className="px-4 py-2 rounded-xl bg-[#1868DB] text-white font-bold inline-flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Mengirim...' : 'Kirim Catatan Jurnal'}</span>
                </button>
              </div>
            </form>
          )}

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="text"
              value={journalSearch}
              onChange={(e) => setJournalSearch(e.target.value)}
              placeholder="Cari nama murid, NISN, wali, atau aktivitas..."
              className="flex-1 min-w-[200px] border border-slate-300 rounded-xl px-3.5 py-2 bg-slate-50"
            />
            <div className="flex bg-slate-100 p-1 rounded-xl font-bold">
              {(
                [
                  { id: 'all', label: `Semua (${checkinsList.length})` },
                  { id: 'pending', label: `Perlu Respon (${unansweredCheckinsCount})` },
                  {
                    id: 'replied',
                    label: `Sudah Direspon (${checkinsList.length - unansweredCheckinsCount})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setJournalFilterStatus(tab.id)}
                  className={`px-3 py-1 rounded-lg transition ${
                    journalFilterStatus === tab.id
                      ? 'bg-white text-[#1868DB] shadow-2xs'
                      : 'text-slate-600'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredCheckins.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">
              Belum ada catatan Jurnal Pendampingan yang sesuai filter.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredCheckins.map((ci) => {
                const isEditingThis = editingReplyId === ci.id;
                const isFromTeacher = ci.sender_role === 'teacher';
                return (
                  <div
                    key={ci.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-xs text-slate-900">
                          {ci.nama_siswa} (Kls {ci.kelas || '-'})
                        </p>
                        <p className="text-xs text-slate-500">
                          NISN: {ci.nisn} • Wali: {ci.nama_orang_tua || '-'} • {ci.checkin_date}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-bold shrink-0 ${
                          ci.teacher_reply
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {isFromTeacher
                          ? 'Catatan Guru'
                          : ci.teacher_reply
                          ? 'Sudah Direspon'
                          : 'Perlu Respon'}
                      </span>
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-slate-200 text-xs space-y-1">
                      <p className="font-semibold text-emerald-800">✓ {ci.completed_activity}</p>
                      {ci.parent_note && (
                        <p className="text-slate-600 italic">"Orang Tua: {ci.parent_note}"</p>
                      )}
                    </div>

                    {ci.teacher_reply && !isEditingThis ? (
                      <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-950 flex items-start justify-between gap-2">
                        <div>
                          <span className="font-bold block text-xs text-blue-700">
                            Respon Guru{ci.teacher_nama ? ` (${ci.teacher_nama})` : ''}:
                          </span>
                          {ci.teacher_reply}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingReplyId(ci.id);
                            setReplyDrafts((prev) => ({ ...prev, [ci.id]: ci.teacher_reply || '' }));
                          }}
                          className="p-1 rounded-lg text-blue-700 hover:bg-blue-100 shrink-0"
                          title="Ubah Respon Guru"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={replyDrafts[ci.id] || ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [ci.id]: e.target.value }))
                          }
                          placeholder="Tulis respon/saran pendampingan guru untuk orang tua..."
                          className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs"
                        />
                        {isEditingThis && (
                          <button
                            type="button"
                            onClick={() => setEditingReplyId(null)}
                            className="px-2.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-600 text-xs font-bold"
                          >
                            Batal
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={submitting || !(replyDrafts[ci.id] || '').trim()}
                          onClick={() => handleSendReply(ci.id)}
                          className="px-3.5 py-2 rounded-xl bg-[#1868DB] text-white text-xs font-bold inline-flex items-center gap-1"
                        >
                          <Send className="w-3.5 h-3.5" /> Kirim
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Navigasi sub-tab ditampilkan konsisten di atas pada semua ukuran layar agar tidak bertumpuk dengan bottom bar utama */}

      {/* MODAL POP-UP TERPUSAT */}
      {modalType && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-2xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="font-extrabold text-sm text-slate-900">
                {modalType === 'supervisor' &&
                  (editingSupervisorId ? 'Ubah Data Korwil' : 'Tambah Korwil')}
                {modalType === 'school' &&
                  (editingSchoolId
                    ? 'Ubah Data Sekolah & Kepala Sekolah'
                    : 'Daftarkan Sekolah & Kepala Sekolah')}
                {modalType === 'teacher' &&
                  (editingTeacherId ? 'Ubah Data Guru' : 'Tambah Guru (NIP/NUPTK)')}
                {modalType === 'student' &&
                  (editingStudentId ? 'Ubah Data Peserta TKA' : 'Tambah Peserta TKA')}
                {modalType === 'csv_import' && 'Upload Massal Peserta TKA (CSV)'}
                {modalType === 'cycle' &&
                  (editingCycleId ? 'Ubah Periode Siklus Pemetaan' : 'Buka Periode Siklus Pemetaan')}
                {modalType === 'schedule' && 'Tetapkan Jadwal Uji Sekolah'}
                {modalType === 'token' && 'Terbitkan Token Ujian Resmi'}
              </h3>
              <button
                type="button"
                onClick={() => setModalType(null)}
                className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-200/60"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalType === 'supervisor' && (
              <form onSubmit={handleSaveSupervisor} className="p-5 space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">NIP Korwil *</label>
                  <input
                    type="text"
                    required
                    value={supNip}
                    onChange={(e) => setSupNip(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Lengkap & Gelar *</label>
                  <input
                    type="text"
                    required
                    value={supNama}
                    onChange={(e) => setSupNama(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Wilayah / Jabatan *</label>
                    <input
                      type="text"
                      required
                      value={supJabatan}
                      onChange={(e) => setSupJabatan(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">PIN Login *</label>
                    <input
                      type="text"
                      required
                      value={supPin}
                      onChange={(e) => setSupPin(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 font-mono"
                    />
                  </div>
                </div>
                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 rounded-xl bg-[#1868DB] text-white font-bold"
                  >
                    {submitting ? 'Menyimpan...' : 'Simpan Korwil'}
                  </button>
                </div>
              </form>
            )}

            {modalType === 'school' && (
              <form onSubmit={handleSaveSchoolKs} className="p-5 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">NPSN (ID Login KS) *</label>
                    <input
                      type="text"
                      required
                      value={npsn}
                      onChange={(e) => setNpsn(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Jenjang *</label>
                    <select
                      value={jenjang}
                      onChange={(e) => setJenjang(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                    >
                      <option value="SD">SD / MI</option>
                      <option value="SMP">SMP / MTs</option>
                      <option value="SMA/SMK">SMA / SMK / MA</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Satuan Pendidikan *</label>
                  <input
                    type="text"
                    required
                    value={namaSekolah}
                    onChange={(e) => setNamaSekolah(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kecamatan</label>
                  <input
                    type="text"
                    value={kecamatan}
                    onChange={(e) => setKecamatan(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Kepala Sekolah *</label>
                  <input
                    type="text"
                    required
                    value={namaKs}
                    onChange={(e) => setNamaKs(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">NIP KS</label>
                    <input
                      type="text"
                      value={nipKs}
                      onChange={(e) => setNipKs(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">PIN Login KS *</label>
                    <input
                      type="text"
                      required
                      value={pinKs}
                      onChange={(e) => setPinKs(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 font-mono"
                    />
                  </div>
                </div>
                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 rounded-xl bg-[#1868DB] text-white font-bold"
                  >
                    {submitting ? 'Menyimpan...' : 'Simpan Sekolah & KS'}
                  </button>
                </div>
              </form>
            )}

            {modalType === 'teacher' && (
              <form onSubmit={handleSaveTeacher} className="p-5 space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">NUPTK Guru *</label>
                  <input
                    type="text"
                    required
                    value={nuptk}
                    onChange={(e) => setNuptk(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Lengkap Guru *</label>
                  <input
                    type="text"
                    required
                    value={namaGuru}
                    onChange={(e) => setNamaGuru(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Kelas Binaan *</label>
                    <input
                      type="text"
                      required
                      value={kelasBinaan}
                      onChange={(e) => setKelasBinaan(e.target.value)}
                      placeholder="6A"
                      className="w-full border border-slate-300 rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">PIN Login *</label>
                    <input
                      type="text"
                      required
                      value={pinGuru}
                      onChange={(e) => setPinGuru(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 font-mono"
                    />
                  </div>
                </div>
                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 rounded-xl bg-[#1868DB] text-white font-bold"
                  >
                    {submitting ? 'Menyimpan...' : 'Simpan Guru'}
                  </button>
                </div>
              </form>
            )}

            {modalType === 'student' && (
              <form onSubmit={handleSaveStudent} className="p-5 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">NISN Murid *</label>
                    <input
                      type="text"
                      required
                      value={nisn}
                      onChange={(e) => setNisn(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Kelas *</label>
                    <input
                      type="text"
                      required
                      value={kelasSiswa}
                      onChange={(e) => setKelasSiswa(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Lengkap Murid *</label>
                  <input
                    type="text"
                    required
                    value={namaSiswa}
                    onChange={(e) => setNamaSiswa(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Orang Tua / Wali *</label>
                  <input
                    type="text"
                    required
                    value={namaOrtu}
                    onChange={(e) => setNamaOrtu(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">No. WA Wali</label>
                    <input
                      type="text"
                      value={noHpOrtu}
                      onChange={(e) => setNoHpOrtu(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Kode Akses Wali</label>
                    <input
                      type="text"
                      value={kodeWali}
                      onChange={(e) => setKodeWali(e.target.value)}
                      placeholder="Otomatis"
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 uppercase font-mono"
                    />
                  </div>
                </div>
                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold"
                  >
                    {submitting ? 'Menyimpan...' : 'Simpan Peserta'}
                  </button>
                </div>
              </form>
            )}

            {modalType === 'csv_import' && (
              <form onSubmit={handleBulkCsvSubmit} className="p-5 space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                  <p className="font-bold text-slate-800">1. Unduh Template Standar Terlebih Dahulu:</p>
                  <button
                    type="button"
                    onClick={handleDownloadCsvTemplate}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 font-bold text-blue-700 hover:bg-blue-50"
                  >
                    <Download className="w-3.5 h-3.5" /> Download Template_Peserta_TKA.csv
                  </button>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    2. Pilih File .CSV atau Tempel Data:
                  </label>
                  <input
                    type="file"
                    accept=".csv,.txt"
                    onChange={handleFileUploadCsv}
                    className="block w-full text-xs text-slate-600 mb-2"
                  />
                  <textarea
                    rows={5}
                    required
                    value={csvText}
                    onChange={(e) => setCsvText(e.target.value)}
                    placeholder="nisn,nama_siswa,kelas,nama_orang_tua,no_hp_ortu,kode_wali"
                    className="w-full border border-slate-300 rounded-xl p-2.5 font-mono text-xs"
                  />
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 rounded-xl bg-[#1868DB] text-white font-bold"
                  >
                    {submitting ? 'Mengimpor...' : 'Unggah & Simpan Data'}
                  </button>
                </div>
              </form>
            )}

            {modalType === 'cycle' && (
              <form onSubmit={handleCreateCycle} className="p-5 space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Periode Siklus *</label>
                  <input
                    type="text"
                    required
                    value={cycleName}
                    onChange={(e) => setCycleName(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Tanggal Mulai *</label>
                    <input
                      type="date"
                      required
                      value={cycleStart}
                      onChange={(e) => setCycleStart(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Tanggal Selesai *</label>
                    <input
                      type="date"
                      required
                      value={cycleEnd}
                      onChange={(e) => setCycleEnd(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Catatan Arahan Korwil</label>
                  <input
                    type="text"
                    value={cycleNotes}
                    onChange={(e) => setCycleNotes(e.target.value)}
                    placeholder="Contoh: Pemetaan awal semester genap"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 rounded-xl bg-[#1868DB] text-white font-bold"
                  >
                    {submitting
                      ? 'Menyimpan...'
                      : editingCycleId
                      ? 'Simpan Perubahan Siklus'
                      : 'Aktifkan Siklus'}
                  </button>
                </div>
              </form>
            )}

            {modalType === 'schedule' && (
              <form onSubmit={handleCreateSchedule} className="p-5 space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs">
                  <p className="font-bold">Batas Rentang Tanggal dari Korwil:</p>
                  <p>
                    {activeCycle
                      ? `${activeCycle.cycle_name}: ${activeCycle.start_date} s.d. ${activeCycle.end_date}`
                      : 'Belum ada siklus aktif'}
                  </p>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nama Sesi Jadwal *</label>
                  <input
                    type="text"
                    required
                    value={sessionLabel}
                    onChange={(e) => setSessionLabel(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Tanggal Uji (Hanya dalam rentang Korwil) *
                  </label>
                  <input
                    type="date"
                    required
                    value={examDate}
                    min={activeCycle?.start_date}
                    max={activeCycle?.end_date}
                    onChange={(e) => setExamDate(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Jam Mulai *</label>
                    <input
                      type="time"
                      required
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Jam Selesai *</label>
                    <input
                      type="time"
                      required
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">
                    Mata Pelajaran yang Diujikan pada Jadwal Ini *
                  </label>
                  <div className={`grid grid-cols-1 ${hideEnglishForStaffSchool ? 'sm:grid-cols-2' : 'sm:grid-cols-3'} gap-2`}>
                    {visibleStaffMapels.map((mp) => {
                      const checked = scheduleMapels.includes(mp);
                      return (
                        <label
                          key={mp}
                          className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer font-semibold transition ${
                            checked
                              ? 'border-[#1868DB] bg-blue-50/70 text-[#1868DB]'
                              : 'border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setScheduleMapels((prev) =>
                                e.target.checked
                                  ? Array.from(new Set([...prev, mp]))
                                  : prev.filter((item) => item !== mp)
                              );
                            }}
                          />
                          <span>{mp}</span>
                        </label>
                      );
                    })}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Guru hanya dapat menerbitkan token untuk mata pelajaran yang dicentang Kepala Sekolah di atas.
                  </p>
                </div>
                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || !activeCycle}
                    className="px-4 py-2 rounded-xl bg-[#1868DB] disabled:bg-slate-300 text-white font-bold"
                  >
                    {submitting ? 'Menyimpan...' : 'Simpan Jadwal'}
                  </button>
                </div>
              </form>
            )}

            {modalType === 'token' && (() => {
              const currentTokenSchedule =
                releasableSchedules.find((s) => s.id === selectedScheduleId) ||
                releasableSchedules[0];
              const rawTokenMapels = getScheduleMapels(currentTokenSchedule).filter(
                (m) => !hideEnglishForStaffSchool || !isEnglishMapel(m)
              );
              const availableTokenMapels =
                rawTokenMapels.length > 0 ? rawTokenMapels : ['Bahasa Indonesia', 'Matematika'];
              return (
              <form onSubmit={handleGenerateToken} className="p-5 space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-xs">
                  <p className="font-bold">Aturan Rilis &amp; Penghapusan Token Otomatis:</p>
                  <p>
                    Token hanya dapat diterbitkan sesuai tanggal, jam, dan mata uji yang ditetapkan Kepala Sekolah hari ini ({todayJakarta} WIB). Murid harus mulai sebelum Masa Aktif Token berakhir; ujian yang sudah dimulai mengikuti Durasi Pengerjaan Ujian.
                  </p>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Jadwal Uji Sekolah Aktif Hari Ini *
                  </label>
                  <select
                    value={selectedScheduleId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedScheduleId(nextId);
                      const nextSched = releasableSchedules.find((s) => s.id === nextId);
                      const nextMapels = getScheduleMapels(nextSched).filter(
                        (m) => !hideEnglishForStaffSchool || !isEnglishMapel(m)
                      );
                      if (!nextMapels.includes(tokenMapelScope)) {
                        setTokenMapelScope(nextMapels[0] || 'Bahasa Indonesia');
                      }
                    }}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                  >
                    {releasableSchedules.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.session_label} ({s.exam_date} • {s.start_time?.slice(0, 5)}–{s.end_time?.slice(0, 5)} WIB)
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Label Sesi Token *</label>
                  <input
                    type="text"
                    required
                    value={tokenLabel}
                    onChange={(e) => setTokenLabel(e.target.value)}
                    placeholder="Contoh: Token Sesi 1 / Susulan"
                    className="w-full border border-slate-300 rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Mata Uji (Sesuai Jadwal KS) *
                  </label>
                  <select
                    value={
                      availableTokenMapels.includes(tokenMapelScope)
                        ? tokenMapelScope
                        : availableTokenMapels[0] || 'Bahasa Indonesia'
                    }
                    onChange={(e) => setTokenMapelScope(e.target.value)}
                    className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                  >
                    {availableTokenMapels.map((mp) => (
                      <option key={mp} value={mp}>
                        {mp}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Durasi Pengerjaan Ujian *</label>
                    <select
                      value={tokenDuration}
                      onChange={(e) => setTokenDuration(Number(e.target.value))}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                    >
                      {[30, 45, 60, 75, 90, 120, 150, 180, 240].map((minutes) => (
                        <option key={minutes} value={minutes}>{minutes} menit</option>
                      ))}
                    </select>
                    <p className="mt-1 text-xs text-slate-500">
                      Mulai dihitung ketika murid memulai ujian. Tidak bertambah saat token diperpanjang.
                    </p>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Masa Aktif Token *</label>
                    <select
                      value={tokenValidityDuration}
                      onChange={(e) => setTokenValidityDuration(Number(e.target.value))}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                    >
                      {[15, 30, 60, 90, 120, 180, 240].map((minutes) => (
                        <option key={minutes} value={minutes}>{minutes} menit sejak diterbitkan</option>
                      ))}
                    </select>
                    <p className="mt-1 text-xs text-slate-500">
                      Batas waktu murid untuk mulai ujian. Otomatis dibatasi akhir jadwal sekolah; bisa diperpanjang tanpa mengubah ujian yang sudah berjalan.
                    </p>
                  </div>
                </div>
                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModalType(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 font-bold text-slate-600"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 rounded-xl bg-[#1868DB] text-white font-bold"
                  >
                    {submitting ? 'Membuat Token...' : 'Terbitkan Token'}
                  </button>
                </div>
              </form>
              );
            })()}
          </div>
        </div>
      )}
    </div>
    </RoleSidebar>
  );
};
