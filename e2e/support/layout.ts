import { expect, type Locator, type Page } from '@playwright/test'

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
    // Defined in here because the function runs in the page, where nothing outside it exists.
    const isLayoutShift = (entry: PerformanceEntry): entry is LayoutShift => entry.entryType === 'layout-shift'

    window.__layoutShift = 0
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries().filter(isLayoutShift)) {
        if (!entry.hadRecentInput) window.__layoutShift += entry.value
      }
    }).observe({ type: 'layout-shift', buffered: true })
  })
}

export const layoutShift = (page: Page) => page.evaluate(() => window.__layoutShift)

/**
 * No layout shift so far, once any late layout work has had its chance to move something. The one wait on real time
 * our tests keep: that nothing moves can only be seen by watching for a while, and polling would pass at once.
 */
export async function expectNoLayoutShift(page: Page) {
  await page.waitForTimeout(500)
  expect(await layoutShift(page)).toBe(0)
}

/** Where an element is drawn; fails loudly when it isn't, so a layout check can't pass on nothing. */
export async function boxOf(locator: Locator) {
  const box = await locator.boundingBox()
  if (!box) throw new Error(`${locator} is not on the page`)

  return box
}

/** The colour on screen at one point, as `rgb(r, g, b)`: what the user sees there, read from a screenshot. */
export async function colourAt(page: Page, x: number, y: number) {
  const png = await page.screenshot({ clip: { x, y, width: 1, height: 1 } })
  return page.evaluate(async (base64) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob())
    const canvas = new OffscreenCanvas(1, 1)
    const context = canvas.getContext('2d')
    if (!context) throw new Error('This browser has no 2D canvas')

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
        const context = new OffscreenCanvas(image.width, image.height).getContext('2d')
        if (!context) throw new Error('This browser has no 2D canvas')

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
