"use client";

import React, { useMemo } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  createColumnHelper,
  flexRender,
} from '@tanstack/react-table';
import { calculateDistance } from '~/lib/atom-types';
import type { Atom } from '~/lib/atom-types';

interface DistanceRow {
  rowNumber: string;
  atomA: string;
  atomB: string;
  distance: string;
}

interface DistanceTableProps {
  atomsA: Atom[];
  atomsB: Atom[];
}

const columnHelper = createColumnHelper<DistanceRow>();

export function DistanceTable({ atomsA, atomsB }: DistanceTableProps) {
  const data = useMemo(() => {
    const minRows = Math.min(atomsA.length, atomsB.length);
    const distances: DistanceRow[] = [];
    
    for (let i = 0; i < minRows; i++) {
      const a1 = atomsA[i];
      const a2 = atomsB[i];
      
      if (!a1 || !a2) continue;
      
      try {
        const distance = calculateDistance(a1, a2);
        distances.push({
          rowNumber: String(i + 1),
          atomA: a1.symbol,
          atomB: a2.symbol,
          distance: isNaN(distance) ? "Error" : distance.toFixed(4)
        });
      } catch (error) {
        distances.push({
          rowNumber: String(i + 1),
          atomA: a1?.symbol || "",
          atomB: a2?.symbol || "",
          distance: "Error"
        });
      }
    }
    
    return distances;
  }, [atomsA, atomsB]);

  const columns = useMemo(() => [
    columnHelper.accessor('rowNumber', {
      header: 'Row #',
      cell: info => (
        <div className="text-right px-1 py-0.5">
          {info.getValue()}
        </div>
      ),
    }),
    columnHelper.accessor('atomA', {
      header: 'Atom A',
      cell: info => (
        <div className="text-center px-1 py-0.5">
          {info.getValue()}
        </div>
      ),
    }),
    columnHelper.accessor('atomB', {
      header: 'Atom B',
      cell: info => (
        <div className="text-center px-1 py-0.5">
          {info.getValue()}
        </div>
      ),
    }),
    columnHelper.accessor('distance', {
      header: 'Distance (Å)',
      cell: info => (
        <div className="text-right px-1 py-0.5">
          {info.getValue()}
        </div>
      ),
    }),
  ], []);

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  const getFormattedText = () => {
    if (data.length === 0) return "";
    
    const headers = ["Row #", "Atom A", "Atom B", "Distance (Å)"];
    const lines = [headers.join("\t")];
    
    for (const row of data) {
      lines.push([
        row.rowNumber,
        row.atomA,
        row.atomB,
        row.distance
      ].join("\t"));
    }
    
    return lines.join("\n");
  };

  const copyToClipboard = () => {
    const text = getFormattedText();
    if (!text) {
      alert("Table C は空です。");
      return;
    }
    
    navigator.clipboard.writeText(text).then(() => {
      alert("Table C の内容をコピーしました。");
    }).catch(err => {
      console.error('Failed to copy to clipboard:', err);
      alert("コピーに失敗しました。");
    });
  };

  return (
    <div className="w-full">
      <div className="border rounded-lg overflow-hidden bg-white">
        <table className="w-full text-xs">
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
                className="border-b hover:bg-gray-50"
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
      
      <div className="mt-2">
        <button
          onClick={copyToClipboard}
          className="px-3 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          クリップボードにコピー (Table C)
        </button>
      </div>
    </div>
  );
}