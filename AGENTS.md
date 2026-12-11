# Panduan Agen AI untuk Repo Skripsi SALADINSHOP

File ini dibaca otomatis oleh Antigravity (dan Claude Code melalui `CLAUDE.md`). Isinya konteks proyek, cara kerja, aturan sensor, dan gaya penulisan naskah. **Baca seluruhnya sebelum mengerjakan apa pun.** Untuk daftar pekerjaan yang tersisa, baca `27-LANGKAH-PENYELESAIAN-SKRIPSI.md`.

---

## 1. Siapa pengguna dan bagaimana bekerja dengannya

- Pengguna adalah mahasiswa S1 yang menulis skripsi berbahasa Indonesia (format NCS/IEEE). Ia menulis santai ("bro", "gw", "lu"); balas dengan gaya santai yang sama di chat, tetapi naskah skripsi tetap bahasa baku.
- Ia **tidak suka kerja ulang**. Periksa dulu sebelum mengubah, dan jangan meminta bukti yang sudah pernah dikirim (cari dulu di `skripsi/gambar-bab4/` dan di naskah).
- Ia ingin rekomendasi yang **jujur**, termasuk kalau hasil uji tidak sesuai harapan. Jangan mengarang data, angka, atau hasil yang belum diuji. Tempat yang datanya belum ada ditandai `[isi: ...]`.
- Kalau memberi langkah kerja, buat **lengkap dan rinci**: perintah persis yang ditempel, di server mana (EC2 App, EC2 Wazuh, Kali, laptop Windows), apa yang harus terlihat, dan screenshot apa yang dikirim. Daftar tahap yang hanya garis besar dianggap kurang.
- **Commit dan push hanya kalau pengguna memintanya secara eksplisit** (biasanya ia menulis "Commit & push").

## 2. Proyek

SALADINSHOP adalah toko barang digital Minecraft/Roblox yang dipakai sebagai objek penelitian keamanan: deteksi dan respons serangan otomatis dengan Wazuh di AWS.

| Komponen | Detail |
|---|---|
| Aplikasi | Next.js 14.2.35 dalam Docker di EC2 t3.micro, mendengarkan di `127.0.0.1:3000` |
| Reverse proxy | Nginx 1.24 di host EC2 App, domain `saladinshop.duckdns.org` |
| SIEM | Wazuh 4.14.7 (manager, indexer, dashboard) di EC2 t3.medium terpisah; agent di EC2 App |
| Otomasi | n8n di homelab, terhubung lewat Tailscale; alert dikirim ke Telegram dan dicatat ke Laporan Efektivitas |
| Pembayaran | Midtrans Sandbox |
| Basis data | Amazon RDS PostgreSQL (Prisma) |
| Penyerang uji | Kali Linux (jam Kali = UTC−5) |

Repo: branch kerja `codex/homelab-staging`, branch utama `main`.

### File penting

| File | Isi |
|---|---|
| `skripsi/Naskah-Skripsi-Bab-1-4.md` | **Naskah utama** (sumber kebenaran). Bab I–IV, Daftar Pustaka, Lampiran. Berakhiran baris CRLF |
| `skripsi/Naskah-Skripsi-Bab-1-4.docx` | Hasil build dari `.md`. Jangan diedit manual |
| `skripsi/gambar-bab4/` | Semua gambar Bab IV (`s01-*.png`, `wazuhoff-*.png`, `identitas-*.png`, dst.) |
| `skripsi/drawio/` | Sumber diagram draw.io |
| `skripsi/tools/` | Alat build docx, penomoran ulang, dan render diagram (lihat Bagian 6) |
| `15-PANDUAN-UJI-10-SKENARIO.md` | Panduan uji lengkap S01–S10, SN, Wazuh mati, pengukuran CPU/RAM |
| `27-LANGKAH-PENYELESAIAN-SKRIPSI.md` | Daftar pekerjaan tersisa, berurutan dan rinci |
| `konfigurasi-wazuh/saladinshop_rules.xml` | Rule Wazuh kustom (110100–111103, 120000) |
| `src/middleware.ts`, `src/lib/device-id.ts`, `src/lib/logger.ts` | Identitas perangkat, ban perangkat, dan penulisan `security_events.log` |

