import { screen, waitFor, within } from '@testing-library/react'
import { http } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints, type ResolveHitRequest } from '@/contract'
import { api } from '@/server/http'
import { KAPPA } from '@/server/seeds/entity-ids'
import { expectNoAxeViolations } from '@/test/a11y'
import { everyFieldVerified, finishReview } from '@/test/finish-review'
import { startMockServer } from '@/test/mock-server'
import { setupCase } from '@/test/setup-case'
import { signal } from '@/test/signal'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'

const server = startMockServer()

beforeEach(async () => {
  await signInAs(DEMO_EMAIL.nadia)
})

function setup(appId?: string) {
  const app = setupCase(appId)

  /** Opens the Approve dialog, as a reviewer would from the decision bar. */
  const openApprove = async (entity = 'Kappa Logistics', button = 'Approve') => {
    await app.user.click(await screen.findByRole('button', { name: button }))

    return within(await screen.findByRole('dialog', { name: `Approve ${entity}?` }))
  }

  return { ...app, openApprove }
}

describe('Approve', () => {
  const FALSE_POSITIVE: ResolveHitRequest = { verdict: 'False positive', note: 'A different person.' }
  const NOTE = 'Address confirmed with the lease. Hit is a different person.'

  it('is off while anything is left to verify or resolve', async () => {
    // Act
    const { decision } = setup()

    // Assert
    const bar = await decision()
    expect(bar.getByRole('button', { name: 'Approve' }).getAttribute('aria-disabled')).toBe('true')
  })

  it('says what was checked before asking for a decision note (canvas CmpWorkspace)', async () => {
    // Arrange
    await finishReview(KAPPA)
    const { openApprove } = setup()

    // Act
    const dialog = await openApprove()

    // Assert
    expect(dialog.getByText('All 7 sections verified')).toBeTruthy()
    expect(dialog.getByText('1 hit resolved')).toBeTruthy()
    expect(dialog.getByText('Low risk')).toBeTruthy()
    expect(dialog.getByText(/Kappa Logistics moves to Approved, then Active with its accounts/)).toBeTruthy()
  })

  it('has no accessibility violations, the dialog open', async () => {
    // Arrange
    await finishReview(KAPPA)
    const { openApprove } = setup()

    // Act
    await openApprove()

    // Assert
    await expectNoAxeViolations(screen.getByRole('dialog', { name: 'Approve Kappa Logistics?' }))
  })

  it('asks for a decision note', async () => {
    // Arrange
    await finishReview(KAPPA)
    const { user, openApprove } = setup()
    const dialog = await openApprove()

    // Act
    await user.click(dialog.getByRole('button', { name: 'Approve' }))

    // Assert
    expect(await dialog.findByText('Write a decision note.')).toBeTruthy()
  })

  it('approves: the case is Approved, with no decision left to make', async () => {
    // Arrange
    await finishReview(KAPPA)
    const { user, openApprove } = setup()
    const dialog = await openApprove()
    await user.type(dialog.getByRole('textbox', { name: /Decision note/ }), NOTE)

    // Act
    await user.click(dialog.getByRole('button', { name: 'Approve' }))

    // Assert
    expect(await screen.findByText('Approved')).toBeTruthy()
    expect(screen.queryByRole('dialog', { name: 'Approve Kappa Logistics?' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Decision' })).toBeNull()
  })

  /** Leaves Kappa with nothing to check but Website, whose save waits until the returned signal is resolved. */
  async function holdLastCheck() {
    const { application } = await apiClient.get(endpoints.complianceCase, undefined, { id: KAPPA })
    const allButWebsite = everyFieldVerified(application).filter((check) => check.field !== 'website')
    await apiClient.send(endpoints.checkFields, { checks: allButWebsite }, { params: { id: KAPPA } })
    await apiClient.send(endpoints.resolveHit, FALSE_POSITIVE, { params: { id: `${KAPPA}-pep` } })
    const release = signal()
    server.use(
      http.post(api('/compliance/applications/:id/checks'), async () => {
        await release.promise
      }),
    )

    return release
  }

  it('stays off while the last checks are saving, so the approval never reaches the server before them', async () => {
    // Arrange
    await holdLastCheck()
    const { user, checkOf, decision } = setup()
    const website = await checkOf('Website')

    // Act
    await user.click(website.getByRole('button', { name: 'Verify' }))

    // Assert
    expect((await decision()).getByRole('button', { name: 'Approve' }).getAttribute('aria-disabled')).toBe('true')
  })

  it('comes on once the server has saved them', async () => {
    // Arrange
    const release = await holdLastCheck()
    const { user, checkOf, decision } = setup()
    const website = await checkOf('Website')
    await user.click(website.getByRole('button', { name: 'Verify' }))

    // Act: the server answers.
    release.resolve()

    // Assert
    await waitFor(async () =>
      expect((await decision()).getByRole('button', { name: 'Approve' }).getAttribute('aria-disabled')).toBeNull(),
    )
  })

  it('asks for two approvals on a High risk case, the second from a lead who didn’t give the first', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.owen)
    await apiClient.send(endpoints.claimApplication, undefined, { params: { id: 'sigma' } })
    await finishReview('sigma')
    const { user, decision, openApprove } = setup('sigma')
    const dialog = await openApprove('Sigma Remit', 'Approve (1 of 2)')
    await user.type(dialog.getByRole('textbox', { name: /Decision note/ }), 'Licence and volumes verified.')

    // Act
    await user.click(dialog.getByRole('button', { name: 'Approve' }))

    // Assert
    const bar = await decision()
    expect(await bar.findByText('Owen Price approved. Waiting for a lead’s second approval.')).toBeTruthy()
    expect(bar.getByRole('button', { name: 'Approve (2 of 2)' }).getAttribute('aria-disabled')).toBe('true')
  })

  it('lets anyone else give the second approval once a lead has given the first', async () => {
    // Arrange
    await signInAs(DEMO_EMAIL.nadia)
    await apiClient.send(endpoints.claimApplication, undefined, { params: { id: 'sigma' } })
    await finishReview('sigma')
    const { user, decision, openApprove } = setup('sigma')
    const dialog = await openApprove('Sigma Remit', 'Approve (1 of 2)')
    await user.type(dialog.getByRole('textbox', { name: /Decision note/ }), 'Licence and volumes verified.')

    // Act
    await user.click(dialog.getByRole('button', { name: 'Approve' }))

    // Assert
    const bar = await decision()
    expect(await bar.findByText('Nadia Karim approved. Waiting for a second approval.')).toBeTruthy()
  })
})
