#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
「分子アライメント総合検証」シナリオの期待結果生成スクリプト
T3 Stack実装と同じロジックで期待される最終結果を計算する
"""

import re
import json
import math
from dataclasses import dataclass
from typing import List, Tuple, Optional
from copy import deepcopy


@dataclass
class Atom:
    symbol: str
    x: float
    y: float
    z: float
    f1: str = ""
    f2: str = ""
    f3: str = ""

    def xyz_line(self) -> str:
        return f"{self.symbol} {self.x:.10f} {self.y:.10f} {self.z:.10f} {self.f1} {self.f2} {self.f3}".rstrip()


def load_xyz_file(filename: str) -> List[Atom]:
    """XYZファイルを読み込んでAtomリストを返す"""
    atoms = []
    with open(filename, 'r') as f:
        for line in f:
            parts = line.strip().split()
            if len(parts) >= 4:
                atoms.append(Atom(
                    symbol=parts[0],
                    x=float(parts[1]),
                    y=float(parts[2]),
                    z=float(parts[3]),
                    f1=parts[4] if len(parts) > 4 else "",
                    f2=parts[5] if len(parts) > 5 else "",
                    f3=parts[6] if len(parts) > 6 else ""
                ))
    return atoms


def calculate_distance(a1: Atom, a2: Atom) -> float:
    """原子間距離を計算"""
    return math.sqrt((a1.x-a2.x)**2 + (a1.y-a2.y)**2 + (a1.z-a2.z)**2)


class TableLogic:
    """AtomTableのロジック（T3 Stack実装と同様）"""
    
    def __init__(self, name: str):
        self.name = name
        self._original_atoms_on_load: List[Atom] = []
        self._currently_displayed_atoms: List[Atom] = []

    def load_atoms(self, atoms: List[Atom]):
        self._original_atoms_on_load = deepcopy(atoms)
        self._currently_displayed_atoms = deepcopy(atoms)

    def get_atoms(self) -> List[Atom]:
        return deepcopy(self._currently_displayed_atoms)

    def shift_selected(self, selected_indices: List[int], dx: float, dy: float, dz: float):
        """選択された原子をシフト（T3 Stack実装方式）"""
        new_atoms = deepcopy(self._currently_displayed_atoms)
        for row_index in selected_indices:
            if 0 <= row_index < len(new_atoms):
                atom = new_atoms[row_index]
                atom.x += dx
                atom.y += dy
                atom.z += dz
        self._currently_displayed_atoms = new_atoms

    def apply_global_shift(self, shift_x: float, shift_y: float, shift_z: float):
        """グローバルシフトを適用（T3 Stack実装方式）"""
        if not self._original_atoms_on_load:
            return
        
        shifted_atoms = []
        for atom in self._original_atoms_on_load:
            shifted_atoms.append(Atom(
                atom.symbol,
                atom.x - shift_x,
                atom.y - shift_y,
                atom.z - shift_z,
                atom.f1, atom.f2, atom.f3
            ))
        
        self._currently_displayed_atoms = shifted_atoms

    def revert_global_shift(self):
        """グローバルシフトを元に戻す"""
        if not self._original_atoms_on_load:
            self._currently_displayed_atoms = []
            return
        self._currently_displayed_atoms = deepcopy(self._original_atoms_on_load)

    def commit_current_state(self):
        """現在の状態を確定"""
        self._original_atoms_on_load = deepcopy(self._currently_displayed_atoms)


def align_copy_logic(atoms_a: List[Atom], atoms_b: List[Atom], 
                    selected_rows_a: List[int], selected_rows_b: List[int]) -> List[Atom]:
    """アライメントコピーロジック（T3 Stack実装方式）"""
    
    if len(selected_rows_a) == 0:
        raise ValueError('Table A で行を選択してください.')
    if len(selected_rows_b) != 1:
        raise ValueError('Table B で基準となる行を1行だけ選択してください.')

    ref_b_idx = selected_rows_b[0]
    if ref_b_idx >= len(atoms_b):
        raise ValueError(f'Table B で選択された基準行 {ref_b_idx + 1} は無効です。')

    ref_a_idx_for_delta = ref_b_idx
    if ref_a_idx_for_delta >= len(atoms_a):
        raise ValueError(f'Table A の対応する基準行 {ref_a_idx_for_delta + 1} は無効です。')

    ref_atom_a = atoms_a[ref_a_idx_for_delta]
    ref_atom_b = atoms_b[ref_b_idx]
    
    dx = ref_atom_b.x - ref_atom_a.x
    dy = ref_atom_b.y - ref_atom_a.y
    dz = ref_atom_b.z - ref_atom_a.z

    new_atoms_b = deepcopy(atoms_b)
    for r_a_idx in selected_rows_a:
        if r_a_idx < len(atoms_a):
            atom_from_a = atoms_a[r_a_idx]
            target_idx = r_a_idx
            if target_idx < len(new_atoms_b):
                new_atoms_b[target_idx] = Atom(
                    atom_from_a.symbol,
                    atom_from_a.x + dx,
                    atom_from_a.y + dy,
                    atom_from_a.z + dz,
                    atom_from_a.f1,
                    atom_from_a.f2,
                    atom_from_a.f3
                )
    
    return new_atoms_b


def execute_verification_scenario():
    """「分子アライメント総合検証」シナリオを実行"""
    
    print("=== 分子アライメント総合検証シナリオ実行 ===")
    
    # 初期データ読み込み
    table_a = TableLogic("A")
    table_b = TableLogic("B")
    
    atoms_a_initial = load_xyz_file("verification_package/input_data_A.xyz")
    atoms_b_initial = load_xyz_file("verification_package/input_data_B.xyz")
    
    table_a.load_atoms(atoms_a_initial)
    table_b.load_atoms(atoms_b_initial)
    
    print(f"Table A: {len(atoms_a_initial)} 原子読み込み")
    print(f"Table B: {len(atoms_b_initial)} 原子読み込み")
    
    # 操作記録用のログ
    operation_log = []
    
    # ステップ1: Table Aで特定の原子（0, 2, 4番目）をシフト
    print("\nステップ1: Table A原子 0, 2, 4 をシフト (dx=1.0, dy=-0.5, dz=2.0)")
    table_a.shift_selected([0, 2, 4], 1.0, -0.5, 2.0)
    operation_log.append({
        "step": 1,
        "operation": "shift_selected",
        "table": "A",
        "selected_indices": [0, 2, 4],
        "dx": 1.0, "dy": -0.5, "dz": 2.0
    })
    
    # ステップ2: Table Bで特定の原子（1, 3, 5番目）をシフト
    print("ステップ2: Table B原子 1, 3, 5 をシフト (dx=-2.0, dy=1.5, dz=-1.0)")
    table_b.shift_selected([1, 3, 5], -2.0, 1.5, -1.0)
    operation_log.append({
        "step": 2,
        "operation": "shift_selected", 
        "table": "B",
        "selected_indices": [1, 3, 5],
        "dx": -2.0, "dy": 1.5, "dz": -1.0
    })
    
    # ステップ3: Table Aの原子5番目を基準にグローバルシフト適用
    atoms_a_current = table_a.get_atoms()
    reference_atom = atoms_a_current[5]  # 6番目の原子（0ベース）
    print(f"ステップ3: Table A原子 5 (座標: {reference_atom.x:.3f}, {reference_atom.y:.3f}, {reference_atom.z:.3f}) を基準にグローバルシフト")
    table_a.apply_global_shift(reference_atom.x, reference_atom.y, reference_atom.z)
    operation_log.append({
        "step": 3,
        "operation": "global_shift",
        "table": "A",
        "shift_x": reference_atom.x,
        "shift_y": reference_atom.y, 
        "shift_z": reference_atom.z
    })
    
    # ステップ4: アライメント実行（Table A原子 0, 1, 2 → Table B原子 3 を基準）
    print("ステップ4: アライメント - Table A原子 0, 1, 2 → Table B原子 3 を基準")
    atoms_a_current = table_a.get_atoms()
    atoms_b_current = table_b.get_atoms()
    aligned_atoms_b = align_copy_logic(atoms_a_current, atoms_b_current, [0, 1, 2], [3])
    table_b._currently_displayed_atoms = aligned_atoms_b
    operation_log.append({
        "step": 4,
        "operation": "align_copy",
        "selected_rows_a": [0, 1, 2],
        "selected_rows_b": [3]
    })
    
    # ステップ5: 座標確定
    print("ステップ5: 両テーブルの座標を確定")
    table_a.commit_current_state()
    table_b.commit_current_state()
    operation_log.append({
        "step": 5,
        "operation": "commit_both_tables"
    })
    
    # 最終結果の取得
    final_atoms_a = table_a.get_atoms()
    final_atoms_b = table_b.get_atoms()
    
    # 距離計算
    distances = []
    min_count = min(len(final_atoms_a), len(final_atoms_b))
    for i in range(min_count):
        distance = calculate_distance(final_atoms_a[i], final_atoms_b[i])
        distances.append({
            "index": i,
            "atom_a": final_atoms_a[i].symbol,
            "atom_b": final_atoms_b[i].symbol,
            "distance": distance
        })
    
    return {
        "scenario": "分子アライメント総合検証",
        "operation_log": operation_log,
        "final_atoms_a": final_atoms_a,
        "final_atoms_b": final_atoms_b,
        "distances": distances
    }


def save_expected_results(results):
    """期待結果をファイルに保存"""
    
    # 最終座標をXYZファイルとして保存
    with open("verification_package/expected_final_A.xyz", "w") as f:
        for atom in results["final_atoms_a"]:
            f.write(atom.xyz_line() + "\n")
    
    with open("verification_package/expected_final_B.xyz", "w") as f:
        for atom in results["final_atoms_b"]:
            f.write(atom.xyz_line() + "\n")
    
    # 距離データを保存
    with open("verification_package/expected_distances.txt", "w") as f:
        f.write("Index\tAtom_A\tAtom_B\tDistance\n")
        for dist in results["distances"]:
            f.write(f"{dist['index']}\t{dist['atom_a']}\t{dist['atom_b']}\t{dist['distance']:.6f}\n")
    
    # 操作ログをJSONで保存
    with open("verification_package/operation_log.json", "w", encoding="utf-8") as f:
        json.dump(results["operation_log"], f, indent=2, ensure_ascii=False)
    
    # 検証サマリー
    summary = {
        "scenario": results["scenario"],
        "total_operations": len(results["operation_log"]),
        "final_atom_count_a": len(results["final_atoms_a"]),
        "final_atom_count_b": len(results["final_atoms_b"]),
        "distance_calculations": len(results["distances"]),
        "verification_tolerance": 1e-6,  # UI操作による誤差を考慮
        "files_generated": [
            "expected_final_A.xyz",
            "expected_final_B.xyz", 
            "expected_distances.txt",
            "operation_log.json"
        ]
    }
    
    with open("verification_package/expected_results_summary.json", "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2, ensure_ascii=False)
    
    print("\n=== 期待結果ファイル生成完了 ===")
    print("生成されたファイル:")
    for file in summary["files_generated"]:
        print(f"  - verification_package/{file}")
    print("  - verification_package/expected_results_summary.json")


def main():
    # 検証シナリオを実行
    results = execute_verification_scenario()
    
    # 結果をファイルに保存
    save_expected_results(results)
    
    # 概要を表示
    print(f"\n=== シナリオ完了 ===")
    print(f"操作数: {len(results['operation_log'])}")
    print(f"Table A最終原子数: {len(results['final_atoms_a'])}")
    print(f"Table B最終原子数: {len(results['final_atoms_b'])}")
    print(f"計算された距離数: {len(results['distances'])}")


if __name__ == "__main__":
    main()