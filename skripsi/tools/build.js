// Converts the revised Bab 1-3 markdown into a Word document.
// Usage: node build.js <input.md> <output.docx>
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow,
  TableCell, WidthType, PageOrientation, ShadingType, ImageRun, PageBreak, BorderStyle, VerticalAlign, TableLayoutType,
} = require('docx');

const [input, output] = process.argv.slice(2);
const baseDir = path.dirname(input);
const lines = fs.readFileSync(input, 'utf8').split(/\r?\n/);

const FONT = 'Times New Roman';
const TEXT_WIDTH = 7937; // A4 21 cm minus 4 cm left and 3 cm right margins, in DXA
const LINE_15 = 360;

function inlineRuns(text, base = {}) {
  const runs = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) runs.push(new TextRun({ text: text.slice(last, m.index), ...base }));
    const tok = m[0];
    if (tok.startsWith('**')) runs.push(...inlineRuns(tok.slice(2, -2), { ...base, bold: true }));
    else if (tok.startsWith('`')) runs.push(new TextRun({ text: tok.slice(1, -1), ...base, font: 'Consolas', size: (base.size || 24) - 2 }));
    else runs.push(...inlineRuns(tok.slice(1, -1), { ...base, italics: true }));
    last = m.index + tok.length;
  }
  if (last < text.length) runs.push(new TextRun({ text: text.slice(last), ...base }));
  return runs;
}

function pngSize(file) {
  const buf = fs.readFileSync(file);
  return { buf, width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function splitRow(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
}

function buildTable(rows) {
  const header = rows[0];
  const body = rows.slice(2);
  const n = header.length;
  const plain = (s) => (s || '').replace(/[*`]/g, '');
  const all = [header, ...body];
  const CHAR = 100; // approx. DXA per character at 10 pt plus cell padding allowance
  const PAD = 220; // left+right cell margins
  // Minimum: the longest single word must fit on one line.
  const minW = header.map((_, i) => Math.min(
    Math.max(...all.map((r) => Math.max(...plain(r[i]).split(/[\s_/]+/).map((w) => w.length)))),
    20,
  ) * CHAR + PAD);
  // Desired: proportional to the average amount of text in the column.
  const want = header.map((_, i) => {
    const avg = all.reduce((s, r) => s + plain(r[i]).length, 0) / all.length;
    return Math.max(avg, 4);
  });
  let widths = minW.slice();
  let spare = TEXT_WIDTH - widths.reduce((a, b) => a + b, 0);
  if (spare > 0) {
    const sumWant = want.reduce((a, b) => a + b, 0);
    widths = widths.map((w, i) => w + (spare * want[i]) / sumWant);
  } else {
    const sumMin = minW.reduce((a, b) => a + b, 0);
    widths = minW.map((w) => (w / sumMin) * TEXT_WIDTH);
  }
  widths = widths.map(Math.floor);
  widths[n - 1] += TEXT_WIDTH - widths.reduce((a, b) => a + b, 0);

  const line = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
  const mkRow = (cells, isHeader) => new TableRow({
    tableHeader: isHeader,
    cantSplit: true,
    children: header.map((_, i) => new TableCell({
      width: { size: widths[i], type: WidthType.DXA },
      verticalAlign: isHeader ? VerticalAlign.CENTER : VerticalAlign.TOP,
      shading: isHeader ? { type: ShadingType.CLEAR, color: 'auto', fill: 'D9D9D9' } : undefined,
      margins: { top: 60, bottom: 60, left: 110, right: 110 },
      children: [new Paragraph({
        alignment: isHeader ? AlignmentType.CENTER : AlignmentType.LEFT,
        spacing: { line: 240, before: 0, after: 0 },
        children: inlineRuns(cells[i] || '', { font: FONT, size: 20, bold: isHeader || undefined }),
      })],
    })),
  });
  return new Table({
    width: { size: TEXT_WIDTH, type: WidthType.DXA },
    columnWidths: widths,
    layout: TableLayoutType.FIXED,
    borders: { top: line, bottom: line, left: line, right: line, insideHorizontal: line, insideVertical: line },
    rows: [mkRow(header, true), ...body.map((r) => mkRow(r, false))],
  });
}

let children = [];
// Pages are grouped into sections so a wide figure can sit on a landscape page:
// lines <!-- landscape --> and <!-- /landscape --> open and close one.
const sectionList = [];
let landscape = false;
let total = 0;
function closeSection() {
  if (children.length) sectionList.push({ landscape, children });
  total += children.length;
  children = [];
}
let firstChapter = true;
let inRefs = false;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  if (line.trim() === '<!-- landscape -->' || line.trim() === '<!-- /landscape -->') {
    closeSection();
    landscape = line.trim() === '<!-- landscape -->';
    continue;
  }
  if (!line.trim()) continue;

  // Fenced code block: monospace 8 pt on a light grey background, whitespace kept.
  if (line.startsWith('```')) {
    const code = [];
    i++;
    while (i < lines.length && !lines[i].startsWith('```')) code.push(lines[i++]);
    code.forEach((c, k) => {
      children.push(new Paragraph({
        alignment: AlignmentType.LEFT,
        keepLines: true,
        shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F2F2F2' },
        spacing: { before: k === 0 ? 120 : 0, after: k === code.length - 1 ? 160 : 0, line: 240 },
        children: [new TextRun({ text: c.replace(/\t/g, '    ') || ' ', font: 'Consolas', size: 16 })],
      }));
    });
    continue;
  }

  if (line.startsWith('|')) {
    const rows = [];
    while (i < lines.length && lines[i].startsWith('|')) rows.push(splitRow(lines[i++]));
    i--;
    children.push(buildTable(rows));
    children.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
    continue;
  }

  const h = line.match(/^(#{1,4}) (.*)$/);
  if (h) {
    const level = h[1].length;
    const text = h[2];
    if (level === 1) {
      inRefs = /DAFTAR PUSTAKA/i.test(text);
      const [bab, ...rest] = text.split('. ');
      if (!firstChapter) children.push(new Paragraph({ children: [new PageBreak()] }));
      firstChapter = false;
      children.push(new Paragraph({
        heading: HeadingLevel.HEADING_1,
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: rest.length ? bab : text })],
      }));
      if (rest.length) {
        children.push(new Paragraph({
          heading: HeadingLevel.HEADING_1,
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: rest.join('. ') })],
        }));
      }
    } else {
      const map = { 2: HeadingLevel.HEADING_2, 3: HeadingLevel.HEADING_3, 4: HeadingLevel.HEADING_4 };
      children.push(new Paragraph({ heading: map[level], children: inlineRuns(text) }));
    }
    continue;
  }

  const img = line.match(/^!\[[^\]]*\]\(([^)]+)\)$/);
  if (img) {
    const file = path.resolve(baseDir, img[1]);
    if (fs.existsSync(file)) {
      const { buf, width, height } = pngSize(file);
      // Fit inside the text block: at most the text width (529 px) and about 21 cm of height,
      // so a tall or rotated figure still fits on one page with its caption.
      const maxW = landscape ? 890 : 529;
      const maxH = landscape ? 470 : 790;
      let w = Math.min(width, maxW);
      if ((height * w) / width > maxH) w = Math.floor((width * maxH) / height);
      children.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        keepNext: true,
        children: [new ImageRun({ type: 'png', data: buf, transformation: { width: w, height: Math.round((height * w) / width) } })],
      }));
    } else {
      children.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: `[Gambar tidak ditemukan: ${img[1]}]`, color: 'C00000' })] }));
    }
    continue;
  }

  // Sub-panel labels under a figure part, e.g. "(a) Detail instance".
  if (/^\([a-z]\) /.test(line)) {
    children.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 40, after: 160, line: 240 },
      children: inlineRuns(line, { font: FONT, size: 20 }),
    }));
    continue;
  }

  if (/^(Tabel|Gambar) \d+\.\d+\./.test(line)) {
    const isTable = line.startsWith('Tabel');
    children.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      keepNext: isTable,
      spacing: { before: 120, after: 120, line: 240 },
      children: inlineRuns(line, { font: FONT, size: 22 }),
    }));
    continue;
  }

  if (inRefs) {
    children.push(new Paragraph({
      alignment: AlignmentType.LEFT,
      indent: { left: 567, hanging: 567 },
      spacing: { line: 240, after: 160 },
      children: inlineRuns(line),
    }));
    continue;
  }

  // Placeholder notes for the author ("[Sisipkan ...]", "[isi: ...]") are highlighted so they are easy to find.
  if (/^\[(Sisipkan|isi|Catatan)/.test(line)) {
    children.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 120, line: 240 },
      children: inlineRuns(line, { font: FONT, size: 22, italics: true, highlight: 'yellow' }),
    }));
    continue;
  }

  const li = line.match(/^(\d+)\. (.*)$/);
  if (li) {
    children.push(new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      indent: { left: 425, hanging: 425 },
      spacing: { line: LINE_15, after: 60 },
      children: [new TextRun({ text: `${li[1]}.\t` }), ...inlineRuns(li[2])],
      tabStops: [{ type: 'left', position: 425 }],
    }));
    continue;
  }

  children.push(new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    indent: { firstLine: 720 },
    spacing: { line: LINE_15, after: 120 },
    children: inlineRuns(line),
  }));
}

