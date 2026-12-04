import React, { useCallback, useEffect, useState } from 'react';
import { Activity, Clock3, RefreshCw, Wifi, WifiOff, CheckCircle2, Circle } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Props { staffSession: any }

const STATUS: Record<string, { label: string; cls: string }> = {
  aktif: { label: 'Sedang mengerjakan', cls: 'bg-emerald-100 text-emerald-700' },
  terputus: { label: 'Koneksi terputus', cls: 'bg-amber-100 text-amber-800' },
  selesai: { label: 'Selesai', cls: 'bg-blue-100 text-blue-700' },
  belum_mulai: { label: 'Belum mulai', cls: 'bg-slate-100 text-slate-600' },
};

export const LiveExamMonitoringView: React.FC<Props> = ({ staffSession }) => {
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshedAt, setRefreshedAt] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const token = staffSession?.sessionToken;
    if (!token) {
      setError('Sesi staf belum tervalidasi. Silakan keluar lalu masuk kembali.');
      setLoading(false);
      return;
    }
    try {
      const { data, error: rpcError } = await supabase.rpc('staff_get_live_exam_monitoring', {
        p_session_token: token,
      });
      if (rpcError) throw rpcError;
      if (!data?.success) throw new Error(data?.message || 'Tidak dapat memuat monitoring ujian.');
      setStudents(data.students || []);
      setRefreshedAt(data.refreshed_at || new Date().toISOString());
      setError('');
    } catch (err: any) {
      setError(err?.message || 'Gagal memperbarui monitoring.');
    } finally {
      setLoading(false);
    }
  }, [staffSession?.sessionToken]);

  useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, 15000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const counts = students.reduce((acc: Record<string, number>, s) => {
    acc[s.status] = (acc[s.status] || 0) + 1;
    return acc;
  }, {});

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900 flex items-center gap-2"><Activity className="w-4 h-4 text-[#1868DB]" /> Pemantauan Ujian Berlangsung</h3>
          <p className="text-xs text-slate-500 mt-1">Status diperbarui otomatis setiap 15 detik. Siswa dianggap aktif jika heartbeat diterima dalam 90 detik terakhir.</p>
        </div>
        <button onClick={refresh} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-50">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Perbarui
        </button>
      </div>
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {[
          ['Sedang mengerjakan', counts.aktif || 0, 'text-emerald-700'],
          ['Koneksi terputus', counts.terputus || 0, 'text-amber-700'],
          ['Selesai', counts.selesai || 0, 'text-blue-700'],
          ['Belum mulai', counts.belum_mulai || 0, 'text-slate-600'],
        ].map(([label, count, color]) => (
          <div key={String(label)} className="rounded-xl bg-slate-50 border border-slate-100 p-3">
            <p className="text-[11px] text-slate-500">{label}</p>
            <p className={`text-xl font-black ${color}`}>{count}</p>
          </div>
        ))}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[620px]">
          <thead><tr className="border-b text-slate-500"><th className="py-2 pr-3">Siswa</th><th className="py-2 pr-3">Sekolah / Kelas</th><th className="py-2 pr-3">Mata uji</th><th className="py-2 pr-3">Status</th><th className="py-2">Aktivitas terakhir</th></tr></thead>
          <tbody>
            {students.map((s) => {
              const status = STATUS[s.status] || STATUS.belum_mulai;
              return <tr key={s.student_id} className="border-b last:border-0">
                <td className="py-3 pr-3"><div className="font-bold text-slate-800">{s.nama_siswa}</div><div className="text-[10px] text-slate-500">{s.nisn}</div></td>
                <td className="py-3 pr-3"><div>{s.nama_sekolah}</div><div className="text-[10px] text-slate-500">Kelas {s.kelas}</div></td>
                <td className="py-3 pr-3">{s.mapel || '—'}</td>
                <td className="py-3 pr-3"><span className={`inline-flex rounded-full px-2 py-1 font-bold ${status.cls}`}>{status.label}</span></td>
                <td className="py-3 text-slate-500">{s.last_seen_at ? new Date(s.last_seen_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—'}</td>
              </tr>;
            })}
            {!loading && students.length === 0 && <tr><td colSpan={5} className="py-8 text-center text-slate-500">Belum ada data siswa dalam cakupan akun ini.</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="text-[10px] text-slate-400">Pembaruan terakhir: {refreshedAt ? new Date(refreshedAt).toLocaleTimeString('id-ID') : '—'}</p>
    </section>
  );
};
