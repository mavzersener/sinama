import {test,expect} from "@playwright/test"
import {readFileSync} from "node:fs"
const dersler=JSON.parse(readFileSync(new URL("../src/ekranlar/bolumler.json",import.meta.url),"utf8"))

test("24 uygulama ve doğru yanıtlar yenileme sonrası korunur",async({page})=>{
  test.setTimeout(120000)
  page.setDefaultTimeout(6000)
  const hatalar:string[]=[]
  page.on("pageerror",e=>hatalar.push(e.message))
  page.on("response",r=>{if(r.status()>=400)hatalar.push(r.url())})
  for(const d of dersler){
    await test.step(d.ad,async()=>{
      const adres="/#/kitap?bolum="+d.no
      await page.goto(adres)
      await expect(page.getByLabel("Kitap bölümü",{exact:true})).toHaveValue(String(d.no))
      await expect(page.getByTitle("Kaynak metni")).toBeVisible()
      const kaynak=page.frameLocator('iframe[title="Kaynak metni"]')
      const ilk=kaynak.locator('a[href^="#"]').first()
      await expect(ilk).toHaveAttribute('href',/^#.+/)
      const id=decodeURIComponent((await ilk.getAttribute('href'))!.slice(1))
      if(await ilk.evaluate(a=>a.classList.contains('skip'))){
        await ilk.focus()
        await ilk.press('Enter')
      }else await ilk.click()
      await expect(kaynak.locator(':target')).toHaveAttribute('id',id)
      if([3,13,18].includes(d.no)){
        await page.getByRole("button",{name:"Güneydere uygulamasını aç"}).click()
        await page.getByRole("button",{name:"Sonucu inceledim"}).click()
        await page.goto(adres)
        await expect(page.getByTitle("Kaynak metni")).toBeVisible()
      }else if(await page.locator(".okur fieldset").count()){
        for(const grup of await page.locator(".okur fieldset").all()){
          await grup.getByRole("radio").first().check()
          if(!await grup.getByText("Uygun seçim.").count())await grup.getByRole("radio").last().check()
        }
        await expect(page.getByRole("button",{name:"Çalışmayı indir"})).toBeVisible()
      }else{
        await page.locator(".okur .test > button").first().click()
        await expect(page.locator(".okur .test table")).toBeVisible()
      }
      if(d.no===24){
        for(const alan of await page.locator(".teslim textarea").all())await alan.fill("Sentetik çalışma")
        await page.getByRole("button",{name:"Raporu indir"}).click()
      }
      await page.getByRole("button",{name:d.secenek[d.dogru],exact:true}).click()
      await expect(page.getByText("Öğrenme kaydım · "+d.no+" / 24 bölüm tamamlandı")).toBeVisible()
    })
  }
  await page.reload()
  await expect(page.getByText("Öğrenme kaydım · 24 / 24 bölüm tamamlandı")).toBeVisible()
  expect(hatalar).toEqual([])
})
