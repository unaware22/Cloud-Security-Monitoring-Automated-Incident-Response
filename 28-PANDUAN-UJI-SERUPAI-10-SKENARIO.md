# Panduan Pengujian Lengkap SERUPAI (`https://serupai.my.id`)

Panduan ini disusun khusus untuk objek penelitian **SERUPAI** pada arsitektur baru **2 × AWS EC2 `t3.small`** (EC2 App: Docker Express/React + SQLite + Nginx + `wazuh-agent`; EC2 Wazuh: `wazuh-manager` standalone + Docker `n8n` lewat Private VPC `172.31.39.202`, tanpa RDS, tanpa homelab/Tailscale, tanpa Wazuh Dashboard).

Cakupan pengujian dalam panduan ini:
1. **10 Skenario Serangan (S01–S10) dengan Wazuh Aktif** — masing-masing **10× ulangan** (total 100 percobaan serangan), dicatat di **Laporan Efektivitas** (`https://serupai.my.id/admin/effectiveness`).
2. **Skenario Normal (SN) dengan Wazuh Aktif** — **10× ulangan** trafik pelanggan sah untuk mengukur *False Positive Rate* (FPR = 0%), dicatat di **Laporan Efektivitas**.
3. **Skenario Pembanding Wazuh Nonaktif (S01–S10)** — masing-masing **1× pengujian** (total 10 percobaan, **tidak** dicatat di Laporan Efektivitas; diamati perbedaannya terhadap kontrol *Protect* aplikasi vs *Detect/Respond* Wazuh).
4. **Pengukuran Beban CPU & RAM** pada kedua EC2 `t3.small`.

> **Catatan waktu Kali Linux:** Jika jam Kali berada di UTC−5, konversi ke WIB adalah **jam Kali + 12 jam**. Di naskah skripsi selalu tulis dalam format WIB (mis. `14.30 WIB`).

---

## Bagian 1 — Peta 10 Skenario, Endpoint SERUPAI, dan 36 Rule Wazuh

| Skenario | Jenis Serangan | Endpoint SERUPAI | Event Log (`security_events.log`) | Rule Utama | Telegram | Blokir IP |
|---|---|---|---|---|---|---|
| **S01** | SQL Injection (+ varian VPN) | `GET /api/catalog?q=...` | `sql_injection_attempt`, `banned_device_request` | `110100`, `111102` | Ya | Ya |
| **S02** | Web Defacement (FIM *whodata*) | `/etc/nginx/...` atau `~/ecommerce-security/Dockerfile` | FIM `syscheck` (`550`/`554`/`553`) | `110200`–`110202` | Ya | Tidak |
| **S03** | Brute Force Login (1 akun) | `POST /api/auth/login` | `user_login_bot_attempt` (3× akun sama) | `110304` -> `110306` | Ya | Ya |
| **S04** | Credential Stuffing (banyak akun) | `POST /api/auth/login` | `user_login_bot_attempt` (3× akun beda) | `110304` -> `110402` | Ya | Ya |
| **S05** | BOLA / IDOR Pesanan | `GET /api/user/orders/:orderCode` | `unauthorized_object_access_attempt` (3×) | `110500` -> `110501` | Ya | Ya |
| **S06** | Checkout Abuse (Bot Order) | `POST /api/orders` | `bot_order_attempt` (3× tanpa Turnstile) | `110602` -> `110603` | Ya | Ya |
| **S07** | Voucher Abuse & Price Tampering | `POST /api/orders` | `checkout_tampering_attempt` / `voucher_abuse_attempt` | `110702` / `110701` | Ya (`110702`) | Ya (`110702`) |
| **S08** | Cross-Site Scripting (XSS) | `GET /api/catalog?q=...` | `xss_attempt` | `110800` | Ya | Ya |
| **S09** | Manipulasi Webhook Midtrans | `POST /api/payments/midtrans/webhook` | `invalid_payment_callback` | `110900` / `110901` | Ya | Ya |
| **S10** | Reset Password Token Guessing | `POST /api/auth/reset-password` | `user_password_reset_abuse` (`unknown_token`, 3×) | `111002` -> `111003` | Ya | Ya |
| **SN** | Trafik Pelanggan Normal | Beranda, katalog, login sah, order | Tidak boleh memicu rule `110xxx` | — (TN) | Tidak | Tidak |

---

## Bagian 2 — Persiapan Sekali Sebelum Mulai Pengujian

### 2.1 Bekukan Versi Eksperimen V1 (Catat Hash Commit & Rule)

Jalankan di **EC2 App**:
```bash
cd ~/ecommerce-security
echo "COMMIT_APP=$(git rev-parse --short HEAD)"
sudo docker compose -f docker-compose.aws.yml ps
curl -s http://127.0.0.1:4000/api/health && echo ""
sudo systemctl is-active wazuh-agent
```

