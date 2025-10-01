"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { api } from "~/trpc/react";

import { ZPEAtomTable } from "./zpe-atom-table";
import { ZPEAtomViewer } from "./zpe-atom-viewer";

export function ZPEWorkspace() {
  const filesQuery = api.zpe.listInputFiles.useQuery();
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);

  const previewQuery = api.zpe.previewInput.useQuery(
    { fileId: selectedFileId ?? "" },
    {
      enabled: Boolean(selectedFileId),
    },
  );

  const atoms = previewQuery.data?.atoms ?? [];
  const fixedIndices = useMemo(
    () => atoms.filter((atom) => atom.fixed).map((atom) => atom.index),
    [atoms],
  );

  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [useEnviron, setUseEnviron] = useState(false);
  const [newCalc, setNewCalc] = useState(false);
  const [delta, setDelta] = useState(0.01);
  const [lowCut, setLowCut] = useState(50);
  const [authToken, setAuthToken] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [activeCalculationId, setActiveCalculationId] = useState<string | null>(null);

  const startCalculationMutation = api.zpe.startCalculation.useMutation();
  const calculationStatusQuery = api.zpe.getCalculation.useQuery(
    { calculationId: activeCalculationId ?? "", token: authToken || undefined },
    {
      enabled: Boolean(activeCalculationId),
      refetchInterval: activeCalculationId ? 5000 : false,
    },
  );

  const calculationDetails = useMemo(() => {
    const status = calculationStatusQuery.data;
    if (!status?.results) return null;
    const raw = status.results as Record<string, unknown>;
    const frequencies = Array.isArray(raw.frequencies_cm)
      ? (raw.frequencies_cm as number[])
      : [];
    const artifacts = Array.isArray(raw.artifacts)
      ? (raw.artifacts as Array<{ name: string; path: string }>)
      : [];
    const zpeValue = typeof raw.zpe_ev === "number" ? raw.zpe_ev : undefined;
    return { status, raw, frequencies, artifacts, zpeValue };
  }, [calculationStatusQuery.data]);

  useEffect(() => {
    if (!filesQuery.data || filesQuery.data.files.length === 0) return;
    if (selectedFileId) return;
    setSelectedFileId(filesQuery.data.files[0]?.id ?? null);
  }, [filesQuery.data, selectedFileId]);

  useEffect(() => {
    // ファイルが切り替わったら選択をリセット
    if (previewQuery.data?.file_id) {
      setSelectedIndices([]);
    }
  }, [previewQuery.data?.file_id]);

  const handleToggleAtom = useCallback(
    (index: number) => {
      if (fixedIndices.includes(index)) return;
      setSelectedIndices((current) =>
        current.includes(index)
          ? current.filter((value) => value !== index)
          : [...current, index],
      );
    },
    [fixedIndices],
  );

  const handleStartCalculation = useCallback(async () => {
    if (!selectedFileId || selectedIndices.length === 0) {
      setFeedback("可動原子を1つ以上選択してください。");
      return;
    }

    try {
      setFeedback(null);
      const response = await startCalculationMutation.mutateAsync({
        fileId: selectedFileId,
        mobileIndices: selectedIndices,
        useEnviron,
        newCalc,
        delta,
        lowCut,
        token: authToken || undefined,
      });
      setActiveCalculationId(response.calculation_id);
      setFeedback("計算をキューに登録しました。ステータスを監視しています。");
    } catch (error: any) {
      setFeedback(error?.message ?? "計算の開始に失敗しました");
    }
  }, [authToken, delta, lowCut, newCalc, selectedFileId, selectedIndices, startCalculationMutation, useEnviron]);

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4 rounded-xl border bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-slate-700" htmlFor="zpe-file-select">
              QE入力ファイルを選択
            </label>
            <p className="text-xs text-slate-500">
              Supabaseに保存されたINPUTファイルからZPE計算の対象を選択します。
            </p>
          </div>
          <select
            id="zpe-file-select"
            value={selectedFileId ?? ""}
            onChange={(event) => setSelectedFileId(event.target.value || null)}
            className="w-full max-w-sm rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            disabled={!filesQuery.data || filesQuery.data.files.length === 0}
          >
            {filesQuery.isLoading && <option>読み込み中...</option>}
            {filesQuery.data?.files.map((file) => (
              <option key={file.id} value={file.id}>
                {file.filename}
              </option>
            ))}
            {!filesQuery.isLoading && filesQuery.data?.files.length === 0 && (
              <option>入力ファイルが見つかりません</option>
            )}
          </select>
        </div>

        {previewQuery.isLoading && (
          <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-600">
            入力ファイルを解析しています...
          </div>
        )}

        {previewQuery.error && (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            プレビューの取得に失敗しました: {previewQuery.error.message}
          </div>
        )}

        {previewQuery.data && (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            <div className="space-y-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-medium text-slate-800">{previewQuery.data.filename}</span>
                  <span className="inline-flex items-center rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                    {previewQuery.data.formula}
                  </span>
                  <span className="text-xs text-slate-500">
                    原子数: {previewQuery.data.natoms}
                  </span>
                </div>
                {previewQuery.data.warnings.length > 0 && (
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-amber-600">
                    {previewQuery.data.warnings.map((warning) => (
                      <li key={warning}>{warning}</li>
                    ))}
                  </ul>
                )}
              </div>

              <ZPEAtomTable
                atoms={atoms}
                selectedIndices={selectedIndices}
                fixedIndices={fixedIndices}
                onToggle={handleToggleAtom}
              />

              <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <h2 className="mb-3 text-sm font-semibold text-slate-800">ZPE計算パラメータ</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={useEnviron}
                      onChange={(event) => setUseEnviron(event.target.checked)}
                    />
                    Environを使用する
                  </label>
                  <label className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={newCalc}
                      onChange={(event) => setNewCalc(event.target.checked)}
                    />
                    新規計算（既存キャッシュを破棄）
                  </label>
                  <div className="flex flex-col text-sm">
                    <span className="text-slate-600">Δ（原子変位）</span>
                    <input
                      type="number"
                      step="0.001"
                      value={delta}
                      onChange={(event) => setDelta(Number(event.target.value))}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1 text-sm"
                    />
                  </div>
                  <div className="flex flex-col text-sm">
                    <span className="text-slate-600">低周波カット (cm⁻¹)</span>
                    <input
                      type="number"
                      step="1"
                      value={lowCut}
                      onChange={(event) => setLowCut(Number(event.target.value))}
                      className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1 text-sm"
                    />
                  </div>
                  <div className="flex flex-col text-sm sm:col-span-2">
                    <span className="text-slate-600">Supabase JWT（任意）</span>
                    <input
                      type="password"
                      value={authToken}
                      onChange={(event) => setAuthToken(event.target.value)}
                      placeholder="Authorizationヘッダーに使用するトークン"
                      className="mt-1 w-full rounded-md border border-slate-300 px-2 py-1 text-sm"
                    />
                    <span className="mt-1 text-xs text-slate-400">
                      Supabaseで認証済みの場合は自動で取得する機能を今後追加予定です。
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-xs text-slate-500">
                    選択済みモバイル原子: {selectedIndices.length} / {atoms.length - fixedIndices.length}
                  </div>
                  <button
                    type="button"
                    onClick={handleStartCalculation}
                    disabled={selectedIndices.length === 0 || startCalculationMutation.isLoading}
                    className="inline-flex items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    {startCalculationMutation.isLoading ? "キュー登録中..." : "ZPE計算を開始"}
                  </button>
                </div>

                {feedback && (
                  <div className="mt-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    {feedback}
                  </div>
                )}

                {calculationDetails && (
                  <div className="mt-4 rounded-md border border-indigo-100 bg-indigo-50 px-3 py-3 text-sm text-indigo-800">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">計算ID: {calculationDetails.status.calculation_id}</span>
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-indigo-700">
                        {calculationDetails.status.status}
                      </span>
                    </div>
                    <div className="mt-3 space-y-1 text-xs text-indigo-900">
                      {typeof calculationDetails.zpeValue === "number" && (
                        <div>ZPE: {calculationDetails.zpeValue.toFixed(6)} eV</div>
                      )}
                      {calculationDetails.frequencies.length > 0 && (
                        <div>
                          振動数 (cm⁻¹):
                          <span className="ml-1 font-mono">
                            {calculationDetails.frequencies
                              .slice(0, 6)
                              .map((value) => value.toFixed(1))
                              .join(", ")}
                            {calculationDetails.frequencies.length > 6 ? " …" : ""}
                          </span>
                        </div>
                      )}
                      {calculationDetails.artifacts.length > 0 && (
                        <div className="space-y-1">
                          {calculationDetails.artifacts.map((artifact) => (
                            <div key={artifact.path} className="flex items-center justify-between rounded border border-indigo-100 bg-white px-2 py-1">
                              <span className="text-slate-700">{artifact.name}</span>
                              <code className="truncate text-xs text-indigo-500" title={artifact.path}>
                                {artifact.path}
                              </code>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    {calculationDetails.status.error_message && (
                      <div className="mt-2 text-xs text-red-600">
                        エラー: {calculationDetails.status.error_message}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="mb-3 text-sm font-semibold text-slate-800">3Dビュー</h2>
              <ZPEAtomViewer
                atoms={atoms}
                selectedIndices={selectedIndices}
                fixedIndices={fixedIndices}
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
