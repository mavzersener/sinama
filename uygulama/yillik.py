"""Yıllık gösterge tablolarını ayrı zaman dizilerine dönüştürür."""
from statistics import mean, median, stdev

from sinama.cekirdek.istatistik import degisim_orani


def yil(v):
    if isinstance(v,(float,int)) and 1900 <= v <= 2100 and v==int(v):
        return str(int(v))
    s=str(v).strip()
    return s if s.isdigit() and len(s)==4 and 1900<=int(s)<=2100 else None


def seri(ad, ciftler, tur, notu):
    sayilar = {}
    eksik = 0
    for y,n in ciftler:
        if not y:
            continue
        if not isinstance(n,(int,float)) or not 0<=n<=1000000000 or n!=int(n):
            eksik += 1
            continue
        if y in sayilar:
            raise ValueError("Aynı dizide iki yıl etiketi eşleşti.")
        sayilar[y] = {"n":int(n)}
    return dict(ad=ad, satir=len(sayilar)+eksik, dislanan=eksik,
                toplam=sum(x["n"] for x in sayilar.values()), aylar=sayilar,
                gunluk=False, il=False, tarih="Yıl", sayim="Yıllık sayı",
                baslik=1, yillik=True, grup=tur, notu=notu,
                sorun="" if len(sayilar)>=2 else "En az iki geçerli yıl gerekli.")


def diziler(isim, a):
    if not a or not a[0]:
        return []
    ilk=str(a[0][0]).strip()
    baslik = "Olay türleri"
    if ilk=="IncidentType":
        alan = [(i,yil(x)) for i,x in enumerate(a[0]) if yil(x)]
        if len(alan)<2:
            return []
        notu="Taktik çalışma tablosu. Kayıtların yeri, kapsamı ve saha kaynağı doğrulanmadı. Çağrı ve hizmet satırları da bulunur."
        return [seri(str(r[0])[:90], [(y,r[i]) for i,y in alan],baslik,notu) for r in a[1:] if r[0]]
    if ilk=="Yıl" and list(a[0][1:])==["Afrika","Amerika","Asya","Avrupa","Okyanusya","Dünya"]:
        notu="Kadın cinayetleri · Kıta tablosu. Dünya toplamı kıta değerlerinden ayrı tutulur. Diğer sayfanın kapsamıyla eşitliği doğrulanmadı."
        return [seri(isim+" · "+a[0][i], [(yil(r[0]),r[i]) for r in a[1:]],"Kadın cinayetleri",notu) for i in (6,1,2,3,4,5)]
    if ilk.startswith("Kadın ve Erkek Cinayetleri") and len(a)>2 and a[1][0]=="Yıl":
        return [seri(isim+" · "+str(a[1][i]), [(yil(r[0]),r[i]) for r in a[2:]],"Cinayet sayıları",
                     "Kaynağın kadın ve erkek cinayetleri tablosu. Kıta tablosuyla birleştirilmez.") for i in (1,2,3)]
    if ilk.startswith("Kadın Cinayetleri Sayıları") and len(a)>2 and a[1][0]=="Ülke Adı":
        alan=[(i,yil(x)) for i,x in enumerate(a[1]) if yil(x)]
        return [seri(isim+" · "+str(r[0])[:60],[(y,r[i]) for i,y in alan],"Kadın cinayetleri",
                     "Ülke tablosu. Eksik yıllar sıfır sayılmaz. Tanımların ülkeler arasında eşitliği doğrulanmadı.") for r in a[2:] if r[0]]
    return []


def ozet(aylar,ilk,son):
    dizi=sorted((y,v["n"]) for y,v in aylar.items() if y<=son)
    once=aylar[ilk]["n"]
    sonra=aylar[son]["n"]
    baz=[n for _,n in dizi[:-1]]
    ort=mean(baz)
    sapma=stdev(baz) if len(baz)>1 else None
    return dict(tur="Yıl",once=once,sonra=sonra,fark=sonra-once,yuzde=degisim_orani(once,sonra),
                seri=dizi,ortalama=ort,ortanca=median(baz),sapma=sapma,
                z=(sonra-ort)/sapma if sapma else None,
                farklar=[(a+" → "+b,y-x) for (a,x),(b,y) in zip(dizi,dizi[1:])])
