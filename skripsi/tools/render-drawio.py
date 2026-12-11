# Renders a .drawio file to PNG: wraps it in the official diagrams.net static viewer and screenshots
# the page with headless Edge at 2x scale.
# Usage: python render-drawio.py <in.drawio> <out.png> [width height]
import json, os, subprocess, sys, html

src, out = sys.argv[1], sys.argv[2]
w, h = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (1820, 1030)
xml = open(src, encoding="utf-8").read()
cfg = json.dumps({"xml": xml, "toolbar": "", "lightbox": False, "nav": False, "resize": False, "border": 0})
page = f"""<!doctype html><html><head><meta charset="utf-8">
<style>html,body{{margin:0;background:#fff}}</style></head><body>
<div class="mxgraph" style="max-width:100%" data-mxgraph="{html.escape(cfg, quote=True)}"></div>
<script src="https://viewer.diagrams.net/js/viewer-static.min.js"></script></body></html>"""
hp = os.path.splitext(out)[0] + ".html"
open(hp, "w", encoding="utf-8").write(page)
edge = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if not os.path.exists(edge):
    edge = r"C:\Program Files\Microsoft\Edge\Application\msedge.exe"
url = "file:///" + hp.replace("\\", "/")
import tempfile
# A fresh profile per run: a running Edge (or a stuck headless one) on the same
# profile would take the request over and exit at once without a screenshot.
profile = tempfile.mkdtemp(prefix="edge-", dir=os.path.dirname(os.path.abspath(__file__)))
subprocess.run([edge, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=2",
                f"--user-data-dir={profile}", "--no-first-run",
                f"--window-size={w},{h}", "--virtual-time-budget=15000", f"--screenshot={out}", url],
               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=120)
print("png:", os.path.exists(out), out)
