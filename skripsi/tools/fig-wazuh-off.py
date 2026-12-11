# Gambar: alur serangan saat wazuh-agent dan wazuh-manager dihentikan (gaya Gambar 3.2).
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dio import Diagram, BLACK, PURPLE, ORANGE, GREEN, GREY, RED, SUB, EC2GRP, HOMELAB, BOX

OFF_FILL = "#F2F3F3"
W, H = 1540, 800
d = Diagram("Alur Wazuh nonaktif", W, H)
d.text("Alur serangan saat <b>wazuh-agent</b> dan <b>wazuh-manager</b> dihentikan", 0, 6, W, 26, size=15, align="center")

def off_box(title, sub, x, y, w, h):
    st = BOX + f"strokeColor={GREY};fillColor={OFF_FILL};fontColor={GREY};dashed=1;dashPattern=6 4;"
    body = f"<b>{title}</b><br><span style=\"font-size:10px;color:{GREY}\">{sub}</span>"
    d.v(body, st, x, y, w, h)
    d.badge("DIHENTIKAN", x + w - 92, y - 9, RED, w=84)

def cross(x, y):
    d.v("✕", f"text;html=1;align=center;verticalAlign=middle;fontSize=20;fontStyle=1;fontColor={RED};", x - 12, y - 13, 24, 26)

# Penyerang
d.box("Penyerang (Kali Linux)", "S03: skrip curl login<br>S10: Firefox, tebak token", 20, 110, 200, 64)

# EC2 aplikasi
d.v("EC2 aplikasi (t3.micro)", EC2GRP, 270, 50, 430, 610)
d.box("Nginx (reverse proxy)", "Tidak ada aturan <i>deny</i> baru:<br>IP penyerang tidak diblokir", 300, 110, 360, 64)
d.box("Aplikasi Next.js · TETAP BERJALAN",
      "• Turnstile menolak skrip (403)<br>• Token reset palsu ditolak (400)<br>"
      "• Pembatasan perangkat/akun 30 menit (cookie sv_did)<br>• Kejadian dicatat ke log dan RDS",
      300, 230, 360, 104, stroke=GREEN)
d.box("Log keamanan aplikasi (JSON)", "Kejadian tetap tertulis,<br>tetapi tidak ada yang membaca", 300, 400, 360, 62)
off_box("wazuh-agent", "Tidak membaca log dan<br>tidak mengirim ke manager", 300, 530, 360, 62)

# RDS
d.box("Amazon RDS PostgreSQL", "Tabel kejadian keamanan:<br>halaman Security Events tetap terisi", 990, 600, 270, 62)

# EC2 Wazuh
d.v("EC2 Wazuh (t3.medium)", EC2GRP, 960, 50, 300, 380)
off_box("wazuh-manager", "Tidak ada korelasi rule,<br>tidak ada alert", 990, 120, 240, 62)
off_box("Active Response", "Perintah blokir IP<br>tidak pernah dikirim", 990, 260, 240, 62)
d.text("Wazuh Dashboard tetap dapat dibuka,<br>tetapi tidak ada alert baru", 990, 350, 250, 50, size=10, color=SUB)

# Homelab
d.v("Homelab (Tailscale)", HOMELAB, 1300, 50, 220, 380)
d.box("n8n", "Tidak menerima alert", 1320, 120, 180, 54, stroke=GREY, fill=OFF_FILL)
d.box("Telegram administrator", "Tidak ada notifikasi", 1320, 260, 180, 54, stroke=GREY, fill=OFF_FILL)

# Jalur yang tetap jalan
d.e("1) HTTPS 443", BLACK, [(220, 142), (300, 142)], loff=(0, -12))
d.e("2) Diteruskan", BLACK, [(480, 174), (480, 230)], loff=(40, 0))
d.e("", GREEN, [(300, 290), (120, 290), (120, 174)])
d.text("3) Ditolak 403/400,<br>situs tetap 200", 128, 246, 140, 40, size=10, color=GREEN, bold=True)
d.e("4) Tulis ke log", PURPLE, [(480, 334), (480, 400)], loff=(48, 0))
d.e("", PURPLE, [(660, 300), (720, 300), (720, 630), (990, 630)])
d.text("5) Simpan ke RDS", 790, 608, 130, 18, size=10, color=PURPLE, bold=True)

# Jalur yang terputus
d.e("6) Log tidak dibaca", GREY, [(480, 462), (480, 530)], dashed=True, loff=(56, 0)); cross(480, 496)
d.e("", GREY, [(660, 560), (770, 560), (770, 150), (990, 150)], dashed=True); cross(770, 330)
d.text("7) TCP 1514:<br>tidak ada kiriman", 778, 370, 80, 44, size=10, color=GREY, bold=True)
d.e("", GREY, [(1230, 147), (1320, 147)], dashed=True); cross(1275, 147)
d.text("8) Tidak ada alert", 1234, 156, 84, 30, size=10, color=GREY, bold=True, align="center")
d.e("9) Tidak ada pesan", GREY, [(1410, 174), (1410, 260)], dashed=True, loff=(52, 14)); cross(1410, 190)
d.e("", GREY, [(1110, 182), (1110, 260)], dashed=True); cross(1110, 221)
d.e("", GREY, [(990, 290), (870, 290), (870, 90), (580, 90), (580, 110)], dashed=True); cross(870, 200)
d.text("10) Tidak ada perintah blokir IP", 878, 220, 80, 50, size=10, color=GREY, bold=True)

# Akibat
d.v("<b>Akibatnya bagi penyerang</b><br>"
    "• <b>S03</b>: semua tebakan dijawab 403 oleh Turnstile, tetapi IP tidak diblokir, jadi skrip dapat diulang terus.<br>"
    "• <b>S10</b>: token palsu ditolak dan browser yang sama dibatasi aplikasi pada token ke-3, tetapi dari browser lain "
    "pada IP yang sama situs tetap terbuka dan penebakan dapat dilanjutkan.<br>"
    "• Administrator tidak menerima alert maupun Telegram, sehingga serangan tidak diketahui.",
    BOX + "verticalAlign=top;spacingTop=8;strokeColor=#DD344C;fillColor=#FFF5F5;fontSize=11;", 20, 690, 1200, 96)

d.key(1240, 690, [(BLACK, False, "Permintaan penyerang"), (GREEN, False, "Respons aplikasi"),
                  (PURPLE, False, "Pencatatan kejadian"), (GREY, True, "Jalur terputus (Wazuh mati)")],
      title="Keterangan:", w=290)
# key has 4 items -> height 130; fits to 820
d.h = 830
d.save(sys.argv[1])
print("ok")
