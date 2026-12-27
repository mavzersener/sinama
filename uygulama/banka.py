"""Yerel çalışma kitabı ve CSV aktarımı. Ham satırlar diske yazılmaz."""
import calendar
import csv
import hashlib
import io
import json
import math
import re
import threading
import unicodedata
import zipfile
from collections import Counter
from datetime import date, datetime
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Request
from starlette.concurrency import run_in_threadpool

from .egitim import karsilastir

SINIR = 80 * 1024 * 1024
KILIT = threading.Lock()
UZANTILAR = {".xls", ".xlsx", ".xlsm", ".xlsb", ".csv"}


def sade(x):
    return re.sub("[^a-z0-9]", "", unicodedata.normalize("NFKD", str(x).lower().replace("ı", "i")))


ILLER = {sade(i): i for i in (
    "Adana Adıyaman Afyonkarahisar Ağrı Amasya Ankara Antalya Artvin Aydın Balıkesir Bilecik Bingöl "
    "Bitlis Bolu Burdur Bursa Çanakkale Çankırı Çorum Denizli Diyarbakır Edirne Elazığ Erzincan "
    "Erzurum Eskişehir Gaziantep Giresun Gümüşhane Hakkari Hatay Isparta Mersin İstanbul İzmir Kars "
    "Kastamonu Kayseri Kırklareli Kırşehir Kocaeli Konya Kütahya Malatya Manisa Kahramanmaraş Mardin "
    "Muğla Muş Nevşehir Niğde Ordu Rize Sakarya Samsun Siirt Sinop Sivas Tekirdağ Tokat Trabzon "
    "Tunceli Şanlıurfa Uşak Van Yozgat Zonguldak Aksaray Bayburt Karaman Kırıkkale Batman Şırnak "
    "Bartın Ardahan Iğdır Yalova Karabük Kilis Osmaniye Düzce").split()}


def tarih(v):
    if isinstance(v, datetime):
        return v.date()
    if isinstance(v, date):
        return v
    s = str(v).strip()
    try:
        if re.fullmatch(r"\d{4}-\d{2}", s):
            date.fromisoformat(s+"-01")
            return s
        if re.match(r"^\d{4}[-/]\d{2}[-/]\d{2}(?:$|[ T])", s):
            return date.fromisoformat(s[:10].replace("/", "-"))
        if re.match(r"^\d{1,2}[./-]\d{1,2}[./-]\d{4}(?:$| )", s):
            return datetime.strptime(re.sub("[/-]", ".", s.split()[0]), "%d.%m.%Y").date()
    except ValueError:
        pass
    return None


