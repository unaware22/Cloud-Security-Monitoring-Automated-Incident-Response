# Langkah Penyelesaian Skripsi SALADINSHOP

Dokumen ini berisi semua pekerjaan yang tersisa sampai naskah selesai, diurutkan dari yang paling cepat. Kerjakan berurutan, karena beberapa tahap butuh hasil tahap sebelumnya. Setiap tahap menyebut **bagian naskah yang diisi** dan **bukti yang perlu dikirim**.

Status per 11 Desember 2026 sore: **Tahap 1.1, 1.2, dan Tahap 2 selesai** (Secure terbukti, unblock S01 masuk, versi V1 = `32bed28` dibekukan). Berikutnya Tahap 1.3, lalu Tahap 3. S01–S10 baru 1 run resmi per skenario, SN 10 run. Wazuh mati sudah diuji untuk S03 dan S10.

Aturan umum yang berlaku di semua tahap:

- **Jam Kali = UTC−5.** Jam WIB = jam Kali **+ 12 jam** (Kali 22.45 = 10.45 WIB besoknya).
- **Jangan menguji dari IP yang sama dengan dasbor admin.** Kalau IP penguji diblokir, dasbor admin di IP itu ikut terkunci.
- **Jangan buka blokir IP manual** di antara percobaan. Blokir baru diabaikan selama *timer* lama masih jalan. Tunggu 30 menit atau pakai IP lain. Ban **perangkat dan akun** boleh dibuka manual lewat tombol **BUKA** di Device & Account Ban.
- Semua screenshot yang memperlihatkan IP Tailscale, email pemilik, nilai cookie, atau token akan disensor sebelum masuk naskah. Kirim saja apa adanya.

---

## Tahap 1 — Yang bisa diberesin hari ini (±45 menit)

### 1.1 Deploy perbaikan `Secure` dan ambil ulang screenshot cookie

Naskah: Gambar 4.51 panel (a).

1. SSH ke **EC2 App**, lalu jalankan:
   ```bash
   cd ~/ecommerce-security
   git pull --ff-only origin codex/homelab-staging
   git log --oneline -1          # harus menampilkan 74a58b6 atau lebih baru
   sudo docker compose -f docker-compose.aws.yml build app
   sudo docker compose -f docker-compose.aws.yml up -d --force-recreate app order-expiry-worker
   ```
2. Tunggu ±1 menit, lalu cek dari terminal mana saja:
   ```bash
   curl -sI https://saladinshop.duckdns.org/ | grep -i set-cookie
   ```
   Baris `set-cookie: sv_did=...` **harus diakhiri** `...; HttpOnly; Secure; SameSite=lax`. Kalau `Secure` belum muncul, jangan lanjut; kirim hasilnya dulu.
3. Di **Firefox penguji**: buka `https://saladinshop.duckdns.org`, tekan **F12** → tab **Storage** → **Cookies** → `https://saladinshop.duckdns.org`. Klik kanan baris `sv_did` → **Delete "sv_did"**. Tekan **F5**.
4. Baris `sv_did` muncul lagi dengan nilai baru. Pastikan kolom **Secure = true**. Kalau sedang login, baris `customer_session_token` juga terlihat.
5. **Screenshot** seluruh layar (taskbar ikut terlihat). Kirim.

Catatan: setelah langkah 3, `device_ref` Firefox berubah dari `ff5cebc7e630` ke nilai baru. Itu normal.

### 1.2 Screenshot unblock otomatis S01

Naskah: Tabel 4.6 baris "Pemulihan blokir IP dan perangkat", Gambar 4.52 panel (j) dan (k).

Blokir S01 sudah habis pukul 11.15 dan 11.17 WIB (11 Desember). Riwayatnya masih tersimpan, jadi cukup diambil sekarang:

1. Dasbor admin → **IP Response** → gulir ke **Riwayat Respons**. Cari baris berstatus **UNBLOCK - UNBLOCKED** dengan aktor `wazuh:auto-expire` untuk **114.10.78.65** (±11.15) dan **91.242.241.58** (±11.17). Screenshot dengan kolom Waktu terlihat.
2. Dasbor admin → **Device & Account Ban** → **Riwayat**. Cari perangkat `ff5cebc7e630`, pemicu `sql_injection_attempt`, status **BERAKHIR**, kolom Dibuat 10.45 dan Berakhir 11.15. Screenshot.

### 1.3 Bukti kosong Wazuh mati untuk S03 dan S10

Naskah: Tabel 4.19 baris S03 dan S10 (bagian "alert dan Telegram: [isi]"), Gambar 4.64 panel (l).

Pengujian Wazuh mati dilakukan **11 Desember 2026 pukul ±00.45–01.00 WIB**.

1. **Wazuh Dashboard** → menu **Threat Hunting** (atau *Discover*) → atur rentang waktu **absolut** `Dec 11, 2026 00:40` sampai `Dec 11, 2026 01:05` kalau dasbor memakai WIB. Kalau dasbor memakai UTC, rentangnya `Dec 10, 2026 17:40` sampai `Dec 10, 2026 18:05`. Pastikan tidak ada alert rule 1103xx maupun 1110xx (jumlah *hits* 0). Screenshot.
2. **Telegram** → buka chat bot notifikasi → gulir ke pesan sekitar jam itu. Screenshot yang memperlihatkan **tidak ada pesan** antara pesan terakhir sebelum 00.45 dan pesan pertama sesudah 01.00.
3. **IP Response** → Riwayat Respons: tidak ada baris *block* antara 00.45 dan 01.00. Screenshot.

### 1.4 Pembuktian utuh identitas yang dibawa browser (`sv_did`) — untuk penjelasan ke dosen

