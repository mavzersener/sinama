import {useEffect,useState} from "react"
import Komsuluk,{type Komsu} from "./Komsuluk"
import "./izgara.css"

type Harita={kenar:number;kayma:number;sinir:number[];satirlar:number[][];en_cok:number;bos:number}
type Veri={komsular:Komsu[];kaynak:string;toplam:number;gecerli:number;eksik:number;dis:number;haritalar:Harita[]}
const renkler=["#e5eef2","#a6e4df","#57b7ba","#106e80","#253566"]
const sinif=(n:number)=>n===0?0:n<=4?1:n<=9?2:n<=19?3:4

function Kareler({m}:{m:Harita}){
  const [secili,sec]=useState("")
  const pay=m.sinir.slice(1).map((v,i)=>(v-m.sinir[i])+"fr")
  return <figure>
    <figcaption><b>{m.kenar} m · {m.kayma?m.kayma+" m kaydırma":"sabit başlangıç"}</b></figcaption>
    <small>↑ Kuzey · 1 km × 1 km</small>
    <div className="hucreler" style={{gridTemplateColumns:pay.join(" "),gridTemplateRows:pay.slice().reverse().join(" ")}}>
      {m.satirlar.map((row,r)=>row.map((n,c)=>{
        const y=pay.length-1-r
        const bilgi="Doğu "+m.sinir[c]+"–"+m.sinir[c+1]+" m, kuzey "+m.sinir[y]+"–"+m.sinir[y+1]+" m · "+n+" kayıt"
        return <button key={bilgi} aria-label={bilgi} aria-pressed={secili===bilgi}
          style={{background:renkler[sinif(n)],color:sinif(n)>2?"#fff":"#102338"}}
          onClick={()=>sec(bilgi)}>{n}</button>
      }))}
    </div>
    <p aria-live="polite">{secili||"Bir kare seçerek konum aralığını okuyun."}</p>
    <small>En yüksek sayım {m.en_cok} · Boş hücre {m.bos}</small>
  </figure>
}

export default function Izgara({komsu=false}:{komsu?:boolean}){
  const [veri,goster]=useState<Veri>()
  const [hata,bildir]=useState(false)
  const [i,degistir]=useState(1)
  const [tur,yenile]=useState(0)
  useEffect(()=>{
    const iptal=new AbortController()
    bildir(false)
    fetch("/api/egitim/izgara",{signal:iptal.signal})
      .then(r=>{if(!r.ok)throw Error();return r.json()})
      .then(d=>{if(!iptal.signal.aborted)goster(d)})
      .catch(()=>{if(!iptal.signal.aborted)bildir(true)})
    return ()=>iptal.abort()
  },[tur])
  if(hata)return <p role="alert">Harita alınamadı. <button onClick={()=>yenile(tur+1)}>Yeniden dene</button></p>
  if(!veri)return <p role="status">Hücreler sayılıyor…</p>
  return <section className="izgara mt-4" aria-label={komsu?"Komşuluk karşılaştırması":"Hücre karşılaştırması"}>
    <small>SENTETİK ALAN · EPSG:32636 · METRE</small>
    <h3>{komsu?"Hangi kareler komşu sayılır?":"Izgara değişince ne değişiyor?"}</h3>
    <p>{veri.toplam} kayıttan {veri.gecerli} tanesi haritada. Geçersiz veya eksik koordinat {veri.eksik} · Alan dışında {veri.dis}</p>
    {!veri.gecerli?<p role="alert">Geçerli konum bulunamadığı için harita çizilemedi.</p>:komsu?<Komsuluk satirlar={veri.haritalar[0].satirlar} komsular={veri.komsular}/>:<>
      <div className="flex flex-wrap gap-2">
        <button aria-pressed={i===1} onClick={()=>degistir(1)}>Hücreyi büyüt</button>
        <button aria-pressed={i===2} onClick={()=>degistir(2)}>Sınırları kaydır</button>
      </div>
      <div className="anahtar">Hücredeki kayıt sayısı {["0","1–4","5–9","10–19","20+"].map((k,j)=><span key={k}><i style={{background:renkler[j]}}/>{k}</span>)}</div>
      <div className="cift">
        <Kareler m={veri.haritalar[0]}/>
        <Kareler key={i} m={veri.haritalar[i]}/>
      </div>
      <p className="uyari">En yüksek hücre sayımı {veri.haritalar[0].en_cok} iken ikinci haritada {veri.haritalar[i].en_cok}. {i===1?
        "Kenar uzunluğu iki katına çıkınca her kare dört kat alan kaplar. Daha çok kayıt aynı karede toplanabilir.":
        "Sınırlar doğuya ve kuzeye 125 m kaydı. Kenardaki hücreler alan sınırında kesildiği için daha küçüktür."} Olaylar yer değiştirmedi. Koyu renk tek başına yüksek risk kanıtı değildir.</p>
      <small>Uzaklıklar alanın güneybatı köşesinden ölçülür. Ortak sınırdaki noktalar doğu veya kuzey hücresine sayılır. {veri.kaynak}</small>
    </>}
  </section>
}
