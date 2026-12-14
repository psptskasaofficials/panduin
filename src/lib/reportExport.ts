export interface ReportChartPoint {
  label: string;
  value: number;
}

export interface ReportChart {
  type: 'bar' | 'pie';
  title: string;
  data: ReportChartPoint[];
  valueSuffix?: string;
  excelRange?: { categoryColumn: number; valueColumn: number; startRow: number; endRow: number };
}

export interface ReportSheet {
  name: string;
  rows: Array<Array<string | number | null | undefined>>;
  charts?: ReportChart[];
}

const encoder = new TextEncoder();

function xmlEscape(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function columnName(index: number): string {
  let n = index + 1;
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function worksheetXml(rows: ReportSheet['rows'], hasDrawing = false): string {
  const body = rows.map((row, rowIndex) => {
    const cells = row.map((value, colIndex) => {
      if (value === null || value === undefined || value === '') return '';
      const ref = `${columnName(colIndex)}${rowIndex + 1}`;
      if (typeof value === 'number' && Number.isFinite(value)) {
        return `<c r="${ref}"><v>${value}</v></c>`;
      }
      return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(String(value))}</t></is></c>`;
    }).join('');
    return `<row r="${rowIndex + 1}">${cells}</row>`;
  }).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetData>${body}</sheetData>${hasDrawing ? '<drawing r="rId1"/>' : ""}</worksheet>`;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of data) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function u16(value: number): Uint8Array {
  return new Uint8Array([value & 255, (value >>> 8) & 255]);
}

function u32(value: number): Uint8Array {
  return new Uint8Array([value & 255, (value >>> 8) & 255, (value >>> 16) & 255, (value >>> 24) & 255]);
}

function concat(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const result = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) { result.set(part, offset); offset += part.length; }
  return result;
}

function zipStore(files: Array<{ name: string; content: string }>): Uint8Array {
  const local: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const file of files) {
    const name = encoder.encode(file.name);
    const data = encoder.encode(file.content);
    const crc = crc32(data);
    const header = concat([
      u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0),
      u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), name,
    ]);
    local.push(header, data);
    const centralHeader = concat([
      u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0),
      u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), u16(0),
      u16(0), u16(0), u32(0), u32(offset), name,
    ]);
    central.push(centralHeader);
    offset += header.length + data.length;
  }
  const centralBytes = concat(central);
  const end = concat([
    u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length),
    u32(centralBytes.length), u32(offset), u16(0),
  ]);
  return concat([...local, centralBytes, end]);
}


