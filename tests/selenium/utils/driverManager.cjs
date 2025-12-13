const { Builder, Capabilities } = require('selenium-webdriver');
// Ensure chromedriver binary is available in PATH when running under Mocha
try { require('chromedriver'); } catch (_) {}
const chrome = require('selenium-webdriver/chrome');

// Configuration
const BASE_URL = process.env.VITE_BASE_URL || 'http://localhost:5173';
const HEADLESS = process.env.HEADLESS !== 'false'; // Default to headless

/**
 * Create and configure Chrome WebDriver
 * @param {boolean} headless - Run in headless mode (default: true)
 * @returns {Promise<WebDriver>}
 */
async function createDriver(headless = HEADLESS) {
  let options = new chrome.Options();
  
  if (headless) {
    options.addArguments('--headless=new');
  }
  
  // Standard Chrome options for stability
  options.addArguments(
    '--disable-blink-features=AutomationControlled',
    '--disable-dev-shm-usage',
    '--no-sandbox',
    '--disable-gpu',
    'start-maximized'
  );

  const driver = new Builder()
    .forBrowser('chrome')
    .setChromeOptions(options)
    .build();

  return driver;
}

/**
 * Navigate to the application
 * @param {WebDriver} driver
 * @param {string} path - URL path (e.g., '/dashboard', '/history')
 */
async function navigateTo(driver, path = '/') {
  await driver.get(`${BASE_URL}${path}`);
}

/**
 * Get the base URL for environment
 */
function getBaseURL() {
  return BASE_URL;
}

module.exports = {
  createDriver,
  navigateTo,
  getBaseURL,
  BASE_URL,
  HEADLESS
};