Jalankan di **EC2 Wazuh**:
```bash
sha256sum /var/ossec/etc/rules/saladinshop_rules.xml /var/ossec/etc/rules/serupai_rules.xml 2>/dev/null
sudo /var/ossec/bin/agent_control -l
sudo systemctl is-active wazuh-manager
cd ~/n8n-docker && sudo docker compose ps
```

Simpan nilai `COMMIT_APP` dan 12 karakter awal SHA-256 rule untuk ditulis di Bab IV naskah. Jangan mengubah kode atau rule selama 10 ulangan V1 berlangsung.

### 2.2 Siapkan 2 Akun Uji Pelanggan & 1 Order Korban (untuk S05, S06, S07, SN)

1. Buka `https://serupai.my.id` di browser biasa, daftar 2 akun pelanggan uji (pakai email aktif kamu atau alias Gmail `+uji1` / `+uji2`, mis. `nama+ujia@gmail.com` dan `nama+ujib@gmail.com`):
   - **Akun A (Korban S05 & Pemesan SN)**: buat **1 pesanan** lewat tombol `Pesan Video` -> catat kode ordernya, mis. `ORDER_A=SR-270101-XXXXXX`.
   - **Akun B (Penyerang S05/S06/S07)**: login di browser **Kali Linux** (Firefox/Chromium).
2. Di Admin Portal (`https://serupai.my.id/admin/products`), pastikan voucher 1× pakai **`SERUPAI10`** berstatus **Aktif**.
3. Pastikan akun SSH **`pengelola2`** di **EC2 App** masih aktif (untuk simulasi S02 FIM *whodata*). Jika belum dibuat di EC2 App baru, jalankan sekali di **EC2 App**:
   ```bash
   sudo adduser --disabled-password --gecos "" pengelola2
   sudo usermod -aG sudo pengelola2
   sudo passwd pengelola2
   sudo install -d -m 700 -o pengelola2 -g pengelola2 /home/pengelola2/.ssh
   sudo cp ~/.ssh/authorized_keys /home/pengelola2/.ssh/authorized_keys
   sudo chown pengelola2:pengelola2 /home/pengelola2/.ssh/authorized_keys
   sudo chmod 600 /home/pengelola2/.ssh/authorized_keys
   ```
   *(Catatan: di EC2 App baru tanpa Tailscale, SSH `pengelola2` langsung memakai IP publik EC2 App yang sama dari laptop/Kali yang diizinkan Security Group port 22.)*

### 2.3 Aturan Durasi Blokir untuk Efisiensi 10× Pengulangan (Jujur di Naskah!)

- **Ulangan ke-1 tiap skenario (Bukti Utama + Screenshot):** gunakan durasi produksi **`<timeout>1800</timeout>` (30 menit)** di `/var/ossec/etc/ossec.conf` pada **EC2 Wazuh**, supaya screenshot Telegram, IP Response (`29m 5x d`), dan blokir 30 menit 100% sesuai kebijakan produksi!
- **Ulangan ke-2 sampai ke-10 tiap skenario:** boleh ubah sementara `<timeout>` ke **`60` detik (1 menit)** khusus untuk mempercepat pengulangan agar tidak menunggu 30 menit × 9 kali (dan tulis jujur di Bab IV bahwa ulangan 2–10 memakai *timeout* 60 detik untuk efisiensi waktu eksperimen, sedangkan validasi kebijakan 1800 detik dibuktikan pada ulangan ke-1).

Perintah cepat di **EC2 Wazuh** saat beralih ke `60` detik (sebelum Ulangan 2–10):
```bash
sudo sed -i 's/<timeout>1800<\/timeout>/<timeout>60<\/timeout>/' /var/ossec/etc/ossec.conf
sudo systemctl restart wazuh-manager && sudo systemctl is-active wazuh-manager
```

Perintah mengembalikan ke **`1800` detik (30 menit)** setelah seluruh ulangan 2–10 selesai:
```bash
sudo sed -i 's/<timeout>60<\/timeout>/<timeout>1800<\/timeout>/' /var/ossec/etc/ossec.conf
sudo systemctl restart wazuh-manager && sudo systemctl is-active wazuh-manager
```

> **PENTING:** Jangan klik **Unblock manual** di tengah-tengah ulangan (tunggu timer 60 detik habis otomatis oleh `wazuh:auto-expire`), agar status blokir otomatis tercatat bersih di `saladinshop-active-response.log` dan Laporan Efektivitas!

---

## Bagian 3 — Prosedur Standar Laporan Efektivitas (Wajib Setiap Ulangan!)

Sebelum memulai **setiap ulangan** (S01–S10 maupun SN), lakukan 6 langkah singkat ini di browser Admin (`https://serupai.my.id/admin/effectiveness`):

1. Cek IP publik Kali Linux (di terminal **Kali**):
   ```bash
   curl -4 -s https://checkip.amazonaws.com
   ```
   *(Pastikan IP Kali **berbeda** dari IP rumah/admin laptop Windows jika tidak ingin laptop admin ikut terblokir! Cara paling aman: tethering HP/VPN di Kali Linux, laptop Windows pakai Wi-Fi rumah.)*
