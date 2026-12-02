import React from 'react';
import { Calculator } from 'lucide-react';
import { MathText } from './MathText';

interface MathNotationToolbarProps {
  label?: string;
  previewText?: string;
  onInsert: (snippet: string) => void;
}

const MATH_SNIPPETS: Array<{ label: string; title: string; value: string }> = [
  { label: 'a/b', title: 'Sisipkan Pecahan (contoh: 3/4)', value: '$\\frac{a}{b}$' },
  { label: 'xⁿ', title: 'Sisipkan Pangkat', value: '$x^{2}$' },
  { label: '√x', title: 'Sisipkan Akar Kuadrat', value: '$\\sqrt{x}$' },
  { label: 'x₁', title: 'Sisipkan Indeks Bawah', value: '$x_{1}$' },
  { label: '×', title: 'Kali', value: '×' },
  { label: '÷', title: 'Bagi', value: '÷' },
  { label: '±', title: 'Kurang Lebih', value: '±' },
  { label: '≠', title: 'Tidak Sama Dengan', value: '≠' },
  { label: '≤', title: 'Kurang Dari Sama Dengan', value: '≤' },
  { label: '≥', title: 'Lebih Dari Sama Dengan', value: '≥' },
  { label: '≈', title: 'Kira-kira Sama Dengan', value: '≈' },
  { label: '²', title: 'Kuadrat (²)', value: '²' },
  { label: '³', title: 'Kubik (³)', value: '³' },
  { label: '½', title: 'Setengah (½)', value: '½' },
  { label: '¾', title: 'Tiga Perempat (¾)', value: '¾' },
  { label: '°', title: 'Derajat (°)', value: '°' },
  { label: '∠', title: 'Sudut', value: '∠' },
  { label: '△', title: 'Segitiga', value: '△' },
  { label: 'π', title: 'Pi (π)', value: 'π' },
  { label: '∞', title: 'Tak Hingga', value: '∞' },
];

/**
 * Toolbar ringkas untuk menyisipkan simbol & notasi matematika pada stimulus, pertanyaan, maupun opsi.
 */
export const MathNotationToolbar: React.FC<MathNotationToolbarProps> = ({
  label = 'Notasi Matematika',
  previewText,
  onInsert,
}) => {
  const showPreview = Boolean(previewText && previewText.includes('$'));

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-1 p-1.5 rounded-lg bg-slate-100/90 border border-slate-200">
        <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-indigo-800 px-1.5">
          <Calculator className="w-3 h-3" />
          <span>{label}:</span>
        </span>
        {MATH_SNIPPETS.map((item) => (
          <button
            key={item.label}
            type="button"
            title={item.title}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onInsert(item.value)}
            className="px-1.5 py-0.5 rounded bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 text-[11px] font-bold text-slate-700 hover:text-indigo-700 transition"
          >
            {item.label}
          </button>
        ))}
      </div>

      {showPreview && (
        <div className="px-2.5 py-1.5 rounded-lg bg-indigo-50/70 border border-indigo-200 text-[11px] text-slate-800">
          <span className="font-bold text-indigo-800 mr-1.5">Pratinjau Notasi:</span>
          <MathText text={previewText} />
        </div>
      )}
    </div>
  );
};