Bagian ini menjawab pertanyaan dosen: *"Identitas apa saja yang dibawa browser, dan bagaimana membuktikan `device_ref` di server memang berasal dari cookie browser tersebut?"*

Ringkasan konsep yang perlu dipegang (lihat juga Lampiran C dan D di `15-PANDUAN-UJI-10-SKENARIO.md`):

| Hal yang dicek | Lokasi | Apa yang dibuktikan |
|---|---|---|
| DevTools → **Storage/Application → Cookies** | Browser di Kali Linux | Browser **menyimpan** `sv_did` secara lokal; browser lain (Chromium vs Firefox) menyimpan nilai yang berbeda |
| DevTools → **Network → Request Headers → `Cookie`** | Browser di Kali Linux | Browser **benar-benar membawa/mengirim** `sv_did` (dan `customer_session_token` jika login) pada setiap request HTTP |
| Hitung SHA-256 lokal (`ref:<UUID>`) | Terminal Kali Linux | Nilai `sv_did` di browser secara matematis menghasilkan kode `device_ref` 12 karakter yang persis sama dengan di server |
| `security_events.log` + Dasbor **Device & Account Ban** | EC2 App + Browser Admin | Server memverifikasi tanda tangan cookie, mencatat `device_ref`, dan tetap mengenali browser yang sama saat IP berubah lewat VPN |

> **Penting:** jangan tunjukkan nilai penuh `sv_did`, `customer_session_token`, email pribadi, atau IP Tailscale tanpa sensor di naskah/laporan. Yang aman ditampilkan adalah nama cookie, atribut (`HttpOnly`, `Secure`, `SameSite`), dan `device_ref` 12 karakter.

#### Langkah A — Buktikan browser menyimpan **dan mengirim** cookie (di Browser Kali Linux)

1. Buka **Firefox** dan **Chromium** di Kali Linux → kunjungi `https://saladinshop.duckdns.org/`.
2. Tekan **F12** di masing-masing browser:
   - **Firefox:** buka tab **Storage** → **Cookies** → `https://saladinshop.duckdns.org`.
   - **Chromium:** buka tab **Application** → **Storage** → **Cookies** → `https://saladinshop.duckdns.org`.
   - Pastikan baris `sv_did` ada dengan `HttpOnly = true` (✓) dan `Secure = true` (✓), serta nilai `sv_did` Firefox berbeda dari Chromium.
   - Salin bagian **UUID sebelum tanda titik** saja ke catatan lokal sementara (misalnya `~/identitasbrowser/sv_did`), jangan ikutkan `.tanda_tangan` di belakangnya.
3. Masih dengan DevTools terbuka, pindah ke tab **Network**, lalu tekan **F5** (muat ulang halaman).
4. Klik baris request halaman utama (`saladinshop.duckdns.org`, tipe `document`/`html`, status `200`).
5. Buka bagian **Headers → Request Headers → `Cookie:`**:
   - Harus terlihat `sv_did=...` (dan `customer_session_token=...` kalau sedang login). **Ini bukti bahwa browser memang membawa cookie tersebut ke server**, bukan cuma menyimpannya.
   - Pada **Response Headers**, perhatikan bahwa **`Set-Cookie: sv_did=...` tidak muncul lagi** (karena server mengenali `sv_did` yang valid dari request), dan catat `x-request-id` bila perlu dicocokkan.
6. **Screenshot** tab Cookies dan tab Network Request Headers di kedua browser (jika masuk naskah, sensor nilai cookie/token, email pribadi, dan IP Tailscale di panel atas).

#### Langkah B — Hitung `device_ref` lokal dari UUID browser (di Terminal Kali Linux)

Langkah ini membuktikan secara matematis bahwa `device_ref` di log server berasal dari cookie `sv_did` di browser lu (meniru fungsi `deviceReference` di `src/lib/device-id.ts`).

Buka terminal **Kali Linux**, lalu jalankan perintah ini (ganti `<UUID_SEBELUM_TITIK>` dengan UUID Firefox atau Chromium dari Langkah A):

```bash
printf 'ref:%s' '<UUID_SEBELUM_TITIK>' | sha256sum | cut -c1-12
```

Atau jika ingin menghitung sekaligus untuk Firefox dan Chromium:

```bash
printf 'firefox  device_ref = '; printf 'ref:%s' '<UUID_FIREFOX>'  | sha256sum | cut -c1-12
printf 'chromium device_ref = '; printf 'ref:%s' '<UUID_CHROMIUM>' | sha256sum | cut -c1-12
```

**Yang harus terlihat:** keluaran 12 karakter heksa untuk masing-masing browser (berbeda antara Firefox dan Chromium). Screenshot keluaran terminal ini (aman karena yang tampil hanya hash 12 karakter; kalau perintahnya ikut terlihat di screenshot, pastikan hanya UUID tanpa tanda tangan atau disensor bila perlu).

#### Langkah C — Cocokkan `device_ref` di log EC2 App dan dasbor admin

> **Catatan penting:** kunjungan normal (HTTP `200`) sengaja **tidak** ditulis ke `security_events.log` agar log hanya berisi kejadian keamanan. Karena itu, `device_ref` baru hasil Langkah B hanya muncul di log setelah browser itu memicu minimal satu kejadian keamanan.

Ada **tiga cara** mencocokkan di server (pakai **Cara 1** kalau mau mencocokkan `device_ref` baru **tanpa memblokir IP**):

