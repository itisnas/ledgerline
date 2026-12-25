import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { CopyField } from './copy-field'

afterEach(cleanup)

describe('CopyField', () => {
  // Label in Name (WCAG 2.5.3): someone who says what they see, by voice control, reaches the button.
  it('is named by what it shows first, then what it copies', () => {
    // Act
    render(<CopyField label="Vendors IBAN" value="GB29 LDGR 4012 3456 7890 12" shown="GB29 LDGR…7890 12" />)

    // Assert
    expect(screen.getByRole('button', { name: 'GB29 LDGR…7890 12, copy Vendors IBAN' })).toBeTruthy()
  })
})
