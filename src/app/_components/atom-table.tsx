"use client";

import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  createColumnHelper,
  flexRender,
  type Table,
} from '@tanstack/react-table';
import { parseXyzBlock, AtomUtils } from '~/lib/atom-types';
import type { Atom } from '~/lib/atom-types';

interface AtomTableProps {
  name: string;
  atoms: Atom[];
  onAtomsChange: (atoms: Atom[]) => void;
  selectedRows: number[];
  onSelectedRowsChange: (rows: number[]) => void;
}

const columnHelper = createColumnHelper<Atom>();

export function AtomTable({ 
  name, 
  atoms, 
  onAtomsChange, 
  selectedRows, 
  onSelectedRowsChange 
}: AtomTableProps) {
  const [originalAtomsOnLoad, setOriginalAtomsOnLoad] = useState<Atom[]>([]);
  const [editingCell, setEditingCell] = useState<{ row: number; column: string } | null>(null);
  const [editValue, setEditValue] = useState('');
  const tableRef = useRef<HTMLTableElement>(null);

  const columns = useMemo(() => [
    columnHelper.accessor('symbol', {
      header: 'Atom',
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

  const loadAtoms = useCallback((newAtoms: Atom[]) => {
    setOriginalAtomsOnLoad([...newAtoms]);
    onAtomsChange([...newAtoms]);
  }, [onAtomsChange]);

  const copyToClipboard = useCallback(() => {
    const lines = atoms.map(atom => 
      `${atom.symbol.padEnd(2, ' ')} ${atom.x.toFixed(10).padStart(16, ' ')} ${atom.y.toFixed(10).padStart(16, ' ')} ${atom.z.toFixed(10).padStart(16, ' ')} ${atom.f1} ${atom.f2} ${atom.f3}`.trim()
    );
    navigator.clipboard.writeText(lines.join('\n')).then(() => {
      console.log('Copied to clipboard');
    }).catch(err => {
      console.error('Failed to copy to clipboard:', err);
    });
  }, [atoms]);

  const pasteFromClipboard = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText();
      const parsedAtoms = parseXyzBlock(text);
      if (parsedAtoms.length > 0) {
        loadAtoms(parsedAtoms);
      } else {
        alert('クリップボードのXYZデータが無効です。');
      }
    } catch (error) {
      console.error('Failed to paste from clipboard:', error);
      alert('クリップボードからの読み取りに失敗しました。');
    }
  }, [loadAtoms]);

  const shiftSelected = useCallback((dx: number, dy: number, dz: number) => {
    const newAtoms = [...atoms];
    const coordDeltas = { x: dx, y: dy, z: dz };
    
    for (const rowIndex of selectedRows) {
      const atom = newAtoms[rowIndex];
      if (atom) {
        atom.x += coordDeltas.x;
        atom.y += coordDeltas.y;
        atom.z += coordDeltas.z;
      }
    }
    
    onAtomsChange(newAtoms);
  }, [atoms, selectedRows, onAtomsChange]);

  const applyGlobalShift = useCallback((shiftX: number, shiftY: number, shiftZ: number) => {
    if (originalAtomsOnLoad.length === 0) return;
    
    const shiftedAtoms = originalAtomsOnLoad.map(atom => ({
      ...atom,
      x: atom.x - shiftX,
      y: atom.y - shiftY,
      z: atom.z - shiftZ
    }));
    
    onAtomsChange(shiftedAtoms);
  }, [originalAtomsOnLoad, onAtomsChange]);

  const revertGlobalShift = useCallback(() => {
    if (originalAtomsOnLoad.length === 0) {
      onAtomsChange([]);
      return;
    }
    onAtomsChange([...originalAtomsOnLoad]);
  }, [originalAtomsOnLoad, onAtomsChange]);

  const commitCurrentState = useCallback(() => {
    setOriginalAtomsOnLoad([...atoms]);
  }, [atoms]);

  // Expose methods to parent
  useEffect(() => {
    if (tableRef.current) {
      (tableRef.current as any).loadAtoms = loadAtoms;
      (tableRef.current as any).copyToClipboard = copyToClipboard;
      (tableRef.current as any).pasteFromClipboard = pasteFromClipboard;
      (tableRef.current as any).shiftSelected = shiftSelected;
      (tableRef.current as any).applyGlobalShift = applyGlobalShift;
      (tableRef.current as any).revertGlobalShift = revertGlobalShift;
      (tableRef.current as any).commitCurrentState = commitCurrentState;
    }
  }, [loadAtoms, copyToClipboard, pasteFromClipboard, shiftSelected, applyGlobalShift, revertGlobalShift, commitCurrentState]);

  return (
    <div className="w-full">
      <div className="border rounded-lg overflow-hidden bg-white">
        <table ref={tableRef} className="w-full text-xs">
          <thead className="bg-gray-50">
            {table.getHeaderGroups().map(headerGroup => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map(header => (
                  <th 
                    key={header.id} 
                    className="px-2 py-1 text-left font-medium text-gray-700 border-b"
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map(row => (
              <tr 
                key={row.id}
                className={`
                  cursor-pointer border-b hover:bg-gray-50
                  ${selectedRows.includes(row.index) ? 'bg-blue-100' : ''}
                `}
                onClick={(e) => handleRowClick(row.index, e.ctrlKey || e.metaKey)}
              >
                {row.getVisibleCells().map(cell => (
                  <td key={cell.id} className="px-1 py-0.5 border-r">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}