import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, within, fireEvent } from '@testing-library/react'
import { DistanceTable } from '~/app/_components/distance-table'
import type { Atom } from '~/lib/atom-types'

const atomsA: Atom[] = [
  { symbol: 'H', x: 0, y: 0, z: 0, f1: '', f2: '', f3: '' },
  { symbol: 'O', x: 1, y: 1, z: 1, f1: '', f2: '', f3: '' },
]

const atomsB: Atom[] = [
  { symbol: 'He', x: 2, y: 2, z: 2, f1: '', f2: '', f3: '' },
  { symbol: 'C', x: 3, y: 3, z: 3, f1: '', f2: '', f3: '' },
]

const originalClipboard = (navigator as any).clipboard
const writeTextMock = vi.fn()

describe('DistanceTable row numbers', () => {
  beforeEach(() => {
    Object.assign(navigator, {
      clipboard: {
        writeText: writeTextMock.mockResolvedValue(undefined),
      },
    })
    writeTextMock.mockClear()
    window.alert = vi.fn()
  })

  afterEach(() => {
    if (originalClipboard) {
      Object.assign(navigator, { clipboard: originalClipboard })
    } else {
      delete (navigator as any).clipboard
    }
  })

  it('renders row numbers aligned with AtomTable', () => {
    render(<DistanceTable atomsA={atomsA} atomsB={atomsB} />)

    const table = screen.getByRole('table')
    const headerRow = within(table).getAllByRole('row')[0]
    const headerCells = within(headerRow).getAllByRole('columnheader')

    expect(headerCells[0]).toHaveTextContent('#')

    const bodyRows = within(table).getAllByRole('row').slice(1)
    const firstRowCells = within(bodyRows[0]).getAllByRole('cell')
    const secondRowCells = within(bodyRows[1]).getAllByRole('cell')

    expect(firstRowCells[0]).toHaveTextContent('1')
    expect(secondRowCells[0]).toHaveTextContent('2')
  })

  it('keeps the row-number column sticky for visibility', () => {
    render(<DistanceTable atomsA={atomsA} atomsB={atomsB} />)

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

  it('excludes row numbers from copied text output', () => {
    render(<DistanceTable atomsA={atomsA} atomsB={atomsB} />)

    fireEvent.click(screen.getByRole('button', { name: /クリップボードにコピー/ }))

    expect(writeTextMock).toHaveBeenCalledTimes(1)
    const copied = writeTextMock.mock.calls[0][0] as string

    const [headerLine, firstRowLine] = copied.split('\n')
    expect(headerLine).toBe('Atom A\tAtom B\tDistance (Å)')
    const firstRowCells = firstRowLine.split('\t')
    expect(firstRowCells[0]).toBe('H')
    expect(firstRowCells[0]).not.toMatch(/^1/) // 行番号が含まれない
  })
})
