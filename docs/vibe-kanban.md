# Vibe Kanban 導入ガイド

このリポジトリ（qe-studio）で Vibe Kanban をローカル起動するための最小セットアップです。

## 目的

- AIコーディングエージェント向けのカンバンをローカルで試す・使う
- リポジトリにバージョンを固定してチームで再現性を確保

## 追加内容

- dev依存: `vibe-kanban`（0.0.70）
- npmスクリプト: `npm run kanban`（フロントエンドを `3100` 番ポートで起動）

## 使い方

1) 依存インストール（初回のみ）

```bash
npm install
```

2) Vibe Kanban 起動

```bash
npm run kanban
```

デフォルトブラウザが開かない場合は、`http://localhost:3100` にアクセスしてください。

3) 初期設定の目安

- 画面の指示に従ってサインイン（GitHub連携など）
- 「Add project」でこのリポジトリのパスを選択
- 必要に応じてエージェントやモデル設定を追加

## ポート設定について

本プロジェクトの Next.js 開発サーバは `3000` 番ポートを使用するため、競合を避ける目的で Vibe Kanban のフロントエンドを `3100` に固定しています。

`package.json` の `scripts.kanban` を変更すればポートを任意に変更可能です。

```jsonc
{
  "scripts": {
    "kanban": "FRONTEND_PORT=3100 vibe-kanban"
  }
}
```

## よくある質問

- ブラウザが自動で開かない / ポートが塞がっている
  - 別のポートへ変更して再実行してください（例: 3200）。
  - `FRONTEND_PORT=3200 npm run kanban` のように一時的に上書きも可能です。

- 最新版へ更新したい
  - `npm i -D vibe-kanban@latest` を実行し、`package.json` のバージョンを更新してください。

