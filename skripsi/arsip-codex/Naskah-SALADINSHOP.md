# BAB I. PENDAHULUAN

## 1.1 Latar Belakang Masalah

Pada toko produk digital, satu permintaan web dapat menentukan siapa yang berhak membaca pesanan atau menerima barang. Apabila informasi pesanan diberikan kepada akun yang keliru, kerugian terjadi pada saat data ditampilkan. Sebaliknya, satu pelanggan yang salah mengetik kata sandi belum memberi alasan yang cukup untuk menghentikan akses seluruh pengguna di jaringan yang sama. Kedua contoh tersebut menunjukkan persoalan yang dihadapi administrator. Ia perlu mengetahui operasi yang sedang dilindungi, tindakan yang diambil sistem, dan dampak tindakan itu terhadap pelanggan.

Dalam data ritel yang dihimpun Verizon pada 2025, terdapat 837 insiden, termasuk 419 kasus dengan pengungkapan data yang terkonfirmasi. Intrusi sistem, rekayasa sosial, dan serangan dasar terhadap aplikasi web secara bersama-sama mencakup 93% pelanggaran pada sektor tersebut [1]. Pada kumpulan data lintas industri tahun 2026, eksploitasi kerentanan menyumbang 31% jalur akses awal yang dilaporkan [2]. Kedua angka berasal dari populasi yang berbeda. Keduanya memberi konteks risiko, sedangkan pilihan pengujian pada penelitian ini diturunkan dari fungsi yang benar-benar tersedia di toko. Laporan industri pembayaran juga menempatkan penyalahgunaan kebijakan oleh pelanggan sebagai persoalan bagi pedagang daring [3]. Pada SALADINSHOP, persoalan serupa dapat dipelajari melalui batas pesanan yang belum dibayar dan aturan penggunaan voucher, tanpa memakai transaksi uang sungguhan.

Penggabungan Wazuh, respons otomatis, dan Telegram telah dibuktikan pada pengujian brute force oleh Farrel, Mardianto, dan Qamar [4]. Pedoman penanganan insiden NIST juga mengaitkan kemampuan mendeteksi, merespons, dan memulihkan layanan dengan pengelolaan risiko [5]. Pada aplikasi transaksi, masih ada pertanyaan praktis setelah sebuah peringatan terbit. Apakah pesanan tetap terlindungi? Apakah pemblokiran benar-benar berlaku? Apakah administrator melihat keadaan yang sama dengan server? Notifikasi dapat terkirim ketika penerapan blokir gagal. Demikian pula, halaman dapat menampilkan penolakan karena pembatas laju aplikasi meskipun alamat IP belum masuk ke daftar blokir Nginx.

Penelitian ini mengambil SALADINSHOP sebagai lingkungan untuk merancang dan menilai pertahanan tersebut. Aplikasi mengeluarkan catatan keamanan yang memuat konteks operasi. Wazuh mencocokkan aturan terhadap catatan itu, sedangkan n8n membawa peringatan dan hasil tindakan ke kanal yang digunakan administrator. Untuk kejadian tertentu, aplikasi juga memeriksa referensi profil browser dan akun. Keberhasilan dinilai dengan menelusuri satu percobaan dari permintaan awal sampai hasil yang dapat diperiksa, termasuk saat alamat IP profil uji berubah.

## 1.2 Rumusan Masalah

Informasi yang diperlukan untuk menangani satu kejadian tersebar di aplikasi, Wazuh, Nginx, dan workflow notifikasi. Administrator membutuhkan cara untuk membedakan permintaan yang ditolak, peringatan yang terbit, perintah yang baru dikirim, dan pembatasan yang sudah berlaku. Selain itu, alamat IP dapat berubah atau digunakan bersama. Diperlukan dasar untuk menentukan kapan respons cukup berupa penolakan satu operasi dan kapan pembatasan terhadap IP, profil, atau akun layak diterapkan. Efektivitas keputusan tersebut perlu diperiksa terhadap aktivitas uji dan aktivitas pelanggan yang sah.

## 1.3 Pertanyaan Penelitian

1. Bagaimana merancang aliran data dan antarmuka administrator agar kejadian, tindakan, dan hasil pemulihan dapat ditelusuri pada lingkungan AWS dan homelab?
2. Bagaimana aturan aplikasi dan Wazuh menghasilkan respons yang sesuai pada sepuluh kelompok skenario, termasuk kondisi perubahan IP pada profil browser yang sama?
3. Seberapa efektif sistem dalam mendeteksi skenario, memberi notifikasi, membatasi akses sesuai kebijakan, dan menyajikan status yang benar kepada administrator? Berapa waktu deteksi, waktu respons, dan proporsi kesalahan pada data uji berlabel?

## 1.4 Tujuan Penelitian

Penelitian ini bertujuan merancang, mengimplementasikan, dan mengevaluasi sistem monitoring keamanan serta respons insiden pada SALADINSHOP dengan menghubungkan bukti dari aplikasi, Wazuh, dan n8n ke dashboard administrator, lalu mengukur hasil pertahanannya melalui sepuluh kelompok skenario dan kontrol aktivitas normal.

## 1.5 Manfaat Penelitian

Bagi administrator toko, penelitian ini menyediakan cara memeriksa alasan suatu akses dibatasi, memantau tindakan yang masih menunggu konfirmasi, serta menelusuri pemulihan akses. Bagi peneliti keamanan, hasilnya menyediakan contoh pengukuran yang memisahkan penolakan oleh aplikasi, deteksi oleh SIEM, dan keberhasilan tindakan pada server. Pemisahan ini memungkinkan peneliti lain mengulang suatu kasus dan menemukan komponen yang perlu diperbaiki ketika hasil antarlapisan berbeda.

## 1.6 Batasan Masalah

1. Objek penelitian adalah sistem pertahanan SALADINSHOP milik peneliti. Lingkungan meliputi aplikasi web pada EC2, RDS PostgreSQL privat, EC2 Wazuh, serta n8n di homelab. Pengujian transaksi menggunakan data sintetis dan Midtrans Sandbox.
2. Evaluasi mencakup sepuluh kelompok skenario dan aktivitas normal pada konfigurasi yang dicatat. Identitas profil dibatasi pada cookie sah yang dikirim ke situs. Hasil hanya berlaku untuk jalur aplikasi, periode, identitas uji, dan konfigurasi yang diamati.

# BAB II. TINJAUAN PUSTAKA

## 2.1 Landasan Teori

### 2.1.1 Pemantauan dan respons insiden

Sistem pengelolaan informasi dan kejadian keamanan atau SIEM mengumpulkan catatan dari beberapa sumber dan menerapkan aturan untuk menghasilkan peringatan. Dalam penelitian Farrel dkk., waktu sampai deteksi dan waktu sampai mitigasi diukur secara terpisah [4]. Pemisahan tersebut penting ketika ada lebih dari satu pelaksana. Agent dapat mengirim log dengan benar meskipun aturan manager tidak cocok. Manager juga dapat menghasilkan alert walaupun proses yang seharusnya mengubah konfigurasi server mengalami kegagalan.

Penanganan insiden mencakup pemulihan serta pembelajaran dari hasil penanganan [5]. Adnyana dkk. memperlihatkan bagaimana webhook dan n8n menerjemahkan alert Wazuh menjadi notifikasi Telegram [6]. Dalam penelitian ini pesan berfungsi untuk menarik perhatian administrator. Bukti hasil diambil dari sumber yang menjalankan tindakan. Contohnya adalah catatan respons Nginx untuk suatu IP dan catatan aplikasi saat penalti profil masih aktif.

### 2.1.2 Identitas, otorisasi, dan penyalahgunaan alur transaksi

Autentikasi menetapkan akun yang sedang menggunakan aplikasi. Otorisasi memutuskan apakah akun itu berhak melakukan operasi tertentu pada objek tertentu. OWASP menggolongkan kegagalan pemeriksaan hak per objek sebagai Broken Object Level Authorization atau BOLA [7]. Kode pesanan mengidentifikasi objek. Server masih harus mencocokkan pemiliknya ketika akun meminta detail atau perubahan status. Pada proses pembayaran, keputusan yang sebanding adalah memastikan bahwa pemberitahuan pembayaran sah dan nominalnya sesuai dengan pesanan.

Pembatasan laju memberi jeda ketika terjadi percobaan autentikasi berulang. NIST membahas pembatasan ini serta potensi penguncian yang merugikan pengguna sah [8]. Penelitian membedakan rangkaian kegagalan pada satu akun dengan rangkaian yang menyasar beberapa akun. Pola kedua dipakai sebagai indikator percobaan credential stuffing. Log kegagalan sendiri tidak memberikan informasi apakah kata sandi tersebut benar-benar berasal dari kebocoran data.

### 2.1.3 Identitas jaringan dan profil browser

Alamat IP adalah atribut koneksi yang terlihat oleh server. Dua pengguna dapat berbagi alamat keluar yang sama, dan satu profil browser dapat mengakses toko melalui dua jaringan berbeda. Untuk mempertahankan keterkaitan antarpermintaan, aplikasi penelitian menerbitkan cookie sv_did berisi UUID acak dan tanda tangan HMAC-SHA256. Ketika cookie diterima kembali, aplikasi memeriksa tanda tangannya. Untuk pencatatan, aplikasi menghitung SHA-256 dari teks ref: diikuti UUID, kemudian menampilkan 12 digit heksadesimal pertama sebagai device_ref. Pemendekan membantu pencocokan pada dashboard. Pemeriksaan keabsahan tetap menggunakan tanda tangan cookie lengkap.

Referensi yang cocok membantu menjelaskan bahwa beberapa permintaan membawa identitas profil yang sama. Kekuatan bukti itu terbatas pada konteks penyimpanan cookie dan domain situs. User-Agent hanya dipakai sebagai keterangan pendukung. Identifikasi orang, nomor perangkat, serta jaringan Wi-Fi asal berada di luar jangkauan pengukuran. Untuk pengguna yang masuk, aplikasi juga dapat menghubungkan peristiwa dengan akun melalui sesi yang diverifikasi.

### 2.1.4 Durasi pembatasan dan pemulihan

Pemilihan durasi melibatkan dua kepentingan. Respons harus cukup lama agar suatu rangkaian permintaan dapat dihentikan, tetapi cukup terbatas agar pengguna sah dapat kembali mengakses layanan setelah salah deteksi. PCI DSS v4.0.1 butir 8.3.4 menggunakan 30 menit atau konfirmasi identitas sebagai ketentuan pemulihan penguncian ID pengguna dalam ruang lingkup persyaratan tersebut [9]. Penelitian menggunakan angka itu sebagai pembanding. Penerapannya untuk profil pelanggan atau IP merupakan kebijakan eksperimen. Nilai terbaik untuk toko belum dapat ditentukan tanpa membandingkan durasi dan dampaknya terhadap pengguna sah. Bukti pemulihan mencakup status akses sesudah waktu kedaluwarsa dan kesesuaiannya dengan tampilan admin.

## 2.2 State of the Art

