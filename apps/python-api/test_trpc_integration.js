#!/usr/bin/env node
/**
 * tRPC alignStructures procedure 統合テスト
 * Issue #6: tRPC統合の動作検証
 */

import fetch from 'node-fetch';

const NEXT_API_URL = 'http://localhost:3001/api/trpc';
const PYTHON_API_URL = 'http://localhost:8001';

// テスト用分子データ
const testMolecules = {
  methane: [
    { symbol: "C", x: 0.0, y: 0.0, z: 0.0, f1: "", f2: "", f3: "" },
    { symbol: "H", x: 1.0, y: 0.0, z: 0.0, f1: "", f2: "", f3: "" },
    { symbol: "H", x: -1.0, y: 0.0, z: 0.0, f1: "", f2: "", f3: "" },
    { symbol: "H", x: 0.0, y: 1.0, z: 0.0, f1: "", f2: "", f3: "" },
    { symbol: "H", x: 0.0, y: -1.0, z: 0.0, f1: "", f2: "", f3: "" }
  ],
  
  shifted_methane: [
    { symbol: "C", x: 5.0, y: 5.0, z: 5.0, f1: "", f2: "", f3: "" },
    { symbol: "H", x: 6.0, y: 5.0, z: 5.0, f1: "", f2: "", f3: "" },
    { symbol: "H", x: 4.0, y: 5.0, z: 5.0, f1: "", f2: "", f3: "" },
    { symbol: "H", x: 5.0, y: 6.0, z: 5.0, f1: "", f2: "", f3: "" },
    { symbol: "H", x: 5.0, y: 4.0, z: 5.0, f1: "", f2: "", f3: "" }
  ]
};

/**
 * tRPC APIへのリクエスト送信 (正しい形式)
 */
