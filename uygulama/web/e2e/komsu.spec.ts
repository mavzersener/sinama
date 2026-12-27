import {test,expect} from "@playwright/test"

test("Komşuluk tanımı iki haritada aynı seçimi korur",async({page})=>{
  await page.goto("/#/kitap?bolum=21")
  const s=page.getByRole("region",{name:"Komşuluk karşılaştırması"})
  await expect(s).toContainText("4 komşu · 9 kayıt")
  await expect(s).toContainText("8 komşu · 24 kayıt")
  await s.getByRole("button",{name:/A1 ·/}).last().click()
  await expect(s.getByRole("button",{pressed:true,name:/A1 ·/})).toHaveCount(2)
  await expect(s).toContainText("2 komşu · 5 kayıt")
  await expect(s).toContainText("3 komşu · 8 kayıt")
  await expect(s).toContainText("Alan sınırı")
  await page.setViewportSize({width:375,height:812})
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
  await s.getByRole("button",{name:/D3 ·/}).first().click()
  await expect(s).toContainText("D3 hücresindeki 0 kayıt")
})
