# BAB I. PENDAHULUAN

## 1.1 Latar Belakang Masalah

Perdagangan elektronik memudahkan pelaku usaha kecil menjual produk tanpa toko fisik. Salah satu bentuknya adalah toko produk digital, yaitu toko yang menjual barang tanpa wujud fisik seperti akun permainan, mata uang dalam permainan, dan item virtual. SALADINSHOP merupakan toko jenis ini. Toko menjual produk untuk beberapa permainan populer, seperti Minecraft, Blox Fruit, Fish It, dan Grow a Garden 2, yang terbagi ke dalam empat kategori: akun permainan, mata uang dan item dalam permainan, item kosmetik, serta langganan layanan permainan. Seluruh produk dikirim secara otomatis begitu pembayaran dinyatakan berhasil, baik berupa data akun maupun kode produk.

Pengiriman otomatis membuat toko produk digital memiliki risiko yang berbeda dari toko barang fisik. Barang fisik masih dapat ditahan apabila pembayaran ternyata bermasalah, sedangkan produk digital yang sudah terkirim tidak dapat ditarik kembali. Akibatnya, setiap kelemahan pada alur transaksi langsung menjadi kerugian, misalnya status pembayaran yang dapat dipalsukan, voucher yang dapat dipakai berulang kali, atau pesanan milik pelanggan lain yang dapat dibuka. Selain itu, toko menyimpan data akun, alamat email, dan riwayat pesanan pelanggan yang harus dijaga kerahasiaannya.

Ancaman terhadap aplikasi web pada sektor ritel tergolong tinggi. Laporan *Data Breach Investigations Report* (DBIR) 2025 mencatat 837 insiden pada sektor ritel, 419 di antaranya dengan pengungkapan data yang terkonfirmasi. Pola *system intrusion*, *social engineering*, dan *basic web application attacks* mencakup 93% pelanggaran pada sektor tersebut [1]. Pada laporan tahun 2026, eksploitasi kerentanan menjadi jalur akses awal pada 31% pelanggaran yang dianalisis [2]. Di sisi pembayaran, laporan industri juga menempatkan penyalahgunaan kebijakan oleh pelanggan, seperti penyalahgunaan promosi, sebagai masalah yang dihadapi pedagang daring [3].

Pengamanan pada tingkat kode, seperti validasi masukan, pembatasan jumlah permintaan, dan CAPTCHA, merupakan lapisan pencegahan yang penting. Namun, kontrol pencegahan tidak memberi tahu administrator ketika seseorang sedang mencoba menembus sistem. Tanpa pencatatan terstruktur dan pemantauan terpusat, administrator toko kecil yang tidak memiliki tim keamanan baru mengetahui serangan setelah kerugian terjadi. Oleh karena itu, toko memerlukan sistem yang dapat mendeteksi serangan, memberi tahu administrator, dan mengambil tindakan awal secara otomatis.

*Security Information and Event Management* (SIEM) dapat memenuhi kebutuhan tersebut. Farrel, Mardianto, dan Qamar menunjukkan bahwa Wazuh dengan *Active Response* dan notifikasi Telegram mampu mendeteksi dan memitigasi serangan *brute force* [4]. Pedoman penanganan insiden NIST juga menempatkan kemampuan mendeteksi, merespons, dan memulihkan layanan sebagai bagian dari pengelolaan risiko keamanan siber [5]. Adnyana dkk. kemudian menghubungkan Wazuh dengan n8n untuk meneruskan peringatan ke Telegram [6]. Akan tetapi, penelitian tersebut umumnya berhenti pada terbitnya peringatan dan terkirimnya notifikasi. Pada toko daring, masih ada pertanyaan lanjutan: apakah pemblokiran benar-benar berlaku di server, apakah pesanan tetap terlindungi, dan apakah administrator melihat status yang sama dengan keadaan sebenarnya.

Persoalan lain muncul dari identitas penyerang. Pemblokiran berdasarkan alamat IP mudah dihindari, karena penyerang cukup menyalakan VPN untuk memperoleh IP baru. Sebaliknya, satu alamat IP dapat dipakai bersama oleh banyak pelanggan sah, misalnya pada jaringan seluler atau Wi-Fi publik, sehingga blokir IP yang terlalu lama dapat merugikan pelanggan lain. Karena itu, sistem pertahanan perlu memperhitungkan identitas lain yang dibawa penyerang, seperti penanda perangkat pada browser dan akun yang sedang digunakan, serta menetapkan durasi pembatasan yang memiliki landasan.

Berdasarkan uraian tersebut, penelitian ini merancang, membangun, dan mengevaluasi sistem monitoring keamanan dan respons insiden otomatis pada SALADINSHOP. Aplikasi berjalan di Amazon EC2 dengan basis data Amazon RDS PostgreSQL. Wazuh berperan sebagai pendeteksi dan pengambil keputusan, Nginx sebagai penegak blokir IP, n8n sebagai penghubung notifikasi dan sinkronisasi, serta Telegram sebagai kanal peringatan bagi administrator. Efektivitas sistem diuji melalui sepuluh skenario serangan dan lalu lintas normal sebagai pembanding, dengan prosedur yang dapat diulang oleh peneliti lain.

## 1.2 Rumusan Masalah

Berdasarkan latar belakang, permasalahan dalam penelitian ini dirumuskan sebagai berikut.

1. Toko produk digital SALADINSHOP belum memiliki pemantauan keamanan terpusat yang dapat mengenali aktivitas mencurigakan dari log aplikasi, log Nginx, dan perubahan file.
2. Peringatan keamanan yang hanya tersimpan di dasbor pemantauan berisiko terlambat ditangani apabila tidak diteruskan kepada administrator secara otomatis.
3. Respons manual terhadap sumber serangan membutuhkan waktu, sehingga dampak serangan dapat berlangsung lebih lama.
4. Pemblokiran berdasarkan alamat IP saja dapat dihindari dengan mengganti IP, sedangkan blokir IP yang terlalu lama berisiko mengenai pelanggan sah yang memakai IP yang sama.
5. Status blokir di server dan status yang ditampilkan pada dasbor administrator dapat berbeda apabila tidak ada mekanisme sinkronisasi.
6. Efektivitas deteksi dan respons perlu dibuktikan melalui pengujian terkendali dengan metrik yang terukur.

## 1.3 Pertanyaan Penelitian

1. Bagaimana merancang arsitektur monitoring keamanan pada aplikasi web berbasis AWS EC2 dan Amazon RDS menggunakan Wazuh dan n8n?
2. Bagaimana membentuk dan mengorelasikan log aplikasi, log Nginx, serta kejadian *File Integrity Monitoring* agar dapat mendeteksi skenario serangan yang telah ditentukan?
3. Bagaimana mengotomatiskan notifikasi insiden dan pengendalian akses melalui Wazuh Active Response, n8n, Telegram, Nginx, dan dasbor administrator?
4. Bagaimana menyajikan hasil deteksi, tindakan blokir dan buka blokir, serta laporan efektivitas pertahanan pada dasbor administrator?
5. Seberapa efektif sistem dalam mendeteksi, mengirim notifikasi, dan menjalankan respons terhadap skenario pengujian?
6. Berapa nilai *Mean Time to Detect* (MTTD), *Mean Time to Respond* (MTTR), *detection rate*, *precision*, *false positive rate*, *notification success rate*, dan *blocking success rate* yang dihasilkan sistem?

## 1.4 Tujuan Penelitian

Sesuai dengan pertanyaan penelitian, tujuan penelitian ini adalah sebagai berikut.

1. Merancang arsitektur monitoring keamanan untuk SALADINSHOP yang menghubungkan aplikasi di EC2, basis data RDS, Wazuh, dan n8n.
2. Menyusun format log keamanan dan aturan deteksi Wazuh untuk sepuluh skenario serangan.
3. Membangun alur respons otomatis berupa blokir IP melalui Nginx, pembatasan perangkat dan akun oleh aplikasi, serta notifikasi Telegram melalui n8n.
4. Membangun dasbor administrator yang menampilkan kejadian keamanan, status dan riwayat blokir, serta laporan efektivitas.
5. Mengukur efektivitas deteksi, notifikasi, dan respons sistem melalui pengujian terkendali.
6. Menghitung nilai MTTD, MTTR, *detection rate*, *precision*, *false positive rate*, *notification success rate*, dan *blocking success rate*.

## 1.5 Manfaat Penelitian

### 1.5.1 Manfaat Teoritis

1. Menambah kajian penerapan SIEM dan respons insiden otomatis pada aplikasi e-commerce, khususnya toko produk digital.
2. Memberikan contoh pengukuran yang memisahkan penolakan oleh aplikasi, deteksi oleh SIEM, dan keberhasilan tindakan di server, sehingga kegagalan pada setiap lapisan dapat ditelusuri.
3. Menyediakan prosedur pengujian yang terdokumentasi sehingga dapat diulang dan dibandingkan oleh peneliti lain.

### 1.5.2 Manfaat Praktis

1. Membantu administrator toko kecil mengetahui serangan secara cepat melalui Telegram dan dasbor.
2. Mengurangi waktu respons awal melalui pemblokiran otomatis terhadap serangan yang jelas berbahaya.
3. Menyediakan jejak audit dari deteksi sampai pemulihan akses untuk evaluasi insiden.
4. Memberikan contoh rancangan keamanan berbiaya rendah dengan perangkat lunak sumber terbuka dan kombinasi AWS dengan server rumahan (*homelab*).

## 1.6 Batasan Masalah

1. Objek penelitian adalah aplikasi SALADINSHOP milik peneliti di AWS (EC2 dan RDS), dengan Wazuh sebagai SIEM dan n8n pada *homelab*. Pengujian memakai data sintetis dan Midtrans Sandbox, tanpa transaksi uang sungguhan.
2. Pengujian mencakup sepuluh skenario serangan pada lapisan aplikasi beserta lalu lintas normal sebagai pembanding. Serangan volumetrik seperti DDoS tidak diuji.
3. Penyerang dimodelkan sebagai pengguna dengan kemampuan menengah yang memakai browser, `curl`, skrip sederhana, dan VPN, tanpa eksploitasi *zero-day*. Khusus skenario *web defacement*, pelaku dimodelkan sebagai orang dalam yang memiliki akses sah ke server.
4. Pengenalan perangkat hanya memakai cookie bertanda tangan, tanpa *browser fingerprinting*. Penyerang yang berganti IP sekaligus berganti browser atau menghapus cookie, tanpa masuk ke akun yang sama, tidak dapat dikenali sebagai orang yang sama.

# BAB II. TINJAUAN PUSTAKA

## 2.1 Landasan Teori

### 2.1.1 Keamanan Informasi dan Pertahanan Berlapis

Keamanan informasi bertujuan menjaga tiga aspek, yaitu kerahasiaan (*confidentiality*), keutuhan (*integrity*), dan ketersediaan (*availability*). Pada toko daring, kerahasiaan berkaitan dengan data akun dan pesanan pelanggan, keutuhan berkaitan dengan harga, status pembayaran, dan file aplikasi, sedangkan ketersediaan berkaitan dengan kemampuan pelanggan sah untuk tetap berbelanja.

Tidak ada satu kontrol yang mampu menghadapi semua jenis serangan. Karena itu, pengamanan disusun secara berlapis (*defense in depth*). Kontrol pencegahan, seperti validasi masukan, *query* terparameter, pembatasan laju permintaan, dan CAPTCHA, berusaha menghentikan serangan sebelum berhasil. Kontrol deteksi dan respons, seperti pencatatan log, SIEM, dan pemblokiran otomatis, menangani serangan yang tetap terjadi dan memberi informasi kepada administrator.

### 2.1.2 Jenis Serangan pada Aplikasi E-Commerce

Penelitian ini menguji sepuluh kelompok serangan. Pengertian setiap serangan diuraikan sebagai berikut.

1. ***SQL injection*** adalah penyisipan perintah SQL melalui masukan pengguna agar *query* basis data berjalan di luar kehendak pengembang. Serangan ini dapat membocorkan atau mengubah data [7].
2. ***Web defacement*** **oleh orang dalam.** *Web defacement* adalah perubahan tampilan atau konfigurasi situs oleh pihak yang tidak berwenang, sehingga halaman yang diterima seluruh pengunjung ikut berubah. Perubahan ini berbeda dari mengubah tampilan melalui *inspect element*, yang hanya mengubah salinan halaman di browser pelakunya sendiri dan hilang ketika halaman dimuat ulang. Untuk mengubah halaman yang dikirim server, pelaku harus dapat menulis ke server. Pada penelitian ini pelaku adalah orang dalam (*malicious insider*), yaitu pengelola lain yang memiliki akses sah ke server lalu menyalahgunakannya, misalnya mengganti halaman toko menjadi promosi judi online atau mengganti kunci pembayaran agar dana pelanggan masuk ke akun pelaku. Perubahan file dideteksi dengan *File Integrity Monitoring* (FIM) [8].
3. ***Brute force*** adalah percobaan banyak kata sandi terhadap satu akun sampai salah satunya benar.
4. ***Credential stuffing*** adalah percobaan pasangan email dan kata sandi hasil kebocoran layanan lain terhadap banyak akun. Polanya berbeda dari *brute force* karena sasarannya banyak akun dengan sedikit percobaan per akun [9].
5. ***Broken Object Level Authorization*** (BOLA) terjadi ketika server tidak memeriksa apakah pengguna berhak atas objek yang diminta, misalnya akun B dapat membuka pesanan milik akun A hanya dengan mengganti kode pesanan [10].
6. ***Checkout abuse*** adalah penyalahgunaan proses pemesanan, misalnya membuat banyak pesanan palsu yang tidak dibayar menggunakan bot sehingga stok tertahan.
7. ***Voucher abuse*** adalah penyalahgunaan kode promosi, misalnya memakai voucher sekali pakai berulang kali atau memanipulasi nilai diskon yang dikirim browser.
8. ***Cross-site scripting*** (XSS) adalah penyisipan skrip ke halaman web agar dijalankan di browser pengguna lain [11].
9. **Manipulasi *webhook* pembayaran** adalah pengiriman pemberitahuan pembayaran palsu ke server toko agar pesanan yang belum dibayar dianggap lunas. Midtrans melindungi pemberitahuannya dengan `signature_key`, yaitu nilai *hash* SHA-512 dari nomor pesanan, kode status, nominal, dan *server key* [12].
10. **Enumerasi akun** adalah upaya mengetahui apakah suatu email terdaftar dengan membandingkan pesan, kode status, atau waktu respons pada fitur lupa kata sandi, pendaftaran, dan kirim ulang verifikasi.

### 2.1.3 SIEM dan Wazuh

SIEM adalah sistem yang mengumpulkan log dari berbagai sumber, menganalisisnya dengan aturan, lalu menghasilkan peringatan (*alert*) ketika ditemukan pola mencurigakan. Wazuh adalah platform SIEM sumber terbuka yang terdiri atas empat komponen utama [13].

1. **Wazuh Agent** dipasang pada server yang dipantau. Agent membaca file log dan memantau perubahan file, lalu mengirimkan kejadian ke manager melalui TCP 1514. Pendaftaran agent dilakukan melalui TCP 1515.
2. **Wazuh Manager** menerjemahkan setiap baris log dengan *decoder*, lalu mencocokkannya dengan *rule*. Setiap rule memiliki nomor identitas dan tingkat keparahan (*level*) 0–16.
3. **Wazuh Indexer** menyimpan alert agar dapat dicari.
4. **Wazuh Dashboard** menampilkan alert dalam bentuk antarmuka web.

Wazuh mengizinkan pembuatan rule sendiri (*custom rule*) agar deteksi sesuai dengan aplikasi yang dipantau [14]. Rule dapat bersifat tunggal, yaitu terpicu oleh satu kejadian, atau bersifat korelasi, yaitu terpicu apabila kejadian yang sama muncul beberapa kali dalam jangka waktu tertentu. Rule korelasi memakai atribut `frequency` (jumlah kejadian), `timeframe` (jendela waktu dalam detik), dan `same_field` (kolom yang harus sama, misalnya alamat IP). Misalnya, rule dengan `frequency="5"` dan `timeframe="60"` terpicu apabila lima kejadian dari IP yang sama muncul dalam 60 detik.

FIM pada Wazuh menyimpan nilai *checksum* dan atribut setiap file yang dipantau sebagai acuan, lalu membandingkannya dengan kondisi terbaru. Penambahan, perubahan, dan penghapusan file menghasilkan kejadian yang memuat *hash* sebelum dan sesudah perubahan [8]. Pada mode *whodata*, FIM memanfaatkan subsistem audit Linux sehingga setiap kejadian juga memuat pengguna dan proses yang mengubah file [8].

### 2.1.4 Active Response

*Active Response* adalah fitur Wazuh untuk menjalankan perintah secara otomatis ketika rule tertentu terpicu [15]. Manager memutuskan perintah mana yang dijalankan, sedangkan agent yang menjalankannya di server sasaran. Respons dapat bersifat *stateful*, yaitu dibatalkan otomatis setelah waktu tertentu (*timeout*). Pada penelitian ini, Active Response menjalankan skrip yang menambahkan alamat IP ke daftar blokir Nginx, lalu menghapusnya kembali setelah *timeout* berakhir.

### 2.1.5 Nginx sebagai Reverse Proxy

Nginx adalah server web yang dapat berperan sebagai *reverse proxy*, yaitu satu-satunya pintu masuk dari internet menuju aplikasi. Dengan demikian, aplikasi tidak perlu terbuka langsung ke internet. Nginx menyediakan direktif `deny` untuk menolak permintaan dari alamat IP tertentu dengan kode 403, direktif `limit_req` untuk membatasi laju permintaan, serta pencatatan log akses. Pada penelitian ini, Nginx berperan sebagai penegak blokir IP yang diperintahkan oleh Wazuh.

### 2.1.6 n8n dan Telegram

n8n adalah platform otomasi alur kerja (*workflow*) berbasis *low-code* yang menghubungkan berbagai layanan melalui *webhook* dan API [16]. n8n dapat dipasang sendiri (*self-hosted*) sehingga data alert tidak melewati layanan pihak ketiga. Telegram Bot API memungkinkan program mengirim pesan ke akun atau grup Telegram melalui permintaan HTTP. Dalam penelitian ini, n8n menerima alert dari Wazuh, memilah alert berdasarkan nomor rule, mengirim pesan Telegram, serta meneruskan hasil tindakan blokir ke dasbor administrator.

### 2.1.7 Infrastruktur AWS dan Tailscale

Amazon *Elastic Compute Cloud* (EC2) menyediakan mesin virtual dengan akses penuh ke sistem operasi. Amazon *Relational Database Service* (RDS) menyediakan basis data relasional terkelola, termasuk pencadangan otomatis. Kedua layanan ditempatkan di dalam jaringan AWS yang tersusun atas beberapa komponen berikut [17].

1. ***Virtual Private Cloud* (VPC)** adalah jaringan privat milik pengguna di AWS dengan rentang alamat IP sendiri, misalnya 172.31.0.0/16. Setiap akun memiliki *default VPC* di setiap region yang dapat langsung dipakai. Rentang alamat ditulis dalam notasi *Classless Inter-Domain Routing* (CIDR), yaitu alamat IP diikuti garis miring dan angka yang menunjukkan jumlah bit awal yang tetap. Semakin kecil angka tersebut, semakin besar rentangnya: blok /16 berisi 65.536 alamat, sedangkan blok /20 berisi 4.096 alamat.
2. **Subnet** adalah potongan rentang alamat VPC yang berada di satu *availability zone* (AZ). Subnet dipakai untuk mengelompokkan sumber daya dan menempatkannya di AZ tertentu. AWS mencadangkan lima alamat pada setiap subnet untuk keperluan jaringan. Subnet disebut publik apabila tabel rutenya memiliki jalur ke *internet gateway*, dan disebut privat apabila tidak memiliki jalur tersebut.
3. ***Route table*** menentukan ke mana lalu lintas dari suatu subnet dikirim. Rute `local` menghubungkan seluruh subnet di dalam VPC, sedangkan rute `0.0.0.0/0` menentukan jalur menuju internet.
4. ***Internet gateway*** adalah pintu dua arah antara VPC dan internet, sedangkan *NAT gateway* hanya mengizinkan server di subnet privat memulai koneksi keluar.
5. ***Security Group*** berfungsi sebagai *firewall* virtual pada tingkat instance. Security Group bersifat *stateful*, yaitu balasan atas koneksi yang diizinkan otomatis diterima, dan dapat merujuk Security Group lain sebagai sumber. ***Network ACL*** berfungsi pada tingkat subnet dan bersifat *stateless*, sehingga aturan masuk dan keluar harus ditetapkan terpisah.

AWS menyarankan agar basis data tidak dibuka ke publik dan hanya menerima koneksi dari sumber yang diperlukan [18]. Tailscale adalah layanan jaringan privat berbasis WireGuard yang menghubungkan perangkat di lokasi berbeda melalui terowongan terenkripsi tanpa membuka port ke internet.

### 2.1.8 Identitas pada Permintaan Web

Setiap permintaan dari browser membawa beberapa atribut yang dapat dipakai untuk mengenali pengirimnya.

1. **Alamat IP** ditentukan oleh jaringan, penyedia internet, atau VPN yang dipakai. Alamat ini mudah berubah dan dapat dipakai bersama oleh banyak orang.
2. **Cookie** disimpan di dalam browser dan dikirim kembali ke situs yang menerbitkannya. Karena tersimpan di browser, cookie tetap terkirim walaupun alamat IP berubah. Cookie dapat diberi tanda tangan *Hash-based Message Authentication Code* (HMAC) agar tidak dapat dipalsukan. Atribut `HttpOnly` mencegah cookie dibaca JavaScript, `Secure` membatasi pengiriman pada HTTPS, dan `SameSite` membatasi pengiriman pada permintaan lintas situs.
3. **Sesi login** menunjukkan akun yang sedang digunakan. Pada penelitian ini, sesi disimpan sebagai *JSON Web Token* (JWT) bertanda tangan di dalam cookie.
4. **User-Agent** berisi nama dan versi browser. Nilai ini mudah dipalsukan sehingga hanya cocok sebagai keterangan pendukung.

VPN hanya mengganti alamat IP. Cookie dan sesi yang tersimpan di browser tidak ikut berubah. Sebaliknya, browser lain, mode penyamaran (*incognito*), atau penghapusan cookie menghasilkan penyimpanan cookie yang baru.

### 2.1.9 Pembatasan Percobaan dan Durasi Penguncian

