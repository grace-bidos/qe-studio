#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
検証パッケージのデモ実行スクリプト
期待結果をPyQt結果としてコピーして検証ツールの動作を確認する
"""

import os
import sys
import shutil
import subprocess


def print_header(title):
    """セクションヘッダーを表示"""
    print("\n" + "=" * 60)
    print(f"  {title}")
    print("=" * 60)


def main():
    print_header("検証パッケージ デモ実行")
    
    print("このデモでは、期待結果をPyQt結果としてコピーして")
    print("検証ツールが正常に動作することを確認します。")
    print()
    
    # 期待結果の存在確認
    expected_files = [
        "verification_package/expected_final_A.xyz",
        "verification_package/expected_final_B.xyz",
        "verification_package/expected_distances.txt"
    ]
    
    missing = [f for f in expected_files if not os.path.exists(f)]
    if missing:
        print("❌ 期待結果ファイルが見つかりません:")
        for f in missing:
            print(f"  - {f}")
        print("\n期待結果を生成してください:")
        print("  python3 generate_expected_results.py")
        return False
    
    print("📋 ステップ1: 期待結果をPyQt結果としてコピー")
    
    # 期待結果をPyQt結果ファイルとしてコピー
    copy_mappings = [
        ("verification_package/expected_final_A.xyz", "pyqt_result_A.xyz"),
        ("verification_package/expected_final_B.xyz", "pyqt_result_B.xyz"),
        ("verification_package/expected_distances.txt", "pyqt_distances.txt")
    ]
    
    for src, dst in copy_mappings:
        try:
            shutil.copy2(src, dst)
            print(f"  ✅ {src} → {dst}")
        except Exception as e:
            print(f"  ❌ コピー失敗: {src} → {dst}: {e}")
            return False
    
    print("\n📋 ステップ2: 検証ツールの実行")
    
    # 検証ツール実行
    try:
        result = subprocess.run(
            "python3 verification_package/verify_results.py",
            shell=True, 
            capture_output=True, 
            text=True,
            input="\n"  # 自動的にEnterを送信
        )
        
        print("検証ツール出力:")
        print("-" * 40)
        print(result.stdout)
        
        if result.stderr:
            print("警告/エラー:")
            print(result.stderr)
        
        success = result.returncode == 0
        
    except Exception as e:
        print(f"❌ 検証ツール実行エラー: {e}")
        success = False
    
    print("\n📋 ステップ3: ファイルクリーンアップ")
    
    # 生成したファイルを削除
    cleanup_files = [
        "pyqt_result_A.xyz",
        "pyqt_result_B.xyz", 
        "pyqt_distances.txt",
        "verification_report.md",
        "verification_comparison.json"
    ]
    
    for file in cleanup_files:
        if os.path.exists(file):
            try:
                os.remove(file)
                print(f"  ✅ 削除: {file}")
            except Exception as e:
                print(f"  ⚠️ 削除失敗: {file}: {e}")
    
    print_header("デモ完了")
    
    if success:
        print("🎉 検証パッケージは正常に動作しています！")
        print()
        print("実際の使用方法:")
        print("1. PyQtプロトタイプを起動:")
        print("   python3 prototype-pyqt.py")
        print()
        print("2. 操作手順書に従って操作:")
        print("   verification_package/PYQT_VERIFICATION_GUIDE.md")
        print()
        print("3. 結果ファイルを保存:")
        print("   - pyqt_result_A.xyz")
        print("   - pyqt_result_B.xyz")
        print("   - pyqt_distances.txt")
        print()
        print("4. 検証実行:")
        print("   python3 verification_package/verify_results.py")
    else:
        print("❌ 検証パッケージに問題があります")
        print("ログを確認して問題を修正してください。")
    
    return success


if __name__ == "__main__":
    try:
        success = main()
        sys.exit(0 if success else 1)
    except KeyboardInterrupt:
        print("\n\nデモが中断されました")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ 予期しないエラー: {e}")
        sys.exit(1)