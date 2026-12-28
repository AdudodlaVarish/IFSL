import { test, expect } from '@playwright/test'

test('expand, adjust and return without replacing the surface', async ({page})=>{
  await page.goto('/')
  const original = await page.locator('#wave').elementHandle()
  await page.click('#play')
  await page.click('#expand')
  await expect(page.locator('#stage')).toHaveClass('open')
  await page.locator('#amplitude').fill('-1.25')
  await expect(page.locator('#aValue')).toHaveText('-1.25')
  await page.keyboard.press('Escape')
  await expect(page.locator('.intro')).toBeVisible()
  await expect(page.locator('#stage')).not.toHaveClass('open')
  expect(await original!.evaluate(canvas=>canvas===document.querySelector('#wave'))).toBe(true)
  await page.click('.explore')
  await page.click('a[href="#determinant"]')
  await expect(page.locator('#det-value')).toHaveText('1.00')
  await page.click('#determinant .brand')
  await expect(page.locator('#home .brand')).toBeVisible()
})

test('phone swipes scroll and reduced motion starts paused',async ({browser,baseURL})=>{
  const page=await browser.newPage({baseURL,viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
  await page.goto('/')
  await expect(page.locator('#play')).toHaveAttribute('aria-label','Play motion')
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

test('lesson arrows slide between options and Tab reaches the current link', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'})
  await page.goto('/#visualizations')
  const previous = page.getByRole('button', {name: 'Previous lesson'})
  const next = page.getByRole('button', {name: 'Next lesson'})
  const options = page.locator('#lesson-options')
  const position = page.locator('.lesson-position')
  await expect(position).toHaveText('1 of 2')
  await expect(previous).toBeDisabled()
  await next.press('Enter')
  await expect(position).toHaveText('2 of 2')
  await expect(next).toBeDisabled()
  await expect.poll(() => options.evaluate(el => el.scrollLeft)).toBeGreaterThan(0)
  await page.keyboard.press('Tab')
  await expect(options.locator('a[href="#surface"]')).toBeFocused()

  await previous.click()
  await expect(position).toHaveText('1 of 2')
  await expect.poll(() => options.evaluate(el => el.scrollLeft)).toBe(0)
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
  await expect(page.locator('.lesson-position')).toHaveText('2 of 2')
  await expect(page).toHaveURL(/#visualizations$/)
  await options.locator('a[href="#surface"]').click()
  await expect(page.locator('#amplitude')).toBeVisible()
  await page.close()
})
