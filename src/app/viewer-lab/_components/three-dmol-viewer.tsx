"use client";

import { useEffect, useRef } from 'react';

import type { BackgroundColor, ViewerModel } from '../_lib/sample-data';
import type { ViewerMetrics } from '../_types';

interface ThreeDMolViewerProps {
  models: ViewerModel[];
  backgroundColor: BackgroundColor;
  resetTrigger: number;
  autoSpin: boolean;
  onMetrics?: (metrics: ViewerMetrics) => void;
}

export function ThreeDMolViewer({ models, backgroundColor, resetTrigger, autoSpin, onMetrics }: ThreeDMolViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<any>(null);

  useEffect(() => {
    let disposed = false;

    async function init() {
      if (!containerRef.current) return;

      const mod = await import('3dmol');
      const $3Dmol = (mod as any).default ?? mod;

      if (disposed || !containerRef.current) return;

      const viewer = $3Dmol.createViewer(containerRef.current, {
        backgroundColor,
      });
      viewerRef.current = viewer;

      const start = performance.now();
      const visibleCount = renderModels(viewer, models, backgroundColor);
      if (onMetrics) {
        onMetrics({ loadTimeMs: performance.now() - start, modelCount: visibleCount, timestamp: Date.now() });
      }
    }

    init();

    return () => {
      disposed = true;
      if (viewerRef.current) {
        try {
          viewerRef.current.clear();
        } catch (error) {
          console.warn('3Dmol viewer cleanup failed', error);
        }
        viewerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!viewerRef.current) return;
    const start = performance.now();
    const visibleCount = renderModels(viewerRef.current, models, backgroundColor);
    if (onMetrics) {
      onMetrics({ loadTimeMs: performance.now() - start, modelCount: visibleCount, timestamp: Date.now() });
    }
  }, [models, backgroundColor, onMetrics]);

  useEffect(() => {
    if (!viewerRef.current) return;
    try {
      viewerRef.current.zoomTo();
      viewerRef.current.render();
    } catch (error) {
      console.warn('3Dmol camera reset failed', error);
    }
  }, [resetTrigger]);

  useEffect(() => {
    if (!viewerRef.current) return;
    try {
      if (autoSpin) {
        viewerRef.current.spin('y', 1);
      } else {
        viewerRef.current.spin(false);
      }
    } catch (error) {
      console.warn('3Dmol spin toggle failed', error);
    }
  }, [autoSpin]);

  return <div ref={containerRef} className="h-[320px] rounded-md border" />;
}

function renderModels(viewer: any, models: ViewerModel[], backgroundColor: BackgroundColor) {
  try {
    viewer.setBackgroundColor(backgroundColor);
    viewer.removeAllModels();
    viewer.removeAllLabels();

    const visibleModels = models.filter((model) => model.visible);

    visibleModels.forEach((model) => {
      const mol = viewer.addModel(model.pdb, 'pdb');
      const style: Record<string, any> = {};
      const uniformConfig = {
        colorscheme: 'Uniform',
        color: model.color,
        opacity: model.opacity,
      };

      switch (model.representation) {
        case 'cartoon':
          style.cartoon = uniformConfig;
          break;
        case 'wireframe':
          style.line = uniformConfig;
          break;
        case 'ball-and-stick':
        default:
          style.stick = uniformConfig;
          break;
      }

      mol.setStyle({}, style);

      if (model.showLabel) {
        try {
          const center = mol.getCenter();
          viewer.addLabel(model.name, {
            position: center,
            backgroundColor: 'rgba(0,0,0,0.6)',
            fontColor: 'white',
            fontSize: 14,
          });
        } catch (error) {
          console.warn('3Dmol label generation failed', error);
        }
      }
    });

    if (visibleModels.length > 0) {
      viewer.zoomTo();
      viewer.render();
    } else {
      viewer.render();
    }
    return visibleModels.length;
  } catch (error) {
    console.error('3Dmol render error', error);
    return 0;
  }
}
