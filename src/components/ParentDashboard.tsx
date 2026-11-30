import React, { useState } from 'react';
import {
  BookOpen,
  Calculator,
  CheckCircle2,
  Send,
  ShieldAlert,
  Sparkles,
  MessageSquareHeart,
  Clock,
  Award,
  Lightbulb,
  Target
} from 'lucide-react';
import { supabase } from '../lib/supabase';

interface ParentDashboardProps {
  parentSession: any;
  accessCredentials: {
    nisn: string;
    accessCode: string;
  };
  onRefreshSession: (updatedData: any) => void;
}

const LEVEL_BADGE: Record<string, { label: string; desc: string; cls: string }> = {
  intervensi: {
    label: 'Intervensi',
    desc: 'Penguatan prasyarat dasar & pendampingan intensif',
    cls: 'bg-rose-100 text-rose-700',
  },
  level_0: {
    label: 'Level 0',
    desc: 'Penguasaan konsep inti bertahap',
    cls: 'bg-orange-100 text-orange-700',
  },
  level_1_2: {
    label: 'Level 1–2',
    desc: 'Pemahaman inferensial & pembacaan data sederhana',
    cls: 'bg-amber-100 text-amber-800',
  },
  cakap: {
    label: 'Cakap',
    desc: 'Penalaran terstandar kompetensi TKA',
    cls: 'bg-emerald-100 text-emerald-700',
  },
  mahir: {
    label: 'Mahir',
    desc: 'Evaluasi mendalam & pemecahan masalah kompleks',
    cls: 'bg-blue-100 text-blue-700',
  },
};

