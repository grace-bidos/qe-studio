const puppeteer = require('puppeteer');

async function testGlobalShiftFunctionality() {
  console.log('🧪 Manual Global Shift Functionality Test - Issue #1');
  console.log('='.repeat(60));
  
  const browser = await puppeteer.launch({ 
    headless: false, 
    devtools: false,
    args: ['--no-sandbox']
  });
  
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 1024 });
    
    console.log('📖 Step 1: Navigate to application...');
    await page.goto('http://localhost:3000', { waitUntil: 'networkidle2' });
    
    console.log('📖 Step 2: Wait for application to load...');
    await page.waitForSelector('h1:contains("原子座標エディタ")', { timeout: 10000 });
    await page.waitForTimeout(3000); // Allow initialization
    
    console.log('📖 Step 3: Take initial screenshot...');
    await page.screenshot({ path: 'manual-test-initial.png', fullPage: true });
    
    console.log('📖 Step 4: Check if sample data is loaded...');
    const tableARows = await page.$$('table tbody tr');
    console.log(`   - Table A has ${tableARows.length} rows`);
    
    if (tableARows.length > 0) {
      console.log('📖 Step 5: Click first row in Table A...');
      await tableARows[0].click();
      await page.waitForTimeout(1000);
      
      console.log('📖 Step 6: Check coordinate display...');
      const coordInputs = await page.$$('input[placeholder="X"], input[placeholder="Y"], input[placeholder="Z"]');
      if (coordInputs.length >= 3) {
        const xValue = await page.evaluate(el => el.value, coordInputs[0]);
        const yValue = await page.evaluate(el => el.value, coordInputs[1]);
        const zValue = await page.evaluate(el => el.value, coordInputs[2]);
        console.log(`   - Coordinates: X=${xValue}, Y=${yValue}, Z=${zValue}`);
      }
      
      console.log('📖 Step 7: Find and test global shift checkbox...');
      const shiftCheckboxes = await page.$$('input[type="checkbox"]');
      
      let shiftTableACheckbox = null;
      for (let checkbox of shiftCheckboxes) {
        const parentText = await page.evaluate(el => {
          const parent = el.closest('label');
          return parent ? parent.textContent : '';
        }, checkbox);
        
        if (parentText.includes('Shift Table A by Selected Coords')) {
          shiftTableACheckbox = checkbox;
          break;
        }
      }
      
      if (shiftTableACheckbox) {
        console.log('   ✅ Found "Shift Table A by Selected Coords" checkbox');
        
        console.log('📖 Step 8: Enable global shift...');
        await shiftTableACheckbox.click();
        await page.waitForTimeout(2000);
        
        console.log('📖 Step 9: Take screenshot with shift enabled...');
        await page.screenshot({ path: 'manual-test-shift-enabled.png', fullPage: true });
        
        console.log('📖 Step 10: Disable global shift...');
        await shiftTableACheckbox.click();
        await page.waitForTimeout(2000);
        
        console.log('📖 Step 11: Take screenshot with shift disabled...');
        await page.screenshot({ path: 'manual-test-shift-disabled.png', fullPage: true });
        
        console.log('   ✅ Global shift checkbox functionality tested');
      } else {
        console.log('   ❌ Could not find "Shift Table A by Selected Coords" checkbox');
      }
    } else {
      console.log('   ❌ No sample data found in tables');
    }
    
    console.log('📖 Step 12: Final screenshot...');
    await page.screenshot({ path: 'manual-test-final.png', fullPage: true });
    
    console.log('\n🎉 Manual test completed!');
    console.log('Screenshots saved:');
    console.log('  - manual-test-initial.png');
    console.log('  - manual-test-shift-enabled.png');
    console.log('  - manual-test-shift-disabled.png'); 
    console.log('  - manual-test-final.png');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await browser.close();
  }
}

// Run the test
testGlobalShiftFunctionality().catch(console.error);