import { useEffect, useState, useRef, type ReactNode } from 'react'
import {useStore, type NodeData} from '../store/useStore'
import {getNodeDefinition} from '../nodes/nodeDefinitions'
import './merkez.css'

const sekmeler=['Akış editörü','Veri bankası','Kitap · 24 bölüm','Araç testleri','Eğitim örneği']
type Test={ad:string;durum:string;kaynak:string;notu:string;kod:number;aciklama:string;yeniden?:boolean;grafik?:[string,...number[]][];zaman?:string}
function Grafikler({liste}:{liste:Test[]}){
 const [mod,degis]=useState(0)
 const [yil,yilSec]=useState(2024)
 const kaynak=liste.find(x=>x.ad===['brifing_uret','frekans','aoristik'][mod])
 const zaman=liste.find(x=>x.ad==='frekans')?.zaman
 if(!kaynak?.grafik)return null
 const d=eksen(yil)
 function eksen(y:number){
   return (kaynak?.grafik||[]).map(([ad,...v])=>({ad,ilk:mod?0:v[y-2019],son:mod?v[0]:v[y-2018]}))
 }
 const ust=Math.max(1,...d.flatMap(x=>[x.ilk,x.son]))
 const say=(n:number)=>n.toLocaleString('tr-TR',{maximumFractionDigits:2})
 return <section className="mz-grafik" aria-label="Test grafikleri">
 <div className="mz-sec">{['6 suç türü','Şiddet anketi','Saat aralıkları'].map((x,i)=><button key={x} aria-pressed={i===mod} onClick={()=>degis(i)}>{x}</button>)}
 {mod===0&&<select aria-label="Karşılaştırma yılı" value={yil} onChange={e=>yilSec(Number(e.target.value))}>{[2024,2023,2022,2021,2020,2019].map(y=><option key={y} value={y}>{y-1} → {y}</option>)}</select>}</div>
 <h2>{mod===0?'Yıllık kayıt sayıları':mod===1?'Anket yanıtları · bildirilen şiddet türü':'Zaman aralıkları · saatlere göre ağırlık'}</h2>
 <p>{mod===0?<><span style={{color:'#aabafa'}}>■ {yil-1}</span>　<span style={{color:'#61dec8'}}>■ {yil}</span>　Son sütun net değişimi gösterir.</>:mod===1?'Her satır bir anket yanıtıdır. Türler yanıt formundaki grupları gösterir.':'Her kayıt saatlere bölünerek dağıtıldı. Sayılar tahmini ağırlıktır.'}</p>
 <div className={mod===2?'mz-saat':''}>{d.map(x=><div className="mz-cubuk" key={x.ad}>
 <span>{x.ad}</span><div>{mod===0&&<i style={{width:100*x.ilk/ust+'%',background:'#aabafa'}}/>}<i style={{width:100*x.son/ust+'%'}}/></div>
 <strong>{mod===0?say(x.ilk)+' → ':''}{say(x.son)}</strong>
 {mod===0&&<b>{x.son>x.ilk?'+':''}{say(x.son-x.ilk)}</b>}</div>)}</div>
 <small>{kaynak.kaynak.split(' · ')[0]} · {kaynak.ad} · {zaman?.replace('T',' ')}{mod!==1?' · Çalışma dosyası, saha kaynağı doğrulanmadı.':''}</small>
 </section>
}
function Testler(){
 const [dokuz,secDokuz]=useState(()=>new URLSearchParams(location.search).get('grup')==='9')
 const [liste,yaz]=useState<Test[]>([])
 const [ara,filtre]=useState('')
 const [durum,sec]=useState('')
 const [hata,bildir]=useState('')
 useEffect(()=>{fetch('/api/banka/testler',{headers:{'X-Sinama':'banka'},cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(yaz).catch(()=>bildir('Test özeti okunamadı.'))},[])
 const gruplar=[...new Set(liste.map(x=>x.durum))]
 const gorunen=liste.filter(x=>(!dokuz||x.yeniden)&&(!durum||x.durum===durum)&&(x.ad.replaceAll('_',' ')+' '+x.ad+' '+x.aciklama+' '+x.kaynak+' '+x.notu).toLocaleLowerCase('tr').includes(ara.toLocaleLowerCase('tr')))
 return <div className="mz-rapor">
 <small>SINAMA　 /　 YEREL KOŞU</small><h1>{liste.length} araç · Test sonuçları</h1>
 <p>Son kayıtlı sunucu testi. Her araç için son deneme gösterilir. Hesabın çalışması, bulgunun saha geçerliliğini doğrulamaz.</p>
 <div className="mz-kart">{gruplar.map(g=>{const n=liste.filter(x=>x.durum===g).length;return <button key={g} aria-pressed={g===durum} onClick={()=>sec(g===durum?'':g)}><b>{n}</b>{g}<i style={{width:100*n/liste.length+'%',background:['Eksik girdi','İşlev testi','Çalışma dosyası'].includes(g)?'#ffbf79':'#56dbca'}}/></button>})}</div>
 {!dokuz&&<Grafikler liste={liste}/>}
 <details><summary>Örneklem ve sınırlar</summary><p>Grafikler seçili araçların toplu sonuçlarını ve brifing girdilerini gösterir. Örneklem araçtan araca değişir. Anket yanıtları, yıllık sayımlar ve konumlu kayıtlar ayrı işlendi. Yuvarlanmış konumlar ve benzer kayıtlar yakınlık ölçülerini etkileyebilir. İşlev testleri saha yorumu için yetersizdir. Çalışma dosyalarının olay kaynağı doğrulanmadı. Oturum testleri iş akışını sınar. Kişi ve adres ayrıntıları gösterilmez.</p></details>
 {liste.some(x=>x.yeniden)&&<button style={{marginRight:12}} aria-pressed={dokuz} onClick={()=>{secDokuz(!dokuz);sec('');filtre('')}}>{dokuz?'Tüm araçları göster':'Önceki 9 araç'}</button>}
 <input placeholder="Araç, kaynak veya açıklama" aria-label="Araç ara" value={ara} onChange={e=>filtre(e.target.value)}/> {gorunen.length} sonuç
 {hata&&<p role="alert">{hata}</p>}
 {gorunen.map(t=><article key={t.ad}><div><strong>{t.ad}</strong>{t.yeniden&&<small>　Yeniden sınandı</small>}<p>{t.aciklama}</p></div><div><b>{t.durum}</b> · {t.kaynak}<p>{t.notu}</p></div></article>)}
 </div>
}

const yollar=['akis','banka','kitap','test','egitim']
function aktifSekme(){
 return Math.max(0,yollar.indexOf(new URLSearchParams(location.search).get('ekran')||'akis'))
}
function bankaAdresi(){
 const q=new URLSearchParams(location.search)
 const a=new URLSearchParams({banka:'1'})
 for(const k of ['k','n','a','b','s'])if(q.has(k))a.set(k,q.get(k)!)
 return '/#/kitap?'+a
}
function kitapAdresi(){
 const n=Number(new URLSearchParams(location.search).get('bolum'))
 return '/#/kitap?bolum='+(Number.isInteger(n)&&n>=1&&n<=24?n:1)
}
function disAdres(i:number,adres:string){
 const q=new URLSearchParams({ekran:yollar[i]})
 const p=new URLSearchParams(adres.split('?')[1])
 for(const k of ['k','n','a','b','s','bolum'])if(p.has(k))q.set(k,p.get(k)!)
 return '?'+q
}

export default function Merkez({children}:{children:ReactNode}){
 const [tab,sec]=useState(aktifSekme)
 const [mesaj,bildir]=useState('')
 const ref=useRef<HTMLIFrameElement>(null)
 const adresler=useRef(['',bankaAdresi(),kitapAdresi(),'','/#/kitap'])
 const [version,artir]=useState(0)
 const [src,yukle]=useState(adresler.current[tab])
 function git(i:number,hedef=adresler.current[i]){
   if(i===tab)return
   adresler.current[i]=hedef
   const url=disAdres(i,hedef)
   if(location.search!==url)history.pushState(history.state,'',url)
   artir(v=>v+1);yukle(hedef);sec(i);bildir('')
 }
 useEffect(()=>{
   function geri(){
     const i=aktifSekme()
     const hedef=i===1?bankaAdresi():i===2?kitapAdresi():adresler.current[i]
     adresler.current[i]=hedef
     artir(v=>v+1);yukle(hedef);sec(i);bildir('')
   }
   function aktar(e:MessageEvent){
     if(e.origin!==location.origin||e.source!==ref.current?.contentWindow||e.data!=='sinama-gecis')return
     const hash=ref.current?.contentWindow?.location.hash
     if(!hash?.startsWith('#/kitap'))return
     const p=new URLSearchParams(hash.split('?')[1])
     const i=p.has('banka')?1:p.has('bolum')?2:4
     adresler.current[i]='/'+hash
     const url=disAdres(i,'/'+hash)
     if(location.search!==url)history.replaceState(history.state,'',url)
     sec(i);bildir('')
   }
   window.addEventListener('popstate',geri)
   window.addEventListener('message',aktar)
   return ()=>{
     window.removeEventListener('popstate',geri)
     window.removeEventListener('message',aktar)
   }
 },[])
 function esle(){
   const p=new URLSearchParams(ref.current?.contentWindow?.location.hash.split('?')[1]||'')
   if(tab===2){
     const no=Number(p.get('bolum'))||1
     const bank=new URLSearchParams(adresler.current[1].split('?')[1])
     bank.set('s',String(no<=6?0:no<=16?1:2))
     git(1,'/#/kitap?'+bank)
   }else{
     git(2,'/#/kitap?bolum='+([3,13,18][Number(p.get('s'))]||3))
   }
 }
 function ekle(){
   const p=new URLSearchParams(ref.current?.contentWindow?.location.hash.split('?')[1]||'')
   const k=p.get('k'),n=p.get('n'),a=p.get('a'),b=p.get('b')
   if(!k||!n||!a||!b||!ref.current?.contentDocument?.querySelector('.bk-sayilar')){bildir('Önce iki geçerli dönem seçin.');return}
   const st=useStore.getState()
   if(st.isRunning){bildir('Çalışan akışın bitmesini bekleyin.');return}
   const id=crypto.randomUUID()
   const y=Math.max(-220,...st.nodes.map(v=>v.position.y))+220
   const ad=ref.current?.contentDocument?.querySelector('.bk-imza')?.textContent||'Banka'
   function dugum(type:string,label:string,config:Record<string,unknown>,x:number){
     const def=getNodeDefinition(type)
     const data:NodeData={label,type,config,status:'idle',category:def?.category||'',icon:def?.icon||'Database',color:def?.color||'#15867d'}
     return {id:id+type,type:'custom',position:{x,y},data}
   }
   const kaynak=dugum('csv_source','Dönemler · '+a+' / '+b,{filename:ad,_banka:{k,n,a,b}},0)
   const hedef=dugum('suc_dagilim_olculeri','Sayım dağılımı',{alan:'sayi'},340)
   st.setNodes([...st.nodes,kaynak,hedef])
   st.setEdges([...st.edges,{id,source:kaynak.id,target:hedef.id}])
   st.pushHistory()
   git(0);bildir('Seçili dönemlerin sayımları akışa bağlandı. Run düğmesiyle sunucuda hesaplayın.')
 }
 return <div className="mz">
 <nav aria-label="Atölye çalışma alanları"><strong>SINAMA　/　ATÖLYE</strong>{sekmeler.map((ad,i)=><button key={ad} aria-pressed={tab===i} onClick={()=>git(i)}>{ad}</button>)}
 {tab===2&&<button className="mz-ekle" onClick={esle}>Bu seviyede veri incele →</button>}
 {tab===1&&<button onClick={esle}>İlgili dersi aç</button>}
 {tab===1&&<button className="mz-ekle" onClick={ekle}>＋ Akışa bağla</button>}
 </nav>
 {mesaj&&<div role="status" className="mz-bilgi">{mesaj} <button onClick={()=>bildir('')}>Kapat</button></div>}
 <div className="mz-editor" hidden={tab!==0} style={{display:tab===0?'flex':'none'}}>{children}</div>
 {(tab===1||tab===2||tab===4)&&<iframe ref={ref} key={version} title={sekmeler[tab]} src={src}/>}
 {tab===3&&<Testler/>}
 </div>
}