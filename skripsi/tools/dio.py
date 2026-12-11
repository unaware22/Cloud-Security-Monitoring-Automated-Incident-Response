# Small draw.io writer shared by the Bab 3 figures, using the same palette and shapes as Gambar 3.2.
import html, re

BLACK, PURPLE, ORANGE, GREEN, GREY, RED, BLUE = "#232F3E", "#8C4FFF", "#ED7100", "#248814", "#879196", "#DD344C", "#147EBA"
SUB = "#545B64"

GROUP = ("points=[];outlineConnect=0;gradientColor=none;html=1;whiteSpace=wrap;fontSize=12;fontStyle=1;"
         "container=0;pointerEvents=0;collapsible=0;recursiveResize=0;shape=mxgraph.aws4.group;"
         "verticalAlign=top;align=left;spacingLeft=30;dashed=0;")
EC2GRP = GROUP + "grIcon=mxgraph.aws4.group_ec2_instance_contents;strokeColor=#D86613;fillColor=#FFFFFF;fontColor=#D86613;fontSize=11;"
HOMELAB = GROUP + "grIcon=mxgraph.aws4.group_corporate_data_center;strokeColor=#7D8998;fillColor=none;fontColor=#5A6C86;"
BOX = ("rounded=1;arcSize=6;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#879196;fontColor=#232F3E;"
       "fontSize=11;align=left;verticalAlign=middle;spacingLeft=10;spacingRight=6;")
TEXT = "text;html=1;whiteSpace=wrap;align=left;verticalAlign=middle;fontSize=11;fontColor=#232F3E;spacing=0;"
ICON = ("sketch=0;outlineConnect=0;gradientColor=none;strokeColor=none;dashed=0;verticalLabelPosition=bottom;"
        "verticalAlign=top;align=center;html=1;fontSize=11;fontStyle=1;aspect=fixed;pointerEvents=1;fontColor=#232F3E;")


def esc(s):
    return html.escape(s, quote=True)