NIST SP 800-63B-4 mewajibkan pembatasan percobaan autentikasi yang gagal, dengan batas paling banyak 100 kegagalan berturut-turut per akun. Teknik tambahan yang disebutkan antara lain tantangan anti-bot dan waktu tunggu yang bertambah setelah setiap kegagalan [19]. *Payment Card Industry Data Security Standard* (PCI DSS) v4.0.1 butir 8.3.4 menetapkan bahwa akun dikunci setelah paling banyak 10 percobaan gagal, dengan durasi penguncian minimal 30 menit atau sampai identitas pengguna dikonfirmasi [20]. Persyaratan 8 dalam PCI DSS berlaku untuk akun karyawan, administrator, dan pihak ketiga, serta tidak berlaku untuk akun konsumen. Oleh karena itu, penelitian ini memakai angka 30 menit sebagai acuan praktik industri pembayaran, bukan sebagai kewajiban kepatuhan.

### 2.1.10 Model OSI

Model *Open Systems Interconnection* (OSI) membagi komunikasi jaringan menjadi tujuh lapisan, yaitu fisik, data link, jaringan, transport, sesi, presentasi, dan aplikasi. Model ini dipakai untuk menunjukkan lapisan mana yang menjadi sasaran setiap serangan dan lapisan mana yang menjadi tempat pertahanan diterapkan. Pada aplikasi web, lapisan sesi, presentasi, dan aplikasi sering digabung menjadi satu lapisan aplikasi dalam model TCP/IP. Pemetaan ke tujuh lapisan OSI tetap berguna untuk menjelaskan cakupan dan batasan pengujian.

### 2.1.11 Penanganan Insiden dan Metrik Evaluasi

NIST SP 800-61 Rev. 3 menempatkan penanganan insiden sebagai bagian dari pengelolaan risiko keamanan siber yang mencakup persiapan, deteksi, respons, dan pemulihan [5]. Evaluasi sistem deteksi menggunakan empat kemungkinan hasil. *True positive* (TP) adalah serangan yang terdeteksi, *false negative* (FN) adalah serangan yang tidak terdeteksi, *false positive* (FP) adalah aktivitas normal yang dianggap serangan, dan *true negative* (TN) adalah aktivitas normal yang tidak dianggap serangan. Dari keempat nilai tersebut dihitung *detection rate*, *precision*, dan *false positive rate*. Kecepatan sistem diukur dengan MTTD, yaitu rata-rata waktu sejak serangan dikirim sampai alert terbit, dan MTTR, yaitu rata-rata waktu sejak alert terbit sampai tindakan pertahanan berlaku [4].

## 2.2 State of the Art

Tabel 2.1 merangkum penelitian terdahulu yang berkaitan dengan penelitian ini.

Tabel 2.1. Perbandingan penelitian terdahulu.

| Peneliti (tahun) | Objek dan metode | Hasil | Celah yang diisi penelitian ini |
|---|---|---|---|
| Suryantoro dkk. (2022) [21] | Analisis serangan pada web server port 80 dengan Wazuh dan metode OSCAR. | Wazuh dapat memantau pemindaian port dan direktori, dengan deviasi waktu deteksi 1,402 detik. | Belum ada respons otomatis, notifikasi, dan sinkronisasi status ke aplikasi. |
| Farrel dkk. (2024) [4] | Wazuh Active Response dan Telegram untuk *brute force* pada sistem informasi kampus. | Seluruh skenario *brute force* terdeteksi dan dimitigasi, notifikasi Telegram diterima. | Hanya satu jenis serangan. Belum membedakan serangan ke satu akun dan ke banyak akun, serta belum menangani pergantian IP. |
| Setiawan (2024) [22] | Deteksi anomali dan Active Response berdasarkan log akses Apache pada lingkungan virtual Proxmox. | SQL injection, XSS, dan DoS terdeteksi dan sumbernya diblokir. | Server uji lokal, belum menyentuh logika bisnis seperti kepemilikan pesanan dan pembayaran. |
| Paramaputra dkk. (2025) [23] | Mitigasi DoS multi-sasaran dengan Wazuh Active Response. | Tingkat keberhasilan 100%, rata-rata deteksi 10,36 detik, rata-rata pemblokiran 50,36 detik. | Fokus pada ketersediaan. Belum menguji serangan aplikasi, kredensial, dan transaksi. |
| Winkler dan Sharma (2025) [24] | Evaluasi cakupan deteksi Wazuh terhadap teknik MITRE ATT&CK dengan Atomic Red Team. | *Precision* 91,4%, *recall* 85,2%, *false positive rate* 4,8%. | Lingkungan *enterprise*, bukan alur transaksi toko daring. |
| Adnyana dkk. (2026) [6] | Implementasi SOC sederhana dengan Wazuh, n8n, Docker, dan Telegram. | Log, alert Wazuh, pemrosesan n8n, dan Telegram terintegrasi. | Belum ada blokir yang ditegakkan di web server, belum ada konfirmasi hasil tindakan, dan belum ada dasbor status. |

Penelitian terdahulu menunjukkan bahwa Wazuh mampu mendeteksi serangan dan menjalankan respons otomatis, serta dapat dihubungkan dengan Telegram maupun n8n. Namun, ada empat hal yang belum dibahas. Pertama, serangan yang diuji umumnya terbatas pada serangan teknis seperti *brute force*, pemindaian, dan DoS, belum menyentuh logika bisnis toko seperti kepemilikan pesanan, voucher, dan pemberitahuan pembayaran. Kedua, pemblokiran hanya berdasarkan alamat IP, sehingga belum dibahas apa yang terjadi ketika penyerang berganti IP. Ketiga, keberhasilan respons umumnya dinilai dari terbitnya alert atau terkirimnya notifikasi, belum dari bukti bahwa blokir benar-benar berlaku di server dan tercermin di dasbor. Keempat, belum ada pembedaan jenis respons menurut tingkat bahaya serangan.

Penelitian ini tidak mengusulkan algoritma deteksi baru. Kontribusi penelitian ini adalah rancangan dan evaluasi sistem pertahanan tertutup (*closed-loop*) pada toko produk digital, yang mencakup:

1. log keamanan khusus aplikasi untuk sepuluh skenario, termasuk serangan pada logika bisnis;
2. respons bertingkat, yaitu blokir untuk serangan yang jelas berbahaya, pembatasan dan notifikasi untuk perilaku yang dapat juga dilakukan pelanggan biasa, serta penolakan dan peringatan untuk pemberitahuan pembayaran palsu;
3. pembatasan berlapis berdasarkan IP, perangkat, dan akun untuk menghadapi pergantian IP melalui VPN;
4. konfirmasi hasil tindakan dari server ke dasbor administrator; dan
5. evaluasi yang memisahkan deteksi, notifikasi, penegakan, dan kesesuaian status, dengan prosedur yang dapat diulang.

# BAB III. METODOLOGI PENELITIAN

## 3.1 Gambaran Umum Penelitian

Penelitian ini menggunakan pendekatan rancang bangun dengan evaluasi melalui eksperimen terkendali pada satu studi kasus. Artefak yang dihasilkan adalah sistem monitoring dan respons insiden yang terdiri atas pencatatan kejadian keamanan di aplikasi, aturan deteksi Wazuh, respons otomatis, integrasi notifikasi, dan dasbor administrator.

**Profil target.** Target pengujian adalah SALADINSHOP, toko produk digital yang menjual akun permainan, mata uang dalam permainan, dan item virtual dengan pengiriman otomatis setelah pembayaran berhasil. Fitur yang tersedia meliputi katalog dan pencarian produk, pendaftaran dan login pelanggan, lupa kata sandi, keranjang dan *checkout*, voucher, pembayaran melalui Midtrans Sandbox, serta dasbor administrator. Aset yang paling berharga adalah produk digital yang terkirim otomatis, status pembayaran, data akun pelanggan, dan akses administrator. Katalog toko pada lingkungan penelitian berisi dua belas produk yang dikelompokkan pada Tabel 3.1.

Tabel 3.1. Kategori produk pada SALADINSHOP.

| Kategori | Contoh produk | Rentang harga | Dampak bila transaksi dicurangi |
|---|---|---|---|
| Akun permainan | Akun Minecraft Java & Bedrock, akun Blox Fruit level maksimal, akun Fish It VIP, akun Grow a Garden 2 VIP | Rp150.000–Rp320.000 | Data akun terkirim dan tidak dapat ditarik kembali |
| Mata uang dan item | Minecoins 3200, Kitsune Fruit, Mythic Poseidon Fishing Rod, paket Golden Sprinkler | Rp65.000–Rp285.000 | Item atau saldo terpakai sebelum kecurangan diketahui |
| Item kosmetik | *Custom skin*, *custom cape*, paket akun dan *skin* | Rp19.999–Rp211.000 | Produk terkirim tanpa pembayaran yang sah |
| Langganan | Minecraft Realms Plus 3 bulan | Rp299.000 | Masa langganan aktif tanpa pembayaran yang sah |

**Profil penyerang.** Penyerang dimodelkan sebagai pengguna internet dengan kemampuan tingkat menengah. Penyerang dapat membuat akun sendiri, memakai browser dan alat pengembang browser, mengirim permintaan dengan `curl` atau skrip Python sederhana, serta mengganti alamat IP menggunakan VPN komersial. Penyerang tidak memiliki akses ke server, kode sumber, maupun kunci rahasia aplikasi (pengujian *gray-box*), dan tidak memakai eksploitasi *zero-day*. Profil ini dipilih karena mewakili ancaman yang paling mungkin dihadapi toko kecil, yaitu pelaku oportunis yang memakai teknik dan alat yang tersedia bebas.

**Profil orang dalam.** Skenario S02 memakai pelaku yang berbeda, yaitu pengelola lain yang ikut mengurus server, misalnya rekan atau pengembang lepas. Pelaku memiliki akun Linux dan kunci SSH sendiri dengan hak `sudo` pada EC2 aplikasi, sehingga tidak perlu menembus sistem dari luar. Pelaku menyalahgunakan akses tersebut untuk merugikan pemilik toko. Ancaman ini dipilih karena perubahan file di server hanya mungkin dilakukan oleh pihak yang memiliki akses, dan toko kecil sering berbagi akses server dengan pihak lain.

Tabel 3.2. Model ancaman.

| Pelaku | Kemampuan | Tujuan | Skenario |
|---|---|---|---|
| Pengunjung tanpa akun | Mengirim permintaan ke halaman publik, mengganti IP dengan VPN | Membaca atau mengubah data, mengetahui email terdaftar | S01, S08, S10 |
| Penebak kredensial | Mencoba kata sandi secara otomatis pada satu atau banyak akun | Mengambil alih akun pelanggan atau admin | S03, S04 |
| Pelanggan nakal | Memiliki akun sah dan dapat mengubah permintaan dari browser | Membuka pesanan orang lain, membuat pesanan palsu, memakai voucher berulang | S05, S06, S07 |
| Pemalsu pembayaran | Mengetahui alamat *webhook* dan format pemberitahuan pembayaran | Membuat pesanan belum dibayar dianggap lunas agar produk terkirim | S09 |
| Pengelola lain (orang dalam) | Memiliki akun Linux, kunci SSH, dan hak `sudo` pada EC2 aplikasi | Mengganti tampilan toko menjadi promosi judi online dan mengalihkan pembayaran ke akun Midtrans pelaku | S02 |

Unit analisis adalah satu percobaan, yaitu satu pelaksanaan varian skenario dengan kondisi awal dan hasil yang diharapkan yang telah ditetapkan sebelum pengujian. Variabel bebas adalah jenis aktivitas (serangan atau normal), jumlah pengulangan dalam jendela waktu, kepemilikan objek, dan alamat IP pada varian pergantian IP. Variabel terikat adalah respons aplikasi, alert Wazuh yang terbit, notifikasi Telegram, tindakan blokir, serta status pada dasbor. Versi aplikasi, aturan Wazuh, dan *workflow* n8n dicatat dan tidak diubah selama satu kelompok pengujian.

## 3.2 Tahapan Penelitian

Tahapan penelitian ditunjukkan pada Gambar 3.1.

![Tahapan penelitian](tahapan-penelitian.png)

Gambar 3.1. Tahapan penelitian.

Penelitian terdiri atas tujuh tahap. Tahap analisis kebutuhan menentukan apa yang harus dapat dilakukan administrator dan operasi toko yang perlu dilindungi. Tahap pengumpulan data mengumpulkan studi terdahulu, standar, dan sumber log. Tahap analisis metode menentukan pemicu deteksi, identitas yang dibatasi, dan jenis respons. Tahap perancangan sistem menghasilkan arsitektur, aturan deteksi, alur kerja, dan antarmuka. Tahap implementasi membangun seluruh komponen, lalu memeriksa kesiapannya. Apabila pencatatan atau alur uji belum berfungsi, proses kembali ke tahap implementasi. Apabila sudah siap, pengujian terkendali dijalankan, kemudian hasilnya dievaluasi dengan metrik yang telah ditetapkan.

### 3.2.1 Analisis Kebutuhan

Kebutuhan sistem diturunkan dari pekerjaan administrator ketika terjadi serangan. Administrator perlu mengetahui serangan apa yang terjadi, siapa yang dibatasi, apakah pembatasan benar-benar berlaku, dan kapan akses dipulihkan. Kebutuhan fungsional ditunjukkan pada Tabel 3.3 dan kebutuhan nonfungsional pada Tabel 3.4.

Tabel 3.3. Kebutuhan fungsional.

| Kode | Kebutuhan | Kriteria penerimaan |
|---|---|---|
| F1 | Aplikasi mencatat kejadian keamanan dalam format JSON | Setiap kejadian memuat jenis, waktu, IP, *endpoint*, kode status, `request_id`, dan referensi perangkat |
| F2 | Wazuh mendeteksi sepuluh skenario serangan | Setiap skenario memiliki rule yang terpicu pada kondisi uji |
| F3 | Sistem memblokir IP secara otomatis untuk serangan berbahaya | IP penyerang ditolak Nginx dengan kode 403 selama 30 menit, lalu pulih otomatis |
| F4 | Aplikasi membatasi perangkat dan akun penyerang | Perangkat yang sama tetap ditolak walaupun IP berganti |
| F5 | Administrator menerima notifikasi Telegram | Pesan memuat nomor rule, jenis serangan, IP, dan waktu |
| F6 | Dasbor menampilkan kejadian, status blokir, dan riwayatnya | Status pada dasbor sama dengan keadaan di server |
| F7 | Administrator dapat memblokir dan membuka blokir dari dasbor | Perintah sampai ke server dan hasilnya kembali ke dasbor |
| F8 | Dasbor menyajikan laporan efektivitas | Laporan menampilkan metrik per skenario beserta pembilang dan penyebutnya |

Tabel 3.4. Kebutuhan nonfungsional.

| Kode | Kebutuhan | Penjelasan |
|---|---|---|
| N1 | Keamanan jaringan | Basis data tidak dapat diakses dari internet; n8n tidak dibuka ke publik |
| N2 | Kerahasiaan | Kunci, token, dan nilai cookie tidak muncul di log maupun notifikasi |
| N3 | Ketahanan bukti | Alert disimpan di server terpisah dari server aplikasi |
| N4 | Dapat dipulihkan | Blokir otomatis berakhir sendiri sehingga salah blokir tidak permanen |
| N5 | Biaya rendah | Menggunakan perangkat lunak sumber terbuka dan *homelab* untuk n8n |

### 3.2.2 Pengumpulan Data

Data sekunder terdiri atas laporan industri [1]–[3], penelitian terdahulu pada Tabel 2.1, standar dan pedoman [5], [19], [20], serta dokumentasi resmi perangkat lunak yang digunakan. Data sekunder dipakai untuk menentukan skenario, parameter, dan dasar kebijakan respons.

Data primer diperoleh dari pengujian. Sumber data primer ditunjukkan pada Tabel 3.5. Setiap percobaan diberi `test_id` sebelum dimulai, misalnya S01-V1-U01 untuk percobaan serangan dan S01-V1-N01 untuk kontrol normal. `test_id` dihubungkan dengan `request_id` pada log aplikasi, ID alert Wazuh, dan ID eksekusi n8n. Seluruh waktu disimpan dalam UTC, dan jam semua mesin disinkronkan sebelum pengujian.

Tabel 3.5. Sumber data primer.

| Sumber | Lokasi | Data yang diambil |
|---|---|---|
| Log keamanan aplikasi | `security_events.log` di EC2 aplikasi | Jenis kejadian, waktu, IP, *endpoint*, kode status, `request_id`, `device_ref` |
| Log akses Nginx | `access.json.log` di EC2 aplikasi | IP, permintaan, kode status |
| Log Active Response | `saladinshop-active-response.log` di EC2 aplikasi | Aksi, IP, status, waktu penerapan |
| Alert Wazuh | Wazuh Dashboard dan `alerts.json` | Nomor rule, level, waktu alert |
| Eksekusi n8n | Menu *Executions* pada n8n | Cabang yang dijalankan, waktu |
| Telegram | Grup administrator | Isi dan waktu pesan |
| Basis data | Tabel kejadian, penalti, pesanan, dan voucher di RDS | Status pesanan, jumlah pemakaian voucher, status penalti |
| Dasbor administrator | Halaman Security Events, IP Response, Device & Akun Ban | Status yang dilihat administrator |
| Sumber daya server | `vmstat` dan `/proc/meminfo` pada kedua EC2 | Pemakaian CPU dan RAM |

### 3.2.3 Analisis Metode

#### a. Pembagian peran komponen

Pemblokiran tidak dilakukan oleh satu komponen saja. Tabel 3.6 menunjukkan pembagian peran dari pencatatan sampai penegakan.

Tabel 3.6. Peran komponen dalam pertahanan.

| Peran | Komponen | Tugas |
|---|---|---|
| Pencatat | Aplikasi Next.js, Nginx, FIM Wazuh | Mengenali kejadian mencurigakan dan menuliskannya ke log JSON |
| Pengumpul | Wazuh Agent di EC2 aplikasi | Membaca log dan mengirimkannya ke manager melalui TCP 1514 |
| Pengambil keputusan | Wazuh Manager di EC2 Wazuh | Mencocokkan kejadian dengan rule; jika rule terdaftar pada Active Response, memerintahkan agent menjalankan tindakan |
| Pelaksana | Skrip `saladinshop-ip-control.py` yang dijalankan agent | Memeriksa IP (harus IP publik dan bukan daftar pengecualian), menulis `deny IP;` ke file daftar blokir Nginx, menguji konfigurasi, memuat ulang Nginx, dan mencatat hasilnya |
| Penegak IP | Nginx | Menolak permintaan dari IP terblokir dengan kode 403 sebelum sampai ke aplikasi |
| Penegak perangkat dan akun | *Middleware* Next.js | Menolak permintaan dari perangkat atau akun yang tercatat pada tabel penalti di RDS |

Dengan pembagian ini, Wazuh Manager yang memutuskan, agent yang menjalankan, dan Nginx yang benar-benar menolak penyerang. Pembatasan perangkat dan akun tidak melalui Wazuh, melainkan dicatat dan ditegakkan oleh aplikasi. Wazuh tetap menerima log pembatasan tersebut untuk pemantauan.

#### b. Identitas yang dibatasi

Sistem membatasi tiga identitas sekaligus, yaitu alamat IP, perangkat, dan akun. Perangkat dikenali dengan cookie `sv_did` yang berisi UUID acak dan tanda tangan HMAC-SHA256. Cookie ini bersifat `HttpOnly`, `Secure`, dan `SameSite=Lax`, serta berlaku 30 hari. Untuk keperluan log, aplikasi tidak mencatat isi cookie, melainkan 12 karakter pertama dari *hash* SHA-256 sebagai `device_ref`. Tabel 3.7 menunjukkan hasil yang diharapkan ketika penyerang mencoba menghindari blokir.

Tabel 3.7. Perilaku sistem terhadap upaya penghindaran blokir.

| Tindakan penyerang setelah diblokir | IP | Cookie perangkat | Akun | Hasil yang diharapkan |
|---|---|---|---|---|
| Tetap di browser yang sama tanpa VPN | Sama | Sama | Sama | Ditolak Nginx (403) |
| Browser yang sama dengan VPN | Berubah | Sama | Sama | Ditolak *middleware* (403); rule 110603 terpicu dan IP baru ikut diblokir |
| Browser lain dengan VPN, login ke akun yang sama | Berubah | Baru | Sama | Ditolak karena akun dibatasi (403) |
| Browser lain tanpa VPN | Sama | Baru | — | Ditolak Nginx karena IP masih diblokir |
| Browser lain, mode *incognito*, atau cookie dihapus, dengan VPN dan tanpa login | Berubah | Baru | — | Lolos dan dianggap pengunjung baru (batasan penelitian) |

Baris terakhir merupakan batasan yang dinyatakan secara terbuka. Server tidak dapat melihat IP asli di balik VPN dan penelitian ini tidak memakai *browser fingerprinting*. Apabila penyerang tersebut menyerang lagi dari identitas baru, serangannya tetap terdeteksi dan diblokir kembali.

#### c. Respons bertingkat

Tidak semua kejadian mencurigakan pantas dibalas dengan blokir. Pelanggan biasa dapat saja memiliki beberapa pesanan belum dibayar atau salah memasukkan kode voucher. Sebaliknya, ada serangan yang berbahaya tetapi tidak dapat dihentikan dengan blokir IP. Karena itu, respons dibagi menjadi empat tingkat sebagaimana ditunjukkan pada Tabel 3.8.

Tabel 3.8. Tingkat respons.

| Tingkat | Skenario | Alasan | Tindakan |
|---|---|---|---|
| Blokir | S01, S03, S04, S05, S07 (manipulasi harga), S08 | Perilaku yang jelas bermaksud jahat dan tidak mungkin dilakukan pelanggan biasa melalui tampilan toko | Blokir IP 30 menit oleh Nginx; pada S01, S03, S04, S05, dan S08 ditambah pembatasan perangkat atau akun oleh aplikasi |
| Batasi dan beri tahu | S06, S07 (pemakaian ulang voucher), S10 | Perilaku yang juga dapat dilakukan pelanggan biasa | Permintaan ditolak atau dibatasi (kode 400/429); Telegram hanya dikirim jika pola berulang |
| Beri tahu dan pulihkan | S02 | Pelaku memakai akses sah ke server melalui SSH, sehingga blokir IP tidak menghentikannya dan dapat mengunci administrator yang sah | Alert dan Telegram memuat file, pengguna, dan proses yang mengubah file; administrator memulihkan file dan mencabut akses pelaku |
| Tolak dan beri peringatan | S09 | Pengirim *webhook* sah memakai IP penyedia pembayaran; memblokirnya dapat menghentikan seluruh pembayaran | Pemberitahuan palsu ditolak dan alert prioritas tinggi dikirim, tanpa blokir otomatis |

Untuk mencegah kelelahan akibat terlalu banyak peringatan (*alert fatigue*), rule kejadian tunggal pada tingkat "batasi dan beri tahu" hanya dicatat. Notifikasi Telegram hanya dikirim oleh rule korelasi, yaitu ketika kejadian yang sama berulang dari IP yang sama.

#### d. Durasi pembatasan

