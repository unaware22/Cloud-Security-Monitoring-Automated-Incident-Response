// Converts the thesis markdown into a Word document formatted to the
// Universitas Pancasila Faculty of Engineering (Informatics Engineering / NCS)
// thesis guidelines (A4, margins 3-3-2.5-2.5 cm, Roman front matter,
// Arabic body with bottom-center on chapter first pages and top-right on subsequent pages).
// Usage: node build.js <input.md> <output.docx> [--no-frontmatter]
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow,
  TableCell, WidthType, PageOrientation, ShadingType, ImageRun, PageBreak, BorderStyle,
  VerticalAlign, TableLayoutType, Header, Footer, PageNumber, NumberFormat,
} = require('docx');
const {
  META, UP_PAGE_PORTRAIT, TEXT_WIDTH, buildFrontMatterSections,
} = require('./frontmatter-up');

const args = process.argv.slice(2);
const noFrontMatter = args.includes('--no-frontmatter');
const posArgs = args.filter((a) => !a.startsWith('--'));
const [input, output] = posArgs;
const baseDir = path.dirname(input);
const lines = fs.readFileSync(input, 'utf8').split(/\r?\n/);

const FONT = 'Times New Roman';
const LINE_10 = 240;
const LINE_15 = 360;

// Pre-scan tables, figures, and appendices for Daftar Tabel / Gambar / Lampiran (Lampiran A12)
const stripMd = (s) => s.replace(/[*`]/g, '').trim();
const tablesList = [];
const figuresList = [];
const appendicesList = [];
for (const l of lines) {
  if (/^Tabel \d+\.\d+\./.test(l)) tablesList.push(stripMd(l));
  else if (/^Gambar \d+\.\d+\./.test(l)) figuresList.push(stripMd(l));
  else if (/^## Lampiran \d+\./.test(l)) appendicesList.push(stripMd(l.replace(/^##\s+/, '')));
}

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
  if (buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47) {
    throw new Error(`File bukan PNG valid (cek format/magic bytes): ${file}`);
  }
  return { buf, width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function splitRow(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
}

function buildTable(rows, landscapeMode = false) {
  const header = rows[0];
  const body = rows.slice(2);
  const n = header.length;
  const plain = (s) => (s || '').replace(/[*`]/g, '');
  const all = [header, ...body];
  const tblWidth = landscapeMode ? 14004 : TEXT_WIDTH; // landscape 29.7 - 2.5 - 2.5 = 24.7 cm
  const CHAR = 100;
  const PAD = 200;
  const minW = header.map((_, i) => Math.min(
    Math.max(...all.map((r) => Math.max(...plain(r[i]).split(/[\s_/]+/).map((w) => w.length)))),
    20,
  ) * CHAR + PAD);
  const want = header.map((_, i) => {
    const avg = all.reduce((s, r) => s + plain(r[i]).length, 0) / all.length;
    return Math.max(avg, 4);
  });
  let widths = minW.slice();
  let spare = tblWidth - widths.reduce((a, b) => a + b, 0);
  if (spare > 0) {
    const sumWant = want.reduce((a, b) => a + b, 0);
    widths = widths.map((w, i) => w + (spare * want[i]) / sumWant);
  } else {
    const sumMin = minW.reduce((a, b) => a + b, 0);
    widths = minW.map((w) => (w / sumMin) * tblWidth);
  }
  widths = widths.map(Math.floor);
  widths[n - 1] += tblWidth - widths.reduce((a, b) => a + b, 0);

  const line = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
  const mkRow = (cells, isHeader) => new TableRow({
    tableHeader: isHeader,
    cantSplit: true,
    children: header.map((_, i) => new TableCell({
      width: { size: widths[i], type: WidthType.DXA },
      verticalAlign: isHeader ? VerticalAlign.CENTER : VerticalAlign.TOP,
      shading: isHeader ? { type: ShadingType.CLEAR, color: 'auto', fill: 'D9D9D9' } : undefined,
      margins: { top: 60, bottom: 60, left: 100, right: 100 },
      children: [new Paragraph({
        alignment: isHeader ? AlignmentType.CENTER : AlignmentType.LEFT,
        spacing: { line: LINE_10, before: 0, after: 0 },
        children: inlineRuns(cells[i] || '', { font: FONT, size: 20, bold: isHeader || undefined }),
      })],
    })),
  });
  return new Table({
    width: { size: tblWidth, type: WidthType.DXA },
    columnWidths: widths,
    alignment: AlignmentType.CENTER,
    layout: TableLayoutType.FIXED,
    borders: { top: line, bottom: line, left: line, right: line, insideHorizontal: line, insideVertical: line },
    rows: [mkRow(header, true), ...body.map((r) => mkRow(r, false))],
  });
}

