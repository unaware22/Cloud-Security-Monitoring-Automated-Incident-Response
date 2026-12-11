# Generates the combined architecture diagram (Gambar 3.2) as an editable draw.io file using the
# official AWS4 shape library. Coordinates are absolute; edges carry explicit waypoints so the
# lines stay in fixed lanes and do not cross boxes.
import html, os, sys

OUT = sys.argv[1]
cells = []
nid = [1]


def new_id():
    nid[0] += 1
    return f"c{nid[0]}"


def esc(s):
    return html.escape(s, quote=True)


def vertex(value, style, x, y, w, h):
    cid = new_id()
    cells.append(f'<mxCell id="{cid}" value="{esc(value)}" style="{style}" vertex="1" parent="1">'
                 f'<mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry"/></mxCell>')
    return cid


def edge(label, color, pts, src=None, tgt=None, sxy=None, txy=None, dashed=False, arrow=True, lpos=0, loff=(0, 0), width=1.6):
    """pts: list of (x,y). First/last are the exact endpoints (used as source/target points)."""
    cid = new_id()
    style = (f"edgeStyle=none;rounded=0;html=1;strokeColor={color};strokeWidth={width};"
             f"endArrow={'block' if arrow else 'none'};endFill=1;endSize=6;"
             f"fontSize=10;fontStyle=1;fontColor={color};labelBackgroundColor=#FFFFFF;"
             f"{'dashed=1;dashPattern=6 4;' if dashed else ''}")
    (x1, y1), (x2, y2) = pts[0], pts[-1]
    mids = "".join(f'<mxPoint x="{x}" y="{y}"/>' for x, y in pts[1:-1])
    arr = f'<Array as="points">{mids}</Array>' if mids else ""
    off = f'<mxPoint x="{loff[0]}" y="{loff[1]}" as="offset"/>' if loff != (0, 0) else ""
    cells.append(f'<mxCell id="{cid}" value="{esc(label)}" style="{style}" edge="1" parent="1">'
                 f'<mxGeometry x="{lpos}" relative="1" as="geometry">'
                 f'<mxPoint x="{x1}" y="{y1}" as="sourcePoint"/><mxPoint x="{x2}" y="{y2}" as="targetPoint"/>'
                 f'{arr}{off}</mxGeometry></mxCell>')


GROUP = ("points=[];outlineConnect=0;gradientColor=none;html=1;whiteSpace=wrap;fontSize=12;fontStyle=1;"
         "container=0;pointerEvents=0;collapsible=0;recursiveResize=0;shape=mxgraph.aws4.group;"
         "verticalAlign=top;align=left;spacingLeft=30;dashed=0;")
AWS_CLOUD = GROUP + "grIcon=mxgraph.aws4.group_aws_cloud_alt;strokeColor=#232F3E;fillColor=none;fontColor=#232F3E;"
REGION = GROUP + "grIcon=mxgraph.aws4.group_region;strokeColor=#147EBA;fillColor=none;fontColor=#147EBA;dashed=1;fontStyle=0;"
VPC = GROUP + "grIcon=mxgraph.aws4.group_vpc2;strokeColor=#8C4FFF;fillColor=none;fontColor=#232F3E;"
SUBNET = GROUP + "grIcon=mxgraph.aws4.group_security_group;grStroke=0;strokeColor=#7AA116;fillColor=#F2F6E8;fontColor=#248814;fontSize=11;"
EC2GRP = GROUP + "grIcon=mxgraph.aws4.group_ec2_instance_contents;strokeColor=#D86613;fillColor=#FFFFFF;fontColor=#D86613;fontSize=11;"
HOMELAB = GROUP + "grIcon=mxgraph.aws4.group_corporate_data_center;strokeColor=#7D8998;fillColor=none;fontColor=#5A6C86;"
AZ = "fillColor=none;strokeColor=#147EBA;dashed=1;verticalAlign=top;fontStyle=0;fontColor=#147EBA;whiteSpace=wrap;html=1;fontSize=11;"
SG = "fillColor=none;strokeColor=#DD344C;dashed=1;dashPattern=4 3;verticalAlign=top;align=center;fontStyle=1;fontColor=#DD344C;whiteSpace=wrap;html=1;fontSize=10;spacingTop=-2;"
BOX = ("rounded=1;arcSize=6;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#879196;fontColor=#232F3E;"
       "fontSize=11;align=left;verticalAlign=middle;spacingLeft=10;spacingRight=6;")