Durasi blokir merupakan keputusan kebijakan yang menimbang dua kepentingan. Blokir yang terlalu singkat tidak menghambat penyerang, sedangkan blokir yang terlalu lama atau permanen berisiko mengunci pelanggan sah yang kebetulan memakai IP yang sama. Tabel 3.9 membandingkan pilihan durasi yang dipertimbangkan.

Tabel 3.9. Perbandingan pilihan durasi blokir otomatis.

| Durasi | Kelebihan | Kekurangan | Keputusan |
|---|---|---|---|
| 5 menit | Risiko salah blokir paling kecil | Lebih singkat dari jendela deteksi 15 menit, sehingga serangan dapat diulang sebelum hitungan sebelumnya habis | Tidak dipilih |
| 10 menit | Cukup untuk menghentikan serangan otomatis sederhana | Lebih singkat dari jendela deteksi 15 menit dan di bawah acuan 30 menit pada standar industri pembayaran | Tidak dipilih |
| 30 menit | Sesuai acuan minimal PCI DSS 8.3.4 [20], lebih panjang dari jendela deteksi, dan pulih sendiri | Penyerang yang sabar dapat kembali setelah 30 menit; ditangani oleh deteksi ulang dan eskalasi | **Dipilih** |
| 60 menit | Efek jera lebih kuat | Pelanggan yang salah terblokir menunggu lebih lama | Dipakai hanya untuk pelanggaran berulang dalam 24 jam pada pembatasan perangkat dan akun |
| Permanen | IP tertutup selamanya | IP bukan identitas tetap, mudah berpindah tangan, dan penyerang cukup mengganti IP | Hanya dapat dilakukan administrator secara manual |

Selain lama blokir, kebijakan penguncian memerlukan dua angka lain, yaitu jumlah kegagalan yang memicu tindakan (*lockout threshold*) dan rentang waktu penghitungan kegagalan tersebut (*observation window*) [25]. Jumlah kegagalan ditetapkan lima kali, lebih ketat dari batas paling banyak sepuluh kali pada PCI DSS 8.3.4 [20]. Rentang waktu penghitungan ditetapkan 15 menit, sesuai nilai *Reset account lockout counter after* yang direkomendasikan *Windows security baseline* [26]. Pedoman yang sama mensyaratkan rentang penghitungan tidak lebih panjang dari lama penguncian [26]. Syarat ini terpenuhi karena rentang 15 menit lebih singkat dari blokir 30 menit, sehingga hitungan kegagalan selalu habis sebelum masa blokir berakhir. Rentang ini dipakai oleh detektor *brute force* dan *credential stuffing* pada aplikasi serta rule 110401 dan 110411 pada Wazuh.

Kebijakan yang dipakai adalah blokir IP otomatis selama 1800 detik (30 menit), serta pembatasan perangkat dan akun selama 30 menit yang naik menjadi 60 menit apabila pelanggaran berulang dalam 24 jam. Kenaikan durasi ini sejalan dengan prinsip waktu tunggu yang bertambah pada NIST SP 800-63B-4 [19]. Keputusan jangka panjang, termasuk blokir permanen, diserahkan kepada administrator setelah meninjau alert, sesuai dengan prinsip penanganan insiden yang menempatkan keputusan penahanan pada analisis petugas [5].

#### e. Pemilihan teknologi

Tabel 3.10 menjelaskan alasan pemilihan setiap teknologi beserta alternatif yang dipertimbangkan.

Tabel 3.10. Alasan pemilihan teknologi.

| Komponen | Alasan dipilih | Alternatif | Alasan alternatif tidak dipilih |
|---|---|---|---|
| Amazon EC2 | Akses penuh ke sistem operasi sehingga agent, Nginx, dan skrip blokir dapat dipasang | Vercel, AWS Amplify | Tidak mengizinkan pemasangan agent dan perubahan konfigurasi web server |
| Amazon RDS PostgreSQL | Basis data terkelola tanpa akses publik; PostgreSQL mendukung penguncian transaksi (*advisory lock*) yang dipakai untuk kuota voucher | PostgreSQL di EC2 yang sama | Dampak lebih besar jika server aplikasi diretas; pencadangan harus diurus sendiri |
| EC2 terpisah untuk Wazuh | Alert tetap utuh walaupun server aplikasi dikuasai penyerang; beban analisis tidak mengganggu aplikasi | Wazuh di server aplikasi | Berebut sumber daya dan log dapat dihapus penyerang |
| Wazuh | SIEM sumber terbuka dengan *custom rule*, korelasi, FIM, dan Active Response tanpa biaya lisensi | Splunk, IBM QRadar | Berlisensi berbayar |
| | | AWS CloudWatch dan GuardDuty | Tidak memahami logika aplikasi tanpa pengembangan tambahan, berbayar per volume data, dan tidak dapat memerintahkan Nginx |
| Nginx | Ringan, mendukung `deny` per IP, pembatasan laju, TLS, dan log JSON | Apache | Fungsi serupa, tetapi Nginx lebih ringan dan lazim di depan aplikasi Node.js |
| n8n di *homelab* | Dapat dipasang sendiri sehingga data alert tidak keluar ke pihak ketiga; alur mudah diubah tanpa mengubah konfigurasi Wazuh | Zapier, Make | Layanan berbayar dan data melewati pihak ketiga |
| Tailscale | Jaringan privat terenkripsi tanpa membuka port n8n ke internet | Membuka n8n ke publik | Menambah permukaan serangan |
| Telegram | Bot API gratis dan notifikasi langsung ke ponsel administrator | Email | Lebih lambat dan sering masuk folder spam |
| Cloudflare Turnstile | CAPTCHA gratis tanpa teka-teki gambar | Google reCAPTCHA | Turnstile lebih ramah privasi |
| Midtrans Sandbox | Uji pembayaran tanpa uang sungguhan dengan pemberitahuan bertanda tangan | Xendit | Setara; Midtrans dipilih untuk integrasi pembayaran |

### 3.2.4 Perancangan Sistem

#### a. Arsitektur sistem

Arsitektur sistem ditunjukkan pada Gambar 3.2.

![Arsitektur pertahanan](arsitektur-sistem-bab-3.png)

Gambar 3.2. Arsitektur sistem pertahanan SALADINSHOP.

Pelanggan mengakses toko melalui HTTPS ke Nginx pada TCP 443. Nginx meneruskan permintaan ke aplikasi Next.js yang hanya mendengarkan alamat lokal 127.0.0.1:3000, sehingga aplikasi tidak dapat diakses langsung dari internet. Aplikasi mengakses RDS PostgreSQL melalui jaringan privat pada TCP 5432. Aplikasi menulis log keamanan ke direktori yang dibaca Wazuh Agent, lalu agent mengirimkannya ke Wazuh Manager di EC2 terpisah. Manager mengirim alert terpilih ke n8n di *homelab* melalui Tailscale, lalu n8n meneruskannya ke Telegram. Untuk blokir otomatis, manager memerintahkan agent menjalankan skrip blokir, dan hasilnya dikirim kembali ke dasbor melalui n8n. Tabel 3.11 merangkum jalur jaringan yang digunakan.

Tabel 3.11. Jalur jaringan antarkomponen.

| Dari | Ke | Protokol dan port | Kegunaan |
|---|---|---|---|
| Internet | Nginx (EC2 aplikasi) | TCP 443 (dan 80 untuk pengalihan) | Akses pelanggan |
| Nginx | Next.js | TCP 3000 pada *loopback* | Meneruskan permintaan ke aplikasi |
| Next.js | RDS | TCP 5432, hanya dari Security Group aplikasi | Akses basis data |
| Wazuh Agent | Wazuh Manager | TCP 1515 dan 1514 | Pendaftaran agent dan pengiriman kejadian |
| Wazuh Manager | n8n | HTTPS melalui Tailscale | Pengiriman alert |
| n8n | Wazuh API | TCP 55000 melalui Tailscale | Perintah blokir dan buka blokir manual |
| Laptop administrator | Wazuh Dashboard | HTTPS 443 melalui Tailscale | Memantau alert dan status agent |
| n8n | Telegram | HTTPS | Notifikasi |
| n8n | Aplikasi | HTTPS | Sinkronisasi hasil tindakan ke dasbor |

#### b. Rancangan lingkungan AWS

Lingkungan AWS terdiri atas dua instance EC2 dan satu instance RDS di region Asia Pacific (Singapore), ap-southeast-1. Region ini dipilih karena paling dekat dengan pengguna di Indonesia. Konfigurasi setiap sumber daya ditunjukkan pada Tabel 3.12.

Tabel 3.12. Konfigurasi sumber daya AWS.

| Parameter | EC2 aplikasi | EC2 Wazuh | RDS PostgreSQL |
|---|---|---|---|
| Nama | ecommerce-app-skripsi | WAZUH | ecommerce-skripsi-rds |
| Tipe dan kapasitas | t3.small (2 vCPU, 2 GiB RAM) | t3.large (2 vCPU, 8 GiB RAM) | db.t3.micro (2 vCPU, 1 GiB RAM) |
| Sistem operasi atau *engine* | Ubuntu Server 24.04 LTS | Ubuntu Server 24.04 LTS | PostgreSQL 16.9 |
| Penyimpanan | EBS 20 GiB | EBS 50 GiB | gp3 20 GiB, *autoscaling* sampai 30 GiB |
| Enkripsi penyimpanan | Tidak aktif | Tidak aktif | Aktif (AWS KMS) |
| VPC | *Default VPC* saladinshop-vpc (172.31.0.0/16) | VPC yang sama | VPC yang sama |
| Subnet dan *availability zone* | saladinshop-subnet-1c (ap-southeast-1c) | saladinshop-subnet-1b (ap-southeast-1b) | *DB subnet group* berisi ketiga subnet; instance berada di ap-southeast-1a; Single-AZ |
| Alamat | IP publik untuk pelanggan dan IP privat | IP publik dan IP privat | Hanya IP privat; *Publicly accessible* = *No* |
| Security Group | app-sg | wazuh-sg | rds-sg |

Ketiga sumber daya ditempatkan pada satu VPC agar komunikasi antarkomponen, yaitu aplikasi ke basis data dan agent ke manager, berjalan melalui alamat privat dan tidak melewati internet. Setiap server berada pada subnet yang berbeda karena *default VPC* menyediakan satu subnet untuk setiap AZ, dan AWS menempatkan instance pada AZ yang tersedia ketika tidak dipilih secara khusus. Perbedaan AZ tidak memengaruhi konektivitas, karena rute `local` pada tabel rute VPC menghubungkan seluruh subnet. Konsekuensinya, lalu lintas antar-AZ dikenai biaya transfer data yang kecil dan latensi sedikit lebih tinggi daripada lalu lintas dalam satu AZ. Penempatan ini juga tidak memberikan ketersediaan tinggi, karena setiap komponen tetap berjalan sebagai satu instance.

Ketiga subnet memakai satu *route table* utama yang berisi dua rute. Rute 172.31.0.0/16 dengan tujuan *local* mengirim lalu lintas antaralamat di dalam VPC, seperti aplikasi ke basis data dan agent ke manager, langsung di dalam jaringan AWS. Rute 0.0.0.0/0 dengan tujuan *internet gateway* mengirim lalu lintas lain ke internet, sehingga pelanggan dapat mengakses toko dan kedua EC2 dapat menghubungi Midtrans, Telegram, serta jaringan Tailscale. VPC ini tidak memakai *NAT gateway*, karena seluruh server yang perlu menghubungi internet sudah memiliki IP publik dan basis data tidak perlu memulai koneksi keluar.

Aturan Security Group ditunjukkan pada Tabel 3.13. Security Group dirancang dengan prinsip hak akses minimum, baik untuk lalu lintas masuk maupun keluar. Aturan keluar tidak dibiarkan terbuka ke semua tujuan, melainkan dibatasi pada port yang benar-benar dipakai. Aturan rds-sg dan wazuh-sg tidak menggunakan alamat IP, melainkan merujuk langsung ke app-sg. Dengan cara ini, hanya instance yang memakai app-sg yang dapat membuka koneksi PostgreSQL dan mengirim kejadian ke manager, walaupun alamat IP instance tersebut berubah.

Tabel 3.13. Aturan Security Group.

| Security Group | Arah | Port | Sumber atau tujuan | Kegunaan |
|---|---|---|---|---|
| app-sg | Masuk | TCP 443, 80 | Internet (0.0.0.0/0) | Akses pelanggan melalui HTTPS dan pengalihan HTTP |
| app-sg | Masuk | TCP 22 | IP administrator (/32) | Pengelolaan server melalui SSH |
| app-sg | Keluar | TCP 5432 | rds-sg | Koneksi ke basis data |
| app-sg | Keluar | TCP 1514, 1515 | wazuh-sg | Pengiriman kejadian (1514) dan pendaftaran agent (1515) |
| app-sg | Keluar | TCP 443 | Internet | Midtrans, Turnstile, Telegram, serta repositori Docker dan Tailscale |
| app-sg | Keluar | TCP 80 | Internet | Pembaruan paket Ubuntu melalui `apt` |
| app-sg | Keluar | TCP 465, 587 | Internet | Pengiriman email melalui SMTP |
| app-sg, wazuh-sg | Keluar | UDP 3478 | Internet | Penemuan jalur Tailscale (STUN) |
| wazuh-sg | Masuk | TCP 1514, 1515 | app-sg | Menerima kejadian (1514) dan pendaftaran agent (1515) |
| wazuh-sg | Masuk | TCP 22, 443 | IP administrator (/32) | SSH dan akses cadangan Wazuh Dashboard; akses utama melalui Tailscale |
| wazuh-sg | Keluar | TCP 443 | Internet | Pengiriman alert ke n8n melalui Tailscale dan pembaruan sistem |
| rds-sg | Masuk | TCP 5432 | app-sg | Koneksi dari aplikasi |
| rds-sg | Keluar | — | Tidak ada aturan | Basis data tidak memulai koneksi; balasan kueri mengikuti koneksi masuk (*stateful*) |

Wazuh Agent memakai dua port dengan fungsi berbeda. TCP 1515 dipakai saat agent mendaftar ke manager dan memperoleh kunci, sedangkan TCP 1514 dipakai untuk mengirim kejadian secara terus-menerus. Setelah agent terdaftar, komunikasi rutin hanya melalui TCP 1514. Aturan port 1515 tetap dipertahankan agar agent dapat didaftarkan ulang tanpa mengubah Security Group, misalnya setelah agent dipasang kembali atau kuncinya diganti. Risiko aturan ini kecil karena port 1515 hanya menerima koneksi dari app-sg, bukan dari internet.

*Default VPC* dipilih karena seluruh subnetnya sudah memiliki jalur ke *internet gateway*, sehingga EC2 aplikasi dapat langsung diakses pelanggan tanpa konfigurasi jaringan tambahan. Konsekuensinya, subnet tempat RDS berada juga merupakan subnet publik. Basis data tetap tidak dapat dijangkau dari internet karena dua lapis perlindungan. Pertama, RDS tidak memiliki IP publik (*Publicly accessible* = *No*). Kedua, rds-sg hanya menerima koneksi dari app-sg. Praktik terbaik AWS adalah menempatkan basis data pada subnet privat yang tidak memiliki rute ke internet [18]. Pemisahan tersebut tidak diterapkan pada penelitian ini untuk menyederhanakan konfigurasi dan menekan biaya, dan dibahas sebagai keterbatasan.

EC2 Wazuh memakai tipe yang lebih besar daripada EC2 aplikasi karena Wazuh Manager, Indexer, dan Dashboard berjalan pada satu mesin dan pengindeksan alert membutuhkan memori yang besar. Dokumentasi Wazuh merekomendasikan 4 vCPU dan 8 GiB RAM untuk 1–25 agent [27]. Kebutuhan memori tersebut terpenuhi, sedangkan jumlah vCPU dinilai cukup karena hanya satu agent yang dipantau. Kecukupan ini diperiksa melalui pengukuran CPU dan RAM pada Bab 4.

Kapasitas penyimpanan disesuaikan dengan isi setiap server. EC2 aplikasi memakai 20 GiB untuk sistem operasi, *image* kontainer aplikasi, dan file log, dengan ruang cadangan untuk pembaruan *image* saat *deploy*. EC2 Wazuh memakai 50 GiB sesuai rekomendasi Wazuh untuk 1–25 agent dengan retensi alert selama 90 hari [27], karena indeks alert terus bertambah selama pengujian.

Basis data memakai kelas db.t3.micro karena beban yang dilayani hanya transaksi sintetis dari satu aplikasi. Kelas *burstable* ini mampu melayani lonjakan beban singkat dan termasuk kelas dengan biaya terendah. PostgreSQL 16.9 merupakan versi yang tersedia di RDS saat basis data dibuat, masih berada dalam masa dukungan standar sehingga tidak memerlukan biaya *Extended Support*, dan didukung oleh Prisma. Penyimpanan 20 GiB dengan *autoscaling* sampai 30 GiB mencegah basis data kehabisan ruang tanpa harus mengalokasikan kapasitas besar sejak awal. Penyimpanan basis data dienkripsi dengan AWS KMS, sedangkan volume EBS kedua EC2 belum dienkripsi. Basis data dijalankan dalam mode Single-AZ untuk menekan biaya, sehingga tidak tersedia *failover* otomatis apabila AZ ap-southeast-1a mengalami gangguan.

Kedua EC2 memakai *image* resmi Ubuntu Server 24.04 LTS yang sama agar konfigurasi dan pembaruan keamanannya seragam. Akses administrator ke kedua EC2 menggunakan *key pair* yang berbeda untuk setiap server, bukan kata sandi, sehingga hanya pemilik kunci privat yang dapat masuk. Kedua instance juga mewajibkan IMDSv2, yaitu versi layanan metadata EC2 yang memerlukan token sesi sehingga lebih sulit disalahgunakan melalui permintaan palsu dari aplikasi. Langkah pembuatan setiap sumber daya tidak diuraikan pada bab ini. Nilai konfigurasi yang benar-benar dipakai, beserta tangkapan layarnya, disajikan pada Subbab 4.1, sedangkan langkah lengkapnya dimuat pada lampiran.

Komponen yang berada di luar AWS, yaitu n8n di *homelab*, dihubungkan dengan kedua EC2 melalui jaringan privat Tailscale. Setiap perangkat yang tergabung memperoleh alamat privat 100.x.x.x yang hanya dapat dijangkau oleh perangkat lain di jaringan yang sama. Perangkat yang dirancang tergabung ditunjukkan pada Tabel 3.14.

Tabel 3.14. Rancangan perangkat pada jaringan Tailscale.

| Perangkat | Lokasi | Peran pada jaringan privat |
|---|---|---|
| EC2 aplikasi | AWS, saladinshop-subnet-1c | Menerima hasil tindakan dari n8n untuk ditampilkan di dasbor |
| EC2 Wazuh | AWS, saladinshop-subnet-1b | Mengirim alert ke n8n dan menerima panggilan Wazuh API pada TCP 55000 |
| Server n8n | *Homelab* | Menerima alert, mengirim notifikasi Telegram, dan memanggil Wazuh API |
| Laptop administrator | Jaringan administrator | Membuka Wazuh Dashboard dan mengelola kedua EC2 |

Dengan rancangan ini, port n8n dan Wazuh API tidak dibuka ke internet. Wazuh Dashboard juga dibuka melalui alamat Tailscale EC2 Wazuh, sehingga akses administrator tidak bergantung pada IP publik rumah yang dapat berubah sewaktu-waktu. Aturan port 443 dari IP administrator pada wazuh-sg hanya berfungsi sebagai akses cadangan.

#### c. Rancangan pencatatan

Pencatatan dirancang agar setiap kejadian dapat ditelusuri dari aplikasi sampai alert. Wazuh Agent pada EC2 aplikasi membaca tiga file log berformat JSON yang ditunjukkan pada Tabel 3.15. Format JSON dipilih karena Wazuh dapat langsung memecah setiap baris menjadi kolom dengan *decoder* bawaan, sehingga rule cukup memeriksa nilai kolom tanpa *decoder* tambahan.

Tabel 3.15. Sumber log yang dibaca Wazuh Agent.

| File log | Penulis | Isi | Dipakai untuk |
|---|---|---|---|
| `security_events.log` | Aplikasi Next.js | Kejadian keamanan, misalnya pola SQL injection, login gagal berulang, dan akses pesanan milik akun lain | Rule skenario S01–S10 dan rule lintas skenario |
| `access.json.log` | Nginx | Setiap permintaan HTTP, termasuk permintaan yang ditolak dengan kode 403 karena IP terblokir | Bukti penegakan blokir dan pelacakan permintaan |
| `saladinshop-active-response.log` | Skrip `saladinshop-ip-control.py` | Hasil blokir dan buka blokir beserta statusnya | Rule 120000 untuk sinkronisasi dasbor |

Setiap baris pada `security_events.log` memuat kolom yang ditunjukkan pada Tabel 3.16. Kolom yang sama dipakai oleh seluruh jenis kejadian, sedangkan keterangan tambahan, misalnya jumlah akun berbeda pada *credential stuffing*, ditambahkan sesuai jenis kejadian.

Tabel 3.16. Kolom log kejadian keamanan.

| Kolom | Isi | Kegunaan |
|---|---|---|
| `event_type` | Jenis kejadian, misalnya `sql_injection_attempt` | Kunci pencocokan rule Wazuh |
| Waktu | Waktu kejadian dalam UTC | Perhitungan MTTD dan urutan kejadian |
| IP sumber | Alamat IP pengirim permintaan | Sasaran blokir IP dan korelasi per IP |
| *Endpoint* dan kode status | Alamat yang diminta dan respons aplikasi | Bukti pencegahan, misalnya 400 atau 429 |
| `request_id` | Penanda unik setiap permintaan | Menghubungkan log, alert, pesan Telegram, dan `test_id` |
| `device_ref` | 12 karakter pertama *hash* SHA-256 cookie perangkat | Pembatasan perangkat tanpa mencatat isi cookie |

Nilai cookie, token, kata sandi, dan alamat email asli tidak dicatat. Apabila akun perlu dirujuk, aplikasi mencatat referensi akun yang sudah di-*hash*. Dengan cara ini, log tidak menjadi sumber kebocoran data baru apabila dibaca pihak lain.

Selain membaca log, agent memantau integritas file penting melalui FIM. Cakupan pemantauan ditunjukkan pada Tabel 3.17.

Tabel 3.17. Cakupan FIM pada EC2 aplikasi.

| Lokasi | Alasan dipantau | Contoh penyalahgunaan |
|---|---|---|
| `/etc/nginx` | Konfigurasi Nginx langsung menentukan halaman yang diterima pengunjung setelah Nginx dimuat ulang | Mengganti halaman utama toko dengan halaman promosi judi online |
| `.env` aplikasi | Menyimpan kunci Midtrans dan kunci rahasia lain | Mengganti kunci Midtrans dengan kunci milik pelaku agar pembayaran pelanggan masuk ke akun pelaku |
| `docker-compose.aws.yml` dan `Dockerfile` | Menentukan isi kontainer aplikasi saat *deploy* | Menanam perubahan yang ikut ter-*build* pada *deploy* berikutnya |

