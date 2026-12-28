// Bagian Awal Tugas Akhir sesuai Buku Pedoman Penulisan Tugas Akhir
// Program Studi Teknik Informatika, Fakultas Teknik, Universitas Pancasila
// (Lampiran A1-A12: Cover, Sampul Dalam ID/EN, Keaslian, Pengesahan, Kata Pengantar,
//  Publikasi, Abstrak ID/EN, Daftar Isi, Daftar Tabel, Daftar Gambar, Daftar Lampiran).

const fs = require('fs');
const path = require('path');
const {
  Paragraph, TextRun, AlignmentType, ImageRun, PageBreak, Footer, Header,
  PageNumber, NumberFormat, Table, TableRow, TableCell, WidthType, BorderStyle,
  TableOfContents, TabStopType, LeaderType, HeadingLevel,
} = require('docx');

const FONT = 'Times New Roman';
const LINE_10 = 240;
const LINE_15 = 360;
const LINE_20 = 480;

// Margin resmi FT Universitas Pancasila (Hal. 7-8):
// Atas 3,0 cm (1701), Kiri 3,0 cm (1701), Bawah 2,5 cm (1417), Kanan 2,5 cm (1417)
// Nomor halaman atas 1,5 cm (850), bawah 2,0 cm (1134)
const UP_PAGE_PORTRAIT = {
  size: { width: 11906, height: 16838 },
  margin: { top: 1701, left: 1701, bottom: 1417, right: 1417, header: 850, footer: 1134 },
};

const TEXT_WIDTH = 8787; // 21,0 - 3,0 - 2,5 = 15,5 cm dalam DXA

const META = {
  judulID: 'RANCANG BANGUN SISTEM MONITORING KEAMANAN DAN RESPONS INSIDEN OTOMATIS PADA APLIKASI WEB BERBASIS AWS EC2 DAN AMAZON RDS MENGGUNAKAN WAZUH DAN N8N',
  judulIDTitle: 'Rancang Bangun Sistem Monitoring Keamanan dan Respons Insiden Otomatis pada Aplikasi Web Berbasis AWS EC2 dan Amazon RDS Menggunakan Wazuh dan n8n',
  judulEN: 'DESIGN AND IMPLEMENTATION OF AN AUTOMATED SECURITY MONITORING AND INCIDENT RESPONSE SYSTEM FOR WEB APPLICATIONS BASED ON AWS EC2 AND AMAZON RDS USING WAZUH AND N8N',
  judulENTitle: 'Design and Implementation of an Automated Security Monitoring and Incident Response System for Web Applications Based on AWS EC2 and Amazon RDS Using Wazuh and n8n',
  nama: 'Aditya Nur Lintang',
  namaUpper: 'ADITYA NUR LINTANG',
  npm: '4523210003',
  peminatan: 'Network and Cyber Security (NCS)',
  prodi: 'Teknik Informatika',
  prodiEN: 'Informatics Engineering',
  fakultas: 'Fakultas Teknik',
  fakultasEN: 'Faculty of Engineering',
  univ: 'Universitas Pancasila',
  univEN: 'Pancasila University',
  kota: 'Jakarta',
  bulanTahun: 'Desember 2026',
  bulanTahunEN: 'December 2026',
  pembimbing: 'Dyah Sulistyowati R, S.Kom., M.Kom.',
  pembimbingNpd: '..........................................',
  koordinatorTA: '..........................................',
  koordinatorNpd: '..........................................',
};

