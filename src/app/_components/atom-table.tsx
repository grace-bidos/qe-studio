"use client";

import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  createColumnHelper,
  flexRender,
  type Table,
} from '@tanstack/react-table';
import { AtomUtils } from '~/lib/atom-types';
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
  name: string;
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

export function AtomTable({ 
  name, 
  atoms, 
  onAtomsChange, 
  selectedRows, 
  onSelectedRowsChange,
  onPasteRequest,
  onCopyRequest,
  onShiftRequest,
  onCommitCurrentState,
  onApplyGlobalShift,
  onRevertGlobalShift
}: AtomTableProps) {
  const [editingCell, setEditingCell] = useState<{ row: number; column: string } | null>(null);
  const [editValue, setEditValue] = useState('');

  const columns = useMemo(() => [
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
  ], [editingCell, editValue]);

  const table = useReactTable({
    data: atoms,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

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

  const handleRowClick = useCallback((rowIndex: number, ctrlKey: boolean) => {
    if (ctrlKey) {
      const newSelected = selectedRows.includes(rowIndex)
        ? selectedRows.filter(r => r !== rowIndex)
        : [...selectedRows, rowIndex];
      onSelectedRowsChange(newSelected);
    } else {
      onSelectedRowsChange([rowIndex]);
    }
  }, [selectedRows, onSelectedRowsChange]);



  return (
    <div className="w-full">
      <ShadcnTable>
        <TableHeader>
          {table.getHeaderGroups().map(headerGroup => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map(header => (
                <TableHead 
                  key={header.id}
                  style={{ minWidth: header.column.columnDef.minSize }}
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
                cursor-pointer
                ${selectedRows.includes(row.index) ? 'bg-blue-100' : ''}
              `}
              onClick={(e) => handleRowClick(row.index, e.ctrlKey || e.metaKey)}
            >
              {row.getVisibleCells().map(cell => (
                <TableCell 
                  key={cell.id}
                  style={{ minWidth: cell.column.columnDef.minSize }}
                >
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </ShadcnTable>
    </div>
  );
}