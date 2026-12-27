import math
import os
import tempfile
import unittest
from unittest.mock import patch

try:
    from fastapi.testclient import TestClient
except ImportError:
    TestClient = None


@unittest.skipIf(TestClient is None, "FastAPI yok")
class EgitimTest(unittest.TestCase):
    def setUp(self):
        from uygulama.sunucu import uygulama_olustur
        self.enterContext(patch.dict(os.environ))
        kok = self.enterContext(tempfile.TemporaryDirectory())
        self.client = self.enterContext(TestClient(uygulama_olustur(kok, None)))
        self.url = "/api/egitim/hirsizlik"

    def test_donem(self):
        r = self.client.get(self.url).json()
        self.assertEqual((r["once"], r["sonra"], r["yuzde"]), (50, 62, 24))
        self.assertEqual(sum(x["fark"] for x in r["mahalleler"]), r["fark"])
        self.assertAlmostEqual(r["test"]["oran_orani"], 62/50)
        self.assertLess(r["test"]["ga_alt"], 1)
        self.assertGreater(r["test"]["ga_ust"], 1)
        ref = 2 * sum(math.comb(112, k) for k in range(51)) / 2**112
        self.assertAlmostEqual(r["test"]["p"], ref, places=5)

    def test_katki_ve_hizlar(self):
        from uygulama.egitim import katki
        from fastapi import HTTPException
        r = self.client.get(self.url, params={"bolge": "Kıyı"}).json()
        k = r["ilce"]
        self.assertEqual((r["fark"], k["artis"], k["azalis"], k["net"]), (-2, 14, -2, 12))
        self.assertEqual([x["bit"] for x in k["adimlar"]], [9, 14, 14, 12])
        self.assertEqual(r["hizlar"]["Kıyı"], r["test"])
        self.assertEqual(r["hizlar"]["Tümü"]["oran_orani"], 1.24)
        for m in r["hizlar"].values():
            self.assertLess(m["ga_alt"], m["oran_orani"])
            self.assertLess(m["oran_orani"], m["ga_ust"])
        rows = r["mahalleler"]
        rows[0]["fark"] += 1
        rows[1]["fark"] -= 1
        with self.assertRaises(HTTPException):
            katki(rows)

    def test_csv_deneme(self):
        rows = [[r["mahalle"], str(r["once"]), str(r["sonra"])]
                for r in self.client.get(self.url).json()["mahalleler"]]
        def gonder(s, b="Tümü"):
            return self.client.post("/api/egitim/donem", json={"satirlar": s}, params={"bolge": b})
        self.assertEqual(gonder(rows).json()["fark"], 12)
        rows[0][1] = "0"
        self.assertIsNone(gonder(rows, rows[0][0]).json()["yuzde"])
        for hatali in (rows[:-1], rows + rows, rows[1:]+rows[1:2], [None]+rows[1:]):
            self.assertEqual(gonder(hatali).status_code, 422)
        for n in ("", "-2", "1.5", "=2", "100000"):
            rows[0][1] = n
            self.assertEqual(gonder(rows).status_code, 422)
        self.assertEqual(self.client.get(self.url).json()["once"], 50)

    def test_zaman(self):
        def oku(d, n):
            return self.client.get("/api/egitim/zaman", params={"bitis": d, "gun": n})
        r = oku("2025-03-31", 31).json()
        self.assertEqual(r["sonra"]["toplam"], 188)
        self.assertEqual(r["once"]["son"], "2025-02-28")
        self.assertEqual(r["sonra"]["bas"], "2025-03-01")
        self.assertEqual(r["fark"], 188-r["once"]["toplam"])
        for bolum in ("once", "sonra"):
            self.assertEqual(len(r[bolum]["gunler"]), 31)
        self.assertEqual(oku("2024-03-07", 7).json()["once"]["son"], "2024-02-29")
        k = oku("2023-02-17", 7).json()["sonra"]
        self.assertIn("2023-02-17", k["kayitsiz"])
        self.assertIsNone(k["gunler"][-1]["adet"])
        self.assertEqual(oku("2023-01-14", 7).status_code, 200)
        for d, n in (("2023-01-13", 7), ("2026-01-01", 7), ("2024-01-01", 0),
                     ("2023-02-29", 14), ("0001-01-01", 31)):
            self.assertEqual(oku(d, n).status_code, 422)

    def test_bolge(self):
        for ad, fark in [("Çınar", 9), ("İstasyon", 5), ("Kıyı", -2), ("Yayla", 0)]:
            self.assertEqual(self.client.get(self.url, params={"bolge": ad}).json()["fark"], fark)
        self.assertEqual(self.client.get(self.url, params={"bolge": "yok"}).status_code, 422)


    def test_kaynaklar(self):
        import json
        from pathlib import Path
        from uygulama.okuma import KITAP, TAKTIK
        dizi = Path(__file__).resolve().parents[1]/"uygulama/web/src/ekranlar/bolumler.json"
        bolumler = json.loads(dizi.read_text(encoding="utf-8-sig"))
        self.assertEqual([x["no"] for x in bolumler], list(range(1, 25)))
        for kod in {x["kod"] for x in bolumler}:
            yanit = self.client.get("/api/egitim/okuma/"+kod)
            if not (KITAP / "html" if kod.startswith("s") else TAKTIK).is_dir():
                self.assertIn("Ders notları", yanit.text)
            self.assertEqual(yanit.status_code, 200)
            self.assertIn("<h1", yanit.text)
            self.assertNotIn("<script", yanit.text.lower())
            self.assertNotIn('src="../gorseller/', yanit.text)
            self.assertIn("sandbox", yanit.headers["content-security-policy"])
        for kod in ["s0", "t6", "s13", "s01", "dosya"]:
            self.assertEqual(self.client.get("/api/egitim/okuma/"+kod).status_code, 404)

    def test_dersler(self):
        from uygulama.okuma import KITAP
        if not (KITAP / "sentetik").exists():
            self.skipTest("Eğitim paketi yok")
        for no, alan, hedef in [(2,"Satır",10), (4,"Medyan mutlak sapma",1), (5,"2023-01",88),
                                (8,"Tam tekrar payı",0.1), (16,"Farkların farkı",-28),
                                (19,"Pearson r",0.4031), (20,"2023-02",112),
                                (23,"Birleşik fark",12),(24,"Satır",504)]:
            with self.subTest(no=no):
                rapor = self.client.get(f"/api/egitim/ders/{no}").json()
                self.assertEqual(rapor["olculer"][alan], hedef)
                self.assertNotIn("satirlar", rapor)
        self.assertEqual(self.client.get("/api/egitim/ders/999").status_code, 404)

    def test_izgara(self):
        url = "/api/egitim/izgara"
        r = self.client.get(url).json()
        self.assertEqual((r["toplam"], r["gecerli"], r["eksik"], r["dis"]), (80, 80, 0, 0))
        self.assertNotIn("olay_id", str(r))
        self.assertNotIn("dogu_m", str(r))
        for m, n in zip(r["haritalar"], [4, 2, 5], strict=True):
            self.assertEqual(len(m["satirlar"]), n)
            self.assertEqual(sum(map(sum, m["satirlar"])), 80)
        from uygulama.izgara import hucreler
        self.assertEqual(hucreler([(0,0), (500,500), (1000,1000)], 500, 0)["satirlar"],
                         [[0,2],[1,0]])
        with patch("uygulama.izgara.paket_adimi") as p:
            a = dict(orijin=[400000,4320000], kapsam=[1000,1000], hucre=250,
                     satirlar=[{}, dict(dogu_m=-1,kuzey_m=4320001)])
            p.return_value = None, a, "sentetik"
            r = self.client.get(url).json()
            self.assertEqual((r["eksik"], r["dis"], r["haritalar"]), (1, 1, []))

    def test_komsuluk(self):
        from uygulama.izgara import komsuluk
        veri = self.client.get("/api/egitim/izgara").json()
        k = veri["komsular"]
        self.assertEqual(len(k), 16)
        self.assertEqual(k[0]["kenar"]["indisler"], [1, 4])
        self.assertEqual(k[0]["tum"]["indisler"], [1, 4, 5])
        self.assertEqual(k[9]["kenar"]["toplam"], 9)
        self.assertEqual(k[9]["tum"]["ortalama"], 3)
        for i, satir in enumerate(k):
            for tur, grup in satir.items():
                self.assertNotIn(i, grup["indisler"])
                for j in grup["indisler"]:
                    self.assertIn(i, k[j][tur]["indisler"])
        self.assertIsNone(komsuluk([[0]])[0]["kenar"]["ortalama"])

    def test_sayim_modeli(self):
        from uygulama.ders import girdi, sayim_modeli
        from fastapi import HTTPException
        m = self.client.get("/api/egitim/ders/19").json()["model"]
        ticari = m["katsayilar"][1]
        for k, v in (("beta", .319460), ("carpan", 1.376384), ("alt", 1.285434), ("ust", 1.473770)):
            self.assertAlmostEqual(ticari[k], v, places=6)
        self.assertAlmostEqual(m["yayilim"], .756769, places=6)
        self.assertAlmostEqual(m["beklenen"][1]/m["beklenen"][0], ticari["carpan"])
        self.assertAlmostEqual(sum(m["uyum"]), sum(m["gozlenen"]), places=6)
        self.assertEqual(m["sd"], 57)
        self.assertEqual(len(m["artik"]), 60)
        rows = girdi(19)[1]["satirlar"]
        rows[0]["konut_sayisi"] += 1
        with self.assertRaises(HTTPException):
            sayim_modeli(rows)

    def test_poisson_offset(self):
        from sinama.cekirdek.regresyon import poisson_regresyon
        from sinama.cekirdek.hatalar import VeriHatasi
        # İki grup için analitik çözüm, grup sayım toplamı / toplam maruz kalma.
        x = [[0], [0], [1], [1]]
        y = [0, 6, 3, 9]
        e = [1, 2, 2, 1]
        r = poisson_regresyon(x, y, e, ["grup"], [{"X":[1],"maruz_kalma":v} for v in (1,2)])
        self.assertAlmostEqual(r["katsayilar"][1]["carpan"], 2)
        self.assertAlmostEqual(r["beklenen"][0], 4)
        self.assertAlmostEqual(r["beklenen"][1], 8)
        for a,b,c in ((x,y,[1,2,0,1]), (x,y,[1,2]), (x,[0]*4,e), (x,[1.5]*4,e),
                      (x,[-1]*4,e), ([[1]]*4,y,e), (x,y,[1,1,1,math.nan])):
            with self.assertRaises(VeriHatasi):
                poisson_regresyon(a,b,c,["grup"],[])

    def test_egilim(self):
        from uygulama import ders
        url = "/api/egitim/ders/23"
        r = self.client.get(url).json()
        e = r["egilim"]
        self.assertEqual(e["sonucK"]["olculer"], r["olculer"])
        self.assertEqual(len(e["aylar"]), 24)
        self.assertEqual(e["M"][:12], e["K"][:12])
        self.assertEqual(e["M"], e["K2"])
        self.assertEqual(sum(e["K"][12:]), 100)
        self.assertEqual(e["sonucK2"]["olculer"]["Birleşik fark"], 40)
        self.assertEqual(e["sonucK2"]["olculer"]["Müdahale alanı farkı"], 0)
        self.assertNotIn("satirlar", str(e))
        asil = ders.paket_adimi
        def bozuk(*args, **kwargs):
            ad, a, kaynak = asil(*args, **kwargs)
            if ad == "ay_serisi" and kwargs.get("alternatif"):
                a["satirlar"].pop()
            return ad, a, kaynak
        with patch("uygulama.ders.paket_adimi", side_effect=bozuk):
            self.assertEqual(self.client.get(url).status_code, 422)

    def test_proje_ozeti(self):
        from uygulama.ders import girdi, proje_ozeti
        from fastapi import HTTPException
        r = self.client.get("/api/egitim/ders/24").json()
        p = r["proje"]
        self.assertEqual((p["konum"], p["konumsuz"]), (501, 3))
        self.assertEqual(p["konum"]+p["konumsuz"], r["olculer"]["Satır"])
        self.assertEqual([y["mevcut"] for y in p["yillar"].values()], [144]*3)
        self.assertEqual(p["yillar"]["2025"]["yeni"], 72)
        self.assertEqual(p["yillar"]["2025"]["toplam"], 216)
        self.assertNotIn("E12-", str(r))
        rows = girdi(24)[1]["satirlar"]
        self.assertEqual(proje_ozeti(rows)["girdi_izi"], p["girdi_izi"])
        self.assertNotEqual(proje_ozeti(rows[1:])["girdi_izi"], p["girdi_izi"])
        for ek in ({}, rows[0], dict(rows[0], id="test", kanal="bilinmiyor")):
            with self.assertRaises(HTTPException):
                proje_ozeti(rows+[ek])

    def test_degismis_paket(self):
        import json
        from pathlib import Path
        with tempfile.TemporaryDirectory() as tmp, patch("uygulama.ders.KITAP", Path(tmp)):
            klasor = Path(tmp) / "sentetik"
            klasor.mkdir()
            adim = {"arac":"veri_kalitesi","arg":{"satirlar":[]}}
            paket = {"unite":2, "sentetik":False, "adimlar":[{}, {}, adim]}
            for tur in ["gercek","degisik_arac","ek_alan"]:
                if tur=="degisik_arac":
                    paket["sentetik"]=True
                    adim["arac"]="tanimsiz"
                if tur=="ek_alan":
                    adim["arac"]="veri_kalitesi"
                    adim["arg"]["dosya"]="harici"
                (klasor/"unite02.json").write_text(json.dumps(paket),encoding="utf8")
                self.assertEqual(self.client.get("/api/egitim/ders/2").status_code,422)