def sayfa(ad, satirlar, esleme=None):
    bilgi = dict(ad=ad, satir=0, dislanan=0, toplam=0, aylar={}, gunluk=False, il=False,
                 tarih="", sayim="", baslik=0, sorun="")
    for no, r in enumerate(satirlar, 1):
        if no > 1000000:
            raise ValueError("Satır sınırı")
        if not any(str(x).strip() for x in r if x is not None):
            continue
        if not bilgi["baslik"]:
            isimler = list(map(sade, r))
            def bul(*adlar):
                return next((isimler.index(k) for k in adlar if k in isimler), None)
            if esleme:
                if no != esleme[0]:
                    continue
                t, il, y = [v-1 if v else None for v in esleme[1:]]
                if t is None or any(x >= len(r) for x in (t, il, y) if x is not None):
                    raise ValueError("Geçersiz sütun")
            else:
                t = bul("tarih1", "tarih", "olaytarihi", "ds", "date", "timestamp", "zamandamgasi", "aylar", "tarih2", "tarihsaat")
                if t is None or no > 10:
                    bilgi["satir"] += 1
                    continue
                il = bul("il", "olayili", "ili", "province")
                y = bul("y", "kayitsayisi", "suphelisayisi", "adet", "sayim", "olaysayisi", "count")
            if sade(r[t])=="zamandamgasi":
                bilgi.update(grup="Anket yanıtları",notu="Anketin doldurulma tarihi kullanılır. Gösterge yanıt sayısıdır. Suç veya mağdur sayısı olarak yorumlanamaz.")
            if sade(r[t])=="timestamp":
                bilgi.update(grup="Hareket örnekleri",notu="İşlem veya iletişim satırları sayılır. Gerçek olay niteliği doğrulanmadı. Kayıtlar tek başına suç kanıtı oluşturmaz.")
            bilgi.update(baslik=no, satir=0, il=il is not None, tarih=str(r[t])[:45],
                         sayim=str(r[y])[:45] if y is not None else "Satır")
            continue
        bilgi["satir"] += 1
        try:
            d = tarih(r[t])
            v = float(r[y]) if y is not None else 1
            if d is None or not math.isfinite(v) or not v.is_integer() or not 0 <= v <= 1000000:
                raise ValueError
            yer = ILLER.get(sade(r[il]), "İl belirsiz") if il is not None else None
        except (IndexError, ValueError, TypeError):
            bilgi["dislanan"] += 1
            continue
        gunluk = isinstance(d, date)
        if bilgi["aylar"] and gunluk != bilgi["gunluk"]:
            bilgi["sorun"] = "Günlük ve aylık tarihler aynı sütunda karışık."
        bilgi["gunluk"] = gunluk
        ay = d.isoformat()[:7] if gunluk else d
        a = bilgi["aylar"].setdefault(ay, dict(n=0, il=Counter(), gun=Counter()))
        a["n"] += int(v)
        if yer:
            a["il"][yer] += int(v)
        if gunluk:
            a["gun"][str(d.day)] += int(v)
        bilgi["toplam"] += int(v)
    if not bilgi["baslik"]:
        bilgi["sorun"] = "Tarih sütunu tanınmadı. Uygunsa elle eşleyin."
    elif len(bilgi["aylar"]) < 2:
        bilgi["sorun"] = "En az iki farklı ayda geçerli sayım gerekli."
    return bilgi


def oku(ad, ham, elle=None):
    uz = Path(ad).suffix.lower()
    if uz not in UZANTILAR or not ham or len(ham) > SINIR:
        raise ValueError("Boyut veya biçim")
    tablolar = []
    def ekle(isim, rows):
        if elle and elle[0] != len(tablolar):
            tablolar.append(None)
        else:
            tablolar.append(sayfa(isim, rows, elle[1:] if elle else None))
    if uz == ".csv" or (uz == ".xls" and b"\t" in ham[:300] and b"\0" not in ham[:300]):
        try:
            metin = ham.decode("utf-16" if ham.startswith((b"\xff\xfe", b"\xfe\xff")) else "utf-8-sig")
        except UnicodeDecodeError:
            metin = ham.decode("cp1254")
        ilk = metin.splitlines()[0]
        ayir = max(",;\t|", key=ilk.count)
        ekle("CSV" if uz == ".csv" else "Sekmeli metin", csv.reader(io.StringIO(metin), delimiter=ayir, strict=True))
    else:
        from python_calamine import CalamineWorkbook
        if ham.startswith(b"PK"):
            with zipfile.ZipFile(io.BytesIO(ham)) as z:
                if sum(v.file_size for v in z.infolist()) > 450*1024**2:
                    raise ValueError("Açılmış boyut")
        with CalamineWorkbook.from_filelike(io.BytesIO(ham)) as w:
            for i, isim in enumerate(w.sheet_names):
                if elle and elle[0] != i:
                    tablolar.append(None)
                    continue
                s = w.get_sheet_by_index(i)
                if s.height * s.width > 12000000:
                    raise ValueError("Boyut")
                if not elle and 0<s.height<=300 and s.width<=100:
                    from .yillik import diziler
                    satirlar = list(s.iter_rows())
                    seriler = diziler(isim, satirlar)
                    if seriler:
                        tablolar.extend(seriler)
                        continue
                    ekle(isim, satirlar)
                else:
                    ekle(isim, s.iter_rows() if s.height else [])
    if elle:
        if elle[0] >= len(tablolar) or not tablolar[elle[0]]["baslik"]:
            raise ValueError("Başlık")
        tablolar = [tablolar[elle[0]]]
    if not tablolar:
        raise ValueError("Boş")
    kimlik = hashlib.sha256(ham+str(elle).encode()).hexdigest()
    return dict(id=kimlik, ad=ad, tablolar=tablolar, elle=elle)


