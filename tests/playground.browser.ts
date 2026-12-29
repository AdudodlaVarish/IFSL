import { expect, test, type Locator, type Page } from '@playwright/test'

test.use({ reducedMotion: 'reduce' })

async function center(locator: Locator) {
  const box = await locator.boundingBox()
  if (!box) throw new Error('Expected a visible plot handle')
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

async function expectFullGrid(page: Page) {
  const layout = await page.locator('.det-plot').evaluate(plot => {
    const bounds = plot.getBoundingClientRect()
    const mast = document.querySelector('.det-mast')!.getBoundingClientRect()
    return { left: bounds.left, right: bounds.right - innerWidth,
      top: bounds.top - mast.bottom, bottom: bounds.bottom - innerHeight }
  })
  expect(layout).toEqual({ left: 0, right: 0, top: 0, bottom: 0 })
  await expect(page.getByRole('heading', { name: 'Determinant', exact: true })).toHaveCount(0)
}

test('drag through zero to flip orientation, then reset', async ({ page }) => {
  await page.goto('/#determinant')
  await expectFullGrid(page)
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
  const coral = page.getByRole('group', { name: 'Coral dot' })
  await expect(coral).toHaveAttribute('transform', /translate/)
  const start = await center(coral)
  const cyan = await center(page.getByRole('group', { name: 'Cyan dot' }))
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move((start.x + cyan.x) / 2, cyan.y)
  await expect(page.locator('#det-value')).toHaveText('0.00')
  await expect(page.locator('#det-orientation')).toHaveText('Zero area')

  await page.mouse.move(start.x, cyan.y * 2 - start.y)
  await page.mouse.up()
  await expect(page.locator('#det-value')).toHaveText('−1.00')
  await expect(page.locator('#det-area')).toHaveText('1.00')
  await expect(page.locator('#det-orientation')).toHaveText('Orientation reversed')

  await page.getByRole('button', { name: 'Reset' }).click()
  await expect(page.locator('#det-value')).toHaveText('1.00')
  await expect(page.locator('#det-orientation')).toHaveText('Orientation preserved')
})

test('the walkthrough plays through the examples and hands over at the challenge', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.clock.install()
  await page.goto('/#determinant')
  const pause = page.getByRole('button', { name: 'Pause', exact: true })
  const play = page.getByRole('button', { name: 'Play', exact: true })
  const replay = page.getByRole('button', { name: 'Replay', exact: true })
  const value = page.locator('#det-value')
  const coral = page.getByRole('group', { name: 'Coral dot' })
  const signed = page.locator('[data-math="flip"] [data-reveal="1"]')
  const area = page.locator('[data-math="flip"] [data-reveal="2"]')
  await expect(pause).toBeVisible()
  await expect(signed).toBeHidden()
  await expect(area).toBeHidden()

  await page.clock.runFor(1900)
  await expect(signed).toBeVisible()
  await expect(area).toBeHidden()
  await page.clock.runFor(1600)
  await expect(value).toHaveText('0.00')
  await expect(area).toBeVisible()
  await page.clock.runFor(2500)
  await expect(value).toHaveText('−1.00')
  await pause.click()
  await page.clock.runFor(1500)
  await expect(value).toHaveText('−1.00')

  await coral.press('Shift+ArrowUp')
  await expect(value).toHaveText('−0.75')
  await play.click()
  await page.clock.runFor(180)
  const intermediate = Number((await value.textContent())!.replace('−', '-'))
  expect(intermediate).toBeGreaterThan(-.75)
  expect(intermediate).toBeLessThan(1)

  await page.clock.runFor(36000)
  await expect(replay).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Keep it at 1' })).toBeVisible()
  await expect(value).toHaveText('1.00')

  const next = page.getByRole('button', { name: 'Next' })
  await next.click()
  await expect(page.getByRole('heading', { name: 'From area to volume' })).toBeVisible()
  await expect(page.getByRole('img', { name: /transformed unit cube/ })).toBeVisible()
  await expect(page.locator('[data-math="volume"] .det-equation')).toContainText('signed volume')
  await expect(page.locator('#det-area')).toBeHidden()
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.getByRole('heading', { name: 'Keep it at 1' })).toBeVisible()
  await expect(value).toHaveText('1.00')
  await next.click()

  await replay.click()
  await expect(pause).toBeVisible()
  const start = await center(coral)
  await page.mouse.click(start.x, start.y)
  await expect(play).toBeVisible()
})

