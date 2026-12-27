import {test,expect} from '@playwright/test'

test('Atölye adresi sekme, kitap ve tarayıcı geçmişini izler',async({page})=>{
 await page.goto('/atolye?ekran=kitap&bolum=17')
 const f=page.frameLocator('iframe').first()
 await expect(f.locator('#ders-secimi')).toHaveValue('17')
 await f.getByText('Uygulamaya dön').click()
 await expect(page).toHaveURL(/ekran=egitim/)
 await f.locator('.kitap-gecis').click()
 await expect(page).toHaveURL(/ekran=kitap&bolum=3/)
 await f.locator('#ders-secimi').selectOption('15')
 await expect(page).toHaveURL(/ekran=kitap&bolum=15/)
 await page.getByRole('button',{name:'Araç testleri'}).click()
 await page.reload()
 await expect(page.locator('.mz-rapor')).toBeVisible()
 await page.goBack()
 await expect(f.locator('#ders-secimi')).toHaveValue('15')
})
