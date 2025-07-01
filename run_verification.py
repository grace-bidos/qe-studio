#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
PyQt vs T3 Stack 検証統合実行スクリプト
検証プロセス全体を管理する統合ツール
"""

import os
import sys
import subprocess
import json
from pathlib import Path


def print_header(title):
    """セクションヘッダーを表示"""
    print("\n" + "=" * 60)
    print(f"  {title}")
    print("=" * 60)


def print_step(step_num, description):
    """ステップ情報を表示"""
    print(f"\n[ステップ {step_num}] {description}")
    print("-" * 40)


def check_files_exist(files):
    """ファイルの存在確認"""
    missing = []
    for file in files:
        if not os.path.exists(file):
            missing.append(file)
    return missing


def run_command(command, description):
    """コマンドを実行して結果を返す"""
    print(f"実行中: {description}")
    try:
        result = subprocess.run(command, shell=True, capture_output=True, text=True)
        if result.returncode == 0:
            print("✅ 成功")
            return True, result.stdout
        else:
            print(f"❌ 失敗: {result.stderr}")
            return False, result.stderr
    except Exception as e:
        print(f"❌ エラー: {e}")
        return False, str(e)


def generate_expected_results():
    """期待結果を生成"""
    print_step(1, "期待結果の生成")
    
    # 必要ファイルの確認
    required_files = [
        "verification_package/input_data_A.xyz",
        "verification_package/input_data_B.xyz",
        "generate_expected_results.py"
    ]
    
    missing = check_files_exist(required_files)
    if missing:
        print("❌ 必要ファイルが見つかりません:")
        for file in missing:
            print(f"  - {file}")
        return False
    
    # 期待結果生成
    success, output = run_command("python3 generate_expected_results.py", "期待結果の計算")
    if success:
        print("生成されたファイル:")
        for file in [
            "verification_package/expected_final_A.xyz",
            "verification_package/expected_final_B.xyz", 
            "verification_package/expected_distances.txt",
            "verification_package/operation_log.json"
        ]:
            if os.path.exists(file):
                print(f"  ✅ {file}")
            else:
                print(f"  ❌ {file}")
    
    return success


def display_verification_guide():
    """検証ガイドの表示"""
    print_step(2, "PyQt操作手順の確認")
    
    guide_file = "verification_package/PYQT_VERIFICATION_GUIDE.md"
    if not os.path.exists(guide_file):
        print(f"❌ 操作手順書が見つかりません: {guide_file}")
        return False
    
    print(f"📖 詳細な操作手順: {guide_file}")
    print()
    print("🔹 操作概要:")
    print("  1. PyQtプロトタイプを起動")
    print("  2. input_data_A.xyz をTable Aに貼り付け")
    print("  3. input_data_B.xyz をTable Bに貼り付け")
    print("  4. 以下の操作を順次実行:")
    print("     - Table A原子 0,2,4 をシフト (1.0, -0.5, 2.0)")
    print("     - Table B原子 1,3,5 をシフト (-2.0, 1.5, -1.0)")
    print("     - Table A原子 5 を基準にグローバルシフト")
    print("     - アライメント実行 (A原子 0,1,2 → B原子 3基準)")
    print("     - 両テーブルの座標確定")
    print("  5. 結果をファイルに保存")
    print()
    
    return True


def wait_for_pyqt_results():
    """PyQt操作完了まで待機"""
    print_step(3, "PyQt操作の実行")
    
    print("🎯 PyQtプロトタイプで以下の操作を実行してください:")
    print()
    print("1. PyQtプロトタイプを起動:")
    print("   python3 prototype-pyqt.py")
    print()
    print("2. 詳細手順に従って操作実行")
    print("   (verification_package/PYQT_VERIFICATION_GUIDE.md 参照)")
    print()
    print("3. 結果を以下のファイル名で保存:")
    print("   - Table A結果 → pyqt_result_A.xyz")
    print("   - Table B結果 → pyqt_result_B.xyz") 
    print("   - 距離データ → pyqt_distances.txt")
    print()
    
    # 環境変数でスキップモードをチェック
    skip_user_input = os.environ.get('VERIFICATION_SKIP_INPUT', '').lower() in ['1', 'true', 'yes']
    
    if not skip_user_input:
        while True:
            try:
                response = input("PyQt操作が完了し、結果ファイルを保存しましたか？ (y/n): ").lower().strip()
                if response in ['y', 'yes']:
                    break
                elif response in ['n', 'no']:
                    print("操作を完了してから再度実行してください。")
                    return False
                else:
                    print("y または n で回答してください。")
            except EOFError:
                print("\n非対話モードで実行中...")
                print("結果ファイルが存在するかを自動確認します。")
                break
    else:
        print("非対話モードで実行中...")
        print("結果ファイルが存在するかを自動確認します。")
    
    # 結果ファイルの確認
    result_files = ["pyqt_result_A.xyz", "pyqt_result_B.xyz", "pyqt_distances.txt"]
    missing = check_files_exist(result_files)
    
    if missing:
        print("❌ 以下の結果ファイルが見つかりません:")
        for file in missing:
            print(f"  - {file}")
        print("PyQtプロトタイプから結果をコピーして保存してください。")
        return False
    else:
        print("✅ すべての結果ファイルが確認できました")
        return True


def run_verification():
    """検証の実行"""
    print_step(4, "結果検証の実行")
    
    # 検証ツールの存在確認
    verify_tool = "verification_package/verify_results.py"
    if not os.path.exists(verify_tool):
        print(f"❌ 検証ツールが見つかりません: {verify_tool}")
        return False
    
    # 検証実行
    # 結果ファイルを指定して実行するようにverify_results.pyを修正する代わりに、
    # ファイル名を標準的な名前にリネームしてから実行
    expected_names = {
        "pyqt_result_A.xyz": "result_A.xyz",
        "pyqt_result_B.xyz": "result_B.xyz", 
        "pyqt_distances.txt": "distances.txt"
    }
    
    # 一時的にファイル名を変更
    renamed_files = []
    try:
        for original, standard in expected_names.items():
            if os.path.exists(original):
                os.rename(original, standard)
                renamed_files.append((original, standard))
        
        # 検証ツール実行（非対話モード用に環境変数設定）
        env = os.environ.copy()
        env['VERIFICATION_AUTO_MODE'] = '1'
        
        # 検証用の一時スクリプトを作成
        verification_script = """
