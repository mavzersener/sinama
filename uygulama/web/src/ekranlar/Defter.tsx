import {useEffect, useState} from "react"
import bolumler from "./bolumler.json"

type Not = {ders:number;alan:string;bolge:string;tur:string;yazi:string;incelendi?:boolean}
type Satir = {anahtar:string; ham:string; kayit:Not}
export const onEk="sinama.egitim.v1."
export const yenile=()=>window.dispatchEvent(new Event("sinama-gorus"))

export default function Defter({indir}:{indir:(ad:string,metin:string)=>void}){
  const [notlar,yaz]=useState<Satir[]>([])
  const [uyari,bildir]=useState("")
  const [acik,filtrele]=useState(false)
  useEffect(()=>{
    function oku(){
      const liste:Satir[]=[]
      let sorun=false
      try{
        for(let i=0;i<localStorage.length;i++){
          const anahtar=localStorage.key(i)
          if(!anahtar?.startsWith(onEk))continue
          try{
            const ham=localStorage.getItem(anahtar)!
            const kayit:Not=JSON.parse(ham)
            if(!Number.isInteger(kayit.ders)||!bolumler[kayit.ders-1]||
              ![kayit.alan,kayit.bolge,kayit.tur,kayit.yazi].every(v=>typeof v==="string")
              ||anahtar!==onEk+kayit.ders+"."+kayit.bolge+"."+kayit.alan){sorun=true;continue}
            liste.push({anahtar,ham,kayit})
          }catch{sorun=true}
        }
      }catch{sorun=true}
      yaz(liste.sort((a,b)=>a.kayit.ders-b.kayit.ders))
      bildir(sorun?"Bazı yerel kayıtlar okunamadı.":"")
    }
    oku()
    window.addEventListener("sinama-gorus",oku)
    window.addEventListener("storage",oku)
    return ()=>{window.removeEventListener("sinama-gorus",oku);window.removeEventListener("storage",oku)}
  },[])
  const liste=notlar.filter(s=>!acik||!s.kayit.incelendi)
  function isaretle({anahtar,kayit,ham}:Satir){
    try{
      if(localStorage.getItem(anahtar)!==ham){yenile();bildir("Kayıt değişti. Güncel görüşü kontrol edin.");return}
      localStorage.setItem(anahtar,JSON.stringify({...kayit,incelendi:!kayit.incelendi}))
      yenile()
    }catch{bildir("İnceleme durumu kaydedilemedi.")}
  }
  return <details className="defter">
    <summary>Görüş defteri · {notlar.length} kayıt</summary>
    <p>Yalnızca bu cihazdaki bu tarayıcı profilinin görüşleri listelenir. Yeni bir düzeltme kaydı tekrar incelemeye açar. Görüşler otomatik olarak paylaşılmaz.</p>
    {uyari&&<p role="alert">{uyari}</p>}
    <div className="flex items-center gap-4 flex-wrap">
      <label><input type="checkbox" checked={acik} onChange={e=>filtrele(e.target.checked)}/> İnceleme bekleyenler</label>
      <button disabled={!liste.length} onClick={()=>indir("sinama-gorusler.json",JSON.stringify(liste.map(s=>s.kayit),null,2))}>Listeyi indir</button>
    </div>
    {!liste.length&&<p>Bu görünümde kayıt yok.</p>}
    {liste.map(s=><article key={s.anahtar}>
      <strong>{s.kayit.ders}. {bolumler[s.kayit.ders-1].ad}</strong>
      <div>{s.kayit.alan} · {s.kayit.bolge} · {s.kayit.tur}</div>
      <p className="whitespace-pre-wrap break-words">{s.kayit.yazi}</p>
      <button onClick={()=>isaretle(s)}>{s.kayit.incelendi?"Yeniden aç":"İncelendi olarak işaretle"}</button>
    </article>)}
  </details>
}
