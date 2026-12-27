import {test,expect} from "@playwright/test"

test("Mobilde mahalle farkı ve altı açıklamalı ekran",async({page})=>{
  await page.setViewportSize({width:375,height:812})
  await page.goto("/#/kitap")
  await page.locator(".mahalle-fark button").filter({hasText:"Kıyı"}).click()
  await expect(page.locator(".ozet-grafik")).toContainText("2 daha az")
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  for(let n=1;n<=6;n++){
    await page.goto("/#/kitap?bolum="+n)
    await expect(page.getByLabel("Kitap bölümü",{exact:true})).toHaveValue(String(n))
    await page.getByText("Ekran görüntüsü ve sonuç açıklaması").click()
    const img=page.locator('img[src="/rehber/ders'+n+'.png"]')
    await expect(img).toBeVisible()
    await expect.poll(()=>img.evaluate(el=>(el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  }
})
