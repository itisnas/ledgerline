import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ComponentProps } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { tableRows } from '@/test/table-rows'
import { DataTable, type DataColumn, type DataTableSort, type SubRows } from './data-table'

type Payment = { id: string; payee: string; amount: number }

const PAYMENTS: Payment[] = [
  { id: 'bramble', payee: 'bramble foods', amount: 20 },
  { id: 'acorn', payee: 'Acorn Ltd', amount: 300 },
  { id: 'cobalt', payee: 'Cobalt Co', amount: 5 },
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
const BY_AMOUNT: DataTableSort = { column: 'amount', descending: true }

function setup(props: Partial<ComponentProps<typeof DataTable<Payment>>> = {}) {
  const user = userEvent.setup()
  const table = (rows: Payment[], asked?: string) => (
    <DataTable
      label="Payments"
      columns={COLUMNS}
      initialSort={BY_PAYEE}
      minWidth={600}
      {...props}
      rows={rows}
      asked={asked}
    />
  )
  const { rerender } = render(table(props.rows ?? PAYMENTS))

  const payees = () => tableRows(screen.getByRole('table', { name: 'Payments' })).map((row) => row.Payee)
  const ariaSort = (name: string) => screen.getByRole('columnheader', { name }).getAttribute('aria-sort')
  const pressHeader = (name: string) => user.click(screen.getByRole('button', { name }))

  const giveRows = (rows: Payment[], asked?: string) => rerender(table(rows, asked))

  const area = screen.getByRole('region', { name: 'Payments table' })

  return { user, area, payees, ariaSort, pressHeader, giveRows }
}

describe('DataTable', () => {
  // A table wider than its card scrolls sideways; a keyboard can scroll only what it can focus.
  it('scrolls by keyboard: its scroll area is the first stop, a region of its own', async () => {
    // Arrange
    const { user, area } = setup()

    // Act
    await user.tab()

    // Assert
    expect(document.activeElement).toBe(area)
    expect(within(area).getByRole('table', { name: 'Payments' })).toBeTruthy()
  })

  it('shows every row through its columns, sorted as asked', () => {
    // Act
    const { payees, ariaSort } = setup({ initialSort: BY_AMOUNT })

    // Assert
    expect(payees()).toEqual(['Acorn Ltd', 'bramble foods', 'Cobalt Co'])
    const acorn = within(screen.getByRole('row', { name: /Acorn Ltd/ }))
    expect(acorn.getByRole('cell', { name: '£300' })).toBeTruthy()
    expect(acorn.getByRole('cell', { name: 'Invoice' })).toBeTruthy()
    expect(ariaSort('Amount')).toBe('descending')
    expect(ariaSort('Payee')).toBeNull()
  })

  it('sorts numbers by their value, pence included', () => {
    // Arrange
    const rows = [
      { id: 'acorn', payee: 'Acorn Ltd', amount: 1200.25 },
      { id: 'bramble', payee: 'Bramble Foods', amount: 1200.5 },
      { id: 'cobalt', payee: 'Cobalt Co', amount: 1200.05 },
    ]

    // Act
    const { payees } = setup({ rows, initialSort: BY_AMOUNT })

    // Assert
    expect(payees()).toEqual(['Bramble Foods', 'Acorn Ltd', 'Cobalt Co'])
  })

  it('sorts text without regard to case', () => {
    // Act
    const { payees, ariaSort } = setup()

    // Assert
    expect(payees()).toEqual(['Acorn Ltd', 'bramble foods', 'Cobalt Co'])
    expect(ariaSort('Payee')).toBe('ascending')
  })

  it('sorts by a column low to high when its header is pressed', async () => {
    // Arrange
    const { payees, ariaSort, pressHeader } = setup({ initialSort: BY_AMOUNT })

    // Act
    await pressHeader('Payee')

    // Assert
    expect(payees()).toEqual(['Acorn Ltd', 'bramble foods', 'Cobalt Co'])
    expect(ariaSort('Payee')).toBe('ascending')
    expect(ariaSort('Amount')).toBeNull()
  })

  it('turns a sorted column high to low on the next press', async () => {
    // Arrange
    const { payees, ariaSort, pressHeader } = setup()

    // Act
    await pressHeader('Payee')

    // Assert
    expect(payees()).toEqual(['Cobalt Co', 'bramble foods', 'Acorn Ltd'])
    expect(ariaSort('Payee')).toBe('descending')
  })

  it('sorts a descending-first column high to low on its first press', async () => {
    // Arrange
    const { payees, ariaSort, pressHeader } = setup()

    // Act
    await pressHeader('Amount')

    // Assert
    expect(payees()).toEqual(['Acorn Ltd', 'bramble foods', 'Cobalt Co'])
    expect(ariaSort('Amount')).toBe('descending')
  })

  it('gives a column without a sort value no sort button, and a hidden header its name', () => {
    // Act
    setup()

    // Assert
    expect(screen.getByRole('columnheader', { name: 'Note' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Note' })).toBeNull()
    expect(screen.getByRole('columnheader', { name: 'Actions' })).toBeTruthy()
  })

  it('shows only the page asked for, of the rows in sort order', () => {
    // Act
    const { payees } = setup({ initialSort: BY_AMOUNT, page: { index: 1, size: 2 } })

    // Assert
    expect(payees()).toEqual(['Cobalt Co'])
  })

  it('leaves rows its server sorts as they came, and asks for the order pressed', async () => {
    // Arrange
    const onSort = vi.fn()
    const { payees, ariaSort, pressHeader } = setup({ serverSort: { sort: BY_AMOUNT, onSort } })

    // Act
    await pressHeader('Payee')

    // Assert
    expect(onSort).toHaveBeenCalledExactlyOnceWith(BY_PAYEE)
    expect(payees()).toEqual(['bramble foods', 'Acorn Ltd', 'Cobalt Co'])
    expect(ariaSort('Amount')).toBe('descending')
  })

  it('starts from the top on the rows of another page', () => {
    // Arrange
    const { giveRows, area } = setup()
    giveRows(PAYMENTS, 'page 1')
    area.scrollTop = 80

    // Act
    giveRows(PAYMENTS, 'page 2')

    // Assert
    expect(area.scrollTop).toBe(0)
  })

  it('stays where it was scrolled when the same rows are refreshed', () => {
    // Arrange
    const { giveRows, area } = setup()
    giveRows(PAYMENTS, 'page 1')
    area.scrollTop = 80

    // Act
    giveRows([...PAYMENTS], 'page 1')

    // Assert
    expect(area.scrollTop).toBe(80)
  })

  it('starts from the top when a header sorts it another way', async () => {
    // Arrange
    const { pressHeader, area } = setup()
    area.scrollTop = 80

    // Act
    await pressHeader('Amount')

    // Assert
    expect(area.scrollTop).toBe(0)
  })

  it('keeps the same row open when a new one arrives before it', async () => {
    // Arrange
    const instalments: SubRows<Payment> = {
      of: ({ id }) => (id === 'part' ? [] : [{ id: 'part', payee: `Part of ${id}`, amount: 1 }]),
      labelOf: ({ payee }) => `Instalments of ${payee}`,
      showAll: (count) => `Show all ${count}`,
    }
    const { user, payees, giveRows } = setup({ subRows: instalments })
    await user.click(screen.getByRole('button', { name: 'Instalments of Cobalt Co' }))

    // Act
    giveRows([{ id: 'dune', payee: 'Dune Ltd', amount: 40 }, ...PAYMENTS])

    // Assert
    expect(payees()).toEqual(['Acorn Ltd', 'bramble foods', 'Cobalt Co', 'Part of cobalt', 'Dune Ltd'])
  })
})