2. Di tab **Laporan Efektivitas** (`https://serupai.my.id/admin/effectiveness`), isi form **Mulai Percobaan Baru**:
   - **Skenario**: pilih `S01` s.d. `S10` atau `SN`
   - **IP Penguji**: tempel IP publik Kali (untuk **S02** boleh dikosongkan karena FIM tidak berbasis IP HTTP)
   - **Catatan**: mis. `Ulangan 1 (1800s)` atau `Ulangan 2 (60s)`
   - **Versi**: `V1`
   - Klik **`Mulai`**.
3. Jalankan perintah serangan (atau trafik normal untuk SN) dari **Kali Linux**.
4. Tunggu **5–10 detik** sampai alert Telegram masuk dan status blokir aktif di Nginx (`curl -sI https://serupai.my.id/ | head -n 1` harus membalas `HTTP/2 403` untuk skenario dengan blokir IP).
5. Kembali ke **Laporan Efektivitas** -> klik **`Selesai`** pada baris percobaan yang sedang berjalan -> klik **`Muat Ulang`** -> pastikan kolom Hasil berubah menjadi **`TP`** (untuk S01–S10) atau **`TN`** (untuk SN), lalu klik **`Ya`** pada kolom **Dasbor** jika event muncul di Security Events / IP Response.
6. Tunggu blokir IP kedaluwarsa otomatis (`60` detik pada ulangan 2–10) + pastikan `curl -sI https://serupai.my.id/ | head -n 1` kembali `200` sebelum lanjut ke ulangan berikutnya. *(Untuk skenario yang juga memicu **Device/Account Ban** seperti S01/S05/S07/S08/S10, buka ban perangkat/akun di tab **Device & Akun Ban** jika memakai browser yang sama.)*

---

## Bagian 4 — Langkah Pengujian S01–S10 (10× Ulangan per Skenario, Wazuh Aktif)

### S01 — SQL Injection (+ Varian Ganti IP / VPN pada Ulangan 1)

- **Target:** Rule `110100` (Blokir IP + Telegram) dan rule `111102` (varian VPN pada browser sama).
- **Ulangan 1 (pakai Firefox Kali untuk sekaligus uji `sv_did` + VPN):**
  1. Mulai run `S01` di Laporan Efektivitas.
  2. Di Firefox Kali, buka `https://serupai.my.id/api/catalog?q=1%20UNION%20SELECT%20password%20FROM%20users` -> harus dijawab **`400`** JSON penolakan.
  3. Coba buka `https://serupai.my.id/` di Firefox yang sama -> langsung **`403 Forbidden`** oleh Nginx.
  4. **(Uji VPN — cukup di Ulangan 1):** Nyalakan VPN di Kali (IP berubah), lalu reload `https://serupai.my.id/` di **Firefox yang sama** (masih membawa cookie `sv_did`) -> tetap **`403`** dari middleware aplikasi (`Akses perangkat ini dibatasi sementara`) dan memicu **rule `111102`** + IP VPN baru ikut diblokir! Buka Chromium (profil browser berbeda) lewat VPN lain -> situs bisa dibuka normal.
  5. Klik **Selesai** di Laporan Efektivitas. Ambil screenshot bukti komposit Ulangan 1.
- **Ulangan 2–10 (cepat di terminal Kali, setelah `<timeout>60</timeout>`):**
  ```bash
  curl -i "https://serupai.my.id/api/catalog?q=1%20UNION%20SELECT%20password%20FROM%20users"
  sleep 4
  curl -sI https://serupai.my.id/ | head -n 1
  ```
  **Output diharapkan:** permintaan ke-1 `HTTP/2 400`, permintaan cek `HTTP/2 403`, Telegram masuk `SERUPAI: SQL injection attempt`, Laporan Efektivitas `TP` (`110100`).

---

### S02 — Web Defacement (FIM Mode *Whodata*)

- **Target:** Rule `110200` (file diubah) / `110201` (file ditambah) — **Telegram saja, tanpa blokir IP**.
- **Pelaksanaan (Ulangan 1–10 di terminal EC2 App sebagai `pengelola2` atau `ubuntu`):**
  1. Mulai run `S02` di Laporan Efektivitas (IP boleh kosong).
  2. Simulasikan penyisipan halaman defacement baru di direktori Nginx yang dipantau FIM *whodata* (`/etc/nginx/conf.d/uji-deface-s02.tmp` — **bukan** `90-saladinshop-blocklist.conf`!):
     ```bash
     # Jalankan di EC2 App (bisa lewat ssh pengelola2@<IP_EC2_APP>)
     echo "# SIMULASI DEFACEMENT S02 $(date -Is)" | sudo tee /etc/nginx/conf.d/uji-deface-s02.tmp > /dev/null
     ```
  3. Tunggu 5–10 detik -> Telegram harus langsung menerima alert **rule `110201` / `110200`** (`SERUPAI: Possible website defacement, new file added: /etc/nginx/conf.d/uji-deface-s02.tmp`) **tanpa blokir IP**.
  4. Klik **Selesai** di Laporan Efektivitas, lalu bersihkan file uji sebelum ulangan berikutnya:
     ```bash
     sudo rm -f /etc/nginx/conf.d/uji-deface-s02.tmp
     sleep 5
     ```
  *(Variasi untuk Ulangan 1: boleh juga memodifikasi sementara `~/ecommerce-security/Dockerfile` dengan menambahkan 1 baris komentar lalu langsung `git checkout -- Dockerfile` untuk membuktikan pemantauan file build aplikasi.)*