closeSection();

const headingStyle = (size) => ({
  run: { font: FONT, size, bold: true, color: '000000' },
  paragraph: { spacing: { before: 240, after: 120, line: LINE_15 }, keepNext: true },
});

const doc = new Document({
  creator: 'SALADINSHOP',
  title: 'Naskah Bab I-III (revisi)',
  styles: {
    default: {
      document: { run: { font: FONT, size: 24 } },
      heading1: headingStyle(28),
      heading2: headingStyle(24),
      heading3: headingStyle(24),
      heading4: { run: { font: FONT, size: 24, bold: true, italics: true, color: '000000' }, paragraph: { spacing: { before: 200, after: 80, line: LINE_15 }, keepNext: true } },
    },
  },
  sections: sectionList.map((sec) => ({
    properties: {
      page: sec.landscape
        ? {
            // Bound along the top edge of the landscape page, so that edge keeps the 4 cm margin.
            size: { width: 11906, height: 16838, orientation: PageOrientation.LANDSCAPE },
            margin: { top: 2268, left: 1701, bottom: 1701, right: 1701 },
          }
        : {
            size: { width: 11906, height: 16838 },
            margin: { top: 2268, left: 2268, bottom: 1701, right: 1701 },
          },
    },
    children: sec.children,
  })),
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(output, buf);
  console.log(`wrote ${output} (${total} blocks, ${sectionList.length} sections)`);
});
