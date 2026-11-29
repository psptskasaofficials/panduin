import React, { useState, useEffect } from 'react';
import {
  Flag,
  ChevronLeft,
  ChevronRight,
  Send,
  Sparkles,
  BookOpenCheck,
  AlertCircle
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { StimulusRenderer } from './StimulusRenderer';

interface StudentExamPortalProps {
  examPayload: any;
  onExitExam: () => void;
}

const LEVEL_META: Record<string, { label: string; color: string; desc: string }> = {
  intervensi: {
    label: 'Perlu Intervensi Khusus',
    color: 'bg-rose-100 text-rose-800 border-rose-300',
    desc: 'Fokus penguatan fondasi membaca pemahaman kalimat dan operasi hitung dasar.',
  },
  level_0: {
    label: 'Level 0 (Prastruktural)',
    color: 'bg-orange-100 text-orange-800 border-orange-300',
    desc: 'Membangun jembatan konsep inti menggunakan contoh visual konkret.',
  },
  level_1_2: {
    label: 'Level 1–2 (Uni–Multistruktural)',
    color: 'bg-amber-100 text-amber-800 border-amber-300',
    desc: 'Melatih koneksi antar-konsep dan ketelitian membedah stimulus soal.',
  },
  cakap: {
    label: 'Cakap (Relasional)',
    color: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    desc: 'Siap menghadapi soal penalaran TKA standar; tinggal mengasah variasi sulit.',
  },
  mahir: {
    label: 'Mahir (Extended Abstract)',
    color: 'bg-blue-100 text-blue-800 border-blue-300',
    desc: 'Penguasaan sangat matang dan siap menjadi mentor teman sebaya di kelas.',
  },
};

export const StudentExamPortal: React.FC<StudentExamPortalProps> = ({
  examPayload,
  onExitExam,
}) => {
  const { student, cycle, questions } = examPayload;
  const mapel = localStorage.getItem('pandu_active_mapel') || 'Bahasa Indonesia';
  const storageKey = `pandu_answers_${student.nisn}_${cycle.id}_${mapel}`;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>(() => {
    const saved = localStorage.getItem(storageKey);
    return saved ? JSON.parse(saved) : {};
  });
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [fontSize, setFontSize] = useState<'text-sm' | 'text-base' | 'text-lg'>('text-base');
  const [submitting, setSubmitting] = useState(false);
  const [diagnosisResult, setDiagnosisResult] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(answers));
  }, [answers, storageKey]);

  if (!questions || questions.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 text-center space-y-3">
        <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
        <h3 className="font-bold text-gray-800">Belum Ada Soal Terkurasi</h3>
        <p className="text-xs text-gray-500">
          Bank soal untuk mata uji ini belum dikunci oleh Pengawas / Tim Kurator.
        </p>
        <button
          onClick={onExitExam}
          className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-xl"
        >
          Kembali ke Beranda
        </button>
      </div>
    );
  }

  if (diagnosisResult) {
    const meta = LEVEL_META[diagnosisResult.diagnosed_level] || LEVEL_META.level_0;
    const targetMeta = LEVEL_META[diagnosisResult.target_level] || LEVEL_META.cakap;

    return (
      <div className="bg-white rounded-2xl p-5 lg:p-7 shadow-sm border border-gray-100 space-y-5 max-w-2xl mx-auto">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
            <BookOpenCheck className="w-7 h-7" />
          </div>
          <h3 className="font-bold text-lg text-gray-800">Tes Diagnosis Selesai!</h3>
          <p className="text-xs text-gray-500">
            {student.nama_siswa} • {student.nama_sekolah}
          </p>
        </div>

        <div className={`p-4 rounded-2xl border ${meta.color} space-y-1.5`}>
          <span className="text-[11px] font-bold uppercase tracking-wider">
            Hasil Pemetaan Kesiapan Saat Ini
          </span>
          <h4 className="text-lg font-extrabold">{meta.label}</h4>
          <p className="text-xs leading-relaxed">{meta.desc}</p>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-blue-800 font-bold text-xs">
            <Sparkles className="w-4 h-4" />
            <span>Target Milestone Berikutnya: {targetMeta.label}</span>
          </div>
          {diagnosisResult.weak_sub_elements?.length > 0 && (
            <div className="text-xs text-blue-900">
              <p className="font-semibold mb-1">Materi yang akan diperkuat bersama Guru & Orang Tua:</p>
              <ul className="list-disc pl-5 space-y-0.5">
                {diagnosisResult.weak_sub_elements.map((item: string, i: number) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <button
          onClick={onExitExam}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm py-3 rounded-xl shadow-sm transition"
        >
          Selesai & Kembali ke Beranda
        </button>
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  const currentAnswer = answers[currentQ.id];
  const answeredCount = Object.keys(answers).length;

  const handleSelectSingle = (opsiId: string) => {
    setAnswers((prev) => ({ ...prev, [currentQ.id]: opsiId }));
  };

  const handleToggleMCMA = (opsiId: string) => {
    const prevList: string[] = Array.isArray(currentAnswer) ? currentAnswer : [];
    const nextList = prevList.includes(opsiId)
      ? prevList.filter((id) => id !== opsiId)
      : [...prevList, opsiId].sort();
    setAnswers((prev) => ({ ...prev, [currentQ.id]: nextList }));
  };

  const handleSelectKategori = (pernyataanId: string, labelVal: string) => {
    const prevMap: Record<string, string> =
      currentAnswer && typeof currentAnswer === 'object' && !Array.isArray(currentAnswer)
        ? currentAnswer
        : {};
    setAnswers((prev) => ({
      ...prev,
      [currentQ.id]: { ...prevMap, [pernyataanId]: labelVal },
    }));
  };

  const handleSubmitExam = async () => {
    if (answeredCount < questions.length) {
      const confirmSubmit = window.confirm(
        `Baru ${answeredCount} dari ${questions.length} soal dijawab. Yakin ingin mengakhiri tes?`
      );
      if (!confirmSubmit) return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      const { data, error } = await supabase.rpc('student_submit_exam', {
        p_student_id: student.id,
        p_cycle_id: cycle.id,
        p_mapel: mapel,
        p_answers: answers,
      });
      if (error) throw error;
      if (!data.success) {
        setErrorMsg(data.message || 'Gagal mengirim jawaban.');
      } else {
        localStorage.removeItem(storageKey);
        localStorage.removeItem('pandu_exam_payload');
        setDiagnosisResult(data);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Terjadi gangguan koneksi saat mengirim jawaban.');
    } finally {
      setSubmitting(false);
    }
  };

  const isSesuaiFormat = currentQ.pertanyaan.toUpperCase().includes('SESUAI');
  const kategoriChoices = isSesuaiFormat ? ['Sesuai', 'Tidak Sesuai'] : ['Benar', 'Salah'];

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl p-3.5 shadow-sm border border-gray-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold text-blue-600 uppercase">
            Soal {currentIndex + 1} dari {questions.length} • {currentQ.elemen}
          </span>
          <h3 className="font-bold text-sm text-gray-800">
            {student.nama_siswa} ({student.nisn})
          </h3>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="text-xs text-gray-400 mr-1">Ukuran Teks:</span>
          {[
            { id: 'text-sm', label: 'A-' },
            { id: 'text-base', label: 'A' },
            { id: 'text-lg', label: 'A+' },
          ].map((sz) => (
            <button
              key={sz.id}
              onClick={() => setFontSize(sz.id as any)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                fontSize === sz.id
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-gray-50 text-gray-700 border-gray-200'
              }`}
            >
              {sz.label}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      <div className={`grid grid-cols-1 lg:grid-cols-2 gap-4 ${fontSize}`}>
        <div>
          <StimulusRenderer
            type={currentQ.stimulus_type}
            payload={currentQ.stimulus_payload}
          />
        </div>

        <div className="bg-white rounded-2xl p-4 lg:p-5 shadow-sm border border-gray-100 space-y-4">
          <p className="font-semibold text-gray-800 leading-relaxed">
            {currentQ.pertanyaan}
          </p>

          {currentQ.question_type === 'pg_tunggal' && (
            <div className="space-y-2.5">
              {(currentQ.opsi || []).map((opt: any) => {
                const selected = currentAnswer === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectSingle(opt.id)}
                    className={`w-full text-left p-3.5 rounded-xl border-2 flex items-start gap-3 transition ${
                      selected
                        ? 'border-blue-600 bg-blue-50/70 text-blue-900 font-medium'
                        : 'border-gray-200 hover:border-blue-300 text-gray-700'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                        selected ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {opt.id}
                    </span>
                    <span className="pt-0.5">{opt.teks}</span>
                  </button>
                );
              })}
            </div>
          )}

          {currentQ.question_type === 'pgk_mcma' && (
            <div className="space-y-2.5">
              <div className="text-xs font-medium text-amber-700 bg-amber-50 px-3 py-1.5 rounded-lg">
                Boleh memilih lebih dari satu jawaban benar
              </div>
              {(currentQ.opsi || []).map((opt: any) => {
                const checked = Array.isArray(currentAnswer) && currentAnswer.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleToggleMCMA(opt.id)}
                    className={`w-full text-left p-3.5 rounded-xl border-2 flex items-start gap-3 transition ${
                      checked
                        ? 'border-blue-600 bg-blue-50/70 text-blue-900 font-medium'
                        : 'border-gray-200 hover:border-blue-300 text-gray-700'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold shrink-0 border ${
                        checked
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-transparent border-gray-300'
                      }`}
                    >
                      ✓
                    </span>
                    <span>{opt.teks}</span>
                  </button>
                );
              })}
            </div>
          )}

          {currentQ.question_type === 'pgk_kategori' && (
            <div className="overflow-x-auto border border-gray-200 rounded-xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-gray-100 text-gray-700 border-b border-gray-200">
                    <th className="p-3 font-semibold">Pernyataan</th>
                    {kategoriChoices.map((ch) => (
                      <th key={ch} className="p-3 text-center font-semibold w-24">
                        {ch}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {(currentQ.opsi || []).map((item: any) => {
                    const val = currentAnswer?.[item.id];
                    return (
                      <tr key={item.id} className="hover:bg-gray-50">
                        <td className="p-3 text-gray-700">{item.pernyataan}</td>
                        {kategoriChoices.map((ch) => (
                          <td key={ch} className="p-3 text-center">
                            <input
                              type="radio"
                              name={`${currentQ.id}_${item.id}`}
                              checked={val === ch}
                              onChange={() => handleSelectKategori(item.id, ch)}
                              className="w-4 h-4 text-blue-600 cursor-pointer"
                            />
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            className="px-3.5 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 disabled:opacity-40 flex items-center gap-1"
          >
            <ChevronLeft className="w-4 h-4" /> Sebelumnya
          </button>

          <button
            type="button"
            onClick={() =>
              setFlagged((prev) => ({ ...prev, [currentQ.id]: !prev[currentQ.id] }))
            }
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border ${
              flagged[currentQ.id]
                ? 'bg-amber-400 text-gray-900 border-amber-500'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            <Flag className="w-3.5 h-3.5" /> Ragu-ragu
          </button>

          {currentIndex < questions.length - 1 ? (
            <button
              type="button"
              onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold flex items-center gap-1"
            >
              Berikutnya <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handleSubmitExam}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
            >
              <Send className="w-3.5 h-3.5" />
              {submitting ? 'Menilai...' : 'Selesai & Lihat Diagnosis'}
            </button>
          )}
        </div>

        <div className="pt-2 border-t border-gray-100">
          <p className="text-[11px] font-semibold text-gray-400 mb-2">
            Navigasi Nomor ({answeredCount}/{questions.length} Terjawab)
          </p>
          <div className="flex flex-wrap gap-2">
            {questions.map((q: any, idx: number) => {
              const isAnswered = answers[q.id] !== undefined;
              const isFlag = flagged[q.id];
              const isCurrent = idx === currentIndex;

              let btnStyle = 'bg-gray-100 text-gray-600 border-gray-200';
              if (isFlag) btnStyle = 'bg-amber-400 text-gray-900 border-amber-500';
              else if (isAnswered) btnStyle = 'bg-emerald-600 text-white border-emerald-600';

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  className={`w-9 h-9 rounded-xl text-xs font-bold border transition ${btnStyle} ${
                    isCurrent ? 'ring-2 ring-blue-600 ring-offset-1' : ''
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};