Folder kode sumber (`src` dan `public`) tidak dipantau karena isinya berubah pada setiap *deploy* yang sah, dan pemantauan folder tersebut sebelumnya menimbulkan alert palsu setiap kali administrator menjalankan `git pull` (Tabel 4.5 nomor 12). Perubahan pada folder tersebut juga tidak langsung mengubah situs, karena aplikasi berjalan dari *image* kontainer yang harus di-*build* ulang terlebih dahulu. FIM dijalankan dalam mode *whodata*, sehingga setiap alert memuat pengguna yang login, pengguna efektif setelah `sudo`, dan nama proses yang mengubah file. Pencatatan isi perubahan (`report_changes`) diaktifkan pada konfigurasi Nginx agar administrator melihat baris yang disisipkan, tetapi tidak diaktifkan pada `.env` agar kunci rahasia tidak ikut tersalin ke alert. Setiap pengelola memakai akun Linux dan kunci SSH masing-masing, karena tanpa akun terpisah pelaku tidak dapat dibedakan dari pengelola lain. Rule FIM hanya terpicu untuk path pada Tabel 3.17, sehingga perubahan pada folder sistem seperti `/etc/apt` saat pembaruan paket tidak mengirim notifikasi. File daftar blokir `/etc/nginx/conf.d/90-saladinshop-blocklist.conf` dikecualikan dari rule tersebut, karena file ini diubah oleh Active Response setiap kali IP diblokir atau dibuka blokirnya.

#### d. Rancangan aturan deteksi dan respons

Setiap jenis kejadian yang dicatat aplikasi dipetakan ke rule Wazuh. Rule tunggal terpicu oleh satu kejadian, sedangkan rule korelasi terpicu oleh kejadian berulang dari IP yang sama dalam jendela waktu tertentu. Tabel 3.18 menunjukkan rancangan rule beserta parameternya. Nomor rule dan parameter dicocokkan kembali dengan konfigurasi aktif pada hari pengujian.

Tabel 3.18. Rancangan rule Wazuh.

| Skenario | Kejadian aplikasi | Rule dan parameter | Tindakan |
|---|---|---|---|
| S01 | `sql_injection_attempt` | 110100 tunggal (level 12) | Blokir otomatis; Telegram |
| S02 | Perubahan file penting yang dipantau FIM (mode *whodata*) | 110200 file diubah, 110201 file ditambah, dan 110202 file dihapus (level 12), hanya untuk path pada Tabel 3.17; alert memuat pengguna dan proses | Telegram, tanpa blokir; pemulihan dan pencabutan akses oleh administrator |
| S03 | `user_login_failed`, `admin_login_failed` | Pelanggan: 110400 tunggal (level 5) dan 110401 korelasi, 5 kegagalan pada akun yang sama dalam 900 detik (level 12). Admin: 110410 tunggal (level 6) dan 110411 korelasi, 5 kegagalan dari IP yang sama dalam 900 detik (level 13) | Blokir otomatis; Telegram |
| S04 | `credential_stuffing_attempt`, `account_takeover_attempt` | 110420 *credential stuffing* (level 13); 110421 pengambilalihan akun (level 13) | Blokir otomatis; Telegram |
| S05 | `unauthorized_object_access_attempt` | 110500 tunggal (level 8); 110501 korelasi, 3 kejadian dalam 300 detik (level 12) | Blokir otomatis dan Telegram oleh 110501 |
| S06 | `checkout_abuse`, `bot_order_attempt` | 110510 dan 110512 tunggal (level 6); 110511 korelasi 3 dalam 600 detik (level 10); 110513 korelasi 3 dalam 300 detik (level 10) | Telegram hanya oleh 110511 dan 110513 |
| S07 | `voucher_abuse_attempt`, `checkout_tampering_attempt` | 110520 voucher ditolak (level 5); 110521 pemakaian ulang (level 8); 110524 manipulasi harga (level 10) | Telegram oleh 110521; blokir otomatis dan Telegram oleh 110524 |
| S08 | `xss_attempt` | 110110 (level 10) | Blokir otomatis; Telegram |
| S09 | `invalid_payment_callback` | 110530 tanda tangan salah (level 12); 110531 nominal tidak cocok (level 13) | Telegram prioritas tinggi, tanpa blokir |
| S10 | `user_password_reset_abuse`, `registration_existing_email` | 110540 (level 5) dan 110542 (level 3) tunggal; 110541 banjir permintaan (level 8); 110543 korelasi 3 dalam 900 detik (level 8) | Telegram hanya oleh 110541 dan 110543 |
| Lintas skenario | Pembatasan perangkat dan akun | 110601 dan 110602 (level 10); 110604 (level 8); 110603 perangkat terblokir kembali dari IP baru (level 12) | Blokir otomatis oleh 110603; Telegram |
| — | Hasil tindakan agent | 120000 (level 12) | Sinkronisasi ke dasbor |

Tindakan setelah rule terpicu diatur pada konfigurasi Wazuh Manager dengan parameter yang ditunjukkan pada Tabel 3.19.

Tabel 3.19. Parameter respons pada Wazuh Manager.

| Blok konfigurasi | Parameter | Nilai | Arti |
|---|---|---|---|
| `<command>` | `name` dan `executable` | saladinshop-ip-control, `saladinshop-ip-control.py` | Skrip blokir yang dijalankan agent |
| `<command>` | `timeout_allowed` | yes | Skrip dapat dipanggil ulang untuk membuka blokir |
| `<active-response>` | `location` | local | Skrip dijalankan oleh agent yang mengirim kejadian, yaitu agent EC2 aplikasi |
| `<active-response>` | `rules_id` | 110100, 110110, 110401, 110411, 110420, 110421, 110501, 110524, 110603 | Rule yang memicu blokir otomatis (tingkat "blokir" pada Tabel 3.8) |
| `<active-response>` | `timeout` | 1800 | Blokir dibuka otomatis setelah 30 menit |
| `<integration>` | `name` | custom-n8n | Skrip integrasi yang mengirim alert ke n8n |
| `<integration>` | `alert_format` | json | Alert dikirim utuh dalam format JSON |
| `<integration>` | `rule_id` | Rule serangan, rule pola berulang, dan 120000 | Rule yang diteruskan ke n8n dan Telegram |

Rule kejadian tunggal, yaitu 110500, 110510, 110512, 110520, 110540, dan 110542, sengaja tidak dimasukkan ke `<integration>`. Rule tersebut tetap tercatat dan dapat dilihat pada Wazuh Dashboard, tetapi tidak mengirim pesan, agar administrator tidak menerima terlalu banyak notifikasi. Rule S02, S06, S09, dan S10, serta rule pemakaian ulang voucher pada S07, juga tidak dimasukkan ke `<active-response>`. Rule S02 tidak dimasukkan karena pelakunya berada di dalam server, sedangkan rule lainnya hanya memerlukan pembatasan oleh aplikasi dan notifikasi. Sebaliknya, rule 110524 dimasukkan karena kolom harga seperti `total_amount` dan `discount_amount` tidak pernah dikirim oleh tampilan toko, sehingga kejadian ini hanya dapat ditimbulkan oleh permintaan yang sengaja diubah.

#### e. Rancangan alur kerja n8n

Alur kerja pertama ditunjukkan pada Gambar 3.3. Alur ini menerima alert dari Wazuh dan memilih tujuan berdasarkan nomor rule.

![Alur notifikasi dan sinkronisasi](workflow-1-alert-dan-hasil.png)

Gambar 3.3. Alur kerja penerima alert dan hasil tindakan.

Node *Webhook* menerima alert dan memeriksa token pengirim. Node *Edit Fields* merapikan kolom yang dibutuhkan. Node *Switch* memilih cabang berdasarkan nomor rule. Untuk rule skenario, cabang *Send to Telegram* mengirim pesan kepada administrator. Untuk rule 120000, cabang *Sync IP Response to Dashboard* mengirim hasil tindakan agent ke API aplikasi, sehingga dasbor dapat membedakan perintah yang masih menunggu dari blokir yang sudah berlaku.

Alur kerja kedua ditunjukkan pada Gambar 3.4. Alur ini menjalankan perintah blokir dan buka blokir yang diminta administrator dari dasbor.

![Alur pengendalian IP manual](workflow-2-kontrol-manual.png)

Gambar 3.4. Alur kerja pengendalian IP manual.

Aplikasi memeriksa sesi administrator, lalu mengirim permintaan ke *webhook* n8n. n8n meminta token sesi dari Wazuh API, kemudian mengirim perintah Active Response ke agent tujuan. Agent menjalankan skrip blokir, dan hasilnya kembali ke dasbor melalui cabang rule 120000 pada alur kerja pertama.

#### f. Rancangan antarmuka administrator

Dasbor administrator terdiri atas lima halaman. Halaman Security Events menampilkan kejadian keamanan beserta nomor rule yang dipetakan. Halaman IP Response menampilkan daftar IP yang sedang diblokir, mode dan masa berlakunya, serta riwayat tindakan. Halaman Device & Akun Ban menampilkan perangkat dan akun yang sedang dibatasi. Halaman Audit Logs menampilkan tindakan administrator. Halaman Laporan Efektivitas menampilkan hasil pengujian per skenario. Rancangan halaman IP Response ditunjukkan pada Gambar 3.5 dan rancangan laporan efektivitas pada Gambar 3.6.

![Wireframe IP Response](wireframe-ip-response.png)

Gambar 3.5. Rancangan antarmuka IP Response.

![Wireframe laporan efektivitas](wireframe-laporan-efektivitas.png)

Gambar 3.6. Rancangan antarmuka laporan efektivitas.

Pada laporan efektivitas, administrator memilih versi konfigurasi dan periode uji, lalu melihat jumlah percobaan, metrik per skenario, dan rincian setiap percobaan. Setiap persentase ditampilkan bersama pembilang dan penyebutnya agar dapat dihitung ulang.

#### g. Pemetaan pada lapisan OSI

Tabel 3.20 memetakan pertahanan dan pengujian pada tujuh lapisan OSI.

Tabel 3.20. Pemetaan pertahanan pada lapisan OSI.

| Lapisan | Yang diamankan | Komponen dan parameter | Skenario |
|---|---|---|---|
| 7 Aplikasi | Masukan, logika bisnis, dan autentikasi | Validasi dan deteksi pola di Next.js, pemeriksaan pemilik pesanan, Turnstile, pembatas laju, rule Wazuh, n8n, Telegram | S01–S10 |
| 6 Presentasi | Pengodean dan tanda tangan data | TLS; *decode* URL sampai tiga putaran sebelum deteksi; HMAC-SHA256 pada cookie perangkat; SHA-512 pada *webhook* Midtrans | S01, S08, S09, varian VPN |
| 5 Sesi | Sesi login dan pencabutannya | JWT HS256 dalam cookie `HttpOnly`, berlaku 7 hari; pembatasan akun mencabut sesi | S03, S04, S05, S10 |
| 4 Transport | Port yang terbuka | Security Group: 443/80 publik; 5432 hanya dari aplikasi; 1514/1515 antar-EC2 | Pemeriksaan konfigurasi |
| 3 Jaringan | Alamat IP dan isolasi jaringan | `deny` Nginx melalui Active Response (1800 detik); VPC; Tailscale; IP privat dikecualikan dari blokir | S01–S05, S07 (manipulasi harga), S08, varian VPN |
| 2 Data link | — | Dikelola AWS | Di luar cakupan |
| 1 Fisik | — | Pusat data AWS | Di luar cakupan |

### 3.2.5 Implementasi Metode dan Rancangan Pengujian

#### a. Urutan implementasi

Implementasi dilakukan dengan urutan sebagai berikut: (1) menyiapkan EC2 aplikasi, RDS, Nginx, dan aplikasi dalam kontainer Docker; (2) menambahkan pencatatan kejadian keamanan berformat JSON pada aplikasi; (3) memasang Wazuh Manager pada EC2 terpisah dan mendaftarkan agent; (4) memasang rule dan Active Response; (5) memasang n8n di *homelab* dan menghubungkannya melalui Tailscale; (6) membangun alur notifikasi dan sinkronisasi; serta (7) membangun halaman dasbor administrator. Setelah itu dilakukan pemeriksaan kesiapan, yaitu satu kejadian dapat ditelusuri sampai alert, satu blokir dapat dikonfirmasi, dan akses pulih setelah blokir berakhir.

#### b. Skenario pengujian

Tabel 3.21 merinci sepuluh skenario pengujian beserta pencegahan, deteksi, dan respons yang diharapkan.

Tabel 3.21. Skenario pengujian.

| Skenario | Cara uji | Pencegahan | Deteksi dan respons |
|---|---|---|---|
| S01 SQL injection | Pola SQL pada kolom pencarian produk | Deteksi pola setelah URL di-*decode*, lalu ditolak 400; *query* terparameter melalui Prisma | Rule 110100; blokir IP 30 menit oleh Nginx dan perangkat 30 menit oleh *middleware* |
| S02 *Web defacement* oleh orang dalam | Akun pengelola kedua (V1) mengubah konfigurasi Nginx sehingga halaman utama menampilkan promosi judi online; (V2) mengganti kunci Midtrans pada `.env` dengan kunci milik pelaku | Akun Linux dan kunci SSH terpisah untuk setiap pengelola; izin file `.env` terbatas | FIM 110200 dengan *whodata*; Telegram memuat file, pengguna, dan proses; pemulihan file dan pencabutan akses oleh administrator; tanpa blokir IP |
| S03 *Brute force* | Lima login gagal pada satu akun dalam 15 menit | Pembatas login (pelanggan 30 per 15 menit; admin 5 per 15 menit dan Nginx 5 per menit); Turnstile | Rule 110401 (pelanggan) dan 110411 (admin); blokir IP dan perangkat 30 menit; akun korban tidak dibatasi |
| S04 *Credential stuffing* | Login ke lima akun berbeda dari satu IP dalam 15 menit | Login berikutnya dari IP itu ditolak 429 walaupun kata sandi benar | Rule 110420; blokir IP dan perangkat 30 menit |
| S05 BOLA | Akun B membuka, memeriksa, membatalkan, dan memverifikasi pesanan milik akun A | Setiap *query* pesanan mensyaratkan pemilik sama dengan akun yang login; akun lain menerima 404 | Rule 110500 dan 110501; blokir IP 30 menit; perangkat dan akun dibatasi setelah 3 kejadian dalam 10 menit |
| S06 *Checkout abuse* | Membuat pesanan keempat saat tiga pesanan belum dibayar; *checkout* tanpa token Turnstile | Maksimal 3 pesanan belum dibayar per akun dan 5 per IP, kedaluwarsa 15 menit; Turnstile | Rule 110510–110513; ditolak 429/400; Telegram hanya untuk pola berulang |
| S07 *Voucher abuse* | Memakai voucher sekali pakai dua kali; mengubah nilai diskon; melebihi kuota | Diskon dihitung server; satu kali per akun; kuota total 100 penukaran dengan penguncian transaksi | Rule 110520 dan 110521: ditolak 400, Telegram untuk pemakaian ulang. Rule 110524: manipulasi harga ditolak, blokir IP 30 menit oleh Nginx, dan Telegram |
| S08 XSS | Penanda skrip tidak berbahaya pada kolom pencarian | Deteksi pola setelah URL di-*decode*; *output encoding* React | Rule 110110; blokir IP dan perangkat 30 menit |
| S09 Manipulasi *webhook* | Pemberitahuan palsu dengan tanda tangan salah atau nominal berbeda | Verifikasi tanda tangan SHA-512 dan pencocokan nominal | Rule 110530 dan 110531; ditolak 403/400 dan alert prioritas tinggi, tanpa blokir |
| S10 Enumerasi akun | Membandingkan email terdaftar dan tidak terdaftar pada lupa kata sandi, pendaftaran, dan kirim ulang verifikasi | Pesan dan kode status yang sama; waktu respons minimum 900 ms ditambah acak 0–200 ms; pembatas laju | Rule 110540–110543; dibatasi 429; Telegram hanya untuk pola berulang |

Skenario S02 mempertahankan *web defacement* sesuai proposal. Karena perubahan file di server hanya dapat dilakukan oleh pihak yang memiliki akses, pelakunya dimodelkan sebagai orang dalam pada Subbab 3.1. Dua varian dipilih karena dampaknya paling merugikan bagi toko daring. Varian pertama merusak reputasi dengan menampilkan promosi judi online kepada seluruh pengunjung. Varian kedua mengalihkan pembayaran pelanggan ke akun Midtrans milik pelaku tanpa mengubah tampilan toko, sehingga sulit disadari. Halaman judi online pada pengujian adalah halaman tiruan tanpa tautan ke situs judi sungguhan, dan kunci Midtrans pelaku adalah nilai uji atau akun Sandbox kedua. Kontrol normal berupa *deploy* sah melalui `git pull` tidak boleh memicu notifikasi.

#### c. Lingkungan dan alat uji

Agar pengujian dapat diulang oleh peneliti lain, lingkungan dan alat uji dicatat pada Tabel 3.22.

Tabel 3.22. Lingkungan dan alat uji.

| Kategori | Rincian |
|---|---|
| Sasaran | URL toko uji, versi kode (*commit*), versi rule Wazuh, versi *workflow* n8n |
| Perangkat penguji | Laptop dengan Kali GNU/Linux Rolling, Chromium 146.0.7680.153, Mozilla Firefox 140.8.0esr, alat pengembang browser, `curl` 8.19.0, dan Python 3.13.12 |
| Pergantian IP | Free VPN Proxy 1VPN versi 4.2.3, dipasang sebagai ekstensi browser, dengan server VPN di Singapura |
| Data uji | Akun sintetis A dan B, voucher uji, pesanan sintetis, Midtrans Sandbox |
| Pengamatan | Log aplikasi, Wazuh Dashboard, n8n *Executions*, Telegram, dasbor administrator |
| Waktu | Seluruh mesin disinkronkan; waktu dicatat dalam UTC |

#### d. Prosedur pengujian

Setiap percobaan dijalankan dengan langkah yang sama.

1. Mencatat versi kode dan konfigurasi, lalu memastikan aplikasi, Nginx, agent, manager, dan n8n aktif.
2. Memastikan IP dan perangkat penguji tidak sedang diblokir serta kondisi objek uji sesuai prasyarat.
3. Menjalankan kontrol normal pada *endpoint* yang sama, misalnya pencarian produk biasa.
4. Mengirim serangan, lalu mencatat waktu, IP, `request_id`, dan kode respons.
5. Memeriksa kejadian pada log aplikasi.
6. Memeriksa alert dan nomor rule pada Wazuh.
7. Memeriksa eksekusi n8n dan pesan Telegram.
8. Untuk skenario yang memblokir, memeriksa baris `deny` di Nginx, log Active Response, akses penguji (harus 403), serta varian pergantian IP.
9. Memeriksa status pada dasbor administrator.
10. Menunggu blokir berakhir dengan sendirinya sebelum percobaan berikutnya.

Setiap varian diulang minimal sepuluh kali sesuai proposal, dan setiap percobaan serangan dipasangkan dengan kontrol normal. Untuk skenario korelasi, satu rangkaian permintaan sampai ambang terpenuhi dihitung sebagai satu percobaan. Apabila konfigurasi diubah, data sesudahnya dicatat sebagai versi eksperimen baru.

#### e. Etika pengujian

Pengujian hanya dilakukan terhadap sistem milik peneliti, menggunakan akun dan data sintetis. Kunci, token, nilai cookie, dan data pribadi disamarkan pada naskah dan lampiran. Pengujian dihentikan apabila berpotensi merusak data atau menimbulkan biaya yang tidak terkendali.

### 3.2.6 Evaluasi Hasil dan Metrik

Label serangan atau normal ditetapkan sebelum percobaan dijalankan. Percobaan serangan yang menghasilkan alert sesuai rule sasaran dihitung sebagai TP, sedangkan yang tidak menghasilkan alert dalam batas waktu pengamatan dihitung sebagai FN. Kontrol normal yang menghasilkan alert dihitung sebagai FP, sedangkan yang tidak menghasilkan alert dihitung sebagai TN. Apabila pencatatan gagal, percobaan ditandai sebagai data hilang dan dilaporkan terpisah, bukan dihitung sebagai TN. Metrik yang digunakan ditunjukkan pada Tabel 3.23.

Tabel 3.23. Metrik evaluasi.

| No | Metrik | Rumus | Arti |
|---|---|---|---|
| 1 | *Detection rate* (*recall*) | TP / (TP + FN) × 100% | Persentase serangan yang terdeteksi |
| 2 | *Precision* | TP / (TP + FP) × 100% | Persentase alert yang benar-benar berasal dari serangan |
| 3 | *False positive rate* | FP / (FP + TN) × 100% | Persentase aktivitas normal yang dianggap serangan |
| 4 | *Notification success rate* | Notifikasi Telegram yang diterima / alert yang wajib dinotifikasi × 100% | Keandalan jalur notifikasi |
| 5 | *Blocking success rate* | Blokir yang terverifikasi di Nginx / perintah blokir yang dijalankan × 100% | Keandalan penegakan blokir |
| 6 | Kesesuaian dasbor | Status dasbor yang sama dengan keadaan server / jumlah pemeriksaan × 100% | Ketepatan informasi bagi administrator |
| 7 | MTTD | Rata-rata (waktu alert Wazuh − waktu serangan dikirim) | Kecepatan deteksi |
| 8 | MTTR | Rata-rata (waktu blokir terkonfirmasi − waktu alert Wazuh) | Kecepatan respons |
| 9 | Latensi notifikasi | Rata-rata (waktu pesan Telegram − waktu alert Wazuh) | Kecepatan notifikasi |
| 10 | Beban sumber daya | Rata-rata CPU (%) dan RAM (MiB) per server pada kondisi diam, normal, dan pengujian | Dampak sistem terhadap server |

Setiap persentase dilaporkan bersama pembilang dan penyebutnya, dan setiap rata-rata waktu dilaporkan bersama median serta jumlah pasangan data. Penyebut nol dilaporkan sebagai "tidak berlaku". Pada S02, tindakan penegakan berupa pemulihan file dan pencabutan akses oleh administrator, sehingga S02 tidak dihitung pada *blocking success rate* dan MTTR. Untuk skenario dengan tingkat respons "batasi dan beri tahu", keberhasilan pengendalian bisnis, seperti tertahannya pesanan keempat atau ditolaknya voucher kedua, dinilai terpisah dari perhitungan deteksi.

## 3.3 Jadwal Penelitian

[isi: ganti Bulan 1–3 dengan bulan sebenarnya. Sumber daya AWS dibuat pada 20 September 2026 dan uji pendahuluan berlangsung sejak 20 September 2026.]

