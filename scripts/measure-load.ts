import { chromium, type Browser, type BrowserContextOptions, type Page } from '@playwright/test'
import { ACME } from '../src/server/seeds/entity-ids.ts'

// How fast the main pages load for someone on a mid-range laptop and an ordinary connection (spec: Performance and test
// audit). Compare runs of the same address on the same machine only: `pnpm measure:load [address]`.
// Ends in a slash, or the pages' addresses would replace its last part.
const SITE = (process.argv[2] ?? 'https://itisnas-ledgerline.vercel.app').replace(/\/*$/, '/')
const RUNS = 5
const SLOWER_CPU = 4
const CONNECTION = {
  offline: false,
  latency: 40,
  downloadThroughput: 10_000_000 / 8,
  uploadThroughput: 5_000_000 / 8,
}

const PAGES = ['sign-in', '', `entities/${ACME}`, `entities/${ACME}/transactions`]

type Session = BrowserContextOptions['storageState']

interface Timing {
  /** The first thing drawn. */
  firstPaint: number
  /** The page's heading shows. */
  heading: number
  /** No panel is still loading. */
  settled: number
}

const median = (values: number[]) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)]

async function slowDown(page: Page) {
  const devtools = await page.context().newCDPSession(page)
  await devtools.send('Network.enable')
  await devtools.send('Network.emulateNetworkConditions', CONNECTION)
  await devtools.send('Emulation.setCPUThrottlingRate', { rate: SLOWER_CPU })
}

const now = (page: Page) => page.evaluate(() => performance.now())

async function signIn(browser: Browser): Promise<Session> {
  const context = await browser.newContext({ baseURL: SITE })
  const page = await context.newPage()

  await page.goto('sign-in')
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await page.getByRole('textbox', { name: 'Verification code' }).click()
  await page.keyboard.type('123456')
  await page.getByRole('heading', { level: 1, name: 'Hello, Andrew.' }).waitFor()

  const session = await context.storageState()
  await context.close()

  return session
}

/** One first visit, with nothing cached. */
async function visit(browser: Browser, path: string, session: Session): Promise<Timing> {
  const context = await browser.newContext({ baseURL: SITE, storageState: session })
  const page = await context.newPage()
  await slowDown(page)

  await page.goto(path, { waitUntil: 'commit' })
  await page.getByRole('heading', { level: 1 }).first().waitFor()
  const heading = await now(page)

  await page.waitForFunction(() => !document.querySelector('[aria-busy=true]'))
  const settled = await now(page)

  const firstPaint = await page.evaluate(
    () => performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? NaN,
  )
  await context.close()

  return { firstPaint, heading, settled }
}

async function measure(browser: Browser, path: string, session: Session) {
  const timings: Timing[] = []
  for (let run = 0; run < RUNS; run++) timings.push(await visit(browser, path, session))

  const typical = (moment: keyof Timing) => Math.round(median(timings.map((timing) => timing[moment])))

  return {
    page: `/${path}`,
    'first paint (ms)': typical('firstPaint'),
    'heading (ms)': typical('heading'),
    'settled (ms)': typical('settled'),
  }
}

const browser = await chromium.launch()
const session = await signIn(browser)

const results = []
for (const path of PAGES) results.push(await measure(browser, path, path === 'sign-in' ? undefined : session))

console.table(results)
await browser.close()