## 3. Struktur naskah dan nomor saat ini

- **Bab IV** mengikuti urutan Gambar 3.1: 4.1 lingkungan AWS, 4.2 pencatatan dan rule, 4.3 notifikasi dan pengendalian IP, 4.4 dasbor, 4.5 kesiapan dan uji pendahuluan, 4.6 pengujian skenario (4.6.1 S01 sampai 4.6.10 S10, 4.6.11 SN, 4.6.12 Wazuh nonaktif), 4.7 evaluasi efektivitas, 4.8 perbandingan Wazuh aktif dan nonaktif, 4.9 pembahasan (4.9.1 jawaban pertanyaan penelitian, 4.9.2 penelitian terdahulu, 4.9.3 keterbatasan).
- Setiap subbab skenario punya bagian **a. Tujuan dan kondisi awal, b. Pelaksanaan, c. Hasil, d. Rekap ulangan, e. Pembahasan**.
- Nomor saat ini:
  - **Tabel**: 4.6 hasil S01, 4.7 rekap S01, 4.19 Wazuh aktif/nonaktif, 4.20 deteksi per skenario, 4.21 notifikasi/penegakan/dasbor, 4.22 waktu, 4.23 CPU/RAM, 4.24 perbandingan.
  - **Gambar**: 4.51 identitas browser, 4.52 bukti S01, 4.53 bukti S02, …, 4.62 SN, 4.63 diagram alur Wazuh nonaktif, 4.64 bukti Wazuh nonaktif.
  - **Daftar Pustaka**: [1]–[30], urut kemunculan pertama di naskah. [7] = NIST CSWP 29 (CSF 2.0). Kalau menambah referensi, sisipkan di urutan kemunculan pertama dan nomori ulang semua sitasi sesudahnya.
- **BAB V belum ada**, dan bagian depan (abstrak, kata pengantar, daftar isi) belum ada di file ini.

## 4. Gaya penulisan naskah (wajib diikuti)

Naskah ini sudah punya gaya yang konsisten. Tulisan baru harus terbaca seolah ditulis orang yang sama.

### Bahasa

- Bahasa Indonesia baku dan ilmiah. Sudut pandang orang ketiga: "peneliti", "pengujian ini", atau kalimat pasif. **Jangan** memakai "saya", "kami", atau "penulis".
- Satu gagasan per kalimat. Kalimat pendek sampai sedang, langsung ke inti. Hindari kalimat panjang berantai.
- Kata penghubung yang dipakai naskah: "Adapun", "yaitu", "sehingga", "karena", "Jika dilihat dari", "Pada", "dengan demikian". Jangan memakai gaya iklan, superlatif ("sangat canggih", "sempurna"), atau klaim yang tidak didukung data.
- Setiap klaim hasil disertai angka atau bukti: tanggal, jam, IP, rule, kode HTTP, durasi. Contoh gaya dari naskah: "pada 11 Desember 2026 pukul 10.45 WIB permintaan dari IP penguji 114.10.78.65 dijawab 400".
- Tulis hasil yang gagal atau di luar harapan apa adanya, lengkap dengan penyebabnya. Keterbatasan ditulis di 4.9.3, bukan disembunyikan.
- Pembahasan menjelaskan **mengapa** (akar masalah, lapisan pertahanan, lapisan OSI), bukan mengulang tabel.

### Format

- Istilah asing dicetak miring: `*middleware*`, `*query* terparameter`, `*Active Response*`, `*brute force*`. Nama produk tidak dimiringkan (Wazuh, Nginx, Telegram, Prisma).
- Kode, nama file, nama rule di dalam teks, nilai cookie, dan perintah memakai backtick: `` `sql_injection_attempt` ``, `` `sv_did` ``, `` `wazuh:auto-expire` ``. Nomor rule biasa ("rule 110100") tidak perlu backtick.
- Waktu: `10.45 WIB` (titik, bukan titik dua). Rentang memakai en dash: `10.45–11.15 WIB`. Tanggal: `11 Desember 2026`. Jam dari layar Kali dikonversi: **WIB = jam Kali + 12 jam** (Kali 22.45 = 10.45 WIB keesokan harinya); kalau mengutip jam Kali, tulis keduanya: "pukul 22.46 waktu Kali (10.46 WIB)".
- Sitasi gaya IEEE: `[7]`, `[23]`.
- Tidak ada heading bernomor lebih dalam dari `####` (a., b., c.).

