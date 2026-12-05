> **Catatan (5 Desember 2026):** gambar Bab 3 sekarang dibuat dengan draw.io. File yang bisa diedit ada di folder `skripsi/drawio/`. Panduan ChatGPT di bawah ini tidak dipakai lagi dan nomor gambarnya sudah tidak sesuai naskah.

# Panduan Gambar Bab 3 (satu tema untuk semua gambar)

Gaya mengikuti diagram arsitektur resmi AWS: latar putih, ikon AWS Architecture Icons, grup bergaris (AWS Cloud, VPC, Availability Zone, subnet), panah hitam tipis dengan label bernomor berwarna, dan kotak **Flow legend** di pojok kanan bawah. Wireframe dasbor memakai gaya konsol AWS supaya serasi.

Cara pakai di ChatGPT:
1. Buka satu chat baru. Lampirkan **satu gambar referensi** (diagram AWS bergaya resmi yang menjadi acuan warna dan tema), lalu kirim **Bagian A (panduan gaya)**. Tunggu jawaban "Siap".
2. Kirim satu blok gambar per pesan (Bagian B), diawali kalimat: *"Buat gambar berikut dengan panduan gaya yang sama persis."* Mulailah dari Gambar 3.2 (jaringan AWS), karena bentuknya paling mirip dengan gambar referensi.
3. Gambar referensi hanya berisi diagram jaringan, tidak ada diagram alir atau wireframe. Karena itu, setelah Gambar 3.2 jadi dan isinya sudah benar, lampirkan **gambar referensi + Gambar 3.2 hasil ChatGPT** saat meminta gambar berikutnya, supaya warna, font, dan ketebalan garisnya ikut sama. Ulangi pola ini: setiap gambar baru boleh dilampiri satu atau dua gambar yang sudah jadi sebagai contoh.
4. Periksa setiap teks, port, dan arah panah dengan naskah sebelum dipakai. Kalau ada yang salah, minta: *"perbaiki hanya teks/panah X, jangan ubah yang lain."*
5. Simpan hasilnya di folder `skripsi/` dengan nama file yang tertera, lalu beri tahu untuk dipasang di naskah.

Jangan menambahkan IP publik, IP administrator, nomor akun AWS, token, nama host Tailscale, atau email asli ke prompt. Data di wireframe selalu berupa placeholder.

---

## Bagian A — Panduan gaya (kirim sekali di awal, bersama gambar referensi)

