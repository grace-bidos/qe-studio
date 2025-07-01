"use client";

import React, { useEffect, useRef } from 'react';

interface MolecularViewerProps {
  pdbData?: string;
  width?: number;
  height?: number;
}

export function MolecularViewer({ 
  pdbData, 
  width = 500, 
  height = 400 
}: MolecularViewerProps) {
  const viewerRef = useRef<HTMLDivElement>(null);
  const viewerInstanceRef = useRef<any>(null);

  useEffect(() => {
    const initViewer = async () => {
      if (!viewerRef.current) return;

      try {
        // Dynamic import for client-side only
        const $3Dmol = await import('3dmol');
        
        // Create viewer instance
        const viewer = $3Dmol.createViewer(viewerRef.current, {
          backgroundColor: 'white',
        });
        
        viewerInstanceRef.current = viewer;

        // Load sample molecule if no data provided
        const samplePDB = pdbData || `HEADER    SAMPLE MOLECULE
ATOM      1  CA  ALA A   1      20.154  11.200   5.821  1.00 10.00           C
ATOM      2  CA  VAL A   2      16.967  11.831   4.614  1.00 10.00           C  
ATOM      3  CA  PHE A   3      14.795   8.989   2.975  1.00 10.00           C
ATOM      4  CA  ALA A   4      13.221   5.850   5.878  1.00 10.00           C
END`;

        viewer.addModel(samplePDB, 'pdb');
        viewer.setStyle({}, { cartoon: { color: 'spectrum' } });
        viewer.zoomTo();
        viewer.render();
        
      } catch (error) {
        console.error('Failed to initialize 3Dmol viewer:', error);
      }
    };

    initViewer();

    // Cleanup
    return () => {
      if (viewerInstanceRef.current) {
        // 3Dmol doesn't have explicit cleanup, but we can clear the container
        if (viewerRef.current) {
          viewerRef.current.innerHTML = '';
        }
      }
    };
  }, [pdbData]);

  return (
    <div className="border rounded-lg overflow-hidden shadow-lg">
      <div 
        ref={viewerRef}
        style={{ 
          width: `${width}px`, 
          height: `${height}px`,
          background: 'white'
        }}
        className="relative"
      />
      <div className="p-2 bg-gray-50 text-sm text-gray-600">
        3Dmol.js Molecular Viewer
      </div>
    </div>
  );
}