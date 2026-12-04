import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, RefreshCw } from 'lucide-react';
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
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 10;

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

  // Monitoring hanya menampilkan sesi token yang benar-benar sudah dimulai dan belum selesai.
  const liveStudents = useMemo(
    () => students.filter((s) => s.status === 'aktif' || s.status === 'terputus'),
    [students]
  );
  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return liveStudents.filter((s) => {
      if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
      if (!q) return true;
      return [s.nama_siswa, s.nisn, s.nama_sekolah, s.kelas, s.mapel]
        .some((value) => String(value || '').toLowerCase().includes(q));
    });
  }, [liveStudents, search, statusFilter]);
  const pageCount = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pagedStudents = filteredStudents.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const counts = liveStudents.reduce((acc: Record<string, number>, s) => {
    acc[s.status] = (acc[s.status] || 0) + 1;
    return acc;
  }, {});

  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900 flex items-center gap-2"><Activity className="w-4 h-4 text-[#1868DB]" /> Pemantauan Ujian Berlangsung</h3>
          <p className="text-xs text-slate-500 mt-1">Hanya sesi token yang sudah dimulai dan belum selesai. Status diperbarui otomatis setiap 15 detik.</p>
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
      <div className="flex flex-wrap gap-2">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Cari murid, NISN, sekolah, kelas..." className="flex-1 min-w-[220px] rounded-xl border border-slate-200 px-3 py-2 text-xs" />
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="rounded-xl border border-slate-200 px-3 py-2 text-xs bg-white">
          <option value="ALL">Semua status aktif</option>
          <option value="aktif">Sedang mengerjakan</option>
          <option value="terputus">Koneksi terputus</option>
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[620px]">
          <thead><tr className="border-b text-slate-500"><th className="py-2 pr-3">Siswa</th><th className="py-2 pr-3">Sekolah / Kelas</th><th className="py-2 pr-3">Mata uji</th><th className="py-2 pr-3">Status</th><th className="py-2">Aktivitas terakhir</th></tr></thead>
          <tbody>
            {pagedStudents.map((s) => {
              const status = STATUS[s.status] || STATUS.belum_mulai;
              return <tr key={s.student_id} className="border-b last:border-0">
                <td className="py-3 pr-3"><div className="font-bold text-slate-800">{s.nama_siswa}</div><div className="text-[10px] text-slate-500">{s.nisn}</div></td>
                <td className="py-3 pr-3"><div>{s.nama_sekolah}</div><div className="text-[10px] text-slate-500">Kelas {s.kelas}</div></td>
                <td className="py-3 pr-3">{s.mapel || '—'}</td>
                <td className="py-3 pr-3"><span className={`inline-flex rounded-full px-2 py-1 font-bold ${status.cls}`}>{status.label}</span></td>
                <td className="py-3 text-slate-500">{s.last_seen_at ? new Date(s.last_seen_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—'}</td>
              </tr>;
            })}
            {!loading && filteredStudents.length === 0 && <tr><td colSpan={5} className="py-8 text-center text-slate-500">Tidak ada sesi ujian aktif yang cocok dengan filter.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between gap-3 text-[11px]">
        <p className="text-slate-400">Menampilkan {filteredStudents.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, filteredStudents.length)} dari {filteredStudents.length} sesi aktif</p>
        <div className="flex items-center gap-2">
          <button type="button" disabled={currentPage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="px-3 py-1.5 rounded-lg border disabled:opacity-40">Sebelumnya</button>
          <span className="font-bold">{currentPage}/{pageCount}</span>
          <button type="button" disabled={currentPage >= pageCount} onClick={() => setPage((p) => Math.min(pageCount, p + 1))} className="px-3 py-1.5 rounded-lg border disabled:opacity-40">Berikutnya</button>
        </div>
      </div>
      <p className="text-[10px] text-slate-400">Pembaruan terakhir: {refreshedAt ? new Date(refreshedAt).toLocaleTimeString('id-ID') : '—'}</p>
    </section>
  );
};
