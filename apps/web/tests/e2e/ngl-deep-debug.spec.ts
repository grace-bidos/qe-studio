import { test, expect } from '@playwright/test';
import { ensurePlaywrightArtifactsRoot, playwrightArtifactPath } from '../utils/artifacts';

const artifactPath = (file: string) => playwrightArtifactPath(`ngl-deep-debug/${file}`);

test.describe('NGL Deep Debug Tests', () => {
  test.beforeAll(() => {
    ensurePlaywrightArtifactsRoot();
  });
  test.beforeEach(async ({ page }) => {
    // Capture all console messages
    page.on('console', msg => {
      console.log(`📝 Console [${msg.type()}]:`, msg.text());
    });

    // Capture all errors
    page.on('pageerror', error => {
      console.log(`❌ Page Error:`, error.message);
    });

    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
    await page.waitForSelector('h1:has-text("原子座標エディタ")', { timeout: 10000 });
  });

  test('should deeply analyze NGL viewer internal state', async ({ page }) => {
    console.log('🔬 Deep analysis of NGL viewer internal state');

    // Step 1: Enable both displays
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

    for (const label of labels) {
      const text = await label.textContent();
      if (text?.includes('表示(B)') && !text?.includes('番号')) {
        const checkbox = label.locator('input[type="checkbox"]');
        await checkbox.click();
        console.log('✅ 表示(B) enabled');
        break;
      }
    }

    // Wait for potential async operations
    await page.waitForTimeout(3000);

    // Step 2: Analyze NGL viewer state and functions
    const nglAnalysis = await page.evaluate(() => {
      // Find the NGL viewer element
      const viewerElements = document.querySelectorAll('div[style*="width"][style*="height"]');
      const nglViewerElement = Array.from(viewerElements).find(el => 
        el.textContent?.includes('NGL.js') || 
        el.parentElement?.textContent?.includes('3D Viewer')
      );

      if (!nglViewerElement) {
        return { error: 'NGL viewer element not found' };
      }

      console.log('Found NGL viewer element:', nglViewerElement);

      // Check if the viewer element has the loadPDB function
      const hasLoadPDB = typeof (nglViewerElement as any).loadPDB === 'function';
      const hasRemoveModel = typeof (nglViewerElement as any).removeModel === 'function';
      const hasSetBackground = typeof (nglViewerElement as any).setBackground === 'function';

      // Get element properties
      const elementInfo = {
        tagName: nglViewerElement.tagName,
        className: nglViewerElement.className,
        innerHTML: nglViewerElement.innerHTML.substring(0, 200),
        childElementCount: nglViewerElement.childElementCount,
        hasLoadPDB,
        hasRemoveModel,
        hasSetBackground
      };

      // Check for NGL Stage instances
      const hasNGLStage = typeof window.NGL?.Stage === 'function';
      
      return {
        elementInfo,
        hasNGLStage,
        windowNGLKeys: Object.keys(window.NGL || {}),
        nglViewerElementExists: !!nglViewerElement
      };
    });

    console.log('🔍 NGL Analysis Result:', JSON.stringify(nglAnalysis, null, 2));

    // Step 3: Check refresh3DViewer function calls
    const refresh3DResult = await page.evaluate(() => {
      // Try to manually trigger refresh3DViewer logic
      const viewerElements = document.querySelectorAll('div[style*="width"][style*="height"]');
      const nglViewerElement = Array.from(viewerElements).find(el => 
        el.textContent?.includes('NGL.js') || 
        el.parentElement?.textContent?.includes('3D Viewer')
      );

      if (!nglViewerElement) {
        return { error: 'No NGL viewer element found for refresh test' };
      }

      const viewerChild = nglViewerElement.querySelector('div');
      if (!viewerChild) {
        return { error: 'No viewer child div found' };
      }

      // Check if methods exist on the element
      const methods = {
        loadPDB: typeof (viewerChild as any).loadPDB,
        removeModel: typeof (viewerChild as any).removeModel,
        setBackground: typeof (viewerChild as any).setBackground
      };

      // Try to call loadPDB if it exists
      let loadPDBResult = null;
      if (typeof (viewerChild as any).loadPDB === 'function') {
        try {
          const testPDB = 'HEADER    TEST\\nATOM      1  C   UNK A   1       0.000   0.000   0.000  1.00  0.00           C\\nEND';
          (viewerChild as any).loadPDB('test', testPDB, 'red', 1.0, false);
          loadPDBResult = 'loadPDB called successfully';
        } catch (error) {
          loadPDBResult = `loadPDB error: ${error.message}`;
        }
      }

      return {
        methods,
        loadPDBResult,
        viewerChildInfo: {
          tagName: viewerChild.tagName,
          className: viewerChild.className,
          childElementCount: viewerChild.childElementCount
        }
      };
    });

    console.log('🔧 Refresh3D Result:', JSON.stringify(refresh3DResult, null, 2));

    // Step 4: Check atomic data
    const atomicData = await page.evaluate(() => {
      // Look for atomic data in the page
      const tables = document.querySelectorAll('table');
      const tableData = [];
      
      tables.forEach((table, index) => {
        const rows = table.querySelectorAll('tbody tr');
        const rowData = [];
        rows.forEach((row, rowIndex) => {
          const cells = row.querySelectorAll('td');
          const cellData = Array.from(cells).map(cell => cell.textContent?.trim());
          if (cellData.length > 0) {
            rowData.push(cellData);
          }
        });
        if (rowData.length > 0) {
          tableData.push({ tableIndex: index, rows: rowData });
        }
      });

      return { tableData };
    });

    console.log('🧪 Atomic Data:', JSON.stringify(atomicData, null, 2));

    // Step 5: Try manual NGL stage creation
    const manualNGLTest = await page.evaluate(() => {
      try {
        if (!window.NGL) {
          return { error: 'NGL not available' };
        }

        // Find a suitable container
        const viewerElements = document.querySelectorAll('div[style*="width"][style*="height"]');
        const container = Array.from(viewerElements).find(el => 
          el.textContent?.includes('NGL.js') || 
          el.parentElement?.textContent?.includes('3D Viewer')
        );

        if (!container) {
          return { error: 'No suitable container found' };
        }

        const childDiv = container.querySelector('div');
        if (!childDiv) {
          return { error: 'No child div found' };
        }

        // Create NGL stage manually
        const stage = new window.NGL.Stage(childDiv);
        console.log('Manual NGL Stage created:', stage);

        // Test loading a simple PDB
        const pdbData = `HEADER    TEST
ATOM      1  C   UNK A   1       0.000   0.000   0.000  1.00  0.00           C  
ATOM      2  O   UNK A   1       1.200   0.000   0.000  1.00  0.00           O  
END`;

        const blob = new Blob([pdbData], { type: 'text/plain' });
        
        return new Promise((resolve) => {
          stage.loadFile(blob, { ext: 'pdb', name: 'manual-test' })
            .then((component: any) => {
              component.addRepresentation('ball+stick', { color: 'red' });
              stage.autoView();
              resolve({ success: 'Manual NGL test completed successfully' });
            })
            .catch((error: any) => {
              resolve({ error: `Manual NGL test failed: ${error.message}` });
            });
        });
      } catch (error) {
        return { error: `Manual NGL test exception: ${error.message}` };
      }
    });

    console.log('🧪 Manual NGL Test Result:', await manualNGLTest);

    // Final screenshot
    await page.screenshot({ 
      path: artifactPath('deep-debug-final.png'),
      fullPage: true 
    });
  });

  test('should test NGL viewer component mounting and initialization', async ({ page }) => {
    console.log('🔧 Testing NGL viewer component mounting');

    // Inject monitoring script
    await page.addInitScript(() => {
      // Monitor NGL Stage creation
      if (window.NGL && window.NGL.Stage) {
        const originalStage = window.NGL.Stage;
        window.NGL.Stage = function(...args: any[]) {
          console.log('🎯 NGL Stage constructor called with args:', args);
          const instance = new originalStage(...args);
          console.log('🎯 NGL Stage instance created:', instance);
          return instance;
        };
      }

      // Monitor DOM mutations
      const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          if (mutation.type === 'childList') {
            mutation.addedNodes.forEach((node) => {
              if (node.nodeType === Node.ELEMENT_NODE) {
                const element = node as Element;
                if (element.tagName === 'CANVAS' || element.classList.contains('NGL')) {
                  console.log('🎯 NGL-related element added:', element);
                }
              }
            });
          }
        });
      });
      observer.observe(document.body, { childList: true, subtree: true });
    });

    // Enable displays
    await page.locator('label').filter({ hasText: '表示(A)' }).first().locator('input').click();
    await page.locator('label').filter({ hasText: '表示(B)' }).first().locator('input').click();

    // Wait and observe
    await page.waitForTimeout(5000);

    await page.screenshot({ 
      path: artifactPath('component-mounting-test.png'),
      fullPage: true 
    });
  });
});
