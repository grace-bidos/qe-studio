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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '~/components/ui/table';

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

type ColumnMeta = {
  headerClassName?: string;
  cellClassName?: string;
};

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
      header: () => <span className="font-mono text-xs text-gray-500">#</span>,
      size: 48,
      minSize: 48,
      meta: {
        headerClassName:
          'sticky left-0 z-20 bg-gray-50 text-right font-mono text-xs text-gray-500 border-r border-gray-200',
        cellClassName:
          'sticky left-0 z-10 bg-white text-right font-mono text-xs text-gray-500 border-r border-gray-200',
      },
      cell: info => (
        <div className="px-0 py-0.5 text-right">
          {info.getValue()}
        </div>
      ),
    }),
    columnHelper.accessor('atomA', {
      header: 'Atom A',
      size: 70,
      minSize: 70,
      cell: info => (
        <div className="text-center px-1 py-0.5">
          {info.getValue()}
        </div>
      ),
    }),
    columnHelper.accessor('atomB', {
      header: 'Atom B',
      size: 70,
      minSize: 70,
      cell: info => (
        <div className="text-center px-1 py-0.5">
          {info.getValue()}
        </div>
      ),
    }),
    columnHelper.accessor('distance', {
      header: 'Distance (Å)',
      size: 100,
      minSize: 100,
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
    
    const headers = ["Atom A", "Atom B", "Distance (Å)"];
    const lines = [headers.join("\t")];
    
    for (const row of data) {
      lines.push([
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
      {/* データ件数表示 */}
      <div className="mb-2 text-xs text-gray-600">
        {data.length} 件の距離データ
      </div>
      
      <div className="relative h-[400px] overflow-y-auto border rounded-lg bg-white">
        <Table>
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
              <TableRow key={row.id} className="hover:bg-gray-50">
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
        </Table>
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
