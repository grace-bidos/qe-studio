"use client";

import type { ChangeEvent, FormEvent } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';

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

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">Viewer Lab</h1>
        <p className="text-sm text-muted-foreground">Viewer comparison playground.</p>
      </header>

      <section className="rounded-lg border bg-card p-4 shadow-sm">
        <h2 className="text-lg font-medium">Controls</h2>
        <div className="mt-4 space-y-6">
          <div className="space-y-2">
            <label className="text-sm font-medium" htmlFor="dataset">Dataset</label>
            <select
              id="dataset"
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
          </div>

          <div className="space-y-3">
            <p className="text-sm font-medium">背景色</p>
            <div className="flex gap-2">
              {(['white', 'black'] as BackgroundColor[]).map((option) => {
                const isActive = background === option;
                const baseClass = 'flex-1 rounded-md border px-3 py-2 text-sm font-medium transition';
                const stateClass = isActive
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'hover:bg-muted';
                return (
                  <button
                    key={option}
                    type="button"
                    className={`${baseClass} ${stateClass}`}
                    onClick={() => setBackground(option)}
                  >
                    {option === 'white' ? 'ホワイト' : 'ブラック'}
                  </button>
                );
              })}
            </div>
            <div className={`rounded-md border px-4 py-4 text-center text-xs ${activeBackgroundClass}`}>
              現在の背景色: {background}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