Tabel 2.1. Perbandingan enam penelitian dengan pertanyaan yang diteliti pada SALADINSHOP.

| Penelitian | Apa yang diteliti | Pertanyaan lanjutan pada penelitian ini |
|---|---|---|
| Farrel dkk. (2024) [4] | Deteksi brute force pada sistem informasi, Active Response, Telegram, serta waktu deteksi dan mitigasi. | Apakah konteks satu akun dan banyak akun dapat dibedakan serta hasil blokir dapat dikonfirmasi pada antarmuka toko? |
| Adnyana dkk. (2026) [6] | Integrasi agent, Wazuh, n8n, serta pengiriman pesan untuk alur kerja SOC. | Setelah pesan diterima, apakah kondisi akses pada toko sama dengan tindakan yang dilaporkan? |
| Suryantoro dkk. (2022) [10] | Analisis serangan pada web server port 80 menggunakan deteksi Wazuh dan metode OSCAR. | Bagaimana jejak permintaan web dihubungkan dengan objek bisnis dan hasil perlindungan objek tersebut? |
| Setiawan (2024) [11] | Deteksi anomali dan respons aktif dari access log Apache dalam lingkungan virtual. | Bukti apa yang diperlukan ketika keputusan penolakan dibuat di aplikasi, misalnya karena kepemilikan pesanan? |
| Paramaputra dkk. (2025) [12] | Active Response pada DoS dengan beberapa sasaran, termasuk pengukuran waktu deteksi dan pemblokiran. | Apakah satu akses profil tetap ditolak ketika sumber IP berubah selama masa penalti? |
| Winkler dan Sharma (2025) [13] | Evaluasi cakupan deteksi Wazuh terhadap teknik MITRE ATT&CK lintas platform. Kelengkapan telemetri memengaruhi hasil deteksi. | Apakah data transaksi dan log penegakan cukup untuk menjelaskan keberhasilan serta kegagalan per skenario toko? |

Studi yang paling dekat dari sisi komponen adalah Adnyana dkk. [6]. Oleh karena itu, penggunaan Wazuh, n8n, dan Telegram diperlakukan sebagai dasar teknis. Kontribusi yang diuji di sini adalah keterlacakan hasil pertahanan pada transaksi toko. Satu keputusan dapat diperiksa dari tiga sisi: operasi apa yang dilindungi, identitas apa yang dikenai tindakan, dan apakah status akhirnya benar di mata administrator. Salah satu contoh yang dapat diuji adalah akses dari IP kedua oleh profil yang masih memiliki penalti. Cakupan perbandingan ini terbatas pada enam publikasi di tabel. Klaim keunggulan waktu atau akurasi terhadap publikasi tersebut memerlukan eksperimen dengan kondisi yang setara.

# BAB III. METODOLOGI PENELITIAN

## 3.1 Gambaran Umum Penelitian

Penelitian menggunakan pendekatan rancang bangun dengan evaluasi eksperimental pada satu studi kasus. Artefak yang dihasilkan adalah sistem monitoring dan respons, meliputi pencatatan kejadian, aturan deteksi, kebijakan penolakan, integrasi notifikasi, dan antarmuka administrator. SALADINSHOP menyediakan operasi nyata yang dapat diamati, seperti login, pembacaan pesanan dan pembayaran sandbox. Satuan analisis adalah satu pelaksanaan varian skenario dengan kondisi awal dan hasil yang diharapkan yang telah ditetapkan. Beberapa permintaan HTTP dapat menjadi bagian dari satu percobaan.

Variabel yang diubah meliputi jenis aktivitas, pengulangan dalam jendela pengamatan, kepemilikan pesanan, dan jalur jaringan pada varian perpindahan IP. Variabel yang diamati adalah keadaan objek, keputusan aplikasi, rule yang muncul, waktu tindakan, dan keadaan dashboard. Versi aplikasi, daftar aturan, kebijakan penalti, serta versi workflow dicatat untuk setiap rangkaian eksperimen. Perubahan konfigurasi menghasilkan kelompok data terpisah.

## 3.2 Tahapan Penelitian

Gambar 3.1 menunjukkan kapan peneliti dapat beralih dari pembangunan sistem ke pengambilan data.

![Tahapan penelitian](tahapan-penelitian.png)

Gambar 3.1. Tahapan pengembangan dan evaluasi sistem pertahanan.

Cabang “Belum” mengembalikan proses ke implementasi agar pencatatan dan alur uji diperbaiki. Cabang “Ya” memulai pengambilan data resmi. Kegagalan selama eksperimen tetap masuk ke catatan hasil. Jika konfigurasi diperbaiki, uji berikutnya memakai penanda versi yang baru.

### 3.2.1 Analisis kebutuhan

Penelitian dimulai dari pekerjaan yang harus dilakukan administrator. Ketika ada dugaan penyalahgunaan, admin perlu mengetahui operasi yang dituju, siapa yang dibatasi menurut sistem, dan apakah keputusan di server masih berlaku. Dari kebutuhan ini diturunkan tiga keluaran antarmuka: tampilan kejadian, tampilan tindakan dan pemulihan, serta laporan efektivitas yang merujuk ke data uji.

Tabel 3.1. Kebutuhan dan kriteria penerimaan sistem.

| Kebutuhan | Kriteria penerimaan | Bukti |
|---|---|---|
| Melacak kejadian | Admin dapat menemukan jenis kejadian, waktu, objek atau endpoint, dan sumber. | Baris Security Events cocok dengan catatan aplikasi pada permintaan yang sama. |
| Mengendalikan akses | Jenis pembatasan sesuai kebijakan dan admin dapat melihat hasil tindakan manual maupun otomatis. | Audit tindakan, hasil agent, pemeriksaan akses, dan status akhir IP atau penalti. |
| Menilai pertahanan | Peneliti dapat menjelaskan keberhasilan dan kegagalan per skenario beserta penyebut setiap metrik. | Daftar test_id, kontrol normal, bukti lintas-komponen, dan rekap terverifikasi. |

### 3.2.2 Pengumpulan data

Data sekunder meliputi laporan sektor ritel dan pembayaran [1]–[3], studi pembanding pada Tabel 2.1, dan rujukan penanganan insiden, otorisasi objek, serta autentikasi [5], [7], [8]. Laporan industri digunakan untuk menjelaskan alasan pemilihan operasi yang berisiko. Dokumen tersebut tidak memberikan label untuk permintaan yang dialami oleh SALADINSHOP.

Data primer dikumpulkan di sisi browser uji, aplikasi, Wazuh, agent pelaksana tindakan, n8n, Telegram, dan dashboard admin. Untuk operasi transaksi, keadaan pesanan atau penukaran voucher sebelum dan sesudah percobaan ikut dicatat. Setiap percobaan diberi test_id sebelum dimulai. ID lokal itu merujuk ke satu atau lebih request_id, ID alert Wazuh, serta ID eksekusi n8n sesuai jalur yang digunakan. Waktu disimpan dalam UTC. Konversi ke WIB hanya untuk tampilan. Keselarasan jam antarmesin dan ketelitian waktu pada Telegram dicatat sebelum menghitung selisih lintas-sistem.

### 3.2.3 Analisis metode dan kebijakan respons

Aturan deteksi disusun dari kondisi yang dapat diamati. Penolakan satu akses pesanan menunjukkan bahwa pemeriksaan pemilik bekerja. Pengulangan akses dalam jendela tertentu menyediakan alasan tambahan untuk membatasi sumber. Sebaliknya, pelanggan dengan beberapa pesanan tertunda dapat memiliki alasan yang sah. Pada kondisi tersebut kebijakan membatasi pembuatan pesanan baru sambil mempertahankan kemampuan membayar pesanan lama. Pada webhook pembayaran, integritas transaksi dijaga dengan menolak pemberitahuan yang tidak sah. Pemblokiran alamat bersama penyedia pembayaran dapat mengganggu pelanggan lain.

Kebijakan aplikasi membedakan IP, profil, dan akun. Pada kode yang diperiksa, durasi bawaan penalti profil adalah 30 menit untuk pelanggaran awal dan 60 menit untuk pelanggaran berulang dalam 24 jam. Pemeriksaan akses pesanan tanpa hak memiliki ambang aplikasi tiga peristiwa dalam sepuluh menit untuk jenis kejadian terkait. Wazuh mempunyai penghitung dan timeout sendiri. Nilai aktif tiap rule direkam dari manager pada hari uji. Bila durasi dipendekkan untuk demonstrasi, hasil pemulihan dicatat dalam kelompok konfigurasi demonstrasi. Angka 30 menit pada satu penalti profil tidak menentukan berapa lama Nginx menolak suatu IP.

Model ancaman mencakup pengunjung publik, pelanggan yang sudah login, administrator, dan pengirim notifikasi pembayaran. Setiap peran mempunyai hak berbeda terhadap akun, pesanan, voucher, dan status pembayaran. Pada pergantian jaringan, IP yang terlihat server dapat berubah. Aplikasi memeriksa tanda tangan cookie sv_did dan memakai referensi singkat untuk menghubungkan permintaan berikutnya dengan penalti profil. Akun diperiksa melalui sesi, sedangkan Nginx menegakkan pembatasan IP. Pada setiap uji dicatat identitas mana yang tersedia, kontrol yang mengambil keputusan, serta objek yang harus tetap terlindungi.

Durasi dasar 30 menit memberi jeda terhadap percobaan berulang sekaligus membatasi lama gangguan bagi pengguna sah. Dasar dan batas penerapan kebijakan diuraikan pada Subbab 2.1.4. Untuk mengevaluasi pilihan tersebut, amati akses normal sebelum penalti, selama penalti, dan setelah pemulihan. Pada blokir IP, pertimbangkan kemungkinan pengguna sah memakai alamat keluar yang sama. Jika penalti profil atau pembatas laju masih aktif, catat alasan penolakan yang tersisa sebelum menyimpulkan bahwa pembukaan IP gagal.

### 3.2.4 Perancangan sistem dan antarmuka

Arah panah pada Gambar 3.2 menunjukkan komponen yang mengirim kejadian, meminta tindakan, dan menerima konfirmasi.

![Arsitektur pertahanan](../dokumentasi/arsitektur-sistem-bab-3.png)

Gambar 3.2. Arsitektur pertahanan SALADINSHOP di AWS dan homelab.

Ikuti panah dari aplikasi ke agent dan manager untuk melihat asal peringatan. Pada jalur tindakan IP, manager meminta agent menjalankan respons di EC2 aplikasi. Jalur konfirmasi membawa hasil itu kembali ke dashboard. Aplikasi memeriksa penalti profil atau akun menggunakan data pada RDS.

Browser pelanggan menghubungi Nginx melalui HTTPS pada TCP 443. Di EC2 aplikasi, Docker mengikat port Next.js ke loopback 127.0.0.1:3000. Aplikasi memakai Prisma untuk mengakses PostgreSQL pada RDS melalui jalur privat TCP 5432. Pada jalur ini inbound RDS diperiksa terhadap sumber yang diizinkan, sedangkan outbound EC2 aplikasi diperiksa terhadap tujuan. Administrator mendokumentasikan aturan yang benar-benar terpasang serta bukti transaksi baca yang berhasil. Tabel Security Group menjelaskan izin jaringan. Keberhasilan autentikasi database memerlukan bukti dari aplikasi.

