# Panduan menyelesaikan naskah SALADINSHOP

Gunakan Naskah-SALADINSHOP.docx sebagai draf kerja Word. Bab I–III dapat dibawa ke bimbingan sekarang. Bagian bertanda [ISI-xx] di Bab IV–V membutuhkan arsip, keputusan, atau data primer. Catatan pengembangan menjadi bukti pendahuluan. Simpan data eksperimen resmi di salinan baru [lembar percobaan proyek](../presentasi-proposal/Template_Pencatatan_Eksperimen.csv). Catat semua ulangan yang valid, termasuk kegagalan.

## Hasil pemeriksaan Bab III dan IV · 26 November 2026

**Untuk bimbingan**, gunakan Gambar 3.2–3.6 untuk menjelaskan rancangan dan Tabel 4.6 untuk menunjukkan bukti yang sudah ada per skenario. **Untuk sidang hasil**, tiga hal berikut masih memerlukan bukti aktual. Pemeriksaan ini memakai [PDF proposal pascasempro, terutama hlm. 16–21](../presentasi-proposal/Proposal_Tugas_Akhir_Revisi_Pasca_Sempro_Okt2026.pdf), matriks skenario, kode aplikasi dan isi workbook di folder ini.

| Janji tugas akhir | Rancangan di Bab III | Bukti yang menutupnya di Bab IV |
|---|---|---|
| Antarmuka admin dari desain sampai hasil | Gambar 3.3, dua alur n8n pada 3.4–3.5, Gambar 3.6 untuk laporan | Subbab 4.2–4.3 memerlukan layar aktual, satu perintah yang dapat ditelusuri ke agent, serta cabang notifikasi dan konfirmasi. |
| Proses sepuluh skenario | Tabel 3.3, kontrol normal, varian dan kondisi awal di 3.2.5 | Subbab 4.4.1–4.4.10 dan Tabel 4.6 membedakan hasil awal dan bukti yang masih dibutuhkan. Lengkapi setiap varian resmi dengan identitas percobaan dan keadaan akhir. |
| Laporan efektivitas dari dashboard | Tabel 3.4 dan wireframe 3.6 | Subbab 4.5 perlu layar laporan admin, hasil per versi dan jejak ke satu percobaan. Pada pemeriksaan lokal belum ditemukan halaman laporan tersebut. Lembar Excel tersedia sebagai pembanding, dan kolom input percobaannya masih kosong. |

**Urutan kerja yang menghindari pengulangan sia-sia**

1. **Kunci cakupan di bimbingan.** Proposal menempatkan FIM pada S02 dan menjadwalkan sepuluh ulangan minimum untuk tiap varian yang ditetapkan. Catat persetujuan jika mengganti S02 atau mengurangi ulangan. Buat daftar varian dari [matriks proposal](../presentasi-proposal/Matriks_Skenario_Revisi.csv) dan [panduan uji](../15-PANDUAN-UJI-10-SKENARIO.md). Per varian, isi indikator yang diharapkan, perlu Telegram atau blokir, kontrol normal, tenggat observasi dan alasan jika varian dikeluarkan. Pisahkan kontrol Turnstile dan kuota pending (S06), syarat dan penukaran voucher (S07), pengiriman ulang notifikasi sah (S09), serta validitas token dan enumerasi email (S10).
2. **Catat lingkungan versi uji di 4.1.6.** Di EC2 App rekam commit atau identitas image yang benar-benar berjalan, status agent dan zona waktu. Di EC2 Wazuh dokumentasikan satu rule dasar, kondisi pemicu rule berulang bila dipakai, perintah Active Response dan timeout aktual. Di homelab rekam versi n8n, dua workflow yang dipublikasikan serta waktu pemeriksaan. Untuk panel homelab gunakan `tailscale serve status` dan, jika nama kontainer masih sama, `sudo docker exec n8n-security-n8n-1 n8n --version`. Keterangan di bawah panel dapat berbunyi *“Pada versi [V], Serve meneruskan HTTPS privat ke [layanan lokal]. Eksekusi [ID] menunjukkan webhook ini menerima event dari [pengirim].”*
3. **Ikuti satu kasus pendahuluan dahulu.** Pada **Security Events** pilih event dengan waktu/endpoint yang cocok. Nomor rule di layar dihitung dari pemetaan aplikasi. Buka detail alert di manager untuk memastikan rule memang terbit. Jika layar event kosong, periksa log sumber dan kesehatan database. Pada **Audit Logs** pilih tindakan admin, lalu cocokkan aksi dengan catatan agent dan **IP Response**. Backend manual dapat memberi status akhir pada saat manager melaporkan pengiriman ke agent 001. Buktikan penerapan dari log host dan akses normal setelah tindakan. Untuk **Device & Akun Ban**, cocokkan referensi profil dengan log penolakan selama penalti aktif. Tempatkan panel tambahan pada lampiran dengan rujukan di 4.2.
4. **Hitung ukuran yang dijanjikan proposal.** Untuk *blocking success rate*, pilih versi dan jalur IP yang sama pada CSV. Hitung perintah blokir yang benar-benar dijalankan dari bukti pengiriman perintah, lalu hitung berapa yang terverifikasi pada host. Satu perintah dengan beberapa baris log dihitung sekali. Laporkan kegagalan pengiriman dan kasus wajib yang sama sekali tidak memicu perintah secara terpisah. Rekap “aksi terbukti / aksi wajib” di Excel menjawab ukuran penegakan dari ujung ke ujung. Untuk latensi Telegram dan pemulihan, gunakan waktu pada CSV. Pasangan waktu yang hilang diberi alasan. Untuk kontrol bisnis yang sejak awal tidak diwajibkan memicu alert, nilai hasil bisnis sendiri dan pisahkan dari perhitungan deteksi serangan.
5. **Ukur juga beban di kedua EC2.** Contoh pengamatan ringan pada Linux ialah menjalankan `vmstat -w 5 13` pada masing-masing host. Abaikan baris pertama yang merangkum waktu sejak boot. Dua belas baris berikut memberi sampel lima detik. Catat CPU sibuk sebagai 100 dikurangi kolom `id` dan nyatakan bahwa ukuran ini mencakup waktu tunggu I/O. Untuk RAM pilih definisi yang sama di kedua host, misalnya (MemTotal − MemAvailable) / 1024 dari `/proc/meminfo` dalam MiB. Ambil RAM pada interval yang sama, labeli waktu UTC. Ulangi urutan pengamatan pada kondisi idle, trafik normal dan uji dengan durasi setara. Simpan sampel mentah per host dan kondisi, serta rerata pada kolom CPU/RAM di CSV. Ini hanya contoh interval pengambilan.
6. **Periksa angka dari sudut administrator.** Pada halaman laporan yang sudah tersedia nanti, pilih satu versi dan rentang uji, buka satu skenario, lalu telusuri satu kasus yang berhasil atau gagal ke buktinya. Hitung ulang satu rasio per skenario dan satu total dari data primer. Untuk Gambar 4.12 pasangkan ringkasan dan rincian kasus. Tulis di bawahnya *“Untuk versi [V], [x] dari [y] perintah blokir terverifikasi. Baris [test_id] menjelaskan [hasil]. Perhitungan ulang dari [sumber] menghasilkan [nilai].”* Selama halaman ini belum tersedia, ajukan Gambar 3.6 sebagai rancangan dan laporkan status pengerjaannya.

## Kerjakan ini dulu: dari konfigurasi AWS ke Bab III dan Bab IV

Buka Word di **3.2.4** untuk alasan desain, lalu di **4.1** untuk hasil nyata. Contoh pertanyaan Bab III adalah “Mengapa basis data dipisah dari aplikasi, mengapa PostgreSQL, dan bagaimana koneksinya akan diperiksa?” Jawabannya berupa kebutuhan, keputusan, diagram arsitektur dan metode pengujian. Wireframe hanya menjawab bagian desain layar admin. Pertanyaan Bab IV adalah “Apa yang akhirnya dipasang, berapa kapasitasnya, bagaimana admin masuk, dan apa bukti sistem bekerja?” Jawabannya ada pada inventaris, gambar aktual, dan hasil pemeriksaan.