- **Cara 1 — Cocokkan `device_ref` baru TANPA memblokir IP (1× gagal login per browser):**
  1. Di **Firefox**, buka `https://saladinshop.duckdns.org/login` (jika masih login, keluar dulu atau buka tab login), isi email sembarang (mis. `uji-ref@example.com`) dan password sembarang, centang Turnstile, lalu klik **Masuk** **1 kali saja** (dijawab `401` `"Email atau password salah."`).
  2. Ulangi **1 kali saja** di **Chromium**.
     - *Kenapa aman & tidak memblokir IP:* 1× gagal login dari form browser menulis `user_login_failed` (`device_ref` ikut tercatat) yang hanya memicu **rule 110300 (level 5)**. Rule ini tidak masuk `<active-response>` (tidak blokir IP), tidak masuk `<integration>` (tidak ke Telegram dan tidak mengubah angka Laporan Efektivitas), dan tidak memicu *device ban*.
  3. SSH ke **EC2 App**, lalu jalankan perintah ini (ganti nilai pada `TARGETS` dengan `device_ref` 12 karakter hasil Langkah B):
     ```bash
     cd ~/ecommerce-security && python3 - <<'PY'
     import json
     TARGETS = {"<DEV_REF_FIREFOX>": "Firefox", "<DEV_REF_CHROMIUM>": "Chromium"}
     with open("runtime-logs/security_events.log", encoding="utf-8") as f:
         for line in f:
             try:
                 ev = json.loads(line)
             except ValueError:
                 continue
             ref = ev.get("device_ref")
             if ref in TARGETS:
                 print(
                     TARGETS[ref],
                     ev.get("created_at"),
                     ev.get("event_type"),
                     f"ip={ev.get('ip_address')}",
                     f"device_ref={ref}",
                     f"status={ev.get('status_code')}",
                     f"req={ev.get('request_id')}",
                     sep=" | ",
                 )
     PY
     ```
     **Yang harus terlihat:** muncul 1 baris `user_login_failed` untuk `Firefox` dan 1 baris untuk `Chromium`, dengan IP yang sama tetapi `device_ref` berbeda dan **persis sama** dengan keluaran `sha256sum` di Langkah B. Di Dasbor Admin → **Security Events** kejadian ini juga terlihat, sedangkan **IP Response** tetap tidak memblokir IP penguji.

- **Cara 2 — Pakai bukti S01 resmi yang sudah tercatat (hanya baca log lama, tanpa mengirim request baru):**
  1. SSH ke **EC2 App**, jalankan skrip yang sama seperti Cara 1 dengan `TARGETS = {"ff5cebc7e630": "Firefox-S01"}` (`ff5cebc7e630` adalah `device_ref` Firefox pada uji S01 resmi sebelum cookie di-reset di Tahap 1.1).
     **Yang harus terlihat:** baris `sql_injection_attempt` dan `device_banned` pada IP awal `114.10.78.65`, lalu baris `banned_device_request` dengan **`device_ref` yang sama (`ff5cebc7e630`) tetapi `ip` berbeda (`91.242.241.58`, VPN Singapura)**.
  2. Cocokkan di dasbor admin → **Device & Account Ban** → tab **Riwayat** (sudah ada di `skripsi/gambar-bab4/s01-device-ban.png` dan `s01-unblock-device.png`).

- **Cara 3 — Demo *live* ban perangkat + ganti IP VPN (pakai IP uji khusus, JANGAN pakai IP dasbor admin):**
  1. Pastikan IP browser di Kali saat ini **berbeda** dari IP yang dipakai membuka dasbor admin (mis. pakai VPN lokasi A atau hotspot HP). Catat IP publik di tab baru: `https://checkip.amazonaws.com`.
  2. Di **Firefox** (yang `device_ref`-nya sudah dihitung di Langkah B), picu satu kejadian S01: buka `https://saladinshop.duckdns.org/products?q=1 UNION SELECT password FROM users` → harus dijawab `400`.
  3. Ganti VPN di Kali ke lokasi B (IP baru, cookie `sv_did` Firefox **jangan** dihapus), lalu buka `https://saladinshop.duckdns.org/` → harus dijawab `403` JSON `"Akses perangkat ini dibatasi sementara..."`.
  4. Di **EC2 App**, jalankan skrip Python di Cara 1 memakai `device_ref` Firefox hasil Langkah B.
     **Yang harus terlihat:** `sql_injection_attempt` + `device_banned` pada IP lokasi A, diikuti `banned_device_request` pada IP lokasi B dengan **`device_ref` yang persis sama**.
  5. Buka **Chromium** (yang `sv_did` dan `device_ref`-nya berbeda) lewat VPN lokasi C → toko tetap terbuka (`200`).
  6. Pulihkan perangkat uji di dasbor admin → **Device & Account Ban → BUKA** (blokir IP lokasi A dan B akan habis otomatis setelah 30 menit).

#### Kalimat ringkas siap pakai untuk menjawab dosen

> *"Sistem saya tidak melakukan *browser fingerprinting* dan tidak membaca MAC address. Identitas yang dibawa browser ada dua: pertama `sv_did`, yaitu *signed cookie* (`UUID.HMAC-SHA256`, `HttpOnly`, `Secure`, `SameSite=Lax`) yang diterbitkan middleware untuk mengenali profil browser; kedua `customer_session_token` untuk akun pelanggan yang sedang login. Alamat IP bukan dibawa browser, melainkan dibaca Nginx dari koneksi jaringan. Pembuktiannya berantai: di DevTools Storage terlihat `sv_did` tersimpan dengan nilai berbeda antar-browser, di tab Network Request Headers terlihat `sv_did` benar-benar dikirim kembali di header `Cookie`, hash SHA-256 dari UUID cookie itu cocok persis dengan kolom `device_ref` di `security_events.log` dan dasbor, dan ketika browser yang sama berpindah IP lewat VPN, log mencatat IP baru dengan `device_ref` yang sama serta langsung menolak permintaan dengan HTTP 403. Keterbatasannya juga saya tulis terbuka: jika cookie dihapus atau memakai browser/jendela privat lain, server menerbitkan identitas perangkat baru."*

