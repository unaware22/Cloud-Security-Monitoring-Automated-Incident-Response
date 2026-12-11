# Bab 3 figures in the Gambar 3.2 style. Usage: python figs.py <out_dir>
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from dio import (Diagram, BLACK, PURPLE, ORANGE, GREEN, GREY, RED, BLUE, SUB, EC2GRP, HOMELAB, ICON,
                 admin_page, page_title, card, panel, table)

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
made = []


def save(d, name):
    made.append((d.save(os.path.join(OUT, name + ".drawio")), d.w, d.h))


# ---------------------------------------------------------------- 3.1 Tahapan penelitian
def fig31():
    d = Diagram("Gambar 3.1", 900, 1230)
    cx, bw = 300, 420           # boxes x=300..720 (centre 510)
    mid = cx + bw / 2
    pill = ("rounded=1;arcSize=50;whiteSpace=wrap;html=1;fillColor=#F2F6E8;strokeColor=#7AA116;fontColor=#248814;"
            "fontSize=13;fontStyle=1;align=center;verticalAlign=middle;")
    d.v("Mulai", pill, mid - 90, 10, 180, 44)
    steps = [
        ("Analisis kebutuhan", "Tugas administrator, operasi yang dilindungi, kriteria penerimaan"),
        ("Pengumpulan data", "Studi terdahulu, standar, dan sumber log"),
        ("Analisis metode", "Pemicu deteksi, identitas yang dibatasi, dan kebijakan respons"),
        ("Perancangan sistem", "Arsitektur, aturan deteksi, alur kerja, dan antarmuka"),
        ("Implementasi metode", "Layanan AWS, agent, rule, workflow, dan pemeriksaan kesiapan"),
    ]
    y = 90
    prev_bottom = 54
    tops = []
    for i, (t, s) in enumerate(steps, 1):
        d.e("", BLACK, [(mid, prev_bottom), (mid, y)])
        d.box(t, s, cx, y, bw, 70, align="center", fs=13)
        d.v(str(i), "ellipse;whiteSpace=wrap;html=1;fillColor=#ED7100;strokeColor=none;fontColor=#FFFFFF;fontSize=12;"
            "fontStyle=1;align=center;verticalAlign=middle;", cx - 16, y + 19, 32, 32)
        tops.append(y)
        prev_bottom = y + 70
        y += 120
    # decision
    dy = y
    d.e("", BLACK, [(mid, prev_bottom), (mid, dy)])
    d.v("<b>Pencatatan dan alur uji<br>siap digunakan?</b>",
        "rhombus;whiteSpace=wrap;html=1;fillColor=#FFF4E5;strokeColor=#ED7100;fontColor=#232F3E;fontSize=12;"
        "align=center;verticalAlign=middle;", mid - 150, dy, 300, 120)
    impl_y = tops[-1]
    d.e("Belum", ORANGE, [(mid + 150, dy + 60), (cx + bw + 90, dy + 60), (cx + bw + 90, impl_y + 35), (cx + bw, impl_y + 35)], lpos=-0.6)
    y = dy + 170
    d.e("Ya", GREEN, [(mid, dy + 120), (mid, y)], loff=(18, 0))
    more = [("Pengujian terkendali", "Sepuluh skenario serangan dan kontrol aktivitas normal"),
            ("Evaluasi hasil", "Deteksi, respons, notifikasi, dan kesesuaian dasbor")]
    for i, (t, s) in enumerate(more, 6):
        d.box(t, s, cx, y, bw, 70, align="center", fs=13)
        d.v(str(i), "ellipse;whiteSpace=wrap;html=1;fillColor=#ED7100;strokeColor=none;fontColor=#FFFFFF;fontSize=12;"
            "fontStyle=1;align=center;verticalAlign=middle;", cx - 16, y + 19, 32, 32)
        nxt = y + 120
        if i == 6:
            d.e("", BLACK, [(mid, y + 70), (mid, nxt)])
        y = nxt
    d.e("", BLACK, [(mid, y - 50), (mid, y)])
    d.v("Selesai", pill, mid - 90, y, 180, 44)
    d.h = y + 60
    save(d, "tahapan-penelitian")


