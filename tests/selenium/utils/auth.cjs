// Simple UI login helper for Navink using email/password
// Assumes the app redirects unauthenticated users to /login
const { By, until } = require('selenium-webdriver');
const { navigateTo } = require('./driverManager.cjs');

/**
 * Perform UI login via the Login page.
 * - Navigates to /login
 * - Fills email and password
 * - Submits the form
 * - Waits for post-auth redirect to either /home or /admin/home
 * @param {import('selenium-webdriver').WebDriver} driver
 * @param {{ email: string, password: string, timeoutMs?: number }} creds
 */
async function uiLogin(driver, creds) {
  const { email, password, timeoutMs = 90000 } = creds;

  // Go to login page
  await navigateTo(driver, '/login');
  console.log('[auth] Navigated to /login');

  // Wait for Splash to finish (~3s) before interacting
  await new Promise(res => setTimeout(res, 3500));
  console.log('[auth] Waited for Splash to finish');

  // Ensure page has rendered
  const bodyEl = await driver.wait(
    until.elementLocated(By.tagName('body')),
    Math.min(15000, timeoutMs)
  );
  await driver.wait(until.elementIsVisible(bodyEl), Math.min(15000, timeoutMs));

  // Wait for email input to be present and visible
  const emailInput = await driver.wait(
    until.elementLocated(By.id('email')),
    timeoutMs
  );
  console.log('[auth] Email input located');
  await driver.wait(until.elementIsVisible(emailInput), timeoutMs);
  console.log('[auth] Email input visible');

  const passwordInput = await driver.wait(
    until.elementLocated(By.id('password')),
    timeoutMs
  );
  console.log('[auth] Password input located');
  await driver.wait(until.elementIsVisible(passwordInput), timeoutMs);
  console.log('[auth] Password input visible');

  const submitBtn = await driver.wait(
    until.elementLocated(By.css('button[type="submit"]')),
    timeoutMs
  );
  console.log('[auth] Submit button located');

  // Fill in credentials and submit
  await emailInput.clear();
  await emailInput.sendKeys(email);
  await passwordInput.clear();
  await passwordInput.sendKeys(password);
  await submitBtn.click();
  console.log('[auth] Submitted login form');

  // After submitting, either we redirect to a dashboard or an alert appears
  // Race: dashboard URL vs. JS alert (login error)
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    // Check for redirect
    const url = await driver.getCurrentUrl();
    const pathname = new URL(url).pathname;
    if (/\/(home|admin\/home)$/.test(pathname)) {
      console.log('[auth] Redirected to ' + pathname);
      return;
    }
    // Check if a JS alert popped (Login.jsx uses alert())
    try {
      const alert = await driver.switchTo().alert();
      const text = await alert.getText();
      await alert.accept();
      throw new Error(`Login failed with alert: ${text}`);
    } catch (e) {
      // If no alert present, Selenium throws; ignore and retry until timeout
    }
    await new Promise(res => setTimeout(res, 500));
  }
  throw new Error('Login did not complete within expected time');
}

module.exports = { uiLogin };
