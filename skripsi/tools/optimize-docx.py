#!/usr/bin/env python3
"""Optimize embedded PNG images inside a built .docx so Microsoft Word stays well
below its ~1 GB uncompressed bitmap cache limit (avoiding 'The picture can't be displayed').
Original PNGs in skripsi/gambar-bab4/ are left untouched.
"""
import io
import os
import sys
import zipfile
from PIL import Image


def optimize_docx(docx_path: str, max_width: int = 1200) -> None:
    tmp_path = docx_path + ".tmp"
    orig_size = os.path.getsize(docx_path)
    orig_uncomp = 0
    new_uncomp = 0
    total_imgs = 0
    resized = 0

    with zipfile.ZipFile(docx_path, "r") as zin, zipfile.ZipFile(
        tmp_path, "w", zipfile.ZIP_DEFLATED
    ) as zout:
        for item in zin.infolist():
            data = zin.read(item.filename)
            if item.filename.startswith("word/media/") and item.filename.endswith(".png"):
                total_imgs += 1
                im = Image.open(io.BytesIO(data))
                w, h = im.size
                orig_uncomp += w * h * 4
                if w > max_width:
                    new_h = max(1, round(h * max_width / w))
                    im = im.resize((max_width, new_h), Image.Resampling.LANCZOS)
                    resized += 1
                if im.mode in ("RGBA", "LA", "P"):
                    im = im.convert("RGBA")
                    bg = Image.new("RGB", im.size, (255, 255, 255))
                    bg.paste(im, mask=im.split()[3])
                    im = bg
                elif im.mode != "RGB":
                    im = im.convert("RGB")
                new_uncomp += im.size[0] * im.size[1] * 4
                buf = io.BytesIO()
                im.save(buf, format="PNG", optimize=True)
                out_data = buf.getvalue()
                assert out_data[:8] == b"\x89PNG\r\n\x1a\n", f"Invalid PNG output for {item.filename}"
                zout.writestr(item, out_data)
            else:
                zout.writestr(item, data)

    os.replace(tmp_path, docx_path)
    new_size = os.path.getsize(docx_path)
    print(
        f"optimized {docx_path}: {total_imgs} PNGs ({resized} resized), "
        f"bitmap RAM {orig_uncomp/1048576:.1f} -> {new_uncomp/1048576:.1f} MiB, "
        f"file {orig_size/1048576:.2f} -> {new_size/1048576:.2f} MB"
    )


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python optimize-docx.py <path/to/file.docx> [max_width]")
        sys.exit(1)
    mw = int(sys.argv[2]) if len(sys.argv) >= 3 else 1200
    optimize_docx(sys.argv[1], mw)
