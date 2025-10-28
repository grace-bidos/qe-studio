#!/usr/bin/env python3
"""
ASE Alignment Research & Design
Python/ASE アライメント機能の調査・設計
"""

import numpy as np
from typing import List, Dict, Tuple, Optional
from dataclasses import dataclass

try:
    from ase import Atoms
    from ase.geometry import get_distances
    import scipy.optimize
    ASE_AVAILABLE = True
except ImportError:
    ASE_AVAILABLE = False

@dataclass 
class AtomData:
    """原子データ構造 (FastAPI Pydantic model template)"""
    symbol: str
    x: float
    y: float
    z: float
    f1: str = ""
    f2: str = ""
    f3: str = ""

class AlignmentDesign:
    """アライメントアルゴリズム設計クラス"""
    
    @staticmethod
    def translation_alignment(reference_atoms: List[AtomData], 
                            target_atoms: List[AtomData],
                            reference_indices: List[int],
                            target_indices: List[int]) -> List[AtomData]:
        """
        単純平行移動アライメント (既存TypeScript互換)
        
        Args:
            reference_atoms: 基準構造 (Table A)
            target_atoms: 対象構造 (Table B) 
            reference_indices: 基準構造での選択原子インデックス
            target_indices: 対象構造での基準点インデックス (1個のみ)
            
        Returns:
            アライメント後の原子リスト
        """
        if len(target_indices) != 1:
            raise ValueError("Translation alignment requires exactly 1 target reference point")
            
        if not reference_indices:
            raise ValueError("No reference atoms selected")
            
        # 基準点の計算 (既存TypeScriptロジック)
        target_ref_idx = target_indices[0]
        ref_ref_idx = target_ref_idx  # TypeScriptでは同じインデックスを使用
        
        if (target_ref_idx >= len(target_atoms) or 
            ref_ref_idx >= len(reference_atoms)):
            raise IndexError("Reference indices out of bounds")
        
        # 平行移動ベクトル計算
        target_ref = target_atoms[target_ref_idx]
        ref_ref = reference_atoms[ref_ref_idx] 
        
        dx = target_ref.x - ref_ref.x
        dy = target_ref.y - ref_ref.y
        dz = target_ref.z - ref_ref.z
        
        # 結果構造の作成 (target_atomsをベースに更新)
        result_atoms = [AtomData(**atom.__dict__) for atom in target_atoms]
        
        # 選択された原子を平行移動してコピー
        for ref_idx in reference_indices:
            if ref_idx < len(reference_atoms) and ref_idx < len(result_atoms):
                ref_atom = reference_atoms[ref_idx]
                result_atoms[ref_idx] = AtomData(
                    symbol=ref_atom.symbol,
                    x=ref_atom.x + dx,
                    y=ref_atom.y + dy, 
                    z=ref_atom.z + dz,
                    f1=ref_atom.f1,
                    f2=ref_atom.f2,
                    f3=ref_atom.f3
                )
        
        return result_atoms
    
    @staticmethod
    def rmsd_alignment(reference_atoms: List[AtomData],
                      target_atoms: List[AtomData], 
                      reference_indices: List[int],
                      target_indices: List[int]) -> Tuple[List[AtomData], float]:
        """
        RMSD最小化アライメント (ASE使用)
        
        Args:
            reference_atoms: 基準構造
            target_atoms: 対象構造
            reference_indices: 基準構造でのアライメント対象原子
            target_indices: 対象構造でのアライメント対象原子
            
        Returns:
            (アライメント後原子リスト, RMSD値)
        """
        if not ASE_AVAILABLE:
            raise RuntimeError("ASE not available for RMSD alignment")
            
        if len(reference_indices) != len(target_indices):
            raise ValueError("Reference and target indices must have same length")
            
        if len(reference_indices) < 3:
            raise ValueError("RMSD alignment requires at least 3 atom pairs")
        
        # ASE Atomsオブジェクト作成
        ref_positions = np.array([[atom.x, atom.y, atom.z] for atom in reference_atoms])
        target_positions = np.array([[atom.x, atom.y, atom.z] for atom in target_atoms])
        
        # アライメント対象原子の座標抽出
        ref_align_pos = ref_positions[reference_indices]
        target_align_pos = target_positions[target_indices]
        
        # Kabschアルゴリズムによる最適変換行列計算
        rotation_matrix, translation_vector = AlignmentDesign._kabsch_algorithm(
            ref_align_pos, target_align_pos
        )
        
        # 全原子に変換を適用
        transformed_positions = (ref_positions @ rotation_matrix.T) + translation_vector
        
        # 結果原子リスト作成
        result_atoms = []
        for i, atom in enumerate(reference_atoms):
            new_pos = transformed_positions[i]
            result_atoms.append(AtomData(
                symbol=atom.symbol,
                x=float(new_pos[0]),
                y=float(new_pos[1]),
                z=float(new_pos[2]),
                f1=atom.f1,
                f2=atom.f2,
                f3=atom.f3
            ))
        
        # RMSD計算
        rmsd = AlignmentDesign._calculate_rmsd(
            transformed_positions[reference_indices],
            target_positions[target_indices]
        )
        
        return result_atoms, rmsd
    
    @staticmethod
    def _kabsch_algorithm(P: np.ndarray, Q: np.ndarray) -> Tuple[np.ndarray, np.ndarray]:
        """
        Kabschアルゴリズム実装
        3D座標セットの最適重ね合わせ
        
        Args:
            P: 基準座標 (N, 3)
            Q: 対象座標 (N, 3)
            
        Returns:
            (回転行列, 平行移動ベクトル)
        """
        # 重心を原点に移動
        centroid_P = np.mean(P, axis=0)
        centroid_Q = np.mean(Q, axis=0)
        
        P_centered = P - centroid_P
        Q_centered = Q - centroid_Q
        
        # 相関行列計算
        H = P_centered.T @ Q_centered
        
        # SVD分解
        U, S, Vt = np.linalg.svd(H)
        
        # 回転行列計算
        R = Vt.T @ U.T
        
        # 鏡映の修正 (det(R) < 0の場合)
        if np.linalg.det(R) < 0:
            Vt[-1, :] *= -1
            R = Vt.T @ U.T
        
        # 平行移動ベクトル
        t = centroid_Q - centroid_P @ R.T
        
        return R, t
    
    @staticmethod
    def _calculate_rmsd(P: np.ndarray, Q: np.ndarray) -> float:
        """RMSD計算"""
        diff = P - Q
        return np.sqrt(np.mean(np.sum(diff**2, axis=1)))