function excelColumn(index: number): string {
  let n = index + 1, out = '';
  while (n > 0) { const rem = (n - 1) % 26; out = String.fromCharCode(65 + rem) + out; n = Math.floor((n - 1) / 26); }
  return out;
}
function excelChartXml(chart: ReportChart, sheetName: string, index: number): string {
  const range = chart.excelRange;
  if (!range || range.endRow < range.startRow) return '';
  const catCol = excelColumn(range.categoryColumn), valCol = excelColumn(range.valueColumn);
  const prefix = "'" + sheetName.replace(/'/g, "''") + "'!";
  const cats = prefix + "$" + catCol + "$" + range.startRow + ":$" + catCol + "$" + range.endRow;
  const vals = prefix + "$" + valCol + "$" + range.startRow + ":$" + valCol + "$" + range.endRow;
  const title = xmlEscape(chart.title);
  const titleXml = '<c:title><c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="id-ID" sz="1400" b="1"/><a:t>'+title+'</a:t></a:r></a:p></c:rich></c:tx></c:title>';
  const ser = '<c:ser><c:idx val="0"/><c:order val="0"/><c:cat><c:strRef><c:f>'+xmlEscape(cats)+'</c:f></c:strRef></c:cat><c:val><c:numRef><c:f>'+xmlEscape(vals)+'</c:f></c:numRef></c:val></c:ser>';
  let plot = '';
  if (chart.type === 'bar') {
    const catId = 100000 + index * 2, valId = catId + 1;
    plot = '<c:barChart><c:barDir val="col"/><c:grouping val="clustered"/>'+ser+'<c:axId val="'+catId+'"/><c:axId val="'+valId+'"/></c:barChart><c:catAx><c:axId val="'+catId+'"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="b"/><c:crossAx val="'+valId+'"/><c:crosses val="autoZero"/></c:catAx><c:valAx><c:axId val="'+valId+'"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="l"/><c:crossAx val="'+catId+'"/><c:crosses val="autoZero"/></c:valAx>';
  } else plot = '<c:pieChart>'+ser+'<c:firstSliceAng val="0"/></c:pieChart>';
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><c:chart>'+titleXml+'<c:plotArea><c:layout/>'+plot+'</c:plotArea><c:legend><c:legendPos val="r"/></c:legend><c:plotVisOnly val="1"/></c:chart></c:chartSpace>';
}
function excelDrawingXml(count: number): string {
  const anchors = Array.from({length: count}, (_, i) => {
    const col = i * 8;
    return '<xdr:twoCellAnchor><xdr:from><xdr:col>'+col+'</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>1</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from><xdr:to><xdr:col>'+(col+7)+'</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>19</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="'+(i+2)+'" name="Chart '+(i+1)+'"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:id="rId'+(i+1)+'"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>';
  }).join('');
  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">'+anchors+'</xdr:wsDr>';
}

export function downloadExcelWorkbook(filename: string, sheets: ReportSheet[]): void {
  const safeSheets = sheets.slice(0, 20).filter((sheet) => sheet.rows.length > 0);
  if (!safeSheets.length) throw new Error('Tidak ada data laporan untuk diekspor.');
  const chartSheets = safeSheets.map((sheet, sheetIndex) => ({
    sheet, sheetIndex,
    charts: (sheet.charts || []).filter((chart) => chart.excelRange && chart.excelRange.endRow >= chart.excelRange.startRow),
  })).filter((item) => item.charts.length > 0);
  const chartMap = new Map(chartSheets.map((item) => [item.sheetIndex, item]));
  const chartCount = chartSheets.reduce((sum, item) => sum + item.charts.length, 0);
  const drawingOverrides = chartSheets.map((item) => '<Override PartName="/xl/drawings/drawing'+(item.sheetIndex+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>').join('');
  const chartOverrides = Array.from({length: chartCount}, (_, i) => '<Override PartName="/xl/charts/chart'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>').join('');
  const files: Array<{ name: string; content: string }> = [
    { name: '[Content_Types].xml', content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' + safeSheets.map((_, i) => '<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('') + drawingOverrides + chartOverrides + '</Types>' },
    { name: '_rels/.rels', content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
    { name: 'xl/workbook.xml', content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + safeSheets.map((sheet, i) => '<sheet name="'+xmlEscape(sheet.name.slice(0,31))+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('') + '</sheets></workbook>' },
    { name: 'xl/_rels/workbook.xml.rels', content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + safeSheets.map((_, i) => '<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('') + '</Relationships>' },
    ...safeSheets.map((sheet, i) => ({ name: 'xl/worksheets/sheet'+(i+1)+'.xml', content: worksheetXml(sheet.rows, chartMap.has(i)) })),
    ...chartSheets.flatMap((item) => {
      const drawingId = item.sheetIndex + 1;
      const firstChart = chartSheets.slice(0, chartSheets.indexOf(item)).reduce((sum, entry) => sum + entry.charts.length, 0);
      const chartRels = item.charts.map((_, i) => '<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart" Target="../charts/chart'+(firstChart+i+1)+'.xml"/>').join('');
      return [
        { name: 'xl/worksheets/_rels/sheet'+drawingId+'.xml.rels', content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing'+drawingId+'.xml"/></Relationships>' },
        { name: 'xl/drawings/drawing'+drawingId+'.xml', content: excelDrawingXml(item.charts.length) },
        { name: 'xl/drawings/_rels/drawing'+drawingId+'.xml.rels', content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+chartRels+'</Relationships>' },
        ...item.charts.map((chart, i) => ({ name: 'xl/charts/chart'+(firstChart+i+1)+'.xml', content: excelChartXml(chart, item.sheet.name, firstChart+i+1) })),
      ];
    }),
  ];
  const zipBytes = zipStore(files);
  const blob = new Blob([zipBytes.buffer as ArrayBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  anchor.click();
  URL.revokeObjectURL(url);
}


function renderReportChart(chart: ReportChart): string {
  const data = chart.data.filter((item) => Number.isFinite(item.value) && item.value >= 0);
  if (!data.length || data.every((item) => item.value === 0)) {
    return `<div class="chart"><h3>${xmlEscape(chart.title)}</h3><p>Tidak ada data untuk divisualisasikan.</p></div>`;
  }
  if (chart.type === 'bar') {
    const max = Math.max(1, ...data.map((item) => item.value));
    const rows = data.map((item) => {
      const width = Math.max(0, Math.min(100, (item.value / max) * 100));
      return `<div class="bar-row"><div class="bar-label">${xmlEscape(item.label)}</div><div class="bar-track"><div class="bar-fill" style="width:${width}%"></div></div><strong>${item.value}${xmlEscape(chart.valueSuffix ?? '%')}</strong></div>`;
    }).join('');
    return `<div class="chart"><h3>${xmlEscape(chart.title)}</h3>${rows}</div>`;
  }
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const colors = ['#2563eb', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6'];
  let offset = 0;
  const circumference = 2 * Math.PI * 42;
  const circles = data.map((item, index) => {
    const length = (item.value / total) * circumference;
    const circle = `<circle cx="55" cy="55" r="42" fill="none" stroke="${colors[index % colors.length]}" stroke-width="18" stroke-dasharray="${length} ${circumference - length}" stroke-dashoffset="${-offset}" transform="rotate(-90 55 55)"/>`;
    offset += length;
    return circle;
  }).join('');
  const legend = data.map((item, index) => `<div class="legend-item"><i style="background:${colors[index % colors.length]}"></i><span>${xmlEscape(item.label)}: ${item.value} (${Math.round(item.value / total * 100)}%)</span></div>`).join('');
  return `<div class="chart"><h3>${xmlEscape(chart.title)}</h3><div class="pie-layout"><svg viewBox="0 0 110 110" role="img" aria-label="${xmlEscape(chart.title)}">${circles}</svg><div class="legend">${legend}</div></div></div>`;
}

export function printReportDocument(title: string, subtitle: string, sheets: ReportSheet[], targetWindow?: Window | null): void {
  if (!sheets.some((sheet) => sheet.rows.length > 1)) throw new Error('Tidak ada data laporan untuk dicetak.');
  const sections = sheets.map((sheet) => {
    const isStudentCompetencySheet = sheet.name.startsWith('Kompetensi ') &&
      String(sheet.rows?.[0]?.[0] || '') === 'Nama murid';
    const [firstRow, ...remainingRows] = sheet.rows;
    const headers = isStudentCompetencySheet ? (remainingRows[0] || []) : (firstRow || []);
    const rows = isStudentCompetencySheet ? remainingRows.slice(1) : remainingRows;
    const charts = (sheet.charts || []).map(renderReportChart).join('');
    const head = (headers || []).map((cell) => `<th>${xmlEscape(String(cell ?? ''))}</th>`).join('');
    const body = rows.map((row) => `<tr>${row.map((cell) => `<td>${xmlEscape(String(cell ?? ''))}</td>`).join('')}</tr>`).join('');
    const identity = isStudentCompetencySheet
      ? `<div class="student-meta">${firstRow.map((cell, index) => index % 2 === 0 ? `<strong>${xmlEscape(String(cell ?? ''))}</strong>` : `<span>${xmlEscape(String(cell ?? ''))}</span>`).join('')}</div>`
      : '';
    return `<section class="${isStudentCompetencySheet ? 'student-competency' : ''}"><h2>${xmlEscape(sheet.name)}</h2>${identity}${charts}<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></section>`;
  }).join('');
  const win = targetWindow || window.open('', '_blank');
  if (!win) throw new Error('Jendela cetak diblokir browser. Izinkan pop-up untuk mengunduh PDF.');
  win.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>${xmlEscape(title)}</title><style>
    @page{size:A4 landscape;margin:12mm}body{font:11px Arial,sans-serif;color:#172033}h1{font-size:20px;margin:0 0 6px}h2{font-size:14px;margin:18px 0 8px}p{color:#475569;margin:0 0 14px}table{width:100%;border-collapse:collapse;font-size:9px}th,td{border:1px solid #cbd5e1;padding:5px;text-align:left;vertical-align:top}th{background:#eaf0f8}tr{break-inside:avoid}section{break-inside:auto}section+section{break-before:page}.student-competency{break-before:page;break-inside:avoid}.student-meta{display:flex;flex-wrap:wrap;gap:6px 10px;padding:8px 10px;margin:6px 0 10px;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:6px}.student-meta strong{color:#334155}.student-meta span{margin-right:12px}.chart{border:1px solid #dbe3ef;border-radius:8px;padding:12px;margin:12px 0;break-inside:avoid}.chart h3{font-size:12px;margin:0 0 10px}.bar-row{display:grid;grid-template-columns:150px 1fr 45px;gap:8px;align-items:center;margin:7px 0}.bar-label{overflow-wrap:anywhere}.bar-track{height:12px;background:#edf2f7;border-radius:8px;overflow:hidden}.bar-fill{height:100%;background:#2563eb;border-radius:8px}.pie-layout{display:flex;align-items:center;gap:18px}.pie-layout svg{width:130px;height:130px;flex:none}.legend{display:grid;gap:6px}.legend-item{display:flex;align-items:center;gap:7px}.legend-item i{width:10px;height:10px;border-radius:50%;display:inline-block}@media screen{body{padding:18px}}
  </style></head><body><h1>${xmlEscape(title)}</h1><p>${xmlEscape(subtitle)}</p>${sections}<script>window.onload=()=>window.print();</script></body></html>`);
  win.document.close();
}
