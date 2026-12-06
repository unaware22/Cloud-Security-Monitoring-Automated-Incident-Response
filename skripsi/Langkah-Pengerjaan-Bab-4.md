# Langkah Pengerjaan Bab 4

File ini adalah pasangan kerja untuk [Naskah-Skripsi-Bab-1-4.md](Naskah-Skripsi-Bab-1-4.md) (Bab IV). Naskah berisi teks skripsinya, sedangkan file ini berisi **apa yang harus dikerjakan dan diambil** supaya setiap `[isi: ...]` dan `[Sisipkan tangkapan layar: ...]` di naskah bisa diganti dengan data asli.

Perintah lengkap per skenario tetap ada di [15-PANDUAN-UJI-10-SKENARIO.md](../15-PANDUAN-UJI-10-SKENARIO.md). File ini menunjukkan urutannya, bukti yang wajib diambil, dan tabel mana yang diisi.

---

## Langkah 0 — Persiapan sebelum pengujian resmi

Kerjakan sekali saja sebelum mulai.

1. **Deploy versi final** di EC2 App (`git pull`, build ulang kontainer, jalankan migrasi). Catat hash commit dengan `git rev-parse --short HEAD`.
2. **Samakan konfigurasi Wazuh** dengan rancangan Bab 3:
   - semua rule di Tabel 3.18 sudah terpasang;
   - timeout Active Response rule 110100 diubah dari 600 menjadi **1800** (langkahnya di dokumen 22 bagian 3.4);
   - jalankan `sudo /var/ossec/bin/wazuh-analysisd -t`, lalu restart manager.
3. **Bekukan versi.** Beri nama versi, misalnya `V1`, lalu catat tanggal, commit aplikasi, dan tanggal file rule. Selama pengujian versi ini, **jangan mengubah kode atau rule**. Jika terpaksa mengubah, data sesudahnya diberi nama versi baru (`V2`).
4. **Sinkronkan jam** laptop penguji, EC2 App, dan EC2 Wazuh. Semua waktu dicatat dalam **UTC**.
5. **Siapkan lembar uji.** Salin `presentasi-proposal/Template_Pencatatan_Eksperimen.csv` menjadi file baru untuk versi ini. Isi satu baris per percobaan dengan kolom berikut:
   - `test_id`, misalnya `S01-V1-U01` untuk serangan dan `S01-V1-N01` untuk kontrol normal;
   - waktu serangan dan kode HTTP;
   - `request_id`;
   - waktu alert Wazuh;
   - waktu pesan Telegram;
   - waktu blokir;
   - hasil akses sesudahnya.
6. **Siapkan folder bukti** di laptop (jangan di repo GitHub), misalnya `bukti/S01/`. Beri nama file seperti `S01-V1-U01_wazuh.png`.
7. **Siapkan data uji:** akun sintetis A dan B, voucher uji, dan satu pesanan sintetis. Jangan memakai data pelanggan asli.
8. **Aturan sensor untuk semua gambar:**
   - IP diganti label konsisten (IP-A, IP-B);
   - nilai cookie, token, password, server key, dan isi `.env` dipotong;
   - email asli disamarkan.

**Perkiraan waktu.** Skenario yang memblokir (semua kecuali S02) harus menunggu blokir berakhir sendiri selama 30 menit sebelum ulangan berikutnya, karena membuka blokir manual memicu bug `duplicate_ignored`. Sepuluh ulangan berarti sekitar 5 jam per skenario. Agar lebih cepat, pakai IP lain di antara ulangan (ganti server VPN atau tethering HP), lalu buka ban perangkat di halaman **Device & Akun Ban**.

---

## Langkah 1 — Subbab 4.1 Lingkungan AWS

