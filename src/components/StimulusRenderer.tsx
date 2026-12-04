import React from 'react';
import { isValidImageSrc } from '../lib/imageUpload';
import { MathText } from './MathText';
import { QuestionImage } from './QuestionImage';

interface StimulusRendererProps {
  type: 'teks' | 'tabel_json' | 'chart_json' | 'gambar_url' | 'text' | 'table' | 'chart' | 'none';
  payload: any;
}

export const StimulusRenderer: React.FC<StimulusRendererProps> = ({ type, payload }) => {
  if (!payload || type === 'none') return null;

  const title = payload.judul || payload.title;
  const imgSrc = payload.gambar_url || payload.image_url || payload.url;
  const extraImages: string[] = Array.isArray(payload.extra_images)
    ? payload.extra_images.filter((s: any) => isValidImageSrc(s))
    : [];
  const allImgs = [imgSrc, ...extraImages].filter((s) => isValidImageSrc(s));

  // 1. RENDER TEKS BACAAN (CERPEN / TEKS INFORMASI) + OPSIONAL GAMBAR
  if (type === 'teks' || type === 'text') {
    const bodyText = payload.teks || payload.body || payload.text;
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 lg:p-5 space-y-3">
        {title && (
          <h4 className="font-bold text-center text-gray-800 text-base">
            {title}
          </h4>
        )}
        {allImgs.length > 0 && (
          <div className="flex flex-col items-center gap-2">
            {allImgs.map((src, i) => (
              <QuestionImage
                key={i}
                src={src}
                alt={title ? `${title} (${i + 1})` : `Ilustrasi bacaan ${i + 1}`}
                className="max-h-56 max-w-full rounded-xl object-contain border border-gray-200 bg-white p-1"
              />
            ))}
            {payload.caption && (
              <span className="text-[11px] text-gray-500 mt-1 italic">{payload.caption}</span>
            )}
          </div>
        )}
        {bodyText && (
          <p className="text-gray-700 leading-relaxed whitespace-pre-line text-justify">
            <MathText text={bodyText} />
          </p>
        )}
      </div>
    );
  }

  // 2. RENDER TABEL DATA TERSTRUKTUR
  if (type === 'tabel_json' || type === 'table') {
    const headers: string[] = payload.headers || [];
    const rows: string[][] = payload.rows || [];
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
        {title && (
          <h4 className="font-bold text-center text-gray-800 text-sm lg:text-base">
            {title}
          </h4>
        )}
        {isValidImageSrc(imgSrc) && (
          <QuestionImage
            src={imgSrc}
            alt={title || 'Ilustrasi tabel'}
            className="max-h-56 max-w-full mx-auto rounded-xl object-contain border border-gray-200 bg-white p-1"
          />
        )}
        <div className="overflow-x-auto rounded-xl border border-gray-300 bg-white">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-blue-600 text-white">
                {headers.map((h, idx) => (
                  <th key={idx} className="px-3.5 py-2.5 font-semibold border-r border-blue-500 last:border-r-0">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {rows.map((row, rIdx) => (
                <tr key={rIdx} className={rIdx % 2 === 1 ? 'bg-gray-50' : 'bg-white'}>
                  {row.map((cell, cIdx) => (
                    <td key={cIdx} className="px-3.5 py-2 text-gray-700 border-r border-gray-200 last:border-r-0">
                      <MathText text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 3. RENDER GRAFIK BATANG SVG RINGAN & TAJAM (HEMAT EGRESS)
  if (type === 'chart_json' || type === 'chart') {
    const bars: Array<{ label: string; value: number }> = Array.isArray(payload.bars)
      ? payload.bars
      : (payload.labels || []).map((lbl: string, idx: number) => ({
          label: lbl,
          value: Number((payload.values || [])[idx] || 0),
        }));
    const labels = bars.map((b) => b.label);
    const values = bars.map((b) => Number(b.value) || 0);
    const maxVal = Math.max(...values, 10);
    const chartHeight = 160;

    return (
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
        {title && (
          <h4 className="font-bold text-center text-gray-800 text-sm lg:text-base">
            {title}
          </h4>
        )}
        {isValidImageSrc(imgSrc) && (
          <QuestionImage
            src={imgSrc}
            alt={title || 'Ilustrasi grafik'}
            className="max-h-56 max-w-full mx-auto rounded-xl object-contain border border-gray-200 bg-white p-1"
          />
        )}
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          {(payload.y_label || payload.unit) && (
            <div className="text-[11px] font-semibold text-gray-500 mb-2">
              {payload.y_label || `Satuan: ${payload.unit}`}
            </div>
          )}
          <div className="flex items-end justify-around gap-3 h-48 pt-6 pb-2 px-2 border-b-2 border-l-2 border-gray-400">
            {values.map((val, idx) => {
              const barHeight = Math.round((val / maxVal) * chartHeight);
              return (
                <div key={idx} className="flex flex-col items-center flex-1 max-w-[64px]">
                  <span className="text-xs font-bold text-blue-700 mb-1">{val}</span>
                  <div
                    style={{ height: `${barHeight}px` }}
                    className="w-full bg-blue-500 hover:bg-blue-600 rounded-t-lg transition-all shadow-sm"
                  />
                </div>
              );
            })}
          </div>
          <div className="flex justify-around gap-3 pt-2 px-2">
            {labels.map((lbl, idx) => (
              <div key={idx} className="flex-1 max-w-[64px] text-center text-xs font-medium text-gray-700">
                {lbl}
              </div>
            ))}
          </div>
          {payload.x_label && (
            <div className="text-center text-[11px] font-semibold text-gray-500 mt-2">
              {payload.x_label}
            </div>
          )}
        </div>
      </div>
    );
  }

  // 4. RENDER GAMBAR MURNI (INFOGRAFIK / GEOMETRI)
  if (type === 'gambar_url' && isValidImageSrc(imgSrc)) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col items-center space-y-2">
        {title && <h4 className="font-bold text-center text-gray-800 text-sm">{title}</h4>}
        <QuestionImage
          src={imgSrc}
          alt={payload.caption || title || 'Stimulus Gambar'}
          className="max-h-64 max-w-full rounded-xl object-contain bg-white border border-gray-200 p-2"
        />
        {payload.caption && (
          <p className="text-xs text-gray-600 text-center">{payload.caption}</p>
        )}
      </div>
    );
  }

  return null;
};