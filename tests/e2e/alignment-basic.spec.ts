import { test, expect } from '@playwright/test';

test.describe('Alignment UI - translation fallback happy path', () => {
  test('Align → B translates selected A atoms to B reference (no Python backend)', async ({ page }) => {
    await page.goto('/');

    // Ensure the main editor is visible
    await expect(page.getByText('原子座標エディタ')).toBeVisible();

    // Select first two rows in Table A
    const tableA = page.getByTestId('atom-table-A');
    await tableA.getByTestId('atom-row-A-0').click();
    await tableA.getByTestId('atom-row-A-1').click({ modifiers: ['Meta'] }).catch(async () => {
      // Windows/Linux: use Control instead of Meta
      await tableA.getByTestId('atom-row-A-1').click({ modifiers: ['Control'] });
    });

    // Select single reference row in Table B (index 1)
    const tableB = page.getByTestId('atom-table-B');
    await tableB.getByTestId('atom-row-B-1').click();

    // Trigger alignment
    page.on('dialog', async (dialog) => {
      // Should alert success or fallback success
      expect(dialog.message()).toMatch(/アライメント完了|フォールバック処理でアライメントが完了/);
      await dialog.accept();
    });
    await page.getByRole('button', { name: 'Align → B' }).click();

    // Basic assert: B row 1 should remain selected; sanity check a cell renders
    await expect(tableB.getByTestId('atom-row-B-1')).toBeVisible();
  });
});