---

## Tahap 2 — Bekukan versi sistem (wajib sebelum ulangan)

Naskah: Subbab 4.5, paragraf pertama dan kalimat "dibekukan sebagai versi eksperimen ...".

Setelah Tahap 1.1 selesai, **kode dan rule tidak boleh diubah lagi** sampai semua ulangan selesai. Kalau terpaksa ada perbaikan, catat sebagai temuan baru dan ulangi skenario yang terdampak.

1. **EC2 App:**
   ```bash
   cd ~/ecommerce-security && git log --oneline -1 && date
   ```
2. **EC2 Wazuh:**
   ```bash
   sudo sha256sum /var/ossec/etc/rules/saladinshop_rules.xml
   sudo /var/ossec/bin/wazuh-control info | head -3
   ```
3. **Uji pendahuluan siklus blokir** (EC2 App). Perintah ini mengambil siklus blokir dan buka blokir paling awal di log Active Response:
   ```bash
   sudo grep -E '"(blocked|unblocked)"' /var/ossec/logs/saladinshop-active-response.log | head -6 | cut -c1-250
   ```
   Kalau hasilnya kosong, ganti pola menjadi `grep -E 'blocked|unblocked'`.
4. Kirim ketiga hasil (teks saja, tidak perlu screenshot). Nama versi yang dipakai di naskah: **V1**.

---

## Tahap 3 — Uji rule dengan `wazuh-logtest` (Tabel 4.4)

Naskah: Tabel 4.4 kolom "Terverifikasi" (14 baris) dan teks Subbab 4.2.4.

Tujuannya membuktikan setiap rule terpicu oleh baris log yang sesuai, termasuk rule pendukung yang tidak diuji lewat skenario (110301, 110303, 110400, 110401, 110901). Rule FIM S02 (110200–110202) tidak bisa diuji dengan `wazuh-logtest` karena berasal dari modul *syscheck*; bukti rule itu diambil dari pengujian S02 (Subbab 4.6.2).

**Cara pakai:**

1. SSH ke **EC2 Wazuh**, jalankan `sudo /var/ossec/bin/wazuh-logtest`.
2. Tempel **satu baris** dari kelompok di bawah, tekan Enter. Untuk rule korelasi (yang ditandai ×3 atau ×5), tempel baris yang sama berulang kali di **sesi yang sama** sampai rule sasaran muncul, lalu catat muncul pada tempelan ke berapa.
3. Pada keluaran, lihat bagian `**Phase 3: Completed filtering (rules).` → `id: '1101xx'` dan `**Alert to be generated.`
4. **Mulai sesi baru di setiap kelompok** (tekan Ctrl+C, jalankan ulang `wazuh-logtest`), supaya hitungan korelasi kelompok sebelumnya tidak terbawa.
5. Screenshot keluaran **baris terakhir** setiap kelompok (yang memunculkan rule sasaran). Satu screenshot boleh berisi beberapa kelompok kalau muat.

IP `203.0.113.10` dan `203.0.113.20` adalah IP dokumentasi (bukan IP siapa pun), sengaja dipakai supaya aman ditampilkan.

