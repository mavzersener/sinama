import "./karsilastirma.css"

export type Ilce={once:number;sonra:number;artis:number;azalis:number;net:number;
  adimlar:{mahalle:string;bas:number;bit:number;fark:number}[]}
export type Hiz={oran_orani:number|null;ga_alt:number|null;ga_ust:number|null;p:number;yorum:string;yontem:string}
type Secim={bolge:string;sec:(ad:string)=>void}
const isaret=(n:number)=>n>0?"+"+n:String(n)
const say=(n:number)=>n.toLocaleString("tr-TR",{maximumFractionDigits:4})

export function Katki({ilce:k,bolge,sec}:Secim&{ilce:Ilce}){
  const alt=Math.min(0,k.net)
  const konum=(n:number)=>100*(n-alt)/Math.max(1,k.artis-alt)+"%"
  return <figure className="karsilastirma" aria-label="İlçe değişiminin bileşenleri">
    <small>TAKTİK · BÖLÜM 13 · TÜM İLÇE</small>
    <h3>Mahalle farkları nasıl birleşiyor?</h3>
    <p>Artışların toplamı <b>{isaret(k.artis)}</b>, azalışların toplamı <b>{isaret(k.azalis)}</b>. İlçede {k.once} kayıttan {k.sonra} kayda geçildi.</p>
    <div className="katki-bas"><span>Mahalle</span><span>Birikimli fark</span><span>Katkı</span></div>
    {[...k.adimlar,{mahalle:"Tümü",bas:0,bit:k.net,fark:k.net}].map(m=>{
      const tum=m.mahalle==="Tümü"
      const renk=tum?"#a6c5ff":m.fark<0?"#ffb477":m.fark>0?"#5eead4":"#cbd5e1"
      return <button type="button" className="katki" key={m.mahalle}
        aria-pressed={bolge===m.mahalle} onClick={()=>sec(bolge===m.mahalle?"Tümü":m.mahalle)}>
        <span>{tum?"İlçe neti":m.mahalle}</span>
        <span className="iz">
          <i className="referans" style={{left:konum(0)}}/>
          <i className="pay" style={{left:konum(Math.min(m.bas,m.bit)),width:100*Math.abs(m.fark)/Math.max(1,k.artis-alt)+"%",background:renk}}/>
          <span>{m.bas} → {m.bit}</span>
        </span>
        <b>{isaret(m.fark)}</b>
      </button>
    })}
    <figcaption>Her mahalle satırı önceki satırın bittiği yerden başlar. Mahalleler en büyük artıştan en büyük düşüşe sıralanır. Bir mahalleyi seçtiğinizde üstteki özet değişir. İlçe neti sabit kalır.</figcaption>
  </figure>
}

export function Aralik({hizlar,bolge,sec}:Secim&{hizlar:Record<string,Hiz>}){
  const satirlar=Object.entries(hizlar)
  const sinir=Math.max(1,...satirlar.flatMap(([,h])=>[h.ga_alt,h.ga_ust])
    .filter((n):n is number=>n!==null&&n>0).map(n=>Math.ceil(Math.abs(Math.log2(n)))))
  const konum=(n:number)=>50+50*Math.log2(n)/sinir
  const h=hizlar[bolge]
  return <figure className="karsilastirma" aria-label="Hız oranları ve yüzde 95 güven aralıkları">
    <small>İLERİ · BÖLÜM 18 · SON / ÖNCEKİ</small>
    <h3>Hangi hız oranları verilerle uyumlu?</h3>
    <p>Nokta hız oranını, çizgi %95 güven aralığını gösterir. Ortadaki kesikli çizgi eşit hızları gösterir.</p>
    <div className="oran-bas"><span>Bölge</span><span className="relative flex justify-between"><span>{say(2**-sinir)}</span><span className="absolute left-1/2 -translate-x-1/2">1</span><span>{say(2**sinir)}</span></span><span>Oran</span></div>
    {satirlar.map(([ad,r])=>{
      const {ga_alt:a,ga_ust:b,oran_orani:n}=r
      const isim=ad==="Tümü"?"Tüm ilçe":ad
      if(!a||!b||!n)return <p key={ad}>{isim} · Logaritmik ölçekte gösterilemiyor.</p>
      return <button key={ad} className="oran" aria-pressed={bolge===ad} onClick={()=>sec(ad)}
        aria-label={isim+", oran "+say(n)+", güven aralığı "+say(a)+" ile "+say(b)}>
        <span>{isim}</span>
        <span className="iz"><i className="referans" style={{left:"50%"}}/>
          <i className="aralik" style={{left:konum(a)+"%",width:konum(b)-konum(a)+"%"}}/>
          <i className="nokta" style={{left:konum(n)+"%"}}/>
        </span>
        <b>{n.toLocaleString("tr-TR",{maximumFractionDigits:2})}</b>
      </button>
    })}
    <figcaption><b>{bolge==="Tümü"?"İlçe geneli":bolge}</b> · {h.ga_alt!==null&&h.ga_ust!==null&&<>%95 güven aralığı {say(h.ga_alt)} – {say(h.ga_ust)}. </>}{h.ga_alt!==null&&h.ga_ust!==null&&h.ga_alt<=1&&h.ga_ust>=1?
      "Aralık 1’i içeriyor. Eşit hızlar da verilerle uyumlu. Bu sonuç eşitliği kanıtlamaz.":"Seçili bölgenin sınırlarını aşağıda inceleyin."}
      <p>Ölçek logaritmiktir. Yarıya düşme ve ikiye katlanma merkeze eşit uzaklıktadır. İlçe satırı mahalleleri içerir. Satırlar arası fark için ayrı bir karşılaştırma gerekir.</p>
    </figcaption>
  </figure>
}