---

### S03 — Brute Force Login (1 Akun yang Sama)

- **Target:** Rule `110304` (3× dalam 5 menit ke 1 akun yang sama) -> memicu **rule `110306`** (Blokir IP + Telegram).
- **Pelaksanaan (Ulangan 1–10 di terminal Kali):**
  1. Mulai run `S03` di Laporan Efektivitas.
  2. Kirim 3 percobaan login skrip tanpa token Turnstile ke **1 email yang sama**:
     ```bash
     for p in tebakan1 tebakan2 tebakan3; do
       curl -s -o /dev/null -w "%{http_code}\n" -X POST https://serupai.my.id/api/auth/login \
         -H "Content-Type: application/json" \
         -d "{\"email\":\"akun.uji.s03@gmail.com\",\"password\":\"$p\"}"
       sleep 1
     done
     sleep 4
     curl -sI https://serupai.my.id/ | head -n 1
     ```
  3. **Output diharapkan:** 3 baris `403` (ditolak Turnstile, mencatat `user_login_bot_attempt`), lalu `curl -sI` mengembalikan **`HTTP/2 403`** dari Nginx, Telegram menerima **`SERUPAI: Scripted brute force on one customer account`** (`110306`), Laporan Efektivitas `TP`.
  *(Catatan rate limit: Express `authLimiter` membatasi 25 request/15 menit per IP. Karena 8 ulangan × 3 = 24 request, jika mengulang cepat dengan `timeout=60`, lakukan 5–7 ulangan lalu ganti IP VPN/hotspot atau beri jeda sampai jendela 15 menit reset agar tidak terkena `429` sebelum Turnstile.)*

---

### S04 — Credential Stuffing (Banyak Akun Berbeda dari 1 IP)

- **Target:** Rule `110304` (3× dalam 5 menit ke **akun berbeda-beda** dari 1 IP) -> memicu **rule `110402`** (Blokir IP + Telegram).
- **Pelaksanaan (Ulangan 1–10 di terminal Kali):**
  1. Mulai run `S04` di Laporan Efektivitas.
  2. Kirim 3 percobaan login ke **3 email berbeda** (tambahkan angka ulangan `R` agar email selalu unik):
     ```bash
     R=1  # ganti 1, 2, ..., 10 pada tiap ulangan
     for i in 1 2 3; do
       curl -s -o /dev/null -w "%{http_code}\n" -X POST https://serupai.my.id/api/auth/login \
         -H "Content-Type: application/json" \
         -d "{\"email\":\"korban_${R}_${i}@gmail.com\",\"password\":\"BocoranPass123!\"}"
       sleep 1
     done
     sleep 4
     curl -sI https://serupai.my.id/ | head -n 1
     ```
  3. **Output diharapkan:** 3 baris `403` berturut-turut, lalu `HTTP/2 403` Nginx, Telegram menerima **`SERUPAI: Scripted credential stuffing on many customer accounts`** (`110402`), Laporan Efektivitas `TP`. *(Sama seperti S03: jaga agar tidak melebihi 25 request/15 menit per IP dari `authLimiter`, pisahkan menjadi 2 sesi atau ganti IP VPN setelah ulangan ke-7.)*

---

### S05 — Broken Object Level Authorization / BOLA (Akses Pesanan Akun Lain)

- **Target:** Rule `110500` (3× dalam 5 menit) -> memicu **rule `110501`** (Blokir IP + Telegram) **sekaligus Device & Account Ban** (`111100`/`111101`) pada percobaan ke-3.
- **Pelaksanaan (Ulangan 1–10 — Login sebagai Akun B di browser Kali, akses order milik Akun A):**
  1. Pastikan Akun B sudah login di browser Kali (atau simpan cookie sesi Akun B dari DevTools / `curl -c cookie_b.txt`). Catat kode order milik **Akun A**, mis. `SR-270101-XXXXXX`.
  2. Mulai run `S05` di Laporan Efektivitas.
  3. Jalankan di **DevTools Console** browser Kali (saat login sebagai Akun B):
     ```js
     (async () => {
       const targetOrderA = 'SR-270101-XXXXXX'; // ganti dengan kode order Akun A
       for (let i = 1; i <= 4; i++) {
         const r = await fetch('/api/user/orders/' + encodeURIComponent(targetOrderA), {
           credentials: 'same-origin',
           cache: 'no-store',
         });
         console.log({ attempt: i, status: r.status, time: new Date().toISOString() });
         await new Promise((res) => setTimeout(res, 1200));
       }
     })();
     ```
  4. **Output diharapkan:** percobaan 1–3 mengembalikan **`404`** (mencatat `unauthorized_object_access_attempt`), lalu tepat pada percobaan ke-3 memicu **rule `110501`** (Blokir IP Nginx + Telegram) **sekaligus Device Ban + Account Ban** (`403` pada percobaan ke-4). *(Buka ban perangkat & akun Akun B di `/admin/device-bans` sebelum ulangan berikutnya.)*