def design_api_structure():
    """API設計構造の定義"""
    
    api_design = {
        "endpoint": "POST /align-structures",
        "request_model": {
            "reference_atoms": "List[AtomData]",
            "target_atoms": "List[AtomData]", 
            "reference_indices": "List[int]",
            "target_indices": "List[int]",
            "alignment_method": "str",  # 'translation', 'rmsd', 'kabsch'
            "options": "Optional[Dict]"
        },
        "response_model": {
            "aligned_atoms": "List[AtomData]",
            "alignment_info": {
                "method": "str",
                "rmsd": "Optional[float]",
                "rotation_matrix": "Optional[List[List[float]]]",
                "translation_vector": "Optional[List[float]]",
                "success": "bool",
                "message": "str"
            }
        },
        "alignment_methods": {
            "translation": "Simple translation (TypeScript compatible)",
            "rmsd": "RMSD minimization with Kabsch algorithm", 
            "kabsch": "Full Kabsch alignment with quality metrics"
        }
    }
    
    return api_design

if __name__ == "__main__":
    print("🔬 ASE Alignment Research & Design")
    print(f"ASE Available: {ASE_AVAILABLE}")
    
    if ASE_AVAILABLE:
        print("✓ ASE integration ready")
        print("✓ Kabsch algorithm implementation ready")
        print("✓ RMSD calculation ready")
    else:
        print("⚠️  ASE not available - fallback to translation only")
    
    design = design_api_structure()
    print(f"\n📋 API Design Structure:")
    print(f"Endpoint: {design['endpoint']}")
    print(f"Methods: {list(design['alignment_methods'].keys())}")
    print(f"Request Model: {list(design['request_model'].keys())}")
    print(f"Response Model: {list(design['response_model'].keys())}")