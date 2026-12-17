import React, { useMemo, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { toUserFacingError } from '../lib/userFacingErrors';

interface Props {
  staffSession: any;
  role: 'super_admin' | 'supervisor';
  schools: any[];
  supervisors: any[];
}

export const ExamRecoveryAdminPanel: React.FC<Props> = ({ staffSession, role, schools, supervisors }) => {
  const [query, setQuery] = useState('');
  const [supervisorId, setSupervisorId] = useState('');
  const [schoolId, setSchoolId] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const scopedSchools = useMemo(() => schools.filter((school) =>
    role === 'supervisor'
      ? school.supervisor_id === staffSession?.staff?.id
      : (!supervisorId || school.supervisor_id === supervisorId)
  ), [schools, role, supervisorId, staffSession?.staff?.id]);

  const search = async () => {
    const clean = query.trim();
    if (clean.length < 3) {
      setSearched(false);
      setResults([]);
      setMessage({ ok: false, text: 'Masukkan minimal 3 karakter nama atau NISN.' });
      return;
    }
    setLoading(true);
    setSearched(true);
    setMessage(null);
    try {
      const { data, error } = await supabase.rpc('staff_search_exam_recovery_secure', {
        p_session_token: staffSession?.session_token,
        p_query: clean,
        p_supervisor_id: role === 'supervisor' ? staffSession?.staff?.id : (supervisorId || null),
        p_school_id: schoolId || null,
        p_limit: 30,
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.message || 'Pencarian gagal.');
      setResults(data.results || []);
    } catch (error: any) {
      setResults([]);
      setMessage({ ok: false, text: toUserFacingError(error, 'Tidak dapat mencari data murid.') });
    } finally {
      setLoading(false);
    }
  };

  const reset = async (item: any) => {
    const approved = window.confirm(
      'Pulihkan sesi ' + item.nama_siswa + ' (' + item.nisn + ') dari ' + item.nama_sekolah +
      '? Sesi lama dinonaktifkan, progres tersimpan tetap dipertahankan. Hasil final tidak dapat direset.'
    );
    if (!approved) return;
    const key = item.student_id + ':' + item.token_id;
    setBusyId(key);
    setMessage(null);
    try {
      const { data, error } = await supabase.rpc('staff_reset_exam_session_secure', {
        p_session_token: staffSession?.session_token,
        p_student_id: item.student_id,
        p_token_id: item.token_id,
        p_reason: role === 'super_admin' ? 'Pemulihan lintas sekolah oleh Admin' : 'Pemulihan sekolah binaan oleh Korwil',
      });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.message || 'Reset sesi gagal.');
      setMessage({ ok: true, text: data.message || 'Sesi berhasil dipulihkan.' });
      await search();
    } catch (error: any) {
      setMessage({ ok: false, text: toUserFacingError(error, 'Gagal memulihkan sesi.') });
    } finally {
      setBusyId('');
    }
  };

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
        <div>
          <h3 className="font-extrabold text-sm text-slate-900">Pencarian & Pemulihan Sesi Lintas Sekolah</h3>
          <p className="mt-1 text-xs text-slate-600">
            {role === 'super_admin'
              ? 'Admin dapat mencari seluruh sekolah atau mempersempit pencarian berdasarkan Korwil dan sekolah.'
              : 'Pencarian dibatasi otomatis pada sekolah binaan wilayah Anda.'}
            {' '}Hasil hanya ditampilkan setelah pencarian.
          </p>
        </div>
        {role === 'super_admin' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="text-xs font-semibold text-slate-700">
              Wilayah / Korwil
              <select value={supervisorId} onChange={(e) => { setSupervisorId(e.target.value); setSchoolId(''); setResults([]); setSearched(false); }} className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-2.5">
                <option value="">Semua wilayah</option>
                {supervisors.map((item) => <option key={item.id} value={item.id}>{item.nama_lengkap || item.jabatan || 'Korwil'}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-700">
              Sekolah
              <select value={schoolId} onChange={(e) => { setSchoolId(e.target.value); setResults([]); setSearched(false); }} className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-2.5">
                <option value="">Semua sekolah</option>
                {scopedSchools.map((item) => <option key={item.id} value={item.id}>{item.nama_sekolah} · {item.npsn}</option>)}
              </select>
            </label>
          </div>
        )}
        <form onSubmit={(e) => { e.preventDefault(); void search(); }} className="flex flex-col sm:flex-row gap-2">
          <input value={query} onChange={(e) => { setQuery(e.target.value); setResults([]); setSearched(false); }} placeholder="Nama murid atau NISN (min. 3 karakter)" className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2.5 text-sm" />
          <button type="submit" disabled={loading || query.trim().length < 3} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50">
            <Search className="h-4 w-4" />{loading ? 'Mencari…' : 'Cari Murid'}
          </button>
        </form>
        {role === 'supervisor' && (
          <label className="block text-xs font-semibold text-slate-700">
            Sekolah binaan (opsional)
            <select value={schoolId} onChange={(e) => { setSchoolId(e.target.value); setResults([]); setSearched(false); }} className="mt-1 w-full rounded-xl border border-slate-300 bg-white p-2.5">
              <option value="">Semua sekolah binaan</option>
              {scopedSchools.map((item) => <option key={item.id} value={item.id}>{item.nama_sekolah} · {item.npsn}</option>)}
            </select>
          </label>
        )}
      </div>
      {message && <p role={message.ok ? 'status' : 'alert'} className={`rounded-xl p-3 text-xs ${message.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>{message.text}</p>}
      {searched && !loading && (results.length === 0
        ? <p className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600">Tidak ada data yang cocok dengan pencarian ini.</p>
        : <div className="space-y-2">
          {results.map((item) => {
            const status = item.work_status || 'not_started';
            const final = status === 'submitted' || status === 'completed_auto';
            const resetAllowed = !final && status !== 'needs_review' && (status === 'in_progress' || status === 'interrupted');
            const key = item.student_id + ':' + item.token_id;
            const label = status === 'completed_auto' ? 'Selesai otomatis karena waktu habis'
              : status === 'needs_review' ? 'Perlu pemeriksaan'
              : final ? 'Selesai'
              : status === 'in_progress' ? 'Sedang mengerjakan'
              : status === 'interrupted' ? 'Perlu pemulihan' : 'Belum mulai';
            return <article key={key} className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900">{item.nama_siswa}</p>
                  <p className="text-xs text-slate-500">NISN {item.nisn} · Kelas {item.kelas || '-'}</p>
                  <p className="mt-1 text-xs font-semibold text-slate-700">{item.nama_sekolah} · {item.npsn}</p>
                  <p className="text-xs text-slate-600">{item.mapel} · {item.session_label || item.token_label || 'Sesi ujian'}</p>
                  <p className="text-[11px] text-slate-500">Token {item.token_code}{item.exam_date ? ' · ' + new Date(item.exam_date + 'T00:00:00').toLocaleDateString('id-ID') : ''}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${final ? 'bg-emerald-100 text-emerald-700' : status === 'needs_review' ? 'bg-rose-100 text-rose-700' : status === 'in_progress' ? 'bg-blue-100 text-blue-700' : status === 'interrupted' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'}`}>{label}</span>
                  {resetAllowed && <button type="button" disabled={!!busyId} onClick={() => void reset(item)} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 disabled:opacity-50"><RefreshCw className="h-3.5 w-3.5" />{busyId === key ? 'Memulihkan…' : 'Pulihkan Sesi'}</button>}
                </div>
              </div>
              {!final && <p className="mt-2 text-[11px] text-slate-500">Progres tersimpan: {item.answered_count || 0} jawaban{item.progress_updated_at ? ' · terakhir ' + new Date(item.progress_updated_at).toLocaleString('id-ID') : ''}</p>}
              {final && <p className="mt-2 text-[11px] text-emerald-700">{status === 'completed_auto' ? 'Hasil difinalisasi otomatis karena waktu habis.' : 'Hasil sudah final.'} Pemulihan dinonaktifkan.</p>}
            </article>;
          })}
        </div>
      )}
    </section>
  );
};
