"use client";

import React, { useCallback, useState } from "react";

import { AtomTable } from "./atom-table";
import type { Atom } from "~/lib/atom-types";
import { createSampleAtomsA, createSampleAtomsB } from "~/lib/sample-atoms";
import { SupercellBuilder } from "./supercell-builder";

export function SupercellWorkspace() {
  const [atomsA, setAtomsA] = useState<Atom[]>(createSampleAtomsA());
  const [atomsB, setAtomsB] = useState<Atom[]>(createSampleAtomsB());
  const [selectedRowsA, setSelectedRowsA] = useState<number[]>([]);
  const [selectedRowsB, setSelectedRowsB] = useState<number[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleExportToTableB = useCallback((exportedAtoms: Atom[]) => {
    setAtomsB(exportedAtoms);
    setStatusMessage(`Table B にスーパーセル (${exportedAtoms.length} 原子) を反映しました。`);
  }, []);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 p-4">
      <section className="space-y-2">
        <h1 className="text-2xl font-semibold text-slate-800">Supercell Builder ワークスペース</h1>
        <p className="text-sm text-slate-600">
          サンプルの Table A/B 座標を編集し、下部の Supercell Builder セクションでシーケンスを指定してスーパーセルを生成できます。
          生成後は「Table B に適用」ボタンで右側の Table B に反映されます。
        </p>
      </section>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <header className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-800">Source Table A</h2>
              <p className="text-xs text-slate-500">スーパーセル生成時に "Table A" として使用する座標</p>
            </div>
            <button
              type="button"
              onClick={() => setAtomsA(createSampleAtomsA())}
              className="rounded border border-slate-300 px-2 py-1 text-xs text-slate-600 hover:bg-slate-100"
            >
              サンプルに戻す
            </button>
          </header>

          <AtomTable
            name="WorkspaceA"
            atoms={atomsA}
            onAtomsChange={setAtomsA}
            selectedRows={selectedRowsA}
            onSelectedRowsChange={setSelectedRowsA}
          />
        </div>

        <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <header className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-800">Current Table B</h2>
              <p className="text-xs text-slate-500">スーパーセルの適用結果を表示します</p>
            </div>
            <button
              type="button"
              onClick={() => setAtomsB(createSampleAtomsB())}
              className="rounded border border-slate-300 px-2 py-1 text-xs text-slate-600 hover:bg-slate-100"
            >
              サンプルに戻す
            </button>
          </header>

          <AtomTable
            name="WorkspaceB"
            atoms={atomsB}
            onAtomsChange={setAtomsB}
            selectedRows={selectedRowsB}
            onSelectedRowsChange={setSelectedRowsB}
          />

          {statusMessage && (
            <p className="text-xs text-emerald-600">{statusMessage}</p>
          )}
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <SupercellBuilder
          sourceAtomsA={atomsA}
          sourceAtomsB={atomsB}
          onExportToTableB={handleExportToTableB}
        />
      </section>
    </div>
  );
}
