import { test, expect } from '@playwright/test';
import { ensurePlaywrightArtifactsRoot, playwrightArtifactPath } from '../utils/artifacts';

const artifactPath = (file: string) => playwrightArtifactPath(`global-shift-functionality/${file}`);

test.describe('Global Shift Functionality - Issue #1', () => {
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
    
    // Wait for tables to load with sample data
    await page.waitForSelector('table tbody tr', { timeout: 10000 });
    
    // Wait for at least 3 rows in Table A (sample data)
    await page.waitForFunction(() => {
      const tableA = document.querySelector('table tbody');
      return tableA && tableA.querySelectorAll('tr').length >= 3;
    }, { timeout: 10000 });
  });

  test('should test global shift functionality for Table A', async ({ page }) => {
    console.log('Testing Table A global shift functionality...');
    
    // Step 1: Select the first row in Table A
    const firstRowA = page.locator('table').first().locator('tbody tr').first();
    await firstRowA.click();
    await page.waitForTimeout(500);
    
    // Step 2: Verify coordinate display shows expected values
    const coordsA = page.locator('div:has-text("Selected Atom A:") input[placeholder="X"], div:has-text("Selected Atom A:") input[placeholder="Y"], div:has-text("Selected Atom A:") input[placeholder="Z"]');
    await expect(coordsA.nth(0)).toHaveValue('0.0000000000'); // X
    await expect(coordsA.nth(1)).toHaveValue('0.0000000000'); // Y
    await expect(coordsA.nth(2)).toHaveValue('0.0000000000'); // Z
    
    // Step 3: Get original coordinates of all atoms in Table A
    const tableA = page.locator('table').first();
    const originalCoords = await tableA.locator('tbody tr').evaluateAll(rows => {
      return rows.map(row => {
        const cells = row.querySelectorAll('td');
        return {
          x: parseFloat(cells[1]?.textContent || '0'),
          y: parseFloat(cells[2]?.textContent || '0'),
          z: parseFloat(cells[3]?.textContent || '0')
        };
      });
    });
    
    console.log('Original coordinates Table A:', originalCoords);
    
    // Step 4: Enable global shift for Table A
    const shiftTableACheckbox = page.locator('input[type="checkbox"]').filter({ 
      has: page.locator('span:text-is("Shift Table A by Selected Coords")') 
    });
    await expect(shiftTableACheckbox).toBeVisible();
    await shiftTableACheckbox.check();
    await expect(shiftTableACheckbox).toBeChecked();
    
    // Wait for the shift to apply
    await page.waitForTimeout(1000);
    
    // Step 5: Verify that coordinates have been shifted
    const shiftedCoords = await tableA.locator('tbody tr').evaluateAll(rows => {
      return rows.map(row => {
        const cells = row.querySelectorAll('td');
        return {
          x: parseFloat(cells[1]?.textContent || '0'),
          y: parseFloat(cells[2]?.textContent || '0'),
          z: parseFloat(cells[3]?.textContent || '0')
        };
      });
    });
    
    console.log('Shifted coordinates Table A:', shiftedCoords);
    
    // The first atom should now be at (0, 0, 0) since it was the reference
    expect(shiftedCoords[0]?.x).toBeCloseTo(0, 5);
    expect(shiftedCoords[0]?.y).toBeCloseTo(0, 5);
    expect(shiftedCoords[0]?.z).toBeCloseTo(0, 5);
    
    // Step 6: Disable global shift to revert
    await shiftTableACheckbox.uncheck();
    await expect(shiftTableACheckbox).not.toBeChecked();
    
    // Wait for the revert to apply
    await page.waitForTimeout(1000);
    
    // Step 7: Verify that coordinates have been reverted
    const revertedCoords = await tableA.locator('tbody tr').evaluateAll(rows => {
      return rows.map(row => {
        const cells = row.querySelectorAll('td');
        return {
          x: parseFloat(cells[1]?.textContent || '0'),
          y: parseFloat(cells[2]?.textContent || '0'),
          z: parseFloat(cells[3]?.textContent || '0')
        };
      });
    });
    
    console.log('Reverted coordinates Table A:', revertedCoords);
    
    // Verify coordinates are back to original values
    for (let i = 0; i < originalCoords.length; i++) {
      expect(revertedCoords[i]?.x).toBeCloseTo(originalCoords[i]?.x || 0, 5);
      expect(revertedCoords[i]?.y).toBeCloseTo(originalCoords[i]?.y || 0, 5);
      expect(revertedCoords[i]?.z).toBeCloseTo(originalCoords[i]?.z || 0, 5);
    }
    
    console.log('✓ Table A global shift functionality verified');
  });

  test('should test global shift functionality for Table B', async ({ page }) => {
    console.log('Testing Table B global shift functionality...');
    
    // Step 1: Select the first row in Table B
    const firstRowB = page.locator('table').nth(1).locator('tbody tr').first();
    await firstRowB.click();
    await page.waitForTimeout(500);
    
    // Step 2: Verify coordinate display shows expected values
    const coordsB = page.locator('div:has-text("Selected Atom B:") + div input');
    await expect(coordsB.nth(0)).toHaveValue('2.0000000000'); // X
    await expect(coordsB.nth(1)).toHaveValue('0.0000000000'); // Y
    await expect(coordsB.nth(2)).toHaveValue('0.0000000000'); // Z
    
    // Step 3: Get original coordinates of all atoms in Table B
    const tableB = page.locator('table').nth(1);
    const originalCoords = await tableB.locator('tbody tr').evaluateAll(rows => {
      return rows.map(row => {
        const cells = row.querySelectorAll('td');
        return {
          x: parseFloat(cells[1]?.textContent || '0'),
          y: parseFloat(cells[2]?.textContent || '0'),
          z: parseFloat(cells[3]?.textContent || '0')
        };
      });
    });
    
    console.log('Original coordinates Table B:', originalCoords);
    
    // Step 4: Enable global shift for Table B
    const shiftTableBCheckbox = page.locator('input[type="checkbox"]').filter({ 
      has: page.locator('span:text-is("Shift Table B by Selected Coords")') 
    });
    await expect(shiftTableBCheckbox).toBeVisible();
    await shiftTableBCheckbox.check();
    await expect(shiftTableBCheckbox).toBeChecked();
    
    // Wait for the shift to apply
    await page.waitForTimeout(1000);
    
    // Step 5: Verify that coordinates have been shifted
    const shiftedCoords = await tableB.locator('tbody tr').evaluateAll(rows => {
      return rows.map(row => {
        const cells = row.querySelectorAll('td');
        return {
          x: parseFloat(cells[1]?.textContent || '0'),
          y: parseFloat(cells[2]?.textContent || '0'),
          z: parseFloat(cells[3]?.textContent || '0')
        };
      });
    });
    
    console.log('Shifted coordinates Table B:', shiftedCoords);
    
    // The first atom should now be at (0, 0, 0) since it was the reference
    expect(shiftedCoords[0]?.x).toBeCloseTo(0, 5);
    expect(shiftedCoords[0]?.y).toBeCloseTo(0, 5);
    expect(shiftedCoords[0]?.z).toBeCloseTo(0, 5);
    
    // Step 6: Disable global shift to revert
    await shiftTableBCheckbox.uncheck();
    await expect(shiftTableBCheckbox).not.toBeChecked();
    
    // Wait for the revert to apply
    await page.waitForTimeout(1000);
    
    // Step 7: Verify that coordinates have been reverted
    const revertedCoords = await tableB.locator('tbody tr').evaluateAll(rows => {
      return rows.map(row => {
        const cells = row.querySelectorAll('td');
        return {
          x: parseFloat(cells[1]?.textContent || '0'),
          y: parseFloat(cells[2]?.textContent || '0'),
          z: parseFloat(cells[3]?.textContent || '0')
        };
      });
    });
    
    console.log('Reverted coordinates Table B:', revertedCoords);
    
    // Verify coordinates are back to original values
    for (let i = 0; i < originalCoords.length; i++) {
      expect(revertedCoords[i]?.x).toBeCloseTo(originalCoords[i]?.x || 0, 5);
      expect(revertedCoords[i]?.y).toBeCloseTo(originalCoords[i]?.y || 0, 5);
      expect(revertedCoords[i]?.z).toBeCloseTo(originalCoords[i]?.z || 0, 5);
    }
    
    console.log('✓ Table B global shift functionality verified');
  });

  test('should test coordinate change triggering global shift update', async ({ page }) => {
    console.log('Testing coordinate change triggering global shift update...');
    
    // Step 1: Select the second row in Table A (has non-zero coordinates)
    const secondRowA = page.locator('table').first().locator('tbody tr').nth(1);
    await secondRowA.click();
    await page.waitForTimeout(500);
    
    // Step 2: Verify coordinate display shows expected values for second atom (O: 1.2, 0, 0)
    const coordsA = page.locator('div:has-text("Selected Atom A:") + div input');
    await expect(coordsA.nth(0)).toHaveValue('1.2000000000'); // X
    await expect(coordsA.nth(1)).toHaveValue('0.0000000000'); // Y
    await expect(coordsA.nth(2)).toHaveValue('0.0000000000'); // Z
    
    // Step 3: Get original coordinates of all atoms in Table A
    const tableA = page.locator('table').first();
    const originalCoords = await tableA.locator('tbody tr').evaluateAll(rows => {
      return rows.map(row => {
        const cells = row.querySelectorAll('td');
        return {
          x: parseFloat(cells[1]?.textContent || '0'),
          y: parseFloat(cells[2]?.textContent || '0'),
          z: parseFloat(cells[3]?.textContent || '0')
        };
      });
    });
    
    console.log('Original coordinates Table A:', originalCoords);
    
    // Step 4: Enable global shift for Table A
    const shiftTableACheckbox = page.locator('input[type="checkbox"]').filter({ 
      has: page.locator('span:text-is("Shift Table A by Selected Coords")') 
    });
    await shiftTableACheckbox.check();
    await page.waitForTimeout(1000);
    
    // Step 5: Verify that coordinates have been shifted relative to second atom
    const shiftedCoords = await tableA.locator('tbody tr').evaluateAll(rows => {
      return rows.map(row => {
        const cells = row.querySelectorAll('td');
        return {
          x: parseFloat(cells[1]?.textContent || '0'),
          y: parseFloat(cells[2]?.textContent || '0'),
          z: parseFloat(cells[3]?.textContent || '0')
        };
      });
    });
    
    console.log('Shifted coordinates Table A:', shiftedCoords);
    
    // The second atom (index 1) should now be at (0, 0, 0) since it was the reference
    expect(shiftedCoords[1]?.x).toBeCloseTo(0, 5);
    expect(shiftedCoords[1]?.y).toBeCloseTo(0, 5);
    expect(shiftedCoords[1]?.z).toBeCloseTo(0, 5);
    
    // The first atom should be shifted by (-1.2, 0, 0)
    expect(shiftedCoords[0]?.x).toBeCloseTo(-1.2, 5);
    expect(shiftedCoords[0]?.y).toBeCloseTo(0, 5);
    expect(shiftedCoords[0]?.z).toBeCloseTo(0, 5);
    
    // Step 6: Now select a different atom (first row) while shift is still enabled
    const firstRowA = page.locator('table').first().locator('tbody tr').first();
    await firstRowA.click();
    await page.waitForTimeout(1000);
    
    // Step 7: Verify that shift updates to use the new reference atom
    const reShiftedCoords = await tableA.locator('tbody tr').evaluateAll(rows => {
      return rows.map(row => {
        const cells = row.querySelectorAll('td');
        return {
          x: parseFloat(cells[1]?.textContent || '0'),
          y: parseFloat(cells[2]?.textContent || '0'),
          z: parseFloat(cells[3]?.textContent || '0')
        };
      });
    });
    
    console.log('Re-shifted coordinates Table A:', reShiftedCoords);
    
    // Now the first atom should be at (0, 0, 0) since it's the new reference
    expect(reShiftedCoords[0]?.x).toBeCloseTo(0, 5);
    expect(reShiftedCoords[0]?.y).toBeCloseTo(0, 5);
    expect(reShiftedCoords[0]?.z).toBeCloseTo(0, 5);
    
    console.log('✓ Coordinate change triggering global shift update verified');
  });

  test('should test both tables global shift simultaneously', async ({ page }) => {
    console.log('Testing both tables global shift simultaneously...');
    
    // Step 1: Select first row in both tables
    const firstRowA = page.locator('table').first().locator('tbody tr').first();
    const firstRowB = page.locator('table').nth(1).locator('tbody tr').first();
    
    await firstRowA.click();
    await page.waitForTimeout(500);
    await firstRowB.click();
    await page.waitForTimeout(500);
    
    // Step 2: Enable global shift for both tables
    const shiftTableACheckbox = page.locator('input[type="checkbox"]').filter({ 
      has: page.locator('span:text-is("Shift Table A by Selected Coords")') 
    });
    const shiftTableBCheckbox = page.locator('input[type="checkbox"]').filter({ 
      has: page.locator('span:text-is("Shift Table B by Selected Coords")') 
    });
    
    await shiftTableACheckbox.check();
    await shiftTableBCheckbox.check();
    await page.waitForTimeout(1000);
    
    // Step 3: Verify both tables are shifted
    const tableA = page.locator('table').first();
    const tableB = page.locator('table').nth(1);
    
    const shiftedCoordsA = await tableA.locator('tbody tr').first().evaluateAll(rows => {
      return rows.map(row => {
        const cells = row.querySelectorAll('td');
        return {
          x: parseFloat(cells[1]?.textContent || '0'),
          y: parseFloat(cells[2]?.textContent || '0'),
          z: parseFloat(cells[3]?.textContent || '0')
        };
      });
    });
    
    const shiftedCoordsB = await tableB.locator('tbody tr').first().evaluateAll(rows => {
      return rows.map(row => {
        const cells = row.querySelectorAll('td');
        return {
          x: parseFloat(cells[1]?.textContent || '0'),
          y: parseFloat(cells[2]?.textContent || '0'),
          z: parseFloat(cells[3]?.textContent || '0')
        };
      });
    });
    
    // Both reference atoms should be at (0, 0, 0)
    expect(shiftedCoordsA[0]?.x).toBeCloseTo(0, 5);
    expect(shiftedCoordsA[0]?.y).toBeCloseTo(0, 5);
    expect(shiftedCoordsA[0]?.z).toBeCloseTo(0, 5);
    
    expect(shiftedCoordsB[0]?.x).toBeCloseTo(0, 5);
    expect(shiftedCoordsB[0]?.y).toBeCloseTo(0, 5);
    expect(shiftedCoordsB[0]?.z).toBeCloseTo(0, 5);
    
    // Step 4: Disable one table and verify independent operation
    await shiftTableACheckbox.uncheck();
    await page.waitForTimeout(1000);
    
    // Table A should be reverted, Table B should still be shifted
    const revertedCoordsA = await tableA.locator('tbody tr').first().evaluateAll(rows => {
      return rows.map(row => {
        const cells = row.querySelectorAll('td');
        return {
          x: parseFloat(cells[1]?.textContent || '0'),
          y: parseFloat(cells[2]?.textContent || '0'),
          z: parseFloat(cells[3]?.textContent || '0')
        };
      });
    });
    
    const stillShiftedCoordsB = await tableB.locator('tbody tr').first().evaluateAll(rows => {
      return rows.map(row => {
        const cells = row.querySelectorAll('td');
        return {
          x: parseFloat(cells[1]?.textContent || '0'),
          y: parseFloat(cells[2]?.textContent || '0'),
          z: parseFloat(cells[3]?.textContent || '0')
        };
      });
    });
    
    // Table A should be back to original coordinates
    expect(revertedCoordsA[0]?.x).toBeCloseTo(0, 5);
    expect(revertedCoordsA[0]?.y).toBeCloseTo(0, 5);
    expect(revertedCoordsA[0]?.z).toBeCloseTo(0, 5);
    
    // Table B should still be shifted
    expect(stillShiftedCoordsB[0]?.x).toBeCloseTo(0, 5);
    expect(stillShiftedCoordsB[0]?.y).toBeCloseTo(0, 5);
    expect(stillShiftedCoordsB[0]?.z).toBeCloseTo(0, 5);
    
    console.log('✓ Both tables global shift simultaneously verified');
  });

  test('should take screenshots of global shift functionality', async ({ page }) => {
    console.log('Taking screenshots of global shift functionality...');
    
    // Step 1: Initial state
    await page.screenshot({ 
      path: artifactPath('global-shift-initial.png'),
      fullPage: true 
    });
    
    // Step 2: Select atoms and enable global shift
    await page.locator('table').first().locator('tbody tr').first().click();
    await page.locator('table').nth(1).locator('tbody tr').first().click();
    await page.waitForTimeout(500);
    
    const shiftTableACheckbox = page.locator('input[type="checkbox"]').filter({ 
      has: page.locator('span:text-is("Shift Table A by Selected Coords")') 
    });
    const shiftTableBCheckbox = page.locator('input[type="checkbox"]').filter({ 
      has: page.locator('span:text-is("Shift Table B by Selected Coords")') 
    });
    
    await shiftTableACheckbox.check();
    await shiftTableBCheckbox.check();
    await page.waitForTimeout(1000);
    
    // Step 3: Screenshot with global shift enabled
    await page.screenshot({ 
      path: artifactPath('global-shift-enabled.png'),
      fullPage: true 
    });
    
    // Step 4: Revert and screenshot
    await shiftTableACheckbox.uncheck();
    await shiftTableBCheckbox.uncheck();
    await page.waitForTimeout(1000);
    
    await page.screenshot({ 
      path: artifactPath('global-shift-reverted.png'),
      fullPage: true 
    });
    
    console.log('✓ Screenshots of global shift functionality taken');
  });
});