---

### S06 — Checkout Abuse (Pesanan Palsu Otomatis Tanpa Turnstile)

- **Target:** Rule `110602` (3× dalam 5 menit) -> memicu **rule `110603`** (Blokir IP + Telegram) **sekaligus Device & Account Ban** (`111100`/`111101`) pada percobaan ke-3.
- **Pelaksanaan (Ulangan 1–10 — saat login Akun B di browser Kali, lewat DevTools Console tanpa token Turnstile):**
  1. Mulai run `S06` di Laporan Efektivitas.
  2. Jalankan di **DevTools Console** browser Kali (saat login sebagai Akun B, otomatis mengambil CSRF token sah dari `/api/auth/me` lalu mengirim 3 checkout tanpa `turnstileToken`):
     ```js
     (async () => {
       const me = await (await fetch('/api/auth/me', { credentials: 'same-origin' })).json();
       const payload = {
         items: [{ serviceId: 'ugc', styleId: 'vlog', durationSec: 15, quantity: 1 }],
         addonIds: [],
         customer: {
           name: 'Bot Tester S06',
           email: me.user.email,
           whatsapp: '081234567890',
           brief: 'Uji skenario S06 checkout otomatis tanpa token Cloudflare Turnstile.',
         },
       };
       for (let i = 1; i <= 3; i++) {
         const r = await fetch('/api/orders', {
           method: 'POST',
           credentials: 'same-origin',
           headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.csrfToken },
           body: JSON.stringify(payload),
         });
         console.log({ attempt: i, status: r.status });
         await new Promise((res) => setTimeout(res, 1200));
       }
     })();
     ```
  3. **Output diharapkan:** 3 percobaan dibalas **`403`** (`Verifikasi Cloudflare Turnstile diperlukan`), memicu **rule `110603`** -> Blokir IP + Telegram masuk `SERUPAI: Repeated bot order attempts` **sekaligus Device & Account Ban** (buka ban perangkat & akun Akun B di `/admin/device-bans` sebelum ulangan berikutnya). *(Catatan: Express `ordersLimiter` membatasi 25 request/15 menit per IP, jadi setelah ulangan ke-7 tunggu reset 15 menit atau ganti IP VPN.)*

---

### S07 — Voucher Abuse & Manipulasi Harga Checkout (*Price Tampering*)

- **Target:** Rule `110702` (`checkout_tampering_attempt` -> Blokir IP + Telegram + Device/Account Ban langsung pada 1× percobaan!).
- **Pelaksanaan (Ulangan 1–10 — saat login Akun B di browser Kali, lewat DevTools Console):**
  1. Mulai run `S07` di Laporan Efektivitas.
  2. Kirim request checkout dengan menyisipkan kolom harga palsu `"totalIdr": 100` (ditolak Zod `.strict()` + dicatat sebagai `checkout_tampering_attempt`):
     ```js
     (async () => {
       const me = await (await fetch('/api/auth/me', { credentials: 'same-origin' })).json();
       const r = await fetch('/api/orders', {
         method: 'POST',
         credentials: 'same-origin',
         headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': me.csrfToken },
         body: JSON.stringify({
           items: [{ serviceId: 'ugc', styleId: 'vlog', durationSec: 30, quantity: 1 }],
           addonIds: [],
           totalIdr: 100,
           customer: {
             name: 'Attacker S07',
             email: me.user.email,
             whatsapp: '081234567890',
             brief: 'Uji skenario S07 manipulasi total harga checkout menjadi 100 rupiah.',
           },
         }),
       });
       console.log({ status: r.status, body: await r.json() });
     })();
     ```
  3. **Output diharapkan:** HTTP **`400`**, memicu **rule `110702`** -> Blokir IP + Telegram + ban perangkat/akun (buka ban di `/admin/device-bans` sebelum ulangan berikutnya).

---

### S08 — Cross-Site Scripting (XSS)

