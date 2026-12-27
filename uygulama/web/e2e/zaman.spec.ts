import {test,expect} from "@playwright/test"

test("Eşit günler, kayıtsız tarih ve iki bölümde zaman grafiği",async({page})=>{
  await page.setViewportSize({width:375,height:812})
  await page.goto("/#/kitap")
  await page.getByRole("button",{name:"Tarihe göre karşılaştır"}).click()
  const grafik=page.getByRole("region",{name:"Günlük zaman grafiği"})
  const tarih=grafik.getByLabel("Son gün")
  const sure=grafik.getByLabel("Dönem uzunluğu")
  await expect(tarih).toHaveValue("2025-12-31")
  await sure.selectOption("31")
  await tarih.fill("2025-03-31")
  await expect(grafik.getByRole("status")).toContainText("son 31 günde 188 kayıt")
  await grafik.getByText("Günlük sayıları göster").click()
  await expect(grafik.locator("tbody tr")).toHaveCount(62)
  await sure.selectOption("7")
  await tarih.fill("2023-02-17")
  await expect(grafik.getByText(/Kayıt bulunmayan günler ·/)).toContainText("17.02.2023")
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await tarih.fill("2023-01-13")
  await expect(grafik.getByRole("alert")).toBeVisible()
  await expect(grafik.locator("figure")).toHaveCount(0)
  await grafik.getByText("Son 28 güne dön").click()
  await expect(grafik.locator("figure")).toHaveCount(2)
  for(const no of [5,20,5,20]){
    await page.goto("/#/kitap?bolum="+no)
    await expect(page.getByLabel("Kitap bölümü",{exact:true})).toHaveValue(String(no))
    if(no===20){
      await page.getByText("Ekran görüntüsü ve sonuç açıklaması").click()
      await expect.poll(()=>page.locator('img[src="/rehber/ders20.png"]').evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
      await expect(page.getByText("Kayıt bulunmayan günü nasıl yorumlarsınız?")).toBeVisible()
    }
    await expect(grafik).toHaveCount(1)
    await expect(grafik.locator("figure")).toHaveCount(2)
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  }
})