const ABSTRAK_ID =
  'Toko produk digital mengirimkan barang secara otomatis setelah pembayaran dinyatakan berhasil, sehingga setiap celah keamanan pada aplikasi maupun server berpotensi langsung menimbulkan kerugian. Meskipun kontrol pencegahan seperti validasi masukan, kueri terparameter, dan CAPTCHA telah diterapkan pada aplikasi *e-commerce* SALADINSHOP, administrator tetap tidak memperoleh visibilitas serangan maupun penahanan otomatis terhadap sumber ancaman yang mencoba berulang kali atau mengubah berkas server. Penelitian ini bertujuan merancang, mengimplementasikan, dan mengevaluasi sistem monitoring keamanan serta respons insiden otomatis tertutup (*closed-loop*) pada aplikasi web SALADINSHOP berbasis AWS EC2 dan Amazon RDS PostgreSQL menggunakan Wazuh dan n8n. Metode penelitian mencakup pemisahan server aplikasi (EC2 t3.micro) dan server SIEM Wazuh 4.14.7 (EC2 t3.medium), pencatatan kejadian keamanan berformat JSON dan *File Integrity Monitoring* (FIM) mode *whodata*, penyusunan 36 aturan deteksi kustom, penegakan blokir IP otomatis melalui Wazuh *Active Response* pada Nginx, pembatasan perangkat berbasis *cookie* bertanda tangan serta pembatasan akun oleh aplikasi untuk menahan penghindaran melalui VPN, orkestrasi notifikasi Telegram dan sinkronisasi dasbor melalui n8n pada *homelab* via Tailscale, serta pengujian 110 percobaan resmi (10 skenario serangan masing-masing 10 ulangan dan 10 ulangan pembelian normal) beserta pembandingan kondisi Wazuh nonaktif. Hasil pengujian versi V1 mencapai *detection rate* 100% (100/100), *precision* 100%, *false positive rate* 0% (0/10), keberhasilan notifikasi Telegram 100% (100/100), keberhasilan blokir IP 100% (90/90), MTTD rata-rata 1,769 detik (median 0,649 detik), MTTR rata-rata 2,353 detik (median 2,398 detik), dan latensi notifikasi rata-rata 2,360 detik (median 2,109 detik), dengan beban CPU rendah (0,2%–2,8%). Pengujian kondisi Wazuh nonaktif membuktikan bahwa Wazuh melengkapi kontrol pencegahan aplikasi melalui deteksi, blokir IP menyeluruh, notifikasi *real-time*, korelasi lintas IP, dan deteksi *defacement* berbasis FIM.';

const KATA_KUNCI_ID = '*e-commerce*, monitoring keamanan, Wazuh, n8n, respons insiden otomatis, AWS';

const ABSTRAK_EN =
  'Digital goods stores deliver products automatically once payment is confirmed, meaning any vulnerability in the web application or server can immediately cause financial loss. Although preventive controls such as input validation, parameterized queries, and CAPTCHA are implemented in the SALADINSHOP e-commerce application, administrators still lack attack visibility and automated containment against repeated probing or unauthorized server file modifications. This study aims to design, implement, and evaluate a closed-loop security monitoring and automated incident response system for the SALADINSHOP web application deployed on AWS EC2 and Amazon RDS PostgreSQL using Wazuh and n8n. The methodology separates the application server (EC2 t3.micro) from the Wazuh 4.14.7 SIEM server (EC2 t3.medium), structures application security logs in JSON alongside whodata File Integrity Monitoring (FIM), defines 36 custom detection rules, enforces automated IP blocking via Wazuh Active Response on Nginx, applies signed-cookie device bans and account bans to counter VPN evasion, orchestrates Telegram alerts and dashboard synchronization through n8n hosted in a homelab over Tailscale, and conducts 110 official trials (ten attack scenarios with ten repetitions each plus ten normal checkout trials) alongside Wazuh-disabled comparison tests. Evaluation on experiment version V1 achieved a 100% detection rate (100/100), 100% precision, 0% false positive rate (0/10), 100% Telegram notification success (100/100), and 100% IP blocking success (90/90), with a mean MTTD of 1.769 s (median 0.649 s), mean MTTR of 2.353 s (median 2.398 s), mean notification latency of 2.360 s (median 2.109 s), and low CPU overhead (0.2%–2.8%). Comparison under Wazuh-disabled conditions confirms that Wazuh complements application prevention by providing centralized detection, site-wide IP containment, real-time alerting, cross-IP correlation, and FIM-based defacement detection.';

const KATA_KUNCI_EN = 'e-commerce, security monitoring, Wazuh, n8n, automated incident response, AWS';

