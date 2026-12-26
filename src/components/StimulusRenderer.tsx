import React from 'react';
import { isValidImageSrc } from '../lib/imageUpload';
import { MathText } from './MathText';
import { MarkdownTextWithTables } from './MarkdownTextWithTables';
import { QuestionImage } from './QuestionImage';

interface StimulusRendererProps {
  type: 'teks' | 'tabel_json' | 'chart_json' | 'gambar_url' | 'text' | 'table' | 'chart' | 'none';
  payload: any;
}

export const StimulusRenderer: React.FC<StimulusRendererProps> = ({ type, payload }) => {
  if (!payload) return null;

  const normalizedPayload = typeof payload === 'string'
    ? (() => {
        const trimmed = payload.trim();
        if (trimmed.startsWith('https://') || trimmed.startsWith('http://') || trimmed.startsWith('data:image/')) {
          return { gambar_url: trimmed };
        }
        if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
          try {
            const parsed = JSON.parse(trimmed);
            if (parsed && typeof parsed === 'object') return parsed;
          } catch {
            // Keep malformed JSON visible as readable stimulus text below.
          }
        }
        return { body: payload };
      })()
    : payload;
  const inferredType = type === 'none'
    ? (normalizedPayload.gambar_url || normalizedPayload.image_url || normalizedPayload.url || normalizedPayload.src
        ? 'gambar_url'
        : Array.isArray(normalizedPayload.headers) && Array.isArray(normalizedPayload.rows)
          ? 'tabel_json'
          : Array.isArray(normalizedPayload.bars) || (Array.isArray(normalizedPayload.labels) && Array.isArray(normalizedPayload.values))
            ? 'chart_json'
            : normalizedPayload.body || normalizedPayload.teks || normalizedPayload.text
              ? 'teks'
              : 'none')
    : type;
  const data = normalizedPayload;
  if (inferredType === 'none') return null;

  const title = data.judul || data.title;
  const imgSrc = data.gambar_url || data.image_url || data.url || data.src;
  const extraImages: string[] = Array.isArray(data.extra_images)
    ? data.extra_images.filter((s: any) => isValidImageSrc(s))
    : [];
  const allImgs = [imgSrc, ...extraImages].filter((s) => isValidImageSrc(s));

  // 1. RENDER TEKS BACAAN (CERPEN / TEKS INFORMASI) + OPSIONAL GAMBAR
  if (inferredType === 'teks' || inferredType === 'text') {
    const bodyText = data.teks || data.body || data.text;
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 lg:p-5 space-y-3">
        {title && (
          <h4 className="font-bold text-center text-gray-800 text-base">
            <MathText text={title} />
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
            {data.caption && (
              <span className="text-xs text-gray-500 mt-1 italic"><MathText text={data.caption} /></span>
            )}
          </div>
        )}
        {bodyText && (
          <p className="text-gray-700 leading-relaxed whitespace-pre-line text-justify">
            <MarkdownTextWithTables text={bodyText} />
          </p>
        )}
      </div>
    );
  }

  // 2. RENDER TABEL DATA TERSTRUKTUR
  if (inferredType === 'tabel_json' || inferredType === 'table') {
    const headers: string[] = data.headers || [];
    const rows: string[][] = data.rows || [];
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
        {title && (
          <h4 className="font-bold text-center text-gray-800 text-sm lg:text-base">
            <MathText text={title} />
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
                    <MathText text={h} />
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
  if (inferredType === 'chart_json' || inferredType === 'chart') {
    const bars: Array<{ label: string; value: number }> = Array.isArray(data.bars)
      ? data.bars
      : (data.labels || []).map((lbl: string, idx: number) => ({
          label: lbl,
          value: Number((data.values || [])[idx] || 0),
        }));
    const labels = bars.map((b) => b.label);
    const values = bars.map((b) => Number(b.value) || 0);
    const maxVal = Math.max(...values, 10);
    const chartHeight = 160;

    return (
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
        {title && (
          <h4 className="font-bold text-center text-gray-800 text-sm lg:text-base">
            <MathText text={title} />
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
          {(data.y_label || data.unit) && (
            <div className="text-xs font-semibold text-gray-500 mb-2">
              <MathText text={data.y_label || `Satuan: ${data.unit}`} />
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
                <MathText text={lbl} />
              </div>
            ))}
          </div>
          {data.x_label && (
            <div className="text-center text-xs font-semibold text-gray-500 mt-2">
              <MathText text={data.x_label} />
            </div>
          )}
        </div>
      </div>
    );
  }

  // 4. RENDER GAMBAR MURNI (INFOGRAFIK / GEOMETRI)
  if (inferredType === 'gambar_url' && isValidImageSrc(imgSrc)) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col items-center space-y-2">
        {title && <h4 className="font-bold text-center text-gray-800 text-sm"><MathText text={title} /></h4>}
        <QuestionImage
          src={imgSrc}
          alt={data.caption || title || 'Stimulus Gambar'}
          className="max-h-64 max-w-full rounded-xl object-contain bg-white border border-gray-200 p-2"
        />
        {data.caption && (
          <p className="text-xs text-gray-600 text-center"><MathText text={data.caption} /></p>
        )}
      </div>
    );
  }

  return null;
};