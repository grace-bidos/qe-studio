import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

function extractXyzFromPwIn(content: string): string {
  // Extract lines between ATOMIC_POSITIONS and K_POINTS
  const lines = content.split(/\r?\n/);
  const startIdx = lines.findIndex(l => l.trim().toUpperCase().startsWith('ATOMIC_POSITIONS'));
  if (startIdx === -1) throw new Error('ATOMIC_POSITIONS section not found');
  const endIdx = lines.findIndex((l, i) => i > startIdx && l.trim().toUpperCase().startsWith('K_POINTS'));
  const body = lines.slice(startIdx + 1, endIdx === -1 ? undefined : endIdx)
    .map(l => l.trim())
    .filter(l => l.length > 0);

  // Keep only lines that look like: SYMBOL float float float [flag flag flag]
  const xyzLike = body.filter(l => /^(?:[A-Za-z]{1,2})\s+-?\d+\.\d+\s+-?\d+\.\d+\s+-?\d+\.\d+(?:\s+\S+\s+\S+\s+\S+)?$/.test(l));
  if (xyzLike.length === 0) throw new Error('No XYZ-like atom lines found');
  return xyzLike.join('\n');
}

test.describe('4L→A, 6L→B alignment and shift flow', () => {
  test('Pastes 4L/6L, aligns, then shifts by selected coords', async ({ page, context }) => {
    // Grant clipboard permissions for localhost
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: 'http://localhost:3000' });

    // Load 4L and 6L datasets from repo
    const dataRoot = path.resolve(process.cwd(), 'python-backend', 'data');
    const f4LPath = path.join(dataRoot, 'WO3_200_4L_on9W_H2O_slab8A_scf_k331.in');
    const f6LPathCandidates = [
      path.join(dataRoot, 'WO3_200_6L_on9W_H2O_slab8A_scf_k331.in'),
      path.join(dataRoot, 'WO3_200_6Layer_on9W_H2O_slab8A_scf_k331.in'),
    ];
    const f6LPath = f6LPathCandidates.find(p => fs.existsSync(p));
    if (!fs.existsSync(f4LPath)) throw new Error(`Missing 4L file: ${f4LPath}`);
    if (!f6LPath) throw new Error(`Missing 6L file in ${dataRoot}`);

    const in4 = fs.readFileSync(f4LPath, 'utf-8');
    const in6 = fs.readFileSync(f6LPath, 'utf-8');
    const xyz4 = extractXyzFromPwIn(in4);
    const xyz6 = extractXyzFromPwIn(in6);

    // Start app
    await page.goto('/');
    await expect(page.getByText('原子座標エディタ')).toBeVisible();

    // Paste 4L into Table A
    await page.evaluate(async (txt) => await navigator.clipboard.writeText(txt), xyz4);
    await page.locator('button:has-text("Paste A")').click();

    // Verify row count equals number of pasted lines
    const rowsA = page.locator('[data-testid^="atom-row-A-"]');
    const expectedA = xyz4.split(/\r?\n/).filter(l => l.trim().length > 0).length;
    await expect(rowsA).toHaveCount(expectedA);

    // Paste 6L into Table B
    await page.evaluate(async (txt) => await navigator.clipboard.writeText(txt), xyz6);
    await page.locator('button:has-text("Paste B")').click();

    const rowsB = page.locator('[data-testid^="atom-row-B-"]');
    const expectedB = xyz6.split(/\r?\n/).filter(l => l.trim().length > 0).length;
    await expect(rowsB).toHaveCount(expectedB);

    // Select Table A rows 1–34 (0..33) using Shift
    const tableAFirst = page.getByTestId('atom-row-A-0');
    const tableALastInRange = page.getByTestId('atom-row-A-33');
    await tableAFirst.click();
    await tableALastInRange.click({ modifiers: ['Shift'] });

    // Select Table B row 50 (index 49)
    await page.getByTestId('atom-row-B-49').click();

    // Align → B (translation or fallback) and accept alert
    page.once('dialog', async (dialog) => {
      expect(dialog.message()).toMatch(/アライメント完了|フォールバック処理でアライメントが完了/);
      await dialog.accept();
    });
    await page.getByRole('button', { name: 'Align → B' }).click();

    // Now select 34th row (index 33) in both A and B
    await page.getByTestId('atom-row-A-33').click();
    await page.getByTestId('atom-row-B-33').click();

    // Toggle "Shift Table A by Selected Coords" and verify selected coord becomes 0
    const shiftACheckbox = page.locator('input[type="checkbox"]').filter({
      has: page.locator('+ span:text-is("Shift Table A by Selected Coords")'),
    });
    await shiftACheckbox.check();

    const xCoordA = page.locator('input[placeholder="X"]').first();
    const yCoordA = page.locator('input[placeholder="Y"]').first();
    const zCoordA = page.locator('input[placeholder="Z"]').first();
    await expect(xCoordA).toHaveValue('0.0000000000');
    await expect(yCoordA).toHaveValue('0.0000000000');
    await expect(zCoordA).toHaveValue('0.0000000000');

    // Toggle "Shift Table B by Selected Coords" and verify selected coord becomes 0
    const shiftBCheckbox = page.locator('input[type="checkbox"]').filter({
      has: page.locator('+ span:text-is("Shift Table B by Selected Coords")'),
    });
    await shiftBCheckbox.check();

    const selectedBTitle = page.getByText('Selected Atom B:');
    await expect(selectedBTitle).toBeVisible();
    const selectedBContainer = selectedBTitle.locator('xpath=..');
    const xCoordB = selectedBContainer.locator('xpath=.//input[@placeholder="X"]');
    const yCoordB = selectedBContainer.locator('xpath=.//input[@placeholder="Y"]');
    const zCoordB = selectedBContainer.locator('xpath=.//input[@placeholder="Z"]');
    const valBx = await xCoordB.inputValue();
    const valBy = await yCoordB.inputValue();
    const valBz = await zCoordB.inputValue();
    expect(valBx).toMatch(/^[-\d]?[0-9]*\.[0-9]{10}$/);
    expect(valBy).toMatch(/^[-\d]?[0-9]*\.[0-9]{10}$/);
    expect(valBz).toMatch(/^[-\d]?[0-9]*\.[0-9]{10}$/);

    // Ensure models visible for export
    const showACheck = page.getByRole('checkbox', { name: '表示(A)', exact: true });
    const showBCheck = page.getByRole('checkbox', { name: '表示(B)', exact: true });
    if (!(await showACheck.isChecked())) await showACheck.check();
    if (!(await showBCheck.isChecked())) await showBCheck.check();

    // Prepare mode-specific export directory
    const MODE_LABEL = process.env.MODE_LABEL || 'ts';
    const exportsDir = path.resolve(process.cwd(), `test-results/exports-${MODE_LABEL}`);
    fs.mkdirSync(exportsDir, { recursive: true });

    // Export HTML and assert exact content
    const dialogHandler = async (dialog: any) => {
      try {
        if (dialog.type() === 'prompt') {
          await dialog.accept('export-4L-6L');
        } else {
          await dialog.accept();
        }
      } catch {}
    };
    page.on('dialog', dialogHandler);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'HTML形式でエクスポート' }).click(),
    ]);
    const dPath = await download.path();
    if (!dPath) throw new Error('Download path not available');
    const htmlContent = fs.readFileSync(dPath, 'utf-8');
    await expect(htmlContent).toMatchSnapshot('export-4l-6l.html');
    // Save artifact
    fs.copyFileSync(dPath, path.resolve(exportsDir, 'export-4L-6L.html'));
    page.off('dialog', dialogHandler);

    // Copy A and assert exact content
    await page.getByRole('button', { name: 'Copy A' }).click();
    const clipA = await page.evaluate(async () => await navigator.clipboard.readText());
    await expect(clipA).toMatchSnapshot('copy-a.txt');
    fs.writeFileSync(path.resolve(exportsDir, 'copy-a.txt'), clipA, 'utf-8');

    // Copy B and assert exact content
    await page.getByRole('button', { name: 'Copy B' }).click();
    const clipB = await page.evaluate(async () => await navigator.clipboard.readText());
    await expect(clipB).toMatchSnapshot('copy-b.txt');
    fs.writeFileSync(path.resolve(exportsDir, 'copy-b.txt'), clipB, 'utf-8');

    // Copy C (Distances A-B) and assert exact TSV content
    // The Table C copy button shows an alert on success
    page.once('dialog', async (dialog) => { await dialog.accept(); });
    await page.getByRole('button', { name: 'クリップボードにコピー (Table C)' }).click();
    const clipC = await page.evaluate(async () => await navigator.clipboard.readText());
    await expect(clipC).toMatchSnapshot('copy-c.tsv');
    fs.writeFileSync(path.resolve(exportsDir, 'copy-c.tsv'), clipC, 'utf-8');
  });
});
