import {isle,getir} from "./Ilerleme"
import {useState} from "react"

type Adim=[string,string,string,string]
type Alistirma={vaka:string;adimlar:Adim[];urun:string}

const dersler:Record<number,Alistirma>={
  1:{
    vaka:"Güneydere’de kayıtlar yükseldi. Birim amiri nedenini soruyor. Önce hangi sorunun mevcut verilerle yanıtlanabileceğini belirleyin.",
    adimlar:[
      ["Soru","İki eşit dönemde kaç hırsızlık kaydı oluştu?","Suç işleyenlerin amacı neydi?","Dönem toplamlarında kişilerin niyetine ilişkin gözlem bulunmuyor."],
      ["Gözlem birimi","Mahalle ve dönem başına kaydedilen olay sayısı","Her mahallede yaşayan kişi","Bu tabloda nüfus ve bireysel maruz kalma verisi yok."],
      ["İlk kontrol","İki dönemde de aynı kayıt tanımı kullanıldı mı?","Hangi önlem en etkili oldu?","Önlem hakkında sonuç çıkarmak için uygulama ve karşılaştırma bilgileri gerekir."]
    ],urun:"Araştırma sorusu"
  },
  6:{
    vaka:"Güneydere’de ikinci dönem sonunda yönetici, kesin bir neden açıklayabilmek için verinin yeterli olup olmadığını soruyor. Üç cümlelik yanıt hazırlayın.",
    adimlar:[
      ["Bulgu","Eşit süreli iki dönemde kayıt sayısı yükseldi.","Hırsızlık eğiliminin kalıcı biçimde arttığı kesinleşti.","İki toplam kalıcı eğilimi göstermeye yetmez."],
      ["Sınırlılık","Bildirim biçimindeki değişiklik de artışı açıklayabilir.","Bildirim davranışının değişmediği biliniyor.","Bildirim davranışını ölçen bir alan bulunmuyor."],
      ["Sonraki adım","Aynı dönemleri bildirim kanalına göre yeniden incelemeyi öneriyorum.","Uygulanan tedbirin etkisiz olduğu sonucuna vardım.","Tedbirin etkisi için başlangıç tarihi ve geçerli bir karşılaştırma gerekir."]
    ],urun:"Yönetici özeti"
  },
  7:{
    vaka:"İlçe kayıtlarındaki artışın bir bölümünün yeni başvuru kanalından kaynaklandığı ileri sürülüyor. Rakip hipotezlerle çalışın.",
    adimlar:[
      ["İlk hipotez","Karşılaştırılabilir kanallarda da kayıt sayısı arttı.","Durum bir şekilde kötüleşti.","Kötüleşmeyi sınamak için önce ölçülebilir bir değişken tanımlayın."],
      ["Rakip açıklama","Yeni kanal daha önce kayda girmeyen olayların bildirilmesini kolaylaştırdı.","Kayıt sayısı önceki döneme kıyasla yükseldi.","Gözlemi farklı sözcüklerle tekrarlamak ikinci bir açıklama sağlamaz."],
      ["Ayırıcı gözlem","Her iki dönemde açık olan kanalları ayrı karşılaştır.","Toplamı farklı bir grafikle sun.","Grafiğin görünümü değişse de kanal ayrımı için yeni bilgi gerekir."]
    ],urun:"Hipotez ve ayırıcı kontrol"
  },
  9:{
    vaka:"Taktik v02 vakasında 28 Mayıs gün sonu kesitini kullanın. E01–E04 çekirdekte, E06 açık incelemede. E08 alarm kaydına 30 Mayıs’ta erişildi.",
    adimlar:[
      ["İlk kesit","E01–E04 çekirdek grubunu koru.","E08’i geriye dönük olarak doğrulanmış olay say.","İlk kesitte henüz erişilmeyen kayıt, geçmiş kararı yeniden yazmak için kullanılamaz."],
      ["Açık aday","E06’yı ayrı işaretle ve dahil edildiği ikinci bir tablo hazırla.","E06 için belirsizliği kaldır ve otomatik birleştir.","Ayrı bir senaryo, üyelik belirsizliğinin sonuca etkisini gösterir."],
      ["Yeni kayıt","E08’in doğrulama durumunu yeni kesitte belgele.","Alarm kaydını tek başına kesinleşmiş hırsızlık kabul et.","Alarm ile doğrulanmış olay ayrı kayıt türleridir."]
    ],urun:"Örüntü değerlendirme kaydı"
  },
  10:{
    vaka:"Taktik v02 çekirdek olayları 1, 7, 14 ve 18 Mayıs günlerinde kaydedildi. Saatler sırasıyla 02.10, 02.35, 02.20 ve 02.50 idi.",
    adimlar:[
      ["Takvim aralıkları","6, 7 ve 4 gün","7, 8 ve 5 gün","Başlangıç gününü ayrıca eklemek iki tarih arasındaki süreyi uzatır."],
      ["Özet","Sıralanmış üç aralığın ortancası 6 gündür.","Ortanca 7 gündür.","Küçükten büyüğe sıralanan aralıkların ortasındaki değeri seçin."],
      ["Sınır","Saat farkları dahil edildiğinde süre değişebilir.","Takvim farkları tam olarak geçen saatleri de gösterir.","Günün hangi saatinde gerçekleştiği geçen süreyi etkiler."]
    ],urun:"Zaman özeti"
  },
  11:{
    vaka:"Taktik v02 örneğinde E01 ile E02’nin altı alanı karşılaştırılabiliyor. E01 ile E03 için yalnız iki alan biliniyor. İki çiftte de bilinen olumlu özellikler tamamen örtüşüyor.",
    adimlar:[
      ["Eksikler","Bilinmeyenleri karşılaştırmadan çıkar ve sayısını bildir.","Bilinmeyenleri sıfır kabul et.","Bilinmeyen özelliğin bulunmadığını gösteren bir gözlem yok."],
      ["Benzerlik","Her iki çift için de Jaccard değeri 1, ancak kapsamları farklı.","İki çiftin kanıt kapsamı eşit.","İki alan üzerinden uyum ile altı alan üzerinden uyum farklı bilgi kapsamına dayanır."],
      ["Yorum","Ortak özellikler hakkında hipotez kur, bağımsız kanıt ara.","Benzerliği aynı kişi olasılığı olarak raporla.","Jaccard özelliğe dayalı bir benzerlik ölçüsüdür. Kimlik olasılığı vermez."]
    ],urun:"Karşılaştırma notu"
  },
  12:{
    vaka:"Sınama Ünite 8’in sentetik konut örneğinde K01 için gün 0, 3 ve 28, K04 için gün 1 ve 12 kayıtlı. Yalnız bu iki konutta aynı hedefte 7 gün içindeki tekrar çiftlerini inceleyin.",
    adimlar:[
      ["İlk eşleşme","K01 için 0. ve 3. günler eşleşir.","K01 için 3. ve 28. günler de eşleşir.","İkinci çiftte belirlenen zaman eşiği aşılır."],
      ["İkinci hedef","K04’te iki kayıt var ancak bu pencereye uygun çift yok.","K04’te iki kayıt olması yeterli.","Kayıt günleri arasındaki fark seçilen eşiği aşar."],
      ["Kapsam","Ayrı konutlarda yakın tekrar için ek mesafe ölçüsü gerekir.","İki konut kodunun ardışık olması yakınlığı gösterir.","Kimlik kodlarının sırası coğrafi mesafeyi ölçmez."]
    ],urun:"Tekrar ölçütü"
  },
  14:{
    vaka:"Ünite 7’de bir kilometrekarelik sentetik alan 250 metre kenarlı karelere ayrılıyor. Noktaların bir bölümü hücre sınırına yakın.",
    adimlar:[
      ["Ölçek","Her yönde dört hücre kullan.","Tüm alanı dört hücre kabul et.","Her iki eksen de bir kilometredir. İki ekseni ayrı bölün."],
      ["Duyarlılık","Aynı olaylarla ızgara başlangıcını değiştirip karşılaştır.","En koyu sonucu veren ızgarayı seç.","Yalnız tek görünümü seçmek sınır etkisini gizleyebilir."],
      ["İddia","Yoğunluğu, alanı ve veri kapsamını birlikte sun.","En yoğun hücreyi kesin olarak en riskli yer ilan et.","Maruz kalma verisi olmadan kişi başına risk hesaplanamaz."]
    ],urun:"Harita yorum notu"
  },
  21:{
    vaka:"Aynı gözlem döneminde komşu bölgelerin değerlerini karşılaştıracaksınız. Bazı bölgeler yalnız köşede kesişiyor.",
    adimlar:[
      ["Komşuluk","Kenar paylaşan bölgeleri birincil tanım olarak önceden kaydet.","En güçlü sonucu veren tanımı sonradan birincil ilan et.","Tanımı sonuca göre seçmek doğrulayıcı yorumun gücünü azaltır."],
      ["Sağlamlık","Köşeyi paylaşanları da içeren ikinci tanımı karşılaştır.","Komşusu olmayan birimi gerekçesiz dışla.","Yalıtılmış bölgelerin işlenmesi analiz evrenini değiştirebilir."],
      ["Çoklu sınama","Yerel sınama sayısını ve hata denetimini belirt.","Her düşük p değerini ayrı kesin keşif olarak sun.","Çok sayıda bölgeyi sınamak tesadüfi işaretlerin sayısını artırabilir."]
    ],urun:"Mekânsal sınama planı"
  },
  22:{
    vaka:"Ünite 10’daki aylık veri için doğrulama Ocak 2024’te, son test Ocak 2025’te başlıyor. Tahmin modeliyle basit bir temel tahmini karşılaştırın.",
    adimlar:[
      ["Veri ayrımı","İlk model için Ocak 2024 öncesi gözlemleri kullan.","Bütün ayları karıştırıp rastgele ayır.","Gelecekteki gözlemlerin eğitim dönemine karışması gerçek kullanım koşullarını bozar."],
      ["Seçim","Model ve ayarları doğrulama dönemiyle seç.","Son testteki en iyi ayarları seç.","Son test dönemi bağımsız değerlendirme için ayrılmıştır."],
      ["Karşılaştırma","Aynı aylar ve aynı hata ölçüsüyle temel tahmini karşılaştır.","Yalnız başarılı ayları rapora al.","Kötü sonuçların çıkarılması performans tahminini değiştirir."]
    ],urun:"Tahmin değerlendirme planı"
  },
  15:{
    vaka:"Bir analist, bazı olayların aynı grupta incelenebileceğini düşünüyor. Bültenin kanıt sınırlarını belirleyin.",
    adimlar:[
      ["Başlık","Ortak özellik taşıyan olaylar için ön inceleme","Fail bağlantısı kesinleşti","Benzerlik tek başına fail bağlantısı kurmaz."],
      ["Dayanak","Seçim ölçütleri, istisnalar ve eksik alanlar ekte listelenmelidir.","Yalnız en benzer iki kaydı sunmak yeterlidir.","Karşı örneklerin dışlanması örüntünün olduğundan güçlü görünmesine yol açabilir."],
      ["İzleme","Yeni kayıtlar ve doğrulanan bilgilerle aday listesi tekrar incelenecek.","İlk liste kalıcı kabul edilecek.","Ön incelemenin hangi koşulda güncelleneceğini belirtin."]
    ],urun:"Bülten taslağı"
  },
  17:{
    vaka:"Yeni bir bölgede gelecek iki dönemi karşılaştıracak bir çalışma planlayın. Kayıtları henüz görmediniz.",
    adimlar:[
      ["Birincil ölçü","Gözlem günü başına kayıt sayısı","En belirgin farkı veren herhangi bir ölçü","Sonuç seçimi veriye göre değişirse doğrulayıcı yorum zayıflar."],
      ["Eksik günler","Kayıt sistemi kesintilerini eksik gözlem olarak işaretle.","Kayıtsız her günü sıfır olay kabul et.","Sistemin kapalı olduğu günde olay sayısı bilinmez."],
      ["Duyarlılık","Ortak kanallarla sınırlı analizi baştan tanımla ve iki sonucu da bildir.","Yalnız beklenen yöndeki sonucu sakla.","Sonuç seçerek raporlama bulguların değerlendirilmesini engeller."]
    ],urun:"Ön analiz planı"
  }
}

