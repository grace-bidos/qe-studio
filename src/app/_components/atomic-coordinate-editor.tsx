"use client";

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { NGLViewer } from './ngl-viewer';
import { AtomTable } from './atom-table';
import { DistanceTable } from './distance-table';
import { EnhancedControls } from './enhanced-controls';
import { atomsToPdb, parseXyzBlock } from '~/lib/atom-types';
import type { Atom } from '~/lib/atom-types';
import { api } from '~/trpc/react';

// Type definition for NGL viewer element with dynamically added methods
interface NGLViewerElement extends Element {
  setBackground: (color: string) => void;
  loadPDB: (id: string, pdb: string, color: string, opacity: number, showLabel: boolean) => void;
  removeModel: (id: string) => void;
}

export function AtomicCoordinateEditor() {
  // Sample data for testing
  const sampleAtomsA: Atom[] = [
    { symbol: 'C', x: 0.000, y: 0.000, z: 0.000, f1: '', f2: '', f3: '' },
    { symbol: 'O', x: 1.200, y: 0.000, z: 0.000, f1: '', f2: '', f3: '' },
    { symbol: 'H', x: -0.500, y: 0.866, z: 0.000, f1: '', f2: '', f3: '' },
  ];

  const sampleAtomsB: Atom[] = [
    { symbol: 'N', x: 2.000, y: 0.000, z: 0.000, f1: '', f2: '', f3: '' },
    { symbol: 'C', x: 3.200, y: 0.000, z: 0.000, f1: '', f2: '', f3: '' },
  ];

  // State for atoms
  const [atomsA, setAtomsA] = useState<Atom[]>(sampleAtomsA);
  const [atomsB, setAtomsB] = useState<Atom[]>(sampleAtomsB);
  
  // State for tracking original atoms on load
  const [originalAtomsAOnLoad, setOriginalAtomsAOnLoad] = useState<Atom[]>([]);
  const [originalAtomsBOnLoad, setOriginalAtomsBOnLoad] = useState<Atom[]>([]);
  
  // State for table selections
  const [selectedRowsA, setSelectedRowsA] = useState<number[]>([]);
  const [selectedRowsB, setSelectedRowsB] = useState<number[]>([]);
  
  // State for display controls
  const [showA, setShowA] = useState(false);
  const [showB, setShowB] = useState(false);
  const [transparentA, setTransparentA] = useState(false);
  const [transparentB, setTransparentB] = useState(false);
  const [opacityA, setOpacityA] = useState(100);
  const [opacityB, setOpacityB] = useState(100);
  const [showLabelA, setShowLabelA] = useState(false);
  const [showLabelB, setShowLabelB] = useState(false);
  const [backgroundColor, setBackgroundColor] = useState<'white' | 'black'>('white');
  
  // State for color modes
  const [colorModeA, setColorModeA] = useState(0); // 0: fixed, 1: default, 2: custom
  const [colorModeB, setColorModeB] = useState(0);
  const [rgbInputA, setRgbInputA] = useState('skyblue');
  const [rgbInputB, setRgbInputB] = useState('salmon');
  
  // State for coordinate displays and shifting
  const [coordA, setCoordA] = useState({ x: '', y: '', z: '' });
  const [coordB, setCoordB] = useState({ x: '', y: '', z: '' });
  const [shiftTableA, setShiftTableA] = useState(false);
  const [shiftTableB, setShiftTableB] = useState(false);
  
  // State for supercell creation
  const [supercellNx, setSupercellNx] = useState(2);
  const [supercellNy, setSupercellNy] = useState(2);
  const [supercellNz, setSupercellNz] = useState(1);
  
  // Refs
  const nglViewerRef = useRef<HTMLDivElement>(null);

  // Color calculation
  const getColorForTable = useCallback((table: 'A' | 'B') => {
    const colorMode = table === 'A' ? colorModeA : colorModeB;
    const rgbInput = table === 'A' ? rgbInputA : rgbInputB;
    const defaultColor = table === 'A' ? 'skyblue' : 'salmon';
    
    switch (colorMode) {
      case 0: // Fixed color
        return defaultColor;
      case 1: // Default (CPK)
        return null;
      case 2: // Custom RGB/name
        const trimmed = rgbInput.trim();
        if (trimmed && (/^#(?:[0-9a-fA-F]{3}){1,2}$/.test(trimmed) || 
                        /^#(?:[0-9a-fA-F]{4}){1,2}$/.test(trimmed) || 
                        /^[a-zA-Z]+$/.test(trimmed))) {
          return trimmed;
        }
        return defaultColor;
      default:
        return null;
    }
  }, [colorModeA, colorModeB, rgbInputA, rgbInputB]);

  // Callback functions for Table A
  const handlePasteA = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText();
      const parsedAtoms = parseXyzBlock(text);
      if (parsedAtoms.length > 0) {
        setOriginalAtomsAOnLoad([...parsedAtoms]);
        setAtomsA([...parsedAtoms]);
      } else {
        alert('クリップボードのXYZデータが無効です。');
      }
    } catch (error) {
      console.error('Failed to paste from clipboard:', error);
      alert('クリップボードからの読み取りに失敗しました。');
    }
  }, []);

  const handleCopyA = useCallback(() => {
    const lines = atomsA.map(atom => 
      `${atom.symbol.padEnd(2, ' ')} ${atom.x.toFixed(10).padStart(16, ' ')} ${atom.y.toFixed(10).padStart(16, ' ')} ${atom.z.toFixed(10).padStart(16, ' ')} ${atom.f1} ${atom.f2} ${atom.f3}`.trim()
    );
    navigator.clipboard.writeText(lines.join('\n')).then(() => {
      console.log('Copied to clipboard');
    }).catch(err => {
      console.error('Failed to copy to clipboard:', err);
    });
  }, [atomsA]);

  // フェーズ1: Python移行版のシフト処理 (ストラングラーパターン)
  const shiftAtomsMutation = api.calculations.shiftAtoms.useMutation();
  
  const handleShiftA = useCallback(async (dx: number, dy: number, dz: number) => {
    try {
      // Python API経由で座標シフト処理を実行
      const shiftedAtoms = await shiftAtomsMutation.mutateAsync({
        atoms: atomsA,
        selectedIndices: selectedRowsA,
        dx,
        dy,
        dz,
      });
      
      setAtomsA(shiftedAtoms);
    } catch (error) {
      console.error('Shift operation failed:', error);
      // エラー時は元のTypeScript実装にフォールバック
      const newAtoms = [...atomsA];
      for (const rowIndex of selectedRowsA) {
        const atom = newAtoms[rowIndex];
        if (atom) {
          atom.x += dx;
          atom.y += dy;
          atom.z += dz;
        }
      }
      setAtomsA(newAtoms);
    }
  }, [atomsA, selectedRowsA, shiftAtomsMutation]);

  const handleCommitCurrentStateA = useCallback(() => {
    setOriginalAtomsAOnLoad([...atomsA]);
  }, [atomsA]);

  // フェーズ1: Python移行版のグローバルシフト処理
  const applyGlobalShiftMutation = api.calculations.applyGlobalShift.useMutation();
  
  const handleApplyGlobalShiftA = useCallback(async (shiftX: number, shiftY: number, shiftZ: number) => {
    if (originalAtomsAOnLoad.length === 0) return;
    
    try {
      // Python API経由でグローバルシフト処理を実行
      const shiftedAtoms = await applyGlobalShiftMutation.mutateAsync({
        atoms: originalAtomsAOnLoad,
        shiftX,
        shiftY,
        shiftZ,
      });
      
      setAtomsA(shiftedAtoms);
    } catch (error) {
      console.error('Global shift operation failed:', error);
      // エラー時は元のTypeScript実装にフォールバック
      const shiftedAtoms = originalAtomsAOnLoad.map(atom => ({
        ...atom,
        x: atom.x - shiftX,
        y: atom.y - shiftY,
        z: atom.z - shiftZ
      }));
      
      setAtomsA(shiftedAtoms);
    }
  }, [originalAtomsAOnLoad, applyGlobalShiftMutation]);

  // フェーズ1: Python移行版のシフト復元処理
  const revertShiftMutation = api.calculations.revertShift.useMutation();
  
  const handleRevertGlobalShiftA = useCallback(async () => {
    if (originalAtomsAOnLoad.length === 0) {
      setAtomsA([]);
      return;
    }
    
    try {
      // Python API経由でシフト復元処理を実行
      const revertedAtoms = await revertShiftMutation.mutateAsync({
        originalAtoms: originalAtomsAOnLoad,
      });
      
      setAtomsA(revertedAtoms);
    } catch (error) {
      console.error('Revert operation failed:', error);
      // エラー時は元のTypeScript実装にフォールバック
      setAtomsA([...originalAtomsAOnLoad]);
    }
  }, [originalAtomsAOnLoad, revertShiftMutation]);

  // Callback functions for Table B
  const handlePasteB = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText();
      const parsedAtoms = parseXyzBlock(text);
      if (parsedAtoms.length > 0) {
        setOriginalAtomsBOnLoad([...parsedAtoms]);
        setAtomsB([...parsedAtoms]);
      } else {
        alert('クリップボードのXYZデータが無効です。');
      }
    } catch (error) {
      console.error('Failed to paste from clipboard:', error);
      alert('クリップボードからの読み取りに失敗しました。');
    }
  }, []);

  const handleCopyB = useCallback(() => {
    const lines = atomsB.map(atom => 
      `${atom.symbol.padEnd(2, ' ')} ${atom.x.toFixed(10).padStart(16, ' ')} ${atom.y.toFixed(10).padStart(16, ' ')} ${atom.z.toFixed(10).padStart(16, ' ')} ${atom.f1} ${atom.f2} ${atom.f3}`.trim()
    );
    navigator.clipboard.writeText(lines.join('\n')).then(() => {
      console.log('Copied to clipboard');
    }).catch(err => {
      console.error('Failed to copy to clipboard:', err);
    });
  }, [atomsB]);

  const handleShiftB = useCallback(async (dx: number, dy: number, dz: number) => {
    try {
      // Python API経由で座標シフト処理を実行
      const shiftedAtoms = await shiftAtomsMutation.mutateAsync({
        atoms: atomsB,
        selectedIndices: selectedRowsB,
        dx,
        dy,
        dz,
      });
      
      setAtomsB(shiftedAtoms);
    } catch (error) {
      console.error('Shift operation failed:', error);
      // エラー時は元のTypeScript実装にフォールバック
      const newAtoms = [...atomsB];
      for (const rowIndex of selectedRowsB) {
        const atom = newAtoms[rowIndex];
        if (atom) {
          atom.x += dx;
          atom.y += dy;
          atom.z += dz;
        }
      }
      setAtomsB(newAtoms);
    }
  }, [atomsB, selectedRowsB, shiftAtomsMutation]);

  const handleCommitCurrentStateB = useCallback(() => {
    setOriginalAtomsBOnLoad([...atomsB]);
  }, [atomsB]);

  const handleApplyGlobalShiftB = useCallback(async (shiftX: number, shiftY: number, shiftZ: number) => {
    if (originalAtomsBOnLoad.length === 0) return;
    
    try {
      // Python API経由でグローバルシフト処理を実行
      const shiftedAtoms = await applyGlobalShiftMutation.mutateAsync({
        atoms: originalAtomsBOnLoad,
        shiftX,
        shiftY,
        shiftZ,
      });
      
      setAtomsB(shiftedAtoms);
    } catch (error) {
      console.error('Global shift operation failed:', error);
      // エラー時は元のTypeScript実装にフォールバック
      const shiftedAtoms = originalAtomsBOnLoad.map(atom => ({
        ...atom,
        x: atom.x - shiftX,
        y: atom.y - shiftY,
        z: atom.z - shiftZ
      }));
      
      setAtomsB(shiftedAtoms);
    }
  }, [originalAtomsBOnLoad, applyGlobalShiftMutation]);

  const handleRevertGlobalShiftB = useCallback(async () => {
    if (originalAtomsBOnLoad.length === 0) {
      setAtomsB([]);
      return;
    }
    
    try {
      // Python API経由でシフト復元処理を実行
      const revertedAtoms = await revertShiftMutation.mutateAsync({
        originalAtoms: originalAtomsBOnLoad,
      });
      
      setAtomsB(revertedAtoms);
    } catch (error) {
      console.error('Revert operation failed:', error);
      // エラー時は元のTypeScript実装にフォールバック
      setAtomsB([...originalAtomsBOnLoad]);
    }
  }, [originalAtomsBOnLoad, revertShiftMutation]);

  // Refresh 3D viewer
  const refresh3DViewer = useCallback((retryCount = 0) => {
    if (!nglViewerRef.current) return;
    
    // The NGLViewer component attaches methods to the actual 3D viewer div
    // Look for the div with style attributes that contains the actual viewer
    const viewerElement = nglViewerRef.current.querySelector('div[style*="width"][style*="height"]') as NGLViewerElement | null;
    if (!viewerElement?.setBackground || !viewerElement.loadPDB || !viewerElement.removeModel) {
      console.log('NGL viewer methods not ready yet or element not found', {
        viewerElement: !!viewerElement,
        setBackground: !!viewerElement?.setBackground,
        loadPDB: !!viewerElement?.loadPDB,
        removeModel: !!viewerElement?.removeModel,
        retryCount
      });
      
      // Retry up to 50 times (5 seconds) if methods are not ready
      if (retryCount < 50) {
        setTimeout(() => {
          refresh3DViewer(retryCount + 1);
        }, 100);
      } else {
        console.warn('NGL viewer methods not available after maximum retries');
      }
      return;
    }
    
    console.log('NGL viewer methods found, proceeding with rendering');

    // Set background
    viewerElement.setBackground(backgroundColor);

    // Handle Model A
    if (showA && atomsA.length > 0) {
      const pdbA = atomsToPdb(atomsA);
      const colorA = getColorForTable('A') || 'skyblue';
      const opacityAValue = transparentA ? 0.3 : opacityA / 100.0;
      viewerElement.loadPDB('A', pdbA, colorA, opacityAValue, showLabelA);
    } else {
      viewerElement.removeModel('A');
    }

    // Handle Model B  
    if (showB && atomsB.length > 0) {
      const pdbB = atomsToPdb(atomsB);
      const colorB = getColorForTable('B') || 'salmon';
      const opacityBValue = transparentB ? 0.3 : opacityB / 100.0;
      viewerElement.loadPDB('B', pdbB, colorB, opacityBValue, showLabelB);
    } else {
      viewerElement.removeModel('B');
    }
  }, [atomsA, atomsB, showA, showB, transparentA, transparentB, opacityA, opacityB, 
      showLabelA, showLabelB, backgroundColor, getColorForTable]);

  // Update coordinate display when selection changes
  const updateCoordDisplay = useCallback((
    table: 'A' | 'B', 
    atoms: Atom[], 
    selectedRows: number[]
  ) => {
    if (selectedRows.length > 0) {
      const selectedIndex = selectedRows[0];
      if (selectedIndex !== undefined && selectedIndex < atoms.length) {
        const atom = atoms[selectedIndex];
        if (atom) {
          const coord = {
            x: atom.x.toFixed(10),
            y: atom.y.toFixed(10),
            z: atom.z.toFixed(10)
          };
          if (table === 'A') {
            setCoordA(coord);
          } else {
            setCoordB(coord);
          }
          return;
        }
      }
    }
    
    // Clear coordinates if no selection
    if (table === 'A') {
      setCoordA({ x: '', y: '', z: '' });
    } else {
      setCoordB({ x: '', y: '', z: '' });
    }
  }, []);

  // Handle shift dialog (Python移行版対応)
  const handleShiftDialog = useCallback(async (table: 'A' | 'B') => {
    const input = prompt('dx dy dz (Å) で入力 (スペースまたはカンマ区切り):');
    if (!input) return;
    
    try {
      const parts = input.trim().split(/[ ,]+/).map(parseFloat);
      if (parts.length !== 3) {
        alert('3つの数値を正しく入力してください。');
        return;
      }
      const [dx, dy, dz] = parts as [number, number, number];
      if (isNaN(dx) || isNaN(dy) || isNaN(dz)) {
        alert('3つの数値を正しく入力してください。');
        return;
      }
      
      if (table === 'A') {
        await handleShiftA(dx, dy, dz);
      } else {
        await handleShiftB(dx, dy, dz);
      }
    } catch (error) {
      alert('3つの数値を正しく入力してください。');
    }
  }, [handleShiftA, handleShiftB]);

  // tRPC mutation for alignment
  const alignStructuresMutation = api.calculations.alignStructures.useMutation();

  // tRPC mutation for supercell creation
  const createSupercellMutation = api.calculations.createSupercell.useMutation();

  // State for alignment progress
  const [alignmentInProgress, setAlignmentInProgress] = useState(false);

  // Handle align copy (async version with tRPC)
  const handleAlignCopy = useCallback(async () => {
    if (selectedRowsA.length === 0) {
      alert('Table A で行を選択してください.');
      return;
    }
    if (selectedRowsB.length !== 1) {
      alert('Table B で基準となる行を1行だけ選択してください.');
      return;
    }

    const refBIdx = selectedRowsB[0];
    if (refBIdx === undefined || refBIdx >= atomsB.length) {
      alert(`Table B で選択された基準行 ${refBIdx !== undefined ? refBIdx + 1 : 'undefined'} は無効です。`);
      return;
    }

    const refAIdxForDelta = refBIdx;
    if (refAIdxForDelta === undefined || refAIdxForDelta >= atomsA.length) {
      alert(`Table A の対応する基準行 ${refAIdxForDelta !== undefined ? refAIdxForDelta + 1 : 'undefined'} は無効です。`);
      return;
    }

    setAlignmentInProgress(true);

    try {
      // tRPC alignStructures を使用した構造アライメント
      const result = await alignStructuresMutation.mutateAsync({
        referenceAtoms: atomsA,
        targetAtoms: atomsB,
        referenceIndices: selectedRowsA,
        targetIndices: selectedRowsB,
        alignmentMethod: "translation" as const,
        options: {}
      });

      // 結果をTable Bに設定
      setAtomsB(result.alignedAtoms);

      // 成功メッセージ表示
      if (result.alignmentInfo.success) {
        const message = `アライメント完了: ${result.alignmentInfo.method}方式`;
        alert(message);
      } else {
        alert(`アライメントに問題があります: ${result.alignmentInfo.message}`);
      }

    } catch (error) {
      console.error('Alignment error:', error);
      
      // エラー時のフォールバック処理（元のロジック）
      alert('Python APIエラーが発生しました。フォールバック処理を実行します。');
      
      try {
        const refAtomA = atomsA[refAIdxForDelta];
        const refAtomB = atomsB[refBIdx];
        
        if (!refAtomA || !refAtomB) {
          throw new Error('参照する原子が見つかりません。');
        }
        
        const dx = refAtomB.x - refAtomA.x;
        const dy = refAtomB.y - refAtomA.y;
        const dz = refAtomB.z - refAtomA.z;

        const newAtomsB = [...atomsB];
        for (const rAIdx of selectedRowsA) {
          if (rAIdx < atomsA.length) {
            const atomFromA = atomsA[rAIdx];
            if (!atomFromA) continue;
            
            const targetIdx = rAIdx;
            if (targetIdx < newAtomsB.length) {
              newAtomsB[targetIdx] = {
                symbol: atomFromA.symbol,
                x: atomFromA.x + dx,
                y: atomFromA.y + dy,
                z: atomFromA.z + dz,
                f1: atomFromA.f1,
                f2: atomFromA.f2,
                f3: atomFromA.f3
              };
            }
          }
        }
        setAtomsB(newAtomsB);
        alert('フォールバック処理でアライメントが完了しました。');
        
      } catch (fallbackError) {
        console.error('Fallback alignment error:', fallbackError);
        alert('アライメント処理が失敗しました。' + (fallbackError instanceof Error ? fallbackError.message : '不明なエラー'));
      }
    } finally {
      setAlignmentInProgress(false);
    }
  }, [selectedRowsA, selectedRowsB, atomsA, atomsB, alignStructuresMutation]);

  // Handle supercell creation
  const handleCreateSupercell = useCallback(async () => {
    if (atomsA.length === 0) {
      alert('Table Aに原子データがありません。');
      return;
    }

    try {
      const supercellAtoms = await createSupercellMutation.mutateAsync({
        atoms: atomsA,
        nx: supercellNx,
        ny: supercellNy,
        nz: supercellNz,
      });

      // 結果をTable Bに設定
      setAtomsB(supercellAtoms);
      setOriginalAtomsBOnLoad([...supercellAtoms]);

      alert(`スーパーセル作成完了: ${supercellNx}×${supercellNy}×${supercellNz} (${supercellAtoms.length}原子)`);
    } catch (error) {
      console.error('Supercell creation error:', error);
      alert('スーパーセル作成に失敗しました: ' + (error instanceof Error ? error.message : '不明なエラー'));
    }
  }, [atomsA, supercellNx, supercellNy, supercellNz, createSupercellMutation, setAtomsB, setOriginalAtomsBOnLoad]);

  // Export to HTML
  const handleExportHTML = useCallback(() => {
    const isAVisible = showA && atomsA.length > 0;
    const isBVisible = showB && atomsB.length > 0;
    
    if (!isAVisible && !isBVisible) {
      alert('表示されている3Dモデルがありません。');
      return;
    }

    const fileName = prompt('ファイル名を入力してください (拡張子なし):', 'export');
    if (!fileName) return;

    const jsDataDefinitions: string[] = [];
    const jsPromiseCreations: string[] = [];
    const jsPromiseNames: string[] = [];

    if (isAVisible) {
      const pdbAStr = atomsToPdb(atomsA);
      const opacityAValue = transparentA ? 0.3 : opacityA / 100.0;
      const labelA = showLabelA ? 'true' : 'false';
      const colorAVal = getColorForTable('A');
      const jsColorAParam = colorAVal ? `'${colorAVal}'` : 'null';

      jsDataDefinitions.push(`const pdbDataA = \`${pdbAStr}\`;`);
      jsDataDefinitions.push(`const blobA = new Blob([pdbDataA], { type: 'text/plain' });`);
      jsPromiseCreations.push(`const promiseA = stage.loadFile(blobA, { ext: 'pdb', name: 'ModelA' }).then(function (c) {
        var repParamsA = { opacity: ${opacityAValue} };
        if (${jsColorAParam} !== null) { repParamsA.color = ${jsColorAParam}; }
        c.addRepresentation('ball+stick', repParamsA);
        if (${labelA}) {
          c.addRepresentation('label', { labelType: 'serial', color: 'blue', scale: 0.8 });
        }
      });`);
      jsPromiseNames.push('promiseA');
    }

    if (isBVisible) {
      const pdbBStr = atomsToPdb(atomsB);
      const opacityBValue = transparentB ? 0.3 : opacityB / 100.0;
      const labelB = showLabelB ? 'true' : 'false';
      const colorBVal = getColorForTable('B');
      const jsColorBParam = colorBVal ? `'${colorBVal}'` : 'null';

      jsDataDefinitions.push(`const pdbDataB = \`${pdbBStr}\`;`);
      jsDataDefinitions.push(`const blobB = new Blob([pdbDataB], { type: 'text/plain' });`);
      jsPromiseCreations.push(`const promiseB = stage.loadFile(blobB, { ext: 'pdb', name: 'ModelB' }).then(function (c) {
        var repParamsB = { opacity: ${opacityBValue} };
        if (${jsColorBParam} !== null) { repParamsB.color = ${jsColorBParam}; }
        c.addRepresentation('ball+stick', repParamsB);
        if (${labelB}) {
          c.addRepresentation('label', { labelType: 'serial', color: 'blue', scale: 0.8 });
        }
      });`);
      jsPromiseNames.push('promiseB');
    }

    const nglCdnUrl = "https://unpkg.com/ngl@2/dist/ngl.js";
    const scriptContent = `
      document.addEventListener('DOMContentLoaded', function () {
        try { 
          if (typeof NGL === 'undefined' || !NGL.Stage) {
            alert('NGLライブラリがロードされていません。インターネット接続を確認するか、HTML内のCDN URLを確認してください。');
            console.error('NGL library not loaded or NGL.Stage is undefined.');
            return;
          }
          var stage = new NGL.Stage('viewport');
          stage.setParameters({ backgroundColor: '${backgroundColor}' });
          ${jsDataDefinitions.join('\n')} 
          ${jsPromiseCreations.join('\n')}
          Promise.all([${jsPromiseNames.join(', ')}]).then(function() {
            stage.autoView();
          }).catch(function(error) {
            console.error("Error during Promise.all (loading models or autoView): ", error);
            alert("モデルの読み込みまたは表示調整中にエラーが発生しました。詳細はブラウザのコンソールを確認してください。");
          });
        } catch (e) {
          console.error("General JavaScript error during NGL setup: ", e);
          alert("NGLビューアの初期化中に予期せぬエラーが発生しました: " + e.message + "\\n詳細はブラウザのコンソールを確認してください。");
        }
      });`;

    const htmlTemplate = `<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><title>NGL View Export</title></head>
<body style="margin:0; overflow:hidden;"><script src="${nglCdnUrl}"></script><div id="viewport" style="width:100vw; height:100vh;"></div>
<script>${scriptContent}</script></body></html>`;

    const blob = new Blob([htmlTemplate], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileName}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    alert(`HTMLファイルが正常に保存されました: ${fileName}.html`);
  }, [showA, showB, atomsA, atomsB, transparentA, transparentB, opacityA, opacityB, 
      showLabelA, showLabelB, backgroundColor, getColorForTable]);

  // Effects
  useEffect(() => {
    refresh3DViewer();
  }, [refresh3DViewer]);

  useEffect(() => {
    updateCoordDisplay('A', atomsA, selectedRowsA);
  }, [atomsA, selectedRowsA, updateCoordDisplay]);

  useEffect(() => {
    updateCoordDisplay('B', atomsB, selectedRowsB);
  }, [atomsB, selectedRowsB, updateCoordDisplay]);

  // Table A グローバルシフト連動
  const handleShiftTableAChange = useCallback((checked: boolean) => {
    setShiftTableA(checked);
    if (checked) {
      const shiftX = parseFloat(coordA.x) ?? 0;
      const shiftY = parseFloat(coordA.y) ?? 0;
      const shiftZ = parseFloat(coordA.z) ?? 0;
      handleApplyGlobalShiftA(shiftX, shiftY, shiftZ);
    } else {
      handleRevertGlobalShiftA();
    }
  }, [coordA.x, coordA.y, coordA.z, handleApplyGlobalShiftA, handleRevertGlobalShiftA]);

  // Table B グローバルシフト連動
  const handleShiftTableBChange = useCallback((checked: boolean) => {
    setShiftTableB(checked);
    if (checked) {
      const shiftX = parseFloat(coordB.x) ?? 0;
      const shiftY = parseFloat(coordB.y) ?? 0;
      const shiftZ = parseFloat(coordB.z) ?? 0;
      handleApplyGlobalShiftB(shiftX, shiftY, shiftZ);
    } else {
      handleRevertGlobalShiftB();
    }
  }, [coordB.x, coordB.y, coordB.z, handleApplyGlobalShiftB, handleRevertGlobalShiftB]);

  return (
    <div className="w-full max-w-7xl mx-auto p-4 bg-gray-50 min-h-screen">
      <h1 className="text-2xl font-bold mb-4 text-center">原子座標エディタ</h1>
      
      {/* Global Controls */}
      <div className="mb-4 flex items-center gap-4">
        <label className="text-sm font-medium">背景色:</label>
        <select 
          value={backgroundColor} 
          onChange={(e) => setBackgroundColor(e.target.value as 'white' | 'black')}
          className="px-2 py-1 border rounded text-sm"
        >
          <option value="white">White</option>
          <option value="black">Black</option>
        </select>
      </div>

      {/* Enhanced Python Controls */}
      <EnhancedControls
        atomsA={atomsA}
        atomsB={atomsB}
        onAtomsAChange={setAtomsA}
        onAtomsBChange={setAtomsB}
      />

      {/* Main Layout */}
      <div className="grid grid-cols-12 gap-4">
        {/* Table A Column */}
        <div className="col-span-3 space-y-2">
          <h2 className="font-semibold text-lg">Table A</h2>
          <AtomTable
            name="A"
            atoms={atomsA}
            onAtomsChange={setAtomsA}
            selectedRows={selectedRowsA}
            onSelectedRowsChange={setSelectedRowsA}
            onPasteRequest={handlePasteA}
            onCopyRequest={handleCopyA}
            onShiftRequest={handleShiftA}
            onCommitCurrentState={handleCommitCurrentStateA}
            onApplyGlobalShift={handleApplyGlobalShiftA}
            onRevertGlobalShift={handleRevertGlobalShiftA}
          />
          
          {/* Table A Controls */}
          <div className="space-y-2">
            <div className="flex gap-1">
              <button 
                onClick={handlePasteA}
                className="px-2 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600"
              >
                Paste A
              </button>
              <button 
                onClick={handleCopyA}
                className="px-2 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600"
              >
                Copy A
              </button>
              <button 
                onClick={() => handleShiftDialog('A')}
                className="px-2 py-1 text-xs bg-orange-500 text-white rounded hover:bg-orange-600"
              >
                Shift A
              </button>
            </div>
            
            <button 
              onClick={handleCommitCurrentStateA}
              className="w-full px-2 py-1 text-xs bg-purple-500 text-white rounded hover:bg-purple-600"
            >
              現在の座標を確定 (A)
            </button>
            
            {/* Selected Atom Coordinates A */}
            <div className="text-xs">
              <div className="font-medium">Selected Atom A:</div>
              <div className="flex gap-1">
                <input value={coordA.x} readOnly placeholder="X" className="w-full px-1 py-0.5 text-xs border rounded bg-gray-100" />
                <input value={coordA.y} readOnly placeholder="Y" className="w-full px-1 py-0.5 text-xs border rounded bg-gray-100" />
                <input value={coordA.z} readOnly placeholder="Z" className="w-full px-1 py-0.5 text-xs border rounded bg-gray-100" />
              </div>
              <label className="flex items-center gap-1 mt-1">
                <input 
                  type="checkbox" 
                  checked={shiftTableA} 
                  onChange={(e) => handleShiftTableAChange(e.target.checked)} 
                />
                <span className="text-xs">Shift Table A by Selected Coords</span>
              </label>
            </div>
            
            {/* Display Controls A */}
            <div className="space-y-1">
              <label className="flex items-center gap-1">
                <input type="checkbox" checked={showA} onChange={(e) => setShowA(e.target.checked)} />
                <span className="text-xs">表示(A)</span>
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" checked={transparentA} onChange={(e) => setTransparentA(e.target.checked)} />
                <span className="text-xs">半透明(A)</span>
              </label>
              <div className="text-xs">
                <label>不透明度 A:</label>
                <input 
                  type="range" 
                  min="0" 
                  max="100" 
                  value={opacityA} 
                  onChange={(e) => setOpacityA(Number(e.target.value))}
                  className="w-full"
                />
              </div>
              <label className="flex items-center gap-1">
                <input type="checkbox" checked={showLabelA} onChange={(e) => setShowLabelA(e.target.checked)} />
                <span className="text-xs">番号表示(A)</span>
              </label>
              <div className="text-xs">
                <label>色モード (A):</label>
                <select 
                  value={colorModeA} 
                  onChange={(e) => setColorModeA(Number(e.target.value))}
                  className="w-full px-1 py-0.5 border rounded text-xs"
                >
                  <option value={0}>固定色 (Skyblue)</option>
                  <option value={1}>デフォルト (CPK)</option>
                  <option value={2}>RGB/名称指定</option>
                </select>
                {colorModeA === 2 && (
                  <input 
                    value={rgbInputA} 
                    onChange={(e) => setRgbInputA(e.target.value)}
                    placeholder="skyblue"
                    className="w-full px-1 py-0.5 text-xs border rounded mt-1"
                  />
                )}
              </div>
            </div>
            
            {/* Supercell Creation */}
            <div className="mt-2 p-2 border rounded bg-blue-50">
              <h3 className="text-sm font-medium mb-2">スーパーセル作成</h3>
              <div className="space-y-2">
                <div className="flex gap-2 items-center">
                  <label className="text-xs w-4">x:</label>
                  <select 
                    value={supercellNx} 
                    onChange={(e) => setSupercellNx(Number(e.target.value))}
                    className="px-1 py-0.5 text-xs border rounded"
                  >
                    <option value={1}>1</option>
                    <option value={2}>2</option>
                    <option value={3}>3</option>
                  </select>
                  <label className="text-xs w-4">y:</label>
                  <select 
                    value={supercellNy} 
                    onChange={(e) => setSupercellNy(Number(e.target.value))}
                    className="px-1 py-0.5 text-xs border rounded"
                  >
                    <option value={1}>1</option>
                    <option value={2}>2</option>
                    <option value={3}>3</option>
                  </select>
                  <label className="text-xs w-4">z:</label>
                  <select 
                    value={supercellNz} 
                    onChange={(e) => setSupercellNz(Number(e.target.value))}
                    className="px-1 py-0.5 text-xs border rounded"
                  >
                    <option value={1}>1</option>
                    <option value={2}>2</option>
                    <option value={3}>3</option>
                  </select>
                </div>
                <button 
                  onClick={handleCreateSupercell}
                  disabled={createSupercellMutation.isPending || atomsA.length === 0}
                  className={`w-full px-2 py-1 text-xs rounded transition-colors ${
                    createSupercellMutation.isPending || atomsA.length === 0
                      ? 'bg-gray-400 text-gray-200 cursor-not-allowed' 
                      : 'bg-purple-500 text-white hover:bg-purple-600'
                  }`}
                >
                  {createSupercellMutation.isPending ? '作成中...' : 'スーパーセル作成 → B'}
                </button>
                <div className="text-xs text-gray-600">
                  {atomsA.length > 0 && (
                    `予想原子数: ${atomsA.length * supercellNx * supercellNy * supercellNz}`
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Table B Column */}
        <div className="col-span-3 space-y-2">
          <h2 className="font-semibold text-lg">Table B</h2>
          <AtomTable
            name="B"
            atoms={atomsB}
            onAtomsChange={setAtomsB}
            selectedRows={selectedRowsB}
            onSelectedRowsChange={setSelectedRowsB}
            onPasteRequest={handlePasteB}
            onCopyRequest={handleCopyB}
            onShiftRequest={handleShiftB}
            onCommitCurrentState={handleCommitCurrentStateB}
            onApplyGlobalShift={handleApplyGlobalShiftB}
            onRevertGlobalShift={handleRevertGlobalShiftB}
          />
          
          {/* Table B Controls */}
          <div className="space-y-2">
            <div className="flex gap-1">
              <button 
                onClick={handlePasteB}
                className="px-2 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600"
              >
                Paste B
              </button>
              <button 
                onClick={handleCopyB}
                className="px-2 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600"
              >
                Copy B
              </button>
              <button 
                onClick={() => handleShiftDialog('B')}
                className="px-2 py-1 text-xs bg-orange-500 text-white rounded hover:bg-orange-600"
              >
                Shift B
              </button>
            </div>
            
            <button 
              onClick={handleCommitCurrentStateB}
              className="w-full px-2 py-1 text-xs bg-purple-500 text-white rounded hover:bg-purple-600"
            >
              現在の座標を確定 (B)
            </button>
            
            {/* Selected Atom Coordinates B */}
            <div className="text-xs">
              <div className="font-medium">Selected Atom B:</div>
              <div className="flex gap-1">
                <input value={coordB.x} readOnly placeholder="X" className="w-full px-1 py-0.5 text-xs border rounded bg-gray-100" />
                <input value={coordB.y} readOnly placeholder="Y" className="w-full px-1 py-0.5 text-xs border rounded bg-gray-100" />
                <input value={coordB.z} readOnly placeholder="Z" className="w-full px-1 py-0.5 text-xs border rounded bg-gray-100" />
              </div>
              <label className="flex items-center gap-1 mt-1">
                <input 
                  type="checkbox" 
                  checked={shiftTableB} 
                  onChange={(e) => handleShiftTableBChange(e.target.checked)} 
                />
                <span className="text-xs">Shift Table B by Selected Coords</span>
              </label>
            </div>
            
            {/* Display Controls B */}
            <div className="space-y-1">
              <label className="flex items-center gap-1">
                <input type="checkbox" checked={showB} onChange={(e) => setShowB(e.target.checked)} />
                <span className="text-xs">表示(B)</span>
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" checked={transparentB} onChange={(e) => setTransparentB(e.target.checked)} />
                <span className="text-xs">半透明(B)</span>
              </label>
              <div className="text-xs">
                <label>不透明度 B:</label>
                <input 
                  type="range" 
                  min="0" 
                  max="100" 
                  value={opacityB} 
                  onChange={(e) => setOpacityB(Number(e.target.value))}
                  className="w-full"
                />
              </div>
              <label className="flex items-center gap-1">
                <input type="checkbox" checked={showLabelB} onChange={(e) => setShowLabelB(e.target.checked)} />
                <span className="text-xs">番号表示(B)</span>
              </label>
              <div className="text-xs">
                <label>色モード (B):</label>
                <select 
                  value={colorModeB} 
                  onChange={(e) => setColorModeB(Number(e.target.value))}
                  className="w-full px-1 py-0.5 border rounded text-xs"
                >
                  <option value={0}>固定色 (Salmon)</option>
                  <option value={1}>デフォルト (CPK)</option>
                  <option value={2}>RGB/名称指定</option>
                </select>
                {colorModeB === 2 && (
                  <input 
                    value={rgbInputB} 
                    onChange={(e) => setRgbInputB(e.target.value)}
                    placeholder="salmon"
                    className="w-full px-1 py-0.5 text-xs border rounded mt-1"
                  />
                )}
              </div>
            </div>
            
            <button 
              onClick={handleAlignCopy}
              disabled={alignmentInProgress}
              className={`w-full px-2 py-1 text-xs rounded transition-colors ${
                alignmentInProgress 
                  ? 'bg-gray-400 text-gray-200 cursor-not-allowed' 
                  : 'bg-cyan-500 text-white hover:bg-cyan-600'
              }`}
            >
              {alignmentInProgress ? 'Aligning...' : 'Align → B'}
            </button>
          </div>
        </div>

        {/* Distance Table Column */}
        <div className="col-span-3 space-y-2">
          <h2 className="font-semibold text-lg">Table C: Distances A-B</h2>
          <DistanceTable atomsA={atomsA} atomsB={atomsB} />
        </div>

        {/* 3D Viewer Column */}
        <div className="col-span-3 space-y-2">
          <h2 className="font-semibold text-lg">3D Viewer</h2>
          <div ref={nglViewerRef}>
            <NGLViewer 
              width={400} 
              height={400} 
              backgroundColor={backgroundColor}
            />
          </div>
          <button 
            onClick={handleExportHTML}
            className="w-full px-3 py-2 bg-indigo-500 text-white rounded hover:bg-indigo-600"
          >
            HTML形式でエクスポート
          </button>
        </div>
      </div>
    </div>
  );
}