import React, { useEffect, useState } from 'react';
import { BarChart3, RefreshCw, School, Users, Layers, FileDown, FileSpreadsheet } from 'lucide-react';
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
            className={`px-1.5 py-0.5 rounded border text-sm font-bold ${it.badgeCls}`}
            title={`${it.label}: ${val} sesi`}
          >
            {it.short}:{val}
          </span>
        );
      })}
    </div>
  );
}

/** Panel ringkas agregasi laporan berjenjang + visualisasi mastery per mata pelajaran dan bar chart. */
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
  const [selectedReportMapel, setSelectedReportMapel] = useState<'Bahasa Indonesia' | 'Matematika' | 'Bahasa Inggris'>('Bahasa Indonesia');
  const [exportLoading, setExportLoading] = useState(false);
  const [exportProgress, setExportProgress] = useState('');
  const [exportError, setExportError] = useState<string | null>(null);
  const [competencyChartData, setCompetencyChartData] = useState<{
    items: Array<{ key: string; mapel: string; label: string; correct: number; total: number; accuracy: number; students: number }>;
    loading: boolean;
    error: string | null;
  }>({ items: [], loading: true, error: null });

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

  // Ambil bukti kompetensi hasil diagnosis V1.1 untuk grafik pembelajaran.
  useEffect(() => {
    let cancelled = false;
    const loadCompetencyChartData = async () => {
      if (!sessionToken) {
        setCompetencyChartData({ items: [], loading: false, error: 'Sesi staf tidak tersedia.' });
        return;
      }
      setCompetencyChartData((current) => ({ ...current, loading: true, error: null }));
      try {
        const { data, error } = await supabase.functions.invoke('pandu-tka-v1-1-assessment', {
          body: {
            action: 'get_staff_reports',
            staffSessionToken: sessionToken,
            cycleId: cycleId || null,
            supervisorId: supervisorId && supervisorId !== 'ALL' ? supervisorId : null,
            schoolId: schoolId && schoolId !== 'ALL' ? schoolId : null,
            scheduleId: scheduleId || null,
          },
        });
        if (error) throw error;
        if (!data?.success) throw new Error(toUserFacingError(data?.message, 'Data kompetensi belum dapat dimuat.'));
        const grouped = new Map<string, { mapel: string; label: string; correct: number; total: number; students: Set<string> }>();
        for (const student of (Array.isArray(data.students) ? data.students : [])) {
          const studentId = String(student.id || student.student_id || student.nisn || student.nama_siswa || '');
          for (const session of (Array.isArray(student.sessions) ? student.sessions : [])) {
            const rawMapel = String(session?.mapel || '').toLowerCase();
            const normalizedMapel = rawMapel.includes('indonesia') || rawMapel === 'bindo' ? 'Bahasa Indonesia'
              : rawMapel.includes('matematika') || rawMapel === 'mtk' ? 'Matematika'
              : rawMapel.includes('inggris') || rawMapel === 'bing' ? 'Bahasa Inggris' : '';
            if (!normalizedMapel) continue;
            const competencies = Array.isArray(session?.result?.competencies) ? session.result.competencies : [];
            for (const competency of competencies) {
              if (competency?.isPreliminary === true) continue;
              const label = String(competency.competencyLabel || competency.label || 'Kompetensi belum berlabel').trim();
              const competencyId = String(competency.competencyNodeId || competency.competency_node_id || label);
              const key = normalizedMapel + '::' + competencyId;
              const total = Math.max(0, Number(competency.total) || 0);
              const correct = Math.max(0, Math.min(total, Number(competency.correct) || 0));
              if (!total) continue;
              const current = grouped.get(key) || { mapel: normalizedMapel, label, correct: 0, total: 0, students: new Set<string>() };
              current.correct += correct;
              current.total += total;
              if (studentId) current.students.add(studentId);
              grouped.set(key, current);
            }
          }
        }
        const items = [...grouped.entries()]
          .map(([key, item]) => ({
            key,
            mapel: item.mapel,
            label: item.label,
            correct: item.correct,
            total: item.total,
            accuracy: Math.round((item.correct / item.total) * 100),
            students: item.students.size,
          }))
          .sort((a, b) => a.accuracy - b.accuracy || b.total - a.total);
        if (!cancelled) setCompetencyChartData({ items, loading: false, error: null });
      } catch (err: any) {
        if (!cancelled) setCompetencyChartData({
          items: [], loading: false,
          error: toUserFacingError(err, 'Grafik kompetensi gagal dimuat.'),
        });
      }
    };
    loadCompetencyChartData();
    return () => { cancelled = true; };
  }, [sessionToken, cycleId, supervisorId, schoolId, scheduleId]);

  const buildExportSheets = async (): Promise<ReportSheet[]> => {
    if (!sessionToken) throw new Error('Sesi staf tidak tersedia. Silakan masuk kembali.');
    const { data, error } = await supabase.functions.invoke('pandu-tka-v1-1-assessment', {
      body: {
        action: 'get_staff_reports',
        staffSessionToken: sessionToken,
        cycleId: cycleId || null,
        supervisorId: supervisorId && supervisorId !== 'ALL' ? supervisorId : null,
        schoolId: schoolId && schoolId !== 'ALL' ? schoolId : null,
        scheduleId: scheduleId || null,
      },
    });
    if (error) throw error;
    if (!data?.success) throw new Error(toUserFacingError(data?.message, 'Laporan diagnostik V1.1 belum dapat dimuat.'));
    const students: any[] = Array.isArray(data.students) ? data.students : [];
    const schools: any[] = Array.isArray(data.schools) ? data.schools : [];
    const sessions = students.flatMap((student) =>
      (Array.isArray(student.sessions) ? student.sessions : []).map((session: any) => ({ student, session }))
    );
    const getCompetencies = (session: any): any[] =>
      Array.isArray(session?.result?.competencies) ? session.result.competencies : [];
    const competencyRows = sessions.flatMap(({ student, session }) =>
      getCompetencies(session).map((competency) => [
        student.nama_siswa || '', student.kelas || '', student.nama_sekolah || '',
        session.mapel || '', competency.competencyLabel || '',
        `${Number(competency.correct || 0)}/${Number(competency.total || 0)}`,
        Number(competency.accuracyPct || 0), competency.tendencyLabel || '',
        competency.confidenceLabel || '', competency.recommendation || '',
        competency.interpretationNote || '', competency.isPreliminary === true ? 'Indikasi awal' : 'Bukti memadai',
      ])
    );

    const summarizeGroup = (label: string, groupStudents: any[]) => {
      const groupSessions = groupStudents.flatMap((student) => student.sessions || []);
      const groupCompetencies = groupSessions.flatMap(getCompetencies);
      const evidence = groupSessions.reduce((sum: number, session: any) => sum + Number(session.eligibleEvidence || 0), 0);
      const preliminary = groupSessions.filter((session: any) => session.isPreliminary === true).length;
      const accuracyValues = groupCompetencies.map((item: any) => Number(item.accuracyPct)).filter(Number.isFinite);
      const averageAccuracy = accuracyValues.length
        ? Math.round(accuracyValues.reduce((sum: number, value: number) => sum + value, 0) / accuracyValues.length)
        : '';
      return [label, groupStudents.length, groupStudents.filter((student) => (student.sessions || []).length > 0).length,
        groupSessions.length, evidence, preliminary, groupCompetencies.length, averageAccuracy];
    };
    const schoolRowsForExport = schools.map((school) => summarizeGroup(
      school.nama_sekolah || 'Sekolah tidak diketahui',
      students.filter((student) => String(student.school_id) === String(school.id))
    ));
    const regionMap = new Map<string, { label: string; schools: any[] }>();
    for (const school of schools) {
      const key = String(school.supervisor_id || 'tanpa-pengawas');
      const group: { label: string; schools: any[] } = regionMap.get(key) || { label: school.supervisor_nama || 'Belum ditetapkan', schools: [] };
      group.schools.push(school);
      regionMap.set(key, group);
    }
    const regionRowsForExport = [...regionMap.values()].map((group) => {
      const schoolIds = new Set(group.schools.map((school) => String(school.id)));
      const groupStudents = students.filter((student) => schoolIds.has(String(student.school_id)));
      const summary = summarizeGroup(group.label, groupStudents);
      return [summary[0], group.schools.length, ...summary.slice(1)];
    });
    const classMap = new Map<string, { label: string; students: any[] }>();
    for (const student of students) {
      const key = `${student.school_id || student.nama_sekolah || 'sekolah'}|${student.kelas || 'Tanpa Kelas'}`;
      const group: { label: string; students: any[] } = classMap.get(key) || {
        label: `${student.nama_sekolah || 'Sekolah'} • Kelas ${student.kelas || 'Tanpa Kelas'}`,
        students: [],
      };
      group.students.push(student);
      classMap.set(key, group);
    }
    const classRowsForExport = [...classMap.values()].map((group) => summarizeGroup(group.label, group.students));
    const totalEvidence = sessions.reduce((sum, item) => sum + Number(item.session.eligibleEvidence || 0), 0);
    const preliminarySessions = sessions.filter((item) => item.session.isPreliminary === true).length;
    const competencyCount = sessions.reduce((sum, item) => sum + getCompetencies(item.session).length, 0);
    const assessedStudents = students.filter((student) => (student.sessions || []).length > 0).length;
    const accuracyValues = competencyRows.map((row) => Number(row[6])).filter(Number.isFinite);
    const averageAccuracy = accuracyValues.length
      ? Math.round(accuracyValues.reduce((sum, value) => sum + value, 0) / accuracyValues.length)
      : '';
    const summaryRows: Array<Array<string | number | null>> = [
      ['Peran', 'Cakupan', 'Jumlah sekolah', 'Jumlah murid', 'Murid dengan hasil V1.1', 'Sesi diagnosis', 'Bukti kompetensi valid', 'Sesi indikasi awal', 'Kompetensi terpetakan', 'Rerata ketepatan kompetensi (%)'],
      [role, role === 'super_admin' ? 'Seluruh wilayah' : role === 'supervisor' ? 'Wilayah binaan' : 'Satuan pendidikan', Number(data.meta?.schoolCount || schoolRowsForExport.length), students.length, assessedStudents, sessions.length, totalEvidence, preliminarySessions, competencyCount, averageAccuracy],
      ['Catatan', 'Hanya hasil diagnosis V1.1 yang tersimpan; murid tanpa hasil tetap dicantumkan pada lembar Per Murid.'],
    ];
    const supervisorSheet: Array<Array<string | number | null>> = [
      ['Wilayah / Pengawas', 'Jumlah sekolah', 'Jumlah murid', 'Murid dengan hasil', 'Sesi diagnosis', 'Bukti kompetensi', 'Indikasi awal', 'Kompetensi', 'Rerata ketepatan (%)'],
      ...regionRowsForExport,
    ];
    const schoolSheet: Array<Array<string | number | null>> = [
      ['Sekolah', 'Jumlah murid', 'Murid dengan hasil', 'Sesi diagnosis', 'Bukti kompetensi', 'Indikasi awal', 'Kompetensi', 'Rerata ketepatan (%)'],
      ...schoolRowsForExport,
    ];
    const classSheet: Array<Array<string | number | null>> = [
      ['Sekolah / Kelas', 'Jumlah murid', 'Murid dengan hasil', 'Sesi diagnosis', 'Bukti kompetensi', 'Indikasi awal', 'Kompetensi', 'Rerata ketepatan (%)'],
      ...classRowsForExport,
    ];
    const studentSheet: Array<Array<string | number | null>> = [
      ['Nama murid', 'Kelas', 'Sekolah', 'NPSN', 'Pengawas', 'Sesi diagnosis V1.1', 'Bukti kompetensi valid', 'Kompetensi terpetakan', 'Indikasi awal', 'Rerata ketepatan kompetensi (%)'],
      ...students.map((student) => {
        const studentSessions = Array.isArray(student.sessions) ? student.sessions : [];
        const studentCompetencies = studentSessions.flatMap(getCompetencies);
        const studentAccuracy = studentCompetencies.map((item: any) => Number(item.accuracyPct)).filter(Number.isFinite);
        return [
          student.nama_siswa || '', student.kelas || '', student.nama_sekolah || '', student.npsn || '',
          student.supervisor_nama || '', studentSessions.length,
          studentSessions.reduce((sum: number, session: any) => sum + Number(session.eligibleEvidence || 0), 0),
          studentCompetencies.length,
          studentSessions.filter((session: any) => session.isPreliminary === true).length,
          studentAccuracy.length ? Math.round(studentAccuracy.reduce((sum: number, value: number) => sum + value, 0) / studentAccuracy.length) : '',
        ];
      }),
    ];
    const sessionSheet: Array<Array<string | number | null>> = [
      ['Nama murid', 'Kelas', 'Sekolah', 'Jenjang', 'Mata pelajaran', 'Tanggal hasil', 'Bukti kompetensi valid', 'Status bukti', 'Jumlah kompetensi'],
      ...sessions.map(({ student, session }) => [
        student.nama_siswa || '', student.kelas || '', student.nama_sekolah || '', session.jenjang || '',
        session.mapel || '', session.submittedAt ? new Date(session.submittedAt).toLocaleDateString('id-ID') : '',
        Number(session.eligibleEvidence || 0), session.isPreliminary === true ? 'Indikasi awal' : 'Bukti memadai',
        getCompetencies(session).length,
      ]),
    ];
    const competencyHeaders: Array<string | number | null> = [
      'Nama murid', 'Kelas', 'Sekolah', 'Mata pelajaran', 'Kompetensi', 'Benar / Total',
      'Ketepatan (%)', 'Kecenderungan', 'Keyakinan', 'Rekomendasi belajar',
      'Catatan interpretasi', 'Status bukti',
    ];
    const normalizeSubject = (value: unknown): string => {
      const subject = String(value || '').trim().toLowerCase();
      if (subject.includes('indonesia') || subject === 'bindo') return 'Bahasa Indonesia';
      if (subject.includes('matematika') || subject === 'mtk') return 'Matematika';
      if (subject.includes('inggris') || subject === 'bing') return 'Bahasa Inggris';
      return '';
    };
    const subjectNames = ['Bahasa Indonesia', 'Matematika', 'Bahasa Inggris'];
    const masteryLabels = [
      ['intervensi', 'Intervensi'],
      ['level_0', 'Level 0'],
      ['level_1_2', 'Level 1–2'],
      ['cakap', 'Cakap'],
      ['mahir', 'Mahir'],
    ] as const;
    const masterySheet: Array<Array<string | number | null>> = [
      ['Mata pelajaran', 'Tingkat mastery', 'Jumlah sesi', 'Jumlah murid unik'],
      ...subjectNames.flatMap((subject) => masteryLabels.map(([key, label]) => {
        const matched = sessions.filter(({ session }) =>
          normalizeSubject(session.mapel) === subject &&
          session.isPreliminary !== true &&
          String(session?.result?.masteryRank || '') === key
        );
        const uniqueStudents = new Set(matched.map(({ student }) =>
          String(student.id || student.student_id || student.nisn || student.nama_siswa || '')
        ).filter(Boolean));
        return [subject, label, matched.length, uniqueStudents.size];
      })),
    ];
    // Satu lembar kompetensi untuk satu murid: identitas hanya ditampilkan pada judul lembar,
    // bukan diulang pada setiap baris kompetensi. Semua mata uji murid digabung dalam lembar yang sama.
    const studentCompetencyHeaders: Array<string | number | null> = [
      'Mata pelajaran', 'Kompetensi', 'Benar / Total', 'Ketepatan (%)',
      'Kecenderungan', 'Keyakinan', 'Rekomendasi belajar', 'Status bukti',
    ];
    const competencySheets = students
      .map((student) => {
        const studentSessions = Array.isArray(student.sessions) ? student.sessions : [];
        const rows = studentSessions.flatMap((session: any) =>
          getCompetencies(session).map((competency: any) => [
            session.mapel || '',
            competency.competencyLabel || '',
            `${Number(competency.correct || 0)}/${Number(competency.total || 0)}`,
            Number(competency.accuracyPct || 0),
            competency.tendencyLabel || '',
            competency.confidenceLabel || '',
            competency.recommendation || '',
            competency.isPreliminary === true ? 'Indikasi awal' : 'Bukti memadai',
          ])
        );
        if (!rows.length) return null;
        const studentName = String(student.nama_siswa || 'Murid').trim();
        const className = String(student.kelas || '-').trim();
        const schoolName = String(student.nama_sekolah || '').trim();
        const sheetName = `Kompetensi ${studentName}`.slice(0, 31);
        return {
          name: sheetName,
          rows: [
            ['Nama murid', studentName, 'Kelas', className, 'Sekolah', schoolName],
            studentCompetencyHeaders,
            ...rows,
          ],
        };
      })
      .filter((sheet): sheet is ReportSheet => Boolean(sheet));
    return [
      { name: 'Keseluruhan', rows: summaryRows },
      ...(role === 'super_admin' || role === 'supervisor' ? [{ name: 'Per Wilayah', rows: supervisorSheet }] : []),
      { name: 'Per Sekolah', rows: schoolSheet },
      { name: 'Per Kelas', rows: classSheet },
      { name: 'Per Murid', rows: studentSheet },
      { name: 'Riwayat V1.1', rows: sessionSheet },
      { name: 'Mastery per Mapel', rows: masterySheet },
      ...competencySheets,
    ];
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

  const availableReportMapels = (hideEnglishForSchool ? ['Bahasa Indonesia', 'Matematika'] : ['Bahasa Indonesia', 'Matematika', 'Bahasa Inggris']) as Array<'Bahasa Indonesia' | 'Matematika' | 'Bahasa Inggris'>;
  const visibleCompetencyItems = competencyChartData.items.filter((item) => item.mapel === selectedReportMapel);
  const competencyNeedsSupport = visibleCompetencyItems.slice(0, 6);
  const competencyStrengths = visibleCompetencyItems.slice(-3).reverse();
  const subjectMastery = LEVEL_SEGMENTS.map((level) => ({ ...level, sessions: 0, students: new Set<string>() }));
  const subjectMasteryIndex = new Map<string, number>(subjectMastery.map((level, index) => [String(level.key), index] as [string, number]));
  for (const student of (Array.isArray(report?.students) ? report.students : [])) {
    for (const session of (Array.isArray(student.sessions) ? student.sessions : [])) {
      const rawMapel = String(session?.mapel || '').toLowerCase();
      const normalizedMapel = rawMapel.includes('indonesia') || rawMapel === 'bindo' ? 'Bahasa Indonesia'
        : rawMapel.includes('matematika') || rawMapel === 'mtk' ? 'Matematika'
        : rawMapel.includes('inggris') || rawMapel === 'bing' ? 'Bahasa Inggris' : '';
      if (normalizedMapel !== selectedReportMapel || session?.isPreliminary === true) continue;
      const masteryRank = String(session?.result?.masteryRank || '');
      const index = subjectMasteryIndex.get(masteryRank);
      if (index === undefined) continue;
      subjectMastery[index].sessions += 1;
      const studentKey = String(student.id || student.student_id || student.nisn || student.nama_siswa || '');
      if (studentKey) subjectMastery[index].students.add(studentKey);
    }
  }
  const subjectMasterySessions = subjectMastery.reduce((sum, level) => sum + level.sessions, 0);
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
                  ? 'Ringkasan Hasil Diagnosis dan Kompetensi'
                  : role === 'supervisor'
                  ? 'Rekap Sekolah Binaan per Siklus'
                  : 'Rekap Per Kelas dalam Jadwal Ujian')}
            </span>
          </h4>
          <p className="text-sm text-slate-500 mt-0.5">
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
          <button type="button" onClick={() => handleExport('pdf')} disabled={exportLoading || !report} className="inline-flex items-center gap-1.5 text-sm font-bold px-3 py-1.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-50">
            <FileDown className="w-3.5 h-3.5" /><span>PDF</span>
          </button>
          <button type="button" onClick={() => handleExport('excel')} disabled={exportLoading || !report} className="inline-flex items-center gap-1.5 text-sm font-bold px-3 py-1.5 rounded-xl border border-emerald-200 text-emerald-700 hover:bg-emerald-50 disabled:opacity-50">
            <FileSpreadsheet className="w-3.5 h-3.5" /><span>Excel</span>
          </button>
          <button type="button" onClick={loadReport} disabled={loading || exportLoading} className="inline-flex items-center gap-1.5 text-sm font-bold px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50">
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /><span>Muat Ulang</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
          {errorMsg}
        </div>
      )}
      {exportProgress && <p className="text-sm text-slate-500" role="status">{exportProgress}</p>}
      {exportError && <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">{exportError}</div>}

      {/* PETA KOMPETENSI INTI BERDASARKAN BUKTI DIAGNOSIS */}
      <section className="space-y-3">
        <div>
          <h5 className="text-sm font-extrabold text-slate-900">Peta Kompetensi Inti V1.1</h5>
          <p className="text-sm text-slate-500">Capaian dihitung dari bukti diagnosis yang memadai; data dengan bukti awal terbatas tidak digunakan untuk menyimpulkan penguasaan.</p>
        </div>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Pilih mata pelajaran laporan">
          {availableReportMapels.map((mapel) => (
            <button key={mapel} type="button" role="tab" aria-selected={selectedReportMapel === mapel}
              onClick={() => setSelectedReportMapel(mapel)}
              className={`px-3 py-2 rounded-lg border text-sm font-bold transition-colors ${
                selectedReportMapel === mapel ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}>
              {mapel}
            </button>
          ))}
        </div>
        {competencyChartData.loading ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">Memuat capaian kompetensi...</div>
        ) : competencyChartData.error ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">{competencyChartData.error}</div>
        ) : visibleCompetencyItems.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">Belum tersedia bukti kompetensi yang cukup untuk {selectedReportMapel} pada cakupan ini.</div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <p className="text-sm font-extrabold text-slate-800">Kompetensi yang Perlu Penguatan</p>
              {competencyNeedsSupport.map((item) => (
                <div key={item.key} className="space-y-1">
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="font-semibold text-slate-700">{item.label}</span>
                    <span className="font-bold tabular-nums text-slate-900">{item.accuracy}%</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full rounded-full bg-amber-500" style={{ width: `${item.accuracy}%` }} />
                  </div>
                  <p className="text-[11px] text-slate-500">{item.correct}/{item.total} jawaban benar • {item.students} murid</p>
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <p className="text-sm font-extrabold text-slate-800">Kompetensi dengan Capaian Kuat</p>
              {competencyStrengths.map((item) => (
                <div key={item.key} className="space-y-1">
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="font-semibold text-slate-700">{item.label}</span>
                    <span className="font-bold tabular-nums text-slate-900">{item.accuracy}%</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full rounded-full bg-emerald-500" style={{ width: `${item.accuracy}%` }} />
                  </div>
                  <p className="text-[11px] text-slate-500">{item.correct}/{item.total} jawaban benar • {item.students} murid</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* DISTRIBUSI MASTERY PER MATA PELAJARAN */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
        <div>
          <h5 className="text-sm font-extrabold text-slate-900">Sebaran Penguasaan — {selectedReportMapel}</h5>
          <p className="text-sm leading-relaxed text-slate-600 mt-1">
            Jumlah sesi diagnosis dengan bukti memadai yang masuk pada tiap tingkat. Pemilihan mata pelajaran di atas mengubah bagian ini juga.
          </p>
        </div>
        {subjectMasterySessions === 0 ? (
          <p className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-4 text-sm text-slate-600">
            Belum ada hasil {selectedReportMapel} dengan tingkat penguasaan yang dapat ditampilkan.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {subjectMastery.map((level) => {
                const pct = Math.round((level.sessions / subjectMasterySessions) * 100);
                return (
                  <div key={level.key} className="rounded-lg border border-slate-200 bg-slate-50 p-3 min-w-0">
                    <span className="block text-sm font-semibold text-slate-600">{level.label}</span>
                    <strong className="block text-xl leading-tight text-slate-900 tabular-nums mt-1">{level.sessions}</strong>
                    <span className="block text-sm text-slate-500 mt-0.5">{pct}% sesi</span>
                    <span className="block text-sm text-slate-500 mt-1">{level.students.size} murid</span>
                    <div className="h-2 rounded-full bg-slate-200 overflow-hidden mt-2" aria-label={`${level.label}: ${pct}%`}>
                      <div className={`h-full rounded-full ${level.dotCls}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-sm text-slate-500">
              Total {subjectMasterySessions} sesi terklasifikasi. Satu murid dapat memiliki lebih dari satu sesi; angka murid per tingkat tidak dijumlahkan sebagai murid unik keseluruhan.
            </p>
          </>
        )}
      </section>

      {/* KARTU METRIK RINGKAS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-sm">
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
          <span className="text-sm font-bold uppercase text-slate-500 block">
            {role === 'headmaster' || role === 'teacher' ? 'Jumlah Kelas' : 'Sekolah Binaan'}
          </span>
          <span className="text-lg font-extrabold text-slate-900">
            {role === 'headmaster' || role === 'teacher' ? classRows.length : schoolRows.length}
          </span>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
          <span className="text-sm font-bold uppercase text-slate-500 block">Total Murid</span>
          <span className="text-lg font-extrabold text-slate-900">{totalStudents}</span>
        </div>
        <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200">
          <span className="text-sm font-bold uppercase text-blue-700 block">Sudah Tes TKA</span>
          <span className="text-lg font-extrabold text-blue-900">{totalAssessed} Murid</span>
        </div>
        <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
          <span className="text-sm font-bold uppercase text-emerald-700 block">Total Sesi Tes</span>
          <span className="text-lg font-extrabold text-emerald-900">{totalSessions} Sesi</span>
        </div>
      </div>

      {/* PERBANDINGAN ANTAR-SEKOLAH / PENGAWAS */}
      {(role === 'super_admin' || role === 'supervisor') && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-emerald-600" />
              <span>{role === 'super_admin' && barScope === 'supervisor' ? 'Perbandingan Antar-Pengawas' : 'Perbandingan Antar-Sekolah'}</span>
            </p>
            {role === 'super_admin' && supervisorRows.length > 0 && (
              <div className="inline-flex bg-slate-200/80 p-0.5 rounded-lg text-sm font-bold">
                <button type="button" onClick={() => setBarScope('school')} className={`px-2 py-1 rounded-md transition ${barScope === 'school' ? 'bg-white text-[#1868DB] shadow-2xs' : 'text-slate-600'}`}>Per Sekolah</button>
                <button type="button" onClick={() => setBarScope('supervisor')} className={`px-2 py-1 rounded-md transition ${barScope === 'supervisor' ? 'bg-white text-[#1868DB] shadow-2xs' : 'text-slate-600'}`}>Per Pengawas</button>
              </div>
            )}
          </div>
          {barItems.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">Belum ada entitas untuk dibandingkan pada filter ini.</p>
          ) : (
            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {barItems.map((item) => (
                <div key={item.id} className="bg-white p-2.5 rounded-xl border border-slate-200/80 space-y-1.5 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{item.label}</p>
                      <p className="text-sm text-slate-500 truncate">{item.sublabel}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="inline-block px-2 py-0.5 rounded-full bg-blue-50 text-[#1868DB] font-bold text-sm">{item.assessed}/{item.total} ({item.participationPct}%)</span>
                      <span className="block text-sm font-bold text-slate-600 mt-0.5">Skor: {item.avgScore !== null ? `${item.avgScore}%` : '-'}</span>
                    </div>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden flex">
                    <div className="h-full bg-[#1868DB] rounded-full transition-all" style={{ width: `${item.participationPct}%` }} title={`Partisipasi: ${item.participationPct}%`} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* REKAP PER PENGAWAS (KHUSUS ADMIN) */}
      {role === 'super_admin' && supervisorRows.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-extrabold text-slate-800 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#1868DB]" />
            <span>Ringkasan per Pengawas ({supervisorRows.length})</span>
          </p>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-sm">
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
                      <p className="text-sm text-slate-500">{sp.active_cycle_name}</p>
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
          <p className="text-sm font-extrabold text-slate-800 flex items-center gap-1.5">
            <School className="w-3.5 h-3.5 text-[#1868DB]" />
            <span>Rincian per Sekolah Binaan ({schoolRows.length})</span>
          </p>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-sm">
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
                        <p className="text-sm text-slate-500">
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
                      <td className="p-2.5 text-center font-mono text-sm text-slate-700">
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
          <p className="text-sm font-extrabold text-slate-800 flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-[#1868DB]" />
            <span>Laporan Per Kelas dalam Jadwal Uji ({classRows.length} Rombel)</span>
          </p>
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse text-sm">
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
                      <td className="p-2.5 text-center font-mono text-sm text-slate-700">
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
