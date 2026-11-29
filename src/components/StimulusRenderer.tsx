import React from 'react';

interface StimulusRendererProps {
  type: 'teks' | 'tabel_json' | 'chart_json' | 'gambar_url';
  payload: any;
}

export const StimulusRenderer: React.FC<StimulusRendererProps> = ({ type, payload }) => {
  if (!payload) return null;

  // 1. RENDER TEKS BACAAN (CERPEN / TEKS INFORMASI) + OPSIONAL GAMBAR
  if (type === 'teks') {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 lg:p-5 space-y-3">
        {payload.judul && (
          <h4 className="font-bold text-center text-gray-800 text-base">
            {payload.judul}
          </h4>
        )}
        {payload.gambar_url && (
          <div className="flex flex-col items-center">
            <img
              src={payload.gambar_url}
              alt={payload.judul || 'Ilustrasi bacaan'}
              className="max-h-56 rounded-xl object-contain border border-gray-200 bg-white p-1"
            />
            {payload.caption && (
              <span className="text-[11px] text-gray-500 mt-1 italic">{payload.caption}</span>
            )}
          </div>
        )}
        <p className="text-gray-700 leading-relaxed whitespace-pre-line text-justify">
          {payload.teks}
        </p>
      </div>
    );
  }

  // 2. RENDER TABEL DATA TERSTRUKTUR
  if (type === 'tabel_json') {
    const headers: string[] = payload.headers || [];
    const rows: string[][] = payload.rows || [];
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
        {payload.judul && (
          <h4 className="font-bold text-center text-gray-800 text-sm lg:text-base">
            {payload.judul}
          </h4>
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
                      {cell}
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
  if (type === 'chart_json') {
    const labels: string[] = payload.labels || [];
    const values: number[] = payload.values || [];
    const maxVal = Math.max(...values, 10);
    const chartHeight = 160;

    return (
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
        {payload.judul && (
          <h4 className="font-bold text-center text-gray-800 text-sm lg:text-base">
            {payload.judul}
          </h4>
        )}
        <div className="bg-white border border-gray-200 rounded-xl p-4">
          {payload.y_label && (
            <div className="text-[11px] font-semibold text-gray-500 mb-2">{payload.y_label}</div>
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
  if (type === 'gambar_url') {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col items-center space-y-2">
        <img
          src={payload.gambar_url || payload.url}
          alt={payload.caption || 'Stimulus Gambar'}
          className="max-h-64 rounded-xl object-contain bg-white border border-gray-200 p-2"
        />
        {payload.caption && (
          <p className="text-xs text-gray-600 text-center">{payload.caption}</p>
        )}
      </div>
    );
  }

  return null;
};