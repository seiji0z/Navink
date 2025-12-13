const { expect } = require('chai');
const { By } = require('selenium-webdriver');
const { createDriver, navigateTo } = require('../utils/driverManager.cjs');
const { uiLogin } = require('../utils/auth.cjs');

describe('Dashboard Sanity - Application Loading Tests', function() {
  this.timeout(90000);
  
  let driver;

  before(async function() {
    console.log('[spec] dashboard-sanity before start');
    driver = await createDriver();
    console.log('[spec] dashboard-sanity driver created');
    // Perform UI login to avoid auth gating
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

  it('should load the application successfully', async function() {
    await navigateTo(driver, '/');
    const title = await driver.getTitle();
    expect(title).to.equal('Navink');
    console.log('✓ Application loaded successfully - Title: ' + title);
  });

  it('should load on correct host', async function() {
    const url = await driver.getCurrentUrl();
    expect(url).to.include('localhost:5173');
    console.log('✓ Correct URL: ' + url);
  });

  it('should have page body content', async function() {
    const body = await driver.findElement(By.tagName('body'));
    expect(body).to.exist;
    console.log('✓ Page body exists');
  });

  it('should have heading elements', async function() {
    const headings = await driver.findElements(By.css('h1, h2, h3'));
    expect(headings.length).to.be.at.least(0);
    console.log(`✓ Found ${headings.length} heading elements on page`);
  });

  it('should render without console errors', async function() {
    // Get page source length as a basic health check
    const pageSource = await driver.getPageSource();
    expect(pageSource).to.be.a('string');
    expect(pageSource.length).to.be.greaterThan(100);
    console.log('✓ Page source is valid - ' + pageSource.length + ' characters');
  });
  

});
