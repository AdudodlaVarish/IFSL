import { test, expect } from '@playwright/test'

test.use({ viewport: { width: 1280, height: 800 } })

for (const percent of [0,50]) {
  test('drag adopts the visible cube at '+percent+'%', async ({ page }) => {
    await page.goto('/#determinant-3d')
    await page.selectOption('#presets','Stretch')
    const slider = page.locator('#amount')
    await slider.fill(String(percent))
    const scale = 1 + .006*percent
    await expect(page.locator('#det')).toHaveText(scale.toFixed(2))
    // Z stays fixed during an X stretch. Clicking it must not discard the stretch.
    await page.mouse.click(640,228)
    await expect(slider).toHaveValue(String(percent))
    await page.mouse.down()
    await page.mouse.move(673,208,{steps:5})
    await page.mouse.up()
    await expect(slider).toHaveValue('100')
    await page.click('#matrix')
    await expect(page.getByLabel('Row 1 column 1')).toHaveValue(String(scale))
    const fields = await page.locator('#cells input').evaluateAll(nodes =>
      nodes.map(node => (node as HTMLInputElement).valueAsNumber))
    expect(fields[4]).toBe(1)
    const x = fields[2], y = fields[5], z = fields[8]
    expect(200*(Math.cos(2.28)*x + Math.sin(2.28)*y)).toBeCloseTo(33,1)
    expect(200*(Math.sin(.53)*(-Math.sin(2.28)*x + Math.cos(2.28)*y)
      + Math.cos(.53)*(z-1))).toBeCloseTo(20,1)
    await slider.fill('0')
    await expect(page.locator('#det')).toHaveText('1.00')
    await slider.fill('100')
    await expect(page.locator('#det')).toHaveText((scale*z).toFixed(2))
  })
}

test('orientation flips through zero and volume stays positive', async ({page}) => {
  await page.goto('/#determinant-3d')
  await page.selectOption('#presets','Reflection')
  await expect(page.locator('#det')).toHaveText('-1.00')
  await expect(page.locator('#vol')).toHaveText('1.00')
  await page.locator('#amount').fill('50')
  await expect(page.locator('#vol')).toHaveText('0.00')
  await expect(page.locator('#orientation')).toContainText('Singular')
  await page.click('#matrix')
  await page.getByLabel('Row 1 column 1').fill('-3')
  await expect(page.locator('#det')).toHaveText('-1.00')
  await page.click('#reset')
  await expect(page.locator('#det')).toHaveText('1.00')
})

test('touch drag respects a Z lock on a phone', async ({browser,baseURL}) => {
  const page = await browser.newPage({baseURL,viewport:{width:390,height:740},hasTouch:true,isMobile:true})
  await page.goto('/#determinant-3d')
  await page.click('#matrix')
  await page.getByRole('button',{name:'Z',exact:true}).click()
  await page.click('#close')
  const session = await page.context().newCDPSession(page)
  await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:195,y:246}]})
  await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:235,y:210}]})
  await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  await page.click('#matrix')
  await expect(page.getByLabel('Row 1 column 3')).toHaveValue('0')
  await expect(page.getByLabel('Row 2 column 3')).toHaveValue('0')
  await expect(page.locator('#vol')).toHaveText('1.29')
  expect(await page.evaluate(()=>scrollY)).toBe(0)
  await page.close()
})