# ---------------------------------------------------------------- 3.3 Workflow 1
def fig33():
    d = Diagram("Gambar 3.3", 1230, 1040)
    d.fscale = 1.3
    d.v("EC2 Wazuh", EC2GRP, 520, 10, 440, 100)
    d.box("Wazuh Manager", "Integrasi custom-n8n mengirim alert yang terdaftar", 550, 42, 380, 54)
    d.v("Homelab · n8n Workflow 1", HOMELAB, 230, 150, 980, 680)
    d.box("Webhook · POST", "Memeriksa header X-Wazuh-Token", 570, 200, 340, 58)
    d.box("Edit Fields", "Menyiapkan rule_id, level, waktu, IP, dan data kejadian", 570, 300, 340, 58)
    d.v("<b>Switch</b><br><span style=\"font-size:10px\">rule_id = 120000?<br>level &lt; 10?</span>",
        "rhombus;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#879196;fontColor=#232F3E;fontSize=12;align=center;",
        630, 400, 220, 120)
    d.box("Send a text message", "Mengirim pesan ke Telegram administrator", 260, 590, 290, 62)
    d.box("Record Alert to Dashboard", "POST waktu alert dan status Telegram", 260, 720, 290, 62)
    d.box("Record Alert (tanpa Telegram)", "Mencatat alert limiting ke API aplikasi", 595, 720, 290, 62)
    d.box("Sync IP Response to Dashboard", "POST hasil blokir/buka blokir", 900, 590, 290, 62)
    d.box("Telegram", "Notifikasi administrator", 20, 590, 190, 62)
    d.v("EC2 Aplikasi", EC2GRP, 250, 880, 960, 120)
    d.box("Laporan Efektivitas", "Waktu alert dan status Telegram tercatat", 260, 920, 625, 58)
    d.box("IP Response", "Riwayat dan status blokir diperbarui", 900, 920, 290, 58)
    d.e("Alert JSON · HTTPS via Tailscale", PURPLE, [(740, 96), (740, 200)], lpos=-0.5)
    d.e("", PURPLE, [(740, 258), (740, 300)])
    d.e("", PURPLE, [(740, 358), (740, 400)])
    d.e("Fallback · level ≥ 10", PURPLE, [(630, 460), (405, 460), (405, 590)], lpos=0.35)
    d.e("Level &lt; 10 · catat saja", PURPLE, [(740, 520), (740, 720)], lpos=0.0)
    d.e("Hasil Tindakan · rule 120000", GREEN, [(850, 460), (1045, 460), (1045, 590)], lpos=0.35)
    d.e("Notifikasi", PURPLE, [(260, 621), (210, 621)])
    d.e("", PURPLE, [(405, 652), (405, 720)])
    d.e("Catatan alert", GREEN, [(405, 782), (405, 920)], dashed=True, lpos=0.2)
    d.e("Catatan alert", GREEN, [(740, 782), (740, 920)], dashed=True, lpos=0.2)
    d.e("Hasil tindakan", GREEN, [(1045, 652), (1045, 920)], dashed=True, lpos=0.1)
    d.key(20, 680, [(PURPLE, False, "Alert dan notifikasi"), (GREEN, False, "Cabang hasil tindakan"),
                    (GREEN, True, "Pencatatan ke dasbor")], w=210)
    save(d, "workflow-1-alert-dan-hasil")


