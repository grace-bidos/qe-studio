import { test, expect } from '@playwright/test';
import { ensurePlaywrightArtifactsRoot, playwrightArtifactPath } from '../utils/artifacts';

const artifactPath = (file: string) => playwrightArtifactPath(`molecular-coordinate-editor-fixed/${file}`);

test.describe('Molecular Coordinate Editor Application - Fixed Version', () => {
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
    // Check the actual title that was shown in the error
    await expect(page).toHaveTitle(/Create T3 App/);
    
    // Take a screenshot of the main page
    await page.screenshot({ 
      path: artifactPath('homepage-full-fixed.png'), 
      fullPage: true 
    });
  });

  test('should display the AtomicCoordinateEditor component', async ({ page }) => {
    // Check if the main heading is visible
    const mainHeading = page.locator('h1:has-text("原子座標エディタ")');
    await expect(mainHeading).toBeVisible();
    
    // Verify the component structure is present
    await expect(page.locator('h2:has-text("Table A")')).toBeVisible();
    await expect(page.locator('h2:has-text("Table B")')).toBeVisible(); 
    await expect(page.locator('h2:has-text("Table C: Distances A-B")')).toBeVisible();
    await expect(page.locator('h2:has-text("3D Viewer")')).toBeVisible();
    
    // Take a screenshot of the AtomicCoordinateEditor
    await page.screenshot({ 
      path: artifactPath('atomic-coordinate-editor-fixed.png'),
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
    // Note: Table B has C as well, so we need to be more specific
    const tableBCells = await tableB.locator('td').allTextContents();
    expect(tableBCells).toContain('N');
    expect(tableBCells).toContain('C');
    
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
    
    // Wait for coordinate display to update
    await page.waitForTimeout(500);
    
    // Check if coordinate display updates (using a more specific selector)
    const coordInputsA = page.locator('div:has-text("Selected Atom A:") + div input');
    const firstCoordA = coordInputsA.first();
    await expect(firstCoordA).toHaveValue('0.0000000000');
    
    // Test clicking on Table B rows
    const tableBRows = page.locator('table').nth(1).locator('tbody tr');
    const firstRowB = tableBRows.first();
    
    // Click on the first row in Table B
    await firstRowB.click();
    await page.waitForTimeout(500);
    
    // Check if coordinate display updates for Table B
    const coordInputsB = page.locator('div:has-text("Selected Atom B:") + div input');
    const firstCoordB = coordInputsB.first();
    await expect(firstCoordB).toHaveValue('2.0000000000');
    
    console.log('✓ Table row interactions tested successfully');
  });

  test('should verify 3D viewer area is present', async ({ page }) => {
    // Check if the 3D viewer container exists
    const viewer3D = page.locator('h2:has-text("3D Viewer")').locator('..').locator('div').nth(1);
    await expect(viewer3D).toBeVisible();
    
    // Use more specific selectors for display controls
    const showACheckbox = page.locator('input[type="checkbox"]').filter({ 
      has: page.locator('span:text-is("表示(A)")') 
    });
    const showBCheckbox = page.locator('input[type="checkbox"]').filter({ 
      has: page.locator('span:text-is("表示(B)")') 
    });
    
    await expect(showACheckbox).toBeVisible();
    await expect(showBCheckbox).toBeVisible();
    
    // Test enabling display for Table A
    await showACheckbox.check();
    await expect(showACheckbox).toBeChecked();
    
    // Test enabling display for Table B
    await showBCheckbox.check();
    await expect(showBCheckbox).toBeChecked();
    
    // Wait a moment for 3D rendering
    await page.waitForTimeout(2000);
    
    // Take a screenshot with 3D viewer enabled
    await page.screenshot({ 
      path: artifactPath('3d-viewer-enabled-fixed.png'),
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
    
    // Test color mode selection - use nth selector for second select
    const colorModeA = page.locator('select').nth(1);
    await colorModeA.selectOption('1'); // Default (CPK)
    await expect(colorModeA).toHaveValue('1');
    
    // Test transparency checkbox with more specific selector
    const transparentACheckbox = page.locator('input[type="checkbox"]').filter({ 
      has: page.locator('span:text-is("半透明(A)")') 
    });
    await transparentACheckbox.check();
    await expect(transparentACheckbox).toBeChecked();
    
    // Test label display
    const labelACheckbox = page.locator('input[type="checkbox"]').filter({ 
      has: page.locator('span:text-is("番号表示(A)")') 
    });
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
    await page.waitForTimeout(500);
    
    // Verify coordinate inputs are populated using more specific selectors
    const coordsA = page.locator('div:has-text("Selected Atom A:") + div input');
    await expect(coordsA.nth(0)).toHaveValue('0.0000000000'); // X
    await expect(coordsA.nth(1)).toHaveValue('0.0000000000'); // Y
    await expect(coordsA.nth(2)).toHaveValue('0.0000000000'); // Z
    
    // Click on first row of Table B
    const firstRowB = page.locator('table').nth(1).locator('tbody tr').first();
    await firstRowB.click();
    await page.waitForTimeout(500);
    
    // Verify Table B coordinate inputs are populated
    const coordsB = page.locator('div:has-text("Selected Atom B:") + div input');
    await expect(coordsB.nth(0)).toHaveValue('2.0000000000'); // X
    await expect(coordsB.nth(1)).toHaveValue('0.0000000000'); // Y
    await expect(coordsB.nth(2)).toHaveValue('0.0000000000'); // Z
    
    console.log('✓ Coordinate display functionality verified');
  });

  test('should test responsive layout', async ({ page }) => {
    // Test at different viewport sizes
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.screenshot({ path: artifactPath('layout-desktop-fixed.png'), fullPage: true });
    
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.screenshot({ path: artifactPath('layout-tablet-fixed.png'), fullPage: true });
    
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
      path: artifactPath('legacy-viewers-fixed.png'),
      clip: { x: 0, y: 600, width: 1280, height: 800 }
    });
    
    console.log('✓ Legacy viewer components verified');
  });

  test('should test complete workflow', async ({ page }) => {
    console.log('Starting complete workflow test...');
    
    // 1. Load and verify initial state
    await expect(page.locator('h1:has-text("原子座標エディタ")')).toBeVisible();
    
    // 2. Enable 3D display for both tables with more specific selectors
    const showACheckbox = page.locator('input[type="checkbox"]').filter({ 
      has: page.locator('span:text-is("表示(A)")') 
    });
    const showBCheckbox = page.locator('input[type="checkbox"]').filter({ 
      has: page.locator('span:text-is("表示(B)")') 
    });
    
    await showACheckbox.check();
    await showBCheckbox.check();
    
    // 3. Select atoms in both tables
    await page.locator('table').first().locator('tbody tr').first().click();
    await page.locator('table').nth(1).locator('tbody tr').first().click();
    await page.waitForTimeout(1000);
    
    // 4. Verify coordinate display updates
    const coordsA = page.locator('div:has-text("Selected Atom A:") + div input').first();
    await expect(coordsA).toHaveValue('0.0000000000');
    
    // 5. Change some display settings
    await page.locator('select').first().selectOption('black'); // Background
    
    const opacitySliderA = page.locator('input[type="range"]').first();
    await opacitySliderA.fill('75');
    
    // 6. Enable labels
    const labelACheckbox = page.locator('input[type="checkbox"]').filter({ 
      has: page.locator('span:text-is("番号表示(A)")') 
    });
    await labelACheckbox.check();
    
    // 7. Wait for rendering and take final screenshot
    await page.waitForTimeout(3000);
    await page.screenshot({ 
      path: artifactPath('complete-workflow-fixed.png'),
      fullPage: true 
    });
    
    console.log('✓ Complete workflow test finished successfully');
  });
});