test('returning to a paused lesson keeps its playback position', async ({ page }) => {
  await page.clock.install()
  await page.goto('/#determinant')
  const next = page.getByRole('button', { name: 'Next' })
  const play = page.getByRole('button', { name: 'Play', exact: true })
  const pause = page.getByRole('button', { name: 'Pause', exact: true })
  const cyan = page.getByRole('group', { name: 'Cyan dot' })
  const timeline = page.locator('.det-timeline')
  const progress = () => timeline.evaluate((bar: HTMLProgressElement) => bar.value)

  await next.click()
  await next.click()
  await play.click()
  await page.clock.runFor(4400)
  await pause.click()
  await expect(page.locator('.det-live-matrix mn')).toHaveText(['0.85', '0.5', '0.75', '1'])
  const pausedPose = await cyan.getAttribute('transform')
  const pausedProgress = await progress()

  await next.click()
  await expect(page.getByRole('heading', { name: 'Where ad − bc comes from' })).toBeVisible()
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(page.getByRole('heading', { name: 'Tilt the base' })).toBeVisible()
  await expect(cyan).toHaveAttribute('transform', pausedPose!)
  expect(await progress()).toBe(pausedProgress)

  await play.click()
  await page.clock.runFor(250)
  await expect(cyan).toHaveAttribute('transform', pausedPose!)
  expect(await progress()).toBeGreaterThan(pausedProgress)
})

test('playing a revisited tilt continues upward from the displayed base', async ({ page }) => {
  await page.clock.install()
  await page.goto('/#determinant')
  const next = page.getByRole('button', { name: 'Next' })
  const play = page.getByRole('button', { name: 'Play', exact: true })
  const pause = page.getByRole('button', { name: 'Pause', exact: true })
  const cyanY = page.locator('.det-live-matrix mn').nth(2)
  const cyanHeight = async () => Number((await cyanY.textContent())!.replaceAll('−', '-'))

  await next.click()
  await next.click()
  await expect(cyanY).toHaveText('0.5')
  await play.click()
  await page.clock.runFor(200)
  await pause.click()
  const pausedHeight = await cyanHeight()
  await next.click()
  await page.getByRole('button', { name: 'Back' }).click()
  await expect.poll(cyanHeight).toBe(pausedHeight)

  await play.click()
  await page.clock.runFor(500)
  expect(await cyanHeight()).toBeGreaterThan(pausedHeight)
})

test('keyboard shear moves the corner and preserves area', async ({ page }) => {
  await page.goto('/#determinant')
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByRole('heading', { name: 'Same area, new slant' })).toBeVisible()
  const coral = page.getByRole('group', { name: 'Coral dot' })
  await expect(coral).toHaveAttribute('transform', /translate/)
  const corner = page.locator('.det-corner')
  const original = await corner.getAttribute('points')
  await coral.press('Shift+ArrowRight')
  await expect(corner).not.toHaveAttribute('points', original!)
  await expect(page.locator('#det-value')).toHaveText('1.00')
  await expect(page.locator('#det-area')).toHaveText('1.00')
  await coral.press('Shift+ArrowDown')
  await expect(page.locator('#det-value')).toHaveText('0.75')
  await expect(page.locator('#det-shear-value mo')).toHaveText('=')
  await expect(page.locator('#det-shear-value mn')).toHaveText('0.75')
})

