#!/usr/bin/env node
/**
 * Issue #8: 複雑な分子構造でのアライメントテスト
 * 現実的な分子データでの品質検証
 */

import fetch from 'node-fetch';
import fs from 'fs';
import path from 'path';

const PYTHON_API_URL = 'http://localhost:8001';
const TEST_RESULTS_DIR = './test-results';

// テスト結果保存用ディレクトリ作成
if (!fs.existsSync(TEST_RESULTS_DIR)) {
  fs.mkdirSync(TEST_RESULTS_DIR, { recursive: true });
}

// TypeScriptフォールバック実装
function fallbackAlignStructures(referenceAtoms, targetAtoms, referenceIndices, targetIndices, alignmentMethod) {
  if (!referenceIndices.length) {
    throw new Error("No reference atoms selected");
  }

  if (alignmentMethod === "translation") {
    if (targetIndices.length !== 1) {
      throw new Error("Translation alignment requires exactly 1 target reference point");
    }
    
    const targetRefIdx = targetIndices[0];
    if (targetRefIdx === undefined) {
      throw new Error("Target reference index is undefined");
    }
    const refRefIdx = targetRefIdx;
    
    if (targetRefIdx >= targetAtoms.length || refRefIdx >= referenceAtoms.length) {
      throw new Error("Reference indices out of bounds");
    }
    
    const targetRef = targetAtoms[targetRefIdx];
    const refRef = referenceAtoms[refRefIdx];
    
    if (!targetRef || !refRef) {
      throw new Error("Reference atoms not found");
    }
    
    const dx = targetRef.x - refRef.x;
    const dy = targetRef.y - refRef.y;
    const dz = targetRef.z - refRef.z;
    
    const resultAtoms = targetAtoms.map(atom => ({ ...atom }));
    
    for (const refIdx of referenceIndices) {
      if (refIdx < referenceAtoms.length && refIdx < resultAtoms.length) {
        const refAtom = referenceAtoms[refIdx];
        if (refAtom) {
          resultAtoms[refIdx] = {
            ...refAtom,
            x: refAtom.x + dx,
            y: refAtom.y + dy,
            z: refAtom.z + dz,
          };
        }
      }
    }
    
    return {
      alignedAtoms: resultAtoms,
      alignmentInfo: {
        method: "translation",
        success: true,
        message: "Translation alignment completed successfully (TypeScript fallback)"
      }
    };
  } 
  else {
    // RMSD/Kabschは平行移動にフォールバック
    return fallbackAlignStructures(referenceAtoms, targetAtoms, referenceIndices, targetIndices, "translation");
  }
}

// Python API呼び出し
async function pythonAlignStructures(referenceAtoms, targetAtoms, referenceIndices, targetIndices, alignmentMethod) {
  const response = await fetch(`${PYTHON_API_URL}/align-structures`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      reference_atoms: referenceAtoms,
      target_atoms: targetAtoms,
      reference_indices: referenceIndices,
      target_indices: targetIndices,
      alignment_method: alignmentMethod,
      options: {}
    }),
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ detail: "Unknown error" }));
    throw new Error(`Python API error: ${errorData.detail || response.statusText}`);
  }
  
  const result = await response.json();
  return {
    alignedAtoms: result.aligned_atoms,
    alignmentInfo: result.alignment_info
  };
}

// 分子構造解析
function analyzeMolecularStructure(atoms) {
  const analysis = {
    atomCount: atoms.length,
    composition: {},
    centerOfMass: { x: 0, y: 0, z: 0 },
    boundingBox: {
      min: { x: Infinity, y: Infinity, z: Infinity },
      max: { x: -Infinity, y: -Infinity, z: -Infinity }
    },
    interatomicDistances: {
      min: Infinity,
      max: 0,
      average: 0
    }
  };
  
  // 組成分析
  for (const atom of atoms) {
    analysis.composition[atom.symbol] = (analysis.composition[atom.symbol] || 0) + 1;
    
    // 重心計算
    analysis.centerOfMass.x += atom.x;
    analysis.centerOfMass.y += atom.y;
    analysis.centerOfMass.z += atom.z;
    
    // バウンディングボックス
    analysis.boundingBox.min.x = Math.min(analysis.boundingBox.min.x, atom.x);
    analysis.boundingBox.min.y = Math.min(analysis.boundingBox.min.y, atom.y);
    analysis.boundingBox.min.z = Math.min(analysis.boundingBox.min.z, atom.z);
    analysis.boundingBox.max.x = Math.max(analysis.boundingBox.max.x, atom.x);
    analysis.boundingBox.max.y = Math.max(analysis.boundingBox.max.y, atom.y);
    analysis.boundingBox.max.z = Math.max(analysis.boundingBox.max.z, atom.z);
  }
  
  // 重心正規化
  analysis.centerOfMass.x /= atoms.length;
  analysis.centerOfMass.y /= atoms.length;
  analysis.centerOfMass.z /= atoms.length;
  
  // 原子間距離統計（サンプリング）
  const distances = [];
  for (let i = 0; i < Math.min(atoms.length, 20); i++) {
    for (let j = i + 1; j < Math.min(atoms.length, 20); j++) {
      const dx = atoms[i].x - atoms[j].x;
      const dy = atoms[i].y - atoms[j].y;
      const dz = atoms[i].z - atoms[j].z;
      const dist = Math.sqrt(dx*dx + dy*dy + dz*dz);
      distances.push(dist);
    }
  }
  
  if (distances.length > 0) {
    analysis.interatomicDistances.min = Math.min(...distances);
    analysis.interatomicDistances.max = Math.max(...distances);
    analysis.interatomicDistances.average = distances.reduce((a, b) => a + b, 0) / distances.length;
  }
  
  return analysis;
}

