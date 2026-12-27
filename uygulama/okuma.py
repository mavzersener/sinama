"""Yerel taslak okuyucusu. Yalnız tanımlı iki dizideki numaralı yayınlar."""
import base64
import json
from html import escape
import os
import re
from pathlib import Path

from fastapi import HTTPException
from fastapi.responses import HTMLResponse

KITAP = Path(__file__).resolve().parents[1] / "Sinama_GitHub_Kitap_Veri" / "kitap"
TAKTIK = Path(os.environ.get("SINAMA_TAKTIK_KITAP", KITAP / "taktik"))


def kaynak(kod):
    if re.fullmatch(r"s(?:[1-9]|1[0-2])", kod):
        return KITAP / "html" / f"Unite_{int(kod[1:]):02}.html"
    if re.fullmatch("t[1-5]", kod):
        yollar = list(TAKTIK.glob(f"bolum_0{kod[1]}_*_v02.html"))
        if len(yollar) == 1:
            return yollar[0]
    raise HTTPException(404, "Kaynak bulunamadı")


def gorsel(m):
    yol = KITAP / "gorseller" / m.group(1)
    if not yol.is_file() or yol.resolve().parent != (KITAP / "gorseller").resolve():
        return 'alt="Görsel bulunamadı"'
    return 'src="data:image/png;base64,' + base64.b64encode(yol.read_bytes()).decode("ascii") + '"'


def ders_notu(kod):
    """Özel taslak kurulmamışsa yayımlanmış derslerin kısa okumasını sun."""
    web = Path(__file__).parent / "web"
    veri = web / "src" / "ekranlar"
    def oku(ad):
        return json.loads((veri / ad).read_text(encoding="utf-8-sig"))
    dersler = [d for d in oku("bolumler.json") if d["kod"] == kod]
    if not dersler:
        raise HTTPException(404, "Kaynak bulunamadı")
    notlar = {d["no"]: d for d in oku("okumalar.json")}
    html = ['<!doctype html><html lang="tr"><meta charset="utf-8">',
            '<style>body{font:17px/1.55 system-ui;margin:5%;color:#162c42}img{max-width:100%}a{color:#056656}</style>',
            '<p>Ders notları · Yerel tam metin kurulmamış.</p>',
            '<h1>' + escape(" · ".join(d["ad"] for d in dersler)) + '</h1>']
    for d in dersler:
        html.append(f'<p><a href="#ders-{d["no"]}">{escape(d["ad"])}</a></p>')
    for d in dersler:
        n = d["no"]
        note = notlar[n]
        html.append(f'<h2 id="ders-{n}">{n}. {escape(note["baslik"])}</h2>')
        for k in ("ilke", "uygulama", "olcut"):
            html.append("<p>" + escape(note[k]) + "</p>")
        img = web / "public" / "rehber" / f"ders{n}.png"
        if img.is_file():
            data = base64.b64encode(img.read_bytes()).decode("ascii")
            html.append(f'<img alt="Sentetik eğitim örneği" src="data:image/png;base64,{data}">')
    return "".join(html) + "</html>"


def bagla(app):
    @app.get("/api/egitim/okuma/{kod}", response_class=HTMLResponse)
    def oku(kod: str):
        try:
            yol = kaynak(kod)
        except HTTPException:
            yol = None
        if yol and yol.is_file() and yol.resolve().parent == yol.parent.resolve():
            metin = yol.read_text(encoding="utf-8-sig")
        else:
            metin = ders_notu(kod)
        metin = re.sub(r"(?is)<script\b[^>]*>.*?</script\s*>", "", metin)
        metin = re.sub(r'src="\.\./gorseller/([A-Za-z0-9_-]+\.png)"', gorsel, metin)
        # Arşiv sürümündeki eski ekran ve dosya bağlantılarını çalıştırma.
        metin = re.sub(r'(?i)\bhref\s*=\s*("[^"#][^"]*"|\x27[^\x27#][^\x27]*\x27)', '', metin)
        return HTMLResponse(metin, headers={
            "Content-Security-Policy": "sandbox; default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'self'",
            "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff",
        })
