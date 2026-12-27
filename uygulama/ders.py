"""Sabit eğitim girdilerini yalnız adı ve alanları belirlenmiş araçlara bağla."""
import json
import re

from fastapi import HTTPException
from .okuma import KITAP

# Bölüm, kaynak ünite, sıfırdan başlayan özgün adım, çekirdek aracı, alanlar.
DERS = {
    2: (2, 2, "veri_kalitesi", "satirlar"),
    4: (3, 2, "dagilim_olculeri", "degerler"),
    5: (5, 1, "ay_serisi", "satirlar"),
    8: (2, 2, "veri_kalitesi", "satirlar"),
    16: (11, 2, "degerlendirme_did", "mudahale_once mudahale_sonra kontrol_once kontrol_sonra"),
    19: (9, 1, "pearson", "satirlar x y"),
    20: (5, 1, "ay_serisi", "satirlar"),
    23: (11, 3, "wdd_testi", "t_once t_sonra k_once k_sonra yd_once yd_sonra ydk_once ydk_sonra"),
    24: (12, 2, "veri_kalitesi", "satirlar"),
}


def girdi(no):
    if no not in DERS:
        raise HTTPException(404, "Bu bölümün uygulaması bulunamadı.")
    return paket_adimi(*DERS[no])


def paket_adimi(unite, i, ad, alanlar, *, alternatif=False):
    klasor = KITAP / "sentetik"
    yol = klasor / ("unite11_B.json" if alternatif and unite == 11 else f"unite{unite:02}.json")
    if not yol.is_file() or yol.resolve().parent != klasor.resolve():
        raise HTTPException(404, "Sentetik paket bulunamadı.")
    try:
        paket = json.loads(yol.read_text(encoding="utf-8-sig"))
        adim = paket["adimlar"][i]
        arg = adim["arg"]
        if (paket["sentetik"] is not True or paket["unite"] != unite or adim["arac"] != ad
                or not isinstance(arg, dict) or set(arg) != set(alanlar.split())):
            raise ValueError
        if "satirlar" in arg and (not isinstance(arg["satirlar"], list) or
                                  not all(isinstance(r, dict) for r in arg["satirlar"])):
            raise ValueError
    except (ValueError, KeyError, IndexError, TypeError):
        raise HTTPException(422, "Eğitim girdisi ders tanımına uymuyor.") from None
    return ad, arg, f"Ünite {unite} · adım {i+1} · {yol.name}"


def ozet(ad, veri):
    if ad == "veri_kalitesi":
        p = veri["profil"]
        return {"Satır": p["n"], "Tam tekrar payı": p["duplikat_oran"],
                "Okunabilir tarih payı": p["tarih_basari_oran"],
                "Konum çifti geçerli satır payı": p["koordinat_gecerli_oran"]}
    if ad == "ay_serisi":
        return {k: veri[k] for k in sorted(veri) if re.fullmatch(r"\d{4}-\d{2}", k)}
    if ad == "dagilim_olculeri":
        return {"Gözlem": veri["n"], "İlk çeyrek": veri["iqr"]["q1"],
                "Üçüncü çeyrek": veri["iqr"]["q3"], "Çeyrekler arası açıklık": veri["iqr"]["iqr"],
                "Medyan mutlak sapma": veri["mad"]}
    if ad == "pearson":
        return {"Gözlem": veri["n"], "Pearson r": veri["r"], "r²": veri["r_kare"]}
    if ad == "degerlendirme_did":
        return {"Müdahale öncesi": veri["mudahale"]["once"], "Müdahale sonrası": veri["mudahale"]["sonra"],
                "Kontrol öncesi": veri["kontrol"]["once"], "Kontrol sonrası": veri["kontrol"]["sonra"],
                "Farkların farkı": veri["did_etki"]}
    if ad == "wdd_testi":
        return {"Müdahale alanı farkı": veri["tedavi_etkisi"],
                "Tampon alan farkı": veri["yer_degistirme_etkisi"],
                "Birleşik fark": veri["wdd"], "Standart hata": veri["se"], "p değeri": veri["p"]}
    raise ValueError(ad)


def sayim_modeli(satirlar):
    from sinama.cekirdek.regresyon import poisson_regresyon
    from sinama.cekirdek.hatalar import VeriHatasi
    _, a, kaynak = paket_adimi(9, 0, "poisson_regresyon", "X y maruz_kalma degiskenler senaryolar")
    try:
        if (a["degiskenler"] != ["ticari_yogunluk_10", "ulasim_noktasi"]
                or a["senaryolar"] != [{"X":[i, 2], "maruz_kalma":1000} for i in (1, 2)]
                or len(satirlar) != 60
                or a["X"] != [[r[k] for k in a["degiskenler"]] for r in satirlar]
                or a["y"] != [r["olay_sayisi"] for r in satirlar]
                or a["maruz_kalma"] != [r["konut_sayisi"] for r in satirlar]):
            raise ValueError
        model = poisson_regresyon(**a)
    except (KeyError, ValueError, TypeError, VeriHatasi):
        raise HTTPException(422, "Sayım modeli ve karşılaştırma verileri doğrulanamadı.") from None
    model["kaynak"] = kaynak
    model["gozlenen"] = a["y"]
    return model


