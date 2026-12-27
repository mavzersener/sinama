import {useState,useEffect} from "react"
import {Database,Upload,Printer} from "lucide-react"
import type {Hiz} from "./Karsilastirma"
import "./banka.css"

type Tablo={yillik?:boolean;grup?:string;notu?:string;iz?:string;ad:string;satir:number;dislanan:number;toplam:number;gunluk:boolean;il:boolean;tarih:string;sayim:string;aylar:string[];sorun:string;baslik:number}
type Dosya={grup?:string;id:string;ad:string;tablolar:Tablo[];diger?:string[];elle?:number[]}
type Satir={mahalle:string;once:number;sonra:number;fark:number}
type Rapor={duyarlilik?:[number,number|null][];farklar:[string,number][];ortalama:number;ortanca:number;sapma:number|null;z:number|null;once:number;sonra:number;fark:number;yuzde:number|null;gun:number[];kapsam:number[];belirsiz:number[];tur:string;satirlar:Satir[];seri:[string,number][];hizlar:Record<string,Hiz&{oran1:number;oran2:number;hata?:string}>}
type GorusTip=React.ComponentType<{ders:number;bolge:string;alan:string}>
const f=(n:number,d=0)=>n.toLocaleString("tr-TR",{maximumFractionDigits:d})
const art=(n:number)=>(n>0?"+":"")+f(n)
const turkce:Record<string,string>={
  "Aggravated Assault":"Ağır saldırı","Arson":"Kundaklama","Auto Theft":"Motorlu araç hırsızlığı",
  "Burglary - Commercial":"İş yerine izinsiz giriş","Burglary - Residential":"Konuta izinsiz giriş",
  "Employee Theft":"Çalışan hırsızlığı","Fraud/Forgery":"Dolandırıcılık ve sahtecilik","Robbery":"Yağma",
  "Shoplifting":"Mağaza hırsızlığı","Simple Assault":"Basit saldırı","Threats":"Tehdit",
  "Theft from Vehicle":"Araçtan hırsızlık","Theft of Bicycle":"Bisiklet hırsızlığı","Theft from Residence":"Konuttan hırsızlık",
  "Harassment":"Taciz","Vandalism":"Mala zarar verme","Theft from Person":"Kişiden hırsızlık"
}
const adlandir=(x:string)=>turkce[x]?turkce[x]+" · "+x:x
const ay=(a:string)=>a.length===4?a:new Date(a+"-01T12:00:00").toLocaleDateString("tr-TR",{month:"long",year:"numeric"})
async function istek<T>(yol:string,init:RequestInit={}):Promise<T>{
  const r=await fetch("/api/banka"+yol,{...init,cache:"no-store",headers:{"X-Sinama":"banka"}})
  if(!r.ok){const e=await r.json().catch(()=>null);throw Error(typeof e?.detail==="string"?e.detail:"İşlem tamamlanamadı.")}
  return r.json()
}
function secili(d:Dosya){
  const list=d.tablolar
  const oncelik=list.findIndex(t=>!t.sorun&&(t.ad==="Auto Theft"||t.ad.endsWith(" · Kadın Cinayetleri")))
  if(oncelik>=0)return oncelik
  const es=list.findIndex(t=>!t.sorun&&t.gunluk&&t.il&&list.some(m=>!m.gunluk&&!m.sorun&&m.toplam===t.toplam))
  return es>=0?es:Math.max(0,list.findIndex(t=>!t.sorun))
}
function varsay(t:Tablo){
  const a=t.aylar
  if(t.yillik)return [a[Math.max(0,a.length-2)]||"",a[a.length-1]||""]
  const son=[...a].reverse().find(s=>["04","06","09","11"].includes(s.slice(5))&&a.includes((+s.slice(0,4)-1)+s.slice(4)))||a[a.length-1]||""
  const eski=(+son.slice(0,4)-1)+son.slice(4)
  return [a.includes(eski)?eski:a[Math.max(0,a.length-2)]||"",son]
}
export default function Banka({Gorus}:{Gorus:GorusTip}){
  const [filtre,filtrele]=useState("")
  const [liste,yaz]=useState<Dosya[]>([])
  const [id,sec]=useState("")
  const [no,sayfa]=useState(0)
  const [donem,degis]=useState(["",""])
  const [param]=useState(()=>new URLSearchParams(location.hash.split("?")[1]))
  const [seviye,gec]=useState([1,2].includes(Number(param.get("s")))?Number(param.get("s")):0)
  const [mesaj,bildir]=useState("Kaynaklar açılıyor…")
  const [bekle,kilitle]=useState(false)
  const [elle,ayar]=useState(false)
  const [alan,ata]=useState([1,1,1,0,0])
  const [veri,goster]=useState<{anahtar:string;r:Rapor}>()
  const [hata,uyar]=useState("")
  const d=liste.find(v=>v.id===id), t=d?.tablolar[no]
  const [ilk,son]=donem
  const anahtar=[id,no,ilk,son].join(".")
  const r=veri?.anahtar===anahtar?veri.r:null
  function ac(v:Dosya,n=secili(v)){
    if(filtre&&v.grup!==filtre)filtrele("")
    sec(v.id);sayfa(n);degis(varsay(v.tablolar[n]));uyar("")
  }
  useEffect(()=>{
    const c=new AbortController()
    istek<Dosya[]>("",{signal:c.signal}).then(l=>{
      yaz(l);bildir("")
      const kod=param.get("k")
      const v=kod?l.find(x=>x.id.slice(0,12)===kod):l.find(x=>x.tablolar.some(t=>t.gunluk&&t.il&&!t.sorun))||l[0]
      if(v){
        const n=param.has("n")?Number(param.get("n")):secili(v)
        if(!v.tablolar[n]){ac(v);bildir("Bağlantıdaki sayfa yok. Varsayılan seçim açıldı.");return}
        ac(v,n)
        const a=param.get("a"),b=param.get("b")
        if(a&&b&&[a,b].every(z=>v.tablolar[n].aylar.includes(z)))degis([a,b])
      }else if(kod)bildir("Bu kaynağa erişilemedi. Dosyayı yeniden yükleyin veya veri bankasını açın.")
    }).catch(()=>{if(!c.signal.aborted)bildir("Veri bankası açılamadı. Yerel sunucuyu kontrol edin.")})
    return ()=>c.abort()
  },[])
  useEffect(()=>{
    uyar("")
    if(!t||t.sorun||ilk>=son)return
    const q=new URLSearchParams({banka:"1",k:id.slice(0,12),n:String(no),a:ilk,b:son,s:String(seviye)})
    history.replaceState(history.state,"","#/kitap?"+q)
    if(window.parent!==window)window.parent.postMessage("sinama-gecis",location.origin)
  },[anahtar,t,seviye])
  useEffect(()=>{
    if(!t||t.sorun||ilk>=son)return
    const c=new AbortController()
    istek<Rapor>("/sonuc?"+new URLSearchParams({kimlik:id,sayfa:String(no),ilk,son}),{signal:c.signal})
      .then(r=>{if(!c.signal.aborted)goster({anahtar,r})})
      .catch(e=>{if(!c.signal.aborted)uyar(e.message)})
    return ()=>c.abort()
  },[anahtar,t])
  async function aktar(files:File[]){
    if(!files.length)return
    kilitle(true)
    const hatalar:string[]=[]
    let sonId=""
    try{
      for(const [j,file] of files.entries()){
        bildir((j+1)+" / "+files.length+" · "+file.name+" okunuyor…")
        try{
          const q=new URLSearchParams({ad:file.name})
          if(elle)q.set("esleme",[alan[0]-1,...alan.slice(1)].join(","))
          sonId=(await istek<{id:string}>("?"+q,{method:"POST",body:file})).id
        }catch(e){hatalar.push(file.name+" · "+String(e))}
      }
      const l=await istek<Dosya[]>("");yaz(l)
      const v=l.find(x=>x.id===sonId)
      if(v)ac(v)
      bildir((files.length-hatalar.length)+" dosya okundu. Aynı içerik tekrar eklenmez. "+hatalar.join(" / "))
    }catch{bildir("Katalog yenilenemedi.")}
    finally{kilitle(false)}
  }
  return <div className="egitim banka">
    {window.parent===window&&<a className="bk-giris" href={"/atolye/?ekran=banka&"+new URLSearchParams({k:id.slice(0,12),n:String(no),a:ilk,b:son,s:String(seviye)})}>Atölyede aç →</a>}
    <div className="bk-ust"><small><Database size={16}/> SINAMA &nbsp; / &nbsp; YEREL VERİ BANKASI</small><a href="#/kitap">Eğitim örneğine dön</a></div>
    <div className="bk-ust"><h1>Dönem karşılaştırması</h1>
    <label className="bk-yukle"><Upload size={16}/>{bekle?"Okunuyor…":"Excel veya CSV aktar"}<input disabled={bekle} type="file" accept=".xlsx,.xls,.xlsb,.xlsm,.csv" multiple onChange={e=>{const list=Array.from(e.target.files||[]);e.target.value="";void aktar(list)}}/></label></div>
    <details className="bk-ayar"><summary>{liste.length} benzersiz kaynak · {liste.flatMap(x=>x.tablolar).filter(x=>!x.sorun).length} uygun dizi · Aktarım ayarları</summary>
      <p>Dosya başına en çok 80 MB. Başlıklar ilk 10 satırda aranır. Sayım sütunu yoksa her satır bir kayıt sayılır. Yerel kataloğa dosya adı, alan eşlemesi ve toplu sayımlar kaydedilir. Aynı olayları içerebilen tablolar ayrı tutulur.</p>
      <label><input type="checkbox" checked={elle} onChange={e=>ayar(e.target.checked)}/> Bir sonraki aktarımda sütunları elle eşle</label>
      {elle&&<><p>Numaralandırma 1’den başlar. İl veya sayım yoksa 0 yazın. Dosyayı tekrar seçin.</p><div className="bk-form">{["Sayfa","Başlık satırı","Tarih sütunu","İl sütunu","Sayım sütunu"].map((x,j)=><label key={x}>{x}<input type="number" min={j<3?1:0} value={alan[j]} onChange={e=>ata(alan.map((v,i)=>i===j?Number(e.target.value):v))}/></label>)}</div></>}
      {t?.iz&&<p>{t.aylar.length} dönemlik sayım dizisiyle birebir eşleşen diğer sayfalar · {liste.flatMap(v=>v.tablolar.filter(x=>x!==t&&x.iz===t.iz).map(x=>v.ad+" / "+x.ad)).join(" · ")||"Yok"}. Eşleşme kayıtların tek tek aynı olduğunu göstermez. Kaynaklar birleştirilmez.</p>}
    </details>
    {mesaj&&<p role="status">{mesaj}</p>}
    {d&&t&&<>
    <div className="bk-grup" aria-label="Kaynak grupları" role="group">
      {["",...new Set(liste.map(x=>x.grup).filter((x):x is string=>!!x))].map(g=><button key={g} aria-pressed={g===filtre} onClick={()=>{
        const l=liste.filter(x=>!g||x.grup===g)
        const v=l.find(x=>x.tablolar.some(t=>t.yillik&&!t.sorun))||l.find(x=>x.tablolar.some(t=>!t.sorun))||l[0]
        if(g&&v)ac(v)
        filtrele(g)
      }}>{g||"Tümü"}</button>)}
    </div>
    <div className="bk-form">
      <label>Kaynak dosya<select value={id} onChange={e=>ac(liste.find(x=>x.id===e.target.value)!)}>{liste.filter(x=>!filtre||x.grup===filtre).map(x=><option key={x.id} value={x.id}>{x.ad}{x.elle?" · elle":""}{x.tablolar.every(t=>t.sorun)?" · kontrol":""}{x.diger?.length?" / "+x.diger.join(", "):""}</option>)}</select></label>
      <label>{t.yillik?"Dizi / olay türü":"Sayfa"}<select value={no} onChange={e=>ac(d,Number(e.target.value))}>{d.tablolar.map((v,i)=><option key={i} value={i}>{i+1}. {adlandir(v.ad)}{v.sorun?" · kontrol":""}</option>)}</select></label>
      {(t.yillik?["Önceki yıl","Sonraki yıl"]:["Önceki ay","Sonraki ay"]).map((x,i)=><label key={x}>{x}<select disabled={!!t.sorun} value={donem[i]} onChange={e=>degis(donem.map((v,j)=>i===j?e.target.value:v))}>{t.aylar.map(a=><option key={a} value={a}>{ay(a)}</option>)}</select></label>)}
    </div>
    <p className="bk-meta">{t.tarih&&<>Tarih · {t.tarih}　 Sayım · {t.sayim}　</>}{f(t.satir)} satır{t.baslik>0&&<>　 {f(t.toplam)} toplam　 {t.aylar.length} {t.yillik?"yıl":"ay"}　 {f(t.dislanan)} dışlanan satır</>}</p>
    {t.dislanan>0&&<p role="alert">Tarih veya sayım değeri geçersiz satırlar dışlandı. Sonucu kullanmadan önce eşlemeyi doğrulayın.</p>}
    {t.sorun||ilk>=son||hata?<p className="uyari" role="alert">{d.grup==="Suç tasnifleri"?"Sınıflandırma tablosu. Satır adedi olay sayısı olarak kullanılamaz.":t.sorun||hata||"İlk tarih ikinci tarihten önce olmalı."}</p>:!r?<p role="status">Hesaplanıyor…</p>:<>
      <div className="seviyeler">{["Temel","Taktik","İleri"].map((x,i)=><button key={x} aria-pressed={seviye===i} onClick={()=>gec(i)}>{x}</button>)}</div>
      {t.yillik?<Yillik t={t} r={r} s={seviye} ilk={ilk} son={son}/>:<>
        {(t.notu||d.grup)&&<div className="bk-not"><b>{t.grup||d.grup}</b> · {t.notu||"Taktik çalışma dosyası. Satırlar doğrulanmış olaylar olarak yorumlanamaz."}</div>}
        <Sonuclar key={anahtar} r={r} s={seviye} ilk={ilk} son={son}/>
      </>}
      <p className="bk-imza">{d.ad} · {t.ad} · {ay(ilk)} → {ay(son)} · {id.slice(0,10)}</p>
      <button className="arac" onClick={()=>window.print()}><Printer size={16}/> Yazdır / PDF</button>
      <Gorus key={anahtar+seviye} ders={[3,13,18][seviye]} bolge={anahtar} alan="Veri bankası"/>
    </>}
    </>}
  </div>
}

