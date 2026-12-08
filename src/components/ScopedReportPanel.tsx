import React, { useEffect, useState } from 'react';
import { BarChart3, RefreshCw, School, Users, Layers, PieChart, FileDown, FileSpreadsheet } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { toUserFacingError } from '../lib/userFacingErrors';
import { isEnglishHiddenForJenjang } from '../lib/studentRank';
import { downloadExcelWorkbook, printReportDocument, type ReportSheet } from '../lib/reportExport';

interface LevelDist {
  intervensi?: number;
  level_0?: number;
  level_1_2?: number;
  cakap?: number;
  mahir?: number;
}

interface ScopedReportPanelProps {
  staffId: string;
  sessionToken?: string | null;
  role: 'super_admin' | 'supervisor' | 'headmaster' | 'teacher' | string;
  cycleId?: string | null;
  supervisorId?: string | null;
  schoolId?: string | null;
  scheduleId?: string | null;
  schoolJenjang?: string | null;
  title?: string;
  subtitle?: string;
  compact?: boolean;
}

const LEVEL_SEGMENTS = [
  { key: 'intervensi' as const, label: 'Intervensi', short: 'Int', color: '#f43f5e', badgeCls: 'bg-rose-50 text-rose-700 border-rose-200', dotCls: 'bg-rose-500' },
  { key: 'level_0' as const, label: 'Level 0', short: 'L0', color: '#f97316', badgeCls: 'bg-orange-50 text-orange-700 border-orange-200', dotCls: 'bg-orange-500' },
  { key: 'level_1_2' as const, label: 'Level 1–2', short: 'L1-2', color: '#f59e0b', badgeCls: 'bg-amber-50 text-amber-800 border-amber-200', dotCls: 'bg-amber-500' },
  { key: 'cakap' as const, label: 'Cakap', short: 'Ckp', color: '#10b981', badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-200', dotCls: 'bg-emerald-500' },
  { key: 'mahir' as const, label: 'Mahir', short: 'Mhr', color: '#2563eb', badgeCls: 'bg-blue-50 text-blue-700 border-blue-200', dotCls: 'bg-blue-600' },
];

function renderLevelPills(levels?: LevelDist) {
  const lv = levels || {};
  return (
    <div className="flex flex-wrap gap-1 justify-center">
      {LEVEL_SEGMENTS.map((it) => {
        const val = Number(lv[it.key] || 0);
        return (
          <span
            key={it.key}
            className={`px-1.5 py-0.5 rounded border text-xs font-bold ${it.badgeCls}`}
            title={`${it.label}: ${val} sesi`}
          >
            {it.short}:{val}
          </span>
        );
      })}
    </div>
  );
}

/** Panel ringkas agregasi laporan berjenjang + visualisasi Pie/Doughnut & Bar Chart ringan. */
export const ScopedReportPanel: React.FC<ScopedReportPanelProps> = ({
  staffId,
  sessionToken,
  role,
  cycleId = null,
  supervisorId = null,
  schoolId = null,
  scheduleId = null,
  schoolJenjang = null,
  title,
  subtitle,
  compact = false,
}) => {
  const hideEnglishForSchool =
    (role === 'headmaster' || role === 'teacher') &&
    isEnglishHiddenForJenjang(schoolJenjang);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [report, setReport] = useState<any | null>(null);
  const [barScope, setBarScope] = useState<'school' | 'supervisor'>('school');
  const [exportLoading, setExportLoading] = useState(false);
  const [exportProgress, setExportProgress] = useState('');
  const [exportError, setExportError] = useState<string | null>(null);

  const loadReport = async () => {
    if (!staffId) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const { data, error } = await supabase.rpc('staff_get_scoped_report_secure', {
        p_session_token: sessionToken,
        p_cycle_id: cycleId || null,
        p_supervisor_id: supervisorId && supervisorId !== 'ALL' ? supervisorId : null,
        p_school_id: schoolId && schoolId !== 'ALL' ? schoolId : null,
        p_schedule_id: scheduleId || null,
      });
      if (error) throw error;
      if (!data?.success) {
        setErrorMsg(toUserFacingError(data?.message, 'Gagal memuat laporan teragregasi.'));
      } else {
        setReport(data);
      }
    } catch (err: any) {
      setErrorMsg(toUserFacingError(err, 'Gagal memuat laporan teragregasi.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [staffId, role, cycleId, supervisorId, schoolId, scheduleId]);
  const buildExportSheets = async (): Promise<ReportSheet[]> => {
    if (!sessionToken) throw new Error('Sesi staf tidak tersedia. Silakan masuk kembali.');
    const { data: overview, error: overviewError } = await supabase.rpc('staff_get_monitoring_overview', {
      p_session_token: sessionToken,
    });
    if (overviewError) throw overviewError;
    if (!overview?.success) throw new Error(toUserFacingError(overview?.message, 'Data murid tidak dapat dimuat.'));
    let students: any[] = Array.isArray(overview.students) ? overview.students : [];
    if (role === 'super_admin') {
      if (supervisorId && supervisorId !== 'ALL') students = students.filter((st) => st.supervisor_id === supervisorId);
      if (schoolId && schoolId !== 'ALL') students = students.filter((st) => st.school_id === schoolId);
    } else if (role === 'supervisor' && schoolId && schoolId !== 'ALL') {
      students = students.filter((st) => st.school_id === schoolId);
    }
    const detailRows: any[] = [];
    const batchSize = 6;
    for (let offset = 0; offset < students.length; offset += batchSize) {
      const batch = students.slice(offset, offset + batchSize);
      setExportProgress(`Memuat detail murid ${Math.min(offset + batch.length, students.length)} dari ${students.length}...`);
      const batchResults = await Promise.all(batch.map(async (st) => {
        const { data, error } = await supabase.rpc('staff_get_student_diagnostic_report', {
          p_session_token: sessionToken,
          p_student_id: st.id,
        });
        if (error) throw error;
        if (!data?.success) throw new Error(toUserFacingError(data?.message, `Detail laporan ${st.nama_siswa || 'murid'} gagal dimuat.`));
        return { overview: st, detail: data };
      }));
      detailRows.push(...batchResults);
    }

    const weightedRows = role === 'headmaster' || role === 'teacher' ? classRows : schoolRows;
    const weightedSessions = weightedRows.reduce((sum, row) => sum + Number(row.sessions_count || 0), 0);
    const overallAverage = weightedSessions > 0
      ? Math.round(weightedRows.reduce((sum, row) => sum + (Number(row.avg_score || 0) * Number(row.sessions_count || 0)), 0) / weightedSessions)
      : '';
    const scopedSchoolCount = role === 'headmaster' || role === 'teacher' ? 1 : schoolRows.length;
    const summaryRows: Array<Array<string | number | null>> = [
      ['Peran', 'Cakupan', 'Jumlah sekolah', 'Jumlah murid', 'Murid sudah tes', 'Jumlah sesi', 'Rerata skor (%)'],
      [role, role === 'super_admin' ? 'Seluruh wilayah' : role === 'supervisor' ? 'Sekolah binaan' : 'Satuan pendidikan', scopedSchoolCount, students.length, totalAssessed, totalSessions, overallAverage],
    ];
    const supervisorSheet: Array<Array<string | number | null>> = [
      ['Pengawas', 'Jumlah sekolah', 'Jumlah murid', 'Sudah tes', 'Jumlah sesi', 'Rerata skor (%)', 'Intervensi', 'Level 0', 'Level 1–2', 'Cakap', 'Mahir'],
      ...supervisorRows.map((sp) => [sp.supervisor_nama || '', Number(sp.school_count || 0), Number(sp.student_count || 0), Number(sp.assessed_students || 0), Number(sp.sessions_count || 0), sp.avg_score ?? '', Number(sp.levels?.intervensi || 0), Number(sp.levels?.level_0 || 0), Number(sp.levels?.level_1_2 || 0), Number(sp.levels?.cakap || 0), Number(sp.levels?.mahir || 0)]),
    ];
    const schoolDetailRows: Array<Array<string | number | null>> = role === 'headmaster' || role === 'teacher'
      ? (() => {
          const sc = Array.isArray(overview.schools) ? overview.schools[0] : null;
          if (!sc) return [];
          const sum = (key: string) => classRows.reduce((total, row) => total + Number(row[key] || 0), 0);
          const avg = weightedSessions > 0 ? overallAverage : '';
          const levels = ['intervensi', 'level_0', 'level_1_2', 'cakap', 'mahir'].map((key) =>
            classRows.reduce((total, row) => total + Number(row.levels?.[key] || 0), 0)
          );
          return [[sc.nama_sekolah || '', sc.npsn || '', sc.jenjang || '', sc.kecamatan || '', '', students.length, totalAssessed, totalSessions, sum('bindo_count'), sum('mtk_count'), sum('bing_count'), avg, ...levels]];
        })()
      : schoolRows.map((sc) => [sc.nama_sekolah || '', sc.npsn || '', sc.jenjang || '', sc.kecamatan || '', sc.supervisor_nama || '', Number(sc.student_count || 0), Number(sc.assessed_students || 0), Number(sc.sessions_count || 0), Number(sc.bindo_count || 0), Number(sc.mtk_count || 0), Number(sc.bing_count || 0), sc.avg_score ?? '', Number(sc.levels?.intervensi || 0), Number(sc.levels?.level_0 || 0), Number(sc.levels?.level_1_2 || 0), Number(sc.levels?.cakap || 0), Number(sc.levels?.mahir || 0)]);
    const schoolSheet: Array<Array<string | number | null>> = [
      ['Sekolah', 'NPSN', 'Jenjang', 'Kecamatan', 'Pengawas', 'Jumlah murid', 'Sudah tes', 'Jumlah sesi', 'BI', 'Matematika', 'Inggris', 'Rerata skor (%)', 'Intervensi', 'Level 0', 'Level 1–2', 'Cakap', 'Mahir'],
      ...schoolDetailRows,
    ];
    const classSheet: Array<Array<string | number | null>> = [
      ['Kelas', 'Jumlah murid', 'Sudah tes', 'Jumlah sesi', 'BI', 'Matematika', 'Inggris', 'Rerata skor (%)', 'Intervensi', 'Level 0', 'Level 1–2', 'Cakap', 'Mahir'],
      ...classRows.map((cl) => [cl.kelas || '', Number(cl.student_count || 0), Number(cl.assessed_students || 0), Number(cl.sessions_count || 0), Number(cl.bindo_count || 0), Number(cl.mtk_count || 0), Number(cl.bing_count || 0), cl.avg_score ?? '', Number(cl.levels?.intervensi || 0), Number(cl.levels?.level_0 || 0), Number(cl.levels?.level_1_2 || 0), Number(cl.levels?.cakap || 0), Number(cl.levels?.mahir || 0)]),
    ];
    const studentSheet: Array<Array<string | number | null>> = [
      ['Nama murid', 'Kelas', 'Sekolah', 'NPSN', 'Pengawas', 'Level Bahasa Indonesia', 'Level Matematika', 'Level Bahasa Inggris', 'Jumlah sesi pada cakupan aktif', 'Rerata skor (%)'],
      ...detailRows.map(({ overview: st }) => [st.nama_siswa || '', st.kelas || '', st.nama_sekolah || '', st.npsn || '', st.supervisor_nama || '', st.active_level_bindo || '', st.active_level_mtk || '', st.active_level_bing || '', Number(st.scoped_sessions_count || 0), st.scoped_avg_score ?? '']),
    ];
    const sessionSheet: Array<Array<string | number | null>> = [
      ['Nama murid', 'Kelas', 'Sekolah', 'Mata pelajaran', 'Tanggal', 'Skor (%)', 'Level hasil', 'Analisis / rekomendasi kompetensi'],
    ];
    for (const item of detailRows) {
      const st = item.detail?.student || item.overview;
      const sessions = Array.isArray(item.detail?.sessions) ? item.detail.sessions : [];
      for (const session of sessions) {
        const analysis = session.cognitive_analysis;
        const analysisText = typeof analysis === 'string' ? analysis : analysis ? JSON.stringify(analysis) : '';
        sessionSheet.push([st.nama_siswa || item.overview.nama_siswa || '', st.kelas || item.overview.kelas || '', st.nama_sekolah || item.overview.nama_sekolah || '', session.mapel || '', session.created_at ? new Date(session.created_at).toLocaleDateString('id-ID') : '', Number(session.score_percentage || 0), session.determined_level || '', analysisText.slice(0, 3000)]);
      }
    }
    const sheets: ReportSheet[] = [
      { name: 'Keseluruhan', rows: summaryRows },
      ...(supervisorRows.length ? [{ name: 'Per Wilayah', rows: supervisorSheet }] : role === 'supervisor' ? [{ name: 'Per Wilayah', rows: [['Cakupan wilayah', 'Jumlah sekolah', 'Jumlah murid', 'Sudah tes', 'Jumlah sesi', 'Rerata skor (%)'], ['Wilayah binaan Pengawas', schoolRows.length, students.length, totalAssessed, totalSessions, overallAverage]] }] : []),
      ...(schoolDetailRows.length ? [{ name: 'Per Sekolah', rows: schoolSheet }] : []),
      ...(classRows.length ? [{ name: 'Per Kelas', rows: classSheet }] : []),
      { name: 'Per Murid', rows: studentSheet },
      { name: 'Riwayat Tes', rows: sessionSheet },
    ];
    return sheets;
  };

  const handleExport = async (format: 'pdf' | 'excel') => {
    if (exportLoading) return;
    let printWindow: Window | null = null;
    if (format === 'pdf') {
      printWindow = window.open('', '_blank');
      if (!printWindow) {
        setExportError('Jendela cetak diblokir browser. Izinkan pop-up untuk mengunduh PDF.');
        return;
      }
    }
    setExportLoading(true);
    setExportError(null);
    setExportProgress('Menyiapkan data laporan...');
    try {
      const sheets = await buildExportSheets();
      const filename = `PANDU-TKA-Laporan-${new Date().toISOString().slice(0, 10)}`;
      const caption = subtitle || meta.cycle_name || meta.session_label || 'Laporan sesuai cakupan akun dan filter yang dipilih';
      if (format === 'excel') downloadExcelWorkbook(filename, sheets);
      else printReportDocument('Laporan PANDU TKA', caption, sheets, printWindow);
      setExportProgress('');
    } catch (err: any) {
      printWindow?.close();
      setExportError(toUserFacingError(err, 'Laporan gagal diekspor. Silakan coba kembali.'));
      setExportProgress('');
    } finally {
      setExportLoading(false);
    }
  };


  const meta = report?.meta || {};
  const supervisorRows: any[] = report?.supervisor_summaries || [];
  const schoolRows: any[] = report?.school_summaries || [];
  const classRows: any[] = report?.class_summaries || [];

  const totalStudents =
    role === 'headmaster' || role === 'teacher'
      ? classRows.reduce((acc, r) => acc + Number(r.student_count || 0), 0)
      : schoolRows.reduce((acc, r) => acc + Number(r.student_count || 0), 0);

  const totalAssessed =
    role === 'headmaster' || role === 'teacher'
      ? classRows.reduce((acc, r) => acc + Number(r.assessed_students || 0), 0)
      : schoolRows.reduce((acc, r) => acc + Number(r.assessed_students || 0), 0);

  const totalSessions =
    role === 'headmaster' || role === 'teacher'
      ? classRows.reduce((acc, r) => acc + Number(r.sessions_count || 0), 0)
      : schoolRows.reduce((acc, r) => acc + Number(r.sessions_count || 0), 0);

  // Agregasi sebaran 5 level untuk Pie/Doughnut Chart (Pengawas & Admin)
  const levelTotals = LEVEL_SEGMENTS.map((seg) => {
    const count = schoolRows.reduce(
      (acc, sc) => acc + Number(sc?.levels?.[seg.key] || 0),
      0
    );
    return { ...seg, count };
  });
  const totalLevelSessions = levelTotals.reduce((acc, seg) => acc + seg.count, 0);
  const doughnutRadius = 42;
  const doughnutCircumference = 2 * Math.PI * doughnutRadius;
  const doughnutArcs = levelTotals.reduce<
    Array<(typeof levelTotals)[number] & { pct: number; dashArray: string; dashOffset: number; endOffset: number }>
  >((acc, seg) => {
    const ratio = totalLevelSessions > 0 ? seg.count / totalLevelSessions : 0;
    const dashLen = ratio * doughnutCircumference;
    const prevOffset = acc.length > 0 ? acc[acc.length - 1].endOffset : 0;
    acc.push({
      ...seg,
      pct: totalLevelSessions > 0 ? Math.round(ratio * 100) : 0,
      dashArray: `${dashLen} ${doughnutCircumference - dashLen}`,
      dashOffset: -prevOffset,
      endOffset: prevOffset + dashLen,
    });
    return acc;
  }, []);

  // Data Bar Chart perbandingan antar-sekolah atau antar-pengawas
  const barItems =
    role === 'super_admin' && barScope === 'supervisor' && supervisorRows.length > 0
      ? supervisorRows.map((sp) => {
          const total = Number(sp.student_count || 0);
          const assessed = Number(sp.assessed_students || 0);
          return {
            id: sp.supervisor_id,
            label: sp.supervisor_nama,
            sublabel: `${sp.school_count || 0} Sekolah • ${sp.active_cycle_name || 'Siklus'}`,
            assessed,
            total,
            participationPct: total > 0 ? Math.min(100, Math.round((assessed / total) * 100)) : 0,
            avgScore: sp.avg_score !== null && sp.avg_score !== undefined ? Number(sp.avg_score) : null,
          };
        })
      : schoolRows.map((sc) => {
          const total = Number(sc.student_count || 0);
          const assessed = Number(sc.assessed_students || 0);
          return {
            id: sc.school_id,
            label: sc.nama_sekolah,
            sublabel: `${sc.jenjang || 'SD'}${sc.supervisor_nama ? ` • ${sc.supervisor_nama}` : ''}`,
            assessed,
            total,
            participationPct: total > 0 ? Math.min(100, Math.round((assessed / total) * 100)) : 0,
            avgScore: sc.avg_score !== null && sc.avg_score !== undefined ? Number(sc.avg_score) : null,
          };
        });

  const cleanSessionLabel = String(meta.session_label || 'Jadwal Uji')
    .replace(/\s*\(Fallback[^)]*\)/gi, '')
    .trim();

  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white ${
        compact ? 'p-4' : 'p-5'
      } space-y-4`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h4 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#1868DB]" />
            <span>
              {title ||
                (role === 'super_admin'
                  ? 'Rekap Laporan Pengawas & Sekolah Binaan'
                  : role === 'supervisor'
                  ? 'Rekap Sekolah Binaan per Siklus'
                  : 'Rekap Per Kelas dalam Jadwal Ujian')}
            </span>
          </h4>
          <p className="text-xs text-slate-500 mt-0.5">
            {subtitle ||
              (role === 'headmaster' || role === 'teacher'
                ? `${cleanSessionLabel}${meta.exam_date ? ` • ${meta.exam_date}` : ''}`
                : `${meta.cycle_name || 'Siklus Aktif'} ${
                    meta.start_date && meta.end_date
                      ? `(${meta.start_date} s.d. ${meta.end_date})`
                      : ''
                  }`)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => handleExport('pdf')} disabled={exportLoading || !report} className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-50">
            <FileDown className="w-3.5 h-3.5" /><span>PDF</span>
          </button>
          <button type="button" onClick={() => handleExport('excel')} disabled={exportLoading || !report} className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border border-emerald-200 text-emerald-700 hover:bg-emerald-50 disabled:opacity-50">
            <FileSpreadsheet className="w-3.5 h-3.5" /><span>Excel</span>
          </button>
          <button type="button" onClick={loadReport} disabled={loading || exportLoading} className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /><span>Muat Ulang</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
          {errorMsg}
        </div>
      )}
      {exportProgress && <p className="text-xs text-slate-500" role="status">{exportProgress}</p>}
      {exportError && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">{exportError}</div>}

      {/* KARTU METRIK RINGKAS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
          <span className="text-xs font-bold uppercase text-slate-500 block">
            {role === 'headmaster' || role === 'teacher' ? 'Jumlah Kelas' : 'Sekolah Binaan'}
          </span>
          <span className="text-lg font-extrabold text-slate-900">
            {role === 'headmaster' || role === 'teacher' ? classRows.length : schoolRows.length}
          </span>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
          <span className="text-xs font-bold uppercase text-slate-500 block">Total Murid</span>
          <span className="text-lg font-extrabold text-slate-900">{totalStudents}</span>
        </div>
        <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200">
          <span className="text-xs font-bold uppercase text-blue-700 block">Sudah Tes TKA</span>
          <span className="text-lg font-extrabold text-blue-900">{totalAssessed} Murid</span>
        </div>
        <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
          <span className="text-xs font-bold uppercase text-emerald-700 block">Total Sesi Tes</span>
          <span className="text-lg font-extrabold text-emerald-900">{totalSessions} Sesi</span>
        </div>
      </div>

      {/* PIE / DOUGHNUT CHART & BAR CHART (KHUSUS REPORT PENGAWAS & ADMIN) */}
      {(role === 'super_admin' || role === 'supervisor') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* DOUGHNUT CHART SEBARAN 5 LEVEL */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                <PieChart className="w-4 h-4 text-[#1868DB]" />
                <span>Sebaran 5 Level Kesiapan (Doughnut Chart)</span>
              </p>
              <span className="text-xs font-bold text-slate-500">
                {totalLevelSessions} Sesi Tercatat
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="relative w-32 h-32 shrink-0">
                <svg viewBox="0 0 112 112" className="w-full h-full -rotate-90" aria-label="Doughnut Sebaran 5 Level Kesiapan">
                  <circle
                    cx="56"
                    cy="56"
                    r={doughnutRadius}
                    fill="transparent"
                    stroke="#e2e8f0"
                    strokeWidth="16"
                  />
                  {totalLevelSessions > 0 &&
                    doughnutArcs.map((arc) =>
                      arc.count > 0 ? (
                        <circle
                          key={arc.key}
                          cx="56"
                          cy="56"
                          r={doughnutRadius}
                          fill="transparent"
                          stroke={arc.color}
                          strokeWidth="16"
                          strokeDasharray={arc.dashArray}
                          strokeDashoffset={arc.dashOffset}
                        />
                      ) : null
                    )}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                  <span className="text-lg font-extrabold text-slate-900 leading-none">
                    {totalLevelSessions}
                  </span>
                  <span className="text-[9px] font-bold uppercase text-slate-500 mt-0.5">
                    Sesi
                  </span>
                </div>
              </div>

              <div className="flex-1 w-full space-y-1.5 text-xs">
                {doughnutArcs.map((arc) => (
                  <div
                    key={arc.key}
                    className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200/80"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${arc.dotCls}`} />
                      <span className="font-bold text-slate-800 truncate">{arc.label}</span>
                    </div>
                    <div className="font-mono text-xs font-bold text-slate-700 shrink-0">
                      {arc.count} <span className="text-slate-400">({arc.pct}%)</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* BAR CHART PERBANDINGAN ANTAR-SEKOLAH / ANTAR-PENGAWAS */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-emerald-600" />
                <span>
                  {role === 'super_admin' && barScope === 'supervisor'
                    ? 'Perbandingan Antar-Pengawas'
                    : 'Perbandingan Antar-Sekolah'}
                </span>
              </p>

              {role === 'super_admin' && supervisorRows.length > 0 && (
                <div className="inline-flex bg-slate-200/80 p-0.5 rounded-lg text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setBarScope('school')}
                    className={`px-2 py-1 rounded-md transition ${
                      barScope === 'school' ? 'bg-white text-[#1868DB] shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    Per Sekolah
                  </button>
                  <button
                    type="button"
                    onClick={() => setBarScope('supervisor')}
                    className={`px-2 py-1 rounded-md transition ${
                      barScope === 'supervisor' ? 'bg-white text-[#1868DB] shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    Per Pengawas
                  </button>
                </div>
              )}
            </div>

            {barItems.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">
                Belum ada entitas untuk dibandingkan pada filter ini.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                {barItems.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white p-2.5 rounded-xl border border-slate-200/80 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate">{item.label}</p>
                        <p className="text-xs text-slate-500 truncate">{item.sublabel}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="inline-block px-2 py-0.5 rounded-full bg-blue-50 text-[#1868DB] font-bold text-xs">
                          {item.assessed}/{item.total} ({item.participationPct}%)
                        </span>
                        <span className="block text-xs font-bold text-slate-600 mt-0.5">
                          Skor: {item.avgScore !== null ? `${item.avgScore}%` : '-'}
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
                      <div
                        className="h-full bg-[#1868DB] rounded-full transition-all"
                        style={{ width: `${item.participationPct}%` }}
                        title={`Partisipasi: ${item.participationPct}%`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* REKAP PER PENGAWAS (KHUSUS ADMIN) */}
      {role === 'super_admin' && supervisorRows.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#1868DB]" />
            <span>Ringkasan per Pengawas ({supervisorRows.length})</span>
          </p>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <th className="p-2.5 font-bold">Pengawas &amp; Siklus</th>
                  <th className="p-2.5 font-bold text-center">Sekolah</th>
                  <th className="p-2.5 font-bold text-center">Murid / Tes</th>
                  <th className="p-2.5 font-bold text-center">Rerata Skor</th>
                  <th className="p-2.5 font-bold text-center">Sebaran Level Kognitif</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {supervisorRows.map((sp) => (
                  <tr key={sp.supervisor_id} className="hover:bg-slate-50">
                    <td className="p-2.5">
                      <p className="font-bold text-slate-900">{sp.supervisor_nama}</p>
                      <p className="text-xs text-slate-500">{sp.active_cycle_name}</p>
                    </td>
                    <td className="p-2.5 text-center font-bold text-slate-700">{sp.school_count}</td>
                    <td className="p-2.5 text-center">
                      <span className="font-bold text-blue-700">{sp.assessed_students}</span>
                      <span className="text-slate-400"> / {sp.student_count}</span>
                    </td>
                    <td className="p-2.5 text-center font-extrabold text-slate-900">
                      {sp.avg_score !== null && sp.avg_score !== undefined ? `${sp.avg_score}%` : '-'}
                    </td>
                    <td className="p-2.5">{renderLevelPills(sp.levels)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REKAP PER SEKOLAH (ADMIN & PENGAWAS) */}
      {(role === 'super_admin' || role === 'supervisor') && (
        <div className="space-y-2">
          <p className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
            <School className="w-3.5 h-3.5 text-[#1868DB]" />
            <span>Rincian per Sekolah Binaan ({schoolRows.length})</span>
          </p>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <th className="p-2.5 font-bold">Sekolah &amp; Jenjang</th>
                  {role === 'super_admin' && <th className="p-2.5 font-bold">Pengawas</th>}
                  <th className="p-2.5 font-bold text-center">Partisipasi Murid</th>
                  <th className="p-2.5 font-bold text-center">Sesi (BI / MTK / ING)</th>
                  <th className="p-2.5 font-bold text-center">Rerata Skor</th>
                  <th className="p-2.5 font-bold text-center">Sebaran 5 Level</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {schoolRows.length === 0 ? (
                  <tr>
                    <td colSpan={role === 'super_admin' ? 6 : 5} className="p-5 text-center text-slate-400">
                      Belum ada sekolah pada cakupan filter ini.
                    </td>
                  </tr>
                ) : (
                  schoolRows.map((sc) => (
                    <tr key={sc.school_id} className="hover:bg-slate-50">
                      <td className="p-2.5">
                        <p className="font-bold text-slate-900">{sc.nama_sekolah}</p>
                        <p className="text-xs text-slate-500">
                          NPSN {sc.npsn} • {sc.jenjang || 'SD'} {sc.kecamatan ? `• ${sc.kecamatan}` : ''}
                        </p>
                      </td>
                      {role === 'super_admin' && (
                        <td className="p-2.5 text-slate-700 font-medium">{sc.supervisor_nama || '-'}</td>
                      )}
                      <td className="p-2.5 text-center">
                        <span className="font-bold text-blue-700">{sc.assessed_students}</span>
                        <span className="text-slate-400"> / {sc.student_count}</span>
                      </td>
                      <td className="p-2.5 text-center font-mono text-xs text-slate-700">
                        {sc.sessions_count} ({sc.bindo_count}/{sc.mtk_count}/{sc.bing_count})
                      </td>
                      <td className="p-2.5 text-center font-extrabold text-slate-900">
                        {sc.avg_score !== null && sc.avg_score !== undefined ? `${sc.avg_score}%` : '-'}
                      </td>
                      <td className="p-2.5">{renderLevelPills(sc.levels)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REKAP PER KELAS (KEPALA SEKOLAH & GURU) */}
      {(role === 'headmaster' || role === 'teacher') && (
        <div className="space-y-2">
          <p className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#1868DB]" />
            <span>Laporan Per Kelas dalam Jadwal Uji ({classRows.length} Rombel)</span>
          </p>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <th className="p-2.5 font-bold">Kelas / Rombel</th>
                  <th className="p-2.5 font-bold text-center">Sudah Tes / Total</th>
                  <th className="p-2.5 font-bold text-center">
                    {hideEnglishForSchool ? 'Sesi (BI / MTK)' : 'Sesi (BI / MTK / ING)'}
                  </th>
                  <th className="p-2.5 font-bold text-center">Rerata Skor</th>
                  <th className="p-2.5 font-bold text-center">Sebaran 5 Level</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {classRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-5 text-center text-slate-400">
                      Belum ada data kelas pada sekolah ini.
                    </td>
                  </tr>
                ) : (
                  classRows.map((cl) => (
                    <tr key={cl.kelas} className="hover:bg-slate-50">
                      <td className="p-2.5 font-extrabold text-slate-900">Kelas {cl.kelas}</td>
                      <td className="p-2.5 text-center">
                        <span className="font-bold text-blue-700">{cl.assessed_students}</span>
                        <span className="text-slate-400"> / {cl.student_count}</span>
                      </td>
                      <td className="p-2.5 text-center font-mono text-xs text-slate-700">
                        {hideEnglishForSchool
                          ? `${cl.sessions_count} (${cl.bindo_count}/${cl.mtk_count})`
                          : `${cl.sessions_count} (${cl.bindo_count}/${cl.mtk_count}/${cl.bing_count})`}
                      </td>
                      <td className="p-2.5 text-center font-extrabold text-slate-900">
                        {cl.avg_score !== null && cl.avg_score !== undefined ? `${cl.avg_score}%` : '-'}
                      </td>
                      <td className="p-2.5">{renderLevelPills(cl.levels)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