# ---------------------------------------------------------------- 3.4 Workflow 2
def fig34():
    d = Diagram("Gambar 3.4", 1010, 1150)
    d.fscale = 1.3
    d.v("EC2 Aplikasi · dasbor admin", EC2GRP, 300, 10, 420, 100)
    d.box("IP Response", "Administrator menekan Blokir atau Unblock", 330, 42, 360, 54)
    d.v("Homelab · n8n Workflow 2", HOMELAB, 230, 150, 560, 470)
    d.box("Webhook · POST", "Memeriksa header X-Admin-Control-Token", 330, 200, 360, 58)
    d.box("Edit Fields", "Menyiapkan aksi, IP, aktor, dan alert_id", 330, 300, 360, 58)
    d.box("HTTP Request · POST", "/security/user/authenticate · Basic Auth → token JWT", 330, 410, 360, 58)
    d.box("HTTP Request1 · PUT", "/active-response · !saladinshop-ip-control.py", 330, 520, 360, 58)
    d.v("EC2 Wazuh", EC2GRP, 120, 680, 780, 110)
    d.box("Wazuh API", "Memeriksa token JWT · TCP 55000", 150, 715, 300, 58)
    d.box("Wazuh Manager", "Meneruskan perintah ke agent", 570, 715, 300, 58)
    d.v("EC2 Aplikasi", EC2GRP, 120, 850, 780, 110)
    d.box("Wazuh Agent", "Menerima perintah dari manager", 570, 885, 300, 58)
    d.box("Skrip Active Response", "Menulis atau menghapus deny IP, memuat ulang Nginx", 150, 885, 300, 58)
    d.box("Hasil kembali ke dasbor", "Status dicatat ke log dan dikirim melalui rule 120000 (Gambar 3.3)",
          300, 1020, 420, 58, align="center", stroke=GREEN)
    d.e("1) Perintah blokir/buka blokir", ORANGE, [(510, 96), (510, 200)], lpos=-0.5)
    d.e("", ORANGE, [(510, 258), (510, 300)])
    d.e("2) Minta token", ORANGE, [(510, 358), (510, 410)], loff=(55, 0))
    d.e("3) Kirim perintah", ORANGE, [(510, 468), (510, 520)], loff=(62, 0))
    d.e("4) PUT /active-response · TCP 55000 via Tailscale", ORANGE, [(510, 578), (510, 640), (300, 640), (300, 715)], lpos=0.0)
    d.e("", ORANGE, [(450, 744), (570, 744)])
    d.e("5) Melalui koneksi agent", ORANGE, [(720, 773), (720, 885)], loff=(80, 0))
    d.e("", ORANGE, [(570, 914), (450, 914)])
    d.e("6) Hasil tindakan", GREEN, [(300, 943), (300, 990), (510, 990), (510, 1020)], dashed=True, lpos=-0.3)
    d.key(20, 30, [(ORANGE, False, "Perintah blokir / buka blokir"), (GREEN, True, "Hasil kembali ke dasbor")], w=250)
    save(d, "workflow-2-kontrol-manual")


# ---------------------------------------------------------------- wireframes
W, H = 1440, 900


def fig35():
    d = Diagram("Gambar 3.5", W, 420)
    d.fscale = 1.3
    x = admin_page(d, "Security Events (Wazuh)", W, 420)
    page_title(d, x, "Security Events (Wazuh)", "Kejadian keamanan dari aplikasi beserta nomor rule Wazuh yang dipetakan",
               [("Export JSONL", False, 120), ("Refresh", True, 90)], W)
    d.field("Cari IP, endpoint, atau payload...", x, 110, 420)
    d.field("Semua Severity", x + 436, 110, 180, dropdown=True)
    y = panel(d, x, 156, W - x - 20, 208, "Daftar Kejadian", "Diperbarui otomatis")
    sev = {"HIGH": (RED, "#FFFFFF", RED), "MEDIUM": (ORANGE, "#FFFFFF", ORANGE), "LOW": (GREY, "#FFFFFF", GREY)}
    table(d, x + 14, y, [90, 190, 100, 120, 200, 200, 70, 172],
          ["Severity", "Event Type", "Rule Wazuh", "Attacker IP", "Endpoint / Method", "Payload Snippet", "HTTP", "Timestamp"],
          [["HIGH", "[sql_injection_attempt]", "[110100]", "[IP uji]", "[GET /api/products]", "[potongan input]", "[400]", "[tanggal, jam]"],
           ["HIGH", "[device_banned]", "[111100]", "[IP uji]", "[SYSTEM device-ban]", "[kind=device ...]", "[403]", "[tanggal, jam]"],
           ["MEDIUM", "[user_login_failed]", "[110300]", "[IP uji]", "[POST /api/...]", "[-]", "[401]", "[tanggal, jam]"],
           ["LOW", "[event_type]", "[rule]", "[IP]", "[endpoint]", "[-]", "[kode]", "[tanggal, jam]"]],
          badges={0: sev})
    d.text("Nomor rule adalah pemetaan konfigurasi; alert asli tetap tersimpan di Wazuh.", x, 378, 700, 20, size=10, color=SUB)
    save(d, "wireframe-security-events")


