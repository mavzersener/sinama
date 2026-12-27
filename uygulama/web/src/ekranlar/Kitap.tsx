import {useEffect,useRef,useState} from "react"
import {BookOpen, ChevronLeft, ChevronRight} from "lucide-react"
import Izgara from "./Izgara"
import Zaman from "./Zaman"
import Alistirma from "./Alistirma"
import DersUygulamasi from "./DersUygulamasi"
import {getir,isle,Ilerleme} from "./Ilerleme"
import ekRehber from "./ekRehber.json"
import rehber from "./ekranRehberi.json"
import okumalar from "./okumalar.json"
import bolumler from "./bolumler.json"

function baslangic(){
  const no=Number(new URLSearchParams(location.hash.split("?")[1]).get("bolum"))
  return Number.isInteger(no)&&no>=1&&no<=bolumler.length?no:1
}

export default function Kitap({Gorus,uygula}:{Gorus:React.ComponentType<{ders:number;bolge:string;alan:string}>;uygula:(n:number)=>void}){
  const [no,sec]=useState(baslangic)
  const [cevap,yanit]=useState<number|null>(null)
  const [metin,oku]=useState("")
  const [hata,bildir]=useState(false)
  const [tur,artir]=useState(0)
  const ekran=rehber[no-1]??ekRehber.find(x=>x.no===no)
  const onceki=useRef(no)
  const baslik=useRef<HTMLHeadingElement>(null)
  const sinav=useRef<HTMLHeadingElement>(null)
  useEffect(()=>{
    if(onceki.current!==no&&document.activeElement?.id!=="ders-secimi")baslik.current?.focus()
    onceki.current=no
  },[no])
  const ders=bolumler[no-1]
  const metinler=okumalar[no-1]
  useEffect(()=>{
    const edit=()=>sec(baslangic())
    window.addEventListener("hashchange",edit)
    return ()=>window.removeEventListener("hashchange",edit)
  },[])
  useEffect(()=>{
    yanit(null);oku("");bildir(false)
    const iptal=new AbortController()
    fetch("/api/egitim/okuma/"+ders.kod,{signal:iptal.signal})
      .then(r=>{if(!r.ok||!r.headers.get("content-type")?.includes("text/html"))throw Error();return r.url})
      .then(t=>{if(!iptal.signal.aborted)oku(t)})
      .catch(()=>{if(!iptal.signal.aborted)bildir(true)})
    return ()=>iptal.abort()
  },[ders])
  function git(n:number){window.location.hash="#/kitap?bolum="+n}
  return <section className="okur">
    {window.parent===window&&<a className="bk-giris" href={"/atolye/?ekran=kitap&bolum="+no}>Atölyede aç →</a>}
    <h2><BookOpen size={20}/> Uygulamalı suç analizi · 24 bölüm</h2>
    <Ilerleme no={no} sifirla={()=>{yanit(null);artir(x=>x+1)}}/>
    <div className="flex gap-2 my-4">
      <button aria-label="Önceki bölüm" disabled={no===1} onClick={()=>git(no-1)}><ChevronLeft size={16}/></button>
      <select id="ders-secimi" className="flex-1 min-w-0" aria-label="Kitap bölümü" value={no} onChange={e=>git(Number(e.target.value))}>
        {["Temel","Taktik","İleri"].map((ad,i)=><optgroup key={ad} label={ad}>
          {bolumler.slice([0,6,16][i],[6,16,24][i]).map(d=><option key={d.no} value={d.no}>{d.no}. {d.ad}</option>)}
        </optgroup>)}
      </select>
      <button aria-label="Sonraki bölüm" disabled={no===24} onClick={()=>git(no+1)}><ChevronRight size={16}/></button>
    </div>
    <h3 ref={baslik} id="ders-basligi" tabIndex={-1}>{no}. {ders.ad}</h3>
    <article aria-label="Bölüm anlatımı">
      <h4 className="mt-4 text-lg text-teal-200">{metinler.baslik}</h4>
      <p>{metinler.ilke}</p>
      <p>{metinler.uygulama}</p>
      <p className="amac">{ders.gorev}</p>
      {ekran&&<details key={no} className="soru">
        <summary>Ekran görüntüsü ve sonuç açıklaması</summary>
        <h4>{ekran.baslik}</h4>
        <p>{ekran.adim}</p>
        <img className="max-w-full my-3 mx-auto" src={"/rehber/ders"+no+".png"} alt={"Sentetik örnek · "+ekran.baslik}/>
        <p>{ekran.yorum}</p>
      </details>}
      <details className="soru"><summary>Çalışmamı nasıl kontrol ederim?</summary><p>{metinler.olcut}</p></details>
    </article>
    {[3,13,18].includes(no)&&<button onClick={()=>uygula([3,13,18].indexOf(no))}>Güneydere uygulamasını aç</button>}
    {[1,6].includes(no)&&<button onClick={()=>uygula(0)}>Güneydere görsel sonucunu incele</button>}
    {(no===14||no===21)&&<Izgara key={"izgara"+no} komsu={no===21}/>}
    {(no===5||no===20)&&<Zaman key={'zaman'+no}/>}
    <Alistirma key={"alistirma"+no+"-"+tur} no={no}/>
    <DersUygulamasi no={no} key={"deney"+no+"-"+tur}/>
    <Gorus key={"uygulama"+no} ders={no} bolge="Ders içi" alan="Uygulama"/>
    <p>Kaynak okuması · {ders.kod[0]==="t"?"Taktik Suç Analizi v02, bölüm ":"Sınama ilk taslak, ünite "}{ders.kod.slice(1)}. Özgün bölüm numaraları korunmuştur. Eski yazılım bağlantıları kapalıdır.</p>
    <button className="atla" onClick={()=>sinav.current?.focus()}>Kaynak metnini atla</button>
    {hata?<p role="alert">Okuma dosyası bu kurulumda bulunamadı. Aşağıdaki soruyu kullanabilirsiniz.</p>:metin?
      <iframe title="Kaynak metni" sandbox="" referrerPolicy="no-referrer"
        src={metin}
        className="w-full h-[56vh] rounded-lg bg-white"/>:<p role="status">Metin açılıyor…</p>}
    <h3 ref={sinav} tabIndex={-1}>Kendini sına</h3><p id="ders-sorusu">{ders.soru}</p>
    {cevap===null&&[0,1].includes(getir(no).yanit??-1)&&<button onClick={()=>yanit(getir(no).yanit??null)}>Son yanıtımı göster</button>}
    <div role="group" aria-labelledby="ders-sorusu" className="flex flex-wrap gap-2">{ders.secenek.map((s,i)=><button key={s} aria-pressed={cevap===i} onClick={()=>{yanit(i);isle(no,{yanit:i})}}>{s}</button>)}</div>
    {cevap!==null&&<p role="status"><b>{ders.dogru===cevap?"Doğru. ":"Tekrar düşün. "}</b>{ders.aciklama}</p>}
    <Gorus key={no} ders={no} bolge="Okuma" alan="Ders"/>
  </section>
}