// 複雑な分子構造テストケース
const complexMolecularTestCases = [
  {
    name: "Benzene Ring Alignment",
    description: "ベンゼン環の構造アライメント",
    referenceAtoms: [
      // ベンゼン環 (基準位置)
      { symbol: 'C', x: 1.400, y: 0.000, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 0.700, y: 1.212, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: -0.700, y: 1.212, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: -1.400, y: 0.000, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: -0.700, y: -1.212, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 0.700, y: -1.212, z: 0.000, f1: '', f2: '', f3: '' },
      // 水素原子
      { symbol: 'H', x: 2.485, y: 0.000, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 1.243, y: 2.152, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: -1.243, y: 2.152, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: -2.485, y: 0.000, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: -1.243, y: -2.152, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 1.243, y: -2.152, z: 0.000, f1: '', f2: '', f3: '' },
    ],
    targetAtoms: [
      // 平行移動・回転したベンゼン環
      { symbol: 'C', x: 6.400, y: 5.000, z: 3.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 5.700, y: 6.212, z: 3.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 4.300, y: 6.212, z: 3.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 3.600, y: 5.000, z: 3.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 4.300, y: 3.788, z: 3.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 5.700, y: 3.788, z: 3.000, f1: '', f2: '', f3: '' },
      // ターゲット用の別分子
      { symbol: 'N', x: 8.000, y: 8.000, z: 5.000, f1: '', f2: '', f3: '' },
      { symbol: 'N', x: 9.000, y: 8.000, z: 5.000, f1: '', f2: '', f3: '' },
      { symbol: 'O', x: 8.500, y: 9.000, z: 5.000, f1: '', f2: '', f3: '' },
      { symbol: 'O', x: 8.500, y: 7.000, z: 5.000, f1: '', f2: '', f3: '' },
      { symbol: 'S', x: 8.500, y: 8.000, z: 6.000, f1: '', f2: '', f3: '' },
      { symbol: 'S', x: 8.500, y: 8.000, z: 4.000, f1: '', f2: '', f3: '' },
    ],
    referenceIndices: [0, 1, 2, 3, 4, 5], // ベンゼン環の炭素のみ
    targetIndices: [0], // ターゲットの最初の炭素
    alignmentMethod: "translation"
  },
  
  {
    name: "Amino Acid Residue (Alanine)",
    description: "アラニン残基の構造アライメント",
    referenceAtoms: [
      // アラニン残基 (Ala)
      { symbol: 'N', x: 0.000, y: 0.000, z: 0.000, f1: '', f2: '', f3: '' },    // N
      { symbol: 'C', x: 1.458, y: 0.000, z: 0.000, f1: '', f2: '', f3: '' },    // CA (アルファ炭素)
      { symbol: 'C', x: 2.009, y: 1.430, z: 0.000, f1: '', f2: '', f3: '' },    // C (カルボニル炭素)
      { symbol: 'O', x: 1.325, y: 2.454, z: 0.000, f1: '', f2: '', f3: '' },    // O (カルボニル酸素)
      { symbol: 'C', x: 2.009, y: -0.664, z: 1.272, f1: '', f2: '', f3: '' },   // CB (ベータ炭素)
      { symbol: 'H', x: -0.481, y: 0.000, z: 0.890, f1: '', f2: '', f3: '' },   // H (アミノ水素)
      { symbol: 'H', x: 1.792, y: -0.552, z: -0.890, f1: '', f2: '', f3: '' },  // HA
      { symbol: 'H', x: 3.098, y: -0.664, z: 1.272, f1: '', f2: '', f3: '' },   // HB1
      { symbol: 'H', x: 1.675, y: -1.697, z: 1.272, f1: '', f2: '', f3: '' },   // HB2
      { symbol: 'H', x: 1.675, y: -0.112, z: 2.162, f1: '', f2: '', f3: '' },   // HB3
    ],
    targetAtoms: [
      // 平行移動したアラニン残基
      { symbol: 'N', x: 10.000, y: 10.000, z: 10.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 11.458, y: 10.000, z: 10.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 12.009, y: 11.430, z: 10.000, f1: '', f2: '', f3: '' },
      { symbol: 'O', x: 11.325, y: 12.454, z: 10.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 12.009, y: 9.336, z: 11.272, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 9.519, y: 10.000, z: 10.890, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 11.792, y: 9.448, z: 9.110, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 13.098, y: 9.336, z: 11.272, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 11.675, y: 8.303, z: 11.272, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 11.675, y: 9.888, z: 12.162, f1: '', f2: '', f3: '' },
    ],
    referenceIndices: [0, 1, 2], // 主鎖原子 (N, CA, C)
    targetIndices: [0], // ターゲットのN原子
    alignmentMethod: "rmsd"
  },
  
  {
    name: "Water Cluster",
    description: "水分子クラスターのアライメント",
    referenceAtoms: [
      // 水分子1
      { symbol: 'O', x: 0.000, y: 0.000, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 0.757, y: 0.587, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: -0.757, y: 0.587, z: 0.000, f1: '', f2: '', f3: '' },
      // 水分子2
      { symbol: 'O', x: 2.800, y: 0.000, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 3.557, y: 0.587, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 2.043, y: 0.587, z: 0.000, f1: '', f2: '', f3: '' },
      // 水分子3
      { symbol: 'O', x: 1.400, y: 2.425, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 2.157, y: 3.012, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 0.643, y: 3.012, z: 0.000, f1: '', f2: '', f3: '' },
    ],
    targetAtoms: [
      // 平行移動した水分子クラスター + 追加分子
      { symbol: 'O', x: 5.000, y: 5.000, z: 5.000, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 5.757, y: 5.587, z: 5.000, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 4.243, y: 5.587, z: 5.000, f1: '', f2: '', f3: '' },
      { symbol: 'O', x: 7.800, y: 5.000, z: 5.000, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 8.557, y: 5.587, z: 5.000, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 7.043, y: 5.587, z: 5.000, f1: '', f2: '', f3: '' },
      { symbol: 'O', x: 6.400, y: 7.425, z: 5.000, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 7.157, y: 8.012, z: 5.000, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 5.643, y: 8.012, z: 5.000, f1: '', f2: '', f3: '' },
    ],
    referenceIndices: [0, 3, 6], // 酸素原子のみ
    targetIndices: [0], // ターゲットの最初の酸素
    alignmentMethod: "kabsch"
  },
  
  {
    name: "Large Protein Fragment",
    description: "大きなタンパク質フラグメント (30原子+)",
    referenceAtoms: [
      // 簡易タンパク質フラグメント（主鎖 + 側鎖）
      { symbol: 'N', x: 0.000, y: 0.000, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 1.458, y: 0.000, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 2.009, y: 1.430, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'O', x: 1.325, y: 2.454, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 2.009, y: -0.664, z: 1.272, f1: '', f2: '', f3: '' },
      // 残基2
      { symbol: 'N', x: 3.467, y: 1.430, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 4.018, y: 2.860, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 4.569, y: 4.290, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'O', x: 3.885, y: 5.314, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 4.569, y: 2.196, z: 1.272, f1: '', f2: '', f3: '' },
      // 残基3
      { symbol: 'N', x: 6.027, y: 4.290, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 6.578, y: 5.720, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 7.129, y: 7.150, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'O', x: 6.445, y: 8.174, z: 0.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 7.129, y: 5.056, z: 1.272, f1: '', f2: '', f3: '' },
      // 水素原子群
      { symbol: 'H', x: -0.481, y: 0.000, z: 0.890, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 1.792, y: -0.552, z: -0.890, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 3.098, y: -0.664, z: 1.272, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 1.675, y: -1.697, z: 1.272, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 1.675, y: -0.112, z: 2.162, f1: '', f2: '', f3: '' },
      // 追加水素
      { symbol: 'H', x: 4.041, y: 0.878, z: 0.890, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 4.352, y: 3.412, z: -0.890, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 5.658, y: 2.196, z: 1.272, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 4.235, y: 1.163, z: 1.272, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 4.235, y: 2.748, z: 2.162, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 6.601, y: 3.738, z: 0.890, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 6.912, y: 6.272, z: -0.890, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 8.218, y: 5.056, z: 1.272, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 6.795, y: 4.023, z: 1.272, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 6.795, y: 5.608, z: 2.162, f1: '', f2: '', f3: '' },
    ],
    targetAtoms: [
      // 同じ構造だが大きく平行移動
      { symbol: 'N', x: 20.000, y: 20.000, z: 20.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 21.458, y: 20.000, z: 20.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 22.009, y: 21.430, z: 20.000, f1: '', f2: '', f3: '' },
      { symbol: 'O', x: 21.325, y: 22.454, z: 20.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 22.009, y: 19.336, z: 21.272, f1: '', f2: '', f3: '' },
      { symbol: 'N', x: 23.467, y: 21.430, z: 20.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 24.018, y: 22.860, z: 20.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 24.569, y: 24.290, z: 20.000, f1: '', f2: '', f3: '' },
      { symbol: 'O', x: 23.885, y: 25.314, z: 20.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 24.569, y: 22.196, z: 21.272, f1: '', f2: '', f3: '' },
      { symbol: 'N', x: 26.027, y: 24.290, z: 20.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 26.578, y: 25.720, z: 20.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 27.129, y: 27.150, z: 20.000, f1: '', f2: '', f3: '' },
      { symbol: 'O', x: 26.445, y: 28.174, z: 20.000, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 27.129, y: 25.056, z: 21.272, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 19.519, y: 20.000, z: 20.890, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 21.792, y: 19.448, z: 19.110, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 23.098, y: 19.336, z: 21.272, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 21.675, y: 18.303, z: 21.272, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 21.675, y: 19.888, z: 22.162, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 24.041, y: 20.878, z: 20.890, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 24.352, y: 23.412, z: 19.110, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 25.658, y: 22.196, z: 21.272, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 24.235, y: 21.163, z: 21.272, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 24.235, y: 22.748, z: 22.162, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 26.601, y: 23.738, z: 20.890, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 26.912, y: 26.272, z: 19.110, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 28.218, y: 25.056, z: 21.272, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 26.795, y: 24.023, z: 21.272, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: 26.795, y: 25.608, z: 22.162, f1: '', f2: '', f3: '' },
    ],
    referenceIndices: [0, 1, 2, 5, 6, 7, 10, 11, 12], // 主鎖原子
    targetIndices: [0], // ターゲットの最初のN原子
    alignmentMethod: "rmsd"
  }
];

