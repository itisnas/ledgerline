import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { tableRows } from './table-rows'

it('reads each cell under its own heading, in a table whose rows have headings too', () => {
  // Arrange
  render(
    <table>
      <thead>
        <tr>
          <th scope="col">Entity</th>
          <th scope="col">Status</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Acme Corp</th>
          <td>Active</td>
        </tr>
      </tbody>
    </table>,
  )

  // Act
  const rows = tableRows(screen.getByRole('table'))

  // Assert
  expect(rows).toEqual([{ Entity: 'Acme Corp', Status: 'Active' }])
})
