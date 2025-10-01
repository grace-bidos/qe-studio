import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, within, fireEvent } from '@testing-library/react'
import { AtomTable } from '~/app/_components/atom-table'

describe('AtomTable row numbers', () => {
  const atoms = [
    { symbol: 'H', x: 0, y: 0, z: 0, f1: '', f2: '', f3: '' },
    { symbol: 'O', x: 1, y: 1, z: 1, f1: '', f2: '', f3: '' },
    { symbol: 'C', x: 2, y: 2, z: 2, f1: '', f2: '', f3: '' },
  ]

  const baseProps = {
    name: 'A' as const,
    atoms,
    onAtomsChange: vi.fn(),
    selectedRows: [],
    onSelectedRowsChange: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders a leading row-number column with 1-based numbering', () => {
    render(<AtomTable {...baseProps} />)

    const table = screen.getByRole('table')
    const dataRows = within(table).getAllByRole('row').slice(1)

    const firstRowCells = within(dataRows[0]).getAllByRole('cell')
    expect(firstRowCells[0]).toHaveTextContent('1')
    expect(firstRowCells.slice(1).map((cell) => cell.textContent)).toContain('H')

    const secondRowCells = within(dataRows[1]).getAllByRole('cell')
    expect(secondRowCells[0]).toHaveTextContent('2')
  })

  it('keeps row selection functional when clicking the row-number cell', () => {
    render(<AtomTable {...baseProps} />)

    const table = screen.getByRole('table')
    const firstRow = within(table).getAllByRole('row')[1]
    const rowNumberCell = within(firstRow).getAllByRole('cell')[0]

    fireEvent.click(rowNumberCell)
    expect(baseProps.onSelectedRowsChange).toHaveBeenCalledWith([0])
  })

  it('applies sticky styling to keep the row-number column visible', () => {
    render(<AtomTable {...baseProps} />)

    const table = screen.getByRole('table')
    const headerRow = within(table).getAllByRole('row')[0]
    const headerCells = within(headerRow).getAllByRole('columnheader')

    expect(headerCells[0]).toHaveClass('sticky')
    expect(headerCells[0]).toHaveClass('left-0')

    const firstRow = within(table).getAllByRole('row')[1]
    const rowCells = within(firstRow).getAllByRole('cell')
    expect(rowCells[0]).toHaveClass('sticky')
    expect(rowCells[0]).toHaveClass('left-0')
  })
})