> **Status 28 November 2026:** Tabel 4.1–4.3 dan Gambar 4.1–4.23 sudah terisi dari screenshot konsol (tersimpan di `gambar-bab4/`, sudah diberi tanda merah dan disamarkan). Sumber daya AWS dibuat pada 20 September 2026 (sudah ditulis di naskah). Gambar 4.17–4.20 sudah diganti dengan screenshot terbaru: app-sg keluar 7 aturan (termasuk 1514 dan 1515 ke wazuh-sg), wazuh-sg masuk 1514 dan 1515 dari app-sg. Port 3000 sudah dihapus pada 29 November 2026 (Gambar 4.17 sudah diganti) dan versi Wazuh 4.14.7 sudah diisi. Hasil `SELECT 1` (`DB: 1`) sudah masuk sebagai gambar di Subbab 4.1.6, dan versi manager dipastikan sama (4.14.7). **Langkah 1 selesai.**

**Yang diisi:** Tabel 4.1–4.3, Gambar 4.1–4.23 (Gambar 4.23 adalah hasil `SELECT 1`).

1. AWS Console → **EC2 → Instances** → pilih instance aplikasi. Dari tab **Details**, catat:
   - Name tag;
   - region/AZ;
   - instance type;
   - AMI;
   - key pair.

   Buka menu **Instance Types** untuk melihat jumlah vCPU dan RAM.
2. Tab **Storage** → klik volume ID, lalu catat jenis (misalnya gp3), ukuran GiB, dan status enkripsi. Ambil tangkapan layar tab Details dan Storage untuk **Gambar 4.9–4.11**. Gambar 4.9 dan 4.12 sudah diambil ulang dengan tipe t3.micro dan t3.medium (30 November 2026).
3. Ulangi langkah 1–2 untuk instance Wazuh sebagai **Gambar 4.12–4.14**.
4. **RDS → Databases → ecommerce-skripsi-rds**:
   - dari tab **Configuration**, catat engine version, instance class, storage, dan backup retention;
   - dari tab **Connectivity & security**, catat VPC, subnet group, Security Group, dan pastikan *Publicly accessible* bernilai **No**.

   Ambil tangkapan layarnya untuk **Gambar 4.15–4.16**.
5. Buka setiap Security Group (app-sg, wazuh-sg, rds-sg) → tab **Inbound rules** dan **Outbound rules**. Ambil tangkapan layarnya untuk **Gambar 4.17–4.22**, lalu isi Tabel 4.3.
6. Di terminal kedua EC2, ambil OS dan kapasitas aktual:

   ```bash
   date -Is; . /etc/os-release; echo "$PRETTY_NAME"; lscpu | grep -E '^CPU\(s\):'; free -h; df -hT /
   ```

7. Uji koneksi aplikasi ke RDS dari EC2 App:

   ```bash
   cd ~/ecommerce-security
   sudo docker compose -f docker-compose.aws.yml exec -T app node -e '
   const { PrismaClient } = require("@prisma/client");
   const db = new PrismaClient();
   db.$queryRaw`SELECT 1 AS ok`.then(r => console.log("DB:", r[0].ok)).finally(() => db.$disconnect());'
   ```

   Hasil `DB: 1` sudah dimasukkan ke Subbab 4.1.6 (`gambar-bab4/db-select1.png`).

Langkah klik demi klik saat membuat EC2 dan RDS (wizard *Launch instance* dan *Create database*) tidak perlu masuk Bab 4. Simpan di **lampiran** jika diminta dosen. Bab 4 cukup memuat hasil akhirnya.

---

## Langkah 2 — Subbab 4.2 Pencatatan dan Rule

**Yang diisi:** Gambar 4.25–4.30 dan kolom "Terverifikasi" pada Tabel 4.4. Gambar 4.25–4.27 diambil di EC2 App, Gambar 4.28 di Wazuh Dashboard, dan Gambar 4.29–4.30 di EC2 Wazuh. Sebelum mengambil tangkapan layar, samarkan IP publik, URL webhook, dan API key.