export const ParentDashboard: React.FC<ParentDashboardProps> = ({
  parentSession,
  accessCredentials,
  onRefreshSession,
}) => {
  const [activity, setActivity] = useState('Membaca bersama 10 menit');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const bIndoInfo = LEVEL_BADGE[parentSession.active_level_bindo] || LEVEL_BADGE.level_0;
  const mtkInfo = LEVEL_BADGE[parentSession.active_level_mtk] || LEVEL_BADGE.level_0;

  const recentSessions: any[] = parentSession.recent_sessions || [];
  const checkins: any[] = parentSession.checkins || [];
  const drillStats = parentSession.drill_summary || {
    total_attempts: 0,
    correct_attempts: 0,
    total_stars: 0,
  };

  // Ambil sesi tes terbaru yang memiliki analisis kognitif detail
  const latestAnalysisSession = recentSessions.find(
    (s) => s?.cognitive_analysis && Object.keys(s.cognitive_analysis).length > 0
  );
  const latestAnalysis = latestAnalysisSession?.cognitive_analysis || null;

  const handleSubmitCheckin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const { data, error } = await supabase.rpc('parent_submit_checkin', {
        p_nisn: accessCredentials.nisn || parentSession.nisn,
        p_access_code: accessCredentials.accessCode || parentSession.parent_access_code,
        p_completed_activity: activity,
        p_parent_note: note,
      });

      if (error) throw error;
      if (!data?.success) {
        setFeedback({ type: 'err', text: data?.message || 'Gagal mengirim laporan check-in.' });
        return;
      }

      setFeedback({ type: 'ok', text: data.message });
      setNote('');

      const { data: refreshed } = await supabase.rpc('parent_login_with_code', {
        p_access_code: accessCredentials.accessCode || parentSession.parent_access_code,
      });
      if (refreshed?.success && refreshed.student) {
        onRefreshSession({
          ...refreshed.student,
          schools: refreshed.schools,
        });
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Terjadi kesalahan saat menyimpan.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5 pb-16 md:pb-0">
      {/* KARTU PROFIL ANAK & PENDAMPINGAN */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-block text-[11px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full mb-1">
            Buku Penghubung Orang Tua / Wali
          </span>
          <h2 className="font-extrabold text-lg text-slate-900">
            {parentSession.nama_siswa}{' '}
            <span className="text-xs font-semibold text-slate-500">
              (NISN: {parentSession.nisn} • Kelas {parentSession.kelas})
            </span>
          </h2>
          <p className="text-xs text-slate-500">
            Wali: <strong>{parentSession.nama_orang_tua || '-'}</strong> •{' '}
            {parentSession.schools?.nama_sekolah || 'Satuan Pendidikan'}
          </p>
        </div>

        <div className="bg-amber-50 border border-amber-200 px-4 py-2.5 rounded-2xl text-right">
          <span className="text-[10px] font-bold uppercase text-amber-800 block">
            Bintang Latihan Drill
          </span>
          <span className="font-extrabold text-base text-amber-900">
            ★ {drillStats.total_stars || 0} Bintang
          </span>
          <span className="block text-[10px] text-amber-700">
            {drillStats.correct_attempts || 0}/{drillStats.total_attempts || 0} soal benar
          </span>
        </div>
      </div>

      {/* LEVEL KESIAPAN TERKINI ANAK */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-[#1868DB]" /> Kesiapan Bahasa Indonesia
            </span>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${bIndoInfo.cls}`}>
              {bIndoInfo.label}
            </span>
          </div>
          <p className="text-xs text-slate-500">{bIndoInfo.desc}</p>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
              <Calculator className="w-4 h-4 text-[#1868DB]" /> Kesiapan Matematika
            </span>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${mtkInfo.cls}`}>
              {mtkInfo.label}
            </span>
          </div>
          <p className="text-xs text-slate-500">{mtkInfo.desc}</p>
        </div>
      </div>

      {/* ANALISIS KOGNITIF DETAIL UNTUK ORANG TUA / WALI */}
      {latestAnalysis && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Award className="w-4 h-4 text-[#1868DB]" />
                <span>Analisis Kognitif Detail Hasil Pemetaan ({latestAnalysisSession.mapel})</span>
              </h3>
              <p className="text-xs text-slate-500">
                Disusun otomatis dari hasil tes terakhir • Ketepatan{' '}
                <strong>{latestAnalysis.score_percentage ?? latestAnalysisSession.score_percentage}%</strong>
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-blue-50 text-[#1868DB] font-bold text-[11px]">
              {latestAnalysis.group_recommendation || 'Kelompok Belajar Aktif'}
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-800 leading-relaxed">
            <span className="font-extrabold text-slate-900 block mb-1">
              Gambaran Perkembangan Belajar Ananda:
            </span>
            {latestAnalysis.parent_detail}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
              <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-emerald-700" /> Elemen yang Sudah Kuat
              </span>
              <p className="text-emerald-800 font-semibold">
                {latestAnalysis.strong_domains || 'Sedang dipetakan'}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1">
              <span className="font-bold text-amber-900 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-700" /> Elemen yang Perlu Dikuatkan
              </span>
              <p className="text-amber-800 font-semibold">
                {latestAnalysis.weak_domains || 'Pertahankan ketelitian'}
              </p>
            </div>
          </div>

          {/* Rincian Skor per Elemen Konten */}
          {Array.isArray(latestAnalysis.domain_breakdown) &&
            latestAnalysis.domain_breakdown.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-bold text-slate-700">
                  Ketepatan per Elemen Materi:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  {latestAnalysis.domain_breakdown.map((d: any, idx: number) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl border border-slate-200 bg-white flex items-center justify-between"
                    >
                      <span className="font-bold text-slate-800">{d.elemen}</span>
                      <span className="font-mono font-extrabold text-[#1868DB]">
                        {d.benar}/{d.total} ({d.persen}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          {latestAnalysis.home_activity && (
            <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 text-xs text-blue-950 space-y-1">
              <span className="font-extrabold text-[#1868DB] flex items-center gap-1.5">
                <Lightbulb className="w-3.5 h-3.5" /> Panduan Pendampingan 10 Menit di Rumah:
              </span>
              <p className="leading-relaxed">{latestAnalysis.home_activity}</p>
            </div>
          )}
        </div>
      )}

      {/* FORM CHECK-IN PENDAMPINGAN 10 MENIT */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
        <div>
          <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-600" />
            <span>Kirim Laporan Pendampingan Belajar di Rumah (10 Menit)</span>
          </h3>
          <p className="text-xs text-slate-500">
            Catatan Anda akan langsung diterima oleh Guru kelas untuk ditindaklanjuti
          </p>
        </div>

        {feedback && (
          <div
            className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            ) : (
              <ShieldAlert className="w-4 h-4 shrink-0 text-rose-600" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmitCheckin} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Aktivitas Pendampingan Hari Ini *
            </label>
            <select
              value={activity}
              onChange={(e) => setActivity(e.target.value)}
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2.5 bg-white font-medium"
            >
              <option value="Membaca bersama 10 menit">Membaca bersama 10 menit</option>
              <option value="Latihan soal drill 10 menit">Latihan soal drill 10 menit</option>
              <option value="Diskusi PR & pemahaman konsep">Diskusi PR &amp; pemahaman konsep</option>
              <option value="Latihan hitung & angka sehari-hari">
                Latihan hitung &amp; angka sehari-hari
              </option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Catatan / Kendala Anak di Rumah
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Anak sudah mulai lancar membaca grafik, tapi masih perlu teliti pada soal cerita pecahan..."
              className="w-full border border-slate-300 rounded-xl p-3"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-2xs"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{submitting ? 'Mengirim...' : 'Kirim Check-In ke Guru'}</span>
          </button>
        </form>
      </div>

      {/* RIWAYAT CHECK-IN & BALASAN GURU */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3">
        <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
          <MessageSquareHeart className="w-4 h-4 text-[#1868DB]" />
          <span>Riwayat Pendampingan &amp; Balasan Guru</span>
        </h3>

        {checkins.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">
            Belum ada riwayat laporan check-in orang tua.
          </p>
        ) : (
          <div className="space-y-3">
            {checkins.map((ci: any) => (
              <div
                key={ci.id}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">{ci.completed_activity}</span>
                  <span className="text-[11px] text-slate-500">{ci.checkin_date}</span>
                </div>
                {ci.parent_note && <p className="text-slate-600 italic">"{ci.parent_note}"</p>}
                {ci.teacher_reply ? (
                  <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-950">
                    <span className="font-bold text-[11px] text-blue-700 block">Balasan Guru:</span>
                    {ci.teacher_reply}
                  </div>
                ) : (
                  <span className="inline-block text-[11px] text-amber-700 font-semibold">
                    Menunggu balasan Guru kelas
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
