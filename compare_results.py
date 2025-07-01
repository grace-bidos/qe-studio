#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
PyQtプロトタイプとT3 Stack実装の結果比較スクリプト
両実装の出力を比較し、差分があるかを検証する
"""

import json
import os
from typing import Dict, List, Any, Tuple


def load_json_results(pyqt_file: str, t3_file: str) -> Tuple[List[Dict], List[Dict]]:
    """PyQtとT3の結果JSONファイルを読み込む"""
    with open(pyqt_file, 'r', encoding='utf-8') as f:
        pyqt_results = json.load(f)
    
    with open(t3_file, 'r', encoding='utf-8') as f:
        t3_results = json.load(f)
    
    return pyqt_results, t3_results


def parse_xyz_line(line: str) -> Dict[str, float]:
    """XYZ行をパースして座標辞書を返す"""
    parts = line.strip().split()
    if len(parts) < 4:
        return None
    
    return {
        'symbol': parts[0],
        'x': float(parts[1]),
        'y': float(parts[2]), 
        'z': float(parts[3]),
        'f1': parts[4] if len(parts) > 4 else '',
        'f2': parts[5] if len(parts) > 5 else '',
        'f3': parts[6] if len(parts) > 6 else ''
    }


def compare_coordinates(pyqt_coords: List[str], t3_coords: List[str], tolerance: float = 1e-10) -> Dict[str, Any]:
    """座標リストを比較"""
    comparison = {
        'count_match': len(pyqt_coords) == len(t3_coords),
        'pyqt_count': len(pyqt_coords),
        't3_count': len(t3_coords),
        'differences': [],
        'max_diff': 0.0,
        'all_within_tolerance': True
    }
    
    min_count = min(len(pyqt_coords), len(t3_coords))
    
    for i in range(min_count):
        pyqt_atom = parse_xyz_line(pyqt_coords[i])
        t3_atom = parse_xyz_line(t3_coords[i])
        
        if not pyqt_atom or not t3_atom:
            comparison['differences'].append({
                'index': i,
                'error': 'Failed to parse coordinates'
            })
            comparison['all_within_tolerance'] = False
            continue
        
        # 座標差分を計算
        dx = abs(pyqt_atom['x'] - t3_atom['x'])
        dy = abs(pyqt_atom['y'] - t3_atom['y'])
        dz = abs(pyqt_atom['z'] - t3_atom['z'])
        max_coord_diff = max(dx, dy, dz)
        
        comparison['max_diff'] = max(comparison['max_diff'], max_coord_diff)
        
        if max_coord_diff > tolerance:
            comparison['differences'].append({
                'index': i,
                'pyqt': pyqt_atom,
                't3': t3_atom,
                'diff_x': dx,
                'diff_y': dy,
                'diff_z': dz,
                'max_diff': max_coord_diff
            })
            comparison['all_within_tolerance'] = False
        
        # シンボルも比較
        if pyqt_atom['symbol'] != t3_atom['symbol']:
            comparison['differences'].append({
                'index': i,
                'error': f"Symbol mismatch: PyQt={pyqt_atom['symbol']}, T3={t3_atom['symbol']}"
            })
            comparison['all_within_tolerance'] = False
    
    return comparison


def compare_distances(pyqt_distances: List[Dict], t3_distances: List[Dict], tolerance: float = 1e-10) -> Dict[str, Any]:
    """距離データを比較"""
    comparison = {
        'count_match': len(pyqt_distances) == len(t3_distances),
        'pyqt_count': len(pyqt_distances),
        't3_count': len(t3_distances),
        'differences': [],
        'max_diff': 0.0,
        'all_within_tolerance': True
    }
    
    min_count = min(len(pyqt_distances), len(t3_distances))
    
    for i in range(min_count):
        pyqt_dist = pyqt_distances[i]
        t3_dist = t3_distances[i]
        
        distance_diff = abs(pyqt_dist['distance'] - t3_dist['distance'])
        comparison['max_diff'] = max(comparison['max_diff'], distance_diff)
        
        if distance_diff > tolerance:
            comparison['differences'].append({
                'index': i,
                'pyqt_distance': pyqt_dist['distance'],
                't3_distance': t3_dist['distance'],
                'diff': distance_diff
            })
            comparison['all_within_tolerance'] = False
    
    return comparison


def compare_scenario_results(pyqt_result: Dict, t3_result: Dict) -> Dict[str, Any]:
    """単一シナリオの結果を比較"""
    scenario_name = pyqt_result['scenario']
    
    print(f"\n=== 比較中: {scenario_name} ===")
    
    comparison = {
        'scenario': scenario_name,
        'operations_match': len(pyqt_result['operations']) == len(t3_result['operations']),
        'atoms_a_comparison': compare_coordinates(pyqt_result['final_atoms_a'], t3_result['final_atoms_a']),
        'atoms_b_comparison': compare_coordinates(pyqt_result['final_atoms_b'], t3_result['final_atoms_b']),
        'distances_comparison': compare_distances(pyqt_result['distances'], t3_result['distances']),
        'overall_match': True
    }
    
    # 全体の一致判定
    if not comparison['atoms_a_comparison']['all_within_tolerance']:
        comparison['overall_match'] = False
        print(f"  Table A に差分があります: 最大差分 = {comparison['atoms_a_comparison']['max_diff']:.2e}")
    
    if not comparison['atoms_b_comparison']['all_within_tolerance']:
        comparison['overall_match'] = False
        print(f"  Table B に差分があります: 最大差分 = {comparison['atoms_b_comparison']['max_diff']:.2e}")
    
    if not comparison['distances_comparison']['all_within_tolerance']:
        comparison['overall_match'] = False
        print(f"  距離計算に差分があります: 最大差分 = {comparison['distances_comparison']['max_diff']:.2e}")
    
    if comparison['overall_match']:
        print(f"  ✅ {scenario_name}: 完全に一致")
    else:
        print(f"  ❌ {scenario_name}: 差分があります")
    
    return comparison


def generate_detailed_report(all_comparisons: List[Dict]) -> str:
    """詳細レポートを生成"""
    report_lines = [
        "# PyQtプロトタイプ vs T3 Stack実装 検証レポート",
        "",
        "## 概要",
        f"検証日時: {__import__('datetime').datetime.now().strftime('%Y-%m-%d %H:%M:%S')}",
        f"検証シナリオ数: {len(all_comparisons)}",
        ""
    ]
    
    # 全体サマリー
    all_match = all(comp['overall_match'] for comp in all_comparisons)
    if all_match:
        report_lines.extend([
            "## 結果サマリー",
            "🎉 **すべてのシナリオで両実装が完全に一致しました**",
            "",
            "PyQtプロトタイプとT3 Stack実装は同一の振る舞いをしており、",
            "同じボタンを同じ順序で操作して、同じデータを作成できることが確認されました。",
            ""
        ])
    else:
        failed_scenarios = [comp['scenario'] for comp in all_comparisons if not comp['overall_match']]
        report_lines.extend([
            "## 結果サマリー", 
            "⚠️ **差分が検出されました**",
            "",
            f"差分があるシナリオ: {', '.join(failed_scenarios)}",
            ""
        ])
    
    # 各シナリオの詳細
    report_lines.append("## シナリオ別詳細")
    
    for comp in all_comparisons:
        scenario = comp['scenario']
        report_lines.extend([
            f"### {scenario}",
            ""
        ])
        
        if comp['overall_match']:
            report_lines.extend([
                "✅ **完全一致**",
                "- Table A: 一致",
                "- Table B: 一致", 
                "- 距離計算: 一致",
                ""
            ])
        else:
            report_lines.append("❌ **差分検出**")
            
            # Table A の差分
            a_comp = comp['atoms_a_comparison']
            if not a_comp['all_within_tolerance']:
                report_lines.extend([
                    f"- **Table A**: 差分あり (最大差分: {a_comp['max_diff']:.2e})",
                    f"  - 差分のある原子数: {len(a_comp['differences'])}",
                ])
                if a_comp['differences']:
                    for diff in a_comp['differences'][:3]:  # 最初の3つのみ表示
                        if 'max_diff' in diff:
                            report_lines.append(f"    - 原子{diff['index']}: 最大差分 {diff['max_diff']:.2e}")
            else:
                report_lines.append("- **Table A**: 一致")
            
            # Table B の差分
            b_comp = comp['atoms_b_comparison']
            if not b_comp['all_within_tolerance']:
                report_lines.extend([
                    f"- **Table B**: 差分あり (最大差分: {b_comp['max_diff']:.2e})",
                    f"  - 差分のある原子数: {len(b_comp['differences'])}",
                ])
                if b_comp['differences']:
                    for diff in b_comp['differences'][:3]:  # 最初の3つのみ表示
                        if 'max_diff' in diff:
                            report_lines.append(f"    - 原子{diff['index']}: 最大差分 {diff['max_diff']:.2e}")
            else:
                report_lines.append("- **Table B**: 一致")
            
            # 距離の差分
            d_comp = comp['distances_comparison']
            if not d_comp['all_within_tolerance']:
                report_lines.extend([
                    f"- **距離計算**: 差分あり (最大差分: {d_comp['max_diff']:.2e})",
                    f"  - 差分のある距離数: {len(d_comp['differences'])}",
                ])
            else:
                report_lines.append("- **距離計算**: 一致")
            
            report_lines.append("")
    
    # 技術詳細
    report_lines.extend([
        "## 技術詳細",
        "- 許容誤差: 1e-10 (浮動小数点演算の数値誤差を考慮)",
        "- 比較対象: 原子座標 (x, y, z)、原子シンボル、距離計算結果",
        "- 検証方法: 同一の操作シーケンスを両実装で実行し、最終出力を比較",
        ""
    ])
    
    return "\n".join(report_lines)


def main():
    print("=== PyQtプロトタイプ vs T3 Stack実装 結果比較 ===")
    
    # 結果ファイルを読み込み
    try:
        pyqt_results, t3_results = load_json_results("pyqt_results.json", "t3_results.json")
    except FileNotFoundError as e:
        print(f"エラー: 結果ファイルが見つかりません - {e}")
        return
    
    if len(pyqt_results) != len(t3_results):
        print(f"警告: シナリオ数が一致しません (PyQt: {len(pyqt_results)}, T3: {len(t3_results)})")
    
    # 各シナリオを比較
    all_comparisons = []
    for i in range(min(len(pyqt_results), len(t3_results))):
        comparison = compare_scenario_results(pyqt_results[i], t3_results[i])
        all_comparisons.append(comparison)
    
    # 比較結果を保存
    with open("comparison_results.json", "w", encoding="utf-8") as f:
        json.dump(all_comparisons, f, indent=2, ensure_ascii=False)
    
    # 詳細レポート生成
    report = generate_detailed_report(all_comparisons)
    with open("comparison_report.md", "w", encoding="utf-8") as f:
        f.write(report)
    
    print("\n=== 比較完了 ===")
    print("詳細結果: comparison_results.json")
    print("レポート: comparison_report.md")
    
    # 最終判定を表示
    all_match = all(comp['overall_match'] for comp in all_comparisons)
    if all_match:
        print("\n🎉 **検証成功**: PyQtプロトタイプとT3 Stack実装は完全に一致しています")
        print("両実装は同じボタンを同じ順序で操作して、同じデータを作成できます。")
    else:
        failed_count = sum(1 for comp in all_comparisons if not comp['overall_match'])
        print(f"\n⚠️ **検証結果**: {len(all_comparisons)}シナリオ中{failed_count}シナリオで差分が検出されました")
        print("詳細はレポートファイルを確認してください。")


if __name__ == "__main__":
    main()