Dua EC2 dipilih agar beban transaksi dapat diamati terpisah dari pengumpulan log, pengindeksan alert, dan pencarian pada dashboard Wazuh. Pada EC2 aplikasi, kebutuhan kapasitas ditentukan oleh Nginx, kontainer Next.js, worker pesanan dan log lokal yang dibaca agent. Pada EC2 Wazuh, pertimbangannya adalah jumlah agent, volume event harian, beban pencarian dan lama retensi indeks. Jenis instance dan kapasitas disk yang terpasang dilaporkan di Bab IV. Kecukupannya dinilai dari pengamatan saat eksperimen.

PostgreSQL dipilih karena transaksi toko menghubungkan akun, pesanan, pembayaran, dan penukaran voucher. Ketika dua permintaan memakai voucher yang sama, aplikasi perlu memeriksa kuota dan menyimpan pemakaian secara konsisten. Skema Prisma proyek menggunakan penyedia PostgreSQL. Implementasi checkout memakai pg_advisory_xact_lock di dalam transaksi untuk mengatur giliran permintaan pada kuota voucher dan penukaran per akun. MySQL juga mendukung transaksi dan relasi. Memilihnya pada tahap penelitian ini akan memerlukan penyesuaian migrasi, mekanisme penguncian, dan pengujian ulang kondisi serentak. Penelitian ini tidak mengukur perbandingan kinerja antar-engine.

Penempatan PostgreSQL pada Amazon RDS merupakan keputusan terpisah dari pilihan engine. RDS menyediakan pengelolaan instance basis data dan cadangan terjadwal sesuai konfigurasi. Kapasitas, retensi, keamanan akses dan biaya tetap menjadi keputusan peneliti. Tujuan memisahkan database dari host aplikasi adalah membatasi jalur masuk dan memperoleh keadaan transaksi yang dapat dibandingkan dengan laporan pertahanan. Konfigurasi sebenarnya dan bukti koneksi disajikan di Subbab 4.1.

Volume runtime-logs membuat log JSON aplikasi tersedia di host EC2 dan dapat dibaca Wazuh Agent. Pendaftaran agent menggunakan TCP 1515, sedangkan koneksi rutin dengan manager menggunakan TCP 1514. Manager pada EC2 terpisah menganalisis kejadian dan dapat mengirim perintah Active Response melalui hubungan agent. Skrip pada host aplikasi memeriksa IP, memperhatikan allowlist, memperbarui daftar deny, memvalidasi penerapan Nginx dan mencatat hasil. Pembatasan profil serta akun diperiksa tersendiri oleh aplikasi terhadap catatan penalti di RDS.

Security Group (SG) diperiksa dari sisi layanan yang memulai koneksi. Misalnya, saat aplikasi membaca pesanan, tujuannya pada aturan keluar EC2 App adalah RDS. Pada aturan masuk RDS, sumbernya adalah EC2 App. Balasan PostgreSQL mengikuti koneksi yang sudah diizinkan. Untuk hubungan antar-EC2 di VPC, cara yang sama digunakan pada pendaftaran dan pengiriman event dari agent. Jalur menuju homelab diperiksa terpisah karena melewati jaringan privat Tailscale. Rincian izin yang terpasang dicatat pada Tabel 4.2.

Gambar 3.3 menjelaskan informasi yang diperlukan oleh admin ketika meninjau dan membuka blokir IP.

![Wireframe IP Response](../dokumentasi/minggu-6-11/wireframe-ip-response.png)

Gambar 3.3. Rekonstruksi rancangan antarmuka IP Response.

Wireframe ini disusun kembali dari antarmuka yang telah dikembangkan. Daftar aktif menjawab IP mana yang masih dibatasi, sedangkan riwayat menyimpan hasil tindakan yang dapat diperiksa setelah blokir dibuka. Subbab 4.2 membandingkan rancangan ini dengan keadaan pada layar administrator.

Admin memulai pemeriksaan pada Security Events untuk memilih kejadian berdasarkan jenis atau waktu. Jika tindakannya mengenai IP, admin berpindah ke IP Response untuk melihat mode, masa berlaku dan riwayat. Jika tindakannya mengenai profil atau akun, admin membuka Device & Akun Ban untuk melihat subjek, referensi, serta masa penalti. Audit Logs melengkapi penelusuran dengan aktivitas administratif. Rancangan laporan efektivitas menggunakan baris percobaan berlabel dan filter versi konfigurasi. Jumlah kejadian langsung pada layar operasional tidak memberikan penyebut untuk menghitung kesalahan deteksi.

Gambar 3.4 memperlihatkan bagaimana alert dari Wazuh mencapai dua penerima yang berbeda.

![Alur notifikasi dan sinkronisasi](workflow-1-alert-dan-hasil.png)

Gambar 3.4. Rancangan workflow 1 untuk notifikasi dan sinkronisasi hasil tindakan IP.

Manager mengirim alert terpilih ke Webhook n8n. Edit Fields menyiapkan kolom yang dibaca node berikutnya. Switch memilih cabang berdasarkan rule_id. Untuk rule skenario yang dipetakan, Send to Telegram memberi tahu administrator. Untuk rule 120000, Sync IP Response to Dashboard mengirim hasil tindakan agent ke API aplikasi. Aplikasi menyimpan tindakan, IP dan status sehingga admin dapat membedakan perintah yang masih menunggu dari blokir atau pembukaan yang telah dikonfirmasi.

Gambar 3.5 mengikuti satu perintah manual sejak administrator menekan tombol pada IP Response.

![Alur pengendalian IP manual](workflow-2-kontrol-manual.png)

Gambar 3.5. Rancangan workflow 2 untuk permintaan blokir dan buka blokir dari dashboard.

Backend memeriksa sesi admin dan mengirim tindakan ke Webhook kontrol. Edit Fields menyiapkan tindakan, IP, aktor dan referensi permintaan. HTTP Request (POST) meminta token sesi dari Wazuh API. HTTP Request1 (PUT) menggunakan token itu untuk mengirim perintah ke manager bagi agent tujuan. Agent menjalankan skrip pada EC2 App. Jika tindakan berhasil, Nginx menerapkan perubahan dan agent mencatat hasilnya. Hasil tersebut kembali ke dashboard melalui cabang 120000 pada Gambar 3.4. Pada blokir otomatis, rule Wazuh memicu Active Response langsung dan hasil agent dapat melewati cabang konfirmasi yang sama.

Gambar 3.6 menunjukkan rancangan laporan yang akan dipakai administrator untuk menilai satu versi pertahanan.

![Wireframe laporan efektivitas](wireframe-laporan-efektivitas.png)

Gambar 3.6. Rancangan layar laporan efektivitas dan penelusuran ke percobaan.

Admin memilih versi dan periode, membaca jumlah uji dan kontrol normal, lalu membuka rincian satu skenario. Setiap rasio disertai pembilang dan penyebut. Rincian memuat test_id, keadaan yang diharapkan, hasil teramati dan rujukan bukti. Kasus yang belum dapat dinilai terlihat agar jumlah data yang mendasari kesimpulan dapat diperiksa. Kriteria penerimaan layar ini adalah satu baris, satu rasio per skenario dan satu total yang dapat dihitung ulang dari data primer versi yang sama.

Tabel 3.2. Pemetaan pengukuran pada tujuh lapisan OSI.

| Lapisan | Hal yang diperiksa | Komponen, parameter, dan bukti |
|---|---|---|
| 7 Aplikasi | Validasi, kepemilikan objek, alur bisnis dan hasil notifikasi. | Browser, Next.js, Wazuh dan n8n. Catat status, objek, rule dan hasil tindakan. |
| 6 Presentasi | Representasi teks dan nilai yang diperiksa aplikasi. | Pemeriksa query menangani pengodean URL hingga batas tiga putaran. Pada pembayaran, periksa hasil verifikasi integritas pesan. |
| 5 Sesi | Keberlanjutan konteks login dan profil. | Cookie bertanda tangan, sesi dan catatan penalti. Cocokkan referensi sebelum dan sesudah perubahan IP. |
| 4 Transport | Koneksi antarlayanan. | Security Group dan status koneksi agent atau aplikasi. Periksa protokol dan port yang digunakan. |
| 3 Jaringan | Sumber koneksi dan jalur privat. | IP yang terlihat server, jalur VPC/Tailscale dan daftar IP Nginx. |
| 2 Data link | Tidak menjadi variabel percobaan. | Tidak ada pengukuran frame atau alamat MAC. |
| 1 Fisik | Tidak menjadi variabel percobaan. | Tidak ada pengukuran media fisik. |

Pemetaan lapisan 5 dan 6 bersifat konseptual. Cookie dikirim melalui HTTP dan diproses di aplikasi. Nginx juga memproses permintaan web meskipun keputusan aksesnya menggunakan atribut IP.

### 3.2.5 Implementasi metode dan rancangan percobaan

Urutan implementasi dimulai dari layanan aplikasi dan database, diikuti pemasangan Wazuh Manager serta registrasi agent, pencatatan event JSON, pemasangan rule, integrasi notifikasi, dan pelaporan hasil tindakan. Pada tahap kesiapan, peneliti memeriksa bahwa satu kejadian dapat dihubungkan dengan peringatannya, satu tindakan dapat dikonfirmasi, dan akses pengguna uji pulih setelah kebijakan mengizinkan. Versi konfigurasi dibekukan untuk pengambilan data.

Tabel 3.3. Matriks sepuluh kelompok. ID rule merujuk ke panduan proyek dan harus dicocokkan dengan konfigurasi aktif saat pengambilan data.