| Kelompok | Rule sasaran | Baris yang ditempel |
|---|---|---|
| A | 110100 | `{"event_type":"sql_injection_attempt","severity":"high","ip_address":"203.0.113.10","method":"GET","endpoint":"/products","user_agent":"logtest","payload_snippet":"?q=1 UNION SELECT password FROM users","status_code":400,"request_id":"req-logtest-a"}` |
| B | 110300 ×5 → 110301 | `{"event_type":"user_login_failed","severity":"low","ip_address":"203.0.113.10","method":"POST","endpoint":"/api/auth/login","user_agent":"logtest","payload_snippet":"invalid_credentials","status_code":401,"request_id":"req-logtest-b","account_ref":"acct-uji-1"}` |
| C | 110302 ×5 → 110303 | `{"event_type":"admin_login_failed","severity":"medium","ip_address":"203.0.113.10","method":"POST","endpoint":"/api/admin/login","user_agent":"logtest","payload_snippet":"invalid_credentials","status_code":401,"request_id":"req-logtest-c"}` |
| D | 110304 ×3 → 110306 | `{"event_type":"user_login_bot_attempt","severity":"medium","ip_address":"203.0.113.10","method":"POST","endpoint":"/api/auth/login","user_agent":"logtest","payload_snippet":"turnstile_failed","status_code":403,"request_id":"req-logtest-d","account_ref":"acct-uji-1"}` |
| E | 110305 ×3 → 110307 | `{"event_type":"admin_login_bot_attempt","severity":"medium","ip_address":"203.0.113.10","method":"POST","endpoint":"/api/admin/login","user_agent":"logtest","payload_snippet":"turnstile_failed","status_code":403,"request_id":"req-logtest-e"}` |
| F | 110400 | `{"event_type":"credential_stuffing_attempt","severity":"high","ip_address":"203.0.113.10","method":"POST","endpoint":"/api/auth/login","user_agent":"logtest","payload_snippet":"failed_accounts=5","status_code":429,"request_id":"req-logtest-f"}` |
| G | 110401 | `{"event_type":"account_takeover_attempt","severity":"high","ip_address":"203.0.113.10","method":"POST","endpoint":"/api/auth/login","user_agent":"logtest","payload_snippet":"distinct_ips=3","status_code":429,"request_id":"req-logtest-g","account_ref":"acct-uji-1"}` |
| H | 110304 ×3 akun berbeda → 110402 | Tempel 3 baris ini berurutan (account_ref berbeda): kelompok D dengan `"ip_address":"203.0.113.20"` dan `"account_ref"` diganti `acct-uji-1`, lalu `acct-uji-2`, lalu `acct-uji-3` |
| I | 110500 ×3 → 110501 | `{"event_type":"unauthorized_object_access_attempt","severity":"medium","ip_address":"203.0.113.10","method":"GET","endpoint":"/api/orders/ORD-LOGTEST1","user_agent":"logtest","payload_snippet":"order_not_owned","status_code":404,"request_id":"req-logtest-i"}` |
| J | 110602 ×3 → 110603 | `{"event_type":"bot_order_attempt","severity":"medium","ip_address":"203.0.113.10","method":"POST","endpoint":"/api/orders","user_agent":"logtest","payload_snippet":"turnstile_failed","status_code":403,"request_id":"req-logtest-j"}` |
| K | 110700, lalu 110701 | Baris 1: `{"event_type":"voucher_abuse_attempt","severity":"low","ip_address":"203.0.113.10","method":"POST","endpoint":"/api/vouchers/apply","user_agent":"logtest","payload_snippet":"code=HEMAT5K reason=invalid","status_code":400,"request_id":"req-logtest-k1"}` Baris 2: sama, tetapi `reason=invalid` diganti `reason=reuse` |
| L | 110702 | `{"event_type":"checkout_tampering_attempt","severity":"high","ip_address":"203.0.113.10","method":"POST","endpoint":"/api/orders","user_agent":"logtest","payload_snippet":"fields=discount_amount","status_code":400,"request_id":"req-logtest-l"}` |
| M | 110800 | `{"event_type":"xss_attempt","severity":"high","ip_address":"203.0.113.10","method":"GET","endpoint":"/products","user_agent":"logtest","payload_snippet":"<script>alert('XSS-UJI')</script>","status_code":400,"request_id":"req-logtest-m"}` |
| N | 110900, lalu 110901 | Baris 1: `{"event_type":"invalid_payment_callback","severity":"critical","ip_address":"203.0.113.10","method":"POST","endpoint":"/api/payments/midtrans/webhook","user_agent":"logtest","payload_snippet":"reason=invalid_signature","status_code":403,"request_id":"req-logtest-n1"}` Baris 2: sama, tetapi `reason=invalid_signature` diganti `gross_amount=1000 expected=201143` |
| O | 111000, 111001, 111002 ×3 → 111003 | Baris 1: `{"event_type":"user_password_reset_abuse","severity":"medium","ip_address":"203.0.113.10","method":"POST","endpoint":"/api/auth/forgot-password","user_agent":"logtest","payload_snippet":"reason=expired_token","status_code":400,"request_id":"req-logtest-o1"}` Baris 2: sama, `payload_snippet` diganti `Exceeded rate limit for forgot_password`. Baris 3–5: sama, `payload_snippet` diganti `reason=unknown_token` (tempel 3 kali) |
| P | 111100, 111101, 111102, 111103 | Tempel 4 baris, masing-masing dengan `event_type` `device_banned`, `account_banned`, `banned_device_request`, `banned_account_request`. Contoh: `{"event_type":"device_banned","severity":"high","ip_address":"203.0.113.10","method":"SYSTEM","endpoint":"device-ban","user_agent":"logtest","payload_snippet":"kind=device","status_code":403,"request_id":"req-logtest-p1"}` |

Hasil yang diharapkan: setiap kelompok berakhir dengan rule sasaran pada Phase 3. Kalau ada kelompok yang tidak memunculkan rule sasaran, jangan diakali; kirim keluarannya, karena itu temuan yang harus ditulis.

---

## Tahap 4 — Ulangan 10 kali per skenario (paling berat)

Naskah: Subbab 3.2.5 menyatakan **setiap skenario diuji minimal sepuluh kali sesuai proposal** (dua varian = 5 + 5). Hasilnya mengisi bagian **d. Rekap ulangan** dan **e. Pembahasan** di Subbab 4.6.1–4.6.10, serta Tabel 4.20–4.22.

### 4.1 Berapa yang masih kurang

| Skenario | Sudah tercatat | Masih kurang | Pembagian |
|---|---|---|---|
| S01 SQL injection | 1 | 9 | — |
| S02 Web defacement | 2 | 8 | V1 4 run lagi, V2 4 run lagi (total 5 + 5) |
| S03 Brute force | 1 | 9 | pelanggan dan admin 5 + 5 (cek yang sudah ada termasuk yang mana) |
| S04 Credential stuffing | 1 | 9 | — |
| S05 BOLA | 1 | 9 | — |
| S06 Fake order | 1 | 9 | — |
| S07 Voucher abuse | 1 | 9 | — |
| S08 XSS | 1 | 9 | — |
| S09 Webhook palsu | 1 | 9 | — |
| S10 Reset password | 1 | 9 | — |
| SN | 10 | 0 | selesai |

Total sekitar **80 run**. Kalau jumlah ini tidak realistis, satu-satunya jalan adalah **minta persetujuan dosen** untuk menurunkan jumlah ulangan, lalu Subbab 3.2.5 diubah. Jangan diturunkan diam-diam.

### 4.2 Yang dicatat per run (lebih ringan dari run pertama)

Run ulangan **tidak perlu screenshot satu per satu** dan **tidak perlu varian VPN/browser lain** (varian itu sudah dibuktikan di run pertama). Yang wajib per run:

1. Pastikan IP penguji **tidak** sedang diblokir (cek IP Response) dan catat IP publiknya:
   - untuk curl/terminal: `curl -4 -s https://checkip.amazonaws.com`;
   - untuk browser dengan VPN ekstensi: buka `https://checkip.amazonaws.com` **di browser itu**.