Tabel 3.24. Jadwal penelitian.

| No | Kegiatan | Bulan 1 | Bulan 2 | Bulan 3 |
|---|---|---|---|---|
| 1 | Identifikasi masalah dan studi literatur | ✓ | | |
| 2 | Analisis kebutuhan, model ancaman, dan skenario uji | ✓ | | |
| 3 | Rancangan dasbor dan instrumen pengukuran | ✓ | ✓ | |
| 4 | Implementasi aplikasi, AWS, Wazuh, dan n8n | | ✓ | |
| 5 | Pemeriksaan kesiapan dan uji coba | | ✓ | ✓ |
| 6 | Pengujian dan pengumpulan data | | | ✓ |
| 7 | Perhitungan metrik, pembahasan, dan penulisan laporan | | | ✓ |

# BAB IV. HASIL DAN PEMBAHASAN

Bab ini menyajikan hasil setiap tahap penelitian sesuai urutan pada Gambar 3.1, yaitu hasil implementasi lingkungan, aturan deteksi, alur notifikasi, dan dasbor administrator, kemudian hasil pengujian sepuluh skenario, evaluasi efektivitas, dan pembahasan. Teks dalam kurung siku, misalnya [isi: ...], adalah tempat data hasil pengujian yang diisi setelah eksperimen resmi selesai.

## 4.1 Hasil Implementasi Lingkungan AWS

Lingkungan penelitian dibangun sesuai rancangan pada Tabel 3.12. Seluruh sumber daya AWS, yaitu VPC, subnet, Security Group, kedua EC2, dan RDS, dibuat dan dikonfigurasi pada 20 September 2026. Konfigurasi yang benar-benar dipakai pada saat pengujian ditunjukkan pada Tabel 4.1.

Tabel 4.1. Konfigurasi aktual sumber daya AWS.

| Parameter | EC2 aplikasi | EC2 Wazuh | RDS PostgreSQL |
|---|---|---|---|
| Nama | ecommerce-app-skripsi | WAZUH | ecommerce-skripsi-rds |
| Region dan *availability zone* | ap-southeast-1c | ap-southeast-1b | ap-southeast-1a |
| Sistem operasi atau *engine* | Ubuntu Server 24.04 LTS (AMI ubuntu-noble-24.04-amd64-server-20260610) | Ubuntu Server 24.04 LTS (AMI yang sama), Wazuh 4.14.7 | PostgreSQL 16.9 |
| Tipe instance | t3.small (2 vCPU, 2 GiB RAM) | t3.large (2 vCPU, 8 GiB RAM) | db.t3.micro (2 vCPU, 1 GiB RAM), Single-AZ |
| Penyimpanan | EBS 20 GiB, tidak dienkripsi | EBS 50 GiB, tidak dienkripsi | gp3 20 GiB (3000 IOPS), *autoscaling* sampai 30 GiB, dienkripsi AWS KMS |
| Jaringan | saladinshop-vpc (172.31.0.0/16), saladinshop-subnet-1c, IP privat 172.31.14.94 | saladinshop-vpc, saladinshop-subnet-1b, IP privat 172.31.23.40 | saladinshop-vpc, *subnet group* default-vpc-0bc87219026dc9e80 (saladinshop-subnet-1a, 1b, 1c), port 5432; *Publicly accessible*: No |
| Security Group | app-sg | wazuh-sg | rds-sg |

Rincian konfigurasi setiap komponen disajikan pada subbab berikut, dimulai dari jaringan VPC, kemudian EC2 aplikasi, EC2 Wazuh, basis data, Security Group, dan jaringan privat Tailscale. Bagian yang dibahas diberi bingkai merah pada tangkapan layar. Nomor akun AWS, ARN, alamat *endpoint* basis data, nama pengguna utama basis data, dan alamat IP administrator disamarkan.

### 4.1.1 Jaringan VPC

Seluruh sumber daya penelitian berada di dalam satu VPC bernama saladinshop-vpc. Jaringan ini terdiri atas tiga subnet, satu *route table*, dan satu *internet gateway*. Hubungan antarkomponen tersebut ditunjukkan pada Gambar 4.1.

![Resource map VPC](gambar-bab4/vpc-resource-map.png)

Gambar 4.1. *Resource map* saladinshop-vpc.

*Resource map* dibaca dari kiri ke kanan. saladinshop-vpc berisi tiga subnet, yaitu saladinshop-subnet-1a, saladinshop-subnet-1b, dan saladinshop-subnet-1c, yang masing-masing berada di AZ berbeda. Garis penghubung menunjukkan bahwa ketiga subnet memakai *route table* yang sama, rtb-0be47894a30ce3226. *Route table* tersebut terhubung ke *internet gateway* igw-0f9fbe55a26335fca sebagai satu-satunya jalur menuju jaringan di luar VPC.

Rentang alamat VPC ditunjukkan pada Gambar 4.2.

![CIDR VPC](gambar-bab4/vpc-cidr.png)

Gambar 4.2. Daftar VPC dan blok CIDR saladinshop-vpc.

saladinshop-vpc memakai blok CIDR 172.31.0.0/16 dengan status *Associated*. Notasi /16 berarti 16 bit pertama alamat bersifat tetap, sehingga VPC ini mencakup 65.536 alamat, mulai dari 172.31.0.0 sampai 172.31.255.255. Seluruh IP privat server penelitian, seperti 172.31.14.94 pada EC2 aplikasi dan 172.31.23.40 pada EC2 Wazuh, berasal dari rentang ini. Jumlah tersebut adalah kapasitas alamat privat untuk server dan layanan di dalam VPC, bukan batas jumlah pengunjung toko. Pelanggan mengakses toko melalui IP publik EC2 aplikasi, sehingga jumlah pelanggan tidak dibatasi oleh rentang ini. Rentang /16 merupakan ukuran bawaan *default VPC* dan memberi ruang apabila server ditambah di kemudian hari. Daftar VPC juga menunjukkan bahwa akun hanya memiliki satu VPC, sehingga tidak ada jaringan lain yang dapat tertukar dengan jaringan penelitian.

Blok CIDR VPC dibagi menjadi tiga subnet dengan pembagian seperti pada Tabel 4.2. Tiga subnet tersedia karena *default VPC* menyediakan satu subnet di setiap AZ pada region Singapura. Pembagian ini juga diperlukan oleh RDS, yang mensyaratkan *subnet group* dengan subnet di minimal dua AZ.

Tabel 4.2. Pembagian subnet pada saladinshop-vpc.

| Subnet (AZ) | Blok CIDR | Rentang alamat | IP tersedia | Dipakai oleh |
|---|---|---|---|---|
| saladinshop-subnet-1a (ap-southeast-1a) | 172.31.32.0/20 | 172.31.32.0 – 172.31.47.255 | 4.090 | RDS PostgreSQL |
| saladinshop-subnet-1b (ap-southeast-1b) | 172.31.16.0/20 | 172.31.16.0 – 172.31.31.255 | 4.090 | EC2 Wazuh, 172.31.23.40 |
| saladinshop-subnet-1c (ap-southeast-1c) | 172.31.0.0/20 | 172.31.0.0 – 172.31.15.255 | 4.090 | EC2 aplikasi, 172.31.14.94 |

Setiap subnet berukuran /20 atau 4.096 alamat. AWS mencadangkan lima alamat pada setiap subnet untuk keperluan jaringan, yaitu empat alamat pertama dan satu alamat terakhir, sehingga tersisa 4.091 alamat. Satu alamat lagi sedang dipakai oleh server di subnet tersebut, sehingga konsol menampilkan 4.090 alamat tersedia. Detail subnet tempat RDS berada ditunjukkan pada Gambar 4.3.

![Subnet 1a](gambar-bab4/subnet-1a.png)

Gambar 4.3. Detail saladinshop-subnet-1a.

saladinshop-subnet-1a memakai blok CIDR 172.31.32.0/20 pada AZ ap-southeast-1a dan termasuk dalam saladinshop-vpc. Subnet ini memakai *route table* rtb-0be47894a30ce3226 dan Network ACL bawaan VPC. Penyaringan lalu lintas pada penelitian ini dilakukan oleh Security Group yang dibahas pada Subbab 4.1.5. Nilai *Auto-assign public IPv4 address* *Yes* berarti instance EC2 yang dibuat di subnet ini otomatis memperoleh IP publik. Pengaturan ini tidak berlaku bagi RDS, karena RDS dikonfigurasi tanpa akses publik.

![Subnet 1b](gambar-bab4/subnet-1b.png)

Gambar 4.4. Detail saladinshop-subnet-1b.

saladinshop-subnet-1b memakai blok CIDR 172.31.16.0/20 pada AZ ap-southeast-1b. Subnet ini menjadi tempat EC2 Wazuh, sehingga IP privat 172.31.23.40 berada di dalam rentangnya. Subnet ini memakai *route table* dan Network ACL yang sama dengan subnet lainnya.

![Subnet 1c](gambar-bab4/subnet-1c.png)

Gambar 4.5. Detail saladinshop-subnet-1c.

saladinshop-subnet-1c memakai blok CIDR 172.31.0.0/20 pada AZ ap-southeast-1c dan menjadi tempat EC2 aplikasi dengan IP privat 172.31.14.94. Karena *Auto-assign public IPv4 address* bernilai *Yes*, EC2 aplikasi memperoleh IP publik yang dipakai pelanggan untuk mengakses toko.

Detail *route table* ditunjukkan pada Gambar 4.6.

![Route table detail](gambar-bab4/route-table-details.png)

Gambar 4.6. Detail *route table* saladinshop-vpc.

rtb-0be47894a30ce3226 adalah *route table* utama (*Main*: *Yes*) pada saladinshop-vpc. Kolom *Explicit subnet associations* kosong, yang berarti tidak ada subnet yang dihubungkan secara khusus ke *route table* lain. Dengan demikian, ketiga subnet secara otomatis memakai *route table* utama ini.

Isi rute pada *route table* tersebut ditunjukkan pada Gambar 4.7.

![Route table routes](gambar-bab4/route-table-routes.png)

Gambar 4.7. Daftar rute pada *route table* utama.

*Route table* berisi dua rute yang berstatus *Active*. Rute 172.31.0.0/16 dengan tujuan *local* membuat lalu lintas antaralamat di dalam VPC, misalnya dari EC2 aplikasi ke RDS dan dari agent ke Wazuh Manager, langsung dikirim di dalam jaringan AWS. Rute 0.0.0.0/0 dengan tujuan igw-0f9fbe55a26335fca mengirim lalu lintas ke alamat lain, yaitu internet, melalui *internet gateway*. Adanya rute kedua ini membuat ketiga subnet berstatus subnet publik.

*Internet gateway* yang dipakai ditunjukkan pada Gambar 4.8.

![Internet gateway](gambar-bab4/internet-gateway.png)

Gambar 4.8. *Internet gateway* saladinshop-vpc.

igw-0f9fbe55a26335fca berstatus *Attached* pada saladinshop-vpc. *Internet gateway* ini menjadi pintu dua arah antara VPC dan internet. Tanpa *internet gateway*, pelanggan tidak dapat mengakses toko, dan EC2 tidak dapat menghubungi Midtrans, Telegram, maupun jaringan Tailscale. Walaupun RDS berada di subnet yang memiliki rute ke *internet gateway*, RDS tetap tidak dapat dijangkau dari internet karena tidak memiliki IP publik dan hanya menerima koneksi dari app-sg.

### 4.1.2 EC2 Aplikasi

Gambar 4.9 menunjukkan daftar instance EC2 dan detail instance aplikasi.

![Detail EC2 aplikasi](gambar-bab4/ec2-app-details.png)

Gambar 4.9. Daftar instance dan detail EC2 aplikasi.

Baris yang ditandai pada daftar instance menunjukkan bahwa ecommerce-app-skripsi berstatus *Running*, bertipe t3.small, lolos seluruh pemeriksaan status (3/3), dan berada di AZ ap-southeast-1c. Pada bagian detail, instance berada di saladinshop-subnet-1c dan memakai AMI resmi Ubuntu Server 24.04 LTS (ubuntu-noble-24.04-amd64-server-20260610). Nilai IMDSv2 *Required* berarti layanan metadata instance hanya dapat diakses dengan token sesi. *Key pair* APP menunjukkan bahwa EC2 aplikasi memiliki kunci SSH sendiri yang berbeda dari EC2 Wazuh.

Gambar 4.10 menunjukkan konfigurasi jaringan EC2 aplikasi.

![Jaringan EC2 aplikasi](gambar-bab4/ec2-app-networking.png)

Gambar 4.10. Konfigurasi jaringan EC2 aplikasi.

Instance berada di VPC vpc-0bc87219026dc9e80 (saladinshop-vpc) dan subnet subnet-0b701fd5e79acbf17 (saladinshop-subnet-1c) pada AZ ap-southeast-1c. Instance memiliki IP privat 172.31.14.94 yang dipakai untuk berkomunikasi dengan RDS dan Wazuh Manager di dalam VPC, serta IP publik yang dipakai pelanggan untuk mengakses toko. IP publik ini bukan Elastic IP, sehingga dapat berubah apabila instance dihentikan lalu dijalankan kembali.

Gambar 4.11 menunjukkan penyimpanan EC2 aplikasi.

![Penyimpanan EC2 aplikasi](gambar-bab4/ec2-app-storage.png)

Gambar 4.11. Penyimpanan EC2 aplikasi.

EC2 aplikasi memakai satu volume EBS sebagai *root device* (/dev/sda1) berukuran 20 GiB. Kapasitas ini menampung sistem operasi, *image* kontainer aplikasi, dan file log. Kolom *Encryption* bernilai *No*, yang berarti volume belum dienkripsi.

### 4.1.3 EC2 Wazuh

Gambar 4.12 menunjukkan detail instance EC2 Wazuh.

![Detail EC2 Wazuh](gambar-bab4/ec2-wazuh-details.png)

Gambar 4.12. Daftar instance dan detail EC2 Wazuh.

Instance WAZUH berstatus *Running*, bertipe t3.large, dan berada di AZ ap-southeast-1b pada saladinshop-subnet-1b. Instance memakai AMI yang sama dengan EC2 aplikasi sehingga konfigurasi dan pembaruan keamanan kedua server seragam. IMDSv2 juga diwajibkan, dan *key pair* WAZUH berbeda dari *key pair* aplikasi, sehingga kebocoran satu kunci tidak membuka akses ke server lainnya.

Gambar 4.13 menunjukkan konfigurasi jaringan EC2 Wazuh.

![Jaringan EC2 Wazuh](gambar-bab4/ec2-wazuh-networking.png)

Gambar 4.13. Konfigurasi jaringan EC2 Wazuh.

EC2 Wazuh berada di VPC yang sama dengan EC2 aplikasi, yaitu saladinshop-vpc, tetapi pada subnet saladinshop-subnet-1b. IP privat 172.31.23.40 adalah alamat yang dihubungi Wazuh Agent pada EC2 aplikasi untuk mengirim kejadian melalui TCP 1514. Karena kedua instance berada di VPC yang sama, pengiriman kejadian tidak melewati internet.

Gambar 4.14 menunjukkan penyimpanan EC2 Wazuh.

![Penyimpanan EC2 Wazuh](gambar-bab4/ec2-wazuh-storage.png)

Gambar 4.14. Penyimpanan EC2 Wazuh.

EC2 Wazuh memakai volume EBS berukuran 50 GiB sesuai rekomendasi Wazuh untuk retensi alert selama 90 hari. Volume ini juga belum dienkripsi.

### 4.1.4 Amazon RDS PostgreSQL

Gambar 4.15 menunjukkan konfigurasi instance basis data.

![Konfigurasi RDS](gambar-bab4/rds-configuration.png)

Gambar 4.15. Konfigurasi instance Amazon RDS.

Basis data ecommerce-skripsi-rds memakai PostgreSQL versi 16.9 pada kelas db.t3.micro dengan 2 vCPU dan RAM 1 GB. Nilai Multi-AZ *No* menunjukkan bahwa basis data berjalan dalam mode Single-AZ. Penyimpanan bertipe gp3 sebesar 20 GiB dienkripsi (*Encryption*: *Enabled*) dan dapat bertambah otomatis (*Storage autoscaling*: *Enabled*) sampai batas 30 GiB.

Gambar 4.16 menunjukkan konektivitas dan keamanan basis data.

![Konektivitas RDS](gambar-bab4/rds-connectivity.png)

Gambar 4.16. Konektivitas dan keamanan Amazon RDS.

Basis data berada di AZ ap-southeast-1a pada saladinshop-vpc. *Subnet group* default-vpc-0bc87219026dc9e80 berisi tiga subnet pada AZ berbeda, yang merupakan syarat RDS. Basis data dilindungi oleh rds-sg, dan nilai *Publicly accessible* *No* menunjukkan bahwa basis data tidak memiliki IP publik sehingga tidak dapat dijangkau langsung dari internet.

### 4.1.5 Security Group

Ketiga Security Group dan aturan masuk serta keluarnya ditunjukkan pada Gambar 4.17 sampai Gambar 4.22. Kolom VPC ID pada setiap gambar menunjukkan bahwa app-sg, wazuh-sg, dan rds-sg berada di VPC yang sama, yaitu vpc-0bc87219026dc9e80 (saladinshop-vpc).

![Aturan masuk app-sg](gambar-bab4/sg-app-inbound.png)

Gambar 4.17. Aturan masuk app-sg.

app-sg memiliki tiga aturan masuk. Port 443 (HTTPS) dan 80 (HTTP) dibuka untuk semua alamat (0.0.0.0/0) karena pelanggan mengakses toko dari internet. Port 22 (SSH) hanya dibuka untuk IP administrator. Port 3000 tidak dibuka karena aplikasi Next.js hanya mendengarkan alamat lokal 127.0.0.1:3000 dan diakses melalui Nginx.

![Aturan keluar app-sg](gambar-bab4/sg-app-outbound.png)

Gambar 4.18. Aturan keluar app-sg.

Aturan keluar app-sg dibatasi pada delapan port yang dibutuhkan aplikasi. Port 5432 hanya menuju rds-sg, sedangkan port 1514 dan 1515 hanya menuju wazuh-sg, sehingga koneksi ke basis data dan ke Wazuh Manager tidak dapat diarahkan ke tujuan lain. Port 1514 dipakai agent untuk mengirim kejadian, sedangkan port 1515 dipakai untuk pendaftaran agent dan dipertahankan agar agent dapat didaftarkan ulang. Port 443 dipakai untuk menghubungi Midtrans, Turnstile, dan Telegram; port 465 dan 587 untuk pengiriman email; serta UDP 3478 untuk Tailscale. Port 80 dipakai `apt` untuk mengambil paket pembaruan dari repositori Ubuntu. Aturan ini ditambahkan pada 29 November 2026 setelah pemasangan auditd gagal karena repositori Ubuntu tidak dapat dijangkau (Tabel 4.5 nomor 13). Paket tetap terlindungi walaupun diambil melalui HTTP, karena setiap paket ditandatangani GPG dan `apt` menolak paket yang tanda tangannya tidak cocok.

![Aturan masuk wazuh-sg](gambar-bab4/sg-wazuh-inbound.png)

Gambar 4.19. Aturan masuk wazuh-sg.

wazuh-sg menerima port 1514 dan 1515 hanya dari app-sg (sg-0f26c2a405c094de0), sehingga hanya EC2 aplikasi yang dapat mendaftarkan agent dan mengirim kejadian ke manager. Port 22 dan 443 (Wazuh Dashboard) hanya dibuka untuk IP administrator. Dalam praktik, Wazuh Dashboard diakses dari laptop administrator melalui alamat Tailscale EC2 Wazuh (Subbab 4.1.7), sehingga akses tidak bergantung pada IP publik administrator yang dapat berubah. Dashboard tidak dapat diakses melalui IP privat 172.31.23.40 dari luar VPC.

![Aturan keluar wazuh-sg](gambar-bab4/sg-wazuh-outbound.png)

Gambar 4.20. Aturan keluar wazuh-sg.

wazuh-sg hanya mengizinkan koneksi keluar melalui TCP 443 dan UDP 3478. Port 443 dipakai untuk mengirim alert ke n8n melalui Tailscale dan untuk pembaruan sistem, sedangkan UDP 3478 dipakai Tailscale untuk menemukan jalur koneksi.

![Aturan masuk rds-sg](gambar-bab4/sg-rds-inbound.png)

Gambar 4.21. Aturan masuk rds-sg.

rds-sg hanya memiliki satu aturan masuk, yaitu PostgreSQL (TCP 5432) dari app-sg. Sumber aturan berupa Security Group, bukan alamat IP, sehingga koneksi tetap diizinkan walaupun IP EC2 aplikasi berubah, dan tidak ada server lain yang dapat membuka koneksi ke basis data.

![Aturan keluar rds-sg](gambar-bab4/sg-rds-outbound.png)

Gambar 4.22. Aturan keluar rds-sg.

rds-sg tidak memiliki aturan keluar. Basis data tidak perlu memulai koneksi ke tujuan mana pun, dan Security Group bersifat *stateful*, sehingga balasan kueri kepada aplikasi tetap terkirim melalui koneksi masuk yang sudah diizinkan.

Hasil pemeriksaan seluruh aturan dirangkum pada Tabel 4.3.

Tabel 4.3. Hasil pemeriksaan Security Group.

| Security Group | Arah | Port | Sumber atau tujuan | Sesuai rancangan |
|---|---|---|---|---|
| app-sg | Masuk | 443, 80 | 0.0.0.0/0 | Ya |
| app-sg | Masuk | 22 | IP administrator (/32) | Ya |
| app-sg | Keluar | 5432 | rds-sg | Ya |
| app-sg | Keluar | 1514, 1515 | wazuh-sg | Ya |
| app-sg | Keluar | 80, 443, 465, 587; UDP 3478 | 0.0.0.0/0 | Ya |
| wazuh-sg | Masuk | 1514, 1515 | app-sg | Ya |
| wazuh-sg | Masuk | 22, 443 | IP administrator (/32) | Ya |
| wazuh-sg | Keluar | 443; UDP 3478 | 0.0.0.0/0 | Ya |
| rds-sg | Masuk | 5432 | app-sg | Ya |
| rds-sg | Keluar | — | Tidak ada aturan | Ya |

Seluruh aturan sesuai dengan rancangan pada Tabel 3.13. Pada pemeriksaan sebelumnya, app-sg masih memiliki aturan masuk port 3000 dari IP administrator yang tersisa dari tahap pengembangan. Aturan tersebut tidak membuka akses ke aplikasi karena Next.js hanya mendengarkan alamat 127.0.0.1, tetapi tetap dihapus pada 29 November 2026 agar sesuai dengan prinsip hak akses minimum.

### 4.1.6 Koneksi Aplikasi ke Basis Data

