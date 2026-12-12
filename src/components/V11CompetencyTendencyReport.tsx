import React from 'react';
import { BookOpenCheck, Info, Target, Sparkles } from 'lucide-react';
import { StudentRankBadge } from './StudentRankBadge';

interface V11CompetencyResult {
  competencyNodeId: string;
  competencyLabel: string;
  total: number;
  correct: number;
  accuracyPct: number;
  evidenceStatus: string;
  tendencyStatus: string;
  tendencyLabel: string;
  confidence: string;
  confidenceLabel: string;
  isPreliminary: boolean;
  recommendation: string;
  interpretationNote: string;
}

interface V11DiagnosticResult {
  eligibleEvidence: number;
  competencies: V11CompetencyResult[];
  masteryRank?: string | null;
  levelBreakdown?: Array<{ key: string; label: string; total: number; correct: number; accuracyPct: number | null; passed: boolean }>;
}

interface V11CompetencyTendencyReportProps {
  result: V11DiagnosticResult | null | undefined;
  title?: string;
  description?: string;
}

/**
 * Presentational report for V1.1 only.
 * It must receive server-validated V1.1 diagnostic output; never pass legacy V1 analysis here.
 */
export const V11CompetencyTendencyReport: React.FC<V11CompetencyTendencyReportProps> = ({
  result,
  title = 'Gambaran Kompetensi',
  description = 'Ringkasan ini membantu menentukan bagian yang perlu dipertahankan atau diperkuat.',
}) => {
  const competencies = Array.isArray(result?.competencies) ? result.competencies : [];
  const totalEvidence = typeof result?.eligibleEvidence === 'number' && Number.isFinite(result.eligibleEvidence)
    ? Math.max(0, result.eligibleEvidence)
    : competencies.reduce((sum, item) => sum + Math.max(0, Number(item.total) || 0), 0);

  const rankFeedback: Record<string, string> = {
    intervensi: 'Kamu sedang membangun fondasi. Terus berlatih sedikit demi sedikit; setiap usaha membuatmu semakin siap.',
    level_0: 'Fondasi belajarmu mulai kuat. Pertahankan kebiasaan teliti dan lanjutkan ke tantangan berikutnya.',
    level_1_2: 'Kamu mulai menunjukkan kemampuan memahami hubungan informasi. Terus asah cara berpikir dan membaca data.',
    cakap: 'Penalaranmu berkembang dengan baik. Jaga konsistensi dan terus berlatih dengan variasi soal.',
    mahir: 'Kamu menunjukkan penguasaan pada tantangan tingkat tinggi. Pertahankan rasa ingin tahu dan ketelitianmu.',
  };
  const totalCorrect = competencies.reduce((sum, item) => sum + Math.max(0, Number(item.correct) || 0), 0);
  const rankMessage = result?.masteryRank ? rankFeedback[result.masteryRank] : null;
  const hasStrength = competencies.some((item) => item.evidenceStatus === 'strength');
  const studentAffirmation = hasStrength
    ? 'Bagus! Ada bagian yang sudah kamu kuasai. Pertahankan, lalu gunakan saran latihan untuk mengembangkan kemampuan berikutnya.'
    : totalEvidence > 0
      ? 'Terima kasih sudah berusaha menyelesaikan tes. Setiap jawaban memberi petunjuk tentang hal yang sudah kamu pahami dan yang masih bisa dilatih.'
      : 'Kamu sudah mengambil langkah awal yang baik. Kita akan melihat perkembanganmu setelah tersedia jawaban yang cukup.';

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4" aria-label={title}>
      <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
        <p className="text-xs font-bold leading-relaxed text-emerald-900">{studentAffirmation}</p>
      </div>
      {result?.masteryRank && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-extrabold text-blue-800">
              <Sparkles className="h-4 w-4" aria-hidden="true" /> Peringkat belajarmu
            </p>
            <StudentRankBadge level={result.masteryRank} size="md" />
          </div>
          <p className="text-xs leading-relaxed text-slate-800">{rankMessage}</p>
          {Array.isArray(result.levelBreakdown) && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {result.levelBreakdown.map((level) => (
                <div key={level.key} className="rounded-lg border border-white bg-white/80 p-2 text-center">
                  <p className="text-[11px] font-bold text-slate-600">{level.label}</p>
                  <p className="mt-1 text-xs font-extrabold text-slate-900">
                    {level.total ? `${level.correct}/${level.total} • ${level.accuracyPct}%` : 'Belum diuji'}
                  </p>
                  <p className="mt-0.5 text-[10px] font-semibold text-slate-500">
                    {level.total >= 2 ? (level.passed ? 'Gerbang tercapai' : 'Perlu penguatan') : 'Bukti terbatas'}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      <header className="flex items-start gap-3">
        <div className="rounded-xl bg-blue-50 p-2 text-blue-700">
          <BookOpenCheck className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h3 className="text-base font-extrabold text-slate-900">{title}</h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">{description}</p>
          <p className="mt-2 text-xs font-semibold text-slate-700">
            {totalEvidence} jawaban valid menjadi dasar laporan
          </p>
        </div>
      </header>

      {competencies.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4" role="status">
          <div className="flex items-start gap-2">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-slate-800">Belum ada indikasi yang cukup</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Belum tersedia jawaban valid yang dapat digunakan untuk membaca kompetensi. Hasil tidak diberi nilai 0% agar tidak menimbulkan kesan bahwa semua jawaban salah.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {competencies.map((item) => (
            <article
              key={item.competencyNodeId}
              className="rounded-xl border border-slate-200 p-3.5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-2">
                  <Target className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
                  <h4 className="text-sm font-bold text-slate-900">{item.competencyLabel}</h4>
                </div>
                <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700">
                  {item.tendencyLabel}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-slate-50 p-2">
                  <p className="text-xs font-semibold text-slate-500">Jawaban benar</p>
                  <p className="mt-0.5 text-sm font-extrabold text-slate-900">{item.correct}/{item.total}</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-2">
                  <p className="text-xs font-semibold text-slate-500">Ketepatan</p>
                  <p className="mt-0.5 text-sm font-extrabold text-slate-900">{item.accuracyPct}%</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-2">
                  <p className="text-xs font-semibold text-slate-500">Keyakinan</p>
                  <p className="mt-0.5 text-sm font-extrabold text-slate-900">{item.confidenceLabel}</p>
                </div>
              </div>

              {item.isPreliminary && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
                  Indikasi awal — bukti masih terbatas dan perlu diperkuat dengan jawaban tambahan.
                </p>
              )}

              <div>
                <p className="text-xs font-bold text-slate-800">Saran belajar</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-700">{item.recommendation}</p>
              </div>
              <p className="text-xs leading-relaxed text-slate-500">{item.interpretationNote}</p>
            </article>
          ))}
        </div>
      )}
      <p className="text-xs leading-relaxed text-slate-500">
        Indikasi merupakan gambaran awal berdasarkan jawaban yang tersedia, bukan keputusan akhir atau penilaian permanen atas kemampuan murid.
      </p>
    </section>
  );
};
