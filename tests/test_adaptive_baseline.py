"""Faz 0. Mevcut araç ve HTTP sözleşmelerini korur, yeni araç ve yollara izin verir."""
import ast
import hashlib
import json
from pathlib import Path
import sys
import unittest

KOK = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(KOK / "cekirdek"))

from sinama.arayuz.sunucu import ARACLAR  # noqa: E402
from sinama.bilim import hukum, sablon  # noqa: E402
from sinama.surec import kilit  # noqa: E402

TABAN = KOK / "KARARLAR" / "adaptive-baseline-v2.json"


def _islev_adi(islev):
    return f"{islev.__module__}.{islev.__qualname__}"


def arac_sozlesmeleri():
    """Her aracın şeması ve tam politikası. Bellek adresi yerine işlev adı kullanılır."""
    sonuc = {}
    for ad, kayit in sorted(ARACLAR.items()):
        politika = kayit["politika"]
        ham = json.dumps([kayit["sema"], politika], default=_islev_adi, ensure_ascii=False,
                         sort_keys=True, separators=(",", ":")).encode("utf-8")
        ozet = hashlib.sha256(ham).hexdigest()
        sonuc[ad] = [politika["sinif"], politika["gate"][0] if politika["gate"] else None,
                     ":".join(ozet[i:i + 8] for i in range(0, 64, 8))]
    return sonuc


def http_yollari():
    """Rehberli ve Atölye açık API yolları. FastAPI kurulu olmayan CI işinde de çalışır."""
    yollar = set()
    for dosya in ("sunucu.py", "atolye_sunucu.py"):
        agac = ast.parse((KOK / "uygulama" / dosya).read_text(encoding="utf-8"))
        for cagri in ast.walk(agac):
            if not isinstance(cagri, ast.Call) or not isinstance(cagri.func, ast.Attribute):
                continue
            if not cagri.args or not isinstance(cagri.args[0], ast.Constant):
                continue
            yol = cagri.args[0].value
            if not isinstance(yol, str) or not yol.startswith("/api/"):
                continue
            metot = cagri.func.attr
            if metot == "api_route":
                metotlar = next(ast.literal_eval(k.value) for k in cagri.keywords if k.arg == "methods")
            elif metot in ("get", "post", "put", "patch", "delete"):
                metotlar = [metot.upper()]
            else:
                continue
            yollar.update(f"{m} {yol}" for m in metotlar)
    return sorted(yollar)


class TestAdaptiveBaseline(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.taban = json.loads(TABAN.read_text(encoding="utf-8"))

    def test_arac_sozlesmeleri(self):
        mevcut = arac_sozlesmeleri()
        for ad, beklenen in self.taban["araclar"].items():
            with self.subTest(arac=ad):
                self.assertEqual(mevcut.get(ad), beklenen)

    def test_http_yollari(self):
        self.assertEqual(set(self.taban["http"]) - set(http_yollari()), set())

    def test_bilim_sozlesmesi(self):
        self.assertEqual(list(sablon.TURLER), self.taban["sorular"])
        self.assertEqual(list(kilit.AMACLAR), self.taban["amaclar"])
        self.assertEqual(list(hukum.KATEGORILER), self.taban["kategoriler"])
