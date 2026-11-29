import React, { useState } from 'react';
import {
  HeartHandshake,
  CheckCircle2,
  Sparkles,
  BookOpen,
  Calculator,
  MessageSquareHeart,
  Send,
  Flame,
  Clock
} from 'lucide-react';
import { supabase } from '../lib/supabase';

interface ParentDashboardProps {
  parentSession: any;
  accessCredentials: { nisn: string; accessCode: string };
  onRefreshSession: (updatedData: any) => void;
}

const LEVEL_FRIENDLY: Record<string, { label: string; color: string; summary: string }> = {
  intervensi: {
    label: 'Tahap Penguatan Dasar',
    color: 'bg-rose-50 text-rose-800 border-rose-200',
    summary: 'Ananda membutuhkan pendampingan santai untuk melancarkan pemahaman bacaan pendek dan berhitung dasar.',
  },
  level_0: {
    label: 'Tahap Pemahaman Awal (Level 0)',
    color: 'bg-orange-50 text-orange-800 border-orange-200',
    summary: 'Ananda sedang membangun jembatan konsep inti menggunakan contoh benda nyata sehari-hari.',
  },
  level_1_2: {
    label: 'Tahap Berkembang (Level 1–2)',
    color: 'bg-amber-50 text-amber-800 border-amber-200',
    summary: 'Ananda sudah memahami konsep dasar dan kini berlatih menghubungkan informasi dari bacaan atau tabel.',
  },
  cakap: {
    label: 'Tahap Cakap (Siap TKA)',
    color: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    summary: 'Kemampuan analisis Ananda sudah sangat baik; tinggal menjaga ketelitian dan konsistensi latihan.',
  },
  mahir: {
    label: 'Tahap Mahir (Sangat Matang)',
    color: 'bg-blue-50 text-blue-800 border-blue-200',
    summary: 'Ananda menguasai materi dengan sangat matang dan siap menghadapi variasi soal penalaran tinggi.',
  },
};

const DEFAULT_HOME_ACTIONS = [
  'Dampingi Ananda membaca 1 cerita pendek atau berita anak selama 10 menit, lalu tanyakan 2 hal menarik dari isi bacaan.',
  'Ajak Ananda menghitung kembalian belanja atau membagi potongan buah/kue untuk melatih logika pecahan sehari-hari.',
  'Berikan apresiasi dan pujian atas usaha Ananda menyelesaikan latihan hari ini tanpa membandingkan dengan anak lain.',
];