| ID dan objek | Kondisi uji dan kontrol normal | Respons dan bukti yang dinilai |
|---|---|---|
| S01 SQL injection | Input uji pada pencarian, berpasangan dengan pencarian produk biasa. | Penolakan input, event aplikasi dan rule 110100. Pada varian profil, buktikan penolakan setelah IP berubah selama penalti yang sama. |
| S02 integritas file (versi proposal) | Perubahan file uji dalam direktori yang dipantau. Pembanding berupa file yang tetap dan perubahan resmi terjadwal dengan label terpisah. | Alert FIM 110200/110201/110202 menurut perubahan, penambahan atau penghapusan. Cocokkan path, waktu dan atribut file. Perubahan sah dapat pula memicu FIM. |
| S03 brute force | Kegagalan berulang pada akun uji yang sama. Pembanding login sah dan satu kesalahan yang wajar. | Bedakan satu kegagalan dari eskalasi 110401 atau 110411. Periksa penegakan terhadap sumber serta akses akun pengguna sah. |
| S04 credential stuffing | Lima akun uji berbeda pada satu IP dalam jendela sepuluh menit. Pembanding satu akun yang keliru. | Event credential_stuffing_attempt dan rule 110420. Pastikan klasifikasi, penolakan, notifikasi serta target tindakan sesuai. |
| S05 akses pesanan lintas akun | Dua akun sintetis dengan pesanan milik A. Bandingkan permintaan A dan B pada objek yang sama. | Hak baca dan perubahan ditolak untuk B. Periksa data pesanan tetap, alert 110500 dan korelasi 110501 jika ambang terpenuhi. |
| S06 checkout abuse | Jumlah pesanan tertunda sebelum dan saat batas akun tercapai. Kontrol berupa checkout normal di bawah batas. | Batas bawaan tiga per akun dan lima per IP. Periksa 429, jumlah pesanan dan pesan pelanggan. Keluarga rule 110510–110513 membedakan kondisi dan pengulangan. |
| S07 voucher abuse | Voucher sekali pakai yang masih tersedia dibandingkan dengan penukaran berikutnya oleh akun uji. | Pastikan diskon hanya diberikan sesuai syarat dan status penukaran konsisten. Cocokkan rule 110520/110521 dengan varian aktif. |
| S08 XSS | Input uji yang ditandai sebagai pola berbahaya dibandingkan dengan teks biasa pada jalur yang sama. | Pemeriksa input dan aturan 110110. Nilai hasil render, penolakan serta penalti secara terpisah. |
| S09 integritas pembayaran | Fixture sandbox untuk tanda tangan atau nominal yang tidak sesuai. Kontrol berupa konfirmasi sandbox yang sah untuk pesanan uji. | Validasi tanda tangan dan nominal, identitas pesanan dan status akhir. Rule 110530/110531 mengikuti penyebab penolakan. Pastikan pengiriman produk hanya terjadi sesuai transaksi. |
| S10 enumerasi akun dan pemulihan | Pasangan email sintetis terdaftar/tidak terdaftar pada lupa sandi, daftar, dan kirim ulang verifikasi. | Bandingkan status HTTP, isi pesan publik dan sebaran waktu. Catat pembatas laju dan rule 110540–110543 sesuai varian. |

Panduan teknis terbaru mengusulkan penggantian S02 dengan pemindaian jalur sensitif. Varian usulan memakai rule 110130 untuk kejadian dasar dan 110131 untuk rangkaian lima kejadian dari IP sama dalam 60 detik. Kontrolnya adalah navigasi biasa pada jalur yang tersedia. Jika pembimbing menyetujui penggantian, S02 pada tabel, lembar data dan pembahasan mengikuti versi ini, sedangkan FIM tetap dilaporkan sebagai kontrol host pendukung. Dua versi S02 tidak digabungkan menjadi satu hasil.

Proposal menetapkan minimal sepuluh pengulangan per varian. Usulan lima pengulangan memerlukan kesepakatan dan pencatatan perubahan metode sebelum analisis. Setiap percobaan dimulai setelah akses normal dan keadaan objek kembali sesuai prasyarat. Untuk pola berulang, satu rangkaian sampai ambang merupakan satu percobaan. Urutan kontrol dan kasus diselingi bila kondisi awal dapat dipulihkan. Jika timeout lama masih memengaruhi uji baru, catat efek tersebut dan pisahkan ulangan yang terkontaminasi.

Daftar varian dikunci sebelum uji resmi. Pada S01 dan S03, jalur pencarian, login pelanggan, dan login admin yang dipilih dicatat sesuai skenarionya. Pada S04, lima akun pada satu IP mengukur penyebaran percobaan antar-akun. Varian beberapa sumber atau dugaan pengambilalihan akun memerlukan indikator dan bukti tersendiri. Pada S05, bedakan akses pemilik, akses lintas pemilik, sesi yang tidak tersedia, dan fungsi khusus admin. Catat varian yang disetujui serta alasan setiap pengurangan dari rancangan proposal.

Pada S06, evaluasi verifikasi Turnstile dan kuota pesanan tertunda sebagai dua kontrol. Pada S07, periksa syarat voucher, perhitungan diskon di server, dan penukaran tunggal termasuk saat permintaan berdekatan. Pada S09, notifikasi sah yang dikirim kembali merupakan kontrol untuk memeriksa agar produk terkirim sekali. Pada S10, uji perbedaan respons publik dipisahkan dari pemeriksaan token reset yang valid, tidak dikenal, kedaluwarsa, atau sudah dipakai. Setiap varian mempunyai pasangan kondisi normal dan hasil yang diharapkan.

Percobaan memakai akun dan objek sintetis milik peneliti serta pembayaran sandbox. Hentikan sesi jika layanan terganggu atau biaya melampaui batas sesi. Catat alasan penghentian, versi, waktu dan bukti yang masih tersedia. Selama pengambilan data, rahasiakan nilai cookie, token, kredensial, dan data pribadi. Jika masa penalti atau penghitung sebelumnya masih aktif, catat kondisi itu dan tunda ulangan berikutnya sampai keadaan awal tercapai.

### 3.2.6 Evaluasi hasil dan metrik

Label sebenarnya ditentukan sebelum eksekusi berdasarkan kasus yang dipilih. Untuk perhitungan deteksi Wazuh, tetapkan rule sasaran dan batas observasi sebelum uji. TP adalah percobaan berlabel serangan dengan alert sasaran. FN adalah percobaan serangan tanpa alert sasaran dalam batas waktu saat pencatatan berfungsi. FP adalah kontrol normal yang diklasifikasikan sebagai serangan. TN adalah kontrol normal tanpa klasifikasi tersebut. Apabila alat pencatat gagal, tandai data hilang, laporkan jumlahnya dan jangan mengubahnya menjadi TN. Untuk FIM, bedakan deteksi perubahan file yang benar dengan kesalahan klasifikasi perubahan sah sebagai insiden.

Tabel 3.4. Definisi metrik dan penyebut.

| Metrik | Cara menghitung dan membaca hasil |
|---|---|
| Detection rate (recall), precision, false positive rate | TP/(TP+FN), TP/(TP+FP), FP/(FP+TN). Kalikan tiap rasio dengan 100%. Nyatakan pecahan asli dan jumlah data tidak lengkap. |
| Keberhasilan notifikasi | Jumlah alert wajib Telegram yang diterima dan cocok dibagi jumlah alert wajib Telegram yang terbit. Pesan duplikat untuk satu alert dihitung sekali. |
| Keberhasilan penegakan | Percobaan dengan tindakan terkonfirmasi dibagi percobaan valid yang menurut kebijakan wajib menerima tindakan itu. Sajikan terpisah untuk blokir IP, penalti profil/akun, dan penolakan operasi. |
| Kesesuaian dashboard dan pemulihan | Jumlah status dashboard yang cocok dengan pemeriksaan independen dibagi pasangan pemeriksaan yang tersedia dalam tenggat yang ditetapkan. Hitung pemulihan untuk kasus yang memang mengharuskannya. |
| MTTD | Rata-rata selisih waktu alert Wazuh dan awal percobaan pada pasangan waktu yang lengkap. Untuk skenario korelasi, catat juga waktu permintaan pemenuh ambang agar waktu menunggu pola dapat dibedakan dari pemrosesan. |
| MTTR teknis dan latensi pesan | Rata-rata waktu tindakan blokir terkonfirmasi dikurangi waktu alert pemicu, pada jalur respons Wazuh. Latensi pesan dihitung dari alert sampai Telegram. Penolakan sinkron aplikasi dicatat pada jalurnya sendiri. |
| Keberhasilan perintah blokir IP (blocking success rate) | Perintah blokir IP dengan penegakan terverifikasi / perintah blokir IP yang dijalankan, dikali 100%. Laporkan juga kebutuhan blokir yang berhenti sebelum perintah dikirim. |
| Beban sumber daya pendukung | CPU dan RAM per host pada kondisi idle, normal dan uji. Bandingkan rerata sampel yang diambil dengan alat dan interval yang sama. |

Sertakan jumlah pasangan waktu dan median ketika melaporkan rata-rata. Penyebut nol dilaporkan sebagai “tidak berlaku”. Kelengkapan data ditulis terpisah agar sebuah kegagalan notifikasi atau keterlambatan konfirmasi tetap terlihat. Jika menguji manfaat tambahan penalti profil, gunakan data kontrol dengan kebijakan IP saja pada lingkungan dan urutan akses yang setara. Tanpa pembanding itu, kesimpulan dibatasi pada perilaku yang teramati selama perpindahan IP.

Blocking success rate pada proposal menghitung perintah blokir IP yang berhasil diverifikasi dibagi perintah blokir IP yang benar-benar dijalankan, dikali 100%. Gunakan log pengiriman perintah dan bukti penerapannya pada host. Ukuran ini melengkapi keberhasilan penegakan pada Tabel 3.4. Contohnya, saat kebijakan mewajibkan blokir tetapi perintah tidak pernah dikirim, kegagalan itu masuk ke ukuran penegakan. Untuk ukuran perintah, laporkan jumlah yang dikirim serta jumlah kasus wajib yang berhenti sebelum pengiriman.

CPU dan RAM pada kedua EC2 diukur sebagai data pendukung dalam tiga kondisi, yaitu idle, trafik normal dan pengujian. Gunakan alat, durasi dan interval yang sama pada tiap kondisi. Catat waktu UTC, jumlah sampel, CPU sibuk dalam persen dan RAM terpakai dalam MiB. Laporkan selisih terhadap kondisi idle dalam poin persentase untuk CPU dan MiB untuk RAM. Jika proses lain berjalan atau pencatatan gagal, jelaskan pengaruhnya terhadap perbandingan.

## 3.3 Jadwal Penelitian

Tabel 3.5. Rencana 12 minggu dalam proposal pascaseminar.

| Bulan | Minggu 1–2 | Minggu 3–4 |
|---|---|---|
| 1 | Identifikasi masalah dan studi literatur. Analisis kebutuhan mulai minggu 2. | Selesaikan batasan dan model ancaman. Mulai rancangan dashboard serta instrumen pada minggu 4. |
| 2 | Lanjutkan wireframe dan instrumen. Selesaikan kontrol aplikasi dan deployment. Mulai konfigurasi Wazuh pada minggu 2. | Konfigurasi Wazuh, integrasi notifikasi dan respons. Mulai validasi fungsi pada minggu 4. |
| 3 | Selesaikan pilot, jalankan eksperimen dan kumpulkan data. Mulai penghitungan metrik pada minggu 2. | Selesaikan laporan efektivitas, pembahasan dan kesimpulan. Minggu 4 mencakup revisi dan persiapan presentasi. |

Jadwal menyatakan rencana kerja. Tanggal pada gambar, log, dan lembar percobaan Bab IV menunjukkan waktu pelaksanaan aktual.

# BAB IV. HASIL DAN PEMBAHASAN

## 4.1 Hasil implementasi lingkungan penelitian

Tabel 4.1 mencatat konfigurasi pada saat pengambilan data. Nama tag digunakan agar peran mesin dapat diikuti pada gambar. Nama host Linux, nama agent pada Wazuh dan nama database logis dapat berbeda dari nama sumber daya pada konsol AWS.