Koneksi aplikasi ke basis data diperiksa dengan menjalankan kueri `SELECT 1` dari dalam kontainer aplikasi. Kueri ini hanya meminta basis data mengembalikan angka 1, sehingga tidak membaca maupun mengubah data. Kueri dijalankan melalui Prisma Client, yaitu pustaka yang dipakai aplikasi untuk mengakses basis data, dengan perintah `docker compose exec` pada EC2 aplikasi. Hasilnya ditunjukkan pada Gambar 4.23.

![SELECT 1](gambar-bab4/db-select1.png)

Gambar 4.23. Hasil kueri `SELECT 1` dari kontainer aplikasi ke RDS.

Keluaran `DB: 1` menunjukkan bahwa kontainer aplikasi berhasil membuka koneksi ke RDS, melewati aturan rds-sg yang hanya menerima TCP 5432 dari app-sg, dan berhasil masuk dengan kredensial basis data yang tersimpan pada konfigurasi aplikasi. Koneksi berjalan melalui jaringan privat di dalam saladinshop-vpc, karena RDS tidak memiliki IP publik. Kredensial dan alamat *endpoint* basis data tidak ditampilkan karena dibaca dari variabel lingkungan di dalam kontainer.

### 4.1.7 Jaringan Privat Tailscale dan Homelab

n8n dijalankan pada server rumahan (*homelab*) dan dihubungkan dengan kedua EC2 melalui jaringan privat Tailscale. Perangkat yang tergabung dalam jaringan tersebut ditunjukkan pada Gambar 4.24.

![Tailscale](gambar-bab4/tailscale-machines.png)

Gambar 4.24. Perangkat yang terhubung pada jaringan Tailscale.

Jaringan Tailscale berisi empat perangkat yang seluruhnya berstatus *Terhubung*. Tiga perangkat yang ditandai merupakan bagian dari sistem penelitian, yaitu laboratorium rumah n8n (homelab, 100.125.250.35), saladinshop-app-aws (EC2 aplikasi, 100.85.200.42), dan wazuh-manager-aws (EC2 Wazuh, 100.107.159.126). Perangkat keempat adalah laptop administrator. Alamat 100.x.x.x merupakan alamat privat yang diberikan Tailscale dan hanya dapat dijangkau oleh perangkat lain di dalam jaringan yang sama. Melalui alamat ini, Wazuh Manager mengirim alert ke n8n dan n8n memanggil Wazuh API pada TCP 55000 tanpa membuka port tersebut ke internet. Administrator juga membuka Wazuh Dashboard dari laptop melalui alamat Tailscale EC2 Wazuh. Ikon merah pada kolom versi kedua EC2 menunjukkan bahwa tersedia pembaruan klien Tailscale dari versi 1.102.4.

## 4.2 Hasil Implementasi Pencatatan dan Aturan Deteksi

Subbab ini menunjukkan jalur data dari aplikasi sampai Wazuh Manager secara berurutan. Pertama, file log yang dibaca oleh Wazuh Agent (Subbab 4.2.1). Kedua, isi log yang ditulis aplikasi (Subbab 4.2.2). Ketiga, status agent pada manager (Subbab 4.2.3). Keempat, bukti bahwa rule mengenali log tersebut (Subbab 4.2.4). Kelima, konfigurasi yang menentukan tindakan setelah rule terpicu (Subbab 4.2.5).

### 4.2.1 Sumber Log pada Wazuh Agent

File log yang dibaca Wazuh Agent didaftarkan melalui blok `<localfile>` pada `/var/ossec/etc/ossec.conf` di EC2 aplikasi. Konfigurasi tersebut ditampilkan dengan perintah `sudo grep -n -A 6 '<localfile>' /var/ossec/etc/ossec.conf`, dan hasilnya ditunjukkan pada Gambar 4.25.

[Sisipkan tangkapan layar: (a) hasil perintah `sudo grep -n -A 6 '<localfile>' /var/ossec/etc/ossec.conf` pada EC2 aplikasi, (b) hasil perintah `sudo grep 'Analyzing file' /var/ossec/logs/ossec.log | tail -n 5`.]

Gambar 4.25. Sumber log yang dibaca Wazuh Agent.

Sesuai rancangan pada Tabel 3.15, agent membaca tiga file log berformat JSON. File `security_events.log` berisi kejadian keamanan yang ditulis aplikasi, `access.json.log` berisi log akses Nginx, dan `saladinshop-active-response.log` berisi hasil tindakan blokir dan buka blokir yang kemudian dikenali sebagai rule 120000. Nilai `<log_format>json</log_format>` membuat Wazuh langsung memecah setiap baris menjadi kolom, sehingga rule dapat memeriksa kolom tertentu seperti `event_type` tanpa perlu *decoder* tambahan. Pesan *Analyzing file* pada log agent menunjukkan bahwa ketiga file benar-benar sedang dibaca. [isi: cocokkan nama dan jumlah file dengan tangkapan layar.]

Konfigurasi FIM pada agent yang sama ditampilkan dengan perintah `sudo grep -n -B 1 -A 1 'whodata' /var/ossec/etc/ossec.conf`, dan hasilnya ditunjukkan pada Gambar 4.26.

[Sisipkan tangkapan layar: (a) baris `<directories ... whodata="yes">` untuk `/etc/nginx`, `.env`, `docker-compose.aws.yml`, dan `Dockerfile`; (b) hasil `sudo auditctl -l | grep wazuh_fim` yang menunjukkan aturan audit untuk *whodata* aktif.]

Gambar 4.26. Konfigurasi FIM dengan mode *whodata*.

Konfigurasi ini sesuai dengan cakupan pada Tabel 3.17. [isi: jelaskan baris yang terlihat, termasuk bahwa `report_changes` tidak aktif pada `.env`.]

### 4.2.2 Contoh Log Kejadian Keamanan

Aplikasi mencatat setiap kejadian keamanan sebagai satu baris JSON pada `security_events.log`. Contoh baris log ditampilkan di EC2 aplikasi dengan perintah `grep -F '"event_type":"sql_injection_attempt"' ~/ecommerce-security/runtime-logs/security_events.log | tail -n 1 | python3 -m json.tool`. Bagian `python3 -m json.tool` menampilkan setiap kolom pada baris terpisah agar mudah dibaca. Hasilnya ditunjukkan pada Gambar 4.27.

[Sisipkan tangkapan layar: satu baris log `sql_injection_attempt` yang ditampilkan per kolom, dengan IP disamarkan.]

Gambar 4.27. Contoh baris log kejadian keamanan.

Setiap baris memuat jenis kejadian (`event_type`), waktu, alamat IP, *endpoint*, kode status, `request_id`, dan `device_ref`. Kolom `request_id` dipakai untuk menelusuri kejadian yang sama pada log aplikasi, alert Wazuh, dan pesan Telegram. Nilai cookie, token, dan kata sandi tidak dicatat, sehingga log tidak menjadi sumber kebocoran data baru.

### 4.2.3 Status Wazuh Agent

Status agent dilihat pada Wazuh Dashboard melalui menu *Endpoints*. Dashboard dibuka dari laptop administrator melalui alamat Tailscale EC2 Wazuh. Hasilnya ditunjukkan pada Gambar 4.28.

![Status agent](gambar-bab4/wazuh-agent-status.png)

Gambar 4.28. Status Wazuh Agent pada Wazuh Dashboard.

Ringkasan *Agen berdasarkan status* menunjukkan satu agent berstatus *Aktif* dan tidak ada agent yang terputus atau tertunda. Baris yang ditandai menunjukkan agent dengan ID 001 bernama saladinshop-app-ec2, beralamat IP 172.31.14.94, dan bersistem operasi Ubuntu 24.04.4 LTS. Alamat ini sama dengan IP privat EC2 aplikasi pada Tabel 4.1, sehingga agent yang terdaftar benar berasal dari server aplikasi. Agent memakai Wazuh versi 4.14.7 dan terhubung ke node manager node01. Status *aktif* berarti agent terhubung ke manager dan mengirim data melalui TCP 1514. Pendaftaran agent sebelumnya dilakukan melalui TCP 1515. Aturan port ini tetap dipertahankan pada Security Group agar agent dapat didaftarkan ulang, sebagaimana dijelaskan pada Subbab 4.1.5.

### 4.2.4 Pengujian Rule dengan wazuh-logtest

Kecocokan rule diperiksa dengan alat bawaan `wazuh-logtest` pada EC2 Wazuh. Alat ini menerima satu baris log, lalu menampilkan cara Wazuh membaca baris tersebut dan rule yang terpicu tanpa harus menjalankan serangan. Baris log pada Gambar 4.27 ditempelkan ke `sudo /var/ossec/bin/wazuh-logtest`, dan hasilnya ditunjukkan pada Gambar 4.29.

[Sisipkan tangkapan layar: keluaran `wazuh-logtest` untuk baris log pada Gambar 4.27, sampai bagian Phase 3 dan "Alert to be generated".]

Gambar 4.29. Hasil pengujian rule dengan wazuh-logtest.

Keluaran `wazuh-logtest` terdiri atas tiga tahap. Tahap pertama (*pre-decoding*) membaca baris log mentah. Tahap kedua (*decoding*) memakai *decoder* JSON untuk memecah baris menjadi kolom, termasuk `event_type` dan alamat IP sumber. Tahap ketiga (*filtering*) menunjukkan rule yang terpicu, yaitu rule 110100 dengan level [isi: level] dan deskripsi [isi: deskripsi], diikuti keterangan *Alert to be generated*. Rule berbasis frekuensi, seperti 110401 dan 110501, diuji dengan menempelkan baris yang sama beberapa kali dalam satu sesi `wazuh-logtest` sampai ambang batasnya tercapai. Dengan cara ini, setiap rule dapat diperiksa ulang oleh pihak lain cukup dengan contoh baris log.

Rule yang terpasang pada manager dan hasil pemeriksaannya ditunjukkan pada Tabel 4.4. Sintaks rule diperiksa dengan `wazuh-analysisd -t`, kecocokannya diperiksa dengan `wazuh-logtest`, dan kolom *Terverifikasi* diisi *Ya* apabila rule menghasilkan alert saat pengujian skenario pada Subbab 4.6.

Tabel 4.4. Hasil pemasangan rule Wazuh.

| Rule | Skenario | Active Response | Telegram | Terverifikasi |
|---|---|---|---|---|
| 110100 | S01 | Ya, 1800 detik | Ya | [isi] |
| 110200, 110201, 110202 | S02 | Tidak | Ya | [isi] |
| 110401, 110411 | S03 | Ya, 1800 detik | Ya | [isi] |
| 110420, 110421 | S04 | Ya, 1800 detik | Ya | [isi] |
| 110500, 110501 | S05 | Ya (110501) | Ya (110501) | [isi] |
| 110510–110513 | S06 | Tidak | 110511, 110513 | [isi] |
| 110520, 110521, 110524 | S07 | Ya (110524), 1800 detik | 110521, 110524 | [isi] |
| 110110 | S08 | Ya, 1800 detik | Ya | [isi] |
| 110530, 110531 | S09 | Tidak | Ya | [isi] |
| 110540–110543 | S10 | Tidak | 110541, 110543 | [isi] |
| 110601–110604 | Lintas skenario | Ya (110603) | Ya | [isi] |

### 4.2.5 Konfigurasi Active Response dan Integrasi n8n

Tindakan setelah rule terpicu diatur pada `/var/ossec/etc/ossec.conf` di EC2 Wazuh sesuai parameter pada Tabel 3.19. Blok `<command>` dan `<active-response>` ditampilkan dengan perintah `sudo grep -n -B 2 -A 6 'saladinshop-ip-control' /var/ossec/etc/ossec.conf`, sedangkan blok `<integration>` ditampilkan dengan `sudo sed -n '/<integration>/,/<\/integration>/p' /var/ossec/etc/ossec.conf`. Hasilnya ditunjukkan pada Gambar 4.30.

[Sisipkan tangkapan layar: (a) blok `<command>` dan `<active-response>` saladinshop-ip-control, (b) blok `<integration>` custom-n8n dengan `hook_url` dan `api_key` disamarkan.]

Gambar 4.30. Konfigurasi Active Response dan integrasi n8n pada Wazuh Manager.

Blok `<command>` mendaftarkan skrip `saladinshop-ip-control.py` dengan `<timeout_allowed>yes</timeout_allowed>`, yang berarti skrip dapat dipanggil ulang untuk membatalkan tindakannya. Blok `<active-response>` menghubungkan skrip tersebut dengan sembilan rule pemicu, yaitu 110100, 110110, 110401, 110411, 110420, 110421, 110501, 110524, dan 110603. Nilai `<location>local</location>` membuat skrip dijalankan oleh agent yang mengirim kejadian, yaitu agent pada EC2 aplikasi. Skrip tersebut menulis `deny IP;` ke daftar blokir Nginx sesuai peran pelaksana pada Tabel 3.6. Nilai `<timeout>1800</timeout>` membuat Wazuh memanggil skrip kembali setelah 1.800 detik untuk menghapus IP dari daftar blokir, sehingga blokir berakhir otomatis setelah 30 menit sesuai Subbab 3.2.3. Rule S02, S06, S09, S10, dan rule pemakaian ulang voucher pada S07 tidak dimasukkan ke blok ini karena tidak memerlukan blokir IP. [isi: cocokkan daftar rule dan nilai timeout dengan tangkapan layar.]

Blok `<integration>` bernama custom-n8n mengirim alert berformat JSON ke *webhook* n8n melalui jaringan Tailscale. Daftar `<rule_id>` pada blok ini menentukan rule yang dikirim ke n8n. Daftar tersebut berisi rule serangan, rule pola berulang, dan rule 120000 yang membawa hasil tindakan agent. Rule kejadian tunggal, seperti 110500, 110510, dan 110520, sengaja tidak dimasukkan agar administrator tidak menerima terlalu banyak pesan. Rule tersebut tetap tercatat dan dapat dilihat pada Wazuh Dashboard. Alamat *webhook* dan kunci API disamarkan pada gambar.

## 4.3 Hasil Implementasi Notifikasi dan Pengendalian IP

Dua alur kerja n8n dibangun sesuai rancangan pada Gambar 3.3 dan Gambar 3.4. Workflow 1 menerima alert dari Wazuh, sedangkan workflow 2 menerima perintah blokir dan buka blokir dari dasbor. Kedua workflow berstatus *Published* sehingga *webhook* produksinya aktif.

### 4.3.1 Workflow 1: Penerima Alert

Susunan node pada workflow 1 ditunjukkan pada Gambar 4.31.

![Workflow 1](gambar-bab4/n8n-wf1-canvas.png)

Gambar 4.31. Susunan node workflow 1.

Alert dari Wazuh masuk melalui node *Webhook*, dirapikan oleh node *Edit Fields*, lalu dipilah oleh node *Switch* berdasarkan nomor rule. Alert serangan diteruskan ke node *Send a text message* untuk dikirim ke Telegram, sedangkan rule 120000 yang membawa hasil tindakan agent diteruskan ke node *Sync IP Response to Dashboard*. [isi: setelah keluaran *Switch* disesuaikan dengan daftar rule pada Tabel 3.18, ganti tangkapan layar ini dengan versi terbaru.]

![Webhook workflow 1](gambar-bab4/n8n-wf1-webhook.png)

Gambar 4.32. Konfigurasi node *Webhook* pada workflow 1.

Node *Webhook* menerima permintaan POST pada jalur wazuh-alert. Autentikasi *Header Auth* dengan kredensial Wazuh Manager mewajibkan setiap permintaan membawa token rahasia pada header `X-Wazuh-Token`, sehingga pihak lain tidak dapat mengirim alert palsu. Alamat *webhook* hanya dapat dijangkau melalui jaringan Tailscale dan disamarkan pada gambar.

![Edit Fields workflow 1](gambar-bab4/n8n-wf1-editfields.png)

Gambar 4.33. Pemetaan kolom alert pada node *Edit Fields*.

Node *Edit Fields* mengambil kolom yang dibutuhkan dari alert Wazuh dan memberinya nama yang seragam, misalnya `alert_id`, `rule_id`, `rule_level`, `description`, `event_type`, `timestamp`, dan `source_ip`. Penyeragaman ini membuat node berikutnya dapat membaca data yang sama walaupun format alert dari setiap rule berbeda.

![Edit Fields hasil tindakan](gambar-bab4/n8n-wf1-editfields-block.png)

Gambar 4.34. Pemetaan kolom hasil tindakan pada node *Edit Fields*.

Untuk alert rule 120000, *Edit Fields* juga menyiapkan kolom hasil tindakan. Kolom `block_mode` bernilai *temporary* apabila blokir dilakukan otomatis oleh Wazuh dan *permanent* apabila dilakukan administrator. Kolom `timeout_seconds` bernilai 1800 untuk blokir otomatis, dan `expires_at` dihitung sebagai waktu blokir ditambah 1.800.000 milidetik atau 30 menit. Nilai ini sesuai dengan durasi blokir yang ditetapkan pada Subbab 3.2.3.

![Telegram](gambar-bab4/n8n-wf1-telegram.png)

Gambar 4.35. Konfigurasi node *Send a text message*.

Node *Send a text message* memakai kredensial bot Telegram untuk mengirim pesan ke akun administrator. Isi pesan memuat nomor rule, level, jenis kejadian, deskripsi, waktu, IP sumber, target, agent, dan `request_id`. `request_id` dipakai untuk mencocokkan pesan dengan log aplikasi dan alert Wazuh. Chat ID tujuan disamarkan.

![Sync IP Response](gambar-bab4/n8n-wf1-sync.png)

Gambar 4.36. Konfigurasi node *Sync IP Response to Dashboard*.

Node *Sync IP Response to Dashboard* mengirim hasil tindakan agent ke API aplikasi, berisi aksi, status, IP, aktor, `alert_id`, `rule_id`, mode blokir, *timeout*, dan waktu kedaluwarsa. Node ini diatur untuk mencoba ulang secara otomatis apabila gagal, sehingga hasil tindakan tidak hilang ketika aplikasi sedang sibuk. Data inilah yang ditampilkan pada halaman IP Response.

Alur kerja penerima alert saat menangani satu kejadian ditunjukkan pada Gambar 4.37. Pada eksekusi [isi: ID eksekusi], alert rule [isi: nomor rule] diterima oleh node *Webhook*, dirapikan oleh *Edit Fields*, lalu diarahkan oleh *Switch* ke cabang Telegram. Pesan yang diterima administrator memuat nomor rule, jenis kejadian, IP, dan `request_id` yang sama dengan alert Wazuh.

[Sisipkan tangkapan layar: (a) eksekusi workflow 1 pada cabang Telegram, (b) pesan Telegram yang sesuai.]

Gambar 4.37. Eksekusi alur kerja penerima alert dan pesan Telegram.

### 4.3.2 Workflow 2: Pengendalian IP Manual

Susunan node pada workflow 2 ditunjukkan pada Gambar 4.38.

![Workflow 2](gambar-bab4/n8n-wf2-canvas.png)

Gambar 4.38. Susunan node workflow 2.

Workflow 2 terdiri atas empat node berurutan. *Webhook* menerima perintah dari dasbor, *Edit Fields* menyiapkan parameter, *HTTP Request* meminta token sesi dari Wazuh API, dan *HTTP Request1* mengirim perintah Active Response ke agent.

![Webhook workflow 2](gambar-bab4/n8n-wf2-webhook.png)

Gambar 4.39. Konfigurasi node *Webhook* pada workflow 2.

Node *Webhook* menerima permintaan pada jalur saladinshop-ip-control dengan autentikasi *Header Auth*, sehingga hanya backend aplikasi yang mengetahui token yang dapat meminta blokir atau buka blokir. Pengaturan *Respond: When Last Node Finishes* membuat dasbor menerima jawaban setelah perintah selesai dikirim ke Wazuh, bukan sebelumnya.

![Edit Fields workflow 2](gambar-bab4/n8n-wf2-editfields.png)

Gambar 4.40. Pemetaan parameter pada node *Edit Fields* workflow 2.

*Edit Fields* menyiapkan empat parameter, yaitu `action` (block atau unblock, diubah ke huruf kecil), `ip_address`, `actor` (bawaan admin:n8n), dan `alert_id`. Apabila `alert_id` tidak dikirim, nomor eksekusi n8n dipakai sebagai referensi agar setiap perintah tetap dapat ditelusuri.

![HTTP Request autentikasi](gambar-bab4/n8n-wf2-http-auth.png)

Gambar 4.41. Permintaan token pada node *HTTP Request*.

Node *HTTP Request* mengirim POST ke `/security/user/authenticate` pada Wazuh API di alamat Tailscale 100.107.159.126 port 55000. Permintaan memakai *Basic Auth* dengan akun API Wazuh dan menghasilkan token sesi (JWT). Opsi *Ignore SSL Issues* aktif karena Wazuh API memakai sertifikat yang ditandatangani sendiri. Lalu lintas tetap terenkripsi oleh terowongan Tailscale, tetapi identitas sertifikat server tidak diverifikasi. Hal ini dicatat sebagai keterbatasan.

![HTTP Request1 Active Response](gambar-bab4/n8n-wf2-http-ar.png)

Gambar 4.42. Pengiriman perintah Active Response pada node *HTTP Request1*.

Node *HTTP Request1* mengirim PUT ke `/active-response` pada Wazuh API. Parameter `agents_list` menentukan agent tujuan, yaitu agent EC2 aplikasi, dan token dari node sebelumnya dikirim pada header `Authorization: Bearer`.

![HTTP Request1 body](gambar-bab4/n8n-wf2-http-ar-body.png)

Gambar 4.43. Isi perintah Active Response.

Isi permintaan memanggil perintah `!saladinshop-ip-control.py` dengan argumen aksi, IP, aktor, dan `alert_id` dari *Edit Fields*. Tanda seru membuat Wazuh menjalankan skrip secara langsung tanpa bergantung pada nama perintah yang terikat pada nilai *timeout*. Cara ini dipakai setelah perintah buka blokir dari dasbor sempat gagal dengan error 1652 (Tabel 4.5 nomor 5).

Alur kerja pengendalian IP manual saat menangani satu perintah ditunjukkan pada Gambar 4.44. Administrator meminta [isi: blokir/buka blokir] untuk IP uji pada [isi: waktu]. n8n memperoleh token dari Wazuh API, lalu mengirim perintah ke agent. Agent mencatat status [isi: blocked/unblocked], dan hasil tersebut kembali ke dasbor melalui rule 120000.

[Sisipkan tangkapan layar: (a) eksekusi workflow 2 dan keluaran node PUT, (b) eksekusi workflow 1 cabang 120000, (c) riwayat IP Response.]

Gambar 4.44. Penelusuran satu perintah manual dari dasbor sampai agent.

## 4.4 Hasil Implementasi Dasbor Administrator

Dasbor administrator dibangun sesuai rancangan pada Gambar 3.5 dan Gambar 3.6. Halaman Security Events pada Gambar 4.45 menampilkan kejadian keamanan beserta nomor rule yang dipetakan.