```
Saya akan membuat beberapa gambar untuk Bab 3 skripsi. Semua gambar WAJIB memakai gaya yang sama dengan gambar referensi terlampir (diagram arsitektur AWS bergaya resmi), dengan aturan berikut. Ingat aturan ini untuk semua gambar berikutnya di percakapan ini.

GAYA UMUM
- Gaya diagram arsitektur resmi AWS: latar putih polos, datar, bersih, tanpa bayangan, tanpa gradasi, tanpa 3D.
- Font sans-serif seperti Arial/Helvetica. Teks utama hitam #232F3E. Judul grup 15 pt tebal, nama komponen 13 pt, keterangan kecil 10 pt abu-abu #545B64.
- Semua teks bahasa Indonesia, kecuali istilah teknis (VPC, subnet, Security Group, Internet gateway, webhook, nama produk). Tulis teks PERSIS seperti yang saya berikan, jangan menambah atau menerjemahkan.
- Tidak ada judul besar di dalam gambar (judul ada di keterangan gambar naskah). Tata letak rapi, sejajar pada grid, jarak lega.

GRUP (seperti AWS)
- "AWS Cloud": garis tepi hitam tipis, sudut sedikit membulat, tab logo aws hitam di kiri atas.
- "Region": garis putus-putus biru #147EBA, label biru di kiri atas.
- VPC: garis tepi ungu #8C4FFF, ikon VPC ungu di kiri atas, label hitam tebal.
- Availability Zone: garis putus-putus biru #147EBA, label biru di tengah atas.
- Subnet publik: garis putus-putus hijau #248814 dengan ikon gembok hijau, label hijau.
- Security Group: garis putus-putus merah #DD344C dengan label merah kecil di atasnya.
- Grup di luar AWS (homelab, layanan pihak ketiga): garis tepi abu-abu #879196, sudut membulat.

IKON
- Pakai ikon AWS Architecture Icons dengan warna kategori aslinya: EC2 oranye, RDS biru, Internet gateway dan route table ungu.
- Komponen non-AWS (Nginx, Next.js, Wazuh, n8n, Telegram, Tailscale, laptop, pengguna) memakai ikon garis sederhana hitam/abu-abu di dalam kotak putih bergaris tipis, tanpa logo merek.
- Setiap komponen: ikon di kiri atau atas, nama tebal, keterangan kecil di bawahnya.

PANAH DAN LABEL
- Panah hitam tipis 1,5 px dengan kepala panah kecil, sudut siku.
- Setiap panah diberi label bernomor kecil tebal, misalnya "3) Alert JSON · HTTPS". Warna label menurut jenis alur:
  - Hitam: akses pengguna dan administrator.
  - Ungu #8C4FFF: aliran log, alert, dan notifikasi.
  - Oranye #ED7100: perintah blokir / buka blokir.
  - Hijau #248814: konfirmasi hasil dan pencatatan ke dasbor.
- Label tidak boleh menimpa garis atau kotak lain.
- Kotak "Flow legend" di pojok kanan bawah: kotak putih bergaris abu-abu, sudut membulat, judul "Flow legend:", lalu daftar bernomor yang sama dengan label panah.

WIREFRAME HALAMAN ADMIN (dipakai untuk gambar wireframe)
- Gaya rancangan mirip konsol AWS: latar putih, panel putih bergaris abu-abu tipis #D5DBDB, header atas gelap #232F3E, teks hitam.
- Sidebar kiri SAMA di semua halaman: judul "Menu admin", lalu daftar menu dengan ikon garis: Dashboard, Kelola Produk, Semua Pesanan, Verifikasi Pembayaran, Security Events (Wazuh), IP Response, Device & Akun Ban, Laporan Efektivitas, Audit Logs, Keamanan Akun. Menu aktif disorot latar biru muda #F2F8FD dengan garis kiri biru #0972D3 dan teks biru tebal.
- Judul halaman hitam tebal, deskripsi abu-abu kecil. Tombol utama oranye #ED7100 teks putih; tombol biasa putih bergaris abu-abu.
- Tabel: header abu-abu sangat muda #FAFAFA, garis #E9EBED.
- Lencana status: merah #D91515 (bahaya/aktif diblokir), hijau #037F0C (berhasil/TP), biru #0972D3 (informasi/TN), oranye #ED7100 (peringatan/FP), abu-abu (berakhir).
- Di atas wireframe ada teks kecil abu-abu "Rancangan halaman, bukan tangkapan layar sistem".
- Isi data selalu placeholder dalam kurung siku, misalnya [IP uji], [tanggal, jam], [n], [%].

RASIO
- Diagram arsitektur dan jaringan: 16:10 lanskap. Diagram alir: 4:3. Wireframe: 16:10 lanskap.

Jawab "Siap" jika sudah paham, lalu tunggu gambar pertama.
```

---

## Bagian B — Isi setiap gambar

### Gambar 3.2 — Rancangan jaringan AWS · `rancangan-jaringan-aws.png`

Gambar ini menjawab **"di mana setiap server ditempatkan dan port mana yang dibuka"**.

