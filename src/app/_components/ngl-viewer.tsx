"use client";

import React, { useEffect, useRef, useCallback } from 'react';

interface NGLViewerProps {
  width?: number;
  height?: number;
  backgroundColor?: 'white' | 'black';
  className?: string;
}

declare global {
  interface Window {
    NGL: any;
  }
}

export function NGLViewer({ 
  width = 600, 
  height = 400, 
  backgroundColor = 'white',
  className = ""
}: NGLViewerProps) {
  const viewerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<any>(null);
  const isReadyRef = useRef(false);

  const loadPDB = useCallback((name: string, pdbString: string, colorVal?: string | null, opacity = 1.0, showLabel = false) => {
    if (!isReadyRef.current || !stageRef.current) return;

    try {
      const stage = stageRef.current;
      
      // Clear existing component with same name
      const existingComponents = stage.compList.slice();
      for (const comp of existingComponents) {
        if (comp.name === name) {
          stage.removeComponent(comp);
        }
      }

      // Create blob and load
      const blob = new Blob([pdbString], { type: 'text/plain' });
      
      stage.loadFile(blob, { ext: 'pdb', name: name }).then((component: any) => {
        const repParams: any = { opacity: opacity };
        
        if (colorVal && colorVal.trim() !== "") {
          repParams.color = colorVal;
        }
        
        component.addRepresentation('ball+stick', repParams);
        
        if (showLabel) {
          component.addRepresentation('label', {
            labelType: 'serial',
            color: 'blue',
            scale: 0.8
          });
        }
        
        stage.autoView();
      }).catch((error: any) => {
        console.error('Error loading PDB:', error);
      });
    } catch (error) {
      console.error('Error in loadPDB:', error);
    }
  }, []);

  const removeModel = useCallback((name: string) => {
    if (!isReadyRef.current || !stageRef.current) return;

    try {
      const stage = stageRef.current;
      const existingComponents = stage.compList.slice();
      for (const comp of existingComponents) {
        if (comp.name === name) {
          stage.removeComponent(comp);
        }
      }
    } catch (error) {
      console.error('Error removing model:', error);
    }
  }, []);

  const setBackground = useCallback((color: string) => {
    if (!isReadyRef.current || !stageRef.current) return;

    try {
      stageRef.current.setParameters({ backgroundColor: color });
    } catch (error) {
      console.error('Error setting background:', error);
    }
  }, []);

  // Expose methods to parent components immediately when ready
  useEffect(() => {
    if (viewerRef.current) {
      (viewerRef.current as any).loadPDB = loadPDB;
      (viewerRef.current as any).removeModel = removeModel;
      (viewerRef.current as any).setBackground = setBackground;
      console.log('NGL viewer methods attached to element');
    }
  }, [loadPDB, removeModel, setBackground]);

  useEffect(() => {
    const initViewer = async () => {
      if (!viewerRef.current) return;

      try {
        // Load NGL from CDN if not already loaded
        if (!window.NGL) {
          const script = document.createElement('script');
          script.src = 'https://unpkg.com/ngl@2/dist/ngl.js';
          script.onload = () => {
            initNGL();
          };
          script.onerror = (error) => {
            console.error('Failed to load NGL.js:', error);
          };
          document.head.appendChild(script);
        } else {
          initNGL();
        }

        function initNGL() {
          if (!viewerRef.current || !window.NGL) return;

          try {
            const stage = new window.NGL.Stage(viewerRef.current);
            stageRef.current = stage;
            isReadyRef.current = true;

            // Set initial background
            stage.setParameters({ backgroundColor: backgroundColor });

            console.log('NGL Viewer initialized successfully');
          } catch (error) {
            console.error('Error initializing NGL stage:', error);
          }
        }
      } catch (error) {
        console.error('Error in initViewer:', error);
      }
    };

    initViewer();

    return () => {
      if (stageRef.current) {
        try {
          stageRef.current.dispose();
        } catch (error) {
          console.error('Error disposing NGL stage:', error);
        }
        stageRef.current = null;
        isReadyRef.current = false;
      }
    };
  }, [backgroundColor]);

  // Update background when prop changes
  useEffect(() => {
    setBackground(backgroundColor);
  }, [backgroundColor, setBackground]);

  return (
    <div className={`border rounded-lg overflow-hidden shadow-lg ${className}`}>
      <div 
        ref={viewerRef}
        style={{ 
          width: `${width}px`, 
          height: `${height}px`,
          background: backgroundColor === 'white' ? '#ffffff' : backgroundColor === 'black' ? '#000000' : backgroundColor
        }}
        className="relative"
      />
      <div className="p-2 bg-gray-50 text-sm text-gray-600">
        NGL.js 3D Molecular Viewer
      </div>
    </div>
  );
}