Tabel 4.1. Inventaris lingkungan pada versi eksperimen [versi] tanggal [tanggal, zona waktu].

| Parameter | EC2 aplikasi | EC2 Wazuh | RDS PostgreSQL |
|---|---|---|---|
| Nama pada AWS | [Name tag App] | [Name tag Wazuh] | ecommerce-skripsi-rds [cek kembali] |
| Perangkat lunak | [AMI asal dan OS aktif] | [AMI asal, OS aktif dan versi Wazuh] | PostgreSQL [versi engine aktif] |
| Kapasitas komputasi | [tipe, vCPU, RAM GiB] | [tipe, vCPU, RAM GiB] | [kelas DB, vCPU, RAM GiB] |
| Penyimpanan dialokasikan | EBS [jenis, GiB per volume] | EBS [jenis, GiB per volume] | [jenis, GiB, batas autoscaling jika aktif] |
| Penempatan dan akses | [region/AZ, SG App, jalur admin] | [region/AZ, SG Wazuh, jalur admin] | [region/AZ, Single/Multi-AZ, SG DB, akses publik] |
| Autentikasi aktual | [login host, kebijakan password SSH] | [login host, kebijakan password SSH] | [metode autentikasi aplikasi dan pengelolaan kredensial] |
| Perlindungan data | [enkripsi volume] | [enkripsi volume, retensi indeks jika diketahui] | [enkripsi, retensi backup dalam hari] |

### 4.1.1 Pembuatan EC2 aplikasi dan EC2 Wazuh

Pada pembuatan masing-masing instance, peneliti menentukan nama, image sistem operasi, kelas komputasi, akses administrator, penempatan jaringan serta volume EBS. Gambar 4.1 dan 4.2 menyajikan hasil pilihan tersebut dari dua instance secara terpisah. Jika yang tersedia adalah konsol setelah deployment, tanggal gambar menyatakan waktu pemeriksaan.

[TEMPEL ENV-1: panel Details EC2 App dan volume EBS yang terpasang.]

Gambar 4.1. Identitas, komputasi, dan penyimpanan EC2 aplikasi.

Instance [nama App] menjalankan [OS/versi] pada [tipe] dengan [vCPU/RAM]. Volume [jenis, GiB] menampung sistem, image kontainer dan log aplikasi. Pada pengamatan [tanggal], pemakaian filesystem yang memuat log sebesar [nilai terukur].

[TEMPEL ENV-2: panel Details EC2 Wazuh dan volume EBS yang terpasang.]

Gambar 4.2. Identitas, komputasi, dan penyimpanan EC2 Wazuh.

Pada instance [nama Wazuh], [tipe dan kapasitas] digunakan untuk [komponen yang terverifikasi aktif]. Ruang pada volume [jenis, GiB] digunakan antara lain untuk penyimpanan log dan indeks. Catatan pemakaian pada [periode] menjadi dasar evaluasi kapasitas untuk beban eksperimen.

### 4.1.2 Akses administrator pada kedua EC2

Gambar 4.3 mendokumentasikan cara administrator mengakses sistem operasi pada kedua mesin. Jalur jaringan, cara autentikasi login Linux, dan kredensial dashboard Wazuh dicatat sesuai fungsinya.

[TEMPEL ENV-3: cara login dan bukti metode autentikasi pada App serta Wazuh, dengan identitas disamarkan.]

Gambar 4.3. Jalur pengelolaan dan autentikasi administrator EC2.

Administrator mengakses EC2 App melalui [jalur] menggunakan [metode yang terbukti] dan EC2 Wazuh melalui [jalur/metode]. Pada akun dan jalur yang diperiksa, kebijakan autentikasi password SSH adalah [hasil verifikasi atau belum terverifikasi]. Detail kunci dan nilai password dirahasiakan.

### 4.1.3 Pembuatan dan konfigurasi Amazon RDS PostgreSQL

Pada tahap penyediaan database, parameter yang dicatat meliputi engine dan versi, kelas, kapasitas penyimpanan, opsi ketersediaan, VPC dan subnet group, akses publik, autentikasi, enkripsi, serta retensi cadangan. Gambar 4.4 dan Tabel 4.1 menggunakan nilai dari instance database yang dipakai untuk percobaan.

[TEMPEL ENV-4: Configuration serta Connectivity & security / cadangan RDS, potong ke pengaturan yang dibahas.]

Gambar 4.4. Konfigurasi basis data transaksi pada Amazon RDS.

Instance ecommerce-skripsi-rds menggunakan PostgreSQL [versi] pada kelas [kelas] dengan penyimpanan [jenis, GiB]. Penempatan [Single-AZ/Multi-AZ], retensi backup [hari] dan pengaturan akses publik [nilai] merupakan kondisi saat pengujian. Pemulihan dari backup hanya dapat dinilai jika terdapat hasil uji pemulihan.

### 4.1.4 Jaringan dan validasi layanan

Gambar 4.5 menunjukkan izin koneksi yang digunakan aplikasi dan agent. Pembacaan aturan memperhatikan arah, protokol, port, sumber inbound serta tujuan outbound.

[TEMPEL ENV-5. Susun tiga panel berlabel (a) SG-App, (b) SG-Wazuh dan (c) SG-RDS. Setiap panel memperlihatkan aturan masuk dan keluar serta SG yang terpasang. Simpan tangkapan resolusi penuh di lampiran.]

Gambar 4.5. Aturan masuk dan keluar pada EC2 App, EC2 Wazuh, dan RDS.

Pada panel (a), pelanggan mencapai Nginx melalui [aturan HTTPS aktual]. Panel (b) menunjukkan [sumber aktual] yang diizinkan menghubungi manager untuk pendaftaran dan komunikasi agent. Pada panel (c), sumber masuk PostgreSQL adalah [sumber aktual]. Pada tanggal [tanggal], aturan keluar App menuju database tercakup oleh [aturan aktual]. Tabel 4.2 menghubungkan aturan tersebut dengan kegunaannya.

Tabel 4.2. Pemeriksaan Security Group pada lingkungan pengujian.

| Komponen dan arah | Koneksi yang diperiksa | Nilai dari konsol saat uji |
|---|---|---|
| EC2 App · masuk | HTTPS pelanggan ke Nginx, TCP 443. Catat HTTP 80 untuk pengalihan dan SSH 22 jika dipakai di jalur AWS. | [Protokol, port dan sumber] |
| EC2 App · keluar | TCP 5432 ke RDS. TCP 1515 dan 1514 ke manager. Catat akses API eksternal, email dan transport Tailscale yang dipakai. | [Protokol, port dan tujuan] |
| EC2 Wazuh · masuk | TCP 1515 dari agent untuk pendaftaran, TCP 1514 untuk event dan komunikasi rutin. Catat cara admin mengakses dashboard. | [Protokol, port dan sumber] |
| EC2 Wazuh · keluar | Manager mengirim webhook ke homelab melalui tailnet. Catat izin transport keluar dan kebutuhan pembaruan yang teramati. | [Protokol, port dan tujuan] |
| RDS · masuk | TCP 5432 untuk koneksi PostgreSQL dari aplikasi pada jalur privat. | [Protokol, port dan sumber] |
| RDS · keluar | Periksa izin untuk koneksi yang dimulai oleh RDS. Balasan kueri mengikuti koneksi masuk yang sudah diizinkan. | [Aturan aktual atau kosong] |

Untuk layanan di dalam tailnet, catat juga host tujuan dan port layanan. Workflow 2 menghubungi Wazuh API pada TCP 55000 di jalur privat. Jika Tailscale berjalan langsung pada host, paket yang dilihat SG di antarmuka AWS membawa lalu lintas terowongan. Akses ke layanan di dalamnya bergantung juga pada izin tailnet, alamat tempat layanan mendengarkan dan firewall host. Keberhasilan satu panggilan API dibuktikan pada Subbab 4.3.

Aplikasi SALADINSHOP dipisahkan dari server analisis keamanan. Konfigurasi Docker pada EC2 aplikasi memetakan port 3000 ke loopback dan menyediakan direktori log yang dapat dibaca dari host. Pada keluaran startup aplikasi, Prisma mengidentifikasi PostgreSQL pada endpoint RDS dan melaporkan bahwa pemeriksaan migrasi telah selesai. Bukti ini menunjukkan bahwa kontainer berhasil menghubungi database pada waktu pengamatan itu. Sifat privat RDS dan batas sumber koneksinya harus ditunjukkan melalui pengaturan jaringan yang berlaku pada periode eksperimen.

[TEMPEL ENV-6: layanan di App dan Wazuh serta hasil satu kueri baca melalui aplikasi.]

Gambar 4.6. Layanan yang berjalan dan pemeriksaan koneksi database melalui aplikasi.

Pada [waktu], Nginx serta kontainer [nama layanan] berjalan pada EC2 aplikasi. Kueri baca dari kontainer menghasilkan [keluaran]. Pada EC2 Wazuh, [layanan] teramati aktif. Bukti ini menghubungkan konfigurasi jaringan pada Gambar 4.5 dengan pemakaian layanan pada waktu pemeriksaan.

### 4.1.5 Pengiriman kejadian dari EC2 aplikasi ke Wazuh

Dokumentasi pemasangan awal pada Gambar 4.7 memperlihatkan keadaan layanan dari sisi EC2 aplikasi.

![Agent pada EC2 aplikasi](../dokumentasi/minggu-1-5/wazuh-agent-instalasi-ec2.png)

Gambar 4.7. Pemasangan dan status lokal Wazuh Agent pada EC2 aplikasi.

Pada Gambar 4.7, konfigurasi instalasi menunjuk alamat privat manager dan status active (running) menunjukkan proses agent berjalan di EC2 aplikasi. Bukti dari tahap berikutnya terdapat pada log 13 September 2026: agent mencatat koneksi ke manager melalui TCP 1514 dan logcollector mencatat pemantauan security_events.log. Pada sisi manager tersedia contoh alert 110100 yang memuat identitas agent serta request_id. Untuk menelusuri satu kejadian sampai ke manager, pasangkan alert dengan catatan aplikasi yang mempunyai request_id yang persis sama.

[TEMPEL ENV-8: detail agent di manager dan pasangan event aplikasi–alert dari request yang sama.]

Gambar 4.8. Hubungan agent dengan manager dan jejak satu kejadian.

Pada [waktu], manager menampilkan agent [alias/ID] dengan status [nilai]. Catatan aplikasi dan alert [rule ID] memuat request_id [referensi yang sama]. Pasangan ini memperlihatkan bahwa kejadian tersebut tersedia untuk analisis di manager.

Integrasi dengan homelab juga menghasilkan dua jenis bukti. Respons HTTP 200 saat EC2 mengakses halaman utama n8n menunjukkan keterjangkauan layanan. Bukti bahwa webhook benar-benar mengolah alert diperoleh dari eksekusi workflow dan pesan Telegram yang memuat rule serta request_id terkait. Pemisahan ini menjelaskan mengapa pengujian koneksi saja belum dapat digunakan untuk menghitung tingkat keberhasilan notifikasi.

