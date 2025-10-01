"use client";

import clsx from "clsx";

import type { RouterOutputs } from "~/trpc/react";

type ZPEAtom = RouterOutputs["zpe"]["previewInput"]["atoms"][number];

interface ZPEAtomTableProps {
  atoms: ZPEAtom[];
  selectedIndices: number[];
  fixedIndices: number[];
  onToggle: (index: number) => void;
}

export function ZPEAtomTable({ atoms, selectedIndices, fixedIndices, onToggle }: ZPEAtomTableProps) {
  const selectedSet = new Set(selectedIndices);
  const fixedSet = new Set(fixedIndices);

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="max-h-[480px] overflow-auto">
        <table className="min-w-full text-left text-sm text-slate-700">
          <thead className="sticky top-0 bg-slate-100 text-xs uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-3 py-2">Index</th>
              <th className="px-3 py-2">Element</th>
              <th className="px-3 py-2">x (Å)</th>
              <th className="px-3 py-2">y (Å)</th>
              <th className="px-3 py-2">z (Å)</th>
              <th className="px-3 py-2">Fixed</th>
            </tr>
          </thead>
          <tbody>
            {atoms.map((atom) => {
              const isSelected = selectedSet.has(atom.index);
              const isFixed = fixedSet.has(atom.index);

              return (
                <tr
                  key={atom.index}
                  className={clsx(
                    "cursor-pointer border-b border-slate-100 transition-colors",
                    isSelected ? "bg-indigo-50 hover:bg-indigo-100" : "hover:bg-slate-50",
                    isFixed && "opacity-70",
                  )}
                  onClick={() => onToggle(atom.index)}
                >
                  <td className="px-3 py-2 font-mono text-xs text-slate-600">{atom.index}</td>
                  <td className="px-3 py-2 font-semibold text-slate-800">{atom.element}</td>
                  <td className="px-3 py-2 font-mono text-xs text-right text-slate-600">
                    {atom.position[0].toFixed(6)}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs text-right text-slate-600">
                    {atom.position[1].toFixed(6)}
                  </td>
                  <td className="px-3 py-2 font-mono text-xs text-right text-slate-600">
                    {atom.position[2].toFixed(6)}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={clsx(
                        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
                        isFixed
                          ? "bg-slate-200 text-slate-700"
                          : "bg-emerald-100 text-emerald-600",
                      )}
                    >
                      {isFixed ? "Fixed" : "Free"}
                    </span>
                  </td>
                </tr>
              );
            })}
            {atoms.length === 0 && (
              <tr>
                <td className="px-3 py-6 text-center text-sm text-slate-500" colSpan={6}>
                  原子情報が読み込まれていません。
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between px-4 py-2 text-xs text-slate-500">
        <span>
          選択中: <strong className="text-slate-700">{selectedIndices.length}</strong> / {atoms.length}
        </span>
        <span>固定原子: {fixedIndices.length}</span>
      </div>
    </div>
  );
}
