"use client";

import { useEffect, useRef, type MutableRefObject } from 'react';

import type { BackgroundColor, RepresentationStyle, ViewerModel } from '../_lib/sample-data';
import type { MiewModeOverride, ViewerMetrics } from '../_types';

interface MiewViewerProps {
  models: ViewerModel[];
  backgroundColor: BackgroundColor;
  resetTrigger: number;
  modeOverride: MiewModeOverride;
  onMetrics?: (metrics: ViewerMetrics) => void;
}

const presetMap: Record<RepresentationStyle, string> = {
  'ball-and-stick': 'small',
  cartoon: 'macro',
  wireframe: 'wire',
};

const modeMap: Record<RepresentationStyle, string> = {
  'ball-and-stick': 'BS',
  cartoon: 'CA',
  wireframe: 'LN',
};

export function MiewViewer({ models, backgroundColor, resetTrigger, modeOverride, onMetrics }: MiewViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<any>(null);
  const loadTokenRef = useRef(0);

  useEffect(() => {
    let disposed = false;

    async function init() {
      if (!containerRef.current) return;

      const mod = await import('miew');
      const Miew = (mod as any).default ?? (mod as any).Miew ?? mod;

      if (disposed || !containerRef.current) return;

      const viewer = new Miew({
        container: containerRef.current,
        settings: {
          bg: { color: backgroundColor === 'black' ? 0x000000 : 0xffffff },
          use: { multiFile: true },
        },
      });

      try {
        if (viewer.init()) {
          viewer.run();
          viewer.set('use.multiFile', true);
          viewerRef.current = viewer;
          const start = performance.now();
          await updateViewer(viewer, models, backgroundColor, loadTokenRef, modeOverride);
          if (onMetrics) {
            onMetrics({
              loadTimeMs: performance.now() - start,
              modelCount: models.filter((model) => model.visible).length,
              timestamp: Date.now(),
            });
          }
        }
      } catch (error) {
        console.error('Miew initialisation error', error);
      }
    }

    init();

    return () => {
      disposed = true;
      if (viewerRef.current) {
        try {
          viewerRef.current.halt?.();
        } catch (error) {
          console.warn('Miew halt error', error);
        }
      }
      viewerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!viewerRef.current) return;
    const start = performance.now();
    updateViewer(viewerRef.current, models, backgroundColor, loadTokenRef, modeOverride)
      .then(() => {
        if (onMetrics) {
          onMetrics({
            loadTimeMs: performance.now() - start,
            modelCount: models.filter((model) => model.visible).length,
            timestamp: Date.now(),
          });
        }
      })
      .catch((error) => {
        console.error('Miew render error', error);
      });
  }, [models, backgroundColor, modeOverride, onMetrics]);

  useEffect(() => {
    if (!viewerRef.current) return;
    try {
      viewerRef.current.resetView();
    } catch (error) {
      console.warn('Miew camera reset failed', error);
    }
  }, [resetTrigger]);

  return <div ref={containerRef} className="h-[320px] rounded-md border" />;
}

async function updateViewer(
  viewer: any,
  models: ViewerModel[],
  backgroundColor: BackgroundColor,
  loadTokenRef: MutableRefObject<number>,
  modeOverride: MiewModeOverride,
) {
  const token = ++loadTokenRef.current;
  const visible = models.filter((model) => model.visible);

  viewer.set('bg.color', backgroundColor === 'black' ? 0x000000 : 0xffffff);
  viewer.set('use.multiFile', true);
  viewer.reset();

  for (const model of visible) {
    const blob = new Blob([model.pdb], { type: 'chemical/x-pdb' });
    const url = URL.createObjectURL(blob);
    try {
      await viewer.load(url, {
        sourceType: 'url',
        fileType: 'pdb',
        fileName: `${model.id}.pdb`,
        animation: false,
      });

      if (token !== loadTokenRef.current) {
        URL.revokeObjectURL(url);
        return;
      }

      const representationToUse = modeOverride === 'default' ? model.representation : (modeOverride as RepresentationStyle);
      const preset = presetMap[representationToUse] ?? 'small';
      viewer.applyPreset(preset);

      try {
        const color = colorToUint(model.color);
        viewer.setOptions({
          reps: [
            {
              selector: 'all',
              mode: modeMap[representationToUse] ?? 'BS',
              colorer: ['UN', { color }],
              material: 'SF',
            },
          ],
        });
      } catch (error) {
        console.warn('Miew representation update failed', error);
      }

      if (model.showLabel) {
        viewer.set('labels.on', true);
      }
    } catch (error) {
      console.error('Miew load error', error);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  viewer.rebuildAll?.();
  viewer.resetView();
}

function colorToUint(color: string) {
  const hex = color.replace('#', '').padStart(6, '0');
  const value = parseInt(hex, 16);
  // Convert RGB to ARGB with full alpha (0xFF000000 | value)
  return (0xff << 24) | value;
}
