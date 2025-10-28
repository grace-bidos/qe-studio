import { test, expect } from '@playwright/test';
import { ensurePlaywrightArtifactsRoot, playwrightArtifactPath } from '../utils/artifacts';

const artifactPath = (file: string) => playwrightArtifactPath(`molecular-coordinate-editor/${file}`);

test.describe('Molecular Coordinate Editor Application', () => {
  test.beforeAll(() => {
    ensurePlaywrightArtifactsRoot();
  });
  test.beforeEach(async ({ page }) => {
    // Navigate to the application homepage
    await page.goto('/');
    
    // Wait for the page to load completely
    await page.waitForLoadState('domcontentloaded');
    
    // Wait for the main component to be visible
    await page.waitForSelector('h1:has-text("原子座標エディタ")', { timeout: 10000 });
  });

  test('should load the homepage successfully', async ({ page }) => {
    // Verify the page title contains the application name or relevant content
    await expect(page).toHaveTitle(/qe-studio/);
    
    // Take a screenshot of the main page
    await page.screenshot({ 
      path: artifactPath('homepage-full.png'), 
      fullPage: true 
    });
  });

  test('should display the AtomicCoordinateEditor component', async ({ page }) => {
    // Check if the main heading is visible
    const mainHeading = page.locator('h1:has-text("原子座標エディタ")');
    await expect(mainHeading).toBeVisible();
    
    // Verify the component structure is present
    await expect(page.locator('div').filter({ hasText: 'Table A' }).first()).toBeVisible();
    await expect(page.locator('div').filter({ hasText: 'Table B' }).first()).toBeVisible();
    await expect(page.locator('h2:has-text("Table C: Distances A-B")')).toBeVisible();
    await expect(page.locator('h2:has-text("3D Viewer")')).toBeVisible();
    
    // Take a screenshot of the AtomicCoordinateEditor
    await page.screenshot({ 
      path: artifactPath('atomic-coordinate-editor.png'),
      clip: { x: 0, y: 0, width: 1280, height: 800 }
    });
  });

  test('should verify sample data is loaded in tables', async ({ page }) => {
    // Check Table A has sample data
    const tableA = page.locator('table').first();
    await expect(tableA).toBeVisible();
    
    // Verify sample atoms are present in Table A (C, O, H)
    await expect(tableA.locator('td:has-text("C")')).toBeVisible();
    await expect(tableA.locator('td:has-text("O")')).toBeVisible();
    await expect(tableA.locator('td:has-text("H")')).toBeVisible();
    
    // Check Table B has sample data
    const tableB = page.locator('table').nth(1);
    await expect(tableB).toBeVisible();
    
    // Verify sample atoms are present in Table B (N, C)
    await expect(tableB.locator('td:has-text("N")')).toBeVisible();
    await expect(tableB.locator('td:has-text("C")')).toBeVisible();
    
    // Check Distance Table C is present
    const tableC = page.locator('table').nth(2);
    await expect(tableC).toBeVisible();
    
    console.log('✓ Sample data verification completed');
  });

  test('should test basic table row interactions', async ({ page }) => {
    // Test clicking on Table A rows
    const tableARows = page.locator('table').first().locator('tbody tr');
    const firstRowA = tableARows.first();
    
    // Click on the first row in Table A
    await firstRowA.click();
    
    // Check if coordinate display updates (the selected atom coordinates should appear)
    const coordAInputs = page.locator('input[placeholder="X"]').first();
    await expect(coordAInputs).toHaveValue('0.0000000000');
    
    // Test clicking on Table B rows
    const tableBRows = page.locator('table').nth(1).locator('tbody tr');
    const firstRowB = tableBRows.first();
    
    // Click on the first row in Table B
    await firstRowB.click();
    
    // Check if coordinate display updates for Table B
    const coordBInputs = page.locator('input[placeholder="X"]').nth(3); // Table B coordinates
    await expect(coordBInputs).toHaveValue('2.0000000000');
    
    // Test selecting multiple rows (if supported)
    await firstRowA.click({ modifiers: ['Shift'] });
    
    console.log('✓ Table row interactions tested successfully');
  });

  test('should verify 3D viewer area is present', async ({ page }) => {
    // Check if the 3D viewer container exists
    const viewer3D = page.locator('h2:has-text("3D Viewer")').locator('..').locator('div').nth(1);
    await expect(viewer3D).toBeVisible();
    
    // Check if display controls are present
    await expect(page.locator('label:has-text("表示(A)")')).toBeVisible();
    await expect(page.locator('label:has-text("表示(B)")')).toBeVisible();
    
    // Test enabling display for Table A
    const showACheckbox = page.locator('input[type="checkbox"]').filter({ has: page.locator('+ span:has-text("表示(A)")') });
    await showACheckbox.check();
    await expect(showACheckbox).toBeChecked();
    
    // Test enabling display for Table B
    const showBCheckbox = page.locator('input[type="checkbox"]').filter({ has: page.locator('+ span:has-text("表示(B)")') });
    await showBCheckbox.check();
    await expect(showBCheckbox).toBeChecked();
    
    // Wait a moment for 3D rendering
    await page.waitForTimeout(2000);
    
    // Take a screenshot with 3D viewer enabled
    await page.screenshot({ 
      path: artifactPath('3d-viewer-enabled.png'),
      clip: { x: 0, y: 0, width: 1280, height: 800 }
    });
    
    console.log('✓ 3D viewer area verification completed');
  });

  test('should test control panel interactions', async ({ page }) => {
    // Test background color change
    const backgroundSelect = page.locator('select').first();
    await backgroundSelect.selectOption('black');
    await expect(backgroundSelect).toHaveValue('black');
    
    // Test opacity controls
    const opacitySliderA = page.locator('input[type="range"]').first();
    await opacitySliderA.fill('50');
    await expect(opacitySliderA).toHaveValue('50');
    
    // Test color mode selection
    const colorModeA = page.locator('select').nth(1);
    await colorModeA.selectOption('1'); // Default (CPK)
    await expect(colorModeA).toHaveValue('1');
    
    // Test transparency checkbox
    const transparentACheckbox = page.locator('input[type="checkbox"]').filter({ has: page.locator('+ span:has-text("半透明(A)")') });
    await transparentACheckbox.check();
    await expect(transparentACheckbox).toBeChecked();
    
    // Test label display
    const labelACheckbox = page.locator('input[type="checkbox"]').filter({ has: page.locator('+ span:has-text("番号表示(A)")') });
    await labelACheckbox.check();
    await expect(labelACheckbox).toBeChecked();
    
    console.log('✓ Control panel interactions tested successfully');
  });

  test('should test button functionality', async ({ page }) => {
    // Test Table A control buttons
    const pasteAButton = page.locator('button:has-text("Paste A")');
    await expect(pasteAButton).toBeVisible();
    await expect(pasteAButton).toBeEnabled();
    
    const copyAButton = page.locator('button:has-text("Copy A")');
    await expect(copyAButton).toBeVisible();
    await expect(copyAButton).toBeEnabled();
    
    const shiftAButton = page.locator('button:has-text("Shift A")');
    await expect(shiftAButton).toBeVisible();
    await expect(shiftAButton).toBeEnabled();
    
    // Test Table B control buttons
    const pasteBButton = page.locator('button:has-text("Paste B")');
    await expect(pasteBButton).toBeVisible();
    await expect(pasteBButton).toBeEnabled();
    
    const copyBButton = page.locator('button:has-text("Copy B")');
    await expect(copyBButton).toBeVisible();
    await expect(copyBButton).toBeEnabled();
    
    const shiftBButton = page.locator('button:has-text("Shift B")');
    await expect(shiftBButton).toBeVisible();
    await expect(shiftBButton).toBeEnabled();
    
    // Test Align button
    const alignButton = page.locator('button:has-text("Align → B")');
    await expect(alignButton).toBeVisible();
    await expect(alignButton).toBeEnabled();
    
    // Test Export button
    const exportButton = page.locator('button:has-text("HTML形式でエクスポート")');
    await expect(exportButton).toBeVisible();
    await expect(exportButton).toBeEnabled();
    
    console.log('✓ Button functionality verification completed');
  });

  test('should verify coordinate display functionality', async ({ page }) => {
    // Click on first row of Table A
    const firstRowA = page.locator('table').first().locator('tbody tr').first();
    await firstRowA.click();
    
    // Verify coordinate inputs are populated
    const xCoordA = page.locator('input[placeholder="X"]').first();
    const yCoordA = page.locator('input[placeholder="Y"]').first();
    const zCoordA = page.locator('input[placeholder="Z"]').first();
    
    await expect(xCoordA).toHaveValue('0.0000000000');
    await expect(yCoordA).toHaveValue('0.0000000000');
    await expect(zCoordA).toHaveValue('0.0000000000');
    
    // Click on first row of Table B
    const firstRowB = page.locator('table').nth(1).locator('tbody tr').first();
    await firstRowB.click();
    
    // Verify Table B coordinate inputs are populated
    const xCoordB = page.locator('input[placeholder="X"]').nth(3);
    const yCoordB = page.locator('input[placeholder="Y"]').nth(3);
    const zCoordB = page.locator('input[placeholder="Z"]').nth(3);
    
    await expect(xCoordB).toHaveValue('2.0000000000');
    await expect(yCoordB).toHaveValue('0.0000000000');
    await expect(zCoordB).toHaveValue('0.0000000000');
    
    console.log('✓ Coordinate display functionality verified');
  });

  test('should test responsive layout', async ({ page }) => {
    // Test at different viewport sizes
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.screenshot({ path: artifactPath('layout-desktop.png'), fullPage: true });
    
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.screenshot({ path: artifactPath('layout-tablet.png'), fullPage: true });
    
    // Verify main components are still visible at smaller size
    await expect(page.locator('h1:has-text("原子座標エディタ")')).toBeVisible();
    await expect(page.locator('h2:has-text("Table A")')).toBeVisible();
    await expect(page.locator('h2:has-text("Table B")')).toBeVisible();
    await expect(page.locator('h2:has-text("3D Viewer")')).toBeVisible();
    
    console.log('✓ Responsive layout testing completed');
  });

  test('should verify legacy viewer components are present', async ({ page }) => {
    // Scroll down to see the legacy section
    await page.locator('h1:has-text("3D分子ビューワー開発版")').scrollIntoViewIfNeeded();
    
    // Verify legacy components are visible
    await expect(page.locator('h1:has-text("3D分子ビューワー開発版")')).toBeVisible();
    await expect(page.locator('h2:has-text("実験的実装")')).toBeVisible();
    await expect(page.locator('h3:has-text("3Dmol.js実装")')).toBeVisible();
    await expect(page.locator('h3:has-text("Molstar実装")')).toBeVisible();
    
    // Take screenshot of the legacy section
    await page.screenshot({ 
      path: artifactPath('legacy-viewers.png'),
      clip: { x: 0, y: 600, width: 1280, height: 800 }
    });
    
    console.log('✓ Legacy viewer components verified');
  });

  test('should test complete workflow', async ({ page }) => {
    console.log('Starting complete workflow test...');
    
    // 1. Load and verify initial state
    await expect(page.locator('h1:has-text("原子座標エディタ")')).toBeVisible();
    
    // 2. Enable 3D display for both tables
    const showACheckbox = page.locator('input[type="checkbox"]').filter({ has: page.locator('+ span:has-text("表示(A)")') });
    const showBCheckbox = page.locator('input[type="checkbox"]').filter({ has: page.locator('+ span:has-text("表示(B)")') });
    
    await showACheckbox.check();
    await showBCheckbox.check();
    
    // 3. Select atoms in both tables
    await page.locator('table').first().locator('tbody tr').first().click();
    await page.locator('table').nth(1).locator('tbody tr').first().click();
    
    // 4. Verify coordinate display updates
    const xCoordA = page.locator('input[placeholder="X"]').first();
    await expect(xCoordA).toHaveValue('0.0000000000');
    
    // 5. Change some display settings
    await page.locator('select').first().selectOption('black'); // Background
    
    const opacitySliderA = page.locator('input[type="range"]').first();
    await opacitySliderA.fill('75');
    
    // 6. Enable labels
    const labelACheckbox = page.locator('input[type="checkbox"]').filter({ has: page.locator('+ span:has-text("番号表示(A)")') });
    await labelACheckbox.check();
    
    // 7. Wait for rendering and take final screenshot
    await page.waitForTimeout(3000);
    await page.screenshot({ 
      path: artifactPath('complete-workflow.png'),
      fullPage: true 
    });
    
    console.log('✓ Complete workflow test finished successfully');
  });
});
