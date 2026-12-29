import { expect, test } from '@playwright/test'

test('curl is reachable from the lesson carousel and shows both signs of spin', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#visualizations')
  await page.getByRole('slider', { name: 'Scroll through lessons' }).press('End')
  await page.getByRole('link', { name: /vector calculus curl/i }).click()
  await expect(page).toHaveTitle('Curl | IFSL')
  const reading = page.locator('.curl-reading')
  await expect(reading).toContainText('0No spin')
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(reading).toContainText('2Counterclockwise')
  await page.getByRole('button', { name: 'Reverse flow' }).click()
  await expect(reading).toContainText('−2Clockwise')
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(reading).toContainText('1Counterclockwise')
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(reading).toContainText('0No spin')
  await page.keyboard.press('Escape')
  await expect(page.locator('#home .brand')).toBeVisible()
})

test('autoplay reveals the math and resumes an unfinished scene from its paused angle', async ({ page }) => {
  await page.clock.install()
  await page.goto('/#curl')
  await expect(page.getByRole('heading', { name: 'Flow without spin' })).toBeVisible()
  await page.clock.runFor(8300)
  await expect(page.getByRole('heading', { name: 'Spin has a sign' })).toBeVisible()

  const next = page.getByRole('button', { name: 'Next' })
  await next.click()
  const curl = page.locator('#curl')
  await expect(curl).toHaveAttribute('data-cue', '0')
  await page.clock.runFor(4200)
  await expect(curl).toHaveAttribute('data-cue', '1')
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await page.clock.runFor(80)
  const wheel = page.locator('.curl-wheel')
  const paused = await wheel.getAttribute('transform')
  expect(paused).not.toMatch(/^rotate\(16\.00\)/)

  await next.click()
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(curl).toHaveAttribute('data-cue', '1')
  await expect(wheel).toHaveAttribute('transform', paused!)
  await page.getByRole('button', { name: 'Play', exact: true }).click()
  await page.clock.runFor(100)
  const resumed = await wheel.getAttribute('transform')
  expect(Math.abs(parseFloat(resumed!.slice(7)) - parseFloat(paused!.slice(7)))).toBeLessThan(15)
  expect(resumed).not.toBe(paused)
})

test.describe('curl on a phone', () => {
  test.use({ hasTouch: true, isMobile: true, reducedMotion: 'reduce' })

  test('the draggable wheel reads local curl on either side of the middle', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/#curl')
    const next = page.getByRole('button', { name: 'Next' })
    for (let i = 0; i < 4; i++) await next.click()
    const reading = page.locator('.curl-reading')
    await expect(reading).toContainText('1.5Counterclockwise')

    const probe = page.getByRole('group', { name: /Paddle wheel at/ })
    const wheel = (await page.locator('.curl-hit').boundingBox())!
    const axes = (await page.locator('.curl-axes').boundingBox())!
    const y = wheel.y + wheel.height / 2
    const touch = await page.context().newCDPSession(page)
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchStart', touchPoints: [{ x: wheel.x + wheel.width / 2, y }],
    })
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchMove', touchPoints: [{ x: axes.x + axes.width / 2, y }],
    })
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(reading).toContainText('0No spin')
    await probe.press('ArrowLeft')
    await expect(reading).toContainText('−0.25Clockwise')
    await probe.press('ArrowUp')
    await expect(probe).toHaveAccessibleName(/\(−0\.25, 0\.25\)/)
    await expect(reading).toContainText('−0.25Clockwise')
  })
})
