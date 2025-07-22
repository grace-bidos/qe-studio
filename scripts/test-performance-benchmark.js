#!/usr/bin/env node
/**
 * Issue #8: パフォーマンスベンチマークテスト
 * 大規模データでの性能測定・最適化検証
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

// 大規模分子データ生成
function generateLargeMolecularDataset(atomCount, seed = 42) {\n  // 疑似乱数生成（再現可能）\n  let rng = seed;\n  const random = () => {\n    rng = (rng * 9301 + 49297) % 233280;\n    return rng / 233280;\n  };\n  \n  const elements = ['C', 'N', 'O', 'S', 'P', 'H', 'F', 'Cl', 'Br', 'I'];\n  const weights = [0.3, 0.15, 0.15, 0.05, 0.03, 0.25, 0.02, 0.02, 0.02, 0.01];\n  \n  function selectElement() {\n    const r = random();\n    let cumulative = 0;\n    for (let i = 0; i < elements.length; i++) {\n      cumulative += weights[i];\n      if (r < cumulative) return elements[i];\n    }\n    return 'C'; // フォールバック\n  }\n  \n  const atoms = [];\n  \n  for (let i = 0; i < atomCount; i++) {\n    // 大きな球状分布を模擬\n    const radius = 5 + random() * 45; // 5-50Åの範囲\n    const theta = random() * 2 * Math.PI;\n    const phi = Math.acos(2 * random() - 1);\n    \n    const x = radius * Math.sin(phi) * Math.cos(theta);\n    const y = radius * Math.sin(phi) * Math.sin(theta);\n    const z = radius * Math.cos(phi);\n    \n    atoms.push({\n      symbol: selectElement(),\n      x: x,\n      y: y,\n      z: z,\n      f1: '',\n      f2: '',\n      f3: ''\n    });\n  }\n  \n  return atoms;\n}\n\n// タンパク質様構造生成（より現実的）\nfunction generateProteinLikeStructure(residueCount) {\n  const atoms = [];\n  const aminoAcids = ['ALA', 'VAL', 'LEU', 'ILE', 'PHE', 'TRP', 'TYR', 'ASP', 'HIS', 'ARG', 'LYS', 'SER', 'THR', 'CYS', 'MET', 'ASN', 'GLN', 'GLY', 'PRO', 'GLU'];\n  \n  for (let res = 0; res < residueCount; res++) {\n    // 主鎖原子 (N, CA, C, O)\n    const baseX = res * 3.8; // 残基間距離\n    const baseY = Math.sin(res * 0.5) * 2; // ヘリックス風\n    const baseZ = Math.cos(res * 0.5) * 2;\n    \n    // N原子\n    atoms.push({\n      symbol: 'N',\n      x: baseX,\n      y: baseY,\n      z: baseZ,\n      f1: '', f2: '', f3: ''\n    });\n    \n    // CA原子\n    atoms.push({\n      symbol: 'C',\n      x: baseX + 1.458,\n      y: baseY,\n      z: baseZ,\n      f1: '', f2: '', f3: ''\n    });\n    \n    // C原子\n    atoms.push({\n      symbol: 'C',\n      x: baseX + 2.009,\n      y: baseY + 1.430,\n      z: baseZ,\n      f1: '', f2: '', f3: ''\n    });\n    \n    // O原子\n    atoms.push({\n      symbol: 'O',\n      x: baseX + 1.325,\n      y: baseY + 2.454,\n      z: baseZ,\n      f1: '', f2: '', f3: ''\n    });\n    \n    // 側鎖原子（簡略化）\n    if (res % 3 !== 0) { // 全残基に側鎖を付けるとデータが大きくなりすぎるため\n      atoms.push({\n        symbol: 'C',\n        x: baseX + 2.009,\n        y: baseY - 0.664,\n        z: baseZ + 1.272,\n        f1: '', f2: '', f3: ''\n      });\n    }\n  }\n  \n  return atoms;\n}\n\n// メモリ使用量測定\nfunction measureMemoryUsage() {\n  if (typeof process !== 'undefined' && process.memoryUsage) {\n    return process.memoryUsage();\n  }\n  return null;\n}\n\n// パフォーマンステストケース\nconst performanceTestCases = [\n  {\n    name: \"Small Scale (10 atoms)\",\n    atomCount: 10,\n    iterations: 100,\n    referenceRatio: 0.5,\n    targetRatio: 0.5\n  },\n  {\n    name: \"Medium Scale (100 atoms)\",\n    atomCount: 100,\n    iterations: 50,\n    referenceRatio: 0.5,\n    targetRatio: 0.5\n  },\n  {\n    name: \"Large Scale (1000 atoms)\",\n    atomCount: 1000,\n    iterations: 10,\n    referenceRatio: 0.3,\n    targetRatio: 0.7\n  },\n  {\n    name: \"Very Large Scale (5000 atoms)\",\n    atomCount: 5000,\n    iterations: 3,\n    referenceRatio: 0.2,\n    targetRatio: 0.8\n  },\n  {\n    name: \"Protein-like Structure (500 residues)\",\n    proteinResidues: 500,\n    iterations: 5,\n    referenceRatio: 0.1,\n    targetRatio: 0.9\n  }\n];\n\n// アルゴリズム比較テスト\nconst algorithmComparisonTests = [\n  {\n    name: \"Algorithm Comparison (100 atoms)\",\n    atomCount: 100,\n    algorithms: [\"translation\", \"rmsd\", \"kabsch\"],\n    iterations: 20\n  },\n  {\n    name: \"Algorithm Comparison (1000 atoms)\",\n    atomCount: 1000,\n    algorithms: [\"translation\", \"rmsd\", \"kabsch\"],\n    iterations: 5\n  }\n];\n\n// 統計計算\nfunction calculateStatistics(values) {\n  if (values.length === 0) return null;\n  \n  const sorted = [...values].sort((a, b) => a - b);\n  const mean = values.reduce((a, b) => a + b, 0) / values.length;\n  const median = sorted[Math.floor(sorted.length / 2)];\n  const min = sorted[0];\n  const max = sorted[sorted.length - 1];\n  \n  // 標準偏差\n  const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;\n  const stdDev = Math.sqrt(variance);\n  \n  return { mean, median, min, max, stdDev, count: values.length };\n}\n\n// メインベンチマーク実行\nasync function runPerformanceBenchmark() {\n  console.log('⚡ Issue #8: パフォーマンスベンチマークテスト開始\\n');\n  \n  const benchmarkResults = {\n    timestamp: new Date().toISOString(),\n    system: {\n      platform: typeof process !== 'undefined' ? process.platform : 'browser',\n      nodeVersion: typeof process !== 'undefined' ? process.version : 'N/A'\n    },\n    summary: {\n      totalTests: 0,\n      completed: 0,\n      failed: 0\n    },\n    scaleTests: [],\n    algorithmComparison: [],\n    memoryProfile: [],\n    performance: {\n      typescript: [],\n      python: []\n    }\n  };\n  \n  // Python APIの健康チェック\n  console.log('🔍 Python API Health Check...');\n  let pythonAvailable = false;\n  try {\n    const response = await fetch(`${PYTHON_API_URL}/`);\n    if (response.ok) {\n      console.log('✅ Python API OK');\n      pythonAvailable = true;\n    }\n  } catch (error) {\n    console.log(`❌ Python API Error: ${error.message}`);\n    console.log('⚠️  TypeScript実装のみでベンチマーク実行\\n');\n  }\n  \n  // スケールテスト\n  console.log('📈 スケーラビリティテスト:');\n  for (const testCase of performanceTestCases) {\n    benchmarkResults.summary.totalTests++;\n    console.log(`\\n🔬 ${testCase.name}`);\n    \n    try {\n      // データ生成\n      let referenceAtoms, targetAtoms;\n      if (testCase.proteinResidues) {\n        console.log(`   🧬 タンパク質様構造生成: ${testCase.proteinResidues}残基`);\n        const proteinStructure = generateProteinLikeStructure(testCase.proteinResidues);\n        const refCount = Math.floor(proteinStructure.length * testCase.referenceRatio);\n        referenceAtoms = proteinStructure.slice(0, refCount);\n        targetAtoms = proteinStructure;\n      } else {\n        console.log(`   🔬 大規模データ生成: ${testCase.atomCount}原子`);\n        referenceAtoms = generateLargeMolecularDataset(Math.floor(testCase.atomCount * testCase.referenceRatio), 42);\n        targetAtoms = generateLargeMolecularDataset(Math.floor(testCase.atomCount * testCase.targetRatio), 84);\n      }\n      \n      console.log(`   📊 参照: ${referenceAtoms.length}原子, ターゲット: ${targetAtoms.length}原子`);\n      \n      const referenceIndices = Array.from({length: Math.min(10, referenceAtoms.length)}, (_, i) => i);\n      const targetIndices = [0];\n      \n      // メモリ使用量記録\n      const memBefore = measureMemoryUsage();\n      \n      // TypeScript性能測定\n      const tsTimes = [];\n      console.log(`   ⚡ TypeScript測定 (${testCase.iterations}回反復)...`);\n      \n      for (let i = 0; i < testCase.iterations; i++) {\n        const start = performance.now();\n        const result = fallbackAlignStructures(\n          referenceAtoms,\n          targetAtoms,\n          referenceIndices,\n          targetIndices,\n          \"translation\"\n        );\n        const end = performance.now();\n        tsTimes.push(end - start);\n        \n        if (i === 0) {\n          console.log(`      初回実行: ${(end - start).toFixed(3)}ms, 結果: ${result.alignedAtoms.length}原子`);\n        }\n      }\n      \n      const tsStats = calculateStatistics(tsTimes);\n      console.log(`   📈 TypeScript統計: 平均 ${tsStats.mean.toFixed(3)}ms, 中央値 ${tsStats.median.toFixed(3)}ms`);\n      console.log(`      最小 ${tsStats.min.toFixed(3)}ms, 最大 ${tsStats.max.toFixed(3)}ms, 標準偏差 ${tsStats.stdDev.toFixed(3)}ms`);\n      \n      let testResult = {\n        testName: testCase.name,\n        atomCounts: {\n          reference: referenceAtoms.length,\n          target: targetAtoms.length,\n          total: referenceAtoms.length + targetAtoms.length\n        },\n        iterations: testCase.iterations,\n        typescript: tsStats\n      };\n      \n      // Python性能測定（利用可能な場合）\n      if (pythonAvailable) {\n        try {\n          const pyTimes = [];\n          console.log(`   ⚡ Python測定 (${Math.min(testCase.iterations, 10)}回反復)...`);\n          \n          const pyIterations = Math.min(testCase.iterations, 10); // Python測定は回数制限\n          for (let i = 0; i < pyIterations; i++) {\n            const start = performance.now();\n            const result = await pythonAlignStructures(\n              referenceAtoms,\n              targetAtoms,\n              referenceIndices,\n              targetIndices,\n              \"translation\"\n            );\n            const end = performance.now();\n            pyTimes.push(end - start);\n            \n            if (i === 0) {\n              console.log(`      初回実行: ${(end - start).toFixed(3)}ms, RMSD: ${result.alignmentInfo.rmsd?.toFixed(6) || 'N/A'}`);\n            }\n          }\n          \n          const pyStats = calculateStatistics(pyTimes);\n          console.log(`   📈 Python統計: 平均 ${pyStats.mean.toFixed(3)}ms, 中央値 ${pyStats.median.toFixed(3)}ms`);\n          \n          // 性能比較\n          const speedRatio = pyStats.mean / tsStats.mean;\n          console.log(`   🏆 性能比: Python/TypeScript = ${speedRatio.toFixed(2)}x`);\n          \n          testResult.python = pyStats;\n          testResult.performance = {\n            speedRatio: speedRatio,\n            pythonFaster: speedRatio < 1\n          };\n          \n        } catch (error) {\n          console.log(`   ⚠️  Python測定エラー: ${error.message}`);\n          testResult.python = { error: error.message };\n        }\n      }\n      \n      // メモリ使用量記録\n      const memAfter = measureMemoryUsage();\n      if (memBefore && memAfter) {\n        const memoryDelta = {\n          heapUsed: memAfter.heapUsed - memBefore.heapUsed,\n          heapTotal: memAfter.heapTotal - memBefore.heapTotal,\n          external: memAfter.external - memBefore.external\n        };\n        testResult.memory = memoryDelta;\n        console.log(`   💾 メモリ増加: Heap ${(memoryDelta.heapUsed / 1024 / 1024).toFixed(2)}MB`);\n      }\n      \n      benchmarkResults.scaleTests.push(testResult);\n      benchmarkResults.summary.completed++;\n      \n    } catch (error) {\n      console.log(`   ❌ ベンチマークエラー: ${error.message}`);\n      benchmarkResults.summary.failed++;\n      benchmarkResults.scaleTests.push({\n        testName: testCase.name,\n        error: error.message\n      });\n    }\n  }\n  \n  // アルゴリズム比較テスト\n  console.log('\\n\\n🧮 アルゴリズム比較テスト:');\n  for (const testCase of algorithmComparisonTests) {\n    console.log(`\\n🔬 ${testCase.name}`);\n    \n    const referenceAtoms = generateLargeMolecularDataset(testCase.atomCount, 42);\n    const targetAtoms = generateLargeMolecularDataset(testCase.atomCount, 84);\n    const referenceIndices = Array.from({length: Math.min(10, referenceAtoms.length)}, (_, i) => i);\n    const targetIndices = [0];\n    \n    const algorithmResults = {\n      testName: testCase.name,\n      atomCount: testCase.atomCount,\n      algorithms: {}\n    };\n    \n    for (const algorithm of testCase.algorithms) {\n      console.log(`   ⚡ ${algorithm}アルゴリズム測定...`);\n      \n      try {\n        const times = [];\n        \n        for (let i = 0; i < testCase.iterations; i++) {\n          const start = performance.now();\n          const result = fallbackAlignStructures(\n            referenceAtoms,\n            targetAtoms,\n            referenceIndices,\n            targetIndices,\n            algorithm\n          );\n          const end = performance.now();\n          times.push(end - start);\n        }\n        \n        const stats = calculateStatistics(times);\n        console.log(`      平均: ${stats.mean.toFixed(3)}ms, 中央値: ${stats.median.toFixed(3)}ms`);\n        \n        algorithmResults.algorithms[algorithm] = stats;\n        \n      } catch (error) {\n        console.log(`      ❌ ${algorithm}エラー: ${error.message}`);\n        algorithmResults.algorithms[algorithm] = { error: error.message };\n      }\n    }\n    \n    benchmarkResults.algorithmComparison.push(algorithmResults);\n  }\n  \n  // 結果サマリー\n  console.log('\\n\\n📊 パフォーマンスベンチマーク結果サマリー:');\n  console.log(`   総テスト数: ${benchmarkResults.summary.totalTests}`);\n  console.log(`   完了: ${benchmarkResults.summary.completed}`);\n  console.log(`   失敗: ${benchmarkResults.summary.failed}`);\n  \n  // スケーラビリティ分析\n  const successfulScaleTests = benchmarkResults.scaleTests.filter(t => !t.error);\n  if (successfulScaleTests.length > 0) {\n    console.log('\\n⚡ スケーラビリティ分析:');\n    \n    successfulScaleTests.forEach(test => {\n      const atomsPerMs = test.atomCounts.total / test.typescript.mean;\n      console.log(`   ${test.testName}: ${atomsPerMs.toFixed(0)} atoms/ms`);\n    });\n    \n    // TypeScript vs Python比較\n    const pythonTests = successfulScaleTests.filter(t => t.python && !t.python.error);\n    if (pythonTests.length > 0) {\n      console.log('\\n🏆 TypeScript vs Python性能比較:');\n      pythonTests.forEach(test => {\n        console.log(`   ${test.testName}: ${test.performance.speedRatio.toFixed(2)}x (${test.performance.pythonFaster ? 'Python' : 'TypeScript'}が高速)`);\n      });\n    }\n  }\n  \n  // 結果ファイル保存\n  const resultsFile = path.join(TEST_RESULTS_DIR, `performance-benchmark-results-${Date.now()}.json`);\n  fs.writeFileSync(resultsFile, JSON.stringify(benchmarkResults, null, 2));\n  console.log(`\\n💾 詳細結果保存: ${resultsFile}`);\n  \n  return benchmarkResults;\n}\n\n// メイン実行\nif (import.meta.url === `file://${process.argv[1]}`) {\n  runPerformanceBenchmark()\n    .then((results) => {\n      process.exit(results.summary.failed > 0 ? 1 : 0);\n    })\n    .catch((error) => {\n      console.error('Fatal Benchmark Error:', error);\n      process.exit(1);\n    });\n}\n\nexport { runPerformanceBenchmark, performanceTestCases, algorithmComparisonTests };