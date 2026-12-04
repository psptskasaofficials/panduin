import React, { useState, useEffect } from 'react';
import {
  Users,
  CheckCircle2,
  Copy,
  RefreshCw,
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
  Image as ImageIcon,
  Link2,
  FileText,
  Eye,
  School
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { BANNER_THEMES, getBannerTheme } from '../lib/bannerThemes';
import { compressImageFileToDataUrl, isValidImageSrc } from '../lib/imageUpload';
import { isEnglishHiddenForJenjang, isEnglishMapel } from '../lib/studentRank';
import { QuestionBankManager } from './QuestionBankManager';
import { MonitoringAnalyticsView } from './MonitoringAnalyticsView';
import { ScopedReportPanel } from './ScopedReportPanel';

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
  const role: string = staff?.role || 'teacher';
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
    | 'master'
    | 'sekolah_npsn'
    | 'laporan'
    | 'monitoring'
    | 'jadwal_token'
    | 'pengumuman'
    | 'bank_soal'
    | 'kelompok'
    | 'checkin';
  const staffTabStorageKey = `pandu_tka_staff_tab_${staff?.id || 'default'}`;
  const [activeTab, setActiveTabState] = useState<StaffTab>(() => {
    try {
      const saved = window.localStorage.getItem(staffTabStorageKey);
      if (
        saved &&
        ['master', 'sekolah_npsn', 'laporan', 'monitoring', 'jadwal_token', 'pengumuman', 'bank_soal', 'kelompok', 'checkin'].includes(saved)
      ) {
        return saved as StaffTab;
      }
    } catch {
      // ignore storage errors
    }
    return 'master';
  });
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
  const [checkinsList, setCheckinsList] = useState<any[]>([]);
  const [cyclesList, setCyclesList] = useState<any[]>([]);
  const [schedulesList, setSchedulesList] = useState<any[]>([]);
  const [tokensList, setTokensList] = useState<any[]>([]);
  const [cleanedTokensCount, setCleanedTokensCount] = useState(0);
  const [announcementsList, setAnnouncementsList] = useState<any[]>([]);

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

  // Form Modal Super Admin -> Pengawas
  const [editingSupervisorId, setEditingSupervisorId] = useState<string | null>(null);
  const [supNip, setSupNip] = useState('');
  const [supNama, setSupNama] = useState('');
  const [supJabatan, setSupJabatan] = useState('Pengawas Sekolah');
  const [supPin, setSupPin] = useState('123456');

  // Form Pengumuman Hero Banner Admin
  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);
  const [annTitle, setAnnTitle] = useState('');
  const [annSubtitle, setAnnSubtitle] = useState('');
  const [annCta, setAnnCta] = useState('Mulai Sekarang');
  const [annTargetRole, setAnnTargetRole] = useState('student');
  const [annTheme, setAnnTheme] = useState('light_blue');
  const [annOrder, setAnnOrder] = useState(1);
  const [annImageUrl, setAnnImageUrl] = useState('');
  const [annCtaUrl, setAnnCtaUrl] = useState('');
  const [annImgErr, setAnnImgErr] = useState<string | null>(null);

  // Form Modal Pengawas -> Sekolah & KS (Tambah & Edit)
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

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [editingReplyId, setEditingReplyId] = useState<string | null>(null);
  const [journalFilterStatus, setJournalFilterStatus] = useState<'all' | 'pending' | 'replied'>('all');
  const [journalSearch, setJournalSearch] = useState('');
  const [showNewJournalForm, setShowNewJournalForm] = useState(false);
  const [newJournalStudentId, setNewJournalStudentId] = useState('');
  const [newJournalActivity, setNewJournalActivity] = useState('Pendampingan Belajar Terarah (10 Menit di Rumah)');
  const [newJournalNote, setNewJournalNote] = useState('');

  // State Detail Sekolah Binaan Pengawas (Admin) & Laporan Berjenjang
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
    if (!staff?.id) return;
    setLoadingList(true);
    try {
      const [hierRes, govRes, annRes, repRes] = await Promise.all([
        supabase.rpc('staff_get_hierarchy_data', { p_staff_id: staff.id }),
        supabase.rpc('staff_get_governance_data', { p_staff_id: staff.id }),
        supabase.rpc('public_get_hero_announcements'),
        role === 'super_admin' || role === 'supervisor'
          ? supabase.rpc('staff_get_supervisor_reports', { p_staff_id: staff.id })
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

      if (annRes.data?.success) {
        setAnnouncementsList(annRes.data.announcements || []);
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
  }, [staff?.id, role]);

  // Sinkronisasi berkala pada tab Jadwal & Token agar token di luar jadwal otomatis hilang di layar
  useEffect(() => {
    if (!staff?.id || activeTab !== 'jadwal_token' || (role !== 'teacher' && role !== 'headmaster')) {
      return;
    }
    const timer = window.setInterval(async () => {
      const { data } = await supabase.rpc('staff_get_governance_data', { p_staff_id: staff.id });
      if (data?.success) {
        setCyclesList(data.cycles || []);
        setSchedulesList(data.schedules || []);
        setTokensList(data.tokens || []);
        setCleanedTokensCount(Number(data.cleaned_tokens_count || 0));
      }
    }, 60000);
    return () => window.clearInterval(timer);
  }, [staff?.id, role, activeTab]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(text);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  // =========================================================================
  // HANDLER SUPER ADMIN -> PENGAWAS & PENGUMUMAN BANNER
  // =========================================================================
  const openSupervisorModal = (sp?: any) => {
    setFeedback(null);
    if (sp) {
      setEditingSupervisorId(sp.id);
      setSupNip(sp.login_id);
      setSupNama(sp.nama_lengkap);
      setSupJabatan(sp.jabatan || 'Pengawas Sekolah');
      setSupPin(sp.pin_code || '123456');
    } else {
      setEditingSupervisorId(null);
      setSupNip('');
      setSupNama('');
      setSupJabatan('Pengawas Sekolah');
      setSupPin('123456');
    }
    setModalType('supervisor');
  };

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
        setModalType(null);
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal menyimpan data Pengawas.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSupervisor = async (sp: any) => {
    if (!window.confirm(`Hapus akun Pengawas "${sp.nama_lengkap}" (NIP: ${sp.login_id})?`)) return;
    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('admin_delete_supervisor', {
        p_admin_id: staff.id,
        p_supervisor_id: sp.id,
      });
      if (error) throw error;
      setFeedback({ type: data.success ? 'ok' : 'err', text: data.message });
      if (data.success) fetchAllData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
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
      const { data, error } = await supabase.rpc('admin_manage_school_npsn', {
        p_admin_id: staff.id,
        p_action: 'toggle_curator_access',
        p_school_id: sc.id,
        p_curator_access_active: nextVal,
      });
      if (error) throw error;
      setFeedback({ type: data?.success ? 'ok' : 'err', text: data?.message || 'Status diperbarui.' });
      if (data?.success) fetchAllData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleSchoolActive = async (sc: any) => {
    setSubmitting(true);
    try {
      const nextVal = !(sc.is_active !== false);
      const { data, error } = await supabase.rpc('admin_manage_school_npsn', {
        p_admin_id: staff.id,
        p_action: 'toggle_active',
        p_school_id: sc.id,
        p_is_active: nextVal,
      });
      if (error) throw error;
      setFeedback({ type: data?.success ? 'ok' : 'err', text: data?.message || 'Status sekolah diperbarui.' });
      if (data?.success) fetchAllData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveAdminSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('admin_manage_school_npsn', {
        p_admin_id: staff.id,
        p_action: 'upsert',
        p_school_id: editingAdminSchoolId,
        p_npsn: admSchoolNpsn,
        p_nama_sekolah: admSchoolNama,
        p_jenjang: admSchoolJenjang,
        p_kecamatan: admSchoolKec,
        p_kabupaten: admSchoolKab,
        p_nama_kepsek: admSchoolKepsek,
        p_nip_kepsek: admSchoolNipKepsek,
        p_supervisor_id: admSchoolSupId || null,
        p_is_active: admSchoolActive,
        p_curator_access_active: admSchoolCuratorActive,
      });
      if (error) throw error;
      setFeedback({ type: data?.success ? 'ok' : 'err', text: data?.message || 'Tersimpan.' });
      if (data?.success) {
        setAdminSchoolModalOpen(false);
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAnnImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAnnImgErr(null);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, {
        maxWidth: 800,
        maxHeight: 500,
        quality: 0.82,
      });
      setAnnImageUrl(dataUrl);
    } catch (err: any) {
      setAnnImgErr(err.message || 'Gagal mengunggah gambar banner.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('admin_upsert_announcement_v2', {
        p_admin_id: staff.id,
        p_announcement_id: editingAnnId,
        p_title: annTitle,
        p_subtitle: annSubtitle,
        p_cta_label: annCta,
        p_target_role: annTargetRole,
        p_theme_style: annTheme,
        p_sort_order: annOrder,
        p_image_url: annImageUrl.trim() || null,
        p_cta_url: annCtaUrl.trim() || null,
      });
      if (error) throw error;
      if (!data.success) {
        setFeedback({ type: 'err', text: data.message });
      } else {
        setFeedback({ type: 'ok', text: data.message });
        setEditingAnnId(null);
        setAnnTitle('');
        setAnnSubtitle('');
        setAnnCta('Mulai Sekarang');
        setAnnTargetRole('student');
        setAnnTheme('light_blue');
        setAnnOrder(announcementsList.length + 1);
        setAnnImageUrl('');
        setAnnCtaUrl('');
        setAnnImgErr(null);
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal menyimpan pengumuman banner.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAnnouncement = async (annId: string) => {
    if (!window.confirm('Hapus pengumuman banner ini dari halaman beranda?')) return;
    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('admin_delete_announcement', {
        p_admin_id: staff.id,
        p_announcement_id: annId,
      });
      if (error) throw error;
      if (data?.success) {
        setFeedback({ type: 'ok', text: data.message });
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  // =========================================================================
  // HANDLER PENGAWAS -> SEKOLAH BINAAN & KEPALA SEKOLAH
  // =========================================================================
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
      const { data, error } = await supabase.rpc('supervisor_upsert_school_ks', {
        p_supervisor_id: staff.id,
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
      setFeedback({ type: 'err', text: err.message || 'Gagal menyimpan data sekolah & KS.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSchoolKs = async (sc: any) => {
    if (
      !window.confirm(
        `Hapus sekolah "${sc.nama_sekolah}" (NPSN: ${sc.npsn}) beserta akun Kepala Sekolahnya?`
      )
    )
      return;
    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('supervisor_delete_school_ks', {
        p_supervisor_id: staff.id,
        p_school_id: sc.id,
      });
      if (error) throw error;
      setFeedback({ type: data.success ? 'ok' : 'err', text: data.message });
      if (data.success) fetchAllData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal menghapus data sekolah.' });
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
      const { data, error } = await supabase.rpc('ks_upsert_teacher', {
        p_ks_id: staff.id,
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
      setFeedback({ type: 'err', text: err.message || 'Gagal menyimpan data guru.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTeacher = async (tc: any) => {
    if (!window.confirm(`Hapus akun Guru "${tc.nama_lengkap}" (NUPTK: ${tc.login_id})?`)) return;
    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('ks_delete_teacher', {
        p_ks_id: staff.id,
        p_teacher_id: tc.id,
      });
      if (error) throw error;
      setFeedback({ type: data.success ? 'ok' : 'err', text: data.message });
      if (data.success) fetchAllData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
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
      const { data, error } = await supabase.rpc('teacher_upsert_student', {
        p_teacher_id: staff.id,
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
      setFeedback({ type: 'err', text: err.message || 'Gagal menyimpan data peserta TKA.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteStudent = async (st: any) => {
    if (!window.confirm(`Hapus Peserta TKA "${st.nama_siswa}" (NISN: ${st.nisn})?`)) return;
    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('teacher_delete_student', {
        p_teacher_id: staff.id,
        p_student_id: st.id,
      });
      if (error) throw error;
      setFeedback({ type: data.success ? 'ok' : 'err', text: data.message });
      if (data.success) fetchAllData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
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
        setModalType(null);
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal mengimpor file CSV.' });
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
      const { data, error } = await supabase.rpc('supervisor_manage_cycle', {
        p_supervisor_id: staff.id,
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
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseCycle = async (cycleId: string) => {
    if (!window.confirm('Tutup periode siklus ini? Token ujian di dalam siklus ini tidak lagi aktif.')) return;
    setSubmitting(true);
    try {
      const { data } = await supabase.rpc('supervisor_manage_cycle', {
        p_supervisor_id: staff.id,
        p_action: 'close',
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
    if (!window.confirm('Aktifkan kembali siklus ini? Siklus lain yang sedang aktif akan otomatis ditutup.')) return;
    setSubmitting(true);
    try {
      const { data } = await supabase.rpc('supervisor_manage_cycle', {
        p_supervisor_id: staff.id,
        p_action: 'reopen',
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
    if (!window.confirm(`Hapus siklus "${cy.cycle_name}"? Hanya siklus tanpa jadwal/sesi terkait yang dapat dihapus.`)) return;
    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('supervisor_manage_cycle', {
        p_supervisor_id: staff.id,
        p_action: 'delete',
        p_cycle_id: cy.id,
      });
      if (error) throw error;
      setFeedback({ type: data.success ? 'ok' : 'err', text: data.message });
      if (data.success) {
        if (detailCycleId === cy.id) setDetailCycleId(null);
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const openScheduleModal = () => {
    setFeedback(null);
    if (!activeCycle) {
      setFeedback({
        type: 'err',
        text: 'Menunggu Pengawas membuka periode siklus aktif terlebih dahulu.',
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
        text: 'Siklus aktif dari Pengawas belum tersedia.',
      });
      return;
    }
    if (!examDate || examDate < activeCycle.start_date || examDate > activeCycle.end_date) {
      setFeedback({
        type: 'err',
        text: `Tanggal uji sekolah hanya dapat ditentukan dalam rentang tanggal Pengawas (${activeCycle.start_date} s.d. ${activeCycle.end_date}).`,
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
      const { data, error } = await supabase.rpc('ks_create_exam_schedule_v2', {
        p_ks_id: staff.id,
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
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSchedule = async (sc: any) => {
    if (
      !window.confirm(
        `Hapus jadwal "${sc.session_label}" (${sc.exam_date})? Seluruh token di bawah jadwal ini juga akan otomatis terhapus.`
      )
    ) {
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('ks_manage_exam_schedule', {
        p_ks_id: staff.id,
        p_schedule_id: sc.id,
        p_action: 'delete',
      });
      if (error) throw error;
      setFeedback({ type: data?.success ? 'ok' : 'err', text: data?.message || 'Jadwal diperbarui.' });
      if (data?.success) fetchAllData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal menghapus jadwal.' });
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
      const { data, error } = await supabase.rpc('teacher_generate_exam_token', {
        p_teacher_id: staff.id,
        p_schedule_id: chosenSchedule.id,
        p_token_label: tokenLabel,
        p_mapel_scope: tokenMapelScope,
        p_duration_minutes: tokenDuration,
      });
      if (error) throw error;
      setFeedback({ type: data.success ? 'ok' : 'err', text: data.message });
      if (data.success) {
        setModalType(null);
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleToken = async (tokenId: string, nextOpen: boolean) => {
    setSubmitting(true);
    try {
      const { data } = await supabase.rpc('teacher_toggle_exam_token', {
        p_teacher_id: staff.id,
        p_token_id: tokenId,
        p_is_open: nextOpen,
      });
      if (data?.success) {
        setFeedback({ type: 'ok', text: data.message });
        fetchAllData();
      }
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
      const { data, error } = await supabase.rpc('teacher_reply_checkin', {
        p_teacher_id: staff.id,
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
        setFeedback({ type: 'err', text: data?.message || 'Gagal menyimpan balasan.' });
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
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
      const { data, error } = await supabase.rpc('teacher_create_journal_entry', {
        p_teacher_id: staff.id,
        p_student_id: newJournalStudentId,
        p_activity: newJournalActivity,
        p_teacher_note: newJournalNote,
      });
      if (error) throw error;
      if (!data?.success) {
        setFeedback({ type: 'err', text: data?.message || 'Gagal mengirim catatan jurnal.' });
      } else {
        setFeedback({ type: 'ok', text: data.message });
        setNewJournalNote('');
        setShowNewJournalForm(false);
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal menyimpan catatan jurnal.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitSupervisorReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('supervisor_submit_report', {
        p_supervisor_id: staff.id,
        p_school_id: reportSchoolId || null,
        p_cycle_id: reportCycleId || null,
        p_report_title: reportTitle,
        p_report_period: reportPeriod,
        p_summary_findings: reportFindings,
        p_follow_up_plan: reportFollowUp,
      });
      if (error) throw error;
      if (!data?.success) {
        setFeedback({ type: 'err', text: data?.message || 'Gagal mengirim laporan pengawas.' });
      } else {
        setFeedback({ type: 'ok', text: data.message });
        setReportTitle('');
        setReportFindings('');
        setReportFollowUp('');
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal mengirim laporan.' });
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
      const { data, error } = await supabase.rpc('admin_review_supervisor_report', {
        p_admin_id: staff.id,
        p_report_id: reportId,
        p_status: nextStatus,
        p_admin_feedback: feedbackText,
      });
      if (error) throw error;
      if (!data?.success) {
        setFeedback({ type: 'err', text: data?.message || 'Gagal menanggapi laporan.' });
      } else {
        setFeedback({ type: 'ok', text: data.message });
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal menyimpan tanggapan.' });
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

  return (
    <div className="space-y-5 pb-16 md:pb-0">
      {/* KARTU IDENTITAS PERAN AKTIF */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider bg-blue-50 text-[#1868DB] px-2.5 py-0.5 rounded-full mb-1">
            {role === 'super_admin'
              ? 'Admin Dinas Pendidikan'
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
          className={`p-4 rounded-2xl border text-xs font-medium flex items-center justify-between gap-3 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            ) : (
              <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-slate-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* NAVIGASI SUB-TAB ADMIN DINAS (DATA PENGAWAS, MONITORING, LAPORAN PENGAWAS, & PENGUMUMAN BANNER) */}
      {role === 'super_admin' && (
        <div className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-2xs flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('master')}
            className={`flex-1 min-w-[130px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
              activeTab === 'master'
                ? 'bg-[#1868DB] text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Data Pengawas ({supervisorsList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('sekolah_npsn')}
            className={`flex-1 min-w-[150px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
              activeTab === 'sekolah_npsn'
                ? 'bg-[#1868DB] text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <School className="w-4 h-4" />
            <span>Data Sekolah NPSN ({schoolsList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('monitoring')}
            className={`flex-1 min-w-[130px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
              activeTab === 'monitoring'
                ? 'bg-[#1868DB] text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Monitoring</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('laporan')}
            className={`flex-1 min-w-[165px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
              activeTab === 'laporan'
                ? 'bg-[#1868DB] text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Menu Report ({reportsList.length})</span>
            {unreviewedReportsCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-400 text-slate-900 font-extrabold">
                {unreviewedReportsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('pengumuman')}
            className={`flex-1 min-w-[155px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
              activeTab === 'pengumuman'
                ? 'bg-[#1868DB] text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Megaphone className="w-4 h-4" />
            <span>Pengumuman Banner ({announcementsList.length})</span>
          </button>
        </div>
      )}

      {/* NAVIGASI SUB-TAB PENGAWAS / KS / GURU */}
      {role !== 'super_admin' && (
        <div className="flex bg-white p-1.5 rounded-2xl border border-slate-200 shadow-2xs flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('master')}
            className={`flex-1 min-w-[125px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
              activeTab === 'master'
                ? 'bg-[#1868DB] text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>
              {role === 'supervisor'
                ? `Sekolah (${schoolsList.length})`
                : role === 'headmaster'
                ? `Guru (${teachersList.length})`
                : `Murid (${studentsList.length})`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('monitoring')}
            className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
              activeTab === 'monitoring'
                ? 'bg-[#1868DB] text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Monitoring</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('jadwal_token')}
            className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
              activeTab === 'jadwal_token'
                ? 'bg-[#1868DB] text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <CalendarClock className="w-4 h-4" />
            <span>
              {role === 'supervisor'
                ? 'Siklus'
                : role === 'headmaster'
                ? 'Jadwal Uji'
                : `Token (${tokensList.length})`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('bank_soal')}
            className={`flex-1 min-w-[130px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
              activeTab === 'bank_soal'
                ? 'bg-[#1868DB] text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Bank Soal</span>
          </button>

          {(role === 'supervisor' || role === 'headmaster') && (
            <button
              type="button"
              onClick={() => setActiveTab('laporan')}
              className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
                activeTab === 'laporan'
                  ? 'bg-[#1868DB] text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>
                {role === 'supervisor'
                  ? `Menu Report (${reportsList.length})`
                  : 'Menu Report'}
              </span>
            </button>
          )}

          {(role === 'teacher' || role === 'headmaster') && (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('kelompok')}
                className={`flex-1 min-w-[130px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
                  activeTab === 'kelompok'
                    ? 'bg-[#1868DB] text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>3 Kelompok</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('checkin')}
                className={`flex-1 min-w-[165px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
                  activeTab === 'checkin'
                    ? 'bg-[#1868DB] text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <MessageSquareHeart className="w-4 h-4" />
                <span>Jurnal Pendampingan</span>
                {unansweredCheckinsCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-400 text-slate-900 font-extrabold">
                    {unansweredCheckinsCount}
                  </span>
                )}
              </button>
            </>
          )}
        </div>
      )}

      {/* TAB 1: MASTER DATA */}
      {activeTab === 'master' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                {role === 'super_admin' && `Daftar Pengawas Sekolah (${supervisorsList.length})`}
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
                  Tambah Pengawas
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
                  Tambah Guru (NUPTK)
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
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <th className="p-3 font-bold">NIP &amp; PIN</th>
                      <th className="p-3 font-bold">Nama Pengawas</th>
                      <th className="p-3 font-bold text-center">Sekolah Binaan</th>
                      <th className="p-3 font-bold text-center">Laporan</th>
                      <th className="p-3 font-bold text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {supervisorsList.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-6 text-center text-slate-400">
                          Belum ada data Pengawas. Klik "Tambah Pengawas".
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
                              <p className="text-[11px] font-mono text-slate-500">PIN: {sp.pin_code}</p>
                            </td>
                            <td className="p-3">
                              <p className="font-bold text-slate-800">{sp.nama_lengkap}</p>
                              <p className="text-[11px] text-slate-500">{sp.jabatan}</p>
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
                                title="Lihat detail sekolah binaan pengawas ini"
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
                                  className="p-1.5 rounded-lg bg-blue-50 text-[#1868DB] hover:bg-blue-100"
                                  title="Lihat Detail Sekolah Binaan"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openSupervisorModal(sp)}
                                  className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                                  title="Edit Pengawas"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSupervisor(sp)}
                                  className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
                                  title="Hapus Pengawas"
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

              {/* DETAIL SEKOLAH BINAAN PENGAWAS (ADMIN DINAS) */}
              <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                      <School className="w-4 h-4 text-[#1868DB]" />
                      <span>
                        Detail Sekolah Binaan{' '}
                        {selectedSupervisorObj
                          ? `• ${selectedSupervisorObj.nama_lengkap}`
                          : '(Seluruh Pengawas)'}
                      </span>
                    </h4>
                    <p className="text-[11px] text-slate-600">
                      Menampilkan {adminSupervisedSchools.length} satuan pendidikan binaan beserta kepala sekolah, guru, murid, dan progres pemetaan TKA.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <select
                      value={selectedSupervisorDetailId}
                      onChange={(e) => setSelectedSupervisorDetailId(e.target.value)}
                      className="border border-slate-300 rounded-xl px-3 py-1.5 bg-white font-semibold text-slate-700"
                    >
                      <option value="ALL">Semua Pengawas ({schoolsList.length} Sekolah)</option>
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
                      <option value="">Siklus Aktif Masing-Masing Pengawas</option>
                      {cyclesList
                        .filter(
                          (c) =>
                            selectedSupervisorDetailId === 'ALL' ||
                            c.supervisor_id === selectedSupervisorDetailId
                        )
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.cycle_name} ({c.supervisor_nama || 'Pengawas'}) {c.status === 'active' ? '• Aktif' : ''}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto bg-white border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                        <th className="p-3 font-bold">NPSN &amp; Sekolah</th>
                        <th className="p-3 font-bold">Kepala Sekolah</th>
                        <th className="p-3 font-bold">Pengawas Pembina</th>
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
                            Pengawas ini belum mendaftarkan sekolah binaan.
                          </td>
                        </tr>
                      ) : (
                        adminSupervisedSchools.map((sc) => (
                          <tr key={sc.id} className="hover:bg-slate-50">
                            <td className="p-3">
                              <p className="font-bold text-slate-900">{sc.nama_sekolah}</p>
                              <p className="text-[11px] text-slate-500 font-mono">
                                NPSN: {sc.npsn} • {sc.jenjang} • Kec. {sc.kecamatan || '-'}
                              </p>
                            </td>
                            <td className="p-3">
                              <p className="font-semibold text-slate-800">{sc.nama_kepsek || '-'}</p>
                              {sc.nip_kepsek && (
                                <p className="text-[11px] font-mono text-slate-500">
                                  NIP: {sc.nip_kepsek}
                                </p>
                              )}
                            </td>
                            <td className="p-3">
                              <p className="font-semibold text-blue-800">{sc.supervisor_nama || '-'}</p>
                              {sc.supervisor_nip && (
                                <p className="text-[11px] font-mono text-slate-500">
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
                  role="super_admin"
                  cycleId={adminDetailCycleId || null}
                  supervisorId={selectedSupervisorDetailId}
                  title={`Rekap Capaian Sekolah Binaan per Siklus${
                    selectedSupervisorObj ? ` • ${selectedSupervisorObj.nama_lengkap}` : ''
                  }`}
                  compact
                />
              </div>
              )}
            </div>
          )}

          {role === 'supervisor' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-600">
                  Filter Jenjang Sekolah Binaan:
                </span>
                <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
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
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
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
                              <p className="text-[11px] text-slate-500">
                                {sc.jenjang} • Kec. {sc.kecamatan || '-'}
                              </p>
                            </td>
                            <td className="p-3">
                              <p className="font-semibold text-slate-800">{sc.nama_kepsek || '-'}</p>
                              {sc.nip_kepsek && (
                                <p className="text-[11px] font-mono text-slate-500">NIP: {sc.nip_kepsek}</p>
                              )}
                            </td>
                            <td className="p-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openSchoolModal(sc)}
                                  className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                                  title="Edit Sekolah & Kepala Sekolah"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSchoolKs(sc)}
                                  className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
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
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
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
                        Belum ada data Guru. Klik "Tambah Guru (NUPTK)".
                      </td>
                    </tr>
                  ) : (
                    teachersList.map((tc) => (
                      <tr key={tc.id} className="hover:bg-slate-50">
                        <td className="p-3">
                          <p className="font-mono font-bold text-indigo-700">{tc.login_id}</p>
                          <p className="text-[11px] font-mono text-slate-500">PIN: {tc.pin_code}</p>
                        </td>
                        <td className="p-3 font-semibold text-slate-800">{tc.nama_lengkap}</td>
                        <td className="p-3 text-slate-600">{tc.kelas_binaan || '-'}</td>
                        <td className="p-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openTeacherModal(tc)}
                              className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                              title="Edit Guru"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTeacher(tc)}
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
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
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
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
                            <p className="text-[11px] font-mono text-slate-500">
                              NISN: {st.nisn} • Kls {st.kelas}
                            </p>
                          </td>
                          <td className="p-3">
                            <p className="text-slate-700 font-medium">{st.nama_orang_tua || '-'}</p>
                            <button
                              type="button"
                              onClick={() => handleCopy(st.parent_access_code)}
                              className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 font-mono font-bold text-[11px] hover:bg-purple-100"
                            >
                              <KeyRound className="w-3 h-3" />
                              <span>{st.parent_access_code}</span>
                              <Copy className="w-3 h-3 ml-0.5" />
                              {copiedCode === st.parent_access_code && (
                                <span className="text-[10px] text-emerald-700 ml-1">Tersalin!</span>
                              )}
                            </button>
                          </td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${bIndo.cls}`}>
                              {bIndo.label}
                            </span>
                          </td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${bMtk.cls}`}>
                              {bMtk.label}
                            </span>
                          </td>
                          {!hideEnglishForStaffSchool && (
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${bBing.cls}`}>
                                {bBing.label}
                              </span>
                            </td>
                          )}
                          <td className="p-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openStudentModal(st)}
                                className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                                title="Edit Murid"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteStudent(st)}
                                className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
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

      {/* TAB KHUSUS ADMIN DINAS: PENGUMUMAN HERO BANNER BERANDA */}
      {activeTab === 'pengumuman' && role === 'super_admin' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#1868DB]" />
              <span>Kelola Pengumuman Hero Banner Halaman Depan</span>
            </h3>
            <p className="text-xs text-slate-500">
              Informasi yang Anda terbitkan langsung tampil pada carousel biru di beranda PANDU TKA
            </p>
          </div>

          <form
            onSubmit={handleSaveAnnouncement}
            className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs"
          >
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">Judul Utama Pengumuman *</label>
              <input
                type="text"
                required
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="Contoh: Pemetaan Kesiapan TKA Semester Genap 2026 Dimulai!"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 bg-white font-semibold"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">Keterangan / Subjudul</label>
              <input
                type="text"
                value={annSubtitle}
                onChange={(e) => setAnnSubtitle(e.target.value)}
                placeholder="Contoh: Pastikan seluruh sekolah menjadwalkan sesi pemetaan minggu ini."
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Teks Tombol Aksi</label>
              <input
                type="text"
                required
                value={annCta}
                onChange={(e) => setAnnCta(e.target.value)}
                placeholder="Mulai Sekarang"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 bg-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Warna Kartu (Palet Seragam)</label>
                <select
                  value={annTheme}
                  onChange={(e) => setAnnTheme(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2.5 bg-white"
                >
                  {BANNER_THEMES.map((th) => (
                    <option key={th.key} value={th.key}>
                      {th.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Arahkan Tombol Ke</label>
                <select
                  value={annTargetRole}
                  onChange={(e) => setAnnTargetRole(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2.5 bg-white"
                >
                  <option value="student">Portal Murid</option>
                  <option value="parent">Portal Wali</option>
                  <option value="staff">Ruang Pendidik</option>
                </select>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">
                Link Tautan Khusus (Opsional — mengarahkan tombol ke URL/tautan tertentu)
              </label>
              <div className="flex items-center gap-2">
                <Link2 className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={annCtaUrl}
                  onChange={(e) => setAnnCtaUrl(e.target.value)}
                  placeholder="Contoh: https://pusmendik.kemendikdasmen.go.id/tka/ atau kosongkan untuk buka login peran"
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2 bg-white"
                />
              </div>
            </div>

            <div className="sm:col-span-2 p-3.5 rounded-xl bg-white border border-dashed border-slate-300 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-700 inline-flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-[#1868DB]" />
                  <span>Insert Gambar Banner (Opsional)</span>
                </span>
                <div className="flex items-center gap-2">
                  <label className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#1868DB] font-bold">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Unggah Gambar</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAnnImageUpload}
                      className="hidden"
                    />
                  </label>
                  {annImageUrl && (
                    <button
                      type="button"
                      onClick={() => setAnnImageUrl('')}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 font-bold"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </div>
              <input
                type="text"
                value={annImageUrl}
                onChange={(e) => setAnnImageUrl(e.target.value)}
                placeholder="Atau tempel URL gambar banner (https://...)"
                className="w-full border border-slate-300 rounded-xl px-3 py-1.5 text-[11px]"
              />
              {annImgErr && <p className="text-[11px] text-rose-600 font-semibold">{annImgErr}</p>}
              {isValidImageSrc(annImageUrl) && (
                <img
                  src={annImageUrl}
                  alt="Pratinjau Gambar Banner"
                  className="max-h-32 rounded-xl border border-slate-200 object-contain bg-slate-50 p-1"
                />
              )}
            </div>

            <div className="sm:col-span-2 flex justify-end gap-2 pt-1">
              {editingAnnId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingAnnId(null);
                    setAnnTitle('');
                    setAnnSubtitle('');
                    setAnnImageUrl('');
                    setAnnCtaUrl('');
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-300 font-bold text-slate-600 bg-white"
                >
                  Batal Edit
                </button>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl bg-[#1868DB] hover:bg-blue-700 text-white font-bold shadow-2xs"
              >
                {submitting
                  ? 'Menyimpan...'
                  : editingAnnId
                  ? 'Simpan Perubahan Banner'
                  : 'Terbitkan ke Hero Banner'}
              </button>
            </div>
          </form>

          <div className="space-y-2.5">
            {announcementsList.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                Belum ada pengumuman banner aktif.
              </p>
            ) : (
              announcementsList.map((a) => {
                const th = getBannerTheme(a.theme_style);
                return (
                  <div
                    key={a.id}
                    className="p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-3 text-xs hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {isValidImageSrc(a.image_url) && (
                        <img
                          src={a.image_url}
                          alt={a.title}
                          className="w-14 h-14 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                      )}
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${th.previewPillCls}`}>
                            {th.label}
                          </span>
                          <p className="font-extrabold text-slate-900 truncate">{a.title}</p>
                        </div>
                        <p className="text-[11px] text-slate-500">{a.subtitle || '-'}</p>
                        {a.cta_url && (
                          <p className="text-[10px] text-[#1868DB] font-semibold truncate">
                            Link: {a.cta_url}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAnnId(a.id);
                          setAnnTitle(a.title);
                          setAnnSubtitle(a.subtitle || '');
                          setAnnCta(a.cta_label || 'Mulai Sekarang');
                          setAnnTargetRole(a.target_role || 'student');
                          setAnnTheme(a.theme_style || 'light_blue');
                          setAnnOrder(a.sort_order || 1);
                          setAnnImageUrl(a.image_url || '');
                          setAnnCtaUrl(a.cta_url || '');
                          setAnnImgErr(null);
                        }}
                        className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                        title="Edit Pengumuman"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAnnouncement(a.id)}
                        className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
                        title="Hapus Pengumuman"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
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

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <th className="p-3 font-bold">NPSN &amp; Satuan Pendidikan</th>
                  <th className="p-3 font-bold text-center">Jenjang</th>
                  <th className="p-3 font-bold">Pengawas &amp; Kepsek</th>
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
                          <p className="font-mono text-[11px] text-blue-700 font-bold">
                            NPSN: {sc.npsn}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            Kec. {sc.kecamatan || '-'}, {sc.kabupaten || 'Pacitan'}
                          </p>
                        </td>
                        <td className="p-3 text-center">
                          <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 font-bold text-[10px]">
                            {sc.jenjang || 'SD'}
                          </span>
                        </td>
                        <td className="p-3">
                          <p className="font-semibold text-slate-800">{sc.supervisor_nama || 'Belum ditautkan'}</p>
                          <p className="text-[10px] text-slate-500">KS: {sc.nama_kepsek || '-'}</p>
                        </td>
                        <td className="p-3 text-center">
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleToggleSchoolActive(sc)}
                            className={`px-2.5 py-1 rounded-full font-bold text-[10px] transition ${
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
                              className={`text-[11px] font-extrabold ${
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
                              className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                              title="Ubah Data Sekolah NPSN"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            {isCuratorActive && onOpenCuratorPortal && (
                              <button
                                type="button"
                                onClick={() => onOpenCuratorPortal(sc.npsn)}
                                className="px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold text-[10px]"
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
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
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
                      <label className="block font-bold text-slate-700 mb-1">Pengawas Pembina</label>
                      <select
                        value={admSchoolSupId}
                        onChange={(e) => setAdmSchoolSupId(e.target.value)}
                        className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                      >
                        <option value="">-- Pilih Pengawas --</option>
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
                      checked={admSchoolCuratorActive}
                      onChange={(e) => setAdmSchoolCuratorActive(e.target.checked)}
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
                    Periode Siklus Pemetaan (Kendali Waktu Pengawas)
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
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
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
                            {cy.notes && <p className="text-[11px] text-slate-500 mt-1">{cy.notes}</p>}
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
                              className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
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
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
                              title="Hapus Siklus Kosong"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {isDetailOpen && (
                          <ScopedReportPanel
                            staffId={staff.id}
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
                      ? `Rentang Tanggal Pengawas (${activeCycle.cycle_name}): ${activeCycle.start_date} s.d. ${activeCycle.end_date}`
                      : 'Menunggu Pengawas membuka periode siklus aktif'}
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
                                    className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 border border-blue-100 font-bold text-[10px]"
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
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-[11px] transition ${
                                isDetailOpen
                                  ? 'bg-[#1868DB] text-white'
                                  : 'bg-blue-50 text-[#1868DB] hover:bg-blue-100'
                              }`}
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>{isDetailOpen ? 'Tutup Detail' : 'Detail Jadwal'}</span>
                            </button>
                            <span
                              className={`px-2.5 py-1 rounded-full font-bold text-[10px] ${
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
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
                              title="Hapus Jadwal Sekolah"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {isDetailOpen && (
                          <ScopedReportPanel
                            staffId={staff.id}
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
                      <span className="text-[11px] font-bold text-slate-600">{tk.token_label}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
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
                        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
                        title="Salin Token"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="text-[11px] text-slate-600 space-y-0.5">
                      <p>Mata Uji: <strong>{tk.mapel_scope}</strong></p>
                      <p>Terpakai: <strong>{tk.usage_count || 0} sesi murid</strong></p>
                      <p className="text-[10px] text-slate-500">
                        Batas Aktif: {new Date(tk.valid_until).toLocaleString('id-ID')}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleToken(tk.id, !tk.is_open)}
                      className={`w-full py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                        tk.is_open
                          ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                      }`}
                    >
                      {tk.is_open ? (
                        <>
                          <Lock className="w-3.5 h-3.5" /> Tutup Token
                        </>
                      ) : (
                        <>
                          <Unlock className="w-3.5 h-3.5" /> Buka Kembali Token
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 4: BANK SOAL TERSTANDAR */}
      {activeTab === 'bank_soal' && role !== 'super_admin' && (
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
              <p className="text-[11px] text-slate-600 bg-rose-50/70 p-2.5 rounded-xl">
                Pendampingan intensif prasyarat dasar & konsep konkret (Intervensi & Level 0).
              </p>
              <div className="divide-y divide-slate-100">
                {kelompokFokus.map((st) => (
                  <div key={st.id} className="py-2 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{st.nama_siswa}</span>
                    <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold text-[10px]">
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
              <p className="text-[11px] text-slate-600 bg-amber-50/70 p-2.5 rounded-xl">
                Latihan terbimbing menghubungkan informasi & data sederhana (Level 1–2).
              </p>
              <div className="divide-y divide-slate-100">
                {kelompokTerbimbing.map((st) => (
                  <div key={st.id} className="py-2 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{st.nama_siswa}</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 font-bold text-[10px]">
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
              <p className="text-[11px] text-slate-600 bg-emerald-50/70 p-2.5 rounded-xl">
                Pengayaan penalaran kompleks & soal HOTS multi-variabel (Cakap & Mahir).
              </p>
              <div className="divide-y divide-slate-100">
                {kelompokMandiri.map((st) => (
                  <div key={st.id} className="py-2 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{st.nama_siswa}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                      {LEVEL_BADGE[st[levelKey]]?.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB BARU: MENU REPORT BERJENJANG (ADMIN DINAS, PENGAWAS, & KEPALA SEKOLAH) */}
      {activeTab === 'laporan' &&
        (role === 'super_admin' || role === 'supervisor' || role === 'headmaster') && (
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
                role="headmaster"
                scheduleId={reportSelectedScheduleId || null}
                schoolJenjang={school?.jenjang}
                title="Laporan Per Kelas pada Jadwal Uji Terpilih"
              />
            </div>
          )}

          {role === 'supervisor' && (
            <>
              <div>
                <h3 className="font-bold text-sm text-slate-900">
                  Kirim Laporan Pengawasan ke Admin Dinas
                </h3>
                <p className="text-xs text-slate-500">
                  Laporkan hasil pendampingan sekolah binaan, kendala asesmen, serta rencana tindak lanjut agar terbaca oleh Admin Dinas Pendidikan.
                </p>
              </div>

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
                    <span>{submitting ? 'Mengirim...' : 'Kirim Laporan ke Dinas'}</span>
                  </button>
                </div>
              </form>
            </>
          )}

          {role === 'super_admin' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    Menu Report Berjenjang &amp; Laporan dari Pengawas ({filteredReports.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Filter laporan berdasarkan siklus, pengawas sekolah, atau sekolah binaan serta berikan arahan resmi Dinas Pendidikan.
                  </p>
                </div>
                {adminReportTab === 'reports' && (

              )}State, useEffect } from 'react';
import {
  Users,
  CheckCircle2,
  Copy,
  RefreshCw,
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
  Image as ImageIcon,
  Link2,
  FileText,
  Eye,
  School
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { BANNER_THEMES, getBannerTheme } from '../lib/bannerThemes';
import { compressImageFileToDataUrl, isValidImageSrc } from '../lib/imageUpload';
import { isEnglishHiddenForJenjang, isEnglishMapel } from '../lib/studentRank';
import { QuestionBankManager } from './QuestionBankManager';
import { MonitoringAnalyticsView } from './MonitoringAnalyticsView';
import { ScopedReportPanel } from './ScopedReportPanel';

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
  const role: string = staff?.role || 'teacher';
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
    | 'master'
    | 'sekolah_npsn'
    | 'laporan'
    | 'monitoring'
    | 'jadwal_token'
    | 'pengumuman'
    | 'bank_soal'
    | 'kelompok'
    | 'checkin';
  const staffTabStorageKey = `pandu_tka_staff_tab_${staff?.id || 'default'}`;
  const [activeTab, setActiveTabState] = useState<StaffTab>(() => {
    try {
      const saved = window.localStorage.getItem(staffTabStorageKey);
      if (
        saved &&
        ['master', 'sekolah_npsn', 'laporan', 'monitoring', 'jadwal_token', 'pengumuman', 'bank_soal', 'kelompok', 'checkin'].includes(saved)
      ) {
        return saved as StaffTab;
      }
    } catch {
      // ignore storage errors
    }
    return 'master';
  });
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
  const [checkinsList, setCheckinsList] = useState<any[]>([]);
  const [cyclesList, setCyclesList] = useState<any[]>([]);
  const [schedulesList, setSchedulesList] = useState<any[]>([]);
  const [tokensList, setTokensList] = useState<any[]>([]);
  const [cleanedTokensCount, setCleanedTokensCount] = useState(0);
  const [announcementsList, setAnnouncementsList] = useState<any[]>([]);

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

  // Form Modal Super Admin -> Pengawas
  const [editingSupervisorId, setEditingSupervisorId] = useState<string | null>(null);
  const [supNip, setSupNip] = useState('');
  const [supNama, setSupNama] = useState('');
  const [supJabatan, setSupJabatan] = useState('Pengawas Sekolah');
  const [supPin, setSupPin] = useState('123456');

  // Form Pengumuman Hero Banner Admin
  const [editingAnnId, setEditingAnnId] = useState<string | null>(null);
  const [annTitle, setAnnTitle] = useState('');
  const [annSubtitle, setAnnSubtitle] = useState('');
  const [annCta, setAnnCta] = useState('Mulai Sekarang');
  const [annTargetRole, setAnnTargetRole] = useState('student');
  const [annTheme, setAnnTheme] = useState('light_blue');
  const [annOrder, setAnnOrder] = useState(1);
  const [annImageUrl, setAnnImageUrl] = useState('');
  const [annCtaUrl, setAnnCtaUrl] = useState('');
  const [annImgErr, setAnnImgErr] = useState<string | null>(null);

  // Form Modal Pengawas -> Sekolah & KS (Tambah & Edit)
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

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [editingReplyId, setEditingReplyId] = useState<string | null>(null);
  const [journalFilterStatus, setJournalFilterStatus] = useState<'all' | 'pending' | 'replied'>('all');
  const [journalSearch, setJournalSearch] = useState('');
  const [showNewJournalForm, setShowNewJournalForm] = useState(false);
  const [newJournalStudentId, setNewJournalStudentId] = useState('');
  const [newJournalActivity, setNewJournalActivity] = useState('Pendampingan Belajar Terarah (10 Menit di Rumah)');
  const [newJournalNote, setNewJournalNote] = useState('');

  // State Detail Sekolah Binaan Pengawas (Admin) & Laporan Berjenjang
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
    if (!staff?.id) return;
    setLoadingList(true);
    try {
      const [hierRes, govRes, annRes, repRes] = await Promise.all([
        supabase.rpc('staff_get_hierarchy_data', { p_staff_id: staff.id }),
        supabase.rpc('staff_get_governance_data', { p_staff_id: staff.id }),
        supabase.rpc('public_get_hero_announcements'),
        role === 'super_admin' || role === 'supervisor'
          ? supabase.rpc('staff_get_supervisor_reports', { p_staff_id: staff.id })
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

      if (annRes.data?.success) {
        setAnnouncementsList(annRes.data.announcements || []);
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
  }, [staff?.id, role]);

  // Sinkronisasi berkala pada tab Jadwal & Token agar token di luar jadwal otomatis hilang di layar
  useEffect(() => {
    if (!staff?.id || activeTab !== 'jadwal_token' || (role !== 'teacher' && role !== 'headmaster')) {
      return;
    }
    const timer = window.setInterval(async () => {
      const { data } = await supabase.rpc('staff_get_governance_data', { p_staff_id: staff.id });
      if (data?.success) {
        setCyclesList(data.cycles || []);
        setSchedulesList(data.schedules || []);
        setTokensList(data.tokens || []);
        setCleanedTokensCount(Number(data.cleaned_tokens_count || 0));
      }
    }, 60000);
    return () => window.clearInterval(timer);
  }, [staff?.id, role, activeTab]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(text);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  // =========================================================================
  // HANDLER SUPER ADMIN -> PENGAWAS & PENGUMUMAN BANNER
  // =========================================================================
  const openSupervisorModal = (sp?: any) => {
    setFeedback(null);
    if (sp) {
      setEditingSupervisorId(sp.id);
      setSupNip(sp.login_id);
      setSupNama(sp.nama_lengkap);
      setSupJabatan(sp.jabatan || 'Pengawas Sekolah');
      setSupPin(sp.pin_code || '123456');
    } else {
      setEditingSupervisorId(null);
      setSupNip('');
      setSupNama('');
      setSupJabatan('Pengawas Sekolah');
      setSupPin('123456');
    }
    setModalType('supervisor');
  };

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
        setModalType(null);
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal menyimpan data Pengawas.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSupervisor = async (sp: any) => {
    if (!window.confirm(`Hapus akun Pengawas "${sp.nama_lengkap}" (NIP: ${sp.login_id})?`)) return;
    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('admin_delete_supervisor', {
        p_admin_id: staff.id,
        p_supervisor_id: sp.id,
      });
      if (error) throw error;
      setFeedback({ type: data.success ? 'ok' : 'err', text: data.message });
      if (data.success) fetchAllData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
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
      const { data, error } = await supabase.rpc('admin_manage_school_npsn', {
        p_admin_id: staff.id,
        p_action: 'toggle_curator_access',
        p_school_id: sc.id,
        p_curator_access_active: nextVal,
      });
      if (error) throw error;
      setFeedback({ type: data?.success ? 'ok' : 'err', text: data?.message || 'Status diperbarui.' });
      if (data?.success) fetchAllData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleSchoolActive = async (sc: any) => {
    setSubmitting(true);
    try {
      const nextVal = !(sc.is_active !== false);
      const { data, error } = await supabase.rpc('admin_manage_school_npsn', {
        p_admin_id: staff.id,
        p_action: 'toggle_active',
        p_school_id: sc.id,
        p_is_active: nextVal,
      });
      if (error) throw error;
      setFeedback({ type: data?.success ? 'ok' : 'err', text: data?.message || 'Status sekolah diperbarui.' });
      if (data?.success) fetchAllData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveAdminSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('admin_manage_school_npsn', {
        p_admin_id: staff.id,
        p_action: 'upsert',
        p_school_id: editingAdminSchoolId,
        p_npsn: admSchoolNpsn,
        p_nama_sekolah: admSchoolNama,
        p_jenjang: admSchoolJenjang,
        p_kecamatan: admSchoolKec,
        p_kabupaten: admSchoolKab,
        p_nama_kepsek: admSchoolKepsek,
        p_nip_kepsek: admSchoolNipKepsek,
        p_supervisor_id: admSchoolSupId || null,
        p_is_active: admSchoolActive,
        p_curator_access_active: admSchoolCuratorActive,
      });
      if (error) throw error;
      setFeedback({ type: data?.success ? 'ok' : 'err', text: data?.message || 'Tersimpan.' });
      if (data?.success) {
        setAdminSchoolModalOpen(false);
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAnnImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAnnImgErr(null);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, {
        maxWidth: 800,
        maxHeight: 500,
        quality: 0.82,
      });
      setAnnImageUrl(dataUrl);
    } catch (err: any) {
      setAnnImgErr(err.message || 'Gagal mengunggah gambar banner.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('admin_upsert_announcement_v2', {
        p_admin_id: staff.id,
        p_announcement_id: editingAnnId,
        p_title: annTitle,
        p_subtitle: annSubtitle,
        p_cta_label: annCta,
        p_target_role: annTargetRole,
        p_theme_style: annTheme,
        p_sort_order: annOrder,
        p_image_url: annImageUrl.trim() || null,
        p_cta_url: annCtaUrl.trim() || null,
      });
      if (error) throw error;
      if (!data.success) {
        setFeedback({ type: 'err', text: data.message });
      } else {
        setFeedback({ type: 'ok', text: data.message });
        setEditingAnnId(null);
        setAnnTitle('');
        setAnnSubtitle('');
        setAnnCta('Mulai Sekarang');
        setAnnTargetRole('student');
        setAnnTheme('light_blue');
        setAnnOrder(announcementsList.length + 1);
        setAnnImageUrl('');
        setAnnCtaUrl('');
        setAnnImgErr(null);
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal menyimpan pengumuman banner.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAnnouncement = async (annId: string) => {
    if (!window.confirm('Hapus pengumuman banner ini dari halaman beranda?')) return;
    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('admin_delete_announcement', {
        p_admin_id: staff.id,
        p_announcement_id: annId,
      });
      if (error) throw error;
      if (data?.success) {
        setFeedback({ type: 'ok', text: data.message });
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  // =========================================================================
  // HANDLER PENGAWAS -> SEKOLAH BINAAN & KEPALA SEKOLAH
  // =========================================================================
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
      const { data, error } = await supabase.rpc('supervisor_upsert_school_ks', {
        p_supervisor_id: staff.id,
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
      setFeedback({ type: 'err', text: err.message || 'Gagal menyimpan data sekolah & KS.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSchoolKs = async (sc: any) => {
    if (
      !window.confirm(
        `Hapus sekolah "${sc.nama_sekolah}" (NPSN: ${sc.npsn}) beserta akun Kepala Sekolahnya?`
      )
    )
      return;
    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('supervisor_delete_school_ks', {
        p_supervisor_id: staff.id,
        p_school_id: sc.id,
      });
      if (error) throw error;
      setFeedback({ type: data.success ? 'ok' : 'err', text: data.message });
      if (data.success) fetchAllData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal menghapus data sekolah.' });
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
      const { data, error } = await supabase.rpc('ks_upsert_teacher', {
        p_ks_id: staff.id,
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
      setFeedback({ type: 'err', text: err.message || 'Gagal menyimpan data guru.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTeacher = async (tc: any) => {
    if (!window.confirm(`Hapus akun Guru "${tc.nama_lengkap}" (NUPTK: ${tc.login_id})?`)) return;
    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('ks_delete_teacher', {
        p_ks_id: staff.id,
        p_teacher_id: tc.id,
      });
      if (error) throw error;
      setFeedback({ type: data.success ? 'ok' : 'err', text: data.message });
      if (data.success) fetchAllData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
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
      const { data, error } = await supabase.rpc('teacher_upsert_student', {
        p_teacher_id: staff.id,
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
      setFeedback({ type: 'err', text: err.message || 'Gagal menyimpan data peserta TKA.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteStudent = async (st: any) => {
    if (!window.confirm(`Hapus Peserta TKA "${st.nama_siswa}" (NISN: ${st.nisn})?`)) return;
    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('teacher_delete_student', {
        p_teacher_id: staff.id,
        p_student_id: st.id,
      });
      if (error) throw error;
      setFeedback({ type: data.success ? 'ok' : 'err', text: data.message });
      if (data.success) fetchAllData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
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
        setModalType(null);
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal mengimpor file CSV.' });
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
      const { data, error } = await supabase.rpc('supervisor_manage_cycle', {
        p_supervisor_id: staff.id,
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
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseCycle = async (cycleId: string) => {
    if (!window.confirm('Tutup periode siklus ini? Token ujian di dalam siklus ini tidak lagi aktif.')) return;
    setSubmitting(true);
    try {
      const { data } = await supabase.rpc('supervisor_manage_cycle', {
        p_supervisor_id: staff.id,
        p_action: 'close',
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
    if (!window.confirm('Aktifkan kembali siklus ini? Siklus lain yang sedang aktif akan otomatis ditutup.')) return;
    setSubmitting(true);
    try {
      const { data } = await supabase.rpc('supervisor_manage_cycle', {
        p_supervisor_id: staff.id,
        p_action: 'reopen',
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
    if (!window.confirm(`Hapus siklus "${cy.cycle_name}"? Hanya siklus tanpa jadwal/sesi terkait yang dapat dihapus.`)) return;
    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('supervisor_manage_cycle', {
        p_supervisor_id: staff.id,
        p_action: 'delete',
        p_cycle_id: cy.id,
      });
      if (error) throw error;
      setFeedback({ type: data.success ? 'ok' : 'err', text: data.message });
      if (data.success) {
        if (detailCycleId === cy.id) setDetailCycleId(null);
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const openScheduleModal = () => {
    setFeedback(null);
    if (!activeCycle) {
      setFeedback({
        type: 'err',
        text: 'Menunggu Pengawas membuka periode siklus aktif terlebih dahulu.',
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
        text: 'Siklus aktif dari Pengawas belum tersedia.',
      });
      return;
    }
    if (!examDate || examDate < activeCycle.start_date || examDate > activeCycle.end_date) {
      setFeedback({
        type: 'err',
        text: `Tanggal uji sekolah hanya dapat ditentukan dalam rentang tanggal Pengawas (${activeCycle.start_date} s.d. ${activeCycle.end_date}).`,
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
      const { data, error } = await supabase.rpc('ks_create_exam_schedule_v2', {
        p_ks_id: staff.id,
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
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSchedule = async (sc: any) => {
    if (
      !window.confirm(
        `Hapus jadwal "${sc.session_label}" (${sc.exam_date})? Seluruh token di bawah jadwal ini juga akan otomatis terhapus.`
      )
    ) {
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('ks_manage_exam_schedule', {
        p_ks_id: staff.id,
        p_schedule_id: sc.id,
        p_action: 'delete',
      });
      if (error) throw error;
      setFeedback({ type: data?.success ? 'ok' : 'err', text: data?.message || 'Jadwal diperbarui.' });
      if (data?.success) fetchAllData();
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal menghapus jadwal.' });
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
      const { data, error } = await supabase.rpc('teacher_generate_exam_token', {
        p_teacher_id: staff.id,
        p_schedule_id: chosenSchedule.id,
        p_token_label: tokenLabel,
        p_mapel_scope: tokenMapelScope,
        p_duration_minutes: tokenDuration,
      });
      if (error) throw error;
      setFeedback({ type: data.success ? 'ok' : 'err', text: data.message });
      if (data.success) {
        setModalType(null);
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleToken = async (tokenId: string, nextOpen: boolean) => {
    setSubmitting(true);
    try {
      const { data } = await supabase.rpc('teacher_toggle_exam_token', {
        p_teacher_id: staff.id,
        p_token_id: tokenId,
        p_is_open: nextOpen,
      });
      if (data?.success) {
        setFeedback({ type: 'ok', text: data.message });
        fetchAllData();
      }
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
      const { data, error } = await supabase.rpc('teacher_reply_checkin', {
        p_teacher_id: staff.id,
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
        setFeedback({ type: 'err', text: data?.message || 'Gagal menyimpan balasan.' });
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message });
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
      const { data, error } = await supabase.rpc('teacher_create_journal_entry', {
        p_teacher_id: staff.id,
        p_student_id: newJournalStudentId,
        p_activity: newJournalActivity,
        p_teacher_note: newJournalNote,
      });
      if (error) throw error;
      if (!data?.success) {
        setFeedback({ type: 'err', text: data?.message || 'Gagal mengirim catatan jurnal.' });
      } else {
        setFeedback({ type: 'ok', text: data.message });
        setNewJournalNote('');
        setShowNewJournalForm(false);
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal menyimpan catatan jurnal.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitSupervisorReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('supervisor_submit_report', {
        p_supervisor_id: staff.id,
        p_school_id: reportSchoolId || null,
        p_cycle_id: reportCycleId || null,
        p_report_title: reportTitle,
        p_report_period: reportPeriod,
        p_summary_findings: reportFindings,
        p_follow_up_plan: reportFollowUp,
      });
      if (error) throw error;
      if (!data?.success) {
        setFeedback({ type: 'err', text: data?.message || 'Gagal mengirim laporan pengawas.' });
      } else {
        setFeedback({ type: 'ok', text: data.message });
        setReportTitle('');
        setReportFindings('');
        setReportFollowUp('');
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal mengirim laporan.' });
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
      const { data, error } = await supabase.rpc('admin_review_supervisor_report', {
        p_admin_id: staff.id,
        p_report_id: reportId,
        p_status: nextStatus,
        p_admin_feedback: feedbackText,
      });
      if (error) throw error;
      if (!data?.success) {
        setFeedback({ type: 'err', text: data?.message || 'Gagal menanggapi laporan.' });
      } else {
        setFeedback({ type: 'ok', text: data.message });
        fetchAllData();
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal menyimpan tanggapan.' });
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

  return (
    <div className="space-y-5 pb-16 md:pb-0">
      {/* KARTU IDENTITAS PERAN AKTIF */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider bg-blue-50 text-[#1868DB] px-2.5 py-0.5 rounded-full mb-1">
            {role === 'super_admin'
              ? 'Admin Dinas Pendidikan'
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
          className={`p-4 rounded-2xl border text-xs font-medium flex items-center justify-between gap-3 ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            ) : (
              <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-slate-700">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* NAVIGASI SUB-TAB ADMIN DINAS (DATA PENGAWAS, MONITORING, LAPORAN PENGAWAS, & PENGUMUMAN BANNER) */}
      {role === 'super_admin' && (
        <div className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-2xs flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('master')}
            className={`flex-1 min-w-[130px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
              activeTab === 'master'
                ? 'bg-[#1868DB] text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Data Pengawas ({supervisorsList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('sekolah_npsn')}
            className={`flex-1 min-w-[150px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
              activeTab === 'sekolah_npsn'
                ? 'bg-[#1868DB] text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <School className="w-4 h-4" />
            <span>Data Sekolah NPSN ({schoolsList.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('monitoring')}
            className={`flex-1 min-w-[130px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
              activeTab === 'monitoring'
                ? 'bg-[#1868DB] text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Monitoring</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('laporan')}
            className={`flex-1 min-w-[165px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
              activeTab === 'laporan'
                ? 'bg-[#1868DB] text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Menu Report ({reportsList.length})</span>
            {unreviewedReportsCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-400 text-slate-900 font-extrabold">
                {unreviewedReportsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('pengumuman')}
            className={`flex-1 min-w-[155px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
              activeTab === 'pengumuman'
                ? 'bg-[#1868DB] text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Megaphone className="w-4 h-4" />
            <span>Pengumuman Banner ({announcementsList.length})</span>
          </button>
        </div>
      )}

      {/* NAVIGASI SUB-TAB PENGAWAS / KS / GURU */}
      {role !== 'super_admin' && (
        <div className="flex bg-white p-1.5 rounded-2xl border border-slate-200 shadow-2xs flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('master')}
            className={`flex-1 min-w-[125px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
              activeTab === 'master'
                ? 'bg-[#1868DB] text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>
              {role === 'supervisor'
                ? `Sekolah (${schoolsList.length})`
                : role === 'headmaster'
                ? `Guru (${teachersList.length})`
                : `Murid (${studentsList.length})`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('monitoring')}
            className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
              activeTab === 'monitoring'
                ? 'bg-[#1868DB] text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Monitoring</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('jadwal_token')}
            className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
              activeTab === 'jadwal_token'
                ? 'bg-[#1868DB] text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <CalendarClock className="w-4 h-4" />
            <span>
              {role === 'supervisor'
                ? 'Siklus'
                : role === 'headmaster'
                ? 'Jadwal Uji'
                : `Token (${tokensList.length})`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('bank_soal')}
            className={`flex-1 min-w-[130px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
              activeTab === 'bank_soal'
                ? 'bg-[#1868DB] text-white shadow-2xs'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Bank Soal</span>
          </button>

          {(role === 'supervisor' || role === 'headmaster') && (
            <button
              type="button"
              onClick={() => setActiveTab('laporan')}
              className={`flex-1 min-w-[140px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
                activeTab === 'laporan'
                  ? 'bg-[#1868DB] text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>
                {role === 'supervisor'
                  ? `Menu Report (${reportsList.length})`
                  : 'Menu Report'}
              </span>
            </button>
          )}

          {(role === 'teacher' || role === 'headmaster') && (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('kelompok')}
                className={`flex-1 min-w-[130px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
                  activeTab === 'kelompok'
                    ? 'bg-[#1868DB] text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Layers className="w-4 h-4" />
                <span>3 Kelompok</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('checkin')}
                className={`flex-1 min-w-[165px] py-2.5 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
                  activeTab === 'checkin'
                    ? 'bg-[#1868DB] text-white shadow-2xs'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <MessageSquareHeart className="w-4 h-4" />
                <span>Jurnal Pendampingan</span>
                {unansweredCheckinsCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-amber-400 text-slate-900 font-extrabold">
                    {unansweredCheckinsCount}
                  </span>
                )}
              </button>
            </>
          )}
        </div>
      )}

      {/* TAB 1: MASTER DATA */}
      {activeTab === 'master' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                {role === 'super_admin' && `Daftar Pengawas Sekolah (${supervisorsList.length})`}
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
                  Tambah Pengawas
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
                  Tambah Guru (NUPTK)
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
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <th className="p-3 font-bold">NIP &amp; PIN</th>
                      <th className="p-3 font-bold">Nama Pengawas</th>
                      <th className="p-3 font-bold text-center">Sekolah Binaan</th>
                      <th className="p-3 font-bold text-center">Laporan</th>
                      <th className="p-3 font-bold text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {supervisorsList.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-6 text-center text-slate-400">
                          Belum ada data Pengawas. Klik "Tambah Pengawas".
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
                              <p className="text-[11px] font-mono text-slate-500">PIN: {sp.pin_code}</p>
                            </td>
                            <td className="p-3">
                              <p className="font-bold text-slate-800">{sp.nama_lengkap}</p>
                              <p className="text-[11px] text-slate-500">{sp.jabatan}</p>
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
                                title="Lihat detail sekolah binaan pengawas ini"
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
                                  className="p-1.5 rounded-lg bg-blue-50 text-[#1868DB] hover:bg-blue-100"
                                  title="Lihat Detail Sekolah Binaan"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openSupervisorModal(sp)}
                                  className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                                  title="Edit Pengawas"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSupervisor(sp)}
                                  className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
                                  title="Hapus Pengawas"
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

              {/* DETAIL SEKOLAH BINAAN PENGAWAS (ADMIN DINAS) */}
              <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                      <School className="w-4 h-4 text-[#1868DB]" />
                      <span>
                        Detail Sekolah Binaan{' '}
                        {selectedSupervisorObj
                          ? `• ${selectedSupervisorObj.nama_lengkap}`
                          : '(Seluruh Pengawas)'}
                      </span>
                    </h4>
                    <p className="text-[11px] text-slate-600">
                      Menampilkan {adminSupervisedSchools.length} satuan pendidikan binaan beserta kepala sekolah, guru, murid, dan progres pemetaan TKA.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <select
                      value={selectedSupervisorDetailId}
                      onChange={(e) => setSelectedSupervisorDetailId(e.target.value)}
                      className="border border-slate-300 rounded-xl px-3 py-1.5 bg-white font-semibold text-slate-700"
                    >
                      <option value="ALL">Semua Pengawas ({schoolsList.length} Sekolah)</option>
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
                      <option value="">Siklus Aktif Masing-Masing Pengawas</option>
                      {cyclesList
                        .filter(
                          (c) =>
                            selectedSupervisorDetailId === 'ALL' ||
                            c.supervisor_id === selectedSupervisorDetailId
                        )
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.cycle_name} ({c.supervisor_nama || 'Pengawas'}) {c.status === 'active' ? '• Aktif' : ''}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto bg-white border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                        <th className="p-3 font-bold">NPSN &amp; Sekolah</th>
                        <th className="p-3 font-bold">Kepala Sekolah</th>
                        <th className="p-3 font-bold">Pengawas Pembina</th>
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
                            Pengawas ini belum mendaftarkan sekolah binaan.
                          </td>
                        </tr>
                      ) : (
                        adminSupervisedSchools.map((sc) => (
                          <tr key={sc.id} className="hover:bg-slate-50">
                            <td className="p-3">
                              <p className="font-bold text-slate-900">{sc.nama_sekolah}</p>
                              <p className="text-[11px] text-slate-500 font-mono">
                                NPSN: {sc.npsn} • {sc.jenjang} • Kec. {sc.kecamatan || '-'}
                              </p>
                            </td>
                            <td className="p-3">
                              <p className="font-semibold text-slate-800">{sc.nama_kepsek || '-'}</p>
                              {sc.nip_kepsek && (
                                <p className="text-[11px] font-mono text-slate-500">
                                  NIP: {sc.nip_kepsek}
                                </p>
                              )}
                            </td>
                            <td className="p-3">
                              <p className="font-semibold text-blue-800">{sc.supervisor_nama || '-'}</p>
                              {sc.supervisor_nip && (
                                <p className="text-[11px] font-mono text-slate-500">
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
                <span className="text-[11px] font-bold text-slate-600">
                  Filter Jenjang Sekolah Binaan:
                </span>
                <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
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
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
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
                              <p className="text-[11px] text-slate-500">
                                {sc.jenjang} • Kec. {sc.kecamatan || '-'}
                              </p>
                            </td>
                            <td className="p-3">
                              <p className="font-semibold text-slate-800">{sc.nama_kepsek || '-'}</p>
                              {sc.nip_kepsek && (
                                <p className="text-[11px] font-mono text-slate-500">NIP: {sc.nip_kepsek}</p>
                              )}
                            </td>
                            <td className="p-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => openSchoolModal(sc)}
                                  className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                                  title="Edit Sekolah & Kepala Sekolah"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSchoolKs(sc)}
                                  className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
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
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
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
                        Belum ada data Guru. Klik "Tambah Guru (NUPTK)".
                      </td>
                    </tr>
                  ) : (
                    teachersList.map((tc) => (
                      <tr key={tc.id} className="hover:bg-slate-50">
                        <td className="p-3">
                          <p className="font-mono font-bold text-indigo-700">{tc.login_id}</p>
                          <p className="text-[11px] font-mono text-slate-500">PIN: {tc.pin_code}</p>
                        </td>
                        <td className="p-3 font-semibold text-slate-800">{tc.nama_lengkap}</td>
                        <td className="p-3 text-slate-600">{tc.kelas_binaan || '-'}</td>
                        <td className="p-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openTeacherModal(tc)}
                              className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                              title="Edit Guru"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTeacher(tc)}
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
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
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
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
                            <p className="text-[11px] font-mono text-slate-500">
                              NISN: {st.nisn} • Kls {st.kelas}
                            </p>
                          </td>
                          <td className="p-3">
                            <p className="text-slate-700 font-medium">{st.nama_orang_tua || '-'}</p>
                            <button
                              type="button"
                              onClick={() => handleCopy(st.parent_access_code)}
                              className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 font-mono font-bold text-[11px] hover:bg-purple-100"
                            >
                              <KeyRound className="w-3 h-3" />
                              <span>{st.parent_access_code}</span>
                              <Copy className="w-3 h-3 ml-0.5" />
                              {copiedCode === st.parent_access_code && (
                                <span className="text-[10px] text-emerald-700 ml-1">Tersalin!</span>
                              )}
                            </button>
                          </td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${bIndo.cls}`}>
                              {bIndo.label}
                            </span>
                          </td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${bMtk.cls}`}>
                              {bMtk.label}
                            </span>
                          </td>
                          {!hideEnglishForStaffSchool && (
                            <td className="p-3">
                              <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${bBing.cls}`}>
                                {bBing.label}
                              </span>
                            </td>
                          )}
                          <td className="p-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openStudentModal(st)}
                                className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                                title="Edit Murid"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteStudent(st)}
                                className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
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

      {/* TAB KHUSUS ADMIN DINAS: PENGUMUMAN HERO BANNER BERANDA */}
      {activeTab === 'pengumuman' && role === 'super_admin' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#1868DB]" />
              <span>Kelola Pengumuman Hero Banner Halaman Depan</span>
            </h3>
            <p className="text-xs text-slate-500">
              Informasi yang Anda terbitkan langsung tampil pada carousel biru di beranda PANDU TKA
            </p>
          </div>

          <form
            onSubmit={handleSaveAnnouncement}
            className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs"
          >
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">Judul Utama Pengumuman *</label>
              <input
                type="text"
                required
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="Contoh: Pemetaan Kesiapan TKA Semester Genap 2026 Dimulai!"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 bg-white font-semibold"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">Keterangan / Subjudul</label>
              <input
                type="text"
                value={annSubtitle}
                onChange={(e) => setAnnSubtitle(e.target.value)}
                placeholder="Contoh: Pastikan seluruh sekolah menjadwalkan sesi pemetaan minggu ini."
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 bg-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Teks Tombol Aksi</label>
              <input
                type="text"
                required
                value={annCta}
                onChange={(e) => setAnnCta(e.target.value)}
                placeholder="Mulai Sekarang"
                className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 bg-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Warna Kartu (Palet Seragam)</label>
                <select
                  value={annTheme}
                  onChange={(e) => setAnnTheme(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2.5 bg-white"
                >
                  {BANNER_THEMES.map((th) => (
                    <option key={th.key} value={th.key}>
                      {th.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Arahkan Tombol Ke</label>
                <select
                  value={annTargetRole}
                  onChange={(e) => setAnnTargetRole(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2.5 bg-white"
                >
                  <option value="student">Portal Murid</option>
                  <option value="parent">Portal Wali</option>
                  <option value="staff">Ruang Pendidik</option>
                </select>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">
                Link Tautan Khusus (Opsional — mengarahkan tombol ke URL/tautan tertentu)
              </label>
              <div className="flex items-center gap-2">
                <Link2 className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={annCtaUrl}
                  onChange={(e) => setAnnCtaUrl(e.target.value)}
                  placeholder="Contoh: https://pusmendik.kemendikdasmen.go.id/tka/ atau kosongkan untuk buka login peran"
                  className="w-full border border-slate-300 rounded-xl px-3.5 py-2 bg-white"
                />
              </div>
            </div>

            <div className="sm:col-span-2 p-3.5 rounded-xl bg-white border border-dashed border-slate-300 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-700 inline-flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-[#1868DB]" />
                  <span>Insert Gambar Banner (Opsional)</span>
                </span>
                <div className="flex items-center gap-2">
                  <label className="cursor-pointer inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#1868DB] font-bold">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Unggah Gambar</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAnnImageUpload}
                      className="hidden"
                    />
                  </label>
                  {annImageUrl && (
                    <button
                      type="button"
                      onClick={() => setAnnImageUrl('')}
                      className="px-2.5 py-1.5 rounded-lg bg-rose-50 text-rose-700 font-bold"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </div>
              <input
                type="text"
                value={annImageUrl}
                onChange={(e) => setAnnImageUrl(e.target.value)}
                placeholder="Atau tempel URL gambar banner (https://...)"
                className="w-full border border-slate-300 rounded-xl px-3 py-1.5 text-[11px]"
              />
              {annImgErr && <p className="text-[11px] text-rose-600 font-semibold">{annImgErr}</p>}
              {isValidImageSrc(annImageUrl) && (
                <img
                  src={annImageUrl}
                  alt="Pratinjau Gambar Banner"
                  className="max-h-32 rounded-xl border border-slate-200 object-contain bg-slate-50 p-1"
                />
              )}
            </div>

            <div className="sm:col-span-2 flex justify-end gap-2 pt-1">
              {editingAnnId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingAnnId(null);
                    setAnnTitle('');
                    setAnnSubtitle('');
                    setAnnImageUrl('');
                    setAnnCtaUrl('');
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-300 font-bold text-slate-600 bg-white"
                >
                  Batal Edit
                </button>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl bg-[#1868DB] hover:bg-blue-700 text-white font-bold shadow-2xs"
              >
                {submitting
                  ? 'Menyimpan...'
                  : editingAnnId
                  ? 'Simpan Perubahan Banner'
                  : 'Terbitkan ke Hero Banner'}
              </button>
            </div>
          </form>

          <div className="space-y-2.5">
            {announcementsList.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                Belum ada pengumuman banner aktif.
              </p>
            ) : (
              announcementsList.map((a) => {
                const th = getBannerTheme(a.theme_style);
                return (
                  <div
                    key={a.id}
                    className="p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-3 text-xs hover:bg-slate-50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {isValidImageSrc(a.image_url) && (
                        <img
                          src={a.image_url}
                          alt={a.title}
                          className="w-14 h-14 rounded-lg object-cover border border-slate-200 shrink-0"
                        />
                      )}
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${th.previewPillCls}`}>
                            {th.label}
                          </span>
                          <p className="font-extrabold text-slate-900 truncate">{a.title}</p>
                        </div>
                        <p className="text-[11px] text-slate-500">{a.subtitle || '-'}</p>
                        {a.cta_url && (
                          <p className="text-[10px] text-[#1868DB] font-semibold truncate">
                            Link: {a.cta_url}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAnnId(a.id);
                          setAnnTitle(a.title);
                          setAnnSubtitle(a.subtitle || '');
                          setAnnCta(a.cta_label || 'Mulai Sekarang');
                          setAnnTargetRole(a.target_role || 'student');
                          setAnnTheme(a.theme_style || 'light_blue');
                          setAnnOrder(a.sort_order || 1);
                          setAnnImageUrl(a.image_url || '');
                          setAnnCtaUrl(a.cta_url || '');
                          setAnnImgErr(null);
                        }}
                        className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                        title="Edit Pengumuman"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAnnouncement(a.id)}
                        className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
                        title="Hapus Pengumuman"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: MONITORING CHART & LAPORAN DIAGNOSTIK PER MURID */}
      {activeTab === 'monitoring' && (
        <MonitoringAnalyticsView staffSession={staffSession} />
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

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <th className="p-3 font-bold">NPSN &amp; Satuan Pendidikan</th>
                  <th className="p-3 font-bold text-center">Jenjang</th>
                  <th className="p-3 font-bold">Pengawas &amp; Kepsek</th>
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
                          <p className="font-mono text-[11px] text-blue-700 font-bold">
                            NPSN: {sc.npsn}
                          </p>
                          <p className="text-[10px] text-slate-500">
                            Kec. {sc.kecamatan || '-'}, {sc.kabupaten || 'Pacitan'}
                          </p>
                        </td>
                        <td className="p-3 text-center">
                          <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-800 font-bold text-[10px]">
                            {sc.jenjang || 'SD'}
                          </span>
                        </td>
                        <td className="p-3">
                          <p className="font-semibold text-slate-800">{sc.supervisor_nama || 'Belum ditautkan'}</p>
                          <p className="text-[10px] text-slate-500">KS: {sc.nama_kepsek || '-'}</p>
                        </td>
                        <td className="p-3 text-center">
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => handleToggleSchoolActive(sc)}
                            className={`px-2.5 py-1 rounded-full font-bold text-[10px] transition ${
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
                              className={`text-[11px] font-extrabold ${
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
                              className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                              title="Ubah Data Sekolah NPSN"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            {isCuratorActive && onOpenCuratorPortal && (
                              <button
                                type="button"
                                onClick={() => onOpenCuratorPortal(sc.npsn)}
                                className="px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold text-[10px]"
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
                    className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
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
                      <label className="block font-bold text-slate-700 mb-1">Pengawas Pembina</label>
                      <select
                        value={admSchoolSupId}
                        onChange={(e) => setAdmSchoolSupId(e.target.value)}
                        className="w-full border border-slate-300 rounded-xl px-3 py-2 bg-white"
                      >
                        <option value="">-- Pilih Pengawas --</option>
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
                      checked={admSchoolCuratorActive}
                      onChange={(e) => setAdmSchoolCuratorActive(e.target.checked)}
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
                    Periode Siklus Pemetaan (Kendali Waktu Pengawas)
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
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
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
                            {cy.notes && <p className="text-[11px] text-slate-500 mt-1">{cy.notes}</p>}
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
                              className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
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
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
                              title="Hapus Siklus Kosong"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {isDetailOpen && (
                          <ScopedReportPanel
                            staffId={staff.id}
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
                      ? `Rentang Tanggal Pengawas (${activeCycle.cycle_name}): ${activeCycle.start_date} s.d. ${activeCycle.end_date}`
                      : 'Menunggu Pengawas membuka periode siklus aktif'}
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
                                    className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 border border-blue-100 font-bold text-[10px]"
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
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-[11px] transition ${
                                isDetailOpen
                                  ? 'bg-[#1868DB] text-white'
                                  : 'bg-blue-50 text-[#1868DB] hover:bg-blue-100'
                              }`}
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>{isDetailOpen ? 'Tutup Detail' : 'Detail Jadwal'}</span>
                            </button>
                            <span
                              className={`px-2.5 py-1 rounded-full font-bold text-[10px] ${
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
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
                              title="Hapus Jadwal Sekolah"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {isDetailOpen && (
                          <ScopedReportPanel
                            staffId={staff.id}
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
                      <span className="text-[11px] font-bold text-slate-600">{tk.token_label}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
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
                        className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
                        title="Salin Token"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="text-[11px] text-slate-600 space-y-0.5">
                      <p>Mata Uji: <strong>{tk.mapel_scope}</strong></p>
                      <p>Terpakai: <strong>{tk.usage_count || 0} sesi murid</strong></p>
                      <p className="text-[10px] text-slate-500">
                        Batas Aktif: {new Date(tk.valid_until).toLocaleString('id-ID')}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleToken(tk.id, !tk.is_open)}
                      className={`w-full py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                        tk.is_open
                          ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                      }`}
                    >
                      {tk.is_open ? (
                        <>
                          <Lock className="w-3.5 h-3.5" /> Tutup Token
                        </>
                      ) : (
                        <>
                          <Unlock className="w-3.5 h-3.5" /> Buka Kembali Token
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 4: BANK SOAL TERSTANDAR */}
      {activeTab === 'bank_soal' && role !== 'super_admin' && (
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
              <p className="text-[11px] text-slate-600 bg-rose-50/70 p-2.5 rounded-xl">
                Pendampingan intensif prasyarat dasar & konsep konkret (Intervensi & Level 0).
              </p>
              <div className="divide-y divide-slate-100">
                {kelompokFokus.map((st) => (
                  <div key={st.id} className="py-2 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{st.nama_siswa}</span>
                    <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold text-[10px]">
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
              <p className="text-[11px] text-slate-600 bg-amber-50/70 p-2.5 rounded-xl">
                Latihan terbimbing menghubungkan informasi & data sederhana (Level 1–2).
              </p>
              <div className="divide-y divide-slate-100">
                {kelompokTerbimbing.map((st) => (
                  <div key={st.id} className="py-2 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{st.nama_siswa}</span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 font-bold text-[10px]">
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
              <p className="text-[11px] text-slate-600 bg-emerald-50/70 p-2.5 rounded-xl">
                Pengayaan penalaran kompleks & soal HOTS multi-variabel (Cakap & Mahir).
              </p>
              <div className="divide-y divide-slate-100">
                {kelompokMandiri.map((st) => (
                  <div key={st.id} className="py-2 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">{st.nama_siswa}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px]">
                      {LEVEL_BADGE[st[levelKey]]?.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB BARU: MENU REPORT BERJENJANG (ADMIN DINAS, PENGAWAS, & KEPALA SEKOLAH) */}
      {activeTab === 'laporan' &&
        (role === 'super_admin' || role === 'supervisor' || role === 'headmaster') && (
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
                role="headmaster"
                scheduleId={reportSelectedScheduleId || null}
                schoolJenjang={school?.jenjang}
                title="Laporan Per Kelas pada Jadwal Uji Terpilih"
              />
            </div>
          )}

          {role === 'supervisor' && (
            <>
              <div>
                <h3 className="font-bold text-sm text-slate-900">
                  Kirim Laporan Pengawasan ke Admin Dinas
                </h3>
                <p className="text-xs text-slate-500">
                  Laporkan hasil pendampingan sekolah binaan, kendala asesmen, serta rencana tindak lanjut agar terbaca oleh Admin Dinas Pendidikan.
                </p>
              </div>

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
                    <span>{submitting ? 'Mengirim...' : 'Kirim Laporan ke Dinas'}</span>
                  </button>
                </div>
              </form>
            </>
          )}

          {role === 'super_admin' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h3 className="font-bold text-sm text-slate-900">
                    Menu Report Berjenjang &amp; Laporan dari Pengawas ({filteredReports.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Filter laporan berdasarkan siklus, pengawas sekolah, atau sekolah binaan serta berikan arahan resmi Dinas Pendidikan.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <select
                    value={adminReportCycleId}
                    onChange={(e) => setAdminReportCycleId(e.target.value)}
                    className="border border-slate-300 rounded-xl px-3 py-2 bg-white font-semibold text-slate-700"
                  >
                    <option value="">Siklus Aktif Pengawas</option>
                    {cyclesList
                      .filter(
                        (c) =>
                          reportFilterSupervisor === 'ALL' ||
                          c.supervisor_id === reportFilterSupervisor
                      )
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.cycle_name} ({c.supervisor_nama || 'Pengawas'})
                        </option>
                      ))}
                  </select>

                  <select
                    value={reportFilterSupervisor}
                    onChange={(e) => {
                      setReportFilterSupervisor(e.target.value);
                      setAdminReportSchoolId('ALL');
                    }}
                    className="border border-slate-300 rounded-xl px-3 py-2 bg-white font-semibold text-slate-700"
                  >
                    <option value="ALL">Semua Pengawas ({reportsList.length} Laporan)</option>
                    {supervisorsList.map((sp) => (
                      <option key={sp.id} value={sp.id}>
                        {sp.nama_lengkap} ({sp.report_count || 0})
                      </option>
                    ))}
                  </select>

                  <select
                    value={adminReportSchoolId}
                    onChange={(e) => setAdminReportSchoolId(e.target.value)}
                    className="border border-slate-300 rounded-xl px-3 py-2 bg-white font-semibold text-slate-700"
                  >
                    <option value="ALL">Semua Sekolah Binaan</option>
                    {schoolsList
                      .filter(
                        (sc) =>
                          reportFilterSupervisor === 'ALL' ||
                          sc.supervisor_id === reportFilterSupervisor
                      )
                      .map((sc) => (
                        <option key={sc.id} value={sc.id}>
                          {sc.nama_sekolah} ({sc.npsn})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
                <button type="button" onClick={() => setAdminReportTab('summary')}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition ${adminReportTab === 'summary' ? 'bg-[#1868DB] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                  Ringkasan
                </button>
                <button type="button" onClick={() => { setAdminReportTab('reports'); setReportPage(1); }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold transition ${adminReportTab === 'reports' ? 'bg-[#1868DB] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                  Laporan Pengawas ({filteredReports.length})
                </button>
              </div>
              {adminReportTab === 'summary' && (
              <ScopedReportPanel
                staffId={staff.id}
                role="super_admin"
                cycleId={adminReportCycleId || null}
                supervisorId={reportFilterSupervisor}
                schoolId={adminReportSchoolId}
                title="Rekap Laporan Lintas Pengawas & Sekolah Binaan"
              /
              )}
>
            </div>
          )}

          {role !== 'headmaster' && (role !== 'super_admin' || adminReportTab === 'reports') && (
          <div className="space-y-3">
            {filteredReports.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">
                {role === 'supervisor'
                  ? 'Anda belum mengirim laporan ke Admin Dinas.'
                  : 'Belum ada laporan yang masuk dari Pengawas.'}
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
                        <p className="text-[11px] text-slate-600">
                          {rp.supervisor_nama ? `Pengawas: ${rp.supervisor_nama} • ` : ''}
                          Sekolah: <strong>{rp.nama_sekolah}</strong>
                          {rp.report_period ? ` • ${rp.report_period}` : ''} •{' '}
                          {new Date(rp.created_at).toLocaleDateString('id-ID')}
                        </p>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] uppercase ${statusBadge}`}>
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
                        <span className="font-bold block text-[11px] text-blue-800">
                          Tanggapan Admin Dinas:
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
                          placeholder="Tulis arahan / tanggapan resmi Dinas untuk pengawas..."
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
                        <p className="text-[11px] text-slate-500">
                          NISN: {ci.nisn} • Wali: {ci.nama_orang_tua || '-'} • {ci.checkin_date}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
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
                          <span className="font-bold block text-[11px] text-blue-700">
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
                  (editingSupervisorId ? 'Ubah Data Pengawas' : 'Tambah Pengawas Sekolah')}
                {modalType === 'school' &&
                  (editingSchoolId
                    ? 'Ubah Data Sekolah & Kepala Sekolah'
                    : 'Daftarkan Sekolah & Kepala Sekolah')}
                {modalType === 'teacher' &&
                  (editingTeacherId ? 'Ubah Data Guru' : 'Tambah Guru (NUPTK)')}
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
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalType === 'supervisor' && (
              <form onSubmit={handleSaveSupervisor} className="p-5 space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">NIP Pengawas *</label>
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
                    {submitting ? 'Menyimpan...' : 'Simpan Pengawas'}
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
                    className="w-full border border-slate-300 rounded-xl p-2.5 font-mono text-[11px]"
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
                  <label className="block font-bold text-slate-700 mb-1">Catatan Arahan Pengawas</label>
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
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-[11px]">
                  <p className="font-bold">Batas Rentang Tanggal dari Pengawas:</p>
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
                    Tanggal Uji (Hanya dalam rentang Pengawas) *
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
                  <p className="text-[11px] text-slate-500 mt-1">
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
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 text-[11px]">
                  <p className="font-bold">Aturan Rilis &amp; Penghapusan Token Otomatis:</p>
                  <p>
                    Token hanya dapat diterbitkan sesuai tanggal, jam, dan mata uji yang ditetapkan Kepala Sekolah hari ini ({todayJakarta} WIB) dan akan otomatis terhapus ketika melewati jadwal tersebut.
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
                <div className="grid grid-cols-2 gap-3">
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
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Masa Aktif (Menit) *</label>
                    <input
                      type="number"
                      min={30}
                      max={240}
                      required
                      value={tokenDuration}
                      onChange={(e) => setTokenDuration(Number(e.target.value))}
                      className="w-full border border-slate-300 rounded-xl px-3 py-2"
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
  );
};