1. **Gambar 4.25 (4.2.1 Sumber log), di EC2 App: sudah selesai (30 November 2026).** panel (a) berisi blok `<localfile>`, panel (b) berisi bukti bahwa file benar-benar dibaca.

   ```bash
   sudo grep -n -A 6 '<localfile>' /var/ossec/etc/ossec.conf
   sudo grep 'Analyzing file' /var/ossec/logs/ossec.log | tail -n 5
   ```

   Kalau keluarannya juga memuat blok bawaan (misalnya `journald` atau `command df -P`), cukup tandai tiga file JSON milik penelitian dengan kotak merah. Lalu cocokkan nama file di naskah dengan hasilnya.

   **Gambar 4.26 (konfigurasi FIM), di EC2 App: sudah selesai (30 November 2026).** jalankan setelah panduan 15 bagian 2.2 diterapkan. Panel (a) berisi baris whodata, panel (b) berisi aturan audit yang aktif.

   ```bash
   sudo grep -n -B 1 -A 1 'whodata' /var/ossec/etc/ossec.conf
   sudo auditctl -l | grep wazuh_fim
   ```

   Pastikan baris `.env` **tidak** memuat `report_changes`.

2. **Gambar 4.27 (4.2.2 Contoh log), di EC2 App: sudah selesai (30 November 2026).** `json.tool` menampilkan setiap kolom pada baris sendiri sehingga mudah dibaca.

   ```bash
   grep -F '"event_type":"sql_injection_attempt"' ~/ecommerce-security/runtime-logs/security_events.log | tail -n 1 | python3 -m json.tool
   ```

   Kalau tidak ada hasil, berarti belum pernah ada kejadian SQLi. Jalankan dulu satu uji S01 dari perangkat PENGUJI, lalu ulangi perintah ini. **Salin baris aslinya (tanpa `json.tool`)** karena baris itu dipakai di nomor 4.

3. **Gambar 4.28 (4.2.3 Status agent): sudah selesai** (`gambar-bab4/wazuh-agent-status.png`). Dashboard dibuka lewat alamat Tailscale EC2 Wazuh, yaitu `https://100.107.159.126`, dari laptop yang tersambung Tailscale. IP publik tidak bisa dipakai kalau IP rumahmu sudah berbeda dari IP yang diizinkan di wazuh-sg. IP privat 172.31.x hanya bisa dijangkau dari dalam VPC.

4. **Gambar 4.29 (4.2.4 wazuh-logtest), di EC2 Wazuh: sudah selesai (30 November 2026).**

   ```bash
   sudo /var/ossec/bin/wazuh-logtest
   ```

   Tempelkan baris log asli dari nomor 2, lalu tekan Enter. Ambil tangkapan layar sampai bagian **Phase 3** (rule id 110100, level, description) dan tulisan **Alert to be generated**. Catat level dan deskripsinya untuk kalimat `[isi]`. Tekan Ctrl+C untuk keluar.

5. **Gambar 4.30 (4.2.5 Konfigurasi respons), di EC2 Wazuh:** panel (a) berisi command dan Active Response, panel (b) berisi integrasi n8n.

   ```bash
   sudo grep -n -B 2 -A 6 'saladinshop-ip-control' /var/ossec/etc/ossec.conf
   sudo sed -n '/<integration>/,/<\/integration>/p' /var/ossec/etc/ossec.conf
   ```

   Pada panel (a), pastikan isi `<rules_id>` sama dengan daftar 13 rule di naskah dan `<timeout>` bernilai **1800**. Pada panel (b), **samarkan `hook_url` dan `api_key`**.

6. **Tabel 4.4:** untuk setiap rule, isi "Ya" jika rule tersebut pernah menghasilkan alert pada versi ini. Bukti paling mudah adalah alert yang muncul saat pengujian skenario di Langkah 6, jadi kolom ini boleh diisi belakangan.

---

## Langkah 3 — Subbab 4.3 Notifikasi dan Pengendalian IP

**Yang diisi:** Gambar 4.38 dan Gambar 4.45. **Sudah selesai (30 November 2026):** 4.38 dari eksekusi #478 dan pesan Telegram alert 110100, 4.45 dari buka blokir pukul 19.02 (eksekusi #480 dan #481). Pesan Telegram masih menampilkan `sqlinjectionattempt` karena garis bawah dibaca sebagai format miring; setelah *Parse Mode* node Telegram diperbaiki, panel 4.38(b) sebaiknya diambil ulang.