def fig36():
    d = Diagram("Gambar 3.6", W, 650)
    d.fscale = 1.3
    x = admin_page(d, "IP Response", W, 650)
    page_title(d, x, "IP Containment &amp; Response", "Kontrol blokir dan buka blokir melalui n8n dan Wazuh Active Response",
               [("Refresh", False, 90)], W)
    cw = (W - x - 20 - 32) / 3
    for i, lab in enumerate(["IP Terblokir", "Menunggu Konfirmasi", "Kegagalan Terbaru"]):
        card(d, x + i * (cw + 16), 106, cw, lab, "[n]")
    y = panel(d, x, 192, W - x - 20, 110, "Blokir IP Manual")
    d.text("ⓘ Hanya IPv4 publik; IP privat dan Tailscale ditolak", x + 14, y, 600, 20, size=10, color=SUB)
    d.field("IP publik perangkat uji", x + 14, y + 26, 260)
    d.field("Alasan tindakan", x + 290, y + 26, W - x - 20 - 290 - 140)
    d.button("Blokir", W - 20 - 124, y + 26, 110, primary=True)
    y = panel(d, x, 316, W - x - 20, 120, "IP Sedang Terblokir", "Sumber status: riwayat respons di RDS")
    table(d, x + 14, y, [130, 110, 220, 260, 130, 150, 142],
          ["IP Address", "Mode", "Masa Berlaku", "Alasan", "Sumber/Aktor", "Waktu", "Aksi"],
          [["[IP uji]", "Sementara", "[mm:ss] · Hingga [hh.mm]", "[alasan dari rule]", "wazuh:auto", "[tanggal, jam]", "[btnp]Unblock"]])
    y = panel(d, x, 450, W - x - 20, 150, "Riwayat Respons")
    st = {"BLOCK · BLOCKED": (RED, "#FFFFFF", RED), "UNBLOCK · UNBLOCKED": (GREEN, "#FFFFFF", GREEN)}
    table(d, x + 14, y, [180, 130, 110, 180, 130, 260, 152],
          ["Status", "IP", "Mode", "Masa Berlaku", "Aktor", "Alasan", "Waktu"],
          [["BLOCK · BLOCKED", "[IP uji]", "Sementara", "Dibuka [waktu]", "wazuh:auto", "[alasan]", "[tanggal, jam]"],
           ["UNBLOCK · UNBLOCKED", "[IP uji]", "—", "Sudah dibuka", "admin", "[alasan]", "[tanggal, jam]"]],
          badges={0: st})
    d.text("Angka dan baris adalah placeholder rancangan.", x, 614, 600, 20, size=10, color=SUB)
    save(d, "wireframe-ip-response")


def fig37():
    d = Diagram("Gambar 3.7", W, 580)
    d.fscale = 1.3
    x = admin_page(d, "Device &amp; Akun Ban", W, 580)
    page_title(d, x, "Device &amp; Account Ban",
               "Pembatasan sementara 30–60 menit berdasarkan cookie perangkat dan akun, sehingga berganti IP/VPN tidak membuka blokir",
               [("Refresh", False, 90)], W)
    cw = (W - x - 20 - 32) / 3
    for i, lab in enumerate(["Pembatasan Aktif", "Request Ditolak (24j)", "Pelanggar Berulang"]):
        card(d, x + i * (cw + 16), 106, cw, lab, "[n]")
    y = panel(d, x, 192, W - x - 20, 170, "Sedang Dibatasi")
    kind = {"PERANGKAT": ("#FFFFFF", ORANGE, "#FFF4E5"), "AKUN": ("#FFFFFF", ORANGE, "#FFF4E5")}
    table(d, x + 14, y, [110, 150, 190, 120, 260, 80, 90, 142],
          ["Jenis", "Referensi", "Pemicu", "IP Awal", "IP Terakhir Ditolak", "Ditolak", "Sisa", "Aksi"],
          [["PERANGKAT", "[ref perangkat]", "[sql_injection_attempt]", "[IP uji]", "[IP lain] · IP berubah, kemungkinan VPN", "[n]", "[mm:ss]", "[btnp]Buka"],
           ["AKUN", "[ref akun] · [email]", "[account_takeover]", "[IP uji]", "—", "[n]", "[mm:ss]", "[btnp]Buka"]],
          row_h=36, badges={0: kind})
    y = panel(d, x, 376, W - x - 20, 150, "Riwayat")
    st = {"AKTIF": (RED, "#FFFFFF", RED), "BERAKHIR": (GREY, "#FFFFFF", GREY)}
    table(d, x + 14, y, [110, 110, 160, 210, 140, 90, 160, 162],
          ["Status", "Jenis", "Referensi", "Pemicu", "IP", "Ditolak", "Dibuat", "Berakhir"],
          [["AKTIF", "Perangkat", "[ref perangkat]", "[sql_injection_attempt]", "[IP uji]", "[n]", "[tanggal, jam]", "[tanggal, jam]"],
           ["BERAKHIR", "Perangkat", "[ref perangkat]", "[xss_attempt]", "[IP uji]", "[n]", "[tanggal, jam]", "[tanggal, jam]"]],
          badges={0: st})
    d.text("Referensi perangkat adalah potongan hash cookie, bukan isi cookie.", x, 540, 700, 20, size=10, color=SUB)
    save(d, "wireframe-device-ban")


