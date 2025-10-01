"use client";

import { useEffect, useMemo, useRef } from "react";

import type { RouterOutputs } from "~/trpc/react";

type ZPEAtom = RouterOutputs["zpe"]["previewInput"]["atoms"][number];

interface ZPEAtomViewerProps {
  atoms: ZPEAtom[];
  selectedIndices: number[];
  fixedIndices: number[];
}

export function ZPEAtomViewer({ atoms, selectedIndices, fixedIndices }: ZPEAtomViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<any>(null);
  const modelRef = useRef<any>(null);
  const hasZoomedRef = useRef(false);

  const atomPayload = useMemo(
    () =>
      atoms.map((atom) => ({
        elem: atom.element,
        x: atom.position[0],
        y: atom.position[1],
        z: atom.position[2],
        serial: atom.index + 1,
        chain: "A",
        resn: "MOL",
        resi: 1,
      })),
    [atoms],
  );

  useEffect(() => {
    let cancelled = false;

    const initializeViewer = async () => {
      if (!containerRef.current) return;
      const $3Dmol = await import("3dmol");
      if (cancelled) return;

      const viewer = $3Dmol.createViewer(containerRef.current, {
        backgroundColor: "white",
      });
      viewerRef.current = viewer;
      modelRef.current = viewer.addModel();
    };

    if (!viewerRef.current) {
      void initializeViewer();
    }

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const viewer = viewerRef.current;
    const model = modelRef.current;
    if (!viewer || !model) return;

    model.clear();
    if (atomPayload.length === 0) {
      viewer.render();
      return;
    }

    model.addAtoms(atomPayload);

    model.setStyle({}, { sphere: { radius: 0.45, color: "#3b82f6", opacity: 0.9 } });

    if (fixedIndices.length > 0) {
      const serials = fixedIndices.map((index) => index + 1);
      model.setStyle(
        { serial: serials },
        { sphere: { radius: 0.42, color: "#94a3b8", opacity: 0.9 } },
      );
    }

    if (selectedIndices.length > 0) {
      const serials = selectedIndices.map((index) => index + 1);
      model.setStyle(
        { serial: serials },
        { sphere: { radius: 0.5, color: "#facc15", opacity: 1 } },
      );
    }

    viewer.render();
    if (!hasZoomedRef.current) {
      viewer.zoomTo();
      viewer.render();
      hasZoomedRef.current = true;
    }
  }, [atomPayload, fixedIndices, selectedIndices]);

  return (
    <div className="flex flex-col gap-2">
      <div
        ref={containerRef}
        className="h-[380px] w-full overflow-hidden rounded-md border border-slate-200 bg-white"
      />
      <div className="text-xs text-slate-500">
        黄色: 選択済み原子 / グレー: 固定原子
      </div>
    </div>
  );
}