**Hasil pekerjaan pertama:** isi Tabel 4.1 di Word dari akun AWS yang digunakan untuk skripsi. Isi sel yang sudah diketahui saja. Contohnya, `ecommerce-skripsi-rds` adalah nama instance RDS yang pernah terlihat, sedangkan `ecommerce_db` adalah nama database logis di keluaran Prisma. Demikian pula `saladinshop-app-ec2` pernah tampil sebagai nama agent Wazuh. Salin nama EC2 dari kolom **Name** pada AWS. Di bawah ini, teks dalam kurung siku adalah tempat memasukkan hasil sendiri. Semua gambar ENV kecuali ENV-7 masih harus dipasang.

### Langkah 1 — EC2 aplikasi dan EC2 Wazuh (Gambar 4.1 dan 4.2)

1. Di AWS Console pilih region tempat proyek berjalan → **EC2 → Instances**. Pilih instance aplikasi. Catat **Name tag, region/AZ, instance type, nama/ID AMI, dan key pair saat peluncuran** dari Details. Nama image menunjukkan OS asal. Pada menu **Instance Types**, cari tipe yang tercatat untuk melihat vCPU dan RAM. Lakukan hal yang sama secara terpisah untuk Wazuh.
2. Masih pada instance yang dipilih, buka **Storage**. Ikuti volume ID ke **Volumes**, lalu catat volume root dan volume data tambahan jika ada, tipe (misalnya gp3 hanya bila memang tertulis), kapasitas dalam GiB, status enkripsi, serta IOPS/throughput jika dibahas. Ukuran EBS adalah kapasitas yang dialokasikan. Untuk pemakaian aktual, cek filesystem yang menampung app/log atau indeks. Bila Wazuh menggunakan volume terpisah, periksa mount yang sesuai.
3. Pada terminal masing-masing EC2, jalankan perintah baca di bawah saat mesin sudah menyala. Gunakan OS dan versi aktif dari hasil ini. Mesin yang sedang dihentikan tetap dapat didokumentasikan dari konsol. Ambil hasil terminal pada sesi uji terjadwal berikutnya.
4. Dalam uraian pembuatan, urutkan keputusan seperti di **Launch instance**: Name and tags → Application and OS Images → Instance type → Key pair → Network settings → Configure storage. Tulis pilihan yang bisa dibuktikan. Gunakan screenshot konsol resource yang sudah ada dengan tanggal pemeriksaan. Tidak perlu membuat server baru untuk memotret wizard. Jika konfigurasi pernah diubah, bedakan nilai awal yang memiliki arsip dari nilai saat eksperimen. [Parameter peluncuran EC2](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-instance-launch-parameters.html)

```bash
# Jalankan pada EC2 App, kemudian pada EC2 Wazuh
date -Is
. /etc/os-release
printf 'OS: %s\n' "$PRETTY_NAME"
lscpu | grep -E '^Architecture:|^CPU\(s\):'
free -h
lsblk -o NAME,SIZE,TYPE,MOUNTPOINT
df -hT /
```

**Gambar 4.1. Identitas, komputasi, dan penyimpanan EC2 aplikasi.** Ambil panel (a) detail instance App dan (b) ringkasan volume EBS. Di bawah gambar tulis: “Pada [tanggal], instance [nama] memakai [OS] dengan [vCPU/RAM]. Nginx dan kontainer aplikasi menggunakan host ini. File log yang dibaca agent berada pada [mount].” Cantumkan ruang terpakai hanya bila sudah diukur pada mount yang benar.

