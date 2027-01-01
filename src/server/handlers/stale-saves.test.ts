import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_EMAIL, endpoints, PersonDetails } from '@/contract'
import { passportCheck } from '@/test/fail-id-check'
import { startMockServer } from '@/test/mock-server'
import { sendRaw } from '@/test/raw-request'
import { signInAs } from '@/test/session'
import { apiClient } from '@/web/api/client'
import { MU } from '../seeds/entity-ids'
import { BEN } from '../seeds/person-ids'

startMockServer()

beforeEach(() => signInAs(DEMO_EMAIL.andrew))

const PROFILE = `/applications/${MU}/sections/business-profile`
const BEN_ON_MU = `/applications/${MU}/people/${BEN}`

/** The version every seeded section and person starts at, as If-Match sends it. */
const FIRST = '"1"'

const getMu = () => apiClient.get(endpoints.application, undefined, { id: MU })
const saveProfile = (industry: string, ifMatch?: string) => sendRaw('PUT', PROFILE, { industry }, ifMatch)

async function benOnMu() {
  const ben = (await getMu()).people.find(({ id }) => id === BEN)
  if (!ben) throw new Error('Ben isn’t on Mu Trading')

  return ben
}

describe('saving a section someone else has changed since', () => {
  it('is refused (412), and the newer answers stay', async () => {
    // Arrange: one tab saves, and the other still has the first version.
    await saveProfile('Retail', FIRST)

    // Act
    const stale = await saveProfile('Technology and software', FIRST)

    // Assert
    expect(stale.status).toBe(412)
    expect((await getMu()).businessProfile.industry).toBe('Retail')
  })

  it('succeeds when it brings the same answers: a save sent again after its reply was lost', async () => {
    // Arrange
    await saveProfile('Retail', FIRST)

    // Act
    const again = await saveProfile('Retail', FIRST)

    // Assert
    expect(again.status).toBe(200)
  })

  it('must say which version it has seen (428)', async () => {
    // Act
    const unsaid = await saveProfile('Retail')

    // Assert
    expect(unsaid.status).toBe(428)
  })
})

describe('an identity check submitted somewhere else', () => {
  it('is refused as out of date (412), not only as under way, so the page can offer the latest', async () => {
    // Arrange
    await passportCheck(MU)

    // Act
    const stale = await sendRaw('PUT', `/applications/${MU}/sections/identity`, { document: 'Driving licence' }, FIRST)

    // Assert
    expect(stale.status).toBe(412)
  })
})

describe('a person someone else has changed since', () => {
  /** Another tab gives Ben a new address. */
  const moveBen = async () =>
    sendRaw('PUT', BEN_ON_MU, { ...PersonDetails.parse(await benOnMu()), homeAddress: '2 New Road, Leeds' }, FIRST)

  it('keeps the newer details (412)', async () => {
    // Arrange
    const before = PersonDetails.parse(await benOnMu())
    await moveBen()

    // Act
    const stale = await sendRaw('PUT', BEN_ON_MU, { ...before, mobileNumber: '7700 900999' }, FIRST)

    // Assert
    expect(stale.status).toBe(412)
    expect((await benOnMu()).homeAddress).toBe('2 New Road, Leeds')
  })

  it('isn’t removed (412)', async () => {
    // Arrange
    await moveBen()

    // Act
    const stale = await sendRaw('DELETE', BEN_ON_MU, undefined, FIRST)

    // Assert
    expect(stale.status).toBe(412)
    expect((await benOnMu()).id).toBe(BEN)
  })
})