// Each chapter (# ...) and each landscape block gets its own Word section so
// FT UP page numbering works natively:
// - First page of each chapter: bottom-center (2,0 cm)
// - Subsequent pages of each chapter: top-right (1,5 cm)
let children = [];
const bodySections = [];
let landscape = false;
let isChapterStart = true;
let total = 0;

function closeSection(nextChapterStart = false) {
  if (children.length) {
    bodySections.push({ landscape, isChapterStart, children });
    total += children.length;
    children = [];
  }
  isChapterStart = nextChapterStart;
}

let firstChapter = true;
let inRefs = false;
let inLampiran = false;
let firstLampiranItem = true;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  if (line.trim() === '<!-- landscape -->' || line.trim() === '<!-- /landscape -->') {
    closeSection(false);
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
        spacing: { before: k === 0 ? 120 : 0, after: k === code.length - 1 ? 160 : 0, line: LINE_10 },
        children: [new TextRun({ text: c.replace(/\t/g, '    ') || ' ', font: 'Consolas', size: 16 })],
      }));
    });
    continue;
  }

  if (line.startsWith('|')) {
    const rows = [];
    while (i < lines.length && lines[i].startsWith('|')) rows.push(splitRow(lines[i++]));
    i--;
    children.push(buildTable(rows, landscape));
    children.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
    continue;
  }

  const h = line.match(/^(#{1,4}) (.*)$/);
  if (h) {
    const level = h[1].length;
    const text = h[2].trim();
    if (level === 1) {
      if (!firstChapter) closeSection(true);
      firstChapter = false;
      inRefs = /DAFTAR PUSTAKA/i.test(text);
      inLampiran = /^LAMPIRAN/i.test(text);
      firstLampiranItem = true;
      // Format Judul Bab FT UP (Hal. 13): huruf kapital, tengah, bold, tanpa garis bawah,
      // tanpa titik akhir, jarak judul bab ke teks = 2 baris 1,5 spasi (after: 360)
      const [bab, ...rest] = text.split('. ');
      if (rest.length) {
        children.push(new Paragraph({
          heading: HeadingLevel.HEADING_1,
          alignment: AlignmentType.CENTER,
          keepNext: true,
          spacing: { before: 0, after: 360, line: LINE_15 },
          children: [
            new TextRun({ text: bab.toUpperCase(), font: FONT, size: 28, bold: true }),
            new TextRun({ text: rest.join('. ').replace(/\.$/, '').toUpperCase(), font: FONT, size: 28, bold: true, break: 1 }),
          ],
        }));
      } else {
        children.push(new Paragraph({
          heading: HeadingLevel.HEADING_1,
          alignment: AlignmentType.CENTER,
          spacing: { before: 0, after: 360, line: LINE_15 },
          children: [new TextRun({ text: text.replace(/\.$/, '').toUpperCase(), font: FONT, size: 28, bold: true })],
        }));
      }
    } else if (level === 2 && inLampiran && /^Lampiran \d+\./.test(text)) {
      // Format Lampiran FT UP (Hal. 15): sudut kanan atas (right-aligned), TNR 12 pt, Title Case
      if (!firstLampiranItem) children.push(new Paragraph({ children: [new PageBreak()] }));
      firstLampiranItem = false;
      children.push(new Paragraph({
        heading: HeadingLevel.HEADING_2,
        alignment: AlignmentType.RIGHT,
        keepNext: true,
        spacing: { before: 0, after: 240, line: LINE_15 },
        children: inlineRuns(text, { font: FONT, size: 24, bold: true }),
      }));
    } else if (level === 2 || level === 3) {
      const map = { 2: HeadingLevel.HEADING_2, 3: HeadingLevel.HEADING_3 };
      children.push(new Paragraph({ heading: map[level], children: inlineRuns(text) }));
    } else {
      // Level 4 ("a. Tujuan dan kondisi awal", dst.): tidak dimasukkan Heading 4 agar TOC <= 3 tingkat (Hal. 13)
      children.push(new Paragraph({
        alignment: AlignmentType.LEFT,
        keepNext: true,
        spacing: { before: 200, after: 80, line: LINE_15 },
        children: inlineRuns(text, { font: FONT, size: 24, bold: true, italics: true }),
      }));
    }
    continue;
  }

  const img = line.match(/^!\[[^\]]*\]\(([^)]+)\)$/);
  if (img) {
    const file = path.resolve(baseDir, img[1]);
    if (fs.existsSync(file)) {
      const { buf, width, height } = pngSize(file);
      // Area teks A4 margin 3-3-2.5-2.5 = 15,5 cm (586 px) x 24,2 cm (~800 px max tinggi gambar + caption)
      const maxW = landscape ? 930 : 580;
      const maxH = landscape ? 490 : 760;
      let w = Math.min(width, maxW);
      if ((height * w) / width > maxH) w = Math.floor((width * maxH) / height);
      children.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        keepNext: true,
        spacing: { before: 120, after: 60 },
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
      spacing: { before: 40, after: 160, line: LINE_10 },
      children: inlineRuns(line, { font: FONT, size: 20 }),
    }));
    continue;
  }

  // Judul Tabel (di atas tabel, center, 1,5 spasi) & Judul Gambar (di bawah gambar, center, 1,5 spasi)
  if (/^(Tabel|Gambar) \d+\.\d+\./.test(line)) {
    const isTable = line.startsWith('Tabel');
    children.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      keepNext: isTable,
      spacing: { before: isTable ? 240 : 100, after: isTable ? 120 : 240, line: LINE_10 },
      children: inlineRuns(line, { font: FONT, size: 22 }),
    }));
    continue;
  }

  if (inRefs) {
    children.push(new Paragraph({
      alignment: AlignmentType.LEFT,
      indent: { left: 567, hanging: 567 },
      spacing: { line: LINE_10, after: 140 },
      children: inlineRuns(line),
    }));
    continue;
  }

  if (/^\[(Sisipkan|isi|Catatan)/.test(line)) {
    children.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 120, line: LINE_10 },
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

  // Paragraf biasa: TNR 12 pt, spasi 1,5, rata kiri-kanan, alinea baru menjorok 5 ketikan (~1,27 cm = 720 DXA)
  children.push(new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    indent: { firstLine: 720 },
    spacing: { line: LINE_15, after: 120 },
    children: inlineRuns(line),
  }));
}