### Tabel dan gambar

- **Judul tabel di atas tabel**, satu baris sendiri: `Tabel 4.6. Hasil pengujian S01.` lalu baris kosong, lalu tabel Markdown.
- **Gambar**: setiap panel ditulis `![alt singkat](gambar-bab4/nama.png)`, baris kosong, lalu keterangan panel `(a) ...` dalam satu kalimat lengkap. Setelah panel terakhir, **judul gambar di bawah**: `Gambar 4.52. Bukti deteksi dan respons S01.`
- Tabel dan gambar harus **dirujuk di teks sebelum muncul** ("ditunjukkan pada Tabel 4.7").
- Panel yang belum ada screenshot-nya ditulis sebagai placeholder satu baris: `[Sisipkan tangkapan layar: (j) ..., (k) ....]`.
- Setelah menyisipkan atau menghapus tabel/gambar, nomori ulang (lihat Bagian 6) dan cek semua rujukan.

## 5. Aturan sensor dan keamanan (tidak boleh dilanggar)

- **Jangan pernah** menampilkan isi `.env`, nilai cookie, token sesi, JWT (`eyJ...`), token bot Telegram, *server key* Midtrans, `api_key`, atau `hook_url`.
- Di naskah dan gambar, **sensor (blur)**:
  - IP rumah/admin pemilik (selain IP penguji dan IP VPN publik di bawah);
  - semua IP Tailscale (rentang `100.64.0.0/10`) dan nama host tailnet (`*.ts.net`) di URL webhook;
  - nomor akun AWS, *endpoint* RDS, dan *master username* RDS;
  - email pribadi pemilik (alamat Gmail pemilik, bukan akun uji);
  - Chat ID Telegram;
  - nilai `sv_did` dan nilai cookie lain di DevTools (nama cookie boleh terlihat, nilainya disensor).
- **Boleh terlihat**: IP publik penguji (`114.10.x.x`) dan IP VPN publik (mis. `91.242.241.58`, `193.104.75.x`), `device_ref` 12 karakter (bukan rahasia), kode pesanan uji.
- **Jangan menulis** *endpoint* RDS atau *master username* di naskah dalam bentuk apa pun.
- Akun SSH `pengelola2` dan `pengelola` harus tetap aktif. Jangan menjalankan langkah "cabut akses" S02 pada server.
- Sebelum commit, pindai baris yang ditambahkan:
  ```bash
  git diff --cached -U0 | grep '^+' | grep -nE '100\.(6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7])\.|ts\.net|@gmail|eyJ|sv_did=|bot[0-9]{6,}:|amazonaws\.com.*rds|api_key|hook_url'
  ```
  Hasil harus kosong (atau hanya teks penjelasan tanpa nilai).
- **Jangan commit** folder/file berikut kecuali diminta: `referensi/`, `penelitiansebelumnya/`, `dokumentasi/`, `presentasi-proposal/`, `.claude/`, `.agents/`, `arsip-panduan-uji/`, dokumen 10, 11, 13, 22, 24, serta file bimbingan `25-*` dan `26-*`. Commit hanya file yang relevan dengan permintaan.
- Kutipan dari dokumen berhak cipta hanya pendek.

## 6. Cara kerja teknis

### Alur memasukkan hasil uji

1. Pengguna menjalankan skenario dan mengirim screenshot.
2. Periksa kelengkapan bukti terhadap langkah di `15-PANDUAN-UJI-10-SKENARIO.md`. Kalau ada yang kurang, sebutkan persis screenshot apa yang dibutuhkan.
3. Simpan gambar ke `skripsi/gambar-bab4/` dengan nama `sNN-keterangan.png` (huruf kecil, tanda hubung). Sensor bagian sensitif dengan blur (Python PIL: `ImageFilter.GaussianBlur` pada kotak koordinat), lalu potong tepi yang tidak perlu.
4. Tulis hasil ke naskah sesuai gaya Bagian 4.
5. Nomori ulang tabel/gambar bila perlu, lalu build docx.
6. Ringkas apa yang berubah dan apa yang masih kurang. Commit hanya kalau diminta.

