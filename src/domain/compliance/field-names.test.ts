import { describe, expect, it } from 'vitest'
import type { Application, ApplicationPerson, FieldRef } from '@/contract'
import { newDraft, submitted } from '../onboarding/applications'
import { fieldLabel, fieldName } from './field-names'

const DANIEL: ApplicationPerson = {
  id: 'daniel',
  version: 1,
  isYou: false,
  roles: ['Director'],
  firstName: 'Daniel',
  lastName: 'Osei',
  dateOfBirth: '1984-06-02',
  email: 'daniel.osei@lambdapay.io',
  mobileCode: '+44',
  mobileNumber: '7700 900123',
  homeAddress: '2 Low Street, Leeds',
  idCheck: 'Verified',
}

const LAMBDA: Application = {
  ...submitted(
    newDraft({ id: 'lambda', reference: 'APP-2026-0420', entityName: 'Lambda Pay', startedAt: '2026-11-03T10:00:00Z' }),
    '2026-12-01T09:00:00Z',
  ),
  people: [DANIEL],
}

describe('a field’s label, in its section’s list', () => {
  const LABELS: [FieldRef, string][] = [
    [{ section: 'Company details', field: 'incorporatedOn' }, 'Incorporated'],
    [{ section: 'Business profile', field: 'monthlyVolume' }, 'Expected monthly volume'],
    [{ section: 'Documents', field: 'proofOfAddress' }, 'Proof of address'],
    [{ section: 'People', field: 'daniel.details' }, 'Daniel Osei'],
    [{ section: 'People', field: 'daniel.dateOfBirth' }, 'Date of birth'],
  ]

  it.each(LABELS)('%o is “%s”', (ref, label) => {
    // Act
    const shown = fieldLabel(LAMBDA, ref)

    // Assert
    expect(shown).toBe(label)
  })
})

describe('a field’s name, on its own outside its section', () => {
  const NAMES: [FieldRef, string][] = [
    [{ section: 'Company details', field: 'registeredAddress' }, 'Registered address'],
    [{ section: 'People', field: 'daniel.details' }, 'Daniel Osei'],
    [{ section: 'People', field: 'daniel.dateOfBirth' }, 'Daniel Osei’s date of birth'],
    [{ section: 'People', field: 'daniel.idCheck' }, 'Daniel Osei’s ID check'],
  ]

  it.each(NAMES)('%o is “%s”, saying whose a person’s detail is', (ref, name) => {
    // Act
    const named = fieldName(LAMBDA, ref)

    // Assert
    expect(named).toBe(name)
  })
})
