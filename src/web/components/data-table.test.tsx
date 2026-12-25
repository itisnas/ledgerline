import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { expectNoAxeViolations } from '@/test/a11y'
import { DataTable, type DataColumn, type DataTableSort } from './data-table'

afterEach(cleanup)

type Payment = { payee: string; amount: number }

const PAYMENTS: Payment[] = [
  { payee: 'bramble foods', amount: 20 },
  { payee: 'Acorn Ltd', amount: 300 },
  { payee: 'Cobalt Co', amount: 5 },
]

const COLUMNS: DataColumn<Payment>[] = [
  { id: 'payee', header: 'Payee', sortBy: (payment) => payment.payee, cell: (payment) => payment.payee },
  {
    id: 'amount',
    header: 'Amount',
    width: 120,
    sortBy: (payment) => payment.amount,
    descendingFirst: true,
    cell: (payment) => `£${payment.amount}`,
  },
  { id: 'note', header: 'Note', width: 120, cell: () => 'Invoice' },
  { id: 'actions', header: 'Actions', headerHidden: true, width: 80, cell: () => <button type="button">Pay</button> },
]

const BY_PAYEE: DataTableSort = { column: 'payee', descending: false }

function renderTable(initialSort = BY_PAYEE) {
  return render(
    <DataTable label="Payments" rows={PAYMENTS} columns={COLUMNS} initialSort={initialSort} minWidth={600} />,
  )
}

function payees() {
  const rows = within(screen.getByRole('table', { name: 'Payments' }))
    .getAllByRole('row')
    .slice(1)

  return rows.map((row) => within(row).getAllByRole('cell')[0].textContent)
}

const ariaSort = (name: string) => screen.getByRole('columnheader', { name }).getAttribute('aria-sort')

describe('DataTable', () => {
  // A table wider than its card scrolls sideways; a keyboard can scroll only what it can focus.
  it('scrolls by keyboard: its scroll area is the first stop, a region of its own', async () => {
    // Arrange
    renderTable()

    // Act
    await userEvent.tab()

    // Assert
    const area = screen.getByRole('region', { name: 'Payments table' })
    expect(document.activeElement).toBe(area)
    expect(within(area).getByRole('table', { name: 'Payments' })).toBeTruthy()
  })

  it('shows every row through its columns, sorted as asked', () => {
    // Arrange
    // Act
    renderTable({ column: 'amount', descending: true })

    // Assert
    expect(payees()).toEqual(['Acorn Ltd', 'bramble foods', 'Cobalt Co'])
    const acorn = within(screen.getByRole('row', { name: /Acorn Ltd/ }))
    expect(acorn.getByRole('cell', { name: '£300' })).toBeTruthy()
    expect(acorn.getByRole('cell', { name: 'Invoice' })).toBeTruthy()
    expect(ariaSort('Amount')).toBe('descending')
    expect(ariaSort('Payee')).toBeNull()
  })

  it('sorts text without regard to case', () => {
    // Arrange
    // Act
    renderTable()

    // Assert
    expect(payees()).toEqual(['Acorn Ltd', 'bramble foods', 'Cobalt Co'])
    expect(ariaSort('Payee')).toBe('ascending')
  })

  it('sorts by a column low to high when its header is pressed', async () => {
    // Arrange
    renderTable({ column: 'amount', descending: true })

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Payee' }))

    // Assert
    expect(payees()).toEqual(['Acorn Ltd', 'bramble foods', 'Cobalt Co'])
    expect(ariaSort('Payee')).toBe('ascending')
    expect(ariaSort('Amount')).toBeNull()
  })

  it('turns a sorted column high to low on the next press', async () => {
    // Arrange
    renderTable()

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Payee' }))

    // Assert
    expect(payees()).toEqual(['Cobalt Co', 'bramble foods', 'Acorn Ltd'])
    expect(ariaSort('Payee')).toBe('descending')
  })

  it('sorts a descending-first column high to low on its first press', async () => {
    // Arrange
    renderTable()

    // Act
    await userEvent.click(screen.getByRole('button', { name: 'Amount' }))

    // Assert
    expect(payees()).toEqual(['Acorn Ltd', 'bramble foods', 'Cobalt Co'])
    expect(ariaSort('Amount')).toBe('descending')
  })

  it('gives a column without a sort value no sort button, and a hidden header its name', () => {
    // Arrange
    // Act
    renderTable()

    // Assert
    expect(screen.getByRole('columnheader', { name: 'Note' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Note' })).toBeNull()
    expect(screen.getByRole('columnheader', { name: 'Actions' })).toBeTruthy()
  })

  it('shows only its headers when there are no rows', () => {
    // Arrange
    // Act
    render(<DataTable label="Payments" rows={[]} columns={COLUMNS} initialSort={BY_PAYEE} minWidth={600} />)

    // Assert
    expect(screen.getAllByRole('columnheader')).toHaveLength(4)
    expect(screen.getAllByRole('row')).toHaveLength(1)
  })

  it('has no accessibility violations', async () => {
    // Arrange
    // Act
    const { container } = renderTable()

    // Assert
    await expectNoAxeViolations(container)
  })

  it('shows only the page asked for, of the rows in sort order', () => {
    // Act
    render(
      <DataTable
        label="Payments"
        rows={PAYMENTS}
        columns={COLUMNS}
        initialSort={{ column: 'amount', descending: true }}
        minWidth={600}
        page={{ index: 1, size: 2 }}
      />,
    )

    // Assert
    expect(payees()).toEqual(['Cobalt Co'])
  })
})
