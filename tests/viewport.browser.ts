import { test, expect } from '@playwright/test'

test('render and orbit at phone width', async ({ page }) => {
  const errors: Error[] = []
  page.on('pageerror', error => errors.push(error))
  await page.setViewportSize({ width: 390, height: 740 })
  await page.goto('/#determinant-3d')
  const canvas = page.locator('#basis')
  await expect(canvas).toBeVisible()
  await page.locator('#fps').click()
  const before = await canvas.screenshot()
  await page.mouse.move(80, 260)
  await page.mouse.down()
  await page.mouse.move(270, 330, { steps: 10 })
  await page.mouse.up()
  await expect(page.locator('#fps')).toContainText('ms')
  expect((await canvas.screenshot()).equals(before)).toBe(false)
  expect(errors).toEqual([])
})
