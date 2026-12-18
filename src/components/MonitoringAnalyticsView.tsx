import React, { useState, useEffect, useRef } from 'react';
import {
  BarChart3,
  Filter,
  FileText,
  X,
  CheckCircle2,
  XCircle,
  Printer,
  School,
  Users,
  Sparkles,
  BookOpen,
  Calculator,
  Languages,
  Eye
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { toUserFacingError, withTimeout } from '../lib/userFacingErrors';
import { buildCognitiveAnalysis, COGNITIVE_LEVELS } from '../lib/cognitiveAnalysis';
import { findCuratedPreviewQuestion } from '../lib/questionPackage';
import { isEnglishHiddenForJenjang } from '../lib/studentRank';
import { StudentQuestionPreview, type PreviewQuestionData } from './StudentQuestionPreview';

interface MonitoringAnalyticsViewProps {
  staffSession: any;
  schedules?: any[];
}

const LEVELS_META = [
  { key: 'intervensi', label: 'Intervensi', barCls: 'bg-rose-500', badgeCls: 'bg-rose-100 text-rose-700' },
  { key: 'level_0', label: 'Level 0', barCls: 'bg-orange-500', badgeCls: 'bg-orange-100 text-orange-700' },
  { key: 'level_1_2', label: 'Level 1–2', barCls: 'bg-amber-500', badgeCls: 'bg-amber-100 text-amber-800' },
  { key: 'cakap', label: 'Cakap', barCls: 'bg-emerald-500', badgeCls: 'bg-emerald-100 text-emerald-700' },
  { key: 'mahir', label: 'Mahir', barCls: 'bg-blue-600', badgeCls: 'bg-blue-100 text-blue-700' },
];

export const MonitoringAnalyticsView: React.FC<MonitoringAnalyticsViewProps> = ({ staffSession, schedules = [] }) => {
  const { staff, school, session_token: sessionToken } = staffSession;
  const role: string = staff?.role || 'teacher';

  const [schools, setSchools] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [scopeInfo, setScopeInfo] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const overviewRequestRef = useRef<Promise<void> | null>(null);

  // Filter Pengawas (Admin), Sekolah & Jenjang (Admin/Pengawas; KS & Guru terkunci ke sekolahnya)
  const [selectedSupervisorId, setSelectedSupervisorId] = useState<string>('ALL');
  const [selectedSchoolId, setSelectedSchoolId] = useState<string>('ALL');
  const [selectedJenjang, setSelectedJenjang] = useState<string>('ALL');
  const [selectedKelas, setSelectedKelas] = useState<string>('ALL');
  const [chartMapel, setChartMapel] = useState<'bindo' | 'mtk' | 'bing'>('bindo');
  const [selectedActiveScheduleId, setSelectedActiveScheduleId] = useState('ALL');
  const [scheduleSearch, setScheduleSearch] = useState('');

  // State Modal Laporan Diagnostik Mendetail per Murid
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [loadingReport, setLoadingReport] = useState(false);
  const [reportData, setReportData] = useState<any | null>(null);
  const [reportMapelTab, setReportMapelTab] = useState<'Bahasa Indonesia' | 'Matematika' | 'Bahasa Inggris'>('Bahasa Indonesia');
  const [reviewItemIndex, setReviewItemIndex] = useState<number | null>(null);
  const [previewQuestionsMap, setPreviewQuestionsMap] = useState<Record<string, PreviewQuestionData>>({});
  const [loadingPreview, setLoadingPreview] = useState(false);

  const fetchMonitoringData = async (force = false) => {
    if (!staff?.id || !sessionToken) return;
    if (overviewRequestRef.current && !force) return overviewRequestRef.current;
    setLoading(true);
    setLoadError(null);
    const request = (async () => {
      try {
        const { data, error } = await withTimeout(supabase.rpc('staff_get_monitoring_overview', {
          p_session_token: sessionToken,
        }), 15000);
        if (error) throw error;
        if (!data?.success) throw new Error(data?.message || 'Data pemantauan belum dapat dimuat.');
        setSchools(data.schools || []);
        setStudents(data.students || []);
        setScopeInfo(data.scope_info || null);
        if (role !== 'supervisor' && role !== 'super_admin' && data.schools?.length > 0) {
          setSelectedSchoolId(data.schools[0].id);
        }
      } catch (err) {
        console.error('Gagal memuat data monitoring:', err);
        setLoadError(toUserFacingError(err, 'Data pemantauan belum dapat dimuat. Periksa koneksi atau hak akses, lalu coba lagi.'));
      } finally {
        setLoading(false);
        overviewRequestRef.current = null;
      }
    })();
    overviewRequestRef.current = request;
    return request;
  };

  useEffect(() => {
    fetchMonitoringData();
  }, [staff?.id, sessionToken, role]);

  const openStudentReport = async (studentId: string) => {
    setReportModalOpen(true);
    setLoadingReport(true);
    setReportData(null);
    setReviewItemIndex(null);
    try {
      const { data, error } = await supabase.rpc('staff_get_student_diagnostic_report', {
        p_session_token: sessionToken,
        p_student_id: studentId,
      });
      if (error) throw error;
      if (data?.success) {
        setReportData(data);
        const reportJenjang =
          school?.jenjang ||
          schools.find((item) => item.id === data.student?.school_id)?.jenjang;
        const hideEnglish =
          (role === 'teacher' || role === 'headmaster') &&
          isEnglishHiddenForJenjang(reportJenjang);
        const availableSessions = (Array.isArray(data.sessions) ? data.sessions : [])
          .filter((session: any) =>
            ['Bahasa Indonesia', 'Matematika', 'Bahasa Inggris'].includes(session?.mapel) &&
            Array.isArray(session?.answers_detail) &&
            session.answers_detail.length > 0 &&
            !(hideEnglish && session.mapel === 'Bahasa Inggris')
          )
          .sort((a: any, b: any) =>
            new Date(b?.created_at || 0).getTime() - new Date(a?.created_at || 0).getTime()
          );
        setReportMapelTab(availableSessions[0]?.mapel || 'Bahasa Indonesia');
      }
    } catch (err) {
      console.error('Gagal memuat laporan murid:', err);
    } finally {
      setLoadingReport(false);
    }
  };

  const handleOpenItemReview = async (targetIndex: number, items: any[]) => {
    setReviewItemIndex(targetIndex);
    if (!staff?.id || !sessionToken || !Array.isArray(items) || items.length === 0) return;

    const rawIds = Array.from(
      new Set(
        items
          .map((it) => String(it?.question_id || '').trim())
          .filter(Boolean)
      )
    );
    const missingCurated: Record<string, PreviewQuestionData> = {};
    const uuidToFetch: string[] = [];
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

    for (const qid of rawIds) {
      if (previewQuestionsMap[qid]) continue;
      const curated = findCuratedPreviewQuestion(qid);
      if (curated) {
        missingCurated[qid] = curated;
        continue;
      }
      const m = uuidRegex.exec(qid);
      if (m) {
        uuidToFetch.push(m[0]);
      }
    }

    if (Object.keys(missingCurated).length > 0) {
      setPreviewQuestionsMap((prev) => ({ ...prev, ...missingCurated }));
    }

    const uniqueUuids = Array.from(new Set(uuidToFetch));
    if (uniqueUuids.length === 0) return;

    setLoadingPreview(true);
    try {
      const { data, error } = await supabase.rpc('staff_get_question_preview', {
        p_session_token: sessionToken,
        p_question_ids: uniqueUuids,
      });
      if (!error && data?.success && Array.isArray(data.questions)) {
        const mapped: Record<string, PreviewQuestionData> = {};
        for (const q of data.questions) {
          if (q?.id) {
            mapped[String(q.id)] = q;
            for (const origId of rawIds) {
              if (origId.startsWith(String(q.id))) {
                mapped[origId] = q;
              }
            }
          }
        }
        if (Object.keys(mapped).length > 0) {
          setPreviewQuestionsMap((prev) => ({ ...prev, ...mapped }));
        }
      }
    } catch (err) {
      console.error('Gagal memuat pratinjau butir soal:', err);
    } finally {
      setLoadingPreview(false);
    }
  };

  const availableSupervisors = Array.from(
    new Map(
      schools
        .filter((sc) => sc.supervisor_id)
        .map((sc) => [sc.supervisor_id, sc.supervisor_nama || 'Pengawas'])
    ).entries()
  );

  const filteredSchools = schools.filter((sc) => {
    if (selectedJenjang !== 'ALL' && (sc.jenjang || 'SD') !== selectedJenjang) return false;
    if (role === 'super_admin' && selectedSupervisorId !== 'ALL' && sc.supervisor_id !== selectedSupervisorId) {
      return false;
    }
    return true;
  });

  // Terapkan filter pengawas, jenjang, sekolah, dan kelas
  const activeSchedules = schedules.filter((schedule) => schedule.is_active !== false);
  const matchingSchedules = activeSchedules.filter((schedule) => {
    const q = scheduleSearch.trim().toLowerCase();
    return !q || [schedule.session_label, schedule.exam_date, schedule.nama_sekolah, schedule.npsn]
      .some((value) => String(value || '').toLowerCase().includes(q));
  });
  const selectedActiveSchedule = activeSchedules.find((schedule) => schedule.id === selectedActiveScheduleId) || null;

  const filteredStudents = students.filter((st) => {
    const stJenjang =
      st.jenjang || schools.find((sc) => sc.id === st.school_id)?.jenjang || 'SD';
    if (selectedActiveScheduleId !== 'ALL' && selectedActiveSchedule?.school_id && st.school_id !== selectedActiveSchedule.school_id) return false;
    if (selectedJenjang !== 'ALL' && stJenjang !== selectedJenjang) {
      return false;
    }
    if (role === 'super_admin' && selectedSupervisorId !== 'ALL' && st.supervisor_id !== selectedSupervisorId) {
      return false;
    }
    if ((role === 'supervisor' || role === 'super_admin') && selectedSchoolId !== 'ALL' && st.school_id !== selectedSchoolId) {
      return false;
    }
    if (selectedKelas !== 'ALL' && st.kelas !== selectedKelas) {
      return false;
    }
    return true;
  });

  const availableClasses = Array.from(new Set(filteredStudents.map((s) => s.kelas).filter(Boolean))).sort();
  const activeSchoolObj =
    schools.find((sc) => sc.id === selectedSchoolId) || schools[0] || school || null;
  const activeSchoolJenjang = school?.jenjang || activeSchoolObj?.jenjang || null;
  const hideEnglishInMonitoring =
    (role === 'teacher' || role === 'headmaster') &&
    isEnglishHiddenForJenjang(activeSchoolJenjang);

  const effectiveChartMapel: 'bindo' | 'mtk' | 'bing' =
    hideEnglishInMonitoring && chartMapel === 'bing' ? 'bindo' : chartMapel;
  const effectiveReportMapelTab: 'Bahasa Indonesia' | 'Matematika' | 'Bahasa Inggris' =
    hideEnglishInMonitoring && reportMapelTab === 'Bahasa Inggris'
      ? 'Bahasa Indonesia'
      : reportMapelTab;

  const levelField =
    effectiveChartMapel === 'bindo'
      ? 'active_level_bindo'
      : effectiveChartMapel === 'bing'
      ? 'active_level_bing'
      : 'active_level_mtk';
  const totalFiltered = filteredStudents.length;

  const levelCounts = LEVELS_META.map((lv) => {
    const count = filteredStudents.filter((s) => (s[levelField] || 'level_0') === lv.key).length;
    const pct = totalFiltered > 0 ? Math.round((count / totalFiltered) * 100) : 0;
    return { ...lv, count, pct };
  });

  // Ringkasan 3 Kelompok Belajar dari data terfilter
  const fokusCount = filteredStudents.filter((s) =>
    ['intervensi', 'level_0'].includes(s[levelField] || 'level_0')
  ).length;
  const terbimbingCount = filteredStudents.filter((s) => s[levelField] === 'level_1_2').length;
  const mandiriCount = filteredStudents.filter((s) =>
    ['cakap', 'mahir'].includes(s[levelField])
  ).length;

  // Data sesi terbaru & analisis kognitif mendetail untuk modal laporan murid
  const availableReportSubjects = Array.from(new Set(
    (Array.isArray(reportData?.sessions) ? reportData.sessions : [])
      .filter((session: any) =>
        Array.isArray(session?.answers_detail) &&
        session.answers_detail.length > 0 &&
        !(hideEnglishInMonitoring && session.mapel === 'Bahasa Inggris')
      )
      .map((session: any) => String(session.mapel || '').trim())
      .filter(Boolean)
  ));
  const matchingSubjectSessions = (Array.isArray(reportData?.sessions) ? reportData.sessions : [])
    .filter((session: any) =>
      session?.mapel === effectiveReportMapelTab &&
      Array.isArray(session?.answers_detail) &&
      session.answers_detail.length > 0
    )
    .sort((a: any, b: any) =>
      new Date(b?.created_at || 0).getTime() - new Date(a?.created_at || 0).getTime()
    );
  const selectedSession =
    matchingSubjectSessions[0] ||
    reportData?.sessions?.find((session: any) => session?.mapel === effectiveReportMapelTab) ||
    null;
  const activeStudentLevel =
    effectiveReportMapelTab === 'Bahasa Indonesia'
      ? reportData?.student?.active_level_bindo || 'level_0'
      : effectiveReportMapelTab === 'Bahasa Inggris'
      ? reportData?.student?.active_level_bing || 'level_0'
      : reportData?.student?.active_level_mtk || 'level_0';

  const auditItems: any[] = Array.isArray(selectedSession?.answers_detail)
    ? selectedSession.answers_detail
    : [];
  const cognitiveReport = buildCognitiveAnalysis({
    mapel: effectiveReportMapelTab,
    auditList: auditItems,
    finalLevel:
      auditItems.length > 0
        ? selectedSession?.determined_level || activeStudentLevel
        : activeStudentLevel,
    scorePct: auditItems.length > 0 ? selectedSession?.score_percentage : undefined,
    serverAnalysis: auditItems.length > 0 ? selectedSession?.cognitive_analysis : undefined,
  });
  const masteryBreakdown = cognitiveReport.levelBreakdown;

  // One consolidated competency sheet per student: latest submitted session per subject.
  const onePageSubjectReports = (() => {
    const sessions = Array.isArray(reportData?.sessions) ? reportData.sessions : [];
    const latestBySubject = new Map<string, any>();
    for (const session of sessions) {
      const subject = String(session?.mapel || '').trim();
      if (!subject || !Array.isArray(session?.answers_detail) || session.answers_detail.length === 0) continue;
      const previous = latestBySubject.get(subject);
      const currentTime = new Date(session?.created_at || 0).getTime();
      const previousTime = new Date(previous?.created_at || 0).getTime();
      if (!previous || currentTime >= previousTime) latestBySubject.set(subject, session);
    }
    return Array.from(latestBySubject.entries()).map(([mapel, session]) => ({
      mapel,
      session,
      analysis: buildCognitiveAnalysis({
        mapel,
        auditList: session.answers_detail,
        finalLevel: session.determined_level,
        scorePct: session.score_percentage,
        serverAnalysis: session.cognitive_analysis,
      }),
    }));
  })();

  const exportCompetencyExcel = () => {
    if (!reportData?.student) return;
    const esc = (value: unknown) => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const rows = onePageSubjectReports.map(({ mapel, session, analysis }) => {
      const priorities = analysis.priorityAreas.slice(0, 2);
      const action = mapel === 'Matematika'
        ? 'Tuliskan informasi diketahui dan ditanyakan, pilih strategi hitung, lalu periksa hasil.'
        : mapel === 'Bahasa Inggris'
          ? 'Temukan kata kunci, makna kata dari konteks, gagasan utama, dan informasi rinci.'
          : 'Tandai informasi penting, bedakan informasi tersurat dan simpulan, lalu ceritakan kembali.';
      return `<tr><td>${esc(mapel)}</td><td>${session.answers_detail.length}</td><td>${analysis.correctCount}</td><td>${analysis.scorePct}%</td><td>${esc(analysis.levelLabel)}</td><td>${esc(analysis.strengths.slice(0,2).join('; ') || 'Bukti belum cukup')}</td><td>${esc(priorities.join('; ') || 'Belum ada prioritas terukur')}</td><td>${esc(action)} ${esc(priorities.join('; '))}</td></tr>`;
    }).join('');
    const analysisSections = onePageSubjectReports.map(({ mapel, session, analysis }) => {
      const masteryRows = analysis.levelBreakdown.map((level: any) =>
        `<tr><td>${esc(level.label)}</td><td>${esc(level.cognitiveDomain)}</td><td>${level.correct}/${level.total} (${level.pct}%)</td><td>${level.passed ? 'Terpenuhi' : 'Penguatan'}</td></tr>`
      ).join('');
      const elementRows = analysis.elementBreakdown.map((item: any) =>
        `<tr><td>${esc(item.elemen)}</td><td>${item.correct}/${item.total} (${item.pct}%)</td></tr>`
      ).join('');
      const typeRows = analysis.questionTypeBreakdown.map((item: any) =>
        `<tr><td>${esc(item.label)}</td><td>${item.correct}/${item.total} (${item.pct}%)</td></tr>`
      ).join('');
      const auditRows = session.answers_detail.map((item: any, index: number) =>
        `<tr><td>${esc(mapel)}</td><td>${esc(item.no || index + 1)}</td><td>${esc(item.level_code || '-')}</td><td>${esc(item.competency || item.competency_indicator || '-')}</td><td>${item.is_correct ? 'Tepat' : 'Perlu Penguatan'}</td></tr>`
      ).join('');
      return `<h3>1. Analisis Kognitif &amp; Mastery Gate — ${esc(mapel)}</h3>
        <p><b>Ringkasan:</b> ${analysis.correctCount}/${analysis.totalCount} butir • ${analysis.scorePct}% • ${esc(analysis.levelLabel)} • ${esc(analysis.learningGroup)}</p>
        <table><thead><tr><th>Level PANDU TKA</th><th>Domain Kognitif</th><th>Capaian</th><th>Mastery Gate</th></tr></thead><tbody>${masteryRows}</tbody></table>
        <p><b>Kekuatan teramati:</b> ${esc(analysis.strengths.join('; ') || 'Bukti kekuatan spesifik masih terbatas.')}</p>
        <p><b>Prioritas penguatan:</b> ${esc(analysis.priorityAreas.join('; ') || 'Belum ada indikator prioritas yang terukur.')}</p>
        <table><thead><tr><th>Elemen / Domain Materi</th><th>Capaian</th></tr></thead><tbody>${elementRows}</tbody></table>
        <table><thead><tr><th>Bentuk Soal TKA</th><th>Capaian</th></tr></thead><tbody>${typeRows}</tbody></table>
        <h3>2. Audit Jawaban Butir per Butir (${analysis.scorePct}% Ketepatan) — ${esc(mapel)}</h3>
        <table><thead><tr><th>Mata Uji</th><th>No</th><th>Level</th><th>Indikator Kompetensi</th><th>Status</th></tr></thead><tbody>${auditRows}</tbody></table>`;
    }).join('');
    const html = `<html><head><meta charset="utf-8"><style>
      @page { size: A4 portrait; margin: 12mm; }
      body { font-family: Arial, sans-serif; color: #172033; font-size: 10pt; }
      h2 { font-size: 16pt; margin: 0 0 12px; }
      table { border-collapse: collapse; width: 100%; table-layout: fixed; }
      th, td { border: 1px solid #94a3b8; padding: 7px; vertical-align: top; white-space: normal; overflow-wrap: anywhere; word-break: break-word; }
      th { background: #eaf1fb; font-weight: bold; text-align: left; }
      .identity th { width: 13%; } .identity td { width: 37%; }
      .competency th:nth-child(1) { width: 10%; } .competency th:nth-child(2), .competency th:nth-child(3), .competency th:nth-child(4), .competency th:nth-child(5) { width: 9%; }
      .competency th:nth-child(6) { width: 15%; } .competency th:nth-child(7) { width: 15%; } .competency th:nth-child(8) { width: 24%; }
      .competency tr, tr { page-break-inside: avoid; }
      h3 { margin: 18px 0 7px; font-size: 12pt; page-break-after: avoid; }
      p { margin: 7px 0; }
      .note { margin-top: 12px; font-size: 9pt; }
    </style></head><body>
      <h2>Ringkasan Kompetensi Individu PANDU TKA</h2>
      <table class="identity"><tr><th>Nama Murid</th><td>${esc(reportData.student.nama_siswa)}</td><th>NISN</th><td>${esc(reportData.student.nisn)}</td></tr><tr><th>Kelas</th><td>${esc(reportData.student.kelas)}</td><th>Sekolah</th><td>${esc(reportData.student.nama_sekolah || '-')}</td></tr></table><br/>
      <table class="competency"><thead><tr><th>Mata Uji</th><th>Jumlah Soal</th><th>Jawaban Tepat</th><th>Ketepatan</th><th>Level</th><th>Kekuatan Teramati</th><th>Prioritas Penguatan</th><th>Panduan Belajar Berikutnya</th></tr></thead><tbody>${rows}</tbody></table>
      ${analysisSections}
      <p class="note">Catatan: hasil menunjukkan kecenderungan berdasarkan bukti sesi yang tersedia, bukan label kemampuan permanen. Mastery Gate dibaca berdasarkan bukti butir pada sesi yang ditampilkan.</p>
    </body></html>`;
    const blob = new Blob(['\\ufeff', html], { type: 'application/vnd.ms-excel;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Kompetensi-${String(reportData.student.nama_siswa || 'Murid').replace(/[^a-z0-9_-]+/gi, '-')}.xls`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const roleReportAudience = role === 'supervisor'
    ? 'Pengawas • sekolah binaan sesuai kewenangan'
    : role === 'headmaster'
      ? 'Kepala Sekolah • seluruh murid di satuan pendidikan'
      : role === 'super_admin'
        ? 'Admin • pemantauan lintas sekolah sesuai kewenangan'
        : 'Guru • murid dalam kelas dan sekolah yang menjadi kewenangan';
  const activeLevelMeta =
    COGNITIVE_LEVELS.find((l) => l.key === cognitiveReport.finalLevel) || COGNITIVE_LEVELS[1];

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wide text-blue-700">PANDU TKA • Monitoring & Analisis Kompetensi</p>
            <h2 className="mt-1 text-lg font-extrabold text-slate-900">
              {role === 'teacher' ? 'Pemantauan Murid oleh Guru' : role === 'headmaster' ? 'Pemantauan Kompetensi Sekolah' : role === 'supervisor' ? 'Pemantauan Sekolah Binaan' : 'Pemantauan Lintas Sekolah'}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {role === 'teacher' ? 'Tinjau perkembangan murid, temukan kompetensi yang perlu diperkuat, dan buka laporan individu untuk menentukan tindak lanjut pembelajaran.' : role === 'headmaster' ? 'Pantau kebutuhan belajar seluruh kelas, identifikasi prioritas pendampingan guru, dan tinjau laporan individu murid.' : role === 'supervisor' ? 'Bandingkan kebutuhan pendampingan antar sekolah binaan dan buka laporan murid sesuai wilayah kewenangan.' : 'Pantau cakupan diagnosis dan kebutuhan penguatan kompetensi lintas sekolah sesuai kewenangan admin.'}
            </p>
          </div>
          <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-800">{totalFiltered} murid dalam filter</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div className="rounded-xl bg-rose-50 p-3"><p className="text-xs font-bold text-rose-800">Prioritas pendampingan</p><p className="mt-1 text-xl font-extrabold text-rose-900">{fokusCount}</p><p className="text-xs text-rose-800">Intervensi dan Level 0</p></div>
          <div className="rounded-xl bg-amber-50 p-3"><p className="text-xs font-bold text-amber-800">Perlu penguatan bertahap</p><p className="mt-1 text-xl font-extrabold text-amber-900">{terbimbingCount}</p><p className="text-xs text-amber-800">Level 1–2</p></div>
          <div className="rounded-xl bg-emerald-50 p-3"><p className="text-xs font-bold text-emerald-800">Capaian cakap/mahir</p><p className="mt-1 text-xl font-extrabold text-emerald-900">{mandiriCount}</p><p className="text-xs text-emerald-800">Tetap perlu dipantau</p></div>
        </div>
      </div>

      {/* BANNER CAKUPAN MONITORING AKTIF */}
      {scopeInfo && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <span className="inline-block px-2 py-0.5 rounded-full bg-blue-100 text-[#1D63DC] font-extrabold text-xs uppercase mb-1">
              {scopeInfo.scope_mode === 'active_schedule'
                ? 'Monitoring Jadwal Uji Aktif'
                : 'Monitoring Siklus Aktif'}
            </span>
            <p className="font-extrabold text-slate-900 text-sm">
              {String(scopeInfo.scope_label || 'Pemantauan Aktif').replace(/\s*\(Fallback[^)]*\)/gi, '')}
            </p>
            {role === 'super_admin' && scopeInfo.active_cycle_names && (
              <p className="text-xs text-slate-600 mt-0.5">
                Siklus aktif terpantau: <strong>{scopeInfo.active_cycle_names}</strong>
              </p>
            )}
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-white border border-blue-200 text-right">
            <span className="text-xs font-bold uppercase text-slate-500 block">
              Total Sesi Tes
            </span>
            <span className="text-base font-extrabold text-[#1D63DC]">
              {scopeInfo.scoped_sessions_total ??
                filteredStudents.reduce((acc, s) => acc + Number(s.scoped_sessions_count || 0), 0)}{' '}
              Sesi
            </span>
          </div>
        </div>
      )}

      {/* BAR FILTER CAKUPAN SEKOLAH & KELAS */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs">
          <Filter className="w-4 h-4 text-[#1D63DC]" />
          <span className="font-extrabold text-slate-900">Filter Cakupan Pemantauan:</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <label htmlFor="monitoring-active-test-search" className="font-bold text-slate-600">Tes aktif</label>
            <input
              id="monitoring-active-test-search"
              type="search"
              value={scheduleSearch}
              onChange={(e) => setScheduleSearch(e.target.value)}
              placeholder="Cari nama / tanggal tes..."
              className="w-44 border border-slate-300 rounded-xl px-3 py-2 bg-white text-slate-800"
            />
            <select
              value={selectedActiveScheduleId}
              onChange={(e) => {
                const nextId = e.target.value;
                setSelectedActiveScheduleId(nextId);
                const nextSchedule = activeSchedules.find((schedule) => schedule.id === nextId);
                if (role === 'supervisor' || role === 'super_admin') {
                  setSelectedSchoolId(nextSchedule?.school_id || 'ALL');
                  setSelectedKelas('ALL');
                }
              }}
              className="min-w-[220px] max-w-full border border-slate-300 rounded-xl px-3 py-2 font-bold bg-slate-50 text-slate-800"
            >
              <option value="ALL">Semua tes aktif ({activeSchedules.length})</option>
              {matchingSchedules.map((schedule) => (
                <option key={schedule.id} value={schedule.id}>
                  {schedule.session_label} • {schedule.exam_date}
                </option>
              ))}
            </select>
          </div>

          {role === 'super_admin' && (
            <select
              value={selectedSupervisorId}
              onChange={(e) => {
                setSelectedSupervisorId(e.target.value);
                setSelectedSchoolId('ALL');
                setSelectedKelas('ALL');
              }}
              className="border border-slate-300 rounded-xl px-3 py-2 font-bold bg-slate-50 text-slate-800"
            >
              <option value="ALL">Semua Pengawas ({availableSupervisors.length})</option>
              {availableSupervisors.map(([id, nama]) => (
                <option key={id} value={id}>
                  {nama}
                </option>
              ))}
            </select>
          )}

          <select
            value={selectedJenjang}
            onChange={(e) => {
              setSelectedJenjang(e.target.value);
              if (role === 'supervisor' || role === 'super_admin') setSelectedSchoolId('ALL');
              setSelectedKelas('ALL');
            }}
            className="border border-slate-300 rounded-xl px-3 py-2 font-bold bg-slate-50 text-slate-800"
          >
            <option value="ALL">Semua Jenjang</option>
            <option value="SD">SD / MI</option>
            <option value="SMP">SMP / MTs</option>
            <option value="SMA/SMK">SMA / SMK / MA</option>
          </select>

          {role === 'supervisor' || role === 'super_admin' ? (
            <div className="flex items-center gap-1.5">
              <School className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={selectedSchoolId}
                onChange={(e) => {
                  setSelectedSchoolId(e.target.value);
                  setSelectedKelas('ALL');
                }}
                className="border border-slate-300 rounded-xl px-3 py-2 font-bold bg-slate-50 text-slate-800"
              >
                <option value="ALL">Semua Sekolah Binaan ({filteredSchools.length} Sekolah)</option>
                {filteredSchools.map((sc) => (
                  <option key={sc.id} value={sc.id}>
                    [{sc.jenjang || 'SD'}] {sc.nama_sekolah} (NPSN: {sc.npsn})
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <span className="px-3 py-1.5 rounded-xl bg-blue-50 text-[#1D63DC] font-bold inline-flex items-center gap-1.5">
              <School className="w-3.5 h-3.5" />
              {school?.nama_sekolah || schools[0]?.nama_sekolah || 'Sekolah Aktif'}
            </span>
          )}

          <select
            value={selectedKelas}
            onChange={(e) => setSelectedKelas(e.target.value)}
            className="border border-slate-300 rounded-xl px-3 py-2 font-bold bg-slate-50 text-slate-800"
          >
            <option value="ALL">Semua Rombel / Kelas</option>
            {availableClasses.map((kls) => (
              <option key={kls} value={kls}>
                Kelas {kls}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* GRAFIK DISTRIBUSI 5 LEVEL & RINGKASAN KELOMPOK */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#1D63DC]" />
                <span>Chart Sebaran Tingkat Kesiapan Murid ({totalFiltered} Murid)</span>
              </h3>
              <p className="text-xs text-slate-500">
                Proporsi penguasaan kompetensi berjenjang hasil diagnosis terakhir
              </p>
            </div>

            <div className="flex flex-wrap bg-slate-100 p-1 rounded-xl text-xs font-bold gap-0.5">
              <button
                type="button"
                onClick={() => setChartMapel('bindo')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  effectiveChartMapel === 'bindo' ? 'bg-white text-[#1D63DC] shadow-2xs' : 'text-slate-600'
                }`}
              >
                Bahasa Indonesia
              </button>
              <button
                type="button"
                onClick={() => setChartMapel('mtk')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  effectiveChartMapel === 'mtk' ? 'bg-white text-[#1D63DC] shadow-2xs' : 'text-slate-600'
                }`}
              >
                Matematika
              </button>
              {!hideEnglishInMonitoring && (
                <button
                  type="button"
                  onClick={() => setChartMapel('bing')}
                  className={`px-3 py-1.5 rounded-lg transition ${
                    effectiveChartMapel === 'bing' ? 'bg-white text-[#1D63DC] shadow-2xs' : 'text-slate-600'
                  }`}
                >
                  Bahasa Inggris
                </button>
              )}
            </div>
          </div>

          <div className="space-y-3">
            {levelCounts.map((item) => (
              <div key={item.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800">{item.label}</span>
                  <span className="font-mono font-bold text-slate-600">
                    {item.count} murid ({item.pct}%)
                  </span>
                </div>
                <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${item.barCls}`}
                    style={{ width: `${item.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Kartu Ringkasan 3 Kelompok Belajar */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs flex flex-col justify-between space-y-3">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-[#1D63DC]" />
              <span>Rekap 3 Kelompok Belajar</span>
            </h3>
            <p className="text-xs text-slate-500">
              Dasar pembagian pendampingan kelas
            </p>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between">
              <div>
                <p className="font-extrabold text-rose-800">Kelompok Fokus</p>
                <p className="text-xs text-rose-700">Intervensi &amp; Level 0</p>
              </div>
              <span className="text-lg font-extrabold text-rose-800">{fokusCount}</span>
            </div>

            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between">
              <div>
                <p className="font-extrabold text-amber-900">Kelompok Terbimbing</p>
                <p className="text-xs text-amber-800">Level 1–2</p>
              </div>
              <span className="text-lg font-extrabold text-amber-900">{terbimbingCount}</span>
            </div>

            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
              <div>
                <p className="font-extrabold text-emerald-800">Kelompok Mandiri</p>
                <p className="text-xs text-emerald-700">Cakap &amp; Mahir</p>
              </div>
              <span className="text-lg font-extrabold text-emerald-800">{mandiriCount}</span>
            </div>
          </div>
        </div>
      </div>

      {/* TABEL DETAIL CAPAIAN PER MURID + TOMBOL LAPORAN DIAGNOSTIK */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900">
              Rincian Capaian &amp; Laporan Diagnostik Individu Murid ({filteredStudents.length})
            </h3>
            <p className="text-xs text-slate-500">
              Pilih "Lihat detail" pada murid untuk membaca capaian per mata uji, bukti kompetensi, prioritas penguatan, dan langkah belajar berikutnya.
            </p>
          </div>
        </div>

        {loading ? (
          <div role="status" aria-live="polite" className="py-8 space-y-3">
            <div className="h-3 w-2/3 mx-auto rounded bg-slate-100 animate-pulse" />
            <div className="h-3 w-1/2 mx-auto rounded bg-slate-100 animate-pulse" />
            <p className="text-xs text-slate-500 text-center">Memuat data pemantauan murid...</p>
          </div>
        ) : loadError ? (
          <div role="alert" aria-live="assertive" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-center space-y-3">
            <p className="text-sm text-rose-800">{loadError}</p>
            <button type="button" onClick={() => void fetchMonitoringData(true)} className="min-h-11 px-4 rounded-lg bg-[#1868DB] text-white text-sm font-bold">Coba lagi</button>
          </div>
        ) : filteredStudents.length === 0 ? (
          <p className="text-xs text-slate-500 py-8 text-center">
            Belum ada data pemantauan untuk filter sekolah/kelas ini.
          </p>
        ) : (
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <th className="p-3 font-bold">Nama Murid &amp; NISN</th>
                  {role === 'supervisor' && <th className="p-3 font-bold">Satuan Pendidikan</th>}
                  <th className="p-3 font-bold">B. Indonesia</th>
                  <th className="p-3 font-bold">Matematika</th>
                  {!hideEnglishInMonitoring && <th className="p-3 font-bold">B. Inggris</th>}
                  <th className="p-3 font-bold text-center">Sesi Tes Resmi</th>
                  <th className="p-3 font-bold text-center">Latihan Drill</th>
                  <th className="p-3 font-bold text-right">Laporan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.map((st) => {
                  const bInfo = LEVELS_META.find((l) => l.key === st.active_level_bindo) || LEVELS_META[1];
                  const mInfo = LEVELS_META.find((l) => l.key === st.active_level_mtk) || LEVELS_META[1];
                  const eInfo = LEVELS_META.find((l) => l.key === st.active_level_bing) || LEVELS_META[1];
                  return (
                    <tr key={st.id} className="hover:bg-slate-50">
                      <td className="p-3">
                        <p className="font-bold text-slate-900">{st.nama_siswa}</p>
                        <p className="text-xs font-mono text-slate-500">
                          NISN: {st.nisn} • Kelas {st.kelas}
                        </p>
                      </td>
                      {role === 'supervisor' && (
                        <td className="p-3 text-slate-700 font-medium">
                          <span>{st.nama_sekolah}</span>
                          {st.jenjang && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-slate-100 text-xs font-bold text-slate-600">
                              {st.jenjang}
                            </span>
                          )}
                        </td>
                      )}
                      <td className="p-3">
                        <span className={`px-2.5 py-0.5 rounded-full font-bold text-xs ${bInfo.badgeCls}`}>
                          {bInfo.label}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className={`px-2.5 py-0.5 rounded-full font-bold text-xs ${mInfo.badgeCls}`}>
                          {mInfo.label}
                        </span>
                      </td>
                      {!hideEnglishInMonitoring && (
                        <td className="p-3">
                          <span className={`px-2.5 py-0.5 rounded-full font-bold text-xs ${eInfo.badgeCls}`}>
                            {eInfo.label}
                          </span>
                        </td>
                      )}
                      <td className="p-3 text-center">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 font-bold text-xs">
                          <FileText className="w-3 h-3" /> {st.scoped_sessions_count || 0} sesi
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-800 font-bold text-xs">
                          <Sparkles className="w-3 h-3" /> {st.drill_count || 0}x
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => openStudentReport(st.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-[#1D63DC] text-[#1D63DC] hover:text-white font-bold text-xs transition"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Lihat detail</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* MODAL POP-UP LAPORAN DIAGNOSTIK MENDETAIL PER MURID                   */}
      {/* ===================================================================== */}
      {reportModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-2xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-5xl h-[92vh] max-h-[92vh] rounded-2xl border border-slate-200 shadow-2xl overflow-hidden my-4 flex flex-col">
            <div className="sticky top-0 z-20 shrink-0 px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 bg-white shadow-sm">
              <div>
                <span className="text-sm font-extrabold uppercase tracking-wider text-[#1D63DC]">
                  Laporan Diagnostik Individu PANDU TKA
                </span>
                <h3 className="font-extrabold text-sm text-slate-900">
                  {reportData?.student?.nama_siswa || 'Memuat Profil Murid...'}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={exportCompetencyExcel}
                  disabled={!onePageSubjectReports.length}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-sm font-bold text-emerald-800 disabled:opacity-40"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Excel</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-sm font-bold text-slate-700"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>PDF / Cetak</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReportModalOpen(false)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100"
                  aria-label="Tutup laporan"
                >
                  <X className="w-4 h-4" /><span>Tutup</span>
                </button>
              </div>
            </div>

            <style>{`
              .v11-one-page-summary { display: block; }
              @media print {
                @page { size: A4 portrait; margin: 12mm; }
                html, body, #root { height: auto !important; min-height: 0 !important; overflow: visible !important; }
                body { margin: 0 !important; background: #fff !important; }
                body * { visibility: hidden !important; }
                .v11-print-report, .v11-print-report * { visibility: visible !important; }
                /* Lepaskan modal, panel, dan scroll container dari batas layar saat dicetak. */
                /* Mulai cetak dari awal dokumen, bukan setelah tinggi dashboard.
                   Ini mencegah halaman kosong sebelum modal laporan. */
                .fixed.inset-0:has(.v11-print-report) {
                  position: absolute !important; top: 0 !important; left: 0 !important;
                  right: auto !important; bottom: auto !important;
                  display: block !important; inset: 0 auto auto 0 !important;
                  width: 100% !important; height: auto !important; min-height: 0 !important;
                  max-height: none !important; padding: 0 !important; margin: 0 !important;
                  overflow: visible !important; background: #fff !important;
                  backdrop-filter: none !important; transform: none !important;
                }
                .fixed.inset-0:has(.v11-print-report) > div {
                  display: block !important; position: static !important; transform: none !important;
                  width: 100% !important; max-width: none !important; min-height: 0 !important;
                  height: auto !important; max-height: none !important;
                  margin: 0 !important; padding: 0 !important; overflow: visible !important;
                  border: 0 !important; border-radius: 0 !important; box-shadow: none !important;
                }
                .v11-print-report {
                  display: block !important; position: static !important; inset: auto !important;
                  width: 100% !important; height: auto !important; min-height: 0 !important;
                  max-height: none !important; margin: 0 !important; padding: 0 !important;
                  overflow: visible !important; transform: none !important;
                  background: #fff !important; color: #172033 !important; font-size: 9pt !important;
                }
                .v11-print-report .flex-1.min-h-0.overflow-y-auto,
                .v11-print-report .overflow-y-auto { display: block !important; height: auto !important; max-height: none !important; overflow: visible !important; }
                .v11-one-page-summary {
                  display: block !important; position: static !important; inset: auto !important;
                  width: 100% !important; height: auto !important; max-height: none !important;
                  overflow: visible !important; margin: 0 0 7mm !important; padding: 0 !important;
                  page-break-after: auto !important; break-after: auto !important;
                }
                .v11-one-page-summary .subject-grid {
                  display: grid !important; grid-template-columns: 1fr !important;
                  align-items: start !important; gap: 4mm !important;
                }
                .v11-one-page-summary .subject-card {
                  min-width: 0 !important; height: auto !important;
                  break-inside: avoid !important; page-break-inside: avoid !important;
                }
                .v11-print-report h4 { font-size: 11pt !important; margin: 5mm 0 2mm !important; break-after: avoid-page !important; }
                .v11-print-report table { width: 100% !important; border-collapse: collapse !important; table-layout: fixed !important; }
                .v11-print-report thead { display: table-header-group !important; }
                .v11-print-report tr { break-inside: avoid !important; page-break-inside: avoid !important; }
                .v11-print-report th, .v11-print-report td { padding: 5px 6px !important; font-size: 8.5pt !important; line-height: 1.35 !important; white-space: normal !important; overflow-wrap: anywhere !important; vertical-align: top !important; }
                .v11-print-report table th:nth-child(1) { width: 8% !important; }
                .v11-print-report table th:nth-child(2) { width: 15% !important; }
                .v11-print-report table th:nth-child(3) { width: 52% !important; }
                .v11-print-report table th:nth-child(4) { width: 25% !important; }
                .v11-print-report section, .v11-print-report .subject-card { break-inside: avoid-page; }
                .v11-print-report button, .v11-print-hide { display: none !important; }
                .v11-print-report .overflow-x-auto { overflow: visible !important; }
                .v11-print-report .grid { grid-template-columns: 1fr !important; gap: 3mm !important; break-inside: auto !important; }
                .v11-print-report * { print-color-adjust: exact !important; -webkit-print-color-adjust: exact !important; }
              }
            `}</style>
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
            <div className="v11-print-report">
            {reportData?.student && (
              <section className="v11-one-page-summary shrink-0 p-2 space-y-3">
                <header className="border-b-2 border-slate-800 pb-2">
                  <p className="text-[9px] font-extrabold uppercase tracking-wide text-blue-700">PANDU TKA • Ringkasan Kompetensi Individu</p>
                  <h2 className="font-extrabold text-slate-900">{reportData.student.nama_siswa}</h2>
                  <p className="text-sm text-slate-700">NISN {reportData.student.nisn} • Kelas {reportData.student.kelas} • {reportData.student.nama_sekolah || school?.nama_sekolah || '-'}</p>
                  <p className="text-[9px] text-slate-500">{roleReportAudience} • Hanya memuat mata uji dengan sesi diagnosis terkirim dan bukti jawaban tersedia.</p>
                </header>
                {onePageSubjectReports.length === 0 ? (
                  <p className="rounded border border-amber-300 bg-amber-50 p-3 text-amber-900">Belum ada sesi diagnosis resmi yang terkirim dan dapat diringkas.</p>
                ) : (
                  <div className="subject-grid">
                    {onePageSubjectReports.map(({mapel, session, analysis}) => {
                      const subjectAction = mapel === 'Matematika'
                        ? 'Latih murid menuliskan informasi yang diketahui dan ditanyakan, memilih operasi atau strategi, lalu memeriksa kembali hasil hitung.'
                        : mapel === 'Bahasa Inggris'
                          ? 'Latih murid menemukan kata kunci, memahami makna kata dari konteks kalimat, lalu menentukan gagasan utama dan informasi rinci.'
                          : 'Latih murid menandai informasi penting dalam teks, membedakan informasi tersurat dan simpulan, lalu menceritakan kembali dengan kalimat sendiri.';
                      const priorities = analysis.priorityAreas.slice(0, 2);
                      return (
                        <article key={mapel} className="subject-card rounded-lg border border-slate-300 p-3 space-y-2">
                          <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-1">
                            <h3 className="font-extrabold text-slate-900">{mapel}</h3>
                            <span className="font-bold text-blue-800">{analysis.scorePct}% tepat</span>
                          </div>
                          <p><strong>Capaian:</strong> {analysis.correctCount}/{analysis.totalCount} butir • {analysis.levelLabel} • {analysis.learningGroup}</p>
                          <div>
                            <strong>Kekuatan teramati</strong>
                            {analysis.strengths.length ? <ul className="list-disc pl-4">{analysis.strengths.slice(0,2).map((x:string,i:number)=><li key={i}>{x}</li>)}</ul> : <p>Bukti kekuatan spesifik masih terbatas; perlu latihan tambahan.</p>}
                          </div>
                          <div>
                            <strong>Prioritas penguatan</strong>
                            {priorities.length ? <ul className="list-disc pl-4">{priorities.map((x:string,i:number)=><li key={i}>{x}</li>)}</ul> : <p>Belum ada indikator yang memenuhi ambang prioritas; pertahankan latihan dan pantau bukti berikutnya.</p>}
                          </div>
                          <div className="rounded bg-blue-50 p-2">
                            <strong>Langkah belajar berikutnya</strong>
                            <p>{subjectAction}</p>
                            {priorities.length > 0 && <p className="mt-1"><strong>Target latihan:</strong> {priorities.join('; ')}.</p>}
                          </div>
                          <p className="text-[8px] text-slate-500">Bukti: {session.answers_detail.length} jawaban pada sesi diagnosis resmi.</p>
                        </article>
                      );
                    })}
                  </div>
                )}
                <footer className="border-t border-slate-300 pt-2">
                  <p className="font-bold">Arahan tindak lanjut</p>
                  <p>{role === 'supervisor'
                    ? 'Gunakan prioritas pada lembar ini untuk mendampingi sekolah binaan, menyepakati tindak lanjut dengan kepala sekolah, dan meninjau perkembangan pada asesmen berikutnya.'
                    : role === 'headmaster'
                      ? 'Atur tindak lanjut bersama guru kelas/mapel, pastikan murid mendapat latihan terarah, dan pantau perkembangan tanpa membuat peringkat antarmurid.'
                      : role === 'super_admin'
                        ? 'Gunakan ringkasan sesuai sekolah dan siklus yang menjadi kewenangan untuk memantau kebutuhan dukungan; tindak lanjut pembelajaran tetap dilakukan oleh sekolah.'
                        : 'Pilih satu atau dua indikator prioritas, berikan contoh bertahap, dampingi latihan singkat, lalu catat perubahan pemahaman murid.'}</p>
                </footer>
                <p className="text-sm text-slate-500">Catatan: hasil menunjukkan kecenderungan berdasarkan bukti pada sesi yang tersedia, bukan label kemampuan permanen.</p>
              </section>
            )}
            {loadingReport ? (
              <div className="p-10 text-center text-sm text-slate-500">
                Menyusun bukti capaian dan audit jawaban murid...
              </div>
            ) : reportData?.student ? (
              <div className="p-5 space-y-5 text-sm">
                {/* Identitas Murid & Ringkasan */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <div>
                    <span className="text-sm text-slate-500 block">Identitas Peserta</span>
                    <strong className="text-slate-900 block">{reportData.student.nama_siswa}</strong>
                    <span className="font-mono text-sm text-slate-600">
                      NISN: {reportData.student.nisn} • Kelas {reportData.student.kelas}
                    </span>
                  </div>
                  <div>
                    <span className="text-sm text-slate-500 block">Satuan Pendidikan</span>
                    <strong className="text-slate-900 block">
                      {reportData.student.nama_sekolah || '-'}
                    </strong>
                    <span className="text-sm text-slate-600">
                      Wali: {reportData.student.nama_orang_tua || '-'}
                    </span>
                  </div>
                  <div>
                    <span className="text-sm text-slate-500 block">Aktivitas Drill Mandiri</span>
                    <strong className="text-cyan-800 block">
                      {reportData.drill_stats?.correct_attempts || 0} /{' '}
                      {reportData.drill_stats?.total_attempts || 0} Soal Tepat
                    </strong>
                    <span className="text-sm text-amber-700 font-bold">
                      ★ {reportData.drill_stats?.total_stars || 0} Bintang Terkumpul
                    </span>
                  </div>
                </div>

                {/* Pemilih Mata Uji Laporan */}
                <div className="v11-print-hide flex flex-wrap bg-slate-100 p-1 rounded-xl font-bold gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setReportMapelTab('Bahasa Indonesia');
                      setReviewItemIndex(null);
                    }}
                    className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition ${
                      effectiveReportMapelTab === 'Bahasa Indonesia'
                        ? 'bg-white text-[#1D63DC] shadow-2xs'
                        : 'text-slate-600'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Bahasa Indonesia</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReportMapelTab('Matematika');
                      setReviewItemIndex(null);
                    }}
                    className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition ${
                      effectiveReportMapelTab === 'Matematika'
                        ? 'bg-white text-[#1D63DC] shadow-2xs'
                        : 'text-slate-600'
                    }`}
                  >
                    <Calculator className="w-3.5 h-3.5" />
                    <span>Matematika</span>
                  </button>
                  {!hideEnglishInMonitoring && (
                    <button
                      type="button"
                      onClick={() => {
                        setReportMapelTab('Bahasa Inggris');
                        setReviewItemIndex(null);
                      }}
                      className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition ${
                        effectiveReportMapelTab === 'Bahasa Inggris'
                          ? 'bg-white text-[#1D63DC] shadow-2xs'
                          : 'text-slate-600'
                      }`}
                    >
                      <Languages className="w-3.5 h-3.5" />
                      <span>Bahasa Inggris</span>
                    </button>
                  )}
                </div>

                {/* Bukti Capaian Mastery Gate per Level & Profil Kognitif */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-extrabold text-slate-900">
                      1. Analisis Kognitif &amp; Mastery Gate (5 Level PANDU TKA)
                    </h4>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-sm">
                        {cognitiveReport.learningGroup}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-[#1D63DC] font-extrabold text-sm">
                        Level Aktif: {activeLevelMeta.label}
                      </span>
                    </div>
                  </div>

                  {auditItems.length === 0 ? (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 space-y-1">
                      <p>Belum ada sesi tes diagnosis resmi dengan bukti jawaban pada mata uji {effectiveReportMapelTab}.</p>
                      {availableReportSubjects.length > 0 && (
                        <p className="text-xs">
                          Sesi diagnosis yang sudah tersedia: <strong>{availableReportSubjects.join(', ')}</strong>.
                          Pilih tab mata uji tersebut untuk melihat hasilnya.
                        </p>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-slate-800 space-y-1.5">
                        <p className="font-extrabold text-[#1D63DC] text-sm">
                          Ringkasan Profil Kognitif Murid ({cognitiveReport.correctCount}/{cognitiveReport.totalCount} Butir • {cognitiveReport.scorePct}%)
                        </p>
                        <p className="leading-relaxed">{cognitiveReport.teacherDetail.summaryNarrative}</p>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {masteryBreakdown.map((mb) => (
                          <div
                            key={mb.key}
                            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-center space-y-1"
                          >
                            <span className="text-sm font-bold text-slate-700 block">{mb.label}</span>
                            <span className="text-sm text-slate-500 block leading-tight min-h-[26px]">
                              {mb.cognitiveDomain}
                            </span>
                            <strong className="text-sm text-slate-900 block">
                              {mb.correct}/{mb.total} ({mb.pct}%)
                            </strong>
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full text-sm font-bold ${
                                mb.passed
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {mb.passed ? 'Terpenuhi' : 'Penguatan'}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Rincian Domain Elemen & Bentuk Soal */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                          <span className="font-extrabold text-slate-800 block text-sm">
                            Capaian per Elemen / Domain Materi
                          </span>
                          <div className="space-y-1.5">
                            {cognitiveReport.elementBreakdown.map((el) => (
                              <div key={el.elemen} className="flex items-center justify-between text-sm">
                                <span className="text-slate-700 font-medium">{el.elemen}</span>
                                <span className="font-mono font-bold text-slate-900">
                                  {el.correct}/{el.total} ({el.pct}%)
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                          <span className="font-extrabold text-slate-800 block text-sm">
                            Capaian per Bentuk Soal TKA
                          </span>
                          <div className="space-y-1.5">
                            {cognitiveReport.questionTypeBreakdown.map((qt) => (
                              <div key={qt.type} className="flex items-center justify-between text-sm">
                                <span className="text-slate-700 font-medium">{qt.label}</span>
                                <span className="font-mono font-bold text-slate-900">
                                  {qt.correct}/{qt.total} ({qt.pct}%)
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Kekuatan & Indikator Prioritas Penguatan */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200 space-y-1.5">
                          <span className="font-extrabold text-emerald-900 block text-sm">
                            Kekuatan Kognitif Teramati
                          </span>
                          {cognitiveReport.strengths.length > 0 ? (
                            <ul className="list-disc pl-4 space-y-1 text-sm text-emerald-950">
                              {cognitiveReport.strengths.map((s, idx) => (
                                <li key={idx}>{s}</li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-sm text-emerald-900">
                              Mulai membangun penguasaan konsep dasar dari butir yang dikerjakan.
                            </p>
                          )}
                        </div>

                        <div className="p-3 rounded-xl bg-rose-50/80 border border-rose-200 space-y-1.5">
                          <span className="font-extrabold text-rose-900 block text-sm">
                            Indikator Prioritas Penguatan / Miskonsepsi
                          </span>
                          {cognitiveReport.teacherDetail.priorityIndicators.length > 0 ? (
                            <ul className="list-disc pl-4 space-y-1 text-sm text-rose-950">
                              {cognitiveReport.teacherDetail.priorityIndicators.map((w, idx) => (
                                <li key={idx}>{w}</li>
                              ))}
                            </ul>
                          ) : (
                            <p className="text-sm text-rose-900">
                              Tidak ditemukan indikator bermasalah pada sesi ini.
                            </p>
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {/* Audit Jawaban Butir per Butir */}
                {auditItems.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-extrabold text-slate-900">
                      2. Audit Jawaban Butir per Butir ({selectedSession?.score_percentage || 0}% Ketepatan)
                    </h4>
                    <div className="overflow-x-auto border border-slate-200 rounded-xl">
                      <table className="w-full text-left border-collapse text-sm">
                        <thead>
                          <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                            <th className="p-2.5 font-bold w-12">No</th>
                            <th className="p-2.5 font-bold">Level</th>
                            <th className="p-2.5 font-bold">Indikator Kompetensi</th>
                            <th className="p-2.5 font-bold text-center">Status</th>
                            <th className="v11-print-hide p-2.5 font-bold text-center w-24">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {auditItems.map((item: any, idx: number) => (
                            <tr key={idx} className="hover:bg-slate-50">
                              <td className="p-2.5 font-mono font-bold text-slate-700">#{item.no || idx + 1}</td>
                              <td className="p-2.5 uppercase font-bold text-slate-600">{item.level_code}</td>
                              <td className="p-2.5 text-slate-800">{item.competency || '-'}</td>
                              <td className="p-2.5 text-center">
                                {item.is_correct ? (
                                  <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                                    <CheckCircle2 className="w-3.5 h-3.5" /> Tepat
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-rose-700 font-bold">
                                    <XCircle className="w-3.5 h-3.5" /> Perlu Penguatan
                                  </span>
                                )}
                              </td>
                              <td className="v11-print-hide p-2.5 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleOpenItemReview(idx, auditItems)}
                                  className="v11-print-hide inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-[#1D63DC] hover:bg-blue-100 font-bold text-sm transition"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span>Tinjau</span>
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Rekomendasi Tindak Lanjut Guru & Orang Tua */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 space-y-1">
                    <span className="font-extrabold text-blue-900 block">
                      3A. Tindak Lanjut Pendidik di Kelas ({cognitiveReport.learningGroup}):
                    </span>
                    <p className="text-blue-950 leading-relaxed">
                      {cognitiveReport.teacherDetail.recommendation}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                    <span className="font-extrabold text-emerald-900 block">
                      3B. Panduan Pendampingan Orang Tua (10 Menit):
                    </span>
                    <p className="text-emerald-950 leading-relaxed">
                      {cognitiveReport.parentDetail.homeActionText}
                    </p>
                  </div>
                </div>
              </div>
            ) : null}
            </div>
            </div>
          <div className="shrink-0 flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-3">
            <p className="hidden text-sm text-slate-500 sm:block">Laporan individu • sesuai kewenangan akun</p>
            <button type="button" onClick={() => { setReportModalOpen(false); setReviewItemIndex(null); }} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-slate-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-700">
              <X className="h-4 w-4" /> Tutup laporan
            </button>
          </div>
        </div>
        </div>
      )}

      {/* MODAL PRATINJAU BUTIR ON-DEMAND ("TINJAU" DARI TABEL AUDIT MURID) */}
      {reviewItemIndex !== null && auditItems[reviewItemIndex] && (
        <div className="fixed inset-0 z-[60] bg-slate-900/65 backdrop-blur-2xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white w-full max-w-4xl rounded-2xl border border-slate-200 shadow-2xl overflow-hidden my-6 flex flex-col max-h-[90vh]">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50">
              <div>
                <h4 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                  <Eye className="w-4 h-4 text-[#1D63DC]" />
                  <span>
                    Tinjau Butir Soal #{auditItems[reviewItemIndex]?.no || reviewItemIndex + 1} •{' '}
                    {reportData?.student?.nama_siswa || 'Murid'} ({reportMapelTab})
                  </span>
                </h4>
                <p className="text-xs text-slate-500">
                  Menampilkan stimulus &amp; soal versi murid, jawaban pilihan murid, kunci jawaban, dan pembahasan
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewItemIndex(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70"
                aria-label="Tutup tinjauan butir"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto">
              {(() => {
                const curAudit = auditItems[reviewItemIndex];
                const qid = String(curAudit?.question_id || '').trim();
                const previewQuestion = qid ? previewQuestionsMap[qid] || null : null;
                return (
                  <StudentQuestionPreview
                    question={previewQuestion}
                    currentIndex={reviewItemIndex}
                    totalCount={auditItems.length}
                    onPrev={() =>
                      setReviewItemIndex((i) => (i !== null && i > 0 ? i - 1 : i))
                    }
                    onNext={() =>
                      setReviewItemIndex((i) =>
                        i !== null && i < auditItems.length - 1 ? i + 1 : i
                      )
                    }
                    studentAnswer={curAudit?.user_answer}
                    isStudentCorrect={Boolean(curAudit?.is_correct)}
                    auditFallbackCompetency={curAudit?.competency || curAudit?.competency_indicator}
                    auditFallbackLevel={curAudit?.level_code}
                    auditFallbackType={curAudit?.question_type}
                    loading={loadingPreview && !previewQuestion}
                  />
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
