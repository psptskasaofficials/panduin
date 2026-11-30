import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  FileSpreadsheet,
  Eye,
  X,
  CheckCircle2,
  XCircle,
  Sparkles,
  BookOpen,
  Calculator,
  Award
} from 'lucide-react';
import { supabase } from '../lib/supabase';

interface MonitoringAnalyticsViewProps {
  staffSession: any;
}

const LEVELS_ORDER = ['intervensi', 'level_0', 'level_1_2', 'cakap', 'mahir'] as const;

const LEVEL_META: Record<
  string,
  { label: string; barColor: string; badgeCls: string; desc: string }
> = {
  intervensi: {
    label: 'Intervensi',
    barColor: 'bg-rose-500',
    badgeCls: 'bg-rose-100 text-rose-700',
    desc: 'Penguatan prasyarat dasar & pendampingan intensif',
  },
  level_0: {
    label: 'Level 0',
    barColor: 'bg-orange-500',
    badgeCls: 'bg-orange-100 text-orange-700',
    desc: 'Penguasaan konsep inti bertahap',
  },
  level_1_2: {
    label: 'Level 1–2',
    barColor: 'bg-amber-400',
    badgeCls: 'bg-amber-100 text-amber-800',
    desc: 'Pemahaman inferensial & pembacaan data sederhana',
  },
  cakap: {
    label: 'Cakap',
    barColor: 'bg-emerald-500',
    badgeCls: 'bg-emerald-100 text-emerald-700',
    desc: 'Penalaran terstandar kompetensi TKA',
  },
  mahir: {
    label: 'Mahir',
    barColor: 'bg-[#1868DB]',
    badgeCls: 'bg-blue-100 text-blue-700',
    desc: 'Evaluasi mendalam & pemecahan masalah kompleks',
  },
};

