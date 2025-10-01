"use client";

import { useEffect, useRef } from 'react';

import type { BackgroundColor, RepresentationStyle, ViewerModel } from '../_lib/sample-data';
import type { MolstarColorTheme, ViewerMetrics } from '../_types';

interface MolstarViewerProps {
  models: ViewerModel[];
  backgroundColor: BackgroundColor;
  resetTrigger: number;
  colorTheme: MolstarColorTheme;
  onMetrics?: (metrics: ViewerMetrics) => void;
}

interface MolstarResources {
  Viewer: any;
  StateTransforms: any;
  Color: any;
}

const representationMap: Record<RepresentationStyle, { name: string; params?: Record<string, unknown> }> = {
  'ball-and-stick': { name: 'ball-and-stick', params: { alpha: 1 } },
  cartoon: { name: 'cartoon', params: { alpha: 1 } },
  wireframe: { name: 'polymer-trace', params: { sizeFactor: 2 } },
};

export function MolstarViewer({ models, backgroundColor, resetTrigger, colorTheme, onMetrics }: MolstarViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<any>(null);
  const resourcesRef = useRef<MolstarResources | null>(null);

  useEffect(() => {
    let disposed = false;

    async function init() {
      if (!containerRef.current) return;

      const [{ Viewer }, { StateTransforms }, { Color }] = await Promise.all([
        import('molstar/lib/apps/viewer/app'),
        import('molstar/lib/mol-plugin-state/transforms'),
        import('molstar/lib/mol-util/color'),
      ]);

      if (!containerRef.current || disposed) return;

      resourcesRef.current = { Viewer, StateTransforms, Color };

      const viewer = await Viewer.create(containerRef.current, {
        layoutIsExpanded: false,
        layoutShowControls: false,
        layoutShowRemoteState: false,
        layoutShowSequence: false,
        viewportShowExpand: true,
      });

      viewerRef.current = viewer;
      const start = performance.now();
      await renderMolstar(viewer, resourcesRef.current, models, backgroundColor, colorTheme);
      if (onMetrics) {
        onMetrics({
          loadTimeMs: performance.now() - start,
          modelCount: models.filter((model) => model.visible).length,
          timestamp: Date.now(),
        });
      }
    }

    init();

    return () => {
      disposed = true;
      if (viewerRef.current) {
        viewerRef.current.plugin?.destroy();
        viewerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!viewerRef.current || !resourcesRef.current) return;
    const start = performance.now();
    renderMolstar(viewerRef.current, resourcesRef.current, models, backgroundColor, colorTheme)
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
        console.error('Mol* render error', error);
      });
  }, [models, backgroundColor, colorTheme, onMetrics]);

  useEffect(() => {
    if (!viewerRef.current?.plugin?.canvas3d) return;
    try {
      viewerRef.current.plugin.canvas3d.resetCamera();
      viewerRef.current.plugin.canvas3d.requestDraw(true);
    } catch (error) {
      console.warn('Mol* camera reset failed', error);
    }
  }, [resetTrigger]);

  return <div ref={containerRef} className="h-[320px] rounded-md border" />;
}

async function renderMolstar(
  viewer: any,
  resources: MolstarResources,
  models: ViewerModel[],
  backgroundColor: BackgroundColor,
  colorTheme: MolstarColorTheme,
) {
  const { StateTransforms, Color } = resources;
  const plugin = viewer.plugin;

  const visibleModels = models.filter((model) => model.visible);

  await plugin.clear();
  plugin.canvas3d?.setProps({
    renderer: {
      backgroundColor: backgroundColor === 'black' ? 0x000000 : 0xffffff,
    },
  });

  if (visibleModels.length === 0) {
    plugin.canvas3d?.requestDraw(true);
    return;
  }

  const builder = plugin.build();

  visibleModels.forEach((model) => {
    const color = Color.fromHexString(model.color);
    const representation = representationMap[model.representation] ?? representationMap['ball-and-stick'];

    const trajectory = builder
      .toRoot()
      .apply(StateTransforms.Data.String, { data: model.pdb, label: model.name })
      .apply(StateTransforms.Model.TrajectoryFromString, { format: 'pdb' });

    const structure = trajectory
      .apply(StateTransforms.Model.ModelFromTrajectory, { modelIndex: 0 })
      .apply(StateTransforms.Model.StructureFromModel, {
        type: 'assembly',
        assemblyId: 'default',
      });

    structure.apply(StateTransforms.Representation.StructureRepresentation3D, {
      type: {
        name: representation.name,
        params: {
          ...representation.params,
          alpha: model.opacity,
        },
      },
      colorTheme: {
        name: colorTheme === 'uniform' ? 'uniform' : colorTheme,
        params:
          colorTheme === 'uniform'
            ? { value: color }
            : colorTheme === 'hydrophobicity'
            ? { list: 'miller' }
            : {},
      },
    });

    if (model.showLabel) {
      try {
        structure.apply(StateTransforms.Representation.StructureRepresentation3D, {
          type: {
            name: 'label',
            params: {
              level: 'residue',
              text: {
                name: 'static',
                params: { value: model.name },
              },
            },
          },
          colorTheme: {
            name: 'uniform',
            params: { value: Color.fromHexString('#ffffff') },
          },
        });
      } catch (error) {
        console.warn('Mol* label representation failed', error);
      }
    }
  });

  await builder.commit();
  plugin.canvas3d?.requestDraw(true);
}
