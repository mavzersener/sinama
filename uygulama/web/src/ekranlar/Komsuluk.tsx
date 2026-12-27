import {useState} from "react"

type Grup={indisler:number[];toplam:number;ortalama:number|null}
export type Komsu={kenar:Grup;tum:Grup}
const kod=(i:number)=>"ABCD"[i%4]+(1+Math.floor(i/4))
const fmt=(n:number|null)=>n===null?"Tanımsız":n.toLocaleString("tr-TR",{maximumFractionDigits:2})

export default function Komsuluk({satirlar,komsular}:{satirlar:number[][];komsular:Komsu[]}){
  const [i,sec]=useState(9)
  const deger=satirlar.flat()
  const k=komsular[i]
  return <div className="komsu">
    <p>İki haritada da aynı kareyi seçersiniz. <b>Turuncu</b> seçiminizi, <b>turkuaz</b> hesaba giren komşuları gösterir. Kuzey üsttedir.</p>
    <div className="cift">
      {([["Ortak kenar",k.kenar],["Kenar veya köşe",k.tum]] as const).map(([ad,g])=>
        <figure key={ad} aria-label={ad}>
          <figcaption><b>{ad}</b></figcaption>
          <div className="hucreler" style={{gridTemplateColumns:"repeat(4,1fr)"}}>
            {deger.map((n,j)=>{
              const dahil=g.indisler.includes(j)
              return <button key={j} aria-pressed={i===j} onClick={()=>sec(j)}
                aria-label={kod(j)+" · "+n+" kayıt · "+(i===j?"seçili":dahil?"komşu":"hariç")}
                style={{display:"grid",gap:0,alignContent:"center",background:i===j?"#ffbc78":dahil?"#66dcd0":"#223650",color:dahil||i===j?"#0b2234":"#d3e0ef"}}>
                <span style={{fontSize:".68rem"}}>{kod(j)}</span>{n}
              </button>
            })}
          </div>
          <p><b>{g.indisler.length} komşu · {g.toplam} kayıt</b><br/>Komşu başına {fmt(g.ortalama)} kayıt</p>
        </figure>)}
    </div>
    <p role="status" className="uyari"><b>{kod(i)} hücresindeki {deger[i]} kayıt iki hesabın da dışında.</b> Her komşu eşit ağırlık alır. Köşeleri eklediğinizde ortalama {fmt(k.kenar.ortalama)} yerine {fmt(k.tum.ortalama)} olur. {k.kenar.indisler.length<4&&"Alan sınırı nedeniyle daha az komşu var."}</p>
    <small>250 m kareler · Sıfır kayıtlı komşular ortalamaya dahildir. Bu karşılaştırma istatistiksel anlamlılık testi değildir.</small>
  </div>
}
