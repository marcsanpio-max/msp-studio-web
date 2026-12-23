/* MAVI — a small .xlsx writer (no library). One workbook, one or more sheets, MAVI colours,
   real number formats (%, x, $, dates) and SEC links as HYPERLINK formulas. Stored zip, no compression.
   sheet = {name, title, sub, cols:[{h, w, f}], rows:[[...]], notes:[...]}
   f: text · bold · pct (value given in %, e.g. 10.5) · x (multiple) · usd ($ per share) · musd ($M) · date (from yyyy-mm-dd, shown as Jul 2, 2015) · link (url) · num1 */
(() => {
const enc = new TextEncoder();
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 } return t })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0 };
function zip(files) { // files: [[path, string]]
  const parts = [], dir = []; let off = 0;
  const u16 = v => [v & 255, (v >>> 8) & 255], u32 = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
  for (const [p, s] of files) {
    const name = enc.encode(p), data = enc.encode(s), c = crc32(data);
    const head = [...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0)];
    parts.push(new Uint8Array(head), name, data);
    dir.push([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(data.length), ...u32(data.length), ...u16(name.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)], name);
    off += head.length + name.length + data.length;
  }
  let size = 0; const cd = []; for (let i = 0; i < dir.length; i += 2) { const h = new Uint8Array(dir[i]); cd.push(h, dir[i + 1]); size += h.length + dir[i + 1].length }
  const end = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(size), ...u32(off), ...u16(0)]);
  return new Blob([...parts, ...cd, end], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
const x = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
const col = i => { let s = ""; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = (i - m - 1) / 26 } return s };
// style ids (cellXfs order below)
const S = { text: 4, bold: 12, pct: 5, x: 6, usd: 7, musd: 8, date: 9, link: 10, num1: 11 };
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="6"><numFmt numFmtId="164" formatCode="0.0#%"/><numFmt numFmtId="165" formatCode="0.0#&quot;x&quot;"/><numFmt numFmtId="166" formatCode="&quot;$&quot;#,##0.00"/><numFmt numFmtId="167" formatCode="&quot;$&quot;#,##0&quot;M&quot;"/><numFmt numFmtId="168" formatCode="mmm d, yyyy"/><numFmt numFmtId="169" formatCode="#,##0.0"/></numFmts>
<fonts count="6"><font><sz val="10"/><color rgb="FF1B2A33"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="15"/><color rgb="FF14232E"/><name val="Calibri"/><family val="2"/></font><font><u/><sz val="10"/><color rgb="FF1F6FA8"/><name val="Calibri"/><family val="2"/></font><font><i/><sz val="9"/><color rgb="FF6B7C85"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="10"/><color rgb="FF14232E"/><name val="Calibri"/><family val="2"/></font></fonts>
<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF14232E"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF6F0E4"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="medium"><color rgb="FFC9A86A"/></bottom><diagonal/></border><border><left/><right/><top/><bottom style="hair"><color rgb="FFD5DCE0"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="13">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="0" fillId="0" borderId="2" xfId="0" applyBorder="1"/>
<xf numFmtId="164" fontId="0" fillId="0" borderId="2" xfId="0" applyNumberFormat="1" applyBorder="1"/>
<xf numFmtId="165" fontId="0" fillId="0" borderId="2" xfId="0" applyNumberFormat="1" applyBorder="1"/>
<xf numFmtId="166" fontId="0" fillId="0" borderId="2" xfId="0" applyNumberFormat="1" applyBorder="1"/>
<xf numFmtId="167" fontId="0" fillId="0" borderId="2" xfId="0" applyNumberFormat="1" applyBorder="1"/>
<xf numFmtId="168" fontId="0" fillId="0" borderId="2" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="2" xfId="0" applyFont="1" applyBorder="1"/>
<xf numFmtId="169" fontId="0" fillId="0" borderId="2" xfId="0" applyNumberFormat="1" applyBorder="1"/>
<xf numFmtId="0" fontId="5" fillId="3" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
const serial = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ""); return m ? (Date.UTC(+m[1], +m[2] - 1, +m[3]) - Date.UTC(1899, 11, 30)) / 864e5 : null };
function cell(ref, v, f) {
  if (v == null || v === "" || (typeof v === "number" && !isFinite(v))) return `<c r="${ref}" s="${S.text}"/>`;
  if (f === "link") return `<c r="${ref}" s="${S.link}" t="str"><f>HYPERLINK("${x(v).replace(/&quot;/g, "")}","SEC filing")</f><v>SEC filing</v></c>`;
  if (f === "date") { const n = serial(v); if (n != null) return `<c r="${ref}" s="${S.date}"><v>${n}</v></c>` }
  if (["pct", "x", "usd", "musd", "num1"].includes(f) && typeof v === "number") return `<c r="${ref}" s="${S[f]}"><v>${f === "pct" ? +(v / 100).toFixed(8) : v}</v></c>`;
  return `<c r="${ref}" s="${S[f] || S.text}" t="inlineStr"><is><t xml:space="preserve">${x(v)}</t></is></c>`;
}
function sheetXml(sh) {
  const nc = sh.cols.length, rows = []; let r = 1;
  const txt = (s, st) => `<c r="A${r}" s="${st}" t="inlineStr"><is><t xml:space="preserve">${x(s)}</t></is></c>`;
  rows.push(`<row r="${r}" ht="22" customHeight="1">${txt(sh.title, 2)}</row>`); r++;
  if (sh.sub) { rows.push(`<row r="${r}">${txt(sh.sub, 3)}</row>`); r++ }
  r++; const hr = r;
  rows.push(`<row r="${r}" ht="28" customHeight="1">${sh.cols.map((c, i) => `<c r="${col(i)}${r}" s="1" t="inlineStr"><is><t>${x(c.h)}</t></is></c>`).join("")}</row>`); r++;
  for (const row of sh.rows) { rows.push(`<row r="${r}">${sh.cols.map((c, i) => cell(col(i) + r, row[i], c.f)).join("")}</row>`); r++ }
  const last = r - 1; r++;
  for (const n of sh.notes || []) { rows.push(`<row r="${r}">${txt(n, 3)}</row>`); r++ }
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="${hr}" topLeftCell="A${hr + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="15"/>
<cols>${sh.cols.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.w || 14}" customWidth="1"/>`).join("")}</cols>
<sheetData>${rows.join("")}</sheetData>
${sh.rows.length ? `<autoFilter ref="A${hr}:${col(nc - 1)}${last}"/>` : ""}
<pageSetup orientation="landscape" fitToWidth="1" fitToHeight="0"/>
</worksheet>`;
}
function book(name, sheets) {
  const names = sheets.map((s, i) => (s.name || "Sheet" + (i + 1)).replace(/[\\/?*[\]:]/g, " ").slice(0, 31));
  const files = [
    ["[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`],
    ["_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${x(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", STYLES],
    ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s)])
  ];
  const a = document.createElement("a"); a.href = URL.createObjectURL(zip(files)); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
window.XLSXW = { book, _zip: zip, _sheetXml: sheetXml };
})();
