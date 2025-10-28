"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AtomTable } from './atom-table';
import { NGLViewer } from './ngl-viewer';
import { atomsToPdb, type Atom } from '~/lib/atom-types';

interface NGLViewerElement extends Element {
  loadPDB?: (id: string, pdb: string, color: string | null, opacity: number, showLabel: boolean) => void;
  setBackground?: (color: string) => void;
  removeModel?: (id: string) => void;
}

const initialAtoms: Atom[] = [
  { symbol: 'C', x: 0, y: 0, z: 0, f1: '', f2: '', f3: '' },
  { symbol: 'O', x: 1.2, y: 0, z: 0, f1: '', f2: '', f3: '' },
  { symbol: 'H', x: -0.6, y: 0.95, z: 0, f1: '', f2: '', f3: '' },
  { symbol: 'H', x: -0.6, y: -0.95, z: 0, f1: '', f2: '', f3: '' },
];

export function MainDashboard() {
  const [atoms, setAtoms] = useState<Atom[]>(initialAtoms);
  const [selectedRows, setSelectedRows] = useState<number[]>([]);
  const nglMountRef = useRef<HTMLDivElement>(null);

  const primaryPdb = useMemo(() => atomsToPdb(atoms), [atoms]);

  const syncViewer = useCallback(
    (retryCount = 0) => {
      if (!nglMountRef.current) return;

      const viewerElement = nglMountRef.current.querySelector('div[style*="width"][style*="height"]') as NGLViewerElement | null;
      if (!viewerElement?.loadPDB || !viewerElement.setBackground) {
        if (retryCount < 60) {
          window.setTimeout(() => syncViewer(retryCount + 1), 100);
        }
        return;
      }

      viewerElement.setBackground?.('black');

      if (atoms.length === 0) {
        viewerElement.removeModel?.('primary');
        return;
      }

      viewerElement.loadPDB?.('primary', primaryPdb, null, 1.0, false);
    },
    [atoms.length, primaryPdb],
  );

  useEffect(() => {
    syncViewer();
  }, [syncViewer]);

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100">
      <div className="flex flex-1 flex-col items-center justify-center gap-6 p-6">
        <header className="w-full max-w-5xl">
          <h1 className="text-3xl font-semibold tracking-tight">QE Studio</h1>
          <p className="mt-2 text-sm text-slate-400">
            Explore molecular structures with an interactive viewer and inline atom table editing.
          </p>
        </header>
        <div ref={nglMountRef} className="flex w-full max-w-5xl flex-1 items-center justify-center">
          <div className="h-[70vh] w-full">
            <NGLViewer width="100%" height="100%" backgroundColor="black" className="h-full w-full" />
          </div>
        </div>
      </div>
      <aside className="w-[420px] border-l border-slate-800 bg-white p-4 text-slate-900">
        <h2 className="text-lg font-semibold">Atoms</h2>
        <p className="mb-4 text-xs text-slate-500">Edit coordinates to update the viewer automatically.</p>
        <AtomTable
          name="primary"
          atoms={atoms}
          onAtomsChange={setAtoms}
          selectedRows={selectedRows}
          onSelectedRowsChange={setSelectedRows}
        />
      </aside>
    </div>
  );
}