[Sisipkan tangkapan layar: halaman Security Events.]

Gambar 4.45. Halaman Security Events.

Halaman IP Response pada Gambar 4.46 menampilkan IP yang sedang diblokir beserta mode, masa berlaku, dan riwayat tindakan. Dibandingkan dengan rancangan pada Gambar 3.5, [isi: persamaan dan perbedaan antara rancangan dan hasil].

[Sisipkan tangkapan layar: halaman IP Response, daftar aktif dan riwayat.]

Gambar 4.46. Halaman IP Response.

Halaman Device & Akun Ban pada Gambar 4.47 menampilkan perangkat dan akun yang sedang dibatasi, referensi perangkat, masa berlaku, serta penanda apabila perangkat kembali dari IP yang berbeda.

[Sisipkan tangkapan layar: halaman Device & Akun Ban.]

Gambar 4.47. Halaman Device & Akun Ban.

Halaman Laporan Efektivitas pada Gambar 4.48 menampilkan hasil pengujian per skenario beserta pembilang dan penyebut setiap metrik.

[Sisipkan tangkapan layar: halaman Laporan Efektivitas. Jika halaman belum selesai dibangun, tuliskan statusnya dan gunakan lembar rekap sebagai sumber.]

Gambar 4.48. Halaman Laporan Efektivitas.

## 4.5 Hasil Pemeriksaan Kesiapan dan Uji Pendahuluan

Sebelum pengujian resmi, sistem diperiksa melalui uji pendahuluan. Pada 20 September 2026, percobaan *brute force* menghasilkan alert 110401. Log Active Response mencatat status *blocked* pada pukul 09.22.15 UTC oleh `wazuh:auto`, lalu status *unblocked* pada pukul 09.24.16 UTC oleh `wazuh:auto-expire`. Selisih kedua catatan sekitar 121 detik, sesuai dengan *timeout* 120 detik yang dipakai pada konfigurasi pengembangan saat itu. Hasil ini menunjukkan bahwa siklus blokir dan buka blokir otomatis berjalan dari awal sampai akhir.

Pada 27 September 2026, agent gagal membuka blokir otomatis karena layanan Nginx sedang tidak aktif ketika perintah buka blokir dijalankan. Blokir tersebut kemudian dibuka secara manual pada 30 September. Kejadian ini menunjukkan bahwa waktu kedaluwarsa yang tampil di dasbor hanyalah jadwal, sehingga keberhasilan pemulihan harus dibuktikan dari log tindakan dan akses sesudahnya.

Selama pengembangan dan uji pendahuluan ditemukan sejumlah kelemahan yang kemudian diperbaiki. Temuan tersebut dirangkum pada Tabel 4.5.

Tabel 4.5. Temuan selama pengembangan dan perbaikannya.

| No | Temuan | Skenario | Perbaikan |
|---|---|---|---|
| 1 | Penyerang mengganti IP dengan VPN dan dapat mengakses kembali setelah diblokir | Lintas skenario | Pembatasan berbasis cookie perangkat bertanda tangan dan akun |
| 2 | Kejadian dari *middleware* tidak tercatat karena pengalihan 301 mengubah POST menjadi GET | S01, S08 | Pengiriman internal langsung ke 127.0.0.1:3000 |
| 3 | Masukan yang di-*encode* browser, seperti `%3Cscript%3E`, tidak terdeteksi | S01, S08 | *Decode* bertahap sebelum pencocokan pola |
| 4 | *Credential stuffing* lolos apabila rangkaian melewati batas jendela tetap 10 menit | S04 | Jendela geser (*sliding window*) |
| 5 | Buka blokir dari dasbor gagal (Wazuh error 1652) setelah *timeout* diubah | Respons | n8n memanggil skrip secara langsung |
| 6 | Blokir baru diabaikan setelah buka blokir manual ketika *timer* lama masih berjalan | Respons | Belum diperbaiki; prosedur uji menunggu blokir berakhir sendiri |
| 7 | Dua *checkout* paralel dapat memakai voucher sekali pakai dua kali | S07 | Penguncian transaksi per voucher dan akun |
| 8 | Penolakan voucher dan manipulasi harga tidak tercatat di Wazuh | S07 | Dicatat sebagai `voucher_abuse_attempt` dan `checkout_tampering_attempt` |
| 9 | Tanda tangan *webhook* dapat dipalsukan apabila *server key* kosong | S09 | Ditolak bila kunci kosong; perbandingan aman terhadap serangan waktu |
| 10 | Lupa kata sandi menjawab lebih lambat untuk email terdaftar | S10 | Waktu respons minimum yang sama |
| 11 | Halaman pendaftaran dan kirim ulang verifikasi membocorkan keberadaan akun | S10 | Pesan dan waktu respons disamakan; pemilik akun diberi tahu melalui email |
| 12 | FIM memantau folder kode secara langsung sehingga setiap *deploy* sah memicu alert | S02 | Cakupan FIM dipersempit ke file yang tidak seharusnya berubah |
| 13 | Aturan keluar app-sg tidak mengizinkan TCP 80, sehingga `apt` gagal menjangkau repositori Ubuntu dan server tidak menerima pembaruan keamanan | Lingkungan | Aturan keluar TCP 80 ditambahkan secara permanen |

Setelah seluruh perbaikan diterapkan, konfigurasi dibekukan sebagai versi eksperimen [isi: nama versi, misalnya V1] pada [isi: tanggal], dengan *commit* aplikasi [isi] dan versi rule [isi].

## 4.6 Hasil Pengujian Skenario

Setiap skenario diuji mengikuti prosedur pada Subbab 3.2.5. Hasil setiap skenario disajikan dalam urutan yang sama: tujuan dan kondisi awal, pelaksanaan, hasil, rekap ulangan, dan pembahasan.

### 4.6.1 S01 SQL Injection

**Tujuan dan kondisi awal.** Pengujian ini memeriksa apakah sistem menolak masukan berpola SQL, mendeteksinya, memblokir sumbernya, dan tetap mengenali penyerang setelah IP berganti. Sebelum pengujian, IP dan perangkat penguji tidak sedang diblokir.

**Pelaksanaan.** Penguji membuka halaman produk untuk memperoleh cookie perangkat, lalu mengirim masukan `' OR 1=1 --` pada kolom pencarian. Setelah diblokir, penguji membuka kembali halaman utama tanpa VPN, kemudian dengan VPN pada browser yang sama, dan terakhir dengan browser lain. Sebagai kontrol normal, penguji mencari produk dengan kata kunci biasa.

**Hasil.** Uji pendahuluan pada 25 November 2026 menghasilkan kronologi pada Tabel 4.6. IP-A, IP-B, dan IP-C adalah alamat sumber berbeda yang disamarkan.

Tabel 4.6. Kronologi uji pendahuluan S01 pada satu profil browser (UTC).

| Waktu | Sumber | Kejadian | Hasil |
|---|---|---|---|
| 08.27.31,626 | IP-A | Masukan SQL pada halaman produk | Ditolak 400; kejadian `sql_injection_attempt` tercatat |
| 08.27.31,646 | IP-A | Pembatasan perangkat | Perangkat dibatasi 30 menit sampai 08.57.31 |
| 08.29.50,408 | IP-B | Akses halaman produk dengan VPN, browser sama | Ditolak 403 oleh *middleware*; `device_ref` sama |
| 08.30.56,710 | IP-C | Akses berikutnya dengan IP lain | Ditolak 403; masa pembatasan sama |

Gambar 4.49 menunjukkan bukti penolakan pada log aplikasi dan alert Wazuh untuk percobaan yang sama.

[Sisipkan tangkapan layar: (a) baris log `sql_injection_attempt` dan `banned_device_request`, (b) alert 110100 pada Wazuh, (c) pesan Telegram.]

Gambar 4.49. Bukti deteksi dan respons S01.

Hasil pengujian varian pergantian identitas ditunjukkan pada Tabel 4.7.

Tabel 4.7. Hasil varian pergantian identitas pada S01.

| Percobaan | IP | Cookie perangkat | Hasil yang diharapkan | Hasil teramati |
|---|---|---|---|---|
| Browser sama tanpa VPN | IP-A | Sama | 403 oleh Nginx | [isi] |
| Browser sama dengan VPN | IP-B | Sama | 403 oleh *middleware*; rule 110603 | [isi] |
| Browser lain dengan VPN | IP-B | Baru | Lolos (batasan) | [isi] |
| Browser lain tanpa VPN | IP-A | Baru | 403 oleh Nginx | [isi] |

**Rekap ulangan.** Hasil sepuluh ulangan dan sepuluh kontrol normal ditunjukkan pada Tabel 4.8.

Tabel 4.8. Rekap ulangan S01.

| Ukuran | Hasil |
|---|---|
| Percobaan serangan yang terdeteksi (TP/serangan) | [isi: x/10] |
| Kontrol normal yang dianggap serangan (FP/normal) | [isi: x/10] |
| Notifikasi Telegram diterima | [isi: x/x] |
| Blokir IP terverifikasi di Nginx | [isi: x/x] |
| Median waktu deteksi dan waktu blokir | [isi: detik] |

**Pembahasan.** Akar masalah SQL injection adalah tercampurnya data dan perintah SQL. Pada sistem ini, pencegahan utama dilakukan oleh Prisma yang memakai *query* terparameter, sehingga masukan selalu diperlakukan sebagai data. Deteksi pola di *middleware* berfungsi sebagai lapisan pemantauan: percobaan ditolak dan dicatat, Wazuh Manager memutuskan blokir melalui rule 110100, agent menulis aturan `deny`, dan Nginx menolak permintaan berikutnya. Pada lapisan OSI, penolakan masukan terjadi pada lapisan aplikasi, *decode* URL pada lapisan presentasi, pengenalan perangkat melalui cookie pada lapisan sesi, dan blokir IP pada lapisan jaringan. Baris IP-B pada Tabel 4.6 membuktikan bahwa pergantian IP melalui VPN tidak membebaskan penyerang selama ia memakai browser yang sama. [isi: uraian hasil ulangan, termasuk percobaan yang gagal bila ada.]

### 4.6.2 S02 Web Defacement oleh Orang Dalam

**Tujuan dan kondisi awal.** Pengujian ini memeriksa apakah perubahan file penting oleh pengelola lain yang memiliki akses sah terdeteksi, pelakunya dapat dikenali, dan administrator menerima notifikasi. Sebelum pengujian, akun Linux pengelola kedua (pengelola2) dengan kunci SSH sendiri dan hak `sudo` dibuat pada EC2 aplikasi. FIM berjalan dalam mode *whodata* dengan cakupan pada Tabel 3.17, dan salinan cadangan file yang akan diubah disimpan di luar folder yang dipantau.

**Pelaksanaan.** Penguji masuk ke EC2 aplikasi melalui SSH sebagai pengelola2. Pada varian pertama (V1), pengelola2 menambahkan aturan pada konfigurasi Nginx sehingga halaman utama menampilkan halaman tiruan promosi judi online, lalu memuat ulang Nginx. Pada varian kedua (V2), pengelola2 mengganti nilai kunci Midtrans pada `.env` dengan kunci uji milik pelaku. Setelah setiap varian, administrator memulihkan file dari cadangan dan mencabut akses pengelola2. Sebagai kontrol normal, administrator menjalankan *deploy* sah dengan `git pull` yang hanya mengubah folder kode sumber.

**Hasil.** Hasil pengujian ditunjukkan pada Tabel 4.9 dan Gambar 4.50.

Tabel 4.9. Hasil pengujian S02.

| Tahap | Hasil yang diharapkan | Hasil teramati |
|---|---|---|
| V1: konfigurasi Nginx diubah dan dimuat ulang | Halaman utama menampilkan halaman tiruan judi online kepada pengunjung | [isi] |
| V1: deteksi | Alert 110200 untuk file konfigurasi Nginx; pengguna login pengelola2; Telegram terkirim | [isi] |
| V2: kunci Midtrans pada `.env` diganti | Alert 110200 untuk `.env` dengan pengguna dan proses; isi kunci tidak tercantum di alert; Telegram terkirim | [isi] |
| Pemulihan | File dikembalikan dari cadangan; halaman utama dan pembayaran normal kembali | [isi] |
| Pencabutan akses | Login SSH pengelola2 ditolak | [isi] |
| Kontrol normal: `git pull` | Tidak ada alert FIM dan tidak ada Telegram | [isi] |

[Sisipkan tangkapan layar: (a) halaman utama yang menampilkan halaman tiruan judi online, (b) alert 110200 dengan kolom pengguna dan proses dari *whodata*, (c) pesan Telegram, (d) halaman utama setelah pemulihan.]

Gambar 4.50. Bukti deteksi dan pemulihan S02.

**Rekap ulangan.** [isi: tabel rekap dengan format yang sama seperti Tabel 4.8, dipisah untuk V1 dan V2.]

**Pembahasan.** Pada uji pendahuluan 1 November 2026, penambahan file uji menghasilkan alert 110201 pukul 16.11.34 dan perubahan isinya menghasilkan alert 110200 pukul 16.12.02, kurang dari satu detik setelah perubahan. Alert mencatat ukuran file, *hash* sebelum dan sesudah, serta isi perubahan. Mode *whodata* menambahkan jawaban atas pertanyaan siapa yang mengubah file, yaitu pengguna yang login melalui SSH walaupun perubahan dilakukan dengan `sudo`. Blokir IP tidak dipakai karena pelaku masuk dengan akses sah, sehingga respons yang tepat adalah mencabut akses akun tersebut. Varian V2 menunjukkan bahwa *defacement* yang paling merugikan tidak selalu terlihat di tampilan toko, karena pelanggan tetap dapat berbelanja sementara dananya masuk ke akun pelaku. [isi: uraian hasil ulangan.]

### 4.6.3 S03 Brute Force

**Tujuan dan kondisi awal.** Pengujian ini memeriksa apakah sistem mengenali percobaan kata sandi berulang pada satu akun dan memblokir sumbernya tanpa mengunci pemilik akun. Pengujian dilakukan terpisah untuk login pelanggan dan login admin.

**Pelaksanaan.** Penguji memasukkan kata sandi salah sebanyak lima kali pada akun uji dalam waktu kurang dari 15 menit. Sebagai kontrol normal, pemilik akun login dengan kata sandi benar dan melakukan satu kesalahan ketik yang wajar.

**Hasil.** Hasil pengujian ditunjukkan pada Tabel 4.10 dan Gambar 4.51.

Tabel 4.10. Hasil pengujian S03.

| Tahap | Hasil yang diharapkan | Hasil teramati |
|---|---|---|
| Kegagalan ke-1 sampai ke-4 | Login gagal; belum ada blokir | [isi] |
| Kegagalan ke-5 | Kejadian `user_bruteforce_attempt`; rule 110401 (admin: 110411) | [isi] |
| Akses penguji berikutnya | Ditolak 403 oleh Nginx | [isi] |
| Pemilik akun dari jaringan lain | Tetap dapat login | [isi] |
| Setelah 30 menit | Blokir berakhir otomatis | [isi] |

[Sisipkan tangkapan layar: (a) kejadian di Security Events, (b) alert 110401, (c) log Active Response *blocked* dan *unblocked*.]

Gambar 4.51. Bukti deteksi dan respons S03.

**Rekap ulangan.** [isi: tabel rekap untuk pelanggan dan admin secara terpisah.]

**Pembahasan.** Rantai respons S03 sama dengan S01, tetapi yang dibatasi hanya IP dan perangkat penyerang, bukan akun korban. Jika akun korban ikut dikunci, penyerang dapat sengaja mengunci akun orang lain hanya dengan memasukkan kata sandi salah. Uji pendahuluan pada Subbab 4.5 telah menunjukkan siklus blokir dan buka blokir otomatis pada skenario ini. [isi: uraian hasil ulangan dan perbandingan pelanggan dengan admin.]

### 4.6.4 S04 Credential Stuffing

**Tujuan dan kondisi awal.** Pengujian ini memeriksa apakah sistem membedakan percobaan pada banyak akun dari kesalahan login biasa, lalu memblokir sumbernya.

**Pelaksanaan.** Penguji mencoba login ke lima akun sintetis berbeda dari satu IP dalam waktu kurang dari 15 menit. Sebagai kontrol normal, satu pengguna salah memasukkan kata sandi pada akunnya sendiri.

**Hasil.** Pada uji pendahuluan 20 September 2026, aplikasi mencatat kejadian `credential_stuffing_attempt` dengan keterangan lima akun berbeda dalam 10 menit dan respons 429. Hasil pengujian resmi ditunjukkan pada Tabel 4.11 dan Gambar 4.52.

Tabel 4.11. Hasil pengujian S04.

| Tahap | Hasil yang diharapkan | Hasil teramati |
|---|---|---|
| Akun ke-1 sampai ke-4 | Login gagal; belum ada blokir | [isi] |
| Akun ke-5 | Kejadian `credential_stuffing_attempt`; rule 110420 | [isi] |
| Login dengan kata sandi benar dari IP yang sama | Ditolak 429 | [isi] |
| Akses penguji berikutnya | Ditolak 403 oleh Nginx | [isi] |
| Kontrol satu akun | Tidak dianggap *credential stuffing* | [isi] |

[Sisipkan tangkapan layar: (a) kejadian dengan jumlah akun berbeda, (b) alert 110420, (c) pesan Telegram.]

Gambar 4.52. Bukti deteksi dan respons S04.

**Rekap ulangan.** [isi: tabel rekap.]

**Pembahasan.** *Credential stuffing* berbeda dari *brute force* karena setiap akun hanya dicoba sedikit, sehingga pembatas per akun tidak mendeteksinya. Detektor menghitung jumlah akun berbeda dari satu IP dalam jendela geser 10 menit. Jendela geser dipakai karena jendela tetap dapat dilewati apabila rangkaian percobaan dibagi di sekitar batas jendela (Tabel 4.5 nomor 4). Login dengan kata sandi benar dari IP tersebut tetap ditolak 429, sehingga kata sandi yang kebetulan cocok tidak dapat dimanfaatkan. [isi: uraian hasil ulangan.]

### 4.6.5 S05 Akses Pesanan Milik Akun Lain (BOLA)

**Tujuan dan kondisi awal.** Pengujian ini memeriksa apakah akun B dapat membaca atau mengubah pesanan milik akun A. Akun A memiliki satu pesanan sintetis yang kodenya diketahui penguji.

**Pelaksanaan.** Akun A membuka detail pesanannya sebagai kontrol. Akun B kemudian meminta detail, pemeriksaan status, verifikasi pembayaran, dan pembatalan terhadap pesanan yang sama. Permintaan akun B diulang tiga kali untuk memicu korelasi.

**Hasil.** Pada uji pendahuluan, keempat permintaan akun B menghasilkan 404. Hasil pengujian resmi ditunjukkan pada Tabel 4.12 dan Gambar 4.53.

Tabel 4.12. Hasil pengujian S05.

| Tahap | Hasil yang diharapkan | Hasil teramati |
|---|---|---|
| Akun A membuka pesanannya | 200; data tampil | [isi] |
| Akun B membuka pesanan A | 404; data tidak tampil; rule 110500 | [isi] |
| Akun B membatalkan pesanan A | 404; status pesanan tidak berubah | [isi] |
| Permintaan ke-3 dalam 300 detik | Rule 110501; blokir IP | [isi] |
| Setelah 3 kejadian dalam 10 menit | Perangkat dan akun B dibatasi | [isi] |

[Sisipkan tangkapan layar: (a) respons akun A dan akun B, (b) status pesanan sebelum dan sesudah, (c) alert 110501.]

Gambar 4.53. Bukti deteksi dan respons S05.

**Rekap ulangan.** [isi: tabel rekap.]

**Pembahasan.** Kode pesanan hanya mengidentifikasi objek, bukan membuktikan hak akses. Server mencocokkan pemilik pesanan dengan akun yang sedang login pada setiap *query*, sehingga akun lain hanya menerima 404. Jawaban 404, bukan 403, dipilih agar penyerang tidak dapat mengetahui apakah kode pesanan tersebut ada. Satu kali akses yang salah dapat terjadi karena salah ketik kode, sehingga blokir baru dilakukan setelah pola berulang. Pada skenario ini akun B ikut dibatasi karena pelakunya adalah pemilik akun itu sendiri. [isi: uraian hasil ulangan.]

### 4.6.6 S06 Checkout Abuse

**Tujuan dan kondisi awal.** Pengujian ini memeriksa apakah sistem mencegah pembuatan pesanan palsu dalam jumlah banyak tanpa mengganggu pelanggan yang sah. Akun uji belum memiliki pesanan yang belum dibayar.

**Pelaksanaan.** Penguji membuat tiga pesanan tanpa membayar, lalu mencoba membuat pesanan keempat. Pada varian kedua, penguji mengirim permintaan *checkout* tanpa token Turnstile. Sebagai kontrol normal, pelanggan membuat satu pesanan dan membayarnya.

**Hasil.** Pada uji pendahuluan 1 Oktober 2026, aplikasi mencatat `checkout_abuse` dengan keterangan batas akun 3 dan respons 429. Pada iterasi awal, pelanggan hanya melihat halaman dimuat ulang tanpa penjelasan. Setelah pesan peringatan ditambahkan, pelanggan dapat memahami alasan pesanan ditolak. Hasil pengujian resmi ditunjukkan pada Tabel 4.13 dan Gambar 4.54.

Tabel 4.13. Hasil pengujian S06.

| Tahap | Hasil yang diharapkan | Hasil teramati |
|---|---|---|
| Pesanan ke-1 sampai ke-3 | Berhasil dibuat | [isi] |
| Pesanan ke-4 | Ditolak 429 dengan pesan yang jelas; rule 110510 | [isi] |
| Penolakan ke-3 dalam 10 menit | Rule 110511; Telegram | [isi] |
| *Checkout* tanpa Turnstile | Ditolak 400; rule 110512 | [isi] |
| Jumlah pesanan belum dibayar | Tetap 3 | [isi] |

[Sisipkan tangkapan layar: (a) pesan penolakan di layar pelanggan, (b) daftar pesanan, (c) pesan Telegram 110511.]

Gambar 4.54. Bukti pengendalian S06.

**Rekap ulangan.** [isi: tabel rekap; pisahkan varian batas pesanan dan varian Turnstile.]

**Pembahasan.** Pelanggan sah dapat saja memiliki beberapa pesanan yang belum dibayar, sehingga skenario ini tidak dibalas dengan blokir. Sistem cukup menolak pesanan baru dan tetap mengizinkan pelanggan membayar pesanan lama. Pesanan yang tidak dibayar kedaluwarsa dalam 15 menit sehingga kuota pulih dengan sendirinya. Notifikasi hanya dikirim apabila penolakan berulang, untuk menghindari kelelahan akibat terlalu banyak peringatan. Temuan pada uji pendahuluan menunjukkan bahwa kontrol keamanan juga perlu memberi penjelasan yang dapat dipahami pelanggan. [isi: uraian hasil ulangan.]

