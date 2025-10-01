import { Suspense } from "react";

import { ZPEWorkspace } from "./_components/zpe-workspace";

export default function ZPEVibrationsPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl px-6 py-10">
        <header className="mb-8 flex flex-col gap-2">
          <h1 className="text-3xl font-semibold text-slate-900">ZPE Vibrations Workspace</h1>
          <p className="max-w-3xl text-sm text-slate-600">
            Quantum Espresso入力ファイルから可動原子を選択し、ゼロ点振動エネルギー（ZPE）計算を準備します。
            Supabaseに保存された入力ファイルを選択すると、原子情報と固定状態をプレビューできます。
          </p>
        </header>

        <Suspense fallback={<div className="text-sm text-slate-500">ZPEワークスペースを読み込み中…</div>}>
          <ZPEWorkspace />
        </Suspense>
      </div>
    </div>
  );
}