ICON = ("sketch=0;outlineConnect=0;gradientColor=none;strokeColor=none;dashed=0;verticalLabelPosition=bottom;"
        "verticalAlign=top;align=center;html=1;fontSize=11;fontStyle=1;aspect=fixed;pointerEvents=1;fontColor=#232F3E;")
TEXT = "text;html=1;whiteSpace=wrap;align=left;verticalAlign=top;fontSize=11;fontColor=#232F3E;"


def box(title, sub, x, y, w=230, h=58):
    return vertex(f"<b>{title}</b><br><span style=\"font-size:10px;color:#545B64\">{sub}</span>", BOX, x, y, w, h)


BLACK, PURPLE, ORANGE, GREEN, GREY = "#232F3E", "#8C4FFF", "#ED7100", "#248814", "#879196"

# ---------- groups ----------
vertex("AWS Cloud", AWS_CLOUD, 170, 20, 1080, 990)
vertex("Region: Asia Pacific (Singapore) · ap-southeast-1", REGION, 190, 60, 1040, 930)
vertex("VPC: saladinshop-vpc (172.31.0.0/16)", VPC, 210, 100, 1000, 870)

vertex("Availability Zone C (ap-southeast-1c)", AZ, 240, 140, 380, 660)
vertex("Availability Zone A (ap-southeast-1a)", AZ, 640, 140, 220, 660)
vertex("Availability Zone B (ap-southeast-1b)", AZ, 880, 140, 310, 660)

vertex("saladinshop-subnet-1c (172.31.0.0/20)", SUBNET, 252, 175, 356, 610)
vertex("saladinshop-subnet-1a<br>(172.31.32.0/20)", SUBNET, 652, 175, 196, 610)
vertex("saladinshop-subnet-1b (172.31.16.0/20)", SUBNET, 892, 175, 286, 610)

vertex("app-sg", SG, 266, 222, 328, 548)
vertex("rds-sg", SG, 672, 356, 156, 156)
vertex("wazuh-sg", SG, 906, 222, 258, 548)

vertex("EC2 Aplikasi · t3.micro · 172.31.14.94", EC2GRP, 278, 250, 304, 505)
vertex("EC2 Wazuh · t3.medium · 172.31.23.40", EC2GRP, 918, 250, 234, 505)

# ---------- components ----------
box("Nginx", "TLS, reverse proxy, menolak IP terblokir", 330, 295)
box("Aplikasi Next.js", "Validasi, sesi, pembatasan perangkat dan akun · Dasbor admin", 330, 380)
box("Log pada host", "Log JSON aplikasi dan Nginx", 330, 465)
box("Wazuh Agent", "Membaca log dan FIM whodata", 330, 550)
box("Skrip Active Response", "Menulis daftar deny dan memuat ulang Nginx", 330, 635)

box("Wazuh Manager", "Mencocokkan rule dan memicu respons", 940, 300, 190, 62)
box("Indexer &amp; Dashboard", "Menyimpan dan menampilkan alert", 940, 440, 190, 62)
box("Wazuh API", "Menerima perintah manual · TCP 55000", 940, 640, 190, 62)

vertex("Amazon RDS PostgreSQL<br><span style=\"font-weight:normal;font-size:10px;color:#545B64\">db.t3.micro · tanpa IP publik</span>",
       ICON + "fillColor=#C925D1;shape=mxgraph.aws4.resourceIcon;resIcon=mxgraph.aws4.rds;strokeColor=#ffffff;",
       726, 385, 48, 48)

