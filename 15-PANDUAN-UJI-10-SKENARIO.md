# Panduan Uji 10 Skenario (satu file)

Semua panduan skenario dan konfigurasinya digabung di sini. File lama dipindahkan ke folder `arsip-panduan-uji/` (isinya tidak dihapus).

Tiap skenario ditulis dengan urutan yang sama, supaya Anda bisa **menjelaskan, bukan hanya menjalankan**:

1. **Apa serangannya dan kenapa bisa terjadi**: akar masalahnya.
2. **Apa yang menutup akar masalah itu**: tools dan parameter.
3. **Deteksi dan respons**: event, rule Wazuh, dan siapa yang bertindak.
4. **Langkah uji**: perintah dan hasil yang diharapkan.
5. **Penjelasan singkat untuk dosen.**

Konsep besar yang dipakai semua skenario (siapa yang memblokir, identitas penyerang dan VPN, alasan 30 menit, 7 lapisan OSI, alasan memilih teknologi) ada di `22-BAHAN-BAB-3-KONSEP-SISTEM.md`. Versi lisannya ada di `23-LATIHAN-TANYA-JAWAB-BIMBINGAN-BAB-3.md`.

Jika baru pertama kali membuka DevTools, mulai dari [Lampiran C](#lampiran-c--memeriksa-cookie-di-browser-untuk-demo-dan-penjelasan). Untuk menghubungkan bukti browser ke log EC2 dan dashboard, lanjut ke [Lampiran D](#lampiran-d--prosedur-bukti-identitas-ip-cookie-dan-log-server). Cara menjelaskan tabel OSI ada di [awal Bagian 4](#peta-7-lapisan-untuk-10-skenario).

> **Catatan S02:** S02 adalah **web defacement oleh orang dalam** sesuai proposal. Pelakunya pengelola lain yang punya akses SSH sah ke EC2 App, dengan dua varian: tampilan toko diganti halaman judi online (V1) dan kunci Midtrans di `.env` diganti milik pelaku (V2). Skenario pemindaian jalur sensitif sudah **dihapus**.

---

## Bagian 1 — Konsep inti dalam satu halaman

### Tiga lapis pemblokiran

| Lapis | Yang dikenali | Yang menolak | Durasi |
|---|---|---|---|
| **IP** | Alamat IP penyerang | **Nginx** (`deny <IP>`), ditulis oleh script Active Response atas perintah Wazuh | 30 menit |
| **Perangkat** | Cookie `sv_did` (UUID + tanda tangan HMAC) di browser | **Middleware aplikasi** (cek ke database RDS) | 30 menit, 60 menit jika mengulang dalam 24 jam |
| **Akun** | Akun yang sedang login | **Aplikasi** (sesi dicabut, login ditolak) | 30 menit, 60 menit jika mengulang |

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

5. **n8n (supaya Telegram menyebut pelaku).** Di workflow 1, node **Edit Fields**, tambahkan tiga kolom lalu masukkan ke teks pesan Telegram:
   - `fim_path` = `{{ $json.body.syscheck?.path }}`
   - `fim_user` = `{{ $json.body.syscheck?.audit?.login_user?.name }}`
   - `fim_process` = `{{ $json.body.syscheck?.audit?.process?.name }}`

   Sesuaikan awalan `$json.body...` dengan pemetaan kolom lain yang sudah ada di Edit Fields. Nama kolom whodata bisa dicek dari alert asli: `sudo grep -F '"syscheck"' /var/ossec/logs/alerts/alerts.json | tail -n 1 | python3 -m json.tool | grep -A 20 '"audit"'`.

### 2.3 EC2 Wazuh: semua rule baru dalam satu blok

Rule untuk SQLi (110100), auth (110401, 110411, 110420, 110421), BOLA (110500, 110501), dan FIM (110200, 110201, 110202) sudah ada dari minggu-minggu sebelumnya. **Rule FIM perlu diubah** (lihat "Ubah rule FIM" di bawah). Yang baru ditambahkan:

```bash
sudo grep -R -n -E 'id="(110510|110511|110512|110513|110520|110521|110524|110110|110530|110531|110540|110541|110542|110543|110601|110602|110603|110604)"' /var/ossec/etc/rules
sudo cp /var/ossec/etc/rules/saladinshop_rules.xml /var/ossec/etc/rules/saladinshop_rules.xml.backup-skenario
sudo nano /var/ossec/etc/rules/saladinshop_rules.xml
```

**Ubah rule FIM (110200, 110201, 110202).** Ketiga rule ini sudah ada, tetapi daftar path-nya masih yang lama: memuat `src`, `public`, dan `fim-test`, dan **belum memuat `.env`**. Akibatnya varian V2 S02 (kunci Midtrans) hanya menghasilkan alert bawaan level 7 tanpa Telegram. Di **ketiga rule**, ganti isi baris `<field name="file" type="pcre2">...` yang pertama menjadi:

```xml
<field name="file" type="pcre2">^(/home/ubuntu/ecommerce-security/(\.env|Dockerfile|docker-compose\.aws\.yml)|/etc/nginx(/.*)?)$</field>
```

Baris `negate="yes"` untuk `90-saladinshop-blocklist.conf` **jangan dihapus**. File itu ditulis Active Response setiap kali memblokir IP, jadi tanpa pengecualian ini setiap blokir ikut memicu alert defacement. Sekalian hapus rule lama **110522** dan **110523** (voucher race/guess) yang tidak dipakai lagi.

Jika perintah `grep` menampilkan ID yang sudah ada, jangan menimpa: sesuaikan nomornya. Tambahkan setelah grup terakhir yang sudah ditutup:

```xml
<group name="saladinshop,web_security,">

  <!-- S08 XSS -->
  <rule id="110110" level="10">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^xss_attempt$</field>
    <description>SALADINSHOP: XSS attempt blocked from $(ip_address)</description>
    <mitre><id>T1059.007</id></mitre>
    <group>attack,xss,</group>
  </rule>

  <!-- S06 checkout -->
  <rule id="110510" level="6">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^checkout_abuse$</field>
    <description>SALADINSHOP: Checkout limited (pending limit) from $(ip_address)</description>
    <group>business_logic,checkout_abuse,</group>
  </rule>
  <rule id="110512" level="6">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^bot_order_attempt$</field>
    <description>SALADINSHOP: Checkout without valid anti-bot verification from $(ip_address)</description>
    <group>bot,fake_order,</group>
  </rule>
  <rule id="110511" level="10" frequency="3" timeframe="600">
    <if_matched_sid>110510</if_matched_sid>
    <same_field>ip_address</same_field>
    <description>SALADINSHOP: Repeated checkout limiting from $(ip_address)</description>
    <group>business_logic,checkout_abuse,repeated_abuse,</group>
  </rule>
  <rule id="110513" level="10" frequency="3" timeframe="300">
    <if_matched_sid>110512</if_matched_sid>
    <same_field>ip_address</same_field>
    <description>SALADINSHOP: Repeated bot order attempts from $(ip_address)</description>
    <group>bot,fake_order,repeated_abuse,</group>
  </rule>

  <!-- S07 voucher -->
  <rule id="110520" level="5">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^voucher_abuse_attempt$</field>
    <description>SALADINSHOP: Voucher rejected from $(ip_address)</description>
    <group>business_logic,voucher_abuse,</group>
  </rule>
  <rule id="110521" level="8">
    <if_sid>110520</if_sid>
    <field name="payload_snippet" type="pcre2">reason=reuse</field>
    <description>SALADINSHOP: Single-use voucher reuse attempt from $(ip_address)</description>
    <group>business_logic,voucher_abuse,voucher_reuse,</group>
  </rule>
  <rule id="110524" level="10">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^checkout_tampering_attempt$</field>
    <description>SALADINSHOP: Checkout price/discount tampering rejected from $(ip_address)</description>
    <group>business_logic,price_tampering,</group>
  </rule>

  <!-- S09 webhook pembayaran -->
  <rule id="110530" level="12">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^invalid_payment_callback$</field>
    <description>SALADINSHOP: Rejected payment webhook (invalid signature) from $(ip_address)</description>
    <mitre><id>T1565.002</id></mitre>
    <group>payment_fraud,webhook,</group>
  </rule>
  <rule id="110531" level="13">
    <if_sid>110530</if_sid>
    <field name="payload_snippet" type="pcre2">gross_amount=</field>
    <description>SALADINSHOP: Payment webhook amount mismatch from $(ip_address)</description>
    <group>payment_fraud,webhook,amount_mismatch,</group>
  </rule>

  <!-- S10 lupa password -->
  <rule id="110540" level="5">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^user_password_reset_abuse$</field>
    <description>SALADINSHOP: Password reset rejected from $(ip_address)</description>
    <group>authentication,password_reset,</group>
  </rule>
  <rule id="110541" level="8">
    <if_sid>110540</if_sid>
    <field name="payload_snippet" type="pcre2">Exceeded rate limit for forgot_password</field>
    <description>SALADINSHOP: Password reset flooding from $(ip_address)</description>
    <group>authentication,password_reset,reset_flood,</group>
  </rule>
  <rule id="110542" level="3">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^registration_existing_email$</field>
    <description>SALADINSHOP: Registration attempted with an existing email from $(ip_address)</description>
    <group>authentication,account_enumeration,</group>
  </rule>
  <rule id="110543" level="8" frequency="3" timeframe="900">
    <if_matched_sid>110542</if_matched_sid>
    <same_field>ip_address</same_field>
    <description>SALADINSHOP: Repeated registrations with existing emails from $(ip_address)</description>
    <group>authentication,account_enumeration,repeated_abuse,</group>
  </rule>

  <!-- Blokir perangkat/akun oleh aplikasi (pemantauan) -->
  <rule id="110601" level="10">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^device_banned$</field>
    <description>SALADINSHOP: Device temporarily banned after attack from $(ip_address)</description>
    <group>device_ban,</group>
  </rule>
  <rule id="110602" level="10">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^account_banned$</field>
    <description>SALADINSHOP: Customer account temporarily banned from $(ip_address)</description>
    <group>account_ban,</group>
  </rule>
  <rule id="110603" level="12">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^banned_device_request$</field>
    <description>SALADINSHOP: Banned device returned from new IP $(ip_address) (possible VPN/IP change)</description>
    <group>ip_evasion,possible_vpn,</group>
  </rule>
  <rule id="110604" level="8">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^banned_account_request$</field>
    <description>SALADINSHOP: Login attempt on temporarily banned account from $(ip_address)</description>
    <group>ip_evasion,</group>
  </rule>

</group>
```

### 2.4 EC2 Wazuh: Active Response dan notifikasi

Di `/var/ossec/etc/ossec.conf`:

1. **Active Response (blokir IP 30 menit).** Satukan semua rule yang memblokir dalam **satu blok** `<timeout>1800</timeout>`:

   ```xml
   <rules_id>110100,110110,110401,110411,110420,110421,110501,110524,110603</rules_id>
   <timeout>1800</timeout>
   ```

   Ini sekaligus menaikkan timeout SQLi (110100) dari 600 ke 1800 detik, sesuai keputusan di dokumen 22. Pastikan blok lama ber-timeout 600 dihapus atau tidak lagi memuat 110100. **Jangan** memasukkan rule S06, S09, S10, dan rule voucher 110520/110521 ke Active Response. Pengecualiannya **110524** (manipulasi harga S07): tampilan toko tidak pernah mengirim kolom harga, jadi kejadian ini pasti disengaja dan layak diblokir.

2. **Integrasi n8n.** Tambahkan semua rule baru ke `<rule_id>` blok `<integration>` custom-n8n:
   `110110,110511,110513,110521,110524,110530,110531,110541,110543,110601,110602,110603,110604`. Pastikan **110200**, **110201**, dan **110202** (FIM, S02) juga sudah ada di daftar.

   **Mengapa tidak semua rule dikirim ke Telegram:** rule kejadian tunggal **110510** (satu penolakan checkout), **110512** (satu checkout tanpa CAPTCHA), **110520** (satu voucher ditolak), **110540** (satu reset ditolak), dan **110542** (satu pendaftaran dengan email yang sudah ada) sengaja **tidak** dimasukkan ke integrasi. Kejadiannya tetap tercatat dan terlihat di dashboard Wazuh, tetapi tidak mengirim pesan. Telegram hanya untuk **pola berulang** (110511, 110513, 110543) dan **kejadian yang jelas mencurigakan** (110521 pakai ulang voucher, 110541 banjir reset, serangan yang memblokir). Tujuannya supaya admin tidak kebanjiran notifikasi dan tidak terbiasa mengabaikannya (*alert fatigue*).

```bash
sudo cp /var/ossec/etc/ossec.conf /var/ossec/etc/ossec.conf.backup-skenario
sudo nano /var/ossec/etc/ossec.conf
sudo /var/ossec/bin/wazuh-analysisd -t && sudo systemctl restart wazuh-manager
sudo systemctl is-active wazuh-manager
sudo grep -F 'saladinshop-ip-control' /var/ossec/etc/shared/ar.conf
```

### 2.5 n8n (homelab)

- **Workflow pertama** (Webhook → Edit Fields → Switch → Telegram/Sync). **Cara yang disarankan: Switch cukup 1 rule + fallback**, karena pemilihan rule mana yang dikirim sudah dilakukan Wazuh di blok `<integration>` (langkah 2 di atas). Dengan begitu daftar rule tidak perlu dirawat di dua tempat.
  1. Buka node **Switch** → mode **Rules**. Hapus semua rule lama, sisakan **satu rule**: `{{ $json.rule_id }}` **is equal to** `120000`, beri nama output `Hasil tindakan`. Sambungkan ke **Sync IP Response to Dashboard**.
  2. Di **Options** → **Fallback Output** → pilih **Extra Output**, beri nama `Alert`. Sambungkan ke **Send a text message**.
  3. **Publish** ulang workflow.
  4. Pastikan `<rule_id>` di blok integrasi custom-n8n pada EC2 Wazuh berisi **semua** rule yang boleh mengirim Telegram, ditambah 120000:
     `110100,110110,110200,110201,110202,110401,110411,110420,110421,110501,110511,110513,110521,110524,110530,110531,110541,110543,110601,110602,110603,110604,120000`.
     Rule kejadian tunggal (110500, 110510, 110512, 110520, 110540, 110542) sengaja **tidak** dimasukkan.
  5. Uji: kirim satu SQLi → harus masuk Telegram; lakukan satu unblock dari dashboard → eksekusi harus lewat output `Hasil tindakan`.

  Kalau tetap ingin satu output per rule, nama output yang disarankan: `110110 — XSS Attempt`, `110511 — Repeated Checkout Limit`, `110513 — Repeated Bot Orders`, `110521 — Voucher Reuse`, `110524 — Price Tampering`, `110530 — Fake Payment Webhook`, `110531 — Payment Amount Mismatch`, `110541 — Reset Flood`, `110543 — Repeated Existing-Email Registration`, `110603 — Banned Device Returned`. Output lama yang tidak lagi punya rule (misalnya *Voucher Race* dan *Voucher Guess*) dihapus.
- **Workflow kedua** (kontrol IP dari dashboard): node `HTTP Request1` memakai `"command": "!saladinshop-ip-control.py"`.

---

## Bagian 3 — Aturan uji yang berlaku untuk semua skenario

| Hal | Aturan |
|---|---|
| **Peran** | **PENGUJI**: Kali atau perangkat lain dengan IP publik. **ADMIN**: Anda, dengan dashboard dan SSH ke EC2 App dan EC2 Wazuh |
| **Jam** | Sinkronkan jam laptop. Selisih jam membuat waktu di lembar uji tidak cocok dengan log server |
| **Pengulangan** | Varian inti diulang **10 kali**, ditambah **traffic normal** di endpoint yang sama untuk menghitung false positive |
| **Skenario yang memblokir** (S01, S03, S04, S05, S07 manipulasi harga, S08) | **Jangan membuka blokir manual** di antara percobaan. Script respons mengabaikan blokir baru (`duplicate_ignored`) bila timer lama masih berjalan. Tunggu `unblocked` oleh `wazuh:auto-expire` (30 menit) atau pakai IP lain. Lalu buka ban perangkat di dashboard (**Device & Akun Ban**) |
| **Lembar uji** | Test ID, versi konfigurasi, waktu serangan, HTTP, event aplikasi, waktu alert Wazuh, waktu Telegram, waktu blokir, akses setelahnya. Contoh ID: `S08-V2-03` |
| **Kode pesanan** | Tulis **tanpa tanda `#`**, misalnya `ORD-G4MHN2Z5` |

Metrik yang dihitung: detection rate, false positive, waktu deteksi (serangan → alert), waktu notifikasi (alert → Telegram), waktu respons (alert → blokir).

---

## Bagian 4 — Skenario

### Peta 7 lapisan untuk 10 skenario

**OSI adalah peta untuk menjelaskan bagian komunikasi yang sedang kita periksa.** Satu permintaan web dapat melibatkan beberapa bagian sekaligus. Misalnya, IP menjelaskan asal dan tujuan jaringan, TCP 443 menunjukkan jalur ke layanan HTTPS, dan respons 404 pada detail pesanan menunjukkan keputusan aplikasi soal hak akses. Ketiganya menjawab pertanyaan berbeda. Acuan nama lapisan: [ITU-T X.200](https://www.itu.int/rec/t-rec-x.200-199407-i).

| Layer | Cara mengingat | Di sistem kita diperiksa dengan apa? | Parameter dan bukti yang ditunjukkan |
|---|---|---|---|
| **1 · Physical (Fisik)** | Bagaimana sinyal dikirim secara fisik? | Kabel, perangkat fisik, dan radio berada di bawah lingkungan penyedia infrastruktur atau jaringan penguji. Di luar cakupan eksperimen ini. | Tulis “di luar cakupan”. |
| **2 · Data Link** | Bagaimana data berpindah dalam satu jaringan lokal? | Contohnya pengiriman frame Ethernet dan alamat MAC pada jaringan lokal. Pengujian SALADINSHOP berfokus pada aplikasi dan layanan AWS. | Tulis “di luar cakupan”. Aplikasi tidak memakai MAC pengunjung sebagai identitas. |
| **3 · Network (Jaringan)** | Dari IP mana dan menuju IP mana? | Diagram VPC/Tailscale, IP yang terlihat server, log Active Response, dan riwayat IP Response. | Sumber/tujuan, IP awal dan IP yang tercatat kemudian, status deny, waktu mulai dan selesai. Nginx adalah reverse proxy yang memakai **alamat IP** sebagai dasar penolakan HTTP. |
| **4 · Transport** | Layanan mana yang dituju dan lewat port berapa? | Tab inbound/outbound Security Group dan status koneksi layanan yang diizinkan. | TCP **443** untuk HTTPS, **5432** untuk RDS, **1514** untuk komunikasi agent Wazuh, dan **1515** untuk pendaftaran agent melalui Manager. Catat sumber, tujuan, serta apakah koneksi yang diperlukan berhasil. Ini pemeriksaan konfigurasi lintas skenario. |
| **5 · Session (Sesi)** | Bagaimana aplikasi mengaitkan kunjungan atau request berikutnya dengan profil dan akun? | DevTools → Application, middleware, pemeriksaan sesi, dan **Device & Akun Ban**. | Keberadaan cookie `sv_did`, `device_ref`, sesi sah, ID akun uji, dan masa berlaku penalti. Cookie dan sesi login merupakan mekanisme aplikasi yang dipetakan secara konseptual ke fungsi sesi OSI. |
| **6 · Presentation (Presentasi)** | Bagaimana data dibaca dan direpresentasikan? | Pemeriksa format atau encoding di Next.js dan validasi data webhook pembayaran. | Contohnya bentuk data yang diterima dan hasil validasi, seperti URL terenkode (S08) atau data webhook dan hasil pemeriksaan tanda tangan (S09). Pemeriksaan tersebut berjalan pada aplikasi dan dipetakan secara konseptual di sini. |
| **7 · Application (Aplikasi)** | Tindakan apa yang diminta dan apakah aturan bisnis mengizinkannya? | Chrome → Network, aturan Next.js/Prisma, event aplikasi, Wazuh, dan notifikasi yang relevan. | Endpoint, status HTTP, data yang boleh tampil, `request_id`, `rule.id`, dan keputusan sesuai skenario. FIM untuk perubahan file adalah kontrol host pendukung jika S02 memakai varian FIM. |

**Cara membaca matriks di bawah:** ● = bagian utama yang diperiksa, ○ = bagian pendukung, — = tidak dinilai pada skenario tersebut. Kolom dapat berisi beberapa tanda dalam satu baris karena skenario bisa punya pencegahan di aplikasi dan respons berdasarkan IP. Tanda — pada layer 4 berarti port diperiksa terpisah sebagai prasyarat lingkungan.

| Skenario | 7 App | 6 Pres | 5 Sess | 4 Trans | 3 Net | 2–1 |
|---|---|---|---|---|---|---|
| S01 SQL injection | ● | ○ | ○ | — | ● | — |
| S02 Web defacement (orang dalam) | ● | — | ○ | — | — | — |
| S03 Brute force | ● | ○ | ○ | — | ● | — |
| S04 Credential stuffing | ● | — | ○ | — | ● | — |
| S05 BOLA | ● | — | ● | — | ● | — |
| S06 Fake order | ● | — | ○ | — | ○ | — |
| S07 Voucher | ● | — | ○ | — | ● (manipulasi harga) | — |
| S08 XSS | ● | ● | ○ | — | ● | — |
| S09 Webhook | ● | ● | — | — | — | — |
| S10 Enumeration | ● | ○ | ○ | — | ○ | — |

**Contoh jawaban untuk dosen (S05 BOLA).** “Layer 4 membuka koneksi HTTPS agar browser bisa sampai ke layanan. Pada fungsi sesi (layer 5), aplikasi tahu akun mana yang sedang login. Pada layer 7, aplikasi mencocokkan ID akun itu dengan pemilik pesanan dan menolak jika tidak cocok. Saya memeriksa status 404, bahwa data pesanan tidak muncul, serta event akses ditolak. Jika kemudian ada tindakan blokir, saya periksa IP dan waktu berlakunya pada bagian jaringan. Nginx yang menegakkan penolakan HTTP berdasarkan IP.”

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

**Pemetaan 7 lapisan, tools, dan parameter.**

| Lapisan | Peran di skenario ini | Tools yang terlibat | Parameter |
|---|---|---|---|
| 7 Application | Menolak input berpola SQL dan mencegah input mengubah query | Middleware Next.js, API (`detectSQLi`), Prisma ORM | Pola `UNION…SELECT`, `OR 1=1`, `--`, `SLEEP()`; respons 400 |
| 6 Presentation | Mengurai input yang di-encode browser sebelum dicek | `query-inspection` (decode URL) | Decode hingga 3 putaran (`%27` menjadi `'`) |
| 5 Session | Mengenali perangkat penyerang walau IP berubah | Cookie `sv_did`, tabel `security_penalties` (RDS) | Ban 30 menit, 60 menit jika mengulang < 24 jam |
| 3 Network | Memblokir IP penyerang | Wazuh Active Response + script, Nginx `deny` | Rule 110100; timeout 1800 detik; hanya IPv4 publik |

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
6. Kontrol normal: `/api/products?search=diamond` → 200, tanpa event.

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

### S02 — Web Defacement oleh Orang Dalam

**Apa dan kenapa bisa terjadi.** Defacement yang sebenarnya mengubah halaman yang **dikirim server ke semua pengunjung**, bukan tampilan di browser sendiri. *Inspect element* hanya mengubah salinan di browser pelakunya dan hilang saat di-refresh, jadi itu bukan defacement. Untuk mengubah yang dikirim server, pelaku harus bisa menulis ke server. Di skenario ini pelakunya **orang dalam**: pengelola lain (rekan atau developer lepas) yang diberi akses SSH dan `sudo`, lalu menyalahgunakannya.

**Rantai sebab-akibat.**

| Tahap | Penjelasan |
|---|---|
| **Sebab** | Akses server dibagi ke lebih dari satu orang. Orang yang punya `sudo` bisa mengubah file apa pun |
| **Yang dilakukan pelaku** | **V1:** mengubah konfigurasi Nginx supaya halaman utama menampilkan promosi judi online. **V2:** mengganti kunci Midtrans di `.env` dengan kunci miliknya |
| **Akibat bila tidak dijaga** | V1: kepercayaan pelanggan hilang dan nama toko dipakai untuk promosi judi. V2: pelanggan tetap belanja seperti biasa, tetapi uangnya masuk ke akun Midtrans pelaku. V2 tidak terlihat dari tampilan, jadi bisa berlangsung lama |
| **Titik pemutus di sistem ini** | FIM dengan **whodata** pada file yang berdampak langsung, alert ke server Wazuh terpisah, Telegram yang menyebut file, user, dan program, lalu admin memulihkan file dan mencabut akses pelaku |

**Kenapa tidak diblokir IP.** Pelaku masuk dengan kunci SSH yang sah, biasanya lewat Tailscale atau IP admin. Blokir IP tidak menghentikannya dan bisa mengunci admin sendiri. Respons yang tepat adalah **mencabut akses akunnya**.

**Pemetaan 7 lapisan, tools, dan parameter.**

| Lapisan | Peran di skenario ini | Tools yang terlibat | Parameter |
|---|---|---|---|
| 7 Application | Mendeteksi perubahan file penting dan menyebut pelakunya | Wazuh FIM (syscheck) mode whodata, auditd, rule 110200/110201/110202, n8n, Telegram | `/etc/nginx`, `.env`, `docker-compose.aws.yml`, `Dockerfile`; `report_changes` hanya untuk Nginx dan compose |
| 5 Session | Mengaitkan perubahan dengan sesi login pelaku | Login SSH per akun, audit login UID | Akun `pengelola2` dengan kunci SSH sendiri |

**Langkah uji.** Siapkan bagian 2.2 lebih dulu (whodata aktif, akun `pengelola2` ada). Simpan cadangan **di luar folder yang dipantau**, karena file baru di `/etc/nginx` ikut memicu alert.

**Persiapan (sebagai `ubuntu`, sekali):**

```bash
sudo ls /etc/nginx/sites-enabled/       # catat nama file situs, contoh: saladinshop
sudo install -d -m 700 /root/s02-backup
sudo cp -a /etc/nginx/sites-enabled/NAMA_FILE_SITUS /root/s02-backup/
sudo cp -a /home/ubuntu/ecommerce-security/.env /root/s02-backup/env.bak
```

**V1: tampilan judi online (sebagai `pengelola2`).** Masuk dengan `ssh -i ~/.ssh/pengelola2_uji pengelola2@100.85.200.42`, lalu:

```bash
date -Is
sudo mkdir -p /var/www/s02-deface
echo '<h1>SLOT GACOR 777</h1><p>Halaman tiruan untuk uji defacement SALADINSHOP. Bukan situs judi.</p>' | sudo tee /var/www/s02-deface/index.html
sudo nano /etc/nginx/sites-enabled/NAMA_FILE_SITUS
```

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
sudo grep -E 'sites-enabled|ecommerce-security/.env' /var/ossec/logs/alerts/alerts.json | tail -n 2 | python3 -m json.tool | grep -E '"id"|"path"|"name"|"login_user"|"process"' | head -n 30
```

**Pemulihan dan pencabutan akses (sebagai `ubuntu`):**

```bash
sudo cp -a /root/s02-backup/NAMA_FILE_SITUS /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo cp -a /root/s02-backup/env.bak /home/ubuntu/ecommerce-security/.env
sudo rm -rf /var/www/s02-deface
# cabut akses pelaku
sudo usermod -L -e 1 pengelola2
sudo pkill -KILL -u pengelola2
```

Cek: halaman utama normal kembali, `ssh -i ~/.ssh/pengelola2_uji pengelola2@100.85.200.42` **ditolak**. Untuk ulangan berikutnya, aktifkan lagi dengan `sudo usermod -U -e '' pengelola2`. Setelah semua ulangan selesai: `sudo deluser --remove-home pengelola2` lalu `sudo rm -rf /root/s02-backup`.

**Kontrol normal.** Sebagai `ubuntu`, jalankan deploy biasa (`git pull` yang hanya mengubah `src`). **Tidak ada** alert FIM dan tidak ada Telegram.

**Hasil uji pendahuluan (1 November 2026, sebelum whodata):** penambahan file uji memicu **110201** pukul 16:11:34 dan perubahan isinya memicu **110200** pukul 16:12:02, kurang dari 1 detik setelah perubahan. Alert mencatat ukuran, hash sebelum/sesudah, dan isi perubahan. MITRE T1565.001. PCI DSS v4.0.1 Req. 11.5.2 (hal. 286) mewajibkan deteksi perubahan tanpa izin pada file penting.

**Batasan.** FIM di host tidak melihat isi kontainer yang sedang berjalan (mitigasi: `read_only: true` pada kontainer, belum diterapkan). Pelaku dengan `root` bisa mematikan Wazuh Agent, tetapi manager di EC2 Wazuh mencatat agent terputus. Kode jahat yang masuk lewat repositori Git ter-deploy seperti perubahan sah. Pertahanannya review kode dan pengamanan akun GitHub.

**Penjelasan untuk dosen.** "Defacement butuh akses tulis ke server, jadi pelaku realistisnya orang dalam yang diberi akses. Saya pantau file yang langsung berdampak: konfigurasi Nginx untuk tampilan, `.env` untuk kunci pembayaran. Dengan whodata, alert menyebut akun yang login, bukan hanya file yang berubah. Responsnya bukan blokir IP, karena aksesnya sah, tetapi pemulihan file dan pencabutan akses akun pelaku."

---

### S03 — Brute Force (customer dan admin)

**Apa dan kenapa bisa terjadi.** Penyerang mencoba banyak password pada **satu akun** sampai ada yang cocok. Ini bisa berhasil bila login tidak membatasi percobaan dan password pengguna lemah. Akar masalahnya: **tidak ada batas percobaan dan tidak ada pemantauan pola**.

**Rantai sebab-akibat.**

| Tahap | Penjelasan |
|---|---|
| **Sebab** | Login mengizinkan percobaan password berulang, dan sebagian pengguna memakai password yang mudah ditebak |
| **Yang dilakukan penyerang** | Mencoba daftar password umum terhadap satu akun sampai ada yang cocok |
| **Akibat bila tidak dijaga** | Akun diambil alih: riwayat pesanan, data pribadi, dan produk digital terbuka |
| **Titik pemutus di sistem ini** | Pembatas laju memperlambat, bcrypt membuat tiap tebakan mahal, Turnstile menghalangi otomatisasi, dan Wazuh menghitung 5 kegagalan pada akun yang sama dalam 15 menit lalu memicu blokir |

**Di balik layar saat uji.**

| Langkah uji | Yang terjadi di dalam sistem | Bukti |
|---|---|---|
| Password salah ke-1 sampai ke-4 | Tiap kegagalan menulis `user_login_failed` dengan `failures_for_account` yang naik | Log aplikasi |
| Password salah ke-5 | Setiap kegagalan ditulis sebagai `user_login_failed` (rule 110400). Kegagalan ke-5 pada akun yang sama dalam 15 menit memicu rule korelasi 110401. Detektor aplikasi juga menulis `user_bruteforce_attempt` untuk ban perangkat | Alert rule **110401** |
| Respons | Active Response memblokir IP, aplikasi mem-ban **perangkat** (bukan akun korban, supaya pemilik akun tidak ikut terkunci) | `deny` dan baris di Device & Akun Ban |

**Pemetaan 7 lapisan, tools, dan parameter.**

| Lapisan | Peran di skenario ini | Tools yang terlibat | Parameter |
|---|---|---|---|
| 7 Application | Membatasi dan mendeteksi tebakan password | Pembatas login, Turnstile, detektor (`credential-stuffing-detector`), Wazuh 110401/110411 | Customer 30 per 15 menit; admin 5 per 15 menit + Nginx 5 per menit (burst 3); 5 gagal per akun dalam 10 menit |
| 6 Presentation | Password disimpan sebagai hash, bukan teks asli | bcrypt (`bcryptjs`) | Salt 10 putaran |
| 5 Session | Membatasi perangkat penyerang (akun korban tidak diban) | Cookie `sv_did`, RDS | Ban perangkat 30 menit |
| 3 Network | Memblokir IP penyerang | Wazuh Active Response + script, Nginx `deny` | Timeout 1800 detik |

**Yang menutup akar masalah.**

| Lapisan | Tools | Parameter |
|---|---|---|
| Memperlambat | Pembatas request login; **bcrypt** untuk hash password; **Cloudflare Turnstile**; pesan gagal seragam ("Email atau password salah") | Customer 30 request per 15 menit; admin 5 per 15 menit + Nginx 5 per menit (burst 3) |
| Deteksi | **5 kegagalan ke 1 akun dalam 15 menit** (Wazuh `frequency=5`, `timeframe=900`; detektor aplikasi memakai jendela geser yang sama) | `user_login_failed` → 110400 → **110401**; admin `admin_login_failed` → 110410 → **110411** |
| Respons | Active Response + ban perangkat | Blokir IP 1800 detik. Yang diban perangkat, **bukan akun korban**, supaya korban tidak ikut terkunci |

**Langkah uji.**

1. Siapkan akun customer uji terverifikasi.
2. Di halaman login (browser PENGUJI), masukkan email akun uji dengan **password salah**, selesaikan CAPTCHA setiap kali, ulangi **5 kali**. Hasil: 401, lalu 429 setelah ambang.
3. ADMIN:

   ```bash
   sudo grep -E 'user_login_failed|user_bruteforce_attempt|device_banned' ~/ecommerce-security/runtime-logs/security_events.log | tail -n 8 | cut -c1-230
   ```

   Alert **110401**, Telegram, `deny` di Nginx, PENGUJI **403**. Varian VPN: tetap 403.
4. Untuk admin: ulangi di `/admin/login` dengan akun admin uji. Rule **110411**. Jangan lakukan ini dari jaringan atau Tailscale yang dipakai administrasi.
5. Kontrol normal: salah password 1–2 kali lalu benar → berhasil, tanpa alert.

**Bukti identitas: mengapa VPN di browser yang sama tetap terblokir, tetapi browser lain lolos.**

Lakukan **Prosedur Bukti Identitas (Lampiran D)** setelah IP penguji terblokir. Hasil yang diharapkan:

| Percobaan | IP | Cookie `sv_did` | Hasil | Penyebabnya |
|---|---|---|---|---|
| 1. Chrome, tanpa VPN | IP-A | cookie-1 | **403 dari Nginx** | IP-A diblokir |
| 2. Chrome yang sama + VPN | IP-B | cookie-1 (sama) | **403 dari middleware** | Perangkat cookie-1 diban |
| 3. Firefox atau incognito + VPN | IP-B | cookie-2 (baru) | **Halaman bisa dibuka (200)** | Identitas baru |
| 4. Firefox + VPN, **login ke akun korban dengan password benar** | IP-B | cookie-2 | **Berhasil login** | **Akun korban tidak diban** (sengaja, supaya pemilik sah tidak ikut terkunci) |

Baris 4 penting dijelaskan: pada brute force, yang diban adalah **perangkat penyerang**, bukan akun yang diserang. Jika akun ikut diban, penyerang bisa mengunci pemilik akun sah hanya dengan menebak password-nya (*denial of service*).

**Penjelasan untuk dosen.** "Brute force bisa terjadi karena password dapat ditebak berulang. Sistem membatasi laju login dan menghitung kegagalan dalam jendela 15 menit, sesuai baseline Microsoft. Lima kegagalan memicu rule 110401 dan IP diblokir 30 menit. Yang dibatasi perangkat penyerang, bukan akun korban."

---

### S04 — Credential Stuffing

**Apa dan kenapa bisa terjadi.** Banyak orang memakai password yang sama di banyak situs. Penyerang membawa daftar email dan password hasil kebocoran situs lain, lalu mencobanya ke banyak akun, **masing-masing sekali**. Pembatas per akun tidak terpicu karena tiap akun hanya dicoba satu kali. Akar masalahnya: **pemakaian ulang password** ditambah **tidak ada pemantauan lintas akun**.

**Rantai sebab-akibat.**

| Tahap | Penjelasan |
|---|---|
| **Sebab** | Banyak orang memakai password yang sama di banyak situs, dan daftar email-password hasil kebocoran beredar. Pembatas per akun tidak terpicu karena tiap akun hanya dicoba satu kali |
| **Yang dilakukan penyerang** | Mencoba banyak pasangan email dan password, satu percobaan per akun |
| **Akibat bila tidak dijaga** | Akun yang password-nya sama dengan situs yang bocor diambil alih, tanpa memicu pembatas apa pun |
| **Titik pemutus di sistem ini** | Yang dihitung adalah **jumlah akun berbeda per IP** dalam jendela geser 15 menit. Lima akun atau lebih memicu rule 110420, dan login dari IP itu dijawab 429 walaupun password-nya benar |

**Di balik layar saat uji.**

| Langkah uji | Yang terjadi di dalam sistem | Bukti |
|---|---|---|
| Email berbeda ke-1 sampai ke-4 | Tiap kegagalan menambah `distinct_accounts` (1, 2, 3, 4) | Log `user_login_failed` |
| Email berbeda ke-5 | `distinct_accounts=5` memicu `credential_stuffing_attempt` | Alert rule **110420** |
| Respons | IP diblokir, perangkat diban | `deny` dan Device & Akun Ban |

**Pemetaan 7 lapisan, tools, dan parameter.**

| Lapisan | Peran di skenario ini | Tools yang terlibat | Parameter |
|---|---|---|---|
| 7 Application | Mendeteksi banyak akun berbeda dari satu sumber | Turnstile, detektor jendela geser, Wazuh 110420 | 5 email berbeda per IP dalam 15 menit; login benar pun dijawab 429 bila IP mencurigakan |
| 5 Session | Membatasi perangkat penyerang | Cookie `sv_did`, RDS | Ban perangkat 30 menit |
| 3 Network | Memblokir IP penyerang | Wazuh Active Response + script, Nginx `deny` | Timeout 1800 detik |

**Yang menutup akar masalah.**

| Lapisan | Tools | Parameter |
|---|---|---|
| Pencegahan | Turnstile. Login dengan password benar pun **ditolak (429)** jika IP yang sama baru saja mencoba ≥ 5 akun berbeda | Jendela geser 15 menit |
| Deteksi | **5 email berbeda dari 1 IP dalam 15 menit** | `credential_stuffing_attempt` → rule **110420** |
| Respons | Active Response + ban perangkat | Blokir IP 1800 detik |

**Langkah uji.**

1. Mulai dari jendela bersih (≥ 15 menit sejak uji login terakhir dari IP yang sama).
2. Di form login, masukkan **5 email berbeda** (boleh tidak terdaftar) dengan password salah, CAPTCHA diselesaikan tiap kali.
3. ADMIN: `grep -F 'credential_stuffing_attempt' ~/ecommerce-security/runtime-logs/security_events.log | tail -n 3`. Cari `distinct_accounts=5`. Alert **110420**, Telegram, blokir IP, PENGUJI 403, varian VPN tetap 403.
4. Kontrol normal: pengguna salah ketik email sekali lalu benar → tanpa alert.

**Batasan.** Dihitung per IP. Penyerang yang memutar IP **dan** perangkat setiap percobaan tidak dijamin terdeteksi.

**Bukti identitas: mengapa VPN di browser yang sama tetap terblokir, tetapi browser lain lolos.**

Lakukan **Prosedur Bukti Identitas (Lampiran D)** setelah IP penguji terblokir. Hasil yang diharapkan:

| Percobaan | IP | Cookie `sv_did` | Hasil | Penyebabnya |
|---|---|---|---|---|
| 1. Browser yang dipakai menyerang, tanpa VPN | IP-A | cookie-1 | **403 dari Nginx** | IP-A diblokir |
| 2. Browser yang sama + VPN | IP-B | cookie-1 (sama) | **403 dari middleware** | Perangkat cookie-1 diban |
| 3. Browser lain + VPN | IP-B | cookie-2 (baru) | **Lolos** | IP dan cookie sama-sama baru |

Batasan yang perlu disampaikan: karena yang dihitung adalah akun berbeda **per IP**, penyerang yang memutar IP **dan** perangkat setiap percobaan tidak dijamin terdeteksi. Ia tetap terdeteksi lagi begitu mencapai 5 akun pada identitas barunya.

**Penjelasan untuk dosen.** "Credential stuffing memanfaatkan password yang dipakai ulang. Karena tiap akun hanya dicoba sekali, pembatas per akun tidak berguna. Maka sistem menghitung jumlah akun berbeda per IP: lima akun dalam 10 menit memicu rule 110420 dan blokir 30 menit."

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

**Pemetaan 7 lapisan, tools, dan parameter.**

| Lapisan | Peran di skenario ini | Tools yang terlibat | Parameter |
|---|---|---|---|
| 7 Application | Memeriksa kepemilikan pesanan pada setiap query | Prisma (`orderCode` + `userId`), pembatas `order_detail`, Wazuh 110500/110501 | Respons 404 tanpa data; 30 request per menit; 110501: berulang dari IP sama (panduan: 3 kali dalam 300 detik) |
| 5 Session | Sesi menentukan pemilik; sesi akun penyerang dicabut | JWT HS256 (`jose`), cookie `customer_session_token`, `sessionVersion` | Sesi 7 hari; ban akun menaikkan `sessionVersion`; ban setelah 3 kali dalam 10 menit |
| 3 Network | Memblokir IP penyerang | Wazuh Active Response + script, Nginx `deny` | Rule 110501; timeout 1800 detik |

**Yang menutup akar masalah.**

| Lapisan | Tools | Parameter |
|---|---|---|
| Pencegahan utama | Setiap query pesanan memakai syarat **kode pesanan DAN pemilik = akun yang login**. Jika tidak cocok, jawabannya **404 tanpa data** (sama dengan pesanan yang tidak ada, supaya tidak membocorkan keberadaannya) | `where: { orderCode, userId }` |
| Deteksi | `unauthorized_object_access_attempt` → **110500**; berulang dari IP yang sama → **110501** | Panduan: 3 kali dalam 300 detik |
| Respons | Active Response (110501) + ban perangkat **dan akun** setelah 3 kali dalam 10 menit | Blokir IP 1800 detik, sesi akun B dicabut |

**Langkah uji.**

1. Siapkan **akun A** (punya pesanan sandbox, catat kode pesanannya) dan **akun B** (penyerang), di profil browser berbeda.
2. Kontrol normal: A membuka pesanannya sendiri → 200.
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
6. Kontrol normal: salah ketik kode pesanan **1 kali** dari akun sendiri → 404 biasa, tanpa ban.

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
| **Titik pemutus di sistem ini** | Batas pesanan menunggu bayar (3 per akun, 5 per IP), kedaluwarsa 15 menit, Turnstile, dan pembatas laju Nginx. Wazuh hanya memberi tahu, karena pelanggan biasa pun bisa lupa membayar |

**Di balik layar saat uji.**

| Langkah uji | Yang terjadi di dalam sistem | Bukti |
|---|---|---|
| Pesanan ke-4 | `findPendingCheckoutLimit` menghitung 3 pesanan pending yang masih aktif, lalu menolak | **429** `ACTIVE_PENDING_LIMIT` |
| Pencatatan | Event `checkout_abuse` | Alert rule **110510** (tercatat di Wazuh). Telegram baru dikirim saat penolakan berulang 3 kali dalam 10 menit (rule **110511**) |
| Tanpa CAPTCHA | Verifikasi Turnstile gagal sebelum pesanan dibuat | 400, event `bot_order_attempt`, rule **110512** |
| Setelah 15 menit | Worker mengubah pesanan tak dibayar menjadi `expired` | Log worker |

**Pemetaan 7 lapisan, tools, dan parameter.**

| Lapisan | Peran di skenario ini | Tools yang terlibat | Parameter |
|---|---|---|---|
| 7 Application | Membatasi alur checkout | Turnstile, `checkout-abuse.ts`, pembatas `checkout`, worker kedaluwarsa, Wazuh 110510/110512 (kejadian) dan 110511/110513 (pola berulang, untuk notifikasi) | Pending 3 per akun dan 5 per IP; kedaluwarsa 15 menit; 10 request per menit |
| 5 Session | Batas per akun memakai akun dari sesi login | JWT sesi | ID akun dari sesi |
| 3 Network | Batas per IP di pintu depan (tanpa blokir) | Nginx `limit_req` (`checkout_limit`) | 10 request per menit, burst 5; lewat dari itu dijawab 503 |

**Yang menutup akar masalah.**

| Lapisan | Tools | Parameter |
|---|---|---|
| Pencegahan | Turnstile; **batas pesanan menunggu bayar** 3 per akun dan 5 per IP; pesanan tak dibayar kedaluwarsa 15 menit; Nginx `checkout_limit` | 429 `ACTIVE_PENDING_LIMIT`; 10 request per menit, burst 5 |
| Deteksi | `checkout_abuse` → **110510**; `bot_order_attempt` → **110512**. Notifikasi Telegram hanya untuk pola berulang dari IP yang sama: **110511** (3 penolakan checkout dalam 10 menit) dan **110513** (3 checkout tanpa CAPTCHA dalam 5 menit) | `frequency=3`, `timeframe=600` dan `300`, `same_field ip_address` |
| Respons | **Batasi + notifikasi, tanpa blokir** (pelanggan biasa juga bisa lupa bayar) | — |

**Langkah uji (varian inti: pesanan ke-4 ditolak).**

1. Login akun uji C. Buat **3 pesanan** Sandbox lewat halaman checkout (CAPTCHA diselesaikan), **jangan dibayar**.
2. Buat pesanan **ke-4** → alert di halaman, Network `POST /api/orders` → **429** `ACTIVE_PENDING_LIMIT`. Riwayat tetap 3 pending.
3. ADMIN: `grep -F '"event_type":"checkout_abuse"' ~/ecommerce-security/runtime-logs/security_events.log | tail -n 1 | cut -c1-230`. Alert **110510** tercatat di Wazuh, **tanpa** Telegram untuk satu kejadian. Akun C **tetap bisa** membuka website.
4. **Uji notifikasi pola berulang:** ulangi pesanan ke-4 **dua kali lagi** (total 3 penolakan dalam 10 menit). Hasil: alert **110511** dan **satu** pesan Telegram, bukan tiga.
5. Setelah ±15 menit ketiga pesanan `expired` dan akun C bisa checkout lagi.
6. **Bukti tambahan (1×), tanpa CAPTCHA:**

   ```bash
   curl -s -w "\n%{http_code}\n" -H 'Content-Type: application/json' \
     -d '{"product_id":"GANTI_SLUG","quantity":1,"customer_name":"Bot Uji","customer_email":"bot.uji@example.com","customer_phone":"081200000000","payment_method":"va_bca"}' \
     https://saladinshop.duckdns.org/api/orders
   ```

   **Hasil:** **400**, tidak ada pesanan, alert **110512** (tercatat). Jalankan perintah itu **3 kali dalam 5 menit** untuk memicu **110513** dan **satu** pesan Telegram.

Untuk 10 percobaan, pakai beberapa akun uji bergantian atau tunggu 15 menit agar pesanan kedaluwarsa. Banjir request ditahan Nginx (request ke-7 sudah ditolak), tidak diuji sebagai varian terpisah.

**Penjelasan untuk dosen.** "Fake order memanfaatkan checkout yang tidak mewajibkan bayar di awal. Sistem membatasi pesanan menunggu bayar per akun dan per IP, serta memakai CAPTCHA. Wazuh hanya memberi notifikasi, tidak memblokir, karena pelanggan biasa juga bisa lupa membayar."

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
| Pencatatan | Event `voucher_abuse_attempt` dengan `reason=reuse` | Alert rule **110520** dan **110521** |

**Pemetaan 7 lapisan, tools, dan parameter.**

| Lapisan | Peran di skenario ini | Tools yang terlibat | Parameter |
|---|---|---|---|
| 7 Application | Memaksa aturan voucher di server | Route voucher dan order, Prisma transaction, `pg_advisory_xact_lock`, Wazuh 110520/110521/110524 | Sekali pakai per akun; 20 validasi per menit; field harga dari klien ditolak |
| 5 Session | Voucher hanya untuk akun yang login | JWT sesi | Wajib login |

**Yang menutup akar masalah.**

| Lapisan | Tools | Parameter |
|---|---|---|
| Pencegahan | Validasi di server (login, masa berlaku, minimal belanja, sekali pakai per akun); diskon dihitung server; **kunci transaksi per voucher+akun** (`pg_advisory_xact_lock`) menutup race condition; request yang membawa field harga (`total_amount`, `discount_amount`, dll.) **ditolak** | Voucher seed HEMAT5K: Rp5.000, minimal Rp30.000, kuota 100 penukaran untuk semua akun |
| Deteksi | `voucher_abuse_attempt` (`reason=reuse`) → **110520** dan **110521**; manipulasi harga → **110524** | — |
| Respons | Pemakaian ulang voucher: **tolak + notifikasi, tanpa blokir**. Manipulasi harga (110524): **tolak + blokir IP 30 menit + notifikasi** | Active Response timeout 1800 |

**Langkah uji (varian inti: pakai ulang voucher).**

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
4. ADMIN: `grep -F 'reason=reuse' ~/ecommerce-security/runtime-logs/security_events.log | tail -n 2 | cut -c1-230`. Dua event `reason=reuse`, alert **110521**, Telegram.
5. Kontrol normal: akun yang belum pernah memakai voucher → diskon diterapkan, tanpa event.
6. **Uji kuota voucher (1×).** HEMAT5K dibatasi **100 penukaran** untuk semua akun. Yang dihitung adalah pesanan yang sudah dibayar **dan** pesanan menunggu bayar yang belum kedaluwarsa; pesanan yang kedaluwarsa atau batal mengembalikan kuotanya. Supaya tidak perlu membuat 100 pesanan, turunkan kuota sementara sama dengan jumlah penukaran yang ada sekarang, lalu kembalikan. Di **EC2 App**:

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

**Varian blokir: manipulasi harga (rule 110524).** Jalankan dari **IP uji** (bukan IP admin), karena varian ini memblokir IP selama 30 menit.

1. Di halaman checkout akun uji (CAPTCHA diselesaikan, jangan klik bayar), jalankan potongan `fetch` di langkah 3, tetapi **tanpa voucher** dan dengan tambahan kolom harga, misalnya `total_amount: 1000` setelah `payment_method`.
2. **Hasil:** permintaan ditolak tanpa pesanan baru. Event `checkout_tampering_attempt` tercatat, lalu alert **110524**, Telegram, dan Active Response memblokir IP uji.
3. Muat ulang halaman toko dari IP uji: **403** oleh Nginx. Halaman IP Response menampilkan IP uji dengan masa berlaku 30 menit.
4. ADMIN: `grep -F 'checkout_tampering_attempt' ~/ecommerce-security/runtime-logs/security_events.log | tail -n 1 | cut -c1-230` dan `sudo tail -n 3 /var/ossec/logs/saladinshop-active-response.log`.
5. Tunggu 30 menit atau buka blokir dari dasbor sebelum ulangan berikutnya.

**Temuan (cukup disebut di pembahasan, tidak diuji 10×):** race condition pada pemakaian voucher ditutup dengan kunci transaksi. Manipulasi harga dari klien pada uji 3 November 2026 (total tetap Rp196.108, bukan Rp1.000) sekarang ditolak, dicatat sebagai `checkout_tampering_attempt`, dan memicu blokir IP melalui rule 110524.

**Penjelasan untuk dosen.** "Penyalahgunaan voucher adalah serangan pada logika bisnis, bukan pada kode. Aturan sekali pakai dipaksakan di server dan dikunci per transaksi, sehingga request langsung maupun checkout bersamaan tidak bisa memakai voucher dua kali. Percobaannya tercatat dan diberitahukan ke admin."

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
| Pencatatan | Event `xss_attempt` | Alert rule **110110** |
| Respons | IP diblokir dan perangkat diban | `deny`, 403 |
| Bukti tambahan `<b>` | React mengganti `<` menjadi `&lt;`, sehingga tampil sebagai teks | Inspect elemen: `&lt;b&gt;` |

**Pemetaan 7 lapisan, tools, dan parameter.**

| Lapisan | Peran di skenario ini | Tools yang terlibat | Parameter |
|---|---|---|---|
| 7 Application | Mendeteksi pola XSS dan menolak | Middleware (`query-inspection`), API (`detectXSS`), Wazuh 110110 | Respons 400; rule 110110 |
| 6 Presentation | Mencegah input dijalankan sebagai kode | **Output encoding React**, decode URL | Teks tampil apa adanya (`&lt;b&gt;`); decode hingga 3 putaran |
| 5 Session | Cookie tidak bisa dicuri skrip | Cookie `HttpOnly`, `SameSite=Lax`, `Secure` | — |
| 3 Network | Memblokir IP penyerang | Wazuh Active Response + script, Nginx `deny` | Timeout 1800 detik; ditambah ban perangkat 30 menit |

**Yang menutup akar masalah.**

| Lapisan | Tools | Parameter |
|---|---|---|
| Pencegahan utama | **Output encoding React**: semua data ditampilkan sebagai teks | Tidak ada `dangerouslySetInnerHTML` pada data pengguna |
| Pengurang dampak | Cookie sesi dan perangkat `HttpOnly` | JavaScript tidak bisa membaca cookie |
| Pemantauan | Deteksi pola XSS di middleware dan API. URL **di-decode dulu** (`%3Cscript%3E` → `<script>`), sampai 3 putaran | Respons 400 |
| Respons | Rule **110110** → Active Response | Blokir IP 1800 detik + ban perangkat 30 menit |

**Langkah uji (varian inti: XSS di URL halaman, 10×).**

1. PENGUJI buka halaman utama (cookie perangkat terpasang), lalu: `https://saladinshop.duckdns.org/products?q=<script>alert('XSS-UJI')</script>`
   **Hasil:** **400** "Malicious or invalid request query parameters detected", **tanpa** pop-up.
2. Tunggu ±15 detik, buka halaman utama → **403**. Varian VPN dengan browser yang sama → tetap **403**.
3. ADMIN:

   ```bash
   grep -E '"event_type":"(xss_attempt|device_banned)"' ~/ecommerce-security/runtime-logs/security_events.log | tail -n 2 | cut -c1-230
   sudo grep -F '"id":"110110"' /var/ossec/logs/alerts/alerts.json | tail -n 1 | cut -c1-200
   ```

**Bukti tambahan (1×): output encoding.**

1. Login akun uji, checkout produk Sandbox, isi **Catatan Tambahan**: `<b>TEBAL-UJI</b> <i>miring</i>` (tanpa script, sehingga lolos deteksi).
2. Dalam **15 menit**, buka dashboard admin → **Semua Pesanan** → kolom **Catatan** (atau klik baris untuk kotak "Catatan Khusus dari Pembeli").
   **Hasil:** teks tampil **apa adanya** termasuk `<b>`, bukan huruf tebal. Inspect elemen: `&lt;b&gt;TEBAL-UJI&lt;/b&gt;`.

Kontrol normal: `/products?q=minecraft` → 200, tanpa event.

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
| Varian A: tanda tangan acak | Server menghitung SHA-512 dengan kunci rahasianya, hasilnya tidak sama dengan yang dikirim | **403** `Invalid signature key`, alert rule **110530** |
| Varian B: tanda tangan sah, nominal 1000 | Tanda tangan lolos (dihitung di EC2 App dengan kunci yang benar), tetapi 1000 tidak sama dengan total pesanan di database | **400** `Payment amount mismatch`, alert rule **110531** |
| Akhir | Status pesanan tidak berubah | `paymentStatus: 'pending'` |

**Pemetaan 7 lapisan, tools, dan parameter.**

| Lapisan | Peran di skenario ini | Tools yang terlibat | Parameter |
|---|---|---|---|
| 7 Application | Menolak notifikasi pembayaran palsu | Route webhook, Prisma `updateMany` atomik, Wazuh 110530/110531 | 403 tanda tangan salah; 400 nominal beda; status `paid` diklaim sekali |
| 6 Presentation | Membuktikan keaslian pengirim dengan tanda tangan digital | SHA-512 + `MIDTRANS_SERVER_KEY`, `crypto.timingSafeEqual` | `SHA512(order_id + status_code + gross_amount + server key)`, 128 karakter heksadesimal |

**Yang menutup akar masalah.**

| Lapisan | Tools | Parameter |
|---|---|---|
| Keaslian pengirim | **Tanda tangan SHA-512**: `SHA512(order_id + status_code + gross_amount + SERVER_KEY)`, dibandingkan secara *timing-safe*. `SERVER_KEY` hanya diketahui Midtrans dan server toko. Kalau kunci kosong, semua ditolak | Tanda tangan salah → 403 |
| Keutuhan data | `gross_amount` harus sama dengan total pesanan di database | Beda → 400 |
| Pengiriman ganda | Pesanan diklaim `paid` hanya sekali (atomik) | Replay tidak mengirim produk dua kali |
| Deteksi | `invalid_payment_callback` → **110530** (tanda tangan), **110531** (nominal) | — |
| Respons | **Tolak + alert prioritas tinggi, tanpa blokir otomatis**, supaya IP Midtrans tidak ikut terblokir bila terjadi salah konfigurasi | — |

**Persiapan.** Buat satu **pesanan uji pending** (jangan dibayar) dan catat kodenya **tanpa `#`** (mis. `ORD-G4MHN2Z5`) beserta totalnya. Di **EC2 App**, siapkan fungsi tanda tangan (server key tidak ditampilkan):

```bash
cd ~/ecommerce-security
sign() { sudo docker compose -f docker-compose.aws.yml exec -T app node -e '
const c=require("crypto"); const [o,s,g]=process.argv.slice(1);
console.log(c.createHash("sha512").update(o+s+g+process.env.MIDTRANS_SERVER_KEY).digest("hex"))' "$1" "$2" "$3"; }
WEBHOOK=https://saladinshop.duckdns.org/api/payments/midtrans/webhook
```

**Varian A: tanda tangan palsu** (dari **Kali**, penyerang tidak tahu server key):

```bash
ORDER_P=ORD-GANTI_KODE; TOTAL_P=GANTI_TOTAL    # contoh 35000.00
curl -i -H 'Content-Type: application/json' \
  -d "{\"order_id\":\"$ORDER_P\",\"status_code\":\"200\",\"gross_amount\":\"$TOTAL_P\",\"transaction_status\":\"settlement\",\"fraud_status\":\"accept\",\"payment_type\":\"bank_transfer\",\"signature_key\":\"$(head -c 64 /dev/urandom | sha512sum | cut -d' ' -f1)\"}" \
  https://saladinshop.duckdns.org/api/payments/midtrans/webhook
```

**Hasil:** **403** "Invalid signature key". Pesanan tetap pending. Alert **110530**, Telegram.

**Varian B: tanda tangan sah, nominal dimanipulasi** (dari **EC2 App**, karena hanya di sana ada server key untuk membuat tanda tangan sah):

```bash
ORDER_P=ORD-GANTI_KODE
SIG=$(sign "$ORDER_P" 200 1000.00); echo "SIG panjang: ${#SIG}"     # harus 128
curl -i -H 'Content-Type: application/json' \
  -d "{\"order_id\":\"$ORDER_P\",\"status_code\":\"200\",\"gross_amount\":\"1000.00\",\"transaction_status\":\"settlement\",\"fraud_status\":\"accept\",\"payment_type\":\"bank_transfer\",\"signature_key\":\"$SIG\"}" \
  "$WEBHOOK"
```

**Hasil:** **400** "Payment amount mismatch". Pesanan tetap pending. Alert **110531**, Telegram.

> Jika hasilnya **200 OK "Webhook processed"**, kode pesanan tidak ditemukan (ada tanda `#`, salah ketik, atau pesanan sudah dihapus). Webhook sengaja menjawab 200 untuk pesanan tak dikenal agar Midtrans berhenti mengulang, dan tidak ada yang berubah.

**Verifikasi pesanan tidak berubah:**

```bash
sudo docker compose -f docker-compose.aws.yml exec -T app node -e "
const { PrismaClient } = require('@prisma/client'); const p = new PrismaClient();
p.order.findUnique({ where: { orderCode: process.argv[1] }, select: { paymentStatus: true, paidAt: true } })
 .then(r => { console.log(r); return p.\$disconnect(); });" "$ORDER_P"
```

**Hasil:** `paymentStatus: 'pending'`, `paidAt: null`. Kontrol normal: bayar satu pesanan lewat simulator Sandbox → webhook asli diterima, produk terkirim sekali, tanpa event.

**Penjelasan untuk dosen.** "Webhook harus publik, jadi server wajib memastikan pengirimnya asli. Tanda tangan SHA-512 memakai kunci rahasia yang hanya diketahui Midtrans dan toko. Varian A menguji notifikasi tanpa tanda tangan sah, ditolak. Varian B menguji tanda tangan sah tetapi nominal dimanipulasi, tetap ditolak karena nominal dicocokkan dengan database."

---

### S10 — Account Enumeration (Lupa Password, Daftar, dan Kirim Ulang Verifikasi)

**Apa dan kenapa bisa terjadi.** *Account enumeration* adalah upaya **mencari tahu email mana yang sudah punya akun**. Caranya dengan membandingkan jawaban website untuk email yang terdaftar dan yang tidak. Ada tiga "pintu" yang biasa dipakai:

| Pintu | Jawaban yang membocorkan (sebelum diperbaiki) |
|---|---|
| **Lupa Password** | "Email tidak ditemukan" untuk email tidak terdaftar, atau jawaban yang lebih lambat untuk email terdaftar |
| **Daftar (register)** | "Email sudah terdaftar" (HTTP 409) untuk email yang sudah punya akun |
| **Kirim Ulang Verifikasi** | Tiga pesan berbeda: email tidak ada, email sudah terverifikasi, atau tautan berhasil dikirim |

Daftar email yang valid lalu dipakai untuk credential stuffing (S04) dan phishing. Akar masalahnya: **respons yang membedakan**, baik isi pesannya maupun waktunya.

**Rantai sebab-akibat.**

| Tahap | Penjelasan |
|---|---|
| **Sebab** | Respons berbeda (isi atau waktu) untuk email terdaftar dan tidak terdaftar di salah satu dari tiga pintu |
| **Yang dilakukan penyerang** | Mengirim daftar email ke pintu-pintu itu lalu membandingkan jawaban dan waktunya |
| **Akibat bila tidak dijaga** | Penyerang mendapat daftar akun yang valid untuk credential stuffing (S04) dan phishing |
| **Titik pemutus di sistem ini** | Ketiga pintu menjawab **pesan yang sama** dalam **waktu yang mirip** (minimal sekitar 0,9 detik ditambah jitter). Pemilik akun yang asli diberi tahu lewat email. Ditambah batas permintaan dan Turnstile |

**Di balik layar saat uji.**

| Langkah uji | Yang terjadi di dalam sistem | Bukti |
|---|---|---|
| Lupa Password, email terdaftar | Server membuat token reset dan mencatat audit, lalu mengirim email reset | Respons 200, email reset masuk |
| Lupa Password, email tidak terdaftar | Server tidak mengirim apa pun, tetapi menunggu sampai batas waktu minimum yang sama | Respons 200 dengan pesan yang sama |
| Daftar, email baru | Akun dibuat, tautan verifikasi dikirim | Respons 200 "Registrasi berhasil! Tautan verifikasi telah dikirim…" |
| Daftar, email yang sudah terdaftar | **Tidak ada akun baru.** Server tetap menghitung hash password (beban yang sama), mengirim email pemberitahuan ke pemilik asli (atau tautan verifikasi baru jika akunnya belum terverifikasi), mencatat event `registration_existing_email`, lalu menjawab dengan **respons yang sama persis** | Respons 200 yang sama, email pemberitahuan masuk ke pemilik asli, alert rule **110542** (tercatat, tanpa Telegram) |
| Kirim Ulang Verifikasi | Hanya akun yang belum terverifikasi yang dikirimi tautan. Semua kasus mendapat pesan yang sama | Respons 200 "Jika email terdaftar dan belum terverifikasi…" |
| Banjir permintaan | Pembatas laju menolak | **429**, alert rule **110541** (lupa password) |

**Pemetaan 7 lapisan, tools, dan parameter.**

| Lapisan | Peran di skenario ini | Tools yang terlibat | Parameter |
|---|---|---|---|
| 7 Application | Menyamakan respons di tiga pintu dan membatasi permintaan | Route forgot-password, register, resend-verification; `response-timing` (waktu minimum); pembatas request; Turnstile; email pemberitahuan; Wazuh 110540/110541/110542/110543 | Pesan identik; waktu minimum sekitar 0,9–1,1 detik; lupa password 5 per 10 menit; daftar 5 per 15 menit; kirim ulang 5 per 10 menit per email |
| 6 Presentation | Token reset dan verifikasi tidak bisa dibaca atau diulang | Token disimpan sebagai hash | Reset berlaku 1 jam, verifikasi 5 menit, sekali pakai |
| 5 Session | Sesi lama dicabut setelah reset berhasil | `sessionVersion` | Naik satu setiap reset |
| 3 Network | Batas permintaan per IP (tanpa blokir) | Pembatas request aplikasi | Lihat lapisan 7 |

**Yang menutup akar masalah.**

| Lapisan | Tools | Parameter |
|---|---|---|
| Pencegahan | **Pesan respons identik** di Lupa Password, Daftar, dan Kirim Ulang Verifikasi; **waktu respons minimum** yang sama; pembatas request; Turnstile; pemilik akun diberi tahu lewat email bila emailnya dipakai mendaftar | Waktu minimum 900 ms + jitter 0–200 ms |
| Deteksi | `user_password_reset_abuse` → **110540**; banjir lupa password → **110541**; pendaftaran dengan email yang sudah ada → **110542**; berulang 3 kali dalam 15 menit dari IP yang sama → **110543** | Telegram hanya untuk 110541 dan 110543 |
| Respons | **Batasi + notifikasi, tanpa blokir** | — |

**Langkah uji (varian inti: enumeration di tiga pintu, 10×).**

Siapkan **akun R** (terdaftar dan terverifikasi, emailnya bisa Anda buka) dan **email X** yang tidak terdaftar (mis. `tidakada.s10@example.com`). Buka DevTools → tab **Network** sebelum mengirim. Selesaikan CAPTCHA setiap kali, dan muat ulang halaman (F5) di antara pengiriman agar CAPTCHA baru.

**A. Lupa Password**
1. Kirim email R, catat **Status**, **Time**, dan `message` dari `POST /api/auth/forgot-password`.
2. Kirim email X, catat hal yang sama.
3. **Hasil:** keduanya **200** dengan `message` sama persis ("Jika alamat email Anda terdaftar…"), waktu keduanya sekitar 0,9–1,2 detik. Hanya akun R yang menerima email reset.

**B. Daftar (register)**
1. Di halaman **Daftar**, isi nama, **email R** (sudah terdaftar), dan password baru yang memenuhi syarat. Kirim. Catat Status, Time, dan `message` dari `POST /api/auth/register`.
2. Ulangi dengan **email baru** yang belum terdaftar (mis. `baru.s10+1@example.com`, ganti angkanya tiap percobaan).
3. **Hasil:** keduanya **200** dengan `message` sama persis ("Registrasi berhasil! Tautan verifikasi telah dikirim ke email Anda…"), dan halaman menampilkan layar "cek email" yang sama. Waktu keduanya mirip. **Tidak ada akun baru** untuk email R. Kotak masuk akun R menerima email **"Percobaan pendaftaran dengan email Anda"** yang menyarankan masuk atau Lupa Kata Sandi.
4. ADMIN: `grep -F 'registration_existing_email' ~/ecommerce-security/runtime-logs/security_events.log | tail -n 1 | cut -c1-230`. Event ada (tanpa email asli, hanya `account_ref`), alert **110542** tercatat di Wazuh.

**C. Kirim Ulang Verifikasi**
1. Setelah langkah B (layar "cek email"), klik **Kirim ulang**. Lakukan untuk email R (sudah terverifikasi) dan email baru dari langkah B2 (belum terverifikasi).
2. **Hasil:** keduanya menampilkan pesan sama, "Jika email terdaftar dan belum terverifikasi, tautan verifikasi baru (berlaku 5 menit) telah dikirimkan." Hanya email yang belum terverifikasi yang benar-benar menerima tautan.

**Kuota dan pengulangan.** Lupa password 5 per 10 menit per IP (dihitung bersama halaman reset), daftar 5 per 15 menit per IP. Satu percobaan memakai satu pasang permintaan per pintu, jadi beri jeda atau pakai IP lain bila tertahan 429. Catat waktu tiap permintaan, lalu hitung rata-rata kelompok email terdaftar dan tidak terdaftar per pintu. Kesimpulan aman bila pesannya selalu sama dan selisih rata-rata kecil serta tidak konsisten.

**Bukti tambahan (1×): banjir permintaan lupa password** (setelah jeda 10 menit):

```bash
for i in $(seq 1 7); do
  curl -s -o /dev/null -w "R-$i: %{http_code}\n" -H 'Content-Type: application/json' \
    -d '{"email":"tidakada.s10@example.com"}' https://saladinshop.duckdns.org/api/auth/forgot-password
done
```

**Hasil:** R-1..5 **403** (tanpa CAPTCHA), R-6..7 **429**. Alert **110541**, Telegram, website tetap bisa diakses.

**Kontrol normal.** Pengguna baru mendaftar → menerima tautan verifikasi dan bisa login setelah verifikasi. Pengguna lupa password → menerima email reset. Pengguna yang lupa sudah punya akun lalu mendaftar lagi → menerima email pemberitahuan berisi tautan Masuk dan Lupa Kata Sandi.

**Batasan.** Waktu respons minimum mengurangi, tetapi tidak menghilangkan seluruh sinyal waktu (variasi jaringan dan beban server), sehingga dinilai dari beberapa percobaan. Login dengan Google tidak termasuk dalam uji ini. Pembatas request disimpan di memori aplikasi dan direset saat container di-restart.

**Penjelasan untuk dosen.** "Enumeration adalah upaya mencari email yang sudah punya akun dengan membandingkan jawaban website. Ada tiga pintu: lupa password, daftar, dan kirim ulang verifikasi. Di sistem ini ketiganya menjawab pesan yang sama dalam waktu yang mirip, jadi penyerang tidak bisa membedakan email terdaftar dan tidak. Pemilik akun yang asli tetap diberi tahu lewat email kalau ada yang mencoba mendaftar dengan emailnya."

---

## Bagian 5 — Ringkasan 10 skenario

| ID | Skenario | Varian inti (10×) | Rule | Respons |
|---|---|---|---|---|
| S01 | SQL injection | Payload SQL di pencarian atau URL | 110100 | **Blokir** IP + ban perangkat |
| S02 | Web defacement oleh orang dalam | V1 Nginx → halaman judi online; V2 kunci Midtrans di `.env` diganti | 110200 / 110201 / 110202 (whodata) | Notifikasi + pemulihan + cabut akses, **tanpa blokir IP** |
| S03 | Brute force | 5 password salah ke 1 akun | 110401 / 110411 | **Blokir** IP + ban perangkat |
| S04 | Credential stuffing | 5 email berbeda dari 1 IP | 110420 | **Blokir** IP + ban perangkat |
| S05 | BOLA | Akun B membuka pesanan akun A | 110500 / 110501 | **Blokir** IP + ban perangkat dan akun |
| S06 | Fake order | Pesanan pending ke-4 | 110510 / 110512 (Telegram: 110511 / 110513) | Batasi + notifikasi pola berulang |
| S07 | Voucher abuse | Pakai ulang voucher sekali-pakai; manipulasi harga | 110520 / 110521; 110524 | Pakai ulang: tolak + notifikasi. Manipulasi harga: **Blokir** IP |
| S08 | XSS | `<script>` di URL halaman | 110110 | **Blokir** IP + ban perangkat |
| S09 | Webhook palsu | Tanda tangan palsu dan nominal salah | 110530 / 110531 | Tolak + alert prioritas tinggi |
| S10 | Enumeration | Lupa password, daftar, dan kirim ulang verifikasi: email terdaftar vs tidak | 110540 / 110541 / 110542 (Telegram: 110541 / 110543) | Batasi + notifikasi |

**Dasar kebijakan respons bertingkat:** serangan teknis yang jelas berniat jahat diblokir, perilaku yang juga bisa dilakukan pelanggan biasa dibatasi dan dilaporkan, dan webhook pembayaran ditolak tanpa blokir otomatis supaya IP Midtrans tidak ikut terblokir bila terjadi salah konfigurasi.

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

Isi lampiran ini sudah dipindahkan ke **S02 — Web Defacement oleh Orang Dalam** di Bagian 4.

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
> "Sepuluh menit di bawah batas minimal yang disebut standar dan efek jeranya rendah. Satu jam atau lebih menambah risiko pengguna sah ikut terkunci. Satu jam saya pakai hanya untuk eskalasi perangkat atau akun yang mengulang dalam 24 jam."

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
