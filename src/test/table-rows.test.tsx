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

it('reads a cell across several columns under the first of them', () => {
  // Arrange
  render(
    <table>
      <thead>
        <tr>
          <th scope="col">Description</th>
          <th scope="col">Type</th>
          <th scope="col">Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td colSpan={2}>Transfer to Contractors, saving</td>
          <td>−25,000.00</td>
        </tr>
      </tbody>
    </table>,
  )

  // Act
  const rows = tableRows(screen.getByRole('table'))

  // Assert
  expect(rows).toEqual([{ Description: 'Transfer to Contractors, saving', Amount: '−25,000.00' }])
})
