import {test,expect} from "@playwright/test"

test("14. bölümde hücreler, ortak ölçek ve sınır kaydırma",async({page})=>{
  await page.goto("/#/kitap?bolum=14")
  const alan=page.getByRole("region",{name:"Hücre karşılaştırması"})
  await expect(alan).toContainText("80 kayıttan 80 tanesi")
  const hucre=alan.locator(".hucreler button")
  await expect(hucre).toHaveCount(20)
  await alan.getByRole("button",{name:/Doğu 250–500 m, kuzey 250–500 m/}).click()
  await expect(alan.locator("figure").first()).toContainText("30 kayıt")
  await alan.getByText("Sınırları kaydır").click()
  await expect(hucre).toHaveCount(41)
  await expect(alan.locator(".uyari")).toContainText("ikinci haritada 19")
  for(const f of await alan.locator("figure").all()){
    const sayilar=await f.locator("button").allTextContents()
    expect(sayilar.reduce((a,n)=>a+Number(n),0)).toBe(80)
  }
  await page.setViewportSize({width:375,height:812})
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await alan.getByText("Hücreyi büyüt").click()
  await expect(hucre).toHaveCount(20)
})