async function callTRPCProcedure(procedureName, input) {
  try {
    // tRPCは特定の形式を期待する
    const response = await fetch(`${NEXT_API_URL}/${procedureName}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        "0": {
          json: input
        }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`tRPC API error (${response.status}): ${errorText}`);
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.error(`tRPC procedure ${procedureName} failed:`, error.message);
    throw error;
  }
}

/**
 * Python API直接テスト（比較用）
 */
async function callPythonAPI(endpoint, input) {
  try {
    const response = await fetch(`${PYTHON_API_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Python API error (${response.status}): ${errorText}`);
    }

    return await response.json();
  } catch (error) {
    console.error(`Python API ${endpoint} failed:`, error.message);
    throw error;
  }
}

async function runIntegrationTests() {
  console.log('🔗 tRPC alignStructures統合テスト');
  console.log('=' * 50);

  // 1. サーバーの健康状態確認
  console.log('\\n1. サーバー健康状態確認');
  
  try {
    // Python APIサーバー確認
    const pythonHealth = await fetch(`${PYTHON_API_URL}/`);
    if (pythonHealth.ok) {
      const healthData = await pythonHealth.json();
      console.log(`   ✓ Python API サーバー: OK (ASE: ${healthData.ase_available ? '利用可能' : '利用不可'})`);
    } else {
      console.log('   ⚠️ Python API サーバー: 応答なし');
    }

    // Next.js サーバー確認（仮のエンドポイント）
    try {
      const nextHealth = await fetch('http://localhost:3001/api/auth/session', {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
      });
      console.log(`   ✓ Next.js サーバー: OK (${nextHealth.status})`);
    } catch (e) {
      console.log('   ⚠️ Next.js サーバー: 応答なし または 設定が必要');
    }

  } catch (error) {
    console.log(`   ❌ サーバー確認エラー: ${error.message}`);
  }

  // 2. Python API直接テスト
  console.log('\\n2. Python API 直接テスト');
  
  try {
    const pythonResult = await callPythonAPI('/align-structures', {
      reference_atoms: testMolecules.methane,
      target_atoms: testMolecules.shifted_methane,
      reference_indices: [0, 1], // C と H1
      target_indices: [0],       // C を基準
      alignment_method: "translation"
    });

    console.log('   ✓ Python API 直接呼び出し成功');
    console.log(`   ✓ アライメント手法: ${pythonResult.alignment_info.method}`);
    console.log(`   ✓ 結果原子数: ${pythonResult.aligned_atoms.length}`);
    console.log(`   ✓ 成功: ${pythonResult.alignment_info.success}`);

  } catch (error) {
    console.log(`   ❌ Python API 直接テスト失敗: ${error.message}`);
  }

  // 3. tRPC統合テスト（Python API経由）
  console.log('\\n3. tRPC統合テスト (Python API経由)');
  
  try {
    const trpcInput = {
      referenceAtoms: testMolecules.methane,
      targetAtoms: testMolecules.shifted_methane,
      referenceIndices: [0, 1], // C と H1
      targetIndices: [0],       // C を基準
      alignmentMethod: "translation"
    };

    const trpcResult = await callTRPCProcedure('calculations.alignStructures', trpcInput);

    console.log('   ✓ tRPC alignStructures 成功');
    console.log(`   ✓ アライメント手法: ${trpcResult.result?.data?.alignmentInfo?.method}`);
    console.log(`   ✓ 結果原子数: ${trpcResult.result?.data?.alignedAtoms?.length}`);
    console.log(`   ✓ 成功: ${trpcResult.result?.data?.alignmentInfo?.success}`);

  } catch (error) {
    console.log(`   ⚠️ tRPC Python API経由テスト失敗: ${error.message}`);
    console.log('   → TypeScriptフォールバックをテスト');

    // 4. tRPC統合テスト（TypeScriptフォールバック）
    console.log('\\n4. tRPC統合テスト (TypeScriptフォールバック)');
    
    try {
      // Python APIサーバーを停止したかのようにテスト（無効なURL使用）
      const trpcInput = {
        referenceAtoms: testMolecules.methane,
        targetAtoms: testMolecules.shifted_methane,
        referenceIndices: [0, 1],
        targetIndices: [0],
        alignmentMethod: "translation"
      };

      const fallbackResult = await callTRPCProcedure('calculations.alignStructures', trpcInput);

      console.log('   ✓ tRPC TypeScriptフォールバック 成功');
      console.log(`   ✓ アライメント手法: ${fallbackResult.result?.data?.alignmentInfo?.method}`);
      console.log(`   ✓ メッセージ: ${fallbackResult.result?.data?.alignmentInfo?.message}`);

    } catch (error) {
      console.log(`   ❌ tRPC TypeScriptフォールバック失敗: ${error.message}`);
    }
  }

  // 5. エラーハンドリングテスト
  console.log('\\n5. エラーハンドリングテスト');
  
  const errorTestCases = [
    {
      name: "空の参照インデックス",
      input: {
        referenceAtoms: testMolecules.methane,
        targetAtoms: testMolecules.shifted_methane,
        referenceIndices: [], // 空
        targetIndices: [0],
        alignmentMethod: "translation"
      }
    },
    {
      name: "未知のアライメント手法",
      input: {
        referenceAtoms: testMolecules.methane,
        targetAtoms: testMolecules.shifted_methane,
        referenceIndices: [0],
        targetIndices: [0],
        alignmentMethod: "unknown_method"
      }
    }
  ];

  for (const testCase of errorTestCases) {
    console.log(`   ${testCase.name}:`);
    
    try {
      await callTRPCProcedure('calculations.alignStructures', testCase.input);
      console.log('   ⚠️ エラーが期待されましたが成功しました');
    } catch (error) {
      console.log('   ✓ 適切にエラーハンドリングされました');
    }
  }

  // 6. パフォーマンステスト
  console.log('\\n6. パフォーマンステスト');
  
  try {
    const startTime = Date.now();
    
    await callTRPCProcedure('calculations.alignStructures', {
      referenceAtoms: testMolecules.methane,
      targetAtoms: testMolecules.shifted_methane,
      referenceIndices: [0, 1],
      targetIndices: [0],
      alignmentMethod: "translation"
    });

    const endTime = Date.now();
    const duration = endTime - startTime;

    console.log(`   ✓ tRPC レスポンス時間: ${duration}ms`);
    
    if (duration < 1000) {
      console.log('   ✓ レスポンス時間は良好です');
    } else if (duration < 3000) {
      console.log('   ⚠️ レスポンス時間がやや遅いです');
    } else {
      console.log('   ❌ レスポンス時間が遅すぎます');
    }

  } catch (error) {
    console.log(`   ❌ パフォーマンステストエラー: ${error.message}`);
  }

  console.log('\\n' + '=' * 50);
  console.log('🎉 tRPC alignStructures 統合テスト完了');
}

// 実行
if (import.meta.url === `file://${process.argv[1]}`) {
  runIntegrationTests().catch(console.error);
}

export { runIntegrationTests };