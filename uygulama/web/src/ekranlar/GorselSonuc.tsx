import {useState} from "react"
import {ArrowRight, ArrowUpRight, ArrowDownRight, Minus} from "lucide-react"
import "./gorsel.css"

type Alan={once:number;sonra:number;fark:number}
type Vaka=Alan & {bolge:string;gun:number;yuzde:number|null;mahalleler:(Alan & {mahalle:string})[]}
const say=(n:number)=>n.toLocaleString("tr-TR",{maximumFractionDigits:3})
const fark=(n:number)=>(n>0?"+":"")+say(n)
function Sonuc({s}:{s:Vaka}){
  const hareket=s.fark>0?"artış":s.fark<0?"azalış":"değişim"
  const Yon=s.fark>0?ArrowUpRight:s.fark<0?ArrowDownRight:Minus
  const yer=s.bolge==="Tümü"?"İlçe genelinde":s.bolge+" mahallesinde"
  return <figure className="ozet-grafik" aria-label="Kayıtların dönem karşılaştırması">
    <div className="gosterge">
      <div><small>Önceki {s.gun} gün</small><b>{s.once}</b></div>
      <ArrowRight size={20} aria-hidden/>
      <div><small>Son {s.gun} gün</small><b>{s.sonra}</b></div>
      <div className="degisim"><small>Net fark {fark(s.fark)}</small>
        <b><Yon size={20} aria-hidden/><span>{s.yuzde==null?"Yüzde tanımsız":"%"+say(Math.abs(s.yuzde))+" "+hareket}</span></b></div>
    </div>
    {[s.once,s.sonra].map((n,j)=><div className="cubuk" key={j}>
      <span>{j?"Son":"Önceki"}</span><div><div style={{width:(100*n/Math.max(1,s.once,s.sonra))+"%",background:j?"#5eead4":"#96abce"}}/></div><strong>{n}</strong>
    </div>)}
    <figcaption>
      <b>Bu ne anlama geliyor?</b>
      <p>{yer} {s.fark===0?"iki dönemde de aynı sayıda kayıt var.":`son ${s.gun} günde önceki döneme göre ${Math.abs(s.fark)} ${s.fark>0?"fazla":"daha az"} hırsızlık kaydı var.`} {s.once===0?"Önceki dönem sıfır olduğu için yüzde hesaplanamaz.":s.fark!==0?"Yüzde, önceki dönemin "+s.once+" kaydı esas alınarak hesaplandı.":""}</p>
    </figcaption>
  </figure>
}

export function TemelSonuc({s,sec}:{s:Vaka;sec:(ad:string)=>void}){
  const en=Math.max(1,...s.mahalleler.map(m=>Math.abs(m.fark)))
  const artan=s.mahalleler.filter(m=>m.fark>0).map(m=>m.mahalle)
  const azalan=s.mahalleler.filter(m=>m.fark<0).map(m=>m.mahalle)
  return <div className="temel-gorsel">
    <Sonuc s={s}/>
    <figure className="mahalle-fark">
      <h3>Hangi mahallede ne değişti?</h3>
      <p>Mahalle seçerek iki dönemi karşılaştırın.</p>
      <div className="yonler"><span>← Azalış</span><span>Artış →</span></div>
      {s.mahalleler.map(m=><button key={m.mahalle} type="button" aria-pressed={s.bolge===m.mahalle}
        onClick={()=>sec(s.bolge===m.mahalle?"Tümü":m.mahalle)}>
        <span>{m.mahalle}</span>
        <span className="eksen" aria-hidden><i className={m.fark<0?"eksi":"arti"} style={{width:Math.abs(m.fark)*50/en+"%"}}/></span>
        <strong>{fark(m.fark)}</strong>
      </button>)}
      <figcaption>{s.bolge==="Tümü"?<>
        <p>{artan.length>0&&<>Artış görülen yerler · <b>{artan.join(", ")}</b>. </>}{azalan.length>0&&<>Azalış görülen yerler · <b>{azalan.join(", ")}</b>. </>}{!artan.length&&!azalan.length&&"Tüm mahallelerde sayılar aynı kaldı."}</p>
      </>:<button className="tumune" onClick={()=>sec("Tümü")}>İlçe geneline dön</button>}</figcaption>
    </figure>
  </div>
}

