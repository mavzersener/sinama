import {useState} from "react"
import {getir,isle} from "./Ilerleme"

export type Proje={yillar:Record<string,{mevcut:number;yeni:number;toplam:number;konum:number}>;konum:number;konumsuz:number;girdi_izi:string}
const alanlar=[
  ["Araştırma sorusu","Hangi yılları, hangi kayıt kanalları üzerinden karşılaştırıyorsunuz?"],
  ["Veri sözlüğü","Bir satır neyi temsil ediyor? Tarih, kanal ve konum alanlarını tanımlayın."],
  ["Yöntem","Sayım kuralınızı ve konumu eksik kayıtları nasıl ele aldığınızı yazın."],
  ["Bulgular","Tüm kanalları birlikte ve yalnız mevcut kanalı ayrı değerlendirin."],
  ["Belirsizlik ve alternatif açıklama","Bildirim davranışı ve kanal kapsamı sonucu nasıl değiştirebilir?"],
  ["Yeniden üretim adımları","Bir başka analistin aynı sonucu elde etmesi için izleyeceği adımları sıralayın."]
]
export default function ProjeTeslim({p,kaynak,arac,uyarilar}:{p:Proje;kaynak:string;arac:string;uyarilar:string[]}){
  const [eski]=useState(()=>getir(24).taslak)
  const [yanitlar,yaz]=useState(()=>alanlar.map((_,i)=>typeof eski?.yanitlar?.[i]==="string"?eski.yanitlar[i]:""))
  const [farkli,degistir]=useState(!!eski&&eski.iz!==p.girdi_izi)
  const satirlar=Object.entries(p.yillar)
  const tavan=Math.max(...satirlar.map(([,y])=>y.toplam))
  const dolu=yanitlar.filter(x=>x.trim()).length
  const konum=p.konum+" kayıtta geçerli koordinat çifti var. "+p.konumsuz+" kayıt nokta haritası dışında kalır."
  const sinir="Kanal dağılımı tek başına gerçek olay sayısının değiştiğini göstermez. Geçerli koordinat, noktanın çalışma alanında olduğunu garanti etmez."
  function kaydet(a:string[]){
    yaz(a)
    isle(24,{taslak:{iz:p.girdi_izi,yanitlar:a},uygulama:false})
    degistir(false)
  }
  function indir(){
    const metin=["Sınama · 24 · Sentetik hırsızlık kayıtları",kaynak,arac,
      ...satirlar.map(([t,y])=>t+" · mevcut "+y.mevcut+" · yeni "+y.yeni+" · toplam "+y.toplam+" · geçerli konum "+y.konum),
      konum,sinir,...uyarilar,"Girdi izi (SHA-256, sıralı anahtarlı sıkıştırılmamış boşluksuz JSON, UTF-8) "+p.girdi_izi,
      ...alanlar.map(([ad],i)=>"\n"+ad+"\n"+yanitlar[i].trim())].join("\n")
    const a=document.createElement("a")
    a.href=URL.createObjectURL(new Blob(["\ufeff",metin],{type:"text/plain;charset=utf-8"}))
    a.download="sinama-24-arastirma.txt"
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    isle(24,{uygulama:true,taslak:{iz:p.girdi_izi,yanitlar}})
  }
  return <section className="teslim">
    <figure aria-label="Yıllara göre kayıt kanalları" className="my-4 rounded-lg bg-slate-900 p-4 text-slate-100">
      <figcaption className="font-bold">Hırsızlık kayıtları · Sentetik veri</figcaption>
      <p>Turkuaz mevcut kanalı, sarı yeni kanalı gösterir.</p>
      {satirlar.map(([t,y])=><div key={t} className="my-4">
        <strong>{t} · {y.toplam} kayıt</strong>
        <div aria-hidden="true" className="my-1 flex h-4 overflow-hidden rounded bg-slate-700">
          <span className="bg-teal-400" style={{width:y.mevcut/tavan*100+"%"}}/>
          <span className="bg-amber-300" style={{width:y.yeni/tavan*100+"%"}}/>
        </div>
        Mevcut {y.mevcut} · Yeni {y.yeni} · Geçerli konum {y.konum}
      </div>)}
      <p>{konum}</p><p>{sinir}</p>
    </figure>
    <h3>Araştırma raporum</h3>
    <p>Yalnız sentetik veri kullanın. Taslak bu tarayıcıda saklanır. Altı alanı doldurup raporu indirin. Düzenleme sonrası tekrar indirin.</p>
    {farkli?<><p role="alert">Girdi değişti. Önceki taslağı yeni sayımlarla karşılaştırın.</p>
      <button onClick={()=>kaydet(yanitlar)}>Taslağı yeni veriyle düzenle</button></>:null}
    {alanlar.map(([ad,ipucu],i)=><div className="my-3" key={ad}><label htmlFor={"rapor-"+i}>{ad}</label>
      <p id={"ipucu-"+i}>{ipucu}</p>
      <textarea id={"rapor-"+i} aria-describedby={"ipucu-"+i} required readOnly={farkli} value={yanitlar[i]} onChange={e=>kaydet(yanitlar.map((x,j)=>i===j?e.target.value:x))}/>
    </div>)}
    <p role="status">{dolu} / {alanlar.length} alan dolu</p>
    <button disabled={farkli||dolu!==alanlar.length} onClick={indir}>Raporu indir</button>
  </section>
}