function parseInlineRuns(text, baseStyle = {}) {
  const runs = [];
  const re = /(\*[^*]+\*|`[^`]+`)/g;
  let last = 0;
  let m;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) {
      runs.push(new TextRun({ text: text.slice(last, m.index), font: FONT, size: 24, ...baseStyle }));
    }
    const tok = m[0];
    if (tok.startsWith('*')) {
      runs.push(new TextRun({ text: tok.slice(1, -1), font: FONT, size: 24, ...baseStyle, italics: true }));
    } else {
      runs.push(new TextRun({ text: tok.slice(1, -1), font: FONT, size: 24, ...baseStyle }));
    }
    last = re.lastIndex;
  }
  if (last < text.length) {
    runs.push(new TextRun({ text: text.slice(last), font: FONT, size: 24, ...baseStyle }));
  }
  return runs;
}

function footerCenterPageNum() {
  return new Footer({
    children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 24 })],
    })],
  });
}

function emptyHeader() {
  return new Header({ children: [new Paragraph({ children: [] })] });
}

function emptyFooter() {
  return new Footer({ children: [new Paragraph({ children: [] })] });
}

function pCenter(text, { size = 24, bold = false, italics = false, before = 0, after = 0, line = LINE_10, heading = undefined } = {}) {
  return new Paragraph({
    ...(heading ? { heading } : {}),
    alignment: AlignmentType.CENTER,
    spacing: { before, after, line },
    children: [new TextRun({ text, font: FONT, size, bold, italics, color: '000000' })],
  });
}

function pJustify(runs, { before = 0, after = 120, line = LINE_15, firstLine = 0 } = {}) {
  const children = typeof runs === 'string'
    ? [new TextRun({ text: runs, font: FONT, size: 24 })]
    : runs;
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    indent: firstLine ? { firstLine } : undefined,
    spacing: { before, after, line },
    children,
  });
}

function noBorderCell(children, widthDxa) {
  const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  return new TableCell({
    width: { size: widthDxa, type: WidthType.DXA },
    borders: { top: none, bottom: none, left: none, right: none },
    children,
  });
}

function logoRun(logoPath) {
  if (!logoPath || !fs.existsSync(logoPath)) {
    return pCenter('[Sisipkan Logo Universitas Pancasila — tinggi 6 cm]', { size: 22, italics: true, before: 480, after: 480 });
  }
  const buf = fs.readFileSync(logoPath);
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  // Tinggi logo UP resmi = 6 cm = 227 px pada 96 dpi, lebar mengikuti rasio dimensi (Lampiran A1-A2)
  const targetH = 227;
  const targetW = Math.round((w * targetH) / h);
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 480, after: 480 },
    children: [new ImageRun({ type: 'png', data: buf, transformation: { width: targetW, height: targetH } })],
  });
}

function kvRow(label, value, col1 = 2200) {
  const col2 = 300;
  const col3 = TEXT_WIDTH - col1 - col2;
  return new TableRow({
    children: [
      noBorderCell([new Paragraph({ spacing: { line: LINE_10, after: 40 }, children: [new TextRun({ text: label, font: FONT, size: 24 })] })], col1),
      noBorderCell([new Paragraph({ spacing: { line: LINE_10, after: 40 }, children: [new TextRun({ text: ':', font: FONT, size: 24 })] })], col2),
      noBorderCell([new Paragraph({ spacing: { line: LINE_10, after: 40 }, children: [new TextRun({ text: value, font: FONT, size: 24 })] })], col3),
    ],
  });
}

function invisibleTable(rows) {
  const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  return new Table({
    width: { size: TEXT_WIDTH, type: WidthType.DXA },
    borders: { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none },
    rows,
  });
}

function buildFrontMatterSections({ logoPath, tablesList, figuresList, appendicesList, pageMap = null }) {
  const sections = [];

  // 1. HALAMAN SAMPUL BAGIAN LUAR / COVER (A1) — tidak diberi nomor & tidak dihitung
  sections.push({
    properties: { page: UP_PAGE_PORTRAIT },
    headers: { default: emptyHeader() },
    footers: { default: emptyFooter() },
    children: [
      pCenter('SKRIPSI', { size: 28, bold: true, before: 120, after: 240 }),
      pCenter(META.judulID, { size: 28, bold: true, after: 360, line: LINE_10 }),
      logoRun(logoPath),
      pCenter(META.namaUpper, { size: 28, bold: true, before: 360, after: 60 }),
      pCenter(META.npm, { size: 28, bold: true, after: 1400 }),
      pCenter(`PROGRAM STUDI ${META.prodi.toUpperCase()}`, { size: 28, bold: true, after: 40 }),
      pCenter(META.fakultas.toUpperCase(), { size: 28, bold: true, after: 40 }),
      pCenter(META.univ.toUpperCase(), { size: 28, bold: true, after: 40 }),
      pCenter(META.kota.toUpperCase(), { size: 28, bold: true, after: 40 }),
      pCenter(META.bulanTahun.toUpperCase(), { size: 28, bold: true }),
    ],
  });

  // 2. HALAMAN SAMPUL BAGIAN DALAM — BAHASA INDONESIA (A2) — dihitung 'i', tidak dicetak
  //    + HALAMAN SAMPUL BAGIAN DALAM — BAHASA INGGRIS (A2 EN) — dihitung 'ii', tidak dicetak
  sections.push({
    properties: {
      page: {
        ...UP_PAGE_PORTRAIT,
        pageNumbers: { start: 1, formatType: NumberFormat.LOWER_ROMAN },
      },
    },
    headers: { default: emptyHeader() },
    footers: { default: emptyFooter() },
    children: [
      // Halaman i (Bahasa Indonesia)
      pCenter(META.judulID, { size: 28, bold: true, before: 120, after: 360, line: LINE_10 }),
      pCenter('Diajukan untuk memenuhi syarat', { size: 24, after: 40 }),
      pCenter('Skripsi Program Sarjana', { size: 24, after: 120 }),
      logoRun(logoPath),
      pCenter(META.namaUpper, { size: 28, bold: true, before: 120, after: 40 }),
      pCenter(META.npm, { size: 28, bold: true, after: 80 }),
      pCenter(`Peminatan ${META.peminatan}`, { size: 24, bold: true, after: 80 }),
      pCenter(`Pembimbing: ${META.pembimbing}`, { size: 24, after: 840 }),
      pCenter(`PROGRAM STUDI ${META.prodi.toUpperCase()}`, { size: 28, bold: true, after: 40 }),
      pCenter(META.fakultas.toUpperCase(), { size: 28, bold: true, after: 40 }),
      pCenter(META.univ.toUpperCase(), { size: 28, bold: true, after: 40 }),
      pCenter(META.kota.toUpperCase(), { size: 28, bold: true, after: 40 }),
      pCenter(META.bulanTahun.toUpperCase(), { size: 28, bold: true }),
      new Paragraph({ children: [new PageBreak()] }),
      // Halaman ii (Bahasa Inggris)
      pCenter(META.judulEN, { size: 28, bold: true, before: 120, after: 360, line: LINE_10 }),
      pCenter('Submitted in partial fulfillment of the requirements for the', { size: 24, after: 40 }),
      pCenter('Bachelor of Engineering Degree', { size: 24, after: 120 }),
      logoRun(logoPath),
      pCenter(META.namaUpper, { size: 28, bold: true, before: 120, after: 40 }),
      pCenter(META.npm, { size: 28, bold: true, after: 80 }),
      pCenter(`Concentration: ${META.peminatan}`, { size: 24, bold: true, after: 80 }),
      pCenter(`Supervisor: ${META.pembimbing}`, { size: 24, after: 840 }),
      pCenter(`DEPARTMENT OF ${META.prodiEN.toUpperCase()}`, { size: 28, bold: true, after: 40 }),
      pCenter(META.fakultasEN.toUpperCase(), { size: 28, bold: true, after: 40 }),
      pCenter(META.univEN.toUpperCase(), { size: 28, bold: true, after: 40 }),
      pCenter(META.kota.toUpperCase(), { size: 28, bold: true, after: 40 }),
      pCenter(META.bulanTahunEN.toUpperCase(), { size: 28, bold: true }),
    ],
  });

  // 3. BAGIAN AWAL BERNOMOR ROMAWI (iii s.d. Daftar Lampiran) — nomor tengah bawah 2,0 cm
  const frontBody = [];

  // (iii) HALAMAN PERNYATAAN KEASLIAN / ORISINALITAS (A3)
  frontBody.push(
    pCenter('PERNYATAAN KEASLIAN', { size: 24, bold: true, after: 360, heading: HeadingLevel.HEADING_1 }),
    pJustify('Saya menyatakan dengan sesungguhnya bahwa tulisan ilmiah dalam skripsi ini dengan judul:', { line: LINE_20, after: 120 }),
    pCenter(META.judulID, { size: 24, bold: true, before: 120, after: 240, line: LINE_15 }),
    pJustify(
      `yang dibuat untuk melengkapi sebagian prasyarat menjadi Sarjana Teknik pada Program Studi ${META.prodi} ${META.fakultas} ${META.univ}, bukan merupakan tiruan atau duplikasi dari dalam tugas akhir/skripsi/tesis yang sudah dipublikasikan dan atau pernah dipakai untuk mendapatkan gelar Sarjana Muda/Sarjana/Magister Teknik di lingkungan ${META.univ} maupun di Perguruan Tinggi lainnya, kecuali bagian yang sumber informasinya dicantumkan sebagaimana mestinya.`,
      { line: LINE_20, after: 480 }
    ),
    invisibleTable([
      new TableRow({
        children: [
          noBorderCell([
            new Paragraph({ spacing: { line: LINE_15 }, children: [new TextRun({ text: `${META.kota}, ${META.bulanTahun}`, font: FONT, size: 24 })] }),
          ], Math.floor(TEXT_WIDTH * 0.5)),
          noBorderCell([
            pCenter(' ', { before: 120, after: 240 }),
            pCenter('Materai Rp10.000,- & ttd', { size: 20, italics: true, after: 360 }),
            pCenter(META.nama, { size: 24, bold: true, after: 40 }),
            pCenter(`NPM: ${META.npm}`, { size: 24 }),
          ], TEXT_WIDTH - Math.floor(TEXT_WIDTH * 0.5)),
        ],
      }),
    ]),
    new Paragraph({ children: [new PageBreak()] }),
  );

  // (iv) HALAMAN PENGESAHAN SEBELUM SIDANG (A4 — 1 Pembimbing)
  frontBody.push(
    pCenter('HALAMAN PENGESAHAN', { size: 24, bold: true, after: 360, heading: HeadingLevel.HEADING_1 }),
    new Paragraph({ spacing: { line: LINE_15, after: 120 }, children: [new TextRun({ text: 'Skripsi ini diajukan oleh:', font: FONT, size: 24 })] }),
    invisibleTable([
      kvRow('Nama', META.nama),
      kvRow('NPM', META.npm),
      kvRow('Program Studi', `${META.prodi} (Peminatan ${META.peminatan})`),
      kvRow('Judul Skripsi', META.judulIDTitle),
    ]),
    pJustify(
      [new TextRun({
        text: `Telah siap diujikan di hadapan Dewan Penguji sebagai bagian persyaratan yang diperlukan untuk memperoleh gelar Sarjana Teknik pada Program Studi ${META.prodi}, ${META.fakultas}, ${META.univ}.`,
        font: FONT, size: 24, bold: true,
      })],
      { before: 360, after: 600, line: LINE_15 }
    ),
    invisibleTable([
      new TableRow({
        children: [
          noBorderCell([
            new Paragraph({ spacing: { line: LINE_15 }, children: [new TextRun({ text: ' ', font: FONT, size: 24 })] }),
            new Paragraph({ spacing: { line: LINE_15 }, children: [new TextRun({ text: 'Mengetahui,', font: FONT, size: 24 })] }),
            new Paragraph({ spacing: { line: LINE_15, after: 960 }, children: [new TextRun({ text: 'Koordinator Tugas Akhir/Skripsi', font: FONT, size: 24 })] }),
            new Paragraph({ spacing: { line: LINE_10 }, children: [new TextRun({ text: META.koordinatorTA, font: FONT, size: 24, bold: true })] }),
            new Paragraph({ spacing: { line: LINE_10 }, children: [new TextRun({ text: `NPD: ${META.koordinatorNpd}`, font: FONT, size: 24 })] }),
          ], Math.floor(TEXT_WIDTH * 0.5)),
          noBorderCell([
            new Paragraph({ spacing: { line: LINE_15 }, children: [new TextRun({ text: `${META.kota}, ${META.bulanTahun}`, font: FONT, size: 24 })] }),
            new Paragraph({ spacing: { line: LINE_15 }, children: [new TextRun({ text: 'Menyetujui,', font: FONT, size: 24 })] }),
            new Paragraph({ spacing: { line: LINE_15, after: 960 }, children: [new TextRun({ text: 'Pembimbing', font: FONT, size: 24 })] }),
            new Paragraph({ spacing: { line: LINE_10 }, children: [new TextRun({ text: META.pembimbing, font: FONT, size: 24, bold: true })] }),
            new Paragraph({ spacing: { line: LINE_10 }, children: [new TextRun({ text: `NPD: ${META.pembimbingNpd}`, font: FONT, size: 24 })] }),
          ], TEXT_WIDTH - Math.floor(TEXT_WIDTH * 0.5)),
        ],
      }),
    ]),
    new Paragraph({ children: [new PageBreak()] }),
  );

  // (v) KATA PENGANTAR / UCAPAN TERIMA KASIH (A8)
  frontBody.push(
    pCenter('KATA PENGANTAR', { size: 24, bold: true, after: 480, heading: HeadingLevel.HEADING_1 }),
    pJustify(
      `Puji syukur penulis panjatkan kepada Tuhan Yang Maha Esa, karena atas berkat dan rahmat-Nya penulis dapat menyelesaikan skripsi berjudul "${META.judulIDTitle}" ini dengan baik. Penyusunan skripsi ini dilakukan dalam rangka memenuhi salah satu syarat untuk mencapai gelar Sarjana Teknik pada Program Studi ${META.prodi} ${META.fakultas} ${META.univ}. Penulis menyadari bahwa tanpa bantuan dan bimbingan dari berbagai pihak, dari masa perkuliahan sampai pada penyusunan skripsi ini, sangatlah sulit bagi penulis untuk menyelesaikannya. Oleh karena itu, penulis mengucapkan terima kasih kepada:`,
      { firstLine: 720, line: LINE_15, after: 120 }
    ),
    ...[
      `1. Ibu ${META.pembimbing}, selaku dosen pembimbing yang telah menyediakan waktu, tenaga, dan pikiran untuk mengarahkan penulis dalam penyusunan skripsi ini;`,
      `2. Pimpinan Fakultas Teknik serta Ketua dan seluruh dosen Program Studi ${META.prodi} ${META.univ} yang telah memberikan ilmu pengetahuan dan fasilitas selama masa perkuliahan;`,
      '3. Orang tua dan keluarga tercinta yang senantiasa memberikan dukungan moral, doa, serta bantuan material sehingga penulis dapat menyelesaikan studi ini; dan',
      '4. Rekan-rekan mahasiswa serta sahabat yang telah banyak memberikan masukan dan semangat selama proses pengerjaan dan pengujian sistem.',
    ].map((item) => new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      indent: { left: 720, hanging: 360 },
      spacing: { line: LINE_15, after: 80 },
      children: [new TextRun({ text: item, font: FONT, size: 24 })],
    })),
    pJustify(
      'Akhir kata, penulis berharap Tuhan Yang Maha Esa berkenan membalas segala kebaikan semua pihak yang telah membantu. Semoga skripsi ini membawa manfaat bagi pengembangan ilmu pengetahuan di bidang keamanan siber dan teknologi informasi.',
      { firstLine: 720, before: 120, line: LINE_15, after: 480 }
    ),
    invisibleTable([
      new TableRow({
        children: [
          noBorderCell([new Paragraph({ children: [] })], Math.floor(TEXT_WIDTH * 0.55)),
          noBorderCell([
            new Paragraph({ spacing: { line: LINE_15, after: 720 }, children: [new TextRun({ text: `${META.kota}, ${META.bulanTahun}`, font: FONT, size: 24 })] }),
            new Paragraph({ spacing: { line: LINE_15 }, children: [new TextRun({ text: 'Penulis', font: FONT, size: 24 })] }),
          ], TEXT_WIDTH - Math.floor(TEXT_WIDTH * 0.55)),
        ],
      }),
    ]),
    new Paragraph({ children: [new PageBreak()] }),
  );

  // (vi) HALAMAN PERNYATAAN PERSETUJUAN PUBLIKASI (A9)
  frontBody.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 360, line: LINE_10 },
      children: [
        new TextRun({ text: 'HALAMAN PERNYATAAN PERSETUJUAN PUBLIKASI', font: FONT, size: 24, bold: true, color: '000000' }),
        new TextRun({ text: 'TUGAS AKHIR/SKRIPSI UNTUK KEPENTINGAN AKADEMIS', font: FONT, size: 24, bold: true, color: '000000', break: 1 }),
      ],
    }),
    pJustify(`Sebagai sivitas akademik ${META.univ}, saya yang bertanda tangan di bawah ini:`, { line: LINE_15, after: 120 }),
    invisibleTable([
      kvRow('Nama', META.nama),
      kvRow('NPM', META.npm),
      kvRow('Program Studi', META.prodi),
      kvRow('Fakultas', META.fakultas),
      kvRow('Jenis Karya', 'Skripsi'),
    ]),
    pJustify([
      new TextRun({ text: `demi pengembangan ilmu pengetahuan, menyetujui untuk memberikan kepada ${META.univ} `, font: FONT, size: 24 }),
      new TextRun({ text: 'Hak Bebas Royalti Noneksklusif (', font: FONT, size: 24, bold: true }),
      new TextRun({ text: 'Non-exclusive Royalty-Free Right', font: FONT, size: 24, bold: true, italics: true }),
      new TextRun({ text: ') atas karya ilmiah saya yang berjudul:', font: FONT, size: 24 }),
    ], { before: 180, after: 120, line: LINE_15 }),
    pCenter(META.judulIDTitle, { size: 24, bold: true, before: 80, after: 160, line: LINE_15 }),
    pJustify([
      new TextRun({ text: `beserta perangkat yang ada (jika diperlukan). Dengan Hak Bebas Royalti Noneksklusif ini ${META.univ} berhak menyimpan, mengalihmedia/formatkan, mengelola dalam bentuk pangkalan data (`, font: FONT, size: 24 }),
      new TextRun({ text: 'database', font: FONT, size: 24, italics: true }),
      new TextRun({ text: '), merawat, dan memublikasikan tugas akhir saya selama tetap mencantumkan nama saya sebagai penulis/pencipta dan sebagai pemilik Hak Cipta. Demikian pernyataan ini saya buat dengan sebenarnya.', font: FONT, size: 24 }),
    ], { line: LINE_15, after: 480 }),
    invisibleTable([
      new TableRow({
        children: [
          noBorderCell([
            new Paragraph({ spacing: { line: LINE_15 }, children: [new TextRun({ text: `${META.kota}, ${META.bulanTahun}`, font: FONT, size: 24 })] }),
          ], Math.floor(TEXT_WIDTH * 0.5)),
          noBorderCell([
            pCenter(' ', { before: 80, after: 200 }),
            pCenter('Materai Rp10.000,- & ttd', { size: 20, italics: true, after: 360 }),
            pCenter(META.nama, { size: 24, bold: true, after: 40 }),
            pCenter(`NPM: ${META.npm}`, { size: 24 }),
          ], TEXT_WIDTH - Math.floor(TEXT_WIDTH * 0.5)),
        ],
      }),
    ]),
    new Paragraph({ children: [new PageBreak()] }),
  );

  // (vii) ABSTRAK BAHASA INDONESIA (A10 — 1 paragraf <=300 kata, spasi tunggal)
  frontBody.push(
    pCenter('ABSTRAK', { size: 24, bold: true, after: 240, line: LINE_10, heading: HeadingLevel.HEADING_1 }),
    invisibleTable([
      kvRow('Nama', META.nama, 2000),
      kvRow('Program Studi', META.prodi, 2000),
      kvRow('Judul', META.judulIDTitle, 2000),
      kvRow('Pembimbing', META.pembimbing, 2000),
    ]),
    pJustify(parseInlineRuns(ABSTRAK_ID), { before: 240, after: 240, line: LINE_10 }),
    new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { line: LINE_10 },
      children: [
        new TextRun({ text: 'Kata kunci : ', font: FONT, size: 24, bold: true }),
        ...parseInlineRuns(KATA_KUNCI_ID),
      ],
    }),
    new Paragraph({ children: [new PageBreak()] }),
  );

  // (viii) ABSTRACT BAHASA INGGRIS (A11 — 1 paragraf <=300 kata, spasi tunggal)
  frontBody.push(
    pCenter('ABSTRACT', { size: 24, bold: true, after: 240, line: LINE_10, heading: HeadingLevel.HEADING_1 }),
    invisibleTable([
      kvRow('Name', META.nama, 2000),
      kvRow('Study Program', META.prodiEN, 2000),
      kvRow('Title', META.judulENTitle, 2000),
      kvRow('Counsellor', META.pembimbing, 2000),
    ]),
    pJustify(ABSTRAK_EN, { before: 240, after: 240, line: LINE_10 }),
    new Paragraph({
      alignment: AlignmentType.LEFT,
      spacing: { line: LINE_10 },
      children: [
        new TextRun({ text: 'Keywords : ', font: FONT, size: 24, bold: true }),
        new TextRun({ text: KATA_KUNCI_EN, font: FONT, size: 24 }),
      ],
    }),
    new Paragraph({ children: [new PageBreak()] }),
  );

  // Helper entri Daftar Tabel / Daftar Gambar / Daftar Lampiran dengan dot leader & nomor halaman rata kanan (A12)
  const mkListEntry = (rawTitle, pageLookup) => {
    const clean = rawTitle.replace(/\.\s*$/, '');
    const keyMatch = rawTitle.match(/^((?:Tabel|Gambar)\s+\d+\.\d+|Lampiran\s+\d+)\./);
    const key = keyMatch ? keyMatch[1] : clean;
    const pg = (pageLookup && pageLookup[key]) ? String(pageLookup[key]) : '000';
    return new Paragraph({
      alignment: AlignmentType.LEFT,
      indent: { right: 560 },
      spacing: { line: LINE_10, after: 60 },
      tabStops: [{ type: TabStopType.RIGHT, position: TEXT_WIDTH, leader: LeaderType.DOT }],
      children: [
        ...parseInlineRuns(clean),
        new TextRun({ text: `\t${pg}`, font: FONT, size: 24 }),
      ],
    });
  };

  // (ix) DAFTAR ISI (A12 — spasi tunggal, judul 12 pt bold kapital, jarak 3 spasi = 480)
  frontBody.push(
    pCenter('DAFTAR ISI', { size: 24, bold: true, after: 480, line: LINE_10, heading: HeadingLevel.HEADING_1 }),
    new TableOfContents('Daftar Isi', {
      hyperlink: true,
      headingStyleRange: '1-3',
    }),
    new Paragraph({ children: [new PageBreak()] }),
  );

  // (x) DAFTAR TABEL (A12)
  frontBody.push(
    pCenter('DAFTAR TABEL', { size: 24, bold: true, after: 480, line: LINE_10, heading: HeadingLevel.HEADING_1 }),
    ...tablesList.map((t) => mkListEntry(t, pageMap && pageMap.tables)),
    new Paragraph({ children: [new PageBreak()] }),
  );

  // (xi) DAFTAR GAMBAR (A12)
  frontBody.push(
    pCenter('DAFTAR GAMBAR', { size: 24, bold: true, after: 480, line: LINE_10, heading: HeadingLevel.HEADING_1 }),
    ...figuresList.map((g) => mkListEntry(g, pageMap && pageMap.figures)),
    new Paragraph({ children: [new PageBreak()] }),
  );

  // (xii) DAFTAR LAMPIRAN (A12)
  frontBody.push(
    pCenter('DAFTAR LAMPIRAN', { size: 24, bold: true, after: 480, line: LINE_10, heading: HeadingLevel.HEADING_1 }),
    ...appendicesList.map((a) => mkListEntry(a, pageMap && pageMap.appendices)),
  );

  sections.push({
    properties: {
      page: {
        ...UP_PAGE_PORTRAIT,
        pageNumbers: { formatType: NumberFormat.LOWER_ROMAN },
      },
    },
    headers: { default: emptyHeader() },
    footers: { default: footerCenterPageNum() },
    children: frontBody,
  });

  return sections;
}

module.exports = {
  META,
  UP_PAGE_PORTRAIT,
  TEXT_WIDTH,
  buildFrontMatterSections,
  ABSTRAK_ID,
  ABSTRAK_EN,
};
