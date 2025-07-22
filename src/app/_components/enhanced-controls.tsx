"use client";

import React, { useState } from 'react';
// useAnalyzeStructureは削除済み
import { api } from '~/trpc/react';
import { PythonStatus } from './python-status';
import type { Atom } from '~/lib/atom-types-async';

interface EnhancedControlsProps {
  atomsA: Atom[];
  atomsB: Atom[];
  onAtomsAChange: (atoms: Atom[]) => void;
  onAtomsBChange: (atoms: Atom[]) => void;
}

/**
 * Python APIを使用した拡張機能コントロールパネル
 */
export function EnhancedControls({
  atomsA,
  atomsB,
  onAtomsAChange,
  onAtomsBChange,
}: EnhancedControlsProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [parseText, setParseText] = useState('');
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  // tRPC utils for manual API calls
  const utils = api.useUtils();

  const handleAdvancedParse = async () => {
    if (!parseText.trim()) return;
    
    setIsLoading(true);
    try {
      const atoms = await utils.calculations.parseXyz.fetch({ text: parseText });
      onAtomsAChange(atoms);
      setParseText('');
    } catch (error) {
      console.error('Advanced parse failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnalyzeA = async () => {
    if (atomsA.length === 0) return;
    
    setIsLoading(true);
    try {
      const result = await utils.calculations.analyzeStructure.fetch({ atoms: atomsA });
      setAnalysisResult({ table: 'A', ...result });
    } catch (error) {
      console.error('Analysis failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnalyzeB = async () => {
    if (atomsB.length === 0) return;
    
    setIsLoading(true);
    try {
      const result = await utils.calculations.analyzeStructure.fetch({ atoms: atomsB });
      setAnalysisResult({ table: 'B', ...result });
    } catch (error) {
      console.error('Analysis failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportPDB = async (atoms: Atom[], tableName: string) => {
    if (atoms.length === 0) return;
    
    setIsLoading(true);
    try {
      const result = await utils.calculations.convertFormat.fetch({
        atoms,
        targetFormat: 'pdb',
      });
      
      // ファイルダウンロード
      const blob = new Blob([result.content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `atoms_${tableName.toLowerCase()}.pdb`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('PDB export failed:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isExpanded) {
    return (
      <div className="mb-4">
        <div className="flex items-center gap-2 mb-2">
          <PythonStatus />
          <button
            onClick={() => setIsExpanded(true)}
            className="text-sm text-blue-600 hover:text-blue-800 underline"
          >
            拡張機能を表示
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mb-4 p-4 border rounded-lg bg-gray-50">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold text-gray-800">Python API 拡張機能</h3>
        <button
          onClick={() => setIsExpanded(false)}
          className="text-sm text-gray-600 hover:text-gray-800"
        >
          ✕
        </button>
      </div>

      <PythonStatus />

      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* 高度なXYZ解析 */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">
            高度なXYZ解析 (Python)
          </label>
          <textarea
            value={parseText}
            onChange={(e) => setParseText(e.target.value)}
            className="w-full h-20 p-2 border rounded text-sm font-mono"
            placeholder="XYZ座標データを貼り付け..."
          />
          <button
            onClick={handleAdvancedParse}
            disabled={!parseText.trim() || isLoading}
            className="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
          >
            {isLoading ? '解析中...' : 'Python解析実行'}
          </button>
        </div>

        {/* 分子構造解析 */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">
            分子構造解析 (ASE)
          </label>
          <div className="space-x-2">
            <button
              onClick={handleAnalyzeA}
              disabled={atomsA.length === 0 || isLoading}
              className="px-3 py-1 text-sm bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
            >
              テーブルA解析
            </button>
            <button
              onClick={handleAnalyzeB}
              disabled={atomsB.length === 0 || isLoading}
              className="px-3 py-1 text-sm bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
            >
              テーブルB解析
            </button>
          </div>
        </div>

        {/* ファイル出力 */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-700">
            PDBファイル出力 (Python)
          </label>
          <div className="space-x-2">
            <button
              onClick={() => handleExportPDB(atomsA, 'A')}
              disabled={atomsA.length === 0 || isLoading}
              className="px-3 py-1 text-sm bg-purple-600 text-white rounded hover:bg-purple-700 disabled:opacity-50"
            >
              A→PDB出力
            </button>
            <button
              onClick={() => handleExportPDB(atomsB, 'B')}
              disabled={atomsB.length === 0 || isLoading}
              className="px-3 py-1 text-sm bg-purple-600 text-white rounded hover:bg-purple-700 disabled:opacity-50"
            >
              B→PDB出力
            </button>
          </div>
        </div>

        {/* 解析結果表示 */}
        {analysisResult && (
          <div className="md:col-span-2 p-3 bg-white border rounded">
            <h4 className="font-medium text-gray-800 mb-2">
              分子解析結果 (テーブル {analysisResult.table})
            </h4>
            <div className="text-sm space-y-1">
              <div>原子数: {analysisResult.numAtoms}</div>
              {analysisResult.chemicalFormula && (
                <div>化学式: {analysisResult.chemicalFormula}</div>
              )}
              {analysisResult.totalMass && (
                <div>分子量: {analysisResult.totalMass.toFixed(3)} u</div>
              )}
              {analysisResult.centerOfMass && (
                <div>
                  重心: ({analysisResult.centerOfMass.map((x: number) => x.toFixed(3)).join(', ')})
                </div>
              )}
              {analysisResult.composition && (
                <div>
                  組成: {Object.entries(analysisResult.composition).map(([elem, count]) => 
                    `${elem}${count}`
                  ).join(' ')}
                </div>
              )}
              {analysisResult.error && (
                <div className="text-orange-600">注意: {analysisResult.error}</div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}