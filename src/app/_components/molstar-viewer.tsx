"use client";

import React, { useEffect, useRef } from 'react';

export const MolstarViewer = () => {
  const viewerRef = useRef<HTMLDivElement>(null);
  const pluginRef = useRef<any>(null);

  useEffect(() => {
    const initViewer = async () => {
      if (!viewerRef.current || pluginRef.current) return;

      try {
        const { DefaultPluginSpec } = await import('molstar/lib/mol-plugin/spec');
        const { createPluginUI } = await import('molstar/lib/mol-plugin-ui/index');
        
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

        pluginRef.current = plugin;

        // Load PDB structure
        const data = await plugin.builders.data.download({
          url: 'https://files.rcsb.org/download/1LOL.pdb',
          isBinary: false,
        });

        const trajectory = await plugin.builders.structure.parseTrajectory(data, 'pdb');
        await plugin.builders.structure.hierarchy.applyPreset(trajectory, 'default');
      } catch (error) {
        console.error('Failed to initialize Molstar viewer:', error);
      }
    };

    initViewer();

    return () => {
      if (pluginRef.current) {
        pluginRef.current.dispose();
        pluginRef.current = null;
      }
    };
  }, []);

  return (
    <div className="border rounded-lg overflow-hidden shadow-lg">
      <div 
        ref={viewerRef}
        style={{ 
          width: '600px', 
          height: '400px',
          position: 'relative'
        }}
      />
      <div className="p-2 bg-gray-50 text-sm text-gray-600">
        Molstar Viewer (Direct Implementation)
      </div>
    </div>
  );
};