import { useEffect, useMemo, useState } from 'react';
import { History, RefreshCw, ChevronDown, ChevronUp, CalendarDays, BookOpenCheck, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';

type ExamHistoryEntry = {
  id: string;
  origin: 'V1' | 'V1.2';
  is_historical: boolean;
  mapel?: string | null;
  jenjang?: string | null;
  completed_at?: string | null;
  submitted_at?: string | null;
  started_at?: string | null;
  score_percentage?: number | null;
  diagnosed_level?: string | null;
  determined_level?: string | null;
  answers_detail?: any[];
  result?: Record<string, any> | null;
  source_school_name?: string | null;
  source_class?: string | null;
};

type HistoryPayload = {
  success?: boolean;
  message?: string;
  legacy_history?: ExamHistoryEntry[];
  current_history?: ExamHistoryEntry[];
  counts?: { legacy?: number; current?: number };
};

function formatDate(value?: string | null) {
  if (!value) return 'Tanggal tidak tersedia';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Tanggal tidak tersedia' : date.toLocaleString('id-ID', {
    dateStyle: 'medium', timeStyle: 'short',
  });
}

export function StudentExamHistory({ studentSessionToken }: { studentSessionToken: string | null }) {
  const [payload, setPayload] = useState<HistoryPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const loadHistory = async (isRefresh = false) => {
    if (!studentSessionToken) {
      setError('Sesi murid tidak tersedia. Silakan keluar lalu masuk kembali.');
      setLoading(false);
      return;
    }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const { data, error: rpcError } = await supabase.rpc('student_get_exam_history', {
        p_student_session_token: studentSessionToken,
      });
      if (rpcError) throw rpcError;
      if (!data?.success) throw new Error(data?.message || 'Riwayat ujian belum dapat dimuat.');
      setPayload(data as HistoryPayload);
      setPage(1);
      setSelectedKey(null);
    } catch (err: any) {
      setError(err?.message || 'Terjadi kendala saat memuat riwayat ujian.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    void loadHistory();
    // A new token means a different authenticated student session.
  }, [studentSessionToken]);

  const entries = useMemo(() => [
    ...(payload?.legacy_history || []),
    ...(payload?.current_history || []),
  ].sort((a, b) => {
    const aDate = new Date(a.completed_at || a.submitted_at || a.started_at || 0).getTime();
    const bDate = new Date(b.completed_at || b.submitted_at || b.started_at || 0).getTime();
    return bDate - aDate;
  }), [payload]);

  const totalPages = Math.max(1, Math.ceil(entries.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageEntries = entries.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <section className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-2xs">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-slate-900">
              <History className="w-5 h-5 text-[#1868DB]" />
              <h2 className="font-extrabold text-base">Riwayat Ujian</h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">Rekam hasil ujian yang telah diselesaikan. Riwayat latihan drill ditampilkan terpisah.</p>
          </div>
          <button type="button" onClick={() => void loadHistory(true)} disabled={loading || refreshing}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Muat ulang
          </button>
        </div>
        {payload && (
          <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 p-3">
            <p className="text-[11px] text-slate-600 font-semibold">Total ujian selesai</p>
            <p className="text-xl font-extrabold text-slate-900 tabular-nums">{entries.length}</p>
          </div>
        )}
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-sm text-slate-500">Memuat riwayat ujian...</div>
      ) : error ? (
        <div role="alert" className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-sm text-rose-800 flex gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" /> <span>{error}</span>
        </div>
      ) : entries.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-7 text-center">
          <BookOpenCheck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="font-bold text-slate-800 text-sm">Belum ada riwayat ujian yang selesai.</p>
          <p className="text-xs text-slate-500 mt-1">Hasil ujian akan muncul di sini setelah dikumpulkan.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1 text-xs text-slate-500"><span>Menampilkan {Math.min((safePage - 1) * pageSize + 1, entries.length)}–{Math.min(safePage * pageSize, entries.length)} dari {entries.length} riwayat</span><span>Terbaru lebih dahulu</span></div>
          {pageEntries.map((entry) => {
            const key = `${entry.origin}:${entry.id}`;
            const open = selectedKey === key;
            const answers = Array.isArray(entry.answers_detail) ? entry.answers_detail : [];
            const correct = answers.filter((item: any) => item?.is_correct === true).length;
            const score = Number(entry.score_percentage);
            const date = entry.completed_at || entry.submitted_at || entry.started_at;
            return (
              <article key={key} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <button type="button" onClick={() => setSelectedKey(open ? null : key)}
                  aria-expanded={open}
                  className="w-full text-left p-4 flex items-center justify-between gap-3 hover:bg-slate-50">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-xs font-bold text-slate-900">{entry.mapel || 'Mata pelajaran'}</span>
                    </div>
                    <p className="text-xs text-slate-500 flex items-center gap-1"><CalendarDays className="w-3 h-3" />{formatDate(date)}</p>
                    <p className="text-[11px] text-slate-500 mt-1">{entry.jenjang || ''}{entry.source_class ? ` • Kelas ${entry.source_class}` : ''}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-extrabold text-lg text-slate-900 tabular-nums">{Number.isFinite(score) ? `${score}%` : '—'}</p>
                    <span className="text-[10px] text-slate-500">{open ? 'Tutup detail' : 'Lihat detail'}</span>
                    {open ? <ChevronUp className="w-4 h-4 ml-auto text-slate-400" /> : <ChevronDown className="w-4 h-4 ml-auto text-slate-400" />}
                  </div>
                </button>
                {open && (
                  <div className="border-t border-slate-100 p-4 space-y-3">
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-xl bg-slate-50 p-3"><p className="text-slate-500">Level hasil</p><p className="font-bold text-slate-800 mt-1">{entry.determined_level || entry.diagnosed_level || 'Belum tersedia'}</p></div>
                      <div className="rounded-xl bg-slate-50 p-3"><p className="text-slate-500">Butir terekam</p><p className="font-bold text-slate-800 mt-1">{answers.length || '—'}</p></div>
                    </div>
                    {answers.length > 0 && (
                      <div className="space-y-2">
                        <h3 className="text-xs font-extrabold text-slate-800">Ringkasan jawaban per butir</h3>
                        <p className="text-[11px] text-slate-500">{correct} dari {answers.length} butir tercatat benar. Jawaban asli dipertahankan; label opsi tidak ditebak bila data sumber tidak menyimpannya.</p>
                        <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
                          {answers.map((item: any, index: number) => (
                            <div key={`${key}-${index}`} className="rounded-xl border border-slate-100 p-3 flex items-start gap-3">
                              <span className="w-7 h-7 shrink-0 rounded-lg bg-slate-100 flex items-center justify-center text-xs font-extrabold text-slate-700">{item?.no ?? index + 1}</span>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-slate-800">{item?.competency || item?.sub_elemen || item?.elemen || 'Kompetensi tidak tercatat'}</p>
                                {item?.sub_elemen && item?.competency && <p className="text-[11px] text-slate-500 mt-0.5">{item.sub_elemen}</p>}
                              </div>
                              <span className={`text-[10px] font-bold shrink-0 ${item?.is_correct === true ? 'text-emerald-700' : item?.is_correct === false ? 'text-rose-700' : 'text-slate-500'}`}>{item?.is_correct === true ? 'Benar' : item?.is_correct === false ? 'Belum tepat' : 'Tidak tercatat'}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
          {totalPages > 1 && (
            <nav aria-label="Navigasi halaman riwayat ujian" className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3">
              <button type="button" onClick={() => { setPage((current) => Math.max(1, current - 1)); setSelectedKey(null); }} disabled={safePage <= 1} className="min-h-[42px] rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-700 disabled:opacity-40">Sebelumnya</button>
              <span className="text-xs font-semibold text-slate-600 tabular-nums">Halaman {safePage} dari {totalPages}</span>
              <button type="button" onClick={() => { setPage((current) => Math.min(totalPages, current + 1)); setSelectedKey(null); }} disabled={safePage >= totalPages} className="min-h-[42px] rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-700 disabled:opacity-40">Berikutnya</button>
            </nav>
          )}
        </div>
      )}
    </section>
  );
}
