"""Ünite 7'nin metre cinsinden sentetik alanı. Ham noktalar istemciye gitmez."""
from bisect import bisect_right
from math import isfinite
from fastapi import HTTPException
from sinama.cekirdek.istatistik import frekans
from .ders import paket_adimi


def hucreler(noktalar, kenar, kayma):
    # Sınırda kalan parçalar kırpılır. Ortak sınır doğu veya kuzey hücresine aittir.
    sinir = [0] + list(range(kayma or kenar, 1000, kenar)) + [1000]
    boy = len(sinir)-1

    def indis(x):
        return min(boy-1, bisect_right(sinir, x)-1)

    say = frekans([{"hucre": indis(y)*boy+indis(x)} for x, y in noktalar], "hucre")
    satirlar = [[say[str(j*boy+i)] for i in range(boy)] for j in reversed(range(boy))]
    if sum(map(sum, satirlar)) != len(noktalar):
        raise HTTPException(422, "Hücre toplamı doğrulanamadı.")
    return dict(kenar=kenar, kayma=kayma, sinir=sinir, satirlar=satirlar,
                en_cok=max(map(max, satirlar)), bos=sum(r.count(0) for r in satirlar))


def komsuluk(matris):
    """Satırlar kuzeyden güneye, sütunlar batıdan doğuya sıralanır."""
    def ozet(indisler):
        toplam = sum(degerler[i] for i in indisler)
        return dict(indisler=indisler, toplam=toplam,
                    ortalama=toplam/len(indisler) if indisler else None)

    noktalar = [(y, x) for y, satir in enumerate(matris) for x in range(len(satir))]
    degerler = [matris[y][x] for y, x in noktalar]
    sonuc = []
    for y, x in noktalar:
        kenar, tum = [], []
        for i, (b, a) in enumerate(noktalar):
            dx, dy = abs(x-a), abs(y-b)
            if dx+dy == 1:
                kenar.append(i)
            if max(dx, dy) == 1:
                tum.append(i)
        sonuc.append(dict(kenar=ozet(kenar), tum=ozet(tum)))
    return sonuc


def izgara():
    _, a, kaynak = paket_adimi(7, 0, "egitim_grid", "satirlar orijin kapsam hucre bant")
    if a["orijin"] != [400000, 4320000] or a["kapsam"] != [1000, 1000] or a["hucre"] != 250:
        raise HTTPException(422, "Ünite 7 alan tanımı değişmiş.")
    nokta = []
    eksik = dis = 0
    for r in a["satirlar"]:
        x, y = r.get("dogu_m"), r.get("kuzey_m")
        if not all(type(v) in (int, float) and abs(v) < 1e12 and isfinite(v) for v in (x, y)):
            eksik += 1
            continue
        x, y = x-a["orijin"][0], y-a["orijin"][1]
        if not (0 <= x <= 1000 and 0 <= y <= 1000):
            dis += 1
            continue
        nokta.append((x, y))
    haritalar = [hucreler(nokta, k, o) for k, o in
                 [(250, 0), (500, 0), (250, 125)]] if nokta else []
    return dict(kaynak=kaynak, toplam=len(a["satirlar"]), gecerli=len(nokta),
                eksik=eksik, dis=dis, haritalar=haritalar,
                komsular=komsuluk(haritalar[0]["satirlar"]) if haritalar else [])