closeSection(false);

const topRightHeader = () => new Header({
  children: [new Paragraph({
    alignment: AlignmentType.RIGHT,
    children: [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 24 })],
  })],
});

const bottomCenterFooter = () => new Footer({
  children: [new Paragraph({
    alignment: AlignmentType.CENTER,
    children: [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 24 })],
  })],
});

const blankHeader = () => new Header({ children: [new Paragraph({ children: [] })] });
const blankFooter = () => new Footer({ children: [new Paragraph({ children: [] })] });

const headingStyle = (size) => ({
  run: { font: FONT, size, bold: true, color: '000000' },
  paragraph: { spacing: { before: 240, after: 120, line: LINE_15 }, keepNext: true },
});

const logoPath = path.resolve(baseDir, 'logo-up.png');
const pageMapPath = path.resolve(__dirname, 'page-numbers.json');
const pageMap = fs.existsSync(pageMapPath)
  ? JSON.parse(fs.readFileSync(pageMapPath, 'utf8'))
  : null;
const frontSections = noFrontMatter
  ? []
  : buildFrontMatterSections({ logoPath, tablesList, figuresList, appendicesList, pageMap });

const docBodySections = bodySections.map((sec, idx) => {
  const pageSpec = sec.landscape
    ? {
        size: { width: 11906, height: 16838, orientation: PageOrientation.LANDSCAPE },
        // Sisi jilid di tepi atas saat lanskap (3,0 cm), tepi lain 2,5 cm
        margin: { top: 1701, left: 1417, bottom: 1417, right: 1417, header: 850, footer: 1134 },
      }
    : { ...UP_PAGE_PORTRAIT };

  if (idx === 0) {
    // Mulai nomor halaman Latin = 1 pada halaman pertama BAB I
    pageSpec.pageNumbers = { start: 1, formatType: NumberFormat.DECIMAL };
  }

  return {
    properties: {
      ...(sec.isChapterStart ? { titlePage: true } : {}),
      page: pageSpec,
    },
    headers: sec.isChapterStart
      ? { first: blankHeader(), default: topRightHeader() }
      : { default: topRightHeader() },
    footers: sec.isChapterStart
      ? { first: bottomCenterFooter(), default: blankFooter() }
      : { default: blankFooter() },
    children: sec.children,
  };
});

const doc = new Document({
  creator: META.nama,
  title: META.judulIDTitle,
  features: { updateFields: true },
  styles: {
    default: {
      document: { run: { font: FONT, size: 24 } },
      heading1: headingStyle(28),
      heading2: headingStyle(24),
      heading3: headingStyle(24),
    },
  },
  sections: [...frontSections, ...docBodySections],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(output, buf);
  console.log(`wrote ${output} (${total} body blocks, ${frontSections.length} front + ${docBodySections.length} body sections, ${tablesList.length} tables, ${figuresList.length} figures, ${appendicesList.length} appendices)`);
});
