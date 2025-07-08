# PyQtプロトタイプ検証 - クイックガイド

## 🚀 実行手順

### 1. 仮想環境の有効化 (必須)
```bash
source pyqt_env/bin/activate
```

### 2. PyQtプロトタイプの起動
```bash
python3 prototype-pyqt.py
```

## 📋 検証シナリオ「分子アライメント総合検証」

### データ準備
1. **Table A用データをコピー**
   ```bash
   cat verification_package/input_data_A.xyz
   ```
   この内容をクリップボードにコピー

2. **Table B用データをコピー**
   ```bash
   cat verification_package/input_data_B.xyz
   ```
   この内容もコピー（後で使用）

### PyQtアプリでの操作

#### ステップ1: データ読み込み
1. 「Paste A」ボタンをクリック → Table Aに貼り付け
2. 「Paste B」ボタンをクリック → Table Bに貼り付け

#### ステップ2: Table A選択シフト
1. Table Aで1行目、3行目、5行目を**Ctrl+クリック**で選択
2. 「Shift Selected Cells A」ボタンをクリック
3. `1.0 -0.5 2.0` と入力してOK

#### ステップ3: Table B選択シフト  
1. Table Bで2行目、4行目、6行目を**Ctrl+クリック**で選択
2. 「Shift Selected Cells B」ボタンをクリック
3. `-2.0 1.5 -1.0` と入力してOK

#### ステップ4: グローバルシフト
1. Table Aの6行目を**1行だけ**選択
2. 「Shift Table A by Selected Coords」チェックボックスを**ON**

#### ステップ5: アライメント
1. Table Aで1行目、2行目、3行目を**Ctrl+クリック**で選択
2. Table Bで4行目を**1行だけ**選択  
3. 「Align → B」ボタンをクリック

#### ステップ6: 座標確定
1. 「現在の座標を確定 (A)」ボタンをクリック → Yes
2. 「現在の座標を確定 (B)」ボタンをクリック → Yes

### 結果保存
1. **Table A結果**: 「Copy A」→ `pyqt_result_A.xyz` として保存
2. **Table B結果**: 「Copy B」→ `pyqt_result_B.xyz` として保存  
3. **距離データ**: 「クリップボードにコピー (Table C)」→ `pyqt_distances.txt` として保存

## ✅ 自動検証
```bash
python3 verification_package/verify_results.py
```

## 🎯 期待される結果
```
🎉 検証成功: PyQtプロトタイプとT3 Stack実装が一致

Table A:   ✅ 成功
Table B:   ✅ 成功
距離計算:  ✅ 成功
```

## ⚠️ 注意点
- **必ず仮想環境を有効化してから実行**
- 原子選択は**Ctrl+クリック**で複数選択
- アライメントはTable A複数行、Table B 1行選択
- ファイル保存時は指定されたファイル名を使用

## 🔧 トラブルシューティング

### PyQtが起動しない
```bash
# 仮想環境を再度アクティベート
source pyqt_env/bin/activate
```

### 依存関係エラー
```bash
# セットアップスクリプトを再実行
./setup_pyqt_environment.sh
```

### 操作ミス
- 各ステップで期待される座標値を確認
- エラーが出た場合は操作を最初からやり直し