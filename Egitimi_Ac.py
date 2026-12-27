"""Sınama eğitimini yerel ve ayrı bir çalışma köküyle açar."""
import json
import os
from pathlib import Path
import subprocess
import sys
import time
import urllib.request
import webbrowser

KOK = Path(__file__).resolve().parent
ADRES = "http://127.0.0.1:8824"
VERI = Path(os.environ["LOCALAPPDATA"]) / "SinamaEgitim"


def hazir():
    try:
        istemci = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        with istemci.open(ADRES + "/api/saglik", timeout=2) as yanit:
            saglik = json.load(yanit)
        if Path(saglik["veri_koku"]).resolve() != VERI.resolve():
            return False
        with istemci.open(ADRES + "/api/egitim/hirsizlik", timeout=2) as yanit:
            return json.load(yanit)["kaynak"].startswith("Güneydere")
    except (OSError, ValueError, KeyError):
        return False


def main():
    if not hazir():
        if not (KOK / "uygulama/atolye/dist/index.html").is_file():
            raise SystemExit("Önce uygulama/atolye dizininde npm.cmd run build çalıştırın.")
        if not (KOK / "uygulama/web/dist/index.html").is_file():
            raise SystemExit("Önce uygulama/web dizininde npm.cmd run build çalıştırın.")
        sunucu = subprocess.Popen(
            [sys.executable, "-X", "utf8", "-m", "uygulama", "--port", "8824",
             "--dil-modeli", "yok", "--veri-koku", str(VERI)], cwd=KOK,
            creationflags=subprocess.CREATE_NO_WINDOW)
        for _ in range(30):
            if hazir():
                break
            if sunucu.poll() is not None:
                raise SystemExit("Başlatılamadı. 8824 bağlantı noktasını ve Python kurulumunu kontrol edin.")
            time.sleep(0.5)
        else:
            raise SystemExit("Sınama belirtilen sürede hazır olmadı.")
    hedef = ADRES + ("/#/kitap?banka=1" if "--banka" in sys.argv else "/atolye/?ekran=banka")
    print(hedef)
    if "--kontrol" not in sys.argv:
        webbrowser.open(hedef)


if __name__ == "__main__":
    main()
