"""Ünite 5 tarihli sentetik kayıtları için eşit dönem özeti."""
from collections import Counter
from datetime import date, datetime, timedelta

from fastapi import HTTPException
from sinama.cekirdek.istatistik import degisim_orani
from .ders import girdi


def zaman(bitis: date | None = None, gun: int = 14):
    if gun not in (7, 14, 28, 30, 31):
        raise HTTPException(422, "Desteklenmeyen dönem uzunluğu.")
    _, veri, kaynak = girdi(5)
    sayim = Counter()
    for r in veri["satirlar"]:
        try:
            if r["olay_turu"] != "HIRSIZLIK":
                raise ValueError
            sayim[datetime.strptime(r["tarih"], "%Y-%m-%d %H:%M:%S").date()] += 1
        except (KeyError, ValueError, TypeError):
            raise HTTPException(422, "Kaynakta geçersiz tarih veya olay türü var.") from None
    if not sayim:
        raise HTTPException(422, "Tarihli kayıt yok.")
    ilk, son = min(sayim), max(sayim)
    bitis = bitis or son
    if not ilk + timedelta(days=2*gun-1) <= bitis <= son:
        raise HTTPException(422, "İki tam dönem kaynak tarih aralığına sığmıyor.")

    def donem(bas):
        tarihler = [bas + timedelta(days=i) for i in range(gun)]
        return dict(bas=bas, son=tarihler[-1], toplam=sum(sayim[d] for d in tarihler),
                    gunler=[dict(tarih=d, adet=sayim.get(d)) for d in tarihler],
                    kayitsiz=[d for d in tarihler if d not in sayim])

    a = donem(bitis - timedelta(days=2*gun-1))
    b = donem(bitis - timedelta(days=gun-1))
    return dict(kaynak=kaynak, ilk=ilk, son=son, gun=gun, once=a, sonra=b,
                fark=b["toplam"]-a["toplam"], yuzde=degisim_orani(a["toplam"], b["toplam"]),
                uyari="Kayıt bulunmayan günlerde olay yaşanmadığı veya verinin eksik olduğu bu dosyadan anlaşılamaz."
                if a["kayitsiz"] or b["kayitsiz"] else
                "Her gün için kayıt var. Bu, bütün olayların kaydedildiğini kanıtlamaz.")