export function DersGorsel({no,veri,sayimlar}:{no:number;veri:Record<string,number>;sayimlar?:number[]}){
  const [ay,sec]=useState("")
  if(no===2||no===8||no===24){
    const paylar=Object.entries(veri).filter(([ad])=>ad.endsWith("payı"))
    return <figure className="ders-grafik">
      <h3>Hangi kayıtları kontrol etmeliyim?</h3>
      <p>Her çubuk {veri["Satır"]} satırın tamamını temsil eder. Aynı satır birden fazla kontrolde yer alabilir.</p>
      {paylar.map(([ad,v])=><div className="kalite" key={ad}>
        <div><span>{ad}</span><b>{v.toLocaleString("tr-TR",{style:"percent",maximumFractionDigits:1})}</b></div>
        <div className="iz"><i style={{width:(100*v)+"%",background:ad.includes("tekrar")?"#ffc37e":"#5eead4"}}/></div>
      </div>)}
      <figcaption>{no===24?"Haritaya girmeyen satırları ayrıca raporlayın.":"Tam tekrarları gözden geçirin. Eksik veya geçersiz tarihler zaman karşılaştırmasını etkileyebilir. Bu dosyada koordinat alanı bulunmuyor."}</figcaption>
    </figure>
  }
  if(no===4){
    const alt=veri["İlk çeyrek"],ust=veri["Üçüncü çeyrek"]
    return <figure className="ders-grafik">
      <h3>Günlük kayıtlar nerede toplanıyor?</h3>
      {sayimlar&&<div className="gunler" role="list" aria-label="Gözlem sırasına göre günlük kayıtlar">
        {sayimlar.map((n,i)=><div key={i} role="listitem">
          <b>{n}</b>
          <i style={{height:100*n/Math.max(1,...sayimlar)+"%",background:n>ust?"#ffc37e":"#5eead4"}}/>
          <span>{i+1}. gün</span>
        </div>)}
      </div>}
      <div className="ceyrekler">
        <span>İlk çeyrek<b>{alt}</b></span>
        <span>Aradaki fark<b>{veri["Çeyrekler arası açıklık"]}</b></span>
        <span>Üçüncü çeyrek<b>{ust}</b></span>
      </div>
      <figcaption>Günlük sayıların ortadaki yarısı {alt} ile {ust} kayıt arasında. Turuncu çubuk üst çeyreği aşan günü gösteriyor. O gün olayların mı arttığını, yoksa kayıtların topluca mı girildiğini inceleyin.</figcaption>
    </figure>
  }
  if(no===5||no===20){
    const satir=Object.entries(veri).sort(([a],[b])=>a.localeCompare(b))
    if(!satir.length)return null
    const tavan=Math.max(1,...satir.map(([,v])=>v))
    const ad=(k:string)=>new Date(k+"-01T12:00:00Z").toLocaleDateString("tr-TR",{month:"long",year:"numeric",timeZone:"UTC"})
    const aktif=ay||satir[satir.length-1][0]
    return <figure className="ders-grafik">
      <h3>Aylık hırsızlık kayıtları</h3>
      <p>Bir ay seçin. Çubuklar aynı ölçeği kullanır ve sıfırdan başlar.</p>
      <div className="ay-secim" aria-live="polite">{ad(aktif)} · <b>{veri[aktif]} kayıt</b></div>
      {Array.from(new Set(satir.map(([k])=>k.slice(0,4)))).map(yil=>
        <div className="aylar" key={yil}><strong>{yil}</strong>
          {satir.filter(([k])=>k.startsWith(yil)).map(([k,v])=>
            <button key={k} style={{gridColumn:Number(k.slice(-2))+1}} aria-label={ad(k)+" · "+v+" kayıt"} aria-pressed={k===aktif} onClick={()=>sec(k)}>
              <i style={{height:100*v/tavan+"%"}}/><span>{ad(k)[0]}</span>
            </button>)}
        </div>)}
      <figcaption>Yılları karşılaştırmak için aynı sütundaki aylara bakın. Sayımlar başvuru kanallarından da etkilenebilir. Boş sütun, veri yoksa sıfır anlamına gelmez.</figcaption>
    </figure>
  }
  return null
}