[ISI-01] Lengkapi Tabel 4.1 dan panel ENV-1 sampai ENV-8 pada panduan dengan bukti milik peneliti. Gambar 4.7 telah tersedia dari arsip pemasangan. Catat waktu pemeriksaan dan sumber nilai pada gambar yang baru.

### 4.1.6 Kesiapan homelab, aturan dan versi eksperimen

Pada homelab [alias], n8n versi [versi] berjalan dengan [layanan/kontainer]. Tailscale Serve pada [waktu] menampilkan [tujuan lokal dan lingkup akses]. Di EC2 App, koneksi HTTPS dari kontainer ke homelab menghasilkan [status]. Pada manager, versi rule dan integrasi yang digunakan adalah [versi/tanggal]. Dua eksekusi pada Subbab 4.3 memeriksa pengiriman data melalui jalur ini.

Untuk satu rule sampel, dokumentasikan event asal dan label log pada agent, kondisi yang dicocokkan manager, lalu rule pemicu tindakan bila ada. Sertakan versi skrip pengendali IP, allowlist yang disamarkan dan nilai timeout yang berlaku bagi rule tersebut. Pada versi [V], catatan [referensi] menghubungkan [event] dengan [rule], kemudian agent melaporkan [status]. Simpan cuplikan konfigurasi dan bukti waktu UTC di lampiran agar alur dari log sampai hasil dapat diperiksa ulang.

## 4.2 Hasil implementasi antarmuka administrator

Pada tahap awal, administrator membuka daftar deny pada host aplikasi untuk memeriksa blokir. Setelah IP Response tersedia, administrator dapat mengirim perintah dan melihat riwayat melalui dashboard. Manager dapat menerima perintah sebelum agent selesai menerapkannya. Karena itu penelitian membandingkan status layar dengan hasil host pada operasi dan waktu yang sama.

Tabel 4.3. Keterkaitan kebutuhan admin dengan implementasi yang ditemukan.

| Bagian | Informasi yang tersedia | Pemeriksaan yang menjawab kebutuhan admin |
|---|---|---|
| Security Events | Jenis, sumber, endpoint, kode HTTP, dan waktu peristiwa. | Pilih satu event checkout dan cocokkan dengan catatan JSON aplikasi. |
| Audit Logs | Aktivitas administratif yang dicatat aplikasi. | Cocokkan satu perubahan oleh admin dengan waktu dan aktornya. |
| IP Response | Permintaan blokir/buka blokir, riwayat hasil, masa berlaku dan daftar aktif. | Bandingkan satu status aktif dan satu status setelah dibuka dengan hasil agent serta pemeriksaan akses. |
| Device & Akun Ban | Subjek penalti aplikasi, referensi dan masa berlaku. | Cocokkan referensi profil pada log penolakan dan pada tampilan admin di periode yang sama. |
| Laporan efektivitas | Rancangan rekap percobaan berlabel, status per tahap dan metrik. | Pada versi repo yang diperiksa, halaman perhitungan metrik eksperimen belum teridentifikasi. Rekap penelitian dan tampilan yang benar-benar diterapkan perlu dibedakan. |

Empat layar operasional menggunakan sumber bukti yang berbeda. Security Events membaca event aplikasi dari basis data. Nomor rule di layar berasal dari pemetaan jenis event dan cuplikan isinya. Untuk menghitung deteksi Wazuh, cocokkan dengan alert yang benar-benar muncul pada manager. Bila pembacaan database gagal, API Security Events dapat mengembalikan daftar kosong. Periksa kesehatan pencatatan sebelum memberi label pada percobaan tanpa alert. Audit Logs menunjukkan siapa yang meminta tindakan. Device & Akun Ban memuat penalti aplikasi. IP Response merangkum catatan permintaan dan hasil tindakan IP.

Pada implementasi jalur manual yang diperiksa, jika jawaban Wazuh memuat error bernilai 0 dan agent 001 tercantum di affected_items, backend dapat langsung menandai tindakan sebagai blocked atau unblocked. Pada jawaban lain yang diterima, status dapat tetap pending. Untuk laporan penelitian, perintah yang sampai ke agent dan tindakan yang benar-benar berlaku masing-masing memerlukan bukti. Cocokkan baris tindakan di host dan pemeriksaan akses dengan keadaan dashboard pada waktu yang sama. Jika berbeda, laporkan selisihnya.

[ISI-02 · TEMPEL UI. Pasangkan daftar aktif dengan riwayat tindakan di IP Response. Tambahkan arsip dashboard awal sebagai panel bila tersedia.]

Gambar 4.9. Hasil implementasi antarmuka IP Response pada dashboard administrator.

Pada [waktu], IP [alias] mempunyai status [status pada daftar atau riwayat]. Sesudah tindakan [aksi], riwayat mencatat [hasil] dan daftar aktif menunjukkan [keadaan teramati]. Bandingkan kedua bagian layar dengan Gambar 3.3. [ISI-03] Tampilkan sumber laporan efektivitas aktual pada Subbab 4.5.

## 4.3 Hasil integrasi deteksi, tindakan, dan pemulihan

Pada 20 September 2026, pengamatan brute force menghasilkan alert 110401. Dalam log tindakan pada host aplikasi, aktor wazuh:auto mencatat status blocked pada 09.22.15,446 UTC. Aktor wazuh:auto-expire kemudian mencatat status unblocked pada 09.24.16,667 UTC dengan ID alert pemicu yang sama. Selisih antarkedua catatan tindakan adalah sekitar 121,22 detik. Konfigurasi pada uji fungsi ini memakai timeout 120 detik. Hasil itu menunjukkan bahwa agent mencatat penerapan dan pembukaan otomatis pada konfigurasi tersebut. Durasi ini mengukur interval dua tindakan, sehingga tidak digunakan sebagai MTTD atau MTTR.

Pengamatan lain menghasilkan temuan yang berbeda. Pada 27 September, agent mencatat kegagalan memuat ulang Nginx ketika mencoba membuka blokir otomatis karena layanannya sedang tidak aktif. Pada 30 September terdapat catatan pembukaan manual yang berhasil untuk IP tersebut. Perbedaan kedua kasus menunjukkan kegunaan menyimpan hasil tindakan aktual. Waktu kedaluwarsa yang ditampilkan kepada admin adalah jadwal. Untuk menyatakan pemulihan berhasil, penelitian memerlukan bukti tindakan atau akses sesudahnya. Kejadian historis ini berasal dari konfigurasi pengembangan dan dibahas terpisah dari hasil eksperimen akhir.

### 4.3.1 Workflow 1 pada penerimaan alert Wazuh

[TEMPEL ALUR-1. Panel (a) kanvas workflow aktif, (b) eksekusi cabang Telegram dan pesan yang cocok, (c) eksekusi rule 120000 dan riwayat IP Response yang cocok.]

Gambar 4.10. Eksekusi workflow penerima alert pada cabang notifikasi dan cabang hasil tindakan.

Pada [waktu], eksekusi [ID pertama] mengarahkan rule [ID skenario] ke Telegram. Pesan memuat [referensi yang juga terlihat pada alert]. Pada eksekusi [ID kedua], cabang 120000 mengirim tindakan [aksi] untuk [IP alias] dengan status [status agent]. Riwayat IP Response menunjukkan [hasil aktual] untuk tindakan tersebut.

### 4.3.2 Workflow 2 pada pengendalian IP manual

[TEMPEL ALUR-2. Panel (a) permintaan pada IP Response dan kanvas kontrol manual, (b) hasil PUT ke manager, (c) hasil agent dan status akhir pada dashboard. Gunakan satu tindakan yang sama.]

Gambar 4.11. Penelusuran satu perintah manual dari administrator sampai hasil agent.

Administrator meminta [block/unblock] untuk [IP alias] pada [waktu]. Pada eksekusi [ID workflow 2], manager melaporkan [hasil pengiriman dan agent tujuan]. Pada EC2 App, agent mencatat [status] dengan referensi tindakan [referensi]. Hasil itu masuk melalui eksekusi [ID workflow 1 untuk 120000]. IP Response kemudian menampilkan [keadaan yang terlihat]. Catat bagian terakhir yang mempunyai bukti jika penelusuran terhenti.

## 4.4 Hasil pengujian menurut skenario

### 4.4.1 S01. SQL injection dan perubahan IP

Pada 25 November 2026, permintaan pada halaman produk menghasilkan event sql_injection_attempt. Aplikasi menolak permintaan dengan HTTP 400. Catatan device_banned menyusul dengan request_id yang sama, sehingga keduanya dapat ditelusuri sebagai bagian dari satu percobaan. Pada Tabel 4.4, IP-A, IP-B dan IP-C mewakili alamat sumber berbeda yang tercatat di server.

Tabel 4.4. Kronologi satu percobaan S01 pada profil uji yang sama (UTC).

| Waktu | Sumber dan tahap | Hasil yang didukung oleh log |
|---|---|---|
| 08.27.31,626 | IP-A, permintaan produk | Event sql_injection_attempt dan HTTP 400 tercatat. |
| 08.27.31,646 | IP-A, penalti profil | Referensi profil tercatat, durasi 30 menit dengan batas waktu 08.57.31,639 UTC. |
| 08.29.50,408 | IP-B, akses biasa ke halaman produk | banned_device_request, HTTP 403 dan device_ref yang sama. Penolakan terjadi selama penalti masih aktif. |
| 08.30.56,710 | IP-C, akses berikutnya ke halaman produk | HTTP 403 dan waktu akhir penalti yang sama. Salinan baris yang tersedia terpotong pada bagian akhir device_ref. |

Baris dari IP-B merupakan bukti utama bahwa aplikasi masih membatasi profil ketika IP berubah. Browser tetap membawa cookie sah dan aplikasi dapat menghubungkannya dengan penalti yang aktif. Dua akses sesudah pemblokiran adalah pemeriksaan lanjutan dalam satu percobaan. Empat baris tersebut tidak memberikan waktu alert Wazuh, waktu Telegram, atau waktu penegakan Nginx untuk percobaan ini. [ISI-04] Pasangkan arsip mentah, kontrol pencarian biasa dan bukti lain dengan test_id sebelum memasukkan S01 ke rekap final.

### 4.4.2 S02. Integritas file atau varian pemindaian yang disetujui

Untuk cakupan FIM dalam proposal, pada 13 September agent mencatat penambahan file uji melalui rule dasar 554 dan perubahan isinya melalui rule 550. Alert khusus 110200 kemudian menandai perubahan pada file index.html di direktori uji. Perbandingan ukuran dan hash memberi dasar untuk menyatakan bahwa isi file berubah. Menyimpulkan bahwa halaman utama toko benar-benar diubah oleh pihak asing memerlukan bukti tambahan tentang jalur yang dilayani aplikasi, waktu perubahan, dan otorisasinya.

[ISI-05] Catat keputusan pembimbing. Jika S02 diganti dengan pemindaian jalur, pindahkan hasil FIM ke bagian pengujian pendukung. Gunakan tempat ini untuk hasil rule dasar, rule korelasi, keadaan akses setelah respons, serta kontrol navigasi normal pada versi pengganti.

