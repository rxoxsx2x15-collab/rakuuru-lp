#!/usr/bin/env python3
"""public/index.html から、CSS・JS・画像を埋め込んだ単一ファイル preview-single.html を作る。
使い方: python3 tools/build-preview.py   （リポジトリ直下で実行）
Google Fonts の読み込み行はそのまま残す。"""
import base64, mimetypes, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
PUB = ROOT / "public"
MIME = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml"}

def data_uri(rel):
    p = PUB / rel
    mime = MIME.get(p.suffix.lower()) or mimetypes.guess_type(p.name)[0]
    return f"data:{mime};base64," + base64.b64encode(p.read_bytes()).decode()

html = (PUB / "index.html").read_text(encoding="utf-8")
html = re.sub(r'<link rel="stylesheet" href="(assets/[^"]+\.css)">',
              lambda m: "<style>\n" + (PUB / m.group(1)).read_text(encoding="utf-8") + "\n</style>", html)
html = re.sub(r'<script src="(assets/[^"]+\.js)"></script>',
              lambda m: "<script>\n" + (PUB / m.group(1)).read_text(encoding="utf-8") + "\n</script>", html)
html = re.sub(r'(src|srcset|href)="(assets/img/[^"]+)"',
              lambda m: f'{m.group(1)}="{data_uri(m.group(2))}"', html)
assert "assets/" not in re.sub(r"https?://\S+", "", html), "埋め込み漏れがあります"
(ROOT / "preview-single.html").write_text(html, encoding="utf-8")
print("preview-single.html を作成しました:", len(html), "bytes")