test('the tilted base, projection, and challenge use the same live shape', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/#determinant')
  const next = page.getByRole('button', { name: 'Next' })
  await next.click()
  await next.click()
  await expect(page.getByRole('heading', { name: 'Tilt the base' })).toBeVisible()
  const cyan = page.getByRole('group', { name: 'Cyan dot' })
  const coral = page.getByRole('group', { name: 'Coral dot' })
  await expect(cyan).toHaveAttribute('aria-disabled', 'false')
  for (let i = 0; i < 4; i++) await cyan.press('Shift+ArrowLeft')
  for (let i = 0; i < 2; i++) await cyan.press('Shift+ArrowDown')
  await expect(page.locator('#det-value')).toHaveText('0.00')
  await expect(page.locator('#det-zero-equation')).toBeVisible()
  await expect(page.locator('.det-guide-height')).toBeHidden()
  await page.getByRole('button', { name: 'Reset' }).click()
  await cyan.press('Shift+ArrowUp')
  await expect(page.locator('.det-live-matrix mn')).toHaveText(['1', '0.5', '0.75', '1'])
  const bracketsSpanRows = await page.locator('.det-lesson-matrix mtable').evaluateAll(tables => tables.every(table => {
    const size = table.getBoundingClientRect().height
    return [table.previousElementSibling, table.nextElementSibling].every(bracket =>
      bracket!.getBoundingClientRect().height > size)
  }))
  expect(bracketsSpanRows).toBe(true)
  const rightAngle = await page.locator('.det-guide-height').evaluate(path => {
    const plot = path.closest('svg')!
    const numbers = (selector: string, name: string) =>
      (plot.querySelector(selector)?.getAttribute(name)?.match(/-?[\d.]+/g) ?? []).map(Number)
    const [hx, hy, px, py] = numbers('.det-guide-height', 'd')
    const [ux, uy] = numbers('.det-handle.det-cyan', 'transform')
    const x = Number(plot.querySelector('.det-origin')!.getAttribute('cx'))
    const y = Number(plot.querySelector('.det-origin')!.getAttribute('cy'))
    return (ux - x) * (px - hx) + (uy - y) * (py - hy)
  })
  expect(rightAngle).toBeCloseTo(0, 6)

  await next.click()
  await expect(page.getByRole('heading', { name: 'Where ad − bc comes from' })).toBeVisible()
  await expect(page.locator('.det-live-matrix mn')).toHaveText(['1', '0.5', '0.75', '1'])
  await expect(page.locator('.det-guide-normal')).toBeVisible()
  await expect(page.locator('#det-value')).toHaveText('0.63')

  await next.click()
  await expect(page.locator('#det-value')).toHaveText('1.00')
  await expect(cyan).toHaveAttribute('aria-disabled', 'true')
  await page.getByRole('button', { name: 'Show guide' }).click()
  await expect(page.locator('.det-guide-track')).toBeVisible()
  const start = await center(coral)
  const tip = await center(cyan)
  await page.mouse.move(start.x, start.y)
  await page.mouse.down()
  await page.mouse.move(start.x + (tip.x - start.x) / 2, start.y - (tip.y - start.y) / 2)
  await page.mouse.up()
  await expect(page.locator('.det-challenge-status')).toContainText('Same determinant at a new spot')
  await expect(page.locator('#det-value')).toHaveText('1.00')

  await page.getByRole('button', { name: 'Free play' }).first().click()
  await expect(cyan).toHaveAttribute('aria-disabled', 'false')
  await cyan.press('Shift+ArrowUp')
  await expect(page.locator('#det-value')).not.toHaveText('1.00')
  await page.getByRole('button', { name: 'Lesson', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Keep it at 1' })).toBeVisible()
  await expect(page.locator('#det-value')).toHaveText('1.00')
  await expect(page.locator('.det-challenge-status')).toContainText('Same determinant at a new spot')
})

test('the dot product diagram makes an equal-area rectangle on either side of the base', async ({ page }) => {
  await page.goto('/#determinant')
  const next = page.getByRole('button', { name: 'Next' })
  for (let i = 0; i < 3; i++) await next.click()
  const rectangle = page.locator('.det-proof-rectangle')
  const geometry = () => rectangle.evaluate(element => {
    const points = (element as SVGPolygonElement).points
    const origin = points.getItem(0)
    const cyan = points.getItem(1)
    const foot = points.getItem(3)
    const base = { x: cyan.x - origin.x, y: cyan.y - origin.y }
    const height = { x: foot.x - origin.x, y: foot.y - origin.y }
    const unit = Number(element.closest('svg')!.querySelector('.det-reference')!.getAttribute('width'))
    return {
      dot: (base.x * height.x + base.y * height.y) / unit ** 2,
      signedArea: (base.y * height.x - base.x * height.y) / unit ** 2,
    }
  })

  await expect(rectangle).toBeVisible()
  let result = await geometry()
  expect(result.dot).toBeCloseTo(0, 5)
  expect(result.signedArea).toBeCloseTo(.75, 5)
  await expect(page.locator('#det-area')).toHaveText('0.75')

  const coral = page.getByRole('group', { name: 'Coral dot' })
  for (let i = 0; i < 4; i++) await coral.press('Shift+ArrowDown')
  await expect(page.locator('#det-value')).toHaveText('−0.25')
  await expect(page.locator('#det-area')).toHaveText('0.25')
  result = await geometry()
  expect(result.dot).toBeCloseTo(0, 5)
  expect(result.signedArea).toBeCloseTo(-.25, 5)

  await coral.press('Shift+ArrowUp')
  await expect(page.locator('#det-area')).toHaveText('0.00')
  await expect(rectangle).toBeHidden()
})

test('the cyan copy turns, then the coral dot slides into the rectangle', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.clock.install()
  await page.goto('/#determinant')
  const next = page.getByRole('button', { name: 'Next' })
  for (let i = 0; i < 3; i++) await next.click()
  const normal = page.locator('.det-guide-normal')
  const rectangle = page.locator('.det-proof-rectangle')
  const coral = page.getByRole('group', { name: 'Coral dot' })
  const originalCoral = await coral.getAttribute('transform')
  const equations = page.getByRole('region', { name: 'Equations and explanation' })
  const cue = (phase: string) => equations.locator(`[data-proof-cue="${phase}"]`)
  await expect(normal).toBeVisible()
  await expect(rectangle).toBeHidden()
  await expect(cue('turn')).toBeVisible()
  await expect(cue('slide')).toBeHidden()
  await page.clock.runFor(300)

  const alignment = () => normal.evaluate(element => {
    const path = element as SVGPathElement
    const length = path.getTotalLength()
    const origin = path.getPointAtLength(0)
    const tip = path.getPointAtLength(length)
    const cyan = path.closest('svg')!.querySelector<SVGGElement>('.det-handle.det-cyan')!
    const position = cyan.transform.baseVal.getItem(0).matrix
    const x = position.e - origin.x, y = position.f - origin.y
    const dx = tip.x - origin.x, dy = tip.y - origin.y
    const base = Math.hypot(x, y)
    return { ratio: length / base, cosine: (x * dx + y * dy) / (base * length),
      sine: (y * dx - x * dy) / (base * length) }
  })

  const during = await alignment()
  expect(during.ratio).toBeCloseTo(1, 5)
  expect(during.cosine).toBeGreaterThan(0)
  expect(during.sine).toBeGreaterThan(0)
  await expect(rectangle).toBeHidden()

  await page.clock.runFor(1000)
  await expect(rectangle).toBeVisible()
  const after = await alignment()
  expect(after.ratio).toBeCloseTo(1, 5)
  expect(after.cosine).toBeCloseTo(0, 5)
  expect(after.sine).toBeCloseTo(1, 5)
  await expect(cue('slide')).toBeVisible()

  await page.clock.runFor(1200)
  await expect(coral).not.toHaveAttribute('transform', originalCoral!)
  await expect(page.locator('#det-area')).toHaveText('0.75')
  await expect(cue('rectangle')).toBeHidden()

  await page.clock.runFor(1550)
  await expect(cue('rectangle')).toBeVisible()
  const distance = await rectangle.evaluate(element => {
    const target = (element as SVGPolygonElement).points.getItem(3)
    const tip = element.closest('svg')!.querySelector<SVGGElement>('.det-handle.det-coral')!
    const position = tip.transform.baseVal.getItem(0).matrix
    return Math.hypot(target.x - position.e, target.y - position.f)
  })
  expect(distance).toBeLessThan(.001)
  await expect(page.locator('#det-area')).toHaveText('0.75')

  await page.clock.runFor(1550)
  await expect(cue('rectangle')).toBeVisible()
  await page.clock.runFor(2250)
  await expect(cue('algebra')).toBeVisible()
  await expect(coral).toHaveAttribute('transform', originalCoral!)
})

