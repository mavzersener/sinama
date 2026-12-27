"""Poisson modeli için kapalı biçimli iki grup çözümü ve girdi sınırları."""
import math
from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from sinama.cekirdek.regresyon import poisson_regresyon, VeriHatasi


class PoissonTest(unittest.TestCase):
    def model(self, **degisiklik):
        # Grup hızları 6/3 ve 12/3. Serbestlik derecesi 4 - 2.
        veri = dict(X=[[0], [0], [1], [1]], y=[1, 5, 5, 7],
                    maruz_kalma=[1, 2, 1, 2], degiskenler=["grup"],
                    senaryolar=[{"X": [0], "maruz_kalma": 3},
                                {"X": [1], "maruz_kalma": 3}])
        return poisson_regresyon(**{**veri, **degisiklik})

    def test_iki_grup(self):
        r = self.model()
        self.assertEqual(r["sd"], 2)
        for alan, beklenen in [("uyum", [2, 4, 4, 8]), ("beklenen", [6, 12])]:
            self.assertEqual(len(r[alan]), len(beklenen))
            for a, b in zip(r[alan], beklenen):
                self.assertAlmostEqual(a, b)
        self.assertAlmostEqual(r["yayilim"], (1/2 + 1/4 + 1/4 + 1/8)/2)
        self.assertEqual([k["ad"] for k in r["katsayilar"]], ["sabit", "grup"])
        for k, varyans in zip(r["katsayilar"], [1/6, 1/6 + 1/12]):
            self.assertAlmostEqual(k["carpan"], 2)
            self.assertAlmostEqual(k["beta"], math.log(2))
            self.assertAlmostEqual(k["se"], math.sqrt(varyans))
            self.assertLess(k["alt"], 2)
            self.assertGreater(k["ust"], 2)

    def test_uygunsuz_girdi(self):
        for degisiklik in [dict(y=[0]*4), dict(y=[1.25, 2, 3, 4]), dict(y=[-1, 2, 3, 4]),
                           dict(maruz_kalma=[1, 0, 1, 2]), dict(maruz_kalma=[1]),
                           dict(senaryolar=None), dict(degiskenler=None),
                           dict(X=[[1]]*4), dict(X=[[0],[1]], y=[1,2], maruz_kalma=[1,1])]:
            with self.subTest(girdi=degisiklik), self.assertRaises(VeriHatasi):
                self.model(**degisiklik)

    def test_senaryo_sinirlari(self):
        for x, t in [([], 1), ([1], 0), ([1], -1), ([True], 1), ([math.nan], 2),
                     ([1], math.inf), ([2000], 1), ([-2000], 1)]:
            with self.subTest(x=x, t=t), self.assertRaises(VeriHatasi):
                self.model(senaryolar=[{"X": x, "maruz_kalma": t}])
