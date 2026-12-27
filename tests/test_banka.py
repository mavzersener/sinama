"""Yerel veri aktarımının küçük, sentetik akış sınamaları."""
import tempfile
import unittest
import os
from unittest.mock import patch


class Banka(unittest.TestCase):
    def setUp(self):
        from fastapi.testclient import TestClient
        from uygulama.sunucu import uygulama_olustur
        self.enterContext(patch.dict(os.environ))
        root = self.enterContext(tempfile.TemporaryDirectory())
        self.c = self.enterContext(TestClient(uygulama_olustur(root,None)))
        self.c.headers["x-sinama"] = "banka"

    def aktar(self, satir, **args):
        r = self.c.post("/api/banka",params=dict(ad="ornek.csv", **args),content=satir.encode())
        self.assertEqual(r.status_code,200,r.text)
        return r.json()["id"]

    def sonuc(self, id, ilk="2023-06", son="2024-06"):
        return self.c.get("/api/banka/sonuc",params=dict(kimlik=id,sayfa=0,ilk=ilk,son=son))

    def test_gun(self):
        k = self.aktar("ds,y\n2023-06-02,33\n2024-06-21,52\nbilinmiyor,8")
        r = self.sonuc(k).json()
        self.assertEqual((r["once"],r["sonra"],r["fark"]),(33,52,19))
        self.assertEqual(sum(x["fark"] for x in r["satirlar"]),19)
        self.assertEqual(r["hizlar"]["Tümü"]["oran_orani"],1.5758)
        self.assertEqual(self.c.get("/api/banka").json()[0]["tablolar"][0]["dislanan"],1)
        self.assertEqual(self.sonuc(k, son="2023-05").status_code,422)

    def test_ay(self):
        k=self.aktar("z;w\n2024-02;29\n2024-03;31",esleme="0,1,1,0,2")
        r=self.sonuc(k,"2024-02","2024-03").json()
        self.assertEqual(r["hizlar"]["Tümü"]["oran_orani"],1)
        self.assertEqual(r["tur"],"Ay")

    def test_ozel(self):
        s="tarih;il;adet;not\n01.06.2023;ANKARA;30;ozelnot\n02.06.2024;Ankara;35;ozelnot\n02.06.2024;gizli;1;ozelnot"
        k=self.aktar(s)
        self.assertEqual(k,self.aktar(s))
        self.assertEqual(len(self.c.get("/api/banka").json()),1)
        r=self.sonuc(k)
        self.assertEqual(r.json()["belirsiz"],[0,1])
        self.assertEqual(r.json()["satirlar"][0]["mahalle"],"Ankara")
        for kelime in ("ozelnot","gizli"):
            self.assertNotIn(kelime,r.text)
        self.assertEqual(self.c.get("/api/banka",headers={"Origin":"https://example.com"}).status_code,403)
        self.assertEqual(self.sonuc("../x").status_code,404)

    def test_yillik(self):
        from uygulama.yillik import diziler, ozet
        t=diziler("A",[["IncidentType",2018,2019,2020,"Avg.",2021],["A",10,20,30,999,40]])[0]
        self.assertEqual(t["toplam"],100)
        r=ozet(t["aylar"],"2019","2021")
        self.assertEqual((r["ortalama"],r["ortanca"],r["sapma"],r["z"]),(20,20,10,2))
        self.assertEqual(r["fark"],20)
        r=ozet(t["aylar"],"2018","2019")
        self.assertIsNone(r["z"])
        self.assertEqual(len(r["seri"]),2)

    def test_yanit(self):
        k=self.aktar("Zaman damgası;bilgi\\n2023-06-03;özel\\n2024-06-04;özel".replace("\\n","\n"))
        self.assertEqual(self.sonuc(k).json()["once"],1)
        self.assertEqual(self.sonuc(k).json()["duyarlilik"][0],[1/30,1])
        self.assertEqual(self.c.get("/api/banka").json()[0]["tablolar"][0]["grup"],"Anket yanıtları")

    def test_sifir(self):
        k=self.aktar("ds,y\n2023-06,0\n2024-06,7")
        r=self.sonuc(k).json()
        self.assertIsNone(r["yuzde"])
        self.assertIsNone(r["hizlar"]["Tümü"]["oran_orani"])
