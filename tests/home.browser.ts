import { test, expect } from '@playwright/test'

test('the direct surface link keeps its settings when returning home', async ({page})=>{
  await page.goto('/#surface')
  const original = await page.locator('#wave').elementHandle()
  await page.locator('#amplitude').fill('-1.25')
  await expect(page.locator('#aValue')).toHaveText('-1.25')
  await page.keyboard.press('Escape')
  await expect(page.locator('.intro')).toBeVisible()
  await expect(page.locator('#wave')).toBeHidden()
  await page.evaluate(() => { location.hash = 'surface' })
  await expect(page.locator('#aValue')).toHaveText('-1.25')
  expect(await original!.evaluate(canvas=>canvas===document.querySelector('#wave'))).toBe(true)
})

test('open the determinant lesson from home and return', async ({page}) => {
  await page.goto('/')
  await page.click('.explore')
  await page.click('a[href="#determinant"]')
  await expect(page.locator('#det-value')).toHaveText('1.00')
  await page.click('#determinant .brand')
  await expect(page.locator('#home .brand')).toBeVisible()
})

test('old 3D determinant links open the signed area lesson', async ({ page }) => {
  await page.goto('/#determinant-3d')
  await expect(page).toHaveURL(/#determinant$/)
  await expect(page.locator('#det-value')).toHaveText('1.00')
})

test('phone swipes scroll and reduced motion starts paused',async ({browser,baseURL})=>{
  const page=await browser.newPage({baseURL,viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  await page.goto('/')
  await expect(page.getByRole('button', {name: 'Play determinant animation'})).toBeVisible()
  expect(await page.evaluate(()=>document.body.scrollWidth)).toBe(390)
  const session = await page.context().newCDPSession(page)
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:190,y:602}]})
  for (const y of [565,510,430,350]) {
    await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:190,y}]})
  }
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(80)
  await page.close()
})

test('open the surface directly and orbit with the keyboard',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/#surface')
  await expect(page.locator('#amplitude')).toBeVisible()
  const wave = page.locator('#wave')
  const before = await wave.screenshot()
  await wave.press('ArrowRight')
  await expect.poll(async()=>before.equals(await wave.screenshot())).toBe(false)
})

test('dragging the scrollbar and scrolling sideways both select the next lesson', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'})
  await page.goto('/#visualizations')
  const scrollbar = page.getByRole('slider', {name: 'Scroll through lessons'})
  const options = page.locator('#lesson-options')
  const position = page.locator('.lesson-position')
  await expect(position).toHaveText('1 of 3')

  const box = (await scrollbar.boundingBox())!
  const y = box.y + box.height / 2
  await page.mouse.move(box.x + 25, y)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width - 5, y, {steps: 10})
  await page.mouse.up()
  await expect(position).toHaveText('3 of 3')
  await expect(scrollbar).toHaveAttribute('aria-valuetext', 'Curl, 3 of 3')
  await scrollbar.press('Home')
  await expect(position).toHaveText('1 of 3')
  await expect.poll(() => options.evaluate(el => el.scrollLeft)).toBe(0)

  await options.hover()
  await page.mouse.wheel(await options.evaluate(el => el.clientWidth), 0)
  await expect(position).toHaveText('2 of 3')
  await expect(scrollbar).toHaveValue('1')
  await scrollbar.focus()
  await page.keyboard.press('Tab')
  await expect(options.locator('a[href="#line-integrals"]')).toBeFocused()
})

test('a phone swipe reveals the next lesson without opening it', async ({browser, baseURL}) => {
  const page = await browser.newPage({baseURL, viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true})
  await page.goto('/#visualizations')
  const options = page.locator('#lesson-options')
  const box = (await options.boundingBox())!
  const y = box.y + box.height / 2
  const session = await page.context().newCDPSession(page)
  await session.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x: box.x + box.width - 24, y}]})
  for (const fraction of [.75, .6, .45, .3, .15, .07]) {
    await session.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x: box.x + box.width * fraction, y}]})
  }
  await session.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []})
  await expect(page.locator('.lesson-position')).toHaveText('2 of 3')
  await expect(page).toHaveURL(/#visualizations$/)
  await options.locator('a[href="#line-integrals"]').click()
  await expect(page).toHaveTitle('Line Integrals | IFSL')
  await page.close()
})

test('the determinant preview flips orientation and can be paused', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'})
  await page.goto('/')
  const preview = page.locator('#det-preview')
  const initial = preview.locator('[data-preview-signed]')
  await expect(initial).toHaveText('1.00')
  await page.getByRole('button', {name: 'Play determinant animation'}).click()
  await expect(preview).toHaveAttribute('data-orientation', 'reversed', {timeout: 7000})
  await page.getByRole('button', {name: 'Pause determinant animation'}).click()
  await expect(page.getByRole('button', {name: 'Play determinant animation'})).toBeVisible()
})