```
Buat gambar berikut dengan panduan gaya yang sama persis, semirip mungkin dengan gambar referensi. Diagram jaringan, rasio 16:10 lanskap.

SKETSA TATA LETAK (posisi kotak; ikuti susunan ini):

                    +================================== AWS Cloud ==================================+
                    | Region: Asia Pacific (Singapore) · ap-southeast-1                              |
                    | +-------------------- VPC: saladinshop-vpc (172.31.0.0/16) -----------------+ |      +-- Homelab · Tailscale --+
 [ Pelanggan ]      | |                                                                           | |      |  [ n8n ]                |      [ Telegram ]
 (pengguna+browser)(IGW) <- ikon Internet gateway di tepi kiri VPC                                | |      |   Workflow 1 dan 2      |
                    | |  AZ A (ap-southeast-1a)    AZ B (ap-southeast-1b)    AZ C (ap-southeast-1c) | |      +-------------------------+
                    | | +- saladinshop-subnet-1a + +- saladinshop-subnet-1b + +- saladinshop-subnet-1c +|
                    | | |  (172.31.32.0/20)      | |  (172.31.16.0/20)      | |  (172.31.0.0/20)       ||     [ Layanan internet ]
                    | | |  +- rds-sg ---------+  | |  +- wazuh-sg -------+  | |  +- app-sg ---------+  ||       Midtrans, Cloudflare Turnstile,
                    | | |  | Amazon RDS       |  | |  | EC2 Wazuh        |  | |  | EC2 Aplikasi     |  ||       SMTP, repositori Ubuntu
                    | | |  | PostgreSQL       |  | |  | t3.medium        |  | |  | t3.micro         |  ||
                    | | |  | db.t3.micro      |  | |  | 172.31.23.40     |  | |  | 172.31.14.94     |  ||
                    | | |  | tanpa IP publik  |  | |  | Manager, Indexer,|  | |  | Nginx, Next.js,  |  ||
                    | | |  |                  |  | |  | Dashboard        |  | |  | Wazuh Agent      |  ||
                    | | |  +------------------+  | |  +------------------+  | |  +------------------+  ||
                    | | +------------------------+ +------------------------+ +------------------------+|
                    | |                     [ Route table utama ]                                    | |
                    | |                      172.31.0.0/16 -> local                                  | |      +-- Flow legend: ---------+
                    | |                      0.0.0.0/0 -> Internet gateway                           | |      | 1) ... sampai 9)        |
                    | +---------------------------------------------------------------------------+ |      +-------------------------+
                    +================================================================================+
 [ IP administrator /32 ]
 (ikon laptop)

Warna grup: subnet hijau putus-putus dengan gembok, Security Group merah putus-putus, AZ dan Region biru putus-putus, VPC ungu. Route table dihubungkan ke ketiga subnet dengan garis abu-abu tipis tanpa kepala panah.

ALUR PANAH (gambar garisnya persis seperti ini; label ditempel tepat di samping garisnya sendiri):

1) [Pelanggan] ──► (Internet gateway) ──► [EC2 Aplikasi]
   Label "1) HTTPS/HTTP · TCP 443, 80" (hitam).
   Garis dari Pelanggan ke Internet gateway, lalu berjalan mendatar di ATAS ketiga subnet dan turun HANYA ke EC2 Aplikasi.
   Tidak boleh ada cabang ke RDS atau EC2 Wazuh.

2) [EC2 Aplikasi] ──► [Amazon RDS]
   Label "2) TCP 5432" (hitam), diletakkan di tengah lengkungan.
   Garis keluar dari sisi bawah EC2 Aplikasi, melengkung di BAWAH subnet-1b, lalu naik ke sisi bawah RDS.
   Tidak ada garis apa pun antara EC2 Wazuh dan RDS.

3) [EC2 Aplikasi] ──► [EC2 Wazuh]
   Label "3) TCP 1514, 1515 · log dan pendaftaran agent" (ungu), tepat di atas panah.
   Panah mendatar dari sisi kiri EC2 Aplikasi ke sisi kanan EC2 Wazuh.

4) [EC2 Wazuh] ──► [n8n]
   Label "4) Alert · HTTPS via Tailscale" (ungu).
   Garis keluar dari sisi atas EC2 Wazuh, naik ke atas subnet, mendatar ke kanan keluar dari AWS Cloud, masuk ke sisi kiri n8n.

5) [n8n] ──► [Telegram]
   Label "5) Notifikasi · HTTPS" (ungu). Panah mendatar pendek.

6) [n8n] ──► [EC2 Wazuh]
   Label "6) Wazuh API · TCP 55000 via Tailscale" (oranye).
   Garis keluar dari sisi bawah n8n, turun, masuk ke AWS Cloud, berakhir di sisi bawah EC2 Wazuh. Jangan sejajar menempel dengan garis 4.

7) [n8n] ──► [EC2 Aplikasi]
   Label "7) Hasil tindakan dan catatan alert · HTTPS via Tailscale" (hijau), tepat di atas garisnya.
   Garis dari sisi kiri n8n ke sisi kanan EC2 Aplikasi.

8) [EC2 Aplikasi] ──► (Internet gateway) ──► [Layanan internet]
   Label "8) TCP 443, 80, 465, 587 keluar" (hitam).
   Garis keluar dari EC2 Aplikasi menuju Internet gateway, lalu dari Internet gateway ke Layanan internet di kanan.

9) [IP administrator /32] ──► [EC2 Aplikasi] dan ──► [EC2 Wazuh]
   Label "9) SSH · TCP 22" (hitam), satu label di dekat laptop.
   Satu garis bercabang dua di bagian bawah, masing-masing berakhir di sisi bawah EC2 Aplikasi dan EC2 Wazuh.

Flow legend (kanan bawah):
1) Pelanggan -> EC2 Aplikasi (TCP 443, 80)
2) EC2 Aplikasi -> RDS (TCP 5432, hanya dari app-sg)
3) Wazuh Agent -> EC2 Wazuh (TCP 1514, 1515, hanya dari app-sg)
4) EC2 Wazuh -> n8n (alert, Tailscale)
5) n8n -> Telegram (notifikasi)
6) n8n -> Wazuh API (TCP 55000, Tailscale)
7) n8n -> EC2 Aplikasi (hasil tindakan, Tailscale)
8) EC2 Aplikasi -> layanan internet (keluar)
9) Administrator -> kedua EC2 (SSH dari IP /32)
Catatan kecil di bawah legenda: "Ketiga subnet publik; RDS tidak memiliki IP publik dan rds-sg hanya menerima dari app-sg."
```

