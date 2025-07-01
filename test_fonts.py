#!/usr/bin/env python3
from PyQt5.QtGui import QFontDatabase
from PyQt5.QtWidgets import QApplication
import sys

app = QApplication(sys.argv)
font_db = QFontDatabase()
families = font_db.families()

print("=== インストールされているフォント一覧 ===")
print(f"総フォント数: {len(families)}")
print("\n=== 日本語フォント候補 ===")

japanese_keywords = ['CJK', 'JP', 'Japanese', 'IPA', 'Takao', 'Noto', 'Gothic', 'Mincho']
japanese_fonts = []

for family in families:
    for keyword in japanese_keywords:
        if keyword.lower() in family.lower():
            japanese_fonts.append(family)
            break

japanese_fonts = sorted(list(set(japanese_fonts)))
for font in japanese_fonts:
    print(f"  - {font}")

print(f"\n日本語フォント候補数: {len(japanese_fonts)}")