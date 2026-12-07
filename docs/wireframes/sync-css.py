"""Nhúng wireframe.css vào từng file HTML, để mở file đơn lẻ (Quick Look, preview IDE, gửi file) vẫn đúng định dạng.

Sửa CSS ở wireframe.css rồi chạy: python3 docs/wireframes/sync-css.py
"""
import pathlib, re

root = pathlib.Path(__file__).parent
css = (root / "wireframe.css").read_text(encoding="utf-8")
# @import font phải đứng đầu khối style; giữ nguyên thứ tự trong file nguồn.
block = '<style id="wireframe-css">\n/* Sinh từ wireframe.css bằng sync-css.py, không sửa tay */\n' + css + "</style>"
pat = re.compile(r'<link rel="stylesheet" href="wireframe\.css">|<style id="wireframe-css">[\s\S]*?</style>')

for f in sorted(root.glob("*.html")):
    html = f.read_text(encoding="utf-8")
    new, n = pat.subn(lambda _: block, html, count=1)
    if n != 1:
        raise SystemExit(f"{f.name}: không tìm thấy chỗ nhúng CSS")
    f.write_text(new, encoding="utf-8")
    print("đã nhúng", f.name)