### Gambar 3.3 — Arsitektur sistem pertahanan · `arsitektur-sistem-bab-3.png`

Gambar ini menjawab **"bagaimana sistem bertahan"**: komponen di dalam setiap server dan urutan deteksi sampai respons.

```
Buat gambar berikut dengan panduan gaya yang sama persis. Diagram arsitektur, rasio 16:10 lanskap.

SKETSA TATA LETAK (posisi kotak; ikuti susunan ini):

                 +============================== AWS Cloud ==============================+
                 | +-------------------------- saladinshop-vpc ------------------------+ |
                 | | +---- EC2 Aplikasi (garis oranye) ----+    [ Amazon RDS          ] | |     +-- Homelab · Tailscale --+
 [ Pelanggan /   | | |                                     |    [ PostgreSQL          ] | |     |                         |
   Penguji ]     | | |  [ Nginx ]                          |    [ Tanpa IP publik     ] | |     |  [ n8n Workflow 1 ]     |     [ Telegram ]
                 | | |   TLS, reverse proxy,               |                              | |     |   Penerima alert        |      Notifikasi
                 | | |   menolak IP terblokir              |                              | |     |                         |      administrator
                 | | |                                     |   +---- EC2 Wazuh --------+  | |     |  [ n8n Workflow 2 ]     |
                 | | |  [ Aplikasi Next.js ]               |   |                       |  | |     |   Kontrol IP manual     |
                 | | |   Validasi, sesi, pembatasan        |   |  [ Wazuh Manager ]    |  | |     +-------------------------+
                 | | |   perangkat dan akun · Dasbor admin |   |   Mencocokkan rule    |  | |
                 | | |                                     |   |   dan memicu respons  |  | |
                 | | |  [ Log pada host ]                  |   |                       |  | |
                 | | |   Log JSON aplikasi, Nginx,         |   |  [ Indexer &          |  | |
                 | | |   dan hasil blokir                  |   |    Dashboard ]        |  | |
                 | | |                                     |   |   Menyimpan dan       |  | |
                 | | |  [ Wazuh Agent ]                    |   |   menampilkan alert   |  | |
                 | | |   Membaca log dan FIM whodata       |   |                       |  | |
                 | | |                                     |   |  [ Wazuh API ]        |  | |     +-- Flow legend: ---------+
                 | | |  [ Skrip Active Response ]          |   |   Menerima perintah   |  | |     | 1) ... sampai 13)       |
                 | | |   Menulis daftar deny dan memuat    |   |   manual              |  | |     +-------------------------+
                 | | |   ulang Nginx                       |   +-----------------------+  | |
                 | | +-------------------------------------+                              | |
                 | +-------------------------------------------------------------------+ |
                 +========================================================================+
 [ Laptop
   administrator ]

ALUR PANAH (gambar garisnya persis seperti ini; label ditempel tepat di samping garisnya sendiri; garis tidak boleh menembus kotak lain):

ALUR DATA DAN DETEKSI
1) [Pelanggan / Penguji] ──► [Nginx]                         "1) HTTPS · TCP 443" (hitam)
2) [Nginx] ──► [Aplikasi Next.js]                            "2) Diteruskan ke aplikasi" (hitam)
   panah pendek ke bawah di DALAM kotak EC2 Aplikasi, label di sampingnya
3) [Aplikasi Next.js] ──► [Amazon RDS]                       "3) TCP 5432" (hitam)
   garis mendatar dari sisi kanan Next.js ke sisi kiri RDS
4) [Nginx] dan [Aplikasi Next.js] ──► [Log pada host]        "4) Kejadian ditulis ke log" (ungu)
   dua garis pendek di sisi kiri dalam kotak EC2 Aplikasi, bertemu di Log pada host
   [Log pada host] ──► [Wazuh Agent]                         panah pendek ke bawah, tanpa label
5) [Wazuh Agent] ──► [Wazuh Manager]                         "5) TCP 1514" (ungu)
   garis keluar dari sisi kanan Wazuh Agent ke sisi kiri Wazuh Manager
6) [Wazuh Manager] ──► [Indexer & Dashboard]                 "6) Simpan alert" (ungu)
   panah pendek ke bawah di dalam kotak EC2 Wazuh

NOTIFIKASI
7) [Wazuh Manager] ──► [n8n Workflow 1]                      "7) Alert JSON · HTTPS via Tailscale" (ungu)
   garis keluar dari sisi kanan Wazuh Manager, mendatar ke kanan di BAWAH kotak RDS (tidak menyentuh RDS),
   keluar dari AWS Cloud, masuk ke sisi kiri n8n Workflow 1
8) [n8n Workflow 1] ──► [Telegram]                           "8) Notifikasi" (ungu)

RESPONS OTOMATIS
9) [Wazuh Manager] ──► [Wazuh Agent] ──► [Skrip Active Response]   "9) Perintah blokir" (oranye)
   garis dari sisi kiri Wazuh Manager ke sisi kanan Wazuh Agent (sejajar di bawah garis 5, beri jarak),
   lalu panah pendek ke bawah dari Wazuh Agent ke Skrip Active Response
10) [Skrip Active Response] ──► [Nginx]                      "10) deny IP" (oranye)
   garis naik di sisi paling kiri dalam kotak EC2 Aplikasi, dari Skrip ke Nginx
11) [n8n Workflow 1] ──► [Aplikasi Next.js]                  "11) Hasil tindakan dan catatan alert" (hijau)
   garis dari sisi atas n8n Workflow 1, naik, mendatar ke kiri di ATAS kotak RDS, turun ke sisi kanan Next.js

KENDALI ADMINISTRATOR
12) [Laptop administrator] ──► [Aplikasi Next.js] ──► [n8n Workflow 2] ──► [Wazuh API]
   "12) Blokir/buka blokir manual · TCP 55000" (oranye)
   garis dari laptop naik ke sisi kiri Next.js; dari Next.js garis ke n8n Workflow 2;
   dari n8n Workflow 2 garis turun dan masuk ke sisi kanan Wazuh API
13) [Laptop administrator] ──► [Indexer & Dashboard]         "13) HTTPS via Tailscale" (hitam)
   garis di bagian paling bawah gambar, masuk ke sisi kanan Indexer & Dashboard

Flow legend (kanan bawah):
1) Pelanggan -> Nginx (HTTPS)
2) Nginx -> Next.js
3) Next.js -> RDS (data toko dan pembatasan)
4) Aplikasi dan Nginx menulis log
5) Agent -> Manager (TCP 1514)
6) Manager -> Indexer (simpan alert)
7) Manager -> n8n Workflow 1 (alert)
8) n8n -> Telegram (notifikasi)
9) Manager -> Agent -> skrip (perintah blokir)
10) Skrip -> Nginx (deny IP)
11) n8n -> dasbor (hasil tindakan, catatan alert)
12) Admin -> dasbor -> n8n Workflow 2 -> Wazuh API
13) Admin -> Wazuh Dashboard (Tailscale)
```

