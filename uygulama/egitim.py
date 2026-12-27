"""Güneydere eğitim vakası. Kaynağı değiştirmeden sunucuda yeniden hesapla."""
import csv
from pathlib import Path

from fastapi import HTTPException
from sinama.cekirdek.istatistik import degisim_orani
from sinama.cekirdek.iliski import iki_poisson_orani

KAYNAK = Path(__file__).parent / "sentetik" / "hirsizlik.csv"


def katki(satirlar):
    """İlçe toplamını mahallelerin birikimli farklarıyla denetle."""
    once = sum(r["once"] for r in satirlar)
    sonra = sum(r["sonra"] for r in satirlar)
    ara = artis = azalis = 0
    adimlar = []
    for r in sorted(satirlar, key=lambda x: -x["fark"]):
        fark = r["fark"]
        if fark != r["sonra"] - r["once"]:
            raise HTTPException(422, "Mahalle farkı dönem sayımlarıyla uyuşmuyor.")
        adimlar.append(dict(mahalle=r["mahalle"], bas=ara, bit=ara+fark, fark=fark))
        artis += max(0, fark)
        azalis += min(0, fark)
        ara += fark
    if ara != sonra-once or ara != artis+azalis:
        raise HTTPException(422, "Mahalle farkları ilçe toplamıyla uyuşmuyor.")
    return dict(once=once, sonra=sonra, artis=artis, azalis=azalis, net=ara, adimlar=adimlar)


def karsilastir(satirlar, bolge="Tümü", *, deneme=False):
    ilce = katki(satirlar)
    secim = [r for r in satirlar if bolge == "Tümü" or r["mahalle"] == bolge]
    if not secim:
        raise HTTPException(422, "Mahalle bulunamadı")
    once = sum(r["once"] for r in secim)
    sonra = sum(r["sonra"] for r in secim)
    hizlar = {}
    if not deneme:
        for ad, a, b in [("Tümü", ilce["once"], ilce["sonra"])] + [
                (r["mahalle"], r["once"], r["sonra"]) for r in satirlar]:
            hizlar[ad] = iki_poisson_orani(b, 30, a, 30)
    return dict(once=once, sonra=sonra, fark=sonra-once, yuzde=degisim_orani(once, sonra),
                gun=30, bolge=bolge, mahalleler=satirlar,
                ilce=ilce, hizlar=hizlar, test=hizlar.get(bolge),
                deneme=deneme,
                kaynak="Sentetik CSV • iki eşit 30 günlük dönem" if deneme else "Güneydere • sentetik hırsızlık kayıtları • v1")


def bagla(app, arac):
    from .zaman import zaman
    app.get("/api/egitim/zaman")(zaman)
    from . import ders
    ders.bagla(app, arac)
    from . import okuma
    okuma.bagla(app)

    @app.post("/api/egitim/donem")
    def donem(veri: dict, bolge: str = "Tümü"):
        # Yalnız eğitim şablonundaki toplu sayımlar. Dosya ya da oturum oluşturma.
        import re
        with KAYNAK.open(encoding="utf-8-sig", newline="") as f:
            beklenen = {r["mahalle"] for r in csv.DictReader(f)}
        rows = veri.get("satirlar")
        if not isinstance(rows, list) or len(rows) != len(beklenen):
            raise HTTPException(422, f"Tam olarak {len(beklenen)} mahalle satırı gerekli.")
        sonuc = []
        for i, row in enumerate(rows, 2):
            if not isinstance(row, list) or len(row) != 3 or not all(isinstance(x, str) for x in row):
                raise HTTPException(422, f"{i}. satırda üç alan gerekli.")
            ad, eski, yeni = row
            if ad not in beklenen:
                raise HTTPException(422, f"{i}. satırda bilinmeyen veya tekrarlanan mahalle.")
            beklenen.remove(ad)
            if not all(re.fullmatch(r"[0-9]{1,5}", n) for n in (eski, yeni)):
                raise HTTPException(422, f"{i}. satırdaki sayımlar 0–99999 arasında tam sayı olmalı.")
            sonuc.append(dict(mahalle=ad, once=int(eski), sonra=int(yeni), fark=int(yeni)-int(eski)))
        return karsilastir(sonuc, bolge, deneme=True)

    @app.get("/api/egitim/hirsizlik")
    def ornek(bolge: str = "Tümü"):
        with KAYNAK.open(encoding="utf-8-sig", newline="") as f:
            satirlar = [dict(mahalle=r["mahalle"], once=int(r["once"]), sonra=int(r["sonra"]),
                             fark=int(r["sonra"])-int(r["once"])) for r in csv.DictReader(f)]
        return karsilastir(satirlar, bolge)
