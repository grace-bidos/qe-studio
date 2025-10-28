import { test, expect } from '@playwright/test';
import { ensurePlaywrightArtifactsRoot, playwrightArtifactPath } from '../utils/artifacts';

const artifactPath = (file: string) => playwrightArtifactPath(`ngl-quick-test/${file}`);

test.describe('NGL Quick Fix Test', () => {
  test.beforeAll(() => {
    ensurePlaywrightArtifactsRoot();
  });
  test.beforeEach(async ({ page }) => {
    page.on('console', msg => {
      console.log(`📝 Console [${msg.type()}]:`, msg.text());
    });

    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForSelector('h1:has-text("原子座標エディタ")', { timeout: 10000 });
  });

  test('should test if fix resolves NGL viewer method access', async ({ page }) => {
    console.log('🧪 Testing NGL viewer fix');

    // Enable display A
    const labels = await page.locator('label').all();
    for (const label of labels) {
      const text = await label.textContent();
      if (text?.includes('表示(A)') && !text?.includes('番号')) {
        const checkbox = label.locator('input[type="checkbox"]');
        await checkbox.click();
        console.log('✅ 表示(A) enabled');
        break;
      }
    }

    // Wait a bit longer for methods to be available
    await page.waitForTimeout(3000);

    // Enable display B
    for (const label of labels) {
      const text = await label.textContent();
      if (text?.includes('表示(B)') && !text?.includes('番号')) {
        const checkbox = label.locator('input[type="checkbox"]');
        await checkbox.click();
        console.log('✅ 表示(B) enabled');
        break;
      }
    }

    // Wait for processing
    await page.waitForTimeout(5000);

    // Take screenshot
    await page.screenshot({ 
      path: artifactPath('ngl-quick-fix-test.png'),
      fullPage: true 
    });

    console.log('🎯 Test completed, check logs for method resolution');
  });
});
