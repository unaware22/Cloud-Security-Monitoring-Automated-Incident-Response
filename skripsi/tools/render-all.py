# Renders every .drawio in skripsi/drawio to a cropped PNG in skripsi/tools/renders (and optionally installs it into skripsi/).
# Usage: python render-all.py [install]
import os, re, subprocess, sys
from PIL import Image, ImageOps

SK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # folder skripsi/
SRC = os.path.join(SK, "drawio")
S = os.path.join(os.path.dirname(os.path.abspath(__file__)), "renders")
os.makedirs(S, exist_ok=True)
install = len(sys.argv) > 1 and sys.argv[1] == "install"
only = sys.argv[2:] if install else sys.argv[1:]
for f in sorted(os.listdir(SRC)):
    if not f.endswith(".drawio"):
        continue
    name = f[:-7]
    if only and name not in only:
        continue
    xml = open(os.path.join(SRC, f), encoding="utf-8").read()
    w = int(re.search(r'pageWidth="(\d+)"', xml).group(1))
    h = int(re.search(r'pageHeight="(\d+)"', xml).group(1))
    out = os.path.join(S, name + ".png")
    if os.path.exists(out):
        os.remove(out)
    subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), "render-drawio.py"),
                    os.path.join(SRC, f), out, str(w + 60), str(h + 60)], check=True, stdout=subprocess.DEVNULL)
    im = Image.open(out).convert("RGB")
    bbox = ImageOps.invert(im.convert("L")).getbbox()
    im = im.crop((max(bbox[0] - 24, 0), max(bbox[1] - 24, 0), min(bbox[2] + 24, im.width), min(bbox[3] + 24, im.height)))
    im.save(out)
    if install:
        im.save(os.path.join(SK, name + ".png"))
    print(name, im.size, "installed" if install else "")
