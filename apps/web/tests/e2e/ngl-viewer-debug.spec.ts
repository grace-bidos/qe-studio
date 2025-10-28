import { test, expect } from '@playwright/test';
import { ensurePlaywrightArtifactsRoot, playwrightArtifactPath } from '../utils/artifacts';

const artifactPath = (file: string) => playwrightArtifactPath(`ngl-viewer-debug/${file}`);

test.describe('NGL Viewer Debug Tests', () => {
  test.beforeAll(() => {
    ensurePlaywrightArtifactsRoot();
  });
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForSelector('h1:has-text("原子座標エディタ")', { timeout: 10000 });
  });

  test('should debug NGL viewer display issue', async ({ page }) => {
    console.log('🔍 Starting NGL viewer debug test...');
    
    // Take initial screenshot
    await page.screenshot({ 
      path: artifactPath('debug-initial.png'),
      fullPage: true 
    });
    console.log('📸 Initial screenshot taken');

    // Check if NGL viewer area exists
    const nglViewer = page.locator('text=NGL.js 3D Molecular Viewer');
    await expect(nglViewer).toBeVisible();
    console.log('✅ NGL viewer area is visible');

    // Find and click the "表示(A)" checkbox - using more specific selector
    const showACheckbox = page.locator('input[type="checkbox"]').first();
    console.log('🎯 Attempting to find and click 表示(A) checkbox');
    
    await showACheckbox.click();
    await page.waitForTimeout(1000);
    console.log('✅ 表示(A) checkbox clicked');

    // Find and click the "表示(B)" checkbox
    const checkboxes = page.locator('input[type="checkbox"]');
    const showBCheckbox = checkboxes.nth(3); // Try different index
    await showBCheckbox.click();
    await page.waitForTimeout(1000);
    console.log('✅ 表示(B) checkbox clicked');

    // Wait for NGL library to load and render
    await page.waitForTimeout(5000);
    console.log('⏳ Waiting for NGL library to load and render');

    // Take screenshot after enabling display
    await page.screenshot({ 
      path: artifactPath('debug-after-enable.png'),
      fullPage: true 
    });
    console.log('📸 Screenshot after enabling display taken');

    // Check browser console for any errors
    page.on('console', msg => {
      if (msg.type() === 'error') {
        console.log('❌ Console error:', msg.text());
      } else if (msg.text().includes('NGL')) {
        console.log('📝 NGL related log:', msg.text());
      }
    });

    // Check if NGL library is loaded
    const nglLoaded = await page.evaluate(() => {
      return typeof window.NGL !== 'undefined';
    });
    console.log('📦 NGL library loaded:', nglLoaded);

    // Check if 3D viewer has any content
    const viewerContent = await page.locator('.NGL').count();
    console.log('🎯 NGL viewer elements count:', viewerContent);

    // Inspect the actual 3D viewer div
    const viewerDiv = page.locator('div').filter({ hasText: 'NGL.js 3D Molecular Viewer' }).locator('..').locator('div').first();
    const viewerHTML = await viewerDiv.innerHTML();
    console.log('🔍 3D viewer div HTML:', viewerHTML.substring(0, 200) + '...');

    // Final screenshot
    await page.screenshot({ 
      path: artifactPath('debug-final.png'),
      fullPage: true 
    });
    console.log('📸 Final screenshot taken');
  });

  test('should test NGL viewer functionality step by step', async ({ page }) => {
    console.log('🔬 Testing NGL viewer functionality step by step');

    // Step 1: Enable display A
    const labels = await page.locator('label').all();
    for (const label of labels) {
      const text = await label.textContent();
      if (text?.includes('表示(A)')) {
        const checkbox = label.locator('input[type="checkbox"]');
        await checkbox.click();
        console.log('✅ Step 1: 表示(A) enabled');
        break;
      }
    }

    await page.waitForTimeout(2000);
    await page.screenshot({ path: artifactPath('step1-display-a.png'), fullPage: true });

    // Step 2: Enable display B
    for (const label of labels) {
      const text = await label.textContent();
      if (text?.includes('表示(B)')) {
        const checkbox = label.locator('input[type="checkbox"]');
        await checkbox.click();
        console.log('✅ Step 2: 表示(B) enabled');
        break;
      }
    }

    await page.waitForTimeout(3000);
    await page.screenshot({ path: artifactPath('step2-display-b.png'), fullPage: true });

    // Step 3: Check for network errors
    const responses = [];
    page.on('response', response => {
      if (response.url().includes('ngl') || response.status() >= 400) {
        responses.push({ url: response.url(), status: response.status() });
      }
    });

    // Step 4: Check console logs and errors
    const consoleLogs = [];
    page.on('console', msg => {
      consoleLogs.push({ type: msg.type(), text: msg.text() });
    });

    await page.waitForTimeout(5000);

    console.log('🌐 Network responses:', responses);
    console.log('📝 Console logs:', consoleLogs.filter(log => 
      log.text.includes('NGL') || log.type === 'error'
    ));
  });

  test('should verify NGL CDN loading', async ({ page }) => {
    console.log('🌐 Testing NGL CDN loading');

    // Navigate to page and wait for NGL script to be added
    await page.waitForTimeout(2000);

    // Check if NGL script is loaded
    const nglScript = await page.locator('script[src*="ngl"]').count();
    console.log('📦 NGL script tags found:', nglScript);

    // Check window.NGL availability
    const nglAvailable = await page.evaluate(() => {
      return {
        nglExists: typeof window.NGL !== 'undefined',
        nglStage: typeof window.NGL?.Stage !== 'undefined',
        windowNGL: Object.keys(window.NGL || {})
      };
    });
    console.log('🔍 NGL availability check:', nglAvailable);

    // Try to manually load NGL if not available
    if (!nglAvailable.nglExists) {
      console.log('⚠️ NGL not loaded, attempting manual load');
      await page.addScriptTag({ url: 'https://unpkg.com/ngl@2/dist/ngl.js' });
      await page.waitForTimeout(3000);
      
      const manualCheck = await page.evaluate(() => {
        return typeof window.NGL !== 'undefined';
      });
      console.log('🔄 Manual NGL load result:', manualCheck);
    }
  });
});