### Gambar 3.4 — Alur kerja penerima alert · `workflow-1-alert-dan-hasil.png`

```
Buat gambar berikut dengan panduan gaya yang sama persis. Diagram alir vertikal, rasio 4:3. Setiap langkah berupa kotak putih bergaris abu-abu tipis dengan ikon garis kecil di kiri, nama tebal, dan keterangan kecil.

              [ EC2 Wazuh · Manager ] (ikon EC2 oranye)
               Integrasi custom-n8n mengirim alert terpilih
                          |  1) Alert JSON (label ungu)
              [ Webhook · POST ]
               Memeriksa header X-Wazuh-Token
                          |
              [ Edit Fields ]
               Menyiapkan rule_id, waktu, IP, dan data kejadian
                          |
                    < Switch >  (belah ketupat putih bergaris abu-abu)
                  rule_id = 120000?
                 /                 \
  "2) Fallback · alert skenario"    "3) Hasil Tindakan · rule 120000"
     (label ungu)                       (label hijau)
            |                                  |
  [ Send a text message ]          [ Sync IP Response to Dashboard ]
   Mengirim pesan ke Telegram       POST hasil blokir/buka blokir
   administrator                    ke API aplikasi
            |                                  |
  [ Record Alert to Dashboard ]                |
   POST waktu alert dan status                 |
   Telegram ke API aplikasi                    |
            |                                  |
  [ Telegram dan Laporan Efektivitas ]   [ Riwayat di IP Response ]
   (dua kotak akhir bergaris hijau #248814 tebal)

Flow legend kecil (kanan bawah):
1) Wazuh Manager -> Webhook
2) Alert skenario -> Telegram, lalu dicatat ke dasbor
3) Rule 120000 -> sinkron hasil tindakan ke dasbor
```

