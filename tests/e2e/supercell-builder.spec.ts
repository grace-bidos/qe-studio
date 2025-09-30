import { test, expect } from '@playwright/test';

test.describe('Supercell Builder UI', () => {
  test('generates a supercell and applies it to Table B', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByText('原子座標エディタ')).toBeVisible();

    const openBuilder = page.getByText('Supercell Builder を開く');
    await expect(openBuilder).toBeVisible();
    await openBuilder.click();
    await expect(page.getByRole('heading', { name: 'Supercell Builder' })).toBeVisible();

    await page.getByRole('button', { name: 'Table A から取り込み' }).click();
    await page.getByRole('button', { name: 'Table B から取り込み' }).click();

    await page.getByRole('button', { name: 'スーパーセル生成' }).click();

    const resultRows = page.locator('[data-testid^="atom-row-Supercell-"]');
    await expect(resultRows).toHaveCount(5);

    await page.getByRole('button', { name: 'Table B に適用' }).click();

    const tableBRows = page.locator('[data-testid^="atom-row-B-"]');
    await expect(tableBRows).toHaveCount(5);

    await expect(page.getByText(/スーパーセルを構築しました/)).toBeVisible();
  });
});
