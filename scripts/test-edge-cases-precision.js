#!/usr/bin/env node
/**
 * エッジケース・数値精度・パフォーマンステスト
 * 極限状況での TypeScript vs Python 比較
 */

import fetch from 'node-fetch';

const PYTHON_API_URL = 'http://localhost:8001';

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

function fallbackApplyGlobalShift(atoms, shiftX, shiftY, shiftZ) {
  return atoms.map(atom => ({
    ...atom,
    x: atom.x - shiftX,
    y: atom.y - shiftY,
    z: atom.z - shiftZ,
  }));
}

// Python API呼び出し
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

// 高精度比較関数
function comparePrecision(atoms1, atoms2, tolerance = 1e-15) {
  const results = [];
  
  for (let i = 0; i < Math.min(atoms1.length, atoms2.length); i++) {
    const atom1 = atoms1[i];
    const atom2 = atoms2[i];
    
    const coords = ['x', 'y', 'z'];
    for (const coord of coords) {
      const diff = Math.abs(atom1[coord] - atom2[coord]);
      const relativeDiff = atom1[coord] !== 0 ? diff / Math.abs(atom1[coord]) : diff;
      
      results.push({
        atom: i,
        coord,
        ts: atom1[coord],
        python: atom2[coord],
        absoluteDiff: diff,
        relativeDiff,
        withinTolerance: diff <= tolerance
      });
    }
  }
  
  return results;
}

// パフォーマンステスト
async function performanceTest(testName, atoms, iterations = 100) {
  console.log(`\n⏱️  ${testName} パフォーマンステスト (${iterations} 回)`);
  
  const selectedIndices = atoms.map((_, i) => i);
  const dx = 0.001, dy = 0.002, dz = 0.003;
  
  // TypeScript実装
  console.log('   TypeScript実装...');
  const tsStart = process.hrtime.bigint();
  for (let i = 0; i < iterations; i++) {
    fallbackShiftAtoms(atoms, selectedIndices, dx, dy, dz);
  }
  const tsEnd = process.hrtime.bigint();
  const tsDuration = Number(tsEnd - tsStart) / 1000000; // ms
  
  // Python実装
  console.log('   Python実装...');
  const pythonStart = process.hrtime.bigint();
  for (let i = 0; i < iterations; i++) {
    await pythonShiftAtoms(atoms, selectedIndices, dx, dy, dz);
  }
  const pythonEnd = process.hrtime.bigint();
  const pythonDuration = Number(pythonEnd - pythonStart) / 1000000; // ms
  
  console.log(`   ✓ TypeScript: ${tsDuration.toFixed(2)} ms (${(tsDuration/iterations).toFixed(4)} ms/op)`);
  console.log(`   ✓ Python:     ${pythonDuration.toFixed(2)} ms (${(pythonDuration/iterations).toFixed(4)} ms/op)`);
  
  const speedup = pythonDuration / tsDuration;
  if (speedup > 1) {
    console.log(`   📊 TypeScript が ${speedup.toFixed(2)}x 高速`);
  } else {
    console.log(`   📊 Python が ${(1/speedup).toFixed(2)}x 高速`);
  }
  
  return { ts: tsDuration, python: pythonDuration };
}

