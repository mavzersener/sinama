import {test,expect} from "@playwright/test"

test("Bölüm 19 · koşullu oran ile ham korelasyon ayrılır",async({page})=>{
  await page.setViewportSize({width:375,height:812})
  await page.goto("/#/kitap?bolum=19")
  await page.getByRole("button",{name:"Korelasyonu ve sayım modelini incele",exact:true}).click()
  await expect(page.getByRole("table")).toContainText("0,4031")
  const model=page.getByRole("region",{name:"Poisson sayım modeli"})
  for(const s of ["9,97","13,72","1,376 kat","0,756769"])await expect(model).toContainText(s)
  await model.getByRole("button",{name:"Ulaşım noktası"}).click()
  await expect(model).toContainText("1,144 kat")
  await expect(model.locator("circle")).toHaveCount(61)
  await model.getByLabel("Alan sırası").selectOption({label:"2"})
  await expect(model).toContainText("Gözlenen 23")
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(375)
})