2. Dasbor → **Laporan Efektivitas** → **Mulai**: pilih skenario, jenis **Serangan**, catatan `ulangan N` (N = 2, 3, …), IP penguji dari langkah 1.
3. Jalankan serangan inti skenario (lihat 4.4).
4. Tunggu baris riwayat berubah menjadi **TP** dengan Telegram ✓ dan Blokir ✓ (S02: Telegram ✓ saja). Kalau dalam 2 menit tidak berubah, catat jamnya dan beri tahu; itu bisa jadi FN yang harus ditulis apa adanya.
5. Pulihkan keadaan untuk run berikutnya (lihat 4.3).

Satu screenshot **Laporan Efektivitas** di akhir setiap skenario (10 baris riwayat terlihat) sudah cukup sebagai bukti rekap.

### 4.3 Supaya tidak menunggu 30 menit per run

- **IP:** setiap run yang memblokir butuh IP yang belum diblokir.
  - Browser (S01, S05, S07, S08, S10): pakai lokasi VPN ekstensi yang berbeda-beda, ditambah IP asli. Satu IP baru bisa dipakai lagi setelah 30 menit.
  - Terminal/curl (S03, S04, S06, S09): ekstensi VPN browser **tidak** berlaku untuk curl. Pakai **hotspot HP**; pada operator seluler, mematikan lalu menyalakan mode pesawat biasanya memberi IP publik baru. Selalu cek ulang dengan `checkip`.
  - Selang-seling skenario: selagi IP A menunggu 30 menit, jalankan skenario lain dari IP B.
- **Perangkat dan akun:** setelah run S01, S05, S07, S08, S10, buka ban perangkat (dan akun) di **Device & Account Ban → BUKA**. Ini boleh. Alternatif: jendela privat baru (cookie baru).
- **S02** tidak memblokir IP, jadi bisa dikerjakan beruntun.

### 4.4 Serangan inti per skenario (ringkas)

Langkah lengkap ada di `15-PANDUAN-UJI-10-SKENARIO.md` bagian 4.

| Skenario | Dari mana | Serangan inti per run | Rule yang menutup run | Pemulihan sebelum run berikutnya |
|---|---|---|---|---|
| S01 | Firefox | Buka `/products?q=1 UNION SELECT password FROM users` | 110100 | IP baru; BUKA ban perangkat |
| S02 V1 | SSH `pengelola2` | Ubah konfigurasi Nginx seperti panduan, `nginx -t` dan reload | 110200 | Pulihkan konfigurasi sebagai `ubuntu`, reload, **tunggu alert pemulihan muncul (±1 menit)** baru tekan Mulai berikutnya. **Jangan** jalankan langkah cabut akses `pengelola2` (akun harus tetap aktif) |
| S02 V2 | SSH `pengelola2` | Ganti nilai kunci Midtrans di `.env` (nilai uji) | 110200 | Pulihkan `.env` sebagai `ubuntu`, tunggu alert pemulihan, baru run berikutnya |
| S03 | Terminal Kali | Skrip kamus 5 password ke `/api/auth/login` (pelanggan) atau `/api/admin/login` (admin) | 110306 / 110307 | IP baru |
| S04 | Terminal Kali | Skrip daftar kredensial (email berbeda-beda) | 110402 | IP baru |
| S05 | Browser akun B | Console: buka 3 kode pesanan milik akun A | 110501 | IP baru; BUKA ban perangkat dan akun B |
| S06 | Terminal Kali | 3 checkout tanpa token Turnstile dalam 5 menit | 110603 | IP baru |
| S07 | Firefox akun uji | Console: kirim pesanan dengan kolom diskon = harga | 110702 | IP baru; BUKA ban perangkat dan akun |
| S08 | Firefox | Buka `/products?q=<script>alert('XSS-UJI')</script>` | 110800 | IP baru; BUKA ban perangkat |
| S09 | Terminal Kali | curl webhook dengan tanda tangan palsu ke kode pesanan pending (buat pesanan baru kalau yang lama sudah kedaluwarsa setelah 15 menit) | 110900 | IP baru |
| S10 | Firefox | 3 token tebakan (`openssl rand -hex 32`) di `/reset-password?token=...` | 111003 | IP baru; BUKA ban perangkat. Batas 5 permintaan reset per 10 menit per IP |

### 4.5 Yang dikirim setelah tiap skenario selesai

- Screenshot **Laporan Efektivitas** bagian Riwayat Percobaan yang memuat 10 baris skenario itu, dan bagian Rekap Per Skenario.
- Daftar run yang **tidak** TP (kalau ada), beserta jam dan dugaan penyebabnya.

---

## Tahap 5 — Pengukuran CPU dan RAM (Tabel 4.23)

Naskah: Tabel 4.23 "Pemakaian CPU dan RAM" (EC2 aplikasi dan EC2 Wazuh × diam, lalu lintas normal, pengujian) dan Subbab 3 (metode `vmstat` dan `/proc/meminfo`).

Bisa dikerjakan di sela Tahap 4. Kondisi "pengujian" sebaiknya digabung dengan salah satu run ulangan S03.

### 5.1 Arti angka yang diukur

- **CPU (%)** = 100 − kolom `id` (idle) pada `vmstat`. Diambil tiap 5 detik selama 5 menit (60 sampel), lalu dirata-rata.
- **RAM terpakai (MiB)** = `MemTotal − MemAvailable` dari `/proc/meminfo`, juga tiap 5 detik selama 5 menit. `MemAvailable` dipakai karena *cache* Linux bisa dilepas kapan saja, jadi tidak dihitung terpakai.
- EC2 App: t3.micro, 2 vCPU, 1 GiB RAM. EC2 Wazuh: t3.medium, 2 vCPU, 4 GiB RAM. RAM EC2 Wazuh tinggi sejak diam itu wajar (Wazuh Indexer memakai banyak memori).

