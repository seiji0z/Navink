const { expect } = require('chai');
const { By } = require('selenium-webdriver');
const { createDriver, navigateTo } = require('../utils/driverManager.cjs');
const { uiLogin } = require('../utils/auth.cjs');
// Simple navigation tests; advanced waits removed for now

describe('Print Request Page Navigation Tests', function() {
  this.timeout(90000);
  
  let driver;

  before(async function() {
    console.log('[spec] print-requests before start');
    driver = await createDriver();
    console.log('[spec] print-requests driver created');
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

  it('should load home page first', async function() {
    await navigateTo(driver, '/');
    const title = await driver.getTitle();
    expect(title).to.equal('Navink');
    console.log('✓ Home page loaded');
  });

  it('should navigate to requests page', async function() {
    await navigateTo(driver, '/requests');
    const url = await driver.getCurrentUrl();
    expect(url).to.include('/requests');
    console.log('✓ Navigated to /requests: ' + url);
  });

  it('should navigate to queue page', async function() {
    await navigateTo(driver, '/queue');
    const url = await driver.getCurrentUrl();
    expect(url).to.include('/queue');
    console.log('✓ Navigated to /queue: ' + url);
  });

  it('should navigate to history page', async function() {
    await navigateTo(driver, '/history');
    const url = await driver.getCurrentUrl();
    expect(url).to.include('/history');
    console.log('✓ Navigated to /history: ' + url);
  });

});