1. **Gambar 4.38 (workflow 1):**
   - di n8n, buka workflow penerima alert → **Executions** → pilih satu eksekusi rule skenario (misalnya 110100) yang masuk ke cabang Telegram;
   - ambil tangkapan layar kanvas eksekusinya sebagai panel (a) dan pesan Telegram yang sesuai sebagai panel (b);
   - catat ID eksekusi dan pastikan `request_id` di pesan sama dengan di alert.
2. **Gambar 4.45 (workflow 2):**
   - dari dasbor → **IP Response**, blokir lalu buka blokir satu IP uji milik sendiri;
   - di n8n workflow kontrol IP → **Executions**, ambil keluaran node PUT (`affected_items`) sebagai panel (a);
   - di workflow 1, ambil eksekusi cabang **120000** untuk tindakan yang sama sebagai panel (b);
   - ambil riwayat IP Response sebagai panel (c);
   - di EC2 App, cocokkan dengan log agent:

   ```bash
   sudo tail -n 5 /var/ossec/logs/saladinshop-active-response.log
   ```

---

**Subbab 4.3.3 (Gambar 4.46, autentikasi antarkomponen):** panel (a) sudah ada. Ambil screenshot (b) kredensial Header Auth di node Webhook workflow 2, (c) header di node *Sync IP Response to Dashboard*, (d) kredensial bot Telegram, dan (e) hasil `sed -E 's/=.+/=<disamarkan>/' ~/ecommerce-security/.env`. Pastikan nilai kunci tersembunyi di setiap screenshot.

---

## Langkah 4 — Subbab 4.4 Dasbor Administrator

**Yang diisi:** Gambar 4.47–4.50. **Gambar 4.47–4.49 sudah selesai (30 November 2026).** Gambar 4.50 diambil setelah pengujian resmi dari halaman Laporan Efektivitas.