### 5.2 Persiapan (sekali, di **kedua** EC2)

1. Buka **dua jendela terminal** di laptop, berdampingan: kiri SSH ke **EC2 App**, kanan SSH ke **EC2 Wazuh**.
2. Di **masing-masing** jendela, tempel seluruh blok ini lalu Enter:
   ```bash
   cat > ~/ukur-sumber-daya.sh <<'EOF'
   #!/usr/bin/env bash
   # Pakai: bash ~/ukur-sumber-daya.sh <kondisi> [detik]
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
3. **Uji coba 30 detik** di kedua jendela: `bash ~/ukur-sumber-daya.sh coba 30`. Hasilnya harus berupa 4 baris (mulai, CPU, RAM, selesai). Kalau muncul error, kirim pesannya.
4. Pastikan kondisi awal sama untuk semua pengukuran:
   - EC2 App: `systemctl is-active wazuh-agent` → `active`; `sudo docker compose -f ~/ecommerce-security/docker-compose.aws.yml ps` → semua `running`.
   - EC2 Wazuh: `systemctl is-active wazuh-manager wazuh-indexer wazuh-dashboard` → tiga kali `active`.
   - Tidak ada uji lain yang sedang berjalan, dan tidak ada orang lain yang membuka toko.

### 5.3 Kondisi 1 — Diam

1. Tutup semua tab toko dan dasbor admin di semua browser (dasbor admin juga menghasilkan permintaan).
2. Ketik `bash ~/ukur-sumber-daya.sh diam` di **kedua** jendela, lalu tekan Enter di keduanya hampir bersamaan (selisih < 5 detik).
3. Jangan lakukan apa pun selama 5 menit.
4. Setelah kedua jendela menampilkan baris `selesai`, **screenshot kedua jendela sekaligus**.

### 5.4 Kondisi 2 — Lalu lintas normal

1. Siapkan Firefox (atau browser lain yang tidak dibatasi) dengan akun pelanggan uji, berada di halaman beranda.
2. Jalankan `bash ~/ukur-sumber-daya.sh normal` di kedua jendela.
3. Langsung lakukan **satu pembelian SN penuh**: pilih produk → checkout → selesaikan CAPTCHA → bayar di simulator Midtrans Sandbox → tunggu halaman Pembayaran Berhasil → buka halaman pesanan.
4. Sisa waktu sampai 5 menit: buka bergantian Katalog, satu halaman produk, Cek Pesanan, FAQ, kira-kira satu halaman tiap 10–15 detik.
5. Setelah `selesai`, screenshot kedua jendela.
6. Pembelian ini **tidak** dicatat sebagai ulangan SN (SN sudah 10). Kalau mau tetap dicatat, tekan Mulai SN dan Selesai seperti biasa; tidak masalah.

### 5.5 Kondisi 3 — Pengujian

1. Siapkan terminal Kali dengan IP yang **belum diblokir** (cek dengan `checkip`) dan file `kamus.txt` S03.
2. Kalau digabung dengan ulangan S03: tekan **Mulai** di Laporan Efektivitas (S03, `ulangan N`, IP Kali).
3. Jalankan `bash ~/ukur-sumber-daya.sh pengujian` di kedua jendela.
4. Langsung jalankan di Kali skrip berikut. Skrip ini mengirim kamus S03 sekali (memicu deteksi dan blokir), lalu terus mengirim percobaan login tiap detik sampai 5 menit habis, sehingga beban serangan berlangsung sepanjang pengukuran:
   ```bash
   kirim() { curl -s -o /dev/null -w "%{http_code} " -X POST https://saladinshop.duckdns.org/api/auth/login \
     -H "Content-Type: application/json" -d "{\"email\":\"akun.uji@example.com\",\"password\":\"$1\"}"; }
   while read -r p; do kirim "$p"; done < kamus.txt; echo
   end=$((SECONDS+290)); i=0
   while [ $SECONDS -lt $end ]; do i=$((i+1)); kirim "tebakan-$i"; sleep 1; done; echo
   ```
   Lima kode pertama 403 dari aplikasi (Turnstile), lalu setelah blokir 403 dari Nginx.
5. Setelah `selesai`, screenshot kedua jendela. IP Kali sekarang diblokir 30 menit.

### 5.6 Pengulangan dan pencatatan

- Minimal **1 kali** per kondisi. Lebih baik **3 kali** per kondisi (hari atau jam berbeda), lalu dirata-rata.
- Isi tabel ini (boleh di Notepad) lalu kirim bersama screenshot:

  | Kondisi | Ulangan | Jam mulai (UTC) | CPU App (%) | RAM App (MiB) | CPU Wazuh (%) | RAM Wazuh (MiB) |
  |---|---|---|---|---|---|---|
  | Diam | 1 | | | | | |
  | Normal | 1 | | | | | |
  | Pengujian | 1 | | | | | |

- Opsional sebagai pembanding: AWS Console → EC2 → pilih instans → tab **Monitoring** → grafik **CPU utilization** pada rentang waktu yang sama. RAM tidak tersedia di sana tanpa CloudWatch Agent, jadi angka RAM tetap dari skrip.

---

## Tahap 6 — Wazuh mati untuk skenario yang tersisa (Tabel 4.19)

Naskah: Tabel 4.19 kolom "Hasil teramati saat nonaktif" baris S01, S02, S04–S09; Gambar 4.64 panel (c), (d), (k), (l).

Kerjakan **setelah Tahap 4 selesai**, dalam **satu sesi**. Langkah umum ada di `15-PANDUAN-UJI-10-SKENARIO.md` bagian "Wazuh Dimatikan".

1. **Matikan Wazuh** dan catat jamnya:
   ```bash
   # EC2 App
   sudo systemctl stop wazuh-agent && date -u
   # EC2 Wazuh
   sudo systemctl stop wazuh-manager && date -u
   ```
   Screenshot kedua perintah (seperti S03/S10 kemarin).
2. Jalankan tiap skenario **sekali**, **tanpa** menekan Mulai di Laporan Efektivitas. Yang perlu di-screenshot:

   | Skenario | Yang dilakukan | Screenshot yang dibutuhkan |
   |---|---|---|
   | S01 | Payload SQL di Firefox | Respons 400; Device & Account Ban (perangkat tetap dibatasi); halaman toko **terbuka** di Chromium tanpa VPN (IP sama) |
   | S02 | Pasang halaman tiruan (V1) | Halaman utama menampilkan halaman tiruan; Telegram tanpa pesan. **Pulihkan sebelum Wazuh dinyalakan** |
   | S04 | Skrip kredensial | Keluaran terminal (403 semua); `curl -sI https://saladinshop.duckdns.org/ \| head -1` → `200` |
   | S05 | Console akun B | 404 untuk 3 kode; halaman toko terbuka dari browser lain |
   | S06 | 3 checkout tanpa Turnstile | 403 untuk ketiganya; toko tetap 200 |
   | S07 | Console diskon 100% | 400; perangkat dan akun tetap dibatasi; toko terbuka dari browser lain |
   | S08 | `<script>` di URL | 400; perangkat tetap dibatasi; toko terbuka dari Chromium |
   | S09 | curl webhook palsu | 403; status pesanan tetap pending; toko tetap 200 |

