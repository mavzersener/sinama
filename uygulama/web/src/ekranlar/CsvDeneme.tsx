import {useRef,useState} from "react"
import {TemelSonuc} from "./GorselSonuc"
import type {ComponentProps} from "react"

type Veri=ComponentProps<typeof TemelSonuc>["s"] & {kaynak:string}
type Props={ornek:Veri;indir:(ad:string,metin:string)=>void}
const alanlar=["Mahalle adı","Önceki 30 gün","Son 30 gün"]
export default function CsvDeneme({ornek,indir}:Props){
  const [tablo,yukle]=useState<string[][]>([])
  const [sira,esle]=useState([0,1,2])
  const [sonuc,goster]=useState<Veri|null>(null)
  const [hata,uyar]=useState("")
  const [bekle,kilitle]=useState(false)
  const dosya=useRef<HTMLInputElement>(null)
  const kaynak=ornek.mahalleler
  function temizle(){goster(null);uyar("")}
  async function oku(f?:File){
    temizle();yukle([]);esle([0,1,2])
    if(!f)return
    kilitle(true)
    try{
      if(f.size>4096)return uyar("Dosya 4 KiB sınırını aşıyor. Hiçbir satır alınmadı.")
      const metin=new TextDecoder("utf-8",{fatal:true}).decode(await f.arrayBuffer())
      const satir=metin.replace(/\r?\n$/,"").split(/\r?\n/)
      const ayrac=satir[0].includes(";")?";":","
      const t=satir.map(x=>x.split(ayrac).map(y=>y.trim()))
      if(t.length!==kaynak.length+1)return uyar("Beklenen mahalle sayısı "+kaynak.length+". Okunan satır sayısı "+(t.length-1)+".")
      const bozuk=t.findIndex(x=>x.length!==3)
      if(bozuk>=0)return uyar((bozuk+1)+". satırda üç alan gerekli.")
      if(new Set(t[0]).size!==3||t[0].some(x=>!x||x.length>32))return uyar("Üç farklı, kısa ve dolu sütun başlığı gerekli.")
      yukle(t)
      const otomatik=["mahalle","once","sonra"].map(x=>t[0].indexOf(x))
      esle(otomatik.includes(-1)?[-1,-1,-1]:otomatik)
    }catch{uyar("Dosya okunamadı. UTF-8 biçimini kullanın.")}
    finally{kilitle(false)}
  }
  async function hesapla(bolge:string){
    if(bekle)return
    temizle()
    if(sira.includes(-1)||new Set(sira).size!==3)return uyar("Her alan için farklı bir sütun seçin.")
    const satirlar=tablo.slice(1).map(row=>sira.map(i=>row[i]))
    const kalan=new Set(kaynak.map(x=>x.mahalle))
    for(const [i,[ad,a,b]] of satirlar.entries()){
      if(!kalan.delete(ad))return uyar((i+2)+". satırda bilinmeyen veya tekrarlanan mahalle.")
      if(![a,b].every(x=>/^[0-9]{1,5}$/.test(x)))return uyar((i+2)+". satırdaki sayımlar 0–99999 arasında tam sayı olmalı.")
    }
    kilitle(true)
    try{
      const r=await fetch("/api/egitim/donem?bolge="+encodeURIComponent(bolge),{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({satirlar})})
      if(!r.ok)throw Error()
      goster(await r.json())
    }catch{uyar("Karşılaştırma alınamadı. Yerel eğitim sunucusunu kontrol edin.")}
    finally{kilitle(false)}
  }
  return <section className="mt-4">
    <h2>Sentetik CSV ile deneme</h2>
    <p>Örneği indirip sayımları değiştirin. Dört mahalleyi birer kez kullanın. Yalnız sentetik hırsızlık sayılarını girin. Dosya kaydedilmez.</p>
    <p>UTF-8 · Virgül veya noktalı virgül · Tırnaksız üç sütun · En çok 4 KiB</p>
    <fieldset disabled={bekle} className="grid gap-3 min-w-0">
      <button onClick={()=>indir("guneydere.csv","\ufeffmahalle,once,sonra\r\n"+kaynak.map(m=>[m.mahalle,m.once,m.sonra].join(",")).join("\r\n"))}>Örnek CSV indir</button>
      <input className="w-full min-w-0" type="file" ref={dosya} aria-label="Sentetik CSV seç" accept=".csv" onChange={e=>oku(e.target.files?.[0])}/>
      {tablo.length>0&&<>
        <div className="grid gap-3 sm:grid-cols-3">{alanlar.map((ad,i)=><label key={ad}>{ad}
          <select className="block w-full" value={sira[i]} onChange={e=>{temizle();esle(sira.map((x,j)=>i===j?Number(e.target.value):x))}}>
            <option value={-1}>Sütun seçin</option>
            {tablo[0].map((x,j)=><option key={j} value={j}>{x}</option>)}
          </select></label>)}</div>
        <button onClick={()=>hesapla("Tümü")}>Kontrol et ve karşılaştır</button>
        <button onClick={()=>{if(dosya.current)dosya.current.value="";oku()}}>Denemeyi temizle</button>
      </>}
    </fieldset>
    {bekle&&<p role="status">Kontrol ediliyor…</p>}
    {hata&&<p className="uyari" role="alert">{hata}</p>}
    {sonuc&&<>
      <p role="status">{sonuc.kaynak} · {sonuc.mahalleler.length} mahalle doğrulandı</p>
      <TemelSonuc s={sonuc} sec={hesapla}/>
      <p>Kayıt değişimi suç düzeyinin değiştiğini tek başına göstermez. Dönemlerin eşit uzunlukta olduğunu doğrulayın.</p>
      <button onClick={()=>indir("sentetik-deneme.json",JSON.stringify(sonuc,null,2))}>Deneme sonucunu indir</button>
    </>}
  </section>
}