1. Ambil tangkapan layar halaman **Security Events**, **IP Response** (daftar aktif dan riwayat), dan **Device & Akun Ban** ketika ada data dari pengujian.
2. Bandingkan IP Response dengan wireframe Gambar 3.4, lalu tulis persamaan dan perbedaannya di naskah.
3. **Gambar 4.50 Laporan Efektivitas:** halaman `/admin/effectiveness` sudah dibangun (30 November 2026). Setelah deploy, tambahkan node *Record Alert to Dashboard* di workflow 1 (panduan 15 bagian 2.6), catat setiap percobaan resmi dengan tombol Mulai dan Selesai, lalu ambil screenshot halaman setelah semua skenario selesai. Gambar 4.31 sudah diganti dengan kanvas yang memuat node baru (eksekusi #484). `Rekap-efektivitas.xlsx` tidak dipakai lagi.

---

## Langkah 5 — Subbab 4.5 Uji Pendahuluan

Data uji pendahuluan sudah ditulis di naskah. Yang perlu dilengkapi hanya kalimat terakhir: nama versi, tanggal, commit, dan versi rule dari Langkah 0.

---

## Langkah 6 — Subbab 4.6 Pengujian Skenario

### Pola yang sama untuk setiap skenario

1. Pastikan IP dan perangkat penguji **tidak sedang diblokir**.
2. Jalankan **kontrol normal** dulu (baris `N`), lalu catat hasilnya.
3. Jalankan **serangan** (baris `U`), lalu catat waktu dan `x-request-id` dari respons.
4. Ambil bukti sesuai daftar di bawah, lalu simpan dengan nama `test_id`.
5. Isi satu baris di lembar uji.
6. Tunggu kondisi kembali normal sebelum ulangan berikutnya.
7. Ulangi sampai **10 serangan dan 10 kontrol normal**.

Untuk naskah, cukup **satu tangkapan layar perwakilan** per skenario. Sisanya disimpan untuk lampiran.

### Daftar per skenario

| Subbab | Langkah utama (perintah lengkap di dokumen 15) | Bukti wajib | Yang diisi di naskah |
|---|---|---|---|
| 4.6.1 S01 | Kirim `' OR 1=1 --` di pencarian. Setelah terblokir: buka ulang tanpa VPN, lalu dengan VPN di browser sama, lalu dengan browser lain (Lampiran D dokumen 15) | Log `sql_injection_attempt` dan `banned_device_request`; alert 110100; Telegram; baris `deny`; 403 Nginx; 403 *middleware* | Tabel 4.7, Tabel 4.8, Gambar 4.51 |
| 4.6.2 S02 | Sebagai `pengelola2`: V1 ubah konfigurasi Nginx ke halaman tiruan judi online, V2 ganti kunci Midtrans di `.env` dengan nilai uji. Lalu pulihkan dan cabut akses. Kontrol: `git pull` | Alert 110200 dengan `login_user` pengelola2; Telegram; halaman pulih; SSH pengelola2 ditolak; `git pull` tanpa alert | Tabel 4.9, rekap, Gambar 4.52 (panduan 15, S02) |
| 4.6.3 S03 | V1: lima password salah ke satu akun lewat browser (pelanggan, lalu admin). V2: curl dari Kali tanpa token Turnstile ke satu akun. Kontrol: login benar dan satu salah ketik | V1: rule 110301/110303 di Laporan Efektivitas tanpa Telegram, 429 selama 15 menit, IP tidak diblokir. V2: rule 110306/110307, Telegram, `blocked` lalu `unblocked` setelah 30 menit (panduan 15, S03) | Tabel 4.10, rekap V1/V2, Gambar 4.53 |
| 4.6.4 S04 | V1: login ke 5 email berbeda dari satu IP lewat browser, lalu login benar dari IP yang sama. V2: daftar kredensial (email berbeda) dengan skrip dari Kali | V1: rule 110400 tanpa Telegram, 429 selama 15 menit. V2: rule 110402, Telegram, blokir 30 menit (panduan 15, S04) | Tabel 4.11, rekap V1/V2, Gambar 4.54 |
| 4.6.5 S05 | Akun A buka pesanannya. Akun B buka, cek, verifikasi, dan batalkan pesanan A, diulang 3 kali | Respons A (200) dan B (404); status pesanan sebelum dan sesudah; alert 110500 dan 110501; ban perangkat dan akun B | Tabel 4.12, rekap, Gambar 4.55 |
| 4.6.6 S06 | Dari IP uji, kirim 3 checkout tanpa token Turnstile dalam 5 menit (`curl`), lalu buka toko. Kontrol: checkout normal lewat browser | 400 ×3; alert 110602 lalu 110603; Telegram; 403 sesudahnya | Tabel S06, rekap, gambar bukti S06 (panduan 15, S06) |
| 4.6.7 S07 | Dari IP uji, checkout dengan HEMAT5K dan `discount_amount` sebesar harga produk (diskon 100%). Kontrol: voucher lewat tampilan | Ditolak; alert 110702; Telegram; 403 sesudahnya; kontrol diskon tepat Rp5.000 | Tabel S07, rekap, gambar bukti S07 (panduan 15, S07) |
| 4.6.8 S08 | Kirim `<script>` biasa dan versi ter-*encode* di pencarian. Kontrol: teks biasa | Respons 400; alert 110800; 403 sesudahnya; varian VPN; teks tampil sebagai teks | Tabel 4.15, rekap, Gambar 4.58 |
| 4.6.9 S09 | Pastikan IP Midtrans dan IP publik EC2 App dikecualikan. Varian A (tanda tangan palsu) dari Kali, varian B (nominal) dari EC2 App. Kontrol: bayar lewat simulator Sandbox | 403/400; alert 110900/110901; Telegram; IP Kali diblokir; status pesanan tetap; Midtrans tidak terblokir | Tabel S09, rekap, gambar bukti S09 (panduan 15, S09) |
| 4.6.10 S10 | Dari IP uji, buka `/reset-password?token=<palsu>` dan kirim 3 kali dengan token berbeda dalam 15 menit. Kontrol: buka tautan reset lama | 400 ×3; alert 111002 lalu 111003; Telegram; 403 sesudahnya; kontrol hanya 111000 | Tabel S10, rekap, gambar bukti S10 (panduan 15, S10) |

### Cara mengisi tabel "Hasil teramati"

- Tulis hasil yang benar-benar terlihat, misalnya "403 oleh Nginx pada 3 detik setelah alert".
- Jika hasil berbeda dari yang diharapkan, **jangan dihapus**. Tulis apa adanya, lalu bahas penyebabnya di bagian pembahasan.

### Cara mengisi tabel "Rekap ulangan"

- **TP/serangan:** dari 10 serangan, berapa yang menghasilkan alert rule sasaran.
- **FP/normal:** dari 10 kontrol normal, berapa yang salah menghasilkan alert.
- **Notifikasi:** berapa alert wajib yang pesannya benar-benar masuk ke Telegram.
- **Blokir terverifikasi:** berapa perintah blokir yang barisnya ada di Nginx dan penguji benar-benar mendapat 403.
- **Median waktu:** dihitung dari kolom waktu di lembar uji.

---

## Langkah 7 — Subbab 4.7 Evaluasi Efektivitas

**Yang diisi:** Tabel 4.18–4.21.

1. **Pindahkan data** lembar uji ke `Rekap-efektivitas.xlsx`, lembar **Percobaan**, satu baris per `test_id`. Ketik nama versi di sel B1 lembar **Rekap**.
2. **Tabel 4.18:** salin TP, FN, FP, dan TN per skenario. Rumusnya:
   - *Detection rate* = TP / (TP + FN) × 100%
   - *Precision* = TP / (TP + FP) × 100%
   - FPR = FP / (FP + TN) × 100%

   Baris total dihitung dengan menjumlahkan pembilang dan penyebut, **bukan** merata-rata persentase.
3. **Tabel 4.19:**
   - *notification success rate* = pesan Telegram masuk / alert wajib Telegram;
   - *blocking success rate* = blokir terverifikasi / perintah blokir yang dijalankan.

   Tulis pembilang dan penyebutnya.
4. **Tabel 4.20**, untuk setiap pasangan waktu dari percobaan yang sama:
   - MTTD = waktu alert Wazuh − waktu serangan;
   - MTTR = waktu blokir − waktu alert;
   - latensi = waktu Telegram − waktu alert.

   Laporkan jumlah pasangan, rata-rata, dan median. Pasangan yang tidak lengkap tidak dihitung, tetapi jumlahnya disebutkan.
5. **Tabel 4.21:** di setiap EC2, jalankan perintah berikut selama 1 menit pada tiga kondisi (diam, lalu lintas normal, pengujian):

   ```bash
   vmstat -w 5 13
   grep -E 'MemTotal|MemAvailable' /proc/meminfo
   ```

   Abaikan baris pertama `vmstat`. CPU terpakai = 100 − kolom `id`. RAM terpakai = (MemTotal − MemAvailable) / 1024 MiB.
6. Tulis satu paragraf yang membaca angka-angka tersebut, terutama skenario dengan hasil terendah dan penyebabnya.

---

## Langkah 8 — Subbab 4.8 Pembahasan

1. **4.8.1:** isi jawaban pertanyaan penelitian nomor 5 dan 6 dengan angka dari Tabel 4.18–4.20. Sebutkan penyebutnya, misalnya "48 dari 50 serangan terdeteksi (96%)".
2. **4.8.2:** jika membandingkan angka waktu dengan Paramaputra dkk. (rata-rata deteksi 10,36 detik, blokir 50,36 detik), tambahkan catatan bahwa kondisi pengujiannya berbeda.
3. **4.8.3:** tambahkan keterbatasan baru yang ditemukan saat pengujian.

---

## Checklist sebelum naskah Bab 4 diserahkan

- [ ] Tidak ada lagi teks `[isi` dan `[Sisipkan` (gunakan Ctrl+F di Word).
- [ ] Setiap gambar disebut dalam kalimat sebelum gambar dan dijelaskan sesudahnya.
- [ ] Nomor tabel dan gambar berurutan. Di Word, pakai *References → Insert Caption*.
- [ ] Semua IP, token, cookie, dan email asli sudah disamarkan.
- [ ] Angka di Bab 4 sama dengan angka di lembar rekap dan nanti di Bab 5.
- [ ] Percobaan gagal tetap dilaporkan beserta alasannya.
- [ ] Versi eksperimen (`V1`), commit, dan tanggal tercatat di Subbab 4.5.