**Gambar 4.2. Identitas, komputasi, dan penyimpanan EC2 Wazuh.** Ambil panel serupa dari instance Wazuh. Di bawahnya tulis: “Instance [nama] menjalankan [komponen aktif]. Kapasitas [RAM dan volume] dicatat karena pengindeksan dan retensi alert memakai sumber daya pada mesin ini.” Alasan pemisahan host adalah perbedaan pekerjaan. Untuk menyatakan kapasitas cukup, tunjukkan RAM/disk saat uji, lama retensi dan jumlah agent. Jika baru ada satu sampel, laporkan sebagai satu pengamatan. [Panduan kapasitas Wazuh untuk instalasi terpusat](https://documentation.wazuh.com/current/quickstart.html)

**Cara menjawab “kenapa pilih itu?” untuk EC2.** Pilih kalimat yang sesuai dengan keputusan dan angka milikmu. Jika keputusan lama tidak punya catatan, sebut sebagai alasan teknis mengapa konfigurasi itu sesuai dengan kebutuhan saat ini.

| Pilihan | Cara menjelaskannya ke dosen |
|---|---|
| Nama host | “Saya memberi label berdasarkan peran agar ketika membaca alert saya tahu mesin mana yang melayani pelanggan dan mesin mana yang menganalisis kejadian.” Tunjukkan pasangan Name tag AWS dan nama agent dalam inventaris. |
| Ubuntu, bila hasil pemeriksaan memang Ubuntu | “Aplikasi dipasang sebagai kontainer Linux, sedangkan layanan host dikelola dengan systemd. Pada EC2 App saya mempunyai bukti pemasangan paket .deb agent. Memakai distribusi yang didukung dan sudah saya kelola memudahkan pengulangan konfigurasi.” Tambahkan alasan kesamaan OS antarhost hanya jika hasil keduanya cocok. |
| Tipe instance dan RAM | “App menjalankan layanan transaksi. Wazuh menjalankan analisis dan indeks. Saya memilih [tipe per host] untuk [alasan saat pemilihan]. Saat [beban uji], saya mengamati [CPU/RAM].” Jika masih menguji fungsi, nyatakan bahwa kecukupan untuk banyak pengguna belum diukur. |
| Tipe dan ukuran EBS | “Saya menyediakan [jenis, GiB] untuk sistem dan [log atau indeks]. Saat pemeriksaan, filesystem [mount] menggunakan [GiB].” Jika ingin menghitung ketahanan ruang Wazuh, catat pertumbuhan log/indeks pada dua waktu dengan retensi diketahui. Gunakan jenis volume yang benar-benar dipakai pada percobaan. |
| Akses dengan kunci, jika terkonfirmasi | “Login ini meminta bukti kepemilikan private key yang berpasangan dengan public key yang diizinkan server. Saya dapat menarik izin suatu kunci bila akses tidak diperlukan lagi.” Sebut status login berbasis password dari pemeriksaan langkah berikut. |
| Kelas, storage, dan retensi RDS | “Database menangani transaksi sintetis selama [periode]. Saya menetapkan [kelas dan storage] untuk beban itu dan [retensi] sesuai kebutuhan pemulihan.” Cocokkan dengan kapasitas aktual, biaya/kredit jika menjadi pertimbangan, dan bukti pemantauan jika menyatakan kapasitas mencukupi. |

### Langkah 2 — Jelaskan “menggunakan password atau tidak” (Gambar 4.3)

1. Catat jalur yang benar-benar lu gunakan untuk masing-masing host: SSH biasa ke alamat publik, SSH biasa lewat alamat Tailscale, Tailscale SSH, atau Session Manager jika memang dipakai. **Tailscale sebagai jalur jaringan tidak otomatis berarti fitur Tailscale SSH aktif.**
2. Gunakan salah satu sesi sendiri yang berhasil. Untuk OpenSSH biasa, lihat log di bawah dan pilih baris waktu login itu. `Accepted publickey` menunjukkan autentikasi dengan kunci pada sesi tersebut. `Accepted password` menunjukkan password. Nama key pair pada AWS menunjukkan pilihan saat peluncuran. Passphrase untuk membuka private key di laptop juga berbeda dari password login Linux.
3. Jika perlu membuktikan kebijakan OpenSSH pada host, baca nilai berikut. Opsi `-T` membaca konfigurasi efektif umum; bagian `Match` dapat memberi kebijakan berbeda untuk user/alamat tertentu. Periksa konteks koneksi bila ada pengecualian. Jika tidak memperoleh bukti untuk metode tertentu, tulis “belum terverifikasi”. Untuk akses via Tailscale SSH atau Session Manager, dokumentasikan metode dan sesi dari layanan itu. Nilai OpenSSH hanya menjelaskan jalur yang dikelola OpenSSH.

```bash
# Di masing-masing EC2 yang memakai OpenSSH
sudo journalctl -u ssh --since today --no-pager | grep -E 'Accepted (publickey|password|keyboard-interactive)' | tail -n 3
sudo /usr/sbin/sshd -T | grep -E '^(pubkeyauthentication|passwordauthentication|kbdinteractiveauthentication|authenticationmethods) '
```

**Gambar 4.3. Jalur pengelolaan dan autentikasi administrator EC2.** Labeli panel “App” dan “Wazuh”, tampilkan metode dan waktu, tutup identitas yang tidak diperlukan. Keterangan: “Pada sesi [waktu], administrator masuk melalui [jalur] dan host mencatat [metode]. Pengaturan SSH yang diperiksa berlaku pada [host/konteks].” Tulis cara masuk **dashboard Wazuh** dan metode **autentikasi database** tersendiri. Tangkapan layar cukup menampilkan jenis autentikasi. File .pem, password, token dan isi .env tetap privat.

### Langkah 3 — Amazon RDS PostgreSQL (Gambar 4.4)

1. Untuk menceritakan proses pembuatan, ikuti urutan **Create database**: pilih engine dan versi → tentukan template/deployment dan ketersediaan → beri DB instance identifier → tentukan metode pengelolaan kredensial → pilih kelas dan storage → pilih konektivitas → tetapkan enkripsi, retensi backup dan pengaturan tambahan. Template Dev/Test atau Free tier dari panduan lama hanya contoh. Jika pilihan awal tidak terekam, cukup tulis pengaturan hasil yang dapat diverifikasi.
2. Untuk mengambil angka asli, buka **RDS → Databases → ecommerce-skripsi-rds** → **Configuration**. Salin engine/version, DB instance class, opsi deployment, storage type, allocated storage, maksimum storage autoscaling (jika aktif), dan status enkripsi. Baca spesifikasi kelas untuk vCPU dan RAM. Pada **Maintenance & backups** atau bagian backup, ambil retensi dalam hari. Gunakan nilai pada resource saat eksperimen. Periksa nama tab yang sepadan jika tampilan konsol berbeda. [Konfigurasi instance RDS](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/USER_CreateDBInstance.Settings.html) · [Kelas instance RDS](https://docs.aws.amazon.com/AmazonRDS/latest/UserGuide/Concepts.DBInstanceClass.html)
3. Buka **Connectivity & security**. Catat port aktual, VPC dengan nama samaran, subnet group, label SG yang terpasang, dan **Publicly accessible**. Buka SG untuk memeriksa sumber TCP 5432. Status privat dan aturan sumber menjawab dua pertanyaan berbeda tentang keterjangkauan dan izin koneksi.
4. Catat **dua** pilihan autentikasi: siapa mengelola kredensial master (misalnya Secrets Manager atau dikelola sendiri) dan bagaimana aplikasi masuk ke PostgreSQL (akun/password atau IAM bila benar digunakan). Fitur IAM yang tersedia atau aktif belum membuktikan aplikasi memakainya. Periksa mekanisme konfigurasi deployment secara privat. Tulis jenis metode saja. Jika kelas dipilih untuk menyesuaikan kredit atau Single-AZ untuk eksperimen, tulis alasan tersebut hanya jika memang itu pertimbangan saat pemilihan. Pada Single-AZ jelaskan dampak keterbatasan redundansi; bila Multi-AZ dipilih, jelaskan manfaat ketersediaan dan konsekuensi biayanya.

**Gambar 4.4. Konfigurasi basis data transaksi pada Amazon RDS.** Tampilkan panel ringkas konfigurasi dan konektivitas. Taruh pengaturan tambahan di lampiran bila tulisan mengecil. Keterangan: “Pada tanggal [tanggal], data pesanan dan pembayaran disimpan di PostgreSQL [versi], kelas [kelas], kapasitas [GiB]. Akses publik diatur [nilai aktual], sumber koneksi diatur oleh [SG], dan retensi backup [hari].”

**Kalau dosen bertanya “kenapa PostgreSQL, kenapa tidak MySQL?”** Jawab dengan contoh toko. “Dua checkout bisa memperebutkan sisa kuota voucher yang sama. Di aplikasi saya, pengecekan kuota dan pencatatan pemakaian berjalan dalam transaksi. Kode menggunakan penguncian transaksi PostgreSQL supaya pemeriksaan untuk voucher yang sama berjalan bergiliran. MySQL juga mendukung transaksi, tetapi skema Prisma, migrasi, dan penguncian yang sekarang dipakai perlu diadaptasi dan diuji lagi kalau engine diganti. Penelitian saya menilai pertahanan aplikasi pada implementasi tersebut.” **Kenapa RDS** menjawab pertanyaan lain: database ditempatkan pada layanan terkelola, dapat dibatasi jalur aksesnya dari App, dan mempunyai pengaturan backup tersendiri. [Skema Prisma](../prisma/schema.prisma) · [Transaksi checkout](../src/app/api/orders/route.ts) · [Penguncian transaksi PostgreSQL](https://www.postgresql.org/docs/current/explicit-locking.html#ADVISORY-LOCKS)

### Langkah 4 — Tunjukkan jaringan dan buktikan aplikasinya berjalan (Gambar 4.5–4.8)

**Gambar 4.5. Aturan masuk dan keluar pada EC2 App, EC2 Wazuh, dan RDS.** Ambil gambar berikut dari konsol dalam mode lihat. Konfigurasi dapat diperiksa saat kedua EC2 berhenti.

1. Pilih region proyek. Di **EC2 → Instances → instance aplikasi → Security**, catat semua SG yang terpasang. Buka masing-masing SG. Ambil tab **Inbound rules** dengan kolom *Source* dan tab **Outbound rules** dengan kolom *Destination*. Pertahankan kolom *Type, Protocol, Port range* dan alias grup pada potongan gambar. Susun hasil sebagai panel **(a) EC2 App**.
2. Ulangi dari **instance Wazuh → Security**. Jadikan panel **(b) EC2 Wazuh**. Beri alias SG yang konsisten agar sumber TCP 1514/1515 dapat dicocokkan ke App. Aturan dari seluruh SG yang terpasang berlaku bersama.
3. Di **RDS → Databases → instance penelitian → Connectivity & security**, ambil status *Publicly accessible* dan grup pada *VPC security groups*. Ikuti tautan grup ke halaman SG, ambil kedua tab aturan. Jadikan panel **(c) RDS**. Isi kolom terakhir Tabel 4.2 di Word dari ketiga panel. Jika panjang, simpan enam tangkapan asli di lampiran, gunakan potongan yang terbaca di Bab IV.

| Panel dan arah | Yang dicari di konsol | Cara menjelaskannya ke dosen |
|---|---|---|
| App masuk | HTTPS TCP 443 dari sumber publik yang diizinkan, misalnya CIDR IPv4 `0.0.0.0/0` bila memang terpasang. Catat aturan IPv6 terpisah jika ada. Catat TCP 80 jika melayani HTTP dan TCP 22 jika ada SSH langsung. | Browser memulai koneksi ke Nginx. Aplikasi di belakang Nginx memakai loopback pada host. Sebutkan sumber SSH dan jalur admin sesuai pemakaian. |
| App keluar | PostgreSQL TCP 5432 tujuan SG-RDS bila menggunakan referensi SG. TCP 1514 dan 1515 tujuan SG-Wazuh pada jalur privat. Lihat juga aturan yang mencakup HTTPS keluar dan SMTP bila aplikasi mengirim email. | App memulai koneksi ke database, agent memulai koneksi ke manager. HTTPS keluar mendukung klien seperti Midtrans dan Turnstile. Untuk SMTP tulis port yang dipakai aplikasi, misalnya 587 bila sesuai. |
| Wazuh masuk | TCP 1515 dan 1514 dengan sumber SG-App atau sumber privat aktual. Cek jalur dashboard Wazuh dan SSH bila digunakan. | 1515 dipakai pada pendaftaran agent. Setelah terdaftar, 1514 membawa komunikasi rutin. Manager mengirim instruksi Active Response melalui hubungan agent yang ada. |
| Wazuh keluar | Lihat izin yang mencakup transport Tailscale menuju homelab. Pada kedua EC2 yang memakai Tailscale, TCP 443 keluar dapat membawa koordinasi atau relai, UDP 3478 membantu penemuan jalur (STUN). Catat apakah ada aturan UDP untuk koneksi langsung. | Wazuh memulai pengiriman webhook ke n8n. Di jalur balik kontrol manual, n8n memulai panggilan API ke Wazuh. Arah keduanya berbeda. |
| RDS masuk | PostgreSQL TCP 5432. Salin tipe sumber yang sebenarnya, misalnya referensi SG-App atau CIDR privat. | Sumber menjelaskan siapa yang diizinkan memulai koneksi. Pemeriksaan baca pada Gambar 4.6 melengkapi bukti sampai ke database. |
| RDS keluar | Salin aturan tujuan yang terlihat, termasuk bila daftar kosong atau berisi All traffic. | SG bersifat stateful. RDS dapat membalas koneksi App yang diizinkan meskipun aturan keluar kosong. Aturan keluar mengatur koneksi baru yang dimulai oleh RDS. |

Jika aturan mencantumkan **All traffic**, salin cakupan dan tujuannya persis. Port pada kolom penjelasan menunjukkan kebutuhan layanan. Untuk **Tailscale**, catat dua hal terpisah. Di dalam tailnet, webhook homelab diakses lewat HTTPS dan workflow 2 menuju API manager pada TCP 55000. Di jaringan AWS, SG melihat transport ke peer atau relai ketika Tailscale berjalan di host. Sertakan hasil `tailscale serve status` pada homelab dan eksekusi privat yang berhasil untuk menunjukkan layanan yang dapat dicapai. [Aturan Security Group AWS](https://docs.aws.amazon.com/vpc/latest/userguide/security-group-rules.html) · [Koneksi dan port Tailscale](https://tailscale.com/docs/reference/faq/firewall-ports) · [Port komponen Wazuh](https://documentation.wazuh.com/current/getting-started/architecture.html)

Tulis persis di bawah Gambar 4.5, lalu ganti isian sesuai bukti. *“Panel (a) menunjukkan sumber HTTPS yang dapat mencapai aplikasi. Pada panel (b), [sumber] diizinkan menghubungi manager untuk pendaftaran dan pengiriman event. Pada panel (c), PostgreSQL menerima koneksi dari [sumber]. Aturan keluar yang mencakup koneksi App ke RDS ialah [aturan aktual].”*

**Gambar 4.6. Layanan yang berjalan dan pemeriksaan koneksi database melalui aplikasi.** Di terminal EC2 App jalankan blok pertama. Di EC2 Wazuh jalankan blok kedua untuk instalasi berbasis systemd. Jika komponen dijalankan dengan Docker, tampilkan servis dari deployment yang dipakai. Pisahkan menjadi panel agar nama layanan dan hasil baca terbaca.

```bash
# EC2 App
cd ~/ecommerce-security
sudo systemctl is-active nginx
sudo docker compose -f docker-compose.aws.yml ps
sudo docker compose -f docker-compose.aws.yml exec -T app node -e '
const { PrismaClient } = require("@prisma/client");
const db = new PrismaClient();
db.$queryRaw`SELECT 1 AS ok`
  .then(rows => console.log("Pemeriksaan baca DB:", rows[0].ok))
  .catch(() => { console.error("Pemeriksaan baca DB gagal"); process.exitCode = 1; })
  .finally(() => db.$disconnect());'
```

```bash
# EC2 Wazuh, jalankan untuk komponen yang dipasang di host ini
systemctl is-active wazuh-manager wazuh-indexer wazuh-dashboard
```

Keterangan: “Pada [waktu], layanan [nama] aktif. Kueri baca yang dikirim dari kontainer aplikasi menghasilkan [nilai aktual].” Nilai 1 menunjukkan koneksi dan eksekusi kueri pada target yang dikonfigurasi. Cocokkan target itu secara privat dengan endpoint RDS. Bila yang ditampilkan hanya status kontainer, batasi pernyataan pada layanan yang berjalan.

**Gambar 4.7. Pemasangan dan status lokal Wazuh Agent pada EC2 aplikasi.** Gambar lama sudah terpasang di Word. Di bawahnya sudah ada penjelasan tentang alamat manager saat instalasi dan status layanan. Cukup pakai arsip ini.

**Gambar 4.8. Hubungan agent dengan manager dan jejak satu kejadian.** Buka Wazuh Dashboard → daftar agent → pilih agent App → ambil nama, status dan waktu terakhir. Dari log aplikasi pilih satu request_id yang masih tersedia, lalu temukan nilai persis itu di detail alert manager pada periode yang sama. Keterangan: “Manager mengenali agent [alias]. Event [jenis] di aplikasi dan alert [rule] di manager membawa referensi [ID] yang sama.” Bila hanya bukti satu sisi yang tersedia, sebutkan sisi yang berhasil diperiksa. Langkah pengambilan untuk dashboard, Telegram, dan S01–S10 ada di bagian berikutnya.

Setelah mengisi nilai, hilangkan tanda [TEMPEL ENV-…], [ISI-01] dan contoh yang belum diganti sebelum mengirim naskah final. Jika satu gambar perlu menjadi dua karena keterbacaan, perbarui nomor dan rujukan di Word sesuai urutan. Saat mengecek kembali dokumentasi produk, pilih versi yang sesuai dengan layanan yang dipakai.

## Setelah inventaris AWS: gambar rancangan, dashboard, dan pengujian

**Yang sudah terpasang di Word.** Gambar 3.1 menunjukkan tahapan, 3.2 arsitektur, 3.3 wireframe IP Response, 3.4 workflow penerima alert, 3.5 workflow kontrol manual dan 3.6 rancangan laporan efektivitas. Pasangkan keempat rancangan terakhir dengan hasil aktual pada Gambar 4.9–4.12. Gambar 4.7 sudah berisi screenshot instalasi agent. Arsip lama dapat dipakai jika tanggal dan identitas kejadian terbaca.

**Cara menyusun satu gambar.** Sebut gambar dalam kalimat sebelum gambar. Letakkan gambar, lalu judul singkat bernomor di bawahnya, kemudian satu atau dua kalimat yang menunjuk bukti yang terlihat dan artinya. Contoh untuk arsip S01: *“Pada percobaan 25 November, aplikasi mencatat penalti untuk profil uji dari IP-A. Saat pengguna membuka halaman produk dari IP-B, referensi profil tetap sama dan server mengembalikan 403 sebelum penalti berakhir.”* Untuk dua panel, beri label (a) dan (b) dan jelaskan keduanya. Jika teks mengecil sampai sulit dibaca, susun panel vertikal atau pindahkan rincian ke lampiran. Periksa pada ukuran halaman Word/PDF 100%. Untuk format akhir seperti margin, jenis huruf dan penulisan sumber gambar, ikuti pedoman resmi prodi.

**Buat arsip per percobaan.** Simpan salinan asli secara privat. Pada salinan untuk naskah, samarkan identitas pelanggan, IP publik dan identitas infrastruktur secara konsisten (misalnya IP-A dan IP-B). Potong gambar agar token, header Cookie/Authorization, kolom nilai cookie, connection string, data pesanan asli dan kredensial tidak ikut terbawa. Pertahankan waktu, zona waktu, status, dan referensi pembanding. Contoh nama: S01-V1-U01_app_UTC.png dan S01-V1-U01_wazuh_UTC.png. Tuliskan tanggal perekaman jika gambar baru menjelaskan sistem yang telah dikembangkan sebelumnya. Beri keterangan “rekonstruksi” untuk rancangan yang digambar ulang.

### Urutan pengambilan untuk Bab IV

Kode ENV, UI, ALUR, UJI dan REKAP membantu menamai berkas saat bekerja. Nomor Gambar 4.12 pada draf mengasumsikan bukti rinci S01–S10 disimpan dalam lampiran. Jika gambar uji disisipkan di tengah Bab IV, sesuaikan nomor laporan dan semua rujukannya. Di Word gunakan *References → Insert Caption* dan rujukan silang untuk penomoran akhir.

| Lokasi di naskah | Buka dan ambil bagian ini | Contoh penjelasan tepat di bawah gambar, sesuaikan dengan hasil |
|---|---|---|
| 4.1.5 sesudah Gambar 4.7 — ENV-8 | EC2 App → periksa status agent dan baris koneksi pada ossec.log. Wazuh Dashboard → daftar agent → pilih saladinshop-app-ec2, ambil nama, ID, status dan waktu terakhir terlihat. Pilih satu event Security Events, salin request_id, lalu cari nilai yang sama di daftar event Wazuh pada rentang waktu tersebut. Tampilkan agent, rule, dan request_id. | “Layanan lokal berjalan pada Gambar 4.7. Manager menampilkan agent [ID] sebagai Active. Permintaan [referensi] muncul pada kedua catatan, sehingga pengiriman kejadian tersebut dapat ditelusuri.” |
| 4.2 sesudah Tabel 4.3 — UI, dari rancangan ke hasil | Buka dashboard admin → IP Response. Bandingkan wireframe 3.3 dengan daftar aktif, mode, masa berlaku dan riwayat di layar aktual. Jika ada, letakkan foto dashboard awal di panel (a) dan hasil implementasi di (b). Di Security Events ambil satu kejadian. Di Audit Logs ambil satu tindakan admin. Dua yang terakhir boleh di lampiran bila isi tabel sudah cukup jelas. | “Pada tampilan aktual admin dapat membedakan IP yang masih dibatasi dari tindakan yang telah selesai. Riwayat menyimpan hasil setelah IP keluar dari daftar aktif.” |
| 4.3.1 — ALUR-1 | Gambar 4.10. Dari workflow penerima alert, ambil satu eksekusi Telegram dan satu eksekusi callback 120000. | Cocokkan cabang pertama ke pesan Telegram dan cabang kedua ke riwayat IP Response. |
| 4.3.2 — ALUR-2 | Gambar 4.11. Dari workflow kontrol IP, ikuti satu perintah manual hingga hasil agent. | Tunjukkan kapan manager menerima perintah dan kapan admin melihat hasil pelaksanaannya. |
| 4.4.1–4.4.10 — UJI | Pada tiap subbab, pilih satu contoh yang mewakili dari matriks di Bagian 3 panduan ini. Ambil kontrol normal dan hasil uji dari objek serta versi yang sebanding. Simpan screenshot lain, termasuk kegagalan atau hasil menyimpang, dalam lampiran per test_id. | “Dalam kondisi [kontrol], objek [label] menunjukkan [hasil]. Pada kondisi uji, [komponen] mencatat [hasil]. Perbedaan itu menunjukkan [kesimpulan terbatas].” |
| 4.5 di dekat Tabel 4.5 — REKAP | Setelah data resmi terisi, buka lembar Rekap untuk versi uji, ambil nama versi, jumlah kasus, hitungan berhasil/wajib, serta data yang belum bisa dinilai. Jika laporan sudah tersedia di dashboard, ambil layar versi yang sama dan cocokkan satu barisnya dengan data percobaan. Halaman laporan yang menghitung metrik belum teridentifikasi di repo saat pemeriksaan ini. | “Pada versi [V], [x] dari [y] tindakan wajib terkonfirmasi. Nilai berasal dari [daftar test_id]. Sebanyak [n] kasus kekurangan bukti dan dilaporkan tersendiri.” Sebutkan “lembar rekap penelitian” bila gambar berasal dari Excel. |

**Jika waktu terbatas:** mulai dari pasangan dashboard aktual–wireframe, bukti satu kejadian aplikasi–Wazuh, lalu arsip S01 dan checkout yang sudah dimiliki. Screenshot konfigurasi diambil sekali per versi. Letakkan ulangan lengkap di lembar data dan lampiran. Satu screenshot representatif tidak menentukan nilai efektivitas seluruh skenario.

### Bukti workflow 1 · Wazuh mengirim alert dan hasil tindakan (Gambar 4.10)

1. Di homelab buka **n8n → workflow penerima alert Wazuh → Editor**. Ambil panel (a) berisi **Webhook → Edit Fields → Switch** dan kedua tujuan **Send to Telegram** serta **Sync IP Response to Dashboard**. Pakai versi terbit yang dipakai saat uji. Di EC2 Wazuh, konfigurasi pengirim terdapat di blok `custom-n8n` pada `/var/ossec/etc/ossec.conf`. Webhook produksi menerima POST pada `/webhook/wazuh-alert`. Skrip integrasi mengirim header `X-Wazuh-Token` dari nilai `api_key`. Di lampiran cukup tampilkan nama integrasi, path dan rule pilihan. Tutup bagian nilai kredensial.
2. Buka **Executions** pada workflow itu. Pilih satu eksekusi dengan rule skenario yang diteruskan, misalnya 110100. Klik **Edit Fields → Output** untuk melihat `rule_id` yang sudah dirapikan. Klik **Switch**, ikuti cabang ke Telegram. Simpan panel (b) berisi cabang yang dijalankan dan pesan Telegram dengan rule serta referensi kejadian yang sama. Selaraskan waktu ke UTC atau WIB. HTTP 200 dari webhook hanya menunjukkan permintaan diterima. [Webhook produksi dan eksekusi di n8n](https://docs.n8n.io/integrations/builtin/core-nodes/n8n-nodes-base.webhook/)
3. Masih pada **workflow 1 → Executions**, pilih eksekusi lain dengan `rule_id = 120000`. Ikuti **Switch → Sync IP Response to Dashboard**. Node ini mengirim POST ke `/api/internal/security/ip-control-events` dengan header `X-Security-Automation-Token` yang dicocokkan aplikasi terhadap `SECURITY_AUTOMATION_TOKEN`. Ambil panel (c) berisi `action`, `status`, IP samaran dan `alert_id` dari data tindakan. Buka **dashboard toko → IP Response → riwayat**, cocokkan tindakan dan hasilnya. Untuk blokir sementara catat mode dan masa berlaku jika tersedia.

Di bawah Gambar 4.10 tulis *“Pada panel (b), rule [ID] dengan referensi [R] menghasilkan pesan Telegram. Panel (c) memperlihatkan eksekusi terpisah untuk rule 120000. Agent melaporkan [status] dan riwayat IP Response menampilkan [hasil] untuk IP [alias].”*

### Bukti workflow 2 · Admin meminta blokir atau buka blokir (Gambar 4.11)

1. Pilih satu tindakan manual pada IP uji milik peneliti yang sudah ada dalam riwayat. Catat aksi, waktu, aktor dan referensinya. Di **n8n → workflow kontrol IP → Editor**, ambil panel (a) berupa kanvas **Webhook → Edit Fields → HTTP Request (POST) → HTTP Request1 (PUT)** bersama bukti permintaan admin. Backend `/api/admin/security/ip-control` mengirim aksi, IP, aktor, `alert_id` dan alasan. Di EC2 App, nama konfigurasi tujuannya `N8N_IP_CONTROL_WEBHOOK_URL`. Header `X-Admin-Control-Token` memakai `N8N_IP_CONTROL_WEBHOOK_TOKEN`.
2. Di **workflow kontrol IP → Executions**, buka eksekusi pada waktu itu. Webhook memeriksa header pengirim, lalu Edit Fields menyiapkan parameter tindakan. Node POST memakai akun API Wazuh untuk meminta JWT pada `/security/user/authenticate?raw=true`. Node PUT memakai JWT untuk mengirim perintah ke `/active-response` pada manager melalui TCP 55000 dengan agent tujuan yang dipilih. Ambil panel (b) dari **output PUT** yang berisi `affected_items`, `failed_items` dan pesan hasil. Tutup header, nilai token dan output node POST. Catat apakah manager melaporkan perintah terkirim dan ke agent mana.
3. Di **EC2 App**, buka catatan operasi yang sama dengan perintah baca berikut. Nilai yang dimasukkan adalah referensi tindakan dari kiriman backend, misalnya `req-…`. Pada perintah manual ini, backend meletakkannya di kolom `alert_id`. Samarkan IP dan identitas admin pada salinan untuk skripsi.

```bash
read -r -p 'Referensi tindakan manual: ' REF_UJI
if [ -n "$REF_UJI" ]; then
  sudo grep -F -- "$REF_UJI" /var/ossec/logs/saladinshop-active-response.log | tail -n 5
fi
```

4. Cari hasil agent tersebut di **workflow 1 → Executions → cabang 120000**. Bandingkan referensi tindakan, IP, aksi dan waktu dengan riwayat dashboard. Ambil panel (c) berisi baris agent dan keadaan akhir IP Response. Untuk unblock yang berhasil, tunjukkan entri riwayat dan daftar aktif sesudah tindakan. **ID execution n8n berbeda untuk tiap eksekusi.** Catat keduanya sebagai penunjuk arsip. Untuk mencocokkan antar-sistem, gunakan referensi tindakan yang dibawa dalam payload. Bila bukti lama telah terhapus, pakai operasi terjadwal berikutnya dan beri tanggal pengambilan yang sebenarnya.

Di bawah Gambar 4.11 tulis *“Admin meminta [aksi] pada [waktu]. Manager mengirim perintah ke agent [alias]. Catatan agent menunjukkan [hasil] untuk referensi [R]. Setelah workflow 1 menyampaikan hasil, dashboard menampilkan [status aktual].”* Jika hanya ada bukti hingga PUT, tulis *“Pengiriman perintah ke agent terkonfirmasi. Bukti pelaksanaan pada host untuk operasi ini belum tersedia.”*

## 1. Sebelum bimbingan Bab III

1. Cocokkan judul dan tiga pertanyaan ringkas dengan [proposal yang diterima](../11-PROPOSAL-TUGAS-AKHIR.md). Enam pertanyaan proposal dirangkum dalam tiga kelompok yang tetap mencakup arsitektur, aturan, sinkronisasi dan metrik. Bila redaksi proposal wajib dipertahankan, gunakan redaksi yang disahkan.
2. Bawa dua keputusan tertulis. S02 pada proposal adalah FIM dan penggantinya dalam [panduan skenario](../15-PANDUAN-UJI-10-SKENARIO.md) masih usulan. Proposal meminta minimal sepuluh ulangan per varian. Jika pembimbing menyetujui lima, tulis tanggal persetujuan, varian, jumlah kontrol normal, dan durasi yang dipakai. Selaraskan Tabel 3.3, subbab S02 Bab IV, judul bukti dan lembar data.
3. Sepakati batas waktu penantian alert, notifikasi dan sinkronisasi sebelum eksperimen. Ambil dasar dari pengukuran pendahuluan, tulis nilainya dalam 3.2.6 dan simpan kasus terlambat. Sepakati pula kebutuhan pembanding kebijakan IP saja. Proposal memasukkan laporan efektivitas pada dashboard. Jika ada perubahan bentuk luaran, mintakan persetujuan dan catat keputusannya.
4. Bawa Gambar 3.1 untuk metode, Gambar 3.2 untuk arah komunikasi, Gambar 3.3 untuk keputusan antarmuka, serta Gambar 3.4–3.5 untuk membedakan notifikasi, perintah, dan konfirmasi. Saat menjelaskan S01, tunjukkan tiga bukti berbeda: penolakan aplikasi, keputusan Wazuh dan status yang dilihat admin. Referensi cookie menjelaskan profil, bukan identitas orang.

## 2. Lengkapi lingkungan dan antarmuka

**ISI-01, AWS dan deployment.** Dari AWS Console, rekam tanggal, region, tipe instance EC2 aplikasi/Wazuh, kelas RDS, status akses publik database, serta kolom protokol, port dan sumber/tujuan pada aturan yang relevan. Di EC2 aplikasi, dokumentasikan layanan Docker aktif, keluaran koneksi/migrasi database yang sudah disamarkan dan status wazuh-agent. Di EC2 Wazuh, ambil tampilan agent aktif dan satu alert yang dapat dicocokkan ke permintaan di aplikasi. Di homelab, dokumentasikan status Serve privat dan workflow aktif yang benar-benar digunakan. Cuplikan aman yang dapat dibaca tanpa mengubah konfigurasi:

```bash
# EC2 aplikasi, di direktori proyek
sudo docker compose -f docker-compose.aws.yml ps
sudo systemctl is-active nginx wazuh-agent
sudo grep -F 'security_events.log' /var/ossec/logs/ossec.log | tail -n 2
# EC2 Wazuh
sudo systemctl is-active wazuh-manager
# Homelab
tailscale serve status
```

Di EC2 App, status `active` dari systemctl membuktikan proses lokal berjalan. Di Wazuh Manager, status agent `Active` disertai waktu kontak menunjukkan manager mengenali agent tersebut. Untuk membuktikan pengiriman satu event, cocokkan request_id pada log aplikasi dan pada alert manager. Tuliskan tanggal, mesin dan arti bukti di bawah panel.

**Contoh mengambil bukti S01 yang sudah ada.** Di EC2 App, perintah baca berikut memilih tanggal dan referensi profil dari uji 25 November. Output hanya memuat kolom yang perlu dibandingkan. Jika berkas sudah dirotasi, gunakan arsip tanggal tersebut. Hasil kosong dari file aktif saja belum cukup untuk menyatakan event hilang.

```bash
cd ~/ecommerce-security
sudo python3 - <<'PY'
import json
fields = ("created_at", "event_type", "ip_address", "status_code", "device_ref", "request_id")
with open("runtime-logs/security_events.log", encoding="utf-8") as stream:
    for line in stream:
        try:
            event = json.loads(line)
        except ValueError:
            continue
        if (event.get("device_ref") == "6be58ff7a2b6"
                and str(event.get("created_at", "")).startswith("2026-11-25T08:")
                and event.get("event_type") in {"sql_injection_attempt", "device_banned", "banned_device_request"}):
            print(*(event.get(key, "-") for key in fields), sep=" | ")
PY
```

Untuk panel lintas IP, ambil baris penalti dan baris penolakan dari IP berikutnya, lalu samarkan IP dengan label yang konsisten. Untuk bukti deteksi S01 di manager, salin request_id **kejadian awal**, buka daftar event pada rentang yang mencakup 08.27 UTC (15.27 WIB) dan filter `data.request_id` serta `rule.id = 110100`. Event kunjungan berikutnya memang mempunyai request_id sendiri. Jika alert untuk kejadian lama sudah melewati retensi, gunakan baris aplikasi sebagai bukti aplikasi dan catat keterbatasan bukti manager untuk percobaan itu.

**ISI-02, alur admin.** Susun gambar lama dashboard awal, wireframe, lalu tampilan aktual. Ambil satu kejadian dari Security Events, konfirmasi status tindakan dari IP Response, dan bukti dari host. Gunakan screenshot Device & Akun Ban untuk penalti profil. Jelaskan setelah gambar, misalnya “Pada pukul … admin meminta pembukaan IP-A. Setelah agent melaporkan unblocked, IP-A hilang dari daftar aktif dan riwayat tindakannya tetap tersedia.” Isi waktu sesuai bukti. Jika hanya memiliki gambar sekarang, tulis tanggal sekarang dan tandai rancangan ulang sebagai rekonstruksi.

**ISI-03, laporan efektivitas.** Setelah percobaan berlabel lengkap, isi Tabel 4.5, lengkapi status per skenario pada Tabel 4.6, dan pasangkan Gambar 3.6 dengan Gambar 4.12. Penyelesaian fitur laporan pada dashboard dan verifikasi perhitungannya masih menjadi pekerjaan tersendiri. Tampilkan rekap, penyebut dan detail satu test_id dari implementasi yang berfungsi.

## 3. Ambil bukti per percobaan

Buat salinan CSV per versi eksperimen. Gunakan ID seperti S01-V1-U01 untuk percobaan pertama dan S01-V1-N01 untuk kontrol normal. Sebelum mulai, isi label, varian, kontrol yang harus aktif, dan hasil yang diharapkan. Gunakan akun, alamat email, voucher serta pesanan sintetis milik peneliti. Untuk input keamanan gunakan fixture inert atau catatan uji yang sudah diotorisasi. Isi satu baris per percobaan. Simpan kumpulan permintaan atau perubahan jaringan yang merupakan bagian dari percobaan itu sebagai lampiran dengan ID yang sama.

| Subbab dan penanda | Langkah mengambil panel dari hasil uji | Yang dijelaskan sesudah gambar |
|---|---|---|
| 4.4.1 — ISI-04 S01 | EC2 App: ambil baris sql_injection_attempt, device_banned dan banned_device_request dalam masa penalti yang sama. Tampilkan waktu, IP-A/IP-B, device_ref, status dan request_id. Admin → Device & Akun Ban: cocokkan Referensi pada riwayat jika sudah kedaluwarsa. Panel DevTools opsional: tampilkan nama sv_did dan tutupi seluruh nilainya. | Mengapa dua IP tercatat untuk satu profil dan mengapa 403 dapat diatribusikan ke aplikasi. Baris lengkap IP-B pada uji 25 November sudah cukup untuk pembandingan. |
| 4.4.2 — ISI-05 S02 | Jika FIM tetap dipakai, buka Wazuh → event agent uji → detail alert FIM. Ambil path, syscheck.event, waktu dan hash sebelum/sesudah untuk file yang dimodifikasi. Pasangkan dengan catatan perubahan resmi. Jika penggantian disetujui, ambil hasil navigasi normal serta event dasar 110130 dan korelasi 110131 pada IP uji yang sama; cek waktu dan hasil tindakan. | Untuk FIM, hash yang berubah membuktikan isi file berubah. Untuk varian jalur, yang diukur adalah pola akses HTTP. Pilih satu versi resmi. |
| 4.4.3 — ISI-06 S03 | Admin → Security Events: pilih rentang satu percobaan autentikasi, tampilkan satu kegagalan biasa dan kejadian saat ambang tercapai. Buka alert 110401 atau 110411 sesuai akun uji. Bila mengklaim blokir, pasangkan hasil agent dan pemeriksaan akses. | Jelaskan kapan sistem mengubah respons dan subjek mana yang dibatasi. Respons login 429 sendiri hanya menunjukkan pembatasan permintaan. |
| 4.4.4 — ISI-07 S04 | Pada rentang uji lima akun sintetis, pilih credential_stuffing_attempt. Ambil jumlah akun berbeda, jendela waktu dan IP samaran. Cocokkan dengan rule 110420 di Wazuh serta bukti tindakan sesuai kebijakan. | Lima referensi akun berbeda menjelaskan klasifikasi sistem. Data ini belum menunjukkan bahwa akun berhasil diambil alih. |
| 4.4.5 — ISI-08 S05 | Pada dua sesi uji, ambil hasil pemilik A dan hasil penolakan B untuk pesanan berlabel sama dari arsip eksperimen. Di admin periksa status pesanan sebelum/sesudah. Simpan bukti rule 110500 dan, untuk uji pengulangan, hasil 110501. Tutupi kode pesanan dan data pengiriman. | Kontrol A membuktikan objek ada. Respons B dan keadaan pesanan menunjukkan operasi mana yang terlindungi. |
| 4.4.6 — ISI-09 S06 | Dari riwayat pesanan uji ambil tiga pesanan pending, lalu peringatan checkout keempat. Di admin atau log EC2 App ambil checkout_abuse, batas akun dan 429 pada waktu terkait. Ambil kembali jumlah pending dan hasil kontrol di bawah batas. | Pelanggan melihat alasan penolakan dan hitungan pesanan menunjukkan apakah pesanan keempat sempat terbentuk. |
| 4.4.7 — ISI-10 S07 | Dari transaksi sintetis yang selesai diuji, rekam nilai diskon dan status penukaran sah. Pasangkan dengan penolakan berikutnya, event voucher terkait, dan total pemakaian akhir. | Jelaskan berapa potongan dan penukaran yang benar-benar tercatat untuk akun dan voucher uji. |
| 4.4.8 — ISI-11 S08 | Buka hasil render teks biasa dan hasil fixture inert pada konteks tampilan yang diteliti. Di Security Events dan Wazuh ambil catatan XSS serta rule 110110 pada waktu itu. | Uraikan secara terpisah apa yang pengguna lihat dan apa yang dideteksi log. Batasi kesimpulan pada konteks yang diuji. |
| 4.4.9 — ISI-12 S09 | Midtrans Sandbox dan admin → pembayaran/pesanan: ambil status awal–akhir dari transaksi sintetis. Pasangkan dengan bukti pemeriksaan tanda tangan atau nominal (110530/110531) serta satu transaksi kontrol sah. Potong data pelanggan, header dan kunci. | Penolakan benar jika perubahan status dan pengiriman produk sesuai dengan hasil validasi. |
| 4.4.10 — ISI-13 S10 | Pada hasil uji email sintetis terdaftar dan belum terdaftar, ambil bentuk respons publik dan kode HTTP untuk endpoint yang sama. Simpan durasi dari Network → Timing atau lembar ukur. Untuk tiga endpoint, gunakan tabel ringkas, satu contoh panel, dan arsip sisanya. | Jelaskan apakah keberadaan akun dapat dibedakan dari status atau isi respons. Gunakan distribusi waktu dari ulangan untuk klaim perbedaan waktu. |

Jika log mentah lama tidak tersedia, beri label “catatan historis, bukti terbatas”. Untuk bukti baru, buka halaman normal lebih dulu, cek waktu UTC, versi, status IP/profil/akun dan keadaan objek. Pastikan timer lama atau kuota masih aktif tidak tercampur dengan ulangan berikutnya. Jangan menghapus baris percobaan gagal. Tandai uji tidak valid dengan alasan dan laporkan jumlahnya.

## 4. Dari bukti ke laporan dan kesimpulan

Sebelum ulangan pertama, salin satu baris ini ke catatan versi eksperimen dan isi berdasarkan pilot. *Versi [V], varian [ID], rule sasaran [ID/tidak berlaku], tindakan wajib [jenis], batas tunggu alert [detik], notifikasi [detik], sinkronisasi [detik], sumber waktu [UTC], bukti kesiapan [arsip].* Untuk varian yang menurut kebijakan memang tidak memiliki indikator deteksi Wazuh, simpan hasil operasi dan bukti kontrol di CSV. Rekap klasifikasi Excel hanya dipakai untuk varian yang mempunyai sasaran deteksi. Catat jumlah varian yang berada di luar penyebut dan alasannya. Sebuah alert wajib yang gagal muncul saat pencatatan sehat tetap dihitung sebagai FN pada uji positif.

**Alat hitung siap isi.** Buka [Rekap-efektivitas.xlsx](Rekap-efektivitas.xlsx) di Excel. Simpan arsip bukti dan CSV rinci sebagai sumber. Pindahkan nilai terverifikasi ke lembar **Percobaan**, satu baris per `test_id` unik. Isi kolom A–R saja, mulai baris 2 sampai 1001. Cantumkan versi (contoh V1), skenario dan varian, termasuk jenis tindakan yang sedang dinilai. Pilih label awal `serangan` atau `normal`. Pilih `dinilai` bila observasi klasifikasi memadai, atau `bukti kurang` / `tidak valid` beserta alasan. Isi Alert sasaran dengan angka 1 jika teramati, atau angka 0 jika tidak muncul dalam jendela observasi yang sehat.

Isi tiga pasang hitungan H–M dalam urutan wajib/dikonfirmasi. Gunakan 0 dan 0 jika tidak berlaku. Bila bukti hilang, biarkan pasangan kosong. Rekap menampilkan jumlah pasangan yang perlu diperiksa. Untuk sinkronisasi, hitung seluruh pemeriksaan berpasangan dan berapa yang cocok. Masukkan waktu N–P sebagai tanggal dan jam Excel dalam UTC (misalnya `2026-11-25 08:27:31.626`, sesuaikan pemisah desimal dengan Excel). Kolom blokir hanya untuk penegakan IP oleh agent setelah alert Wazuh. Beri jalur Nginx dan penalti profil varian tersendiri bila dianalisis terpisah. Jika CSV memuat satu percobaan dengan dua tindakan wajib, laporkan rinciannya menurut jenis dan catat jumlahnya pada baris yang sama agar deteksi tidak terhitung dua kali.

Di lembar **Rekap**, ketik nama versi di B1. Baca baris per skenario dan baris TOTAL. Rasio tanpa penyebut dan waktu tanpa pasangan lengkap tampil kosong. Jumlah data di luar klasifikasi dan pasangan bukti yang kurang tetap terlihat. Rata-rata durasi hanya memakai pasangan waktu berkualifikasi TP. Untuk median, salin hanya nilai detik yang terisi dari baris terfilter ke rentang baru lalu gunakan MEDIAN. Penghitungan latensi Telegram, pemulihan dan sumber daya yang dipilih menggunakan kolom waktu atau bacaan pada CSV pendamping. Workbook ini merupakan alat rekap penelitian yang terpisah dari halaman dashboard.

**ISI-14.** Kelompokkan baris menurut skenario, varian, versi dan label. Cocokkan alert memakai request_id atau jejak pendukung dengan waktu, jenis dan sumber yang sama. Satu test_id hanya punya satu label deteksi untuk indikator yang telah ditetapkan. Isi TP/FN untuk uji positif, FP/TN untuk kontrol normal. Beri kode data hilang jika pengamatan tidak dapat dilakukan, dan laporkan terpisah. Simpan hitungan alert wajib, notifikasi cocok, tindakan wajib, tindakan terkonfirmasi serta status dashboard yang sesuai. Nilai N/A untuk kondisi tanpa kewajiban berbeda dari angka nol untuk kegagalan.

Pakai tiap pecahan pada Tabel 3.4. Contoh aritmetika fiktif, untuk latihan saja: jika dari lima kasus berlabel serangan empat memiliki alert, TP=4 dan FN=1. Jika satu dari lima kontrol normal menghasilkan alert, FP=1 dan TN=4. Recall menjadi 4/5, precision 4/5, dan FPR 1/5. Jangan memasukkan angka contoh ini ke hasil. Untuk total lintas skenario jumlahkan pembilang serta penyebut terlebih dahulu. Untuk MTTD/MTTR, hitung selisih per pasangan UTC dari uji yang sama dan laporkan n, rata-rata, median serta jumlah data yang hilang. Simpan waktu tercatat oleh n8n dan waktu diterima di Telegram dalam kolom berbeda bila keduanya tersedia.

**ISI-15.** Tulis satu jawaban singkat untuk tiap pertanyaan penelitian. Ambil angka dari rekap final, sebutkan penyebut dan versi uji. Jelaskan kegagalan yang paling memengaruhi pengalaman admin atau pengguna. Bila yang terbukti hanya penalti profil, batasi kesimpulan pada profil dan cookie sah selama penalti aktif. Cocokkan angka di kesimpulan dengan Bab IV.

## 5. Masukkan referensi melalui Mendeley

1. Di Mendeley Reference Manager, pilih Add new → Import library → RIS, lalu pilih Referensi-SALADINSHOP.ris. Jika nama menu berbeda, gunakan fitur impor pustaka RIS. Periksa bahwa ada 13 rekaman berbeda. Tautan [panduan resmi Mendeley](https://www.mendeley.com/guides).
2. Periksa urutan nama penulis, institusi sebagai penulis lembaga, tahun, DOI, judul prosiding/jurnal dan halaman, khususnya Setiawan (nama tunggal), Bambang Purnomosidi D.P., dan nomor artikel 104702. Paramaputra dkk. dikutip sebagai artikel jurnal. PDF keputusan UPI menyatakan kesetaraan artikel dengan skripsi. PDF artikel dan metadata penerbit merupakan dasar entri artikel.
3. Buka salinan DOCX di Word, jalankan Mendeley Cite dan pilih gaya IEEE. Nomor di dalam draf adalah penanda teks biasa. Ganti setiap penanda dengan Insert Citation menurut judul di daftar pustaka. Untuk [1]–[3], pilih ketiga rekaman dalam satu operasi. Ulangi untuk sitasi di tabel. Sisipkan bibliografi otomatis dengan Insert Bibliography, lalu hapus daftar statis sesudah memeriksa padanannya. Simpan salinan kerja sebelum mengganti sitasi.
4. Aturan kampus meminta semua nama sesuai urutan artikel. Gaya yang menyingkat daftar panjang dengan et al. perlu disesuaikan dengan arahan kampus, khususnya referensi NIST dengan tujuh penulis. Bandingkan nama tunggal dan nama lembaga pada keluaran Word. Versi rujukan gaya yang diminta kampus adalah IEEE Reference Guide V 11.29.2023. [Panduan IEEE](https://journals.ieeeauthorcenter.ieee.org/wp-content/uploads/sites/7/IEEE_Reference_Guide.pdf).
5. Artikel penelitian dalam draf terbit 2022–2026. Intelmatics dan Jurnal Krisnadana merupakan contoh jurnal nasional yang digunakan. Laporan industri, standar, dan pedoman melengkapi dasar teori. Cek batas tahun kembali bila sidang bergeser. Format laporan teknis memuat lembaga, nomor laporan jika ada, tahun dan DOI/URL. Tidak perlu menambahkan jenis sumber yang tidak dikutip.
6. Sebelum diserahkan, cocokkan semua sitasi dua arah dengan daftar pustaka hasil Mendeley. Sesuaikan tata letak kampus, tambahkan administrasi awal, daftar gambar dan tabel, serta lampiran bukti. Cari “ISI-” untuk memastikan semua penanda sudah ditangani. Baca kembali tiap paragraf dengan bukti sendiri dan jalankan pemeriksaan kemiripan sesuai ketentuan kampus. Periksa kembali juga kebijakan kampus mengenai pengungkapan bantuan penyusunan.

## Berkas proyek untuk memeriksa isi naskah

| Pertanyaan saat bimbingan | Berkas yang bisa dibuka |
|---|---|
| Siapa mengenali profil dan kapan ban berlaku? | [Pembentukan cookie](../src/lib/device-id.ts), [kebijakan penalti](../src/lib/device-ban.ts), dan [middleware](../src/middleware.ts). |
| Bagaimana membedakan lima akun dengan satu akun? | [Penghitung autentikasi per jendela waktu](../src/lib/credential-stuffing-detector.ts). |
| Dari mana batas tiga pesanan berasal? | [Kebijakan pending checkout](../src/lib/checkout-abuse.ts). |
| Kenapa log dalam kontainer bisa dibaca agent? | [Pemetaan volume dan port Docker](../docker-compose.aws.yml). |
| Dari mana status IP dan akun berasal? | [Model database](../prisma/schema.prisma), [callback hasil tindakan](../src/app/api/internal/security/ip-control-events/route.ts), dan [halaman IP Response](../src/app/admin/ip-control/page.tsx). |
| Bagaimana menyiapkan dokumentasi bertahap? | [Catatan tahapan dokumentasi](../13-PANDUAN-DOKUMENTASI-MINGGU-1-5.md) dan [pegangan bimbingan arsitektur](../24-PANDUAN-BIMBINGAN-BAB-3.md). |
