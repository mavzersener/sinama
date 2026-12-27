import {useEffect, useId, useRef, useState} from "react"
import {BookOpen, ChartColumn, Download, MessageSquare, Printer} from "lucide-react"
import "./egitim.css"
import Defter, {onEk, yenile} from "./Defter"
import {isle} from "./Ilerleme"
import {TemelSonuc} from "./GorselSonuc"
import Zaman from "./Zaman"
import CsvDeneme from "./CsvDeneme"
import {Katki,Aralik,type Ilce,type Hiz} from "./Karsilastirma"
import Banka from "./Banka"
import Kitap from "./Kitap"

type Satir = {mahalle:string; once:number; sonra:number; fark:number}
type Sonuc = Omit<Satir,"mahalle"> & {
  bolge:string; gun:number; yuzde:number|null; kaynak:string; mahalleler:Satir[]
  test:Hiz; ilce:Ilce; hizlar:Record<string,Hiz>
}
const dersler = [
  {ad:"Temel", no:3, baslik:"Değişimi doğru okumak",
   amac:"İki dönemin kayıt sayılarını karşılaştır ve değişimin yönünü açıkla.",
   metin:"Önce dönemlerin uzunluğunu ve kayıt kurallarını karşılaştır. İkisi de aynıysa yeni sayıdan eskisini çıkar. Farkı eski sayıya bölüp yüzle çarptığında değişimi yüzde olarak ifade edersin. Önceki dönem sıfırsa yüzde tanımsızdır. Bu durumda adet farkını bildir.",
   soru:"Kayıtların artması suçun aynı oranda arttığını gösterir mi?",
   yanit:"Hayır. Bildirim kanallarının değişmesi de kayıt sayısını artırabilir. Önce iki dönemde aynı tanımın ve veri kapsamının kullanıldığını doğrula."},
  {ad:"Taktik", no:13, baslik:"Dönem farkını mahallelere ayırmak",
   amac:"İlçedeki net değişimin hangi mahallelerden kaynaklandığını incele.",
   metin:"Her mahallede son dönemden önceki dönemi çıkar. Farkların toplamı ilçe farkına eşit olmalıdır. Artış ve azalışlar birbirini dengeleyebilir. Olay sayısı yüksek bir mahalle, değişime en büyük katkıyı yapan mahalle olmayabilir. Nüfus veya açık iş yeri sayısı olmadan risk sıralaması yapma.",
   soru:"İlçe toplamı artarken bir mahallenin kayıtları azalabilir mi?",
   yanit:"Evet. Tabloda Kıyı satırını incele. İlçe toplamıyla mahalle farklarının aynı yönü göstermesi gerekmez. Günlük veriler olmadan belirli bir gün veya saat hakkında çıkarım yapma."},
  {ad:"İleri", no:18, baslik:"İki olay hızını karşılaştırmak",
   amac:"Yeni dönem hızının eski dönem hızına oranını belirsizliğiyle birlikte değerlendir.",
   metin:"Bağımsız Poisson sayımlarında hızların eşit olduğu varsayımı altında toplam olay sayısını sabit tut. Olayların yeni döneme düşme olasılığı, yeni dönemin toplam gözlem süresindeki payıdır. Koşullu iki yönlü binom testi bu dağılımı kullanır. Clopper–Pearson sınırları hız oranına dönüştürülür. Eşit hızlar 1 oranına karşılık gelir.",
   soru:"Güven aralığının 1’i kapsaması eşitliği kanıtlar mı?",
   yanit:"Hayır. Veriler eşit hızlarla da uyumludur. Dönem içi kümelenme, mevsimsellik ve değişen bildirim davranışı varsayımları zayıflatır. Mahalleleri sonuçları gördükten sonra seçtiysen çıkarımı keşifsel olarak raporla."}
]
const fmt=(n:number|null)=>n==null?"Tanımsız":n.toLocaleString("tr-TR",{maximumFractionDigits:5})
const isaret=(n:number)=>(n>0?"+":"")+fmt(n)
function indir(ad:string, metin:string){
  const url=URL.createObjectURL(new Blob([metin],{type:"text/plain;charset=utf-8"}))
  const a=document.createElement("a")
  a.href=url
  a.download=ad
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
function Gorus({ders,bolge,alan}:{ders:number;bolge:string;alan:string}){
  const anahtar=onEk+ders+"."+bolge+"."+alan
  const [tur,sec]=useState("Anlaşılabilirlik")
  const [yazi,yaz]=useState("")
  const [durum,bildir]=useState("")
  useEffect(()=>{
    try{
      const kayit=localStorage.getItem(anahtar)
      if(kayit){
        const veri=JSON.parse(kayit)
        if(typeof veri.tur!=="string"||typeof veri.yazi!=="string")throw Error()
        sec(veri.tur);yaz(veri.yazi);bildir("Kayıtlı görüş yüklendi.")
      }
    }catch{bildir("Bu tarayıcıda yerel kayda erişilemiyor.")}
  },[anahtar])
  const notId=useId()
  const veri=JSON.stringify({ders,bolge,alan,tur,yazi},null,2)
  return <details className="gorus">
    <summary><MessageSquare size={16}/> {alan} için geri bildirim</summary>
    <p id={notId}>Her bölüm, alan ve mahalle için son görüş bu tarayıcıda kalır. Kişisel bilgi veya gerçek olay ayrıntısı yazmayın.</p>
    <select aria-label={"Geri bildirim konusu · "+alan} value={tur} onChange={e=>{sec(e.target.value);bildir("")}}>
      {["Anlaşılabilirlik","Hesaplama","Kaynak","Kullanım kolaylığı","Öneri"].map(x=><option key={x}>{x}</option>)}
    </select>
    <textarea aria-label={"Görüşünüz · "+alan} aria-describedby={notId} maxLength={1200} value={yazi} placeholder="Hangi açıklama veya adım düzeltilebilir?" onChange={e=>{yaz(e.target.value);bildir("")}}/>
    <div className="flex flex-wrap gap-3">
      <button disabled={!yazi.trim()} onClick={()=>{try{localStorage.setItem(anahtar,veri);yenile();bildir("Bu tarayıcıya kaydedildi.")}catch{bildir("Kaydedilemedi. Görüşü indirebilirsiniz.")}}}>Kaydet</button>
      <button disabled={!yazi.trim()} onClick={()=>indir("gorus-"+ders+".json",veri)}>Görüşü indir</button>
      <button onClick={()=>{try{localStorage.removeItem(anahtar);yenile();yaz("");bildir("Yerel kayıt silindi.")}catch{bildir("Silinemedi.")}}}>Sil</button>
    </div>
    <p role="status">{durum}</p>
  </details>
}

export default function Egitim(){
  const [banka,bankaya]=useState(location.hash.startsWith("#/kitap?banka=1")?location.hash:"")
  const [okur,goster]=useState(location.hash.startsWith("#/kitap?bolum="))
  useEffect(()=>{
    const haber=()=>{if(window.parent!==window)window.parent.postMessage("sinama-gecis",location.origin)}
    haber()
    const gec=()=>{haber();bankaya(location.hash.startsWith("#/kitap?banka=1")?location.hash:"");goster(location.hash.startsWith("#/kitap?bolum="))}
    window.addEventListener("hashchange",gec)
    return ()=>window.removeEventListener("hashchange",gec)
  },[])
  const [zaman,ac]=useState(false)
  const [csv,denetle]=useState(false)
  const [i,degistir]=useState(0)
  const mahalle=useRef<HTMLSelectElement>(null)
  const baslik=useRef<HTMLHeadingElement>(null)
  const onceki=useRef(okur)
  useEffect(()=>{
    if(onceki.current!==okur){
      if(okur)document.getElementById("ders-secimi")?.focus()
      else baslik.current?.focus()
      onceki.current=okur
    }
  },[okur])
  const [yerler,listele]=useState<string[]>([])
  const [bolge,sec]=useState("Tümü")
  const [s,sonuc]=useState<Sonuc|null>(null)
  const [hata,hataVer]=useState(false)
  const [deneme,tekrarla]=useState(0)
  useEffect(()=>{
    const iptal=new AbortController()
    if(banka)return
    hataVer(false);sonuc(null)
    fetch("/api/egitim/hirsizlik?bolge="+encodeURIComponent(bolge),{signal:iptal.signal})
      .then(r=>{if(!r.ok)throw Error();return r.json()})
      .then(data=>{if(!iptal.signal.aborted){listele(data.mahalleler.map((m:{mahalle:string})=>m.mahalle));sonuc(data)}})
      .catch(()=>{if(!iptal.signal.aborted)hataVer(true)})
    return ()=>iptal.abort()
  },[bolge,deneme,banka])
  const ders=dersler[i]
  const b=s?.bolge??bolge
  if(banka)return <Banka key={banka} Gorus={Gorus}/>
  if(okur)return <div className="egitim">
    <a href="#/kitap" className="inline-block text-teal-300 mb-4">← Uygulamaya dön</a>
    <Defter indir={indir}/>
    <Kitap Gorus={Gorus} uygula={n=>{ac(false);denetle(false);degistir(n);location.hash="#/kitap"}}/>
  </div>
  return <div className="egitim">
    <a className="bk-giris" href="#/kitap?banka=1">Veri bankam · Excel ve CSV analizleri →</a>
    <div className="flex items-center justify-between gap-3">
      <span className="etiket">{zaman?"EĞİTİM BÖLGESİ / ÜNİTE 5":"GÜNEYDERE / VAKA 01"}</span>
      <span className="rozet">Sentetik eğitim verisi</span>
    </div>
    <a className="kitap-gecis inline-flex items-center gap-2 mt-5 text-teal-300" href={"#/kitap?bolum="+(zaman?5:ders.no)}><BookOpen size={17}/> Kitabı oku · 24 bölüm →</a>
    <h1 ref={baslik} tabIndex={-1}>Hırsızlık kayıtları arttı mı?</h1>
    <p>{zaman?"Dönemin son gününü seçin. Önceki dönem de aynı uzunlukta hesaplanır.":i===0?"Son 30 günü önceki 30 günle karşılaştırın. Grafik üzerinde bir mahalle seçebilirsiniz.":"İki eşit dönemi karşılaştırın. Seviye değiştirirken seçtiğiniz mahalle korunur."}</p>
    <Defter indir={indir}/>
    <div className="seviyeler">{dersler.map((d,j)=><button key={d.ad} aria-pressed={i===j} onClick={()=>{denetle(false);ac(false);degistir(j)}}>{d.ad}</button>)}</div>
    {i===0&&!csv&&<button className="mb-4 arac" aria-pressed={zaman} onClick={()=>ac(!zaman)}>{zaman?"Güneydere’ye dön":"Tarihe göre karşılaştır"}</button>}
    {i===0&&!zaman&&s&&<button className="mb-4 arac" aria-pressed={csv} onClick={()=>denetle(!csv)}>{csv?"Örnek vakaya dön":"Sentetik CSV ile dene"}</button>}
    {zaman&&i===0?<><Zaman/><Gorus key="zaman" ders={5} bolge="Eğitim bölgesi" alan="Zaman grafiği"/></>:csv&&i===0&&s?<CsvDeneme ornek={s} indir={indir}/>:<div className={i===0?"temel-duzen":"grid gap-5 lg:grid-cols-[1.45fr_1fr] items-start"}>
      <section>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2><ChartColumn size={19}/> Dönem karşılaştırması</h2>
          <select ref={mahalle} aria-describedby="donem-ozeti" aria-label="Mahalle" value={bolge} onChange={e=>sec(e.target.value)}>
            <option value="Tümü">Tüm ilçe</option>
            {yerler.map(ad=><option key={ad}>{ad}</option>)}
          </select>
        </div>
        <div className="sr-only" id="donem-ozeti" role="status" aria-atomic="true">
          {s&&s.bolge===bolge?`${b==="Tümü"?"İlçe geneli":b}. Önceki ${s.gun} gün ${s.once}, son ${s.gun} gün ${s.sonra}. Net fark ${isaret(s.fark)} kayıt.`:""}
        </div>
        {hata?<p role="alert">Sonuç alınamadı. <button onClick={()=>tekrarla(deneme+1)}>Tekrar dene</button></p>:!s?<p role="status">Hesaplanıyor…</p>:<>
          {i===0?<TemelSonuc s={s} sec={ad=>{mahalle.current?.focus();sec(ad)}}/>:<>
          <div className="rakam">{s.yuzde===null?"Yüzde tanımsız":"%"+fmt(Math.abs(s.yuzde))+" "+(s.fark>0?"artış":s.fark<0?"azalış":"değişim")}</div>
          <p>{b==="Tümü"?"İlçe geneli":b} · {s.gun} günlük dönemler · Net fark {isaret(s.fark)} kayıt</p>
          {[s.once,s.sonra].map((n,j)=><div className="cubuk" key={j}>
            <span>{j?"Son":"Önceki"}</span><div><div style={{width:(100*n/Math.max(1,s.once,s.sonra))+"%",background:j?"#5eead4":"#8499ba"}}/></div><strong>{n}</strong>
          </div>)}
          </>}
          {i===1&&<Katki ilce={s.ilce} bolge={b} sec={sec}/>}
          {i===2&&<Aralik hizlar={s.hizlar} bolge={b} sec={sec}/>}
          {i===1&&<table><caption>İlçenin tüm mahalleleri · kayıt sayısı</caption>
            <thead><tr><th>Mahalle</th><th>Önceki</th><th>Son</th><th>Fark</th></tr></thead>
            <tbody>{s.mahalleler.map(r=><tr key={r.mahalle} className={r.mahalle===b?"secili":""}><td>{r.mahalle}</td><td>{r.once}</td><td>{r.sonra}</td><td>{isaret(r.fark)}</td></tr>)}</tbody></table>}
          {i===2&&<div className="test"><h3>Koşullu Poisson karşılaştırması</h3>
            <p>Hız oranı (son / önceki) <b>{fmt(s.test.oran_orani)}</b></p>
            <p>%95 güven aralığı <b>{fmt(s.test.ga_alt)} – {fmt(s.test.ga_ust)}</b></p>
            <p>İki yönlü p değeri <b>{s.test.p<0.00001?"< 0,00001":s.test.p.toLocaleString("tr-TR",{maximumFractionDigits:5})}</b></p>
            <p>{s.test.yorum}. {s.test.yontem}.</p></div>}
          <p className="uyari">Kayıt değişimi tek başına gerçek suç düzeyini veya nedenini göstermez. Bildirim ve kayıt koşullarını kontrol edin.</p>
          <small>{s.kaynak}</small>
          <div className="flex flex-wrap gap-2 mt-4 arac">
            <button onClick={()=>window.print()}><Printer size={15}/> Yazdır / PDF</button>
            <button onClick={()=>indir("guneydere-"+ders.no+".json",JSON.stringify({bolum:ders.no,...s},null,2))}><Download size={15}/> Veriyi ve sonucu indir</button>
          </div>
          <button className="mt-3 arac" onClick={e=>{isle(ders.no,{uygulama:true});e.currentTarget.textContent="İncelendi ✓"}} key={ders.no+b}>Sonucu inceledim</button>
          <Gorus key={"analiz"+i+b} ders={ders.no} bolge={b} alan="Analiz"/>
        </>}
      </section>
      <section key={i}>
        <h2><BookOpen size={19}/> Kitap · Bölüm {ders.no}</h2>
        <h3>{ders.baslik}</h3><p className="amac">{ders.amac}</p><p>{ders.metin}</p>
        <details className="soru"><summary>{ders.soru}</summary><p>{ders.yanit}</p></details>
        <Gorus ders={ders.no} bolge="Kitap" alan="Bölüm"/>
      </section>
    </div>}
  </div>
}
