import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints, type Application, type EntityStatus } from '@/contract'
import { api } from '@/server/http'
import { LAMBDA, MU } from '@/server/seeds/entity-ids'
import { startMockServer } from '@/test/mock-server'
import { renderApp } from '@/test/render-app'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'
import { ApplicationCard } from './application-card'

const server = startMockServer()

beforeEach(async () => {
  await signInAs(DEMO_EMAIL.andrew)
})

const entityWith = (status: EntityStatus) => ({
  id: MU,
  name: 'Mu Trading',
  type: 'company' as const,
  status,
  role: 'administrator' as const,
  sectionsComplete: 7,
  updatedAt: '2026-12-01T09:00:00Z',
})

/** An application's seed with every section done, and the changes given. */
async function finished(id: string, changes: Partial<Application>): Promise<Application> {
  const application = await apiClient.get(endpoints.application, undefined, { id })
  const sections = application.sections.map((section) => ({ ...section, status: 'complete' as const }))

  return { ...application, id: MU, sections, ...changes }
}

function setup(status: EntityStatus) {
  renderApp(<ApplicationCard entity={entityWith(status)} loading={false} />)
}

describe('the application card of a preview', () => {
  it.each<[EntityStatus, string, string, Partial<Application>, string]>([
    ['draft', '7 of 7 sections complete', MU, {}, 'Every section is done. Submit your application when you’re ready.'],
    [
      'more_information_needed',
      'more information needed',
      LAMBDA,
      {},
      'Every request is answered. Resubmit your application when you’re ready.',
    ],
    [
      'submitted',
      'submitted',
      MU,
      { status: 'submitted', submittedAt: '2026-12-10T09:00:00Z' },
      'Submitted 10/12/26. Banking unlocks when compliance approves your application.',
    ],
  ])(
    'says what comes next once a %s application has every section done',
    async (status, stage, seed, changes, next) => {
      // Arrange
      const application = await finished(seed, changes)
      server.use(http.get(api(endpoints.application.path), () => HttpResponse.json(application)))

      // Act
      setup(status)

      // Assert
      expect(await screen.findByText(next)).toBeTruthy()
      expect(screen.getByRole('region', { name: `Your application · ${stage}` })).toBeTruthy()
      expect(screen.getByText('100%')).toBeTruthy()
    },
  )
})
