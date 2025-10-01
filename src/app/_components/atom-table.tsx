"use client";

import React, { useState, useCallback, useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  createColumnHelper,
  flexRender,
} from '@tanstack/react-table';
import type { Atom } from '~/lib/atom-types';
import {
  Table as ShadcnTable,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '~/components/ui/table';

interface AtomTableProps {
  name?: string;
  atoms: Atom[];
  onAtomsChange: (atoms: Atom[]) => void;
  selectedRows: number[];
  onSelectedRowsChange: (rows: number[]) => void;
  onPasteRequest?: () => Promise<void>;
  onCopyRequest?: () => void;
  onShiftRequest?: (dx: number, dy: number, dz: number) => void;
  onCommitCurrentState?: () => void;
  onApplyGlobalShift?: (shiftX: number, shiftY: number, shiftZ: number) => void;
  onRevertGlobalShift?: () => void;
}

const columnHelper = createColumnHelper<Atom>();

type ColumnMeta = {
  headerClassName?: string;
  cellClassName?: string;
};

export function AtomTable({ 
  name,
  atoms, 
  onAtomsChange, 
  selectedRows, 
  onSelectedRowsChange,
}: AtomTableProps) {
  const [editingCell, setEditingCell] = useState<{ row: number; column: string } | null>(null);
  const [editValue, setEditValue] = useState('');
  const [lastClickedRow, setLastClickedRow] = useState<number | null>(null);

  const startEdit = useCallback((row: number, column: string, value: string) => {
    setEditingCell({ row, column });
    setEditValue(value);
  }, []);

  const handleCellEdit = useCallback((rowIndex: number, columnId: string, value: string) => {
    const newAtoms = [...atoms];
    const atom = newAtoms[rowIndex];
    if (!atom) return;

    try {
      switch (columnId) {
        case 'symbol':
          atom.symbol = value;
          break;
        case 'x':
          atom.x = parseFloat(value);
          break;
        case 'y':
          atom.y = parseFloat(value);
          break;
        case 'z':
          atom.z = parseFloat(value);
          break;
        case 'f1':
          atom.f1 = value;
          break;
        case 'f2':
          atom.f2 = value;
          break;
        case 'f3':
          atom.f3 = value;
          break;
      }
      onAtomsChange(newAtoms);
    } catch (error) {
      console.error('Error updating atom:', error);
    }
    
    setEditingCell(null);
  }, [atoms, onAtomsChange]);

  const columns = useMemo(() => {
    const baseColumns = [
      columnHelper.accessor('symbol', {
      header: 'Atom',
      size: 50,
      minSize: 50,
      cell: ({ row, getValue, column }) => {
        const isEditing = editingCell?.row === row.index && editingCell?.column === column.id;
        return isEditing ? (
          <input
            className="w-full px-1 py-0.5 text-xs border rounded"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={() => handleCellEdit(row.index, column.id, editValue)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCellEdit(row.index, column.id, editValue);
              if (e.key === 'Escape') setEditingCell(null);
            }}
            autoFocus
          />
        ) : (
          <div 
            className="px-1 py-0.5 cursor-pointer text-right"
            onDoubleClick={() => startEdit(row.index, column.id, String(getValue()))}
          >
            {String(getValue())}
          </div>
        );
      },
      }),
      columnHelper.accessor('x', {
      header: 'x',
      size: 120,
      minSize: 120,
      cell: ({ row, getValue, column }) => {
        const isEditing = editingCell?.row === row.index && editingCell?.column === column.id;
        return isEditing ? (
          <input
            className="w-full px-1 py-0.5 text-xs border rounded"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={() => handleCellEdit(row.index, column.id, editValue)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCellEdit(row.index, column.id, editValue);
              if (e.key === 'Escape') setEditingCell(null);
            }}
            autoFocus
          />
        ) : (
          <div 
            className="px-1 py-0.5 cursor-pointer text-right"
            onDoubleClick={() => startEdit(row.index, column.id, getValue().toFixed(10))}
          >
            {getValue().toFixed(10)}
          </div>
        );
      },
      }),
      columnHelper.accessor('y', {
      header: 'y',
      size: 120,
      minSize: 120,
      cell: ({ row, getValue, column }) => {
        const isEditing = editingCell?.row === row.index && editingCell?.column === column.id;
        return isEditing ? (
          <input
            className="w-full px-1 py-0.5 text-xs border rounded"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={() => handleCellEdit(row.index, column.id, editValue)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCellEdit(row.index, column.id, editValue);
              if (e.key === 'Escape') setEditingCell(null);
            }}
            autoFocus
          />
        ) : (
          <div 
            className="px-1 py-0.5 cursor-pointer text-right"
            onDoubleClick={() => startEdit(row.index, column.id, getValue().toFixed(10))}
          >
            {getValue().toFixed(10)}
          </div>
        );
      },
      }),
      columnHelper.accessor('z', {
      header: 'z',
      size: 120,
      minSize: 120,
      cell: ({ row, getValue, column }) => {
        const isEditing = editingCell?.row === row.index && editingCell?.column === column.id;
        return isEditing ? (
          <input
            className="w-full px-1 py-0.5 text-xs border rounded"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={() => handleCellEdit(row.index, column.id, editValue)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCellEdit(row.index, column.id, editValue);
              if (e.key === 'Escape') setEditingCell(null);
            }}
            autoFocus
          />
        ) : (
          <div 
            className="px-1 py-0.5 cursor-pointer text-right"
            onDoubleClick={() => startEdit(row.index, column.id, getValue().toFixed(10))}
          >
            {getValue().toFixed(10)}
          </div>
        );
      },
      }),
      columnHelper.accessor('f1', {
      header: 'flag1',
      size: 60,
      minSize: 60,
      cell: ({ row, getValue, column }) => {
        const isEditing = editingCell?.row === row.index && editingCell?.column === column.id;
        return isEditing ? (
          <input
            className="w-full px-1 py-0.5 text-xs border rounded"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={() => handleCellEdit(row.index, column.id, editValue)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCellEdit(row.index, column.id, editValue);
              if (e.key === 'Escape') setEditingCell(null);
            }}
            autoFocus
          />
        ) : (
          <div 
            className="px-1 py-0.5 cursor-pointer text-right"
            onDoubleClick={() => startEdit(row.index, column.id, String(getValue()))}
          >
            {String(getValue())}
          </div>
        );
      },
      }),
      columnHelper.accessor('f2', {
      header: 'flag2',
      size: 60,
      minSize: 60,
      cell: ({ row, getValue, column }) => {
        const isEditing = editingCell?.row === row.index && editingCell?.column === column.id;
        return isEditing ? (
          <input
            className="w-full px-1 py-0.5 text-xs border rounded"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={() => handleCellEdit(row.index, column.id, editValue)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCellEdit(row.index, column.id, editValue);
              if (e.key === 'Escape') setEditingCell(null);
            }}
            autoFocus
          />
        ) : (
          <div 
            className="px-1 py-0.5 cursor-pointer text-right"
            onDoubleClick={() => startEdit(row.index, column.id, String(getValue()))}
          >
            {String(getValue())}
          </div>
        );
      },
      }),
      columnHelper.accessor('f3', {
      header: 'flag3',
      size: 60,
      minSize: 60,
      cell: ({ row, getValue, column }) => {
        const isEditing = editingCell?.row === row.index && editingCell?.column === column.id;
        return isEditing ? (
          <input
            className="w-full px-1 py-0.5 text-xs border rounded"
            value={editValue}
            onChange={(e) => setEditValue(e.target.value)}
            onBlur={() => handleCellEdit(row.index, column.id, editValue)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCellEdit(row.index, column.id, editValue);
              if (e.key === 'Escape') setEditingCell(null);
            }}
            autoFocus
          />
        ) : (
          <div 
            className="px-1 py-0.5 cursor-pointer text-right"
            onDoubleClick={() => startEdit(row.index, column.id, String(getValue()))}
          >
            {String(getValue())}
          </div>
        );
      },
      }),
    ];

    const rowNumberColumn = columnHelper.display({
      id: 'rowNumber',
      header: () => <span className="font-mono text-xs text-gray-500">#</span>,
      size: 48,
      minSize: 48,
      meta: {
        headerClassName:
          'sticky left-0 z-20 bg-gray-50 text-right font-mono text-xs text-gray-500 border-r border-gray-200',
        cellClassName:
          'sticky left-0 z-10 bg-white text-right font-mono text-xs text-gray-500 border-r border-gray-200',
      },
      cell: ({ row }) => (
        <div className="px-0 py-0.5 text-right">{row.index + 1}</div>
      ),
    });

    return [rowNumberColumn, ...baseColumns];
  }, [editingCell, editValue, handleCellEdit, startEdit]);

  const table = useReactTable({
    data: atoms,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  const handleRowClick = useCallback((rowIndex: number, ctrlKey: boolean, shiftKey: boolean) => {
    if (shiftKey && lastClickedRow !== null) {
      // Shift+クリック: 範囲選択
      const start = Math.min(lastClickedRow, rowIndex);
      const end = Math.max(lastClickedRow, rowIndex);
      const rangeSelection = [];
      for (let i = start; i <= end; i++) {
        rangeSelection.push(i);
      }
      onSelectedRowsChange(rangeSelection);
    } else if (ctrlKey) {
      // Ctrl/Cmd+クリック: トグル選択
      const newSelected = selectedRows.includes(rowIndex)
        ? selectedRows.filter(r => r !== rowIndex)
        : [...selectedRows, rowIndex];
      onSelectedRowsChange(newSelected);
      setLastClickedRow(rowIndex);
    } else {
      // 通常クリック: 単一選択
      onSelectedRowsChange([rowIndex]);
      setLastClickedRow(rowIndex);
    }
  }, [selectedRows, onSelectedRowsChange, lastClickedRow]);



  return (
    <div className="w-full" data-testid={name ? `atom-table-${name}` : undefined}>
      {/* 選択状況表示 */}
      <div className="mb-2 flex items-center justify-between">
        <div className="text-xs text-gray-600">
          {selectedRows.length > 0 && (
            <span>
              {selectedRows.length} / {atoms.length} 行選択中
            </span>
          )}
        </div>
        <div className="text-xs text-gray-500">
          Ctrl+クリック: 複数選択 | Shift+クリック: 範囲選択
        </div>
      </div>
      
      <div className="relative h-[400px] overflow-y-auto border rounded-lg bg-white">
        <ShadcnTable>
          <TableHeader className="sticky top-0 z-10 bg-gray-50">
            {table.getHeaderGroups().map(headerGroup => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map(header => (
                  <TableHead 
                    key={header.id}
                    style={{ minWidth: header.column.columnDef.minSize }}
                    className={`px-2 py-1 text-left font-medium text-gray-700 border-b bg-gray-50 ${
                      (header.column.columnDef.meta as ColumnMeta | undefined)?.headerClassName ?? ''
                    }`}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map(row => (
              <TableRow 
                key={row.id}
                className={`
                  cursor-pointer transition-colors
                  ${selectedRows.includes(row.index) 
                    ? 'bg-blue-100 hover:bg-blue-150 border-l-4 border-l-blue-500 [&>td:first-child]:bg-blue-100 [&>td:first-child]:font-semibold' 
                    : 'hover:bg-gray-50'
                  }
                `}
                data-testid={name ? `atom-row-${name}-${row.index}` : undefined}
                onClick={(e) => handleRowClick(row.index, e.ctrlKey || e.metaKey, e.shiftKey)}
              >
                {row.getVisibleCells().map(cell => (
                  <TableCell 
                    key={cell.id}
                    style={{ minWidth: cell.column.columnDef.minSize }}
                    className={`${
                      (cell.column.columnDef.meta as ColumnMeta | undefined)?.cellClassName ?? ''
                    }`}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </ShadcnTable>
      </div>
    </div>
  );
}