def egilimler(arac, ana, uyari):
    """Ünite 11’de sabit müdahale ve tampon alanlarla iki kontrolü karşılaştır."""
    aylar = [f"{y}-{a:02}" for y in (2024, 2025) for a in range(1, 13)]
    veri = {"aylar": aylar}

    def hesap(ad, arg):
        sonuc = arac(ad, arg)
        if not isinstance(sonuc, dict):
            raise HTTPException(422, "Aylık karşılaştırma hesaplanamadı.")
        uyari.extend(sonuc.get("uyarilar", []))
        return sonuc

    for kontrol in ("K", "K2"):
        b = kontrol == "K2"
        for i, bolge in enumerate(("M", kontrol)):
            _, arg, _ = paket_adimi(11, i, "ay_serisi", "satirlar", alternatif=b)
            rows = arg["satirlar"]
            if not rows or any(r.get("mahalle") != bolge or r.get("olay_turu") != "HIRSIZLIK"
                               or r.get("kanal") != "MEVCUT" for r in rows):
                raise HTTPException(422, "Seri kapsamı doğrulanamadı.")
            if bolge == "M":
                if b and rows != birincil:
                    raise HTTPException(422, "Müdahale alanı iki koşuda aynı olmalı.")
                birincil = rows
            seri = ozet("ay_serisi", hesap("ay_serisi", arg))
            if list(seri) != aylar or sum(seri.values()) != len(rows):
                raise HTTPException(422, "24 aylık gözlem dizisi eksik veya tutarsız.")
            veri[bolge] = list(seri.values())
        _, did, _ = paket_adimi(*DERS[16], alternatif=b)
        _, wdd, kaynak = paket_adimi(*DERS[23], alternatif=b)
        for alan, harf, ad in (("M", "t", "mudahale"), (kontrol, "k", "kontrol")):
            for donem, dizi in (("once", veri[alan][:12]), ("sonra", veri[alan][12:])):
                if not sum(dizi) == did[ad+"_"+donem] == wdd[harf+"_"+donem]:
                    raise HTTPException(422, "Aylık kayıtlar dönem toplamlarıyla uyuşmuyor.")
        if not b:
            tampon = {k:v for k,v in wdd.items() if k.startswith("yd")}
        elif tampon != {k:v for k,v in wdd.items() if k.startswith("yd")}:
            raise HTTPException(422, "Tampon sayımları iki koşuda aynı olmalı.")
        fark = hesap("degerlendirme_did", did)["did_etki"]
        sonuc = hesap("wdd_testi", wdd) if b else ana
        if fark != sonuc["tedavi_etkisi"]:
            raise HTTPException(422, "Dönem farkları doğrulanamadı.")
        veri["sonuc"+kontrol] = dict(kaynak=kaynak, olculer=ozet("wdd_testi", sonuc),
                                     once=did["kontrol_once"], sonra=did["kontrol_sonra"],
                                     m_once=did["mudahale_once"], m_sonra=did["mudahale_sonra"],
                                     ayni=veri["M"][:12] == veri[kontrol][:12])
    return veri


def proje_ozeti(satirlar):
    """Yalnızca Ünite 12'nin doğrulanmış toplu ölçülerini ve girdi izini döndür."""
    import hashlib
    from sinama.cekirdek.veri import tarih_coz, koordinat_al
    yillar = {y: {"mevcut": 0, "yeni": 0, "toplam": 0, "konum": 0} for y in range(2023, 2026)}
    kimlikler = set()
    for r in satirlar:
        tarih = tarih_coz(r.get("tarih"))
        kod = r.get("id")
        if (not tarih or tarih.year not in yillar or r.get("kanal") not in ("MEVCUT", "YENI")
                or r.get("olay_turu") != "HIRSIZLIK" or not isinstance(kod, str)
                or not kod.strip() or kod in kimlikler):
            raise HTTPException(422, "Proje verisinin tarihi, kapsamı veya kimliği tutarsız.")
        kimlikler.add(kod)
        yil = yillar[tarih.year]
        yil[r["kanal"].lower()] += 1
        yil["toplam"] += 1
        yil["konum"] += int(bool(koordinat_al(r)))
    if not all(y["toplam"] for y in yillar.values()):
        raise HTTPException(422, "Proje dönemlerinden biri eksik.")
    iz = json.dumps(satirlar, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    konum = sum(y["konum"] for y in yillar.values())
    return dict(yillar=yillar, konum=konum, konumsuz=len(satirlar)-konum,
                girdi_izi=hashlib.sha256(iz.encode("utf-8")).hexdigest())


def bagla(app, arac):
    from .izgara import izgara
    app.get("/api/egitim/izgara")(izgara)

    @app.get("/api/egitim/ders/{no}")
    def ders(no: int):
        ad, arg, kaynak = girdi(no)
        sonuc = arac(ad, arg)
        if not isinstance(sonuc, dict):
            return sonuc
        uyari = list(sonuc.get("uyarilar", []))
        if ad == "veri_kalitesi":
            uyari.extend(sonuc["profil"]["uyarilar"])
        # Yalnız bu önceden tanımlı sentetik örneğin sayım dizisi çizilir.
        gorsel = {"sayimlar": arg["degerler"]} if ad == "dagilim_olculeri" else {}
        if no == 24:
            gorsel["proje"] = proje_ozeti(arg["satirlar"])
        if no == 23:
            gorsel["egilim"] = egilimler(arac, sonuc, uyari)
        if no == 19:
            if (arg["x"], arg["y"]) != ("ticari_yogunluk_10", "olay_sayisi"):
                raise HTTPException(422, "Pearson değişkenleri değişmiş.")
            gorsel["model"] = sayim_modeli(arg["satirlar"])
        return {**gorsel, "kaynak": kaynak, "arac": ad, "olculer": ozet(ad, sonuc),
                "uyarilar": list(dict.fromkeys(map(str, uyari)))}