def sakla(dizin, ad, ham, elle=None, grup=None):
    with KILIT:
        veri = oku(ad, ham, elle)
        dizin.mkdir(exist_ok=True, parents=True)
        hedef = dizin/(veri["id"]+".json")
        gecici = dizin/(uuid4().hex+".tmp")
        if hedef.exists():
            eski = json.loads(hedef.read_text(encoding="utf8"))
            veri["ad"] = eski["ad"]
            veri["diger"] = sorted((set(eski.get("diger",[])) | {ad}) - {eski["ad"]})
            grup=grup or eski.get("grup")
        if grup:
            veri["grup"]=grup
        gecici.write_text(json.dumps(veri, ensure_ascii=False), encoding="utf8")
        gecici.replace(hedef)
        return veri["id"]


def liste(dizin):
    sonuc = []
    for f in dizin.glob("*.json"):
        v = json.loads(f.read_text(encoding="utf8"))
        for t in v["tablolar"]:
            if not t["sorun"]:
                sayilar = sorted((k,a["n"]) for k,a in t["aylar"].items())
                t["iz"] = hashlib.sha256(json.dumps(sayilar).encode()).hexdigest()
            t["aylar"] = sorted(t["aylar"])
        sonuc.append(v)
    return sorted(sonuc, key=lambda v: (-max(t["satir"] for t in v["tablolar"]), v["ad"]))

def analiz(t, ilk, son):
    aylar = t["aylar"]
    if t["sorun"] or ilk >= son or ilk not in aylar or son not in aylar:
        raise HTTPException(422, "Önceki ve sonraki ayı tarih sırasıyla seçin.")
    if t.get("yillik"):
        from .yillik import ozet
        return ozet(aylar,ilk,son)
    a, b = aylar[ilk], aylar[son]
    gun = [calendar.monthrange(*map(int, ay.split("-")))[1] for ay in (ilk, son)]
    if a["n"]+b["n"] > 2000000:
        raise HTTPException(422, "İki ayın toplamı iki milyon sınırını geçiyor. Kayıtlar kesilmedi.")
    satirlar = []

    def ekle(ad, x, y):
        satirlar.append(dict(mahalle=ad, once=x, sonra=y, fark=y-x))

    tur = "Ay"
    if t["il"] and (set(a["il"]) | set(b["il"])) - {"İl belirsiz"}:
        tur = "İl"
        x, y = a["il"], b["il"]
        ortak = [k for k in x.keys() & y.keys() if k != "İl belirsiz" and min(x[k], y[k]) >= 10]
        sec = sorted(ortak, key=lambda k: (-abs(y[k]-x[k]), k))[:6]
        for k in sec:
            ekle(k, x[k], y[k])
        if (x.keys() | y.keys()) - set(sec):
            ekle("Diğer iller", a["n"]-sum(x[k] for k in sec), b["n"]-sum(y[k] for k in sec))
    elif t["gunluk"]:
        tur = "Gün aralığı"
        for l, r in ((1,7), (8,14), (15,21), (22,31)):
            def parcala(s):
                return sum(n for k,n in s["gun"].items() if l <= int(k) <= r)
            ekle(f"{l}–{r}" if r < 31 else "22–ay sonu", parcala(a), parcala(b))
    else:
        ekle("Aylık toplam", a["n"], b["n"])
    if sum(s["once"] for s in satirlar)!=a["n"] or sum(s["sonra"] for s in satirlar)!=b["n"]:
        raise HTTPException(422, "Alt toplamlar uyuşmuyor.")
    from sinama.cekirdek.iliski import iki_poisson_orani
    v = karsilastir(satirlar, deneme=True)
    if t.get("grup") in ("Anket yanıtları","Hareket örnekleri") or t["ad"]=="Linear Regression":
        return dict(once=a["n"],sonra=b["n"],fark=v["fark"],yuzde=v["yuzde"],gun=gun,
                    kapsam=[len(a["gun"]),len(b["gun"])],tur=tur,satirlar=satirlar,hizlar={},
                    seri=[[k,aylar[k]["n"]] for k in sorted(aylar) if ilk<=k<=son],belirsiz=[0,0],
                    duyarlilik=[[z["n"]/g,z["n"]/len(z["gun"]) if z["gun"] else None]
                                for z,g in zip((a,b),gun)])
    for s in [dict(mahalle="Tümü", once=a["n"], sonra=b["n"])] + satirlar:
        etki = gun
        if tur == "Gün aralığı" and s["mahalle"] != "Tümü":
            etki = [g-21 for g in gun] if s["mahalle"].startswith("22") else [7,7]
        v["hizlar"][s["mahalle"]] = iki_poisson_orani(s["sonra"], etki[1], s["once"], etki[0])
    return dict(once=a["n"], sonra=b["n"], fark=v["fark"], yuzde=v["yuzde"], gun=gun,
                kapsam=[len(a["gun"]), len(b["gun"])], tur=tur, satirlar=satirlar,
                hizlar=v["hizlar"], seri=[[k,aylar[k]["n"]] for k in sorted(aylar) if ilk<=k<=son],
                belirsiz=[r["il"].get("İl belirsiz",0) for r in (a,b)])


