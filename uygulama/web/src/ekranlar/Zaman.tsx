import {useEffect,useState} from "react"

type Donem={bas:string;son:string;toplam:number;gunler:{tarih:string;adet:number|null}[];kayitsiz:string[]}
type Ozet={kaynak:string;ilk:string;son:string;gun:number;once:Donem;sonra:Donem;fark:number;yuzde:number|null;uyari:string}
const tr=(iso:string)=>iso.split("-").reverse().join(".")

export default function Zaman(){
  const [gun,uzunluk]=useState(14)
  const [bitis,tarih]=useState("")
  const [veri,goster]=useState<Ozet>()
  const [hata,bildir]=useState("")
  const [sinir,kapsam]=useState<string[]>([])
  const [tur,tekrar]=useState(0)
  useEffect(()=>{
    const iptal=new AbortController()
    goster(undefined);bildir("")
    fetch("/api/egitim/zaman?gun="+gun+(bitis?"&bitis="+bitis:""),{signal:iptal.signal})
      .then(async r=>{
        if(!r.ok)throw Error(r.status===422?"İki dönem de kaynak aralığı içinde kalmalı. Daha geç bir bitiş veya daha kısa bir dönem seçin.":"Yerel hizmete erişilemedi.")
        const o:Ozet=await r.json()
        if(!iptal.signal.aborted){
          goster(o);kapsam([o.ilk,o.son])
        }
      }).catch(e=>{if(!iptal.signal.aborted)bildir(e.message)})
    return ()=>iptal.abort()
  },[gun,bitis,tur])
  const tavan=veri?Math.max(1,...[...veri.once.gunler,...veri.sonra.gunler].map(g=>g.adet??0)):1
  return <section className="mt-4" aria-label="Günlük zaman grafiği">
    <h2>İki dönemde günlük hırsızlık kayıtları</h2>
    <p>Ünite 5 · Sentetik eğitim bölgesi {sinir.length>0&&<>· {tr(sinir[0])} – {tr(sinir[1])}</>}</p>
    <div className="flex gap-3 flex-wrap items-end arac">
      <label>Son gün<input className="block rounded-lg p-2 bg-slate-800 text-white [color-scheme:dark]" type="date" value={bitis||sinir[1]||""} min={sinir[0]} max={sinir[1]} onChange={e=>tarih(e.target.value)}/></label>
      <label>Dönem uzunluğu<select className="block" value={gun} onChange={e=>uzunluk(Number(e.target.value))}>{[7,14,28,30,31].map(n=><option key={n} value={n}>{n} gün</option>)}</select></label>
      <button onClick={()=>{tarih("");uzunluk(14);tekrar(tur+1)}}>Son 28 güne dön</button>
    </div>
    {hata?<p role="alert">{hata}</p>:!veri?<p role="status">Günler sayılıyor…</p>:<>
      <p role="status">Önceki {veri.gun} günde {veri.once.toplam}, son {veri.gun} günde {veri.sonra.toplam} kayıt var. <b>{veri.fark===0?"Sayı değişmedi.":Math.abs(veri.fark)+(veri.fark>0?" kayıt artış":" kayıt azalış")+(veri.yuzde===null?" (önceki toplam sıfır).":" (%"+Math.abs(veri.yuzde).toLocaleString("tr-TR")+").")}</b></p>
      <small>Her sütun bir günü gösterir. İki grafiğin ölçeği aynı, üst sınır {tavan} kayıt. Çizgi görünen günlerde kayıt bulunamadı.</small>
      {[veri.once,veri.sonra].map((d,i)=><figure key={d.bas} className="my-4">
        <figcaption>{i?"Son":"Önceki"} · {tr(d.bas)} – {tr(d.son)} · <b>{d.toplam} kayıt</b></figcaption>
        <div className="flex gap-0.5 items-end h-24 border-b border-slate-500 bg-slate-900 mt-2" aria-hidden="true">
          {d.gunler.map(g=><span key={g.tarih} title={tr(g.tarih)+" · "+(g.adet??"Kayıt yok")} className="flex-1 rounded-t-sm"
            style={{height:g.adet===null?"3px":100*g.adet/tavan+"%",background:g.adet===null?"#fdba74":i?"#5eead4":"#98b6e2"}}/>)}
        </div>
        <div className="flex justify-between"><small>{tr(d.bas)}</small><small>{tr(d.son)}</small></div>
        {d.kayitsiz.length>0&&<p>Kayıt bulunmayan günler · {d.kayitsiz.map(tr).join(", ")}</p>}
      </figure>)}
      <p className="uyari">{veri.uyari} {gun%7!==0&&"Haftanın günleri iki dönemde farklı sayıda tekrarlanabilir."}</p>
      <details className="soru"><summary>Günlük sayıları göster</summary>
        <table><caption>{veri.kaynak}</caption><thead><tr><th>Tarih</th><th>Kayıt</th></tr></thead>
        <tbody>{[...veri.once.gunler,...veri.sonra.gunler].map(g=><tr key={g.tarih}><td>{tr(g.tarih)}</td><td>{g.adet??"Kayıt yok"}</td></tr>)}</tbody></table>
      </details>
    </>}
  </section>
}
