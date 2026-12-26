import { strToU8, zipSync } from 'fflate';

export type Sheet = { name: string; head: string[]; rows: (string | number | boolean | null | undefined)[][] };
const esc = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const col = (i: number): string => (i < 26 ? '' : col(Math.floor(i / 26) - 1)) + String.fromCharCode(65 + (i % 26));

/** A plain Excel file: one sheet for each list, bold headings, numbers stay numbers. */
export function workbook(sheets: Sheet[]): Uint8Array {
  const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', P = 'http://schemas.openxmlformats.org/package/2006';
  const cell = (v: Sheet['rows'][0][0], r: number, c: number, s = 0) => (v === null || v === undefined || v === '' ? '' : typeof v === 'number' ? `<c r="${col(c)}${r}" s="${s}"><v>${v}</v></c>` : `<c r="${col(c)}${r}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${esc(typeof v === 'boolean' ? (v ? 'yes' : 'no') : v)}</t></is></c>`);
  const f: Record<string, Uint8Array> = {};
  const put = (n: string, t: string) => { f[n] = strToU8(X + t); };
  sheets.forEach((s, i) => put(`xl/worksheets/sheet${i + 1}.xml`, `<worksheet xmlns="${M}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${s.head.map((_, c) => `<col min="${c + 1}" max="${c + 1}" width="${Math.min(60, Math.max(10, ...[s.head[c], ...s.rows.map((r) => r[c])].map((v) => String(v ?? '').length + 2)))}" customWidth="1"/>`).join('')}</cols><sheetData>${[s.head, ...s.rows].map((r, y) => `<row r="${y + 1}">${r.map((v, x) => cell(v, y + 1, x, y ? 0 : 1)).join('')}</row>`).join('')}</sheetData></worksheet>`));
  put('xl/workbook.xml', `<workbook xmlns="${M}" xmlns:r="${R}"><sheets>${sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`);
  put('xl/styles.xml', `<styleSheet xmlns="${M}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf fontId="0"/><xf fontId="1" applyFont="1"/></cellXfs></styleSheet>`);
  put('xl/_rels/workbook.xml.rels', `<Relationships xmlns="${P}/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`);
  put('_rels/.rels', `<Relationships xmlns="${P}/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  const T = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
  put('[Content_Types].xml', `<Types xmlns="${P}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${T}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${T}styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${T}worksheet+xml"/>`).join('')}</Types>`);
  return zipSync(f);
}
