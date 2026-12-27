import {useState} from "react"

type Sonuc={kaynak:string; olculer:Record<string,number>; once:number; sonra:number; m_once:number; m_sonra:number; ayni:boolean}
export type Diziler={aylar:string[]; M:number[]; K:number[]; K2:number[]; sonucK:Sonuc; sonucK2:Sonuc}
export type Kontrol="K"|"K2"

export default function Egilim({d,k,sec}:{d:Diziler;k:Kontrol;sec:(v:Kontrol)=>void}){
  const [ay,incele]=useState(12)
  const s=k==="K"?d.sonucK:d.sonucK2
  const ust=Math.max(1,...d.M,...d.K,...d.K2)
  const x=(j:number)=>36+j*16
  const y=(n:number)=>170-120*n/ust
  const yol=(v:number[])=>v.map((n,j)=>x(j)+","+y(n)).join(" ")
  return <figure className="ders-grafik" aria-label="Müdahale öncesi ve sonrası eğilimler">
    <h3>Kontrol alanını değiştirince sonuç değişiyor mu?</h3>
    <p>Sentetik hırsızlık kayıtları · Müdahale Ocak 2025’te başladı. Aynı müdahale alanını iki ayrı kontrol alanıyla karşılaştırın.</p>
    <div className="flex flex-wrap gap-2">
      <button aria-pressed={k==="K"} onClick={()=>sec("K")}>Birincil kontrol K</button>
      <button aria-pressed={k==="K2"} onClick={()=>sec("K2")}>Duyarlılık kontrolü K2</button>
    </div>
    <div className="flex gap-4 flex-wrap mt-4 text-sm">
      <span className="text-teal-200">● Müdahale M</span><span className="text-orange-200">□ Kontrol {k}</span>
    </div>
    <svg role="img" aria-label="Aylık kayıt sayıları. Çakışan simgeler eşit değerleri gösterir." viewBox="0 0 430 207" style={{display:"block",width:"100%",maxWidth:720,margin:"auto"}}>
      <rect x="220" y="32" width="192" height="138" fill="#6486b3" opacity=".15"/>
      <path d="M28 32V170H412 M220 32V170" fill="none" stroke="#849aba"/>
      <g fill="currentColor" fontSize="14" textAnchor="middle">
        <text x="124" y="22">2024 · Önce</text><text x="316" y="22">2025 · Sonra</text>
        {[0,ust/2,ust].map(n=><text key={n} x="13" y={y(n)+4}>{n}</text>)}
        {[0,5,11,12,17,23].map(j=><text key={j} x={x(j)+(j===11?-9:j===12?9:0)} y="190">{["Oca","Haz","Ara"][[0,5,11].indexOf(j%12)]}</text>)}
      </g>
      <path d={"M"+x(ay)+" 34V170"} stroke="currentColor" strokeDasharray="3 4"/>
      <polyline points={yol(d.M)} stroke="#5eead4" strokeWidth="2.5" fill="none"/>
      <polyline points={yol(d[k])} stroke="#ffbd72" strokeWidth="2" strokeDasharray="5 4" fill="none"/>
      {d[k].map((n,j)=><g key={j}>
        <rect x={x(j)-5} y={y(n)-5} width="10" height="10" stroke="#ffbd72" strokeWidth="1.8" fill="none"/>
        <circle cx={x(j)} cy={y(d.M[j])} r="3.4" fill="#5eead4"/>
      </g>)}
    </svg>
    <label>Ayı incele <select value={ay} onChange={e=>incele(Number(e.target.value))}>
      {d.aylar.map((a,j)=><option value={j} key={a}>{a}</option>)}
    </select></label>
    <p role="status">{d.aylar[ay]} · M alanında {d.M[ay]}, {k} alanında {d[k][ay]} kayıt.</p>
    <figcaption>
      {s.ayni&&<>Müdahale öncesinde her ay iki alanın sayıları eşit. </>}
      M alanında {s.m_once} → {s.m_sonra}, {k} alanında {s.once} → {s.sonra} kayıt.
      <p><b>Farkların farkı {s.olculer["Müdahale alanı farkı"]} · Tampon dahil birleşik fark {s.olculer["Birleşik fark"]}</b></p>
      Önceki eğilimlerin örtüşmesi, müdahale olmasaydı iki alanın aynı yolu izleyeceğini kanıtlamaz.
      Kontrol seçimini sonuçlara bakmadan önce kayıt koşulları ve müdahaleden etkilenme olasılığıyla gerekçelendirin.
    </figcaption>
  </figure>
}