3. Setelah semua selesai, ambil **bukti kosong** untuk rentang waktu sesi ini (cara sama dengan Tahap 1.3): Wazuh Dashboard, Telegram, IP Response.
4. **Nyalakan Wazuh**, manager dulu:
   ```bash
   # EC2 Wazuh
   sudo systemctl start wazuh-manager
   # EC2 App
   sudo systemctl start wazuh-agent
   ```
   Tunggu 1–2 menit, pastikan agent **Active** di Wazuh Dashboard.

---

## Tahap 7 — Screenshot penutup

Naskah: placeholder Subbab 4.4 (halaman Laporan Efektivitas) dan sumber angka Tabel 4.20–4.22.

1. Setelah semua ulangan selesai, buka **Laporan Efektivitas**. Screenshot **seluruh halaman** (gulir dan ambil beberapa bagian kalau perlu): kartu metrik di atas, Rekap Per Skenario, Riwayat Percobaan.
2. Kalau ada tombol **Export**, unduh hasilnya dan kirim filenya.
3. Kirim juga screenshot bagian **Latensi notifikasi** (baris kecil di bawah rekap).

---

## Tahap 8 — Bagian naskah yang ditulis setelah data masuk

Dikerjakan oleh AI/penulis setelah Tahap 1–7. Urutannya:

1. **4.2.4 Tabel 4.4**: kolom Terverifikasi dari hasil `wazuh-logtest` (Tahap 3); baris 110200–110202 merujuk ke Subbab 4.6.2.
2. **4.5**: uji pendahuluan siklus blokir dan kalimat pembekuan versi (Tahap 2).
3. ~~**Tabel 4.5**: temuan nomor 20 (`sv_did` tanpa `Secure`)~~ sudah ditulis.
4. **4.6.1–4.6.10 bagian d dan e**: tabel rekap ulangan (format Tabel 4.7: TP/serangan, Telegram, blokir, median waktu deteksi dan blokir) dan pembahasan per skenario, termasuk run yang gagal bila ada.
5. **4.6.12**: lengkapi Tabel 4.19 dan bagian d. Pembahasan.
6. **4.7**: Tabel 4.20 (deteksi per skenario), 4.21 (notifikasi, penegakan, dasbor), 4.22 (waktu), 4.23 (CPU/RAM), lalu satu paragraf yang membaca keempat tabel.
7. **4.9.1** poin 5 dan 6 (efektivitas dan nilai metrik beserta penyebutnya) dan **4.9.2** (perbandingan angka waktu deteksi dan blokir dengan Paramaputra dkk. [23], dengan catatan kondisi pengujian berbeda).
8. Opsional **4.2.1**: baris *Analyzing file* untuk `security_events.log` (EC2 App: `sudo grep 'Analyzing file' /var/ossec/logs/ossec.log | tail -n 5`).

## Tahap 9 — Penutup naskah

1. **BAB V Kesimpulan dan Saran** (belum ada di naskah):
   - Kesimpulan: satu poin per pertanyaan penelitian, memakai angka final dari Tahap 8 (sama persis dengan Bab 4).
   - Saran: diambil dari 4.9.3, yaitu pemantauan terhadap Wazuh sendiri (n8n memeriksa API manager atau alarm CloudWatch), blokir di lapisan lebih depan (AWS WAF atau Network ACL), Wazuh manager dalam *cluster*, serta pengujian dengan lalu lintas yang lebih beragam.
2. Bagian depan sesuai template kampus: halaman judul, pengesahan, abstrak (Indonesia dan Inggris), kata pengantar, daftar isi, daftar tabel, daftar gambar.
3. Pemeriksaan akhir: semua `[isi]` dan `[Sisipkan ...]` hilang (`grep -n "\[isi\|\[Sisipkan" skripsi/Naskah-Skripsi-Bab-1-4.md`), nomor tabel dan gambar urut, setiap angka di Bab 4 sama dengan di Bab V dan abstrak.
