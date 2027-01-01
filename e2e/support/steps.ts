import { expect, type Page } from '@playwright/test'

/** Picks a setting in Demo controls, as the presenter does, waits for it to take, then closes the sheet. */
export async function demoSetting(page: Page, name: string) {
  await page.getByRole('button', { name: 'Demo', exact: true }).click()
  const sheet = page.getByRole('dialog', { name: 'Demo controls' })
  const setting = sheet.getByRole('button', { name, exact: true })
  await setting.click()
  await expect(setting).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
}

/** The presenter switches from Andrew's account to Nadia's, in the console. */
export async function openConsole(page: Page) {
  await page.goto('/')
  await page.getByRole('button', { name: 'Account menu' }).click()
  await page.getByRole('menuitem', { name: 'Switch to Compliance console' }).click()
  await expect(page).toHaveURL(/\/compliance$/)
  // The URL changes before the console's shell replaces the client's, whose top bar has a bell of the same name.
  await expect(page.getByText('Internal · Ledgerline staff only')).toBeVisible()
}

/** Back to the client app as Andrew, from the console; waits for his home, so a later goto can't cut the switch off. */
export async function switchToClient(page: Page) {
  await page.getByRole('button', { name: 'Account menu' }).click()
  await page.getByRole('menuitem', { name: 'Switch to client app' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hello, Andrew.')
}

/** Types the demo's verification code, on the sign-in code page or the sign-up email code page. */
export async function enterCode(page: Page, field: 'Verification code' | 'Email code') {
  await page.getByRole('textbox', { name: field }).click()
  await page.keyboard.type('123456')
}

/** Sam fills in the sign-up form, as it comes, up to the email code. */
export async function signUpAsSam(page: Page) {
  await page.goto('/sign-in')
  await page.getByRole('link', { name: 'Create an account' }).click()
  await page.getByRole('checkbox', { name: /I agree to the Terms of service/ }).check()
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByText('We sent a 6-digit code to sam@northlightstudio.co.uk')).toBeVisible()
}

/** A storage state with nobody signed in, for specs that start from the sign-in page. */
export const SIGNED_OUT = { cookies: [], origins: [] }

/**
 * Waits for the page itself, not the shell drawn while it starts. That shell's sidebar, heading and any open sheet are
 * replaced when the page arrives, and for a moment there is nothing to measure.
 */
export const waitForPayments = (page: Page) => page.getByRole('tablist', { name: 'Payments' }).waitFor()