### 4.4.3 S03. Brute force

Pada catatan pengembangan, lima upaya login gagal diikuti pesan Telegram untuk rule 110401. Pesan mencantumkan jenis kejadian autentikasi, endpoint pelanggan, agent, serta request_id. Bukti pembukaan otomatis pada konfigurasi dua menit di Subbab 4.3 menunjukkan satu siklus tindakan. Untuk hasil final, pelanggan dan administrator perlu diberi label varian terpisah karena endpoint serta rule-nya berbeda. [ISI-06] Lengkapi dengan login sah, satu kesalahan biasa, waktu pemenuh ambang dan hasil akses sesudah pemulihan.

### 4.4.4 S04. Credential stuffing

Log aplikasi tanggal 20 September menunjukkan event credential_stuffing_attempt dengan keterangan lima akun berbeda dalam sepuluh menit serta respons 429. Pengamatan lain menunjukkan kegagalan login dan penolakan pembatas laju tanpa catatan kategori yang sama. Keduanya menjawab pertanyaan berbeda: aplikasi dapat menahan login baru meskipun klasifikasi sebaran akun belum muncul pada log. Implementasi yang diperiksa menggunakan jendela geser untuk menghitung akun berbeda. [ISI-07] Simpan hasil versi final dengan request_id, jumlah referensi akun unik, alert 110420, hasil respons dan kontrol satu akun. Bukti lama dari versi berbeda tidak dihitung bersama.

### 4.4.5 S05. Otorisasi pesanan lintas akun

Dalam pengujian dua akun, akses dari akun B ke detail, pemeriksaan, verifikasi pembayaran, dan pembatalan terhadap pesanan akun A menghasilkan 404 pada keempat jalur yang diamati. Respons seragam membantu membatasi informasi tentang keberadaan objek. Status 404 sendiri juga dapat muncul untuk kode yang salah. Oleh karena itu hasil ini perlu dipasangkan dengan akses yang sah oleh A terhadap pesanan yang diketahui ada dan keadaan pesanan setelah permintaan B. [ISI-08] Lampirkan perbandingan A/B, isi respons yang disamarkan, serta status pesanan sebelum/sesudah. Catat kapan eskalasi berulang terjadi sebagai hasil terpisah dari pemeriksaan pemilik.

### 4.4.6 S06. Checkout abuse

Pada 1 Oktober, aplikasi mencatat checkout_abuse dengan keterangan active_pending_limit=account, limit=3 dan HTTP 429. Pengguna melaporkan bahwa pesanan keempat tidak dapat dibuat ketika tiga pesanan sebelumnya belum dibayar. Pada iterasi awal pengguna hanya melihat verifikasi diikuti pemuatan ulang. Setelah pesan peringatan ditambahkan, pengguna dapat memahami alasan checkout tertahan. Temuan ini memperlihatkan bahwa kontrol bisnis juga perlu memberikan umpan balik yang dapat dipahami pelanggan. [ISI-09] Dokumentasikan jumlah pesanan sebelum/sesudah penolakan, pesan pada layar, dan checkout normal setelah kondisi kuota kembali terpenuhi. Tiga log penolakan berurutan tidak otomatis merupakan tiga ulangan independen.

Untuk varian bot, simpan hasil validasi Turnstile dan keadaan pesanan sebelum dan sesudah penolakan pada transaksi sintetis. Pasangkan dengan satu checkout normal dari konfigurasi yang sama. Laporkan hasil varian ini terpisah dari batas tiga pesanan pending. Alert dasar dan notifikasi pola berulang mempunyai syarat yang berbeda.

### 4.4.7 S07. Voucher abuse

Kondisi yang menentukan keberhasilan adalah jumlah penukaran yang diterima serta nilai potongan yang tersimpan. Dua respons web yang terlihat berbeda belum menjawab apakah satu voucher terpakai dua kali. Catatan implementasi menunjukkan perlindungan saat penukaran voucher oleh akun yang sama diproses berdekatan. [ISI-10] Pasangkan bukti satu penukaran sah, penolakan berikutnya dan jumlah pemakaian akhir pada data uji. Pisahkan penolakan bisnis dari alert yang diwajibkan untuk pola terkait.

Untuk varian tambahan S07 yang disetujui, laporkan batas validasi, alasan voucher ditolak, subtotal dan diskon yang dihitung server, serta jumlah penukaran akhir. Pada percobaan permintaan berdekatan, jumlah pemakaian yang tersimpan menjadi dasar keputusan. Catatan penguncian transaksi pada kode menjelaskan mekanismenya. Beri label belum teruji jika bukti runtime belum tersedia.

### 4.4.8 S08. XSS

Log historis 2 November memperlihatkan xss_attempt, penalti profil, dan akses berikutnya berstatus 403 dari IP yang sama. Ketiga catatan mendukung kesimpulan bahwa sistem bereaksi pada peristiwa yang diklasifikasikan aplikasi sebagai XSS. Kesimpulan tentang keamanan tampilan keluaran memerlukan pemeriksaan tersendiri pada konteks render. [ISI-11] Sertakan perilaku tampilan untuk data uji inert dan teks sah, hasil klasifikasi, serta bukti rule 110110 pada varian resmi. Catat kemungkinan salah deteksi terhadap teks biasa yang menyerupai pola.

### 4.4.9 S09. Manipulasi webhook pembayaran

Hasil yang dicari adalah konsistensi status pesanan dengan status pembayaran yang sah. Kasus tanda tangan tidak cocok dan kasus nominal tidak sesuai memiliki penyebab berbeda. Rancangan memberi keduanya jejak yang dapat ditelusuri tanpa memasukkan alamat layanan pembayaran ke deny list secara otomatis. [ISI-12] Dokumentasikan kode respons, alert yang sesuai, status pesanan, dan jumlah pengiriman produk untuk masing-masing kasus serta satu transaksi sandbox sah. Hapus rahasia dan identitas pembayaran dari gambar. Sampai pasangan bukti itu tersedia, keberhasilan transaksi tidak dapat dihitung dari alert saja.

Pada kontrol pengiriman ulang notifikasi sandbox yang sah, cocokkan referensi transaksi, status pesanan akhir, serta jumlah pengiriman produk. Untuk variasi urutan notifikasi yang disetujui, catat urutan waktunya dan bandingkan status akhir dengan status sah penyedia. Catat penyimpangan walaupun kedua notifikasi memperoleh respons HTTP sukses.

### 4.4.10 S10. Enumerasi akun dan pemulihan

Dari sudut pengguna, kebocoran bisa muncul melalui teks, status HTTP atau perbedaan waktu respons yang berulang antara dua kondisi email. Panduan implementasi mencatat penyeragaman respons pada lupa sandi, pendaftaran dan kirim ulang verifikasi. [ISI-13] Laporkan status dan teks untuk dua kelompok email sintetis pada setiap jalur. Ukur waktu secara bergantian pada koneksi yang sama, lalu sajikan jumlah sampel, median dan rentangnya. Email privat yang diterima pemilik akun dan peringatan internal bagi admin dapat berbeda meski respons publik sama. Tarik kesimpulan sesuai variasi dan jumlah pengamatan.

Pada varian reset token, pasangkan satu pemulihan sah dengan hasil penolakan token uji tidak dikenal, kedaluwarsa, atau sudah digunakan. Catat apakah akun dapat menggunakan kredensial yang semestinya sesudah percobaan, jumlah perubahan yang benar-benar terjadi, dan alasan internal yang tersedia tanpa menyimpan nilai token. Perbandingan ini melengkapi pengamatan respons publik pada tiga jalur terkait email.

## 4.5 Evaluasi efektivitas pertahanan

Bukti awal menunjukkan mengapa laporan administrator membutuhkan pemisahan antara deteksi, tindakan, dan status. Pada S01, penolakan oleh aplikasi terbukti dari event khusus permintaan profil terblokir. Pada S06, keberhasilan yang dicari adalah tertahannya checkout saat kuota habis. Pada pengujian IP, ada kasus pembukaan otomatis yang tercatat berhasil dan ada kasus yang gagal saat Nginx tidak aktif. Menggabungkan ketiganya menjadi satu jumlah “serangan terblokir” akan menghilangkan informasi yang dibutuhkan untuk memutuskan perbaikan.

Tabel 4.5. Format laporan efektivitas untuk data resmi. Tanda “belum dihitung” menunjukkan belum tersedianya himpunan percobaan final berlabel.

| Pertanyaan evaluasi | Hasil saat penyusunan | Data yang menutup pertanyaan |
|---|---|---|
| Apakah kejadian terdeteksi dengan benar? | Belum dihitung lintas skenario. | TP, FN, FP, TN dan jumlah percobaan tanpa bukti memadai per skenario. |
| Apakah notifikasi dan respons berhasil? | Ada bukti fungsional pada beberapa kasus, tingkat keberhasilan belum dihitung. | Alert wajib, pesan yang cocok, kebijakan yang mewajibkan tindakan, serta tindakan yang terkonfirmasi. |
| Berapa lama sistem merespons? | Interval pemulihan pada satu uji singkat tersedia. MTTD dan MTTR agregat belum dihitung. | Pasangan waktu awal, alert dan tindakan dari percobaan yang sama, beserta jumlah pasangan lengkap. |
| Apakah admin melihat kondisi yang benar? | Fungsi operasional pernah digunakan. Proporsi kesesuaian belum dihitung. | Bandingkan daftar aktif dan riwayat terhadap host atau penalti aplikasi pada titik waktu yang sama. |
| Berapa perintah blokir yang berlaku pada host? | Belum dihitung pada versi eksperimen final. | Jumlah perintah IP yang dijalankan dan jumlah yang penerapannya terverifikasi. Cantumkan kasus yang terhenti sebelum pengiriman. |
| Bagaimana beban pada kedua EC2? | Seri sampel sebanding untuk tiga kondisi belum tersedia pada rekap. | Waktu UTC, interval, jumlah sampel, rerata CPU dan RAM per host, serta selisih terhadap idle. |

Tabel 4.6. Ketersediaan bukti untuk sepuluh skenario pada draf sebelum rekap final.