def fig38():
    d = Diagram("Gambar 3.8", W, 1000)
    d.fscale = 1.3
    x = admin_page(d, "Laporan Efektivitas", W, 1000)
    page_title(d, x, "Laporan Efektivitas", "Percobaan dicocokkan otomatis dengan alert Wazuh, hasil Telegram, dan blokir IP",
               [("Versi [pilih] ▾", False, 120), ("Export CSV", False, 110), ("Refresh", True, 90)], W)
    cw = (W - x - 20 - 48) / 4
    cards = [("Detection rate", "[%]", "[n/n]"), ("Precision", "[%]", "[n/n]"), ("False positive rate", "[%]", "[n/n]"),
             ("Notification success", "[%]", "[n/n]"), ("Blocking success", "[%]", "[n/n]"), ("Kesesuaian dasbor", "[%]", "[n/n]"),
             ("MTTD", "[dtk]", "n=[n] · median [dtk]"), ("MTTR", "[dtk]", "n=[n] · median [dtk]")]
    for i, (lab, val, sub) in enumerate(cards):
        card(d, x + (i % 4) * (cw + 16), 106 + (i // 4) * 84, cw, lab, val, sub)
    y = panel(d, x, 280, W - x - 20, 120, "Percobaan Baru")
    fx = x + 14
    for ph, w, dd in [("Skenario S01–S10", 200, True), ("Serangan / Kontrol normal", 200, True), ("IP publik penguji", 170, False),
                      ("Varian / ulangan ke-", 170, False), ("V1", 60, False)]:
        d.field(ph, fx, y, w, dropdown=dd)
        fx += w + 10
    d.button("Mulai", fx, y, 100, primary=True)
    d.v("<b>S01</b> · serangan · [IP uji] · mulai [jam]", "rounded=1;arcSize=6;whiteSpace=wrap;html=1;fillColor=#FFF4CC;"
        "strokeColor=#E0B84C;fontColor=#232F3E;fontSize=10;align=left;spacingLeft=10;verticalAlign=middle;",
        x + 14, y + 38, W - x - 48, 30)
    d.button("Selesai", W - 20 - 14 - 100, y + 40, 90, h=26)
    y = panel(d, x, 414, W - x - 20, 44 + 26 * 12 + 14, "Rekap per Skenario")
    rows = [[f"S{i:02d}", "[n]", "[n]", "[n]", "[n]", "[%]", "[%]", "[%]", "[n/n]", "[n/n]", "[n/n]", "[dtk]", "[dtk]"] for i in range(1, 11)]
    rows.append(["TOTAL"] + rows[0][1:])
    table(d, x + 14, y, [80, 60, 60, 60, 60, 120, 100, 80, 90, 90, 90, 90, 92],
          ["Skenario", "TP", "FN", "FP", "TN", "Detection rate", "Precision", "FPR", "Telegram", "Blokir", "Dasbor", "MTTD", "MTTR"],
          rows, row_h=26)
    yy = 414 + 44 + 26 * 12 + 14 + 14
    y = panel(d, x, yy, W - x - 20, 150, "Riwayat Percobaan")
    res = {"TP": (GREEN, "#FFFFFF", GREEN), "TN": (BLUE, "#FFFFFF", BLUE)}
    table(d, x + 14, y, [130, 80, 90, 110, 90, 70, 80, 80, 80, 70, 130, 138],
          ["Mulai", "Skenario", "Jenis", "IP Penguji", "Alert", "Hasil", "Deteksi", "Respons", "Telegram", "Blokir", "Dasbor sesuai", "Aksi"],
          [["[tanggal, jam]", "S01", "Serangan", "[IP uji]", "[110100]", "TP", "[dtk]", "[dtk]", "✓", "✓", "[Ya] [Tidak]", "hapus"],
           ["[tanggal, jam]", "S02", "Normal", "—", "—", "TN", "—", "—", "—", "—", "[Ya] [Tidak]", "hapus"]],
          badges={5: res})
    d.text("Persentase selalu ditampilkan bersama pembilang dan penyebutnya.", x, yy + 164, 700, 20, size=10, color=SUB)
    save(d, "wireframe-laporan-efektivitas")


for f in (fig31, fig33, fig34, fig35, fig36, fig37, fig38):
    f()
for path, w, h in made:
    print(path, w, h)
