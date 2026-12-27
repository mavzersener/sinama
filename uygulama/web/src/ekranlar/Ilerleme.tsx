import {useEffect,useState} from "react"
import liste from "./bolumler.json"

type Durum={taslak?:{iz:string;yanitlar:string[]};ziyaret?:boolean; yanit?:number; uygulama?:boolean; secim?:Record<number,string>}
const anahtar=(n:number)=>"sinama.ogrenme.v1."+n
export function getir(n:number):Durum{
  try{
    const veri=JSON.parse(localStorage.getItem(anahtar(n))||"{}")
    return veri&&typeof veri==="object"?veri:{}
  }catch{return {}}
}
export function isle(n:number,d:Durum){
  try{
    localStorage.setItem(anahtar(n),JSON.stringify({...getir(n),...d}))
    window.dispatchEvent(new Event("ogrenme"))
  }catch{window.dispatchEvent(new Event("kayit-yok"))}
}
export function Ilerleme({no,sifirla}:{no:number;sifirla:()=>void}){
  const [,yenile]=useState(0)
  const [sor,onay]=useState(false)
  const [hata,uyar]=useState(false)
  useEffect(()=>{
    function degisti(){yenile(v=>v+1)}
    function sorun(){uyar(true)}
    window.addEventListener("ogrenme",degisti)
    window.addEventListener("storage",degisti)
    window.addEventListener("kayit-yok",sorun)
    onay(false)
    isle(no,{ziyaret:true})
    return ()=>{
      window.removeEventListener("ogrenme",degisti)
      window.removeEventListener("storage",degisti)
      window.removeEventListener("kayit-yok",sorun)
    }
  },[no])
  const durum=liste.map(x=>getir(x.no))
  const tam=durum.filter((x,i)=>x.uygulama&&x.yanit===liste[i].dogru).length
  return <>
    {hata&&<p role="alert">Tarayıcı ilerlemeyi kaydedemedi. Depolama iznini kontrol edin.</p>}
    <details className="defter">
      <summary>Öğrenme kaydım · {tam} / {liste.length} bölüm tamamlandı</summary>
      <progress aria-label="Tamamlanan bölüm" className="w-full accent-teal-400" value={tam} max={liste.length}/>
      <p>Bu tarayıcıda saklanır. Tamamlama için uygulamayı bitirin ve bölüm sorusunu doğru yanıtlayın. Bu kayıt bir sınav puanı değildir.</p>
      <ol>{liste.map((x,i)=>{
        const d=durum[i]
        return <li key={x.no} className="py-2 border-b border-slate-700">
          <a aria-current={x.no===no?"page":undefined} className="underline" href={"#/kitap?bolum="+x.no}>{x.no}. {x.ad}</a>
          <div className="text-slate-300">{d.ziyaret?"Açıldı":"Açılmadı"} · {d.yanit==null?"Soru bekliyor":d.yanit===x.dogru?"Doğru yanıt":"Yanıtı gözden geçir"} · {d.uygulama?"Uygulama tamam":"Uygulama bekliyor"}</div>
        </li>
      })}</ol>
      {sor&&no===24&&<p>Bu işlem araştırma taslağını da siler.</p>}
      {sor?<div className="flex gap-2"><button onClick={()=>{
        try{localStorage.removeItem(anahtar(no));isle(no,{ziyaret:true});sifirla();onay(false)}catch{uyar(true)}
      }}>Bu bölümü sıfırla</button><button onClick={()=>onay(false)}>Vazgeç</button></div>:
      <button className="mt-3" onClick={()=>onay(true)}>Bölüm ilerlemesini temizle</button>}
    </details>
  </>
}
