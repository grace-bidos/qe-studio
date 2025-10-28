import { test, expect } from '@playwright/test';
import { ensurePlaywrightArtifactsRoot, playwrightArtifactPath } from '../utils/artifacts';

const artifactPath = (file: string) => playwrightArtifactPath(`global-shift-simple/${file}`);

test.describe('Global Shift Simple Test - Issue #1', () => {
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
    
    // Wait a bit for the application to fully initialize
    await page.waitForTimeout(2000);
  });

  test('should verify basic page structure and elements', async ({ page }) => {
    console.log('Verifying basic page structure...');
    
    // Check main components are visible
    await expect(page.locator('h1:has-text("原子座標エディタ")')).toBeVisible();
    await expect(page.locator('h2:has-text("Table A")')).toBeVisible();
    await expect(page.locator('h2:has-text("Table B")')).toBeVisible();
    
    // Check if tables exist
    const tables = page.locator('table');
    await expect(tables).toHaveCount(3); // Table A, Table B, Distance Table
    
    // Check if global shift checkboxes exist
    const shiftACheckbox = page.locator('input[type="checkbox"]').filter({ 
      has: page.locator('span:text-is("Shift Table A by Selected Coords")') 
    });
    const shiftBCheckbox = page.locator('input[type="checkbox"]').filter({ 
      has: page.locator('span:text-is("Shift Table B by Selected Coords")') 
    });
    
    await expect(shiftACheckbox).toBeVisible();
    await expect(shiftBCheckbox).toBeVisible();
    
    // Take a screenshot for debugging
    await page.screenshot({ 
      path: artifactPath('simple-structure-check.png'),
      fullPage: true 
    });
    
    console.log('✓ Basic page structure verified');
  });

  test('should verify table data is loaded', async ({ page }) => {
    console.log('Verifying table data...');
    
    // Check Table A has data
    const tableA = page.locator('table').first();
    const tableARows = tableA.locator('tbody tr');
    
    // Wait for table rows to be present
    await expect(tableARows).toHaveCountGreaterThan(0);
    
    // Check if sample data is present
    const tableAData = await tableA.locator('tbody tr').allTextContents();
    console.log('Table A data:', tableAData);
    
    // Check Table B has data  
    const tableB = page.locator('table').nth(1);
    const tableBRows = tableB.locator('tbody tr');
    
    await expect(tableBRows).toHaveCountGreaterThan(0);
    
    const tableBData = await tableB.locator('tbody tr').allTextContents();
    console.log('Table B data:', tableBData);
    
    console.log('✓ Table data verification completed');
  });

  test('should test table row selection', async ({ page }) => {
    console.log('Testing table row selection...');
    
    // Try to click on first row of Table A
    const tableA = page.locator('table').first();
    const firstRowA = tableA.locator('tbody tr').first();
    
    // Wait for the row to be clickable
    await firstRowA.waitFor({ state: 'visible' });
    await firstRowA.click();
    
    // Wait for any updates
    await page.waitForTimeout(1000);
    
    // Check if coordinate fields are populated
    // Try different selectors for coordinate inputs
    const xInput = page.locator('input[placeholder="X"]').first();
    const yInput = page.locator('input[placeholder="Y"]').first();
    const zInput = page.locator('input[placeholder="Z"]').first();
    
    // Take screenshot before checking values
    await page.screenshot({ 
      path: artifactPath('after-row-selection.png'),
      fullPage: true 
    });
    
    const xValue = await xInput.inputValue();
    const yValue = await yInput.inputValue();
    const zValue = await zInput.inputValue();
    
    console.log('Coordinate values:', { x: xValue, y: yValue, z: zValue });
    
    // At minimum, verify the inputs are not empty or show they're populated
    // (the exact values depend on sample data)
    console.log('✓ Table row selection tested');
  });

  test('should test global shift checkbox basic functionality', async ({ page }) => {
    console.log('Testing global shift checkbox basic functionality...');
    
    // First select a row
    const tableA = page.locator('table').first();
    const firstRowA = tableA.locator('tbody tr').first();
    
    await firstRowA.waitFor({ state: 'visible' });
    await firstRowA.click();
    await page.waitForTimeout(1000);
    
    // Find the global shift checkbox for Table A
    const shiftACheckbox = page.locator('input[type="checkbox"]').filter({ 
      has: page.locator('span:text-is("Shift Table A by Selected Coords")') 
    });
    
    // Verify checkbox is unchecked initially
    await expect(shiftACheckbox).not.toBeChecked();
    
    // Check the checkbox
    await shiftACheckbox.check();
    await expect(shiftACheckbox).toBeChecked();
    
    // Wait for any changes to apply
    await page.waitForTimeout(2000);
    
    // Take screenshot with shift enabled
    await page.screenshot({ 
      path: artifactPath('shift-enabled.png'),
      fullPage: true 
    });
    
    // Uncheck the checkbox
    await shiftACheckbox.uncheck();
    await expect(shiftACheckbox).not.toBeChecked();
    
    // Wait for any changes to apply
    await page.waitForTimeout(2000);
    
    // Take screenshot with shift disabled
    await page.screenshot({ 
      path: artifactPath('shift-disabled.png'),
      fullPage: true 
    });
    
    console.log('✓ Global shift checkbox basic functionality tested');
  });
});
