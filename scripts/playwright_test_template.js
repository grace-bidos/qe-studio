/**
 * Playwright E2E テストテンプレート
 * T3 Stack実装のUI操作レベルでの検証用
 * 
 * 使用方法:
 * 1. T3 Stackアプリを起動 (npm run dev)
 * 2. Playwrightをセットアップ
 * 3. このテストを実行してUI操作が正しく動作することを確認
 */

const { test, expect } = require('@playwright/test');

// テストデータ - PyQtテストと同じデータを使用
const TEST_DATA_A = `C 0.0000000000 0.0000000000 0.0000000000
O 1.2000000000 0.0000000000 0.0000000000
H -0.5000000000 0.8660000000 0.0000000000
N 2.0000000000 1.5000000000 0.5000000000
S -1.0000000000 -1.0000000000 1.0000000000`;

const TEST_DATA_B = `N 5.0000000000 0.0000000000 0.0000000000
C 6.2000000000 0.0000000000 0.0000000000
O 4.5000000000 0.8660000000 0.0000000000
H 7.0000000000 1.5000000000 0.5000000000
F 4.0000000000 -1.0000000000 1.0000000000`;

test.describe('Atomic Coordinate Editor E2E Tests', () => {
  test.beforeEach(async ({ page }) => {
    // T3 Stackアプリにアクセス
    await page.goto('http://localhost:3000');
    
    // アプリが読み込まれるまで待機
    await page.waitForLoadState('networkidle');
  });

  test('基本操作シナリオ: ペースト、シフト、座標確定', async ({ page }) => {
    // Table Aにデータをペースト
    await page.evaluate((data) => {
      navigator.clipboard.writeText(data);
    }, TEST_DATA_A);
    
    // "Paste A" ボタンをクリック
    await page.click('button:has-text("Paste A")');
    
    // Table Aの最初の3行を選択 (Ctrl+クリック)
    await page.click('[data-testid="atom-table-a"] tr:nth-child(1)');
    await page.keyboard.down('Control');
    await page.click('[data-testid="atom-table-a"] tr:nth-child(2)');
    await page.click('[data-testid="atom-table-a"] tr:nth-child(3)');
    await page.keyboard.up('Control');
    
    // "Shift Selected Cells A" ボタンをクリック
    await page.click('button:has-text("Shift Selected Cells A")');
    
    // シフト値を入力 (1.5, -2.0, 0.5)
    await page.fill('input[placeholder="dx dy dz"]', '1.5 -2.0 0.5');
    await page.keyboard.press('Enter');
    
    // Table Bにデータをペースト
    await page.evaluate((data) => {
      navigator.clipboard.writeText(data);
    }, TEST_DATA_B);
    
    await page.click('button:has-text("Paste B")');
    
    // Table Bの2行目と4行目を選択
    await page.click('[data-testid="atom-table-b"] tr:nth-child(2)');
    await page.keyboard.down('Control');
    await page.click('[data-testid="atom-table-b"] tr:nth-child(4)');
    await page.keyboard.up('Control');
    
    // Table Bをシフト (-0.5, 1.0, -1.5)
    await page.click('button:has-text("Shift Selected Cells B")');
    await page.fill('input[placeholder="dx dy dz"]', '-0.5 1.0 -1.5');
    await page.keyboard.press('Enter');
    
    // 座標確定
    await page.click('button:has-text("現在の座標を確定 (A)")');
    await page.click('button:has-text("現在の座標を確定 (B)")');
    
    // 結果を検証 - 最終的な座標値をチェック
    const tableAData = await page.textContent('[data-testid="atom-table-a"]');
    const tableBData = await page.textContent('[data-testid="atom-table-b"]');
    
    // PyQtテストの期待結果と照合
    expect(tableAData).toContain('1.5000000000'); // 最初の原子のX座標がシフトされている
    expect(tableBData).toContain('5.5000000000'); // 2行目がシフトされている
  });

  test('グローバルシフト機能', async ({ page }) => {
    // テストデータをペースト
    await page.evaluate((data) => {
      navigator.clipboard.writeText(data);
    }, TEST_DATA_A);
    await page.click('button:has-text("Paste A")');
    
    // 最初の原子を選択
    await page.click('[data-testid="atom-table-a"] tr:nth-child(1)');
    
    // グローバルシフトチェックボックスを有効化
    await page.check('input[type="checkbox"]:has-text("Shift Table A by Selected Coords")');
    
    // 座標表示フィールドに値が表示されることを確認
    const xCoord = await page.inputValue('[data-testid="coord-a-x"]');
    expect(xCoord).toBe('0.0000000000');
    
    // 元に戻すためのチェックボックスを無効化
    await page.uncheck('input[type="checkbox"]:has-text("Shift Table A by Selected Coords")');
  });

  test('アライメント機能', async ({ page }) => {
    // Table AとBにデータをペースト
    await page.evaluate((data) => {
      navigator.clipboard.writeText(data);
    }, TEST_DATA_A);
    await page.click('button:has-text("Paste A")');
    
    await page.evaluate((data) => {
      navigator.clipboard.writeText(data);
    }, TEST_DATA_B);
    await page.click('button:has-text("Paste B")');
    
    // Table Aの最初の3行を選択
    await page.click('[data-testid="atom-table-a"] tr:nth-child(1)');
    await page.keyboard.down('Control');
    await page.click('[data-testid="atom-table-a"] tr:nth-child(2)');
    await page.click('[data-testid="atom-table-a"] tr:nth-child(3)');
    await page.keyboard.up('Control');
    
    // Table Bの2行目を基準として選択
    await page.click('[data-testid="atom-table-b"] tr:nth-child(2)');
    
    // "Align → B" ボタンをクリック
    await page.click('button:has-text("Align → B")');
    
    // アライメント後の結果を検証
    const tableBData = await page.textContent('[data-testid="atom-table-b"]');
    
    // アライメントが正常に実行されたことを確認
    // (具体的な期待値はPyQtテストの結果から取得)
    expect(tableBData).toBeTruthy();
  });

  test('3D表示機能', async ({ page }) => {
    // テストデータをペースト
    await page.evaluate((data) => {
      navigator.clipboard.writeText(data);
    }, TEST_DATA_A);
    await page.click('button:has-text("Paste A")');
    
    // 表示チェックボックスを有効化
    await page.check('input[type="checkbox"]:has-text("表示(A)")');
    
    // NGL Viewerが表示されることを確認
    const nglViewer = page.locator('[data-testid="ngl-viewer"]');
    await expect(nglViewer).toBeVisible();
    
    // 背景色を変更
    await page.selectOption('select', { label: 'Black' });
    
    // 不透明度を変更
    await page.fill('input[type="range"][data-testid="opacity-slider-a"]', '50');
    
    // ラベル表示を有効化
    await page.check('input[type="checkbox"]:has-text("番号表示(A)")');
  });

  test('距離計算表示', async ({ page }) => {
    // Table AとBにデータをペースト
    await page.evaluate((data) => {
      navigator.clipboard.writeText(data);
    }, TEST_DATA_A);
    await page.click('button:has-text("Paste A")');
    
    await page.evaluate((data) => {
      navigator.clipboard.writeText(data);
    }, TEST_DATA_B);
    await page.click('button:has-text("Paste B")');
    
    // 距離テーブルが表示されることを確認
    const distanceTable = page.locator('[data-testid="distance-table"]');
    await expect(distanceTable).toBeVisible();
    
    // 距離値が計算されていることを確認
    const distanceData = await page.textContent('[data-testid="distance-table"]');
    expect(distanceData).toContain('Distance');
    
    // 距離データをクリップボードにコピー
    await page.click('button:has-text("クリップボードにコピー (Table C)")');
  });

  test('HTMLエクスポート機能', async ({ page }) => {
    // テストデータをペースト
    await page.evaluate((data) => {
      navigator.clipboard.writeText(data);
    }, TEST_DATA_A);
    await page.click('button:has-text("Paste A")');
    
    // 表示を有効化
    await page.check('input[type="checkbox"]:has-text("表示(A)")');
    
    // HTMLエクスポートボタンをクリック
    await page.click('button:has-text("HTML形式でエクスポート")');
    
    // ファイル名入力ダイアログで名前を入力
    page.on('dialog', async dialog => {
      await dialog.accept('test_export');
    });
  });
});

/**
 * テストセットアップ用のヘルパー関数
 * 
 * このテンプレートを使用するための準備:
 * 1. T3 StackプロジェクトでPlaywrightをインストール
 *    npm install --save-dev @playwright/test
 * 
 * 2. playwright.config.jsを設定
 * 
 * 3. data-testid属性をReactコンポーネントに追加
 *    - テーブル: data-testid="atom-table-a", "atom-table-b"
 *    - NGL Viewer: data-testid="ngl-viewer"
 *    - 距離テーブル: data-testid="distance-table"
 *    - 座標表示: data-testid="coord-a-x" など
 * 
 * 4. テスト実行
 *    npx playwright test playwright_test_template.js
 */