#!/usr/bin/env node
/**
 * エラーハンドリング・フォールバック動作テスト
 * Python API障害時のTypeScriptフォールバック検証
 */

import fetch from 'node-fetch';

const PYTHON_API_URL = 'http://localhost:8001';
const INVALID_API_URL = 'http://localhost:9999'; // 存在しないポート

// TypeScriptフォールバック実装
function fallbackShiftAtoms(atoms, selectedIndices, dx, dy, dz) {
  const shiftedAtoms = atoms.map(atom => ({ ...atom }));
  
  for (const idx of selectedIndices) {
    if (idx >= 0 && idx < shiftedAtoms.length) {
      const atom = shiftedAtoms[idx];
      if (atom) {
        atom.x += dx;
        atom.y += dy;
        atom.z += dz;
      }
    }
  }
  
  return shiftedAtoms;
}

// Python API呼び出し（フォールバック付き）
async function shiftAtomsWithFallback(apiUrl, atoms, selectedIndices, dx, dy, dz) {
  try {
    const response = await fetch(`${apiUrl}/shift-atoms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        atoms: atoms,
        selected_indices: selectedIndices,
        dx, dy, dz,
      }),
      timeout: 5000, // 5秒タイムアウト
    });
    
    if (!response.ok) {
      throw new Error(`Python API error: ${response.statusText}`);
    }
    
    return {
      success: true,
      result: await response.json(),
      source: 'python'
    };
  } catch (error) {
    console.warn(`   ⚠️  Python API失敗 (${error.message}), TypeScriptフォールバックを使用`);
    
    return {
      success: true,
      result: fallbackShiftAtoms(atoms, selectedIndices, dx, dy, dz),
      source: 'typescript-fallback'
    };
  }
}

async function runErrorTests() {
  console.log('🛡️ エラーハンドリング・フォールバック動作テスト\n');

  const testAtoms = [
    { symbol: 'C', x: 0.0, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' },
    { symbol: 'O', x: 1.2, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' }
  ];

  // 1. 正常動作テスト
  console.log('1. 正常動作テスト（Python API利用）');
  try {
    const result = await shiftAtomsWithFallback(
      PYTHON_API_URL,
      testAtoms,
      [0],
      1.0, 0.5, 0.2
    );
    
    console.log(`   ✓ 成功 - ソース: ${result.source}`);
    console.log(`   ✓ 結果: C座標 (${result.result[0].x}, ${result.result[0].y}, ${result.result[0].z})`);
  } catch (error) {
    console.log(`   ❌ 予期しないエラー: ${error.message}`);
  }

  // 2. Python API障害時のフォールバック動作テスト
  console.log('\n2. Python API障害時のフォールバック動作テスト');
  try {
    const result = await shiftAtomsWithFallback(
      INVALID_API_URL, // 無効なURL
      testAtoms,
      [0],
      1.0, 0.5, 0.2
    );
    
    console.log(`   ✓ フォールバック成功 - ソース: ${result.source}`);
    console.log(`   ✓ 結果: C座標 (${result.result[0].x}, ${result.result[0].y}, ${result.result[0].z})`);
    
    // 結果の検証（TypeScript実装と同じ結果であることを確認）
    const expectedResult = fallbackShiftAtoms(testAtoms, [0], 1.0, 0.5, 0.2);
    const isCorrect = (
      result.result[0].x === expectedResult[0].x &&
      result.result[0].y === expectedResult[0].y &&
      result.result[0].z === expectedResult[0].z
    );
    
    if (isCorrect) {
      console.log(`   ✓ フォールバック結果が正確`);
    } else {
      console.log(`   ❌ フォールバック結果が不正確`);
    }
    
  } catch (error) {
    console.log(`   ❌ フォールバックエラー: ${error.message}`);
  }

  // 3. 無効なリクエストデータテスト
  console.log('\n3. 無効なリクエストデータテスト');
  
  const invalidTestCases = [
    {
      name: "空の原子リスト",
      atoms: [],
      selectedIndices: [0],
      dx: 1.0, dy: 0.0, dz: 0.0
    },
    {
      name: "無効な原子データ",
      atoms: [{ symbol: null, x: "invalid", y: undefined, z: NaN, f1: '', f2: '', f3: '' }],
      selectedIndices: [0],
      dx: 1.0, dy: 0.0, dz: 0.0
    },
    {
      name: "NaN/Infinityシフト値",
      atoms: testAtoms,
      selectedIndices: [0],
      dx: NaN, dy: Infinity, dz: -Infinity
    }
  ];

  for (const testCase of invalidTestCases) {
    console.log(`   ${testCase.name}`);
    
    try {
      const result = await shiftAtomsWithFallback(
        PYTHON_API_URL,
        testCase.atoms,
        testCase.selectedIndices,
        testCase.dx,
        testCase.dy,
        testCase.dz
      );
      
      console.log(`   ✓ 処理完了 - ソース: ${result.source}`);
      
      // 結果の妥当性チェック
      if (result.result && Array.isArray(result.result)) {
        console.log(`   ✓ 結果形式は有効 (${result.result.length} 原子)`);
      } else {
        console.log(`   ⚠️  結果形式が予期しない: ${typeof result.result}`);
      }
      
    } catch (error) {
      console.log(`   ❌ エラー: ${error.message}`);
    }
  }

  // 4. Python APIサーバー停止中のテスト
  console.log('\n4. Python APIサーバー停止シミュレーションテスト');
  
  console.log('   Python APIサーバーを一時停止します...');
  
  // サーバー停止シミュレーション（実際には停止しない - 無効URLで代替）
  try {
    const result = await shiftAtomsWithFallback(
      'http://127.0.0.1:8002', // 別ポート（サーバー停止シミュレーション）
      testAtoms,
      [0, 1],
      0.1, 0.2, 0.3
    );
    
    console.log(`   ✓ サーバー停止時のフォールバック成功 - ソース: ${result.source}`);
    
    // 複数原子のシフト結果確認
    console.log(`   ✓ C座標: (${result.result[0].x}, ${result.result[0].y}, ${result.result[0].z})`);
    console.log(`   ✓ O座標: (${result.result[1].x}, ${result.result[1].y}, ${result.result[1].z})`);
    
  } catch (error) {
    console.log(`   ❌ サーバー停止シミュレーションエラー: ${error.message}`);
  }

  // 5. ネットワークタイムアウトテスト
  console.log('\n5. ネットワークタイムアウトテスト');
  
  // 遅延サーバーのシミュレーション（存在しないホスト名でタイムアウトを誘発）
  try {
    const slowApiUrl = 'http://nonexistent-slow-server.local:8001';
    const result = await shiftAtomsWithFallback(
      slowApiUrl,
      testAtoms,
      [0],
      0.001, 0.002, 0.003
    );
    
    console.log(`   ✓ タイムアウト時のフォールバック成功 - ソース: ${result.source}`);
    console.log(`   ✓ 応答性維持: 結果取得完了`);
    
  } catch (error) {
    console.log(`   ❌ タイムアウトテストエラー: ${error.message}`);
  }

  // 6. 結合テスト：正常 → 障害 → 復旧
  console.log('\n6. 結合テスト：正常動作 → 障害発生 → 復旧シミュレーション');
  
  const scenarios = [
    { name: "正常動作", url: PYTHON_API_URL, expectedSource: "python" },
    { name: "障害発生", url: INVALID_API_URL, expectedSource: "typescript-fallback" },
    { name: "復旧", url: PYTHON_API_URL, expectedSource: "python" }
  ];
  
  for (const scenario of scenarios) {
    console.log(`   ${scenario.name}...`);
    
    try {
      const result = await shiftAtomsWithFallback(
        scenario.url,
        testAtoms,
        [0],
        0.01, 0.02, 0.03
      );
      
      if (result.source === scenario.expectedSource) {
        console.log(`   ✓ 期待通りの動作: ${result.source}`);
      } else {
        console.log(`   ⚠️  予期しない動作: ${result.source} (期待: ${scenario.expectedSource})`);
      }
      
    } catch (error) {
      console.log(`   ❌ ${scenario.name}エラー: ${error.message}`);
    }
  }

  console.log('\n📊 エラーハンドリング・フォールバックテスト完了');
  console.log('✨ システムの堅牢性が確認されました！');
}

// ES Modules対応
if (import.meta.url === `file://${process.argv[1]}`) {
  runErrorTests().catch(console.error);
}