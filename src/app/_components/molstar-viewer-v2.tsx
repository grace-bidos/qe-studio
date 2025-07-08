"use client";

import React, { useEffect, useRef, useState } from 'react';

export const MolstarViewerV2 = () => {
  const viewerRef = useRef<HTMLDivElement>(null);
  const pluginRef = useRef<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const initViewer = async () => {
      if (!viewerRef.current || pluginRef.current) return;

      try {
        setIsLoading(true);
        setError(null);

        // Method 1: Using the official Viewer.create() method
        const molstar = await import('molstar/lib/mol-plugin-ui/index');
        
        console.log('Molstar imported successfully:', molstar);

        // Create viewer using the official method
        const viewer = await (molstar as any).Viewer?.create?.(viewerRef.current, {
          layoutShowSequence: true,
          pdbProvider: 'rcsb',
          backgroundColor: [0.95, 0.95, 0.95] as [number, number, number],
        });

        if (viewer) {
          console.log('Viewer created with official method:', viewer);
          pluginRef.current = viewer;
          
          // Load a test PDB structure
          await viewer.loadPdb('1lol');
          console.log('PDB loaded successfully');
        } else {
          throw new Error('Viewer.create method not available, falling back to createPluginUI');
        }

      } catch (viewerError) {
        console.warn('Official Viewer.create failed, trying createPluginUI:', viewerError);
        
        try {
          // Fallback: Method 2 - Using createPluginUI (current implementation)
          const { createPluginUI } = await import('molstar/lib/mol-plugin-ui/index');
          const { DefaultPluginSpec } = await import('molstar/lib/mol-plugin/spec');
          
          // Import CSS
          // await import('molstar/build/viewer/molstar.css');

          const plugin = await createPluginUI({
            target: viewerRef.current,
            render: (component: any, container: Element) => {
              // Default React rendering
              const React = require('react');
              const ReactDOM = require('react-dom');
              ReactDOM.render(component, container);
            },
            spec: {
              ...DefaultPluginSpec(),
            },
          });

          console.log('Plugin created with createPluginUI:', plugin);
          pluginRef.current = plugin;

          // Load PDB structure
          const data = await plugin.builders.data.download({
            url: 'https://files.rcsb.org/download/1LOL.pdb',
            isBinary: false,
          });

          const trajectory = await plugin.builders.structure.parseTrajectory(data, 'pdb');
          await plugin.builders.structure.hierarchy.applyPreset(trajectory, 'default');
          
          console.log('Structure loaded successfully with createPluginUI');

        } catch (fallbackError) {
          console.error('Both initialization methods failed:', fallbackError);
          setError(`Failed to initialize Molstar viewer: ${fallbackError instanceof Error ? fallbackError.message : String(fallbackError)}`);
          return;
        }
      }

      setIsLoading(false);
    };

    initViewer();

    return () => {
      if (pluginRef.current) {
        try {
          if (typeof pluginRef.current.dispose === 'function') {
            pluginRef.current.dispose();
          }
          pluginRef.current = null;
        } catch (cleanupError) {
          console.error('Error during cleanup:', cleanupError);
        }
      }
    };
  }, []);

  if (error) {
    return (
      <div className="border rounded-lg overflow-hidden shadow-lg bg-red-50">
        <div className="p-4 text-red-700">
          <h3 className="font-bold text-lg mb-2">Molstar Viewer Error</h3>
          <p className="text-sm">{error}</p>
          <p className="text-xs mt-2 text-red-600">
            詳細なエラー情報についてはブラウザのコンソールを確認してください。
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="border rounded-lg overflow-hidden shadow-lg">
      {isLoading && (
        <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-2"></div>
            <p className="text-sm text-gray-600">Molstarを初期化中...</p>
          </div>
        </div>
      )}
      <div 
        ref={viewerRef}
        style={{ 
          width: '600px', 
          height: '400px',
          position: 'relative'
        }}
      />
      <div className="p-2 bg-blue-50 text-sm text-blue-800">
        Molstar Viewer V2 (T3 Stack + React 19 対応)
      </div>
    </div>
  );
};