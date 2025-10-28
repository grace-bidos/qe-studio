# デザインシステム運用ガイド

## 目的
Tailwind v4 と Storybook を中心に、UI トークン・コンポーネント・ドキュメント化の運用ルールを定義します。大規模 UI 拡張時の一貫性維持とレビュー効率化が狙いです。

## デザイントークン
- **ソースオブトゥルース**: `apps/web/src/styles/globals.css` の `@theme` を唯一の定義元とします。
- **命名規約**:
  - ベースは `--color-{role}` / `--radius-{size}` / `--font-{family}` のロールベース命名
  - Figma など外部ツールと接続する際も同名で同期し、変換は変換スクリプトで実施
- **バージョン管理**: 重大なトークン変更は `docs/design/changelog.md` へ記録し、`git tag` と紐付けます。
- **エクスポート**: 将来的な Design Token CLI 導入を見据え、`tools/scripts/export-design-tokens.ts` を追加予定（JSON 形式）。

## コンポーネント戦略
- **ベースライブラリ**: shadcn/ui をベースに自前トークンへ最適化したコンポーネントを `packages/ui` に配置します。
- **コンポーネント種別**:
  - `primitive`: Button, Input など shadcn 由来。Storybook では `Primitives` セクションで整理。
  - `compound`: Table, Dialog など複合要素。UI 状態 or ビジネスロジックを含めない。
  - `domain`: 3D ビューアなどドメイン特化。React Query / API 呼び出しは含めず、ラッパー層で注入。
- **API 方針**:
  - `className` で Tailwind 拡張を許容
  - Variants は `class-variance-authority` を使用し、variant 名は `size` / `intent` / `tone` を推奨
  - Props の boolean フラグは原則 `isXxx` で統一

## Storybook 運用
- **ディレクトリ**: `.storybook/` をリポジトリルートに配置し、ストーリーは `packages/ui` と `apps/web/src/components` に `*.stories.tsx` で並存。
- **ビルダー**: `@storybook/nextjs` + `storybook-framework-nextjs` を採用。Next.js App Router の RSC サポートは `docs/design/storybook-rsc.md` にガイドを用意します。
- **Interaction Test**: `@storybook/test` を利用してコンポーネント単位の Playwright 相当のチェックを実行。CI では `npm run test:storybook`（後述）を追加。
- **アドオン**:
  - `@storybook/addon-essentials`（Docs, Controls, Actions, Backgrounds）
  - `@storybook/addon-interactions`
  - `storybook-dark-mode`
- **ビルド出力**: `storybook-static/` を Git ignore 済み。プレビュー URL を Vercel Preview と合わせる際は `npm run storybook` を別ポートで起動。

## 3D ビューワ
- **統一方針**: Mol* を標準レンダラとし、特別な用途（軽量プレビュー等）は `packages/visualizers` 内のアダプタで切り替え。
- **依存管理**: 全 3D 依存は `packages/visualizers/package.json` に集約し、アプリ側ではアダプタ経由で import。
- **Storybook 連携**: 3D コンポーネントは Storybook 内でダミーデータを `fixtures/molstar/*` から読み込む。重いデータセットは Lazy Load のサンプルで示す。

## コードスタイル
- Tailwind クラス順序は Prettier + `prettier-plugin-tailwindcss` に準拠
- コンポーネントファイル構造は以下を推奨:

```tsx
// packages/ui/button.tsx
import { cva } from "class-variance-authority";
import { forwardRef } from "react";

const buttonStyles = cva("inline-flex items-center justify-center gap-1", {
  variants: { intent: { primary: "...", secondary: "..." }, size: { sm: "...", md: "..." } },
  defaultVariants: { intent: "primary", size: "md" },
});

export const Button = forwardRef<HTMLButtonElement, ButtonProps>((props, ref) => {
  return <button ref={ref} className={buttonStyles(props)} {...props} />;
});
```

- Storybook の Doc では props 表記を自動生成し、カスタム説明は `JSDoc` コメントに記載

## レビュー基準
- 新規コンポーネントには Storybook の Docs/Interaction Test が必須
- トークン変更は影響範囲（ページ or コンポーネント）を Storybook Screenshot で添付
- 外部デザイン仕様の更新は `design/changelog.md` に記載し、Slack #design チャネルで共有
