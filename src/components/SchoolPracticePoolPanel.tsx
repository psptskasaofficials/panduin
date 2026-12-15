import React, { useCallback, useEffect, useState } from "react";
import { RefreshCw, ShieldAlert, CheckCircle2 } from "lucide-react";
import { supabase } from "../lib/supabase";
import { toUserFacingError } from "../lib/userFacingErrors";

type PracticeQuestion = {
  id: string;
  author_name: string;
  jenjang: string;
  mapel: string;
  question_payload: any;
  school_review_note?: string | null;
  school_reviewed_at?: string | null;
  created_at: string;
};

type Props = { staffSessionToken: string };

export const SchoolPracticePoolPanel: React.FC<Props> = ({ staffSessionToken }) => {
  const [items, setItems] = useState<PracticeQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("panduin-api", {
        body: { action: "staff_list_school_practice_questions", staffSessionToken },
      });
      if (invokeError) throw invokeError;
      if (!data?.success) throw new Error(data?.message || "Soal Mandiri belum dapat dimuat.");
      setItems(data.items || []);
    } catch (err) {
      setError(toUserFacingError(err, "Daftar Soal Mandiri gagal dimuat."));
    } finally {
      setLoading(false);
    }
  }, [staffSessionToken]);

  useEffect(() => { void load(); }, [load]);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-sm text-slate-900">Soal Mandiri Sekolah</h3>
          <p className="mt-1 text-xs text-slate-500">Daftar soal kiriman Guru yang telah disetujui Kepala Sekolah dan tersedia untuk latihan mandiri sekolah.</p>
        </div>
        <button type="button" onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold disabled:opacity-50">
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Muat ulang
        </button>
      </header>
      {error && <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"><ShieldAlert size={15} />{error}</div>}
      <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-100 p-3 text-xs text-emerald-800">
        <CheckCircle2 size={16} /><span>Hanya soal berstatus disetujui KS yang ditampilkan. Soal tetap privat untuk sekolah ini.</span>
      </div>
      {loading ? <p className="py-8 text-center text-xs text-slate-500">Memuat soal mandiri…</p> : items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">Belum ada soal yang disetujui KS. Soal akan muncul di sini setelah Guru mengirimkan soal dan KS menyetujuinya.</p>
      ) : (
        <div className="space-y-3">
          <p className="text-xs font-bold text-slate-700">{items.length} soal tersedia untuk bank privat sekolah</p>
          {items.map((item, index) => {
            const q = item.question_payload || {};
            return <article key={item.id} className="rounded-xl border border-slate-200 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <strong>{item.jenjang} • {item.mapel}</strong>
                <span className="rounded-full bg-emerald-50 px-2 py-1 font-bold text-emerald-700">Disetujui KS</span>
              </div>
              <p className="text-sm font-semibold whitespace-pre-wrap">{index + 1}. {q.questionText || q.question_text || "Isi soal tidak tersedia."}</p>
              {Array.isArray(q.options) && <ol className="list-[upper-alpha] pl-5 text-xs space-y-1">{q.options.map((option: string, i: number) => <li key={i}>{option}</li>)}</ol>}
              <p className="text-[11px] text-slate-500">Penyusun: {item.author_name}{item.school_reviewed_at ? " • Disetujui: " + new Date(item.school_reviewed_at).toLocaleDateString("id-ID") : ""}</p>
            </article>;
          })}
        </div>
      )}
    </section>
  );
};