async function runAdvancedTests() {
  console.log('🔬 高度な比較テスト：エッジケース・精度・パフォーマンス\n');

  // 1. 極限エッジケース
  console.log('1. 極限エッジケーステスト');
  
  const extremeCases = [
    {
      name: "IEEE 754 限界値",
      atoms: [
        { symbol: 'C', x: Number.MAX_SAFE_INTEGER, y: Number.MIN_SAFE_INTEGER, z: Number.EPSILON, f1: '', f2: '', f3: '' }
      ],
      selectedIndices: [0],
      dx: Number.EPSILON, dy: -Number.EPSILON, dz: Number.EPSILON * 2
    },
    {
      name: "非常に小さな差分",
      atoms: [
        { symbol: 'H', x: 1.0000000000000001, y: 1.0000000000000002, z: 1.0000000000000003, f1: '', f2: '', f3: '' }
      ],
      selectedIndices: [0],
      dx: 1e-16, dy: -1e-16, dz: 1e-17
    },
    {
      name: "ゼロ近傍",
      atoms: [
        { symbol: 'O', x: 1e-323, y: -1e-323, z: 0.0, f1: '', f2: '', f3: '' }
      ],
      selectedIndices: [0],
      dx: 1e-324, dy: 1e-324, dz: -1e-324
    }
  ];
  
  for (const testCase of extremeCases) {
    console.log(`   ${testCase.name}`);
    
    try {
      const tsResult = fallbackShiftAtoms(
        testCase.atoms,
        testCase.selectedIndices,
        testCase.dx,
        testCase.dy,
        testCase.dz
      );
      
      const pythonResult = await pythonShiftAtoms(
        testCase.atoms,
        testCase.selectedIndices,
        testCase.dx,
        testCase.dy,
        testCase.dz
      );
      
      // 高精度比較
      const precision = comparePrecision(tsResult, pythonResult);
      const allWithinTolerance = precision.every(p => p.withinTolerance);
      
      if (allWithinTolerance) {
        console.log(`   ✓ 高精度で一致`);
      } else {
        console.log(`   ⚠️  精度の差異を検出:`);
        precision.filter(p => !p.withinTolerance).forEach(p => {
          console.log(`      原子${p.atom}.${p.coord}: TS=${p.ts}, Python=${p.python}, 差=${p.absoluteDiff.toExponential()}`);
        });
      }
    } catch (error) {
      console.log(`   ❌ エラー: ${error.message}`);
    }
  }

  // 2. 数値精度テスト
  console.log('\n2. 数値精度比較テスト');
  
  const precisionTest = {
    name: "高精度浮動小数点",
    atoms: Array.from({ length: 5 }, (_, i) => ({
      symbol: ['C', 'N', 'O', 'P', 'S'][i],
      x: Math.PI * (i + 1),
      y: Math.E * (i + 1),
      z: Math.sqrt(2) * (i + 1),
      f1: '', f2: '', f3: ''
    })),
    selectedIndices: [0, 2, 4],
    dx: Math.PI / 7,
    dy: Math.E / 11,
    dz: Math.sqrt(3) / 13
  };
  
  console.log(`   ${precisionTest.name}`);
  
  try {
    const tsResult = fallbackShiftAtoms(
      precisionTest.atoms,
      precisionTest.selectedIndices,
      precisionTest.dx,
      precisionTest.dy,
      precisionTest.dz
    );
    
    const pythonResult = await pythonShiftAtoms(
      precisionTest.atoms,
      precisionTest.selectedIndices,
      precisionTest.dx,
      precisionTest.dy,
      precisionTest.dz
    );
    
    const precision = comparePrecision(tsResult, pythonResult, 1e-14);
    
    console.log(`   📊 精度分析結果:`);
    const maxAbsDiff = Math.max(...precision.map(p => p.absoluteDiff));
    const maxRelDiff = Math.max(...precision.map(p => p.relativeDiff));
    console.log(`      最大絶対差: ${maxAbsDiff.toExponential()}`);
    console.log(`      最大相対差: ${maxRelDiff.toExponential()}`);
    
    const highPrecisionCount = precision.filter(p => p.absoluteDiff < 1e-14).length;
    console.log(`      高精度一致率: ${(highPrecisionCount / precision.length * 100).toFixed(1)}%`);
    
  } catch (error) {
    console.log(`   ❌ エラー: ${error.message}`);
  }

  // 3. パフォーマンステスト
  console.log('\n3. パフォーマンス比較テスト');
  
  // 小規模データ
  const smallData = Array.from({ length: 10 }, (_, i) => ({
    symbol: 'C',
    x: i * 0.1,
    y: i * 0.2,
    z: i * 0.3,
    f1: '', f2: '', f3: ''
  }));
  
  // 中規模データ
  const mediumData = Array.from({ length: 100 }, (_, i) => ({
    symbol: 'C',
    x: i * 0.01,
    y: i * 0.02,
    z: i * 0.03,
    f1: '', f2: '', f3: ''
  }));
  
  await performanceTest("小規模 (10原子)", smallData, 50);
  await performanceTest("中規模 (100原子)", mediumData, 10);

  // 4. メモリ使用量テスト
  console.log('\n4. メモリ使用量比較');
  
  const memTestData = Array.from({ length: 1000 }, (_, i) => ({
    symbol: 'C',
    x: Math.random() * 100,
    y: Math.random() * 100,
    z: Math.random() * 100,
    f1: `f1_${i}`, f2: `f2_${i}`, f3: `f3_${i}`
  }));
  
  console.log('   大規模データ (1000原子) でのメモリテスト');
  
  const memBefore = process.memoryUsage();
  
  // TypeScript実装
  console.log('   TypeScript実装実行中...');
  const tsResult = fallbackShiftAtoms(memTestData, memTestData.map((_, i) => i), 0.001, 0.001, 0.001);
  
  const memAfterTS = process.memoryUsage();
  
  // Python実装
  console.log('   Python実装実行中...');
  const pythonResult = await pythonShiftAtoms(memTestData, memTestData.map((_, i) => i), 0.001, 0.001, 0.001);
  
  const memAfterPython = process.memoryUsage();
  
  console.log('   📊 メモリ使用量:');
  console.log(`      ベースライン: ${(memBefore.heapUsed / 1024 / 1024).toFixed(2)} MB`);
  console.log(`      TS実行後:     ${(memAfterTS.heapUsed / 1024 / 1024).toFixed(2)} MB`);
  console.log(`      Python実行後: ${(memAfterPython.heapUsed / 1024 / 1024).toFixed(2)} MB`);

  console.log('\n🎉 高度な比較テストが完了しました！');
}

// ES Modules対応
if (import.meta.url === `file://${process.argv[1]}`) {
  runAdvancedTests().catch(console.error);
}