### Mengedit naskah

- File `.md` naskah memakai CRLF. Kalau mengedit lewat skrip Python, buka dengan `open(p, encoding='utf-8', newline='')` agar CRLF tidak rusak, dan pastikan teks yang diganti muncul tepat sekali (`assert s.count(lama) == 1`) sebelum mengganti.

### Alat di `skripsi/tools/`

Pasang dependensi sekali: `cd skripsi/tools && npm ci`.

| Tugas | Perintah (dari folder `skripsi/tools`) |
|---|---|
| Build docx | `node build.js ../Naskah-Skripsi-Bab-1-4.md ../Naskah-Skripsi-Bab-1-4.docx` |
| Nomori ulang gambar Bab 4 | `node renum-seq.js Gambar 4 ../Naskah-Skripsi-Bab-1-4.md ../../15-PANDUAN-UJI-10-SKENARIO.md` |
| Nomori ulang tabel Bab 4 | `node renum-seq.js Tabel 4 ../Naskah-Skripsi-Bab-1-4.md ../../15-PANDUAN-UJI-10-SKENARIO.md` |
| Render diagram draw.io | `python render-all.py` merender semua `.drawio` di `skripsi/drawio/` ke `skripsi/tools/renders/` (perlu Microsoft Edge). `python render-all.py install nama` juga memasang PNG ke `skripsi/`; untuk diagram Bab 4, salin PNG ke `skripsi/gambar-bab4/` |
| Buat ulang diagram Bab 3 | `python figs.py ../drawio` (memakai `dio.py`) |
| Buat ulang diagram alur Wazuh nonaktif | `python fig-wazuh-off.py ../drawio/alur-wazuh-nonaktif.drawio`, lalu render dan salin ke `skripsi/gambar-bab4/alur-wazuh-nonaktif.png` |

`renum-seq.js` menomori ulang berdasarkan urutan judul (`Tabel 4.x.` / `Gambar 4.x.`) di naskah. Untuk menyisipkan tabel/gambar baru, beri nomor sementara seperti `4.P1`, lalu jalankan perintah di atas.

`build.js` mengenali: heading `#`–`####`, judul `Tabel x.y.`/`Gambar x.y.`, keterangan panel `(a) `, gambar `![...](...)`, dan placeholder `[isi...`/`[Sisipkan...` (disorot merah di docx).

### Kode aplikasi

- Pemeriksaan: `npx tsc --noEmit -p .` dan `npx tsx --test tests/*.test.ts` (terakhir: 68 lulus, 0 gagal).
- Deploy di EC2 App:
  ```bash
  cd ~/ecommerce-security
  git pull --ff-only origin codex/homelab-staging
  sudo docker compose -f docker-compose.aws.yml build app
  sudo docker compose -f docker-compose.aws.yml up -d --force-recreate app order-expiry-worker
  ```
- Log kejadian keamanan di EC2 App: `~/ecommerce-security/runtime-logs/security_events.log`. Log Active Response: `/var/ossec/logs/saladinshop-active-response.log`.

## 7. Pengetahuan teknis yang sudah ditetapkan

Fakta ini sudah diuji dan dipakai di naskah. Jangan ditulis bertentangan.

### Pertahanan berlapis dan NIST CSF 2.0