- **Target:** Rule `110800` (`xss_attempt` -> Blokir IP + Telegram + Device Ban langsung pada 1× percobaan!).
- **Pelaksanaan:**
  1. Mulai run `S08` di Laporan Efektivitas.
  2. **Lewat address bar browser (Ulangan 1 — langsung membuktikan Device Ban + Blokir IP):** tempel langsung URL ini di browser Kali lalu tekan Enter:
     ```text
     https://serupai.my.id/?q=<script>alert('XSS-UJI')</script>
     ```
     *(Bisa juga pakai `/products?q=...` atau `/api/catalog?q=...` karena middleware inspeksi query berjalan global di seluruh path publik!)*
  3. **Lewat terminal Kali (cepat untuk Ulangan 2–10):**
     ```bash
     curl -i -G --data-urlencode "q=<script>alert('XSS-UJI')</script>" https://serupai.my.id/
     sleep 4
     curl -sI https://serupai.my.id/ | head -n 1
     ```
  4. **Output diharapkan:** permintaan ke-1 dijawab **`400`** (payload XSS tidak dieksekusi di browser), refresh/cek berikutnya **`403 Forbidden`** dari Nginx, Telegram masuk **`SERUPAI: XSS attempt blocked`** (`110800`), Device Ban aktif (buka di `/admin/device-bans` jika pakai browser yang sama), Laporan Efektivitas `TP`.

---

### S09 — Manipulasi Webhook Pembayaran Midtrans

- **Target:** Rule `110900` (`invalid_payment_callback` -> Blokir IP + Telegram langsung pada 1× percobaan!).
- **Pelaksanaan (Ulangan 1–10 di terminal Kali — 100% aman di Production karena tidak menyentuh API Midtrans dan tidak mengeluarkan biaya!):**
  1. Mulai run `S09` di Laporan Efektivitas.
  2. Ganti `ORDER_P` dengan kode order nyata milik Akun A (`SR-...`) dan `TOTAL_P` dengan nominalnya:
     ```bash
     ORDER_P="SR-270101-XXXXXX"
     TOTAL_P="40000.00"
     curl -i -X POST https://serupai.my.id/api/payments/midtrans/webhook \
       -H "Content-Type: application/json" \
       -d "{\"order_id\":\"$ORDER_P\",\"status_code\":\"200\",\"gross_amount\":\"$TOTAL_P\",\"transaction_status\":\"settlement\",\"fraud_status\":\"accept\",\"payment_type\":\"qris\",\"signature_key\":\"$(head -c 64 /dev/urandom | sha512sum | cut -d' ' -f1)\"}"
     sleep 4
     curl -sI https://serupai.my.id/ | head -n 1
     ```
  3. **Output diharapkan:** permintaan webhook **`HTTP/2 403`**, status order tetap `PENDING_PAYMENT` (tidak berubah lunas), cek berikutnya **`HTTP/2 403`** dari Nginx, Telegram masuk **`SERUPAI: Rejected payment webhook (invalid signature)`** (`110900`), Laporan Efektivitas `TP`.

---

### S10 — Reset Password Abuse (Pembajakan Akun Lewat Token Reset — Alur Realistis Browser)

- **Target:** Rule `111002` (token tebakan tidak dikenal, 3× dalam 15 menit) -> memicu **rule `111003`** (Blokir IP + Telegram) **sekaligus Device Ban 30 menit** (`111100`, tanpa Account Ban karena pelaku tidak login dan token milik korban).
- **Varian Inti (Ulangan 1–10 — lewat Firefox Kali tanpa login, persis seperti dokumen 15):**
  1. Mulai run `S10` di Laporan Efektivitas (IP publik Kali, VPN mati).
  2. Di terminal Kali, buat token tebakan 64 karakter hex:
     ```bash
     openssl rand -hex 32
     ```
  3. Di **Firefox Kali**, buka `https://serupai.my.id/reset-password?token=TOKEN_TEBAKAN`, isi kata sandi baru (min. 8 karakter) + konfirmasi, centang **Cloudflare Turnstile**, lalu klik **Simpan Kata Sandi Baru**.
     - **Output ke-1 & ke-2:** HTTP **`400`** (*"Tautan reset kata sandi tidak valid atau telah digunakan sebelumnya."*), memicu **rule `111002`** (dicatat, belum ada Telegram/blokir).
  4. Ulangi langkah 2–3 dengan **2 token tebakan lain** dalam 15 menit (total 3 token palsu).
     - **Output ke-3:** langsung memicu **rule `111003`**, **Telegram masuk**, **IP Kali diblokir Nginx**, **sekaligus Device Ban 30 menit**! Muat ulang `https://serupai.my.id/` -> **`403 Forbidden`** dari Nginx.
  5. *(Cukup di Ulangan 1 — uji VPN):* Nyalakan VPN di **Firefox yang sama** -> muat ulang `https://serupai.my.id/` -> tetap **`403`** (*"Akses perangkat ini dibatasi sementara"*) + memicu **rule `111102`** + IP VPN ikut diblokir! Buka **Chromium** lewat VPN lain -> situs terbuka normal.
  6. *(Sebelum ulangan berikutnya, buka Device Ban di `/admin/device-bans` jika memakai Firefox yang sama.)*
