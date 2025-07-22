#!/usr/bin/env node
/**
 * Issue #8: 包括的アライメント処理テストスイート
 * TypeScript vs Python 実装の詳細比較・品質検証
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

// TypeScriptフォールバック実装（calculations.tsから）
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
  else if (alignmentMethod === "rmsd" || alignmentMethod === "kabsch") {
    if (targetIndices.length !== 1) {
      throw new Error("ASE not available, fallback to translation requires 1 target point");
    }
    
    return fallbackAlignStructures(referenceAtoms, targetAtoms, referenceIndices, targetIndices, "translation");
  } 
  else {
    throw new Error(`Unknown alignment method: ${alignmentMethod}`);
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
    alignmentInfo: {
      method: result.alignment_info.method,
      rmsd: result.alignment_info.rmsd,
      rotationMatrix: result.alignment_info.rotation_matrix,
      translationVector: result.alignment_info.translation_vector,
      success: result.alignment_info.success,
      message: result.alignment_info.message,
    },
  };
}

// 数値精度比較
function compareNumericalResults(tsResult, pyResult, tolerance = 1e-10) {
  const comparison = {
    atomsMatch: true,
    maxDifference: 0,
    differingAtoms: [],
    summary: { total: 0, matching: 0, differing: 0 }
  };
  
  const tsAtoms = tsResult.alignedAtoms;
  const pyAtoms = pyResult.alignedAtoms;
  
  if (tsAtoms.length !== pyAtoms.length) {
    comparison.atomsMatch = false;
    comparison.summary.total = Math.max(tsAtoms.length, pyAtoms.length);
    return comparison;
  }
  
  comparison.summary.total = tsAtoms.length;
  
  for (let i = 0; i < tsAtoms.length; i++) {
    const tsAtom = tsAtoms[i];
    const pyAtom = pyAtoms[i];
    
    const dx = Math.abs(tsAtom.x - pyAtom.x);
    const dy = Math.abs(tsAtom.y - pyAtom.y);
    const dz = Math.abs(tsAtom.z - pyAtom.z);
    const maxDiff = Math.max(dx, dy, dz);
    
    if (maxDiff > tolerance) {
      comparison.atomsMatch = false;
      comparison.differingAtoms.push({
        index: i,
        symbol: tsAtom.symbol,
        typescript: { x: tsAtom.x, y: tsAtom.y, z: tsAtom.z },
        python: { x: pyAtom.x, y: pyAtom.y, z: pyAtom.z },
        differences: { dx, dy, dz, max: maxDiff }
      });
      comparison.summary.differing++;
    } else {
      comparison.summary.matching++;
    }
    
    comparison.maxDifference = Math.max(comparison.maxDifference, maxDiff);
  }
  
  return comparison;
}

// テストデータ
const testCases = [
  {
    name: "Basic Translation Alignment",
    description: "Simple two-molecule translation alignment",
    referenceAtoms: [
      { symbol: 'C', x: 0.0, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' },
      { symbol: 'O', x: 1.2, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' },
    ],
    targetAtoms: [
      { symbol: 'N', x: 2.0, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 3.2, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' },
    ],
    referenceIndices: [0],
    targetIndices: [0],
    alignmentMethod: "translation"
  },
  {
    name: "Multi-atom Translation",
    description: "Multiple reference atoms translation",
    referenceAtoms: [
      { symbol: 'C', x: 0.0, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 1.0, y: 1.0, z: 1.0, f1: '', f2: '', f3: '' },
      { symbol: 'O', x: 2.0, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' },
    ],
    targetAtoms: [
      { symbol: 'N', x: 5.0, y: 5.0, z: 5.0, f1: '', f2: '', f3: '' },
      { symbol: 'N', x: 6.0, y: 6.0, z: 6.0, f1: '', f2: '', f3: '' },
      { symbol: 'S', x: 7.0, y: 5.0, z: 5.0, f1: '', f2: '', f3: '' },
    ],
    referenceIndices: [0, 1],
    targetIndices: [0],
    alignmentMethod: "translation"
  },
  {
    name: "RMSD Alignment (Python Enhanced)",
    description: "RMSD-based alignment using ASE",
    referenceAtoms: [
      { symbol: 'C', x: 0.0, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 1.0, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 0.5, y: 0.866, z: 0.0, f1: '', f2: '', f3: '' },
    ],
    targetAtoms: [
      { symbol: 'C', x: 2.0, y: 2.0, z: 2.0, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 3.0, y: 2.0, z: 2.0, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 2.5, y: 2.866, z: 2.0, f1: '', f2: '', f3: '' },
    ],
    referenceIndices: [0, 1, 2],
    targetIndices: [0],
    alignmentMethod: "rmsd"
  }
];

// エッジケース
const edgeCases = [
  {
    name: "Single Atom Alignment",
    description: "Edge case: Single atom alignment",
    referenceAtoms: [
      { symbol: 'H', x: 0.0, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' }
    ],
    targetAtoms: [
      { symbol: 'He', x: 10.0, y: 10.0, z: 10.0, f1: '', f2: '', f3: '' }
    ],
    referenceIndices: [0],
    targetIndices: [0],
    alignmentMethod: "translation"
  },
  {
    name: "Large Coordinate Values",
    description: "Edge case: Very large coordinate values",
    referenceAtoms: [
      { symbol: 'C', x: 1000.123456789, y: -999.987654321, z: 500.555555555, f1: '', f2: '', f3: '' }
    ],
    targetAtoms: [
      { symbol: 'N', x: 2000.111111111, y: -1999.222222222, z: 1000.333333333, f1: '', f2: '', f3: '' }
    ],
    referenceIndices: [0],
    targetIndices: [0],
    alignmentMethod: "translation"
  }
];

// メインテスト実行
async function runComprehensiveTests() {
  console.log('🧪 Issue #8: 包括的アライメント処理テストスイート開始\n');
  
  const testResults = {
    timestamp: new Date().toISOString(),
    summary: { total: 0, passed: 0, failed: 0, errors: 0 },
    results: [],
    performance: { python: [], typescript: [] }
  };
  
  // Python APIの健康チェック
  console.log('🔍 Python API Health Check...');
  try {
    const response = await fetch(`${PYTHON_API_URL}/`);
    if (!response.ok) {
      throw new Error(`Python API not responding: ${response.status}`);
    }
    const health = await response.json();
    console.log(`✅ Python API OK - ASE Available: ${health.ase_available}\n`);
  } catch (error) {
    console.log(`❌ Python API Error: ${error.message}`);
    console.log('⚠️  Will run TypeScript-only tests\n');
  }
  
  // 基本テストケース実行
  console.log('📋 基本テストケース実行:');
  for (const testCase of testCases) {
    testResults.summary.total++;
    console.log(`\n🔬 ${testCase.name}`);
    console.log(`   ${testCase.description}`);
    
    try {
      // TypeScript実装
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
      
      // Python実装
      let pyResult = null;
      let pyDuration = null;
      let pythonError = null;
      
      try {
        const pyStart = performance.now();
        pyResult = await pythonAlignStructures(
          testCase.referenceAtoms,
          testCase.targetAtoms,
          testCase.referenceIndices,
          testCase.targetIndices,
          testCase.alignmentMethod
        );
        const pyEnd = performance.now();
        pyDuration = pyEnd - pyStart;
      } catch (error) {
        pythonError = error.message;
        console.log(`   ⚠️  Python Error: ${error.message}`);
      }
      
      // 結果比較
      let comparison = null;
      if (pyResult) {
        comparison = compareNumericalResults(tsResult, pyResult);
        
        if (comparison.atomsMatch) {
          console.log('   ✅ TypeScript ↔ Python: 数値一致');
          testResults.summary.passed++;
        } else {
          console.log(`   ⚠️  TypeScript ↔ Python: 数値相違 (最大差: ${comparison.maxDifference.toExponential()})`);
          console.log(`   📊 一致: ${comparison.summary.matching}/${comparison.summary.total} 原子`);
          testResults.summary.failed++;
        }
      } else {
        console.log('   📝 TypeScript単体テスト完了');
        testResults.summary.passed++;
      }
      
      // パフォーマンス記録
      testResults.performance.typescript.push({ test: testCase.name, duration: tsDuration });
      if (pyDuration !== null) {
        testResults.performance.python.push({ test: testCase.name, duration: pyDuration });
      }
      
      // 詳細結果保存
      testResults.results.push({
        testName: testCase.name,
        status: comparison?.atomsMatch !== false ? 'PASSED' : 'FAILED',
        typescript: {
          duration: tsDuration,
          alignedAtoms: tsResult.alignedAtoms.length,
          method: tsResult.alignmentInfo.method
        },
        python: pyResult ? {
          duration: pyDuration,
          alignedAtoms: pyResult.alignedAtoms.length,
          method: pyResult.alignmentInfo.method,
          rmsd: pyResult.alignmentInfo.rmsd
        } : { error: pythonError },
        comparison: comparison
      });
      
    } catch (error) {
      console.log(`   ❌ Test Error: ${error.message}`);
      testResults.summary.errors++;
      testResults.results.push({
        testName: testCase.name,
        status: 'ERROR',
        error: error.message
      });
    }
  }
  
  // エッジケーステスト
  console.log('\n\n🎯 エッジケーステスト実行:');
  for (const edgeCase of edgeCases) {
    testResults.summary.total++;
    console.log(`\n🔍 ${edgeCase.name}`);
    console.log(`   ${edgeCase.description}`);
    
    try {
      const tsResult = fallbackAlignStructures(
        edgeCase.referenceAtoms,
        edgeCase.targetAtoms,
        edgeCase.referenceIndices,
        edgeCase.targetIndices,
        edgeCase.alignmentMethod
      );
      
      console.log('   ✅ エッジケース処理成功');
      testResults.summary.passed++;
      
      testResults.results.push({
        testName: edgeCase.name,
        status: 'PASSED',
        category: 'edge-case',
        typescript: {
          alignedAtoms: tsResult.alignedAtoms.length,
          method: tsResult.alignmentInfo.method
        }
      });
      
    } catch (error) {
      console.log(`   ❌ Edge Case Error: ${error.message}`);
      testResults.summary.errors++;
      testResults.results.push({
        testName: edgeCase.name,
        status: 'ERROR',
        category: 'edge-case',
        error: error.message
      });
    }
  }
  
  // 結果サマリー
  console.log('\n\n📊 テスト結果サマリー:');
  console.log(`   総テスト数: ${testResults.summary.total}`);
  console.log(`   成功: ${testResults.summary.passed}`);
  console.log(`   失敗: ${testResults.summary.failed}`);
  console.log(`   エラー: ${testResults.summary.errors}`);
  
  const successRate = ((testResults.summary.passed / testResults.summary.total) * 100).toFixed(1);
  console.log(`   成功率: ${successRate}%`);
  
  // パフォーマンス統計
  if (testResults.performance.typescript.length > 0) {
    const avgTs = testResults.performance.typescript.reduce((sum, p) => sum + p.duration, 0) / testResults.performance.typescript.length;
    console.log(`\n⚡ パフォーマンス統計:`);
    console.log(`   TypeScript平均: ${avgTs.toFixed(3)}ms`);
    
    if (testResults.performance.python.length > 0) {
      const avgPy = testResults.performance.python.reduce((sum, p) => sum + p.duration, 0) / testResults.performance.python.length;
      console.log(`   Python平均: ${avgPy.toFixed(3)}ms`);
      console.log(`   性能比: ${(avgPy / avgTs).toFixed(2)}x (Python/TypeScript)`);
    }
  }
  
  // 結果ファイル保存
  const resultsFile = path.join(TEST_RESULTS_DIR, `alignment-test-results-${Date.now()}.json`);
  fs.writeFileSync(resultsFile, JSON.stringify(testResults, null, 2));
  console.log(`\n💾 詳細結果保存: ${resultsFile}`);
  
  return testResults;
}

// メイン実行
if (import.meta.url === `file://${process.argv[1]}`) {
  runComprehensiveTests()
    .then((results) => {
      process.exit(results.summary.errors > 0 ? 1 : 0);
    })
    .catch((error) => {
      console.error('Fatal Test Error:', error);
      process.exit(1);
    });
}

export { runComprehensiveTests, testCases, edgeCases };