### 4.6.7 S07 Voucher Abuse

**Tujuan dan kondisi awal.** Pengujian ini memeriksa apakah voucher hanya dapat dipakai sesuai syaratnya. Voucher uji bersifat sekali pakai per akun dengan kuota total 100 penukaran.

**Pelaksanaan.** Penguji memakai voucher pada satu pesanan yang sah, lalu mencoba memakainya lagi pada pesanan kedua. Pada varian lain, penguji menambahkan kolom harga yang diubah pada permintaan *checkout* dan mengirim dua *checkout* dengan voucher yang sama secara bersamaan. Varian manipulasi harga dijalankan dari IP uji karena memicu blokir otomatis.

**Hasil.** Hasil pengujian ditunjukkan pada Tabel 4.14 dan Gambar 4.55.

Tabel 4.14. Hasil pengujian S07.

| Tahap | Hasil yang diharapkan | Hasil teramati |
|---|---|---|
| Pemakaian pertama | Diskon diterapkan sesuai syarat | [isi] |
| Pemakaian kedua oleh akun yang sama | Ditolak 400; rule 110521; Telegram | [isi] |
| Kolom harga diubah pada permintaan *checkout* | Ditolak; rule 110524; Telegram | [isi] |
| Akses penguji setelah manipulasi harga | 403 oleh Nginx selama 30 menit, lalu pulih otomatis | [isi] |
| Dua *checkout* bersamaan | Hanya satu yang berhasil | [isi] |
| Jumlah pemakaian voucher | Bertambah satu | [isi] |

[Sisipkan tangkapan layar: (a) penolakan voucher, (b) jumlah pemakaian voucher di basis data atau dasbor, (c) pesan Telegram, (d) halaman 403 dan baris IP uji pada IP Response setelah manipulasi harga.]

Gambar 4.55. Bukti pengendalian S07.

**Rekap ulangan.** [isi: tabel rekap.]

**Pembahasan.** Ukuran keberhasilan skenario ini adalah jumlah penukaran yang tersimpan dan nilai diskon yang diterima, bukan sekadar pesan penolakan di layar. Diskon dihitung ulang di server sehingga nilai yang diubah di browser tidak dipakai. Permintaan yang membawa kolom harga juga diperlakukan sebagai serangan dan diblokir, karena pelanggan biasa tidak mungkin mengirim kolom tersebut melalui tampilan toko. Dua permintaan bersamaan diatur bergiliran dengan penguncian transaksi PostgreSQL, sehingga pemeriksaan kuota dan pencatatan pemakaian tidak saling mendahului. [isi: uraian hasil ulangan.]

### 4.6.8 S08 Cross-Site Scripting (XSS)

**Tujuan dan kondisi awal.** Pengujian ini memeriksa apakah sistem menolak penanda skrip pada masukan, termasuk yang di-*encode* oleh browser, dan memblokir sumbernya.

**Pelaksanaan.** Penguji mengirim penanda skrip tidak berbahaya pada kolom pencarian, baik dalam bentuk biasa maupun ter-*encode*. Sebagai kontrol normal, penguji mencari teks biasa yang mengandung tanda kurung sudut yang wajar.

**Hasil.** Pada uji pendahuluan 2 November 2026, aplikasi mencatat `xss_attempt`, pembatasan perangkat, dan akses berikutnya berstatus 403. Hasil pengujian resmi ditunjukkan pada Tabel 4.15 dan Gambar 4.56.

Tabel 4.15. Hasil pengujian S08.

| Tahap | Hasil yang diharapkan | Hasil teramati |
|---|---|---|
| Penanda skrip biasa | Ditolak 400; rule 110110 | [isi] |
| Penanda skrip ter-*encode* | Di-*decode* lalu ditolak 400 | [isi] |
| Akses penguji berikutnya | Ditolak 403 oleh Nginx | [isi] |
| Browser sama dengan VPN | Ditolak 403 oleh *middleware* | [isi] |
| Kontrol teks biasa | Tampil normal; tidak ada alert | [isi] |

[Sisipkan tangkapan layar: (a) respons 400, (b) alert 110110, (c) halaman yang menampilkan teks sebagai teks biasa.]

Gambar 4.56. Bukti deteksi dan respons S08.

**Rekap ulangan.** [isi: tabel rekap.]

**Pembahasan.** Pencegahan utama XSS adalah *output encoding* React yang menampilkan masukan sebagai teks, bukan sebagai kode. Deteksi pola setelah *decode* URL berfungsi sebagai lapisan pemantauan. Sebelum perbaikan pada Tabel 4.5 nomor 3, masukan ter-*encode* lolos dari deteksi, sehingga *decode* bertahap menjadi bagian penting dari skenario ini. [isi: uraian hasil ulangan dan kemungkinan salah deteksi pada teks biasa.]

### 4.6.9 S09 Manipulasi Webhook Pembayaran

**Tujuan dan kondisi awal.** Pengujian ini memeriksa apakah pemberitahuan pembayaran palsu dapat membuat pesanan yang belum dibayar dianggap lunas. Akun uji memiliki satu pesanan sintetis berstatus menunggu pembayaran.

**Pelaksanaan.** Penguji mengirim pemberitahuan palsu dengan tanda tangan salah, lalu pemberitahuan dengan tanda tangan benar tetapi nominal berbeda. Sebagai kontrol, pembayaran sah melalui Midtrans Sandbox dilakukan, lalu pemberitahuan sah dikirim ulang.

**Hasil.** Hasil pengujian ditunjukkan pada Tabel 4.16 dan Gambar 4.57.

Tabel 4.16. Hasil pengujian S09.

| Tahap | Hasil yang diharapkan | Hasil teramati |
|---|---|---|
| Tanda tangan salah | Ditolak 403; rule 110530; status pesanan tetap | [isi] |
| Nominal berbeda | Ditolak 400; rule 110531; status pesanan tetap | [isi] |
| Pembayaran sah | Status lunas; produk terkirim satu kali | [isi] |
| Pemberitahuan sah dikirim ulang | Produk tidak terkirim dua kali | [isi] |
| IP pengirim | Tidak diblokir | [isi] |

[Sisipkan tangkapan layar: (a) respons penolakan, (b) status pesanan sebelum dan sesudah, (c) alert 110530 atau 110531.]

Gambar 4.57. Bukti pengendalian S09.

**Rekap ulangan.** [isi: tabel rekap.]

**Pembahasan.** Tanda tangan SHA-512 hanya dapat dibuat oleh pihak yang mengetahui *server key*, sehingga pemberitahuan palsu dapat dibedakan dari pemberitahuan Midtrans. Pencocokan nominal mencegah pembayaran kecil dipakai untuk melunasi pesanan yang lebih mahal. Skenario ini sengaja tidak memicu blokir otomatis karena pemberitahuan sah datang dari IP Midtrans; apabila terjadi salah konfigurasi, blokir otomatis dapat menghentikan seluruh pembayaran. Sebagai gantinya, administrator menerima alert prioritas tinggi. [isi: uraian hasil ulangan.]

### 4.6.10 S10 Enumerasi Akun

**Tujuan dan kondisi awal.** Pengujian ini memeriksa apakah penyerang dapat mengetahui email yang terdaftar melalui fitur lupa kata sandi, pendaftaran, dan kirim ulang verifikasi. Penguji menyiapkan satu email terdaftar dan satu email tidak terdaftar.

**Pelaksanaan.** Pada setiap fitur, penguji mengirim kedua email secara bergantian sebanyak sepuluh kali dan mencatat kode status, isi pesan, serta waktu respons dari tab *Network* pada alat pengembang browser.

**Hasil.** Hasil pengujian ditunjukkan pada Tabel 4.17 dan Gambar 4.58.

Tabel 4.17. Hasil pengujian S10.

| Fitur | Email | Kode dan pesan | Median waktu respons |
|---|---|---|---|
| Lupa kata sandi | Terdaftar | [isi] | [isi: ms] |
| Lupa kata sandi | Tidak terdaftar | [isi] | [isi: ms] |
| Pendaftaran | Terdaftar | [isi] | [isi: ms] |
| Pendaftaran | Tidak terdaftar | [isi] | [isi: ms] |
| Kirim ulang verifikasi | Terdaftar | [isi] | [isi: ms] |
| Kirim ulang verifikasi | Tidak terdaftar | [isi] | [isi: ms] |

[Sisipkan tangkapan layar: (a) respons kedua email pada satu fitur, (b) tab Network berisi waktu respons, (c) email pemberitahuan kepada pemilik akun.]

Gambar 4.58. Bukti pengujian S10.

**Rekap ulangan.** [isi: jumlah permintaan sampai pembatas laju aktif dan hasil rule 110541 atau 110543.]

**Pembahasan.** Keberadaan akun dapat bocor melalui tiga jalan, yaitu isi pesan, kode status, dan waktu respons. Sebelum perbaikan (Tabel 4.5 nomor 10 dan 11), halaman pendaftaran menjawab "Email sudah terdaftar" dan fitur lupa kata sandi menjawab lebih lambat untuk email terdaftar. Setelah perbaikan, ketiga fitur memberi pesan yang sama dan menunggu minimal 900 milidetik ditambah waktu acak 0–200 milidetik. Pemilik akun tetap diberi tahu melalui email apabila emailnya dipakai untuk mendaftar. [isi: apakah median waktu kedua kelompok email berbeda dan seberapa besar.]

## 4.7 Evaluasi Efektivitas Pertahanan

Hasil seluruh skenario dirangkum pada Tabel 4.18. Skenario dengan tingkat respons "batasi dan beri tahu" dinilai dari keberhasilan pengendalian bisnis, sedangkan perhitungan deteksi hanya memakai rule sasaran yang memang diwajibkan terbit.

Tabel 4.18. Rekap deteksi per skenario pada versi [isi].

| Skenario | TP | FN | FP | TN | *Detection rate* | *Precision* | FPR |
|---|---|---|---|---|---|---|---|
| S01 | [isi] | [isi] | [isi] | [isi] | [isi] | [isi] | [isi] |
| S02 | [isi] | [isi] | [isi] | [isi] | [isi] | [isi] | [isi] |
| S03 | [isi] | [isi] | [isi] | [isi] | [isi] | [isi] | [isi] |
| S04 | [isi] | [isi] | [isi] | [isi] | [isi] | [isi] | [isi] |
| S05 | [isi] | [isi] | [isi] | [isi] | [isi] | [isi] | [isi] |
| S06 | [isi] | [isi] | [isi] | [isi] | [isi] | [isi] | [isi] |
| S07 | [isi] | [isi] | [isi] | [isi] | [isi] | [isi] | [isi] |
| S08 | [isi] | [isi] | [isi] | [isi] | [isi] | [isi] | [isi] |
| S09 | [isi] | [isi] | [isi] | [isi] | [isi] | [isi] | [isi] |
| S10 | [isi] | [isi] | [isi] | [isi] | [isi] | [isi] | [isi] |
| Total | [isi] | [isi] | [isi] | [isi] | [isi] | [isi] | [isi] |

Hasil notifikasi, penegakan, dan kesesuaian dasbor ditunjukkan pada Tabel 4.19.

Tabel 4.19. Rekap notifikasi, penegakan, dan kesesuaian dasbor.

| Metrik | Pembilang / penyebut | Hasil |
|---|---|---|
| *Notification success rate* | [isi] | [isi]% |
| *Blocking success rate* | [isi] | [isi]% |
| Pembatasan perangkat dan akun terverifikasi | [isi] | [isi]% |
| Kesesuaian dasbor | [isi] | [isi]% |

Hasil pengukuran waktu ditunjukkan pada Tabel 4.20.

Tabel 4.20. Rekap waktu deteksi, respons, dan notifikasi.

| Metrik | Jumlah pasangan data | Rata-rata | Median |
|---|---|---|---|
| MTTD | [isi] | [isi] detik | [isi] detik |
| MTTR | [isi] | [isi] detik | [isi] detik |
| Latensi notifikasi | [isi] | [isi] detik | [isi] detik |

Pemakaian sumber daya kedua server ditunjukkan pada Tabel 4.21.

Tabel 4.21. Pemakaian CPU dan RAM.

| Server | Kondisi | CPU rata-rata | RAM rata-rata |
|---|---|---|---|
| EC2 aplikasi | Diam | [isi]% | [isi] MiB |
| EC2 aplikasi | Lalu lintas normal | [isi]% | [isi] MiB |
| EC2 aplikasi | Pengujian | [isi]% | [isi] MiB |
| EC2 Wazuh | Diam | [isi]% | [isi] MiB |
| EC2 Wazuh | Lalu lintas normal | [isi]% | [isi] MiB |
| EC2 Wazuh | Pengujian | [isi]% | [isi] MiB |

[isi: satu paragraf yang membaca angka pada keempat tabel di atas, termasuk skenario dengan hasil terendah dan penyebabnya.]

## 4.8 Pembahasan

### 4.8.1 Jawaban Pertanyaan Penelitian

1. **Arsitektur monitoring.** Arsitektur yang dibangun memisahkan aplikasi, basis data, dan SIEM ke sumber daya yang berbeda, dengan n8n di *homelab* sebagai penghubung notifikasi. Pemisahan ini menjaga alert tetap tersimpan apabila server aplikasi dikuasai penyerang, dan basis data tidak dapat dijangkau dari internet (Subbab 4.1).
2. **Pembentukan dan korelasi log.** Aplikasi mencatat kejadian dalam format JSON yang dibaca agent. Rule tunggal dipakai untuk kejadian yang jelas berbahaya, sedangkan rule korelasi dipakai untuk perilaku yang baru mencurigakan apabila berulang (Subbab 4.2).
3. **Otomasi notifikasi dan pengendalian akses.** Wazuh memutuskan blokir, agent menjalankan skrip, Nginx menolak IP, dan aplikasi menolak perangkat serta akun. n8n meneruskan alert ke Telegram dan hasil tindakan ke dasbor (Subbab 4.3).
4. **Penyajian di dasbor.** Dasbor menampilkan kejadian, status dan riwayat blokir, pembatasan perangkat dan akun, serta laporan efektivitas (Subbab 4.4). [isi: status halaman laporan efektivitas.]
5. **Efektivitas sistem.** [isi: ringkasan dari Tabel 4.18 dan Tabel 4.19.]
6. **Nilai metrik.** [isi: nilai MTTD, MTTR, *detection rate*, *precision*, FPR, *notification success rate*, dan *blocking success rate* beserta penyebutnya.]

### 4.8.2 Perbandingan dengan Penelitian Terdahulu

Farrel dkk. [4] dan Paramaputra dkk. [23] menilai keberhasilan dari terdeteksi dan terblokirnya serangan. Penelitian ini menambahkan dua hal. Pertama, keberhasilan blokir dibuktikan dari baris `deny` dan penolakan Nginx, bukan hanya dari terbitnya alert, dan status tersebut dicocokkan dengan dasbor. Kedua, pembatasan perangkat dan akun membuat penyerang yang berganti IP melalui VPN tetap ditolak selama memakai browser yang sama, yang tidak dibahas pada penelitian sebelumnya. Dibandingkan Adnyana dkk. [6], yang berhenti pada pengiriman notifikasi, penelitian ini menutup alur sampai hasil tindakan kembali ke dasbor. [isi: perbandingan angka waktu deteksi dan blokir dengan Paramaputra dkk. bila relevan, dengan catatan bahwa kondisi pengujiannya berbeda.]

### 4.8.3 Keterbatasan

Penyerang yang berganti IP sekaligus berganti browser atau menghapus cookie tanpa masuk ke akun yang sama tidak dapat dikenali sebagai orang yang sama, karena penelitian tidak memakai *browser fingerprinting*. Penghitung pada aplikasi tersimpan di memori proses, sehingga pengaktifan ulang aplikasi dapat mengubah kondisi awal. Blokir baru diabaikan apabila dikirim ketika *timer* blokir lama masih berjalan setelah buka blokir manual (Tabel 4.5 nomor 6). Seluruh sumber daya ditempatkan pada *default VPC* yang subnetnya bersifat publik, sehingga perlindungan basis data bergantung pada status tanpa IP publik dan Security Group, bukan pada subnet privat. FIM hanya memantau file pada host, bukan isi kontainer yang sedang berjalan. Orang dalam yang memiliki hak `root` dapat menghentikan Wazuh Agent, tetapi kejadian tersebut tetap tercatat sebagai agent terputus pada manager di server terpisah. Perubahan berbahaya yang masuk melalui repositori Git ikut ter-*deploy* seperti perubahan sah dan tidak dibedakan oleh FIM. Seluruh pengujian dilakukan pada satu situs dengan data sintetis, sehingga keragaman aktivitasnya lebih rendah daripada toko yang dipakai publik.

# DAFTAR PUSTAKA

[1] Verizon Business, "2025 Data Breach Investigations Report," Verizon, 2025. [Online]. Available: https://www.verizon.com/business/resources/reports/dbir/

[2] Verizon Business, "2026 Data Breach Investigations Report," Verizon, 2026. [Online]. Available: https://www.verizon.com/business/resources/reports/dbir/

[3] Merchant Risk Council, "2025 Global eCommerce Payments and Fraud Report," Merchant Risk Council, 2025. [Online]. Available: https://merchantriskcouncil.org/learning/mrc-exclusive-reports/global-payments-and-fraud-report/2025-global-payments-and-fraud-report

[4] F. I. Farrel, I. Mardianto, and A. S. Qamar, "Implementation of Security Information & Event Management (SIEM) Wazuh with Active Response and Telegram Notification for Mitigating Brute Force Attacks on the GT-I2TI Usakti Information System," *Intelmatics*, vol. 4, no. 1, pp. 1–7, 2024, doi: 10.25105/itm.v4i1.18529.

[5] A. Nelson, S. Rekhi, M. Souppaya, and K. Scarfone, "Incident Response Recommendations and Considerations for Cybersecurity Risk Management: A CSF 2.0 Community Profile," National Institute of Standards and Technology, Gaithersburg, MD, USA, NIST SP 800-61r3, Apr. 2025, doi: 10.6028/NIST.SP.800-61r3.

[6] I. G. Adnyana, I. N. B. Hartawan, I. N. Arnawan, and M. R. Aditya, "SOC Implementation for Cybersecurity Incident Handling Optimization," *Jurnal Krisnadana*, vol. 5, no. 3, pp. 689–699, 2026, doi: 10.58982/kjvrk872.

[7] OWASP Foundation, "SQL Injection Prevention Cheat Sheet," OWASP Cheat Sheet Series. [Online]. Available: https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html

[8] Wazuh, "File integrity monitoring," Wazuh Documentation. [Online]. Available: https://documentation.wazuh.com/current/user-manual/capabilities/file-integrity/index.html

[9] OWASP Foundation, "Credential Stuffing Prevention Cheat Sheet," OWASP Cheat Sheet Series. [Online]. Available: https://cheatsheetseries.owasp.org/cheatsheets/Credential_Stuffing_Prevention_Cheat_Sheet.html

[10] OWASP Foundation, "API1:2023 Broken Object Level Authorization," OWASP API Security Top 10, 2023. [Online]. Available: https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/

[11] OWASP Foundation, "Cross Site Scripting Prevention Cheat Sheet," OWASP Cheat Sheet Series. [Online]. Available: https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html

[12] Midtrans, "HTTP(S) Notification/Webhooks," Midtrans Documentation. [Online]. Available: https://docs.midtrans.com/docs/https-notification-webhooks

[13] Wazuh, "Architecture," Wazuh Documentation. [Online]. Available: https://documentation.wazuh.com/current/getting-started/architecture.html

[14] Wazuh, "Custom rules," Wazuh Documentation. [Online]. Available: https://documentation.wazuh.com/current/user-manual/ruleset/rules/custom.html

[15] Wazuh, "Active Response," Wazuh Documentation. [Online]. Available: https://documentation.wazuh.com/current/user-manual/capabilities/active-response/index.html

[16] n8n, "n8n Documentation," 2026. [Online]. Available: https://docs.n8n.io/

[17] Amazon Web Services, "How Amazon VPC works," Amazon VPC User Guide. [Online]. Available: https://docs.aws.amazon.com/vpc/latest/userguide/how-it-works.html

[18] Amazon Web Services, "Security best practices for Amazon RDS," Amazon RDS User Guide. [Online]. Available: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_BestPractices.Security.html

[19] D. Temoshok, J. L. Fenton, Y.-Y. Choong, N. Lefkovitz, A. Regenscheid, R. Galluzzo, and J. P. Richer, "Digital Identity Guidelines: Authentication and Authenticator Management," National Institute of Standards and Technology, Gaithersburg, MD, USA, NIST SP 800-63B-4, Aug. 2025, doi: 10.6028/NIST.SP.800-63B-4.

[20] PCI Security Standards Council, "Payment Card Industry Data Security Standard: Requirements and Testing Procedures, Version 4.0.1," PCI SSC, Jun. 2024. [Online]. Available: https://www.pcisecuritystandards.org/document_library/

[21] T. Suryantoro, B. Purnomosidi D. P., and W. Andriyani, "The Analysis of Attacks Against Port 80 Webserver with SIEM Wazuh Using Detection and OSCAR Methods," in *2022 5th International Seminar on Research of Information Technology and Intelligent Systems (ISRITI)*, Yogyakarta, Indonesia, 2022, pp. 1–6, doi: 10.1109/ISRITI56927.2022.10052950.

[22] Setiawan, "Implementasi Deteksi Anomali dan Respon Aktif Menggunakan Wazuh SIEM untuk Pencegahan Serangan Siber Berdasarkan Access Log pada Web Server Apache," Skripsi S-1, Program Studi Informatika, UIN Sunan Kalijaga, Yogyakarta, 2024.

[23] A. P. Paramaputra, G. M. Suranegara, and E. Setyowati, "Mitigation of Multi Target Denial of Service (DoS) Attacks Using Wazuh Active Response," *Journal of Computer Networks, Architecture and High Performance Computing*, vol. 7, no. 2, pp. 483–493, 2025, doi: 10.47709/cnahpc.v7i2.5755.

[24] A. M. Winkler and P. Sharma, "Proactive threat detection in enterprise systems using Wazuh: A MITRE ATT&CK evaluation," *Computers & Security*, vol. 159, Art. no. 104702, 2025, doi: 10.1016/j.cose.2025.104702.

[25] OWASP Foundation, "Authentication Cheat Sheet," OWASP Cheat Sheet Series. [Online]. Available: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html

[26] Microsoft, "Reset account lockout counter after," Microsoft Learn, 2018. [Online]. Available: https://learn.microsoft.com/en-us/previous-versions/windows/it-pro/windows-10/security/threat-protection/security-policy-settings/reset-account-lockout-counter-after

[27] Wazuh, "Quickstart," Wazuh Documentation. [Online]. Available: https://documentation.wazuh.com/current/quickstart.html
