---
title: "QE‑Studio: ソフトウェア開発報告"
theme: ./theme-seriph
layout: cover
class: text-left leading-tight
---

# QE‑Studio: ソフトウェア開発報告
量子化学シミュレーションを支援する UI  
東京高専 | 2025 年 9 月 24 日

---

# 緒言
<v-clicks>
- 第一原理計算パッケージ **Quantum ESPRESSO** の初学者向け支援ツールを開発している。
- 入出力の煩雑さや視覚化の課題を解消し、学習と解析を効率化することが狙い。
- 本発表では開発中の Web アプリケーション **QE‑Studio** の概要を紹介する。
</v-clicks>

---

# 技術スタック
<v-clicks>
- フロントエンドは **Next.js** と **T3 Stack**（TypeScript／tRPC／Tailwind CSS）。
- バックエンドは **FastAPI** と **Python** が計算・変換処理を担当。
- 認証とストレージに **Supabase**、JWT でセキュアな API を実装。
</v-clicks>

---
layout: two-cols
class: items-center
---

# 全体アーキテクチャ

<v-clicks>
- ブラウザから入力されたデータをフロントエンドが検証し、tRPC 経由で API を呼び出す。
- バックエンドは変換・解析を実行し、結果を JSON として返却。
- データはテーブル表示や 3D ビューアで可視化し、必要に応じて Supabase に保存。
</v-clicks>

::right::
```mermaid
flowchart LR
  U[ユーザ] -->|入力/操作| FE[Next.js / tRPC]
  FE -->|構造変換リクエスト| BE[FastAPI]
  BE -->|解析結果| FE
  FE -->|認証・保存| SB[(Supabase)]
  FE -->|可視化| Viewer[3D Viewer]
```

---

# 機能①　データ変換と入力支援
<v-clicks>
- QE 入出力形式（`.in`, `.out`）や XYZ／CIF／XSF など多様なファイルを解析。
- 解析結果を **Table A**／**Table B** に展開し、座標やフラグを編集可能。
- 選択座標から距離行列や成分一覧を **Table C** として生成。
</v-clicks>

---

# 機能②　グローバルシフトとアライメント
<v-clicks>
- **Table A/B** の行を選択して重心合わせ（グローバルシフト）を実行。
- 片方の構造をもう一方へアライメントし、差分を検出・可視化。
- 調整結果はテーブルと 3D 表示に即時反映。
</v-clicks>

---

# 機能③　3D 可視化と HTML 出力
<v-clicks>
- **NGL.js** ベースの 3D ビューアで分子構造を直感的に操作可能。
- テーブル操作と連動した色分けや透明度調整を提供。
- ビジュアルをワンクリックで **HTML** としてエクスポート。
</v-clicks>

---

# 今後の展開
<v-clicks>
- **スーパーセル作成機能**：セル複製と拡張を自動化し、大規模計算にも対応。
- ジョブ管理と計算実行 API を外部化し、ブラウザからジョブ投入と進捗監視を実現。
- Playwright や pytest による自動テストを整備し、ユーザ体験と信頼性を向上。
</v-clicks>

---

# まとめ
<v-clicks>
- QE‑Studio は量子化学計算の準備・解析・視覚化を一気通貫で支援する Web ツール。
- ブラウザベースの UI と豊富な変換機能で初心者でも扱いやすい。
- 今後の拡張でスーパーセル作成やジョブ管理を追加し、本格的な研究ツールへ発展。
- ご清聴ありがとうございました。
</v-clicks>
