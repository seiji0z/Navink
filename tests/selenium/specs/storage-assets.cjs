const { expect } = require('chai');
const { By } = require('selenium-webdriver');
const { createDriver, navigateTo } = require('../utils/driverManager.cjs');
const { uiLogin } = require('../utils/auth.cjs');




describe('Application Routes Navigation Tests', function() {
  this.timeout(90000);
  
  let driver;

  before(async function() {
    console.log('[spec] storage-assets before start');
    driver = await createDriver();
    console.log('[spec] storage-assets driver created');
    await uiLogin(driver, {
      email: 'catchaireports@gmail.com',
      password: 'gabo@123',
      timeoutMs: 90000,
    });
  });

  after(async function() {
    if (driver) {
      await driver.quit();
    }
  });

  it('should navigate to history page', async function() {
    await navigateTo(driver, '/history');
    const url = await driver.getCurrentUrl();
    expect(url).to.include('/history');
    console.log('✓ Navigated to /history: ' + url);
  });

  it('should navigate to policies page', async function() {
    await navigateTo(driver, '/policies');
    const url = await driver.getCurrentUrl();
    expect(url).to.include('/policies');
    console.log('✓ Navigated to /policies: ' + url);
  });

  it('should navigate to profile page', async function() {
    await navigateTo(driver, '/profile');
    const url = await driver.getCurrentUrl();
    expect(url).to.include('/profile');
    console.log('✓ Navigated to /profile: ' + url);
  });

  it('should navigate to print files page', async function() {
    await navigateTo(driver, '/print-files');
    const url = await driver.getCurrentUrl();
    expect(url).to.include('/print-files');
    console.log('✓ Navigated to /print-files: ' + url);
  });

  it('should navigate back to home page', async function() {
    await navigateTo(driver, '/');
    const title = await driver.getTitle();
    expect(title).to.equal('Navink');
    console.log('✓ Back at home page');
  });

});