export default function Alistirma({no}:{no:number}){
  const ders=dersler[no]
  const [secimler,sec]=useState<Record<number,string>>({})
  if(!ders)return null
  const tamam=ders.adimlar.every(([,dogru],i)=>secimler[i]===dogru)
  return <div className="test">
    <h3>{ders.urun} · karar alıştırması</h3>
    <p>{ders.vaka}</p>
    {!Object.keys(secimler).length&&getir(no).secim&&<button onClick={()=>sec(getir(no).secim??{})}>Kararlarımı geri yükle</button>}
    {ders.adimlar.map(([baslik,dogru,yanlis,ipucu],i)=>{
      const yanit=secimler[i]
      const sirali=(no+i)%2?[yanlis,dogru]:[dogru,yanlis]
      return <fieldset key={i} className="my-4">
        <legend className="text-teal-200">{baslik}</legend>
        {sirali.map(x=><label key={x} className="flex items-start gap-2 cursor-pointer my-2">
          <input className="mt-1.5" type="radio" name={"secim"+i} checked={yanit===x}
            onChange={()=>{
              const yeni={...secimler,[i]:x}
              sec(yeni);isle(no,{secim:yeni,uygulama:ders.adimlar.every(([,d],j)=>yeni[j]===d)})
            }}/>{x}
        </label>)}
        {yanit&&<p role="status">{yanit===dogru?"Uygun seçim.":ipucu}</p>}
      </fieldset>
    })}
    {tamam&&<div className="uyari" role="status"><strong>{ders.urun} hazır</strong>
      {ders.adimlar.map(([baslik],i)=><p key={baslik}>{secimler[i]}</p>)}
      <small>Sentetik alıştırma · Bölüm {no} · Eğitim amaçlı örnek</small>
      <button className="mt-3" onClick={()=>{
        const metin=[ders.urun,"Sınama • Sentetik eğitim alıştırması • Bölüm "+no,ders.vaka,...ders.adimlar.map(([baslik],i)=>baslik+" — "+secimler[i])].join("\n\n")
        const link=document.createElement("a")
        link.href=URL.createObjectURL(new Blob(["\uFEFF",metin],{type:"text/plain;charset=utf-8"}))
        link.download="sinama-ders-"+no+".txt"
        link.click()
        setTimeout(()=>URL.revokeObjectURL(link.href),1000)
      }}>Çalışmayı indir</button>
    </div>}
    <button disabled={!Object.keys(secimler).length} onClick={()=>{sec({});isle(no,{secim:undefined,uygulama:false})}}>Seçimleri sıfırla</button>
  </div>
}