| Skenario | Bukti yang dapat dibahas sekarang | Pasangan bukti yang masih diperlukan untuk laporan final |
|---|---|---|
| S01 · SQL injection | Catatan penolakan input dan profil yang sama dari IP berikutnya. | Kontrol normal, alert manager dan hasil penegakan IP untuk uji yang sama. |
| S02 · FIM pada proposal | Alert file uji yang ditambah dan diubah. | Kontrol perubahan resmi dan pemulihan file. Jika beralih ke pemindaian jalur, gunakan data baru setelah disetujui. |
| S03 · Brute force | Alert pelanggan dan pemulihan otomatis pada uji 120 detik. | Ulangan pelanggan dan admin, kontrol login normal, serta durasi versi final. |
| S04 · Credential stuffing | Log lima akun berbeda dalam jendela pengamatan. | Alert, hasil penegakan dan akses setelah pulih pada rangkaian yang sama. |
| S05 · Akses pesanan | Empat jalur memberi 404 pada pengamatan lintas akun. | Kontrol pemilik, objek uji yang diketahui ada, serta data dan status pesanan sesudahnya. |
| S06 · Checkout | Log batas tiga pesanan tertunda dan penolakan berikutnya. | Jumlah pesanan sebelum/sesudah, kontrol normal, serta varian Turnstile tersendiri. |
| S07 · Voucher | Mekanisme validasi dan penguncian transaksi tersedia pada kode. | Diskon dan jumlah penukaran aktual per varian serta kontrol sah. |
| S08 · XSS | Catatan deteksi dan penalti profil pada uji awal. | Hasil render penanda inert, teks normal dan event manager yang cocok. |
| S09 · Pembayaran | Pemeriksaan tanda tangan dan nominal tersedia pada kode. | Bukti transaksi sandbox, status akhir, dan jumlah pengiriman pada kontrol pengiriman ulang. |
| S10 · Pemulihan akun | Jalur respons publik serta pemeriksaan token dapat ditelusuri di kode. | Pasangan email sintetis, distribusi waktu dan perubahan akun pada kontrol reset. |

Pada pemeriksaan 26 November 2026, lembar Percobaan pada berkas rekap lokal belum memuat baris percobaan. Tabel 4.6 memetakan bukti awal terhadap pekerjaan pengumpulan data. Setelah eksperimen, cantumkan versi, jumlah uji dan kontrol yang dinilai, data kurang, serta pembilang dan penyebut dari rekap resmi untuk setiap skenario.

[ISI-14] Ganti kolom hasil dengan rekap per S01–S10 dan kontrol normal, kemudian total berbobot jumlah percobaan. Sertakan minimal satu hasil yang menyimpang atau jelaskan cara memeriksa bila tidak ditemukan. Laporkan pengamatan CPU dan RAM yang direncanakan pada proposal, termasuk kondisi, interval, dan sampel yang hilang.

[TEMPEL REKAP. Setelah halaman laporan tersedia, tampilkan versi, periode, ringkasan sepuluh skenario, kontrol normal dan rincian satu test_id. Jika yang tersedia hanya Excel, beri judul sesuai sumber dan nyatakan status implementasi layar.]

Gambar 4.12. Sumber laporan efektivitas yang digunakan administrator pada versi [versi].

Pada versi [V], laporan dari [sumber aktual] mencakup [n] percobaan dan [n] kontrol normal. Untuk [skenario], [x] dari [y] perintah blokir yang dikirim terkonfirmasi pada host. Kasus [test_id] dapat ditelusuri dari [bukti]. Perhitungan ulang menghasilkan [nilai] dan tampilan menunjukkan [nilai]. Nyatakan penyebut nol sebagai tidak berlaku. Lengkapi hasil per skenario sebelum menulis kesimpulan agregat.

Untuk kedua EC2, laporkan [n sampel, interval, periode] pada kondisi idle, normal dan uji. Bandingkan rerata CPU dan RAM dengan kondisi idle dari host yang sama. Tulis hasil sebagai pengamatan pada beban penelitian dan catat proses lain yang ikut berjalan. Jika pengukuran ini belum dilakukan, nyatakan sebagai data pendukung yang masih kurang.

### 4.5.1 Keterbatasan dan interpretasi

Satu situs penelitian dengan akun sintetis mempunyai keragaman aktivitas lebih rendah dibandingkan toko yang digunakan publik. Alamat keluar dapat dipakai bersama, dan cookie hanya mengikat permintaan pada profil yang masih mengirimkannya. Penghitung tertentu berada di memori proses, sehingga restart atau pergantian versi dapat mengubah kondisi awal. Keterlambatan webhook, perbedaan jam dan penekanan log berulang juga dapat mengurangi jumlah pasangan data yang lengkap. Untuk menjaga keterulangan, pembahasan menyertakan versi, jumlah kasus, periode, serta alasan data yang tidak dapat dinilai. Persentase dari percobaan kecil selalu disertai pembilang dan penyebut.

# BAB V. PENUTUP

## 5.1 Kesimpulan

Rancangan penelitian menghubungkan konteks operasi toko dengan keputusan pertahanan yang dapat diperiksa administrator. Aplikasi mencatat peristiwa serta menegakkan otorisasi dan penalti profil. Wazuh menganalisis log dan dapat memerintahkan tindakan IP pada agent. n8n meneruskan peringatan dan hasil tindakan. Pemisahan ini memungkinkan administrator menelusuri di mana permintaan ditolak dan apakah tindakan pemulihan berhasil. Kesesuaian tampilan dashboard dengan keadaan sebenarnya harus dinilai pada waktu pengamatan yang sama.

Dalam satu percobaan SQL injection pada 25 November, aplikasi menolak permintaan awal, menerapkan penalti 30 menit dan menolak akses biasa dari IP kedua dengan referensi profil yang sama. Pada kasus checkout, permintaan yang melampaui batas tiga pesanan tertunda per akun memperoleh respons 429. Temuan ini mendukung fungsi kontrol pada kondisi yang diamati. Data yang tersedia belum cukup untuk menetapkan tingkat efektivitas gabungan sepuluh skenario atau menyimpulkan kemampuan mengenali seseorang pada semua perangkat.

[ISI-15] Setelah data resmi lengkap, jawab pertanyaan penelitian ketiga dengan angka dari Tabel 4.5, termasuk cakupan, kontrol normal, pembilang dan penyebut, serta satu keterbatasan yang memengaruhi interpretasi. Pertahankan hasil yang gagal di dalam kesimpulan bila memengaruhi jawaban penelitian.

## 5.2 Saran

Kejadian kegagalan memuat ulang Nginx menunjukkan manfaat pemeriksaan ulang keadaan aktual sesudah pembukaan terjadwal. Pengembangan selanjutnya dapat memprioritaskan rekonsiliasi status agent dan dashboard setelah layanan hidup kembali. Pada evaluasi profil, pembanding antara kebijakan IP saja dan kombinasi IP dengan penalti profil akan memperjelas tambahan manfaat serta dampaknya pada pengguna sah yang berbagi jaringan. Perluasan eksperimen tersebut sebaiknya dilakukan setelah sampel dan konfigurasi pada penelitian ini tercatat secara konsisten.

# Daftar Pustaka

[1] Verizon Business, “2025 Data Breach Investigations Report,” Verizon Business, 2025, bagian Retail, hlm. 80–81. [Daring]. Tersedia: https://www.verizon.com/business/resources/T5ea/reports/2025-dbir-data-breach-investigations-report.pdf

[2] Verizon Business, “2026 Data Breach Investigations Report,” Verizon Business, 2026. [Daring]. Tersedia: https://www.verizon.com/business/resources/Tb2/reports/2026-dbir-data-breach-investigations-report.pdf

[3] Merchant Risk Council, Visa Acceptance Solutions, Verifi, “2025 Global eCommerce Payments and Fraud Report,” Merchant Risk Council, Visa Acceptance Solutions, dan Verifi, 2025. [Daring]. Tersedia: https://merchantriskcouncil.org/learning/mrc-exclusive-reports/global-payments-and-fraud-report/2025-global-payments-and-fraud-report

[4] F. I. Farrel, I. Mardianto, A. S. Qamar, “Implementation of Security Information & Event Management (SIEM) Wazuh with Active Response and Telegram Notification for Mitigating Brute Force Attacks on the GT-I2TI Usakti Information System,” Intelmatics, vol. 4, no. 1, hlm. 1–7, 2024. doi: 10.25105/itm.v4i1.18529. https://doi.org/10.25105/itm.v4i1.18529

[5] A. Nelson, S. Rekhi, M. Souppaya, K. Scarfone, “Incident Response Recommendations and Considerations for Cybersecurity Risk Management: A CSF 2.0 Community Profile,” National Institute of Standards and Technology, Gaithersburg, MD, AS, NIST SP 800-61 Rev. 3, Apr. 2025. doi: 10.6028/NIST.SP.800-61r3. https://doi.org/10.6028/NIST.SP.800-61r3

[6] I. G. Adnyana, I. N. B. Hartawan, I. N. Arnawan, M. R. Aditya, “SOC Implementation for Cybersecurity Incident Handling Optimization,” Jurnal Krisnadana, vol. 5, no. 3, hlm. 689–699, 2026. doi: 10.58982/kjvrk872. https://doi.org/10.58982/kjvrk872

[7] OWASP Foundation, “API1:2023 Broken Object Level Authorization,” OWASP API Security Top 10, 2023. [Daring]. Tersedia: https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/

[8] D. Temoshok, J. Fenton, Y.-Y. Choong, N. Lefkovitz, A. Regenscheid, R. Galluzzo, J. Richer, “Digital Identity Guidelines: Authentication and Authenticator Management,” National Institute of Standards and Technology, Gaithersburg, MD, AS, NIST SP 800-63B-4, Jul. 2025. doi: 10.6028/NIST.SP.800-63B-4. https://doi.org/10.6028/NIST.SP.800-63B-4

[9] PCI Security Standards Council, “Payment Card Industry Data Security Standard: Requirements and Testing Procedures,” PCI SSC, versi 4.0.1, Jun. 2024, butir 8.3.4. [Daring]. Tersedia: https://www.pcisecuritystandards.org/document_library/?class=pcidss&doc=pci_dss

[10] T. Suryantoro, B. Purnomosidi D.P., W. Andriyani, “The Analysis of Attacks Against Port 80 Webserver with SIEM Wazuh Using Detection and OSCAR Methods,” dalam 2022 5th International Seminar on Research of Information Technology and Intelligent Systems (ISRITI), Yogyakarta, Indonesia, 2022, hlm. 1–6. doi: 10.1109/ISRITI56927.2022.10052950. https://doi.org/10.1109/ISRITI56927.2022.10052950

[11] Setiawan, “Implementasi Deteksi Anomali dan Respon Aktif Menggunakan Wazuh SIEM untuk Pencegahan Serangan Siber Berdasarkan Access Log pada Web Server Apache,” Skripsi S-1, Program Studi Informatika, Fakultas Sains dan Teknologi, UIN Sunan Kalijaga, Yogyakarta, Indonesia, 2024. [Daring]. Tersedia: https://digilib.uin-suka.ac.id/id/eprint/68096/

[12] A. P. Paramaputra, G. M. Suranegara, E. Setyowati, “Mitigation of Multi Target Denial of Service (DoS) Attacks Using Wazuh Active Response,” Journal of Computer Networks, Architecture and High Performance Computing, vol. 7, no. 2, hlm. 483–493, 2025. doi: 10.47709/cnahpc.v7i2.5755. https://doi.org/10.47709/cnahpc.v7i2.5755

[13] A. M. Winkler, P. Sharma, “Proactive threat detection in enterprise systems using Wazuh: A MITRE ATT&CK Evaluation,” Computers & Security, vol. 159, art. 104702, 2025. doi: 10.1016/j.cose.2025.104702. https://doi.org/10.1016/j.cose.2025.104702