export const ParentDashboard: React.FC<ParentDashboardProps> = ({
  parentSession,
  accessCredentials,
  onRefreshSession,
}) => {
  const { student, milestones = [], checkins = [] } = parentSession;

  const [selectedActivity, setSelectedActivity] = useState<string>('');
  const [parentNote, setParentNote] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const bindoMeta = LEVEL_FRIENDLY[student?.active_level_bindo] || LEVEL_FRIENDLY.level_0;
  const mtkMeta = LEVEL_FRIENDLY[student?.active_level_mtk] || LEVEL_FRIENDLY.level_0;

  // Ambil daftar panduan aksi rumah dari milestone terbaru (atau gunakan panduan bawaan)
  const latestMilestone = milestones[0] || null;
  const homeActions: string[] =
    latestMilestone?.home_action_guide_json?.length > 0
      ? latestMilestone.home_action_guide_json
      : DEFAULT_HOME_ACTIONS;

  const handleCheckInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedActivity) {
      setFeedback({ type: 'err', text: 'Silakan pilih salah satu kegiatan pendampingan di atas.' });
      return;
    }
    if (!latestMilestone?.id) {
      setFeedback({
        type: 'err',
        text: 'Ananda belum memiliki sesi tes diagnosis aktif. Ajak Ananda mengerjakan Tes Diagnosis terlebih dahulu.',
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.rpc('parent_submit_checkin', {
        p_nisn: accessCredentials.nisn,
        p_access_code: accessCredentials.accessCode,
        p_milestone_id: latestMilestone.id,
        p_completed_activity: selectedActivity,
        p_parent_note: parentNote,
      });
      if (error) throw error;
      if (!data.success) {
        setFeedback({ type: 'err', text: data.message });
      } else {
        setFeedback({ type: 'ok', text: data.message });
        setParentNote('');
        setSelectedActivity('');

        // Muat ulang data dasbor orang tua agar riwayat check-in langsung bertambah
        const { data: refreshed } = await supabase.rpc('parent_get_dashboard', {
          p_nisn: accessCredentials.nisn,
          p_access_code: accessCredentials.accessCode,
        });
        if (refreshed?.success) {
          onRefreshSession(refreshed);
        }
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: err.message || 'Gagal mengirim catatan pendampingan.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* KARTU PROFIL ANANDA & STREAK BELAJAR */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-2xl p-5 text-white shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider bg-white/20 px-2.5 py-0.5 rounded-full">
            <HeartHandshake className="w-3.5 h-3.5" /> Portal Pendampingan Keluarga
          </span>
          <h2 className="font-extrabold text-lg lg:text-xl">{student?.nama_siswa}</h2>
          <p className="text-xs text-emerald-100">
            NISN: {student?.nisn} • Kelas {student?.kelas} • {student?.nama_sekolah}
          </p>
        </div>

        <div className="bg-white/15 backdrop-blur-xs border border-white/25 rounded-2xl px-4 py-2.5 flex items-center gap-2.5">
          <Flame className="w-6 h-6 text-amber-300 fill-amber-300" />
          <div>
            <p className="text-lg font-extrabold leading-none">{student?.streak_count || 0} Hari</p>
            <p className="text-[11px] text-emerald-100 mt-0.5">Konsistensi Belajar</p>
          </div>
        </div>
      </div>

      {/* PETA KESIAPAN ANAK (BAHASA NON-TEKNIS UNTUK ORANG TUA) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className={`rounded-2xl p-4 border space-y-2 ${bindoMeta.color}`}>
          <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider">
            <BookOpen className="w-4 h-4" />
            <span>Literasi • Bahasa Indonesia</span>
          </div>
          <h3 className="font-extrabold text-base">{bindoMeta.label}</h3>
          <p className="text-xs leading-relaxed opacity-90">{bindoMeta.summary}</p>
        </div>

        <div className={`rounded-2xl p-4 border space-y-2 ${mtkMeta.color}`}>
          <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider">
            <Calculator className="w-4 h-4" />
            <span>Numerasi • Matematika</span>
          </div>
          <h3 className="font-extrabold text-base">{mtkMeta.label}</h3>
          <p className="text-xs leading-relaxed opacity-90">{mtkMeta.summary}</p>
        </div>
      </div>

      {/* KARTU AKSI RUMAH 10 MENIT & FORM PARENT CHECK-IN */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleCheckInSubmit}
          className="lg:col-span-7 bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4"
        >
          <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                Panduan Aksi 10 Menit di Rumah
              </h3>
              <p className="text-[11px] text-slate-500">
                Pilih kegiatan yang sudah dilakukan bersama Ananda hari ini
              </p>
            </div>
          </div>

          {feedback && (
            <div
              className={`p-3 rounded-xl border text-xs font-medium ${
                feedback.type === 'ok'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <div className="space-y-2.5">
            {homeActions.map((act, idx) => {
              const isSelected = selectedActivity === act;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedActivity(act)}
                  className={`w-full text-left p-3.5 rounded-xl border-2 flex items-start gap-3 transition ${
                    isSelected
                      ? 'border-emerald-600 bg-emerald-50/70 text-emerald-950 font-medium'
                      : 'border-slate-200 hover:border-emerald-300 text-slate-700'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                      isSelected ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {isSelected ? '✓' : idx + 1}
                  </span>
                  <span className="text-xs leading-relaxed">{act}</span>
                </button>
              );
            })}
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Catatan Singkat untuk Guru (Opsional)
            </label>
            <textarea
              rows={2}
              value={parentNote}
              onChange={(e) => setParentNote(e.target.value)}
              placeholder="Contoh: Ananda antusias membaca cerita, namun masih butuh bantuan memahami soal pecahan..."
              className="w-full border border-slate-300 rounded-xl px-3.5 py-2 text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white font-bold text-xs py-3 rounded-xl shadow-xs flex items-center justify-center gap-2 transition"
          >
            <Send className="w-4 h-4" />
            {submitting ? 'Mengirim Laporan...' : 'Sudah Mendampingi Hari Ini'}
          </button>
        </form>

        {/* BUKU PENGHUBUNG DIGITAL (RIWAYAT CHECK-IN & BALASAN GURU) */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3 self-start">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <MessageSquareHeart className="w-5 h-5 text-blue-600" />
            <h3 className="font-bold text-sm text-slate-900">
              Buku Penghubung Digital ({checkins.length})
            </h3>
          </div>

          {checkins.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center leading-relaxed">
              Belum ada catatan pendampingan. Pilih panduan di samping dan klik tombol kirim untuk mulai berkomunikasi dengan Guru.
            </p>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {checkins.map((item: any) => (
                <div
                  key={item.id}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2"
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Terlaksana
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" /> {item.checkin_date}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-800">{item.completed_activity}</p>
                  {item.parent_note && (
                    <p className="text-[11px] text-slate-600 italic bg-white p-2 rounded-lg border border-slate-100">
                      "Wali: {item.parent_note}"
                    </p>
                  )}
                  {item.teacher_reply && (
                    <div className="text-[11px] text-blue-900 bg-blue-50 p-2.5 rounded-lg border border-blue-200">
                      <span className="font-bold block mb-0.5">Balasan Guru:</span>
                      {item.teacher_reply}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
