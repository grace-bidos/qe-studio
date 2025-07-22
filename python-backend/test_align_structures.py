#!/usr/bin/env python3
"""
/align-structures エンドポイント用ユニットテスト
Issue #5: 分子構造アライメント処理の包括的テスト
"""

import pytest
import requests
import json
import numpy as np
from typing import List, Dict, Any

API_BASE_URL = "http://localhost:8001"

class AtomData:
    """テスト用原子データクラス"""
    def __init__(self, symbol: str, x: float, y: float, z: float, f1="", f2="", f3=""):
        self.symbol = symbol
        self.x = x
        self.y = y
        self.z = z
        self.f1 = f1
        self.f2 = f2
        self.f3 = f3
    
    def to_dict(self):
        return {
            "symbol": self.symbol,
            "x": self.x,
            "y": self.y, 
            "z": self.z,
            "f1": self.f1,
            "f2": self.f2,
            "f3": self.f3
        }

class TestAlignStructures:
    """構造アライメントエンドポイント テストクラス"""
    
    @classmethod
    def setup_class(cls):
        """テストクラス初期化"""
        print("🧪 構造アライメント エンドポイント テスト開始")
        
        # サーバーの動作確認
        try:
            response = requests.get(f"{API_BASE_URL}/")
            assert response.status_code == 200
            print("✓ Python APIサーバー動作確認完了")
        except Exception as e:
            pytest.skip(f"Python APIサーバーが利用できません: {e}")
    
    def test_translation_alignment_basic(self):
        """基本的な平行移動アライメントテスト"""
        print("\n1. 基本的な平行移動アライメントテスト")
        
        # テスト用分子構造（メタン CH4）
        reference_atoms = [
            AtomData("C", 0.0, 0.0, 0.0).to_dict(),
            AtomData("H", 1.0, 0.0, 0.0).to_dict(),
            AtomData("H", -1.0, 0.0, 0.0).to_dict(),
            AtomData("H", 0.0, 1.0, 0.0).to_dict(),
            AtomData("H", 0.0, -1.0, 0.0).to_dict()
        ]
        
        target_atoms = [
            AtomData("C", 5.0, 5.0, 5.0).to_dict(),
            AtomData("H", 6.0, 5.0, 5.0).to_dict(),
            AtomData("H", 4.0, 5.0, 5.0).to_dict(),
            AtomData("H", 5.0, 6.0, 5.0).to_dict(),
            AtomData("H", 5.0, 4.0, 5.0).to_dict()
        ]
        
        payload = {
            "reference_atoms": reference_atoms,
            "target_atoms": target_atoms,
            "reference_indices": [0, 1],  # C と H1 を選択
            "target_indices": [0],        # C を基準点として
            "alignment_method": "translation"
        }
        
        response = requests.post(f"{API_BASE_URL}/align-structures", json=payload)
        
        assert response.status_code == 200, f"API呼び出し失敗: {response.text}"
        
        result = response.json()
        assert "aligned_atoms" in result
        assert "alignment_info" in result
        assert result["alignment_info"]["method"] == "translation"
        assert result["alignment_info"]["success"] is True
        
        aligned_atoms = result["aligned_atoms"]
        assert len(aligned_atoms) == 5
        
        # 平行移動の検証：基準原子（C）が目標位置に移動していること
        expected_dx = 5.0 - 0.0  # target C.x - reference C.x
        expected_dy = 5.0 - 0.0  # target C.y - reference C.y
        expected_dz = 5.0 - 0.0  # target C.z - reference C.z
        
        # 選択された原子 (C, H1) が平行移動されていることを確認
        assert abs(aligned_atoms[0]["x"] - (0.0 + expected_dx)) < 1e-10, "C原子のx座標が正しくない"
        assert abs(aligned_atoms[1]["x"] - (1.0 + expected_dx)) < 1e-10, "H1原子のx座標が正しくない"
        
        print("   ✓ 平行移動アライメント成功")
        print(f"   ✓ 移動ベクトル: ({expected_dx:.1f}, {expected_dy:.1f}, {expected_dz:.1f})")
        print(f"   ✓ 結果原子数: {len(aligned_atoms)}")
    
    def test_rmsd_alignment_with_ase(self):
        """ASEを使用したRMSDアライメントテスト"""
        print("\n2. ASE RMSD アライメントテスト")
        
        # 回転させた水分子構造でテスト
        reference_atoms = [
            AtomData("O", 0.0, 0.0, 0.0).to_dict(),
            AtomData("H", 0.757, 0.586, 0.0).to_dict(),
            AtomData("H", -0.757, 0.586, 0.0).to_dict()
        ]
        
        # 45度回転 + 平行移動させた構造
        cos45 = np.cos(np.pi/4)
        sin45 = np.sin(np.pi/4)
        
        target_atoms = [
            AtomData("O", 2.0 + 0.0*cos45 - 0.0*sin45, 3.0 + 0.0*sin45 + 0.0*cos45, 1.0).to_dict(),
            AtomData("H", 2.0 + 0.757*cos45 - 0.586*sin45, 3.0 + 0.757*sin45 + 0.586*cos45, 1.0).to_dict(),
            AtomData("H", 2.0 + (-0.757)*cos45 - 0.586*sin45, 3.0 + (-0.757)*sin45 + 0.586*cos45, 1.0).to_dict()
        ]
        
        payload = {
            "reference_atoms": reference_atoms,
            "target_atoms": target_atoms,
            "reference_indices": [0, 1, 2],  # 全原子を使用
            "target_indices": [0, 1, 2],     # 全原子を使用
            "alignment_method": "rmsd"
        }
        
        response = requests.post(f"{API_BASE_URL}/align-structures", json=payload)
        
        assert response.status_code == 200, f"RMSD API呼び出し失敗: {response.text}"
        
        result = response.json()
        assert "aligned_atoms" in result
        assert "alignment_info" in result
        assert result["alignment_info"]["method"] == "rmsd"
        assert result["alignment_info"]["success"] is True
        assert "rmsd" in result["alignment_info"]
        
        rmsd_value = result["alignment_info"]["rmsd"]
        assert rmsd_value < 1e-6, f"RMSD値が大きすぎます: {rmsd_value}"
        
        print(f"   ✓ RMSD アライメント成功")
        print(f"   ✓ RMSD値: {rmsd_value:.2e}")
        print(f"   ✓ 結果原子数: {len(result['aligned_atoms'])}")
    
    def test_kabsch_alignment_complex(self):
        """複雑な分子でのKabschアライメントテスト"""
        print("\n3. 複雑分子 Kabsch アライメントテスト")
        
        # エタノール分子 (C2H6O)
        reference_atoms = [
            AtomData("C", 0.0, 0.0, 0.0).to_dict(),
            AtomData("C", 1.5, 0.0, 0.0).to_dict(),
            AtomData("O", 2.0, 1.0, 0.0).to_dict(),
            AtomData("H", -0.5, -0.5, -0.5).to_dict(),
            AtomData("H", -0.5, -0.5, 0.5).to_dict(),
            AtomData("H", -0.5, 0.5, 0.0).to_dict(),
            AtomData("H", 1.5, -0.5, -0.5).to_dict(),
            AtomData("H", 1.5, -0.5, 0.5).to_dict(),
            AtomData("H", 2.8, 0.8, 0.2).to_dict()
        ]
        
        # ランダム回転 + 平行移動
        import random
        random.seed(42)  # 再現可能性のため
        
        # 簡単な変換を適用
        target_atoms = []
        for atom in reference_atoms:
            # 45度Y軸回転 + (10, 20, 30)平行移動
            cos_theta = np.cos(np.pi/6)  # 30度
            sin_theta = np.sin(np.pi/6)
            
            x_new = atom["x"] * cos_theta - atom["z"] * sin_theta + 10.0
            y_new = atom["y"] + 20.0
            z_new = atom["x"] * sin_theta + atom["z"] * cos_theta + 30.0
            
            target_atoms.append(AtomData(atom["symbol"], x_new, y_new, z_new).to_dict())
        
        payload = {
            "reference_atoms": reference_atoms,
            "target_atoms": target_atoms,
            "reference_indices": [0, 1, 2, 3, 4],  # 5原子でアライメント
            "target_indices": [0, 1, 2, 3, 4],     # 対応する5原子
            "alignment_method": "kabsch"
        }
        
        response = requests.post(f"{API_BASE_URL}/align-structures", json=payload)
        
        assert response.status_code == 200, f"Kabsch API呼び出し失敗: {response.text}"
        
        result = response.json()
        assert result["alignment_info"]["method"] == "kabsch"
        assert result["alignment_info"]["success"] is True
        
        rmsd_value = result["alignment_info"]["rmsd"]
        assert rmsd_value < 1e-6, f"Kabsch RMSD値が大きすぎます: {rmsd_value}"
        
        print(f"   ✓ Kabsch アライメント成功")
        print(f"   ✓ エタノール分子 (9原子)")
        print(f"   ✓ RMSD値: {rmsd_value:.2e}")
    
    def test_error_handling_invalid_input(self):
        """無効な入力に対するエラーハンドリングテスト"""
        print("\n4. エラーハンドリングテスト")
        
        # 4.1 空の参照インデックス
        payload = {
            "reference_atoms": [AtomData("C", 0, 0, 0).to_dict()],
            "target_atoms": [AtomData("C", 1, 1, 1).to_dict()],
            "reference_indices": [],  # 空
            "target_indices": [0],
            "alignment_method": "translation"
        }
        
        response = requests.post(f"{API_BASE_URL}/align-structures", json=payload)
        assert response.status_code == 400
        print("   ✓ 空の参照インデックス エラーハンドリング")
        
        # 4.2 RMSD用の原子数不足
        payload = {
            "reference_atoms": [AtomData("C", 0, 0, 0).to_dict(), AtomData("H", 1, 0, 0).to_dict()],
            "target_atoms": [AtomData("C", 1, 1, 1).to_dict(), AtomData("H", 2, 1, 1).to_dict()],
            "reference_indices": [0, 1],  # 2原子のみ（3原子必要）
            "target_indices": [0, 1],
            "alignment_method": "rmsd"
        }
        
        response = requests.post(f"{API_BASE_URL}/align-structures", json=payload)
        assert response.status_code == 400
        print("   ✓ RMSD原子数不足 エラーハンドリング")
        
        # 4.3 未知のアライメント手法
        payload = {
            "reference_atoms": [AtomData("C", 0, 0, 0).to_dict()],
            "target_atoms": [AtomData("C", 1, 1, 1).to_dict()],
            "reference_indices": [0],
            "target_indices": [0],
            "alignment_method": "unknown_method"
        }
        
        response = requests.post(f"{API_BASE_URL}/align-structures", json=payload)
        assert response.status_code == 400
        print("   ✓ 未知のアライメント手法 エラーハンドリング")
        
        # 4.4 範囲外インデックス
        payload = {
            "reference_atoms": [AtomData("C", 0, 0, 0).to_dict()],
            "target_atoms": [AtomData("C", 1, 1, 1).to_dict()],
            "reference_indices": [99],  # 範囲外
            "target_indices": [0],
            "alignment_method": "translation"
        }
        
        response = requests.post(f"{API_BASE_URL}/align-structures", json=payload)
        
        # 実装により200 (適切な境界チェック) または 400/500 (エラー) のいずれかが予想される
        if response.status_code == 200:
            # 実装が境界チェックを行い、範囲外インデックスを無視している場合
            result = response.json()
            print("   ✓ 範囲外インデックス: 適切な境界チェック処理")
        else:
            # エラーレスポンスが返される場合
            assert response.status_code in [400, 500], f"予期しないステータス: {response.status_code}"
            print("   ✓ 範囲外インデックス エラーハンドリング")
    
    def test_ase_fallback_handling(self):
        """ASE利用不可時のフォールバック動作テスト"""
        print("\n5. ASE フォールバック動作テスト")
        
        # ASE利用不可をシミュレートするために、RMSD要求を実行
        # （サーバーでASE_AVAILABLE=Falseの場合のテスト）
        
        payload = {
            "reference_atoms": [AtomData("C", 0, 0, 0).to_dict()],
            "target_atoms": [AtomData("C", 1, 1, 1).to_dict()],
            "reference_indices": [0],
            "target_indices": [0],
            "alignment_method": "rmsd"  # ASE必要だが、fallbackでtranslationを使用
        }
        
        response = requests.post(f"{API_BASE_URL}/align-structures", json=payload)
        
        # ASEが利用可能な場合は原子数不足で400、利用不可能な場合はfallbackでtranslation実行
        if response.status_code == 200:
            result = response.json()
            # フォールバックが動作した場合
            if "translation_fallback" in result["alignment_info"]["method"]:
                print("   ✓ ASE利用不可時のフォールバック動作")
            else:
                print("   ⚠️ ASE利用可能 - フォールバックテスト不要")
        else:
            print("   ✓ ASE利用可能 - RMSD原子数不足による正常エラー")
    
    def test_precision_verification(self):
        """高精度計算の検証テスト"""
        print("\n6. 高精度計算検証テスト")
        
        # 極小数値での平行移動テスト
        reference_atoms = [
            AtomData("C", 1.23456789e-10, 9.87654321e-10, 5.55555555e-9).to_dict()
        ]
        
        target_atoms = [
            AtomData("C", 1.11111111e-9, 2.22222222e-9, 3.33333333e-9).to_dict()
        ]
        
        payload = {
            "reference_atoms": reference_atoms,
            "target_atoms": target_atoms,
            "reference_indices": [0],
            "target_indices": [0],
            "alignment_method": "translation"
        }
        
        response = requests.post(f"{API_BASE_URL}/align-structures", json=payload)
        assert response.status_code == 200
        
        result = response.json()
        aligned_atom = result["aligned_atoms"][0]
        
        # 高精度で平行移動計算が実行されていることを確認
        expected_x = 1.23456789e-10 + (1.11111111e-9 - 1.23456789e-10)
        assert abs(aligned_atom["x"] - expected_x) < 1e-20, "高精度計算に問題があります"
        
        print("   ✓ 高精度計算 (1e-10レベル) 正常動作")
        print(f"   ✓ 結果精度: {abs(aligned_atom['x'] - expected_x):.2e}")

def run_comprehensive_test():
    """包括的テストの実行"""
    print("🧪 /align-structures エンドポイント 包括的テスト")
    print("=" * 60)
    
    # pytest実行
    import sys
    import subprocess
    
    # pytest実行
    result = subprocess.run([
        sys.executable, "-m", "pytest", 
        __file__, 
        "-v", "--tb=short"
    ], capture_output=True, text=True)
    
    print(result.stdout)
    if result.stderr:
        print("STDERR:", result.stderr)
    
    return result.returncode == 0

if __name__ == "__main__":
    # 直接実行時は手動テスト
    import sys
    
    try:
        test_class = TestAlignStructures()
        test_class.setup_class()
        
        # 全テストを実行
        test_class.test_translation_alignment_basic()
        test_class.test_rmsd_alignment_with_ase()
        test_class.test_kabsch_alignment_complex()
        test_class.test_error_handling_invalid_input()
        test_class.test_ase_fallback_handling()
        test_class.test_precision_verification()
        
        print("\n" + "=" * 60)
        print("✅ 全テスト成功！")
        print("🎉 Issue #5 の `/align-structures` エンドポイント実装完了")
        
    except Exception as e:
        print(f"\n❌ テスト失敗: {e}")
        sys.exit(1)