class Diagram:
    def __init__(self, name, width, height):
        self.name, self.w, self.h = name, width, height
        self.cells, self.n = [], 1
        self.fscale = 1.0

    def _id(self):
        self.n += 1
        return f"c{self.n}"

    def v(self, value, style, x, y, w, h):
        cid = self._id()
        self.cells.append(f'<mxCell id="{cid}" value="{esc(value)}" style="{style}" vertex="1" parent="1">'
                          f'<mxGeometry x="{x}" y="{y}" width="{w}" height="{h}" as="geometry"/></mxCell>')
        return cid

    def e(self, label, color, pts, dashed=False, arrow=True, lpos=0, loff=(0, 0), width=1.6, fontsize=10):
        cid = self._id()
        style = (f"edgeStyle=none;rounded=0;html=1;strokeColor={color};strokeWidth={width};"
                 f"endArrow={'block' if arrow else 'none'};endFill=1;endSize=6;"
                 f"fontSize={fontsize};fontStyle=1;fontColor={color};labelBackgroundColor=#FFFFFF;"
                 f"{'dashed=1;dashPattern=6 4;' if dashed else ''}")
        (x1, y1), (x2, y2) = pts[0], pts[-1]
        mids = "".join(f'<mxPoint x="{x}" y="{y}"/>' for x, y in pts[1:-1])
        arr = f'<Array as="points">{mids}</Array>' if mids else ""
        off = f'<mxPoint x="{loff[0]}" y="{loff[1]}" as="offset"/>' if loff != (0, 0) else ""
        self.cells.append(f'<mxCell id="{cid}" value="{esc(label)}" style="{style}" edge="1" parent="1">'
                          f'<mxGeometry x="{lpos}" relative="1" as="geometry">'
                          f'<mxPoint x="{x1}" y="{y1}" as="sourcePoint"/><mxPoint x="{x2}" y="{y2}" as="targetPoint"/>'
                          f'{arr}{off}</mxGeometry></mxCell>')

    # ---- building blocks ----
    def box(self, title, sub, x, y, w=300, h=58, align="left", stroke=GREY, fill="#FFFFFF", fs=11):
        body = f"<b>{title}</b>" + (f"<br><span style=\"font-size:{fs-1}px;color:{SUB}\">{sub}</span>" if sub else "")
        style = BOX + f"align={align};strokeColor={stroke};fillColor={fill};fontSize={fs};" + ("spacingLeft=4;" if align == "center" else "")
        return self.v(body, style, x, y, w, h)

    def text(self, value, x, y, w, h, size=11, color=BLACK, bold=False, align="left", valign="middle"):
        st = TEXT + f"fontSize={size};fontColor={color};align={align};verticalAlign={valign};" + ("fontStyle=1;" if bold else "")
        return self.v(value, st, x, y, w, h)

    def rect(self, x, y, w, h, fill="#FFFFFF", stroke=GREY, rounded=True, dashed=False, sw=1):
        st = (f"rounded={1 if rounded else 0};arcSize=4;whiteSpace=wrap;html=1;fillColor={fill};strokeColor={stroke};"
              f"strokeWidth={sw};" + ("dashed=1;" if dashed else ""))
        return self.v("", st, x, y, w, h)

    def badge(self, label, x, y, color, w=None, text_color="#FFFFFF", fill=None, h=18):
        w = w or max(30, 8.5 * len(label) + 16)
        st = (f"rounded=1;arcSize=30;whiteSpace=wrap;html=1;fillColor={fill or color};strokeColor={color};"
              f"fontColor={text_color};fontSize=9;fontStyle=1;align=center;verticalAlign=middle;")
        return self.v(label, st, x, y, w, h)

    def button(self, label, x, y, w, primary=False, h=28):
        if primary:
            st = ("rounded=1;arcSize=12;whiteSpace=wrap;html=1;fillColor=#ED7100;strokeColor=#ED7100;fontColor=#FFFFFF;"
                  "fontSize=11;fontStyle=1;align=center;verticalAlign=middle;")
        else:
            st = ("rounded=1;arcSize=12;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#879196;fontColor=#232F3E;"
                  "fontSize=11;fontStyle=1;align=center;verticalAlign=middle;")
        return self.v(label, st, x, y, w, h)

    def field(self, placeholder, x, y, w, h=28, dropdown=False):
        st = ("rounded=1;arcSize=10;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#879196;fontColor=#879196;"
              "fontSize=10;align=left;verticalAlign=middle;spacingLeft=8;")
        return self.v(placeholder + ("  ▾" if dropdown else ""), st, x, y, w, h)

    def key(self, x, y, items, title="Keterangan warna panah:", w=360):
        h = 34 + 24 * len(items)
        self.v(f"<b>{title}</b>", "rounded=1;arcSize=4;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#879196;"
               "fontColor=#232F3E;fontSize=11;align=left;verticalAlign=top;spacingLeft=12;spacingTop=6;", x, y, w, h)
        for i, (color, dashed, label) in enumerate(items):
            yy = y + 38 + i * 24
            self.e("", color, [(x + 14, yy), (x + 64, yy)], dashed=dashed)
            self.text(label, x + 74, yy - 10, w - 84, 20, size=10)

    def xml(self):
        return ('<mxfile host="app.diagrams.net"><diagram id="d" name="' + esc(self.name) + '">'
                f'<mxGraphModel dx="{self.w}" dy="{self.h}" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" '
                f'arrows="1" fold="1" page="1" pageScale="1" pageWidth="{self.w}" pageHeight="{self.h}" math="0" shadow="0">'
                '<root><mxCell id="0"/><mxCell id="1" parent="0"/>' + self._scaled() +
                '</root></mxGraphModel></diagram></mxfile>')

    def _scaled(self):
        body = "".join(self.cells)
        if self.fscale == 1.0:
            return body
        k = self.fscale
        body = re.sub(r"fontSize=(\d+)", lambda m: f"fontSize={round(int(m.group(1)) * k)}", body)
        return re.sub(r"font-size:(\d+)px", lambda m: f"font-size:{round(int(m.group(1)) * k)}px", body)

    def save(self, path):
        open(path, "w", encoding="utf-8").write(self.xml())
        return path


# ---- admin wireframe helpers ----
MENU = ["Dashboard", "Kelola Produk", "Semua Pesanan", "Verifikasi Pembayaran", "Security Events (Wazuh)",
        "IP Response", "Device &amp; Akun Ban", "Laporan Efektivitas", "Audit Logs", "Keamanan Akun"]