- Naskah membingkai sistem dengan **NIST CSF 2.0** (Govern, Identify, Protect, Detect, Respond, Recover; Subbab 2.1.1, Bab 3, 4.8, 4.9.3).
- Kontrol aplikasi (Turnstile, validasi masukan, *query* terparameter Prisma, *rate limit*, ban perangkat dan akun) adalah fungsi **Protect** dan **tetap bekerja saat Wazuh mati**. Wazuh, Active Response, dan Telegram adalah fungsi **Detect/Respond**.
- Kontribusi Wazuh yang hilang saat dimatikan: (1) blokir IP untuk seluruh situs (ban perangkat hanya mengunci satu browser), (2) notifikasi Telegram *real-time*, (3) korelasi, mis. rule 111102 (perangkat yang dibatasi datang dari IP baru, IP baru itu ikut diblokir), (4) FIM untuk S02.
- Hasil Wazuh mati (S03, S10, 11 Desember 2026 ±00.45–01.00 WIB): serangan tetap ditolak aplikasi (S03 lima kali 403 karena Turnstile; S10 token palsu ditolak dan perangkat dibatasi pada token ke-3), tetapi tidak ada blokir IP maupun Telegram, situs tetap terbuka, dan penyerang bisa terus mencoba.
- Keterbatasan yang ditulis: tidak ada pemantauan terhadap Wazuh sendiri (agent terputus tidak diteruskan ke Telegram), blokir terjadi di Nginx (saran: AWS WAF/NACL), manager tunggal (saran: *cluster*).

### Identitas perangkat dan sesi

- *Middleware* memberi cookie `sv_did` (UUID + HMAC-SHA256, HttpOnly, SameSite=Lax, 30 hari, `Secure` di HTTPS) kepada setiap permintaan yang belum membawanya. Log dan dasbor hanya menampilkan `device_ref` = 12 karakter heksa pertama SHA-256(`ref:` + id).
- curl tidak menyimpan cookie, jadi setiap permintaan curl mendapat `sv_did` baru. Ban perangkat dari serangan curl tetap tercatat, tetapi tidak pernah berlaku (kolom Ditolak = 0). Ban perangkat efektif hanya untuk browser. Karena itu S01 resmi memakai browser.
- `customer_session_token` = identitas akun pelanggan (hanya saat login). `admin_session_token` = sesi admin. `g_state` = cookie Google Sign-In, tidak dipakai fitur keamanan.
- Temuan `Secure`: Ubuntu `/etc/nginx/proxy_params` sudah mengirim `X-Forwarded-Proto`, lalu konfigurasi situs mengirimnya lagi, sehingga aplikasi menerima `https, https`. Pemeriksaan `=== 'https'` gagal dan `sv_did` terpasang tanpa `Secure`. Diperbaiki di `src/middleware.ts` dengan cadangan `req.nextUrl.protocol === 'https:'` (commit `74a58b6`, sudah di-deploy dan terbukti di Gambar 4.51; temuan nomor 20 di Tabel 4.5).

### Kebijakan respons

- Blokir IP 1800 detik (30 menit), dibuka otomatis oleh `wazuh:auto-expire`. Blokir baru untuk IP yang timer-nya masih berjalan diabaikan (`duplicate_ignored`), jadi jangan membuka blokir manual di antara percobaan.
- Ban perangkat dan akun 30 menit, boleh dibuka manual di dasbor Device & Account Ban.
- S02 (defacement, FIM *whodata*) hanya notifikasi, tanpa blokir IP.
- Login lewat browser yang salah 5 kali dalam 15 menit dikunci 15 menit oleh aplikasi (rule 110301/110303 hanya dicatat).

### Status pengujian (11 Desember 2026)

- Versi eksperimen **V1** dibekukan 11 Desember 2026: commit aplikasi `32bed28`, SHA-256 rule berawalan `fc88e11b988d`. Jangan ubah kode atau rule di server sampai semua ulangan selesai.
- S01–S10 masing-masing baru 1 run resmi (S02 2 run), SN 10 run. Bab 3 menjanjikan 10 ulangan per skenario.
- Laporan Efektivitas saat ini: deteksi 100%, *precision* 100%, FPR 0%, Telegram 11/11, blokir 9/9, MTTD 1,338 detik, MTTR 2,236 detik. Angka ini akan berubah setelah ulangan lengkap.
- S01 resmi: 11 Desember 2026, payload `/products?q=1 UNION SELECT password FROM users`, 10.45 WIB, IP 114.10.78.65, respons 400, rule 110100, blokir 10.45–11.15, perangkat `ff5cebc7e630` (pelanggaran ke-7) dibatasi 10.45–11.15. Firefox yang sama lewat VPN Singapura (91.242.241.58) tetap 403 dan memicu rule 111102 (IP VPN diblokir 10.47–11.17). Chromium lewat VPN Amsterdam bisa membuka toko.