### Gambar 3.5 — Alur kerja pengendalian IP manual · `workflow-2-kontrol-manual.png` (opsional, supaya temanya seragam)

```
Buat gambar berikut dengan panduan gaya yang sama persis. Diagram alir vertikal, rasio 4:3. Kotak putih bergaris abu-abu tipis dengan ikon garis kecil.

              [ Dasbor admin · IP Response ]
               Administrator menekan Blokir atau Unblock
                          |  1) Perintah (label oranye)
              [ Webhook · POST ]
               Memeriksa header X-Admin-Control-Token
                          |
              [ Edit Fields ]
               Menyiapkan aksi, IP, aktor, dan alert_id
                          |  2) Minta token (label oranye)
              [ HTTP Request · POST ]
               /security/user/authenticate · Basic Auth -> token JWT
                          |  3) Kirim perintah (label oranye)
              [ HTTP Request1 · PUT ]
               /active-response · !saladinshop-ip-control.py
                          |
              [ Wazuh Agent di EC2 Aplikasi ] (ikon EC2 oranye)
               Menjalankan skrip blokir/buka blokir
                          |  4) Hasil (label hijau, garis putus-putus)
              [ Dasbor menerima hasil melalui rule 120000 ]
               (kotak akhir bergaris hijau #248814 tebal)

Flow legend kecil (kanan bawah):
1) Dasbor -> Webhook n8n
2) n8n -> Wazuh API (token)
3) n8n -> Wazuh API (perintah Active Response)
4) Agent -> rule 120000 -> dasbor
```

### Gambar 3.6 — Wireframe Security Events · `wireframe-security-events.png`