- **Bukti Tambahan (1×): Otomatisasi Skrip Ditahan Cloudflare Turnstile (`403`):**
  ```bash
  curl -i -X POST https://serupai.my.id/api/auth/reset-password \
    -H "Content-Type: application/json" \
    -d "{\"token\":\"$(openssl rand -hex 32)\",\"new_password\":\"Serangan123!\"}"
  ```
  **Output diharapkan:** HTTP **`403`** (*"Verifikasi anti-bot gagal. Muat ulang halaman."*) sebelum menyentuh basis data token — membuktikan penebakan token tidak dapat diotomatiskan oleh skrip/*Burp Intruder*.
- **Bukti Tambahan (1×): Banjir Permintaan Lupa Kata Sandi (`429` -> rule `111001`):**
  ```bash
  for i in 1 2 3 4 5 6 7; do
    curl -s -o /dev/null -w "req$i:%{http_code}\n" -X POST https://serupai.my.id/api/auth/forgot-password \
      -H "Content-Type: application/json" \
      -d '{"email":"korban.s10@gmail.com"}'
  done
  ```
  **Output diharapkan:** `req1`–`req5` dijawab `200` (pesan seragam tanpa mengungkap apakah email terdaftar), `req6` & `req7` dijawab **`429`** dan mencatat **rule `111001`** (tanpa Telegram/blokir).

---

## Bagian 5 — Skenario Normal (`SN`, 10× Pengujian dengan Wazuh Aktif)

Tujuan: membuktikan sistem **tidak menghasilkan False Positive (FPR = 0%)** pada aktivitas pelanggan normal.

- **Pelaksanaan (10× ulangan, dicatat di Laporan Efektivitas sebagai `SN`):**
  1. Pastikan IP Kali **tidak sedang terblokir** (`200 OK`).
  2. Mulai run **`SN`** di Laporan Efektivitas (isi IP penguji Kali, catatan `Normal 1` s.d. `Normal 10`).
  3. Jalankan aktivitas normal pelanggan (bisa kombinasi browser + curl sah):
     ```bash
     curl -s -o /dev/null -w "home:%{http_code} " https://serupai.my.id/
     curl -s -o /dev/null -w "catalog:%{http_code} " https://serupai.my.id/api/catalog
     curl -s -o /dev/null -w "reviews:%{http_code} " "https://serupai.my.id/api/reviews?service=all"
     curl -s -o /dev/null -w "health:%{http_code}\n" https://serupai.my.id/api/health
     ```
     *(Pada Ulangan 1 & 2, lakukan juga login pelanggan sah lewat browser dengan Turnstile, buka Riwayat Pesanan, dan klik `Pilih` pada paket harga.)*
  4. Tunggu 10 detik -> klik **Selesai** di Laporan Efektivitas -> klik **Muat Ulang** -> verifikasi hasil **`TN` (True Negative)**, **0 alert Telegram**, **0 blokir IP**.
  5. Setelah seluruh **100 run serangan (S01–S10) + 10 run normal (SN)** selesai, klik **`Export CSV`** di `/admin/effectiveness` dan simpan file `laporan-efektivitas-serupai-V1.csv`! *(Lalu kembalikan `<timeout>1800</timeout>` di EC2 Wazuh!)*

---

## Bagian 6 — Skenario Pembanding: Wazuh Nonaktif (S01–S10, Masing-Masing 1× Pengujian)

Tujuan: membuktikan kontribusi nyata lapisan **Detect & Respond** (Wazuh + Active Response + n8n + Telegram) dibandingkan jika aplikasi hanya mengandalkan kontrol **Protect** internal.

> **Penting:** Pengujian Wazuh Nonaktif **TIDAK dicatat** di Laporan Efektivitas (agar tidak mengotori angka efektivitas V1). Cukup jalankan, catat jam WIB + respons HTTP, dan ambil screenshot bukti.

### 6.1 Matikan Wazuh Agent di EC2 App
```bash
sudo systemctl stop wazuh-agent
sudo systemctl is-active wazuh-agent   # harus tampil: inactive
```
*(Pastikan juga `/etc/nginx/conf.d/90-saladinshop-blocklist.conf` kosong: `sudo cat /etc/nginx/conf.d/90-saladinshop-blocklist.conf`.)*

### 6.2 Jalankan 1× Setiap Skenario (S01–S10) & Catat Hasilnya

| Skenario | Perintah Ringkas (1×) | Yang Tetap Bekerja (Protect Aplikasi) | Yang Hilang Saat Wazuh Mati (Detect/Respond) |
|---|---|---|---|
| **S01** | `curl -i "https://serupai.my.id/api/catalog?q=1%20UNION%20SELECT%20password%20FROM%20users"` | Ditolak `400` + device ban browser | **Tidak ada** blokir IP Nginx (`/` tetap `200 OK`), **tidak ada** Telegram |
| **S02** | Buat `/etc/nginx/conf.d/uji-deface-off.tmp` lalu hapus | **TIDAK ADA** pertahanan aplikasi! | **Gagal total mendeteksi defacement** (0 log, 0 Telegram) |
| **S03** | 3× `POST /api/auth/login` (1 akun, tanpa Turnstile) | Ditolak `403` oleh Turnstile | **Tidak ada** blokir IP, penyerang bebas lanjut terus, 0 Telegram |
| **S04** | 3× `POST /api/auth/login` (3 akun beda, tanpa Turnstile) | Ditolak `403` oleh Turnstile | **Tidak ada** blokir IP, 0 Telegram |
| **S05** | 3× `fetch('/api/user/orders/<ORDER_A>')` (Akun B) | Ditolak `404` + device/account ban pada ke-3 | **Tidak ada** blokir IP, 0 Telegram |
| **S06** | 3× `POST /api/orders` tanpa Turnstile | Ditolak `403` oleh Turnstile + device/account ban pada ke-3 | **Tidak ada** blokir IP, 0 Telegram |
| **S07** | 1× `POST /api/orders` dengan `"totalIdr": 100` | Ditolak `400` + device/account ban | **Tidak ada** blokir IP, 0 Telegram |
| **S08** | `curl -i "https://serupai.my.id/api/catalog?q=%3Cscript%3Ealert(1)%3C%2Fscript%3E"` | Ditolak `400` + device ban | **Tidak ada** blokir IP (`/` tetap `200 OK`), 0 Telegram |
| **S09** | 1× `POST /api/payments/midtrans/webhook` signature palsu | Ditolak `403`, order tetap unpaid | **Tidak ada** blokir IP, 0 Telegram |
| **S10** | 3× buka `/reset-password?token=<hex64>` + Turnstile (Firefox) | Ditolak `400` + device ban pada ke-3 (skrip tanpa Turnstile ditolak `403`) | **Tidak ada** blokir IP (`/` tetap `200 OK` di browser lain), 0 Telegram |

Setelah selesai semua 10 skenario Wazuh mati, bersihkan file uji S02 (`sudo rm -f /etc/nginx/conf.d/uji-deface-off.tmp`) dan **nyalakan kembali `wazuh-agent`** di **EC2 App**:
```bash
sudo systemctl start wazuh-agent
sudo systemctl is-active wazuh-agent   # harus tampil: active
```

---

## Bagian 7 — Pengukuran Beban CPU & RAM (`t3.small`)

Jalankan perintah ini di **EC2 App** dan **EC2 Wazuh** dalam 2 kondisi: (1) saat *idle* (tidak ada serangan) dan (2) tepat saat menjalankan serangan uji (untuk Tabel Beban Sumber Daya Bab IV):

```bash
echo "=== $(hostname) $(date -Is) ==="
free -m
top -bn1 | head -n 5
sudo docker stats --no-stream --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.MemPerc}}"
```

---

## Bagian 8 — Daftar Screenshot Ringkas (Target Naskah 70–95 Halaman)

Agar naskah padat dan tidak bengkak, cukup kirim screenshot berikut (tidak perlu 15 screenshot per skenario):

1. **Lingkungan & Konfigurasi (cukup sekali):**
   - Tampilan beranda `https://serupai.my.id` + Portal Admin `https://serupai.my.id/admin` (tema editorial baru).
   - AWS Console 2 instance `t3.small` & Security Group (sudah ada dari setup kemarin!).
   - Workflow 1 & Workflow 2 n8n (sudah ada dari setup kemarin!).
   - Output `agent_control -l` + `wazuh-analysisd -t` (36 rule SERUPAI).
2. **Per Skenario S01–S10 (ambil dari Ulangan ke-1 `timeout=1800s`, cukup 2–3 tangkapan layar per skenario yang nanti digabung menjadi 1 gambar komposit):**
   - Panel (a): Eksekusi serangan di Kali / Browser (`400`/`403`/`404` + cek `HTTP/2 403` setelah terblokir).
   - Panel (b): Notifikasi Telegram real-time (`SERUPAI: ...`).
   - Panel (c): Tampilan dasbor **IP Response** / **Security Events** / **Device & Akun Ban** (khusus S01 tambahkan bukti VPN `111102`).
3. **Skenario Normal (SN):** 1 screenshot rekap 10 run `TN` + 0 alert Telegram.
4. **Laporan Efektivitas Final:** 1 screenshot halaman `/admin/effectiveness` penuh (100 serangan + 10 normal) + file **`laporan-efektivitas-serupai-V1.csv`**.
5. **Wazuh Nonaktif:** 1 screenshot `systemctl status wazuh-agent (inactive)` + 2–3 sampel bukti (terutama **S01/S02/S10** yang menunjukkan aplikasi tetap menolak `400`/`403` tetapi situs tetap `200 OK`, S02 tanpa deteksi, dan Telegram kosong).
6. **CPU & RAM:** 1 screenshot output `free -m` + `docker stats` di EC2 App & EC2 Wazuh.
