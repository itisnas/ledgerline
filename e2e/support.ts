import { expect, type Page } from '@playwright/test'

declare global {
  interface Window {
    __layoutShift: number
  }
}

type LayoutShift = PerformanceEntry & { value: number; hadRecentInput: boolean }

/**
 * Starts adding up layout shift (CLS) from the next page load: the browser's own measure of content
 * jumping. As in CLS, movement in the half second after a click or key press is the user's own doing.
 */
export async function trackLayoutShift(page: Page) {
  await page.addInitScript(() => {
    window.__layoutShift = 0
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as LayoutShift[]) {
        if (!entry.hadRecentInput) window.__layoutShift += entry.value
      }
    }).observe({ type: 'layout-shift', buffered: true })
  })
}

export const layoutShift = (page: Page) => page.evaluate(() => window.__layoutShift)

/** The colour on screen at one point, as `rgb(r, g, b)`: what the user sees there, read from a screenshot. */
export async function colourAt(page: Page, x: number, y: number) {
  const png = await page.screenshot({ clip: { x, y, width: 1, height: 1 } })
  return page.evaluate(async (base64) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob())
    const canvas = new OffscreenCanvas(1, 1)
    const context = canvas.getContext('2d')!
    context.drawImage(image, 0, 0)
    const [r, g, b] = context.getImageData(0, 0, 1, 1).data
    return `rgb(${r}, ${g}, ${b})`
  }, png.toString('base64'))
}

/** The page background in each theme (`--paper`). */
export const PAPER = { light: 'rgb(250, 249, 246)', dark: 'rgb(15, 17, 19)' }

/** A horizontal stripe of a screenshot, in pixels from its top, where something is drawn. */
export type Band = { top: number; bottom: number }

/**
 * Where rows are drawn in two screenshots of the same panel, such as its skeleton and its content.
 * Whatever both draw identically (the frame, the header, rules between rows) is left out, so what
 * remains is each placeholder bar in one and each line of content in the other.
 */
export async function drawnRows(page: Page, first: Buffer, second: Buffer): Promise<[Band[], Band[]]> {
  return page.evaluate(
    async ([firstPng, secondPng]) => {
      async function pixelsOf(base64: string) {
        const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob())
        const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!
        context.drawImage(image, 0, 0)
        return context.getImageData(0, 0, image.width, image.height)
      }

      // One number per pixel, for comparing colours.
      const colourKey = (image: ImageData, x: number, y: number) => {
        const i = (y * image.width + x) * 4
        return (image.data[i] << 16) | (image.data[i + 1] << 8) | image.data[i + 2]
      }

      // The panel's own background: its most common colour.
      function backgroundOf(image: ImageData) {
        const counts = new Map<number, number>()
        for (let y = 0; y < image.height; y++) {
          for (let x = 0; x < image.width; x++) {
            const colour = colourKey(image, x, y)
            counts.set(colour, (counts.get(colour) ?? 0) + 1)
          }
        }
        return [...counts].sort((a, b) => b[1] - a[1])[0][0]
      }

      // The frame's own edge is blended with whatever is behind the panel, which differs from place
      // to place, so only what is inside it counts.
      const FRAME_EDGE = 2

      function isDrawnLine(image: ImageData, other: ImageData, background: number, y: number) {
        for (let x = FRAME_EDGE; x < image.width - FRAME_EDGE; x++) {
          const colour = colourKey(image, x, y)
          if (colour !== background && colour !== colourKey(other, x, y)) return true
        }
        return false
      }

      function bandsOf(image: ImageData, other: ImageData, background: number) {
        const bands: Band[] = []
        for (let y = 0; y < image.height; y++) {
          if (!isDrawnLine(image, other, background, y)) continue
          const last = bands.at(-1)
          if (last && last.bottom === y) last.bottom = y + 1
          else bands.push({ top: y, bottom: y + 1 })
        }
        return bands
      }

      const [first, second] = [await pixelsOf(firstPng), await pixelsOf(secondPng)]
      if (first.width !== second.width || first.height !== second.height)
        throw new Error('The screenshots differ in size')
      const background = backgroundOf(first)
      return [bandsOf(first, second, background), bandsOf(second, first, background)]
    },
    [first.toString('base64'), second.toString('base64')],
  )
}

const middle = (band: Band) => (band.top + band.bottom) / 2

/**
 * One line of content for each placeholder, its middle within 1px of the placeholder's. A bar and a
 * line of text never have quite the same height, so their middles are compared, not their edges.
 */
export function expectRowsAligned(panelName: string, placeholders: Band[], lines: Band[]) {
  expect(placeholders.length, panelName).toBeGreaterThan(0)
  expect(lines.length, panelName).toBe(placeholders.length)
  for (const [i, line] of lines.entries()) {
    expect(Math.abs(middle(line) - middle(placeholders[i])), `${panelName}, row ${i + 1}`).toBeLessThanOrEqual(1)
  }
}

/** Andrew answers compliance's two requests for Lambda Pay: a new proof of address, and Daniel Osei's details saved. */
export async function answerLambdasRequests(page: Page) {
  await page.goto('/onboarding/lambda')
  const requests = page.getByRole('region', { name: 'Requests from compliance' })
  await requests.getByRole('link', { name: 'Go to Documents' }).click()
  await page.getByRole('button', { name: 'Remove utility-bill.pdf' }).click()
  await page
    .getByLabel('Upload proof of address')
    .setInputFiles({ name: 'new-utility-bill.pdf', mimeType: 'application/pdf', buffer: Buffer.from('a scan') })
  await expect(page.getByRole('button', { name: 'Remove new-utility-bill.pdf' })).toBeVisible()
  await page.getByRole('button', { name: 'Save and exit' }).click()
  await requests.getByRole('link', { name: 'Go to People' }).click()
  await page.getByRole('button', { name: 'More for Daniel Osei' }).click()
  await page.getByRole('menuitem', { name: 'Edit' }).click()
  await page.getByRole('dialog', { name: 'Edit Daniel Osei' }).getByRole('button', { name: 'Save changes' }).click()
  await page.getByRole('link', { name: 'Back to application overview' }).click()
}

/** Andrew sends Lambda Pay back to compliance from its overview. */
export async function resubmitLambda(page: Page) {
  await page.getByRole('button', { name: 'Resubmit application' }).click()
  await page
    .getByRole('alertdialog', { name: 'Resubmit Lambda Pay’s application?' })
    .getByRole('button', { name: 'Resubmit application' })
    .click()
}
