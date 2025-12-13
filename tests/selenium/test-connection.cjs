const { createDriver, navigateTo } = require('./utils/driverManager.cjs');

async function testConnection() {
  let driver;
  try {
    console.log('Creating WebDriver...');
    driver = await createDriver(true);
    console.log('✓ WebDriver created');
    
    console.log('Navigating to http://localhost:5173...');
    await driver.get('http://localhost:5173');
    console.log('✓ Navigation successful');
    
    console.log('Getting page title...');
    const title = await driver.getTitle();
    console.log('✓ Page title:', title);
    
    console.log('Connection test PASSED!');
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  } finally {
    if (driver) {
      console.log('Closing driver...');
      await driver.quit();
    }
  }
}

testConnection();
