import { test, expect } from '@playwright/test';

test.describe('Alignment UI - validation errors', () => {
  test('Shows alert if no rows selected in Table A', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByText('原子座標エディタ')).toBeVisible();

    // Ensure no selection in A (initially none)
    // Try align directly
    page.on('dialog', async (dialog) => {
      expect(dialog.message()).toMatch(/Table A で行を選択してください\./);
      await dialog.accept();
    });
    await page.getByRole('button', { name: 'Align → B' }).click();
  });

  test('Shows alert if B reference row not selected', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByText('原子座標エディタ')).toBeVisible();

    // Select a couple of rows in A
    const tableA = page.getByTestId('atom-table-A');
    await tableA.getByTestId('atom-row-A-0').click();

    // Do NOT select B
    page.on('dialog', async (dialog) => {
      expect(dialog.message()).toMatch(/Table B で基準となる行を1行だけ選択してください\./);
      await dialog.accept();
    });
    await page.getByRole('button', { name: 'Align → B' }).click();
  });
});

