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
  Clock,
  Brain,
  Languages
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { toUserFacingError, withTimeout } from '../lib/userFacingErrors';
import { buildCognitiveAnalysis } from '../lib/cognitiveAnalysis';

interface ParentDashboardProps {
  parentSession: any;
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
  onRefreshSession,
}) => {
  const student = parentSession?.student || parentSession || {};
  const milestones: any[] = parentSession?.milestones || [];
  const checkins: any[] = parentSession?.checkins || [];
  const sessions: any[] = parentSession?.sessions || [];

  const [detailMapel, setDetailMapel] = useState<'Bahasa Indonesia' | 'Matematika' | 'Bahasa Inggris'>('Bahasa Indonesia');
  const [selectedActivity, setSelectedActivity] = useState<string>('');
  const [customActivity, setCustomActivity] = useState<string>('');
  const [parentNote, setParentNote] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [refreshingJournal, setRefreshingJournal] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const bindoMeta = LEVEL_FRIENDLY[student?.active_level_bindo] || LEVEL_FRIENDLY.level_0;
  const mtkMeta = LEVEL_FRIENDLY[student?.active_level_mtk] || LEVEL_FRIENDLY.level_0;
  const bingMeta = LEVEL_FRIENDLY[student?.active_level_bing] || LEVEL_FRIENDLY.level_0;

  // Ambil daftar panduan aksi rumah dari milestone terbaru (atau gunakan panduan bawaan)
  const latestMilestone = milestones[0] || null;
  const homeActions: string[] =
    latestMilestone?.home_action_guide_json?.length > 0
      ? latestMilestone.home_action_guide_json
      : DEFAULT_HOME_ACTIONS;

  // Bangun analisis kognitif detail untuk orang tua berdasarkan sesi terbaru yang memiliki rincian butir
  const latestSessionForMapel =
    sessions.find(
      (s: any) =>
        s.mapel === detailMapel &&
        Array.isArray(s.answers_detail) &&
        s.answers_detail.length > 0
    ) ||
    sessions.find((s: any) => s.mapel === detailMapel) ||
    null;
  const latestMilestoneForMapel =
    milestones.find((m: any) => m.mapel === detailMapel) || latestMilestone || null;
  const activeLevelForMapel =
    detailMapel === 'Bahasa Indonesia'
      ? student?.active_level_bindo || 'level_0'
      : detailMapel === 'Bahasa Inggris'
      ? student?.active_level_bing || 'level_0'
      : student?.active_level_mtk || 'level_0';
  const parentAuditList: any[] = Array.isArray(latestSessionForMapel?.answers_detail)
    ? latestSessionForMapel.answers_detail
    : Array.isArray(latestMilestoneForMapel?.answers_detail)
    ? latestMilestoneForMapel.answers_detail
    : [];

  const parentCognitive = buildCognitiveAnalysis({
    mapel: detailMapel,
    auditList: parentAuditList,
    finalLevel:
      parentAuditList.length > 0
        ? latestSessionForMapel?.determined_level ||
          latestMilestoneForMapel?.determined_level ||
          activeLevelForMapel
        : activeLevelForMapel,
    scorePct:
      parentAuditList.length > 0
        ? latestSessionForMapel?.score_percentage ??
          latestMilestoneForMapel?.score_percentage
        : undefined,
    serverAnalysis:
      parentAuditList.length > 0
        ? latestSessionForMapel?.cognitive_analysis ||
          latestMilestoneForMapel?.cognitive_analysis
        : undefined,
  });

  const handleRefreshJournal = async () => {
    setRefreshingJournal(true);
    try {
      const refreshed = await withTimeout(
        fetch('/api/parent-session', {
          method: 'GET',
          credentials: 'same-origin',
          headers: { Accept: 'application/json' },
        }).then(async (response) => {
          const payload = await response.json().catch(() => null);
          if (!response.ok || payload?.success !== true) throw new Error(payload?.message || 'Sesi wali tidak dapat diverifikasi.');
          return payload.parentSession;
        }),
        15000,
      );
      if (refreshed?.success) {
        onRefreshSession(refreshed);
      }
    } catch (err) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Data pendampingan belum dapat diperbarui. Silakan coba lagi.') });
    } finally {
      setRefreshingJournal(false);
    }
  };

  const handleCheckInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const activityText =
      selectedActivity === '__custom__' ? customActivity.trim() : selectedActivity.trim();
    if (!activityText) {
      setFeedback({
        type: 'err',
        text: 'Silakan pilih salah satu kegiatan pendampingan di atas atau tulis kegiatan sendiri.',
      });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      const response = await fetch('/api/parent-session', {
        method: 'PATCH',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          milestoneId: latestMilestone?.id || null,
          completedActivity: activityText,
          parentNote,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.message || 'Catatan pendampingan gagal disimpan.');
      if (!data?.success) {
        setFeedback({ type: 'err', text: toUserFacingError(data?.message, 'Catatan pendampingan belum berhasil disimpan.') });
      } else {
        setFeedback({ type: 'ok', text: data.message });
        setParentNote('');
        setSelectedActivity('');
        setCustomActivity('');

        // Muat ulang data dasbor orang tua agar riwayat check-in langsung tersimpan & tampil
        const refreshedResponse = await fetch('/api/parent-session', {
          method: 'GET',
          credentials: 'same-origin',
          headers: { Accept: 'application/json' },
        });
        const refreshedPayload = await refreshedResponse.json().catch(() => null);
        if (refreshedResponse.ok && refreshedPayload?.success && refreshedPayload?.parentSession) {
          onRefreshSession(refreshedPayload.parentSession);
        }
      }
    } catch (err: any) {
      setFeedback({ type: 'err', text: toUserFacingError(err, 'Catatan pendampingan belum berhasil dikirim. Silakan coba lagi.') });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* KARTU PROFIL ANANDA & STREAK BELAJAR */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-700 rounded-2xl p-5 text-white shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider bg-white/20 px-2.5 py-0.5 rounded-full">
            <HeartHandshake className="w-3.5 h-3.5" /> Portal Pendampingan Keluarga
          </span>
          <h2 className="font-extrabold text-lg lg:text-xl">{student?.nama_siswa}</h2>
          <p className="text-xs text-emerald-100">
            NISN: {student?.nisn} • Kelas {student?.kelas || '-'}
            {student?.nama_sekolah ? ` • ${student.nama_sekolah}` : ''}
          </p>
        </div>

        <div className="bg-white/15 backdrop-blur-xs border border-white/25 rounded-2xl px-4 py-2.5 flex items-center gap-2.5">
          <Flame className="w-6 h-6 text-amber-300 fill-amber-300" />
          <div>
            <p className="text-lg font-extrabold leading-none">{student?.streak_count || 0} Hari</p>
            <p className="text-xs text-emerald-100 mt-0.5">Konsistensi Belajar</p>
          </div>
        </div>
      </div>

      {/* PETA KESIAPAN ANAK (BAHASA NON-TEKNIS UNTUK ORANG TUA) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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

        <div className={`rounded-2xl p-4 border space-y-2 ${bingMeta.color}`}>
          <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider">
            <Languages className="w-4 h-4" />
            <span>Literasi • Bahasa Inggris</span>
          </div>
          <h3 className="font-extrabold text-base">{bingMeta.label}</h3>
          <p className="text-xs leading-relaxed opacity-90">{bingMeta.summary}</p>
        </div>
      </div>

      {/* ANALISIS KOGNITIF DETAIL PERKEMBANGAN ANANDA UNTUK ORANG TUA */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1868DB] flex items-center justify-center shrink-0">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-slate-900">
                Laporan Analisis Kognitif Detail Ananda
              </h3>
              <p className="text-xs text-slate-500">
                Penjabaran kemampuan berpikir Ananda berdasarkan pedoman pemetaan PANDU TKA
              </p>
            </div>
          </div>

          <div className="flex flex-wrap bg-slate-100 p-1 rounded-xl text-xs font-bold gap-0.5">
            <button
              type="button"
              onClick={() => setDetailMapel('Bahasa Indonesia')}
              className={`px-3 py-1.5 rounded-lg transition ${
                detailMapel === 'Bahasa Indonesia'
                  ? 'bg-white text-[#1868DB] shadow-2xs'
                  : 'text-slate-600'
              }`}
            >
              Bahasa Indonesia
            </button>
            <button
              type="button"
              onClick={() => setDetailMapel('Matematika')}
              className={`px-3 py-1.5 rounded-lg transition ${
                detailMapel === 'Matematika'
                  ? 'bg-white text-[#1868DB] shadow-2xs'
                  : 'text-slate-600'
              }`}
            >
              Matematika
            </button>
            <button
              type="button"
              onClick={() => setDetailMapel('Bahasa Inggris')}
              className={`px-3 py-1.5 rounded-lg transition ${
                detailMapel === 'Bahasa Inggris'
                  ? 'bg-white text-[#1868DB] shadow-2xs'
                  : 'text-slate-600'
              }`}
            >
              Bahasa Inggris
            </button>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-1.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-extrabold text-[#1868DB]">{parentCognitive.parentDetail.stageLabel}</span>
            {parentAuditList.length > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-white border border-blue-200 font-bold text-xs text-slate-800">
                Ketepatan Tes: {parentCognitive.correctCount}/{parentCognitive.totalCount} ({parentCognitive.scorePct}%)
              </span>
            )}
          </div>
          <p className="text-slate-800 leading-relaxed">{parentCognitive.parentDetail.summaryNarrative}</p>
        </div>

        {parentAuditList.length > 0 ? (
          <>
            <div className="space-y-2">
              <p className="text-xs font-extrabold text-slate-900">
                Rincian 5 Tahapan Kemampuan Kognitif Ananda:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                {parentCognitive.levelBreakdown.map((lv) => (
                  <div
                    key={lv.key}
                    className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 space-y-1 text-center"
                  >
                    <span className="text-xs font-extrabold text-slate-700 block">{lv.label}</span>
                    <span className="text-xs text-slate-500 block leading-tight min-h-[28px]">
                      {lv.cognitiveDomain}
                    </span>
                    <strong className="text-xs text-slate-900 block">
                      {lv.correct}/{lv.total} ({lv.pct}%)
                    </strong>
                    <span
                      className={`inline-block px-2 py-0.5 rounded-full text-xs font-bold ${
                        lv.passed
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {lv.passed ? 'Sudah Kuat' : 'Perlu Latihan'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200 space-y-1.5">
                <span className="font-extrabold text-emerald-900 block">
                  Hal yang Sudah Dikuasai Ananda:
                </span>
                {parentCognitive.parentDetail.strengthsList.length > 0 ? (
                  <ul className="list-disc pl-4 space-y-1 text-xs text-emerald-950">
                    {parentCognitive.parentDetail.strengthsList.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-emerald-900">
                    Ananda terus menunjukkan semangat belajar dari soal dasar yang dikerjakan.
                  </p>
                )}
              </div>

              <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 space-y-1.5">
                <span className="font-extrabold text-amber-900 block">
                  Bagian yang Perlu Didampingi di Rumah:
                </span>
                {parentCognitive.parentDetail.supportAreasList.length > 0 ? (
                  <ul className="list-disc pl-4 space-y-1 text-xs text-amber-950">
                    {parentCognitive.parentDetail.supportAreasList.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-amber-900">
                    {parentCognitive.parentDetail.insufficientEvidenceList.length > 0
                      ? 'Belum cukup bukti untuk menyimpulkan area kesulitan tertentu. Ananda perlu beberapa latihan tambahan sebelum ditetapkan fokus pendampingannya.'
                      : 'Tidak ada kendala menonjol pada indikator yang sudah memiliki bukti memadai; lanjutkan pendampingan rutin agar Ananda semakin percaya diri.'}
                  </p>
                )}
              </div>
            </div>
            {parentCognitive.parentDetail.insufficientEvidenceList.length > 0 && (
              <div className="mt-3 p-3.5 rounded-xl bg-sky-50 border border-sky-200 space-y-1.5 text-xs">
                <span className="font-extrabold text-sky-900 block">
                  Kompetensi yang Masih Memerlukan Bukti Tambahan:
                </span>
                <p className="text-xs text-sky-900">
                  Bagian berikut belum dapat dinilai secara meyakinkan karena jumlah atau konsistensi jawaban belum mencukupi:
                </p>
                <ul className="list-disc pl-4 space-y-1 text-xs text-sky-950">
                  {parentCognitive.parentDetail.insufficientEvidenceList.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        ) : (
          <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-3">
            Rincian butir per tahap kognitif akan tampil otomatis setelah Ananda menyelesaikan sesi Tes Resmi {detailMapel}.
          </p>
        )}

        <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-xs space-y-1">
          <span className="font-extrabold text-teal-900 block">
            Saran Pendampingan Keluarga untuk Tahap Ini:
          </span>
          <p className="text-teal-950 leading-relaxed">{parentCognitive.parentDetail.homeActionText}</p>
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
              <p className="text-xs text-slate-500">
                Pilih kegiatan yang sudah dilakukan bersama Ananda hari ini
              </p>
            </div>
          </div>

          {feedback && (
            <div
              role={feedback.type === 'err' ? 'alert' : 'status'}
              aria-live={feedback.type === 'err' ? 'assertive' : 'polite'}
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
                  aria-pressed={isSelected}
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

            <button
              type="button"
              aria-pressed={selectedActivity === '__custom__'}
              onClick={() => setSelectedActivity('__custom__')}
              className={`w-full text-left p-3.5 rounded-xl border-2 flex items-start gap-3 transition ${
                selectedActivity === '__custom__'
                  ? 'border-emerald-600 bg-emerald-50/70 text-emerald-950 font-medium'
                  : 'border-slate-200 hover:border-emerald-300 text-slate-700'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${
                  selectedActivity === '__custom__'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {selectedActivity === '__custom__' ? '✓' : '+'}
              </span>
              <span className="text-xs leading-relaxed">
                Kegiatan pendampingan 10 menit lainnya di rumah (tulis sendiri)
              </span>
            </button>

            {selectedActivity === '__custom__' && (
              <input
                type="text"
                value={customActivity}
                onChange={(e) => setCustomActivity(e.target.value)}
                placeholder="Contoh: Menemani Ananda berlatih perkalian 10 menit sebelum tidur"
                className="w-full border border-emerald-300 rounded-xl px-3.5 py-2 text-xs bg-emerald-50/30 focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            )}
          </div>

          <div>
            <label htmlFor="parent-note" className="block text-xs font-bold text-slate-700 mb-1">
              Catatan Singkat untuk Guru (Opsional)
            </label>
            <textarea
              id="parent-note"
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

        {/* JURNAL PENDAMPINGAN (RIWAYAT AKSI 10 MENIT & BALASAN GURU) */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-3 self-start">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <MessageSquareHeart className="w-5 h-5 text-blue-600" />
              <h3 className="font-bold text-sm text-slate-900">
                Jurnal Pendampingan ({checkins.length})
              </h3>
            </div>
            <button
              type="button"
              onClick={handleRefreshJournal}
              disabled={refreshingJournal}
              className="text-xs font-bold text-[#1868DB] hover:underline disabled:opacity-50"
            >
              {refreshingJournal ? 'Memuat...' : 'Segarkan'}
            </button>
          </div>

          {checkins.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center leading-relaxed">
              Belum ada catatan pendampingan. Pilih panduan di samping dan klik tombol kirim untuk mulai berkomunikasi dengan Guru.
            </p>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {checkins.map((item: any) => {
                const isFromTeacher = item.sender_role === 'teacher';
                return (
                  <div
                    key={item.id}
                    className={`p-3.5 rounded-xl border space-y-2 ${
                      isFromTeacher
                        ? 'bg-blue-50/50 border-blue-200'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          isFromTeacher ? 'text-blue-700' : 'text-emerald-700'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {isFromTeacher ? 'Catatan Guru' : 'Terlaksana di Rumah'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {item.checkin_date}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-800">{item.completed_activity}</p>
                    {item.parent_note && (
                      <p className="text-xs text-slate-600 italic bg-white p-2 rounded-lg border border-slate-100">
                        "Wali: {item.parent_note}"
                      </p>
                    )}
                    {item.teacher_reply && (
                      <div className="text-xs text-blue-900 bg-blue-50 p-2.5 rounded-lg border border-blue-200">
                        <span className="font-bold block mb-0.5">
                          {isFromTeacher ? 'Pesan / Saran Guru:' : 'Respon Guru:'}
                        </span>
                        {item.teacher_reply}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