vertex("Internet gateway", ICON + "fillColor=#8C4FFF;shape=mxgraph.aws4.internet_gateway;fontSize=10;", 186, 286, 48, 48)

vertex("<b>Route table utama</b> (dipakai ketiga subnet)<br>172.31.0.0/16 → local &nbsp;·&nbsp; 0.0.0.0/0 → Internet gateway",
       "rounded=1;arcSize=6;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#8C4FFF;fontColor=#232F3E;fontSize=11;align=left;spacingLeft=52;",
       300, 840, 470, 56)
vertex("", ICON + "fillColor=#8C4FFF;shape=mxgraph.aws4.route_table;", 310, 848, 40, 40)

# ---------- outside AWS ----------
vertex("Pelanggan / Penguji", ICON + "fillColor=#232F3E;shape=mxgraph.aws4.user;", 46, 286, 48, 48)
vertex("Laptop administrator", ICON + "fillColor=#232F3E;shape=mxgraph.aws4.client;", 44, 820, 52, 52)
vertex("<b>Layanan internet</b><br><span style=\"font-size:10px;color:#545B64\">Midtrans, Cloudflare Turnstile, SMTP, repositori Ubuntu</span>",
       BOX + "align=center;spacingLeft=4;", 14, 560, 140, 80)

vertex("Homelab · Tailscale", HOMELAB, 1290, 120, 300, 330)
box("n8n Workflow 1", "Penerima alert", 1320, 170, 240, 62)
box("n8n Workflow 2", "Kontrol IP manual", 1320, 340, 240, 62)
vertex("<b>Telegram</b><br><span style=\"font-size:10px;color:#545B64\">Notifikasi administrator</span>", BOX, 1630, 170, 170, 62)

legend = [
    "1) Pelanggan → Internet gateway → Nginx (HTTPS, TCP 443)",
    "2) Nginx → aplikasi Next.js",
    "3) Next.js → RDS (TCP 5432, hanya dari app-sg)",
    "4) Aplikasi menulis kejadian keamanan ke log",
    "5) Wazuh Agent → Wazuh Manager (TCP 1514, hanya dari app-sg)",
    "6) Manager → Indexer (simpan alert)",
    "7) Manager → n8n Workflow 1 (alert JSON, HTTPS via Tailscale)",
    "8) n8n → Telegram (notifikasi)",
    "9) Manager → Agent → skrip (perintah blokir)",
    "10) Skrip → Nginx (deny IP, reload)",
    "11) n8n → dasbor (hasil tindakan dan catatan alert)",
    "12) Administrator → dasbor admin melalui Nginx (HTTPS)",
    "13) Dasbor → n8n Workflow 2 (blokir/buka blokir manual)",
    "14) n8n Workflow 2 → Wazuh API (TCP 55000, via Tailscale)",
    "15) Administrator → Wazuh Dashboard (via Tailscale)",
]
vertex("<b style=\"font-size:13px\">Flow legend:</b><br>" + "<br>".join(legend) +
       "<br><br><span style=\"font-size:10px;color:#545B64\">Ketiga subnet publik; RDS tidak memiliki IP publik.<br>"
       "Lalu lintas ke luar VPC melewati Internet gateway.<br>SSH (TCP 22) hanya dari IP administrator /32 (Tabel Security Group).</span>",
       "rounded=1;arcSize=3;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#879196;fontColor=#232F3E;fontSize=11;"
       "align=left;verticalAlign=top;spacingLeft=14;spacingTop=10;", 1290, 465, 510, 360)

