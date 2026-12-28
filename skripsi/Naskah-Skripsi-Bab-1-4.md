# BAB I. PENDAHULUAN

## 1.1 Latar Belakang Masalah

Dengan pesatnya perkembangan teknologi informasi, perdagangan elektronik (*e-commerce*) semakin memudahkan pelaku usaha kecil untuk menjual produknya tanpa harus memiliki toko fisik. Salah satu bentuk yang banyak bermunculan adalah toko produk digital, yaitu toko yang menjual barang tanpa wujud fisik dan mengirimkannya secara otomatis kepada pembeli setelah pembayaran dinyatakan berhasil. SALADINSHOP merupakan salah satu toko jenis ini, yang menjual produk digital untuk kebutuhan permainan daring seperti Minecraft dan Roblox.

Namun, pengiriman otomatis tersebut membuat toko produk digital memiliki risiko yang berbeda dibandingkan dengan toko barang fisik. Pada toko barang fisik, barang masih dapat ditahan apabila pembayaran ternyata bermasalah, sedangkan produk digital yang sudah terkirim tidak dapat ditarik kembali. Hal ini menyebabkan setiap kelemahan pada alur transaksi dapat langsung menjadi kerugian bagi toko, seperti status pembayaran yang dapat dipalsukan, voucher yang dapat dipakai berulang kali, ataupun pesanan milik pelanggan lain yang dapat dibuka. Selain itu, toko juga menyimpan data akun, alamat email, dan riwayat pesanan pelanggan yang harus dijaga kerahasiaannya.

Ancaman terhadap aplikasi web pada sektor ritel sendiri tergolong tinggi. Hal ini dapat dilihat dari laporan *Data Breach Investigations Report* (DBIR) 2025 yang mencatat 837 insiden pada sektor ritel, dengan 419 di antaranya merupakan pengungkapan data yang terkonfirmasi. Dalam laporan yang sama, pola *system intrusion*, *social engineering*, dan *basic web application attacks* tercatat mencakup 93% pelanggaran pada sektor tersebut [1]. Selanjutnya, pada laporan tahun 2026, eksploitasi kerentanan menjadi jalur akses awal pada 31% pelanggaran yang dianalisis [2]. Tidak hanya itu, dari sisi pembayaran, laporan industri juga menempatkan penyalahgunaan kebijakan oleh pelanggan, seperti penyalahgunaan promosi, sebagai salah satu masalah yang dihadapi oleh pedagang daring [3].

Pada dasarnya, pengamanan pada tingkat kode seperti validasi masukan, pembatasan jumlah permintaan, dan CAPTCHA merupakan lapisan pencegahan yang penting bagi sebuah aplikasi web. Namun, kontrol pencegahan tersebut tidak memberi tahu administrator ketika ada seseorang yang sedang mencoba menembus sistem. Tanpa adanya pencatatan yang terstruktur dan pemantauan yang terpusat, administrator toko kecil yang tidak memiliki tim keamanan khusus baru akan mengetahui adanya serangan setelah kerugian terjadi. Oleh karena itu, toko memerlukan sebuah sistem yang mampu mendeteksi serangan, memberi tahu administrator, serta mengambil tindakan awal secara otomatis.

Salah satu solusi yang dapat diterapkan untuk memenuhi kebutuhan tersebut adalah *Security Information and Event Management* (SIEM). Menurut hasil penelitian Farrel, Mardianto, dan Qamar, Wazuh yang dilengkapi *Active Response* dan notifikasi Telegram terbukti mampu mendeteksi sekaligus memitigasi serangan *brute force* [4]. Hal ini sejalan dengan pedoman penanganan insiden NIST yang menempatkan kemampuan mendeteksi, merespons, dan memulihkan layanan sebagai bagian dari pengelolaan risiko keamanan siber [5]. Selanjutnya, Adnyana dkk. mengembangkan pendekatan tersebut dengan menghubungkan Wazuh dan n8n untuk meneruskan peringatan ke Telegram [6]. Namun, penelitian-penelitian tersebut umumnya hanya berhenti pada terbitnya peringatan dan terkirimnya notifikasi. Pada toko daring, masih terdapat beberapa pertanyaan lanjutan yang perlu dijawab, yaitu apakah pemblokiran benar-benar berlaku di server, apakah pesanan tetap terlindungi, dan apakah administrator melihat status yang sama dengan keadaan yang sebenarnya.

Selain itu, persoalan lain juga muncul dari sisi identitas penyerang. Pemblokiran yang hanya berdasarkan alamat IP mudah untuk dihindari, karena penyerang cukup menyalakan VPN untuk memperoleh alamat IP yang baru. Sebaliknya, satu alamat IP dapat dipakai bersama oleh banyak pelanggan sah, misalnya pada jaringan seluler atau Wi-Fi publik, sehingga blokir IP yang terlalu lama justru dapat merugikan pelanggan lain. Oleh karena itu, sistem pertahanan perlu memperhitungkan identitas lain yang dibawa oleh penyerang, seperti penanda perangkat pada browser dan akun yang sedang digunakan, serta menetapkan durasi pembatasan yang memiliki landasan yang jelas.

Berdasarkan uraian tersebut, penelitian ini bertujuan untuk merancang, membangun, dan mengevaluasi sistem monitoring keamanan dan respons insiden otomatis pada SALADINSHOP. Aplikasi dijalankan di Amazon EC2 dengan basis data Amazon RDS PostgreSQL. Dalam sistem ini, Wazuh berperan sebagai pendeteksi dan pengambil keputusan, Nginx sebagai penegak blokir IP, n8n sebagai penghubung notifikasi dan sinkronisasi, serta Telegram sebagai kanal peringatan bagi administrator. Efektivitas sistem kemudian diuji melalui sepuluh skenario serangan dan lalu lintas normal sebagai pembanding, dengan prosedur yang dapat diulang oleh peneliti lain.

## 1.2 Rumusan Masalah

Berdasarkan latar belakang yang telah diuraikan, permasalahan dalam penelitian ini dapat dirumuskan sebagai berikut.

1. Toko produk digital SALADINSHOP belum memiliki pemantauan keamanan terpusat yang dapat mengenali aktivitas mencurigakan dari log aplikasi, log Nginx, dan perubahan file.
2. Peringatan keamanan yang hanya tersimpan di dasbor pemantauan berisiko terlambat ditangani apabila tidak diteruskan kepada administrator secara otomatis.
3. Respons manual terhadap sumber serangan membutuhkan waktu, sehingga dampak serangan dapat berlangsung lebih lama.
4. Pemblokiran berdasarkan alamat IP saja dapat dihindari dengan mengganti IP, sedangkan blokir IP yang terlalu lama berisiko mengenai pelanggan sah yang memakai IP yang sama.
5. Status blokir di server dan status yang ditampilkan pada dasbor administrator dapat berbeda apabila tidak ada mekanisme sinkronisasi.
6. Efektivitas deteksi dan respons perlu dibuktikan melalui pengujian terkendali dengan metrik yang terukur.

## 1.3 Pertanyaan Penelitian

1. Bagaimana merancang arsitektur monitoring keamanan pada aplikasi web berbasis AWS EC2 dan Amazon RDS menggunakan Wazuh dan n8n?
2. Bagaimana membentuk dan mengorelasikan log aplikasi, log Nginx, serta kejadian *File Integrity Monitoring* agar dapat mendeteksi skenario serangan yang telah ditentukan?
3. Bagaimana mengotomatiskan notifikasi insiden dan pengendalian akses melalui Wazuh *Active Response*, n8n, Telegram, Nginx, dan dasbor administrator?
4. Bagaimana menyajikan hasil deteksi, tindakan blokir dan buka blokir, serta laporan efektivitas pertahanan pada dasbor administrator?
5. Seberapa efektif sistem dalam mendeteksi, mengirim notifikasi, dan menjalankan respons terhadap skenario pengujian?
6. Berapa nilai *Mean Time to Detect* (MTTD), *Mean Time to Respond* (MTTR), *detection rate*, *precision*, *false positive rate*, *notification success rate*, dan *blocking success rate* yang dihasilkan sistem?

## 1.4 Tujuan Penelitian

Sesuai dengan pertanyaan penelitian yang telah dirumuskan, tujuan dari penelitian ini adalah sebagai berikut.

1. Merancang arsitektur monitoring keamanan untuk SALADINSHOP yang menghubungkan aplikasi di EC2, basis data RDS, Wazuh, dan n8n.
2. Menyusun format log keamanan dan aturan deteksi Wazuh untuk sepuluh skenario serangan.
3. Membangun alur respons otomatis berupa blokir IP melalui Nginx, pembatasan perangkat dan akun oleh aplikasi, serta notifikasi Telegram melalui n8n.
4. Membangun dasbor administrator yang menampilkan kejadian keamanan, status dan riwayat blokir, serta laporan efektivitas.
5. Mengukur efektivitas deteksi, notifikasi, dan respons sistem melalui pengujian terkendali.
6. Menghitung nilai MTTD, MTTR, *detection rate*, *precision*, *false positive rate*, *notification success rate*, dan *blocking success rate*.

## 1.5 Manfaat Penelitian

### 1.5.1 Manfaat Akademik

1. Menambah kajian mengenai penerapan SIEM dan respons insiden otomatis pada aplikasi *e-commerce*, khususnya pada toko produk digital.
2. Memberikan contoh pengukuran yang memisahkan antara penolakan oleh aplikasi, deteksi oleh SIEM, dan keberhasilan tindakan di server, sehingga kegagalan yang terjadi pada setiap lapisan dapat ditelusuri dengan jelas.
3. Menyediakan prosedur pengujian yang terdokumentasi dengan baik, sehingga dapat diulang dan dibandingkan oleh peneliti lain pada penelitian selanjutnya.

### 1.5.2 Manfaat Praktis

1. Membantu administrator toko kecil untuk mengetahui adanya serangan secara cepat melalui notifikasi Telegram dan dasbor administrator.
2. Mengurangi waktu respons awal melalui pemblokiran otomatis terhadap serangan yang jelas berbahaya, sehingga administrator tidak perlu memblokir sumber serangan secara manual.
3. Menyediakan jejak audit mulai dari deteksi sampai pemulihan akses yang dapat digunakan untuk evaluasi insiden.
4. Memberikan contoh rancangan keamanan berbiaya rendah dengan memanfaatkan perangkat lunak sumber terbuka serta kombinasi antara AWS dan server rumahan (*homelab*).

## 1.6 Batasan Masalah

1. Objek penelitian ini adalah aplikasi SALADINSHOP milik peneliti yang berjalan di AWS (EC2 dan RDS), dengan Wazuh sebagai SIEM dan n8n yang dipasang pada *homelab*. Pengujian dilakukan menggunakan data sintetis dan Midtrans Sandbox, sehingga tidak melibatkan transaksi uang sungguhan.
2. Pengujian mencakup sepuluh skenario serangan terhadap aplikasi dan file penting di server, beserta lalu lintas normal sebagai pembanding. Adapun serangan volumetrik seperti DDoS tidak termasuk dalam pengujian.
3. Penyerang dimodelkan sebagai pengguna dengan kemampuan menengah yang menggunakan browser, `curl`, skrip sederhana, dan VPN, tanpa melakukan eksploitasi *zero-day*. Khusus pada skenario *web defacement*, penyerang dianggap telah memperoleh akses tulis ke server, sedangkan cara memperoleh akses tersebut tidak diuji.
4. Pengenalan perangkat hanya menggunakan *cookie* bertanda tangan tanpa *browser fingerprinting*. Oleh karena itu, penyerang yang berganti IP sekaligus berganti browser atau menghapus *cookie*, tanpa masuk ke akun yang sama, tidak dapat dikenali sebagai orang yang sama.

# BAB II. TINJAUAN PUSTAKA

## 2.1 Landasan Teori

### 2.1.1 Keamanan Informasi dan Pertahanan Berlapis

Keamanan informasi pada dasarnya bertujuan untuk menjaga tiga aspek utama, yaitu kerahasiaan (*confidentiality*), keutuhan (*integrity*), dan ketersediaan (*availability*). Jika diterapkan pada toko daring, kerahasiaan berkaitan dengan data akun dan pesanan pelanggan, keutuhan berkaitan dengan harga, status pembayaran, dan file aplikasi, sedangkan ketersediaan berkaitan dengan kemampuan pelanggan sah untuk tetap dapat berbelanja tanpa gangguan.

Namun, tidak ada satu kontrol keamanan pun yang mampu menghadapi semua jenis serangan. Oleh karena itu, pengamanan perlu disusun secara berlapis atau dikenal dengan istilah *defense in depth*. Kontrol pencegahan, seperti validasi masukan, *query* terparameter, pembatasan laju permintaan, dan CAPTCHA, memiliki fungsi untuk menghentikan serangan sebelum berhasil. Adapun kontrol deteksi dan respons, seperti pencatatan log, SIEM, dan pemblokiran otomatis, berperan untuk menangani serangan yang tetap terjadi serta memberikan informasi kepada administrator. Dengan demikian, kedua jenis kontrol tersebut saling melengkapi dan tidak dapat saling menggantikan.

Pembagian kontrol tersebut sejalan dengan NIST *Cybersecurity Framework* (CSF) 2.0, yang mengelompokkan hasil keamanan siber ke dalam enam fungsi, yaitu *Govern*, *Identify*, *Protect*, *Detect*, *Respond*, dan *Recover* [7]. Fungsi *Protect* mencakup pengamanan yang digunakan untuk mengelola risiko, misalnya autentikasi dan pengendalian akses. Fungsi *Detect* berfokus pada penemuan dan analisis kemungkinan serangan, antara lain melalui pemantauan berkelanjutan dan analisis kejadian. Adapun fungsi *Respond* mencakup tindakan terhadap insiden yang terdeteksi, seperti menahan agar insiden tidak meluas dan melaporkannya kepada pihak terkait. Dalam penelitian ini, kontrol pencegahan pada aplikasi dipetakan ke fungsi *Protect*, sedangkan Wazuh, Active Response, dan notifikasi Telegram dipetakan ke fungsi *Detect* dan *Respond*. Karena tugas kedua kelompok tersebut berbeda, kontrol *Protect* sebaiknya tidak bergantung pada sistem pemantauan. Apabila aplikasi baru dapat menolak serangan setelah menerima perintah dari SIEM, gangguan pada SIEM akan sekaligus melumpuhkan pencegahan, sehingga SIEM menjadi titik kegagalan tunggal (*single point of failure*).

### 2.1.2 Jenis Serangan pada Aplikasi E-Commerce

Pada penelitian ini, terdapat sepuluh kelompok serangan yang diuji. Adapun pengertian dari setiap serangan tersebut diuraikan sebagai berikut.

1. *SQL injection* adalah serangan berupa penyisipan perintah SQL melalui masukan pengguna, sehingga *query* basis data berjalan di luar kehendak pengembang. Serangan ini berbahaya karena dapat membocorkan maupun mengubah data yang tersimpan di dalam basis data [8].
2. *Web defacement* adalah perubahan tampilan atau konfigurasi situs yang dilakukan oleh pihak yang tidak berwenang, sehingga halaman yang diterima oleh seluruh pengunjung ikut berubah. Perubahan ini berbeda dengan mengubah tampilan melalui *inspect element*, karena *inspect element* hanya mengubah salinan halaman di browser pelakunya sendiri dan akan hilang ketika halaman dimuat ulang. Untuk dapat mengubah halaman yang dikirim oleh server, pelaku harus memiliki akses untuk menulis ke server. Oleh karena itu, pada penelitian ini pelaku dimodelkan sebagai penyerang yang telah memperoleh akses tulis ke server, misalnya melalui kredensial SSH yang bocor, lalu mengganti halaman toko menjadi promosi judi online atau mengganti kunci pembayaran agar dana pelanggan masuk ke akun milik pelaku. Adapun cara penyerang memperoleh akses tersebut tidak menjadi bagian dari pengujian. Perubahan file tersebut dideteksi menggunakan *File Integrity Monitoring* (FIM) [9].
3. *Brute force* adalah serangan yang dilakukan dengan mencoba banyak kata sandi terhadap satu akun secara terus-menerus sampai salah satunya benar.
4. *Credential stuffing* adalah serangan yang mencoba pasangan email dan kata sandi hasil kebocoran dari layanan lain terhadap banyak akun. Pola serangan ini berbeda dengan *brute force*, karena sasarannya adalah banyak akun dengan jumlah percobaan yang sedikit pada setiap akun [10].
5. *Broken Object Level Authorization* (BOLA) adalah celah yang terjadi ketika server tidak memeriksa apakah pengguna memiliki hak atas objek yang diminta. Contohnya, akun B dapat membuka pesanan milik akun A hanya dengan mengganti kode pesanan pada permintaan [11].
6. *Checkout abuse* adalah penyalahgunaan proses pemesanan, misalnya dengan membuat banyak pesanan palsu secara otomatis menggunakan skrip atau bot, sehingga stok menjadi tertahan dan pesanan pelanggan sah ikut terganggu. Untuk mengatasi hal ini, CAPTCHA digunakan untuk membedakan permintaan yang berasal dari manusia dan yang berasal dari bot.
7. *Voucher abuse* adalah penyalahgunaan kode promosi, misalnya dengan mengubah nilai diskon yang dikirim oleh browser sehingga potongan harga yang diperoleh melebihi ketentuan voucher, bahkan hingga mencapai 100%.
8. *Cross-site scripting* (XSS) adalah serangan berupa penyisipan skrip ke dalam halaman web, dengan tujuan agar skrip tersebut dijalankan di browser pengguna lain [12].
9. Manipulasi *webhook* pembayaran adalah tindakan mengirim pemberitahuan pembayaran palsu ke server toko, dengan tujuan agar pesanan yang belum dibayar dianggap sudah lunas. Untuk mencegah hal tersebut, Midtrans melindungi setiap pemberitahuannya dengan `signature_key`, yaitu nilai *hash* SHA-512 dari nomor pesanan, kode status, nominal, dan *server key* [13].
10. Penyalahgunaan reset kata sandi (*reset password abuse*) adalah penyalahgunaan fitur lupa kata sandi untuk mengambil alih akun milik orang lain, misalnya dengan memalsukan atau menebak token pada tautan reset, ataupun membanjiri korban dengan email reset. Selain itu, fitur ini juga dapat membocorkan keberadaan sebuah akun apabila pesan, kode status, atau waktu responsnya berbeda antara email yang terdaftar dan yang tidak terdaftar.

### 2.1.3 SIEM dan Wazuh

*Security Information and Event Management* (SIEM) adalah sistem yang memiliki fungsi untuk mengumpulkan log dari berbagai sumber, menganalisis log tersebut berdasarkan aturan tertentu, lalu menghasilkan peringatan (*alert*) ketika ditemukan pola yang mencurigakan. Dengan adanya SIEM, administrator tidak perlu memeriksa log dari setiap server satu per satu, karena seluruh kejadian sudah dikumpulkan dan dianalisis secara terpusat. Salah satu platform SIEM yang dapat digunakan adalah Wazuh, yaitu platform sumber terbuka yang terdiri atas empat komponen utama sebagai berikut [14].

1. Wazuh Agent dipasang pada server yang dipantau dan memiliki fungsi untuk membaca file log serta memantau perubahan file, lalu mengirimkan kejadian tersebut ke manager melalui TCP 1514. Adapun pendaftaran agent ke manager dilakukan melalui TCP 1515.
2. Wazuh Manager berperan untuk menerjemahkan setiap baris log menggunakan *decoder*, kemudian mencocokkannya dengan *rule* yang telah ditentukan. Setiap rule memiliki nomor identitas serta tingkat keparahan (*level*) dengan rentang 0–16.
3. Wazuh Indexer digunakan untuk menyimpan alert agar dapat dicari kembali dengan mudah.
4. Wazuh Dashboard berfungsi untuk menampilkan alert dalam bentuk antarmuka web, sehingga administrator dapat memantau kejadian keamanan melalui browser.

Selain menyediakan rule bawaan, Wazuh juga mengizinkan pembuatan rule sendiri (*custom rule*) agar deteksi dapat disesuaikan dengan aplikasi yang dipantau [15]. Rule tersebut dapat bersifat tunggal, yaitu terpicu oleh satu kejadian saja, atau bersifat korelasi, yaitu terpicu apabila kejadian yang sama muncul beberapa kali dalam jangka waktu tertentu. Untuk rule korelasi, digunakan atribut `frequency` (jumlah kejadian), `timeframe` (jendela waktu dalam detik), dan `same_field` (kolom yang harus sama, misalnya alamat IP). Sebagai contoh, rule dengan `frequency="5"` dan `timeframe="900"` akan terpicu apabila terdapat lima kejadian dari IP yang sama yang muncul dalam 15 menit.

Selain itu, Wazuh juga memiliki fitur FIM yang bekerja dengan cara menyimpan nilai *checksum* dan atribut dari setiap file yang dipantau sebagai acuan, lalu membandingkannya dengan kondisi terbaru. Setiap penambahan, perubahan, maupun penghapusan file akan menghasilkan kejadian yang memuat *hash* sebelum dan sesudah perubahan [9]. Pada mode *whodata*, FIM memanfaatkan subsistem audit Linux, sehingga setiap kejadian juga memuat informasi mengenai pengguna dan proses yang mengubah file tersebut [9].

### 2.1.4 Active Response

*Active Response* adalah fitur pada Wazuh yang memiliki fungsi untuk menjalankan perintah secara otomatis ketika rule tertentu terpicu [16]. Dalam fitur ini, manager berperan untuk memutuskan perintah mana yang dijalankan, sedangkan agent bertugas menjalankan perintah tersebut di server sasaran. Respons yang dijalankan dapat bersifat *stateful*, yaitu dibatalkan secara otomatis setelah waktu tertentu (*timeout*). Pada penelitian ini, Active Response digunakan untuk menjalankan skrip yang menambahkan alamat IP ke daftar blokir Nginx, lalu menghapusnya kembali setelah *timeout* berakhir.

### 2.1.5 Nginx sebagai Reverse Proxy

Nginx adalah server web yang dapat berperan sebagai *reverse proxy*, yaitu satu-satunya pintu masuk dari internet menuju aplikasi. Dengan menggunakan *reverse proxy*, aplikasi tidak perlu terbuka secara langsung ke internet. Selain itu, Nginx juga menyediakan direktif `deny` untuk menolak permintaan dari alamat IP tertentu dengan kode 403, direktif `limit_req` untuk membatasi laju permintaan, serta fitur pencatatan log akses. Pada penelitian ini, Nginx berperan sebagai penegak blokir IP yang diperintahkan oleh Wazuh.

### 2.1.6 n8n dan Telegram

n8n adalah platform otomasi alur kerja (*workflow*) berbasis *low-code* yang memiliki fungsi untuk menghubungkan berbagai layanan melalui *webhook* dan API [17]. Salah satu kelebihan n8n adalah dapat dipasang sendiri (*self-hosted*), sehingga data alert tidak perlu melewati layanan pihak ketiga. Sementara itu, Telegram Bot API memungkinkan sebuah program untuk mengirim pesan ke akun atau grup Telegram melalui permintaan HTTP. Dalam penelitian ini, n8n digunakan untuk menerima alert dari Wazuh, memilah alert berdasarkan nomor rule, mengirim pesan Telegram, mencatat alert ke dasbor untuk laporan efektivitas, serta meneruskan hasil tindakan blokir ke dasbor administrator.

### 2.1.7 Infrastruktur AWS dan Tailscale

Amazon *Elastic Compute Cloud* (EC2) adalah layanan AWS yang menyediakan mesin virtual dengan akses penuh ke sistem operasi. Adapun Amazon *Relational Database Service* (RDS) merupakan layanan yang menyediakan basis data relasional terkelola, termasuk fitur pencadangan otomatis. Kedua layanan tersebut ditempatkan di dalam jaringan AWS yang tersusun atas beberapa komponen sebagai berikut [18].

1. *Virtual Private Cloud* (VPC) adalah jaringan privat milik pengguna di AWS yang memiliki rentang alamat IP sendiri, misalnya 172.31.0.0/16. Setiap akun AWS memiliki *default VPC* di setiap region yang dapat langsung digunakan. Rentang alamat tersebut ditulis dalam notasi *Classless Inter-Domain Routing* (CIDR), yaitu alamat IP yang diikuti garis miring dan angka yang menunjukkan jumlah bit awal yang tetap. Semakin kecil angka tersebut, maka semakin besar rentang alamatnya, misalnya blok /16 berisi 65.536 alamat, sedangkan blok /20 berisi 4.096 alamat.
2. Subnet adalah potongan dari rentang alamat VPC yang berada di satu *availability zone* (AZ). Subnet digunakan untuk mengelompokkan sumber daya dan menempatkannya di AZ tertentu. Pada setiap subnet, AWS mencadangkan lima alamat untuk keperluan jaringan. Sebuah subnet disebut publik apabila tabel rutenya memiliki jalur ke *internet gateway*, dan disebut privat apabila tidak memiliki jalur tersebut.
3. *Route table* berfungsi untuk menentukan ke mana lalu lintas dari suatu subnet akan dikirim. Rute `local` menghubungkan seluruh subnet yang berada di dalam VPC, sedangkan rute `0.0.0.0/0` menentukan jalur menuju internet.
4. *Internet gateway* adalah pintu dua arah yang menghubungkan VPC dengan internet. Berbeda dengan *internet gateway*, *NAT gateway* hanya mengizinkan server di subnet privat untuk memulai koneksi keluar.
5. *Security Group* berfungsi sebagai *firewall* virtual pada tingkat instance. Security Group bersifat *stateful*, yaitu balasan atas koneksi yang diizinkan akan diterima secara otomatis, serta dapat merujuk Security Group lain sebagai sumber. Adapun *Network ACL* berfungsi pada tingkat subnet dan bersifat *stateless*, sehingga aturan masuk dan keluar harus ditetapkan secara terpisah.

Terkait keamanan basis data, AWS menyarankan agar basis data tidak dibuka ke publik dan hanya menerima koneksi dari sumber yang memang diperlukan [19]. Selain layanan AWS, penelitian ini juga menggunakan Tailscale, yaitu layanan jaringan privat berbasis WireGuard yang memiliki fungsi untuk menghubungkan perangkat di lokasi yang berbeda melalui terowongan terenkripsi tanpa harus membuka port ke internet.

### 2.1.8 Identitas pada Permintaan Web

Setiap permintaan yang dikirim dari browser membawa beberapa atribut yang dapat digunakan untuk mengenali pengirimnya, yaitu sebagai berikut.

1. Alamat IP ditentukan oleh jaringan, penyedia internet, atau VPN yang digunakan. Alamat ini mudah berubah dan dapat dipakai bersama oleh banyak orang, sehingga tidak selalu mewakili satu pengguna.
2. Cookie disimpan di dalam browser dan akan dikirim kembali ke situs yang menerbitkannya. Karena tersimpan di browser, cookie tetap terkirim walaupun alamat IP pengguna berubah. Agar tidak dapat dipalsukan, cookie dapat diberi tanda tangan *Hash-based Message Authentication Code* (HMAC). Selain itu, atribut `HttpOnly` berfungsi untuk mencegah cookie dibaca oleh JavaScript, `Secure` membatasi pengiriman cookie hanya pada HTTPS, dan `SameSite` membatasi pengiriman cookie pada permintaan lintas situs.
3. Sesi login menunjukkan akun yang sedang digunakan oleh pengguna. Pada penelitian ini, sesi disimpan dalam bentuk *JSON Web Token* (JWT) bertanda tangan di dalam cookie.
4. User-Agent berisi nama dan versi browser yang digunakan. Namun, nilai ini mudah dipalsukan sehingga hanya cocok digunakan sebagai keterangan pendukung.

Dari keempat atribut tersebut, dapat diketahui bahwa VPN hanya mengganti alamat IP, sedangkan cookie dan sesi yang tersimpan di browser tidak ikut berubah. Sebaliknya, penggunaan browser lain, mode penyamaran (*incognito*), atau penghapusan cookie akan menghasilkan penyimpanan cookie yang baru.

### 2.1.9 Pembatasan Percobaan dan Durasi Penguncian

Terkait pembatasan percobaan login, NIST SP 800-63B-4 mewajibkan adanya pembatasan terhadap percobaan autentikasi yang gagal, dengan batas paling banyak 100 kegagalan berturut-turut pada setiap akun. Selain itu, pedoman tersebut juga menyebutkan beberapa teknik tambahan, antara lain tantangan anti-bot dan waktu tunggu yang bertambah setelah setiap kegagalan [20]. Hal ini diperkuat oleh *Payment Card Industry Data Security Standard* (PCI DSS) v4.0.1 butir 8.3.4 yang menetapkan bahwa akun harus dikunci setelah paling banyak 10 percobaan gagal, dengan durasi penguncian minimal 30 menit atau sampai identitas pengguna dikonfirmasi [21]. Namun, persyaratan 8 dalam PCI DSS hanya berlaku untuk akun karyawan, administrator, dan pihak ketiga, serta tidak berlaku untuk akun konsumen. Oleh karena itu, penelitian ini menggunakan angka 30 menit sebagai acuan praktik industri pembayaran, bukan sebagai kewajiban kepatuhan.

### 2.1.10 Model OSI

Model *Open Systems Interconnection* (OSI) adalah model yang membagi komunikasi jaringan menjadi tujuh lapisan, yaitu fisik, data link, jaringan, transport, sesi, presentasi, dan aplikasi. Dalam penelitian ini, model OSI digunakan untuk menunjukkan lapisan mana yang menjadi sasaran dari setiap serangan serta lapisan mana yang menjadi tempat pertahanan diterapkan. Pada aplikasi web, lapisan sesi, presentasi, dan aplikasi sering digabung menjadi satu lapisan aplikasi dalam model TCP/IP. Oleh karena itu, penelitian ini hanya memetakan lapisan utama, yaitu lapisan tempat serangan terjadi dan lapisan tempat respons diterapkan.

### 2.1.11 Penanganan Insiden dan Metrik Evaluasi

Menurut NIST SP 800-61 Rev. 3, penanganan insiden merupakan bagian dari pengelolaan risiko keamanan siber yang mencakup persiapan, deteksi, respons, dan pemulihan [5]. Untuk mengevaluasi sebuah sistem deteksi, digunakan empat kemungkinan hasil. *True positive* (TP) adalah serangan yang berhasil terdeteksi, *false negative* (FN) adalah serangan yang tidak terdeteksi, *false positive* (FP) adalah aktivitas normal yang dianggap sebagai serangan, dan *true negative* (TN) adalah aktivitas normal yang tidak dianggap sebagai serangan. Dari keempat nilai tersebut, kemudian dihitung *detection rate*, *precision*, dan *false positive rate*. Selain itu, kecepatan sistem diukur menggunakan MTTD, yaitu rata-rata waktu sejak serangan dikirim sampai alert terbit, dan MTTR, yaitu rata-rata waktu sejak alert terbit sampai tindakan pertahanan berlaku [4].

## 2.2 State of the Art

Adapun penelitian terdahulu yang berkaitan dengan penelitian ini dirangkum pada Tabel 2.1 berikut.

Tabel 2.1. Perbandingan penelitian terdahulu.

| Peneliti (tahun) | Objek dan metode | Hasil | Celah yang diisi penelitian ini |
|---|---|---|---|
| Suryantoro dkk. (2022) [22] | Analisis serangan pada web server port 80 dengan Wazuh dan metode OSCAR. | Wazuh dapat memantau pemindaian port dan direktori, dengan deviasi waktu deteksi 1,402 detik. | Belum ada respons otomatis, notifikasi, dan sinkronisasi status ke aplikasi. |
| Farrel dkk. (2024) [4] | Wazuh Active Response dan Telegram untuk *brute force* pada sistem informasi kampus. | Seluruh skenario *brute force* terdeteksi dan dimitigasi, notifikasi Telegram diterima. | Hanya satu jenis serangan. Belum membedakan serangan ke satu akun dan ke banyak akun, serta belum menangani pergantian IP. |
| Setiawan (2024) [23] | Deteksi anomali dan Active Response berdasarkan log akses Apache pada lingkungan virtual Proxmox. | SQL injection, XSS, dan DoS terdeteksi dan sumbernya diblokir. | Server uji lokal, belum menyentuh logika bisnis seperti kepemilikan pesanan dan pembayaran. |
| Paramaputra dkk. (2025) [24] | Mitigasi DoS multi-sasaran dengan Wazuh Active Response. | Tingkat keberhasilan 100%, rata-rata deteksi 10,36 detik, rata-rata pemblokiran 50,36 detik. | Fokus pada ketersediaan. Belum menguji serangan aplikasi, kredensial, dan transaksi. |
| Winkler dan Sharma (2025) [25] | Evaluasi cakupan deteksi Wazuh terhadap teknik MITRE ATT&CK dengan Atomic Red Team. | *Precision* 91,4%, *recall* 85,2%, *false positive rate* 4,8%. | Lingkungan *enterprise*, bukan alur transaksi toko daring. |
| Adnyana dkk. (2026) [6] | Implementasi SOC sederhana dengan Wazuh, n8n, Docker, dan Telegram. | Log, alert Wazuh, pemrosesan n8n, dan Telegram terintegrasi. | Belum ada blokir yang ditegakkan di web server, belum ada konfirmasi hasil tindakan, dan belum ada dasbor status. |

Dari Tabel 2.1 di atas, dapat dilihat bahwa penelitian terdahulu telah membuktikan Wazuh mampu mendeteksi serangan dan menjalankan respons otomatis, serta dapat dihubungkan dengan Telegram maupun n8n. Namun, masih terdapat empat hal yang belum dibahas pada penelitian-penelitian tersebut. Pertama, serangan yang diuji umumnya masih terbatas pada serangan teknis seperti *brute force*, pemindaian, dan DoS, sehingga belum menyentuh logika bisnis toko seperti kepemilikan pesanan, voucher, dan pemberitahuan pembayaran. Kedua, pemblokiran hanya dilakukan berdasarkan alamat IP, sehingga belum dibahas apa yang terjadi ketika penyerang berganti IP. Ketiga, keberhasilan respons umumnya hanya dinilai dari terbitnya alert atau terkirimnya notifikasi, dan belum dari bukti bahwa blokir benar-benar berlaku di server serta tercermin di dasbor. Keempat, belum ada pembedaan jenis respons berdasarkan tingkat bahaya dari serangan.

Perlu diketahui bahwa penelitian ini tidak mengusulkan algoritma deteksi yang baru. Kontribusi dari penelitian ini adalah rancangan dan evaluasi sistem pertahanan tertutup (*closed-loop*) pada toko produk digital, yang mencakup hal-hal berikut:

1. log keamanan khusus aplikasi untuk sepuluh skenario, termasuk serangan pada logika bisnis;
2. respons bertingkat, yaitu blokir untuk serangan yang memerlukan pengetahuan dan alat peretasan, pembatasan dan pencatatan untuk perilaku yang dapat juga dilakukan pelanggan biasa, serta pemberitahuan dan pemulihan untuk perubahan file di server;
3. pembatasan berlapis berdasarkan IP, perangkat, dan akun untuk menghadapi pergantian IP melalui VPN;
4. konfirmasi hasil tindakan dari server ke dasbor administrator; dan
5. evaluasi yang memisahkan deteksi, notifikasi, penegakan, dan kesesuaian status, dihitung otomatis pada laporan efektivitas dengan prosedur yang dapat diulang.

# BAB III. METODOLOGI PENELITIAN

## 3.1 Gambaran Umum Penelitian

Penelitian ini menggunakan pendekatan rancang bangun (*design and build*) yang dievaluasi melalui eksperimen terkendali pada satu studi kasus. Adapun artefak yang dihasilkan dari penelitian ini adalah sebuah sistem monitoring dan respons insiden yang terdiri atas pencatatan kejadian keamanan pada aplikasi, aturan deteksi Wazuh, respons otomatis, integrasi notifikasi, serta dasbor administrator.

Target pengujian pada penelitian ini adalah SALADINSHOP, yaitu toko produk digital yang melakukan pengiriman secara otomatis setelah pembayaran berhasil. Penelitian ini tidak membahas isi maupun harga produk, melainkan berfokus pada fitur yang menjadi sasaran serangan, yaitu pencarian produk, pendaftaran dan login pelanggan, lupa kata sandi, *checkout*, voucher, pemberitahuan pembayaran Midtrans Sandbox, serta dasbor administrator. Adapun aset yang paling berharga pada sistem ini adalah produk digital yang terkirim otomatis, status pembayaran, data akun pelanggan, dan akses administrator.

Penyerang pada penelitian ini dimodelkan sebagai pengguna internet dengan kemampuan tingkat menengah. Penyerang tersebut dapat membuat akun sendiri, menggunakan browser beserta alat pengembang browser, mengirim permintaan dengan `curl` atau skrip Python sederhana, serta mengganti alamat IP menggunakan VPN komersial. Namun, penyerang tidak memiliki akses ke server, kode sumber, maupun kunci rahasia aplikasi (pengujian *gray-box*), dan tidak menggunakan eksploitasi *zero-day*. Profil ini dipilih karena dianggap mewakili ancaman yang paling mungkin dihadapi oleh toko kecil, yaitu pelaku oportunis yang memanfaatkan teknik dan alat yang tersedia secara bebas.

Berbeda dengan profil sebelumnya, skenario S02 menggunakan asumsi bahwa penyerang telah memperoleh akses tulis ke EC2 aplikasi, misalnya karena kunci SSH atau kata sandi akun pengelola yang bocor. Cara memperoleh akses tersebut berada di luar cakupan penelitian, karena yang diuji adalah apakah perubahan file website dapat terdeteksi, file mana yang berubah, akun mana yang digunakan, serta apakah file tersebut dapat dipulihkan. Asumsi ini digunakan karena halaman yang dikirim oleh server hanya dapat diubah oleh pihak yang memiliki akses tulis ke server. Pada pengujian, akses tersebut disimulasikan menggunakan akun uji pengelola2 yang memiliki kunci SSH sendiri serta hak `sudo`.

Tabel 3.1. Model ancaman.

| Pelaku | Kemampuan | Tujuan | Skenario |
|---|---|---|---|
| Pengunjung tanpa akun | Mengirim permintaan ke halaman publik, mengganti IP dengan VPN | Membaca atau mengubah data, mengambil alih akun melalui tautan reset kata sandi | S01, S08, S10 |
| Penebak kredensial | Mencoba kata sandi secara otomatis pada satu atau banyak akun | Mengambil alih akun pelanggan atau admin | S03, S04 |
| Pelanggan nakal | Memiliki akun sah dan dapat mengubah permintaan dari browser | Membuka pesanan orang lain, membuat pesanan palsu dengan bot, mengubah nilai diskon voucher | S05, S06, S07 |
| Pemalsu pembayaran | Mengetahui alamat *webhook* dan format pemberitahuan pembayaran | Membuat pesanan belum dibayar dianggap lunas agar produk terkirim | S09 |
| Penyerang dengan akses server | Telah memperoleh akun Linux dengan kunci SSH dan hak `sudo` pada EC2 aplikasi, misalnya dari kredensial yang bocor | Mengganti tampilan toko menjadi promosi judi online dan mengalihkan pembayaran ke akun Midtrans pelaku | S02 |

Unit analisis pada penelitian ini adalah satu percobaan, yaitu satu kali pelaksanaan varian skenario dengan kondisi awal dan hasil yang diharapkan yang telah ditetapkan sebelum pengujian dilakukan. Adapun variabel bebasnya adalah jenis aktivitas (serangan atau normal), jumlah pengulangan dalam satu jendela waktu, kepemilikan objek, dan alamat IP pada varian pergantian IP. Sementara itu, variabel terikatnya adalah respons aplikasi, alert Wazuh yang terbit, notifikasi Telegram, tindakan blokir, serta status pada dasbor. Versi aplikasi, aturan Wazuh, dan *workflow* n8n dicatat dan tidak diubah selama satu kelompok pengujian berlangsung.

## 3.2 Tahapan Penelitian

Tahapan yang dilakukan dalam penelitian ini ditunjukkan pada Gambar 3.1.

![Tahapan penelitian](tahapan-penelitian.png)

Gambar 3.1. Tahapan penelitian.

Penelitian ini terdiri atas tujuh tahap. Tahap pertama, yaitu analisis kebutuhan, menentukan apa saja yang harus dapat dilakukan oleh administrator serta operasi toko yang perlu dilindungi. Tahap kedua, yaitu pengumpulan data, mengumpulkan studi terdahulu, standar, dan sumber log. Selanjutnya, tahap analisis metode menentukan pemicu deteksi, identitas yang dibatasi, dan jenis respons. Tahap perancangan sistem kemudian menghasilkan arsitektur, aturan deteksi, alur kerja, dan antarmuka. Setelah itu, tahap implementasi membangun seluruh komponen lalu memeriksa kesiapannya. Apabila pencatatan atau alur uji belum berfungsi, proses akan kembali ke tahap implementasi. Sebaliknya, apabila sudah siap, pengujian terkendali dijalankan, lalu hasilnya dievaluasi menggunakan metrik yang telah ditetapkan.

### 3.2.1 Analisis Kebutuhan

Kebutuhan sistem pada penelitian ini diturunkan dari pekerjaan administrator ketika terjadi serangan. Dalam kondisi tersebut, administrator perlu mengetahui serangan apa yang sedang terjadi, siapa yang dibatasi, apakah pembatasan benar-benar berlaku, serta kapan akses dipulihkan. Adapun kebutuhan fungsional ditunjukkan pada Tabel 3.2, sedangkan kebutuhan nonfungsional ditunjukkan pada Tabel 3.3.

Tabel 3.2. Kebutuhan fungsional.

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

Tabel 3.3. Kebutuhan nonfungsional.

| Kode | Kebutuhan | Penjelasan |
|---|---|---|
| N1 | Keamanan jaringan | Basis data tidak dapat diakses dari internet; n8n tidak dibuka ke publik |
| N2 | Kerahasiaan | Kunci, token, dan nilai cookie tidak muncul di log maupun notifikasi |
| N3 | Ketahanan bukti | Alert disimpan di server terpisah dari server aplikasi |
| N4 | Dapat dipulihkan | Blokir otomatis berakhir sendiri sehingga salah blokir tidak permanen |
| N5 | Biaya rendah | Menggunakan perangkat lunak sumber terbuka dan *homelab* untuk n8n |

### 3.2.2 Pengumpulan Data

Data sekunder dalam penelitian ini terdiri atas laporan industri [1]–[3], penelitian terdahulu pada Tabel 2.1, standar dan pedoman [5], [20], [21], serta dokumentasi resmi dari perangkat lunak yang digunakan. Data sekunder tersebut dipakai untuk menentukan skenario, parameter, dan dasar kebijakan respons.

Adapun data primer diperoleh langsung dari pengujian, dengan sumber data yang ditunjukkan pada Tabel 3.4. Setiap percobaan diberi `test_id` sebelum dimulai, misalnya S01-V1-U01 untuk percobaan serangan dan SN-V1-U01 untuk skenario normal. Nilai `test_id` tersebut kemudian dihubungkan dengan `request_id` pada log aplikasi, ID alert Wazuh, dan ID eksekusi n8n. Seluruh waktu disimpan dalam format UTC, dan jam pada semua mesin disinkronkan terlebih dahulu sebelum pengujian dilakukan.

Tabel 3.4. Sumber data primer.

| Sumber | Lokasi | Data yang diambil |
|---|---|---|
| Log keamanan aplikasi | `security_events.log` di EC2 aplikasi | Jenis kejadian, waktu, IP, *endpoint*, kode status, `request_id`, `device_ref` |
| Log Nginx | `/var/log/nginx/access.log` dan `error.log` di EC2 aplikasi | IP, permintaan, kode status, termasuk penolakan 403 oleh daftar blokir |
| Log Active Response | `saladinshop-active-response.log` di EC2 aplikasi | Aksi, IP, status, waktu penerapan |
| Alert Wazuh | Wazuh Dashboard dan `alerts.json` | Nomor rule, level, waktu alert |
| Eksekusi n8n | Menu *Executions* pada n8n | Cabang yang dijalankan, waktu |
| Telegram | Grup administrator | Isi dan waktu pesan |
| Basis data | Tabel kejadian, penalti, pesanan, dan voucher di RDS | Status pesanan, jumlah pemakaian voucher, status penalti |
| Dasbor administrator | Halaman Security Events, IP Response, Device & Akun Ban | Status yang dilihat administrator |
| Sumber daya server | `vmstat` dan `/proc/meminfo` pada kedua EC2 | Pemakaian CPU dan RAM |

### 3.2.3 Analisis Metode

#### a. Pembagian peran komponen

Pada sistem ini, pemblokiran tidak dilakukan hanya oleh satu komponen saja, melainkan oleh beberapa komponen yang bekerja sama. Pembagian peran dari setiap komponen, mulai dari pencatatan sampai penegakan, ditunjukkan pada Tabel 3.5.

Tabel 3.5. Peran komponen dalam pertahanan.

| Peran | Komponen | Tugas |
|---|---|---|
| Pencatat | Aplikasi Next.js, Nginx, FIM Wazuh | Mengenali kejadian mencurigakan dan menuliskannya ke log JSON |
| Pengumpul | Wazuh Agent di EC2 aplikasi | Membaca log dan mengirimkannya ke manager melalui TCP 1514 |
| Pengambil keputusan | Wazuh Manager di EC2 Wazuh | Mencocokkan kejadian dengan rule; jika rule terdaftar pada Active Response, memerintahkan agent menjalankan tindakan |
| Pelaksana | Skrip `saladinshop-ip-control.py` yang dijalankan agent | Memeriksa IP (harus IP publik dan bukan daftar pengecualian), menulis `deny IP;` ke file daftar blokir Nginx, menguji konfigurasi, memuat ulang Nginx, dan mencatat hasilnya |
| Penegak IP | Nginx | Menolak permintaan dari IP terblokir dengan kode 403 sebelum sampai ke aplikasi |
| Penegak perangkat dan akun | *Middleware* Next.js | Menolak permintaan dari perangkat atau akun yang tercatat pada tabel penalti di RDS |

Dengan pembagian peran seperti ini, Wazuh Manager berperan sebagai pengambil keputusan, agent sebagai pelaksana, dan Nginx sebagai pihak yang benar-benar menolak penyerang. Adapun pembatasan perangkat dan akun tidak melalui Wazuh, melainkan dicatat dan ditegakkan langsung oleh aplikasi. Meskipun demikian, Wazuh tetap menerima log pembatasan tersebut untuk keperluan pemantauan.

Pembagian peran ini menegaskan bahwa pencegahan serangan bukan tugas utama Wazuh, melainkan tugas aplikasi beserta konfigurasinya. Masukan berbahaya ditolak oleh aplikasi sebelum menyentuh basis data atau logika bisnis, misalnya melalui *query* terparameter Prisma, penyandian keluaran oleh React, verifikasi token Turnstile, pencocokan kepemilikan pesanan, serta verifikasi tanda tangan pemberitahuan pembayaran. Wazuh berperan sebagai lapisan deteksi, pengambilan keputusan, respons otomatis, dan notifikasi di atas pencegahan tersebut, sebagaimana peran SIEM pada umumnya. Karena itu, mematikan Wazuh tidak membuat serangan yang tadinya gagal menjadi berhasil menembus pertahanan, sebab yang menahan serangan adalah aplikasi; yang hilang justru kemampuan mendeteksi, memblokir sumber serangan secara otomatis, memberi tahu administrator, dan menyimpan jejak audit. Blokir oleh Wazuh juga bersifat reaktif, yaitu dijalankan setelah kejadian terdeteksi, sehingga permintaan berbahaya yang pertama tetap ditahan oleh aplikasi, bukan oleh Wazuh. Perbandingan perilaku sistem ketika Wazuh aktif dan nonaktif diuji tersendiri dan dibahas pada Subbab 4.8.

#### b. Identitas yang dibatasi

Sistem ini membatasi tiga identitas sekaligus, yaitu alamat IP, perangkat, dan akun. Perangkat dikenali melalui cookie `sv_did` yang berisi UUID acak beserta tanda tangan HMAC-SHA256. Cookie ini bersifat `HttpOnly`, `Secure`, dan `SameSite=Lax`, serta memiliki masa berlaku 30 hari. Untuk keperluan log, aplikasi tidak mencatat isi cookie, melainkan hanya 12 karakter pertama dari *hash* SHA-256 yang disebut sebagai `device_ref`. Adapun hasil yang diharapkan ketika penyerang mencoba menghindari blokir ditunjukkan pada Tabel 3.6.

Tabel 3.6. Perilaku sistem terhadap upaya penghindaran blokir.

| Tindakan penyerang setelah diblokir | IP | Cookie perangkat | Akun | Hasil yang diharapkan |
|---|---|---|---|---|
| Tetap di browser yang sama tanpa VPN | Sama | Sama | Sama | Ditolak Nginx (403) |
| Browser yang sama dengan VPN | Berubah | Sama | Sama | Ditolak *middleware* (403); rule 111102 terpicu dan IP baru ikut diblokir |
| Browser lain dengan VPN, login ke akun yang sama | Berubah | Baru | Sama | Ditolak karena akun dibatasi (403) |
| Browser lain tanpa VPN | Sama | Baru | — | Ditolak Nginx karena IP masih diblokir |
| Browser lain, mode *incognito*, atau cookie dihapus, dengan VPN dan tanpa login | Berubah | Baru | — | Lolos dan dianggap pengunjung baru (batasan penelitian) |

Baris terakhir pada tabel tersebut merupakan batasan yang dinyatakan secara terbuka dalam penelitian ini. Hal ini terjadi karena server tidak dapat melihat IP asli di balik VPN, dan penelitian ini tidak menggunakan *browser fingerprinting*. Namun demikian, apabila penyerang tersebut kembali menyerang dari identitas yang baru, serangannya akan tetap terdeteksi dan diblokir kembali.

#### c. Respons bertingkat

Tidak semua kejadian mencurigakan pantas dibalas dengan blokir. Pelanggan biasa pun dapat saja memiliki beberapa pesanan yang belum dibayar atau salah memasukkan kode voucher. Sebaliknya, terdapat pula serangan yang berbahaya tetapi tidak dapat dihentikan hanya dengan blokir IP. Oleh karena itu, respons pada penelitian ini dibagi menjadi tiga tingkat sebagaimana ditunjukkan pada Tabel 3.7.

Tabel 3.7. Tingkat respons.

| Tingkat | Skenario | Alasan | Tindakan |
|---|---|---|---|
| Blokir | S01, S03 dan S04 melalui skrip, S05, S06 (pesanan oleh bot), S07 (manipulasi diskon), S08, S09, S10 (token reset palsu) | Serangan yang memerlukan pengetahuan dan alat peretasan, seperti mengubah permintaan, memakai skrip dari terminal, atau memalsukan pemberitahuan, sehingga tidak dilakukan pelanggan biasa | Blokir IP 30 menit oleh Nginx; pada S01, S05, S07, S08, dan S10 ditambah pembatasan perangkat atau akun oleh aplikasi |
| Batasi dan catat | Login gagal berulang melalui browser (pengaman pendukung S03 dan S04 yang tidak diuji sebagai varian), serta kejadian pendukung S06 (batas pesanan belum dibayar), S07 (pemakaian ulang voucher), dan S10 (tautan reset kedaluwarsa atau banjir permintaan reset) | Perilaku yang juga dapat dilakukan pelanggan biasa, misalnya lupa kata sandi, dan aplikasi sudah menahannya sehingga pelaku tidak memperoleh keuntungan | Permintaan ditolak atau dibatasi (kode 400/429); login dikunci 15 menit setelah lima kegagalan; kejadian dicatat tanpa Telegram |
| Beri tahu dan pulihkan | S02 | Perubahan dilakukan melalui SSH, bukan melalui HTTP, sehingga blokir IP pada Nginx tidak menghentikannya | Telegram memuat file yang berubah, sedangkan alert Wazuh mencatat akun dan proses yang mengubahnya; administrator memulihkan file dan mencabut akses akun yang dipakai |

Untuk mencegah kelelahan akibat terlalu banyak peringatan (*alert fatigue*), notifikasi Telegram hanya dikirim untuk dua jenis kejadian. Pertama, serangan yang memicu blokir, karena administrator perlu mengetahui adanya IP yang sedang diblokir. Kedua, perubahan file penting (S02), yang berdampak tinggi walaupun tidak diblokir. Adapun kejadian pada tingkat "batasi dan catat" serta pemberitahuan pembatasan perangkat dan akun yang menyertai serangan hanya dicatat di Wazuh dan dapat ditinjau melalui Wazuh Dashboard. Khusus untuk pembatasan login pada S03 dan S04, alert tetap diteruskan ke n8n tetapi hanya dicatat ke dasbor tanpa Telegram, sehingga tetap terhitung pada laporan efektivitas.

Blokir otomatis pada S09 memerlukan pengaman tambahan, sebab pemberitahuan pembayaran yang sah juga datang dari internet, yaitu dari server Midtrans. Oleh karena itu, alamat IP pengirim notifikasi resmi yang dipublikasikan oleh Midtrans [26] dimasukkan ke dalam daftar pengecualian skrip blokir, sehingga hanya pengirim pemberitahuan palsu yang akan diblokir. Midtrans sendiri menyarankan agar keaslian pemberitahuan diverifikasi menggunakan tanda tangan, bukan berdasarkan alamat IP [26]. Dengan demikian, verifikasi tanda tangan tetap menjadi pencegah utama, sedangkan daftar pengecualian hanya berfungsi untuk mencegah kesalahan blokir.

Server tidak dapat membaca niat maupun keahlian pengirim sebuah permintaan. Oleh karena itu, serangan pada tingkat blokir dikenali dari jejak teknis yang hanya muncul apabila permintaan dibuat oleh pihak yang memahami cara menyerang, misalnya pola SQL atau skrip pada masukan, permintaan *checkout* tanpa token Turnstile, kolom diskon yang tidak pernah dikirim oleh tampilan toko, tanda tangan pemberitahuan pembayaran yang salah, atau token reset kata sandi yang tidak pernah diterbitkan oleh server. Jejak teknis seperti ini tidak dihasilkan oleh pelanggan yang menggunakan toko sebagaimana biasanya.

#### d. Durasi pembatasan

Durasi blokir merupakan keputusan kebijakan yang perlu menimbang dua kepentingan. Di satu sisi, blokir yang terlalu singkat tidak akan menghambat penyerang, sedangkan di sisi lain, blokir yang terlalu lama atau bersifat permanen berisiko mengunci pelanggan sah yang kebetulan menggunakan IP yang sama. Perbandingan pilihan durasi yang dipertimbangkan ditunjukkan pada Tabel 3.8.

Tabel 3.8. Perbandingan pilihan durasi blokir otomatis.

| Durasi | Kelebihan | Kekurangan | Keputusan |
|---|---|---|---|
| 5 menit | Risiko salah blokir paling kecil | Lebih singkat dari jendela deteksi 15 menit, sehingga serangan dapat diulang sebelum hitungan sebelumnya habis | Tidak dipilih |
| 10 menit | Cukup untuk menghentikan serangan otomatis sederhana | Lebih singkat dari jendela deteksi 15 menit dan di bawah acuan 30 menit pada standar industri pembayaran | Tidak dipilih |
| 30 menit | Sesuai acuan minimal PCI DSS 8.3.4 [21], lebih panjang dari jendela deteksi, dan pulih sendiri | Penyerang yang sabar dapat kembali setelah 30 menit; ditangani oleh deteksi ulang yang memblokirnya kembali | Dipilih |
| 60 menit | Efek jera lebih kuat | Pelanggan yang salah terblokir menunggu lebih lama, sedangkan pelaku yang mengulang tetap tertangkap ulang oleh deteksi dan diblokir kembali | Tidak dipilih |
| Permanen | IP tertutup selamanya | IP bukan identitas tetap, mudah berpindah tangan, dan penyerang cukup mengganti IP | Hanya dapat dilakukan administrator secara manual |

Selain lama blokir, kebijakan penguncian juga memerlukan dua angka lain, yaitu jumlah kegagalan yang memicu tindakan (*lockout threshold*) dan rentang waktu penghitungan kegagalan tersebut (*observation window*) [27]. Untuk login, ketiga angka tersebut diambil dari CIS Microsoft Windows 11 Enterprise Benchmark v5.1.0 [28], yang merekomendasikan penguncian setelah paling banyak lima percobaan gagal, rentang penghitungan sedikitnya 15 menit, dan lama penguncian sedikitnya 15 menit. Angka lima kali ini juga lebih ketat dibandingkan batas paling banyak sepuluh kali pada PCI DSS 8.3.4 [21]. Oleh karena itu, lima login gagal dalam 15 menit, baik pada satu akun (S03) maupun pada lima akun berbeda dari satu IP (S04), hanya akan membuat login dari IP tersebut dikunci selama 15 menit dan kejadiannya dicatat, tanpa blokir IP maupun Telegram, karena hal tersebut juga dapat dipicu oleh pelanggan yang lupa kata sandi dari browser biasa. Sementara itu, blokir IP selama 30 menit baru diterapkan apabila login dikirim tanpa token Turnstile yang sah sebanyak tiga kali dalam lima menit. Kondisi ini hanya mungkin muncul apabila login dikirim menggunakan skrip atau alat dari terminal, karena browser yang sah selalu menyelesaikan Turnstile. Adapun rentang 15 menit tersebut dipakai oleh detektor pada aplikasi serta rule korelasi 110301 dan 110303 pada Wazuh.

Kebijakan yang akhirnya dipakai adalah penguncian login selama 15 menit untuk kegagalan login melalui browser, blokir IP otomatis selama 1800 detik (30 menit), serta pembatasan perangkat dan akun selama 30 menit. Durasi yang sama untuk ketiga lapis tersebut dipilih agar kebijakan mudah dipahami dan diuji; pelaku yang mengulang serangan setelah pembatasan berakhir akan terdeteksi dan dibatasi kembali. Adapun keputusan jangka panjang, termasuk blokir permanen, diserahkan kepada administrator setelah meninjau alert, sesuai dengan prinsip penanganan insiden yang menempatkan keputusan penahanan pada analisis petugas [5].

#### e. Pemilihan teknologi

Alasan pemilihan setiap teknologi beserta alternatif yang dipertimbangkan dijelaskan pada Tabel 3.9.

Tabel 3.9. Alasan pemilihan teknologi.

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

Sistem monitoring pada penelitian ini dibangun di atas lingkungan AWS yang menjadi tempat seluruh komponen berjalan. Adapun layanan AWS yang digunakan adalah Amazon EC2 untuk server aplikasi dan server Wazuh, Amazon RDS untuk basis data PostgreSQL, Amazon EBS sebagai penyimpanan kedua EC2, serta Amazon VPC beserta subnet, tabel rute, *internet gateway*, dan Security Group untuk mengatur jaringan. Secara keseluruhan, lingkungan ini terdiri atas dua instance EC2 dan satu instance RDS yang berada di region Asia Pacific (Singapore), ap-southeast-1. Region tersebut dipilih karena merupakan region yang paling dekat dengan pengguna di Indonesia. Adapun konfigurasi setiap sumber daya ditunjukkan pada Tabel 3.10.

Tabel 3.10. Konfigurasi sumber daya AWS.

| Parameter | EC2 aplikasi | EC2 Wazuh | RDS PostgreSQL |
|---|---|---|---|
| Nama | ecommerce-app-skripsi | WAZUH | ecommerce-skripsi-rds |
| Tipe dan kapasitas | t3.micro (2 vCPU, 1 GiB RAM) | t3.medium (2 vCPU, 4 GiB RAM) | db.t3.micro (2 vCPU, 1 GiB RAM) |
| Sistem operasi atau *engine* | Ubuntu Server 24.04 LTS | Ubuntu Server 24.04 LTS | PostgreSQL 16.9 |
| Penyimpanan | EBS 20 GiB | EBS 50 GiB | gp3 20 GiB, *autoscaling* sampai 30 GiB |
| Enkripsi penyimpanan | Tidak aktif | Tidak aktif | Aktif (AWS KMS) |
| VPC | *Default VPC* saladinshop-vpc (172.31.0.0/16) | VPC yang sama | VPC yang sama |
| Subnet dan *availability zone* | saladinshop-subnet-1c (ap-southeast-1c) | saladinshop-subnet-1b (ap-southeast-1b) | *DB subnet group* berisi ketiga subnet; instance berada di ap-southeast-1a; Single-AZ |
| Alamat | IP publik untuk pelanggan dan IP privat | IP publik dan IP privat | Hanya IP privat; *Publicly accessible* = *No* |
| Security Group | app-sg | wazuh-sg | rds-sg |

Arsitektur sistem secara keseluruhan ditunjukkan pada Gambar 3.2. Gambar tersebut memperlihatkan penempatan setiap server di dalam VPC, subnet, dan Security Group, komponen yang berjalan pada setiap server, serta alur kerja sistem mulai dari pencatatan kejadian sampai pemblokiran. Adapun setiap alur pada gambar diberi nomor yang sama dengan daftar alur yang menyertainya.

<!-- landscape -->

![Arsitektur sistem](arsitektur-sistem-bab-3.png)

Gambar 3.2. Arsitektur sistem monitoring SALADINSHOP pada AWS (alur pertahanan).

<!-- /landscape -->

Pelanggan mengakses toko melalui HTTPS ke Nginx pada TCP 443. Selanjutnya, Nginx meneruskan permintaan ke aplikasi Next.js yang hanya mendengarkan pada alamat lokal 127.0.0.1:3000, sehingga aplikasi tidak dapat diakses langsung dari internet. Aplikasi kemudian mengakses RDS PostgreSQL melalui jaringan privat pada TCP 5432. Untuk keperluan pemantauan, aplikasi menulis log keamanan ke direktori yang dibaca oleh Wazuh Agent, lalu agent mengirimkannya ke Wazuh Manager yang berada pada EC2 terpisah. Manager kemudian meneruskan alert terpilih ke n8n di *homelab* melalui Tailscale, lalu n8n meneruskannya ke Telegram. Adapun untuk blokir otomatis, manager memerintahkan agent menjalankan skrip blokir, dan hasilnya dikirim kembali ke dasbor melalui n8n. Seluruh jalur jaringan yang digunakan dirangkum pada Tabel 3.11.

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
| n8n | Aplikasi | HTTPS | Sinkronisasi hasil tindakan dan pencatatan alert untuk laporan efektivitas |

Selain melayani alur pertahanan pada Gambar 3.2, arsitektur yang sama juga melayani alur pembelian oleh pelanggan sah dari awal sampai akhir. Toko ini dirancang agar pelanggan dapat langsung membeli produk yang diinginkan tanpa harus memasukkannya ke keranjang terlebih dahulu. Alur pembelian normal tersebut ditunjukkan pada Gambar 3.3, dan tahapannya diuraikan sebagai berikut.

<!-- landscape -->

![Alur pembelian normal](kontrol-normal-bab-3.png)

Gambar 3.3. Arsitektur SALADINSHOP pada alur pembelian normal (SN).

<!-- /landscape -->

1. Memilih produk dan menuju *checkout*. Pelanggan membuka halaman produk, lalu menekan tombol beli dan langsung diarahkan ke halaman *checkout* produk tersebut. Seluruh permintaan tetap melewati Nginx pada TCP 443 dan diteruskan ke aplikasi Next.js, sebagaimana alur 1 dan 2 pada Gambar 3.3.
2. Mengisi data pesanan. Pada halaman *checkout*, pelanggan mengisi data pesanan seperti nama, alamat email, dan nomor telepon, serta dapat memasukkan kode voucher apabila ada. Sebelum pesanan dikirim, pelanggan menyelesaikan verifikasi Cloudflare Turnstile yang berfungsi untuk membedakan permintaan manusia dari bot.
3. Membuat pesanan dan menuju pembayaran. Aplikasi menghitung ulang harga dan diskon di sisi server, menyimpan pesanan dengan status belum dibayar ke basis data RDS (alur 3 pada Gambar 3.3), kemudian membuat transaksi Snap pada Midtrans (alur 4) dan mengarahkan pelanggan ke halaman pembayaran Midtrans.
4. Melakukan pembayaran melalui Midtrans Sandbox. Pelanggan memilih metode pembayaran dan menyelesaikan pembayaran pada antarmuka Midtrans (alur 5). Dalam penelitian ini digunakan Midtrans Sandbox, sehingga tidak ada uang sungguhan yang berpindah.
5. Menerima pemberitahuan pembayaran. Setelah pembayaran berhasil, Midtrans mengirim pemberitahuan (*webhook*) ke server toko (alur 6). Aplikasi memverifikasi tanda tangan SHA-512 pada pemberitahuan tersebut dan mencocokkan nominalnya. Apabila sah, status pesanan diubah menjadi lunas dan stok produk dikurangi secara otomatis.
6. Menampilkan hasil dan mengirim produk. Pelanggan melihat halaman konfirmasi yang menyatakan pembayaran berhasil beserta data produk digital yang dibeli (alur 7). Pada saat yang bersamaan, aplikasi mengirim email berisi data produk tersebut ke alamat email pelanggan melalui SMTP (alur 8 dan 9), sehingga pelanggan juga menerima salinannya di email.

Alur pembelian normal ini diuji sebagai skenario normal (SN) pada Tabel 3.23. Seluruh tahapnya merupakan aktivitas pelanggan yang sah, sehingga tidak menghasilkan kejadian keamanan maupun blokir, baik ketika Wazuh aktif maupun nonaktif.

Ketiga sumber daya ditempatkan pada satu VPC agar komunikasi antarkomponen, yaitu dari aplikasi ke basis data dan dari agent ke manager, dapat berjalan melalui alamat privat tanpa melewati internet. Setiap server berada pada subnet yang berbeda, karena *default VPC* menyediakan satu subnet untuk setiap AZ dan AWS menempatkan instance pada AZ yang tersedia ketika tidak dipilih secara khusus. Perbedaan AZ ini tidak memengaruhi konektivitas, karena rute `local` pada tabel rute VPC menghubungkan seluruh subnet. Namun, konsekuensinya adalah lalu lintas antar-AZ dikenai biaya transfer data yang kecil serta latensi yang sedikit lebih tinggi dibandingkan lalu lintas dalam satu AZ. Selain itu, penempatan ini juga belum memberikan ketersediaan tinggi, karena setiap komponen tetap berjalan sebagai satu instance.

Ketiga subnet menggunakan satu *route table* utama yang berisi dua rute. Rute pertama, yaitu 172.31.0.0/16 dengan tujuan *local*, mengirim lalu lintas antaralamat di dalam VPC, seperti dari aplikasi ke basis data dan dari agent ke manager, secara langsung di dalam jaringan AWS. Rute kedua, yaitu 0.0.0.0/0 dengan tujuan *internet gateway*, mengirim lalu lintas lainnya ke internet, sehingga pelanggan dapat mengakses toko dan kedua EC2 dapat menghubungi Midtrans, Telegram, serta jaringan Tailscale. VPC ini tidak menggunakan *NAT gateway*, karena seluruh server yang perlu menghubungi internet sudah memiliki IP publik dan basis data tidak perlu memulai koneksi keluar.

Blok alamat 172.31.0.0/16 merupakan blok bawaan dari *default VPC* dan termasuk dalam rentang alamat privat 172.16.0.0/12 menurut RFC 1918, sehingga tidak bertabrakan dengan alamat internet. Ukuran /16 ini merupakan ukuran VPC terbesar yang diizinkan oleh AWS, yaitu sebesar 65.536 alamat. Blok tersebut kemudian dibagi menjadi tiga subnet /20 yang masing-masing berisi 4.096 alamat, yaitu 172.31.0.0/20 di ap-southeast-1c untuk EC2 aplikasi, 172.31.16.0/20 di ap-southeast-1b untuk EC2 Wazuh, dan 172.31.32.0/20 di ap-southeast-1a untuk RDS. Rentang ini juga tidak bertabrakan dengan alamat Tailscale (100.64.0.0/10) yang menghubungkan n8n di *homelab*. Karena subnet tidak dikenai biaya, jumlah subnet tidak memengaruhi biaya penelitian. Selain itu, RDS mewajibkan adanya *DB subnet group* yang mencakup paling sedikit dua *availability zone*, sehingga ketiga subnet dimasukkan ke dalam grup tersebut. Penempatan pada *availability zone* yang berbeda ini tidak dimaksudkan sebagai ketersediaan tinggi, karena setiap komponen hanya berjalan sebagai satu instance tanpa cadangan di zona lain.

Aturan Security Group yang digunakan ditunjukkan pada Tabel 3.12. Security Group pada penelitian ini dirancang dengan prinsip hak akses minimum, baik untuk lalu lintas masuk maupun keluar. Aturan keluar tidak dibiarkan terbuka ke semua tujuan, melainkan dibatasi hanya pada port yang benar-benar digunakan. Selain itu, aturan rds-sg dan wazuh-sg tidak menggunakan alamat IP, melainkan merujuk langsung ke app-sg. Dengan cara ini, hanya instance yang menggunakan app-sg yang dapat membuka koneksi PostgreSQL dan mengirim kejadian ke manager, walaupun alamat IP instance tersebut berubah.

Tabel 3.12. Aturan Security Group.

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

Wazuh Agent menggunakan dua port dengan fungsi yang berbeda. TCP 1515 digunakan saat agent mendaftar ke manager dan memperoleh kunci, sedangkan TCP 1514 digunakan untuk mengirim kejadian secara terus-menerus. Setelah agent terdaftar, komunikasi rutin hanya berlangsung melalui TCP 1514. Aturan port 1515 tetap dipertahankan agar agent dapat didaftarkan ulang tanpa perlu mengubah Security Group, misalnya setelah agent dipasang kembali atau kuncinya diganti. Risiko dari aturan ini tergolong kecil, karena port 1515 hanya menerima koneksi dari app-sg dan bukan dari internet.

*Default VPC* dipilih karena seluruh subnetnya sudah memiliki jalur ke *internet gateway*, sehingga EC2 aplikasi dapat langsung diakses oleh pelanggan tanpa konfigurasi jaringan tambahan. Konsekuensinya, subnet tempat RDS berada juga merupakan subnet publik. Meskipun demikian, basis data tetap tidak dapat dijangkau dari internet karena adanya dua lapis perlindungan. Pertama, RDS tidak memiliki IP publik (*Publicly accessible* = *No*). Kedua, rds-sg hanya menerima koneksi dari app-sg. Praktik terbaik dari AWS sebenarnya adalah menempatkan basis data pada subnet privat yang tidak memiliki rute ke internet [19]. Namun, pemisahan tersebut tidak diterapkan pada penelitian ini untuk menyederhanakan konfigurasi sekaligus menekan biaya, dan hal ini dibahas sebagai keterbatasan penelitian.

Pemilihan tipe instance dilakukan dengan mempertimbangkan biaya, karena penelitian ini berjalan dengan kredit AWS yang terbatas. EC2 aplikasi menggunakan t3.micro karena hanya menjalankan satu kontainer Next.js dan Nginx dengan beban transaksi sintetis. Sementara itu, EC2 Wazuh menggunakan tipe yang lebih besar, yaitu t3.medium, karena Wazuh Manager, Indexer, dan Dashboard berjalan pada satu mesin, dan proses pengindeksan alert membutuhkan memori yang besar. Untuk instalasi tiga komponen pada satu mesin dengan 1–25 agent, dokumentasi Wazuh merekomendasikan 4 vCPU dan 8 GiB RAM [29]. Adapun kebutuhan minimum untuk Wazuh Indexer sendiri adalah 2 *core* CPU dan 4 GB RAM [30]. Dengan demikian, kapasitas t3.medium (2 vCPU, 4 GiB RAM) memang memenuhi batas minimum Indexer tersebut, tetapi hanya setengah dari rekomendasi untuk instalasi satu mesin, karena memori yang sama juga digunakan oleh Wazuh Manager dan Dashboard. Kapasitas ini dinilai masih dapat diterima karena hanya satu agent yang dipantau dan alert hanya berasal dari pengujian terkendali, tetapi tetap dicatat sebagai keterbatasan penelitian. Kecukupan kedua server ini kemudian diperiksa melalui pengukuran CPU dan RAM pada Bab 4.

Kapasitas penyimpanan disesuaikan dengan isi dari setiap server. EC2 aplikasi menggunakan 20 GiB untuk sistem operasi, *image* kontainer aplikasi, dan file log, dengan ruang cadangan untuk pembaruan *image* saat *deploy*. Sementara itu, EC2 Wazuh menggunakan 50 GiB sesuai rekomendasi Wazuh untuk 1–25 agent dengan retensi alert selama 90 hari [29], karena indeks alert akan terus bertambah selama pengujian berlangsung.

Basis data menggunakan kelas db.t3.micro karena beban yang dilayani hanya berupa transaksi sintetis dari satu aplikasi. Kelas *burstable* ini mampu melayani lonjakan beban singkat dan termasuk kelas dengan biaya terendah. Versi PostgreSQL 16.9 dipilih karena merupakan versi yang tersedia di RDS saat basis data dibuat, masih berada dalam masa dukungan standar sehingga tidak memerlukan biaya *Extended Support*, serta didukung oleh Prisma. Penyimpanan sebesar 20 GiB dengan *autoscaling* sampai 30 GiB digunakan untuk mencegah basis data kehabisan ruang tanpa harus mengalokasikan kapasitas besar sejak awal. Penyimpanan basis data dienkripsi menggunakan AWS KMS, sedangkan volume EBS pada kedua EC2 belum dienkripsi. Selain itu, basis data dijalankan dalam mode Single-AZ untuk menekan biaya, sehingga tidak tersedia *failover* otomatis apabila AZ ap-southeast-1a mengalami gangguan.

Kedua EC2 menggunakan *image* resmi Ubuntu Server 24.04 LTS yang sama agar konfigurasi dan pembaruan keamanannya seragam. Akses administrator ke kedua EC2 menggunakan *key pair* yang berbeda untuk setiap server, bukan kata sandi, sehingga hanya pemilik kunci privat yang dapat masuk. Selain itu, kedua instance juga mewajibkan IMDSv2, yaitu versi layanan metadata EC2 yang memerlukan token sesi sehingga lebih sulit disalahgunakan melalui permintaan palsu dari aplikasi. Langkah pembuatan setiap sumber daya tidak diuraikan pada bab ini. Adapun nilai konfigurasi yang benar-benar digunakan, beserta tangkapan layarnya, disajikan pada Subbab 4.1, sedangkan langkah lengkapnya dimuat pada lampiran.

Komponen yang berada di luar AWS, yaitu n8n di *homelab*, dihubungkan dengan kedua EC2 melalui jaringan privat Tailscale. Setiap perangkat yang tergabung akan memperoleh alamat privat 100.x.x.x yang hanya dapat dijangkau oleh perangkat lain pada jaringan yang sama. Adapun perangkat yang dirancang untuk tergabung ditunjukkan pada Tabel 3.13.

Tabel 3.13. Rancangan perangkat pada jaringan Tailscale.

| Perangkat | Lokasi | Peran pada jaringan privat |
|---|---|---|
| EC2 aplikasi | AWS, saladinshop-subnet-1c | Menerima hasil tindakan dari n8n untuk ditampilkan di dasbor |
| EC2 Wazuh | AWS, saladinshop-subnet-1b | Mengirim alert ke n8n dan menerima panggilan Wazuh API pada TCP 55000 |
| Server n8n | *Homelab* | Menerima alert, mengirim notifikasi Telegram, dan memanggil Wazuh API |
| Laptop administrator | Jaringan administrator | Membuka Wazuh Dashboard dan mengelola kedua EC2 |

Dengan rancangan ini, port n8n dan Wazuh API tidak perlu dibuka ke internet. Selain itu, Wazuh Dashboard juga diakses melalui alamat Tailscale EC2 Wazuh, sehingga akses administrator tidak bergantung pada IP publik rumah yang dapat berubah sewaktu-waktu. Adapun aturan port 443 dari IP administrator pada wazuh-sg hanya berfungsi sebagai akses cadangan.

Setiap jalur yang membawa alert atau perintah keamanan dilindungi dengan kunci rahasia, sehingga pihak yang mengetahui alamat sebuah jalur sekalipun tetap tidak dapat mengirim alert palsu atau memerintahkan blokir. Adapun rancangan autentikasi pada setiap jalur ditunjukkan pada Tabel 3.14.

Tabel 3.14. Rancangan autentikasi antarkomponen.

| Jalur | Kunci di sisi pengirim | Cara pengiriman | Pencocokan di sisi penerima |
|---|---|---|---|
| Wazuh Manager → n8n workflow 1 | `<api_key>` pada blok `<integration>` | Header `X-Wazuh-Token` melalui HTTPS di jaringan Tailscale | Kredensial *Header Auth* "Wazuh Manager" pada node *Webhook* workflow 1 |
| Aplikasi → n8n workflow 2 | `N8N_IP_CONTROL_WEBHOOK_URL` dan `N8N_IP_CONTROL_WEBHOOK_TOKEN` pada `.env` aplikasi | Header `X-Admin-Control-Token` melalui HTTPS di jaringan Tailscale | Kredensial *Header Auth* pada node *Webhook* workflow 2 |
| n8n workflow 1 → aplikasi | Header pada node *Sync IP Response to Dashboard* | Header `X-Security-Automation-Token` melalui HTTPS | `SECURITY_AUTOMATION_TOKEN` pada `.env` aplikasi |
| n8n workflow 2 → Wazuh API | Kredensial *Basic Auth* akun API Wazuh | *Basic Auth* untuk memperoleh token sesi JWT, lalu header `Authorization: Bearer` | Wazuh API pada TCP 55000 |
| n8n → Telegram | Kredensial bot Telegram | Token bot pada permintaan ke Telegram Bot API melalui HTTPS | Telegram Bot API |
| Aplikasi → RDS | `DATABASE_URL` pada `.env` aplikasi | Koneksi PostgreSQL terenkripsi TLS (`sslmode=require`) | Akun basis data pada RDS dan aturan rds-sg |

Setiap jalur menggunakan kunci yang berbeda, sehingga bocornya satu kunci tidak akan membuka jalur yang lain. Token dibuat secara acak menggunakan `openssl rand -hex 32` dan hanya disimpan pada `.env` di server serta di penyimpanan kredensial n8n, bukan di repositori kode. Aplikasi juga menolak menggunakan konfigurasi workflow 2 apabila tokennya lebih pendek dari 32 karakter atau alamatnya bukan HTTPS, dan membandingkan `X-Security-Automation-Token` menggunakan perbandingan waktu konstan agar isi token tidak dapat ditebak dari selisih waktu respons.

#### b. Rancangan pencatatan

Pencatatan pada sistem ini dirancang agar setiap kejadian dapat ditelusuri mulai dari aplikasi sampai ke alert. Wazuh Agent pada EC2 aplikasi membaca sumber log yang ditunjukkan pada Tabel 3.15. Log milik aplikasi dan skrip respons ditulis dalam format JSON, karena Wazuh dapat langsung memecah setiap baris menjadi kolom menggunakan *decoder* bawaan, sehingga rule cukup memeriksa nilai kolom tanpa memerlukan *decoder* tambahan. Sementara itu, log Nginx menggunakan format bawaannya dan dibaca menggunakan *decoder* Nginx yang telah tersedia di Wazuh.

Tabel 3.15. Sumber log yang dibaca Wazuh Agent.

| File log | Penulis | Isi | Dipakai untuk |
|---|---|---|---|
| `security_events.log` | Aplikasi Next.js | Kejadian keamanan, misalnya pola SQL injection, login gagal berulang, dan akses pesanan milik akun lain | Rule skenario S01–S10 dan rule lintas skenario |
| `/var/log/nginx/access.log` dan `error.log` | Nginx | Setiap permintaan HTTP, termasuk permintaan yang ditolak dengan kode 403 karena IP terblokir | Bukti penegakan blokir dan pelacakan permintaan |
| `saladinshop-active-response.log` | Skrip `saladinshop-ip-control.py` | Hasil blokir dan buka blokir beserta statusnya | Rule 120000 untuk sinkronisasi dasbor |

Setiap baris pada `security_events.log` memuat kolom yang ditunjukkan pada Tabel 3.16. Kolom yang sama digunakan oleh seluruh jenis kejadian, sedangkan keterangan tambahan, misalnya jumlah akun berbeda pada *credential stuffing*, ditambahkan sesuai dengan jenis kejadiannya.

Tabel 3.16. Kolom log kejadian keamanan.

| Kolom | Isi | Kegunaan |
|---|---|---|
| `event_type` | Jenis kejadian, misalnya `sql_injection_attempt` | Kunci pencocokan rule Wazuh |
| Waktu | Waktu kejadian dalam UTC | Perhitungan MTTD dan urutan kejadian |
| IP sumber | Alamat IP pengirim permintaan | Sasaran blokir IP dan korelasi per IP |
| *Endpoint* dan kode status | Alamat yang diminta dan respons aplikasi | Bukti pencegahan, misalnya 400 atau 429 |
| `request_id` | Penanda unik setiap permintaan | Menghubungkan log, alert, pesan Telegram, dan `test_id` |
| `device_ref` | 12 karakter pertama *hash* SHA-256 cookie perangkat | Pembatasan perangkat tanpa mencatat isi cookie |

Nilai cookie, token, kata sandi, dan alamat email asli tidak ikut dicatat. Apabila sebuah akun perlu dirujuk, aplikasi hanya mencatat referensi akun yang sudah di-*hash*. Dengan cara ini, log tidak akan menjadi sumber kebocoran data baru apabila dibaca oleh pihak lain.

Selain membaca log, agent juga memantau integritas file penting melalui FIM. Adapun cakupan pemantauannya ditunjukkan pada Tabel 3.17.

Tabel 3.17. Cakupan FIM pada EC2 aplikasi.

| Lokasi | Alasan dipantau | Contoh penyalahgunaan |
|---|---|---|
| `/etc/nginx` | Konfigurasi Nginx langsung menentukan halaman yang diterima pengunjung setelah Nginx dimuat ulang | Mengganti halaman utama toko dengan halaman promosi judi online |
| `.env` aplikasi | Menyimpan kunci Midtrans dan kunci rahasia lain | Mengganti kunci Midtrans dengan kunci milik pelaku agar pembayaran pelanggan masuk ke akun pelaku |
| `docker-compose.aws.yml` dan `Dockerfile` | Menentukan isi kontainer aplikasi saat *deploy* | Menanam perubahan yang ikut ter-*build* pada *deploy* berikutnya |

Folder kode sumber (`src` dan `public`) sengaja tidak dipantau, karena isinya memang berubah pada setiap *deploy* yang sah, dan pemantauan folder tersebut sebelumnya justru menimbulkan alert palsu setiap kali administrator menjalankan `git pull` (Tabel 4.5 nomor 12). Selain itu, perubahan pada folder tersebut juga tidak langsung mengubah situs, karena aplikasi berjalan dari *image* kontainer yang harus di-*build* ulang terlebih dahulu. FIM dijalankan dalam mode *whodata*, sehingga setiap alert memuat pengguna yang login, pengguna efektif setelah `sudo`, serta nama proses yang mengubah file. Pencatatan isi perubahan (`report_changes`) diaktifkan pada konfigurasi Nginx agar administrator dapat melihat baris yang disisipkan, tetapi tidak diaktifkan pada `.env` agar kunci rahasia tidak ikut tersalin ke dalam alert. Setiap pengelola menggunakan akun Linux dan kunci SSH masing-masing, sehingga akun yang dipakai penyerang dapat dibedakan dari akun administrator. Rule FIM hanya terpicu untuk path yang tercantum pada Tabel 3.17, sehingga perubahan pada folder sistem seperti `/etc/apt` saat pembaruan paket tidak ikut mengirim notifikasi. Adapun file daftar blokir `/etc/nginx/conf.d/90-saladinshop-blocklist.conf` dikecualikan dari rule tersebut, karena file ini diubah oleh Active Response setiap kali sebuah IP diblokir atau dibuka blokirnya.

#### c. Rancangan aturan deteksi dan respons

Setiap jenis kejadian yang dicatat oleh aplikasi dipetakan ke sebuah rule Wazuh. Rule tunggal terpicu oleh satu kejadian, sedangkan rule korelasi terpicu oleh kejadian berulang dari IP yang sama dalam satu jendela waktu tertentu. Rancangan rule beserta parameternya ditunjukkan pada Tabel 3.18. Nomor rule dan parameter tersebut dicocokkan kembali dengan konfigurasi aktif pada hari pengujian.

Tabel 3.18. Rancangan rule Wazuh.

| Skenario | Kejadian aplikasi | Rule dan parameter | Tindakan |
|---|---|---|---|
| S01 | `sql_injection_attempt` | 110100 tunggal (level 12) | Blokir otomatis; Telegram |
| S02 | Perubahan file penting yang dipantau FIM (mode *whodata*) | 110200 file diubah, 110201 file ditambah, dan 110202 file dihapus (level 12), hanya untuk path pada Tabel 3.17; alert memuat pengguna dan proses | Telegram, tanpa blokir; pemulihan dan pencabutan akses oleh administrator |
| S03 | `user_login_failed`, `admin_login_failed`, `user_login_bot_attempt`, `admin_login_bot_attempt` | Pengaman pendukung melalui browser yang tidak diuji sebagai varian: 110300 tunggal (level 5) dan 110301 korelasi, 5 kegagalan pada akun yang sama dalam 900 detik (level 8); admin 110302 tunggal (level 6) dan 110303 korelasi, 5 kegagalan dari IP yang sama dalam 900 detik (level 8). Melalui skrip: 110304 dan 110305, login tanpa token Turnstile yang sah (level 6 dan 7), serta 110306 korelasi, 3 kejadian dari IP yang sama ke akun pelanggan yang sama dalam 300 detik (level 12), dan 110307 korelasi, 3 kejadian login admin dari IP yang sama dalam 300 detik (level 13) | 110301 dan 110303: login dikunci 15 menit, dicatat ke dasbor tanpa Telegram. 110306 dan 110307: blokir otomatis; Telegram |
| S04 | `credential_stuffing_attempt`, `account_takeover_attempt`, `user_login_bot_attempt` | Pengaman pendukung melalui browser yang tidak diuji sebagai varian: 110400 kegagalan pada lima akun berbeda dari satu IP dalam 15 menit (level 8); 110401 satu akun dicoba dari lima IP berbeda (level 8); 110402 korelasi, 3 login tanpa token Turnstile dari IP yang sama ke akun yang berbeda dalam 300 detik (level 12) | 110400 dan 110401: login dikunci 15 menit, dicatat ke dasbor tanpa Telegram. 110402: blokir otomatis; Telegram |
| S05 | `unauthorized_object_access_attempt` | 110500 tunggal (level 8); 110501 korelasi, 3 kejadian dalam 300 detik (level 12) | Blokir otomatis dan Telegram oleh 110501 |
| S06 | `checkout_abuse`, `bot_order_attempt` | 110600 dan 110602 tunggal (level 6); 110601 korelasi 3 dalam 600 detik (level 10); 110603 korelasi 3 dalam 300 detik (level 10) | Blokir otomatis dan Telegram oleh 110603; 110600–110602 dicatat |
| S07 | `voucher_abuse_attempt`, `checkout_tampering_attempt` | 110700 voucher ditolak (level 5); 110701 pemakaian ulang (level 8); 110702 manipulasi harga (level 10) | 110700 dan 110701 dicatat tanpa Telegram; blokir otomatis dan Telegram oleh 110702 |
| S08 | `xss_attempt` | 110800 (level 10) | Blokir otomatis; Telegram |
| S09 | `invalid_payment_callback` | 110900 tanda tangan salah (level 12); 110901 nominal tidak cocok (level 13, pengaman pendukung yang tidak diuji sebagai varian) | Blokir otomatis dan Telegram; IP notifikasi Midtrans dikecualikan |
| S10 | `user_password_reset_abuse` | 111000 reset ditolak (level 5); 111001 banjir permintaan (level 8); 111002 token reset tidak dikenal (level 8); 111003 korelasi 3 token palsu dari IP yang sama dalam 900 detik (level 12) | Blokir otomatis dan Telegram oleh 111003, disertai pembatasan perangkat 30 menit oleh aplikasi; lainnya dicatat |
| Lintas skenario | Pembatasan perangkat dan akun | 111100 dan 111101 (level 10); 111103 (level 8); 111102 perangkat terblokir kembali dari IP baru (level 12) | Blokir otomatis dan Telegram oleh 111102; 111100, 111101, dan 111103 dicatat |
| — | Hasil tindakan agent | 120000 (level 12) | Sinkronisasi ke dasbor |

Tindakan yang dijalankan setelah sebuah rule terpicu diatur pada konfigurasi Wazuh Manager, dengan parameter yang ditunjukkan pada Tabel 3.19.

Tabel 3.19. Parameter respons pada Wazuh Manager.

| Blok konfigurasi | Parameter | Nilai | Arti |
|---|---|---|---|
| `<command>` | `name` dan `executable` | saladinshop-ip-control, `saladinshop-ip-control.py` | Skrip blokir yang dijalankan agent |
| `<command>` | `timeout_allowed` | yes | Skrip dapat dipanggil ulang untuk membuka blokir |
| `<active-response>` | `location` | local | Skrip dijalankan oleh agent yang mengirim kejadian, yaitu agent EC2 aplikasi |
| `<active-response>` | `rules_id` | 110100, 110306, 110307, 110402, 110501, 110603, 110702, 110800, 110900, 110901, 111003, 111102 | Rule yang memicu blokir otomatis (tingkat "blokir" pada Tabel 3.7) |
| `<active-response>` | `timeout` | 1800 | Blokir dibuka otomatis setelah 30 menit |
| `<integration>` | `name` | custom-n8n | Skrip integrasi yang mengirim alert ke n8n |
| `<integration>` | `hook_url` | Alamat *webhook* wazuh-alert pada n8n melalui nama host Tailscale | Tujuan pengiriman alert (disamarkan pada naskah) |
| `<integration>` | `api_key` | Token rahasia | Dikirim pada header `X-Wazuh-Token` dan dicocokkan *Header Auth* n8n |
| `<integration>` | `alert_format` | json | Alert dikirim utuh dalam format JSON |
| `<integration>` | `timeout`, `retries` | 10 detik, 3 kali | Pengiriman dicoba ulang apabila n8n tidak menjawab |
| `<integration>` | `rule_id` | Rule yang memicu blokir, rule S02, rule pembatasan login 110301, 110303, 110400, dan 110401, serta 120000 | Rule yang diteruskan ke n8n; 120000 diteruskan ke dasbor sebagai hasil tindakan, rule dengan level di bawah 10 hanya dicatat ke dasbor, dan sisanya dikirim ke Telegram lalu dicatat |

Rule yang dapat dipicu oleh pelanggan biasa, yaitu 110600–110602, 110700, 110701, rule S10 111000–111002, rule tunggal 110300, 110302, 110304, 110305, dan 110500, serta rule pembatasan perangkat dan akun 111100, 111101, dan 111103, sengaja tidak dimasukkan ke dalam `<integration>` maupun `<active-response>`. Meskipun demikian, rule tersebut tetap tercatat dan dapat dilihat pada Wazuh Dashboard. Adapun rule pembatasan login 110301, 110303, 110400, dan 110401 dimasukkan ke `<integration>` dengan level 8, sehingga n8n hanya mencatatnya ke dasbor tanpa Telegram, tetapi tidak dimasukkan ke `<active-response>`. Rule S02 juga tidak dimasukkan ke `<active-response>`, karena pelakunya berada di dalam server. Sebaliknya, rule 110306, 110307, 110603, 110702, 110900, 110901, dan 111003 justru dimasukkan, karena kejadiannya hanya muncul apabila pengirim sengaja membuat permintaan menggunakan alat peretasan. Hal ini disebabkan browser yang sah selalu membawa token Turnstile pada login dan *checkout*, tampilan toko tidak pernah mengirim kolom harga atau diskon, pemberitahuan pembayaran hanya dikirim oleh Midtrans, dan tautan reset yang sah selalu berisi token yang diterbitkan oleh server.

Adapun alur lengkap sejak serangan dikirim sampai blokir berakhir ditunjukkan pada Tabel 3.20. Alur ini berlaku untuk seluruh rule yang tercantum pada `<rules_id>`.

Tabel 3.20. Alur respons otomatis.

| No | Tahap | Komponen | Keterangan |
|---|---|---|---|
| 1 | Serangan diterima | Nginx, aplikasi Next.js | Permintaan diteruskan Nginx ke aplikasi. Aplikasi menolaknya (400, 403, 404, atau 429) dan, untuk S01, S05, dan S08, membatasi perangkat atau akun pelaku |
| 2 | Kejadian dicatat | Aplikasi | Satu baris JSON ditulis ke `security_events.log` dengan kolom pada Tabel 3.16 |
| 3 | Log dikirim | Wazuh Agent | Agent membaca baris baru dan mengirimkannya ke manager melalui TCP 1514 |
| 4 | Rule dicocokkan | Wazuh Manager | Kejadian dicocokkan dengan rule pada Tabel 3.18. Rule korelasi menunggu sampai ambang jumlah kejadian dalam jendela waktunya terpenuhi |
| 5 | Perintah blokir | Wazuh Manager | Apabila nomor rule tercantum pada `<rules_id>`, manager memerintahkan agent menjalankan `saladinshop-ip-control.py` dengan aksi tambah dan IP penyerang |
| 6 | IP diperiksa | Skrip pada EC2 aplikasi | Skrip menolak memblokir IP privat, jaringan yang dilindungi, dan IP pada daftar pengecualian `/etc/nginx/saladinshop-allowlist.txt`, yang berisi antara lain IP notifikasi Midtrans dan IP publik EC2 aplikasi |
| 7 | Blokir ditegakkan | Skrip, Nginx | Skrip menulis `deny IP;` ke `/etc/nginx/conf.d/90-saladinshop-blocklist.conf`, menguji konfigurasi dengan `nginx -t`, memuat ulang Nginx, lalu mencatat hasilnya ke `saladinshop-active-response.log` |
| 8 | Penyerang ditolak | Nginx | Permintaan berikutnya dari IP tersebut dijawab 403 sebelum mencapai aplikasi |
| 9 | Administrator diberi tahu | Integrator Wazuh, n8n, Telegram | Apabila nomor rule tercantum pada `<rule_id>` integrasi, alert dikirim ke workflow 1 dan diteruskan ke Telegram |
| 10 | Dasbor diperbarui | Agent, Wazuh Manager, n8n | Baris hasil tindakan memicu rule 120000, lalu workflow 1 mengirimnya ke halaman IP Response |
| 11 | Blokir berakhir | Wazuh Manager, skrip, Nginx | Setelah 1800 detik, manager memanggil skrip dengan aksi hapus. Baris `deny` dihapus, Nginx dimuat ulang, dan status *unblocked* kembali ke dasbor melalui rule 120000 |

Daftar pengecualian dan konfigurasi Nginx berada di dalam `/etc/nginx` yang dipantau oleh FIM (Tabel 3.17). Dengan demikian, perubahan pada daftar pengecualian, misalnya penyerang dengan akses server yang menambahkan IP miliknya sendiri agar tidak pernah diblokir, akan ikut terdeteksi sebagai S02. Hanya berkas daftar blokir yang dikecualikan dari rule FIM, karena berkas tersebut memang ditulis oleh skrip setiap kali sebuah IP diblokir.

#### d. Rancangan alur kerja n8n

Alur kerja pertama ditunjukkan pada Gambar 3.4. Alur kerja ini bertugas menerima alert dari Wazuh dan memilih tujuan berdasarkan nomor rule.

![Alur notifikasi dan sinkronisasi](workflow-1-alert-dan-hasil.png)

Gambar 3.4. Alur kerja penerima alert dan hasil tindakan.

Node *Webhook* menerima alert dan memeriksa token pengirim. Selanjutnya, node *Edit Fields* merapikan kolom yang dibutuhkan, dan node *Switch* memilih cabang berdasarkan nomor rule serta level alert. Untuk rule 120000, cabang *Sync IP Response to Dashboard* mengirim hasil tindakan agent ke API aplikasi, sehingga dasbor dapat membedakan perintah yang masih menunggu dari blokir yang sudah berlaku. Untuk alert dengan level di bawah 10, yaitu pembatasan login S03 dan S04, cabang *Record Alert (tanpa Telegram)* hanya mencatat alert ke aplikasi. Adapun untuk alert lainnya, cabang *Send to Telegram* mengirim pesan kepada administrator, lalu node *Record Alert to Dashboard* mencatat alert tersebut ke aplikasi beserta waktu alert dan status pengirimannya ke Telegram. Catatan alert dari kedua cabang inilah yang kemudian dipakai oleh laporan efektivitas.

Alur kerja kedua ditunjukkan pada Gambar 3.5. Alur kerja ini bertugas menjalankan perintah blokir dan buka blokir yang diminta oleh administrator dari dasbor.

![Alur pengendalian IP manual](workflow-2-kontrol-manual.png)

Gambar 3.5. Alur kerja pengendalian IP manual.

Mula-mula, aplikasi memeriksa sesi administrator, lalu mengirim permintaan ke *webhook* n8n. Selanjutnya, n8n meminta token sesi dari Wazuh API, kemudian mengirim perintah Active Response ke agent tujuan. Agent menjalankan skrip blokir, dan hasilnya kembali ke dasbor melalui cabang rule 120000 pada alur kerja pertama.

#### e. Rancangan antarmuka administrator

Dasbor administrator memiliki empat halaman utama untuk pemantauan dan respons, yang rancangannya ditunjukkan pada Gambar 3.6 sampai Gambar 3.9. Selain itu, terdapat pula dua halaman pendukung, yaitu Audit Logs yang mencatat setiap tindakan administrator beserta waktu dan alamat IP-nya, serta Keamanan Akun untuk mengganti kata sandi administrator. Kedua halaman pendukung tersebut tidak digambarkan karena hanya berisi satu tabel dan satu formulir. Adapun halaman pengelolaan produk, pesanan, dan pembayaran merupakan fitur toko sehingga berada di luar lingkup rancangan keamanan.

Halaman Security Events menampilkan kejadian keamanan dari aplikasi beserta nomor rule Wazuh yang dipetakan, sehingga administrator dapat mencocokkan kejadian dengan alert tanpa perlu membuka Wazuh Dashboard. Kejadian tersebut dapat dicari berdasarkan IP, *endpoint*, atau *payload*, serta disaring menurut tingkat keparahannya. Rancangan halaman ini ditunjukkan pada Gambar 3.6.

![Wireframe Security Events](wireframe-security-events.png)

Gambar 3.6. Rancangan antarmuka Security Events.

Halaman IP Response menampilkan daftar IP yang sedang diblokir beserta mode, masa berlaku, dan sumber tindakannya, formulir untuk blokir manual, serta riwayat tindakan. Rancangan halaman ini ditunjukkan pada Gambar 3.7.

![Wireframe IP Response](wireframe-ip-response.png)

Gambar 3.7. Rancangan antarmuka IP Response.

Halaman Device & Akun Ban menampilkan perangkat dan akun yang sedang dibatasi, pemicu pembatasan, IP awal, IP terakhir yang ditolak, dan sisa waktunya, beserta tombol untuk membuka pembatasan dan riwayatnya. Kolom IP terakhir yang ditolak akan memberi tanda apabila perangkat kembali dari IP yang berbeda, yang menunjukkan adanya kemungkinan pemakaian VPN. Rancangan halaman ini ditunjukkan pada Gambar 3.8.

![Wireframe Device & Akun Ban](wireframe-device-ban.png)

Gambar 3.8. Rancangan antarmuka Device & Akun Ban.

Adapun rancangan halaman Laporan Efektivitas ditunjukkan pada Gambar 3.9.

![Wireframe laporan efektivitas](wireframe-laporan-efektivitas.png)

Gambar 3.9. Rancangan antarmuka laporan efektivitas.

Pada halaman laporan efektivitas, administrator mencatat setiap percobaan dengan memilih skenario (S01 sampai S10 atau SN) dan IP penguji, lalu menekan tombol *Mulai* sebelum percobaan dijalankan. Percobaan serangan akan ditutup secara otomatis ketika alert sasaran tercatat, sedangkan skenario normal dan serangan yang tidak terdeteksi ditutup menggunakan tombol *Selesai*. Sistem kemudian mencocokkan alert Wazuh, hasil pengiriman Telegram, dan riwayat blokir di antara kedua waktu tersebut, lalu menghitung metrik pada Tabel 3.26 secara otomatis. Halaman ini memuat kartu ringkasan metrik, rekap per skenario, serta riwayat percobaan beserta klasifikasinya. Setiap persentase ditampilkan bersama pembilang dan penyebutnya agar dapat dihitung ulang, dan data percobaan dapat diekspor ke format CSV.

#### f. Pemetaan lapisan OSI utama

Pemetaan OSI pada penelitian ini hanya mencakup lapisan utama, yaitu lapisan tempat serangan terjadi dan lapisan tempat respons diterapkan. Seluruh serangan menyasar lapisan 7 (aplikasi), karena serangan dikirim sebagai isi permintaan HTTP, seperti kata kunci pencarian, form login, data *checkout*, kode pesanan, atau token reset, dan isi tersebut baru dapat dinilai setelah sampai di aplikasi. Sementara itu, respons blokir bekerja pada lapisan 3 (jaringan), karena yang ditahan adalah alamat IP sumber. Penolakan memang dilakukan oleh Nginx sebelum isi permintaan diproses oleh aplikasi, tetapi dasar keputusannya tetaplah alamat IP. Adapun lapisan 4 sampai 6 hanya berperan sebagai pendukung, seperti port pada *Security Group*, TLS, dan cookie sesi, sedangkan lapisan 1 dan 2 dikelola oleh AWS, sehingga keduanya tidak dipetakan per skenario. Rincian lapisan utama setiap skenario ditunjukkan pada Tabel 3.21.

Tabel 3.21. Lapisan OSI utama pada setiap skenario.

| Skenario | Lapisan utama | Alasan | Parameter utama |
|---|---|---|---|
| S01 SQL injection | 7 dan 3 | Perintah SQL diselipkan pada kata kunci pencarian sehingga serangan berada di isi permintaan; setelah terdeteksi, IP penyerang diblokir | URL di-*decode* sampai tiga putaran, pola SQL ditolak 400; rule 110100 level 12; blokir 1800 detik |
| S02 *Web defacement* | 7 | Yang diubah adalah file aplikasi web, yaitu konfigurasi Nginx dan `.env`; perubahan dilakukan melalui SSH sehingga tidak ada IP yang diblokir | FIM *whodata* pada `/etc/nginx`, `.env`, file *compose*, dan Dockerfile; rule 110200–110202 level 12 |
| S03 *Brute force* | 7 dan 3 | Tebakan kata sandi dikirim ke form login dengan skrip; benar-tidaknya kata sandi dan ada-tidaknya token Turnstile hanya dapat diperiksa aplikasi, sedangkan sumbernya diblokir berdasarkan IP | 3 login tanpa token ke akun yang sama dalam 300 detik, rule 110306/110307 level 12/13, blokir 1800 detik |
| S04 *Credential stuffing* | 7 dan 3 | Daftar kredensial dicoba pada banyak akun melalui form login dengan skrip; perbedaan akun per IP hanya terlihat di aplikasi, sedangkan sumbernya diblokir berdasarkan IP | 3 login tanpa token ke akun yang berbeda dalam 300 detik, rule 110402 level 12, blokir 1800 detik |
| S05 BOLA | 7 dan 3 | Penyerang mengganti kode pesanan pada URL; kepemilikan pesanan hanya dapat diperiksa aplikasi; percobaan berulang diblokir | Pesanan milik akun lain dijawab 404; rule 110501 level 12 setelah 3 kejadian dalam 300 detik; blokir 1800 detik |
| S06 *Checkout abuse* | 7 dan 3 | Pembeda bot dan pembeli adalah token Turnstile pada isi permintaan; pola berulang dari satu IP diblokir | Rule 110603 level 10 setelah 3 *checkout* tanpa token dalam 300 detik; maksimal 3 pesanan belum dibayar per akun dan 5 per IP; blokir 1800 detik |
| S07 *Voucher abuse* | 7 dan 3 | Kolom diskon atau harga ditambahkan pada isi permintaan; tampilan toko tidak pernah mengirim kolom tersebut sehingga permintaan itu disengaja | Harga dihitung ulang di server; rule 110702 level 10; blokir 1800 detik; pembatasan perangkat dan akun 30 menit |
| S08 XSS | 7 dan 3 | Kode skrip diselipkan pada kolom pencarian agar dijalankan di browser pengunjung; setelah terdeteksi, IP diblokir | URL di-*decode* sampai tiga putaran, pola skrip ditolak 400; rule 110800 level 10; blokir 1800 detik |
| S09 Manipulasi *webhook* | 7 dan 3 | Tanda tangan pemberitahuan pembayaran hanya dapat dicocokkan aplikasi dengan *server key*; pelanggan tidak pernah mengirim *webhook* | Tanda tangan SHA-512 salah ditolak 403 (110900, level 12); blokir 1800 detik; IP Midtrans dikecualikan |
| S10 *Reset password abuse* | 7 dan 3 | Token palsu dimasukkan pada tautan reset; token hanya dapat dicocokkan aplikasi dengan token yang pernah diterbitkan | Token 256 bit, berlaku 1 jam, sekali pakai; rule 111003 level 12 setelah 3 token palsu dalam 900 detik; blokir 1800 detik; perangkat penebak dibatasi 30 menit |

Parameter pada Tabel 3.21 dibaca sebagai berikut. *Level* adalah tingkat bahaya rule Wazuh dengan skala 0–15; alert yang diteruskan ke n8n akan dikirim ke Telegram apabila levelnya 10 ke atas, sedangkan yang berada di bawah 10 hanya dicatat. Pasangan *frequency* dan *timeframe* berarti sebuah rule baru akan aktif apabila kejadian yang sama terulang sejumlah tertentu dalam rentang detik tertentu dari IP yang sama, misalnya 3 kejadian dalam 300 detik. Nilai 1800 detik merupakan lama blokir IP oleh *Active Response*, yaitu 30 menit, sedangkan 900 detik merupakan jendela penghitungan selama 15 menit. Adapun *decode* sampai tiga putaran dilakukan agar pola serangan yang disamarkan dengan pengodean URL, misalnya `%27` untuk tanda kutip, tetap dapat dikenali.

### 3.2.5 Implementasi Metode dan Rancangan Pengujian

#### a. Urutan implementasi

Implementasi dilakukan dengan urutan sebagai berikut: (1) menyiapkan EC2 aplikasi, RDS, Nginx, dan aplikasi dalam kontainer Docker; (2) menambahkan pencatatan kejadian keamanan berformat JSON pada aplikasi; (3) memasang Wazuh Manager pada EC2 terpisah dan mendaftarkan agent; (4) memasang rule dan Active Response; (5) memasang n8n di *homelab* dan menghubungkannya melalui Tailscale; (6) membangun alur notifikasi dan sinkronisasi; serta (7) membangun halaman dasbor administrator. Setelah seluruh komponen terpasang, dilakukan pemeriksaan kesiapan, yaitu memastikan satu kejadian dapat ditelusuri sampai alert, satu blokir dapat dikonfirmasi, dan akses dapat pulih setelah blokir berakhir.

#### b. Skenario pengujian

Sepuluh skenario pengujian beserta pencegahan, deteksi, dan respons yang diharapkan dirinci pada Tabel 3.22.

Tabel 3.22. Skenario pengujian.

| Skenario | Cara uji | Pencegahan | Deteksi dan respons |
|---|---|---|---|
| S01 SQL injection | Pola SQL pada kolom pencarian produk | Deteksi pola setelah URL di-*decode*, lalu ditolak 400; *query* terparameter melalui Prisma | Rule 110100; blokir IP 30 menit oleh Nginx dan perangkat 30 menit oleh *middleware* |
| S02 *Web defacement* | Penyerang yang telah memperoleh akses server (V1) mengubah konfigurasi Nginx sehingga halaman utama menampilkan promosi judi online; (V2) mengganti kunci Midtrans pada `.env` dengan kunci milik pelaku | Akun Linux dan kunci SSH terpisah untuk setiap pengelola; izin file `.env` terbatas | FIM 110200 dengan *whodata*; Telegram memuat file yang berubah; pemulihan file dan pencabutan akses akun yang dipakai oleh administrator; tanpa blokir IP |
| S03 *Brute force* | Tebakan kata sandi dari file kamus dicoba pada satu akun dengan skrip dari terminal Kali Linux | Turnstile; Nginx 5 permintaan per menit; login dikunci 15 menit setelah lima kegagalan | Rule 110306 (pelanggan) atau 110307 (admin), blokir IP 30 menit dan Telegram |
| S04 *Credential stuffing* | Daftar pasangan email dan kata sandi dicoba pada banyak akun dengan skrip dari terminal Kali Linux | Turnstile; login dari IP yang mencoba banyak akun dikunci 15 menit | Rule 110402, blokir IP 30 menit dan Telegram |
| S05 BOLA | Akun B membuka detail pesanan milik akun A dengan memakai kode pesanan akun A | Setiap *query* pesanan mensyaratkan pemilik sama dengan akun yang login; akun lain menerima 404 | Rule 110500 dan 110501; blokir IP 30 menit; perangkat dan akun dibatasi setelah 3 kejadian dalam 10 menit |
| S06 *Checkout abuse* (pesanan oleh bot) | Skrip mengirim permintaan *checkout* berulang tanpa token Turnstile yang sah | Turnstile wajib pada *checkout*; maksimal 3 pesanan belum dibayar per akun dan 5 per IP; pembatas laju Nginx | Rule 110602 setiap kejadian; 110603 setelah 3 kejadian dalam 5 menit; blokir IP 30 menit dan Telegram |
| S07 *Voucher abuse* (manipulasi diskon) | Menambahkan kolom diskon atau total harga pada permintaan *checkout*, misalnya diskon 100% | Diskon dihitung ulang di server; permintaan yang membawa kolom harga ditolak | Rule 110702; blokir IP 30 menit dan Telegram; perangkat dan akun pelaku dibatasi |
| S08 XSS | Penanda skrip tidak berbahaya pada kolom pencarian | Deteksi pola setelah URL di-*decode*; *output encoding* React | Rule 110800; blokir IP dan perangkat 30 menit |
| S09 Manipulasi *webhook* | Pemberitahuan pembayaran palsu dengan tanda tangan salah, karena penyerang tidak mengetahui *server key* | Verifikasi tanda tangan SHA-512; pencocokan nominal sebagai pengaman tambahan | Rule 110900; ditolak 403; blokir IP 30 menit dan Telegram; IP Midtrans dikecualikan |
| S10 *Reset password abuse* | Membuka tautan reset dengan token palsu tiga kali dalam 15 menit untuk mengambil alih akun | Token acak 256 bit yang disimpan dalam bentuk *hash*, berlaku 1 jam, sekali pakai, dan mencabut semua sesi setelah dipakai; tautan dibuat dari alamat aplikasi, bukan dari header permintaan; Turnstile; pembatas laju; pesan lupa kata sandi yang sama untuk semua email | Rule 111002 setiap token palsu; 111003 setelah 3 token palsu; blokir IP 30 menit dan Telegram; perangkat penebak dibatasi 30 menit |

Skenario S02 tetap mempertahankan *web defacement* sesuai dengan proposal. Karena perubahan file di server hanya dapat dilakukan oleh pihak yang memiliki akses tulis ke server, penyerang dianggap telah memperoleh akses tersebut (Subbab 3.1). Pada skenario ini dipilih dua varian karena dampaknya dinilai paling merugikan bagi toko daring. Varian pertama merusak reputasi toko dengan menampilkan promosi judi online kepada seluruh pengunjung. Sementara itu, varian kedua mengalihkan pembayaran pelanggan ke akun Midtrans milik pelaku tanpa mengubah tampilan toko, sehingga lebih sulit disadari. Halaman judi online yang digunakan pada pengujian merupakan halaman tiruan tanpa tautan ke situs judi sungguhan, dan kunci Midtrans pelaku merupakan nilai uji atau akun Sandbox kedua. Selain itu, *deploy* sah melalui `git pull` tidak boleh memicu notifikasi.

Selain sepuluh skenario serangan, pengujian juga mencakup satu skenario normal (SN), yaitu pelanggan sah yang membeli produk dari awal hingga akhir. Skenario ini menggantikan kontrol normal per skenario, sehingga aktivitas normal tidak lagi diuji terpisah untuk setiap serangan, melainkan diwakili oleh satu alur belanja yang lengkap. Melalui SN dapat dipastikan bahwa sistem tidak mengganggu aktivitas yang sah dan tidak menerbitkan alert palsu (*false positive*).

Skenario SN mengikuti alur pembelian normal pada Gambar 3.3. Pada skenario ini, pelanggan tidak perlu login terlebih dahulu, karena *checkout* dapat dilakukan langsung dari halaman produk. Adapun tahapan beserta hasil yang diharapkan dirinci pada Tabel 3.23.

Tabel 3.23. Skenario normal (SN) pembelian produk oleh pelanggan.

| Tahap | Tindakan pelanggan | Hasil yang diharapkan |
|---|---|---|
| 1. Memilih produk | Membuka beranda dan katalog, mencari produk dengan kata kunci biasa, lalu membuka halaman produk | Halaman tampil (200); tidak ada kejadian keamanan |
| 2. Mengisi data *checkout* | Menekan tombol beli, mengisi nama, email, dan nomor telepon, lalu menyelesaikan Turnstile | Data dan token Turnstile diterima tanpa pesan galat |
| 3. Membuat pesanan | Mengirim pesanan | Harga dihitung ulang di server; pesanan tersimpan dengan status belum dibayar; pelanggan diarahkan ke halaman Snap Midtrans |
| 4. Membayar | Memilih metode pembayaran dan menyelesaikannya di Midtrans Sandbox | Status transaksi menjadi *settlement* |
| 5. Pemberitahuan pembayaran | Midtrans mengirim *webhook* ke toko secara otomatis | Tanda tangan sah dan berasal dari IP Midtrans; pesanan menjadi lunas dan stok berkurang; rule 110900 tidak terbit |
| 6. Melihat hasil | Kembali ke toko setelah pembayaran selesai | Halaman menampilkan pembayaran berhasil beserta data produk yang dibeli |
| 7. Menerima email | Membuka kotak masuk email yang diisi pada tahap 2 | Email dari toko yang berisi data produk diterima |

Skenario SN dinyatakan berhasil apabila ketujuh tahap selesai tanpa menerbitkan alert, tanpa blokir IP, dan tanpa pembatasan perangkat maupun akun. Setiap ulangan SN dihitung sebagai aktivitas normal, sehingga menjadi dasar perhitungan *false positive rate*.

Skenario serangan S01 sampai S10 dijalankan pada dua kondisi, yaitu kondisi Wazuh aktif dan kondisi Wazuh nonaktif. Adapun SN hanya dijalankan pada kondisi aktif, karena SN memang tidak memicu alert, blokir, maupun notifikasi, sehingga mematikan Wazuh tidak mengubah apa pun bagi pelanggan, dan SN hanya diperlukan untuk menghitung *false positive rate* pada kondisi aktif. Kondisi aktif merupakan kondisi utama yang menjadi dasar perhitungan metrik, sedangkan kondisi nonaktif digunakan untuk melihat apa yang dialami penyerang dan apa yang terjadi pada tampilan web ketika Wazuh dimatikan. Pada kedua kondisi, pencegahan pada aplikasi tetap menyala, sehingga yang dibandingkan hanya peran Wazuh, yaitu deteksi, blokir otomatis, notifikasi, dan jejak audit. Pembandingan ini sekaligus menguji pemisahan fungsi *Protect* dan fungsi *Detect* serta *Respond* pada NIST CSF 2.0 (Subbab 2.1.1), yaitu apakah pencegahan pada aplikasi tetap berjalan tanpa Wazuh dan apa saja yang hilang ketika Wazuh tidak ada. Rincian kedua kondisi tersebut ditunjukkan pada Tabel 3.24.

Tabel 3.24. Kondisi pengujian.

| Komponen | Wazuh aktif | Wazuh nonaktif |
|---|---|---|
| Keadaan layanan | `wazuh-agent` pada EC2 aplikasi dan `wazuh-manager` pada EC2 Wazuh berjalan | Kedua layanan dihentikan, sedangkan aplikasi, Nginx, dan n8n tetap berjalan |
| Skenario yang dijalankan | S01 sampai S10 dan SN | S01 sampai S10 |
| Jumlah ulangan | Sepuluh kali untuk setiap skenario | Satu kali untuk setiap skenario |
| Hasil yang diharapkan | Serangan ditolak aplikasi, terdeteksi, dan diberitahukan, lalu IP penyerang diblokir sehingga situs menjawab 403; SN berhasil tanpa alert | Serangan tetap ditolak aplikasi dan pembatasan perangkat atau akun oleh aplikasi tetap berlaku, tetapi IP penyerang tidak diblokir sehingga situs tetap terbuka dari browser lain, serta tidak ada alert maupun notifikasi; halaman yang diubah pada S02 tetap tampil tanpa diketahui |
| Pencatatan | Dicatat pada Laporan Efektivitas dan dihitung pada metrik (Subbab 3.2.6) | Diamati langsung dari sisi penyerang dan tampilan web, didokumentasikan dengan tangkapan layar, tidak dicatat pada Laporan Efektivitas |

Hasil pada kondisi aktif disajikan pada Subbab 4.6.1 sampai Subbab 4.6.11, hasil pada kondisi nonaktif disajikan pada Subbab 4.6.12, sedangkan perbandingan kedua kondisi dibahas pada Subbab 4.8.

#### c. Lingkungan dan alat uji

Agar pengujian ini dapat diulang oleh peneliti lain, lingkungan dan alat uji yang digunakan dicatat pada Tabel 3.25.

Tabel 3.25. Lingkungan dan alat uji.

| Kategori | Rincian |
|---|---|
| Sasaran | URL toko uji, versi kode (*commit*), versi rule Wazuh, versi *workflow* n8n |
| Perangkat penguji | Laptop dengan Kali GNU/Linux Rolling, Chromium 146.0.7680.153, Mozilla Firefox 140.8.0esr, alat pengembang browser, `curl` 8.19.0, dan Python 3.13.12 |
| Pergantian IP | Free VPN Proxy 1VPN versi 4.2.3, dipasang sebagai ekstensi browser, dengan server VPN di Singapura |
| Data uji | Akun sintetis A dan B, voucher uji, pesanan sintetis, Midtrans Sandbox |
| Pengamatan | Log aplikasi, Wazuh Dashboard, n8n *Executions*, Telegram, dasbor administrator |
| Waktu | Seluruh mesin disinkronkan; waktu dicatat dalam UTC |

#### d. Prosedur pengujian

Setiap percobaan dijalankan dengan langkah-langkah yang sama sebagai berikut.

1. Mencatat versi kode dan konfigurasi, lalu memastikan aplikasi, Nginx, agent, manager, dan n8n aktif.
2. Memastikan IP dan perangkat penguji tidak sedang diblokir serta kondisi objek uji sesuai prasyarat.
3. Mengirim serangan, lalu mencatat waktu, IP, `request_id`, dan kode respons.
4. Memeriksa kejadian pada log aplikasi.
5. Memeriksa alert dan nomor rule pada Wazuh.
6. Memeriksa eksekusi n8n dan pesan Telegram.
7. Untuk skenario yang memblokir, memeriksa baris `deny` di Nginx, log Active Response, akses penguji (harus 403), serta varian pergantian IP.
8. Memeriksa status pada dasbor administrator.
9. Menunggu blokir berakhir dengan sendirinya sebelum percobaan berikutnya.

Setiap skenario diuji minimal sepuluh kali sesuai dengan proposal. Pada skenario yang memiliki dua varian, sepuluh percobaan tersebut dibagi rata menjadi lima percobaan untuk setiap varian. Aktivitas normal tidak lagi dipasangkan dengan setiap serangan, melainkan diwakili oleh sepuluh ulangan SN. Khusus untuk skenario korelasi, satu rangkaian permintaan hingga ambang terpenuhi dihitung sebagai satu percobaan. Apabila konfigurasi diubah, data sesudahnya dicatat sebagai versi eksperimen yang baru.

Prosedur di atas berlaku untuk sepuluh skenario serangan, sedangkan SN dijalankan mengikuti tahap pada Tabel 3.23. Pengujian pada kondisi Wazuh nonaktif dilakukan setelah seluruh pengujian pada kondisi aktif selesai. Waktu penghentian dan penyalaan kembali layanan Wazuh dicatat, file yang diubah pada S02 dipulihkan sebelum Wazuh dinyalakan kembali, dan agent dipastikan berstatus *Active* sebelum pengujian lain dilanjutkan.

#### e. Etika pengujian

Pengujian pada penelitian ini hanya dilakukan terhadap sistem milik peneliti, menggunakan akun dan data sintetis. Kunci, token, nilai cookie, dan data pribadi disamarkan pada naskah maupun lampiran. Selain itu, pengujian akan dihentikan apabila berpotensi merusak data atau menimbulkan biaya yang tidak terkendali.

### 3.2.6 Evaluasi Hasil dan Metrik

Label serangan atau normal ditetapkan terlebih dahulu sebelum percobaan dijalankan. Percobaan serangan yang menghasilkan alert sesuai rule sasaran dihitung sebagai TP, sedangkan yang tidak menghasilkan alert dalam batas waktu pengamatan dihitung sebagai FN. Sebaliknya, ulangan SN yang menghasilkan alert apa pun dihitung sebagai FP, sedangkan yang tidak menghasilkan alert dihitung sebagai TN. Apabila pencatatan gagal, percobaan tersebut ditandai sebagai data hilang dan dilaporkan secara terpisah, bukan dihitung sebagai TN. Adapun metrik yang digunakan ditunjukkan pada Tabel 3.26.

Tabel 3.26. Metrik evaluasi.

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

Setiap persentase dilaporkan bersama pembilang dan penyebutnya, dan setiap rata-rata waktu dilaporkan bersama median serta jumlah pasangan datanya. Penyebut nol dilaporkan sebagai "tidak berlaku". Pada S02, tindakan penegakan berupa pemulihan file dan pencabutan akses oleh administrator, sehingga S02 tidak dihitung pada *blocking success rate* maupun MTTR. Adapun keberhasilan pengendalian bisnis, seperti tidak terbentuknya pesanan oleh bot, tidak berlakunya diskon yang diubah, dan tidak berubahnya status pesanan akibat pemberitahuan palsu, dinilai secara terpisah dari perhitungan deteksi. Sementara itu, percobaan pada kondisi Wazuh nonaktif hanya digunakan sebagai pembanding, sehingga tidak dicatat pada Laporan Efektivitas dan tidak dihitung pada metrik, karena kondisi tersebut memang sengaja meniadakan deteksi.

## 3.3 Jadwal Penelitian

Tabel 3.27. Jadwal penelitian tahun 2026.

| No | Kegiatan | Agustus | September | Oktober | November | Desember |
|---|---|---|---|---|---|---|
| 1 | Identifikasi masalah dan studi literatur | ✓ | | | | |
| 2 | Analisis kebutuhan, model ancaman, dan skenario uji | | ✓ | | | |
| 3 | Rancangan dasbor dan instrumen pengukuran | | ✓ | | | |
| 4 | Implementasi aplikasi, AWS, Wazuh, dan n8n | | ✓ | ✓ | | |
| 5 | Pemeriksaan kesiapan dan uji coba | | | ✓ | ✓ | |
| 6 | Pengujian dan pengumpulan data | | | | | ✓ |
| 7 | Perhitungan metrik, pembahasan, dan penulisan laporan | | | | | ✓ |

# BAB IV. HASIL DAN PEMBAHASAN

Bab ini menyajikan hasil dari setiap tahap penelitian sesuai dengan urutan pada Gambar 3.1, yaitu hasil implementasi lingkungan, aturan deteksi, alur notifikasi, dan dasbor administrator, kemudian dilanjutkan dengan hasil pengujian sepuluh skenario beserta skenario normal dan kondisi Wazuh nonaktif, evaluasi efektivitas, serta pembahasan.

## 4.1 Hasil Implementasi Lingkungan AWS

Lingkungan penelitian dibangun sesuai dengan rancangan pada Tabel 3.10. Seluruh sumber daya AWS, yaitu VPC, subnet, Security Group, kedua EC2, dan RDS, dibuat dan dikonfigurasi pada 20 September 2026. Adapun konfigurasi yang benar-benar dipakai pada saat pengujian ditunjukkan pada Tabel 4.1.

Tabel 4.1. Konfigurasi aktual sumber daya AWS.

| Parameter | EC2 aplikasi | EC2 Wazuh | RDS PostgreSQL |
|---|---|---|---|
| Nama | ecommerce-app-skripsi | WAZUH | ecommerce-skripsi-rds |
| Region dan *availability zone* | ap-southeast-1c | ap-southeast-1b | ap-southeast-1a |
| Sistem operasi atau *engine* | Ubuntu Server 24.04 LTS (AMI ubuntu-noble-24.04-amd64-server-20260610) | Ubuntu Server 24.04 LTS (AMI yang sama), Wazuh 4.14.7 | PostgreSQL 16.9 |
| Tipe instance | t3.micro (2 vCPU, 1 GiB RAM) | t3.medium (2 vCPU, 4 GiB RAM) | db.t3.micro (2 vCPU, 1 GiB RAM), Single-AZ |
| Penyimpanan | EBS 20 GiB, tidak dienkripsi | EBS 50 GiB, tidak dienkripsi | gp3 20 GiB (3000 IOPS), *autoscaling* sampai 30 GiB, dienkripsi AWS KMS |
| Jaringan | saladinshop-vpc (172.31.0.0/16), saladinshop-subnet-1c, IP privat 172.31.14.94 | saladinshop-vpc, saladinshop-subnet-1b, IP privat 172.31.23.40 | saladinshop-vpc, *subnet group* default-vpc-0bc87219026dc9e80 (saladinshop-subnet-1a, 1b, 1c), port 5432; *Publicly accessible*: No |
| Security Group | app-sg | wazuh-sg | rds-sg |

Rincian konfigurasi setiap komponen disajikan pada subbab berikut, dimulai dari jaringan VPC, kemudian EC2 aplikasi, EC2 Wazuh, basis data, Security Group, hingga jaringan privat Tailscale. Bagian yang sedang dibahas diberi bingkai merah pada setiap tangkapan layar. Adapun nomor akun AWS, ARN, alamat *endpoint* basis data, nama pengguna utama basis data, dan alamat IP administrator disamarkan.

### 4.1.1 Jaringan VPC

Seluruh sumber daya penelitian berada di dalam satu VPC yang bernama saladinshop-vpc. Jaringan ini terdiri atas tiga subnet, satu *route table*, dan satu *internet gateway*. Hubungan antarkomponen tersebut ditunjukkan pada Gambar 4.1.

![Resource map VPC](gambar-bab4/vpc-resource-map.png)

Gambar 4.1. *Resource map* saladinshop-vpc.

*Resource map* tersebut dibaca dari kiri ke kanan. saladinshop-vpc berisi tiga subnet, yaitu saladinshop-subnet-1a, saladinshop-subnet-1b, dan saladinshop-subnet-1c, yang masing-masing berada di AZ yang berbeda. Garis penghubung pada gambar menunjukkan bahwa ketiga subnet menggunakan *route table* yang sama, yaitu rtb-0be47894a30ce3226. *Route table* tersebut kemudian terhubung ke *internet gateway* igw-0f9fbe55a26335fca sebagai satu-satunya jalur menuju jaringan di luar VPC.

Adapun rentang alamat VPC ditunjukkan pada Gambar 4.2.

![CIDR VPC](gambar-bab4/vpc-cidr.png)

Gambar 4.2. Daftar VPC dan blok CIDR saladinshop-vpc.

saladinshop-vpc menggunakan blok CIDR 172.31.0.0/16 dengan status *Associated*. Notasi /16 berarti 16 bit pertama alamat bersifat tetap, sehingga VPC ini mencakup 65.536 alamat, yaitu mulai dari 172.31.0.0 sampai 172.31.255.255. Seluruh IP privat server penelitian, seperti 172.31.14.94 pada EC2 aplikasi dan 172.31.23.40 pada EC2 Wazuh, berasal dari rentang tersebut. Jumlah ini merupakan kapasitas alamat privat untuk server dan layanan di dalam VPC, bukan batas jumlah pengunjung toko. Pelanggan mengakses toko melalui IP publik EC2 aplikasi, sehingga jumlah pelanggan tidak dibatasi oleh rentang ini. Rentang /16 sendiri merupakan ukuran bawaan dari *default VPC* dan memberi ruang apabila server perlu ditambah di kemudian hari. Daftar VPC juga menunjukkan bahwa akun hanya memiliki satu VPC, sehingga tidak ada jaringan lain yang dapat tertukar dengan jaringan penelitian.

Blok CIDR VPC tersebut dibagi menjadi tiga subnet dengan pembagian seperti yang ditunjukkan pada Tabel 4.2. Ketiga subnet ini tersedia karena *default VPC* menyediakan satu subnet di setiap AZ pada region Singapura. Pembagian seperti ini juga diperlukan oleh RDS, yang mensyaratkan adanya *subnet group* dengan subnet di minimal dua AZ.

Tabel 4.2. Pembagian subnet pada saladinshop-vpc.

| Subnet (AZ) | Blok CIDR | Rentang alamat | IP tersedia | Dipakai oleh |
|---|---|---|---|---|
| saladinshop-subnet-1a (ap-southeast-1a) | 172.31.32.0/20 | 172.31.32.0 – 172.31.47.255 | 4.090 | RDS PostgreSQL |
| saladinshop-subnet-1b (ap-southeast-1b) | 172.31.16.0/20 | 172.31.16.0 – 172.31.31.255 | 4.090 | EC2 Wazuh, 172.31.23.40 |
| saladinshop-subnet-1c (ap-southeast-1c) | 172.31.0.0/20 | 172.31.0.0 – 172.31.15.255 | 4.090 | EC2 aplikasi, 172.31.14.94 |

Setiap subnet berukuran /20 atau setara dengan 4.096 alamat. AWS mencadangkan lima alamat pada setiap subnet untuk keperluan jaringan, yaitu empat alamat pertama dan satu alamat terakhir, sehingga tersisa 4.091 alamat. Satu alamat lainnya sedang digunakan oleh server di subnet tersebut, sehingga konsol menampilkan 4.090 alamat yang tersedia. Adapun detail subnet tempat RDS berada ditunjukkan pada Gambar 4.3.

![Subnet 1a](gambar-bab4/subnet-1a.png)

Gambar 4.3. Detail saladinshop-subnet-1a.

saladinshop-subnet-1a menggunakan blok CIDR 172.31.32.0/20 pada AZ ap-southeast-1a dan termasuk ke dalam saladinshop-vpc. Subnet ini menggunakan *route table* rtb-0be47894a30ce3226 dan Network ACL bawaan VPC. Penyaringan lalu lintas pada penelitian ini dilakukan oleh Security Group yang dibahas pada Subbab 4.1.5. Nilai *Auto-assign public IPv4 address* yang bernilai *Yes* berarti instance EC2 yang dibuat di subnet ini akan otomatis memperoleh IP publik. Namun, pengaturan ini tidak berlaku bagi RDS, karena RDS dikonfigurasi tanpa akses publik.

![Subnet 1b](gambar-bab4/subnet-1b.png)

Gambar 4.4. Detail saladinshop-subnet-1b.

saladinshop-subnet-1b menggunakan blok CIDR 172.31.16.0/20 pada AZ ap-southeast-1b. Subnet ini menjadi tempat EC2 Wazuh, sehingga IP privat 172.31.23.40 berada di dalam rentangnya. Subnet ini menggunakan *route table* dan Network ACL yang sama dengan subnet lainnya.

![Subnet 1c](gambar-bab4/subnet-1c.png)

Gambar 4.5. Detail saladinshop-subnet-1c.

saladinshop-subnet-1c menggunakan blok CIDR 172.31.0.0/20 pada AZ ap-southeast-1c dan menjadi tempat EC2 aplikasi dengan IP privat 172.31.14.94. Karena nilai *Auto-assign public IPv4 address* adalah *Yes*, EC2 aplikasi memperoleh IP publik yang digunakan pelanggan untuk mengakses toko.

Detail dari *route table* ditunjukkan pada Gambar 4.6.

![Route table detail](gambar-bab4/route-table-details.png)

Gambar 4.6. Detail *route table* saladinshop-vpc.

rtb-0be47894a30ce3226 merupakan *route table* utama (*Main*: *Yes*) pada saladinshop-vpc. Kolom *Explicit subnet associations* dalam keadaan kosong, yang berarti tidak ada subnet yang dihubungkan secara khusus ke *route table* lain. Dengan demikian, ketiga subnet secara otomatis menggunakan *route table* utama ini.

Adapun isi rute pada *route table* tersebut ditunjukkan pada Gambar 4.7.

![Route table routes](gambar-bab4/route-table-routes.png)

Gambar 4.7. Daftar rute pada *route table* utama.

*Route table* tersebut berisi dua rute yang berstatus *Active*. Rute 172.31.0.0/16 dengan tujuan *local* membuat lalu lintas antaralamat di dalam VPC, misalnya dari EC2 aplikasi ke RDS dan dari agent ke Wazuh Manager, langsung dikirim di dalam jaringan AWS. Sementara itu, rute 0.0.0.0/0 dengan tujuan igw-0f9fbe55a26335fca mengirim lalu lintas ke alamat lain, yaitu internet, melalui *internet gateway*. Adanya rute kedua inilah yang membuat ketiga subnet berstatus sebagai subnet publik.

Adapun *internet gateway* yang dipakai ditunjukkan pada Gambar 4.8.

![Internet gateway](gambar-bab4/internet-gateway.png)

Gambar 4.8. *Internet gateway* saladinshop-vpc.

igw-0f9fbe55a26335fca berstatus *Attached* pada saladinshop-vpc. *Internet gateway* ini berfungsi sebagai pintu dua arah antara VPC dan internet. Tanpa adanya *internet gateway*, pelanggan tidak dapat mengakses toko, dan EC2 tidak dapat menghubungi Midtrans, Telegram, maupun jaringan Tailscale. Walaupun RDS berada di subnet yang memiliki rute ke *internet gateway*, RDS tetap tidak dapat dijangkau dari internet karena tidak memiliki IP publik dan hanya menerima koneksi dari app-sg.

### 4.1.2 EC2 Aplikasi

Gambar 4.9 menunjukkan daftar instance EC2 beserta detail instance aplikasi.

![Detail EC2 aplikasi](gambar-bab4/ec2-app-details-t3micro.png)

Gambar 4.9. Daftar instance dan detail EC2 aplikasi.

Baris yang ditandai pada daftar instance menunjukkan bahwa ecommerce-app-skripsi berstatus *Running*, bertipe t3.micro, lolos seluruh pemeriksaan status (3/3), dan berada di AZ ap-southeast-1c. Pada bagian detail, instance ini berada di saladinshop-subnet-1c dan menggunakan AMI resmi Ubuntu Server 24.04 LTS (ubuntu-noble-24.04-amd64-server-20260610). Nilai IMDSv2 *Required* berarti layanan metadata instance hanya dapat diakses menggunakan token sesi. Adapun *Key pair* APP menunjukkan bahwa EC2 aplikasi memiliki kunci SSH sendiri yang berbeda dari EC2 Wazuh. Bagian bawah gambar, yang memuat AMI dan *key pair*, diambil dari halaman detail yang sama sebelum tipe instance diturunkan. Penggantian tipe instance hanya menghentikan lalu menjalankan ulang instance yang sama, sehingga AMI dan *key pair* tidak ikut berubah. Sebaliknya, IP publik akan berubah setiap kali instance dihentikan dan dijalankan ulang, sehingga nama domain toko dan daftar pengecualian skrip blokir perlu diperbarui setelahnya.

Adapun konfigurasi jaringan EC2 aplikasi ditunjukkan pada Gambar 4.10.

![Jaringan EC2 aplikasi](gambar-bab4/ec2-app-networking.png)

Gambar 4.10. Konfigurasi jaringan EC2 aplikasi.

Instance berada di VPC vpc-0bc87219026dc9e80 (saladinshop-vpc) dan subnet subnet-0b701fd5e79acbf17 (saladinshop-subnet-1c) pada AZ ap-southeast-1c. Instance ini memiliki IP privat 172.31.14.94 yang digunakan untuk berkomunikasi dengan RDS dan Wazuh Manager di dalam VPC, serta IP publik yang digunakan pelanggan untuk mengakses toko. IP publik tersebut bukan merupakan Elastic IP, sehingga dapat berubah apabila instance dihentikan lalu dijalankan kembali.

Adapun penyimpanan EC2 aplikasi ditunjukkan pada Gambar 4.11.

![Penyimpanan EC2 aplikasi](gambar-bab4/ec2-app-storage.png)

Gambar 4.11. Penyimpanan EC2 aplikasi.

EC2 aplikasi menggunakan satu volume EBS sebagai *root device* (/dev/sda1) berukuran 20 GiB. Kapasitas ini digunakan untuk menampung sistem operasi, *image* kontainer aplikasi, dan file log. Adapun kolom *Encryption* bernilai *No*, yang berarti volume tersebut belum dienkripsi.

### 4.1.3 EC2 Wazuh

Detail instance EC2 Wazuh ditunjukkan pada Gambar 4.12.

![Detail EC2 Wazuh](gambar-bab4/ec2-wazuh-details-t3medium.png)

Gambar 4.12. Daftar instance dan detail EC2 Wazuh.

Instance WAZUH berstatus *Running*, bertipe t3.medium, dan berada di AZ ap-southeast-1b pada saladinshop-subnet-1b. Instance ini menggunakan AMI yang sama dengan EC2 aplikasi, sehingga konfigurasi dan pembaruan keamanan kedua server menjadi seragam. IMDSv2 juga diwajibkan, dan *key pair* WAZUH berbeda dari *key pair* aplikasi, sehingga kebocoran satu kunci tidak akan membuka akses ke server lainnya. Sebagaimana pada Gambar 4.9, bagian AMI dan *key pair* diambil sebelum tipe instance diturunkan karena nilainya memang tidak berubah.

Adapun konfigurasi jaringan EC2 Wazuh ditunjukkan pada Gambar 4.13.

![Jaringan EC2 Wazuh](gambar-bab4/ec2-wazuh-networking.png)

Gambar 4.13. Konfigurasi jaringan EC2 Wazuh.

EC2 Wazuh berada di VPC yang sama dengan EC2 aplikasi, yaitu saladinshop-vpc, tetapi ditempatkan pada subnet saladinshop-subnet-1b. IP privat 172.31.23.40 merupakan alamat yang dihubungi oleh Wazuh Agent pada EC2 aplikasi untuk mengirim kejadian melalui TCP 1514. Karena kedua instance berada di VPC yang sama, pengiriman kejadian tersebut tidak melewati internet.

Adapun penyimpanan EC2 Wazuh ditunjukkan pada Gambar 4.14.

![Penyimpanan EC2 Wazuh](gambar-bab4/ec2-wazuh-storage.png)

Gambar 4.14. Penyimpanan EC2 Wazuh.

EC2 Wazuh menggunakan volume EBS berukuran 50 GiB sesuai rekomendasi Wazuh untuk retensi alert selama 90 hari. Sama seperti volume pada EC2 aplikasi, volume ini juga belum dienkripsi.

### 4.1.4 Amazon RDS PostgreSQL

Konfigurasi instance basis data ditunjukkan pada Gambar 4.15.

![Konfigurasi RDS](gambar-bab4/rds-configuration.png)

Gambar 4.15. Konfigurasi instance Amazon RDS.

Basis data ecommerce-skripsi-rds menggunakan PostgreSQL versi 16.9 pada kelas db.t3.micro dengan 2 vCPU dan RAM 1 GB. Nilai Multi-AZ *No* menunjukkan bahwa basis data berjalan dalam mode Single-AZ. Adapun penyimpanannya bertipe gp3 sebesar 20 GiB yang dienkripsi (*Encryption*: *Enabled*) dan dapat bertambah secara otomatis (*Storage autoscaling*: *Enabled*) sampai batas 30 GiB.

Adapun konektivitas dan keamanan basis data ditunjukkan pada Gambar 4.16.

![Konektivitas RDS](gambar-bab4/rds-connectivity.png)

Gambar 4.16. Konektivitas dan keamanan Amazon RDS.

Basis data berada di AZ ap-southeast-1a pada saladinshop-vpc. *Subnet group* default-vpc-0bc87219026dc9e80 berisi tiga subnet pada AZ yang berbeda, yang merupakan syarat dari RDS. Basis data ini dilindungi oleh rds-sg, dan nilai *Publicly accessible* *No* menunjukkan bahwa basis data tidak memiliki IP publik sehingga tidak dapat dijangkau secara langsung dari internet.

### 4.1.5 Security Group

Ketiga Security Group beserta aturan masuk dan keluarnya ditunjukkan pada Gambar 4.17 sampai Gambar 4.22. Kolom VPC ID pada setiap gambar menunjukkan bahwa app-sg, wazuh-sg, dan rds-sg berada di VPC yang sama, yaitu vpc-0bc87219026dc9e80 (saladinshop-vpc).

![Aturan masuk app-sg](gambar-bab4/sg-app-inbound.png)

Gambar 4.17. Aturan masuk app-sg.

app-sg memiliki tiga aturan masuk. Port 443 (HTTPS) dan port 80 (HTTP) dibuka untuk semua alamat (0.0.0.0/0), karena pelanggan mengakses toko dari internet. Sementara itu, port 22 (SSH) hanya dibuka untuk IP administrator. Adapun port 3000 tidak dibuka, karena aplikasi Next.js hanya mendengarkan pada alamat lokal 127.0.0.1:3000 dan diakses melalui Nginx.

![Aturan keluar app-sg](gambar-bab4/sg-app-outbound.png)

Gambar 4.18. Aturan keluar app-sg.

Aturan keluar app-sg dibatasi hanya pada delapan port yang dibutuhkan oleh aplikasi. Port 5432 hanya menuju rds-sg, sedangkan port 1514 dan 1515 hanya menuju wazuh-sg, sehingga koneksi ke basis data dan ke Wazuh Manager tidak dapat diarahkan ke tujuan lain. Port 1514 digunakan agent untuk mengirim kejadian, sedangkan port 1515 digunakan untuk pendaftaran agent dan tetap dipertahankan agar agent dapat didaftarkan ulang. Port 443 digunakan untuk menghubungi Midtrans, Turnstile, dan Telegram; port 465 dan 587 untuk pengiriman email; serta UDP 3478 untuk Tailscale. Adapun port 80 digunakan oleh `apt` untuk mengambil paket pembaruan dari repositori Ubuntu. Aturan ini ditambahkan pada 29 November 2026 setelah pemasangan auditd sempat gagal karena repositori Ubuntu tidak dapat dijangkau (Tabel 4.5 nomor 13). Meskipun diambil melalui HTTP, paket tetap terlindungi karena setiap paket ditandatangani dengan GPG dan `apt` akan menolak paket yang tanda tangannya tidak cocok.

![Aturan masuk wazuh-sg](gambar-bab4/sg-wazuh-inbound.png)

Gambar 4.19. Aturan masuk wazuh-sg.

wazuh-sg hanya menerima port 1514 dan 1515 dari app-sg (sg-0f26c2a405c094de0), sehingga hanya EC2 aplikasi yang dapat mendaftarkan agent dan mengirim kejadian ke manager. Sementara itu, port 22 dan port 443 (Wazuh Dashboard) hanya dibuka untuk IP administrator. Dalam praktiknya, Wazuh Dashboard diakses dari laptop administrator melalui alamat Tailscale EC2 Wazuh (Subbab 4.1.7), sehingga aksesnya tidak bergantung pada IP publik administrator yang dapat berubah. Dashboard juga tidak dapat diakses melalui IP privat 172.31.23.40 dari luar VPC.

![Aturan keluar wazuh-sg](gambar-bab4/sg-wazuh-outbound.png)

Gambar 4.20. Aturan keluar wazuh-sg.

wazuh-sg hanya mengizinkan koneksi keluar melalui TCP 443 dan UDP 3478. Port 443 digunakan untuk mengirim alert ke n8n melalui Tailscale dan untuk pembaruan sistem, sedangkan UDP 3478 digunakan oleh Tailscale untuk menemukan jalur koneksi.

![Aturan masuk rds-sg](gambar-bab4/sg-rds-inbound.png)

Gambar 4.21. Aturan masuk rds-sg.

rds-sg hanya memiliki satu aturan masuk, yaitu PostgreSQL (TCP 5432) dari app-sg. Sumber aturan ini berupa Security Group, bukan alamat IP, sehingga koneksi tetap diizinkan walaupun IP EC2 aplikasi berubah, dan tidak ada server lain yang dapat membuka koneksi ke basis data.

![Aturan keluar rds-sg](gambar-bab4/sg-rds-outbound.png)

Gambar 4.22. Aturan keluar rds-sg.

rds-sg tidak memiliki aturan keluar sama sekali. Hal ini karena basis data tidak perlu memulai koneksi ke tujuan mana pun, dan Security Group bersifat *stateful*, sehingga balasan kueri kepada aplikasi tetap terkirim melalui koneksi masuk yang sudah diizinkan.

Adapun hasil pemeriksaan seluruh aturan dirangkum pada Tabel 4.3.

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

Seluruh aturan tersebut telah sesuai dengan rancangan pada Tabel 3.12. Pada pemeriksaan sebelumnya, app-sg masih memiliki aturan masuk port 3000 dari IP administrator yang tersisa dari tahap pengembangan. Aturan tersebut sebenarnya tidak membuka akses ke aplikasi karena Next.js hanya mendengarkan pada alamat 127.0.0.1, tetapi tetap dihapus pada 29 November 2026 agar sesuai dengan prinsip hak akses minimum.

### 4.1.6 Koneksi Aplikasi ke Basis Data

Koneksi aplikasi ke basis data diperiksa dengan menjalankan kueri `SELECT 1` dari dalam kontainer aplikasi. Kueri ini hanya meminta basis data mengembalikan angka 1, sehingga tidak membaca maupun mengubah data apa pun. Kueri tersebut dijalankan melalui Prisma Client, yaitu pustaka yang digunakan aplikasi untuk mengakses basis data, dengan perintah `docker compose exec` pada EC2 aplikasi. Adapun hasilnya ditunjukkan pada Gambar 4.23.

![SELECT 1](gambar-bab4/db-select1.png)

Gambar 4.23. Hasil kueri `SELECT 1` dari kontainer aplikasi ke RDS.

Keluaran `DB: 1` menunjukkan bahwa kontainer aplikasi berhasil membuka koneksi ke RDS, melewati aturan rds-sg yang hanya menerima TCP 5432 dari app-sg, dan berhasil masuk menggunakan kredensial basis data yang tersimpan pada konfigurasi aplikasi. Koneksi tersebut berjalan melalui jaringan privat di dalam saladinshop-vpc, karena RDS tidak memiliki IP publik. Alamat koneksi pada `DATABASE_URL` menggunakan parameter `sslmode=require`, sehingga lalu lintas antara aplikasi dan basis data juga dienkripsi dengan TLS. Adapun kredensial dan alamat *endpoint* basis data tidak ditampilkan karena dibaca dari variabel lingkungan di dalam kontainer.

### 4.1.7 Jaringan Privat Tailscale dan Homelab

n8n dijalankan pada server rumahan (*homelab*) dan dihubungkan dengan kedua EC2 melalui jaringan privat Tailscale. Adapun perangkat yang tergabung dalam jaringan tersebut ditunjukkan pada Gambar 4.24.

![Tailscale](gambar-bab4/tailscale-machines.png)

Gambar 4.24. Perangkat yang terhubung pada jaringan Tailscale.

Jaringan Tailscale berisi empat perangkat yang seluruhnya berstatus *Terhubung*. Tiga perangkat yang ditandai merupakan bagian dari sistem penelitian, yaitu laboratorium rumah n8n (*homelab*), saladinshop-app-aws (EC2 aplikasi), dan wazuh-manager-aws (EC2 Wazuh), sedangkan perangkat keempat adalah laptop administrator; alamat IP Tailscale masing-masing perangkat disamarkan pada gambar. Alamat 100.x.x.x merupakan alamat privat yang diberikan oleh Tailscale dan hanya dapat dijangkau oleh perangkat lain di dalam jaringan yang sama. Melalui alamat inilah Wazuh Manager mengirim alert ke n8n dan n8n memanggil Wazuh API pada TCP 55000 tanpa perlu membuka port tersebut ke internet. Selain itu, administrator juga membuka Wazuh Dashboard dari laptop melalui alamat Tailscale EC2 Wazuh. Adapun ikon merah pada kolom versi kedua EC2 menunjukkan bahwa tersedia pembaruan klien Tailscale dari versi 1.102.4.

## 4.2 Hasil Implementasi Pencatatan dan Aturan Deteksi

Subbab ini menunjukkan jalur data dari aplikasi sampai ke Wazuh Manager secara berurutan. Pertama, file log yang dibaca oleh Wazuh Agent (Subbab 4.2.1). Kedua, isi log yang ditulis oleh aplikasi (Subbab 4.2.2). Ketiga, status agent pada manager (Subbab 4.2.3). Keempat, bukti bahwa rule mengenali log tersebut (Subbab 4.2.4). Kelima, konfigurasi yang menentukan tindakan setelah rule terpicu (Subbab 4.2.5).

### 4.2.1 Sumber Log pada Wazuh Agent

File log yang dibaca oleh Wazuh Agent didaftarkan melalui blok `<localfile>` pada `/var/ossec/etc/ossec.conf` di EC2 aplikasi. Blok untuk log penelitian ditampilkan menggunakan perintah `grep`, dan hasilnya ditunjukkan pada Gambar 4.25.

![Localfile](gambar-bab4/agent-localfile.png)

(a) Blok `<localfile>` untuk log aplikasi dan log hasil tindakan.

![Analyzing file](gambar-bab4/agent-analyzing.png)

(b) Pesan *Analyzing file* pada lima baris terakhir log agent.

![Analyzing file security_events](gambar-bab4/agent-analyzing-security-events.png)

(c) Pesan *Analyzing file* khusus untuk `security_events.log` pada log agent.

Gambar 4.25. Sumber log yang dibaca Wazuh Agent.

Panel (a) menunjukkan dua blok `<localfile>` berformat JSON sesuai rancangan pada Tabel 3.15. Blok pertama membaca `security_events.log` yang berisi kejadian keamanan dari aplikasi, sedangkan blok kedua membaca `saladinshop-active-response.log` yang berisi hasil tindakan blokir dan buka blokir, yang kemudian dikenali sebagai rule 120000. Nilai `<log_format>json</log_format>` membuat Wazuh langsung memecah setiap baris menjadi kolom, sehingga rule dapat memeriksa kolom tertentu seperti `event_type`. Kedua blok juga diberi label `@source` untuk membedakan asal lognya. Adapun panel (b) menunjukkan bahwa *logcollector* pada agent sedang membaca `saladinshop-active-response.log` serta log Nginx `/var/log/nginx/access.log` dan `error.log`. Pesan untuk `security_events.log` terbit lebih awal ketika agent dijalankan sehingga tidak tampil pada lima baris terakhir, dan verifikasi terpisah pada panel (c) menunjukkan bahwa berkas `/home/ubuntu/ecommerce-security/runtime-logs/security_events.log` turut dibaca oleh *logcollector*.

Konfigurasi FIM pada agent yang sama ditampilkan menggunakan perintah `sudo grep -n 'whodata' /var/ossec/etc/ossec.conf`, sedangkan aturan audit yang dipasang Wazuh ditampilkan menggunakan `sudo auditctl -l | grep wazuh_fim`. Adapun hasilnya ditunjukkan pada Gambar 4.26.

![FIM whodata](gambar-bab4/fim-whodata.png)

(a) Baris `<directories>` dengan mode *whodata*.

![Aturan audit](gambar-bab4/fim-auditctl.png)

(b) Aturan audit `wazuh_fim` yang aktif.

Gambar 4.26. Konfigurasi FIM dengan mode *whodata*.

Panel (a) menunjukkan tiga baris `<directories>` dengan `whodata="yes"` sesuai cakupan pada Tabel 3.17, yaitu `/etc/nginx`, `.env`, serta `docker-compose.aws.yml` dan `Dockerfile`. Opsi `report_changes` diaktifkan pada konfigurasi Nginx dan berkas *deploy* agar baris yang berubah ikut tercatat, tetapi tidak diaktifkan pada `.env` sehingga kunci rahasia tidak tersalin ke alert. Sementara itu, panel (b) menunjukkan bahwa Wazuh memasang empat aturan audit Linux dengan kunci `wazuh_fim`. Opsi `-p wa` berarti setiap penulisan (*write*) dan perubahan atribut (*attribute*) pada keempat lokasi tersebut dicatat bersama pengguna dan proses pelakunya.

### 4.2.2 Contoh Log Kejadian Keamanan

Aplikasi mencatat setiap kejadian keamanan sebagai satu baris JSON pada `security_events.log`. Contoh berikut berasal dari satu percobaan SQL injection dari Kali Linux pada 30 November 2026 pukul 18.53 WIB, yaitu permintaan `/api/products?search=' OR 1=1 --`. Baris lognya ditampilkan di EC2 aplikasi menggunakan perintah `grep -F '"event_type":"sql_injection_attempt"' ~/ecommerce-security/runtime-logs/security_events.log | tail -n 1 | python3 -m json.tool`. Bagian `python3 -m json.tool` berfungsi menampilkan setiap kolom pada baris terpisah agar lebih mudah dibaca. Adapun respons yang diterima penguji beserta baris log tersebut ditunjukkan pada Gambar 4.27.

![Respons uji SQL injection](gambar-bab4/uji-sqli-respons-400.png)

(a) Respons pada browser penguji.

![Baris log](gambar-bab4/log-sqli-json.png)

(b) Baris log yang sama, per kolom dan dalam bentuk aslinya.

Gambar 4.27. Contoh baris log kejadian keamanan.

Panel (a) menunjukkan bahwa *middleware* menolak permintaan dengan kode 400, disertai pesan *Malicious or invalid request query parameters detected* dan `request_id` req-mx37lor0-rwwsh. Panel (b) menunjukkan baris log dengan `request_id` yang sama, sehingga respons yang diterima penguji dapat dicocokkan dengan catatan di server. Kolom `endpoint` disimpan dalam bentuk *URL-encoded*, sedangkan `payload_snippet` menyimpan potongan masukan yang sudah diterjemahkan, yaitu `?search=' OR 1=1 --`. Alamat 114.10.79.49 merupakan IP publik dinamis jaringan penguji, bukan IP administrator. Tiga baris terakhir pada panel (b) merupakan bentuk asli baris log yang dibaca oleh Wazuh Agent, dan baris inilah yang dipakai pada pengujian rule di Subbab 4.2.4. Secara umum, setiap baris memuat jenis kejadian (`event_type`), waktu, alamat IP, *endpoint*, kode status, `request_id`, dan `device_ref`. Kolom `request_id` digunakan untuk menelusuri kejadian yang sama pada log aplikasi, alert Wazuh, dan pesan Telegram. Adapun nilai cookie, token, dan kata sandi tidak ikut dicatat, sehingga log tidak menjadi sumber kebocoran data baru.

### 4.2.3 Status Wazuh Agent

Status agent dilihat pada Wazuh Dashboard melalui menu *Endpoints*. Dashboard tersebut dibuka dari laptop administrator melalui alamat Tailscale EC2 Wazuh. Adapun hasilnya ditunjukkan pada Gambar 4.28.

![Status agent](gambar-bab4/wazuh-agent-status.png)

Gambar 4.28. Status Wazuh Agent pada Wazuh Dashboard.

Ringkasan *Agen berdasarkan status* menunjukkan satu agent berstatus *Aktif*, tanpa ada agent yang terputus maupun tertunda. Baris yang ditandai menunjukkan agent dengan ID 001 bernama saladinshop-app-ec2, beralamat IP 172.31.14.94, dan bersistem operasi Ubuntu 24.04.4 LTS. Alamat ini sama dengan IP privat EC2 aplikasi pada Tabel 4.1, sehingga agent yang terdaftar memang benar berasal dari server aplikasi. Agent menggunakan Wazuh versi 4.14.7 dan terhubung ke node manager node01. Status *aktif* berarti agent terhubung ke manager dan mengirim data melalui TCP 1514, sedangkan pendaftaran agent sebelumnya dilakukan melalui TCP 1515. Aturan port ini tetap dipertahankan pada Security Group agar agent dapat didaftarkan ulang, sebagaimana telah dijelaskan pada Subbab 4.1.5.

### 4.2.4 Pengujian Rule dengan wazuh-logtest

Kecocokan rule diperiksa menggunakan alat bawaan `wazuh-logtest` pada EC2 Wazuh. Alat ini menerima satu baris log, lalu menampilkan cara Wazuh membaca baris tersebut beserta rule yang terpicu, tanpa harus menjalankan serangan secara nyata. Baris log pada Gambar 4.27 ditempelkan ke `sudo /var/ossec/bin/wazuh-logtest`, dan hasilnya ditunjukkan pada Gambar 4.29.

![wazuh-logtest](gambar-bab4/wazuh-logtest-110100.png)

(a) Rincian tiga tahap pengujian `wazuh-logtest` untuk rule 110100.

![Rekap wazuh-logtest](gambar-bab4/wazuh-logtest-rekap.png)

(b) Rekap pengujian seluruh kelompok rule log JSON (110100 serta 110300 sampai 111103) dengan `wazuh-logtest` pada sesi terpisah per kelompok.

Gambar 4.29. Hasil pengujian rule dengan wazuh-logtest.

Alat yang digunakan adalah `wazuh-logtest` versi 4.14.7, sama dengan versi manager. Keluarannya terdiri atas tiga tahap. Tahap pertama (*pre-decoding*) membaca baris log mentah apa adanya. Tahap kedua (*decoding*) menggunakan *decoder* bernama `json` untuk memecah baris menjadi kolom, misalnya `event_type: 'sql_injection_attempt'`, `ip_address`, dan `request_id`. Adapun tahap ketiga (*filtering*) menunjukkan rule yang terpicu, yaitu rule 110100 dengan level 12 dan deskripsi *SALADINSHOP: SQL injection attempt from 114.10.79.49 to /api/products?search=%27+OR+1%3D1+--*. Rule tersebut masuk ke dalam kelompok `saladinshop`, `web_security`, `sql_injection`, dan `attack`, lalu diakhiri dengan keterangan *Alert to be generated*. Artinya, baris log yang sama akan menghasilkan alert ketika dikirim oleh agent. Rule berbasis frekuensi, seperti 110301 dan 110501, diuji dengan menempelkan baris yang sama beberapa kali dalam satu sesi `wazuh-logtest` sampai ambang batasnya tercapai. Dengan cara ini, setiap rule dapat diperiksa ulang oleh pihak lain cukup dengan contoh baris log.

Rule yang terpasang pada manager beserta hasil pemeriksaannya ditunjukkan pada Tabel 4.4, sedangkan isi lengkap berkas `saladinshop_rules.xml` dimuat pada Lampiran 1. Sintaks rule diperiksa menggunakan `wazuh-analysisd -t`, kecocokan seluruh rule berbasis log JSON diperiksa menggunakan `wazuh-logtest` pada sesi terpisah per kelompok dengan IP dokumentasi `203.0.113.10` dan `203.0.113.20` (Gambar 4.29b), dan kolom *Terverifikasi* mencatat metode verifikasi setiap rule, baik melalui `wazuh-logtest` maupun saat pengujian skenario pada Subbab 4.6. Rule FIM untuk S02 (110200 sampai 110202) berasal dari modul *syscheck*, sehingga tidak diuji melalui `wazuh-logtest` melainkan dibuktikan pada Subbab 4.6.2.

Tabel 4.4. Hasil pemasangan rule Wazuh.

| Rule | Skenario | Active Response | Telegram | Terverifikasi |
|---|---|---|---|---|
| 110100 | S01 | Ya, 1800 detik | Ya | Ya (`wazuh-logtest` dan S01) |
| 110200, 110201, 110202 | S02 | Tidak | Ya | Ya (110200 pada S02; 110201 pada uji pendahuluan FIM; modul *syscheck*) |
| 110301, 110303 | Pendukung S03 (login browser, tidak diuji) | Tidak (login dikunci 15 menit oleh aplikasi) | Tidak (dicatat ke dasbor) | Ya (`wazuh-logtest`, terpicu pada kejadian ke-5) |
| 110306, 110307 | S03 | Ya, 1800 detik | Ya | Ya (110306: `wazuh-logtest` dan S03; 110307: `wazuh-logtest`, kejadian ke-3) |
| 110400, 110401 | Pendukung S04 (login browser, tidak diuji) | Tidak (login dikunci 15 menit oleh aplikasi) | Tidak (dicatat ke dasbor) | Ya (`wazuh-logtest`) |
| 110402 | S04 | Ya, 1800 detik | Ya | Ya (`wazuh-logtest` pada akun berbeda ke-3 dan S04) |
| 110500, 110501 | S05 | Ya (110501) | Ya (110501) | Ya (`wazuh-logtest`, 110501 pada kejadian ke-3, dan S05) |
| 110600–110603 | S06 | Ya (110603), 1800 detik | 110603 | Ya (110600–110603: `wazuh-logtest`; 110602–110603 juga pada S06) |
| 110700, 110701, 110702 | S07 | Ya (110702), 1800 detik | 110702 | Ya (110700–110702: `wazuh-logtest`; 110702 juga pada S07) |
| 110800 | S08 | Ya, 1800 detik | Ya | Ya (`wazuh-logtest` dan S08) |
| 110900 | S09 | Ya, 1800 detik | Ya | Ya (`wazuh-logtest` dan S09) |
| 110901 | Pendukung S09 (nominal, tidak diuji) | Ya, 1800 detik | Ya | Ya (`wazuh-logtest`) |
| 111000–111003 | S10 | Ya (111003), 1800 detik | 111003 | Ya (111000–111003: `wazuh-logtest`; 111000, 111002, dan 111003 juga pada S10) |
| 111100–111103 | Lintas skenario | Ya (111102) | 111102 | Ya (`wazuh-logtest` dan lintas skenario pada Subbab 4.6) |

### 4.2.5 Konfigurasi Active Response dan Integrasi n8n

Tindakan yang dijalankan setelah sebuah rule terpicu diatur pada `/var/ossec/etc/ossec.conf` di EC2 Wazuh sesuai parameter pada Tabel 3.19. Adapun blok `<integration>`, `<command>`, dan `<active-response>` pada berkas tersebut ditunjukkan pada Gambar 4.30.

![Konfigurasi respons](gambar-bab4/wazuh-ossec-respons.png)

Gambar 4.30. Konfigurasi Active Response dan integrasi n8n pada Wazuh Manager.

Blok `<command>` mendaftarkan skrip `saladinshop-ip-control.py` dengan `<timeout_allowed>yes</timeout_allowed>`, yang berarti skrip tersebut dapat dipanggil ulang untuk membatalkan tindakannya. Adapun blok `<active-response>` menghubungkan skrip tersebut dengan dua belas rule pemicu, yaitu 110100, 110306, 110307, 110402, 110501, 110603, 110702, 110800, 110900, 110901, 111003, dan 111102. Rule 110306 dan 110307 menangani login dari skrip pada S03, rule 110402 menangani login dari skrip pada S04, sedangkan pembatasan login melalui browser (110301, 110303, 110400, dan 110401) tidak ikut memblokir IP. Nilai `<location>local</location>` membuat skrip dijalankan oleh agent yang mengirim kejadian, yaitu agent pada EC2 aplikasi. Skrip tersebut kemudian menulis `deny IP;` ke daftar blokir Nginx sesuai peran pelaksana pada Tabel 3.5. Nilai `<timeout>1800</timeout>` membuat Wazuh memanggil skrip kembali setelah 1.800 detik untuk menghapus IP dari daftar blokir, sehingga blokir berakhir secara otomatis setelah 30 menit sesuai Subbab 3.2.3. Rule S02 dan rule yang dapat dipicu pelanggan biasa, termasuk rule pembatasan login, tidak dimasukkan ke dalam blok ini. Seluruh nilai pada Gambar 4.30 telah sesuai dengan parameter pada Tabel 3.19.

Blok `<integration>` bernama custom-n8n dijalankan oleh modul *integrator* Wazuh. Setiap kali alert yang nomornya tercantum pada `<rule_id>` terbit, modul ini menjalankan skrip `custom-n8n` yang mengirim alert berformat JSON melalui permintaan HTTP POST ke `<hook_url>`, yaitu alamat *webhook* wazuh-alert pada workflow 1 di n8n. Alamat tersebut menggunakan nama host Tailscale, sehingga hanya dapat dijangkau dari dalam jaringan privat. Nilai `<api_key>` dikirim pada header `X-Wazuh-Token` dan dicocokkan oleh autentikasi *Header Auth* pada node *Webhook* (Subbab 4.3.1), sehingga permintaan tanpa token yang benar akan ditolak. Nilai `<timeout>` 10 detik dan `<retries>` 3 membuat pengiriman dicoba ulang apabila n8n sedang tidak menjawab. Daftar `<rule_id>` menentukan rule mana saja yang dikirim ke n8n, yaitu rule yang memicu blokir, rule S02, rule pembatasan login 110301, 110303, 110400, dan 110401, serta rule 120000 yang membawa hasil tindakan agent. Rule pembatasan login berlevel 8, sehingga oleh workflow 1 hanya dicatat ke dasbor tanpa dikirim ke Telegram. Sementara itu, rule lain yang dapat dipicu pelanggan biasa serta rule pembatasan perangkat dan akun sengaja tidak dimasukkan agar administrator tidak menerima terlalu banyak pesan, meskipun rule tersebut tetap tercatat dan dapat dilihat pada Wazuh Dashboard. Adapun alamat *webhook* dan kunci API disamarkan pada gambar.

## 4.3 Hasil Implementasi Notifikasi dan Pengendalian IP

Dua alur kerja n8n dibangun sesuai dengan rancangan pada Gambar 3.4 dan Gambar 3.5. Workflow 1 bertugas menerima alert dari Wazuh, sedangkan workflow 2 bertugas menerima perintah blokir dan buka blokir dari dasbor. Kedua workflow ini berstatus *Published*, sehingga *webhook* produksinya aktif.

### 4.3.1 Workflow 1: Penerima Alert

Adapun susunan node pada workflow 1 ditunjukkan pada Gambar 4.31.

![Workflow 1](gambar-bab4/n8n-wf1-canvas.png)

Gambar 4.31. Susunan node workflow 1.

Alert dari Wazuh masuk melalui node *Webhook*, dirapikan oleh node *Edit Fields*, lalu dipilah oleh node *Switch*. Node *Switch* ini memiliki tiga keluaran. Keluaran *Hasil Tindakan* menerima rule 120000 dan meneruskannya ke node *Sync IP Response to Dashboard*. Keluaran *Catat Saja* menerima alert dengan level di bawah 10, yaitu pembatasan login S03 dan S04, lalu meneruskannya ke node *Record Alert (tanpa Telegram)*. Adapun keluaran *Fallback* menerima alert lainnya dan meneruskannya ke node *Send a text message*, kemudian ke node *Record Alert to Dashboard*. Gambar 4.31 diambil dari eksekusi #510 pada 5 Desember 2026, yaitu satu alert yang melewati jalur *Fallback* sampai node pencatat dengan seluruh node bertanda centang hijau. Adapun konfigurasi node *Switch* ditunjukkan pada Gambar 4.32.

![Switch](gambar-bab4/n8n-wf1-switch.png)

Gambar 4.32. Konfigurasi node *Switch* pada workflow 1.

Node *Switch* menggunakan dua aturan. Aturan pertama, yaitu `String($json.rule_id)` sama dengan `120000`, menuju keluaran *Hasil Tindakan*. Aturan kedua, yaitu `Number($json.rule_level)` lebih kecil dari `10`, menuju keluaran *Catat Saja*. Opsi *Fallback Output* bernilai *Extra Output*, sehingga setiap alert yang tidak cocok dengan kedua aturan tersebut diarahkan ke keluaran *Fallback*. Daftar rule yang layak dikirim ke Telegram tidak perlu ditulis ulang di n8n, karena pemilihan tersebut sudah dilakukan oleh `<rule_id>` pada blok `<integration>` Wazuh (Tabel 3.19). Dengan cara ini, daftar rule cukup dirawat di satu tempat saja.

![Webhook workflow 1](gambar-bab4/n8n-wf1-webhook.png)

Gambar 4.33. Konfigurasi node *Webhook* pada workflow 1.

Node *Webhook* menerima permintaan POST pada jalur wazuh-alert. Autentikasi *Header Auth* dengan kredensial Wazuh Manager mewajibkan setiap permintaan membawa token rahasia pada header `X-Wazuh-Token`, sehingga pihak lain tidak dapat mengirim alert palsu. Adapun alamat *webhook* hanya dapat dijangkau melalui jaringan Tailscale dan disamarkan pada gambar.

![Edit Fields workflow 1](gambar-bab4/n8n-wf1-editfields.png)

Gambar 4.34. Pemetaan kolom alert pada node *Edit Fields*.

Node *Edit Fields* mengambil kolom yang dibutuhkan dari alert Wazuh dan memberinya nama yang seragam, misalnya `alert_id`, `rule_id`, `rule_level`, `description`, `event_type`, `timestamp`, dan `source_ip`. Penyeragaman ini membuat node berikutnya dapat membaca data yang sama, walaupun format alert dari setiap rule berbeda-beda.

![Edit Fields hasil tindakan](gambar-bab4/n8n-wf1-editfields-block.png)

Gambar 4.35. Pemetaan kolom hasil tindakan pada node *Edit Fields*.

Khusus untuk alert rule 120000, node *Edit Fields* juga menyiapkan kolom hasil tindakan. Kolom `block_mode` bernilai *temporary* apabila blokir dilakukan secara otomatis oleh Wazuh, dan *permanent* apabila dilakukan oleh administrator. Kolom `timeout_seconds` bernilai 1800 untuk blokir otomatis, sedangkan `expires_at` dihitung sebagai waktu blokir ditambah 1.800.000 milidetik atau 30 menit. Nilai ini telah sesuai dengan durasi blokir yang ditetapkan pada Subbab 3.2.3.

![Telegram](gambar-bab4/n8n-wf1-telegram.png)

Gambar 4.36. Konfigurasi node *Send a text message*.

Node *Send a text message* menggunakan kredensial bot Telegram untuk mengirim pesan ke akun administrator. Isi pesannya memuat nomor rule, level, jenis kejadian, deskripsi, waktu, IP sumber, target, agent, dan `request_id`. Nilai `request_id` ini digunakan untuk mencocokkan pesan dengan log aplikasi dan alert Wazuh. Adapun Chat ID tujuan disamarkan.

![Sync IP Response](gambar-bab4/n8n-wf1-sync.png)

Gambar 4.37. Konfigurasi node *Sync IP Response to Dashboard*.

Node *Sync IP Response to Dashboard* mengirim hasil tindakan agent ke API aplikasi, yang berisi aksi, status, IP, aktor, `alert_id`, `rule_id`, mode blokir, *timeout*, dan waktu kedaluwarsa. Node ini diatur untuk mencoba ulang secara otomatis apabila gagal, sehingga hasil tindakan tidak hilang ketika aplikasi sedang sibuk. Data inilah yang kemudian ditampilkan pada halaman IP Response.

Setelah node *Send a text message*, terdapat node *Record Alert to Dashboard*. Node ini mengirim POST ke `/api/internal/security/alert-records` dengan kredensial yang sama dengan node *Sync IP Response to Dashboard*. Isinya adalah nomor alert dan rule, IP sumber, `request_id`, waktu kejadian pada log aplikasi (`data.created_at`), waktu alert Wazuh (`timestamp`), serta status keberhasilan pengiriman Telegram. Pengaturan *On Error* pada node Telegram diubah menjadi *Continue*, sehingga alert tetap tercatat walaupun pengiriman Telegram gagal, dan kegagalan tersebut dicatat sebagai notifikasi yang tidak terkirim.

Alur kerja penerima alert saat menangani satu kejadian ditunjukkan pada Gambar 4.38. Pada eksekusi #478 tanggal 30 November 2026 pukul 18.53.16, alert rule 110100 dari percobaan pada Gambar 4.27 diterima oleh node *Webhook*, dirapikan oleh *Edit Fields*, lalu diarahkan oleh *Switch* melalui keluaran *Fallback* ke node Telegram. Seluruh node pada jalur tersebut bertanda centang hijau, dan eksekusi selesai dalam 3,345 detik, termasuk waktu tunggu jawaban dari server Telegram. Satu detik kemudian, eksekusi pukul 18.53.17 membawa hasil blokir dari agent (rule 120000) melalui keluaran *Hasil Tindakan*. Adapun pesan pada panel (b) diterima administrator pukul 18.53 dan memuat Rule ID 110100, level 12, IP sumber, target, agent saladinshop-app-ec2, serta Request ID req-mx37lor0-rwwsh yang sama dengan Gambar 4.27.

![Eksekusi cabang Telegram](gambar-bab4/n8n-wf1-eksekusi-alert.png)

(a) Eksekusi workflow 1 melalui keluaran *Fallback* ke Telegram.

![Pesan Telegram](gambar-bab4/telegram-alert-110100.png)

(b) Pesan Telegram untuk alert 110100.

Gambar 4.38. Eksekusi alur kerja penerima alert dan pesan Telegram.

### 4.3.2 Workflow 2: Pengendalian IP Manual

Adapun susunan node pada workflow 2 ditunjukkan pada Gambar 4.39.

![Workflow 2](gambar-bab4/n8n-wf2-canvas.png)

Gambar 4.39. Susunan node workflow 2.

Workflow 2 terdiri atas empat node yang berurutan. Node *Webhook* menerima perintah dari dasbor, node *Edit Fields* menyiapkan parameter, node *HTTP Request* meminta token sesi dari Wazuh API, dan node *HTTP Request1* mengirim perintah Active Response ke agent.

![Webhook workflow 2](gambar-bab4/n8n-wf2-webhook.png)

Gambar 4.40. Konfigurasi node *Webhook* pada workflow 2.

Node *Webhook* menerima permintaan pada jalur saladinshop-ip-control dengan autentikasi *Header Auth*, sehingga hanya backend aplikasi yang mengetahui token yang dapat meminta blokir atau buka blokir. Pengaturan *Respond: When Last Node Finishes* membuat dasbor menerima jawaban setelah perintah selesai dikirim ke Wazuh, bukan sebelumnya.

![Edit Fields workflow 2](gambar-bab4/n8n-wf2-editfields.png)

Gambar 4.41. Pemetaan parameter pada node *Edit Fields* workflow 2.

Node *Edit Fields* menyiapkan empat parameter, yaitu `action` (block atau unblock, yang diubah ke huruf kecil), `ip_address`, `actor` (dengan nilai bawaan admin:n8n), dan `alert_id`. Apabila `alert_id` tidak dikirim, nomor eksekusi n8n akan dipakai sebagai referensi agar setiap perintah tetap dapat ditelusuri.

![HTTP Request autentikasi](gambar-bab4/n8n-wf2-http-auth.png)

Gambar 4.42. Permintaan token pada node *HTTP Request*.

Node *HTTP Request* mengirim POST ke `/security/user/authenticate` pada Wazuh API di alamat Tailscale EC2 Wazuh port 55000 (alamat IP disamarkan pada gambar). Permintaan ini menggunakan *Basic Auth* dengan akun API Wazuh dan menghasilkan token sesi (JWT). Opsi *Ignore SSL Issues* diaktifkan karena Wazuh API menggunakan sertifikat yang ditandatangani sendiri. Lalu lintasnya tetap terenkripsi oleh terowongan Tailscale, tetapi identitas sertifikat server tidak diverifikasi, dan hal ini dicatat sebagai keterbatasan.

![HTTP Request1 Active Response](gambar-bab4/n8n-wf2-http-ar.png)

Gambar 4.43. Pengiriman perintah Active Response pada node *HTTP Request1*.

Node *HTTP Request1* mengirim PUT ke `/active-response` pada Wazuh API. Parameter `agents_list` menentukan agent tujuan, yaitu agent EC2 aplikasi, dan token dari node sebelumnya dikirim pada header `Authorization: Bearer`.

![HTTP Request1 body](gambar-bab4/n8n-wf2-http-ar-body.png)

Gambar 4.44. Isi perintah Active Response.

Isi permintaan tersebut memanggil perintah `!saladinshop-ip-control.py` dengan argumen berupa aksi, IP, aktor, dan `alert_id` dari node *Edit Fields*. Tanda seru membuat Wazuh menjalankan skrip secara langsung tanpa bergantung pada nama perintah yang terikat pada nilai *timeout*. Cara ini dipakai setelah perintah buka blokir dari dasbor sempat gagal dengan error 1652 (Tabel 4.5 nomor 5).

Alur kerja pengendalian IP manual saat menangani satu perintah ditunjukkan pada Gambar 4.45. Administrator menekan tombol *Unblock* untuk IP 114.10.79.49 pada 30 November 2026 pukul 19.02, yaitu sekitar sembilan menit setelah IP tersebut diblokir otomatis akibat percobaan pada Gambar 4.27. Workflow 2 berjalan pada eksekusi #480 pukul 19.02.53 dan selesai dalam 494 milidetik (panel a). Node *HTTP Request* memperoleh token dari Wazuh API, lalu node *HTTP Request1* mengirim PUT ke `/active-response`. Wazuh menjawab *AR command was sent to all agents* dengan `total_affected_items` bernilai 1 untuk agent 001 dan tanpa kegagalan (panel b). Token sesi pada panel masukan disamarkan. Agent kemudian menjalankan skrip dan mencatat status *unblocked*. Dua detik kemudian, catatan tersebut tiba di workflow 1 sebagai rule 120000 pada eksekusi #481 pukul 19.02.55 dan diteruskan ke node *Sync IP Response to Dashboard* (panel c). Halaman IP Response lalu menampilkan pesan *IP 114.10.79.49 berhasil dibuka kembali*, dengan daftar IP terblokir yang kosong, dan riwayat yang memuat baris UNBLOCK - UNBLOCKED oleh admin (panel d). Adapun baris blokir sebelumnya bertanda *Dibuka 30 Nov 2026, 19.02*, yang menunjukkan bahwa perbaikan pada Tabel 4.5 nomor 16 telah berjalan.

![Eksekusi workflow 2](gambar-bab4/n8n-wf2-eksekusi.png)

(a) Eksekusi workflow 2.

![Keluaran PUT](gambar-bab4/n8n-wf2-put-output.png)

(b) Konfigurasi dan keluaran node PUT.

![Eksekusi cabang hasil tindakan](gambar-bab4/n8n-wf1-eksekusi-sync.png)

(c) Eksekusi workflow 1 melalui keluaran *Hasil Tindakan* ke *Sync IP Response to Dashboard*.

![Riwayat IP Response](gambar-bab4/ip-response-unblock.png)

(d) Halaman IP Response setelah buka blokir.

Gambar 4.45. Penelusuran satu perintah manual dari dasbor sampai agent.

### 4.3.3 Autentikasi Antarkomponen

Adapun kunci autentikasi yang menghubungkan Wazuh, n8n, aplikasi, dan Telegram sesuai rancangan pada Tabel 3.14 ditunjukkan pada Gambar 4.46.

![Kredensial Wazuh Manager](gambar-bab4/n8n-cred-wazuh-manager.png)

(a) Kredensial *Header Auth* "Wazuh Manager" pada workflow 1.

![Kredensial workflow 2](gambar-bab4/n8n-cred-ip-control.png)

(b) Kredensial *Header Auth* pada node *Webhook* workflow 2.

![Kredensial sinkronisasi](gambar-bab4/n8n-cred-automation.png)

(c) Kredensial *Header Auth* "SALADINSHOP App Automation" pada node *Sync IP Response to Dashboard*.

![Kredensial Telegram](gambar-bab4/n8n-cred-telegram.png)

(d) Kredensial bot Telegram.

![Variabel .env](gambar-bab4/env-variabel.png)

(e) Nama variabel pada `.env` aplikasi dengan nilai disamarkan.

![Webhook tanpa token](gambar-bab4/webhook-tanpa-token-403.png)

(f) Permintaan ke *webhook* wazuh-alert tanpa header `X-Wazuh-Token` ditolak 403.

Gambar 4.46. Kunci autentikasi antarkomponen.

Kredensial "Wazuh Manager" bertipe *Header Auth* dengan nama header `X-Wazuh-Token`. Nilainya disembunyikan oleh n8n dan harus sama dengan `<api_key>` pada blok `<integration>` (Gambar 4.30). Kredensial pada panel (b) menggunakan header `X-Admin-Control-Token`, yang nilainya harus sama dengan `N8N_IP_CONTROL_WEBHOOK_TOKEN` pada `.env` aplikasi. Kredensial pada panel (c) menggunakan header `X-Security-Automation-Token`, yang nilainya harus sama dengan `SECURITY_AUTOMATION_TOKEN`. Adapun panel (d) menunjukkan bahwa token bot Telegram telah diterima oleh Telegram Bot API (*Connection tested successfully*).

Nilai setiap kunci disembunyikan oleh n8n dan tidak dapat dibaca kembali dari antarmuka. Oleh karena itu, kesesuaian kunci di kedua sisi dibuktikan dari perilaku sistem, bukan dari nilainya. Secara positif, eksekusi workflow 1 tercatat setiap kali Wazuh mengirim alert, perintah dari dasbor menjalankan workflow 2, dan hasil tindakan muncul di dasbor. Secara negatif, permintaan ke *webhook* tanpa header yang benar akan ditolak sebelum workflow berjalan. Pada panel (f), permintaan `curl` tanggal 29 November 2026 pukul 17.45.42 GMT tanpa header `X-Wazuh-Token` dijawab `HTTP/1.1 403 Forbidden` dengan pesan *Authorization data is wrong!*, dan tidak ada eksekusi baru yang tercatat pada workflow 1. Dengan demikian, hanya pengirim yang memegang token yang sama dengan Wazuh Manager yang dapat memicu workflow. Panel (e) dihasilkan menggunakan perintah `sed -E 's/=.+/=<disamarkan>/'` yang mengganti setiap nilai dengan teks `<disamarkan>`. Daftar variabel pada `.env` aplikasi memuat `DATABASE_URL`, `MIDTRANS_IS_PRODUCTION`, `MIDTRANS_SERVER_KEY`, `N8N_IP_CONTROL_WEBHOOK_URL`, `N8N_IP_CONTROL_WEBHOOK_TOKEN`, dan `SECURITY_AUTOMATION_TOKEN`. Adapun nilai variabel tersebut tidak ditampilkan karena berisi alamat basis data, kata sandi, dan token.

## 4.4 Hasil Implementasi Dasbor Administrator

Dasbor administrator dibangun sesuai dengan rancangan pada Gambar 3.6 sampai Gambar 3.9. Halaman Security Events pada Gambar 4.47 menampilkan kejadian keamanan beserta nomor rule yang dipetakan.

![Security Events](gambar-bab4/dasbor-security-events.png)

Gambar 4.47. Halaman Security Events.

Baris teratas pada Gambar 4.47 merupakan kejadian `sql_injection_attempt` dari percobaan pada Gambar 4.27, lengkap dengan rule 110100, IP penyerang, *endpoint*, potongan *payload*, kode HTTP 400, dan waktu 30 November 2026 pukul 18.53. Adapun baris kedua, yaitu `device_banned` dengan rule 111100 dan kode 403, merupakan pembatasan perangkat yang dijatuhkan aplikasi pada saat yang sama. Nomor rule pada kolom *Rule Wazuh* berasal dari pemetaan jenis kejadian ke rule di aplikasi, sehingga administrator dapat mencocokkan kejadian dengan alert Wazuh tanpa perlu membuka Wazuh Dashboard.

Halaman IP Response pada Gambar 4.48 menampilkan IP yang sedang diblokir beserta mode, masa berlaku, dan riwayat tindakannya. Halaman tersebut ditunjukkan pada Gambar 4.48.

![IP Response](gambar-bab4/dasbor-ip-response.png)

Gambar 4.48. Halaman IP Response.

IP 114.10.79.49 tampil pada daftar *IP Sedang Terblokir* dengan mode *Sementara*, sisa waktu 24 menit 20 detik, dan batas akhir pukul 19.23, yaitu 30 menit setelah blokir pukul 18.53. Kolom *Sumber/Aktor* bernilai `wazuh:auto`, yang berarti blokir dijalankan oleh Active Response tanpa campur tangan administrator. Riwayat juga memuat siklus sebelumnya pada IP 114.10.78.41, termasuk pembukaan otomatis oleh `wazuh:auto-expire` setelah 30 menit dan pembukaan manual oleh admin. Adapun angka 12 pada kartu *Menunggu Konfirmasi* dan angka 4 pada *Kegagalan Terbaru* berasal dari tahap pengembangan, ketika perintah buka blokir dari dasbor belum mendapat konfirmasi dari agent atau statusnya belum dikenali dasbor (Tabel 4.5 nomor 5 dan 14). Catatan tersebut sengaja tidak dihapus dari riwayat sebagai jejak audit, dan angkanya tidak bertambah lagi setelah perbaikan diterapkan.

Dibandingkan dengan rancangan pada Gambar 3.7, susunan halaman ini sama, yaitu tiga kartu ringkasan (*IP Terblokir*, *Menunggu Konfirmasi*, dan *Kegagalan Terbaru*), formulir *Blokir IP Manual*, daftar *IP Sedang Terblokir* dengan tombol *Unblock*, serta *Riwayat Respons*. Perbedaannya, kolom aktor dan alasan dipisah, kolom waktu ditambahkan, dan masa berlaku ditampilkan sebagai hitung mundur beserta jam berakhirnya. Baris blokir yang sudah dibuka juga diberi keterangan waktu pembukaannya. Menu samping terlihat lebih lengkap daripada rancangan, karena portal admin sekaligus dipakai untuk mengelola produk, pesanan, dan pembayaran.

Halaman Device & Akun Ban pada Gambar 4.49 menampilkan perangkat dan akun yang sedang dibatasi, referensi perangkat, masa berlaku, serta penanda apabila perangkat kembali dari IP yang berbeda.

Halaman tersebut beserta dampaknya pada browser penguji ditunjukkan pada Gambar 4.49.

![Device & Akun Ban](gambar-bab4/dasbor-device-ban.png)

(a) Halaman Device & Akun Ban.

![Respons 403 perangkat](gambar-bab4/uji-perangkat-403.png)

(b) Browser penguji setelah IP dibuka, sedangkan perangkat masih dibatasi.

Gambar 4.49. Halaman Device & Akun Ban dan dampaknya pada browser penguji.

Pada panel (a), perangkat dengan referensi 4c3c55f2424a dibatasi karena `sql_injection_attempt` dari IP awal 114.10.79.49, dengan sisa waktu 21 menit 36 detik. Kolom *IP Terakhir Ditolak* masih kosong dan kolom *Ditolak* bernilai 0 karena perangkat belum kembali dari IP lain. Riwayat memuat pembatasan sebelumnya, termasuk terhadap pemindai otomatis dari internet pada 29 November 2026. Adapun panel (b) diambil pukul 19.06, setelah IP 114.10.79.49 dibuka pada Gambar 4.45 tetapi pembatasan perangkatnya belum dibuka. Browser penguji tetap ditolak dengan kode 403 dan pesan *Akses perangkat ini dibatasi sementara karena aktivitas mencurigakan*, kali ini oleh *middleware* aplikasi, bukan oleh Nginx. Dengan demikian, blokir IP dan pembatasan perangkat merupakan dua lapis yang terpisah, sehingga membuka salah satunya tidak otomatis membuka yang lain. Karena perangkat kembali dari IP yang sama dengan IP awal, penolakan ini tidak memicu rule 111102 dan IP tidak diblokir ulang, sesuai perbaikan pada Tabel 4.5 nomor 15.

Halaman Laporan Efektivitas menyajikan hasil pengujian sesuai dengan rancangan pada Gambar 3.9. Setiap percobaan dicatat dengan menekan tombol *Mulai* tepat sebelum serangan atau skenario normal dijalankan. Percobaan serangan ditutup secara otomatis pada waktu alert sasaran tercatat, sedangkan skenario normal dan serangan yang belum terdeteksi ditutup menggunakan tombol *Selesai* setelah langkah terakhir. Penutupan otomatis ini ditambahkan sebelum pengujian S03 sampai S10, sehingga S01 dan S02 masih ditutup secara manual. Untuk setiap percobaan serangan, aplikasi mencari alert dengan rule sasaran skenario (Tabel 3.18) dari IP penguji di antara kedua waktu tersebut, sedangkan untuk SN setiap alert dari IP penguji diperhitungkan, termasuk alert *webhook* dari IP Midtrans, ditambah 120 detik untuk alert dan blokir yang datang terlambat. Alert diambil dari catatan node *Record Alert to Dashboard*, sedangkan blokir diambil dari riwayat IP Response yang berstatus *blocked*. Percobaan serangan yang memiliki alert sasaran dinilai TP dan yang tidak memiliki alert dinilai FN, sedangkan ulangan SN dinilai FP apabila memunculkan alert dan dinilai TN apabila tidak.

Waktu deteksi dihitung dari waktu kejadian pada log aplikasi sampai waktu alert Wazuh. Khusus untuk S02, yang alertnya berasal dari FIM, waktu awalnya adalah saat tombol *Mulai* ditekan. Waktu respons dihitung dari waktu alert sampai blokir terkonfirmasi di dasbor, sedangkan latensi notifikasi dihitung dari waktu alert sampai n8n melaporkan pesan Telegram terkirim. Kesesuaian dasbor diisi oleh administrator dengan tombol *Ya* atau *Tidak* setelah mencocokkan dasbor dengan keadaan server. Setiap persentase ditampilkan bersama pembilang dan penyebutnya, dan seluruh percobaan dapat diekspor ke CSV sebagai lampiran. Halaman tersebut ditunjukkan pada Gambar 4.50.

![Kartu metrik Laporan Efektivitas](gambar-bab4/dasbor-laporan-efektivitas-kartu.png)

(a) Kartu ringkasan metrik versi V1 yang menampilkan *detection rate* 100% (100/100), *precision* 100%, *false positive rate* 0% (0/10), *notification success* 100% (100/100), *blocking success* 100% (90/90), MTTD rata-rata 1,769 detik (median 0,649 detik), dan MTTR rata-rata 2,353 detik (median 2,398 detik).

![Rekap per skenario Laporan Efektivitas](gambar-bab4/dasbor-laporan-efektivitas-rekap.png)

(b) Tabel rekap per skenario S01 sampai S10 beserta SN dan total pada versi V1, termasuk latensi notifikasi rata-rata 2,360 detik (median 2,109 detik, n = 100).

Gambar 4.50. Halaman Laporan Efektivitas.

## 4.5 Hasil Pemeriksaan Kesiapan dan Uji Pendahuluan

Sebelum pengujian resmi dilakukan, sistem terlebih dahulu diperiksa melalui uji pendahuluan pada 15 September 2026, dengan hasil yang tercatat pada log Active Response `saladinshop-active-response.log`. Uji ini terdiri atas tiga tahap. Pertama, skrip pengendali IP dijalankan langsung terhadap IP uji 8.8.8.8, yang berstatus *blocked* pukul 01.19 WIB dan *unblocked* pukul 01.20 WIB. Kedua, Wazuh memblokir IP penguji 114.10.79.132 secara otomatis dengan aktor `wazuh:auto` pada pukul 02.17 WIB dan 02.37 WIB, masing-masing dari alert yang berbeda, kemudian blokir dibuka melalui API Wazuh pukul 02.50 WIB. Ketiga, perintah blokir dari n8n terhadap IP 8.8.8.8 berstatus *blocked* pukul 03.21 WIB. Dengan demikian, jalur blokir dari skrip, Wazuh, API Wazuh, dan n8n sudah berfungsi sebelum pengujian resmi. Adapun buka blokir otomatis setelah 30 menit oleh `wazuh:auto-expire` dibuktikan pada setiap pengujian resmi, misalnya pada S01 (Tabel 4.6).

Pada 27 September 2026, agent sempat gagal membuka blokir otomatis karena layanan Nginx sedang tidak aktif ketika perintah buka blokir dijalankan. Blokir tersebut kemudian dibuka secara manual pada 30 September. Kejadian ini menunjukkan bahwa waktu kedaluwarsa yang tampil di dasbor hanyalah sebuah jadwal, sehingga keberhasilan pemulihan tetap harus dibuktikan dari log tindakan dan akses sesudahnya.

Selama pengembangan dan uji pendahuluan, ditemukan sejumlah kelemahan yang kemudian diperbaiki. Temuan-temuan tersebut dirangkum pada Tabel 4.5.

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
| 11 | Halaman pendaftaran dan kirim ulang verifikasi membocorkan keberadaan akun | Autentikasi | Pesan dan waktu respons disamakan; pemilik akun diberi tahu melalui email |
| 12 | FIM memantau folder kode secara langsung sehingga setiap *deploy* sah memicu alert | S02 | Cakupan FIM dipersempit ke file yang tidak seharusnya berubah |
| 13 | Aturan keluar app-sg tidak mengizinkan TCP 80, sehingga `apt` gagal menjangkau repositori Ubuntu dan server tidak menerima pembaruan keamanan | Lingkungan | Aturan keluar TCP 80 ditambahkan secara permanen |
| 14 | Skrip blokir mencatat kegagalan dan penolakan sebagai `error`, sedangkan rule 120000 dan API dasbor hanya mengenal `rejected` dan `failed`, sehingga blokir manual terhadap IP pada daftar pengecualian tetap tampil *pending* di dasbor | Lintas skenario | Skrip mencatat `rejected` untuk IP yang ditolak dan `failed` untuk kegagalan; rule 120000 juga meneruskan `already_blocked` dan `already_unblocked` |
| 15 | Event `banned_device_request` (rule 111102) ditulis untuk setiap permintaan dari perangkat yang masih dibatasi, termasuk dari IP yang sama, sehingga IP yang baru dibuka administrator langsung diblokir lagi | Lintas skenario | Event hanya ditulis apabila IP berbeda dari IP saat perangkat dibatasi; perangkat dari IP yang sama tetap ditolak 403 oleh aplikasi tanpa memblokir ulang IP-nya |
| 16 | Riwayat IP Response tetap menghitung mundur masa blokir walaupun IP sudah dibuka | Dasbor | Baris blokir yang sudah dibuka menampilkan waktu pembukaannya |
| 17 | Perubahan konfigurasi Nginx melalui symlink di `sites-enabled` tidak menghasilkan alert, karena *whodata* melaporkan path symlink yang atributnya tidak berubah, sedangkan perubahan yang sama pada file asli di `sites-available` langsung terdeteksi | S02 | Prosedur uji mengubah file asli; celah melalui symlink dicatat sebagai batasan FIM |
| 18 | API pencatat alert menolak nomor pesan Telegram yang dikirim n8n sebagai angka (HTTP 400), sehingga alert yang sudah terkirim ke Telegram tidak tercatat pada Laporan Efektivitas | Lintas skenario | API mengubah nilai angka menjadi teks sebelum validasi, dan eksekusi n8n yang gagal dijalankan ulang |
| 19 | Pesan Telegram alert XSS gagal terkirim karena alamat target berisi `<script>` dibaca Telegram sebagai tag HTML yang tidak dikenal, sehingga alert tercatat dengan status Telegram gagal | S08 | Karakter `<`, `>`, dan `&` pada deskripsi dan target di-*escape* pada node Telegram n8n sebelum pesan dikirim |
| 20 | *Cookie* `sv_did` terpasang tanpa atribut `Secure`, karena header `X-Forwarded-Proto` dikirim dua kali, yaitu oleh `proxy_params` bawaan Nginx di Ubuntu dan oleh konfigurasi situs, sehingga aplikasi menerima nilai `https, https` dan pemeriksaan yang mencocokkan `https` secara persis gagal | Lintas skenario | *Middleware* memakai protokol yang sudah diurai Next.js (`nextUrl.protocol`) sebagai cadangan, sehingga *cookie* kini memuat `Secure` (Gambar 4.51a) |

Adapun setelah seluruh perbaikan diterapkan, konfigurasi dibekukan sebagai versi eksperimen V1 pada 11 Desember 2026, dengan *commit* aplikasi `32bed28` dan berkas rule `saladinshop_rules.xml` bernilai *hash* SHA-256 berawalan `fc88e11b988d` pada Wazuh 4.14.7. Perubahan setelah pengujian resmi terakhir (S01) hanya perbaikan temuan nomor 20, yang tidak mengubah logika deteksi maupun respons.

## 4.6 Hasil Pengujian Skenario

Setiap skenario diuji dengan mengikuti prosedur pada Subbab 3.2.5. Hasil dari setiap skenario disajikan dalam urutan yang sama, yaitu tujuan dan kondisi awal, pelaksanaan, hasil, rekap ulangan, serta pembahasan. Setelah sepuluh skenario serangan, disajikan hasil skenario normal (SN), kemudian hasil pengujian seluruh skenario pada kondisi Wazuh nonaktif. Durasi blokir kebijakan 1.800 detik (30 menit) beserta pemulihan otomatisnya dibuktikan secara penuh pada percobaan pertama setiap skenario (5 sampai 11 Desember 2026). Khusus pada percobaan ulangan ke-2 sampai ke-10 (15 sampai 16 Desember 2026), parameter `<timeout>` pada `/var/ossec/etc/ossec.conf` disesuaikan sementara menjadi 60 detik tanpa mengubah berkas rule `saladinshop_rules.xml` maupun alur deteksi dan penegakan blokir, agar 100 percobaan dapat dieksekusi secara efisien tanpa menunggu 30 menit antarulangan, lalu dikembalikan ke 1.800 detik setelah pengujian selesai.

Pada skenario yang dilakukan dari browser, perangkat penyerang dikenali melalui *cookie* `sv_did` (Subbab 3.2.3). *Cookie* ini diterbitkan oleh *middleware* pada respons pertama kepada setiap klien yang belum membawanya, lalu dikirim kembali oleh browser pada setiap permintaan berikutnya, sehingga perangkat tetap dikenali walaupun IP-nya berganti. Isi *cookie* berupa UUID acak beserta tanda tangan HMAC-SHA256, sedangkan log dan dasbor hanya menampilkan `device_ref`, yaitu 12 karakter pertama dari *hash* SHA-256, misalnya `ff5cebc7e630` untuk Firefox penguji. Karena *cookie* juga diterbitkan kepada klien yang tidak menyimpannya, seperti curl, pembatasan perangkat akibat serangan dari skrip tetap tercatat di dasbor tetapi tidak pernah berlaku, karena permintaan berikutnya datang tanpa *cookie* dan dianggap sebagai perangkat baru. Selain perangkat, akun pelanggan dikenali melalui *cookie* `customer_session_token` yang hanya ada setelah pelanggan login dan menjadi dasar pembatasan akun, sedangkan IP tidak dibawa oleh browser melainkan dibaca Nginx dari koneksi. Penjelasan ini berlaku untuk seluruh skenario sehingga tidak diulang pada setiap subbab.

Identitas yang dibawa browser penguji serta pencocokannya pada log server ditunjukkan pada Gambar 4.51. Agar keterkaitan nilai antarpanel tetap dapat diverifikasi tanpa membuka nilai utuhnya, separuh awal UUID `sv_did` dibiarkan terlihat sedangkan separuh akhir UUID dan seluruh tanda tangan HMAC disamarkan. Pada Firefox yang sedang login, tersimpan *cookie* `sv_did` berawalan `9c555ff2-2ad6-490e-...` dan `customer_session_token`, keduanya `HttpOnly` dan `Secure` dengan `SameSite=Lax` (Gambar 4.51a). Adapun *cookie* `g_state` berasal dari layanan masuk dengan Google dan tidak digunakan oleh sistem keamanan. Nilai `sv_did` berawalan `9c555ff2-2ad6-490e-...` tersebut cocok dengan catatan lokal dan ikut terkirim pada header `Cookie` di setiap permintaan Firefox ke situs (Gambar 4.51b). Sebaliknya, Chromium pada komputer yang sama menyimpan `sv_did` berawalan `f282a50b-02c5-47d8-...` (Gambar 4.51c) dan membawa *cookie* tersebut pada header `Cookie` permintaannya sendiri (Gambar 4.51d).

Untuk membuktikan bahwa `device_ref` yang dicatat server benar-benar berasal dari *cookie* `sv_did` kedua browser tersebut, peneliti menghitung *hash* SHA-256 atas teks `ref:` yang diikuti bagian UUID sebelum tanda titik secara lokal di Kali Linux (Gambar 4.51e). Hasil perhitungan menunjukkan `device_ref` `c9f2f50d42de` untuk Firefox (`9c555ff2-2ad6-490e-...`) dan `34de59d41654` untuk Chromium (`f282a50b-02c5-47d8-...`). Selanjutnya, kedua browser melakukan satu kali percobaan masuk yang gagal (`user_login_failed`, kode HTTP 401, rule 110300 tanpa pemblokiran IP) pada 11 Desember 2026 pukul 14.45 WIB dari IP penguji 114.10.78.91. Keluaran `security_events.log` pada EC2 App (Gambar 4.51f) memperlihatkan kedua kejadian tercatat dari IP yang sama, yaitu 114.10.78.91, tetapi membawa `device_ref` yang cocok dengan perhitungan lokal masing-masing, yaitu `34de59d41654` untuk Chromium (`req-mxioli9f-c85hp`) dan `c9f2f50d42de` untuk Firefox (`req-mxiom097-brkgo`). Perbedaan `device_ref` Firefox pada pembuktian ini (`c9f2f50d42de`) dibandingkan pengujian S01 (`ff5cebc7e630`) terjadi karena *cookie* `sv_did` pada Firefox sempat dihapus saat verifikasi perbaikan atribut `Secure` (temuan nomor 20 pada Tabel 4.5).

Mekanisme ini menjelaskan perilaku pembatasan akses setelah serangan terjadi. Apabila suatu skenario memicu pemblokiran IP dan pembatasan perangkat sekaligus, browser yang sama tetap ditolak dengan kode 403 oleh *middleware* (rule 111102) meskipun penyerang mengaktifkan VPN atau berganti jaringan Wi-Fi, karena pergantian jaringan hanya mengubah IP sementara browser tersebut tetap mengirim *cookie* `sv_did` yang sama. Dengan demikian, sebelum masa pembatasan 30 menit berakhir, situs hanya dapat diakses kembali apabila penguji mengganti jaringan sekaligus menggunakan browser lain yang memiliki penyimpanan *cookie* berbeda.

![Cookie Firefox](gambar-bab4/identitas-firefox-cookie.png)

(a) Firefox (Developer Tools → Storage → Cookies): *cookie* `sv_did` berawalan `9c555ff2-2ad6-490e-...` dan `customer_session_token` beserta atributnya, keduanya `HttpOnly` dan `Secure`; separuh akhir `sv_did`, tanda tangan HMAC, *cookie* lain, dan IP Tailscale disamarkan.

![Header Cookie Firefox](gambar-bab4/identitas-firefox-header.png)

(b) Header `Cookie` pada permintaan halaman utama di Firefox (2.28 waktu Kali, setara 14.28 WIB) membawa `sv_did` berawalan `9c555ff2-2ad6-490e-...` yang cocok dengan catatan *notepad* di sebelah kiri; bagian sensitif selebihnya disamarkan.

![Cookie Chromium](gambar-bab4/identitas-chromium-cookie.png)

(c) Chromium (Developer Tools → Application → Cookies) menyimpan `sv_did` berawalan `f282a50b-02c5-47d8-...` yang berbeda dari Firefox, dengan atribut `HttpOnly` dan `Secure` yang sama; bagian sensitif selebihnya disamarkan.

![Header Cookie Chromium](gambar-bab4/identitas-chromium-header.png)

(d) Header `Cookie` pada permintaan `/account` di Chromium (2.27 waktu Kali, setara 14.27 WIB) membawa `sv_did` berawalan `f282a50b-02c5-47d8-...` yang cocok dengan catatan *notepad* di sebelah kiri; email pribadi, *cookie* lain, dan IP Tailscale disamarkan.

![Perhitungan device_ref di Kali Linux](gambar-bab4/identitas-hash-kali.png)

(e) Perhitungan *hash* SHA-256 lokal atas `ref:<UUID>` di Kali Linux menghasilkan `device_ref` `c9f2f50d42de` untuk Firefox (`9c555ff2-2ad6-490e-...`) dan `34de59d41654` untuk Chromium (`f282a50b-02c5-47d8-...`); separuh akhir UUID disamarkan.

![Pencocokan device_ref di log server](gambar-bab4/identitas-log-server.png)

(f) Keluaran `security_events.log` di EC2 App pada 11 Desember 2026 pukul 07.45 UTC (14.45 WIB) mencatat IP penguji 114.10.78.91 dengan `device_ref` `34de59d41654` untuk Chromium dan `c9f2f50d42de` untuk Firefox.

Gambar 4.51. Identitas yang dibawa browser penguji dan pencocokannya dengan log server.

### 4.6.1 S01 SQL Injection

#### a. Tujuan dan kondisi awal

Pengujian ini bertujuan untuk memeriksa apakah sistem menolak masukan berpola SQL, mendeteksinya, memblokir sumbernya, serta tetap mengenali penyerang setelah IP-nya berganti. Sebelum pengujian dimulai, dipastikan bahwa IP dan perangkat penguji tidak sedang diblokir.

#### b. Pelaksanaan

Dari IP uji, penguji membuka halaman utama dengan Firefox sehingga *cookie* perangkat terpasang, lalu membuka alamat `/products?q=1 UNION SELECT password FROM users`. Setelah diblokir, penguji membuka halaman toko dari IP yang sama tanpa VPN, dari browser yang sama melalui VPN, serta dari browser lain (Chromium) melalui VPN lokasi berbeda.

#### c. Hasil

Pada uji pendahuluan 25 November 2026, aplikasi mencatat `sql_injection_attempt`, membatasi perangkat, dan tetap menolak browser yang sama setelah IP-nya berganti melalui VPN. Adapun hasil pengujian resmi ditunjukkan pada Tabel 4.6 dan Gambar 4.52.

Tabel 4.6. Hasil pengujian S01.

| Tahap | Hasil yang diharapkan | Hasil teramati |
|---|---|---|
| Masukan SQL pada URL | Ditolak 400; rule 110100; Telegram; Active Response memblokir IP | Sesuai; pada 11 Desember 2026 pukul 10.45 WIB permintaan dari IP penguji 114.10.78.65 dijawab 400 "Malicious or invalid request query parameters detected"; kejadian `sql_injection_attempt` tercatat dengan rule 110100; notifikasi Telegram alert 110100 muncul pada layar penguji; Laporan Efektivitas menilai percobaan sebagai TP dengan waktu deteksi 0,513 detik dan waktu blokir 2,348 detik; IP penguji tercatat di IP Response oleh `wazuh-active-response` pukul 10.45 sampai 11.15 WIB |
| Pembatasan perangkat | Perangkat dibatasi 30 menit (rule 111100) | Sesuai; aplikasi mencatat `device_banned` (rule 111100) pukul 10.45 WIB; Device & Account Ban menampilkan perangkat `ff5cebc7e630` dengan pemicu `sql_injection_attempt`, berlaku pukul 10.45 sampai 11.15 WIB (30 menit) walaupun perangkat tercatat sebagai pelanggaran ke-7; tidak ada pembatasan akun karena penguji tidak login |
| Akses penguji berikutnya | Ditolak 403 oleh Nginx | Sesuai; pukul 10.46 WIB, dengan VPN dimatikan sehingga kembali memakai IP penguji, Firefox dijawab halaman "403 Forbidden" dari Nginx |
| Browser sama dengan VPN | Ditolak 403 oleh *middleware*; rule 111102; IP baru ikut diblokir | Sesuai; melalui VPN lokasi Singapura (IP 91.242.241.58), Firefox yang sama dijawab 403 dengan pesan "Akses perangkat ini dibatasi sementara karena aktivitas mencurigakan."; kejadian `banned_device_request` (rule 111102) tercatat pukul 10.47 WIB, notifikasi Telegram alert 111102 muncul, IP VPN tersebut ikut diblokir pukul 10.47 sampai 11.17 WIB, dan Device & Account Ban menandai "IP berubah – kemungkinan VPN" |
| Browser lain melalui VPN | Situs dapat dibuka karena IP dan perangkatnya berbeda | Sesuai; pukul 10.47 WIB halaman toko dapat dibuka dari Chromium melalui VPN lokasi Amsterdam |
| Pemulihan blokir IP dan perangkat | Blokir kedua IP dan pembatasan perangkat berakhir otomatis setelah 30 menit | Sesuai; `wazuh:auto-expire` membuka blokir IP 114.10.78.65 pukul 11.15 WIB dan IP 91.242.241.58 pukul 11.17 WIB, sehingga daftar IP sedang terblokir kosong; pembatasan perangkat `ff5cebc7e630` berstatus *Berakhir* pukul 11.15 WIB tanpa tindakan administrator |

![URL SQL injection S01](gambar-bab4/s01-url.png)

(a) Alamat halaman produk berisi *payload* SQL diketik pada Firefox penguji; jam sistem Kali 22.45 (UTC−5) setara dengan 10.45 WIB; IP Tailscale disamarkan.

![Respons 400 S01](gambar-bab4/s01-respons.png)

(b) Permintaan dijawab 400, dan notifikasi Telegram alert 110100 muncul.

![Laporan Efektivitas S01](gambar-bab4/s01-laporan.png)

(c) Laporan Efektivitas menilai percobaan TP dengan waktu deteksi 0,513 detik dan waktu blokir 2,348 detik.

![Security Events S01](gambar-bab4/s01-security-events.png)

(d) Security Events: `sql_injection_attempt` (rule 110100, kode 400) dan `device_banned` (rule 111100) pukul 10.45 WIB, serta `banned_device_request` (rule 111102) dari IP VPN pukul 10.47 WIB.

![IP Response S01](gambar-bab4/s01-ip-response.png)

(e) IP penguji dan IP VPN terblokir otomatis oleh Wazuh Active Response, masing-masing 30 menit.

![Device & Account Ban S01](gambar-bab4/s01-device-ban.png)

(f) Perangkat penguji dibatasi 30 menit dengan pemicu `sql_injection_attempt` dan ditandai berganti IP; perangkat tercatat sebagai pelanggaran ke-7 tetapi masa pembatasannya tetap 30 menit.

![Nginx 403 S01](gambar-bab4/s01-nginx-403.png)

(g) Tanpa VPN, akses penguji ditolak halaman "403 Forbidden" dari Nginx pukul 22.46 waktu Kali (10.46 WIB).

![Browser sama melalui VPN S01](gambar-bab4/s01-vpn-sama.png)

(h) Firefox yang sama melalui VPN lokasi Singapura tetap ditolak 403 oleh aplikasi karena perangkat dibatasi, dan notifikasi Telegram alert 111102 muncul.

![Browser lain melalui VPN S01](gambar-bab4/s01-vpn-lain.png)

(i) Halaman toko dapat dibuka dari Chromium melalui VPN lokasi Amsterdam pukul 22.47 waktu Kali (10.47 WIB).

![Unblock otomatis IP S01](gambar-bab4/s01-unblock-ip.png)

(j) Blokir IP penguji dibuka otomatis oleh `wazuh:auto-expire` pukul 11.15 WIB dan blokir IP VPN pukul 11.17 WIB.

![Pembatasan perangkat berakhir S01](gambar-bab4/s01-unblock-device.png)

(k) Pembatasan perangkat `ff5cebc7e630` berstatus *Berakhir* pukul 11.15 WIB, 30 menit setelah dibuat; baris di atasnya berasal dari pemindai otomatis di internet, di luar pengujian.

Gambar 4.52. Bukti deteksi dan respons S01.

#### d. Rekap ulangan

Hasil dari sepuluh ulangan ditunjukkan pada Tabel 4.7.

Tabel 4.7. Rekap ulangan S01.

| Ukuran | Hasil |
|---|---|
| Percobaan serangan yang terdeteksi (TP/serangan) | 10/10 (100%) |
| Notifikasi Telegram diterima | 10/10 (100%) |
| Blokir IP terverifikasi di Nginx | 10/10 (100%) |
| Median waktu deteksi dan waktu blokir | 0,703 detik (rata-rata 0,754 detik) dan 1,865 detik (rata-rata 1,878 detik) |

#### e. Pembahasan

Akar masalah dari SQL injection adalah tercampurnya data dengan perintah SQL. Pada sistem ini, pencegahan utama dilakukan oleh Prisma yang menggunakan *query* terparameter, sehingga masukan selalu diperlakukan sebagai data. Adapun deteksi pola pada *middleware* berfungsi sebagai lapisan pemantauan, yaitu percobaan ditolak dan dicatat, Wazuh Manager memutuskan blokir melalui rule 110100, agent menuliskan aturan `deny`, dan Nginx menolak permintaan berikutnya. Jika dilihat dari lapisan OSI, serangan beserta penolakannya terjadi pada lapisan aplikasi, sedangkan blokir IP bekerja pada lapisan jaringan (Tabel 3.21). Baris browser sama dengan VPN pada Tabel 4.6 membuktikan bahwa pergantian IP melalui VPN tidak membebaskan penyerang selama ia masih menggunakan browser yang sama. Pada sepuluh ulangan yang tercatat pada 11 dan 15 Desember 2026 (Tabel 4.7), seluruh percobaan terdeteksi oleh rule 110100 (10/10 TP tanpa FN), seluruh notifikasi Telegram diterima (10/10), dan seluruh blokir IP terverifikasi (10/10), dengan rentang waktu deteksi 0,175–1,333 detik serta waktu blokir 0,851–2,824 detik.

### 4.6.2 S02 Web Defacement

#### a. Tujuan dan kondisi awal

Pengujian ini bertujuan untuk memeriksa apakah perubahan file penting oleh penyerang yang telah memperoleh akses ke server dapat terdeteksi, apakah akun yang digunakan dapat dikenali, dan apakah administrator menerima notifikasi. Sebelum pengujian, dibuat akun uji pengelola2 dengan kunci SSH sendiri dan hak `sudo` pada EC2 aplikasi untuk mensimulasikan akses penyerang, sehingga perubahan yang dilakukannya dapat dibedakan dari perubahan oleh administrator yang menggunakan akun ubuntu. Keberadaan akun tersebut ditunjukkan pada Gambar 4.53a. FIM berjalan dalam mode *whodata* dengan cakupan sesuai Tabel 3.17, dan salinan cadangan dari file yang akan diubah disimpan di luar folder yang dipantau.

#### b. Pelaksanaan

Penguji berperan sebagai penyerang dan masuk ke EC2 aplikasi melalui SSH sebagai pengelola2. Pada varian pertama (V1), penguji membuat halaman tiruan promosi judi online berupa file `index.html` di laptopnya (Gambar 4.53b), lalu pengelola2 mengunggahnya ke EC2 aplikasi melalui SSH dengan `scp` (Gambar 4.53c), kemudian menambahkan blok `location = /` pada file konfigurasi Nginx `/etc/nginx/sites-available/ecommerce-skripsi` sehingga halaman utama menampilkan halaman tersebut, lalu memuat ulang Nginx. Adapun pada varian kedua (V2), pengelola2 mengganti nilai kunci Midtrans pada `.env` dengan kunci uji milik pelaku. Setelah setiap varian dijalankan, administrator memulihkan file dari cadangan. Pencabutan akses diperagakan satu kali dengan mengunci akun pengelola2, sedangkan pada ulangan lain akun tersebut tetap aktif agar dapat dipakai kembali. Selain itu, administrator menjalankan *deploy* sah dengan `git pull` yang hanya mengubah folder kode sumber untuk memastikan cakupan FIM tidak menimbulkan alert palsu.

#### c. Hasil

Hasil pengujian ditunjukkan pada Tabel 4.8 dan Gambar 4.53.

Tabel 4.8. Hasil pengujian S02.

| Tahap | Hasil yang diharapkan | Hasil teramati |
|---|---|---|
| V1: konfigurasi Nginx diubah dan dimuat ulang | Halaman utama menampilkan halaman tiruan judi online kepada pengunjung | Sesuai; halaman utama menampilkan halaman tiruan SLOTGACOR777 pada 5 Desember 2026 sekitar pukul 22.00 WIB |
| V1: deteksi | Alert 110200 untuk file konfigurasi Nginx; pengguna login pengelola2; Telegram terkirim | Alert 110200 pukul 21.57.17 WIB untuk `/etc/nginx/sites-available/ecommerce-skripsi`; Telegram terkirim pukul 21.57; waktu deteksi 3,322 detik; alert mencatat pengguna login pengelola2, pengguna efektif root, dan proses `/usr/bin/nano` |
| V2: kunci Midtrans pada `.env` diganti | Alert 110200 untuk `.env` dengan pengguna dan proses; isi kunci tidak tercantum di alert; Telegram terkirim | Alert 110200 pukul 22.04.30 WIB untuk `/home/ubuntu/ecommerce-security/.env` dengan pengguna login pengelola2 (UID 1001), pengguna efektif root, dan proses `/usr/bin/nano`; Telegram terkirim pukul 22.04 tanpa isi kunci |
| Pemulihan | File dikembalikan dari cadangan; halaman utama dan pembayaran normal kembali | File dikembalikan oleh administrator; pemulihan konfigurasi Nginx tercatat sebagai alert 110200 pukul 22.01.44 WIB dengan pengguna login ubuntu dan proses `/usr/bin/cp`; halaman utama kembali normal |
| Pencabutan akses | Login SSH pengelola2 ditolak | Sesuai; login SSH pengelola2 ditolak dengan pesan *Your account has expired* |
| *Deploy* sah melalui `git pull` | Tidak ada alert FIM dan tidak ada Telegram | Sesuai; `git pull` pada 5 Desember 2026 pukul 22.24 WIB yang mengubah file naskah di repositori tidak menghasilkan alert FIM maupun Telegram, dan laporan efektivitas menilainya TN |

![Akun pengelola2](gambar-bab4/s02-akun-pengelola2.png)

(a) Akun uji pengelola2 untuk mensimulasikan penyerang, dengan grup `sudo` dan kunci SSH sendiri.

![Pembuatan halaman tiruan](gambar-bab4/s02-v1-buat-halaman.png)

(b) V1: halaman tiruan judi online dibuat sebagai file `index.html` di laptop penguji; semua nama, angka, dan tombol fiktif.

![Pengunggahan halaman tiruan](gambar-bab4/s02-v1-scp.png)

(c) V1: file `index.html` diunggah ke EC2 aplikasi sebagai pengelola2 melalui `scp`; alamat server disamarkan.

![Perubahan konfigurasi Nginx](gambar-bab4/s02-v1-nano.png)

(d) V1: pengelola2 menambahkan blok `location = /` pada konfigurasi Nginx.

![Halaman tiruan judi online](gambar-bab4/s02-v1-halaman-judol.png)

(e) V1: halaman utama toko menampilkan halaman tiruan judi online.

![Telegram V1](gambar-bab4/s02-v1-telegram.png)

(f) V1: notifikasi Telegram alert 110200.

![Perubahan .env](gambar-bab4/s02-v2-env.png)

(g) V2: kunci Midtrans pada `.env` sebelum (atas) dan sesudah (bawah) diubah; nilai kunci disamarkan.

![Telegram V2](gambar-bab4/s02-v2-telegram.png)

(h) V2: notifikasi Telegram alert 110200 untuk `.env`.

![Data whodata V1](gambar-bab4/s02-v1-alert-whodata.png)

(i) Data *whodata* pada alert V1: konfigurasi Nginx diubah oleh pengelola2 dengan `nano`.

![Data whodata V2 dan pemulihan](gambar-bab4/s02-alert-whodata.png)

(j) Data *whodata* pada alert: pemulihan konfigurasi Nginx oleh ubuntu dengan `cp` (atas) dan perubahan `.env` oleh pengelola2 dengan `nano` (bawah).

![Halaman utama setelah pemulihan](gambar-bab4/s02-pulih-halaman.png)

(k) Halaman utama toko setelah konfigurasi Nginx dipulihkan.

Gambar 4.53. Bukti deteksi dan pemulihan S02.

#### d. Rekap ulangan

Rekap sepuluh ulangan S02 ditunjukkan pada Tabel 4.9.

Tabel 4.9. Rekap ulangan S02.

| Ukuran | Hasil |
|---|---|
| Percobaan serangan yang terdeteksi (TP/serangan) | 10/10 (100%) |
| Notifikasi Telegram diterima | 10/10 (100%) |
| Blokir IP terverifikasi di Nginx | Tidak berlaku (kebijakan S02 tanpa blokir IP) |
| Median waktu deteksi dan latensi notifikasi | 8,475 detik (rata-rata 11,905 detik) dan 2,554 detik (rata-rata 2,455 detik) |

#### e. Pembahasan

Pada uji pendahuluan tanggal 1 November 2026, penambahan file uji menghasilkan alert 110201 pukul 16.11.34, dan perubahan isinya menghasilkan alert 110200 pukul 16.12.02, yaitu kurang dari satu detik setelah perubahan dilakukan. Alert tersebut mencatat ukuran file, *hash* sebelum dan sesudah, serta isi perubahannya. Mode *whodata* menambahkan jawaban atas pertanyaan siapa yang mengubah file, yaitu pengguna yang login melalui SSH walaupun perubahan dilakukan dengan `sudo`. Blokir IP tidak digunakan karena perubahan dilakukan melalui SSH, bukan melalui HTTP yang disaring oleh Nginx, sehingga respons yang tepat adalah memulihkan file dan mencabut akses akun yang dipakai penyerang. Adapun varian V2 menunjukkan bahwa *defacement* yang paling merugikan tidak selalu terlihat pada tampilan toko, karena pelanggan tetap dapat berbelanja sementara dananya justru masuk ke akun pelaku. Cakupan FIM sendiri terbatas pada konfigurasi Nginx, `.env`, dan file *deploy* (Tabel 3.17). Penyerang dengan hak `sudo` secara teknis juga dapat mengubah kode sumber di folder `src` yang tidak dipantau, walaupun perubahan tersebut baru berdampak setelah *image* kontainer di-*build* ulang; hal ini dicatat sebagai keterbatasan penelitian. Pada sepuluh ulangan S02 tanggal 5 dan 15 Desember 2026 (Tabel 4.9), seluruh percobaan terdeteksi oleh rule 110200 (10/10 TP) dan seluruh pesan Telegram diterima (10/10). Waktu deteksi S02 lebih besar dibandingkan skenario HTTP (median 8,475 detik, rata-rata 11,905 detik, rentang 3,322–37,085 detik) karena khusus untuk FIM, Laporan Efektivitas menghitung waktu awal sejak tombol *Mulai* ditekan, sehingga jeda penguji saat menyunting dan menyimpan berkas di server ikut tercakup dalam durasi tersebut.

### 4.6.3 S03 Brute Force

#### a. Tujuan dan kondisi awal

Pengujian ini bertujuan untuk memeriksa apakah percobaan kata sandi dengan skrip dari terminal terhadap satu akun dapat dideteksi dan diblokir. Pengujian dilakukan secara terpisah untuk login pelanggan dan login admin.

#### b. Pelaksanaan

Penguji menyiapkan file kamus kata sandi `kamus.txt` yang berisi lima tebakan (Gambar 4.54a), lalu mencobakan setiap baris pada satu email akun uji dari terminal Kali Linux menggunakan perulangan `curl` tanpa token Turnstile (Gambar 4.54b). Sebelum setiap percobaan, penguji memastikan IP publiknya serta memastikan bahwa halaman toko masih dapat dibuka. Setelah IP diblokir, penguji membuka halaman toko dari browser yang sama dan dari VPN dengan IP lain. Di antara percobaan, blokir dibiarkan berakhir dengan sendirinya atau penguji menggunakan IP lain, karena buka blokir manual ketika *timer* blokir masih berjalan membuat blokir berikutnya diabaikan (Tabel 4.5 nomor 6).

#### c. Hasil

Hasil pengujian ditunjukkan pada Tabel 4.10 dan Gambar 4.54.

Tabel 4.10. Hasil pengujian S03.

| Tahap | Hasil yang diharapkan | Hasil teramati |
|---|---|---|
| Tiga permintaan login tanpa token Turnstile ke akun yang sama | Ditolak 403; rule 110306 (admin: 110307); Telegram; Active Response memblokir IP | Sesuai; pada 6 Desember 2026 kelima tebakan dari `kamus.txt` ditolak 403, alert 110306 tercatat pukul 22.19.42 WIB dengan deskripsi *Scripted brute force on one customer account*, Telegram terkirim pukul 22.19, dan Laporan Efektivitas menilai percobaan sebagai TP dengan waktu deteksi 0,080 detik dan waktu blokir 3,298 detik |
| Ban perangkat dan akun | Tidak ada ban perangkat maupun akun, karena skrip tidak menyimpan *cookie* perangkat dan akun yang ditebak milik korban | Sesuai; halaman Device & Account Ban tidak menampilkan entri baru; kejadian `user_login_bot_attempt` tercatat di Security Events dengan rule 110304 dan kode 403 |
| Akses penguji berikutnya | Ditolak 403 oleh Nginx selama 30 menit, lalu pulih otomatis | Sesuai; IP penguji tercatat di IP Response pukul 22.19 WIB dengan masa blokir sampai 22.49 WIB oleh `wazuh-active-response`; pada percobaan pukul 21.36 WIB, halaman login yang dibuka tiga menit setelah blokir dijawab *403 Forbidden* oleh Nginx; blokir dibuka otomatis oleh `wazuh:auto-expire` pukul 22.49 WIB, tepat 30 menit setelah blokir, dan IP Response tidak lagi menampilkan IP yang terblokir |
| Penguji berganti IP melalui VPN pada browser | Situs dapat dibuka kembali karena yang diblokir hanya IP | Sesuai; melalui ekstensi VPN dengan lokasi Amsterdam pukul 21.44 WIB, halaman toko dapat dibuka kembali dari browser penguji |

![File kamus kata sandi](gambar-bab4/s03-v2-kamus.png)

(a) File `kamus.txt` berisi lima tebakan kata sandi.

![Keluaran curl](gambar-bab4/s03-v2-curl.png)

(b) Pemeriksaan IP penguji dan halaman toko (200), lalu kelima tebakan dari `kamus.txt` ditolak 403.

![Telegram S03](gambar-bab4/s03-v2-telegram.png)

(c) Notifikasi Telegram alert 110306 pukul 22.19 WIB.

![Laporan Efektivitas S03](gambar-bab4/s03-v2-laporan.png)

(d) Laporan Efektivitas menilai percobaan TP dengan waktu deteksi 0,080 detik dan waktu blokir 3,298 detik.

![Security Events S03](gambar-bab4/s03-v2-security-events.png)

(e) Lima kejadian `user_login_bot_attempt` (rule 110304, kode 403) dari IP penguji pada Security Events pukul 22.19 WIB.

![IP Response S03](gambar-bab4/s03-v2-ip-response.png)

(f) IP penguji terblokir otomatis oleh Wazuh Active Response pukul 22.19 WIB sampai 22.49 WIB.

![Nginx 403](gambar-bab4/s03-v2-nginx-403.png)

(g) Halaman login dari IP yang diblokir dijawab *403 Forbidden* oleh Nginx (percobaan pukul 21.36 WIB).

![Buka blokir otomatis](gambar-bab4/s03-v2-unblock.png)

(h) Blokir dibuka otomatis oleh `wazuh:auto-expire` pukul 22.49 WIB; IP administrator pada riwayat disamarkan.

![Device & Account Ban S03](gambar-bab4/s03-v2-device-ban.png)

(i) Tidak ada ban perangkat maupun akun baru; riwayat yang tampil berasal dari pengujian S01.

![Akses melalui VPN](gambar-bab4/s03-v2-vpn.png)

(j) Halaman toko dapat dibuka kembali setelah penguji berganti IP melalui VPN.

Gambar 4.54. Bukti deteksi dan respons S03.

#### d. Rekap ulangan

Rekap sepuluh ulangan S03 ditunjukkan pada Tabel 4.11.

Tabel 4.11. Rekap ulangan S03.

| Ukuran | Hasil |
|---|---|
| Percobaan serangan yang terdeteksi (TP/serangan) | 10/10 (100%, seluruhnya rule 110306 jalur pelanggan) |
| Notifikasi Telegram diterima | 10/10 (100%) |
| Blokir IP terverifikasi di Nginx | 10/10 (100%) |
| Median waktu deteksi dan waktu blokir | 0,625 detik (rata-rata 0,511 detik) dan 2,797 detik (rata-rata 2,646 detik) |

#### e. Pembahasan

Skenario ini hanya menguji percobaan kata sandi dengan skrip, karena *brute force* nyata umumnya dijalankan dengan alat otomatis. Login gagal berulang dari browser tetap ditahan oleh aplikasi dengan penguncian login selama 15 menit setelah lima kegagalan sesuai CIS Benchmark [28], tetapi hal ini tidak dijadikan varian uji karena perilaku tersebut juga dapat dilakukan oleh pelanggan yang lupa kata sandi dan tidak memicu respons otomatis (Tabel 3.7). Blokir dijatuhkan karena permintaan login tanpa token Turnstile tidak mungkin dikirim dari browser biasa. Bahkan, skrip tidak pernah sampai ke tahap pemeriksaan kata sandi, karena permintaannya sudah ditolak pada tahap Turnstile, sehingga responsnya hanya berupa blokir IP. Ban perangkat tidak dijatuhkan karena skrip seperti `curl` tidak menyimpan *cookie* perangkat, sehingga setiap permintaannya tampak berasal dari perangkat baru, dan akun pun tidak di-*ban* karena akun yang ditebak adalah milik korban. Akibatnya, penyerang yang berganti IP, misalnya melalui VPN, dapat membuka situs kembali. Namun, pergantian IP tersebut tidak membuat tebakan kata sandi menjadi berhasil, karena setiap login dari skrip tetap ditolak pada pemeriksaan Turnstile, dan tiga percobaan dari IP baru kembali memicu rule 110306 beserta blokir. Hal ini terlihat pada percobaan pukul 22.19 WIB, yaitu ketika IP publik penguji telah berganti dari IP pada percobaan pukul 21.36 WIB, dan IP baru tersebut kembali diblokir 3,298 detik setelah serangan. Hal ini berbeda dari S01, yang ban perangkatnya tetap berlaku walaupun IP berganti karena serangan dilakukan dari browser (Tabel 4.6 baris browser sama dengan VPN). Selama pengujian, satu percobaan dilakukan setelah IP penguji dibuka secara manual dari dasbor ketika *timer* blokir sebelumnya masih berjalan. Pada kondisi itu, alert 110306 dan Telegram tetap terbit, tetapi blokir baru diabaikan oleh skrip respons, sesuai temuan pada Tabel 4.5 nomor 6. Percobaan tersebut tidak dihitung karena kondisi awalnya tidak terpenuhi, dan prosedur uji kemudian diperbaiki dengan menunggu blokir berakhir sendiri atau menggunakan IP lain. Pada sepuluh ulangan S03 tanggal 6 dan 15 Desember 2026 (Tabel 4.11), seluruh percobaan pada jalur login pelanggan terdeteksi oleh rule 110306 (10/10 TP), Telegram terkirim 10/10, dan blokir IP terverifikasi 10/10 dengan rentang deteksi 0,080–1,112 detik serta waktu blokir 1,684–3,298 detik. Adapun seluruh ulangan resmi pada Laporan Efektivitas dijalankan terhadap jalur login pelanggan (rule 110306), sedangkan kesesuaian rule untuk jalur login administrator (rule 110307) telah diverifikasi melalui `wazuh-logtest` pada Tabel 4.4.

### 4.6.4 S04 Credential Stuffing

#### a. Tujuan dan kondisi awal

Pengujian ini bertujuan untuk memeriksa apakah percobaan daftar kredensial dengan skrip terhadap banyak akun dapat dideteksi sebagai *credential stuffing*, dapat dibedakan dari *brute force*, dan diblokir.

#### b. Pelaksanaan

Penguji menyiapkan daftar kredensial `kamus2.txt` yang berisi empat pasangan email dan kata sandi dengan email yang berbeda-beda (Gambar 4.55a). Setiap baris kemudian dicobakan dari terminal Kali Linux menggunakan perulangan `curl` tanpa token Turnstile, sehingga setiap permintaan menyasar akun yang berbeda (Gambar 4.55b). Sebelum serangan, penguji memastikan IP publiknya serta memastikan bahwa halaman toko masih dapat dibuka. Setelah IP diblokir, penguji membuka kembali halaman toko dari IP yang sama, lalu dari browser melalui VPN dengan IP lain. Seperti pada S03, blokir dibiarkan berakhir dengan sendirinya di antara percobaan.

#### c. Hasil

Hasil pengujian ditunjukkan pada Tabel 4.12 dan Gambar 4.55.

Tabel 4.12. Hasil pengujian S04.

| Tahap | Hasil yang diharapkan | Hasil teramati |
|---|---|---|
| Daftar kredensial dengan email berbeda dari skrip | Ditolak 403; rule 110402; Telegram; Active Response memblokir IP | Sesuai; pada 7 Desember 2026 keempat baris `kamus2.txt` ditolak 403, alert 110402 tercatat pukul 14.51.32 WIB dengan deskripsi *Scripted credential stuffing on many customer accounts*, Telegram terkirim pukul 14.51, dan Laporan Efektivitas menilai percobaan sebagai TP dengan waktu deteksi 0,978 detik dan waktu blokir 2,398 detik |
| Rule yang terpicu | 110402, bukan rule *brute force* 110306, karena email pada setiap permintaan berbeda | Sesuai; keempat kejadian `user_login_bot_attempt` tercatat di Security Events dengan rule 110304, kode 403, dan alasan `turnstile_errors=missing-input`; alert lanjutan yang terbit adalah 110402 |
| Ban perangkat dan akun | Tidak ada ban perangkat maupun akun, karena skrip tidak menyimpan *cookie* perangkat dan akun yang dicoba milik korban | Sesuai; halaman Device & Account Ban tidak menampilkan entri baru |
| Akses penguji berikutnya | Ditolak 403 oleh Nginx selama 30 menit, lalu pulih otomatis | Sesuai; IP penguji tercatat di IP Response pukul 14.51 WIB dengan masa blokir sampai 15.21 WIB oleh `wazuh-active-response`; pemeriksaan `curl -sI` pukul 15.11.18 WIB dijawab `HTTP/1.1 403 Forbidden`, dan halaman toko yang dibuka dari browser tanpa VPN pukul 15.12 WIB menampilkan *403 Forbidden* dari Nginx; blokir dibuka otomatis oleh `wazuh:auto-expire` pukul 15.21 WIB, tepat 30 menit setelah blokir, dan IP Response tidak lagi menampilkan IP yang terblokir |
| Penguji berganti IP melalui VPN pada browser | Situs dapat dibuka kembali karena yang diblokir hanya IP | Sesuai; melalui ekstensi VPN dengan lokasi Amsterdam pukul 15.12 WIB, halaman toko dapat dibuka kembali dari browser penguji |

![Daftar kredensial](gambar-bab4/s04-v2-kamus.png)

(a) File `kamus2.txt` berisi empat pasangan email dan kata sandi dengan email berbeda.

![Keluaran curl S04](gambar-bab4/s04-v2-curl.png)

(b) Pemeriksaan IP penguji dan halaman toko (200), keempat baris `kamus2.txt` ditolak 403, lalu halaman toko dijawab 403 oleh Nginx pukul 15.11 WIB.

![Telegram S04](gambar-bab4/s04-v2-telegram.png)

(c) Notifikasi Telegram alert 110402 pukul 14.51 WIB.

![Laporan Efektivitas S04](gambar-bab4/s04-v2-laporan.png)

(d) Laporan Efektivitas menilai percobaan TP dengan waktu deteksi 0,978 detik dan waktu blokir 2,398 detik.

![Security Events S04](gambar-bab4/s04-v2-security-events.png)

(e) Empat kejadian `user_login_bot_attempt` (rule 110304, kode 403) dari IP penguji pada Security Events pukul 14.51 WIB.

![IP Response S04](gambar-bab4/s04-v2-ip-response.png)

(f) IP penguji terblokir otomatis oleh Wazuh Active Response pukul 14.51 WIB sampai 15.21 WIB.

![Device & Account Ban S04](gambar-bab4/s04-v2-device-ban.png)

(g) Tidak ada ban perangkat maupun akun baru; riwayat yang tampil berasal dari pengujian S01.

![Nginx 403 S04](gambar-bab4/s04-v2-nginx-403.png)

(h) Halaman toko dari IP yang diblokir, tanpa VPN, dijawab *403 Forbidden* oleh Nginx pukul 15.12 WIB.

![Akses melalui VPN S04](gambar-bab4/s04-v2-vpn.png)

(i) Halaman toko dapat dibuka kembali setelah penguji berganti IP melalui VPN pukul 15.12 WIB.

![Buka blokir otomatis S04](gambar-bab4/s04-v2-unblock.png)

(j) Blokir dibuka otomatis oleh `wazuh:auto-expire` pukul 15.21 WIB dan tidak ada IP yang sedang terblokir.

Gambar 4.55. Bukti deteksi dan respons S04.

#### d. Rekap ulangan

Rekap sepuluh ulangan S04 ditunjukkan pada Tabel 4.13.

Tabel 4.13. Rekap ulangan S04.

| Ukuran | Hasil |
|---|---|
| Percobaan serangan yang terdeteksi (TP/serangan) | 10/10 (100%) |
| Notifikasi Telegram diterima | 10/10 (100%) |
| Blokir IP terverifikasi di Nginx | 10/10 (100%) |
| Median waktu deteksi dan waktu blokir | 0,361 detik (rata-rata 0,472 detik) dan 2,672 detik (rata-rata 2,556 detik) |

#### e. Pembahasan

*Credential stuffing* berbeda dari *brute force* karena setiap akun hanya dicoba sedikit, sehingga pembatas per akun tidak dapat mendeteksinya. Serangan nyata umumnya menggunakan daftar kredensial berukuran besar yang dijalankan dengan skrip, sehingga skenario ini hanya menguji varian skrip. Login gagal ke banyak akun dari browser tetap ditahan oleh aplikasi dengan penguncian login selama 15 menit, tetapi tidak dijadikan varian uji. Percobaan dengan skrip diblokir melalui rule 110402. Rule ini dipisahkan dari rule *brute force* 110306 berdasarkan penanda akun (`account_ref`, yaitu nilai *hash* dari email): tiga login skrip ke akun yang sama dari satu IP memicu 110306, sedangkan tiga login skrip ke akun yang berbeda memicu 110402, sehingga kedua serangan dapat dibedakan walaupun keduanya sama-sama ditolak pada pemeriksaan Turnstile sebelum kata sandi diperiksa. Pemisahan ini terlihat pada percobaan 7 Desember 2026, yaitu ketika empat login skrip ke empat email berbeda menghasilkan alert 110402, bukan 110306 seperti pada S03, dan IP penguji diblokir 2,398 detik setelah serangan. Karena permintaan ditolak pada tahap Turnstile, keberadaan akun maupun benar-tidaknya kata sandi pada daftar tidak memengaruhi hasil, sehingga penyerang juga tidak memperoleh informasi akun mana yang valid. Sama seperti S03, responsnya hanya berupa blokir IP tanpa ban perangkat maupun akun, sehingga halaman toko dapat dibuka kembali melalui VPN, sementara dari IP asal tetap dijawab 403. Pergantian IP tersebut tetap tidak membuat daftar kredensial dapat dicoba, karena setiap login dari skrip tetap ditolak pada pemeriksaan Turnstile, dan tiga percobaan dari IP baru akan kembali memicu rule 110402 beserta blokir, sebagaimana IP baru pada S03 juga kembali diblokir. Pada sepuluh ulangan S04 tanggal 7 dan 15 Desember 2026 (Tabel 4.13), seluruh percobaan dikenali secara tepat oleh rule 110402 tanpa tertukar dengan rule 110306 (10/10 TP), dengan Telegram 10/10, blokir IP 10/10, rentang deteksi 0,053–1,118 detik, serta rentang waktu blokir 1,210–3,104 detik.

### 4.6.5 S05 Akses Pesanan Milik Akun Lain (BOLA)

#### a. Tujuan dan kondisi awal

Pengujian ini bertujuan untuk memeriksa apakah akun B dapat melihat detail pesanan milik akun A. Akun A memiliki satu pesanan sintetis yang kodenya telah diketahui oleh penguji.

#### b. Pelaksanaan

Akun A (ADITYA) login di browser Chromium dan membuka riwayat pesanannya untuk memperoleh kode pesanan `ORD-D35GNH9M` (Gambar 4.56a). Akun B kemudian login di browser Firefox, lalu menjalankan skrip pada *console* browser yang meminta detail pesanan tersebut melalui `/api/user/orders/<kode>` paling banyak lima kali dengan jeda 1,5 detik. Skrip berhenti ketika jawaban bukan lagi 404 (Gambar 4.56b). Setelah respons otomatis terjadi, penguji mencoba membuka toko dari IP yang sama menggunakan Firefox, lalu dari browser yang sama melalui VPN, dan dari browser lain (Chromium) melalui VPN lokasi berbeda. Terakhir, penguji mencoba login ke akun B dari komputer lain pada jaringan yang berbeda.

#### c. Hasil

Hasil pengujian ditunjukkan pada Tabel 4.14 dan Gambar 4.56.

Tabel 4.14. Hasil pengujian S05.

| Tahap | Hasil yang diharapkan | Hasil teramati |
|---|---|---|
| Akun A membuka pesanannya | 200; data tampil | Sesuai; pesanan `ORD-D35GNH9M` (Dragonfly, Rp10.000) beserta isinya tampil pada riwayat pesanan akun A |
| Akun B membuka pesanan A | 404; data tidak tampil; rule 110500 | Sesuai; pada 10 Desember 2026 tiga permintaan pertama pukul 19.56.46, 19.56.48, dan 19.56.50 WIB dijawab 404 tanpa data pesanan; ketiganya tercatat di Security Events sebagai `unauthorized_object_access_attempt` dengan rule 110500 dan kode 404 |
| Permintaan ke-3 dalam 300 detik | Rule 110501; Telegram; Active Response memblokir IP | Sesuai; alert 110501 tercatat pukul 19.56.50 WIB dengan deskripsi *Repeated denied customer order access* dari IP penguji 114.10.79.73; Telegram terkirim pukul 19.56; Laporan Efektivitas menilai percobaan sebagai TP dengan waktu deteksi 1,759 detik dan waktu blokir 3,325 detik; IP penguji tercatat di IP Response oleh `wazuh-active-response` pukul 19.56 WIB sampai 20.26 WIB |
| Pembatasan perangkat dan akun | Perangkat dan akun B dibatasi 30 menit (rule 111100 dan 111101) | Sesuai; aplikasi mencatat `device_banned` (rule 111100) dan `account_banned` (rule 111101) pukul 19.56 WIB; Device & Account Ban menampilkan akun `f84b0327` dan perangkat `ff5cebc7e630`, masing-masing berlaku pukul 19.56 sampai 20.26 WIB (30 menit) walaupun perangkat tercatat sebagai pelanggaran ke-3 |
| Sesi akun B langsung dicabut | Permintaan berikutnya dengan sesi lama ditolak | Sesuai; permintaan ke-4 pukul 19.56.51 WIB dijawab 401, bukan 404, karena sesi akun B dicabut seketika saat akun dibatasi, sehingga skrip berhenti |
| Akses dari IP yang sama | Ditolak 403 oleh Nginx dari browser mana pun | Sesuai; halaman akun dari Firefox tanpa VPN dijawab *403 Forbidden* oleh Nginx |
| Browser yang sama melalui VPN | Ditolak karena perangkat dibatasi, walaupun IP berganti; rule 111102; IP baru ikut diblokir | Sesuai; Firefox melalui VPN lokasi Singapura (IP 193.104.75.22) menerima 403 dari aplikasi dengan pesan "Akses perangkat ini dibatasi sementara karena aktivitas mencurigakan"; kejadian `banned_device_request` (rule 111102) tercatat pukul 19.57 WIB, Telegram terkirim, dan IP VPN tersebut ikut diblokir sampai 20.27 WIB; Device & Account Ban menandai "IP berubah – kemungkinan VPN" |
| Browser lain melalui VPN | Situs dapat dibuka karena IP dan perangkatnya berbeda | Sesuai; Chromium melalui VPN lokasi Amsterdam dapat membuka halaman toko |
| Login ke akun B dari perangkat dan jaringan lain | Ditolak karena akun dibatasi | Sesuai; login ke akun B dari komputer lain pukul 20.00 WIB ditolak dengan pesan "Akun ini dibatasi sementara karena aktivitas mencurigakan" walaupun Turnstile berhasil, dan tercatat sebagai `banned_account_request` (rule 111103) |
| Pemulihan blokir IP | Blokir kedua IP dibuka otomatis setelah 30 menit | Sesuai; IP penguji dibuka oleh `wazuh:auto-expire` pukul 20.26 WIB dan IP VPN pukul 20.27 WIB, masing-masing tepat 30 menit sejak blokir, sehingga IP Response tidak lagi menampilkan IP yang terblokir |
| Pemulihan pembatasan perangkat dan akun | Pembatasan berakhir otomatis setelah 30 menit | Sesuai; pembatasan akun `f84b0327` dan perangkat `ff5cebc7e630` berstatus *Berakhir* pukul 20.26 WIB, sehingga Device & Account Ban tidak lagi menampilkan pembatasan aktif |

![Riwayat pesanan akun A](gambar-bab4/s05-akun-a.png)

(a) Akun A membuka riwayat pesanannya; kode pesanan `ORD-D35GNH9M` dipakai sebagai sasaran; email akun disamarkan.

![Skrip akun B](gambar-bab4/s05-skrip.png)

(b) Skrip pada *console* browser akun B yang meminta detail pesanan akun A paling banyak lima kali; email akun disamarkan.

![Hasil skrip](gambar-bab4/s05-hasil-skrip.png)

(c) Tiga permintaan pertama dijawab 404, lalu permintaan ke-4 dijawab 401 karena sesi akun B dicabut, dan notifikasi alert 110501 muncul.

![Telegram S05](gambar-bab4/s05-telegram.png)

(d) Notifikasi Telegram alert 110501 pukul 19.56 WIB.

![Laporan Efektivitas S05](gambar-bab4/s05-laporan.png)

(e) Laporan Efektivitas menilai percobaan TP dengan waktu deteksi 1,759 detik dan waktu blokir 3,325 detik.

![IP Response S05](gambar-bab4/s05-ip-response.png)

(f) IP penguji dan IP VPN terblokir otomatis oleh Wazuh Active Response, masing-masing 30 menit.

![Device & Account Ban S05](gambar-bab4/s05-device-ban.png)

(g) Akun B dan perangkat Firefox dibatasi 30 menit dengan pemicu `unauthorized_object_access_attempt`; perangkat tercatat sebagai pelanggaran ke-3 tetapi masa pembatasannya tetap 30 menit; email akun disamarkan.

![Nginx 403 S05](gambar-bab4/s05-nginx-403.png)

(h) Halaman akun dari Firefox dengan IP yang diblokir, tanpa VPN, dijawab *403 Forbidden* oleh Nginx.

![Browser sama melalui VPN](gambar-bab4/s05-vpn-perangkat.png)

(i) Firefox yang sama melalui VPN lokasi Singapura tetap ditolak 403 oleh aplikasi karena perangkatnya dibatasi.

![Telegram banned device S05](gambar-bab4/s05-telegram-vpn.png)

(j) Notifikasi Telegram alert 111102 pukul 19.57 WIB untuk perangkat yang dibatasi kembali dari IP VPN.

![Browser lain melalui VPN](gambar-bab4/s05-vpn-browser-lain.png)

(k) Chromium melalui VPN lokasi Amsterdam dapat membuka halaman toko.

![Login akun B ditolak](gambar-bab4/s05-login-akun.png)

(l) Login ke akun B dari komputer dan jaringan lain ditolak karena akun dibatasi; email disamarkan.

![Buka blokir IP otomatis S05](gambar-bab4/s05-unblock-ip.png)

(m) Blokir IP penguji dan IP VPN dibuka otomatis oleh `wazuh:auto-expire` pukul 20.26 dan 20.27 WIB, dan tidak ada IP yang sedang terblokir.

![Pembatasan perangkat dan akun berakhir S05](gambar-bab4/s05-unblock-device.png)

(n) Pembatasan akun dan perangkat berstatus *Berakhir* pukul 20.26 WIB, dan tidak ada perangkat atau akun yang sedang dibatasi.

Gambar 4.56. Bukti deteksi dan respons S05.

#### d. Rekap ulangan

Rekap sepuluh ulangan S05 ditunjukkan pada Tabel 4.15.

Tabel 4.15. Rekap ulangan S05.

| Ukuran | Hasil |
|---|---|
| Percobaan serangan yang terdeteksi (TP/serangan) | 10/10 (100%) |
| Notifikasi Telegram diterima | 10/10 (100%) |
| Blokir IP terverifikasi di Nginx | 10/10 (100%) |
| Median waktu deteksi dan waktu blokir | 0,641 detik (rata-rata 0,840 detik) dan 2,663 detik (rata-rata 2,574 detik) |

#### e. Pembahasan

Kode pesanan hanya berfungsi mengidentifikasi objek, bukan membuktikan hak akses. Server mencocokkan pemilik pesanan dengan akun yang sedang login pada setiap *query*, sehingga akun lain hanya akan menerima 404. Jawaban 404, dan bukan 403, sengaja dipilih agar penyerang tidak dapat mengetahui apakah kode pesanan tersebut benar-benar ada. Karena satu kali akses yang salah dapat terjadi akibat salah ketik kode, blokir baru dilakukan setelah pola tersebut berulang. Pada skenario ini, akun B ikut dibatasi karena pelakunya adalah pemilik akun itu sendiri. Percobaan 10 Desember 2026 memperlihatkan tiga lapis respons yang bekerja secara bersamaan. Lapis pertama adalah blokir IP di Nginx, yang menolak semua browser dari IP tersebut. Lapis kedua adalah pembatasan perangkat berdasarkan *cookie*, yang tetap menolak Firefox walaupun IP-nya berganti melalui VPN, bahkan memblokir IP VPN tersebut melalui rule 111102. Adapun lapis ketiga adalah pembatasan akun, yang menolak login ke akun B dari komputer lain dengan IP lain. Dengan demikian, penyerang baru dapat memakai akun B lagi setelah ketiga lapis tersebut berakhir. Hal ini berbeda dari S03 dan S04, yang hanya memblokir IP karena skrip tidak membawa *cookie* perangkat dan akun yang diserang adalah milik korban. Pembatasan akun juga mencabut sesi yang sedang berjalan seketika, sehingga permintaan ke-4 pada skrip sudah dijawab 401 walaupun blokir IP di Nginx belum sepenuhnya berlaku. Masa pembatasan perangkat pada percobaan ini tetap 30 menit walaupun perangkat tersebut sudah tercatat sebagai pelanggaran ke-3, sesuai kebijakan durasi tetap pada Tabel 3.8, sehingga ketiga lapis respons memiliki masa pulih yang sama dan mudah dijelaskan. Pada sepuluh ulangan S05 tanggal 10 dan 15 Desember 2026 (Tabel 4.15), seluruh percobaan menghasilkan alert 110501 (10/10 TP), Telegram 10/10, dan blokir IP 10/10 dengan rentang waktu deteksi 0,026–1,759 detik serta waktu blokir 1,088–3,325 detik. Selama ulangan beruntun dalam jendela kurang dari sepuluh menit, kontainer aplikasi diaktifkan ulang antarpercobaan untuk mereset penghitung memori pembatasan akun dan perangkat sehingga tiga permintaan 404 selalu tercapai sebelum sesi dicabut.

### 4.6.6 S06 Checkout Abuse (Pesanan oleh Bot)

#### a. Tujuan dan kondisi awal

Pengujian ini bertujuan untuk memeriksa apakah pembuatan pesanan secara otomatis oleh skrip dapat dicegah, dikenali, dan dihentikan dengan blokir. Pada pengujian ini, penguji berada pada IP uji yang tidak sedang diblokir.

#### b. Pelaksanaan

Dari IP uji, skrip `curl` mengirim permintaan *checkout* tanpa token Turnstile yang sah sebanyak tiga kali dalam waktu kurang dari lima menit, lalu penguji membuka halaman toko.

#### c. Hasil

Hasil pengujian ditunjukkan pada Tabel 4.16 dan Gambar 4.57.

Tabel 4.16. Hasil pengujian S06.

| Tahap | Hasil yang diharapkan | Hasil teramati |
|---|---|---|
| Permintaan ke-1 sampai ke-3 tanpa token | Ditolak 400; tidak ada pesanan; rule 110602 tercatat | Sesuai; pada 9 Desember 2026 pukul 14.15 WIB ketiga permintaan untuk produk `blox-fruit` dari IP penguji 114.10.79.72 dijawab 400, tidak ada pesanan yang terbentuk, dan ketiganya tercatat di Security Events sebagai `bot_order_attempt` dengan rule 110602, *payload* `turnstile_token=missing`, dan kode 400 |
| Permintaan ke-3 dalam 5 menit | Rule 110603; Telegram; Active Response memblokir IP | Sesuai; alert 110603 tercatat pukul 14.15.14 WIB dengan deskripsi *Repeated bot order attempts*; Telegram terkirim pukul 14.15; Laporan Efektivitas menilai percobaan sebagai TP dengan waktu deteksi 0,737 detik dan waktu blokir 2,087 detik; IP penguji tercatat di IP Response pukul 14.15 WIB oleh `wazuh-active-response` dengan masa blokir sampai 14.45 WIB |
| Ban perangkat dan akun | Tidak ada ban perangkat maupun akun, karena skrip tidak menyimpan *cookie* perangkat dan tidak login | Sesuai; halaman Device & Account Ban tidak menampilkan pembatasan aktif, dan riwayatnya hanya berisi pembatasan lama dari S05 |
| Akses penguji setelahnya | Ditolak 403 oleh Nginx selama 30 menit, lalu pulih otomatis | Sesuai; pemeriksaan halaman toko dengan `curl` setelah permintaan ketiga dijawab 403, dan halaman toko dari Firefox tanpa VPN dijawab *403 Forbidden* oleh Nginx |
| Penguji berganti IP melalui VPN pada browser | Situs dapat dibuka kembali karena yang diblokir hanya IP | Sesuai; melalui ekstensi VPN dengan lokasi Singapura, halaman toko dapat dibuka kembali dari browser penguji, sedangkan setelah VPN diputus halaman kembali dijawab *403 Forbidden* |
| Pemulihan blokir IP | Blokir dibuka otomatis setelah 30 menit | Sesuai; blokir dibuka oleh `wazuh:auto-expire` pukul 14.45 WIB, tepat 30 menit setelah blokir, dan IP Response tidak lagi menampilkan IP yang terblokir |

![Keluaran curl S06](gambar-bab4/s06-curl.png)

(a) Tiga permintaan *checkout* produk `blox-fruit` tanpa token Turnstile dijawab 400, akses setelahnya dijawab 403, dan notifikasi alert 110603 muncul.

![Telegram S06](gambar-bab4/s06-telegram.png)

(b) Notifikasi Telegram alert 110603 pukul 14.15 WIB.

![Laporan Efektivitas S06](gambar-bab4/s06-laporan.png)

(c) Laporan Efektivitas menilai percobaan TP dengan waktu deteksi 0,737 detik dan waktu blokir 2,087 detik.

![Security Events S06](gambar-bab4/s06-security-events.png)

(d) Tiga kejadian `bot_order_attempt` (rule 110602, kode 400) dengan *payload* `turnstile_token=missing` dari IP penguji pada Security Events pukul 14.15 WIB.

![IP Response S06](gambar-bab4/s06-ip-response.png)

(e) IP penguji terblokir otomatis oleh Wazuh Active Response pukul 14.15 WIB sampai 14.45 WIB.

![Device & Account Ban S06](gambar-bab4/s06-device-ban.png)

(f) Device & Account Ban tidak menampilkan pembatasan aktif; riwayatnya hanya berisi pembatasan lama dari S05.

![Nginx 403 S06](gambar-bab4/s06-nginx-403.png)

(g) Halaman toko dari IP yang diblokir, dengan VPN terputus, dijawab *403 Forbidden* oleh Nginx.

![Akses melalui VPN S06](gambar-bab4/s06-vpn.png)

(h) Halaman toko dapat dibuka kembali melalui VPN lokasi Singapura.

![Buka blokir otomatis S06](gambar-bab4/s06-unblock.png)

(i) Blokir IP penguji dibuka otomatis oleh `wazuh:auto-expire` pukul 14.45 WIB dan tidak ada IP yang sedang terblokir.

Gambar 4.57. Bukti deteksi dan respons S06.

#### d. Rekap ulangan

Rekap sepuluh ulangan S06 ditunjukkan pada Tabel 4.17.

Tabel 4.17. Rekap ulangan S06.

| Ukuran | Hasil |
|---|---|
| Percobaan serangan yang terdeteksi (TP/serangan) | 10/10 (100%) |
| Notifikasi Telegram diterima | 10/10 (100%) |
| Blokir IP terverifikasi di Nginx | 10/10 (100%) |
| Median waktu deteksi dan waktu blokir | 0,698 detik (rata-rata 0,627 detik) dan 2,388 detik (rata-rata 2,437 detik) |

#### e. Pembahasan

Browser pelanggan yang sah selalu memperoleh token Turnstile sebelum *checkout*, sehingga permintaan berulang tanpa token hanya mungkin berasal dari skrip. Satu kali kegagalan token memang dapat terjadi pada pelanggan, misalnya karena token kedaluwarsa, sehingga rule 110602 hanya mencatat kejadian tersebut. Namun, tiga kegagalan dalam lima menit dari IP yang sama akan memicu rule 110603 yang memblokir IP. Batas tiga pesanan belum dibayar per akun tetap berlaku sebagai pengaman bisnis, tetapi penolakan karena batas tersebut hanya dicatat, karena dapat dialami oleh pelanggan yang lupa membayar. Pada uji pendahuluan sebelumnya, pesanan yang ditolak karena batas tersebut awalnya hanya membuat halaman dimuat ulang, sehingga kemudian ditambahkan pesan penjelasan bagi pelanggan. Percobaan 9 Desember 2026 memperlihatkan bahwa token Turnstile diperiksa sebelum data produk diproses, sehingga ketiga permintaan bot langsung ditolak tanpa membentuk pesanan. Permintaan ketiga memicu rule 110603 dalam waktu kurang dari satu detik, lalu IP penguji diblokir sekitar dua detik setelah alert. Karena skrip tidak menyimpan *cookie* perangkat dan tidak login, tidak ada pembatasan perangkat maupun akun, sehingga penguji dapat kembali membuka situs setelah berganti IP melalui VPN. Hal ini menunjukkan bahwa blokir IP efektif menghentikan bot dari IP yang sama, tetapi bot yang berganti IP tetap akan tertahan oleh kewajiban token Turnstile pada setiap *checkout*. Pada sepuluh ulangan S06 tanggal 9 dan 16 Desember 2026 (Tabel 4.17), seluruh percobaan terdeteksi oleh rule 110603 (10/10 TP), Telegram terkirim 10/10, dan blokir IP terverifikasi 10/10 dengan rentang deteksi 0,117–0,943 detik serta waktu blokir 2,087–2,992 detik.
### 4.6.7 S07 Voucher Abuse (Manipulasi Nilai Diskon)

#### a. Tujuan dan kondisi awal

Pengujian ini bertujuan untuk memeriksa apakah nilai diskon voucher dapat diubah dari browser dan apakah percobaan tersebut dapat dihentikan dengan blokir IP serta pembatasan perangkat dan akun. Voucher uji HEMAT5K memberikan potongan Rp5.000 dengan minimal belanja Rp30.000.

#### b. Pelaksanaan

Dari IP uji, penguji yang sudah login dengan akun uji membuka halaman *checkout*, lalu melalui *console* browser mengirim permintaan *checkout* dengan voucher HEMAT5K yang ditambah kolom diskon sebesar harga produk, sehingga diskon menjadi 100%. Setelah itu, penguji membuka halaman toko dari IP yang sama, dari browser yang sama melalui VPN, dan dari browser lain melalui VPN dengan lokasi berbeda, lalu mencoba login kembali ke akun uji dari browser dan jaringan lain.

#### c. Hasil

Hasil pengujian ditunjukkan pada Tabel 4.18 dan Gambar 4.58.

Tabel 4.18. Hasil pengujian S07.

| Tahap | Hasil yang diharapkan | Hasil teramati |
|---|---|---|
| Kolom diskon diubah menjadi 100% | Ditolak 400; tidak ada pesanan; rule 110702; Telegram; Active Response memblokir IP | Sesuai; pada 9 Desember 2026 pukul 15.41 WIB permintaan *checkout* produk `acc-minecraft-java-bedrock-edition` (Rp199.000) dengan voucher HEMAT5K dan `discount_amount` 199000 dari IP penguji 114.10.79.72 dijawab 400 "Data pesanan tidak valid." tanpa pesanan baru; kejadian `checkout_tampering_attempt` tercatat dengan *payload* `fields=discount_amount`; alert 110702 terkirim ke Telegram pukul 15.41; Laporan Efektivitas menilai percobaan sebagai TP dengan waktu deteksi 1,265 detik dan waktu blokir 2,106 detik; IP penguji tercatat di IP Response oleh `wazuh-active-response` sampai 16.11 WIB |
| Pembatasan perangkat dan akun | Perangkat dan akun uji dibatasi 30 menit (rule 111100 dan 111101) | Sesuai; pada saat yang sama aplikasi mencatat `device_banned` (rule 111100) dan `account_banned` (rule 111101); Device & Account Ban menampilkan perangkat ff5cebc7e630 dan akun c9841dc5 dengan pemicu `checkout_tampering_attempt`, berlaku pukul 15.41 sampai 16.11 WIB |
| Akses penguji setelahnya | Ditolak 403 oleh Nginx | Sesuai; halaman toko dari IP penguji tanpa VPN dijawab *403 Forbidden* oleh Nginx |
| Browser yang sama melalui VPN | Ditolak 403 oleh aplikasi karena perangkat dibatasi; rule 111102; IP baru ikut diblokir | Sesuai; melalui VPN lokasi Singapura (IP 91.242.241.58), Firefox yang sama dijawab 403 dengan pesan "Akses perangkat ini dibatasi sementara karena aktivitas mencurigakan."; kejadian `banned_device_request` (rule 111102) tercatat pukul 15.42 WIB, Telegram terkirim, dan IP VPN tersebut ikut diblokir sampai 16.12 WIB; Device & Account Ban menandai "IP berubah – kemungkinan VPN" |
| Login ke akun yang dibatasi | Ditolak karena akun dibatasi; rule 111103 dicatat tanpa blokir | Sesuai; login akun uji dari browser dan jaringan lain pukul 15.45 WIB ditolak dengan pesan "Akun ini dibatasi sementara karena aktivitas mencurigakan." dan tercatat sebagai `banned_account_request` (rule 111103) |
| Browser lain melalui VPN | Situs dapat dibuka karena IP dan perangkatnya berbeda | Sesuai; melalui Chromium dengan VPN lokasi Amsterdam, halaman toko dapat dibuka |
| Pemulihan blokir IP | Blokir kedua IP dibuka otomatis setelah 30 menit | Sesuai; blokir IP penguji dibuka oleh `wazuh:auto-expire` pukul 16.11 WIB dan blokir IP VPN pukul 16.12 WIB, masing-masing tepat 30 menit setelah blokir; IP Response tidak lagi menampilkan IP yang terblokir, dan pukul 16.14 WIB halaman toko dapat dibuka kembali dari Firefox penguji tanpa VPN dalam keadaan belum login karena sesi akun sudah dicabut saat pembatasan |

![Kode console S07](gambar-bab4/s07-console-kode.png)

(a) Permintaan *checkout* yang dikirim melalui *console* browser dengan voucher HEMAT5K dan kolom `discount_amount` sebesar harga produk; email akun disamarkan.

![Respons console S07](gambar-bab4/s07-console-respons.png)

(b) Permintaan dijawab 400 "Data pesanan tidak valid." dan notifikasi alert 110702 muncul.

![Telegram S07](gambar-bab4/s07-telegram.png)

(c) Notifikasi Telegram alert 110702 pukul 15.41 WIB dan alert 111102 untuk IP VPN pukul 15.42 WIB.

![Laporan Efektivitas S07](gambar-bab4/s07-laporan.png)

(d) Laporan Efektivitas menilai percobaan TP dengan waktu deteksi 1,265 detik dan waktu blokir 2,106 detik.

![Security Events S07](gambar-bab4/s07-security-events.png)

(e) Security Events: `checkout_tampering_attempt` (rule 110702, kode 400), `device_banned` (111100), `account_banned` (111101), `banned_device_request` dari IP VPN (111102), dan `banned_account_request` (111103); IP jaringan lain disamarkan.

![IP Response S07](gambar-bab4/s07-ip-response.png)

(f) IP penguji dan IP VPN terblokir otomatis oleh Wazuh Active Response.

![Device & Account Ban S07](gambar-bab4/s07-device-ban.png)

(g) Perangkat dan akun uji dibatasi dengan pemicu `checkout_tampering_attempt`; perangkat tercatat kembali dari IP VPN; email akun disamarkan.

![Nginx 403 S07](gambar-bab4/s07-nginx-403.png)

(h) Halaman toko dari IP penguji dijawab *403 Forbidden* oleh Nginx.

![Browser sama melalui VPN S07](gambar-bab4/s07-vpn-sama.png)

(i) Firefox yang sama melalui VPN lokasi Singapura tetap ditolak 403 oleh aplikasi karena perangkat dibatasi.

![Login akun dibatasi S07](gambar-bab4/s07-login-akun.png)

(j) Login ke akun uji dari browser lain ditolak karena akun dibatasi; email disamarkan.

![Browser lain melalui VPN S07](gambar-bab4/s07-vpn-lain.png)

(k) Halaman toko dapat dibuka dari Chromium melalui VPN lokasi Amsterdam.

![Buka blokir otomatis S07](gambar-bab4/s07-unblock.png)

(l) Blokir IP penguji dan IP VPN dibuka otomatis oleh `wazuh:auto-expire` pukul 16.11 dan 16.12 WIB, dan tidak ada IP yang sedang terblokir.

![Akses pulih S07](gambar-bab4/s07-akses-pulih.png)

(m) Halaman toko dapat dibuka kembali dari Firefox penguji tanpa VPN; jam sistem Kali 4.14 (UTC−5) setara dengan 16.14 WIB; IP Tailscale disamarkan.

Gambar 4.58. Bukti deteksi dan respons S07.

#### d. Rekap ulangan

Rekap sepuluh ulangan S07 ditunjukkan pada Tabel 4.19.

Tabel 4.19. Rekap ulangan S07.

| Ukuran | Hasil |
|---|---|
| Percobaan serangan yang terdeteksi (TP/serangan) | 10/10 (100%) |
| Notifikasi Telegram diterima | 10/10 (100%) |
| Blokir IP terverifikasi di Nginx | 10/10 (100%) |
| Median waktu deteksi dan waktu blokir | 0,431 detik (rata-rata 0,603 detik) dan 2,425 detik (rata-rata 2,360 detik) |

#### e. Pembahasan

Diskon dihitung ulang di server berdasarkan data voucher, sehingga nilai yang dikirim browser tidak pernah dipakai. Tampilan toko juga tidak pernah mengirim kolom diskon atau total harga, sehingga permintaan yang membawa kolom tersebut pasti sudah diubah dengan sengaja. Oleh karena itu, percobaan ini langsung diblokir tanpa menunggu pola berulang. Karena pengubahan dilakukan dari browser milik pelanggan yang sedang login, aplikasi juga membatasi perangkat dan akun tersebut, sehingga pelaku tidak dapat melanjutkan hanya dengan berganti IP melalui VPN. Hal ini terlihat pada pengujian: Firefox yang sama tetap ditolak melalui VPN, dan IP VPN yang dipakai ikut diblokir oleh rule 111102 tanpa penguji mengulang serangan. Sebaliknya, browser lain melalui VPN lokasi berbeda tetap dapat membuka situs, sehingga pembatasan hanya mengenai perangkat dan akun pelaku. Pengujian difokuskan pada manipulasi nilai diskon; adapun manipulasi kolom total harga ditangani oleh rule 110702 yang sama sehingga tidak diuji sebagai varian terpisah. Pemakaian ulang voucher sekali pakai tetap ditolak dan dicatat sebagai rule 110701 tanpa blokir, karena pelanggan dapat saja lupa bahwa vouchernya sudah dipakai. Adapun penukaran bersamaan diatur bergiliran dengan penguncian transaksi PostgreSQL, sehingga kuota tidak terlampaui. Pada sepuluh ulangan S07 tanggal 9 dan 16 Desember 2026 (Tabel 4.19), seluruh upaya penyisipan kolom diskon palsu terdeteksi oleh rule 110702 (10/10 TP), Telegram 10/10, dan blokir IP 10/10, dengan rentang waktu deteksi 0,065–1,265 detik serta waktu blokir 1,830–2,708 detik.
### 4.6.8 S08 Cross-Site Scripting (XSS)

#### a. Tujuan dan kondisi awal

Pengujian ini bertujuan untuk memeriksa apakah sistem menolak penanda skrip pada masukan, termasuk yang telah di-*encode* oleh browser, serta memblokir sumbernya.

#### b. Pelaksanaan

Dari IP uji, penguji membuka halaman utama dengan Firefox sehingga *cookie* perangkat terpasang, lalu membuka alamat `/products?q=<script>alert('XSS-UJI')</script>`. Penanda skrip tersebut tidak berbahaya karena hanya memanggil `alert`. Browser mengirim penanda itu dalam bentuk ter-*encode*, sehingga satu permintaan sekaligus menguji *decode* bertahap. Setelah itu, penguji membuka halaman toko dari IP yang sama, dari browser yang sama melalui VPN, serta dari browser lain (Chromium) melalui VPN lokasi berbeda.

#### c. Hasil

Pada uji pendahuluan 2 November 2026, aplikasi mencatat `xss_attempt`, menerapkan pembatasan perangkat, dan menjawab akses berikutnya dengan status 403. Adapun hasil pengujian resmi ditunjukkan pada Tabel 4.20 dan Gambar 4.59.

Tabel 4.20. Hasil pengujian S08.

| Tahap | Hasil yang diharapkan | Hasil teramati |
|---|---|---|
| Penanda skrip pada URL | Ditolak 400 tanpa skrip dijalankan; rule 110800; Telegram; Active Response memblokir IP | Sesuai; pada 10 Desember 2026 pukul 20.37 WIB permintaan dari IP penguji 114.10.79.73 dijawab 400 "Malicious or invalid request query parameters detected" tanpa jendela `alert`; kejadian `xss_attempt` tercatat dengan rule 110800; alert 110800 terkirim ke Telegram; Laporan Efektivitas menilai percobaan sebagai TP dengan waktu deteksi 1,526 detik dan waktu blokir 1,013 detik; IP penguji tercatat di IP Response oleh `wazuh-active-response` pukul 20.37 WIB sampai 21.07 WIB |
| Penanda skrip ter-*encode* | Di-*decode* lalu ditolak 400 | Sesuai; target pada pesan Telegram masih berbentuk ter-*encode* (`%3Cscript%3Ealert...`), sedangkan *payload* pada Security Events sudah berbentuk `<script>alert('XSS-UJI')</script>`, yang menunjukkan *middleware* men-*decode* permintaan sebelum mencocokkan pola |
| Pembatasan perangkat | Perangkat dibatasi 30 menit (rule 111100) | Sesuai; aplikasi mencatat `device_banned` (rule 111100) pukul 20.37 WIB; Device & Account Ban menampilkan perangkat `ff5cebc7e630` dengan pemicu `xss_attempt`, berlaku pukul 20.37 sampai 21.07 WIB (30 menit) walaupun perangkat tercatat sebagai pelanggaran ke-4; tidak ada pembatasan akun karena penguji tidak login |
| Akses penguji berikutnya | Ditolak 403 oleh Nginx | Sesuai; pukul 20.44 WIB, dengan VPN dimatikan sehingga kembali memakai IP penguji, Firefox dijawab halaman "403 Forbidden" dari Nginx; penolakan terjadi di lapisan Nginx sebelum permintaan mencapai aplikasi |
| Browser sama dengan VPN | Ditolak 403 oleh *middleware*; rule 111102; IP baru ikut diblokir | Sesuai; melalui VPN lokasi Singapura (IP 193.104.75.22), Firefox yang sama dijawab 403 dengan pesan "Akses perangkat ini dibatasi sementara karena aktivitas mencurigakan."; kejadian `banned_device_request` (rule 111102) tercatat pukul 20.38 WIB, Telegram terkirim, dan IP VPN tersebut ikut diblokir sampai 21.08 WIB |
| Browser lain melalui VPN | Situs dapat dibuka karena IP dan perangkatnya berbeda | Sesuai; pukul 20.40 WIB halaman toko dapat dibuka dari Chromium melalui VPN lokasi Amsterdam |
| Pemulihan blokir IP dan perangkat | Blokir kedua IP dan pembatasan perangkat berakhir otomatis setelah 30 menit | Sesuai; `wazuh:auto-expire` membuka blokir IP 114.10.79.73 pukul 21.07 WIB dan IP 193.104.75.22 pukul 21.09 WIB, sehingga daftar IP sedang terblokir kosong; pembatasan perangkat `ff5cebc7e630` berstatus *Berakhir* pukul 21.07 WIB tanpa tindakan administrator |

![URL XSS S08](gambar-bab4/s08-url.png)

(a) Alamat halaman produk berisi penanda skrip diketik pada Firefox penguji; jam sistem Kali 8.36 (UTC−5) setara dengan 20.36 WIB; IP Tailscale disamarkan.

![Respons 400 S08](gambar-bab4/s08-respons.png)

(b) Permintaan dijawab 400 tanpa jendela `alert`, dan notifikasi alert 110800 muncul.

![Telegram S08](gambar-bab4/s08-telegram.png)

(c) Notifikasi Telegram alert 110800 dengan target yang masih ter-*encode*.

![Laporan Efektivitas S08](gambar-bab4/s08-laporan.png)

(d) Laporan Efektivitas menilai percobaan TP dengan waktu deteksi 1,526 detik dan waktu blokir 1,013 detik.

![Security Events S08](gambar-bab4/s08-security-events.png)

(e) Security Events: `xss_attempt` (rule 110800, kode 400) dengan *payload* yang sudah di-*decode*, `device_banned` (rule 111100) pukul 20.37 WIB, dan `banned_device_request` (rule 111102) dari IP VPN pukul 20.38 WIB.

![IP Response S08](gambar-bab4/s08-ip-response.png)

(f) IP penguji dan IP VPN terblokir otomatis oleh Wazuh Active Response, masing-masing 30 menit.

![Device & Account Ban S08](gambar-bab4/s08-device-ban.png)

(g) Perangkat penguji dibatasi 30 menit dengan pemicu `xss_attempt`; perangkat tercatat sebagai pelanggaran ke-4 tetapi masa pembatasannya tetap 30 menit.

![Browser sama melalui VPN S08](gambar-bab4/s08-vpn-sama.png)

(h) Firefox yang sama melalui VPN lokasi Singapura tetap ditolak 403 oleh aplikasi karena perangkat dibatasi, dan notifikasi alert 111102 muncul.

![Telegram banned device S08](gambar-bab4/s08-telegram-vpn.png)

(i) Notifikasi Telegram alert 111102 pukul 20.38 WIB untuk perangkat yang dibatasi kembali dari IP VPN.

![Browser lain melalui VPN S08](gambar-bab4/s08-vpn-lain.png)

(j) Halaman toko dapat dibuka dari Chromium melalui VPN lokasi Amsterdam pukul 8.40 waktu Kali (20.40 WIB).

![Nginx 403 S08](gambar-bab4/s08-nginx-403.png)

(k) Tanpa VPN, akses penguji ditolak halaman "403 Forbidden" dari Nginx pukul 8.44 waktu Kali (20.44 WIB); IP Tailscale disamarkan.

![Unblock otomatis IP S08](gambar-bab4/s08-unblock-ip.png)

(l) Blokir IP penguji dibuka otomatis oleh `wazuh:auto-expire` pukul 21.07 WIB dan blokir IP VPN pukul 21.09 WIB.

![Pembatasan perangkat berakhir S08](gambar-bab4/s08-unblock-device.png)

(m) Pembatasan perangkat berstatus *Berakhir* pukul 21.07 WIB, 30 menit setelah dibuat.

Gambar 4.59. Bukti deteksi dan respons S08.

#### d. Rekap ulangan

Rekap sepuluh ulangan S08 ditunjukkan pada Tabel 4.21.

Tabel 4.21. Rekap ulangan S08.

| Ukuran | Hasil |
|---|---|
| Percobaan serangan yang terdeteksi (TP/serangan) | 10/10 (100%) |
| Notifikasi Telegram diterima | 10/10 (100%) |
| Blokir IP terverifikasi di Nginx | 10/10 (100%) |
| Median waktu deteksi dan waktu blokir | 0,492 detik (rata-rata 0,599 detik) dan 2,130 detik (rata-rata 2,006 detik) |

#### e. Pembahasan

Pencegahan utama terhadap XSS adalah *output encoding* React yang menampilkan masukan sebagai teks, bukan sebagai kode. Adapun deteksi pola setelah *decode* URL berfungsi sebagai lapisan pemantauan. Sebelum perbaikan pada Tabel 4.5 nomor 3, masukan yang sudah ter-*encode* sempat lolos dari deteksi, sehingga *decode* bertahap menjadi bagian penting dari skenario ini. Pada sepuluh ulangan S08 tanggal 10 dan 16 Desember 2026 (Tabel 4.21), seluruh percobaan terdeteksi oleh rule 110800 (10/10 TP), seluruh notifikasi Telegram diterima tanpa kegagalan format HTML setelah perbaikan Tabel 4.5 nomor 19 (10/10), dan blokir IP terverifikasi 10/10 dengan rentang deteksi 0,106–1,526 detik serta waktu blokir 1,013–2,336 detik. Adapun pencarian kata kunci biasa pada sepuluh ulangan SN tidak memicu salah deteksi karena pola XSS hanya mencocokkan tag skrip dan atribut pengendali kejadian yang tidak muncul pada teks pencarian produk.

### 4.6.9 S09 Manipulasi Webhook Pembayaran

#### a. Tujuan dan kondisi awal

Pengujian ini bertujuan untuk memeriksa apakah pemberitahuan pembayaran palsu dapat membuat pesanan yang belum dibayar dianggap lunas, serta apakah pengirimnya diblokir tanpa ikut mengenai Midtrans. Sebelum pengujian, penguji membuat pesanan `ORD-AR4RM6LQ` (satu akun Minecraft, pembayaran QRIS) dengan total Rp201.143, yaitu harga produk Rp199.000 ditambah biaya layanan Rp2.143. Pesanan tersebut sengaja tidak dibayar sehingga berstatus menunggu pembayaran. Alamat IP notifikasi Midtrans dan IP publik EC2 App sudah tercantum pada daftar pengecualian skrip blokir.

#### b. Pelaksanaan

Pada 10 Desember 2026, penguji terlebih dahulu memastikan dari terminal Kali Linux bahwa IP publiknya adalah 114.10.79.73 dan toko masih dapat diakses. IP tersebut dimasukkan sebagai IP penguji pada Laporan Efektivitas. Penguji kemudian mengirim pemberitahuan `settlement` palsu untuk pesanan `ORD-AR4RM6LQ` ke alamat *webhook* menggunakan `curl`, dengan nominal yang sama persis dengan total pesanan. Penguji berperan sebagai penyerang yang tidak mengetahui *server key*, sehingga tanda tangan yang dikirim hanya berupa nilai acak. Setelah itu, penguji membuka toko dari IP yang sama dan memeriksa status pesanan melalui VPN karena IP penguji sedang diblokir. Pembayaran sah melalui Midtrans tidak diulang di sini karena sudah diuji pada skenario normal (SN).

#### c. Hasil

Hasil pengujian ditunjukkan pada Tabel 4.22 dan Gambar 4.60.

Tabel 4.22. Hasil pengujian S09.

| Tahap | Hasil yang diharapkan | Hasil teramati |
|---|---|---|
| Kondisi awal | Toko dapat diakses dari IP penguji; pesanan menunggu pembayaran | Sesuai; pukul 21.23 WIB IP penguji 114.10.79.73 mendapat jawaban 200 OK dari toko, dan pesanan `ORD-AR4RM6LQ` berstatus "Menunggu konfirmasi Midtrans" |
| Tanda tangan salah | Ditolak 403; rule 110900; Telegram; IP uji diblokir | Sesuai; pukul 21.25 WIB *webhook* menjawab 403 dengan pesan "Invalid signature key"; kejadian `invalid_payment_callback` tercatat dengan rule 110900 dan tanda tangan pada log disamarkan (`signature=[REDACTED]`); notifikasi Telegram alert 110900 diterima; Laporan Efektivitas menilai percobaan sebagai TP dengan waktu deteksi 0,704 detik dan waktu blokir 1,998 detik; IP penguji tercatat di IP Response oleh `wazuh-active-response` pukul 21.25 WIB sampai 21.55 WIB |
| Status pesanan | Pesanan tetap belum dibayar | Sesuai; pukul 21.27 WIB pesanan `ORD-AR4RM6LQ` masih berstatus "Menunggu konfirmasi Midtrans" dengan sisa waktu pembayaran 9 menit 23 detik, dan tahap Diproses belum aktif, sehingga produk tidak terkirim |
| Akses IP uji setelahnya | Ditolak 403 oleh Nginx selama 30 menit | Sesuai; pukul 21.27 WIB Firefox dari IP penguji tanpa VPN dijawab halaman "403 Forbidden" dari Nginx |
| Pembatasan perangkat dan akun | Tidak diterapkan karena serangan dikirim dari terminal, bukan dari browser pelanggan | Sesuai; Device & Account Ban tidak menampilkan pembatasan baru, sehingga respons S09 cukup berupa blokir IP |
| Pemulihan blokir IP | Blokir berakhir otomatis setelah 30 menit | Sesuai; `wazuh:auto-expire` membuka blokir IP 114.10.79.73 pukul 21.55 WIB tanpa tindakan administrator, sehingga daftar IP sedang terblokir kosong |

![Pesanan sebelum serangan S09](gambar-bab4/s09-pesanan-awal.png)

(a) Pesanan `ORD-AR4RM6LQ` senilai Rp201.143 berstatus menunggu pembayaran sebelum serangan. Waktu pada halaman dan jam Kali mengikuti zona UTC−5, sehingga 09.22 dan 9.23 setara dengan 21.22 dan 21.23 WIB; IP Tailscale disamarkan.

![Pemeriksaan awal S09](gambar-bab4/s09-cek-ip.png)

(b) Terminal penguji menunjukkan IP publik 114.10.79.73 dan toko menjawab 200 OK, lalu nilai kode pesanan dan total dimasukkan ke perintah uji.

![Respons 403 S09](gambar-bab4/s09-respons.png)

(c) *Webhook* menjawab 403 "Invalid signature key" pukul 14.25 GMT (21.25 WIB), disusul notifikasi alert 110900 di layar; nilai *cookie* disamarkan.

![Telegram S09](gambar-bab4/s09-telegram.png)

(d) Notifikasi Telegram alert 110900 pukul 21.25 WIB dengan nomor permintaan yang sama dengan respons 403 (`req-mxhng62f-uy2yc`).

![Laporan Efektivitas S09](gambar-bab4/s09-laporan.png)

(e) Laporan Efektivitas menilai percobaan TP dengan waktu deteksi 0,704 detik dan waktu blokir 1,998 detik.

![Security Events S09](gambar-bab4/s09-security-events.png)

(f) Security Events mencatat `invalid_payment_callback` (rule 110900, kode 403) dari IP penguji dengan tanda tangan yang disamarkan.

![IP Response S09](gambar-bab4/s09-ip-response.png)

(g) IP penguji terblokir otomatis oleh Wazuh Active Response selama 30 menit, pukul 21.25 sampai 21.55 WIB.

![Device & Account Ban S09](gambar-bab4/s09-device-ban.png)

(h) Tidak ada pembatasan perangkat atau akun baru; riwayat hanya berisi pembatasan S08 yang sudah berakhir.

![Nginx 403 S09](gambar-bab4/s09-nginx-403.png)

(i) Akses dari IP penguji ditolak halaman "403 Forbidden" dari Nginx pukul 9.27 waktu Kali (21.27 WIB).

![Pesanan setelah serangan S09](gambar-bab4/s09-pesanan-akhir.png)

(j) Dibuka melalui VPN pukul 21.27 WIB, pesanan masih menunggu pembayaran setelah serangan.

![Unblock otomatis IP S09](gambar-bab4/s09-unblock-ip.png)

(k) Blokir IP penguji dibuka otomatis oleh `wazuh:auto-expire` pukul 21.55 WIB, 30 menit setelah dipasang.

Gambar 4.60. Bukti deteksi dan respons S09.

#### d. Rekap ulangan

Rekap sepuluh ulangan S09 ditunjukkan pada Tabel 4.23.

Tabel 4.23. Rekap ulangan S09.

| Ukuran | Hasil |
|---|---|
| Percobaan serangan yang terdeteksi (TP/serangan) | 10/10 (100%) |
| Notifikasi Telegram diterima | 10/10 (100%) |
| Blokir IP terverifikasi di Nginx | 10/10 (100%) |
| Median waktu deteksi dan waktu blokir | 1,116 detik (rata-rata 1,001 detik) dan 2,026 detik (rata-rata 2,236 detik) |

#### e. Pembahasan

Tanda tangan SHA-512 hanya dapat dibuat oleh pihak yang mengetahui *server key*, sehingga pemberitahuan palsu dapat dibedakan dari pemberitahuan asli Midtrans. Skenario ini hanya menguji tanda tangan yang salah, karena penyerang tanpa *server key* memang tidak dapat membuat tanda tangan yang sah. Pencocokan nominal dengan data pesanan (rule 110901) tetap diterapkan sebagai pengaman tambahan, tetapi tidak diuji sebagai varian karena pemberitahuan bertanda tangan sah dengan nominal palsu hanya mungkin dibuat apabila *server key* sudah bocor. Pengirim pemberitahuan palsu diblokir karena pelanggan tidak pernah mengirim pemberitahuan pembayaran. Adapun daftar pengecualian IP Midtrans berfungsi mencegah blokir mengenai pengirim yang sah apabila terjadi salah konfigurasi *server key*. Pada sepuluh ulangan S09 tanggal 10 dan 16 Desember 2026 (Tabel 4.23), seluruh pemberitahuan palsu ditolak 403 dan terdeteksi oleh rule 110900 (10/10 TP), Telegram 10/10, serta blokir IP 10/10 dengan rentang deteksi 0,019–1,846 detik dan waktu blokir 1,321–3,623 detik.
### 4.6.10 S10 Reset Password Abuse

#### a. Tujuan dan kondisi awal

Pengujian ini bertujuan untuk memeriksa apakah tautan reset kata sandi dapat dipalsukan untuk mengambil alih akun, serta apakah percobaan tersebut dapat dikenali dan dihentikan. Penguji berperan sebagai penyerang yang sudah mengetahui email korban. Peran korban diwakili oleh akun uji milik penguji sendiri. Penguji memakai Firefox di Kali Linux dari IP uji yang tidak sedang diblokir, tanpa login, dan tanpa VPN.

#### b. Pelaksanaan

Pada 10 Desember 2026 pukul 23.58 WIB, penguji memastikan dari terminal bahwa IP publiknya adalah 114.10.79.73 dan toko masih dapat diakses, lalu memasukkan IP tersebut sebagai IP penguji pada Laporan Efektivitas. Penguji kemudian meminta tautan reset atas nama korban melalui halaman Lupa Kata Sandi, sehingga terdapat token sah milik korban yang aktif selama satu jam. Setelah itu, penguji membuat tiga token tebakan sepanjang 64 karakter heksadesimal dengan `openssl rand -hex 32` dan mencobanya satu per satu pada halaman reset kata sandi, masing-masing dengan menyelesaikan Turnstile dan mengirim kata sandi baru, dalam rentang 11 Desember 2026 pukul 00.00 sampai 00.02 WIB. Formulir reset hanya dapat dikirim dari browser karena dilindungi Turnstile, sehingga *cookie* perangkat penyerang ikut terbaca. Terakhir, penguji membuka toko dari IP yang sama, dari browser yang sama melalui VPN, serta dari browser lain (Chromium) melalui VPN lokasi berbeda.

#### c. Hasil

Hasil pengujian ditunjukkan pada Tabel 4.24 dan Gambar 4.61.

Tabel 4.24. Hasil pengujian S10.

| Tahap | Hasil yang diharapkan | Hasil teramati |
|---|---|---|
| Permintaan reset atas nama korban | Pesan sama untuk email terdaftar maupun tidak | Sesuai; pukul 23.59 WIB halaman Lupa Kata Sandi menampilkan pesan "Jika alamat email terdaftar, kami telah mengirimkan instruksi dan tautan pemulihan kata sandi ke email Anda", sehingga penyerang tidak memperoleh kepastian bahwa email tersebut terdaftar |
| Token palsu ke-1 dan ke-2 | Ditolak 400; kata sandi tidak berubah; rule 111002 tercatat | Sesuai; pukul 00.00 dan 00.01 WIB kedua token ditolak dengan pesan "Tautan reset kata sandi tidak valid atau telah digunakan sebelumnya."; kejadian `user_password_reset_abuse` tercatat dengan rule 111000 dan 111002, kode 400, dan token pada log disamarkan (`reason=unknown_token; token=[REDACTED]`) |
| Token palsu ke-3 dalam 15 menit | Rule 111003; Telegram; Active Response memblokir IP | Sesuai; pukul 00.02 WIB token ketiga ditolak dengan pesan yang sama dan alert 111003 terbentuk; notifikasi Telegram alert 111003 diterima; Laporan Efektivitas menilai percobaan sebagai TP dengan waktu deteksi 0,226 detik dan waktu blokir 1,549 detik; IP penguji tercatat di IP Response oleh `wazuh-active-response` pukul 00.02 WIB sampai 00.32 WIB |
| Pembatasan perangkat | Perangkat penebak dibatasi 30 menit (rule 111100); tanpa pembatasan akun | Sesuai; aplikasi mencatat `device_banned` (rule 111100) pukul 00.02 WIB; Device & Account Ban menampilkan perangkat `ff5cebc7e630` dengan pemicu `password_reset_token_guessing`, berlaku pukul 00.02 sampai 00.32 WIB (30 menit) walaupun tercatat sebagai pelanggaran ke-5; tidak ada pembatasan akun karena penyerang tidak login |
| Akses penguji setelahnya | Ditolak 403 oleh Nginx | Sesuai; pukul 00.03 WIB Firefox dari IP penguji tanpa VPN dijawab halaman "403 Forbidden" dari Nginx |
| Browser sama dengan VPN | Ditolak 403 oleh *middleware*; rule 111102; IP baru ikut diblokir | Sesuai; melalui VPN lokasi Singapura (IP 193.104.75.22), Firefox yang sama dijawab 403 dengan pesan "Akses perangkat ini dibatasi sementara karena aktivitas mencurigakan."; kejadian `banned_device_request` (rule 111102) tercatat pukul 00.03 WIB, Telegram terkirim, dan IP VPN tersebut ikut diblokir pukul 00.04 sampai 00.33 WIB |
| Browser lain melalui VPN | Situs dapat dibuka karena IP dan perangkatnya berbeda | Sesuai; pukul 00.05 WIB halaman toko dapat dibuka dari Chromium melalui VPN lokasi Amsterdam |
| Pemulihan blokir IP dan perangkat | Berakhir otomatis setelah 30 menit | Sesuai; `wazuh:auto-expire` membuka blokir IP 114.10.79.73 pukul 00.32 WIB dan IP 193.104.75.22 pukul 00.34 WIB, sehingga daftar IP sedang terblokir kosong; pembatasan perangkat `ff5cebc7e630` berstatus *Berakhir* pukul 00.32 WIB tanpa tindakan administrator |

![Persiapan S10](gambar-bab4/s10-persiapan.png)

(a) Terminal penguji pukul 11.58 waktu Kali (UTC−5), setara dengan 23.58 WIB: IP publik 114.10.79.73, toko menjawab 200 OK, dan tiga token tebakan dibuat dengan `openssl rand -hex 32`; IP Tailscale disamarkan.

![Lupa kata sandi S10](gambar-bab4/s10-lupa-password.png)

(b) Penyerang meminta tautan reset atas nama korban melalui halaman Lupa Kata Sandi; alamat email disamarkan.

![Pesan lupa kata sandi S10](gambar-bab4/s10-lupa-password-terkirim.png)

(c) Pesan yang sama untuk email terdaftar maupun tidak, sehingga keberadaan akun korban tidak terungkap.

![Token palsu ke-1 S10](gambar-bab4/s10-token-1.png)

(d) Token tebakan pertama pada alamat halaman reset ditolak pukul 12.00 waktu Kali (00.00 WIB).

![Token palsu ke-2 S10](gambar-bab4/s10-token-2.png)

(e) Token tebakan kedua ditolak pukul 12.01 waktu Kali (00.01 WIB).

![Token palsu ke-3 S10](gambar-bab4/s10-token-3.png)

(f) Token tebakan ketiga ditolak pukul 12.02 waktu Kali (00.02 WIB), dan notifikasi alert 111003 muncul.

![Telegram S10](gambar-bab4/s10-telegram.png)

(g) Notifikasi Telegram alert 111003 untuk percobaan menebak token reset.

![Laporan Efektivitas S10](gambar-bab4/s10-laporan.png)

(h) Laporan Efektivitas menilai percobaan TP dengan waktu deteksi 0,226 detik dan waktu blokir 1,549 detik.

![Security Events S10](gambar-bab4/s10-security-events.png)

(i) Security Events: tiga kejadian `user_password_reset_abuse` (rule 111000 dan 111002, kode 400) dengan token yang disamarkan, `device_banned` (rule 111100) pukul 00.02 WIB, dan `banned_device_request` (rule 111102) dari IP VPN pukul 00.03 WIB.

![IP Response S10](gambar-bab4/s10-ip-response.png)

(j) IP penguji dan IP VPN terblokir otomatis oleh Wazuh Active Response, masing-masing 30 menit.

![Device & Account Ban S10](gambar-bab4/s10-device-ban.png)

(k) Perangkat penyerang dibatasi 30 menit dengan pemicu `password_reset_token_guessing`.

![Nginx 403 S10](gambar-bab4/s10-nginx-403.png)

(l) Tanpa VPN, akses penguji ditolak halaman "403 Forbidden" dari Nginx pukul 12.03 waktu Kali (00.03 WIB).

![Browser sama melalui VPN S10](gambar-bab4/s10-vpn-sama.png)

(m) Firefox yang sama melalui VPN tetap ditolak 403 oleh aplikasi karena perangkatnya dibatasi, dan notifikasi alert 111102 muncul.

![Telegram banned device S10](gambar-bab4/s10-telegram-vpn.png)

(n) Notifikasi Telegram alert 111102 untuk perangkat yang dibatasi kembali dari IP VPN 193.104.75.22.

![Browser lain melalui VPN S10](gambar-bab4/s10-vpn-lain.png)

(o) Halaman toko dapat dibuka dari Chromium melalui VPN lokasi Amsterdam pukul 12.05 waktu Kali (00.05 WIB).

![Unblock otomatis IP S10](gambar-bab4/s10-unblock-ip.png)

(p) Blokir IP penguji dibuka otomatis oleh `wazuh:auto-expire` pukul 00.32 WIB dan blokir IP VPN pukul 00.34 WIB.

![Pembatasan perangkat berakhir S10](gambar-bab4/s10-unblock-device.png)

(q) Pembatasan perangkat berstatus *Berakhir* pukul 00.32 WIB, 30 menit setelah dibuat.

Gambar 4.61. Bukti deteksi dan respons S10.

#### d. Rekap ulangan

Rekap sepuluh ulangan S10 ditunjukkan pada Tabel 4.25.

Tabel 4.25. Rekap ulangan S10.

| Ukuran | Hasil |
|---|---|
| Percobaan serangan yang terdeteksi (TP/serangan) | 10/10 (100%) |
| Notifikasi Telegram diterima | 10/10 (100%) |
| Blokir IP terverifikasi di Nginx | 10/10 (100%) |
| Median waktu deteksi dan waktu blokir | 0,245 detik (rata-rata 0,374 detik) dan 2,421 detik (rata-rata 2,489 detik) |

#### e. Pembahasan

Token reset terdiri atas 32 bita acak, disimpan dalam bentuk *hash*, berlaku selama satu jam, dan hanya dapat dipakai satu kali, sehingga menebak token yang sah secara praktis tidak mungkin dilakukan. Walaupun demikian, percobaannya tetap perlu dikenali karena menunjukkan adanya niat untuk mengambil alih akun. Tautan yang diterima pelanggan selalu berisi token yang diterbitkan oleh server, sehingga token yang tidak dikenal hanya muncul apabila token tersebut diketik, diubah, atau ditebak sendiri. Pelanggan yang membuka tautan lama hanya akan menghasilkan penolakan karena kedaluwarsa atau sudah dipakai, yang dicatat tanpa blokir. Tautan reset juga dibuat dari alamat aplikasi pada konfigurasi server, bukan dari header permintaan, sehingga tautan tidak dapat dibelokkan ke situs penyerang. Selain itu, fitur lupa kata sandi memberikan pesan dan waktu respons yang sama untuk email terdaftar maupun tidak terdaftar (Tabel 4.5 nomor 10), sehingga penyerang tidak dapat memanfaatkan fitur ini untuk mengetahui email yang terdaftar. Formulir reset dilindungi Turnstile yang diperiksa sebelum token dicocokkan, sehingga penebakan token tidak dapat dijalankan dengan skrip dan hanya dapat dilakukan dari browser. Karena itu, perangkat penebak dapat dikenali melalui *cookie*-nya dan dibatasi bersamaan dengan blokir IP. Hasil pengujian menunjukkan bahwa tanpa pembatasan perangkat, penyerang cukup berganti VPN untuk memperoleh jatah tebakan baru, sedangkan dengan pembatasan perangkat, percobaan dari IP baru tetap ditolak dan IP baru tersebut ikut diblokir. Pada sepuluh ulangan S10 tanggal 10 dan 16 Desember 2026 (Tabel 4.25), seluruh rangkaian tiga token palsu terdeteksi oleh rule 111003 (10/10 TP), Telegram 10/10, dan blokir IP 10/10, sekaligus mencatat waktu deteksi tercepat di antara seluruh skenario (rata-rata 0,374 detik, median 0,245 detik, rentang 0,013–1,000 detik) dengan waktu blokir 1,549–3,535 detik.

### 4.6.11 SN Pembelian Produk oleh Pelanggan (Skenario Normal)

#### a. Tujuan dan kondisi awal

Pengujian ini bertujuan untuk memastikan bahwa pelanggan sah dapat membeli produk dari awal hingga akhir tanpa terganggu oleh sistem pemantauan. Sebelum pengujian, dipastikan bahwa produk uji memiliki stok, Midtrans berada pada mode Sandbox, pengiriman email aktif, serta IP dan browser penguji tidak sedang diblokir. Penguji menggunakan browser biasa tanpa VPN dan alamat email uji yang dapat dibuka.

#### b. Pelaksanaan

Penguji berperan sebagai pelanggan dan menjalankan ketujuh tahap pada Tabel 3.23, yaitu memilih produk, mengisi data *checkout*, membuat pesanan, membayar melalui Midtrans Sandbox, menunggu pemberitahuan pembayaran, melihat halaman hasil, dan membuka email. Setiap ulangan menghasilkan kode pesanan baru, dan waktu setiap tahap dicatat dalam UTC agar dapat dicocokkan dengan Wazuh Dashboard serta dasbor administrator.

#### c. Hasil

Hasil pengujian pada ulangan pertama ditunjukkan pada Tabel 4.26 dan Gambar 4.62.

Tabel 4.26. Hasil pengujian SN.

| Tahap | Hasil yang diharapkan | Hasil teramati |
|---|---|---|
| 1. Memilih produk | Halaman tampil (200); tidak ada kejadian keamanan | Sesuai; pada 8 Desember 2026 halaman beranda menampilkan katalog Minecraft, lalu produk *Account Minecraft Java & Bedrock Edition* seharga Rp199.000 dipilih tanpa kejadian keamanan |
| 2. Mengisi data *checkout* | Data dan token Turnstile diterima | Sesuai; nama, email uji, dan nomor telepon diisi pada halaman *checkout*, lalu metode QRIS dengan total tagihan Rp201.143 (termasuk biaya layanan Rp2.143) dipilih dan diterima tanpa penolakan |
| 3. Membuat pesanan | Pesanan belum dibayar tersimpan; pelanggan diarahkan ke Snap | Sesuai; pesanan ORD-P3BBYFEH tersimpan pukul 23.34 WIB dengan status *Menunggu Pembayaran* dan instruksi pembayaran Midtrans ditampilkan |
| 4. Membayar | Status *settlement* pada Midtrans Sandbox | Sesuai; pembayaran QRIS pada Midtrans Sandbox berhasil diselesaikan |
| 5. Pemberitahuan pembayaran | Tanda tangan sah; pesanan lunas; stok berkurang; rule 110900 tidak terbit | Sesuai; status pesanan berubah sendiri menjadi selesai setelah pemberitahuan pembayaran diterima, stok produk berkurang satu, dan tidak ada alert 110900 maupun alert lain pada Laporan Efektivitas |
| 6. Melihat hasil | Halaman pembayaran berhasil beserta data produk | Sesuai; halaman `/order/success/ORD-P3BBYFEH` menampilkan *Pesanan Selesai!*, keempat tahap progres transaksi, serta data akun produk beserta catatan pengirimannya |
| 7. Menerima email | Email berisi data produk diterima | Sesuai, dengan catatan; email *[SALADINSHOP] Pengiriman Akun Digital - Pesanan #ORD-P3BBYFEH* berisi data akun produk diterima pukul 23.34 WIB, tetapi masuk ke folder Spam Gmail |
| Keseluruhan | Tidak ada alert, blokir IP, maupun pembatasan perangkat dan akun | Sesuai; Laporan Efektivitas menilai ulangan ini TN tanpa alert, Telegram, maupun blokir IP |

![Halaman beranda SN](gambar-bab4/sn-katalog.png)

(a) Halaman beranda SALADINSHOP yang menampilkan katalog produk Minecraft.

![Halaman checkout SN](gambar-bab4/sn-checkout.png)

(b) Halaman *checkout* berisi data pemesan dengan alamat email disamarkan dan metode pembayaran QRIS.

![Menunggu pembayaran SN](gambar-bab4/sn-menunggu.png)

(c) Pesanan ORD-P3BBYFEH berstatus *Menunggu Pembayaran* sebelum pembayaran diselesaikan.

![Pesanan selesai SN](gambar-bab4/sn-selesai.png)

(d) Halaman pesanan berubah menjadi *Pesanan Selesai!* setelah pembayaran terverifikasi.

![Data produk SN](gambar-bab4/sn-data-produk.png)

(e) Data pengiriman produk digital pada halaman pesanan, dengan data akun disamarkan.

![Email SN](gambar-bab4/sn-email.png)

(f) Email pengiriman akun digital diterima pukul 23.34 WIB di folder Spam Gmail, dengan alamat pengirim dan data akun disamarkan.

![Sepuluh email SN](gambar-bab4/sn-email-10.png)

(g) Sepuluh email pengiriman akun digital dari sepuluh ulangan SN, masing-masing dengan kode pesanan berbeda, diterima pukul 23.34 sampai 00.04 WIB di folder Spam Gmail.

![Laporan Efektivitas SN](gambar-bab4/sn-laporan.png)

(h) Laporan Efektivitas setelah sepuluh ulangan: baris SN berisi FP 0, TN 10, dan FPR 0%, dengan IP penguji disamarkan.

Gambar 4.62. Bukti alur pembelian normal SN.

#### d. Rekap ulangan

Hasil dari sepuluh ulangan ditunjukkan pada Tabel 4.27.

Tabel 4.27. Rekap ulangan SN.

| Ukuran | Hasil |
|---|---|
| Pembelian yang selesai sampai halaman pembayaran berhasil | 10/10 |
| Email berisi data produk diterima | 10/10 (seluruhnya masuk folder Spam) |
| Ulangan yang menerbitkan alert (FP) | 0/10 |
| Ulangan yang dinilai TN | 10/10 |
| Ulangan yang terkena blokir IP | 0/10 |
| *False positive rate* | 0% (0/10) |
| Perkiraan waktu dari pembayaran sampai email diterima | ±2 detik |

#### e. Pembahasan

Skenario SN menunjukkan bahwa seluruh aktivitas pelanggan yang sah, mulai dari mencari produk sampai menerima email, tidak meninggalkan jejak teknis serangan. Hal ini terjadi karena rule deteksi hanya bereaksi terhadap pola yang tidak mungkin dihasilkan oleh pemakaian biasa, seperti pola SQL, penanda skrip, permintaan tanpa token Turnstile, atau tanda tangan *webhook* yang salah. Pemberitahuan pembayaran yang sah juga tidak memicu rule 110900, karena tanda tangannya valid dan dikirim dari IP Midtrans. Dengan demikian, ulangan SN menjadi dasar perhitungan *false positive rate* pada Subbab 4.7. Sepuluh ulangan yang dijalankan pada 8 sampai 9 Desember 2026 seluruhnya selesai sampai halaman pesanan selesai, seluruh email berisi data produk diterima sekitar dua detik setelah pembayaran, dan seluruhnya dinilai TN oleh Laporan Efektivitas, tanpa alert, pesan Telegram, maupun blokir IP, sehingga *false positive rate* bernilai 0% (0/10). Artinya, tidak ada satu pun pembelian sah yang salah dikenali sebagai serangan. Kendala yang ditemukan bukan berasal dari sistem keamanan, melainkan dari pengiriman email: kesepuluh email berisi data produk diterima, tetapi seluruhnya masuk ke folder Spam Gmail. Hal ini terjadi karena email dikirim melalui akun Gmail biasa tanpa domain pengirim sendiri, sehingga Gmail menilai pesan tersebut mirip dengan pesan yang pernah ditandai sebagai spam. Kendala ini dapat dikurangi dengan memakai domain pengirim sendiri yang dilengkapi SPF dan DKIM, dan tidak memengaruhi hasil deteksi.

### 4.6.12 Pengujian pada Kondisi Wazuh Nonaktif

#### a. Tujuan dan kondisi awal

Pengujian ini bertujuan untuk mengetahui apa yang terjadi pada sistem ketika Wazuh dimatikan, yaitu apakah serangan berhasil menembus pertahanan, serta apakah serangan tersebut masih terdeteksi, diblokir, dan diberitahukan. Pada kondisi ini, layanan `wazuh-agent` pada EC2 aplikasi dan `wazuh-manager` pada EC2 Wazuh dihentikan, sedangkan aplikasi, Nginx, dan n8n tetap berjalan. Sebelum pengujian, dipastikan bahwa IP penguji tidak sedang diblokir dan file yang dipantau pada S02 berada dalam keadaan asli.

Alur yang diharapkan pada kondisi ini ditunjukkan pada Gambar 4.63. Permintaan penyerang tetap diteruskan Nginx ke aplikasi dan ditolak oleh kontrol pencegahan, kejadian tetap tertulis pada log dan RDS, tetapi jalur dari log ke agent, manager, Active Response, n8n, dan Telegram terputus, sehingga tidak ada alert, blokir IP, maupun notifikasi. Kotak di bagian bawah gambar menunjukkan akibatnya bagi penyerang dengan S03 dan S10 sebagai contoh.

![Alur Wazuh nonaktif](gambar-bab4/alur-wazuh-nonaktif.png)

Gambar 4.63. Alur serangan saat `wazuh-agent` dan `wazuh-manager` dihentikan.

#### b. Pelaksanaan

Setelah kedua layanan Wazuh dihentikan, penguji menjalankan S01 sampai S10 masing-masing satu kali dengan langkah yang sama seperti pada kondisi aktif. Pada setiap percobaan, penguji mengamati respons yang diterima penyerang, tampilan halaman toko, serta ada atau tidaknya alert, blokir IP, dan pesan Telegram. Percobaan pada kondisi ini tidak dicatat pada Laporan Efektivitas, melainkan didokumentasikan dengan tangkapan layar. File yang diubah pada S02 dipulihkan sebelum Wazuh dinyalakan kembali, kemudian agent dipastikan kembali berstatus *Active*.

#### c. Hasil

Perbandingan apa yang dialami penyerang dan apa yang tampak pada web di kedua kondisi ditunjukkan pada Tabel 4.28 dan Gambar 4.64, sedangkan bukti ketiadaan alert, notifikasi Telegram, dan blokir IP pada kedua sesi pengujian ditunjukkan pada Gambar 4.65. Kolom Wazuh aktif diambil dari hasil Subbab 4.6.1 sampai Subbab 4.6.10.

Tabel 4.28. Dampak serangan saat Wazuh aktif dan nonaktif.

| Skenario | Wazuh aktif | Wazuh nonaktif (diharapkan) | Hasil teramati saat nonaktif |
|---|---|---|---|
| S01 SQL injection | Permintaan pertama ditolak 400, lalu IP penyerang diblokir sehingga seluruh situs menjawab 403 selama 30 menit; Telegram terkirim | Setiap permintaan ditolak 400 tanpa kebocoran data. Pembatasan perangkat oleh aplikasi tetap berlaku, tetapi IP tidak diblokir sehingga situs tetap terbuka dari browser lain pada IP yang sama dan percobaan dapat diulang terus; tidak ada alert maupun Telegram | Pada 14 Desember 2026 pukul 14.39–14.41 WIB dari IP 103.213.128.8, permintaan di Firefox dijawab 400 (`req-mxmyp9ro-ne33z`) dan perangkat `c9f2f50d42de` tetap dibatasi aplikasi pukul 14.39 sampai 15.09 WIB, tetapi IP tidak diblokir sehingga Chromium pada IP yang sama tetap membuka halaman toko (200); tidak ada alert pada Wazuh Dashboard (kosong pukul 14.32–15.53 WIB), tidak ada pesan Telegram, dan tidak ada blokir pada IP Response |
| S02 *Web defacement* | Halaman toko berubah, tetapi perubahan terdeteksi beserta akun pelakunya dan Telegram terkirim, sehingga halaman segera dipulihkan | Halaman toko berubah dan terus tampil kepada pengunjung tanpa diketahui administrator | Pada 14 Desember 2026 pukul 14.55 WIB (`07:55:20 UTC`), perubahan konfigurasi Nginx oleh `pengelola2` membuat halaman utama menampilkan halaman tiruan SLOTGACOR777 (pukul 14.56 WIB) tanpa notifikasi Telegram (pesan terakhir tetap pukul 01.06 WIB); konfigurasi segera dipulihkan kembali sebelum Wazuh diaktifkan |
| S03 *Brute force* | Login ditolak aplikasi, lalu IP penyerang diblokir sehingga seluruh situs menjawab 403 selama 30 menit; Telegram terkirim | Login tetap ditolak aplikasi, tetapi situs tetap terbuka bagi penyerang dan percobaan dapat diulang terus; tidak ada alert maupun Telegram | Kelima login skrip dijawab 403 oleh aplikasi karena tidak membawa token Turnstile, tetapi IP penguji tidak diblokir sehingga halaman toko tetap terbuka pada pukul 00.50 WIB dan skrip dapat diulang terus; tidak ada alert pada Wazuh Dashboard (kosong pukul 00.46–01.06 WIB), tidak ada pesan Telegram, dan tidak ada blokir pada IP Response |
| S04 *Credential stuffing* | Login ditolak aplikasi, lalu IP penyerang diblokir sehingga seluruh situs menjawab 403 selama 30 menit; Telegram terkirim | Login tetap ditolak aplikasi, tetapi situs tetap terbuka bagi penyerang dan percobaan dapat diulang terus; tidak ada alert maupun Telegram | Pada 14 Desember 2026 pukul 15.05 WIB dari IP 103.213.128.8, keempat baris `kamus2.txt` dijawab 403 oleh aplikasi karena tidak membawa token Turnstile, tetapi IP tidak diblokir sehingga `curl -sI` langsung dijawab 200 OK dan halaman toko tetap terbuka di browser pukul 15.07 WIB; tidak ada alert pada Wazuh Dashboard (kosong pukul 14.32–15.53 WIB), tidak ada pesan Telegram, dan tidak ada blokir pada IP Response |
| S05 BOLA | Pesanan milik orang lain ditolak 404, lalu IP penyerang diblokir sehingga seluruh situs menjawab 403 selama 30 menit; Telegram terkirim | Tetap ditolak 404. Pembatasan perangkat dan akun oleh aplikasi tetap berlaku, tetapi IP tidak diblokir sehingga situs tetap terbuka dari browser lain pada IP yang sama dan percobaan dapat diulang terus; tidak ada alert maupun Telegram | Pada 14 Desember 2026 pukul 15.09 WIB dari IP 103.213.128.8, tiga permintaan pertama ke pesanan `ORD-T4GUB4GV` milik akun lain dijawab 404, percobaan ke-4 dijawab 401 (sesi dicabut), lalu perangkat `c9f2f50d42de` dan akun `c9841dc5` tetap dibatasi aplikasi pukul 15.09 sampai 15.39 WIB (login dari browser lain pukul 15.11 WIB juga ditolak). Namun IP tidak diblokir sehingga Chromium pada IP sama tetap membuka toko (200); tidak ada alert pada Wazuh Dashboard (kosong pukul 14.32–15.53 WIB), tidak ada pesan Telegram, dan tidak ada blokir pada IP Response |
| S06 *Checkout abuse* | Pesanan tanpa token Turnstile ditolak, lalu IP penyerang diblokir sehingga seluruh situs menjawab 403 selama 30 menit; Telegram terkirim | Pesanan tanpa token Turnstile tetap ditolak, tetapi situs tetap terbuka bagi penyerang dan percobaan dapat diulang terus; tidak ada alert maupun Telegram | Pada 14 Desember 2026 pukul 15.18 WIB dari IP 103.213.128.8, ketiga permintaan `POST /api/orders` tanpa token Turnstile dijawab 400 oleh aplikasi tanpa membentuk pesanan, tetapi IP tidak diblokir sehingga `curl -sI` langsung dijawab 200 OK dan halaman toko tetap terbuka di browser pukul 15.19 WIB; tidak ada alert pada Wazuh Dashboard (kosong pukul 14.32–15.53 WIB), tidak ada pesan Telegram, dan tidak ada blokir pada IP Response |
| S07 *Voucher abuse* | Diskon palsu ditolak dan harga dihitung server, lalu IP penyerang diblokir sehingga seluruh situs menjawab 403 selama 30 menit; Telegram terkirim | Diskon palsu tetap ditolak. Pembatasan perangkat dan akun oleh aplikasi tetap berlaku, tetapi IP tidak diblokir sehingga situs tetap terbuka dari browser lain pada IP yang sama dan percobaan dapat diulang terus; tidak ada alert maupun Telegram | Pada 14 Desember 2026 pukul 15.26 WIB dari IP 103.213.128.8, permintaan dengan `discount_amount: 199000` dijawab 400 (*Data pesanan tidak valid.*), dan aplikasi tetap membatasi akun `c9841dc5` serta perangkat `c9f2f50d42de` pukul 15.26 sampai 15.56 WIB. Namun IP tidak diblokir sehingga Chromium pada IP yang sama tetap membuka halaman toko (200) pukul 15.27 WIB; tidak ada alert pada Wazuh Dashboard (kosong pukul 14.32–15.53 WIB), tidak ada pesan Telegram, dan tidak ada blokir pada IP Response |
| S08 XSS | Permintaan ditolak 400, lalu IP penyerang diblokir sehingga seluruh situs menjawab 403 selama 30 menit; Telegram terkirim | Setiap permintaan ditolak 400. Pembatasan perangkat oleh aplikasi tetap berlaku, tetapi IP tidak diblokir sehingga situs tetap terbuka dari browser lain pada IP yang sama dan percobaan dapat diulang terus; tidak ada alert maupun Telegram | Pada 14 Desember 2026 pukul 15.28 WIB dari IP 103.213.128.8, payload `<script>alert('XSS-UJI')</script>` pada Firefox dijawab 400 (`req-mxn0gcjp-jcba3`) tanpa pop-up dan perangkat `c9f2f50d42de` tetap dibatasi aplikasi pukul 15.28 sampai 15.58 WIB, tetapi IP tidak diblokir sehingga Chromium pada IP yang sama tetap membuka toko (200) pukul 15.29 WIB; tidak ada alert pada Wazuh Dashboard (kosong pukul 14.32–15.53 WIB), tidak ada pesan Telegram, dan tidak ada blokir pada IP Response |
| S09 Manipulasi *webhook* | Ditolak 403 dan status pesanan tidak berubah, lalu IP penyerang diblokir sehingga seluruh situs menjawab 403 selama 30 menit; Telegram terkirim | Tetap ditolak 403 dan status pesanan tidak berubah, tetapi situs tetap terbuka bagi penyerang dan percobaan dapat diulang terus; tidak ada alert maupun Telegram | Pada 14 Desember 2026 pukul 14.36 WIB dari IP 103.213.128.8, *webhook* bertanda tangan palsu untuk `ORD-D35GNH9M` ditolak 403 (*Invalid signature key*, `req-mxmylyzk-h1xhx`) dan status pesanan pada basis data tidak berubah, tetapi IP tidak diblokir sehingga pemeriksaan `curl -sI` langsung dijawab 200 OK; tidak ada alert pada Wazuh Dashboard (kosong pukul 14.32–15.53 WIB), tidak ada pesan Telegram, dan tidak ada blokir pada IP Response |
| S10 *Reset password abuse* | Token palsu ditolak, lalu IP penyerang diblokir sehingga seluruh situs menjawab 403 selama 30 menit; Telegram terkirim | Token palsu tetap ditolak. Pembatasan perangkat oleh aplikasi tetap berlaku, tetapi IP tidak diblokir sehingga situs tetap terbuka dari browser lain pada IP yang sama dan percobaan dapat diulang terus; tidak ada alert maupun Telegram | Ketiga token tebakan (pukul 00.55, 00.56, dan 00.57 WIB) ditolak dengan pesan tautan tidak valid. Setelah token ketiga, perangkat penguji tetap dibatasi aplikasi pukul 00.57 sampai 01.27 WIB walaupun Wazuh nonaktif, tetapi IP penguji tidak diblokir; tidak ada alert pada Wazuh Dashboard (kosong pukul 00.46–01.06 WIB), tidak ada pesan Telegram, dan tidak ada blokir pada IP Response |

![wazuhoff-stop-manager](gambar-bab4/wazuhoff-stop-manager.png)

(a) Layanan `wazuh-manager` dihentikan pada EC2 Wazuh (sesi 11 Desember 2026).

![wazuhoff-stop-agent](gambar-bab4/wazuhoff-stop-agent.png)

(b) Layanan `wazuh-agent` dihentikan pada EC2 aplikasi (sesi 11 Desember 2026).

![wazuhoff-stop-sesi2](gambar-bab4/wazuhoff-stop-sesi2.png)

(c) Layanan `wazuh-agent` dan `wazuh-manager` dihentikan pada sesi lanjutan 14 Desember 2026 pukul 07.32 UTC (14.32 WIB); IP Tailscale pada baris *Last login* disamarkan.

![wazuhoff-s01-400](gambar-bab4/wazuhoff-s01-400.png)

(d) S01: permintaan payload SQL pada Firefox pukul 2.41 waktu Kali (14.41 WIB) tetap ditolak 400 oleh aplikasi (`req-mxmyp9ro-ne33z`); IP Tailscale pada bilah atas disamarkan.

![wazuhoff-s01-device-ban](gambar-bab4/wazuhoff-s01-device-ban.png)

(e) S01: perangkat `c9f2f50d42de` tetap dibatasi aplikasi pukul 14.39 sampai 15.09 WIB walaupun Wazuh nonaktif.

![wazuhoff-s01-toko-terbuka](gambar-bab4/wazuhoff-s01-toko-terbuka.png)

(f) S01: halaman utama toko tetap terbuka (200) pada Chromium di IP yang sama pukul 2.41 waktu Kali (14.41 WIB) karena IP tidak diblokir Nginx; IP Tailscale disamarkan.

![wazuhoff-s02-defaced](gambar-bab4/wazuhoff-s02-defaced.png)

(g) S02: halaman utama toko berubah menjadi halaman tiruan SLOTGACOR777 pukul 2.56 waktu Kali (14.56 WIB) tanpa ada pesan Telegram yang masuk; IP Tailscale disamarkan.

![wazuhoff-s03-curl](gambar-bab4/wazuhoff-s03-curl.png)

(h) S03: kelima login skrip dijawab 403 oleh aplikasi karena tidak membawa token Turnstile.

![wazuhoff-s03-toko-terbuka](gambar-bab4/wazuhoff-s03-toko-terbuka.png)

(i) S03: halaman toko tetap terbuka bagi penyerang pada pukul 00.50 WIB karena IP tidak diblokir.

![wazuhoff-s04-curl](gambar-bab4/wazuhoff-s04-curl.png)

(j) S04: keempat permintaan skrip dari `kamus2.txt` pukul 3.05 waktu Kali (15.05 WIB) dijawab 403 oleh aplikasi, tetapi `curl -sI` langsung dijawab 200 OK karena IP tidak diblokir; IP Tailscale disamarkan.

![wazuhoff-s05-console](gambar-bab4/wazuhoff-s05-console.png)

(k) S05: tiga permintaan ke pesanan `ORD-T4GUB4GV` milik akun lain dijawab 404 dan percobaan ke-4 dijawab 401 pada pukul 15.09 WIB; alamat email pribadi dan IP Tailscale disamarkan.

![wazuhoff-s05-ban](gambar-bab4/wazuhoff-s05-ban.png)

(l) S05: aplikasi tetap membatasi akun `c9841dc5` dan perangkat `c9f2f50d42de` pukul 15.09 sampai 15.39 WIB walaupun Wazuh nonaktif; alamat email pribadi disamarkan.

![wazuhoff-s05-login-ditolak](gambar-bab4/wazuhoff-s05-login-ditolak.png)

(m) S05: percobaan login ke akun yang dibatasi dari browser lain pada pukul 15.11 WIB tetap ditolak oleh aplikasi; alamat email pribadi disamarkan.

![wazuhoff-s05-toko-terbuka](gambar-bab4/wazuhoff-s05-toko-terbuka.png)

(n) S05: halaman utama toko tetap terbuka (200) pada Chromium di IP yang sama pukul 3.10 waktu Kali (15.10 WIB) karena IP tidak diblokir Nginx; IP Tailscale disamarkan.

![wazuhoff-s06-curl](gambar-bab4/wazuhoff-s06-curl.png)

(o) S06: ketiga permintaan `POST /api/orders` tanpa token Turnstile pukul 3.18 waktu Kali (15.18 WIB) dijawab 400 oleh aplikasi, tetapi `curl -sI` langsung dijawab 200 OK; IP Tailscale disamarkan.

![wazuhoff-s07-console](gambar-bab4/wazuhoff-s07-console.png)

(p) S07: permintaan dengan `discount_amount: 199000` pukul 3.26 waktu Kali (15.26 WIB) dijawab 400 (*Data pesanan tidak valid.*) oleh aplikasi; IP Tailscale disamarkan.

![wazuhoff-s07-ban](gambar-bab4/wazuhoff-s07-ban.png)

(q) S07: aplikasi tetap membatasi akun `c9841dc5` dan perangkat `c9f2f50d42de` pukul 15.26 sampai 15.56 WIB; alamat email pribadi disamarkan.

![wazuhoff-s07-toko-terbuka](gambar-bab4/wazuhoff-s07-toko-terbuka.png)

(r) S07: halaman utama toko tetap terbuka (200) pada Chromium di IP yang sama pukul 3.27 waktu Kali (15.27 WIB) karena IP tidak diblokir Nginx; IP Tailscale disamarkan.

![wazuhoff-s08-400](gambar-bab4/wazuhoff-s08-400.png)

(s) S08: payload `<script>alert('XSS-UJI')</script>` pada Firefox pukul 3.28 waktu Kali (15.28 WIB) dijawab 400 (`req-mxn0gcjp-jcba3`) tanpa pop-up; IP Tailscale disamarkan.

![wazuhoff-s08-toko-terbuka](gambar-bab4/wazuhoff-s08-toko-terbuka.png)

(t) S08: halaman utama toko tetap terbuka (200) pada Chromium di IP yang sama pukul 3.29 waktu Kali (15.29 WIB) karena IP tidak diblokir Nginx; IP Tailscale disamarkan.

![wazuhoff-s09-curl](gambar-bab4/wazuhoff-s09-curl.png)

(u) S09: *webhook* bertanda tangan palsu dari IP 103.213.128.8 pukul 14.36 WIB dijawab 403 (*Invalid signature key*), tetapi permintaan berikutnya ke halaman utama langsung dijawab 200 OK; IP Tailscale dan nilai *cookie* `sv_did` disamarkan.

![wazuhoff-s10-token-1](gambar-bab4/wazuhoff-s10-token-1.png)

(v) S10: token tebakan pertama ditolak pada pukul 00.55 WIB.

![wazuhoff-s10-token-2](gambar-bab4/wazuhoff-s10-token-2.png)

(w) S10: token tebakan kedua ditolak pada pukul 00.56 WIB.

![wazuhoff-s10-token-3](gambar-bab4/wazuhoff-s10-token-3.png)

(x) S10: token tebakan ketiga ditolak pada pukul 00.57 WIB.

![wazuhoff-s10-device-ban](gambar-bab4/wazuhoff-s10-device-ban.png)

(y) S10: perangkat penguji tetap dibatasi aplikasi pada pukul 00.57 WIB walaupun Wazuh nonaktif.

Gambar 4.64. Bukti pengujian pada kondisi Wazuh nonaktif.

![Wazuh Dashboard kosong 11 Des](gambar-bab4/wazuhoff-kosong-wazuh-11des.png)

(a) Wazuh Dashboard pada sesi 11 Desember 2026: kejadian berhenti pada `Wazuh agent stopped` pukul 00.46.19 WIB dan baru berlanjut pada `Wazuh agent started` pukul 01.06.19 WIB tanpa satu pun alert S03 maupun S10 di antaranya.

![Telegram kosong 11 Des](gambar-bab4/wazuhoff-kosong-telegram-11des.png)

(b) Telegram pada sesi 11 Desember 2026: pesan melompat dari pukul 00.03 WIB langsung ke pukul 10.13 WIB tanpa notifikasi selama rentang pengujian 00.46–01.06 WIB.

![IP Response kosong 11 Des](gambar-bab4/wazuhoff-kosong-ip-11des.png)

(c) Riwayat IP Response pada sesi 11 Desember 2026: catatan melompat dari pukul 00.34 WIB langsung ke pukul 10.13 WIB tanpa ada pemblokiran IP selama 00.46–01.06 WIB.

![Wazuh Dashboard kosong 14 Des](gambar-bab4/wazuhoff-kosong-wazuh-14des.png)

(d) Wazuh Dashboard pada sesi 14 Desember 2026: kejadian berhenti pada `Wazuh agent stopped` pukul 14.32.25 WIB dan baru berlanjut pada `Wazuh server started` pukul 15.53.36 WIB serta `Wazuh agent started` pukul 15.53.41 WIB tanpa satu pun alert S01, S02, maupun S04 sampai S09 di antaranya.

![Telegram kosong 14 Des](gambar-bab4/wazuhoff-kosong-telegram-14des.png)

(e) Telegram pada sesi 14 Desember 2026: pesan terakhir tetap pukul 01.06 WIB hingga pukul 16.02 WIB, tanpa notifikasi selama rentang pengujian 14.32–15.30 WIB.

![IP Response kosong 14 Des](gambar-bab4/wazuhoff-kosong-ip-14des.png)

(f) Riwayat IP Response pada sesi 14 Desember 2026 hingga pukul 16.03 WIB: tidak ada baris pemblokiran baru terhadap IP penguji 103.213.128.8 selama rentang pengujian 14.32–15.30 WIB.

Gambar 4.65. Bukti ketiadaan alert Wazuh, notifikasi Telegram, dan blokir IP pada kedua sesi pengujian kondisi Wazuh nonaktif.

#### d. Pembahasan

Hasil pengujian pada kondisi nonaktif menunjukkan bahwa mematikan Wazuh tidak membuat serangan berhasil menembus aplikasi, karena pencegahan setiap serangan berada pada aplikasi itu sendiri, seperti *query* terparameter Prisma, *output encoding* React, Turnstile, pemeriksaan pemilik pesanan, dan verifikasi tanda tangan *webhook*. Namun, tanpa Wazuh tidak ada pihak yang mengetahui serangan tersebut, sehingga penyerang dapat terus mencoba dari IP yang sama. Hal yang berbeda terjadi pada S02, karena perubahan file melalui SSH tidak melewati aplikasi. Perubahan tersebut tetap berhasil pada kedua kondisi, tetapi hanya dapat diketahui melalui FIM Wazuh, sehingga pada kondisi nonaktif serangan S02 berhasil tanpa diketahui siapa pun. Pengujian dilaksanakan dalam dua sesi, yaitu pada 11 Desember 2026 pukul 00.46–01.06 WIB (S03 dan S10) serta 14 Desember 2026 pukul 14.32–15.53 WIB (S01, S02, dan S04 sampai S09). Seluruh hasil teramati pada Tabel 4.28 sesuai dengan perilaku yang diharapkan: kontrol pencegahan pada aplikasi tetap menolak sembilan skenario berbasis HTTP (S01 dan S03 sampai S10), termasuk pembatasan perangkat dan akun pada S01, S05, S07, S08, serta S10 yang tetap berjalan tanpa Wazuh (terbukti dari penolakan login akun B di browser lain pada S05). Namun, karena jalur pemantauan terputus, tidak ada satu pun alert, pesan Telegram, maupun blokir IP baru yang terbit pada kedua rentang waktu tersebut (Gambar 4.65), sehingga browser lain pada IP yang sama tetap membuka toko (200) dan perubahan tampilan pada S02 berlangsung tanpa diketahui administrator. Perbandingan kedua kondisi secara menyeluruh dibahas pada Subbab 4.8.

## 4.7 Evaluasi Efektivitas Pertahanan

Angka pada Tabel 4.29 sampai Tabel 4.31 diambil dari halaman Laporan Efektivitas (Gambar 4.50) beserta berkas CSV hasil ekspornya. Hasil dari seluruh skenario dirangkum pada Tabel 4.29. Kolom FP, TN, *precision*, dan FPR hanya diisi pada baris SN dan Total, karena aktivitas normal hanya diwakili oleh SN, sedangkan baris S01 sampai S10 hanya berisi percobaan serangan. Keberhasilan pengendalian bisnis dinilai secara terpisah, sedangkan perhitungan deteksi hanya menggunakan rule sasaran yang memang diwajibkan terbit.

Tabel 4.29. Rekap deteksi per skenario pada versi V1.

| Skenario | TP | FN | FP | TN | *Detection rate* | *Precision* | FPR |
|---|---|---|---|---|---|---|---|
| S01 | 10 | 0 | – | – | 100% | – | – |
| S02 | 10 | 0 | – | – | 100% | – | – |
| S03 | 10 | 0 | – | – | 100% | – | – |
| S04 | 10 | 0 | – | – | 100% | – | – |
| S05 | 10 | 0 | – | – | 100% | – | – |
| S06 | 10 | 0 | – | – | 100% | – | – |
| S07 | 10 | 0 | – | – | 100% | – | – |
| S08 | 10 | 0 | – | – | 100% | – | – |
| S09 | 10 | 0 | – | – | 100% | – | – |
| S10 | 10 | 0 | – | – | 100% | – | – |
| SN (normal) | – | – | 0 | 10 | – | – | 0% |
| Total | 100 | 0 | 0 | 10 | 100% | 100% | 0% |

Adapun hasil notifikasi, penegakan, dan kesesuaian dasbor ditunjukkan pada Tabel 4.30.

Tabel 4.30. Rekap notifikasi, penegakan, dan kesesuaian dasbor.

| Metrik | Pembilang / penyebut | Hasil |
|---|---|---|
| *Notification success rate* | 100 / 100 | 100% |
| *Blocking success rate* | 90 / 90 | 100% |
| Pembatasan perangkat dan akun terverifikasi | 5 / 5 skenario browser (uji rinci S01, S05, S07, S08, S10) | 100% |
| Kesesuaian dasbor (verifikasi rinci awal dan sinkronisasi otomatis) | 20 / 20 uji rinci (alert 100/100; blokir 90/90) | 100%* |

Hasil pengukuran waktu ditunjukkan pada Tabel 4.31.

Tabel 4.31. Rekap waktu deteksi, respons, dan notifikasi.

| Metrik | Jumlah pasangan data | Rata-rata | Median |
|---|---|---|---|
| MTTD | 100 | 1,769 detik | 0,649 detik |
| MTTR | 90 | 2,353 detik | 2,398 detik |
| Latensi notifikasi | 100 | 2,360 detik | 2,109 detik |

Adapun pemakaian sumber daya pada kedua server diukur pada 14 Desember 2026 selama masing-masing lima menit (60 sampel dengan jeda lima detik) menggunakan `vmstat` dan `/proc/meminfo`, yaitu pada kondisi diam (pukul 00.30–00.35 WIB), lalu lintas normal berupa satu pembelian SN penuh beserta penelusuran katalog (pukul 00.57–01.02 WIB), serta pengujian serangan *brute force* S03 berulang dari IP penguji 114.10.77.85 (pukul 01.05–01.10 WIB). Hasil pengukuran tersebut ditunjukkan pada Tabel 4.32 dan Gambar 4.66.

Tabel 4.32. Pemakaian CPU dan RAM.

| Server | Kondisi | CPU rata-rata | RAM rata-rata |
|---|---|---|---|
| EC2 aplikasi | Diam | 0,2% | 472 MiB |
| EC2 aplikasi | Lalu lintas normal | 1,5% | 507 MiB |
| EC2 aplikasi | Pengujian | 0,4% | 522 MiB |
| EC2 Wazuh | Diam | 1,3% | 2.678 MiB |
| EC2 Wazuh | Lalu lintas normal | 1,5% | 2.654 MiB |
| EC2 Wazuh | Pengujian | 2,8% | 2.678 MiB |

![Pengukuran CPU dan RAM EC2](gambar-bab4/sumber-daya-ec2.png)

(a) Keluaran pengukuran CPU dan RAM selama masing-masing lima menit pada EC2 Wazuh (`ip-172-31-23-40`, atas) dan EC2 aplikasi (`ip-172-31-14-94`, bawah) untuk kondisi diam, lalu lintas normal, dan pengujian.

![Beban serangan S03 dari Kali Linux](gambar-bab4/sumber-daya-beban-kali.png)

(b) Beban pengujian *brute force* S03 dari IP penguji 114.10.77.85 pada Kali Linux (pukul 13.11 waktu Kali, setara 01.11 WIB) yang seluruh permintaannya dijawab 403; IP Tailscale pada bilah atas disamarkan.

Gambar 4.66. Bukti pengukuran pemakaian CPU dan RAM pada kedua server EC2.

Pada Tabel 4.32, pemakaian CPU kedua instans tetap berada jauh di bawah ambang dasar (*baseline*) kredit CPU tipe t3, yaitu 10% untuk t3.micro dan 20% untuk t3.medium. Pada EC2 aplikasi, CPU rata-rata saat pengujian (0,4%) justru lebih rendah daripada saat lalu lintas normal (1,5%). Hal ini terjadi karena setelah percobaan awal memicu blokir IP, ratusan permintaan berikutnya dari 114.10.77.85 langsung ditolak Nginx dengan kode 403 tanpa diteruskan ke Next.js maupun basis data RDS, sedangkan pada lalu lintas normal aplikasi memproses halaman katalog, *checkout*, dan transaksi Midtrans Sandbox. Adapun pemakaian RAM EC2 aplikasi meningkat tipis dari 472 MiB (diam) menjadi 522 MiB (pengujian), atau sekitar separuh dari kapasitas 1 GiB. Pada EC2 Wazuh, pemakaian CPU meningkat dari 1,3% (diam) menjadi 2,8% (pengujian) akibat pengolahan log, penerbitan alert, dan pengiriman integrasi, sedangkan pemakaian RAM stabil pada kisaran 2.654–2.678 MiB dari kapasitas 4 GiB karena Wazuh Indexer memang mengalokasikan memori besar sejak kondisi diam.

Berdasarkan Tabel 4.29 sampai Tabel 4.31, seluruh 100 percobaan serangan pada sepuluh skenario terdeteksi secara penuh (*detection rate* 100%, *precision* 100%) dan seluruh sepuluh ulangan pembelian normal (SN) selesai tanpa satu pun peringatan palsu (FPR 0%). Seluruh notifikasi Telegram terkirim (100/100) dan seluruh blokir IP pada sembilan skenario yang mewajibkan pemblokiran (S01 dan S03 sampai S10) terkonfirmasi berlaku (90/90), sementara S02 memang tidak memblokir IP sesuai kebijakan. Sebagai catatan atas tanda bintang pada Tabel 4.30, verifikasi manual kecocokan status server terhadap dasbor dilakukan pada percobaan rinci pertama setiap skenario (10/10 serangan dan 10/10 SN), sedangkan pada ulangan ke-2 sampai ke-10 tombol konfirmasi manual *Dasbor sesuai* pada antarmuka tidak ditekan sehingga kartu tersebut pada Gambar 4.50a menampilkan tanda `-`; namun sinkronisasi otomatis catatan alert (100/100) dan blokir IP (90/90) dari n8n ke dasbor tetap tercatat 100%. Dari sisi kecepatan, median MTTD sebesar 0,649 detik jauh lebih kecil daripada rata-ratanya (1,769 detik) karena nilai rata-rata tertarik ke atas oleh S02 (rata-rata 11,905 detik, maksimum 37,085 detik) akibat perhitungan waktu awal FIM dari saat tombol *Mulai* ditekan, sedangkan sembilan skenario HTTP seluruhnya memiliki rata-rata deteksi di kisaran 0,374–1,001 detik. Adapun MTTR blokir IP berada pada rata-rata 2,353 detik (median 2,398 detik; rentang 0,851–3,623 detik) dan latensi notifikasi Telegram pada rata-rata 2,360 detik (median 2,109 detik; rentang 1,290–6,710 detik).

## 4.8 Perbandingan Kondisi Wazuh Aktif dan Nonaktif

Untuk memperjelas peran pemantauan, perilaku sistem dibandingkan pada dua kondisi, yaitu Wazuh aktif dan Wazuh nonaktif, berdasarkan hasil pada kondisi aktif (Subbab 4.6.1 sampai Subbab 4.6.10) dan kondisi nonaktif (Subbab 4.6.12). Pencegahan pada aplikasi tetap menyala di kedua kondisi, sehingga yang dibandingkan adalah peran Wazuh, bukan peran aplikasi. Skenario yang dibandingkan adalah seluruh skenario serangan S01 sampai S10. Ringkasan hasilnya ditunjukkan pada Tabel 4.33.

Tabel 4.33. Perbandingan perilaku sistem saat Wazuh nonaktif dan aktif.

| Aspek | Wazuh nonaktif | Wazuh aktif |
|---|---|---|
| Pencegahan oleh aplikasi | Tetap berjalan; serangan S01 dan S03–S10 tetap ditolak aplikasi | Tetap berjalan; serangan ditolak aplikasi |
| Serangan menembus pertahanan | Tidak; aplikasi tetap menolak dan data tidak bocor | Tidak |
| Perubahan file di server (S02) | Tetap terjadi dan tidak diketahui siapa pun | Tetap terjadi, tetapi terdeteksi beserta akun pelakunya dan diberitahukan |
| Deteksi dan pencatatan alert | Tidak ada; kejadian hanya tersimpan pada log mentah aplikasi | Ada; rule sasaran terbit dan tercatat di Wazuh Dashboard |
| Blokir IP otomatis | Tidak ada; IP penyerang tidak pernah ditahan | Ada; Nginx menolak 403 selama 30 menit |
| Pembatasan perangkat dan akun | Tetap berjalan untuk kejadian yang memicunya (ditegakkan aplikasi), tetapi tanpa dukungan blokir IP | Berjalan penuh bersama blokir IP |
| Notifikasi Telegram | Tidak ada | Ada |
| Tampilan di sisi penyerang | Setiap permintaan ditolak satu per satu oleh aplikasi, tetapi situs tetap dapat diakses dan serangan dapat diulang tanpa henti | Setelah terdeteksi, seluruh situs menjawab 403 dari IP tersebut sehingga penyerang terkunci |
| Jejak audit | Terbatas pada log aplikasi; perlu ditelusuri manual | Lengkap: alert, riwayat blokir, dan pesan Telegram |
| Risiko yang tersisa | Penyerang menyerang berkelanjutan tanpa diketahui dan bebas berpindah ke sasaran lain | Serangan terkurung dan teramati |

Pada kondisi nonaktif, SQL injection dengan payload seperti `' OR 1=1 --` maupun `UNION SELECT` tetap dijawab 400 oleh aplikasi dan tidak ada data yang bocor, karena *query* terparameter Prisma memisahkan data dari perintah. Perbedaannya terletak pada ketiadaan deteksi, blokir, dan notifikasi: tidak ada alert pada dasbor, IP penyerang tidak masuk daftar `deny` Nginx, dan tidak ada pesan Telegram. Akibatnya, pada layar penyerang situs tetap terbuka dan ia dapat mengirim ribuan percobaan dari IP yang sama tanpa pernah terkunci, sementara administrator tidak mengetahui adanya serangan. Hal yang sama berlaku untuk XSS: penanda skrip tetap ditolak 400 dan tetap disandikan oleh React apabila lolos deteksi, tetapi tanpa Wazuh percobaan itu tidak tercatat dan sumbernya tidak diblokir.

Pada kondisi aktif, percobaan pertama tetap dijawab 400 oleh aplikasi, lalu dalam hitungan detik rule sasaran terbit, skrip Active Response menuliskan `deny` untuk IP penyerang, dan Nginx menolak seluruh permintaan berikutnya dari IP tersebut dengan 403, termasuk permintaan ke halaman toko yang sah. Pada saat yang sama notifikasi Telegram terkirim dan kejadian tampil di dasbor. Dengan demikian, nilai tambah Wazuh bukan pada mencegah satu permintaan serangan, melainkan pada mendeteksi, mengurung sumber serangan, memberi tahu administrator, dan menyediakan jejak audit, sehingga serangan yang berkelanjutan dapat dihentikan dan ditindaklanjuti.

Perbedaan ini paling terasa pada serangan yang mengandalkan banyak percobaan, seperti *brute force* (S03), *credential stuffing* (S04), BOLA (S05), dan *reset password abuse* (S10): tanpa blokir otomatis, penyerang dapat terus mencoba walaupun setiap percobaan ditolak aplikasi, sedangkan dengan Wazuh percobaan tersebut dihentikan pada ambang tertentu. Untuk S02, kondisi Wazuh justru menentukan ada atau tidaknya deteksi sama sekali, karena perubahan file melalui SSH tidak ditahan oleh HTTP dan hanya FIM Wazuh yang dapat mengetahuinya; ketika Wazuh nonaktif, perubahan file tidak terdeteksi maupun diberitahukan.

Hasil ini dapat dibaca melalui pembagian fungsi NIST CSF 2.0 (Subbab 2.1.1). Kontrol pada aplikasi, yaitu Turnstile, validasi masukan, *query* terparameter, pembatasan laju, serta pembatasan perangkat dan akun, termasuk fungsi *Protect*. Kontrol ini tetap berjalan ketika Wazuh dimatikan, seperti terlihat pada S10 ketika perangkat penguji tetap dibatasi pada token ketiga walaupun agent dan manager telah dihentikan (Subbab 4.6.12). Artinya, pencegahan tidak bergantung pada SIEM, sehingga gangguan pada Wazuh tidak membuka celah bagi serangan yang sudah ditangani aplikasi. Sebaliknya, yang hilang ketika Wazuh dimatikan adalah fungsi *Detect* dan *Respond*, yaitu pemantauan dan analisis kejadian, penahanan sumber serangan pada tingkat IP, serta pelaporan kepada administrator (Gambar 4.63).

Kontribusi Wazuh pada sistem ini dapat dirinci menjadi empat hal. Pertama, blokir IP mengunci seluruh situs dari IP penyerang, sedangkan pembatasan perangkat hanya mengunci satu browser, sehingga tanpa Wazuh penyerang cukup berpindah browser untuk melanjutkan serangan. Kedua, notifikasi Telegram membuat administrator mengetahui serangan saat itu juga, sedangkan tanpa Wazuh serangan berlangsung tanpa diketahui. Ketiga, korelasi kejadian memungkinkan respons yang tidak dapat dilakukan aplikasi sendiri, misalnya rule 111102 yang ikut memblokir IP baru dari perangkat yang sedang dibatasi. Keempat, FIM menjangkau ancaman di luar jalur HTTP seperti S02, yang sama sekali tidak terlihat oleh aplikasi. Dengan demikian, aplikasi dan Wazuh tidak saling menggantikan, melainkan saling melengkapi sesuai prinsip *defense in depth*.

Skenario normal (SN) tidak dijalankan pada kondisi nonaktif. Pada kondisi aktif, sepuluh ulangan SN tidak menerbitkan alert, tidak terkena blokir, dan tidak mengalami pembatasan (Subbab 4.6.11), sehingga Wazuh tidak berperan apa pun pada pembelian yang sah dan mematikannya tidak akan mengubah hasil SN. Hal ini sekaligus menegaskan bahwa Wazuh hanya bereaksi terhadap jejak teknis serangan dan tidak mengganggu aktivitas yang sah.

Bukti tangkapan layar dari kedua kondisi ditunjukkan pada Gambar 4.64.

## 4.9 Pembahasan

### 4.9.1 Jawaban Pertanyaan Penelitian

1. Arsitektur monitoring. Arsitektur yang dibangun memisahkan aplikasi, basis data, dan SIEM ke sumber daya yang berbeda, dengan n8n di *homelab* sebagai penghubung notifikasi. Pemisahan ini menjaga alert tetap tersimpan apabila server aplikasi dikuasai penyerang, dan membuat basis data tidak dapat dijangkau dari internet (Subbab 4.1).
2. Pembentukan dan korelasi log. Aplikasi mencatat kejadian dalam format JSON yang dibaca oleh agent. Rule tunggal digunakan untuk kejadian yang jelas berbahaya, sedangkan rule korelasi digunakan untuk perilaku yang baru mencurigakan apabila berulang (Subbab 4.2).
3. Otomasi notifikasi dan pengendalian akses. Wazuh memutuskan blokir, agent menjalankan skrip, Nginx menolak IP, dan aplikasi menolak perangkat serta akun. Adapun n8n meneruskan alert ke Telegram dan hasil tindakan ke dasbor (Subbab 4.3).
4. Penyajian di dasbor. Dasbor menampilkan kejadian, status dan riwayat blokir, pembatasan perangkat dan akun, serta laporan efektivitas (Subbab 4.4). Laporan efektivitas menghitung metrik secara otomatis dari catatan alert, hasil pengiriman Telegram, dan riwayat blokir, sehingga administrator cukup menandai awal dan akhir dari setiap percobaan.
5. Efektivitas sistem. Berdasarkan hasil 110 percobaan resmi versi V1 (100 serangan dan 10 skenario normal), sistem mendeteksi seluruh percobaan serangan tanpa gagal deteksi (100 TP, 0 FN), tidak menimbulkan peringatan palsu pada transaksi sah (0 FP, 10 TN), mengirim seluruh peringatan ke Telegram (100/100), dan mengeksekusi blokir IP secara otomatis pada seluruh skenario yang mewajibkannya (90/90), disertai pembatasan perangkat dan akun pada seluruh skenario berbasis browser.
6. Nilai metrik. Pengujian resmi menghasilkan *detection rate* 100% (100/100), *precision* 100% (100/100), *false positive rate* 0% (0/10), *notification success rate* 100% (100/100), dan *blocking success rate* 100% (90/90). Dari sisi kecepatan, diperoleh MTTD rata-rata 1,769 detik dengan median 0,649 detik (n = 100), MTTR rata-rata 2,353 detik dengan median 2,398 detik (n = 90), serta latensi notifikasi Telegram rata-rata 2,360 detik dengan median 2,109 detik (n = 100).

### 4.9.2 Perbandingan dengan Penelitian Terdahulu

Farrel dkk. [4] dan Paramaputra dkk. [24] menilai keberhasilan dari terdeteksi dan terblokirnya serangan. Penelitian ini menambahkan dua hal. Pertama, keberhasilan blokir dibuktikan dari baris `deny` dan penolakan oleh Nginx, bukan hanya dari terbitnya alert, dan status tersebut dicocokkan dengan dasbor. Kedua, pembatasan perangkat dan akun membuat penyerang yang berganti IP melalui VPN tetap ditolak selama ia menggunakan browser yang sama, yang belum dibahas pada penelitian sebelumnya. Dibandingkan dengan Adnyana dkk. [6] yang berhenti pada pengiriman notifikasi, penelitian ini menutup alur sampai hasil tindakan kembali ke dasbor. Dari sisi kecepatan, penelitian ini mencatat rata-rata MTTD 1,769 detik (median 0,649 detik) dan rata-rata MTTR 2,353 detik (median 2,398 detik), lebih cepat dibandingkan Paramaputra dkk. [24] yang melaporkan rata-rata deteksi 10,36 detik dan pemblokiran 50,36 detik. Perbandingan ini tetap perlu dibaca secara hati-hati karena kondisi pengujiannya berbeda: Paramaputra dkk. menguji serangan DoS multi-sasaran dengan volume lalu lintas tinggi, sedangkan penelitian ini menguji serangan lapisan aplikasi berbasis log JSON dan FIM pada satu instans server dengan skrip pengendali Nginx lokal.

### 4.9.3 Keterbatasan

Penyerang yang berganti IP sekaligus berganti browser atau menghapus cookie tanpa masuk ke akun yang sama tidak dapat dikenali sebagai orang yang sama, karena penelitian ini tidak menggunakan *browser fingerprinting*. Hal yang sama berlaku untuk serangan dari skrip pada S03 dan S04, yaitu skrip tidak menyimpan *cookie* perangkat sehingga responsnya hanya berupa blokir IP, dan penyerang yang berganti IP dapat mengakses situs kembali walaupun login dari skrip tetap ditolak oleh Turnstile. Selain itu, penghitung pada aplikasi tersimpan di memori proses, sehingga pengaktifan ulang aplikasi dapat mengubah kondisi awal. Blokir baru juga diabaikan apabila dikirim ketika *timer* blokir lama masih berjalan setelah buka blokir manual (Tabel 4.5 nomor 6). Seluruh sumber daya ditempatkan pada *default VPC* yang subnetnya bersifat publik, sehingga perlindungan basis data bergantung pada status tanpa IP publik dan Security Group, bukan pada subnet privat. FIM juga hanya memantau file pada host, bukan isi kontainer yang sedang berjalan, dan folder kode sumber `src` tidak dipantau, sehingga perubahan langsung pada kode di server oleh penyerang yang memiliki hak `sudo` belum terdeteksi. Penyerang yang memiliki hak `root` memang dapat menghentikan Wazuh Agent, tetapi kejadian tersebut tetap tercatat sebagai agent terputus pada manager di server terpisah. Perubahan berbahaya yang masuk melalui repositori Git pun ikut ter-*deploy* seperti perubahan yang sah dan tidak dibedakan oleh FIM. Seluruh pengujian juga dilakukan pada satu situs dengan data sintetis, sehingga keragaman aktivitasnya lebih rendah daripada toko yang dipakai publik. Terakhir, untuk menekan biaya, EC2 Wazuh hanya menggunakan 4 GiB RAM, yang memenuhi batas minimum Wazuh Indexer tetapi masih di bawah rekomendasi 8 GiB untuk instalasi satu mesin, sehingga kapasitas ini belum tentu cukup untuk toko dengan lalu lintas dan jumlah agent yang lebih besar.

Selain itu, *false positive rate* hanya diukur dari alur pembelian normal (SN), sehingga fitur yang tidak dilalui SN, seperti login, reset kata sandi, dan *deploy* oleh administrator, tidak memiliki pembanding aktivitas normal tersendiri. Pengujian pada kondisi Wazuh nonaktif juga hanya dilakukan satu kali untuk setiap skenario dan diamati secara langsung tanpa dicatat pada Laporan Efektivitas, karena fungsinya sebagai pembanding, bukan sebagai dasar perhitungan metrik. Selain itu, durasi blokir penuh 1.800 detik dibuktikan pada percobaan pertama setiap skenario, sedangkan khusus ulangan ke-2 sampai ke-10 parameter `<timeout>` diturunkan sementara menjadi 60 detik demi efisiensi waktu sebelum dikembalikan ke 1.800 detik; pada S03, sepuluh ulangan Laporan Efektivitas juga difokuskan pada jalur login pelanggan (rule 110306), sementara rule login administrator (110307) diverifikasi melalui `wazuh-logtest`.

Dari sisi fungsi *Detect* dan *Respond*, sistem juga belum memantau dirinya sendiri. Ketika `wazuh-agent` dan `wazuh-manager` dihentikan pada Subbab 4.6.12, tidak ada notifikasi yang memberi tahu administrator bahwa pemantauan berhenti. Agent yang terputus memang tercatat pada manager, tetapi kejadian tersebut tidak termasuk rule yang diteruskan ke Telegram, dan apabila manager sendiri yang berhenti, tidak ada komponen lain yang mencatatnya. Pengembangan selanjutnya dapat menambahkan pemeriksaan berkala dari n8n terhadap API manager atau alarm Amazon CloudWatch atas status EC2 Wazuh, sehingga administrator segera mengetahui apabila pemantauan terhenti. Selain itu, blokir IP dilakukan oleh Nginx di dalam EC2 aplikasi, sehingga permintaan dari IP yang diblokir tetap sampai ke server walaupun dijawab 403. Pada skala produksi, pemblokiran dapat dipindahkan ke lapisan yang lebih depan, seperti AWS WAF atau Network ACL. Wazuh juga dijalankan pada satu instans tanpa cadangan, sehingga pada skala produksi manager sebaiknya disusun sebagai *cluster*.

# BAB V. PENUTUP

## 5.1 Kesimpulan

Berdasarkan perancangan, implementasi, dan evaluasi sistem monitoring keamanan serta respons insiden otomatis pada toko produk digital SALADINSHOP, diperoleh enam kesimpulan yang menjawab seluruh pertanyaan penelitian sebagai berikut.

1. Arsitektur monitoring keamanan berhasil dirancang dan diimplementasikan secara terpisah pada infrastruktur AWS menggunakan Amazon EC2 t3.micro untuk aplikasi Next.js dan Nginx, Amazon EC2 t3.medium untuk Wazuh 4.14.7 (manager, indexer, dan dashboard), serta Amazon RDS PostgreSQL tanpa akses publik yang hanya menerima koneksi dari Security Group aplikasi. Orkestrasi notifikasi dan pengendalian IP manual dijalankan oleh n8n pada server *homelab* melalui jaringan privat Tailscale sehingga port administrasi Wazuh tidak terbuka ke internet.
2. Pencatatan kejadian keamanan berformat JSON pada `security_events.log`, pencatatan hasil tindakan pada `saladinshop-active-response.log`, pemantauan *File Integrity Monitoring* (FIM) mode *whodata* pada berkas konfigurasi Nginx, `.env`, dan berkas *deploy*, serta 36 aturan kustom pada `saladinshop_rules.xml` (rule 110100 sampai 111103 dan rule 120000) berhasil membedakan kejadian tunggal, pola berulang berbasis frekuensi, dan perubahan berkas di server. Seluruh aturan berbasis log JSON telah diverifikasi melalui `wazuh-logtest`, sedangkan aturan FIM dibuktikan melalui pengujian S02.
3. Alur respons insiden otomatis tertutup (*closed-loop*) berhasil dibangun dengan menggabungkan pemblokiran IP pada Nginx oleh Wazuh *Active Response*, pembatasan perangkat berbasis *cookie* bertanda tangan `sv_did` dan pembatasan akun oleh *middleware* aplikasi untuk menahan penghindaran melalui VPN, pengiriman notifikasi Telegram melalui workflow 1 n8n, pengendalian blokir dan buka blokir manual melalui workflow 2 n8n, serta sinkronisasi konfirmasi hasil tindakan kembali ke dasbor administrator.
4. Dasbor administrator berhasil menyajikan empat halaman operasional utama, yaitu Security Events untuk pemantauan kejadian dan pemetaan rule, IP Response untuk status hitung mundur serta riwayat pemblokiran IP, Device & Account Ban untuk pemantauan serta pemulihan pembatasan perangkat dan akun, serta Laporan Efektivitas yang menghitung metrik deteksi, notifikasi, pemblokiran, dan waktu respons secara otomatis beserta fasilitas ekspor CSV.
5. Pengujian resmi pada versi eksperimen V1 dengan 100 percobaan serangan (sepuluh skenario S01 sampai S10, masing-masing sepuluh ulangan) dan sepuluh ulangan pembelian normal (SN) menunjukkan efektivitas pertahanan yang konsisten, yaitu seluruh 100 serangan terdeteksi tanpa gagal deteksi (100 TP, 0 FN), seluruh sepuluh transaksi sah berjalan tanpa peringatan palsu (0 FP, 10 TN), seluruh notifikasi Telegram terkirim (100/100), dan seluruh pemblokiran IP pada sembilan skenario wajib blokir berhasil ditegakkan (90/90). Pengujian pembanding pada kondisi Wazuh nonaktif untuk seluruh sepuluh skenario menegaskan pemisahan fungsi NIST CSF 2.0: kontrol *Protect* pada aplikasi tetap menolak serangan HTTP serta membatasi perangkat dan akun, sedangkan Wazuh memberikan nilai tambah fungsi *Detect* dan *Respond* berupa pemblokiran IP menyeluruh, notifikasi *real-time*, korelasi lintas IP (rule 111102), dan deteksi perubahan berkas S02. Pemakaian sumber daya kedua server tetap rendah dan jauh di bawah *baseline* CPU instans t3, yaitu 0,2%–1,5% CPU (472–522 MiB RAM) pada EC2 aplikasi dan 1,3%–2,8% CPU (2.654–2.678 MiB RAM) pada EC2 Wazuh.
6. Nilai metrik evaluasi yang dihasilkan pada versi V1 adalah *detection rate* 100% (100/100), *precision* 100% (100/100), *false positive rate* 0% (0/10), *notification success rate* 100% (100/100), dan *blocking success rate* 100% (90/90). Dari sisi kecepatan, sistem menghasilkan *Mean Time to Detect* (MTTD) rata-rata 1,769 detik dengan median 0,649 detik (n = 100, dengan sembilan skenario HTTP berada pada kisaran rata-rata 0,374–1,001 detik), *Mean Time to Respond* (MTTR) rata-rata 2,353 detik dengan median 2,398 detik (n = 90), serta latensi notifikasi Telegram rata-rata 2,360 detik dengan median 2,109 detik (n = 100).

## 5.2 Saran

Berdasarkan keterbatasan yang ditemukan selama perancangan dan pengujian, saran pengembangan untuk penelitian selanjutnya maupun penerapan pada skala produksi adalah sebagai berikut.

1. Menambahkan mekanisme pemantauan terhadap kesehatan layanan SIEM itu sendiri, misalnya pemeriksaan berkala dari n8n terhadap API Wazuh Manager, penerusan peringatan *agent disconnected* ke Telegram, atau pemasangan alarm Amazon CloudWatch atas status instans EC2 Wazuh agar administrator segera mengetahui apabila layanan pemantauan terhenti.
2. Memindahkan penegakan blokir IP ke lapisan yang lebih depan pada lingkungan produksi, seperti AWS WAF atau Network ACL, serta menempatkan Amazon RDS pada subnet privat terpisah di dalam *custom VPC* alih-alih *default VPC* agar isolasi jaringan tidak hanya bergantung pada Security Group.
3. Menerapkan Wazuh Manager dan Wazuh Indexer dalam konfigurasi *cluster* berkapasitas memori sesuai rekomendasi produksi (minimal 8 GiB RAM) untuk menghilangkan titik kegagalan tunggal (*single point of failure*), serta memindahkan penyimpanan penghitung pembatasan laju aplikasi dari memori proses ke penyimpanan eksternal seperti Redis agar status penghitung tidak hilang ketika kontainer aplikasi diaktifkan ulang.
4. Memperluas cakupan pengujian aktivitas normal di luar alur pembelian SN, seperti login normal, pemulihan kata sandi sah, dan operasional *deploy* oleh administrator, menguji jalur login administrator pada ulangan S03 secara langsung selain verifikasi `wazuh-logtest`, serta menggunakan domain pengirim email sendiri yang dilengkapi SPF dan DKIM agar email pengiriman produk digital tidak masuk ke folder spam.

# DAFTAR PUSTAKA

[1] Verizon Business, "2025 Data Breach Investigations Report," Verizon, 2025. [Online]. Available: https://www.verizon.com/business/resources/reports/dbir/

[2] Verizon Business, "2026 Data Breach Investigations Report," Verizon, 2026. [Online]. Available: https://www.verizon.com/business/resources/reports/dbir/

[3] Merchant Risk Council, "2025 Global eCommerce Payments and Fraud Report," Merchant Risk Council, 2025. [Online]. Available: https://merchantriskcouncil.org/learning/mrc-exclusive-reports/global-payments-and-fraud-report/2025-global-payments-and-fraud-report

[4] F. I. Farrel, I. Mardianto, and A. S. Qamar, "Implementation of Security Information & Event Management (SIEM) Wazuh with Active Response and Telegram Notification for Mitigating Brute Force Attacks on the GT-I2TI Usakti Information System," *Intelmatics*, vol. 4, no. 1, pp. 1–7, 2024, doi: 10.25105/itm.v4i1.18529.

[5] A. Nelson, S. Rekhi, M. Souppaya, and K. Scarfone, "Incident Response Recommendations and Considerations for Cybersecurity Risk Management: A CSF 2.0 Community Profile," National Institute of Standards and Technology, Gaithersburg, MD, USA, NIST SP 800-61r3, Apr. 2025, doi: 10.6028/NIST.SP.800-61r3.

[6] I. G. Adnyana, I. N. B. Hartawan, I. N. Arnawan, and M. R. Aditya, "SOC Implementation for Cybersecurity Incident Handling Optimization," *Jurnal Krisnadana*, vol. 5, no. 3, pp. 689–699, 2026, doi: 10.58982/kjvrk872.

[7] National Institute of Standards and Technology, "The NIST Cybersecurity Framework (CSF) 2.0," NIST Cybersecurity White Paper NIST CSWP 29, Gaithersburg, MD, USA, Feb. 2024. [Online]. Available: https://doi.org/10.6028/NIST.CSWP.29

[8] OWASP Foundation, "SQL Injection Prevention Cheat Sheet," OWASP Cheat Sheet Series. [Online]. Available: https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html

[9] Wazuh, "File integrity monitoring," Wazuh Documentation. [Online]. Available: https://documentation.wazuh.com/current/user-manual/capabilities/file-integrity/index.html

[10] OWASP Foundation, "Credential Stuffing Prevention Cheat Sheet," OWASP Cheat Sheet Series. [Online]. Available: https://cheatsheetseries.owasp.org/cheatsheets/Credential_Stuffing_Prevention_Cheat_Sheet.html

[11] OWASP Foundation, "API1:2023 Broken Object Level Authorization," OWASP API Security Top 10, 2023. [Online]. Available: https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/

[12] OWASP Foundation, "Cross Site Scripting Prevention Cheat Sheet," OWASP Cheat Sheet Series. [Online]. Available: https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html

[13] Midtrans, "HTTP(S) Notification/Webhooks," Midtrans Documentation. [Online]. Available: https://docs.midtrans.com/docs/https-notification-webhooks

[14] Wazuh, "Architecture," Wazuh Documentation. [Online]. Available: https://documentation.wazuh.com/current/getting-started/architecture.html

[15] Wazuh, "Custom rules," Wazuh Documentation. [Online]. Available: https://documentation.wazuh.com/current/user-manual/ruleset/rules/custom.html

[16] Wazuh, "Active Response," Wazuh Documentation. [Online]. Available: https://documentation.wazuh.com/current/user-manual/capabilities/active-response/index.html

[17] n8n, "n8n Documentation," 2026. [Online]. Available: https://docs.n8n.io/

[18] Amazon Web Services, "How Amazon VPC works," Amazon VPC User Guide. [Online]. Available: https://docs.aws.amazon.com/vpc/latest/userguide/how-it-works.html

[19] Amazon Web Services, "Security best practices for Amazon RDS," Amazon RDS User Guide. [Online]. Available: https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/CHAP_BestPractices.Security.html

[20] D. Temoshok, J. L. Fenton, Y.-Y. Choong, N. Lefkovitz, A. Regenscheid, R. Galluzzo, and J. P. Richer, "Digital Identity Guidelines: Authentication and Authenticator Management," National Institute of Standards and Technology, Gaithersburg, MD, USA, NIST SP 800-63B-4, Aug. 2025, doi: 10.6028/NIST.SP.800-63B-4.

[21] PCI Security Standards Council, "Payment Card Industry Data Security Standard: Requirements and Testing Procedures, Version 4.0.1," PCI SSC, Jun. 2024. [Online]. Available: https://www.pcisecuritystandards.org/document_library/

[22] T. Suryantoro, B. Purnomosidi D. P., and W. Andriyani, "The Analysis of Attacks Against Port 80 Webserver with SIEM Wazuh Using Detection and OSCAR Methods," in *2022 5th International Seminar on Research of Information Technology and Intelligent Systems (ISRITI)*, Yogyakarta, Indonesia, 2022, pp. 1–6, doi: 10.1109/ISRITI56927.2022.10052950.

[23] Setiawan, "Implementasi Deteksi Anomali dan Respon Aktif Menggunakan Wazuh SIEM untuk Pencegahan Serangan Siber Berdasarkan Access Log pada Web Server Apache," Skripsi S-1, Program Studi Informatika, UIN Sunan Kalijaga, Yogyakarta, 2024.

[24] A. P. Paramaputra, G. M. Suranegara, and E. Setyowati, "Mitigation of Multi Target Denial of Service (DoS) Attacks Using Wazuh Active Response," *Journal of Computer Networks, Architecture and High Performance Computing*, vol. 7, no. 2, pp. 483–493, 2025, doi: 10.47709/cnahpc.v7i2.5755.

[25] A. M. Winkler and P. Sharma, "Proactive threat detection in enterprise systems using Wazuh: A MITRE ATT&CK evaluation," *Computers & Security*, vol. 159, Art. no. 104702, 2025, doi: 10.1016/j.cose.2025.104702.

[26] Midtrans, "IP Addresses & API Domain," Midtrans Docs. [Online]. Available: https://docs.midtrans.com/docs/ip-address

[27] OWASP Foundation, "Authentication Cheat Sheet," OWASP Cheat Sheet Series. [Online]. Available: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html

[28] Center for Internet Security, "CIS Microsoft Windows 11 Enterprise Benchmark v5.1.0," Center for Internet Security, 2026. [Online]. Available: https://www.cisecurity.org/benchmark/microsoft_windows_desktop (accessed Dec. 5, 2026).

[29] Wazuh, "Quickstart," Wazuh Documentation. [Online]. Available: https://documentation.wazuh.com/current/quickstart.html

[30] Wazuh, "Wazuh indexer - Installation guide," Wazuh Documentation. [Online]. Available: https://documentation.wazuh.com/current/installation-guide/wazuh-indexer/index.html

# LAMPIRAN

## Lampiran 1. Aturan Wazuh saladinshop_rules.xml

Berkas berikut dipasang pada `/var/ossec/etc/rules/saladinshop_rules.xml` di EC2 Wazuh. Rule diurutkan dari S01 sampai S10, diikuti rule lintas skenario dan rule hasil tindakan agent.

```
<!--
  SALADINSHOP - rule Wazuh untuk 10 skenario pengujian
  Lokasi di EC2 Wazuh: /var/ossec/etc/rules/saladinshop_rules.xml

  Urutan: S01 sampai S10, lalu rule lintas skenario dan rule hasil tindakan.
  Keterangan "Blokir IP" berarti rule tersebut tercantum di <rules_id>
  Active Response (timeout 1800 detik = 30 menit) pada ossec.conf.
  Keterangan "Telegram" berarti rule tersebut tercantum di <rule_id>
  blok <integration> custom-n8n dan level-nya 10 atau lebih.
  Keterangan "catat ke dasbor" berarti rule tercantum di <integration>
  tetapi level-nya di bawah 10, sehingga n8n hanya mencatatnya ke dasbor
  (Laporan Efektivitas) tanpa mengirim Telegram.

  Rule induk selalu ditulis sebelum rule turunannya (if_sid / if_matched_sid).
-->


<!-- =====================================================================
     S01 - SQL INJECTION
     Pola SQL pada kolom pencarian atau URL.
     Respons: Blokir IP + Telegram.
     ===================================================================== -->
<group name="saladinshop,web_security,sql_injection,">

  <rule id="110100" level="12">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^sql_injection_attempt$</field>
    <description>SALADINSHOP: SQL injection attempt from $(ip_address) to $(endpoint)</description>
    <group>attack,sql_injection,</group>
  </rule>

</group>


<!-- =====================================================================
     S02 - WEB DEFACEMENT (FIM, mode whodata)
     Hanya file yang langsung berdampak: konfigurasi Nginx, .env,
     docker-compose.aws.yml, dan Dockerfile.
     File blocklist ditulis Active Response, jadi dikecualikan.
     Respons: Telegram, tanpa blokir IP (perubahan dilakukan melalui SSH).
     ===================================================================== -->
<group name="saladinshop,web_defacement,fim,">

  <!-- File penting diubah -->
  <rule id="110200" level="12">
    <if_sid>550</if_sid>
    <field name="file" type="pcre2">^(/home/ubuntu/ecommerce-security/(\.env|Dockerfile|docker-compose\.aws\.yml)|/etc/nginx(/.*)?)$</field>
    <field name="file" type="pcre2" negate="yes">^/etc/nginx/conf\.d/90-saladinshop-blocklist\.conf$</field>
    <description>SALADINSHOP: Possible website defacement, monitored file modified: $(file)</description>
    <group>web_defacement,fim,file_modified,</group>
    <mitre>
      <id>T1565.001</id>
    </mitre>
  </rule>

  <!-- File baru ditambahkan -->
  <rule id="110201" level="12">
    <if_sid>554</if_sid>
    <field name="file" type="pcre2">^(/home/ubuntu/ecommerce-security/(\.env|Dockerfile|docker-compose\.aws\.yml)|/etc/nginx(/.*)?)$</field>
    <field name="file" type="pcre2" negate="yes">^/etc/nginx/conf\.d/90-saladinshop-blocklist\.conf$</field>
    <description>SALADINSHOP: Possible website defacement, new file added: $(file)</description>
    <group>web_defacement,fim,file_added,</group>
    <mitre>
      <id>T1565.001</id>
    </mitre>
  </rule>

  <!-- File penting dihapus -->
  <rule id="110202" level="12">
    <if_sid>553</if_sid>
    <field name="file" type="pcre2">^(/home/ubuntu/ecommerce-security/(\.env|Dockerfile|docker-compose\.aws\.yml)|/etc/nginx(/.*)?)$</field>
    <field name="file" type="pcre2" negate="yes">^/etc/nginx/conf\.d/90-saladinshop-blocklist\.conf$</field>
    <description>SALADINSHOP: Possible website defacement, monitored file deleted: $(file)</description>
    <group>web_defacement,fim,file_deleted,</group>
    <mitre>
      <id>T1565.001</id>
    </mitre>
  </rule>

</group>


<!-- =====================================================================
     S03 - BRUTE FORCE
     Lewat browser: 5 login gagal pada satu akun dalam 15 menit membuat
     aplikasi membatasi login 15 menit (CIS Windows 11 Benchmark 1.2.1,
     1.2.2, 1.2.4). Rule 110301 dan 110303 hanya dicatat ke dasbor
     (level di bawah 10, tanpa Telegram, tanpa blokir).
     Lewat skrip atau terminal: login tanpa token Turnstile yang sah
     (user_login_bot_attempt / admin_login_bot_attempt). Tiga kali dalam
     5 menit ke akun pelanggan yang sama memicu 110306, atau 110307 untuk
     login administrator: Blokir IP + Telegram. Login skrip ke akun yang
     berbeda-beda adalah credential stuffing dan ditangkap 110402 (S04).
     ===================================================================== -->
<group name="saladinshop,authentication,brute_force,">

  <!-- Satu kegagalan login pelanggan (dicatat) -->
  <rule id="110300" level="5">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^user_login_failed$</field>
    <description>SALADINSHOP: Customer login failed from $(ip_address)</description>
    <group>authentication_failed,customer_login,</group>
  </rule>

  <!-- 5 kegagalan pada akun pelanggan yang sama dalam 15 menit: limiting (catat ke dasbor) -->
  <rule id="110301" level="8" frequency="5" timeframe="900">
    <if_matched_sid>110300</if_matched_sid>
    <same_field>account_ref</same_field>
    <description>SALADINSHOP: Customer login limited after repeated failures from $(ip_address)</description>
    <group>authentication_failures,brute_force,login_limited,</group>
    <mitre>
      <id>T1110.001</id>
    </mitre>
  </rule>

  <!-- Satu kegagalan login administrator (dicatat) -->
  <rule id="110302" level="6">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^admin_login_failed$</field>
    <description>SALADINSHOP: Administrator login failed from $(ip_address)</description>
    <group>authentication_failed,admin_login,</group>
  </rule>

  <!-- 5 kegagalan login administrator dari IP yang sama dalam 15 menit: limiting (catat ke dasbor) -->
  <rule id="110303" level="8" frequency="5" timeframe="900">
    <if_matched_sid>110302</if_matched_sid>
    <same_field>ip_address</same_field>
    <description>SALADINSHOP: Administrator login limited after repeated failures from $(ip_address)</description>
    <group>authentication_failures,brute_force,login_limited,</group>
    <mitre>
      <id>T1110.001</id>
    </mitre>
  </rule>

  <!-- Login pelanggan tanpa token Turnstile yang sah (dicatat) -->
  <rule id="110304" level="6">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^user_login_bot_attempt$</field>
    <description>SALADINSHOP: Customer login without a valid Turnstile token from $(ip_address)</description>
    <group>authentication_failed,customer_login,bot,</group>
  </rule>

  <!-- Login administrator tanpa token Turnstile yang sah (dicatat) -->
  <rule id="110305" level="7">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^admin_login_bot_attempt$</field>
    <description>SALADINSHOP: Administrator login without a valid Turnstile token from $(ip_address)</description>
    <group>authentication_failed,admin_login,bot,</group>
  </rule>

  <!-- 3 login skrip ke akun pelanggan yang sama dari satu IP dalam 5 menit: Blokir IP + Telegram -->
  <rule id="110306" level="12" frequency="3" timeframe="300">
    <if_matched_sid>110304</if_matched_sid>
    <same_field>ip_address</same_field>
    <same_field>account_ref</same_field>
    <description>SALADINSHOP: Scripted brute force on one customer account from $(ip_address)</description>
    <group>authentication_failures,brute_force,active_response,</group>
    <mitre>
      <id>T1110</id>
    </mitre>
  </rule>

  <!-- 3 login administrator berbasis skrip dalam 5 menit: Blokir IP + Telegram -->
  <rule id="110307" level="13" frequency="3" timeframe="300">
    <if_matched_sid>110305</if_matched_sid>
    <same_field>ip_address</same_field>
    <description>SALADINSHOP: Scripted administrator login attack from $(ip_address)</description>
    <group>authentication_failures,brute_force,active_response,</group>
    <mitre>
      <id>T1110</id>
    </mitre>
  </rule>

</group>


<!-- =====================================================================
     S04 - CREDENTIAL STUFFING
     Lewat browser: kegagalan pada 5 akun berbeda dari satu IP dalam 15
     menit (dihitung aplikasi) membuat login dari IP tersebut dibatasi
     15 menit. Rule 110400 dan 110401 hanya dicatat ke dasbor.
     Lewat skrip: 3 login tanpa token Turnstile ke akun yang berbeda dari
     satu IP dalam 5 menit memicu 110402 (Blokir IP + Telegram).
     ===================================================================== -->
<group name="saladinshop,authentication,credential_stuffing,">

  <rule id="110400" level="8">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^credential_stuffing_attempt$</field>
    <description>SALADINSHOP: Login limited after failures on many accounts from $(ip_address)</description>
    <group>authentication_failed,credential_stuffing,login_limited,</group>
    <mitre>
      <id>T1110.004</id>
    </mitre>
  </rule>

  <rule id="110401" level="8">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^account_takeover_attempt$</field>
    <description>SALADINSHOP: One account targeted from many sources, last from $(ip_address)</description>
    <group>authentication_failed,account_takeover,login_limited,</group>
  </rule>

  <!-- 3 login skrip ke akun pelanggan yang berbeda dari satu IP dalam 5 menit: Blokir IP + Telegram -->
  <rule id="110402" level="12" frequency="3" timeframe="300">
    <if_matched_sid>110304</if_matched_sid>
    <same_field>ip_address</same_field>
    <different_field>account_ref</different_field>
    <description>SALADINSHOP: Scripted credential stuffing on many customer accounts from $(ip_address)</description>
    <group>authentication_failures,credential_stuffing,active_response,</group>
    <mitre>
      <id>T1110.004</id>
    </mitre>
  </rule>

</group>


<!-- =====================================================================
     S05 - BOLA (akses pesanan milik akun lain)
     Respons: 110501 Blokir IP + Telegram (3 kali dalam 5 menit).
     110500 hanya dicatat.
     ===================================================================== -->
<group name="saladinshop,web_security,order_access,">

  <!-- Satu akses pesanan orang lain ditolak (dicatat) -->
  <rule id="110500" level="8">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^unauthorized_object_access_attempt$</field>
    <description>SALADINSHOP: Customer order access denied from $(ip_address)</description>
    <group>authorization_failure,possible_bola,</group>
  </rule>

  <!-- 3 penolakan dari IP yang sama dalam 300 detik -->
  <rule id="110501" level="12" frequency="3" timeframe="300">
    <if_matched_sid>110500</if_matched_sid>
    <same_field>ip_address</same_field>
    <description>SALADINSHOP: Repeated denied customer order access from $(ip_address)</description>
    <group>authorization_failure,possible_bola,repeated_access,</group>
  </rule>

</group>


<!-- =====================================================================
     S06 - CHECKOUT ABUSE (pesanan palsu oleh bot)
     Fokus pengujian: checkout berulang oleh skrip tanpa token Turnstile.
     Respons: 110603 Blokir IP + Telegram.
     110600, 110601, 110602 hanya dicatat (bisa dipicu pelanggan biasa).
     ===================================================================== -->
<group name="saladinshop,web_security,checkout_abuse,">

  <!-- Pesanan ditolak karena batas pesanan menunggu bayar (dicatat) -->
  <rule id="110600" level="6">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^checkout_abuse$</field>
    <description>SALADINSHOP: Checkout limited (pending limit or checkout flood) from $(ip_address)</description>
    <group>business_logic,checkout_abuse,</group>
  </rule>

  <!-- 3 penolakan dari IP yang sama dalam 600 detik -->
  <rule id="110601" level="10" frequency="3" timeframe="600">
    <if_matched_sid>110600</if_matched_sid>
    <same_field>ip_address</same_field>
    <description>SALADINSHOP: Repeated checkout limiting from $(ip_address)</description>
    <group>business_logic,checkout_abuse,repeated_abuse,</group>
  </rule>

  <!-- Checkout tanpa token Turnstile yang sah (dicatat) -->
  <rule id="110602" level="6">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^bot_order_attempt$</field>
    <description>SALADINSHOP: Checkout without valid anti-bot verification from $(ip_address)</description>
    <group>bot,fake_order,</group>
  </rule>

  <!-- 3 checkout tanpa token dari IP yang sama dalam 300 detik: bot (blokir) -->
  <rule id="110603" level="10" frequency="3" timeframe="300">
    <if_matched_sid>110602</if_matched_sid>
    <same_field>ip_address</same_field>
    <description>SALADINSHOP: Repeated bot order attempts from $(ip_address)</description>
    <group>bot,fake_order,repeated_abuse,</group>
  </rule>

</group>


<!-- =====================================================================
     S07 - VOUCHER ABUSE (manipulasi nilai diskon)
     Fokus pengujian: mengubah nilai diskon voucher pada permintaan checkout.
     Respons: 110702 Blokir IP + Telegram.
     110700 dan 110701 hanya dicatat (aplikasi sudah menolak voucher).
     ===================================================================== -->
<group name="saladinshop,web_security,voucher_abuse,">

  <!-- Voucher ditolak (dicatat) -->
  <rule id="110700" level="5">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^voucher_abuse_attempt$</field>
    <description>SALADINSHOP: Voucher rejected from $(ip_address)</description>
    <group>business_logic,voucher_abuse,</group>
  </rule>

  <!-- Voucher sekali pakai dipakai ulang -->
  <rule id="110701" level="8">
    <if_sid>110700</if_sid>
    <field name="payload_snippet" type="pcre2">reason=reuse</field>
    <description>SALADINSHOP: Single-use voucher reuse attempt from $(ip_address)</description>
    <group>business_logic,voucher_abuse,voucher_reuse,</group>
  </rule>

  <!-- Kolom harga dikirim dari browser (tidak mungkin dari tampilan toko) -->
  <rule id="110702" level="10">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^checkout_tampering_attempt$</field>
    <description>SALADINSHOP: Checkout price/discount tampering rejected from $(ip_address)</description>
    <group>business_logic,price_tampering,</group>
  </rule>

</group>


<!-- =====================================================================
     S08 - CROSS-SITE SCRIPTING (XSS)
     Respons: Blokir IP + Telegram.
     ===================================================================== -->
<group name="saladinshop,web_security,xss,">

  <rule id="110800" level="10">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^xss_attempt$</field>
    <description>SALADINSHOP: XSS attempt blocked from $(ip_address)</description>
    <mitre><id>T1059.007</id></mitre>
    <group>attack,xss,</group>
  </rule>

</group>


<!-- =====================================================================
     S09 - MANIPULASI WEBHOOK PEMBAYARAN
     Respons: 110900 dan 110901 Blokir IP + Telegram.
     IP notifikasi resmi Midtrans (konfigurasi-wazuh/midtrans-notification-ips.txt)
     dan IP publik EC2 aplikasi wajib ada di daftar pengecualian skrip
     saladinshop-ip-control.py, supaya Midtrans tidak pernah ikut terblokir.
     ===================================================================== -->
<group name="saladinshop,web_security,payment,">

  <!-- Tanda tangan webhook tidak sah -->
  <rule id="110900" level="12">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^invalid_payment_callback$</field>
    <description>SALADINSHOP: Rejected payment webhook (invalid signature) from $(ip_address)</description>
    <mitre><id>T1565.002</id></mitre>
    <group>payment_fraud,webhook,</group>
  </rule>

  <!-- Nominal webhook tidak cocok dengan pesanan -->
  <rule id="110901" level="13">
    <if_sid>110900</if_sid>
    <field name="payload_snippet" type="pcre2">gross_amount=</field>
    <description>SALADINSHOP: Payment webhook amount mismatch from $(ip_address)</description>
    <group>payment_fraud,webhook,amount_mismatch,</group>
  </rule>

</group>


<!-- =====================================================================
     S10 - RESET PASSWORD ABUSE (pembajakan akun lewat token reset)
     Tautan reset yang sah selalu berisi token yang diterbitkan server.
     Token yang tidak dikenal (reason=unknown_token) hanya muncul bila token
     diketik, diubah, atau ditebak sendiri.
     Respons: 111003 Blokir IP + Telegram (3 token palsu dari IP yang sama
     dalam 15 menit). 111000, 111001, 111002 hanya dicatat.
     ===================================================================== -->
<group name="saladinshop,web_security,password_reset,">

  <!-- Permintaan reset ditolak: tautan kedaluwarsa, sudah dipakai, atau palsu (dicatat) -->
  <rule id="111000" level="5">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^user_password_reset_abuse$</field>
    <description>SALADINSHOP: Password reset rejected from $(ip_address)</description>
    <group>authentication,password_reset,</group>
  </rule>

  <!-- Banjir permintaan lupa password, sudah ditahan pembatas laju (dicatat) -->
  <rule id="111001" level="8">
    <if_sid>111000</if_sid>
    <field name="payload_snippet" type="pcre2">Exceeded rate limit for forgot_password</field>
    <description>SALADINSHOP: Password reset flooding from $(ip_address)</description>
    <group>authentication,password_reset,reset_flood,</group>
  </rule>

  <!-- Token reset yang tidak pernah diterbitkan server (dicatat) -->
  <rule id="111002" level="8">
    <if_sid>111000</if_sid>
    <field name="payload_snippet" type="pcre2">reason=unknown_token</field>
    <description>SALADINSHOP: Forged or guessed password reset token from $(ip_address)</description>
    <group>authentication,password_reset,forged_reset_token,</group>
  </rule>

  <!-- 3 token reset palsu dari IP yang sama dalam 900 detik: pembajakan akun (blokir) -->
  <rule id="111003" level="12" frequency="3" timeframe="900">
    <if_matched_sid>111002</if_matched_sid>
    <same_field>ip_address</same_field>
    <description>SALADINSHOP: Password reset token guessing (account takeover attempt) from $(ip_address)</description>
    <group>authentication,password_reset,account_takeover,</group>
    <mitre>
      <id>T1110</id>
    </mitre>
  </rule>

</group>


<!-- =====================================================================
     LINTAS SKENARIO - PEMBATASAN PERANGKAT DAN AKUN OLEH APLIKASI
     Dipakai bersama S01, S03, S04, S05, S08 dan varian ganti IP (VPN).
     Respons: 111102 Blokir IP baru + Telegram; 111100, 111101, 111103 hanya dicatat
     (mengulang alert serangan yang menyebabkannya).
     ===================================================================== -->
<group name="saladinshop,web_security,device_account_ban,">

  <!-- Perangkat dibatasi setelah serangan -->
  <rule id="111100" level="10">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^device_banned$</field>
    <description>SALADINSHOP: Device temporarily banned after attack from $(ip_address)</description>
    <group>device_ban,</group>
  </rule>

  <!-- Akun pelanggan dibatasi -->
  <rule id="111101" level="10">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^account_banned$</field>
    <description>SALADINSHOP: Customer account temporarily banned from $(ip_address)</description>
    <group>account_ban,</group>
  </rule>

  <!-- Perangkat yang sudah dibatasi kembali dari IP baru (kemungkinan VPN) -->
  <rule id="111102" level="12">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^banned_device_request$</field>
    <description>SALADINSHOP: Banned device returned from new IP $(ip_address) (possible VPN/IP change)</description>
    <group>ip_evasion,possible_vpn,</group>
  </rule>

  <!-- Login ke akun yang sedang dibatasi -->
  <rule id="111103" level="8">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^banned_account_request$</field>
    <description>SALADINSHOP: Login attempt on temporarily banned account from $(ip_address)</description>
    <group>ip_evasion,</group>
  </rule>

</group>


<!-- =====================================================================
     HASIL TINDAKAN AGENT (bukan serangan)
     Dibaca dari saladinshop-active-response.log, lalu diteruskan n8n
     ke dasbor IP Response. Jangan dimasukkan ke Active Response.
     ===================================================================== -->
<group name="saladinshop,active_response,ip_control,">

  <rule id="120000" level="12">
    <decoded_as>json</decoded_as>
    <field name="event_type" type="pcre2">^ip_response_action$</field>
    <action type="pcre2">^(block|unblock)$</action>
    <status type="pcre2">^(blocked|unblocked|already_blocked|already_unblocked|rejected|failed)$</status>
    <description>SALADINSHOP: IP response $(action) $(status) for $(ip_address)</description>
    <group>containment,ip_control,</group>
  </rule>

</group>
```

## Lampiran 2. Skrip Active Response saladinshop-ip-control.py

Skrip berikut dipasang pada `/var/ossec/active-response/bin/saladinshop-ip-control.py` di EC2 aplikasi dan dijalankan oleh Wazuh Agent. Skrip menerima perintah tambah atau hapus dari Wazuh Manager, atau perintah blokir dan buka blokir manual dari n8n melalui Wazuh API. Sebelum mengubah daftar blokir, skrip menolak IP privat, jaringan yang dilindungi, dan IP pada daftar pengecualian. Perubahan ditulis secara atomik, diuji dengan `nginx -t`, dan dikembalikan ke isi semula apabila pengujian atau pemuatan ulang Nginx gagal. Setiap hasil dicatat ke `saladinshop-active-response.log` dan dikenali sebagai rule 120000.

```
#!/usr/bin/env python3

import fcntl
import ipaddress
import json
import os
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

BLOCKLIST_FILE = Path(
    "/etc/nginx/conf.d/90-saladinshop-blocklist.conf"
)
ALLOWLIST_FILE = Path(
    "/etc/nginx/saladinshop-allowlist.txt"
)
LOCK_FILE = Path(
    "/run/saladinshop-ip-control.lock"
)
AUDIT_LOG = Path(
    "/var/ossec/logs/saladinshop-active-response.log"
)

NGINX_BIN = "/usr/sbin/nginx"
SYSTEMCTL_BIN = "/usr/bin/systemctl"

PROTECTED_NETWORKS = [
    ipaddress.ip_network("0.0.0.0/8"),
    ipaddress.ip_network("10.0.0.0/8"),
    ipaddress.ip_network("100.64.0.0/10"),
    ipaddress.ip_network("127.0.0.0/8"),
    ipaddress.ip_network("169.254.0.0/16"),
    ipaddress.ip_network("172.16.0.0/12"),
    ipaddress.ip_network("192.168.0.0/16"),
    ipaddress.ip_network("224.0.0.0/4"),
    ipaddress.ip_network("::1/128"),
    ipaddress.ip_network("fc00::/7"),
    ipaddress.ip_network("fe80::/10"),
]


def write_audit(
    action,
    status,
    ip_value=None,
    actor=None,
    alert_id=None,
    detail=None,
):
    record = {
        "event_type": "ip_response_action",
        "action": action,
        "status": status,
        "ip_address": ip_value or "N/A",
        "actor": actor or "N/A",
        "alert_id": alert_id or "N/A",
        "detail": detail or "",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    with AUDIT_LOG.open("a", encoding="utf-8") as log_file:
        log_file.write(json.dumps(record) + "\n")


def load_allowlist():
    networks = []

    if not ALLOWLIST_FILE.exists():
        return networks

    for line_number, raw_line in enumerate(
        ALLOWLIST_FILE.read_text(encoding="utf-8").splitlines(),
        start=1,
    ):
        value = raw_line.split("#", 1)[0].strip()

        if not value:
            continue

        try:
            if "/" not in value:
                address = ipaddress.ip_address(value)
                suffix = 32 if address.version == 4 else 128
                value = f"{value}/{suffix}"

            networks.append(
                ipaddress.ip_network(value, strict=False)
            )
        except ValueError as error:
            raise ValueError(
                f"Allowlist baris {line_number} tidak valid: {error}"
            )

    return networks


def validate_ip(ip_value):
    address = ipaddress.ip_address(str(ip_value).strip())

    if not address.is_global:
        raise ValueError(
            "Hanya IP publik yang boleh dikelola"
        )

    for network in PROTECTED_NETWORKS:
        if (
            address.version == network.version
            and address in network
        ):
            raise ValueError(
                f"IP termasuk jaringan terlindungi: {network}"
            )

    for network in load_allowlist():
        if (
            address.version == network.version
            and address in network
        ):
            raise ValueError(
                f"IP terdapat pada allowlist: {network}"
            )

    return address.compressed


def parse_request():
    raw_message = sys.stdin.readline()

    if not raw_message:
        raise ValueError("Input JSON Wazuh tidak ditemukan")

    message = json.loads(raw_message)
    command = str(message.get("command") or "").lower()
    parameters = message.get("parameters") or {}
    extra_args = parameters.get("extra_args") or []
    alert = parameters.get("alert") or {}

    # Perintah manual dari n8n/Wazuh API:
    # ["block|unblock", "IP", "actor", "alert_id"]
    if (
        len(extra_args) >= 2
        and str(extra_args[0]).lower()
        in {"block", "unblock"}
    ):
        action = str(extra_args[0]).lower()
        ip_value = str(extra_args[1])
        actor = (
            str(extra_args[2])
            if len(extra_args) >= 3
            else "n8n:manual"
        )
        alert_id = (
            str(extra_args[3])
            if len(extra_args) >= 4
            else alert.get("id")
        )
        return action, ip_value, actor, alert_id, False

    # Active Response otomatis dari rule 110100
    data = alert.get("data") or {}
    ip_value = data.get("ip_address") or data.get("srcip")
    alert_id = alert.get("id")

    if command == "add":
        return (
            "block",
            ip_value,
            "wazuh:auto",
            alert_id,
            True,
        )

    if command == "delete":
        return (
            "unblock",
            ip_value,
            "wazuh:auto-expire",
            alert_id,
            False,
        )

    raise ValueError(
        f"Command Wazuh tidak dikenal: {command}"
    )

def active_response_should_continue(ip_value):
    control_message = {
        "version": 1,
        "origin": {
            "name": sys.argv[0],
            "module": "active-response",
        },
        "command": "check_keys",
        "parameters": {
            "keys": [ip_value],
        },
    }

    sys.stdout.write(json.dumps(control_message) + "\n")
    sys.stdout.flush()

    raw_response = sys.stdin.readline()

    if not raw_response:
        raise ValueError(
            "Respons check_keys dari Wazuh tidak ditemukan"
        )

    response = json.loads(raw_response)
    response_command = response.get("command")

    if response_command == "continue":
        return True

    if response_command == "abort":
        return False

    raise ValueError(
        f"Respons check_keys tidak dikenal: {response_command}"
    )


def atomic_write(content):
    temporary_file = Path(f"{BLOCKLIST_FILE}.tmp")
    temporary_file.write_text(content, encoding="utf-8")
    os.chmod(temporary_file, 0o644)
    os.replace(temporary_file, BLOCKLIST_FILE)


def validate_and_reload_nginx(old_content):
    test_result = subprocess.run(
        [NGINX_BIN, "-t"],
        capture_output=True,
        text=True,
        check=False,
    )

    if test_result.returncode != 0:
        atomic_write(old_content)
        raise RuntimeError(
            f"nginx -t gagal: {test_result.stderr.strip()}"
        )

    reload_result = subprocess.run(
        [SYSTEMCTL_BIN, "reload", "nginx"],
        capture_output=True,
        text=True,
        check=False,
    )

    if reload_result.returncode != 0:
        atomic_write(old_content)
        subprocess.run(
            [SYSTEMCTL_BIN, "reload", "nginx"],
            capture_output=True,
            text=True,
            check=False,
        )
        raise RuntimeError(
            f"Reload Nginx gagal: "
            f"{reload_result.stderr.strip()}"
        )


def main():
    action = "unknown"
    ip_value = None
    actor = None
    alert_id = None
    requires_key_check = False

    try:
        (
            action,
            ip_value,
            actor,
            alert_id,
            requires_key_check,
        ) = parse_request()

        # A refused IP (private, protected or allowlisted) is a normal outcome,
        # reported as "rejected" so the dashboard closes the pending request.
        try:
            ip_value = validate_ip(ip_value)
        except ValueError as error:
            write_audit(
                action,
                "rejected",
                str(ip_value) if ip_value else "N/A",
                actor,
                alert_id,
                str(error),
            )
            return

        if (
            requires_key_check
            and not active_response_should_continue(ip_value)
        ):
            write_audit(
                action,
                "duplicate_ignored",
                ip_value,
                actor,
                alert_id,
            )
            return

        with LOCK_FILE.open("w", encoding="utf-8") as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)

            old_content = (
                BLOCKLIST_FILE.read_text(encoding="utf-8")
                if BLOCKLIST_FILE.exists()
                else ""
            )

            blocked_ips = set()

            for raw_line in old_content.splitlines():
                line = raw_line.strip()

                if line.startswith("deny ") and line.endswith(";"):
                    candidate = line[5:-1].strip()

                    try:
                        blocked_ips.add(
                            ipaddress.ip_address(candidate).compressed
                        )
                    except ValueError:
                        raise ValueError(
                            f"Isi blocklist tidak valid: {line}"
                        )

            if action == "block":
                if ip_value in blocked_ips:
                    write_audit(
                        action,
                        "already_blocked",
                        ip_value,
                        actor,
                        alert_id,
                    )
                    return

                blocked_ips.add(ip_value)
                status = "blocked"

            elif action == "unblock":
                if ip_value not in blocked_ips:
                    write_audit(
                        action,
                        "already_unblocked",
                        ip_value,
                        actor,
                        alert_id,
                    )
                    return

                blocked_ips.remove(ip_value)
                status = "unblocked"

            else:
                raise ValueError(
                    f"Action tidak dikenal: {action}"
                )

            new_content = (
                "# Managed by SALADINSHOP Active Response\n"
                + "".join(
                    f"deny {blocked_ip};\n"
                    for blocked_ip in sorted(blocked_ips)
                )
            )

            atomic_write(new_content)
            validate_and_reload_nginx(old_content)

            write_audit(
                action,
                status,
                ip_value,
                actor,
                alert_id,
            )

    except Exception as error:
        write_audit(
            action,
            "failed",
            str(ip_value) if ip_value else "N/A",
            actor,
            alert_id,
            str(error),
        )
        sys.stderr.write(f"{error}\n")
        sys.exit(1)


if __name__ == "__main__":
    main()
```

## Lampiran 3. Ringkasan Data Ekspor Laporan Efektivitas Versi V1

Data mentah lengkap seluruh 110 percobaan resmi versi V1 (100 percobaan serangan S01 sampai S10 dan 10 percobaan pembelian normal SN) diekspor langsung dari halaman Laporan Efektivitas dasbor administrator ke dalam berkas `laporan-efektivitas-V1.csv` yang disertakan bersama arsip *softcopy* Tugas Akhir. Ringkasan agregasi per skenario dari berkas CSV tersebut ditunjukkan pada Tabel berikut.

| Skenario | Jumlah Run | Rule Alert | Hasil (TP/FN/FP/TN) | Telegram | Blokir IP | MTTD Rata-rata / Median (dtk) | MTTR Rata-rata / Median (dtk) | Latensi Notifikasi Rata-rata / Median (dtk) |
|---|---|---|---|---|---|---|---|---|
| S01 | 10 | 110100 | 10 / 0 / – / – | 10/10 | 10/10 | 0,754 / 0,703 | 1,878 / 1,865 | 2,628 / 2,360 |
| S02 | 10 | 110200 | 10 / 0 / – / – | 10/10 | – | 11,905 / 8,475 | – | 2,455 / 2,554 |
| S03 | 10 | 110306 | 10 / 0 / – / – | 10/10 | 10/10 | 0,511 / 0,625 | 2,646 / 2,797 | 2,519 / 2,175 |
| S04 | 10 | 110402 | 10 / 0 / – / – | 10/10 | 10/10 | 0,472 / 0,361 | 2,556 / 2,672 | 2,923 / 2,447 |
| S05 | 10 | 110501 | 10 / 0 / – / – | 10/10 | 10/10 | 0,840 / 0,641 | 2,574 / 2,663 | 2,333 / 2,070 |
| S06 | 10 | 110603 | 10 / 0 / – / – | 10/10 | 10/10 | 0,627 / 0,698 | 2,437 / 2,388 | 2,309 / 1,962 |
| S07 | 10 | 110702 | 10 / 0 / – / – | 10/10 | 10/10 | 0,603 / 0,431 | 2,360 / 2,425 | 2,034 / 2,031 |
| S08 | 10 | 110800 | 10 / 0 / – / – | 10/10 | 10/10 | 0,599 / 0,492 | 2,006 / 2,130 | 1,944 / 1,796 |
| S09 | 10 | 110900 | 10 / 0 / – / – | 10/10 | 10/10 | 1,001 / 1,116 | 2,236 / 2,026 | 2,289 / 2,303 |
| S10 | 10 | 111003 | 10 / 0 / – / – | 10/10 | 10/10 | 0,374 / 0,245 | 2,489 / 2,421 | 2,167 / 2,018 |
| SN | 10 | – | – / – / 0 / 10 | – | – | – | – | – |
| Total | 110 | – | 100 / 0 / 0 / 10 | 100/100 | 90/90 | 1,769 / 0,649 | 2,353 / 2,398 | 2,360 / 2,109 |