```
Buat gambar berikut dengan panduan gaya yang sama persis (bagian WIREFRAME). Rasio 16:10.

Teks kecil di atas: "Rancangan halaman, bukan tangkapan layar sistem"
Sidebar standar, menu "Security Events (Wazuh)" disorot.

AREA KANAN (atas ke bawah):

[Judul] Security Events (Wazuh)                              [ Export JSONL ]  [ Refresh ] (oranye)
Kejadian keamanan dari aplikasi beserta nomor rule Wazuh yang dipetakan

[ Cari IP, endpoint, atau payload...            ]   [ Semua Severity  v ]

Panel "Daftar Kejadian":
| Severity | Event Type              | Rule Wazuh | Attacker IP | Endpoint / Method      | Payload Snippet   | HTTP | Timestamp      |
| [HIGH]   | [sql_injection_attempt] | [110100]   | [IP uji]    | [GET /api/products]    | [potongan input]  | [400]| [tanggal, jam] |
| [HIGH]   | [device_banned]         | [111100]   | [IP uji]    | [SYSTEM device-ban]    | [kind=device ...] | [403]| [tanggal, jam] |
| [MEDIUM] | [user_login_failed]     | [110300]   | [IP uji]    | [POST /api/...]        | [-]               | [401]| [tanggal, jam] |

Lencana Severity: HIGH merah, MEDIUM oranye, LOW abu-abu.
Catatan kecil di bawah: "Nomor rule adalah pemetaan konfigurasi; alert asli tetap tersimpan di Wazuh."
```

### Gambar 3.7 — Wireframe IP Response · `wireframe-ip-response.png`

```
Buat gambar berikut dengan panduan gaya yang sama persis (bagian WIREFRAME). Rasio 16:10.

Teks kecil di atas: "Rancangan halaman, bukan tangkapan layar sistem"
Sidebar standar, menu "IP Response" disorot.

AREA KANAN:

[Judul] IP Containment & Response                                        [ Refresh ]
Kontrol blokir dan buka blokir melalui n8n dan Wazuh Active Response

Tiga kartu sejajar: "IP Terblokir [n]" · "Menunggu Konfirmasi [n]" · "Kegagalan Terbaru [n]"

Panel "Blokir IP Manual":
(i) Hanya IPv4 publik; IP privat dan Tailscale ditolak
[ IP publik perangkat uji ]   [ Alasan tindakan                          ]   [ Blokir ] (oranye)

Panel "IP Sedang Terblokir", teks kanan kecil "Sumber status: riwayat respons di RDS":
| IP Address | Mode      | Masa Berlaku              | Alasan            | Sumber/Aktor | Waktu          | Aksi        |
| [IP uji]   | Sementara | [mm:ss] · Hingga [hh.mm]  | [alasan dari rule]| wazuh:auto   | [tanggal, jam] | [ Unblock ] |

Panel "Riwayat Respons":
| Status               | IP       | Mode      | Masa Berlaku     | Aktor      | Alasan   | Waktu          |
| BLOCK · BLOCKED      | [IP uji] | Sementara | Dibuka [waktu]   | wazuh:auto | [alasan] | [tanggal, jam] |
| UNBLOCK · UNBLOCKED  | [IP uji] | —         | Sudah dibuka     | admin      | [alasan] | [tanggal, jam] |

Lencana: BLOCK · BLOCKED merah, UNBLOCK · UNBLOCKED hijau.
Catatan kecil di bawah: "Angka dan baris adalah placeholder rancangan."
```

### Gambar 3.8 — Wireframe Device & Akun Ban · `wireframe-device-ban.png`

