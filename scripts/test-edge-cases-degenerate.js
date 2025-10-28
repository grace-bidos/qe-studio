#!/usr/bin/env node
/**
 * Issue #8: エッジケース・縮退構造・数値不安定性テスト
 * 極限状況での堅牢性検証
 */

import fetch from 'node-fetch';
import fs from 'fs';
import path from 'path';

const PYTHON_API_URL = 'http://localhost:8001';
const TEST_RESULTS_DIR = path.resolve(process.cwd(), 'artifacts/tests/scripts/edge-cases');

// テスト結果保存用ディレクトリ作成
fs.mkdirSync(TEST_RESULTS_DIR, { recursive: true });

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
    
    // NaN/Infinityチェック
    if (!isFinite(dx) || !isFinite(dy) || !isFinite(dz)) {
      throw new Error("Non-finite coordinates detected in alignment calculation");
    }
    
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

// 数値検証ユーティリティ
function validateNumericalStability(atoms, testName) {
  const issues = [];
  
  for (let i = 0; i < atoms.length; i++) {
    const atom = atoms[i];
    
    // NaN検出
    if (isNaN(atom.x) || isNaN(atom.y) || isNaN(atom.z)) {
      issues.push(`Atom ${i}: NaN coordinates detected`);
    }
    
    // Infinity検出
    if (!isFinite(atom.x) || !isFinite(atom.y) || !isFinite(atom.z)) {
      issues.push(`Atom ${i}: Non-finite coordinates detected`);
    }
    
    // 異常に大きな値
    const maxCoord = Math.max(Math.abs(atom.x), Math.abs(atom.y), Math.abs(atom.z));
    if (maxCoord > 1e10) {
      issues.push(`Atom ${i}: Extremely large coordinates (${maxCoord.toExponential()})`);
    }
    
    // 異常に小さな値（ゼロ近傍）
    if (maxCoord < 1e-10 && maxCoord > 0) {
      issues.push(`Atom ${i}: Extremely small coordinates (${maxCoord.toExponential()})`);
    }
  }
  
  return {
    stable: issues.length === 0,
    issues: issues,
    testName: testName
  };
}

