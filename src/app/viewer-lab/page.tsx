"use client";

import { type ChangeEvent, type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';

import {
  createInitialModels,
  DEFAULT_BACKGROUND,
  DATASETS,
  createModelsFromDataset,
  DEFAULT_DATASET_ID,
} from './_lib/sample-data';
import type { BackgroundColor, ViewerDataset, ViewerModel, RepresentationStyle } from './_lib/sample-data';
import type { MolstarColorTheme, MiewModeOverride, ViewerMetrics } from './_types';
import { ThreeDMolViewer } from './_components/three-dmol-viewer';
import { MolstarViewer } from './_components/molstar-viewer';
import { MiewViewer } from './_components/miew-viewer';

const REPRESENTATION_OPTIONS: { value: RepresentationStyle; label: string }[] = [
  { value: 'ball-and-stick', label: 'Ball + Stick' },
  { value: 'cartoon', label: 'Cartoon' },
  { value: 'wireframe', label: 'Wireframe' },
];

const MOLSTAR_COLOR_OPTIONS: { value: MolstarColorTheme; label: string }[] = [
  { value: 'uniform', label: 'Uniform (単色)' },
  { value: 'chain-id', label: 'Chain ID (鎖別)' },
  { value: 'hydrophobicity', label: 'Hydrophobicity (疎水性)' },
];

const MIEW_MODE_OPTIONS: { value: MiewModeOverride; label: string }[] = [
  { value: 'default', label: 'データセット既定' },
  { value: 'ball-and-stick', label: 'Ball + Stick (全体)' },
  { value: 'cartoon', label: 'Cartoon (全体)' },
  { value: 'wireframe', label: 'Wireframe (全体)' },
];

export default function ViewerLabPage() {
  const [customDatasets, setCustomDatasets] = useState<ViewerDataset[]>([]);
  const datasetOptions = useMemo((): ViewerDataset[] => [...DATASETS, ...customDatasets], [customDatasets]);
  const [datasetId, setDatasetId] = useState<string>(DEFAULT_DATASET_ID);
  const [models, setModels] = useState<ViewerModel[]>(() => createInitialModels());
  const [background, setBackground] = useState<BackgroundColor>(DEFAULT_BACKGROUND);
  const [resetTriggers, setResetTriggers] = useState({ threeDmol: 0, molstar: 0, miew: 0 });
  const [viewerExtras, setViewerExtras] = useState({
    threeDmol: { autoSpin: false },
    molstar: { colorTheme: 'uniform' as MolstarColorTheme },
    miew: { modeOverride: 'default' as MiewModeOverride },
  });
  const [viewerMetrics, setViewerMetrics] = useState<{ threeDmol?: ViewerMetrics; molstar?: ViewerMetrics; miew?: ViewerMetrics }>({});
  const [customPdbId, setCustomPdbId] = useState('');
  const [customName, setCustomName] = useState('');
  const [customLoading, setCustomLoading] = useState(false);
  const [customError, setCustomError] = useState<string | null>(null);

  const updateMetrics = useCallback((viewer: 'threeDmol' | 'molstar' | 'miew', metrics: ViewerMetrics) => {
    setViewerMetrics((current) => ({ ...current, [viewer]: metrics }));
  }, []);

  const handleLoadCustomPdb = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const trimmedId = customPdbId.trim().toUpperCase();
      if (!trimmedId) {
        setCustomError('PDB ID を入力してください');
        return;
      }

      setCustomLoading(true);
      setCustomError(null);
      try {
        const response = await fetch(`https://files.rcsb.org/download/${trimmedId}.pdb`);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const pdbText = await response.text();
        if (!pdbText || pdbText.length < 20) {
          throw new Error('PDB ファイルが空のようです');
        }

        const newDatasetId = `custom-${trimmedId}-${Date.now()}`;
        const newDataset: ViewerDataset = {
          id: newDatasetId,
          name: customName.trim() || `Custom ${trimmedId}`,
          description: `RCSB PDB (${trimmedId}) から読み込みました。`,
          models: [
            {
              id: trimmedId,
              name: trimmedId,
              color: '#22d3ee',
              pdb: pdbText,
              representation: 'cartoon',
              visible: true,
              showLabel: true,
            },
          ],
        };

        setCustomDatasets((current) => [...current, newDataset]);
        setDatasetId(newDatasetId);
        setCustomName('');
        setCustomPdbId('');
      } catch (error: any) {
        setCustomError(`PDB 取得に失敗しました: ${error?.message ?? '不明なエラー'}`);
      } finally {
        setCustomLoading(false);
      }
    },
    [customName, customPdbId],
  );

  const activeDataset = useMemo(
    () => datasetOptions.find((dataset) => dataset.id === datasetId) ?? datasetOptions[0],
    [datasetId, datasetOptions],
  );

  useEffect(() => {
    if (!activeDataset) return;
    const nextModels = createModelsFromDataset(activeDataset.id, datasetOptions);
    setModels(nextModels);
    setResetTriggers((current) => ({
      threeDmol: current.threeDmol + 1,
      molstar: current.molstar + 1,
      miew: current.miew + 1,
    }));
  }, [datasetId, activeDataset, datasetOptions]);

  const visibleModels = useMemo(
    () => models.filter((model) => model.visible),
    [models],
  );

  const updateModel = useCallback((id: string, updater: (model: ViewerModel) => ViewerModel) => {
    setModels((current) =>
      current.map((model) => (model.id === id ? updater(model) : model))
    );
  }, []);

  const handleToggleVisibility = useCallback(
    (id: string) => {
      updateModel(id, (model) => ({ ...model, visible: !model.visible }));
    },
    [updateModel],
  );

  const handleToggleLabel = useCallback(
    (id: string) => {
      updateModel(id, (model) => ({ ...model, showLabel: !model.showLabel }));
    },
    [updateModel],
  );

  const handleOpacityChange = useCallback(
    (id: string, value: number) => {
      updateModel(id, (model) => ({ ...model, opacity: value }));
    },
    [updateModel],
  );

  const handleColorChange = useCallback(
    (id: string, event: ChangeEvent<HTMLInputElement>) => {
      const value = event.target.value;
      updateModel(id, (model) => ({ ...model, color: value }));
    },
    [updateModel],
  );

  const handleRepresentationChange = useCallback(
    (id: string, event: ChangeEvent<HTMLSelectElement>) => {
      const value = event.target.value as RepresentationStyle;
      updateModel(id, (model) => ({ ...model, representation: value }));
    },
    [updateModel],
  );

  const handleResetViewer = useCallback((viewer: 'threeDmol' | 'molstar' | 'miew') => {
    setResetTriggers((current) => ({ ...current, [viewer]: current[viewer] + 1 }));
  }, []);

  const activeBackgroundClass = background === 'black' ? 'bg-gray-900 text-white' : 'bg-white text-gray-900';

  return <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">Viewer Lab</h1>
        <p className="text-sm text-muted-foreground">
          NGL.js 代替候補 (3Dmol.js / Mol* / Miew) のレンダリング挙動と API 互換性を比較するためのスパイクページです。
          モデルの表示・不透明度・ラベル・背景色など、主要なビューワー操作を横断的に確認できます。
        </p>
      </header>

      <section className="rounded-lg border bg-card p-4 shadow-sm">
        <h2 className="text-lg font-medium">コントロール</h2>
        <div className="mt-4 space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <p className="text-sm font-medium">データセット</p>
              <select
                value={datasetId}
                onChange={(event) => setDatasetId(event.target.value)}
                className="w-full rounded border px-3 py-2 text-sm shadow-sm"
              >
                {datasetOptions.map((dataset) => (
                  <option key={dataset.id} value={dataset.id}>
                    {dataset.name}
                  </option>
                ))}
              </select>
              <p className="text-xs text-muted-foreground leading-relaxed">{activeDataset?.description}</p>
              {customDatasets.length > 0 ? (
                <p className="text-[10px] text-muted-foreground">カスタムデータセット: {customDatasets.length} 件</p>
              ) : null}

              <form className="space-y-2 rounded border px-3 py-3 text-xs" onSubmit={handleLoadCustomPdb}>
                <p className="font-semibold">RCSB PDB から読み込み</p>
                <div className="grid gap-2 md:grid-cols-2">
                  <label className="flex flex-col gap-1">
                    <span>ID (例: 1CRN)</span>
                    <input
                      value={customPdbId}
                      onChange={(event) => setCustomPdbId(event.target.value)}
                      className="rounded border px-2 py-1"
                      placeholder="PDB ID"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span>表示名 (任意)</span>
                    <input
                      value={customName}
                      onChange={(event) => setCustomName(event.target.value)}
                      className="rounded border px-2 py-1"
                      placeholder="Custom dataset name"
                    />
                  </label>
                </div>
                <div className="flex items-center justify-between">
                  <button
                    type="submit"
                    disabled={customLoading}
                    className="rounded border px-2 py-1 text-xs font-medium hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {customLoading ? '取得中...' : 'PDB を読み込む'}
                  </button>
                  {customError ? <span className="text-[10px] text-destructive">{customError}</span> : null}
                </div>
              </form>
            </div>

            <div className="space-y-3">
              <p className="text-sm font-medium">背景色</p>
              <div className="flex gap-2">
                {(['white', 'black'] as BackgroundColor[]).map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={`flex-1 rounded-md border px-3 py-2 text-sm font-medium transition ${
                      background === option ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted'
                    }`}
                    onClick={() => setBackground(option)}
                  >
                    {option === 'white' ? 'ホワイト' : 'ブラック'}
                  </button>
                ))}
              </div>
              <div className={`rounded-md border px-4 py-4 text-center text-xs ${activeBackgroundClass}`}>
                現在の背景色: {background}
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-3">
              <p className="text-sm font-medium">モデル表示</p>
              <div className="space-y-2">
                {models.map((model) => (
                  <div key={model.id} className="space-y-3 rounded-md border px-3 py-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <input
                          id={`toggle-${model.id}`}
                          type="checkbox"
                          checked={model.visible}
                          onChange={() => handleToggleVisibility(model.id)}
                        />
                        <label htmlFor={`toggle-${model.id}`} className="cursor-pointer select-none font-medium">
                          {model.name}
                        </label>
                      </div>
                      <label className="flex items-center gap-2 text-xs">
                        <span>ラベル</span>
                        <input
                          type="checkbox"
                          checked={model.showLabel}
                          onChange={() => handleToggleLabel(model.id)}
                        />
                      </label>
                    </div>

                    <div className="grid gap-2 text-xs md:grid-cols-2">
                      <label className="flex flex-col gap-1">
                        <span className="font-medium">カラー</span>
                        <input
                          type="color"
                          value={model.color}
                          onChange={(event) => handleColorChange(model.id, event)}
                          className="h-9 w-16 cursor-pointer rounded border"
                        />
                      </label>

                      <label className="flex flex-col gap-1">
                        <span className="font-medium">表示モード</span>
                        <select
                          value={model.representation}
                          onChange={(event) => handleRepresentationChange(model.id, event)}
                          className="rounded border px-2 py-1 text-sm"
                        >
                          {REPRESENTATION_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="flex flex-col gap-1">
                        <span className="font-medium">不透明度</span>
                        <input
                          type="range"
                          min={0.1}
                          max={1}
                          step={0.05}
                          value={model.opacity}
                          onChange={(event) => handleOpacityChange(model.id, Number(event.target.value))}
                        />
                        <span className="text-[10px] text-muted-foreground">{Math.round(model.opacity * 100)}%</span>
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4 rounded-lg border px-3 py-4">
            <h3 className="text-sm font-semibold">Viewer 固有設定</h3>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2 rounded border px-3 py-3">
                <p className="text-sm font-medium">3Dmol.js</p>
                <label className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={viewerExtras.threeDmol.autoSpin}
                    onChange={(event) =>
                      setViewerExtras((current) => ({
                        ...current,
                        threeDmol: { autoSpin: event.target.checked },
                      }))
                    }
                  />
                  自動回転 (Y軸)
                </label>
              </div>

              <div className="space-y-2 rounded border px-3 py-3">
                <p className="text-sm font-medium">Mol*</p>
                <label className="text-xs font-medium" htmlFor="molstar-color-theme">
                  カラーテーマ
                </label>
                <select
                  id="molstar-color-theme"
                  value={viewerExtras.molstar.colorTheme}
                  onChange={(event) =>
                    setViewerExtras((current) => ({
                      ...current,
                      molstar: { colorTheme: event.target.value as MolstarColorTheme },
                    }))
                  }
                  className="w-full rounded border px-2 py-1 text-xs"
                >
                  {MOLSTAR_COLOR_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2 rounded border px-3 py-3">
                <p className="text-sm font-medium">Miew</p>
                <label className="text-xs font-medium" htmlFor="miew-mode">
                  表示モード上書き
                </label>
                <select
                  id="miew-mode"
                  value={viewerExtras.miew.modeOverride}
                  onChange={(event) =>
                    setViewerExtras((current) => ({
                      ...current,
                      miew: { modeOverride: event.target.value as MiewModeOverride },
                    }))
                  }
                  className="w-full rounded border px-2 py-1 text-xs"
                >
                  {MIEW_MODE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        <article className="space-y-4 rounded-lg border bg-card p-4 shadow-sm">
          <header className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold">3Dmol.js</h2>
              <p className="text-xs text-muted-foreground">軽量 WebGL ビューアー (BSD-3-Clause)。</p>
            </div>
            <button
              type="button"
              className="rounded border px-2 py-1 text-xs font-medium hover:bg-muted"
              onClick={() => handleResetViewer('threeDmol')}
            >
              カメラリセット
            </button>
          </header>
          <ThreeDMolViewer
            models={models}
            backgroundColor={background}
            resetTrigger={resetTriggers.threeDmol}
            autoSpin={viewerExtras.threeDmol.autoSpin}
            onMetrics={(metrics) => updateMetrics('threeDmol', { ...metrics, datasetId })}
          />
          {viewerMetrics.threeDmol ? (
            <p className="text-[10px] text-muted-foreground">
              ロード時間: {viewerMetrics.threeDmol.loadTimeMs.toFixed(1)} ms / モデル数: {viewerMetrics.threeDmol.modelCount}
            </p>
          ) : null}
        </article>

        <article className="space-y-4 rounded-lg border bg-card p-4 shadow-sm">
          <header className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold">Mol*</h2>
              <p className="text-xs text-muted-foreground">PDBe/RCSB が共同開発する高機能ビューアー。</p>
            </div>
            <button
              type="button"
              className="rounded border px-2 py-1 text-xs font-medium hover:bg-muted"
              onClick={() => handleResetViewer('molstar')}
            >
              カメラリセット
            </button>
          </header>
          <MolstarViewer
            models={models}
            backgroundColor={background}
            resetTrigger={resetTriggers.molstar}
            colorTheme={viewerExtras.molstar.colorTheme}
            onMetrics={(metrics) => updateMetrics('molstar', { ...metrics, datasetId })}
          />
          {viewerMetrics.molstar ? (
            <p className="text-[10px] text-muted-foreground">
              ロード時間: {viewerMetrics.molstar.loadTimeMs.toFixed(1)} ms / モデル数: {viewerMetrics.molstar.modelCount}
            </p>
          ) : null}
        </article>

        <article className="space-y-4 rounded-lg border bg-card p-4 shadow-sm">
          <header className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold">Miew</h2>
              <p className="text-xs text-muted-foreground">EPAM Systems 製の高性能 Web ビューアー。</p>
            </div>
            <button
              type="button"
              className="rounded border px-2 py-1 text-xs font-medium hover:bg-muted"
              onClick={() => handleResetViewer('miew')}
            >
              カメラリセット
            </button>
          </header>
          <MiewViewer
            models={models}
            backgroundColor={background}
            resetTrigger={resetTriggers.miew}
            modeOverride={viewerExtras.miew.modeOverride}
            onMetrics={(metrics) => updateMetrics('miew', { ...metrics, datasetId })}
          />
          {viewerMetrics.miew ? (
            <p className="text-[10px] text-muted-foreground">
              ロード時間: {viewerMetrics.miew.loadTimeMs.toFixed(1)} ms / モデル数: {viewerMetrics.miew.modelCount}
            </p>
          ) : null}
        </article>
      </section>

      <footer className="rounded-lg border bg-muted/30 p-4 text-xs text-muted-foreground">
        <p>
          注: それぞれのビューワーには初期化やロードに時間がかかる場合があります。レンダリング挙動に差異が
          発生した場合はコンソールログを参照し、Spike Issue にフィードバックを記録してください。
        </p>
      </footer>
  </div>;
}