test('equations and notes share the right-hand panel below compact readouts', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/#determinant')
  const next = page.getByRole('button', { name: 'Next' })
  for (let i = 0; i < 3; i++) await next.click()
  const equations = page.getByRole('region', { name: 'Equations and explanation' })
  await expect(equations.locator('[data-proof-cue="algebra"] .det-equation').first()).toBeVisible()
  await expect(equations.locator('#det-area-proof')).toBeVisible()
  await expect(equations.locator('.det-live-matrix')).toBeVisible()
  const placement = await equations.evaluate(panel => {
    const bounds = panel.getBoundingClientRect()
    const field = document.querySelector('.det-playfield')!.getBoundingClientRect()
    const readouts = document.querySelector('.det-results')!.getBoundingClientRect()
    return { rightOfField: bounds.left >= field.right, belowReadouts: bounds.top >= readouts.bottom,
      width: bounds.width, readoutHeight: readouts.height }
  })
  expect(placement.rightOfField).toBe(true)
  expect(placement.belowReadouts).toBe(true)
  expect(placement.width).toBeGreaterThan(400)
  expect(placement.readoutHeight).toBeLessThan(75)
})

test('zoom changes the grid scale while preserving the vectors and area', async ({ page }) => {
  await page.goto('/#determinant')
  const reference = page.locator('.det-reference')
  await expect(reference).toHaveAttribute('width', /\d/)
  const unit = async () => Number(await reference.getAttribute('width'))
  const original = await unit()
  await page.getByRole('button', { name: 'Zoom in' }).click()
  await expect.poll(unit).toBeGreaterThan(original)
  await expect(page.locator('#det-area')).toHaveText('1.00')
  await page.getByRole('button', { name: 'Zoom out' }).click()
  await expect.poll(unit).toBeCloseTo(original, 5)
  const origin = await center(page.locator('.det-origin'))
  await page.mouse.move(origin.x, origin.y)
  await page.mouse.wheel(0, 110)
  await expect.poll(unit).toBeLessThan(original)
  await expect(page.locator('#det-value')).toHaveText('1.00')
})

test('touch can drag a handle on a phone-sized plot', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, viewport: { width: 390, height: 740 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' })
  await page.goto('/#determinant')
  await expectFullGrid(page)
  const coral = page.getByRole('group', { name: 'Coral dot' })
  await expect(coral).toHaveAttribute('transform', /translate/)
  const start = await center(coral)
  const cyan = await center(page.getByRole('group', { name: 'Cyan dot' }))
  const session = await page.context().newCDPSession(page)
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] })
  await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: start.x, y: cyan.y }] })
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await expect(page.locator('#det-area')).toHaveText('0.00')
  expect(await page.evaluate(() => [scrollY, document.body.scrollWidth])).toEqual([0, 390])
  await expect(page.getByRole('button', { name: 'Next' })).toBeInViewport()
  await page.close()
})