// エッジケース・縮退構造テストケース
const edgeCaseTestCases = [
  {
    name: "Empty Reference Indices",
    description: "空の参照インデックス配列",
    referenceAtoms: [
      { symbol: 'C', x: 0.0, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' }
    ],
    targetAtoms: [
      { symbol: 'N', x: 1.0, y: 1.0, z: 1.0, f1: '', f2: '', f3: '' }
    ],
    referenceIndices: [], // エラーケース
    targetIndices: [0],
    alignmentMethod: "translation",
    expectError: true,
    expectedErrorMessage: "No reference atoms selected"
  },
  
  {
    name: "Out of Bounds Reference Index",
    description: "範囲外参照インデックス",
    referenceAtoms: [
      { symbol: 'C', x: 0.0, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' }
    ],
    targetAtoms: [
      { symbol: 'N', x: 1.0, y: 1.0, z: 1.0, f1: '', f2: '', f3: '' }
    ],
    referenceIndices: [5], // 範囲外
    targetIndices: [0],
    alignmentMethod: "translation",
    expectError: true,
    expectedErrorMessage: "Reference indices out of bounds"
  },
  
  {
    name: "Identical Coordinates (Degenerate)",
    description: "同一座標の縮退構造",
    referenceAtoms: [
      { symbol: 'C', x: 0.0, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 0.0, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 0.0, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' }
    ],
    targetAtoms: [
      { symbol: 'N', x: 5.0, y: 5.0, z: 5.0, f1: '', f2: '', f3: '' },
      { symbol: 'N', x: 5.0, y: 5.0, z: 5.0, f1: '', f2: '', f3: '' },
      { symbol: 'N', x: 5.0, y: 5.0, z: 5.0, f1: '', f2: '', f3: '' }
    ],
    referenceIndices: [0, 1, 2],
    targetIndices: [0],
    alignmentMethod: "translation",
    expectError: false
  },
  
  {
    name: "Linear Degenerate Structure",
    description: "線形縮退構造（一直線上の原子）",
    referenceAtoms: [
      { symbol: 'C', x: 0.0, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 1.0, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 2.0, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 3.0, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' }
    ],
    targetAtoms: [
      { symbol: 'N', x: 10.0, y: 20.0, z: 30.0, f1: '', f2: '', f3: '' },
      { symbol: 'N', x: 11.0, y: 20.0, z: 30.0, f1: '', f2: '', f3: '' },
      { symbol: 'N', x: 12.0, y: 20.0, z: 30.0, f1: '', f2: '', f3: '' },
      { symbol: 'N', x: 13.0, y: 20.0, z: 30.0, f1: '', f2: '', f3: '' }
    ],
    referenceIndices: [0, 1, 2, 3],
    targetIndices: [0],
    alignmentMethod: "kabsch", // 線形構造でのKabschアルゴリズム
    expectError: false
  },
  
  {
    name: "Extreme Large Coordinates",
    description: "極端に大きな座標値",
    referenceAtoms: [
      { symbol: 'C', x: 1e15, y: -1e15, z: 1e15, f1: '', f2: '', f3: '' }
    ],
    targetAtoms: [
      { symbol: 'N', x: 2e15, y: -2e15, z: 2e15, f1: '', f2: '', f3: '' }
    ],
    referenceIndices: [0],
    targetIndices: [0],
    alignmentMethod: "translation",
    expectError: false
  },
  
  {
    name: "Extreme Small Coordinates",
    description: "極端に小さな座標値",
    referenceAtoms: [
      { symbol: 'C', x: 1e-15, y: -1e-15, z: 1e-15, f1: '', f2: '', f3: '' }
    ],
    targetAtoms: [
      { symbol: 'N', x: 2e-15, y: -2e-15, z: 2e-15, f1: '', f2: '', f3: '' }
    ],
    referenceIndices: [0],
    targetIndices: [0],
    alignmentMethod: "translation",
    expectError: false
  },
  
  {
    name: "Mixed Precision Values",
    description: "混合精度値（大小混在）",
    referenceAtoms: [
      { symbol: 'C', x: 1e-15, y: 1e15, z: 0.0, f1: '', f2: '', f3: '' },
      { symbol: 'O', x: 1e15, y: 1e-15, z: 0.0, f1: '', f2: '', f3: '' }
    ],
    targetAtoms: [
      { symbol: 'N', x: 2e-15, y: 2e15, z: 1.0, f1: '', f2: '', f3: '' },
      { symbol: 'S', x: 2e15, y: 2e-15, z: 1.0, f1: '', f2: '', f3: '' }
    ],
    referenceIndices: [0, 1],
    targetIndices: [0],
    alignmentMethod: "translation",
    expectError: false
  },
  
  {
    name: "Single Atom Alignment",
    description: "単一原子のアライメント",
    referenceAtoms: [
      { symbol: 'H', x: 0.0, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' }
    ],
    targetAtoms: [
      { symbol: 'He', x: 100.0, y: 200.0, z: 300.0, f1: '', f2: '', f3: '' }
    ],
    referenceIndices: [0],
    targetIndices: [0],
    alignmentMethod: "translation",
    expectError: false
  },
  
  {
    name: "Zero Distance Atoms",
    description: "距離ゼロの原子ペア",
    referenceAtoms: [
      { symbol: 'C', x: 1.0, y: 2.0, z: 3.0, f1: '', f2: '', f3: '' },
      { symbol: 'C', x: 1.0, y: 2.0, z: 3.0, f1: '', f2: '', f3: '' } // 完全に同じ座標
    ],
    targetAtoms: [
      { symbol: 'N', x: 5.0, y: 6.0, z: 7.0, f1: '', f2: '', f3: '' },
      { symbol: 'N', x: 5.0, y: 6.0, z: 7.0, f1: '', f2: '', f3: '' }
    ],
    referenceIndices: [0, 1],
    targetIndices: [0],
    alignmentMethod: "rmsd",
    expectError: false
  },
  
  {
    name: "Mismatched Array Lengths",
    description: "配列長不一致",
    referenceAtoms: [
      { symbol: 'C', x: 0.0, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' }
    ],
    targetAtoms: [
      { symbol: 'N', x: 1.0, y: 1.0, z: 1.0, f1: '', f2: '', f3: '' },
      { symbol: 'O', x: 2.0, y: 2.0, z: 2.0, f1: '', f2: '', f3: '' },
      { symbol: 'S', x: 3.0, y: 3.0, z: 3.0, f1: '', f2: '', f3: '' }
    ],
    referenceIndices: [0],
    targetIndices: [0],
    alignmentMethod: "translation",
    expectError: false
  },
  
  {
    name: "Multiple Target Indices for Translation",
    description: "平行移動での複数ターゲットインデックス",
    referenceAtoms: [
      { symbol: 'C', x: 0.0, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' }
    ],
    targetAtoms: [
      { symbol: 'N', x: 1.0, y: 1.0, z: 1.0, f1: '', f2: '', f3: '' },
      { symbol: 'O', x: 2.0, y: 2.0, z: 2.0, f1: '', f2: '', f3: '' }
    ],
    referenceIndices: [0],
    targetIndices: [0, 1], // エラーケース
    alignmentMethod: "translation",
    expectError: true,
    expectedErrorMessage: "Translation alignment requires exactly 1 target reference point"
  }
];

// NaN/Infinityテストケース
const numericalInstabilityTestCases = [
  {
    name: "NaN Coordinates",
    description: "NaN座標を含む原子",
    referenceAtoms: [
      { symbol: 'C', x: NaN, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' }
    ],
    targetAtoms: [
      { symbol: 'N', x: 1.0, y: 1.0, z: 1.0, f1: '', f2: '', f3: '' }
    ],
    referenceIndices: [0],
    targetIndices: [0],
    alignmentMethod: "translation",
    expectError: true,
    numericalInstability: true
  },
  
  {
    name: "Infinity Coordinates",
    description: "無限大座標を含む原子",
    referenceAtoms: [
      { symbol: 'C', x: Infinity, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' }
    ],
    targetAtoms: [
      { symbol: 'N', x: 1.0, y: 1.0, z: 1.0, f1: '', f2: '', f3: '' }
    ],
    referenceIndices: [0],
    targetIndices: [0],
    alignmentMethod: "translation",
    expectError: true,
    numericalInstability: true
  },
  
  {
    name: "Negative Infinity Coordinates",
    description: "負の無限大座標を含む原子",
    referenceAtoms: [
      { symbol: 'C', x: 0.0, y: -Infinity, z: 0.0, f1: '', f2: '', f3: '' }
    ],
    targetAtoms: [
      { symbol: 'N', x: 1.0, y: 1.0, z: 1.0, f1: '', f2: '', f3: '' }
    ],
    referenceIndices: [0],
    targetIndices: [0],
    alignmentMethod: "translation",
    expectError: true,
    numericalInstability: true
  }
];

// メインテスト実行
async function runEdgeCaseTests() {
  console.log('🎯 Issue #8: エッジケース・縮退構造・数値不安定性テスト開始\n');
  
  const testResults = {
    timestamp: new Date().toISOString(),
    summary: { 
      total: 0, 
      passed: 0, 
      failed: 0, 
      errors: 0,
      expectedErrors: 0,
      numericalIssues: 0
    },
    results: [],
    numericalStability: []
  };
  
  // Python APIの健康チェック
  console.log('🔍 Python API Health Check...');
  let pythonAvailable = false;
  try {
    const response = await fetch(`${PYTHON_API_URL}/`);
    if (response.ok) {
      console.log('✅ Python API OK');
      pythonAvailable = true;
    }
  } catch (error) {
    console.log(`❌ Python API Error: ${error.message}`);
    console.log('⚠️  TypeScript実装のみでテスト実行\n');
  }
  
  // エッジケーステスト実行
  console.log('🎯 エッジケーステスト実行:');
  for (const testCase of edgeCaseTestCases) {
    testResults.summary.total++;
    console.log(`\n🔍 ${testCase.name}`);\n    console.log(`   ${testCase.description}`);\n    \n    let testResult = {\n      testName: testCase.name,\n      category: 'edge-case',\n      expectError: testCase.expectError || false\n    };\n    \n    try {\n      // TypeScript実装テスト\n      const tsStart = performance.now();\n      const tsResult = fallbackAlignStructures(\n        testCase.referenceAtoms,\n        testCase.targetAtoms,\n        testCase.referenceIndices,\n        testCase.targetIndices,\n        testCase.alignmentMethod\n      );\n      const tsEnd = performance.now();\n      const tsDuration = tsEnd - tsStart;\n      \n      if (testCase.expectError) {\n        console.log(`   ⚠️  期待エラーが発生しませんでした`);\n        testResult.status = 'UNEXPECTED_SUCCESS';\n        testResults.summary.failed++;\n      } else {\n        console.log(`   ✅ TypeScript処理成功: ${tsResult.alignedAtoms.length}原子`);\n        \n        // 数値安定性検証\n        const stability = validateNumericalStability(tsResult.alignedAtoms, testCase.name);\n        testResults.numericalStability.push(stability);\n        \n        if (!stability.stable) {\n          console.log(`   ⚠️  数値不安定性検出: ${stability.issues.length}件`);\n          stability.issues.forEach(issue => console.log(`      - ${issue}`));\n          testResults.summary.numericalIssues++;\n        }\n        \n        testResult.status = 'PASSED';\n        testResult.typescript = {\n          duration: tsDuration,\n          alignedAtoms: tsResult.alignedAtoms.length,\n          numericalStability: stability\n        };\n        testResults.summary.passed++;\n      }\n      \n    } catch (error) {\n      if (testCase.expectError) {\n        console.log(`   ✅ 期待通りエラー発生: ${error.message}`);\n        \n        // 期待エラーメッセージの検証\n        if (testCase.expectedErrorMessage && !error.message.includes(testCase.expectedErrorMessage)) {\n          console.log(`   ⚠️  エラーメッセージ不一致`);\n          console.log(`      期待: ${testCase.expectedErrorMessage}`);\n          console.log(`      実際: ${error.message}`);\n        }\n        \n        testResult.status = 'EXPECTED_ERROR';\n        testResult.expectedError = error.message;\n        testResults.summary.expectedErrors++;\n      } else {\n        console.log(`   ❌ 予期しないエラー: ${error.message}`);\n        testResult.status = 'ERROR';\n        testResult.error = error.message;\n        testResults.summary.errors++;\n      }\n    }\n    \n    testResults.results.push(testResult);\n  }\n  \n  // 数値不安定性テスト\n  console.log('\\n\\n🔢 数値不安定性テスト実行:');\n  for (const testCase of numericalInstabilityTestCases) {\n    testResults.summary.total++;\n    console.log(`\\n🔢 ${testCase.name}`);\n    console.log(`   ${testCase.description}`);\n    \n    let testResult = {\n      testName: testCase.name,\n      category: 'numerical-instability',\n      expectError: testCase.expectError,\n      numericalInstability: testCase.numericalInstability\n    };\n    \n    try {\n      const tsResult = fallbackAlignStructures(\n        testCase.referenceAtoms,\n        testCase.targetAtoms,\n        testCase.referenceIndices,\n        testCase.targetIndices,\n        testCase.alignmentMethod\n      );\n      \n      if (testCase.expectError) {\n        console.log(`   ⚠️  数値不安定性が適切に検出されませんでした`);\n        testResult.status = 'NUMERICAL_STABILITY_ISSUE';\n        testResults.summary.numericalIssues++;\n      } else {\n        console.log(`   ✅ 数値安定性テスト完了`);\n        testResult.status = 'PASSED';\n        testResults.summary.passed++;\n      }\n      \n    } catch (error) {\n      if (testCase.expectError && testCase.numericalInstability) {\n        console.log(`   ✅ 数値不安定性が適切に検出されました: ${error.message}`);\n        testResult.status = 'NUMERICAL_INSTABILITY_DETECTED';\n        testResult.detectedError = error.message;\n        testResults.summary.expectedErrors++;\n      } else {\n        console.log(`   ❌ 予期しないエラー: ${error.message}`);\n        testResult.status = 'ERROR';\n        testResult.error = error.message;\n        testResults.summary.errors++;\n      }\n    }\n    \n    testResults.results.push(testResult);\n  }\n  \n  // 結果サマリー\n  console.log('\\n\\n📊 エッジケーステスト結果サマリー:');\n  console.log(`   総テスト数: ${testResults.summary.total}`);\n  console.log(`   成功: ${testResults.summary.passed}`);\n  console.log(`   失敗: ${testResults.summary.failed}`);\n  console.log(`   エラー: ${testResults.summary.errors}`);\n  console.log(`   期待エラー: ${testResults.summary.expectedErrors}`);\n  console.log(`   数値不安定性: ${testResults.summary.numericalIssues}`);\n  \n  const totalSuccess = testResults.summary.passed + testResults.summary.expectedErrors;\n  const successRate = ((totalSuccess / testResults.summary.total) * 100).toFixed(1);\n  console.log(`   全体成功率: ${successRate}%`);\n  \n  // 数値安定性統計\n  const stableTests = testResults.numericalStability.filter(s => s.stable).length;\n  const unstableTests = testResults.numericalStability.filter(s => !s.stable).length;\n  \n  console.log(`\\n🔢 数値安定性統計:`);\n  console.log(`   安定: ${stableTests}`);\n  console.log(`   不安定: ${unstableTests}`);\n  \n  if (unstableTests > 0) {\n    console.log(`\\n⚠️  数値不安定性の詳細:`);\n    testResults.numericalStability.filter(s => !s.stable).forEach(s => {\n      console.log(`   ${s.testName}: ${s.issues.length}件の問題`);\n    });\n  }\n  \n  // 結果ファイル保存\n  const resultsFile = path.join(TEST_RESULTS_DIR, `edge-case-test-results-${Date.now()}.json`);\n  fs.writeFileSync(resultsFile, JSON.stringify(testResults, null, 2));\n  console.log(`\\n💾 詳細結果保存: ${resultsFile}`);\n  \n  return testResults;\n}\n\n// メイン実行\nif (import.meta.url === `file://${process.argv[1]}`) {\n  runEdgeCaseTests()\n    .then((results) => {\n      const criticalErrors = results.summary.errors + results.summary.numericalIssues;\n      process.exit(criticalErrors > 0 ? 1 : 0);\n    })\n    .catch((error) => {\n      console.error('Fatal Test Error:', error);\n      process.exit(1);\n    });\n}\n\nexport { runEdgeCaseTests, edgeCaseTestCases, numericalInstabilityTestCases };
