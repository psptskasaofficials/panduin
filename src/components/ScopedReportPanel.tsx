import React, { useEffect, useState } from 'react';
import { BarChart3, RefreshCw, School, Users, AlertTriangle, Layers } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface LevelDist {
  intervensi?: number;
  level_0?: number;
  level_1_2?: number;
  cakap?: number;
  mahir?: number;
}

interface ScopedReportPanelProps {
  staffId: string;
  role: 'super_admin' | 'supervisor' | 'headmaster' | 'teacher' | string;
  cycleId?: string | null;
  supervisorId?: string | null;
  schoolId?: string | null;
  scheduleId?: string | null;
  title?: string;
  subtitle?: string;
  compact?: boolean;
}

function renderLevelPills(levels?: LevelDist) {
  const lv = levels || {};
  const items = [
    { key: 'intervensi', label: 'Int', val: Number(lv.intervensi || 0), cls: 'bg-rose-50 text-rose-700 border-rose-200' },
    { key: 'level_0', label: 'L0', val: Number(lv.level_0 || 0), cls: 'bg-orange-50 text-orange-700 border-orange-200' },
    { key: 'level_1_2', label: 'L1-2', val: Number(lv.level_1_2 || 0), cls: 'bg-amber-50 text-amber-800 border-amber-200' },
    { key: 'cakap', label: 'Ckp', val: Number(lv.cakap || 0), cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    { key: 'mahir', label: 'Mhr', val: Number(lv.mahir || 0), cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  ];
  return (
    <div className="flex flex-wrap gap-1 justify-center">
      {items.map((it) => (
        <span
          key={it.key}
          className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${it.cls}`}
          title={`${it.key}: ${it.val} sesi`}
        >
          {it.label}:{it.val}
        </span>
      ))}
    </div>
  );
}

/** Panel ringkas agregasi laporan berjenjang berbasis RPC staff_get_scoped_report. */
export const ScopedReportPanel: React.FC<ScopedReportPanelProps> = ({
  staffId,
  role,
  cycleId = null,
  supervisorId = null,
  schoolId = null,
  scheduleId = null,
  title,
  subtitle,
  compact = false,
}) => {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [report, setReport] = useState<any | null>(null);

  const loadReport = async () => {
    if (!staffId) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const { data, error } = await supabase.rpc('staff_get_scoped_report', {
        p_staff_id: staffId,
        p_cycle_id: cycleId || null,
        p_supervisor_id: supervisorId && supervisorId !== 'ALL' ? supervisorId : null,
        p_school_id: schoolId && schoolId !== 'ALL' ? schoolId : null,
        p_schedule_id: scheduleId || null,
      });
      if (error) throw error;
      if (!data?.success) {
        setErrorMsg(data?.message || 'Gagal memuat laporan teragregasi.');
      } else {
        setReport(data);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal memuat laporan teragregasi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [staffId, role, cycleId, supervisorId, schoolId, scheduleId]);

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
          <p className="text-[11px] text-slate-500 mt-0.5">
            {subtitle ||
              (role === 'headmaster' || role === 'teacher'
                ? `${meta.session_label || 'Jadwal Uji'} ${
                    meta.exam_date ? `• ${meta.exam_date}` : ''
                  }`
                : `${meta.cycle_name || 'Siklus Aktif'} ${
                    meta.start_date && meta.end_date
                      ? `(${meta.start_date} s.d. ${meta.end_date})`
                      : ''
                  }`)}
          </p>
        </div>

        <button
          type="button"
          onClick={loadReport}
          disabled={loading}
          className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Muat Ulang</span>
        </button>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
          {errorMsg}
        </div>
      )}

      {Number(meta.legacy_fallback_count || 0) > 0 && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            Termasuk <strong>{meta.legacy_fallback_count}</strong> sesi tes lama yang belum
            memiliki tautan langsung ke jadwal (ditampilkan otomatis melalui fallback siklus agar
            data historis tetap terbaca utuh).
          </span>
        </div>
      )}

      {/* KARTU METRIK RINGKAS */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
          <span className="text-[10px] font-bold uppercase text-slate-500 block">
            {role === 'headmaster' || role === 'teacher' ? 'Jumlah Kelas' : 'Sekolah Binaan'}
          </span>
          <span className="text-lg font-extrabold text-slate-900">
            {role === 'headmaster' || role === 'teacher' ? classRows.length : schoolRows.length}
          </span>
        </div>
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
          <span className="text-[10px] font-bold uppercase text-slate-500 block">Total Murid</span>
          <span className="text-lg font-extrabold text-slate-900">{totalStudents}</span>
        </div>
        <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200">
          <span className="text-[10px] font-bold uppercase text-blue-700 block">Sudah Tes TKA</span>
          <span className="text-lg font-extrabold text-blue-900">{totalAssessed} Murid</span>
        </div>
        <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
          <span className="text-[10px] font-bold uppercase text-emerald-700 block">Total Sesi Tes</span>
          <span className="text-lg font-extrabold text-emerald-900">{totalSessions} Sesi</span>
        </div>
      </div>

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
                      <p className="text-[10px] text-slate-500">{sp.active_cycle_name}</p>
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
                        <p className="text-[10px] text-slate-500">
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
                      <td className="p-2.5 text-center font-mono text-[11px] text-slate-700">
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
                  <th className="p-2.5 font-bold text-center">Sesi (BI / MTK / ING)</th>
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
                      <td className="p-2.5 text-center font-mono text-[11px] text-slate-700">
                        {cl.sessions_count} ({cl.bindo_count}/{cl.mtk_count}/{cl.bing_count})
                        {Number(cl.legacy_sessions_count || 0) > 0 && (
                          <span className="block text-[9px] text-amber-700">
                            +{cl.legacy_sessions_count} fallback lama
                          </span>
                        )}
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
