import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Lightbulb,
  ListChecks,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  buildStudentFocusPlan,
  loadFocusReadProgress,
  loadLatestDrillResults,
  toggleFocusReadProgress,
  type FocusMapel,
  type FocusRecommendation,
} from '../lib/focusMaterials';
import { isEnglishHiddenForStudent, maskLevelTermsForStudent } from '../lib/studentRank';
import { StudentRankBadge } from './StudentRankBadge';
import { MathText } from './MathText';

interface FocusMaterialViewProps {
  student: any;
  sessions: any[];
  schoolJenjang?: string;
  onGoToDrill: (mapel: FocusMapel) => void;
}

export const FocusMaterialView: React.FC<FocusMaterialViewProps> = ({
  student,
  sessions,
  schoolJenjang,
  onGoToDrill,
}) => {
  const hideEnglish = isEnglishHiddenForStudent(schoolJenjang, student?.jenjang);
  const nisn: string = student?.nisn || '';
  const [mapelFilter, setMapelFilter] = useState<'ALL' | FocusMapel>('ALL');
  const [readProgress, setReadProgress] = useState<Record<string, boolean>>(() =>
    loadFocusReadProgress(nisn)
  );
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const activeMapelFilter: 'ALL' | FocusMapel =
    hideEnglish && mapelFilter === 'Bahasa Inggris' ? 'ALL' : mapelFilter;

  const drillHistory = useMemo(() => loadLatestDrillResults(nisn), [nisn]);
  const plan = useMemo(
    () =>
      buildStudentFocusPlan({
        student,
        sessions: sessions || [],
        drillHistory,
        includeEnglish: !hideEnglish,
      }),
    [student, sessions, drillHistory, hideEnglish]
  );

  const handleToggleRead = (itemId: string) => {
    if (!nisn) return;
    setReadProgress(toggleFocusReadProgress(nisn, itemId));
  };

  const filterList = (list: FocusRecommendation[]) =>
    activeMapelFilter === 'ALL'
      ? list
      : list.filter((rec) => rec.material.mapel === activeMapelFilter);

  const perbaikanFiltered = filterList(plan.areaPerbaikan);
  const peningkatanFiltered = filterList(plan.areaPeningkatan);
  const allShown = [...perbaikanFiltered, ...peningkatanFiltered];
  const learnedCount = allShown.filter((r) => readProgress[r.material.id]).length;
  const progressPct =
    allShown.length > 0 ? Math.round((learnedCount / allShown.length) * 100) : 0;

  const renderCard = (rec: FocusRecommendation) => {
    const { material } = rec;
    const isRead = Boolean(readProgress[material.id]);
    const isExpanded = expandedId === material.id;
    const isPerbaikan = rec.bucket === 'perbaikan';

    return (
      <div
        key={material.id}
        className={`rounded-2xl border p-4 space-y-3 transition ${
          isRead
            ? 'bg-emerald-50/40 border-emerald-200'
            : isPerbaikan
            ? 'bg-amber-50/30 border-amber-200'
            : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="px-2 py-0.5 rounded-full bg-slate-900 text-white font-bold text-xs">
                {material.mapel}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#1868DB] border border-blue-200 font-bold text-xs">
                {material.elemen}
              </span>
              <StudentRankBadge level={material.levelBand} size="xs" />
              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold text-xs">
                {maskLevelTermsForStudent(rec.sourceBadge)}
              </span>
            </div>
            <h4 className="font-extrabold text-sm text-slate-900">{material.judul}</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              <MathText text={maskLevelTermsForStudent(rec.reason)} />
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleToggleRead(material.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition shrink-0 ${
              isRead
                ? 'bg-emerald-600 text-white border-emerald-600'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{isRead ? 'Sudah Dipelajari' : 'Tandai Selesai'}</span>
          </button>
        </div>

        {/* INTI KONSEP (SELALU TERLIHAT) */}
        <div className="p-3 rounded-xl bg-white border border-slate-200 text-xs space-y-1.5">
          <p className="font-extrabold text-slate-900 flex items-center gap-1.5 text-xs">
            <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
            <span>Inti Konsep</span>
          </p>
          <p className="text-slate-700 leading-relaxed"><MathText text={material.intiKonsep} /></p>
          <p className="text-xs text-slate-500 pt-0.5">
            <strong>Prasyarat:</strong> <MathText text={material.prasyarat} />
          </p>
        </div>

        {/* DETAIL CONTOH LANGKAH & JEBAKAN UMUM */}
        {isExpanded && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 space-y-1.5">
              <p className="font-extrabold text-[#1868DB] flex items-center gap-1.5 text-xs">
                <ListChecks className="w-3.5 h-3.5" />
                <span>Contoh Langkah Penyelesaian</span>
              </p>
              <ol className="list-decimal list-inside space-y-1 text-slate-800 leading-relaxed">
                {material.contohLangkah.map((step, i) => (
                  <li key={i}><MathText text={step} /></li>
                ))}
              </ol>
            </div>

            <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 space-y-1.5">
              <p className="font-extrabold text-rose-800 flex items-center gap-1.5 text-xs">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                <span>Jebakan Umum yang Perlu Dihindari</span>
              </p>
              <ul className="list-disc list-inside space-y-1 text-rose-950 leading-relaxed">
                {material.jebakanUmum.map((trap, i) => (
                  <li key={i}><MathText text={trap} /></li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => setExpandedId(isExpanded ? null : material.id)}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#1868DB] hover:underline"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>
              {isExpanded
                ? 'Sembunyikan Langkah & Jebakan Umum'
                : 'Lihat Contoh Langkah & Jebakan Umum'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onGoToDrill(material.mapel)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Latihan Drill 10 Soal ({material.mapel})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-5">
      {/* HEADER & PROGRESS BACAAN */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="space-y-1 max-w-2xl">
          <span className="inline-flex items-center gap-1 text-xs font-extrabold uppercase bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full">
            <Compass className="w-3 h-3" /> Peta Belajar Pribadi • Client-Side Ringan
          </span>
          <h3 className="font-extrabold text-base text-slate-900">
            Materi Fokus Belajar ({student?.nama_siswa || 'Murid'})
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed"><MathText text={plan.summaryNote} /></p>
        </div>

        <div className="min-w-[200px] p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
          <div className="flex items-center justify-between font-bold text-slate-800">
            <span>Progres Bacaanmu</span>
            <span className="text-[#1868DB]">
              {learnedCount} / {allShown.length} ({progressPct}%)
            </span>
          </div>
          <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#1868DB] rounded-full transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* FILTER MATA PELAJARAN */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold">
        {(hideEnglish
          ? (['ALL', 'Bahasa Indonesia', 'Matematika'] as const)
          : (['ALL', 'Bahasa Indonesia', 'Matematika', 'Bahasa Inggris'] as const)
        ).map((mp) => (
          <button
            key={mp}
            type="button"
            onClick={() => setMapelFilter(mp)}
            className={`px-3.5 py-1.5 rounded-xl border transition ${
              activeMapelFilter === mp
                ? 'bg-[#1868DB] text-white border-[#1868DB]'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {mp === 'ALL' ? 'Semua Mata Uji' : mp}
          </button>
        ))}
      </div>

      {/* BAGIAN 1: AREA PERBAIKAN */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-extrabold text-sm text-amber-900 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span>1. Area Perbaikan — Perkuat Konsep Inti &amp; Elemen Terlemah ({perbaikanFiltered.length})</span>
          </h4>
        </div>
        {perbaikanFiltered.length === 0 ? (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
            Mantap! Tidak ada elemen di bawah target perbaikan untuk mata uji yang dipilih. Lanjutkan ke Area Peningkatan di bawah atau uji kemampuanmu di Menu Drill 10 Soal.
          </div>
        ) : (
          <div className="space-y-3">{perbaikanFiltered.map(renderCard)}</div>
        )}
      </div>

      {/* BAGIAN 2: AREA PENINGKATAN */}
      <div className="space-y-3 pt-2 border-t border-slate-100">
        <div className="flex items-center justify-between">
          <h4 className="font-extrabold text-sm text-emerald-900 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-600" />
            <span>2. Area Peningkatan — Target Naik Level &amp; Latihan HOTS ({peningkatanFiltered.length})</span>
          </h4>
        </div>
        {peningkatanFiltered.length === 0 ? (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
            Pilih mata uji lain atau kerjakan satu sesi Drill untuk memicu materi peningkatan terbaru.
          </div>
        ) : (
          <div className="space-y-3">{peningkatanFiltered.map(renderCard)}</div>
        )}
      </div>
    </div>
  );
};
