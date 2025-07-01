#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
PyQt検証結果比較ツール
ユーザーがPyQtプロトタイプで得た結果と期待値を比較し、検証の成否を判定する
"""

import os
import sys
import math
import json
from typing import List, Dict, Tuple, Optional
from dataclasses import dataclass


@dataclass
class Atom:
    symbol: str
    x: float
    y: float
    z: float
    f1: str = ""
    f2: str = ""
    f3: str = ""


def parse_xyz_file(filename: str) -> List[Atom]:
    """XYZファイルをパースしてAtomリストを返す"""
    atoms = []
    try:
        with open(filename, 'r', encoding='utf-8') as f:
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
    except FileNotFoundError:
        print(f"エラー: ファイルが見つかりません - {filename}")
        return []
    except Exception as e:
        print(f"エラー: ファイル読み込み失敗 - {filename}: {e}")
        return []
    
    return atoms


def parse_distance_file(filename: str) -> List[Dict]:
    """距離ファイルをパースして距離データリストを返す"""
    distances = []
    try:
        with open(filename, 'r', encoding='utf-8') as f:
            lines = f.readlines()
            for i, line in enumerate(lines[1:], 1):  # ヘッダー行をスキップ
                parts = line.strip().split('\t')
                if len(parts) >= 4:
                    try:
                        distances.append({
                            'index': int(parts[0]),
                            'atom_a': parts[1],
                            'atom_b': parts[2],
                            'distance': float(parts[3])
                        })
                    except ValueError as e:
                        print(f"警告: 距離ファイルの{i+1}行目をスキップ - {e}")
                        continue
    except FileNotFoundError:
        print(f"エラー: ファイルが見つかりません - {filename}")
        return []
    except Exception as e:
        print(f"エラー: 距離ファイル読み込み失敗 - {filename}: {e}")
        return []
    
    return distances


def compare_coordinates(actual_atoms: List[Atom], expected_atoms: List[Atom], 
                       tolerance: float = 1e-6) -> Dict:
    """座標データを比較"""
    
    comparison = {
        'count_match': len(actual_atoms) == len(expected_atoms),
        'actual_count': len(actual_atoms),
        'expected_count': len(expected_atoms),
        'differences': [],
        'max_diff': 0.0,
        'all_within_tolerance': True,
        'tolerance_used': tolerance
    }
    
    if not comparison['count_match']:
        comparison['all_within_tolerance'] = False
        comparison['differences'].append({
            'type': 'count_mismatch',
            'message': f"原子数が一致しません: 実際={len(actual_atoms)}, 期待={len(expected_atoms)}"
        })
    
    min_count = min(len(actual_atoms), len(expected_atoms))
    
    for i in range(min_count):
        actual = actual_atoms[i]
        expected = expected_atoms[i]
        
        # シンボル比較
        if actual.symbol != expected.symbol:
            comparison['all_within_tolerance'] = False
            comparison['differences'].append({
                'type': 'symbol_mismatch',
                'index': i,
                'actual_symbol': actual.symbol,
                'expected_symbol': expected.symbol
            })
        
        # 座標比較
        dx = abs(actual.x - expected.x)
        dy = abs(actual.y - expected.y)
        dz = abs(actual.z - expected.z)
        max_coord_diff = max(dx, dy, dz)
        
        comparison['max_diff'] = max(comparison['max_diff'], max_coord_diff)
        
        if max_coord_diff > tolerance:
            comparison['all_within_tolerance'] = False
            comparison['differences'].append({
                'type': 'coordinate_diff',
                'index': i,
                'actual_coords': (actual.x, actual.y, actual.z),
                'expected_coords': (expected.x, expected.y, expected.z),
                'diff_x': dx,
                'diff_y': dy,
                'diff_z': dz,
                'max_diff': max_coord_diff
            })
    
    return comparison


def compare_distances(actual_distances: List[Dict], expected_distances: List[Dict], 
                     tolerance: float = 1e-6) -> Dict:
    """距離データを比較"""
    
    comparison = {
        'count_match': len(actual_distances) == len(expected_distances),
        'actual_count': len(actual_distances),
        'expected_count': len(expected_distances),
        'differences': [],
        'max_diff': 0.0,
        'all_within_tolerance': True,
        'tolerance_used': tolerance
    }
    
    if not comparison['count_match']:
        comparison['all_within_tolerance'] = False
        comparison['differences'].append({
            'type': 'count_mismatch',
            'message': f"距離数が一致しません: 実際={len(actual_distances)}, 期待={len(expected_distances)}"
        })
    
    min_count = min(len(actual_distances), len(expected_distances))
    
    for i in range(min_count):
        actual = actual_distances[i]
        expected = expected_distances[i]
        
        distance_diff = abs(actual['distance'] - expected['distance'])
        comparison['max_diff'] = max(comparison['max_diff'], distance_diff)
        
        if distance_diff > tolerance:
            comparison['all_within_tolerance'] = False
            comparison['differences'].append({
                'type': 'distance_diff',
                'index': i,
                'actual_distance': actual['distance'],
                'expected_distance': expected['distance'],
                'diff': distance_diff
            })
    
    return comparison


def generate_verification_report(table_a_comp: Dict, table_b_comp: Dict, 
                               distances_comp: Dict) -> str:
    """検証レポートを生成"""
    
    # 全体的な成功判定
    overall_success = (
        table_a_comp['all_within_tolerance'] and 
        table_b_comp['all_within_tolerance'] and 
        distances_comp['all_within_tolerance']
    )
    
    report_lines = [
        "# PyQtプロトタイプ検証結果レポート",
        "",
        f"検証日時: {__import__('datetime').datetime.now().strftime('%Y-%m-%d %H:%M:%S')}",
        "",
        "## 総合結果",
    ]
    
    if overall_success:
        report_lines.extend([
            "🎉 **検証成功**",
            "",
            "PyQtプロトタイプで実行された操作は、T3 Stack実装と完全に一致しています。",
            "両実装は同一の振る舞いをしており、同じ操作で同じ結果を得ることができます。",
            ""
        ])
    else:
        report_lines.extend([
            "❌ **検証失敗**",
            "",
            "期待される結果との間に差異が検出されました。",
            "詳細は以下のセクションを確認してください。",
            ""
        ])
    
    # Table A結果
    report_lines.extend([
        "## Table A 検証結果",
        ""
    ])
    
    if table_a_comp['all_within_tolerance']:
        report_lines.extend([
            "✅ **Table A: 検証成功**",
            f"- 原子数: {table_a_comp['actual_count']} (期待: {table_a_comp['expected_count']})",
            f"- 最大差分: {table_a_comp['max_diff']:.2e} (許容値: {table_a_comp['tolerance_used']:.2e})",
            ""
        ])
    else:
        report_lines.extend([
            "❌ **Table A: 検証失敗**",
            f"- 原子数: {table_a_comp['actual_count']} (期待: {table_a_comp['expected_count']})",
            f"- 最大差分: {table_a_comp['max_diff']:.2e} (許容値: {table_a_comp['tolerance_used']:.2e})",
            f"- 差分数: {len(table_a_comp['differences'])}",
            ""
        ])
        
        # 最初の3つの差分を表示
        for diff in table_a_comp['differences'][:3]:
            if diff['type'] == 'coordinate_diff':
                report_lines.append(f"  - 原子{diff['index']}: 最大差分 {diff['max_diff']:.2e}")
            elif diff['type'] == 'symbol_mismatch':
                report_lines.append(f"  - 原子{diff['index']}: シンボル不一致 ({diff['actual_symbol']} != {diff['expected_symbol']})")
        report_lines.append("")
    
    # Table B結果
    report_lines.extend([
        "## Table B 検証結果",
        ""
    ])
    
    if table_b_comp['all_within_tolerance']:
        report_lines.extend([
            "✅ **Table B: 検証成功**",
            f"- 原子数: {table_b_comp['actual_count']} (期待: {table_b_comp['expected_count']})",
            f"- 最大差分: {table_b_comp['max_diff']:.2e} (許容値: {table_b_comp['tolerance_used']:.2e})",
            ""
        ])
    else:
        report_lines.extend([
            "❌ **Table B: 検証失敗**",
            f"- 原子数: {table_b_comp['actual_count']} (期待: {table_b_comp['expected_count']})",
            f"- 最大差分: {table_b_comp['max_diff']:.2e} (許容値: {table_b_comp['tolerance_used']:.2e})",
            f"- 差分数: {len(table_b_comp['differences'])}",
            ""
        ])
        
        for diff in table_b_comp['differences'][:3]:
            if diff['type'] == 'coordinate_diff':
                report_lines.append(f"  - 原子{diff['index']}: 最大差分 {diff['max_diff']:.2e}")
            elif diff['type'] == 'symbol_mismatch':
                report_lines.append(f"  - 原子{diff['index']}: シンボル不一致 ({diff['actual_symbol']} != {diff['expected_symbol']})")
        report_lines.append("")
    
    # 距離計算結果
    report_lines.extend([
        "## 距離計算 検証結果",
        ""
    ])
    
    if distances_comp['all_within_tolerance']:
        report_lines.extend([
            "✅ **距離計算: 検証成功**",
            f"- 計算数: {distances_comp['actual_count']} (期待: {distances_comp['expected_count']})",
            f"- 最大差分: {distances_comp['max_diff']:.2e} (許容値: {distances_comp['tolerance_used']:.2e})",
            ""
        ])
    else:
        report_lines.extend([
            "❌ **距離計算: 検証失敗**",
            f"- 計算数: {distances_comp['actual_count']} (期待: {distances_comp['expected_count']})",
            f"- 最大差分: {distances_comp['max_diff']:.2e} (許容値: {distances_comp['tolerance_used']:.2e})",
            f"- 差分数: {len(distances_comp['differences'])}",
            ""
        ])
        
        for diff in distances_comp['differences'][:3]:
            if diff['type'] == 'distance_diff':
                report_lines.append(f"  - 距離{diff['index']}: 差分 {diff['diff']:.2e}")
        report_lines.append("")
    
    # 追加情報
    report_lines.extend([
        "## 技術詳細",
        f"- 許容誤差: {table_a_comp['tolerance_used']:.2e}",
        "- 比較対象: 原子座標 (x, y, z)、原子シンボル、距離計算結果",
        "- 検証方法: PyQtプロトタイプの実行結果とT3 Stack実装の期待値を比較",
        ""
    ])
    
    return "\n".join(report_lines)


def print_summary(table_a_comp: Dict, table_b_comp: Dict, distances_comp: Dict):
    """検証結果のサマリーを表示"""
    
    overall_success = (
        table_a_comp['all_within_tolerance'] and 
        table_b_comp['all_within_tolerance'] and 
        distances_comp['all_within_tolerance']
    )
    
    print("=" * 60)
    print("             PyQt検証結果サマリー")
    print("=" * 60)
    
    if overall_success:
        print("🎉 検証成功: PyQtプロトタイプとT3 Stack実装が一致")
    else:
        print("❌ 検証失敗: 差異が検出されました")
    
    print()
    print(f"Table A:   {'✅ 成功' if table_a_comp['all_within_tolerance'] else '❌ 失敗'}")
    print(f"Table B:   {'✅ 成功' if table_b_comp['all_within_tolerance'] else '❌ 失敗'}")
    print(f"距離計算:  {'✅ 成功' if distances_comp['all_within_tolerance'] else '❌ 失敗'}")
    
    print()
    print("詳細差分:")
    print(f"  Table A:   最大差分 {table_a_comp['max_diff']:.2e}")
    print(f"  Table B:   最大差分 {table_b_comp['max_diff']:.2e}")
    print(f"  距離計算: 最大差分 {distances_comp['max_diff']:.2e}")
    
    print("=" * 60)


def find_result_files() -> Tuple[str, str, str]:
    """結果ファイルを自動検出"""
    possible_names_a = [
        'pyqt_result_A.xyz',
        'result_A.xyz', 
        'final_A.xyz',
        'table_A_result.xyz'
    ]
    
    possible_names_b = [
        'pyqt_result_B.xyz',
        'result_B.xyz',
        'final_B.xyz', 
        'table_B_result.xyz'
    ]
    
    possible_names_distances = [
        'pyqt_distances.txt',
        'distances.txt',
        'result_distances.txt'
    ]
    
    result_a = None
    result_b = None
    result_distances = None
    
    # 現在のディレクトリで検索
    for name in possible_names_a:
        if os.path.exists(name):
            result_a = name
            break
    
    for name in possible_names_b:
        if os.path.exists(name):
            result_b = name
            break
    
    for name in possible_names_distances:
        if os.path.exists(name):
            result_distances = name
            break
    
    return result_a, result_b, result_distances


def main():
    print("PyQt検証結果比較ツール")
    print("=" * 40)
    
    # 期待結果ファイルの確認
    expected_files = [
        'verification_package/expected_final_A.xyz',
        'verification_package/expected_final_B.xyz',
        'verification_package/expected_distances.txt'
    ]
    
    missing_expected = [f for f in expected_files if not os.path.exists(f)]
    if missing_expected:
        print("エラー: 期待結果ファイルが見つかりません:")
        for f in missing_expected:
            print(f"  - {f}")
        print("\n先に期待結果を生成してください:")
        print("  python3 generate_expected_results.py")
        return
    
    # 実際の結果ファイルを検索
    result_a, result_b, result_distances = find_result_files()
    
    print("ファイル検索結果:")
    print(f"  Table A: {result_a or '見つかりません'}")
    print(f"  Table B: {result_b or '見つかりません'}")
    print(f"  距離データ: {result_distances or '見つかりません'}")
    print()
    
    # ファイルが見つからない場合の手動入力
    if not result_a:
        result_a = input("Table A結果ファイルのパスを入力: ").strip()
    if not result_b:
        result_b = input("Table B結果ファイルのパスを入力: ").strip()
    if not result_distances:
        result_distances = input("距離データファイルのパスを入力: ").strip()
    
    # データ読み込み
    print("データ読み込み中...")
    
    actual_atoms_a = parse_xyz_file(result_a) if result_a else []
    expected_atoms_a = parse_xyz_file('verification_package/expected_final_A.xyz')
    
    actual_atoms_b = parse_xyz_file(result_b) if result_b else []
    expected_atoms_b = parse_xyz_file('verification_package/expected_final_B.xyz')
    
    actual_distances = parse_distance_file(result_distances) if result_distances else []
    expected_distances = parse_distance_file('verification_package/expected_distances.txt')
    
    # 読み込み確認
    if not actual_atoms_a or not actual_atoms_b:
        print("エラー: 実際の結果ファイルが読み込めません")
        print("PyQtプロトタイプから結果をコピーして保存したかを確認してください")
        return
    
    # 比較実行
    print("比較実行中...")
    
    tolerance = 1e-6  # UI操作による誤差を考慮
    
    table_a_comp = compare_coordinates(actual_atoms_a, expected_atoms_a, tolerance)
    table_b_comp = compare_coordinates(actual_atoms_b, expected_atoms_b, tolerance)
    distances_comp = compare_distances(actual_distances, expected_distances, tolerance)
    
    # 結果表示
    print_summary(table_a_comp, table_b_comp, distances_comp)
    
    # 詳細レポート生成
    report = generate_verification_report(table_a_comp, table_b_comp, distances_comp)
    with open('verification_report.md', 'w', encoding='utf-8') as f:
        f.write(report)
    
    print()
    print("詳細レポートが生成されました: verification_report.md")
    
    # 比較データ保存
    comparison_data = {
        'table_a': table_a_comp,
        'table_b': table_b_comp,
        'distances': distances_comp,
        'overall_success': (
            table_a_comp['all_within_tolerance'] and 
            table_b_comp['all_within_tolerance'] and 
            distances_comp['all_within_tolerance']
        )
    }
    
    with open('verification_comparison.json', 'w', encoding='utf-8') as f:
        json.dump(comparison_data, f, indent=2, ensure_ascii=False)
    
    print("比較データが保存されました: verification_comparison.json")


if __name__ == "__main__":
    main()