# ---------- flows ----------
# Nginx 295-353, Next.js 380-438, Log 465-523, Agent 550-608, Skrip 635-693 (x 330-560)
edge("1) HTTPS · TCP 443", BLACK, [(94, 310), (186, 310)])
edge("", BLACK, [(234, 310), (330, 310)])
edge("2) Diteruskan", BLACK, [(445, 353), (445, 380)], loff=(42, 0))
edge("3) TCP 5432", BLACK, [(560, 422), (726, 422)], lpos=0.25)
edge("4) Kejadian ditulis ke log", PURPLE, [(445, 438), (445, 465)], loff=(78, 0))
edge("", PURPLE, [(445, 523), (445, 550)])
edge("5) TCP 1514", PURPLE, [(560, 570), (870, 570), (870, 316), (940, 316)], lpos=-0.5)
edge("6) Simpan alert", PURPLE, [(1035, 362), (1035, 440)], loff=(48, 0))
edge("7) Alert JSON", PURPLE, [(1130, 320), (1250, 320), (1250, 201), (1320, 201)], lpos=0.1)
edge("8) Notifikasi", PURPLE, [(1560, 201), (1630, 201)])
edge("9) Perintah blokir", ORANGE, [(940, 346), (900, 346), (900, 590), (560, 590)], lpos=0.55)
edge("", ORANGE, [(445, 608), (445, 635)])
edge("10) deny IP", ORANGE, [(330, 664), (300, 664), (300, 340), (330, 340)], lpos=0)
edge("11) Hasil tindakan dan catatan alert", GREEN, [(1440, 170), (1440, 74), (600, 74), (600, 395), (560, 395)], dashed=True, lpos=-0.1)
edge("12) Dasbor admin · HTTPS", BLACK, [(96, 840), (250, 840), (250, 325), (330, 325)], lpos=-0.2)
edge("13) Perintah manual", ORANGE, [(560, 408), (615, 408), (615, 88), (1295, 88), (1295, 371), (1320, 371)], lpos=0.3)
edge("14) TCP 55000", ORANGE, [(1320, 385), (1270, 385), (1270, 671), (1130, 671)], lpos=0.82)
edge("15) Wazuh Dashboard via Tailscale", BLACK, [(96, 860), (130, 860), (130, 940), (925, 940), (925, 471), (940, 471)], lpos=-0.2)
edge("Lalu lintas keluar", GREY, [(210, 334), (210, 600), (154, 600)], dashed=True, lpos=0)

# ---------- arrow colour key (bottom right) ----------
vertex("<b style=\"font-size:13px\">Keterangan warna panah:</b>",
       "rounded=1;arcSize=3;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#879196;fontColor=#232F3E;fontSize=11;"
       "align=left;verticalAlign=top;spacingLeft=14;spacingTop=10;", 1290, 835, 510, 172)
key = [
    (BLACK, False, "Akses pelanggan dan administrator"),
    (PURPLE, False, "Aliran log, alert, dan notifikasi"),
    (ORANGE, False, "Perintah blokir / buka blokir"),
    (GREEN, True, "Konfirmasi hasil tindakan dan pencatatan ke dasbor"),
    (GREY, True, "Lalu lintas keluar ke layanan internet"),
]
for i, (color, dashed, text) in enumerate(key):
    y = 886 + i * 24
    edge("", color, [(1308, y), (1378, y)], dashed=dashed)
    vertex(text, TEXT + "verticalAlign=middle;", 1392, y - 11, 400, 22)

import re
FSCALE = float(os.environ.get("FSCALE", "1.2"))


def scaled(body):
    body = re.sub(r"fontSize=(\d+)", lambda m: f"fontSize={round(int(m.group(1)) * FSCALE)}", body)
    return re.sub(r"font-size:(\d+)px", lambda m: f"font-size:{round(int(m.group(1)) * FSCALE)}px", body)


xml = ('<mxfile host="app.diagrams.net"><diagram id="arsitektur" name="Gambar 3.2">'
       '<mxGraphModel dx="1800" dy="1030" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" '
       'fold="1" page="1" pageScale="1" pageWidth="1820" pageHeight="1030" math="0" shadow="0"><root>'
       '<mxCell id="0"/><mxCell id="1" parent="0"/>' + scaled("".join(cells)) + '</root></mxGraphModel></diagram></mxfile>')
open(OUT, "w", encoding="utf-8").write(xml)
print("wrote", OUT, len(cells), "cells")
