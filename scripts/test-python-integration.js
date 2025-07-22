#!/usr/bin/env node
/**
 * Python統合テストスクリプト
 * TypeScript ↔ Python API連携の動作確認
 */

import fetch from 'node-fetch';

const PYTHON_API_URL = 'http://localhost:8001';

async function testPythonAPI() {
  console.log('🧪 Python API 統合テストを開始します...\n');

  try {
    // 1. ヘルスチェック
    console.log('1. ヘルスチェック');
    const healthResponse = await fetch(`${PYTHON_API_URL}/`);
    const health = await healthResponse.json();
    console.log(`   ✓ ステータス: ${health.status}`);
    console.log(`   ✓ ASE利用可能: ${health.ase_available ? 'Yes' : 'No'}`);

    // 2. XYZ解析テスト
    console.log('\n2. XYZ座標解析テスト');
    const xyzText = 'C 0.000 0.000 0.000\nO 1.200 0.000 0.000\nH -0.500 0.866 0.000';
    
    const parseResponse = await fetch(`${PYTHON_API_URL}/parse-xyz`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: xyzText })
    });
    
    const atoms = await parseResponse.json();
    console.log(`   ✓ 解析された原子数: ${atoms.length}`);
    console.log(`   ✓ 最初の原子: ${atoms[0].symbol} (${atoms[0].x}, ${atoms[0].y}, ${atoms[0].z})`);

    // 3. 距離計算テスト
    console.log('\n3. 距離計算テスト');
    const distanceResponse = await fetch(`${PYTHON_API_URL}/calculate-distance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        atom1: atoms[0],
        atom2: atoms[1]
      })
    });
    
    const distance = await distanceResponse.json();
    console.log(`   ✓ C-O間距離: ${distance.distance.toFixed(4)} Å`);

    // 4. フォーマット変換テスト
    console.log('\n4. PDB変換テスト');
    const convertResponse = await fetch(`${PYTHON_API_URL}/convert-format`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        atoms: atoms,
        target_format: 'pdb'
      })
    });
    
    const pdbResult = await convertResponse.json();
    console.log(`   ✓ PDB形式に変換完了 (${pdbResult.content.split('\n').length} 行)`);
    console.log(`   ✓ 最初の原子行: ${pdbResult.content.split('\n')[1]}`);

    // 5. 構造解析テスト（ASE利用時）
    if (health.ase_available) {
      console.log('\n5. 分子構造解析テスト (ASE)');
      const analyzeResponse = await fetch(`${PYTHON_API_URL}/analyze-structure`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(atoms)
      });
      
      const analysis = await analyzeResponse.json();
      
      if (analysis.error) {
        console.log(`   ⚠️  解析エラー: ${analysis.error}`);
      } else {
        console.log(`   ✓ 化学式: ${analysis.chemical_formula}`);
        console.log(`   ✓ 分子量: ${analysis.total_mass.toFixed(3)} u`);
        console.log(`   ✓ 重心: (${analysis.center_of_mass.map(x => x.toFixed(3)).join(', ')})`);
        console.log(`   ✓ 組成: ${Object.entries(analysis.composition).map(([e, c]) => `${e}${c}`).join(' ')}`);
      }
    }

    // 6. フェーズ1: 座標シフト処理テスト
    console.log('\n6. フェーズ1: 座標シフト処理テスト');
    
    // 6.1 選択原子シフトテスト
    console.log('   6.1 選択原子シフトテスト');
    const shiftResponse = await fetch(`${PYTHON_API_URL}/shift-atoms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        atoms: atoms,
        selected_indices: [0, 1],  // C と O を選択
        dx: 1.0,
        dy: 0.5,
        dz: 0.2
      })
    });
    
    const shiftedAtoms = await shiftResponse.json();
    console.log(`   ✓ シフト後の最初の原子: ${shiftedAtoms[0].symbol} (${shiftedAtoms[0].x}, ${shiftedAtoms[0].y}, ${shiftedAtoms[0].z})`);
    
    // 6.2 グローバルシフトテスト
    console.log('   6.2 グローバルシフトテスト');
    const globalShiftResponse = await fetch(`${PYTHON_API_URL}/apply-global-shift`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        atoms: atoms,
        shift_x: 0.5,
        shift_y: 1.0,
        shift_z: 0.3
      })
    });
    
    const globalShiftedAtoms = await globalShiftResponse.json();
    console.log(`   ✓ グローバルシフト後: ${globalShiftedAtoms[0].symbol} (${globalShiftedAtoms[0].x}, ${globalShiftedAtoms[0].y}, ${globalShiftedAtoms[0].z})`);
    
    // 6.3 シフト復元テスト
    console.log('   6.3 シフト復元テスト');
    const revertResponse = await fetch(`${PYTHON_API_URL}/revert-shift`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        original_atoms: atoms
      })
    });
    
    const revertedAtoms = await revertResponse.json();
    console.log(`   ✓ 復元後の原子: ${revertedAtoms[0].symbol} (${revertedAtoms[0].x}, ${revertedAtoms[0].y}, ${revertedAtoms[0].z})`);

    console.log('\n🎉 すべてのテスト（フェーズ1座標シフト処理含む）が正常に完了しました！');
    console.log('\n📋 Next.js との統合確認:');
    console.log('   1. npm run dev でNext.jsサーバー起動');
    console.log('   2. http://localhost:3000 にアクセス');
    console.log('   3. 「拡張機能を表示」をクリック');
    console.log('   4. 「Python API 接続済み」が表示されることを確認');
    console.log('   5. 各機能をテストしてください');

  } catch (error) {
    console.error('\n❌ テストが失敗しました:', error.message);
    console.log('\n🔧 トラブルシューティング:');
    console.log('   1. Python APIサーバーが起動していますか？');
    console.log('      → npm run python:start');
    console.log('   2. 依存関係がインストールされていますか？');
    console.log('      → npm run python:install');
    console.log('   3. ポート8001が使用可能ですか？');
    console.log('      → lsof -i :8001');
    process.exit(1);
  }
}

// ES Modules対応
if (import.meta.url === `file://${process.argv[1]}`) {
  testPythonAPI();
}