function Yillik({r,s,t,ilk,son}:{r:Rapor;s:number;t:Tablo;ilk:string;son:string}){
  const seri=r.seri
  const ust=Math.max(1,...seri.map(z=>z[1]))
  const en=Math.max(1,...r.farklar.map(z=>Math.abs(z[1])))
  const degisim=r.yuzde==null?"Başlangıç sıfır":"%"+f(Math.abs(r.yuzde),2)+(r.fark===0?" sabit":r.fark>0?" artış":" azalış")
  return <section className="yillik">
    <small>{t.grup}　 /　 {["Temel","Taktik","İleri"][s]}</small>
    <h2>{adlandir(t.ad)}</h2>
    <div className="bk-sayilar" role="status">{[[ilk,f(r.once)],[son,f(r.sonra)],["Net fark",art(r.fark)],["Değişim",degisim]].map(([k,v])=><div key={k}>{k}<b>{v}</b></div>)}</div>
    {s===0&&<>
      <h3>Yıllık kayıtlar</h3>
      {seri.map(([y,n])=><div key={y} className="bk-bar"><span>{y}</span><div><i style={{width:100*n/ust+"%",background:y===son?"#5eead4":y===ilk?"#9db5de":"#547296"}}/></div><b>{f(n)}</b></div>)}
      <p>Seçilen iki yılın toplamları karşılaştırılır. Grafikte son seçili yıla kadar mevcut bütün yıllar yer alır.</p>
    </>}
    {s===1&&<>
      <h3>Değişim hangi dönemde yoğunlaştı?</h3>
      <p>Ardışık iki gözlemin farkı gösterilir. Yıl atlamalarında fark bütün aralığı kapsar.</p>
      {r.farklar.map(([y,n])=><div className="bk-grid bk-oran" key={y}><span>{y}</span><span className="bk-iz"><i style={{height:12,top:1,left:(50+50*Math.min(0,n)/en)+"%",width:50*Math.abs(n)/en+"%",background:n<0?"#ffb276":"#5eead4"}}/></span><b>{art(n)}</b></div>)}
      <p>Turuncu azalışı, turkuaz artışı gösterir. Sınıflama veya kayıt kapsamındaki değişiklikleri karşılaştırmadan önce kontrol edin.</p>
    </>}
    {s===2&&<>
      <h3>{son} geçmiş yıllara göre nerede?</h3>
      <p>Karşılaştırma dönemi {seri.slice(0,-1).map(x=>x[0]).join(", ")}. Son yıl ortalamaya dahil edilmedi.</p>
      {[["Ortalama",r.ortalama],["Ortanca",r.ortanca],[son,r.sonra]].map(([ad,n])=><div className="bk-bar" key={ad}><span>{ad}</span><div><i style={{width:100*Number(n)/ust+"%",background:ad===son?"#5eead4":"#9db5de"}}/></div><b>{f(Number(n),2)}</b></div>)}
      <div className="bk-not">Örneklem standart sapması　<b>{r.sapma==null?"Tanımsız":f(r.sapma,2)}</b>　 Standartlaştırılmış fark　<b>{r.z==null?"Tanımsız":f(r.z,2)}</b></div>
      <p>{r.z==null?"Standartlaştırma için en az iki farklı geçmiş değer gerekir.":"Son sayıdan geçmiş ortalama çıkarılıp geçmiş standart sapmaya bölündü."} Az sayıda gözlemle bu değer yalnız betimleyicidir. Nüfusa göre risk ya da anlamlılık sonucu vermez.</p>
    </>}
    <p className="bk-meta">{t.notu}</p>
  </section>
}
function Sonuclar({r,s,ilk,son}:{r:Rapor;s:number;ilk:string;son:string}){
  const [yer,sec]=useState("Tümü")
  const [aySec,oku]=useState("")
  const h=r.hizlar[yer],top=Math.max(1,r.once,r.sonra),m=Math.max(1,...r.satirlar.map(z=>Math.abs(z.fark)))
  const d=Math.max(1,...r.seri.map(z=>z[1]))
  const aralik=Object.entries(r.hizlar)
  const sinir=Math.max(.25,...aralik.flatMap(([,v])=>[v.ga_alt,v.ga_ust]).map(v=>v?Math.abs(Math.log2(v)):0))*1.1
  const x=(v:number)=>50+50*Math.log2(v)/sinir
  const artis=r.fark>=0
  const eksik=r.kapsam.some((n,i)=>n>0&&n<r.gun[i])
  const metin=r.yuzde===null?"Başlangıç sıfır":r.fark===0?"Değişmedi":"%"+f(Math.abs(r.yuzde),2)+(artis?" artış":" azalış")
  const uygun=h&&h.ga_alt!=null&&h.ga_ust!=null
  return <section>
    <small>{["01　 KAYIT SAYISI","02　 FARKIN DAĞILIMI","03　 KOŞULLU POISSON"][s]}　 /　 {ay(ilk)} → {ay(son)}</small>
    <div className="bk-sayilar" role="status">
      {[[ay(ilk),f(r.once)],[ay(son),f(r.sonra)],["Net fark",art(r.fark)],["Değişim",metin]].map(([k,v])=><div key={k}>{k}<b>{v}</b></div>)}
    </div>
    {s===0&&<>
      <h2>İki ayda kaç kayıt var?</h2>
      {[r.once,r.sonra].map((n,i)=><div className="bk-bar" key={i}><span>{ay(i?son:ilk)}</span><div><i style={{width:n/top*100+"%",background:i?"#5eead4":"#9db5de"}}/></div><b>{f(n)}</b></div>)}
      <p>İkinci ayda {r.fark===0?"aynı sayıda":f(Math.abs(r.fark))+(artis?" daha fazla":" daha az")} kayıt var. Dönemler sırasıyla {r.gun[0]} ve {r.gun[1]} takvim günü. Günlük hızları İleri sekmesinde karşılaştırın.</p>
    </>}
    {s===1&&r.tur!=="Ay"&&<>
      <h2>{r.tur==="İl"?"İllerin net değişime katkısı":"Ayın hangi günlerinde fark oluştu?"}</h2>
      <div className="bk-grid bk-head"><span>{r.tur}</span><span>Azalış　│　Artış</span><span>Önce</span><span>Sonra</span><span>Fark</span></div>
      {r.satirlar.map(z=><button key={z.mahalle} className="bk-grid" aria-pressed={yer===z.mahalle} aria-disabled={!!r.duyarlilik} onClick={()=>!r.duyarlilik&&sec(yer===z.mahalle?"Tümü":z.mahalle)}>
        <span>{z.mahalle}</span><span className="bk-iz"><i style={{left:(50+50*Math.min(0,z.fark)/m)+"%",width:50*Math.abs(z.fark)/m+"%",background:z.fark<0?"#ffb276":"#5eead4"}}/></span>
        <span>{f(z.once)}</span><span>{f(z.sonra)}</span><b>{art(z.fark)}</b>
      </button>)}
      <p>{r.tur==="İl"?"Her ay en az 10 kayıt bulunan illerden mutlak farkı en büyük altısı ayrı gösterilir. Kalanlar tek grupta toplanır. İl bilgisi tanınmayan kayıtlar "+r.belirsiz.join(" ve ")+".":"Günler yedişer günlük gruplara ayrıldı. Son grup ayın son gününe kadar devam eder."}{!r.duyarlilik&&" Bir satır seçip İleri sekmesine geçebilirsiniz."}</p>
    </>}
    {(s===0||s===1&&r.tur==="Ay")&&<>
      <h2>Aylık seyir</h2>
      <div className="bk-seri">{r.seri.map(([a,n])=><button key={a} title={ay(a)+" · "+f(n)} aria-label={ay(a)+" · "+f(n)} onClick={()=>oku(a)} style={{height:Math.max(2,100*n/d)+"%",background:a===(aySec||son)?"#5eead4":"#7698c7"}}/>)}</div>
      <div className="bk-ust"><span>{ay(ilk)}</span><b>{ay(r.seri.find(z=>z[0]===aySec)?.[0]||son)} · {f(r.seri.find(z=>z[0]===aySec)?.[1]??r.sonra)}</b><span>{ay(son)}</span></div>
      <p className="bk-meta">Yalnız verisi olan aylar görünür. Bir çubuk seçerek sayımı okuyun.</p>
      {s===1&&<p>Aylık toplamların il veya gün ayrıntısı yok. Karşılaştırma seçilen dönemdeki aylarla sınırlıdır.</p>}
    </>}
    {s===2&&r.duyarlilik&&<>
      <h2>Gün seçimi ortalamayı nasıl değiştiriyor?</h2>
      <p>İlk çubuk tüm takvim günlerini, ikincisi en az bir kayıt görülen günleri kullanır.</p>
      {r.duyarlilik.map((x,j)=><div key={j}><b>{ay(j?son:ilk)} · {r.kapsam[j]} / {r.gun[j]} gün</b>
        {x.map((n,k)=><div key={k} className="bk-bar"><span>{k?"Kayıtlı gün":"Tüm günler"}</span><div><i style={{background:k?"#5eead4":"#9db5de",width:100*(n??0)/Math.max(1,...r.duyarlilik!.flat().map(y=>y??0))+"%"}}/></div><b>{n===null?"—":f(n,2)}</b></div>)}
      </div>)}
      <p>Veri toplama takvimi bilinmiyor. Bu ortalamalardan suç riski çıkarılamaz.</p>
    </>}
    {s===2&&!r.duyarlilik&&<>
      <h2>Günlük kayıt hızı nasıl değişti?</h2>
      <div className="bk-grid bk-head bk-oran"><span>Seçim</span><span>Azalış　│　Artış</span><span>Oran</span></div>
      {aralik.map(([k,v])=><button key={k} className="bk-grid bk-oran" onClick={()=>sec(k)} aria-pressed={k===yer}>
        <span>{k}</span><span className="bk-iz">{!!v.ga_alt&&!!v.ga_ust&&!!v.oran_orani&&<><i style={{left:x(v.ga_alt)+"%",width:x(v.ga_ust)-x(v.ga_alt)+"%"}}/><em style={{left:x(v.oran_orani)+"%"}}/></>}</span>
        <b>{v.oran_orani==null?"—":f(v.oran_orani,4)}</b>
      </button>)}
      <p className="bk-meta">Nokta hız oranını, çizgi %95 güven aralığını gösterir. Logaritmik ölçekte orta çizgi 1’dir. Sıfır ve sınırsız değerler çizilmez.</p>
      {h&&<div className="bk-not" role="status"><b>{yer} · {h.hata|| (uygun?"%95 güven aralığı "+f(h.ga_alt!,4)+" – "+f(h.ga_ust!,4):"İki sonlu sınır hesaplanamadı")}</b>
        {!h.hata&&<p>Günlük ortalama {f(h.oran2,2)} → {f(h.oran1,2)} kayıt. İki yönlü p {h.p<.00001?"< 0,00001":"= "+f(h.p,5)}. {uygun&&(h.ga_alt!<=1&&h.ga_ust!>=1?"Aralık eşit hızla uyumlu.":"Aralık 1’i içermiyor.")}</p>}
      </div>}
      <p>Gün sayısı esas alındı. Kayıtlar bağımsız ve dönem içinde hız sabit varsayıldı. Tekrarlar ve kümelenme belirsizliği artırabilir. Alt grup sonuçları keşif amaçlıdır.</p>
    </>}
    {eksik&&<p role="alert" className="uyari">Kayıt görülen günler {r.kapsam[0]}/{r.gun[0]} ve {r.kapsam[1]}/{r.gun[1]}. Kayıtsız günlerin nedeni bilinmiyor. {!r.duyarlilik&&"Hızlar tüm takvim günleri gözlenmiş varsayımıyla hesaplandı."}</p>}
    <p className="bk-meta">Kayıt sayısı benzersiz kişi veya olay sayısını doğrulamaz. Nüfus, denetim ve bildirim düzeyi hesaba katılmadı.</p>
  </section>
}
