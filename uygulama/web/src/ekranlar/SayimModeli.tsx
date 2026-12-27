import {useState} from "react"

type Katsayi={beta:number;se:number;carpan:number;alt:number;ust:number}
export type Model={kaynak:string;katsayilar:Katsayi[];beklenen:number[];uyum:number[];gozlenen:number[];artik:number[];yayilim:number;sd:number}
const fmt=(n:number,d=3)=>n.toLocaleString("tr-TR",{maximumFractionDigits:d})

export default function SayimModeli({m}:{m:Model}){
  const [i,sec]=useState(1)
  const [alan,incele]=useState(0)
  const k=m.katsayilar[i]
  const tavan=Math.ceil(Math.max(...m.uyum))
  const limit=Math.max(1,Math.ceil(Math.max(...m.artik.map(Math.abs))))
  const konum=(j:number)=>({cx:42+330*m.uyum[j]/tavan,cy:92-76*m.artik[j]/limit})
  return <section className="mt-4" aria-label="Poisson sayım modeli">
    <small>ÜNİTE 9 · SENTETİK ALANLAR · 12 AY</small>
    <h3>Konut sayısını hesaba katınca</h3>
    <p>Hedef her alandaki yıllık konut hırsızlığı kaydıdır. Model konut sayısının doğal logaritmasını katsayısı 1’e sabitlenmiş bir değişken olarak kullanır. Diğer koşullar aynıyken iki kat konutta iki kat kayıt bekler.</p>
    <figure className="ders-grafik">
      <h3>İki örnekte beklenen kayıt sayısı</h3>
      <p>Her iki alanda 1.000 konut ve 2 ulaşım noktası var. X, 100 konut başına işletme sayısının 10’a bölünmüş değeridir.</p>
      {m.beklenen.map((n,j)=><div className="cubuk" key={j} style={{gridTemplateColumns:"50px 1fr 48px"}}>
        <span>X = {j+1}</span><div><div style={{width:100*n/Math.max(...m.beklenen)+"%",background:j?"#5eead4":"#9bb8e4"}}/></div><b>{fmt(n,2)}</b>
      </div>)}
      <figcaption>Çubuklar sıfırdan başlar. Kesirli değerler modelin ortalamalarıdır. Gerçekleşen olay sayısı tam sayıdır.</figcaption>
    </figure>
    <div className="flex flex-wrap gap-2 mt-4">
      {["Ticari yoğunluk","Ulaşım noktası"].map((ad,j)=><button key={ad} aria-pressed={i===j+1} onClick={()=>sec(j+1)}>{ad}</button>)}
    </div>
    <p role="status">{i===1?"Ulaşım noktası sayısı aynıyken X’in bir birim yüksek olması":"Ticari yoğunluk aynıyken bir fazla ulaşım noktası"} modelde <b>{fmt(k.carpan)} kat</b> kayıt oranıyla ilişkilidir. Model tabanlı %95 güven aralığı {fmt(k.alt)} – {fmt(k.ust)}.</p>
    <small>Log katsayı {fmt(k.beta,6)} · Standart hata {fmt(k.se,6)} · Oran çarpanı exp(β)</small>
    <p className="uyari">Bu karşılaştırma nedensel etkiyi göstermez. Alanlar arasında bağımlılık veya gözlenmeyen farklılıklar güven aralığını etkileyebilir.</p>
    <figure className="ders-grafik">
      <h3>Model hangi alanlarda yanılıyor?</h3>
      <p>Yatay eksen beklenen kayıt sayısını, dikey eksen Pearson artığını gösterir. Çizginin üstünde gözlenen sayı beklenenden yüksektir.</p>
      <svg viewBox="0 0 390 198" role="img" aria-label={m.uyum.length+" alanın beklenen sayıları ve Pearson artıkları"} style={{width:"100%",maxWidth:650}}>
        <path d="M42 12V168H372" stroke="currentColor" fill="none"/>
        <path d="M42 92H372" stroke="currentColor" strokeDasharray="4 4"/>
        <g fill="currentColor" fontSize="14">
          <text x="14" y="20">{limit}</text><text x="14" y="96">0</text><text x="7" y="168">−{limit}</text>
          <text x="39" y="188">0</text><text x="356" y="188">{tavan}</text>
        </g>
        {m.uyum.map((_,j)=><circle key={j} {...konum(j)} fill="#5eead4" r="3.3" opacity=".8"/>)}
        <circle {...konum(alan)} stroke="#ffbd72" strokeWidth="2.5" r="6" fill="none"/>
      </svg>
      <label>Alan sırası <select value={alan} onChange={e=>incele(Number(e.target.value))}>
        {m.uyum.map((_,j)=><option key={j} value={j}>{j+1}</option>)}</select></label>
      <figcaption aria-live="polite">Gözlenen {m.gozlenen[alan]} · Beklenen {fmt(m.uyum[alan],2)} · Pearson artığı {fmt(m.artik[alan])}</figcaption>
    </figure>
    <p>Pearson yayılımı {fmt(m.yayilim,6)} · {m.sd} serbestlik derecesi. Artıkların kareleri toplamı serbestlik derecesine bölünür. Tek başına bu ölçü modelin uygunluğunu kanıtlamaz.</p>
    <small>Log bağlantılı Poisson regresyonu · {m.kaynak}</small>
  </section>
}