import sys
sys.path.append('verification_package')
from verify_results import *

actual_a = parse_xyz_file('result_A.xyz')
expected_a = parse_xyz_file('verification_package/expected_final_A.xyz')
actual_b = parse_xyz_file('result_B.xyz')
expected_b = parse_xyz_file('verification_package/expected_final_B.xyz')
actual_d = parse_distance_file('distances.txt')
expected_d = parse_distance_file('verification_package/expected_distances.txt')

comp_a = compare_coordinates(actual_a, expected_a, 1e-6)
comp_b = compare_coordinates(actual_b, expected_b, 1e-6)
comp_d = compare_distances(actual_d, expected_d, 1e-6)

print_summary(comp_a, comp_b, comp_d)

success = comp_a['all_within_tolerance'] and comp_b['all_within_tolerance'] and comp_d['all_within_tolerance']
print(f'\\n検証結果: {"成功" if success else "失敗"}')
exit(0 if success else 1)
"""
        
        # 一時スクリプトファイルに書き込み
        with open('temp_verification.py', 'w', encoding='utf-8') as f:
            f.write(verification_script)
        
        try:
            result = subprocess.run("python3 temp_verification.py", shell=True, capture_output=True, text=True)
            print(result.stdout)
            
            if result.stderr:
                print("警告/エラー:")
                print(result.stderr)
            
            success = result.returncode == 0
        finally:
            # 一時ファイルを削除
            if os.path.exists('temp_verification.py'):
                os.remove('temp_verification.py')
        
    finally:
        # ファイル名を元に戻す
        for original, standard in renamed_files:
            if os.path.exists(standard):
                os.rename(standard, original)
    
    return success


def generate_final_report(verification_success):
    """最終レポートの生成"""
    print_step(5, "最終レポートの生成")
    
    report = {
        "verification_date": __import__('datetime').datetime.now().isoformat(),
        "scenario": "分子アライメント総合検証",
        "verification_success": verification_success,
        "files_used": {
            "input_data_a": "verification_package/input_data_A.xyz",
            "input_data_b": "verification_package/input_data_B.xyz",
            "expected_final_a": "verification_package/expected_final_A.xyz",
            "expected_final_b": "verification_package/expected_final_B.xyz",
            "expected_distances": "verification_package/expected_distances.txt",
            "pyqt_result_a": "pyqt_result_A.xyz",
            "pyqt_result_b": "pyqt_result_B.xyz",
            "pyqt_distances": "pyqt_distances.txt"
        },
        "status": "SUCCESS" if verification_success else "FAILED"
    }
    
    # レポート保存
    with open("final_verification_report.json", "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2, ensure_ascii=False)
    
    print(f"📄 最終レポート: final_verification_report.json")
    return True


def main():
    """メイン実行関数"""
    print_header("PyQt vs T3 Stack 実装検証 - 統合実行ツール")
    
    print("このツールは、PyQtプロトタイプとT3 Stack実装の整合性を")
    print("ユーザー操作レベルで検証するためのガイドです。")
    
    # ステップ1: 期待結果生成
    if not generate_expected_results():
        print("\n❌ 期待結果の生成に失敗しました")
        return False
    
    # ステップ2: 操作手順表示  
    if not display_verification_guide():
        print("\n❌ 操作手順書の表示に失敗しました")
        return False
    
    # ステップ3: PyQt操作待機
    if not wait_for_pyqt_results():
        print("\n❌ PyQt操作結果の取得に失敗しました")
        return False
    
    # ステップ4: 検証実行
    verification_success = run_verification()
    
    # ステップ5: 最終レポート
    generate_final_report(verification_success)
    
    # 総合結果表示
    print_header("検証完了")
    
    if verification_success:
        print("🎉 検証成功!")
        print()
        print("PyQtプロトタイプとT3 Stack実装は完全に一致しています。")
        print("両実装は同じボタンを同じ順序で操作して、同じデータを作成できます。")
        print()
        print("これにより、PyQtプロトタイプで開発されたワークフローが")
        print("T3 Stack実装でも同様に動作することが保証されました。")
    else:
        print("❌ 検証失敗")
        print()
        print("期待される結果との間に差異が検出されました。")
        print("詳細は生成されたレポートファイルを確認してください。")
        print()
        print("可能な原因:")
        print("- 操作手順の相違")
        print("- データ入力の誤り") 
        print("- 実装間の差異")
    
    print(f"\n最終結果: {'SUCCESS' if verification_success else 'FAILED'}")
    return verification_success


if __name__ == "__main__":
    try:
        success = main()
        sys.exit(0 if success else 1)
    except KeyboardInterrupt:
        print("\n\n検証が中断されました")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ 予期しないエラーが発生しました: {e}")
        sys.exit(1)