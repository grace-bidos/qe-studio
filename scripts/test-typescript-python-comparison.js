#!/usr/bin/env node
/**
 * TypeScript vs Python 実装比較テストスクリプト
 * ストラングラーパターン移行の品質確認
 */

import fetch from 'node-fetch';

const PYTHON_API_URL = 'http://localhost:8001';

// TypeScriptフォールバック実装（元の実装をコピー）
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

function fallbackApplyGlobalShift(atoms, shiftX, shiftY, shiftZ) {
  return atoms.map(atom => ({
    ...atom,
    x: atom.x - shiftX,
    y: atom.y - shiftY,
    z: atom.z - shiftZ,
  }));
}

function fallbackRevertShift(originalAtoms) {
  return originalAtoms.map(atom => ({ ...atom }));
}

// Python API呼び出しラッパー
async function pythonShiftAtoms(atoms, selectedIndices, dx, dy, dz) {
  const response = await fetch(`${PYTHON_API_URL}/shift-atoms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      atoms: atoms,
      selected_indices: selectedIndices,
      dx, dy, dz,
    }),
  });
  
  if (!response.ok) {
    throw new Error(`Python API error: ${response.statusText}`);
  }
  
  return await response.json();
}

async function pythonApplyGlobalShift(atoms, shiftX, shiftY, shiftZ) {
  const response = await fetch(`${PYTHON_API_URL}/apply-global-shift`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      atoms: atoms,
      shift_x: shiftX,
      shift_y: shiftY,
      shift_z: shiftZ,
    }),
  });
  
  if (!response.ok) {
    throw new Error(`Python API error: ${response.statusText}`);
  }
  
  return await response.json();
}

async function pythonRevertShift(originalAtoms) {
  const response = await fetch(`${PYTHON_API_URL}/revert-shift`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      original_atoms: originalAtoms,
    }),
  });
  
  if (!response.ok) {
    throw new Error(`Python API error: ${response.statusText}`);
  }
  
  return await response.json();
}

// 結果比較関数
function compareAtoms(atoms1, atoms2, tolerance = 1e-10) {
  if (atoms1.length !== atoms2.length) {
    return {
      equal: false,
      reason: `Length mismatch: ${atoms1.length} vs ${atoms2.length}`
    };
  }

  for (let i = 0; i < atoms1.length; i++) {
    const atom1 = atoms1[i];
    const atom2 = atoms2[i];

    if (atom1.symbol !== atom2.symbol) {
      return {
        equal: false,
        reason: `Symbol mismatch at index ${i}: ${atom1.symbol} vs ${atom2.symbol}`
      };
    }

    const coords = ['x', 'y', 'z'];
    for (const coord of coords) {
      const diff = Math.abs(atom1[coord] - atom2[coord]);
      if (diff > tolerance) {
        return {
          equal: false,
          reason: `Coordinate ${coord} mismatch at index ${i}: ${atom1[coord]} vs ${atom2[coord]} (diff: ${diff})`
        };
      }
    }

    const fields = ['f1', 'f2', 'f3'];
    for (const field of fields) {
      if (atom1[field] !== atom2[field]) {
        return {
          equal: false,
          reason: `Field ${field} mismatch at index ${i}: ${atom1[field]} vs ${atom2[field]}`
        };
      }
    }
  }

  return { equal: true };
}

// テストケース定義
const testCases = [
  // 基本テストケース
  {
    name: "基本テスト：単一原子",
    atoms: [
      { symbol: 'C', x: 0.0, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' }
    ],
    selectedIndices: [0],
    dx: 1.0, dy: 0.5, dz: 0.2
  },
  {
    name: "基本テスト：複数原子",
    atoms: [
      { symbol: 'C', x: 0.0, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' },
      { symbol: 'O', x: 1.2, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' },
      { symbol: 'H', x: -0.5, y: 0.866, z: 0.0, f1: '', f2: '', f3: '' }
    ],
    selectedIndices: [0, 2],
    dx: 0.1, dy: -0.2, dz: 0.3
  },
  
  // エッジケース
  {
    name: "エッジケース：負の座標",
    atoms: [
      { symbol: 'N', x: -10.5, y: -5.2, z: -3.7, f1: 'fixed', f2: 'constrained', f3: 'frozen' }
    ],
    selectedIndices: [0],
    dx: -2.1, dy: 3.4, dz: -0.8
  },
  {
    name: "エッジケース：非常に小さな値",
    atoms: [
      { symbol: 'H', x: 1e-10, y: -1e-9, z: 1e-8, f1: '', f2: '', f3: '' }
    ],
    selectedIndices: [0],
    dx: 1e-12, dy: -1e-11, dz: 1e-13
  },
  {
    name: "エッジケース：大きな値",
    atoms: [
      { symbol: 'Fe', x: 1000.123, y: -2000.456, z: 3000.789, f1: 'a', f2: 'b', f3: 'c' }
    ],
    selectedIndices: [0],
    dx: 500.1, dy: -100.2, dz: 200.3
  },
  {
    name: "エッジケース：空の選択",
    atoms: [
      { symbol: 'C', x: 1.0, y: 2.0, z: 3.0, f1: '', f2: '', f3: '' },
      { symbol: 'O', x: 4.0, y: 5.0, z: 6.0, f1: '', f2: '', f3: '' }
    ],
    selectedIndices: [],
    dx: 10.0, dy: 20.0, dz: 30.0
  },
  {
    name: "エッジケース：範囲外インデックス",
    atoms: [
      { symbol: 'C', x: 1.0, y: 2.0, z: 3.0, f1: '', f2: '', f3: '' }
    ],
    selectedIndices: [0, 1, 5, -1],  // 1, 5, -1は範囲外
    dx: 1.0, dy: 1.0, dz: 1.0
  },

  // グローバルシフト用テストケース
  {
    name: "グローバルシフト：基本",
    atoms: [
      { symbol: 'C', x: 0.0, y: 0.0, z: 0.0, f1: '', f2: '', f3: '' },
      { symbol: 'O', x: 1.0, y: 1.0, z: 1.0, f1: '', f2: '', f3: '' }
    ],
    shiftX: 0.5, shiftY: 1.0, shiftZ: 1.5
  },
  {
    name: "グローバルシフト：負の値",
    atoms: [
      { symbol: 'N', x: -2.0, y: 3.0, z: -1.0, f1: 'x', f2: 'y', f3: 'z' }
    ],
    shiftX: -1.0, shiftY: -2.0, shiftZ: 0.5
  }
];

async function runComparisonTests() {
  console.log('🔬 TypeScript vs Python 実装比較テストを開始します...\n');

  let passedTests = 0;
  let totalTests = 0;

  // 1. シフト処理テスト
  console.log('1. 座標シフト処理比較テスト');
  
  for (const testCase of testCases.slice(0, 7)) {  // 選択原子シフト用テスト
    console.log(`   ${testCase.name}`);
    totalTests++;

    try {
      // TypeScript実装
      const tsResult = fallbackShiftAtoms(
        testCase.atoms,
        testCase.selectedIndices,
        testCase.dx,
        testCase.dy,
        testCase.dz
      );

      // Python実装
      const pythonResult = await pythonShiftAtoms(
        testCase.atoms,
        testCase.selectedIndices,
        testCase.dx,
        testCase.dy,
        testCase.dz
      );

      // 結果比較
      const comparison = compareAtoms(tsResult, pythonResult);
      
      if (comparison.equal) {
        console.log(`   ✓ 一致`);
        passedTests++;
      } else {
        console.log(`   ❌ 不一致: ${comparison.reason}`);
        console.log(`      TS: ${JSON.stringify(tsResult)}`);
        console.log(`      PY: ${JSON.stringify(pythonResult)}`);
      }
    } catch (error) {
      console.log(`   ❌ エラー: ${error.message}`);
    }
  }

  // 2. グローバルシフト処理テスト
  console.log('\n2. グローバルシフト処理比較テスト');
  
  for (const testCase of testCases.slice(7)) {  // グローバルシフト用テスト
    console.log(`   ${testCase.name}`);
    totalTests++;

    try {
      // TypeScript実装
      const tsResult = fallbackApplyGlobalShift(
        testCase.atoms,
        testCase.shiftX,
        testCase.shiftY,
        testCase.shiftZ
      );

      // Python実装
      const pythonResult = await pythonApplyGlobalShift(
        testCase.atoms,
        testCase.shiftX,
        testCase.shiftY,
        testCase.shiftZ
      );

      // 結果比較
      const comparison = compareAtoms(tsResult, pythonResult);
      
      if (comparison.equal) {
        console.log(`   ✓ 一致`);
        passedTests++;
      } else {
        console.log(`   ❌ 不一致: ${comparison.reason}`);
        console.log(`      TS: ${JSON.stringify(tsResult)}`);
        console.log(`      PY: ${JSON.stringify(pythonResult)}`);
      }
    } catch (error) {
      console.log(`   ❌ エラー: ${error.message}`);
    }
  }

  // 3. シフト復元処理テスト
  console.log('\n3. シフト復元処理比較テスト');
  
  const revertTestCase = {
    name: "復元処理：基本",
    originalAtoms: [
      { symbol: 'C', x: 1.234, y: 5.678, z: 9.012, f1: 'test', f2: 'data', f3: 'end' },
      { symbol: 'N', x: -0.111, y: 0.222, z: -0.333, f1: '', f2: '', f3: '' }
    ]
  };
  
  console.log(`   ${revertTestCase.name}`);
  totalTests++;

  try {
    // TypeScript実装
    const tsResult = fallbackRevertShift(revertTestCase.originalAtoms);

    // Python実装
    const pythonResult = await pythonRevertShift(revertTestCase.originalAtoms);

    // 結果比較
    const comparison = compareAtoms(tsResult, pythonResult);
    
    if (comparison.equal) {
      console.log(`   ✓ 一致`);
      passedTests++;
    } else {
      console.log(`   ❌ 不一致: ${comparison.reason}`);
      console.log(`      TS: ${JSON.stringify(tsResult)}`);
      console.log(`      PY: ${JSON.stringify(pythonResult)}`);
    }
  } catch (error) {
    console.log(`   ❌ エラー: ${error.message}`);
  }

  // 結果サマリー
  console.log(`\n📊 テスト結果サマリー:`);
  console.log(`   合計テスト数: ${totalTests}`);
  console.log(`   成功: ${passedTests}`);
  console.log(`   失敗: ${totalTests - passedTests}`);
  console.log(`   成功率: ${((passedTests / totalTests) * 100).toFixed(1)}%`);

  if (passedTests === totalTests) {
    console.log('\n🎉 すべてのテストが成功！TypeScript と Python の実装は完全に一致しています。');
  } else {
    console.log('\n⚠️  一部のテストが失敗しました。実装の差異を確認してください。');
  }

  return passedTests === totalTests;
}

// ES Modules対応
if (import.meta.url === `file://${process.argv[1]}`) {
  runComparisonTests().catch(console.error);
}