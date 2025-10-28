# Storybook での RSC サポートガイド

App Router と React Server Components の振る舞いを Storybook 上で再現するためのベストプラクティスをまとめます。初期段階では以下の運用で十分です。

## 基本方針
- Storybook では Server Components をそのまま扱えないため、RSC をラップする Client コンポーネントを `stories` で利用します。
- Server Action を伴うフォームは `msw` を使ったモックを用意し、副作用を検証します。

## 実装パターン
1. RSC を `export const Component = async () => {...}` として保持
2. `stories` では次のようなラッパーを定義

```tsx
import { Component } from "./component";

export const Default = {
  render: () => <Component />,
};
```

3. データ取得が必要な場合は `fixtures` からフェイクレスポンスを返すラッパーを作成し、`Suspense` でラップ

## 今後のタスク
- `msw` のセットアップと `.storybook/preview.ts` でのグローバルハンドラ登録
- Storybook の CI ワークフローに `npm run test:storybook` を組み込む
