---
title: QE Studio Overview
theme: default
layout: cover
background: linear-gradient(135deg, #1c1f3b 0%, #355cac 100%)
---

# QE Studio

マルチモーダルな計算科学ワークフロー基盤

<small>Draft • 更新日: 2025-09-23</small>

---
layout: two-cols-header
---

::title:: イントロダクション

::left::
- QE Studio の目的
- 本資料の対象読者
- 今日のゴール

::right::
- 製品の背景と価値を共有
- プロジェクト現状のハイライト
- 合意した次アクションの確認

---

# アジェンダ

1. プロジェクト概要
2. 技術スタックとアーキテクチャ
3. 開発プロセスと品質保証
4. 今後のロードマップ

---

# プロジェクト概要

- 量子化学および材料シミュレーションの業務を支援
- Python バックエンドと Next.js フロントエンドの統合
- Supabase / Prisma でのデータ管理と認証

---
layout: two-cols
---

::left::
### 技術スタック
- Next.js 15 / React 19
- Prisma & Supabase
- Python サービス群 (FastAPI, worker)

::right::
### 主要リポジトリ
- `src/` – Web UI 実装
- `apps/python-api/` – 計算ジョブ連携
- `docs/` – 手順書やレポート

---

# 開発プロセス

```mermaid
flowchart LR
    A[要件レビュー] --> B[設計 / ADR]
    B --> C[実装 & PR]
    C --> D[自動テスト]
    D --> E[リリース]
    E --> F[振り返り]
```

---
layout: two-cols
---

::left::
### 品質保証
- Vitest / Playwright による自動テスト
- Prisma migrate による DB スキーマ管理
- Python 統合テスト (`npm run python:test`)

::right::
### 運用
- Vercel / Supabase のマネージド基盤
- デプロイ前の `setup:production` スクリプト
- メトリクスとログ監視の整備中

---

# ロードマップ (例)

| フェーズ | 内容 | 目標時期 |
| --- | --- | --- |
| P1 | MVP 開発 & ユーザーテスト | 済 |
| P2 | Python バックエンド統合 | 進行中 |
| P3 | 自動解析 & レポート機能 | 計画中 |

---

# 次アクション

- TODO: ユーザーと共有したいアクションを追記
- TODO: リリース計画の詳細化
- TODO: 導入支援とトレーニング計画のまとめ

---
layout: center
---

# Q & A

ご質問ありがとうございます。
