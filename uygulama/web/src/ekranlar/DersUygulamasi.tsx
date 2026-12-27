import ProjeTeslim,{type Proje} from "./ProjeTeslim"
import Egilim,{type Diziler,type Kontrol} from "./Egilim"
import SayimModeli,{type Model} from "./SayimModeli"
import {DersGorsel} from "./GorselSonuc"
import {isle} from "./Ilerleme"
import {useState} from "react"

const uygulamalar:Record<number,[string,string]>={
  2:["Veri kalitesini incele","Tam tekrarı ve okunamayan tarihleri ayrı değerlendir. Konum alanları bu örnekte yok. Hiçbir kayıt silinmedi."],
  4:["Dağılımı özetle","Çubukların yüksekliği günlük kayıt sayısını gösterir. Yüksek görünen bir değeri veri hatası olduğunu doğrulamadan çıkarmayın."],
  5:["Ayları karşılaştır","Kayıt ayları farklı uzunluktadır. Tablo adetleri gösterir. Kayıt bulunmayan aylar otomatik olarak sıfır kabul edilmez."],
  8:["Kayıtları denetle","Eş satırları doğrulamadan silme. Tarih uygunluğu ve konum uygunluğu farklı sorulara karşılık gelir. Konum alanı bulunmayan bu veri harita için kullanılamaz."],
  16:["Müdahale ve kontrolü karşılaştır","Her alanda son sayıdan önceki sayıyı çıkar. Müdahale alanının farkından kontrol alanının farkını çıkar. Eşzamanlı değişimler ve alanların önceki eğilimleri incelenmeden nedensel sonuç çıkarma."],
  19:["Korelasyonu ve sayım modelini incele","Ticari yoğunluk ile olay sayısını karşılaştır. Bu iki değişkenli ön inceleme konut sayısını kontrol etmez. Regresyon sonuçlarıyla karıştırma."],
  20:["Aylık seriyi incele","Dönemleri aynı takvim aylarında karşılaştır. Gözlenen serideki değişimin veri toplama yönteminden kaynaklanıp kaynaklanmadığını kontrol et."],
  23:["Tampon alanı hesaba kat","Müdahale ve tampon alanlarını kendi kontrolleriyle karşılaştır. Farkların zıt işaretli olması mümkündür. Bu desen tek başına suçun yer değiştirdiğini kanıtlamaz."],
  24:["Proje verisini denetle","Analize alınan satırları ve haritada gösterilebilecek kayıtları ayrı raporla. Eksik konumları varsayılan tek bir noktaya yerleştirme."]
}
type Rapor={proje?:Proje;egilim?:Diziler;model?:Model;sayimlar?:number[];kaynak:string;arac:string;olculer:Record<string,number>;uyarilar:string[]}

export default function DersUygulamasi({no}:{no:number}){
  const [rapor,yaz]=useState<Rapor>()
  const [mesaj,bildir]=useState("")
  const [bekle,kilitle]=useState(false)
  const [kontrol,sec]=useState<Kontrol>("K")
  const tablo=rapor?.egilim&&kontrol==="K2"?rapor.egilim.sonucK2:rapor
  if(!uygulamalar[no])return null
  const [ad,aciklama]=uygulamalar[no]
  async function calistir(){
    sec('K');kilitle(true);bildir("");yaz(undefined)
    try{
      const r=await fetch("/api/egitim/ders/"+no)
      if(!r.ok)throw Error()
      const veri=await r.json()
      if((no===24&&!veri.proje)||!veri.olculer||(no===23&&!veri.egilim)||(no===19&&!veri.model))throw Error()
      yaz(veri);if(no!==24)isle(no,{uygulama:true})
    }catch{bildir("Hesaplama tamamlanamadı. Eğitim paketinin ve uygulama sürümünün uyumunu denetleyin.")}
    finally{kilitle(false)}
  }
  return <div className="test">
    <button disabled={bekle} onClick={calistir}>{bekle?"Hesaplanıyor…":ad}</button>
    {mesaj&&<p role="alert">{mesaj}</p>}
    {rapor&&tablo&&<div aria-live="polite">
      {rapor.egilim&&<Egilim d={rapor.egilim} k={kontrol} sec={sec}/>}
      <DersGorsel no={no} veri={rapor.olculer} sayimlar={rapor.sayimlar}/>
      <table><caption>Sentetik eğitim verisi · {tablo.kaynak}</caption>
      <thead><tr><th>{rapor.arac==="ay_serisi"?"Ay":"Ölçü"}</th><th>{rapor.arac==="ay_serisi"?"Kayıt sayısı":"Değer"}</th></tr></thead>
      <tbody>{Object.entries(tablo.olculer).map(([k,v])=><tr key={k}><td>{k}</td><td>{v?.toLocaleString("tr-TR",{maximumFractionDigits:6})??"Tanımsız"}</td></tr>)}</tbody></table>
      <p>{aciklama}</p>
      {rapor.model&&<SayimModeli m={rapor.model}/>}
      {rapor.uyarilar.length>0&&<details><summary>Hesaplama uyarıları ({rapor.uyarilar.length})</summary>{rapor.uyarilar.map(u=><p key={u}>{u}</p>)}</details>}
      <small>Yöntem · {rapor.arac}</small>
    </div>}
    {rapor?.proje&&<ProjeTeslim p={rapor.proje} kaynak={rapor.kaynak} arac={rapor.arac} uyarilar={rapor.uyarilar}/>}
  </div>
}