```
Buat gambar berikut dengan panduan gaya yang sama persis (bagian WIREFRAME). Rasio 16:10.

Teks kecil di atas: "Rancangan halaman, bukan tangkapan layar sistem"
Sidebar standar, menu "Device & Akun Ban" disorot.

AREA KANAN:

[Judul] Device & Account Ban                                             [ Refresh ]
Pembatasan sementara 30–60 menit berdasarkan cookie perangkat dan akun, sehingga berganti IP/VPN tidak membuka blokir

Tiga kartu sejajar: "Pembatasan Aktif [n]" · "Request Ditolak (24j) [n]" · "Pelanggar Berulang [n]"

Panel "Sedang Dibatasi":
| Jenis     | Referensi       | Pemicu                  | IP Awal  | IP Terakhir Ditolak          | Ditolak | Sisa    | Aksi     |
| PERANGKAT | [ref perangkat] | [sql_injection_attempt] | [IP uji] | [IP lain]                    | [n]     | [mm:ss] | [ Buka ] |
|           |                 |                         |          | IP berubah — kemungkinan VPN |         |         |          |
| AKUN      | [ref akun]      | [account_takeover]      | [IP uji] | —                            | [n]     | [mm:ss] | [ Buka ] |
|           | [email akun]    |                         |          |                              |         |         |          |

Panel "Riwayat":
| Status   | Jenis     | Referensi       | Pemicu                  | IP       | Ditolak | Dibuat         | Berakhir       |
| AKTIF    | Perangkat | [ref perangkat] | [sql_injection_attempt] | [IP uji] | [n]     | [tanggal, jam] | [tanggal, jam] |
| BERAKHIR | Perangkat | [ref perangkat] | [xss_attempt]           | [IP uji] | [n]     | [tanggal, jam] | [tanggal, jam] |

"PERANGKAT" dan "AKUN" oranye tebal. Teks kecil "IP berubah — kemungkinan VPN" merah. Status AKTIF merah, BERAKHIR abu-abu.
Catatan kecil di bawah: "Referensi perangkat adalah potongan hash cookie, bukan isi cookie."
```

### Gambar 3.9 — Wireframe Laporan Efektivitas · `wireframe-laporan-efektivitas.png`

```
Buat gambar berikut dengan panduan gaya yang sama persis (bagian WIREFRAME). Rasio 16:10.

Teks kecil di atas: "Rancangan halaman, bukan tangkapan layar sistem"
Sidebar standar, menu "Laporan Efektivitas" disorot.

AREA KANAN:

[Judul] Laporan Efektivitas                    [ Versi [pilih] v ]  [ Export CSV ]  [ Refresh ]
Percobaan dicocokkan otomatis dengan alert Wazuh, hasil Telegram, dan blokir IP

Delapan kartu, dua baris x empat kolom. Setiap kartu: judul kecil, nilai besar, teks kecil di bawah:
Baris 1: "Detection rate [%] [n/n]" · "Precision [%] [n/n]" · "False positive rate [%] [n/n]" · "Notification success [%] [n/n]"
Baris 2: "Blocking success [%] [n/n]" · "Kesesuaian dasbor [%] [n/n]" · "MTTD [dtk] n=[n], median [dtk]" · "MTTR [dtk] n=[n], median [dtk]"

Panel "Percobaan Baru":
[ Skenario S01–S10 v ] [ Serangan / Kontrol normal v ] [ IP publik penguji ] [ Varian / ulangan ke- ] [ V1 ] [ Mulai ] (oranye)
Baris kuning muda di bawahnya: "S01 · serangan · [IP uji] · mulai [jam]"  [ Selesai ]

Panel "Rekap per Skenario":
| Skenario | TP  | FN  | FP  | TN  | Detection rate | Precision | FPR | Telegram | Blokir | Dasbor | MTTD  | MTTR  |
Baris S01, S02, S03, S04, S05, S06, S07, S08, S09, S10 (sepuluh baris lengkap) dengan isi [n], [%], [n/n], [dtk], lalu baris tebal TOTAL.

Panel "Riwayat Percobaan":
| Mulai          | Skenario | Jenis    | IP Penguji | Alert    | Hasil | Deteksi | Respons | Telegram | Blokir  | Dasbor sesuai | Aksi               |
| [tanggal, jam] | S01      | Serangan | [IP uji]   | [110100] | (TP)  | [dtk]   | [dtk]   | centang  | centang | [Ya] [Tidak]  | ikon tempat sampah |
| [tanggal, jam] | S02      | Normal   | —          | —        | (TN)  | —       | —       | —        | —       | [Ya] [Tidak]  | ikon tempat sampah |

Lencana (TP) hijau, (TN) biru, (FN) merah, (FP) oranye. Centang hijau.
Catatan kecil di bawah: "Persentase selalu ditampilkan bersama pembilang dan penyebutnya."
```
