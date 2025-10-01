"use client";

import React from "react";

import type { Atom } from "~/lib/atom-types";

interface SupercellBuilderProps {
  sourceAtomsA: Atom[];
  sourceAtomsB: Atom[];
  onExportToTableB: (atoms: Atom[]) => void;
}

/**
 * TODO: 本実装は別ワークツリーで開発中の Supercell Builder へのスタブです。
 * 実体がマージされるまでの間、ビルドが通るようにプレースホルダー UI を提供します。
 */
export function SupercellBuilder({ sourceAtomsA, sourceAtomsB, onExportToTableB }: SupercellBuilderProps) {
  return (
    <div className="space-y-4">
      <header className="space-y-1">
        <h2 className="text-lg font-semibold text-slate-800">Supercell Builder (Stub)</h2>
        <p className="text-sm text-slate-500">
          本コンポーネントは暫定スタブです。実装が準備でき次第、スーパーセル生成 UI と処理を差し替えます。
        </p>
      </header>

      <div className="rounded border border-dashed border-slate-300 bg-slate-50 p-4 text-sm text-slate-600">
        <p className="font-medium">利用メモ</p>
        <ul className="list-disc space-y-1 pl-6">
          <li>Table A/B の現在の原子数：A = {sourceAtomsA.length}、B = {sourceAtomsB.length}</li>
          <li>本スタブではスーパーセル生成は行われません。</li>
          <li>テーブルへの反映は下のボタンからダミー結果を流し込めます。</li>
        </ul>
      </div>

      <button
        type="button"
        onClick={() => onExportToTableB(sourceAtomsA)}
        className="rounded bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
      >
        Table A をそのままコピー（スタブ）
      </button>
    </div>
  );
}