export const MonitoringAnalyticsView: React.FC<MonitoringAnalyticsViewProps> = ({
  staffSession,
}) => {
  const { staff } = staffSession;
  const [loading, setLoading] = useState(false);
  const [mapelFilter, setMapelFilter] = useState<'bindo' | 'mtk'>('bindo');
  const [students, setStudents] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [drillLogs, setDrillLogs] = useState<any[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<any | null>(null);

  const loadMonitoringData = async () => {
    if (!staff?.id) return;
    setLoading(true);
    try {
      const { data, error } = await supabase.rpc('staff_get_monitoring_analytics', {
        p_staff_id: staff.id,
      });
      if (!error && data?.success) {
        setStudents(data.students || []);
        setSessions(data.sessions || []);
        setDrillLogs(data.drill_logs || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMonitoringData();
  }, [staff?.id]);

  const levelField = mapelFilter === 'bindo' ? 'active_level_bindo' : 'active_level_mtk';
  const mapelLabel = mapelFilter === 'bindo' ? 'Bahasa Indonesia' : 'Matematika';

  const totalStudents = students.length;
  const countsByLevel: Record<string, number> = {
    intervensi: 0,
    level_0: 0,
    level_1_2: 0,
    cakap: 0,
    mahir: 0,
  };

  students.forEach((st) => {
    const lv = st[levelField] || 'level_0';
    if (countsByLevel[lv] !== undefined) {
      countsByLevel[lv] += 1;
    } else {
      countsByLevel.level_0 += 1;
    }
  });

  const handleExportCsv = () => {
    const headers = [
      'NISN',
      'Nama Murid',
      'Kelas',
      'Sekolah',
      'Level Bahasa Indonesia',
      'Level Matematika',
      'Bintang Drill',
      'Total Latihan Drill',
    ];
    const rows = students.map((st) => [
      st.nisn,
      `"${(st.nama_siswa || '').replace(/"/g, '""')}"`,
      st.kelas || '-',
      `"${(st.nama_sekolah || '').replace(/"/g, '""')}"`,
      LEVEL_META[st.active_level_bindo || 'level_0']?.label || 'Level 0',
      LEVEL_META[st.active_level_mtk || 'level_0']?.label || 'Level 0',
      st.drill_stars || 0,
      st.drill_attempts || 0,
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Rekap_Pemetaan_TKA_${mapelLabel.replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getStudentSessions = (studentId: string) =>
    sessions.filter((s) => s.student_id === studentId);

  const getStudentDrills = (studentId: string) =>
    drillLogs.filter((d) => d.student_id === studentId);

  const selectedStudentSessions = selectedStudent
    ? getStudentSessions(selectedStudent.id)
    : [];
  const selectedLatestAnalysis =
    selectedStudentSessions.find(
      (s) => s?.cognitive_analysis && Object.keys(s.cognitive_analysis).length > 0
    )?.cognitive_analysis || null;

  return (
    <div className="space-y-5">
      {/* PANEL GRAFIK SEBARAN 5 LEVEL */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#1868DB]" />
              <span>Grafik Sebaran 5 Level Kesiapan Murid ({mapelLabel})</span>
            </h3>
            <p className="text-xs text-slate-500">
              Rekapitulasi real-time berdasarkan hasil tes diagnosis resmi &amp; pembaruan capaian
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setMapelFilter('bindo')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  mapelFilter === 'bindo'
                    ? 'bg-white text-[#1868DB] shadow-2xs'
                    : 'text-slate-600'
                }`}
              >
                B. Indonesia
              </button>
              <button
                type="button"
                onClick={() => setMapelFilter('mtk')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  mapelFilter === 'mtk'
                    ? 'bg-white text-[#1868DB] shadow-2xs'
                    : 'text-slate-600'
                }`}
              >
                Matematika
              </button>
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="space-y-3.5">
          {LEVELS_ORDER.map((lvKey) => {
            const meta = LEVEL_META[lvKey];
            const count = countsByLevel[lvKey] || 0;
            const pct = totalStudents > 0 ? Math.round((count / totalStudents) * 100) : 0;

            return (
              <div key={lvKey} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full font-extrabold text-[11px] ${meta.badgeCls}`}>
                      {meta.label}
                    </span>
                    <span className="text-slate-500 hidden sm:inline">{meta.desc}</span>
                  </div>
                  <span className="font-bold text-slate-800">
                    {count} Murid ({pct}%)
                  </span>
                </div>
                <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${meta.barColor} rounded-full transition-all duration-300`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* TABEL DAFTAR MURID & TOMBOL LAPORAN DETAIL */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-slate-900">
              Laporan Hasil Tes Diagnosis &amp; Latihan Drill per Murid ({totalStudents})
            </h3>
            <p className="text-xs text-slate-500">
              Klik "Laporan Detail" untuk melihat analisis kognitif lengkap, rincian elemen, dan butir jawaban murid
            </p>
          </div>
          {loading && <span className="text-xs text-slate-400">Memuat...</span>}
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <th className="p-3 font-bold">Nama Murid &amp; NISN</th>
                <th className="p-3 font-bold">Level B. Indo</th>
                <th className="p-3 font-bold">Level Mat</th>
                <th className="p-3 font-bold">Drill &amp; Bintang</th>
                <th className="p-3 font-bold text-right">Analisis Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-6 text-center text-slate-400">
                    Belum ada data murid pada cakupan akun ini.
                  </td>
                </tr>
              ) : (
                students.map((st) => {
                  const bIndo = LEVEL_META[st.active_level_bindo || 'level_0'] || LEVEL_META.level_0;
                  const bMtk = LEVEL_META[st.active_level_mtk || 'level_0'] || LEVEL_META.level_0;
                  const stSessions = getStudentSessions(st.id);

                  return (
                    <tr key={st.id} className="hover:bg-slate-50">
                      <td className="p-3">
                        <p className="font-bold text-slate-900">{st.nama_siswa}</p>
                        <p className="text-[11px] font-mono text-slate-500">
                          NISN: {st.nisn} • Kls {st.kelas || '-'}
                          {st.nama_sekolah ? ` • ${st.nama_sekolah}` : ''}
                        </p>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${bIndo.badgeCls}`}>
                          {bIndo.label}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${bMtk.badgeCls}`}>
                          {bMtk.label}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className="font-bold text-amber-700">★ {st.drill_stars || 0}</span>
                        <span className="text-[11px] text-slate-500 block">
                          {st.drill_attempts || 0} latihan • {stSessions.length} tes resmi
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedStudent(st)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#1868DB] font-bold text-[11px]"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Laporan Detail</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL LAPORAN DETAIL & ANALISIS KOGNITIF GURU */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl max-h-[88vh] rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <div>
                <h3 className="font-extrabold text-sm text-slate-900">
                  Analisis Kognitif Detail — {selectedStudent.nama_siswa}
                </h3>
                <p className="text-[11px] text-slate-500">
                  NISN: {selectedStudent.nisn} • Kelas {selectedStudent.kelas || '-'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50">
                  <span className="text-[11px] text-slate-500 flex items-center gap-1">
                    <BookOpen className="w-3.5 h-3.5 text-[#1868DB]" /> Bahasa Indonesia
                  </span>
                  <p className="font-extrabold text-sm text-slate-900 mt-1">
                    {LEVEL_META[selectedStudent.active_level_bindo || 'level_0']?.label}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50">
                  <span className="text-[11px] text-slate-500 flex items-center gap-1">
                    <Calculator className="w-3.5 h-3.5 text-[#1868DB]" /> Matematika
                  </span>
                  <p className="font-extrabold text-sm text-slate-900 mt-1">
                    {LEVEL_META[selectedStudent.active_level_mtk || 'level_0']?.label}
                  </p>
                </div>
              </div>

              {/* Blok Analisis Kognitif Detail untuk Guru */}
              {selectedLatestAnalysis && (
                <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-xs text-[#1868DB] flex items-center gap-1.5">
                      <Award className="w-4 h-4" /> Diagnosis &amp; Rekomendasi Pedagogis Guru
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-white text-[#1868DB] font-bold text-[10px]">
                      {selectedLatestAnalysis.group_recommendation}
                    </span>
                  </div>
                  <p className="text-slate-800 leading-relaxed">
                    {selectedLatestAnalysis.teacher_detail}
                  </p>

                  {Array.isArray(selectedLatestAnalysis.domain_breakdown) &&
                    selectedLatestAnalysis.domain_breakdown.length > 0 && (
                      <div className="pt-1 flex flex-wrap gap-2">
                        {selectedLatestAnalysis.domain_breakdown.map((d: any, i: number) => (
                          <span
                            key={i}
                            className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-[11px] font-bold text-slate-800"
                          >
                            {d.elemen}: {d.benar}/{d.total} ({d.persen}%)
                          </span>
                        ))}
                      </div>
                    )}
                </div>
              )}

              <div className="space-y-2.5">
                <h4 className="font-extrabold text-slate-800">
                  Riwayat Tes Diagnosis Resmi ({selectedStudentSessions.length})
                </h4>
                {selectedStudentSessions.length === 0 ? (
                  <p className="text-slate-400 italic">Belum ada sesi tes resmi yang dikerjakan.</p>
                ) : (
                  selectedStudentSessions.map((ses: any) => {
                    const lvMeta = LEVEL_META[ses.determined_level] || LEVEL_META.level_0;
                    const audit: any[] = Array.isArray(ses.answers_audit) ? ses.answers_audit : [];

                    return (
                      <div
                        key={ses.id}
                        className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="font-extrabold text-slate-900">{ses.mapel}</span>
                            <span className="text-[11px] text-slate-500 ml-2">
                              {new Date(ses.created_at).toLocaleString('id-ID')} • Token:{' '}
                              <span className="font-mono">{ses.token_code || '-'}</span>
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-700">
                              Ketepatan {ses.score_percentage}%
                            </span>
                            <span className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${lvMeta.badgeCls}`}>
                              {lvMeta.label}
                            </span>
                          </div>
                        </div>

                        {ses.cognitive_analysis?.teacher_detail && (
                          <p className="text-[11px] text-slate-700 bg-white p-2.5 rounded-lg border border-slate-200">
                            {ses.cognitive_analysis.teacher_detail}
                          </p>
                        )}

                        {audit.length > 0 && (
                          <div className="pt-1">
                            <p className="text-[11px] font-bold text-slate-600 mb-1.5">
                              Rekap Butir Soal ({audit.length} butir):
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                              {audit.map((item: any, idx: number) => (
                                <div
                                  key={idx}
                                  className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between text-[11px]"
                                >
                                  <span className="truncate pr-2 text-slate-700">
                                    <strong>#{item.no || idx + 1}</strong>{' '}
                                    {item.elemen ? `[${item.elemen}] ` : ''}
                                    {item.competency || 'Butir Soal'}
                                  </span>
                                  {item.is_correct ? (
                                    <span className="inline-flex items-center gap-0.5 text-emerald-700 font-bold shrink-0">
                                      <CheckCircle2 className="w-3.5 h-3.5" /> Benar
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-0.5 text-rose-600 font-bold shrink-0">
                                      <XCircle className="w-3.5 h-3.5" /> Perlu Latihan
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              <div className="space-y-2">
                <h4 className="font-extrabold text-slate-800 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                  <span>Aktivitas Latihan Drill Mandiri ({getStudentDrills(selectedStudent.id).length})</span>
                </h4>
                {getStudentDrills(selectedStudent.id).length === 0 ? (
                  <p className="text-slate-400 italic">Belum ada riwayat latihan drill.</p>
                ) : (
                  <div className="space-y-1.5">
                    {getStudentDrills(selectedStudent.id)
                      .slice(0, 10)
                      .map((dr: any) => (
                        <div
                          key={dr.id}
                          className="px-3 py-2 rounded-xl border border-slate-200 bg-white flex items-center justify-between text-[11px]"
                        >
                          <div>
                            <span className="font-bold text-slate-800">{dr.mapel}</span>
                            <span className="text-slate-500 ml-2">
                              Level: {LEVEL_META[dr.level_code]?.label || dr.level_code}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={dr.is_correct ? 'text-emerald-700 font-bold' : 'text-slate-500'}>
                              {dr.is_correct ? 'Benar' : 'Dicoba'}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 font-extrabold">
                              ★ +{dr.stars_earned || 0}
                            </span>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="px-4 py-2 rounded-xl bg-[#1868DB] text-white font-bold text-xs"
              >
                Tutup Laporan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