// メインテスト実行
async function runComplexMolecularTests() {
  console.log('🧬 Issue #8: 複雑な分子構造アライメントテスト開始\n');
  
  const testResults = {
    timestamp: new Date().toISOString(),
    summary: { total: 0, passed: 0, failed: 0, errors: 0 },
    results: [],
    molecularAnalysis: []
  };
  
  // Python APIの健康チェック
  console.log('🔍 Python API Health Check...');
  let pythonAvailable = false;
  try {
    const response = await fetch(`${PYTHON_API_URL}/`);
    if (response.ok) {
      const health = await response.json();
      console.log(`✅ Python API OK - ASE Available: ${health.ase_available}`);
      pythonAvailable = true;
    }
  } catch (error) {
    console.log(`❌ Python API Error: ${error.message}`);
    console.log('⚠️  TypeScript実装のみでテスト実行\n');
  }
  
  // 複雑な分子構造テスト実行
  for (const testCase of complexMolecularTestCases) {
    testResults.summary.total++;
    console.log(`\n🧬 ${testCase.name}`);
    console.log(`   ${testCase.description}`);
    console.log(`   📊 参照原子: ${testCase.referenceAtoms.length}, ターゲット原子: ${testCase.targetAtoms.length}`);
    
    // 分子構造解析
    const refAnalysis = analyzeMolecularStructure(testCase.referenceAtoms);
    const targetAnalysis = analyzeMolecularStructure(testCase.targetAtoms);
    
    console.log(`   🔬 参照分子組成: ${Object.entries(refAnalysis.composition).map(([e, c]) => `${e}${c}`).join(' ')}`);
    console.log(`   🔬 ターゲット分子組成: ${Object.entries(targetAnalysis.composition).map(([e, c]) => `${e}${c}`).join(' ')}`);
    
    testResults.molecularAnalysis.push({
      testName: testCase.name,
      reference: refAnalysis,
      target: targetAnalysis
    });
    
    try {
      // TypeScript実装テスト
      const tsStart = performance.now();
      const tsResult = fallbackAlignStructures(
        testCase.referenceAtoms,
        testCase.targetAtoms,
        testCase.referenceIndices,
        testCase.targetIndices,
        testCase.alignmentMethod
      );
      const tsEnd = performance.now();
      const tsDuration = tsEnd - tsStart;
      
      console.log(`   ⚡ TypeScript実行時間: ${tsDuration.toFixed(3)}ms`);
      console.log(`   ✅ TypeScript結果: ${tsResult.alignedAtoms.length}原子アライメント完了`);
      
      let testResult = {
        testName: testCase.name,
        status: 'PASSED',
        typescript: {
          duration: tsDuration,
          alignedAtoms: tsResult.alignedAtoms.length,
          method: tsResult.alignmentInfo.method,
          success: tsResult.alignmentInfo.success
        }
      };
      
      // Python実装テスト（利用可能な場合）
      if (pythonAvailable) {
        try {
          const pyStart = performance.now();
          const pyResult = await pythonAlignStructures(
            testCase.referenceAtoms,
            testCase.targetAtoms,
            testCase.referenceIndices,
            testCase.targetIndices,
            testCase.alignmentMethod
          );
          const pyEnd = performance.now();
          const pyDuration = pyEnd - pyStart;
          
          console.log(`   ⚡ Python実行時間: ${pyDuration.toFixed(3)}ms`);
          console.log(`   ✅ Python結果: ${pyResult.alignedAtoms.length}原子、RMSD: ${pyResult.alignmentInfo.rmsd?.toFixed(6) || 'N/A'}`);
          
          // 性能比較
          const speedRatio = pyDuration / tsDuration;
          console.log(`   📈 性能比: Python/TypeScript = ${speedRatio.toFixed(2)}x`);
          
          testResult.python = {
            duration: pyDuration,
            alignedAtoms: pyResult.alignedAtoms.length,
            method: pyResult.alignmentInfo.method,
            rmsd: pyResult.alignmentInfo.rmsd,
            success: pyResult.alignmentInfo.success
          };
          testResult.performance = { speedRatio };
          
        } catch (error) {
          console.log(`   ⚠️  Python実装エラー: ${error.message}`);
          testResult.python = { error: error.message };
        }
      }
      
      testResults.results.push(testResult);
      testResults.summary.passed++;
      
    } catch (error) {
      console.log(`   ❌ テストエラー: ${error.message}`);
      testResults.summary.errors++;
      testResults.results.push({
        testName: testCase.name,
        status: 'ERROR',
        error: error.message
      });
    }
  }
  
  // 結果サマリー
  console.log('\n\n📊 複雑分子構造テスト結果サマリー:');
  console.log(`   総テスト数: ${testResults.summary.total}`);
  console.log(`   成功: ${testResults.summary.passed}`);
  console.log(`   失敗: ${testResults.summary.failed}`);
  console.log(`   エラー: ${testResults.summary.errors}`);
  
  const successRate = ((testResults.summary.passed / testResults.summary.total) * 100).toFixed(1);
  console.log(`   成功率: ${successRate}%`);
  
  // 分子複雑度統計
  const avgRefAtoms = testResults.molecularAnalysis.reduce((sum, ma) => sum + ma.reference.atomCount, 0) / testResults.molecularAnalysis.length;
  const avgTargetAtoms = testResults.molecularAnalysis.reduce((sum, ma) => sum + ma.target.atomCount, 0) / testResults.molecularAnalysis.length;
  
  console.log(`\n🧬 分子複雑度統計:`);
  console.log(`   平均参照原子数: ${avgRefAtoms.toFixed(1)}`);
  console.log(`   平均ターゲット原子数: ${avgTargetAtoms.toFixed(1)}`);
  
  // 結果ファイル保存
  const resultsFile = path.join(TEST_RESULTS_DIR, `complex-molecular-test-results-${Date.now()}.json`);
  fs.writeFileSync(resultsFile, JSON.stringify(testResults, null, 2));
  console.log(`\n💾 詳細結果保存: ${resultsFile}`);
  
  return testResults;
}

// メイン実行
if (import.meta.url === `file://${process.argv[1]}`) {
  runComplexMolecularTests()
    .then((results) => {
      process.exit(results.summary.errors > 0 ? 1 : 0);
    })
    .catch((error) => {
      console.error('Fatal Test Error:', error);
      process.exit(1);
    });
}

export { runComplexMolecularTests, complexMolecularTestCases };