def admin_page(d, active, W, H):
    """Frame with the shared sidebar. Returns x of the content area."""
    d.text("Rancangan halaman, bukan tangkapan layar sistem", 0, 0, W, 20, size=10, color=SUB, align="center")
    d.rect(0, 26, W, H - 26, stroke=GREY, rounded=False)
    d.v("<b>Menu admin</b>", "rounded=0;whiteSpace=wrap;html=1;fillColor=#232F3E;strokeColor=#232F3E;"
        "fontColor=#FFFFFF;fontSize=12;align=left;spacingLeft=14;verticalAlign=middle;", 1, 27, 219, 44)
    d.v("", "rounded=0;whiteSpace=wrap;html=1;fillColor=#FAFAFA;strokeColor=none;", 1, 71, 219, H - 72)
    d.v("", "endArrow=none;html=1;strokeColor=#D5DBDB;", 220, 27, 1, H - 28)
    y = 86
    for m in MENU:
        if m == active:
            d.v("", "rounded=0;whiteSpace=wrap;html=1;fillColor=#E6F2FB;strokeColor=none;", 1, y - 4, 219, 30)
            d.v("", "rounded=0;whiteSpace=wrap;html=1;fillColor=#147EBA;strokeColor=none;", 1, y - 4, 4, 30)
            d.text(m, 22, y, 190, 22, size=11, color=BLUE, bold=True)
        else:
            d.text(m, 22, y, 190, 22, size=11)
        y += 34
    return 244


def page_title(d, x, title, sub, buttons, W):
    d.text(title, x, 42, 600, 28, size=18, bold=True)
    d.text(sub, x, 70, W - x - 300, 20, size=10, color=SUB)
    bx = W - 20
    for label, primary, w in reversed(buttons):
        bx -= w
        d.button(label, bx, 46, w, primary=primary)
        bx -= 10


def card(d, x, y, w, label, value, sub="", h=70):
    d.rect(x, y, w, h)
    d.text(label.upper(), x + 12, y + 8, w - 20, 16, size=9, color=SUB, bold=True)
    d.text(value, x + 12, y + 26, w - 20, 24, size=16, bold=True)
    if sub:
        d.text(sub, x + 12, y + 48, w - 20, 16, size=9, color=SUB)


def panel(d, x, y, w, h, title, note=""):
    d.rect(x, y, w, h)
    d.v("", "rounded=0;whiteSpace=wrap;html=1;fillColor=#F2F3F3;strokeColor=none;", x + 1, y + 1, w - 2, 34)
    d.text(title, x + 14, y + 7, w - 300, 22, size=12, bold=True)
    if note:
        d.text(note, x + w - 330, y + 7, 316, 22, size=9, color=SUB, align="right")
    return y + 44


def table(d, x, y, widths, header, rows, row_h=30, badges=None):
    """badges: {col_index: {cell_text: color}} renders those cells as coloured badges."""
    badges = badges or {}
    W = sum(widths)
    d.v("", "rounded=0;whiteSpace=wrap;html=1;fillColor=#FAFAFA;strokeColor=#E9EBED;", x, y, W, row_h)
    cx = x
    for wcol, htext in zip(widths, header):
        d.text(htext, cx + 8, y, wcol - 10, row_h, size=10, bold=True, color=SUB)
        cx += wcol
    for r, row in enumerate(rows):
        ry = y + row_h * (r + 1)
        d.v("", "rounded=0;whiteSpace=wrap;html=1;fillColor=#FFFFFF;strokeColor=#E9EBED;", x, ry, W, row_h)
        cx = x
        for c, (wcol, val) in enumerate(zip(widths, row)):
            col_badges = badges.get(c, {})
            if val in col_badges:
                color, tc, fill = col_badges[val]
                d.badge(val, cx + 8, ry + (row_h - 18) / 2, color, text_color=tc, fill=fill)
            elif val.startswith("[btn]"):
                d.button(val[5:], cx + 6, ry + 4, wcol - 12, h=row_h - 8)
            elif val.startswith("[btnp]"):
                d.v(val[6:], "rounded=1;arcSize=12;whiteSpace=wrap;html=1;fillColor=#248814;strokeColor=#248814;"
                    "fontColor=#FFFFFF;fontSize=10;fontStyle=1;align=center;verticalAlign=middle;",
                    cx + 6, ry + 4, wcol - 12, row_h - 8)
            else:
                d.text(val, cx + 8, ry, wcol - 10, row_h, size=10)
            cx += wcol
    return y + row_h * (len(rows) + 1)