def bagla(app, kok):
    dizin = Path(kok)/"banka"

    def izin(request: Request):
        h = request.headers
        if (request.url.hostname not in {"localhost","127.0.0.1","testserver"}
                or h.get("x-sinama") != "banka"
                or h.get("origin",str(request.base_url).rstrip("/")) != str(request.base_url).rstrip("/")):
            raise HTTPException(403, "Yerel uygulamadan açın.")

    api = APIRouter(prefix="/api/banka", dependencies=[Depends(izin)])

    @api.get("/testler")
    def testler():
        from sinama.arayuz.ortak import ARACLAR
        p=Path(kok)/"atolye_test_ozeti.json"
        kayit={r["ad"]:r for r in json.loads(p.read_text(encoding="utf8"))} if p.is_file() else {}
        return [dict(kayit.get(k,dict(ad=k,durum="Test yok",kaynak="",notu="")),aciklama=v["aciklama"])
                for k,v in sorted(ARACLAR.items())]

    @api.get("")
    def katalog():
        return liste(dizin)

    @api.post("")
    async def aktar(request: Request, ad: str, esleme: str = ""):
        if not ad or len(ad)>240 or any(c in ad for c in "/\\\0"):
            raise HTTPException(422, "Dosya adı geçersiz.")
        elle = None
        if esleme:
            if not re.fullmatch(r"\d{1,5}(,\d{1,5}){4}", esleme):
                raise HTTPException(422, "Eşlemeyi kontrol edin.")
            elle = list(map(int,esleme.split(",")))
            secim = [x for x in elle[2:] if x]
            if not elle[1] or not elle[2] or len(secim)!=len(set(secim)):
                raise HTTPException(422, "Sütunlar ayrı olmalı.")
        ham = bytearray()
        async for parca in request.stream():
            if len(ham)+len(parca)>SINIR:
                raise HTTPException(413, "Dosya 80 MB sınırını aşıyor.")
            ham.extend(parca)
        try:
            return {"id": await run_in_threadpool(sakla,dizin,ad,bytes(ham),elle)}
        except ImportError:
            raise HTTPException(503, "Excel okuyucusu eksik. Uygulama gereksinimlerini kurun.") from None
        except Exception:
            raise HTTPException(422, "Dosya okunamadı. Biçimi, boyutu ve alan eşlemesini denetleyin.") from None

    @api.get("/sonuc")
    def sonuc(kimlik: str, sayfa: int, ilk: str, son: str):
        if not re.fullmatch("[a-f0-9]{64}",kimlik):
            raise HTTPException(404, "Kaynak yok.")
        yol = dizin/(kimlik+".json")
        if not yol.is_file():
            raise HTTPException(404,"Kaynak bulunamadı.")
        v = json.loads(yol.read_text(encoding="utf8"))
        if not 0 <= sayfa < len(v["tablolar"]):
            raise HTTPException(404, "Sayfa yok.")
        return analiz(v["tablolar"][sayfa], ilk, son)

    app.include_router(api)
