const { By, until } = require('selenium-webdriver');

const SPLASH_SCREEN_TIMEOUT = 4000; // 3 second animation + buffer
const DEFAULT_WAIT = 10000; // 10 seconds
const LONG_WAIT = 30000; // 30 seconds for database operations

/**
 * Wait for splash screen to disappear
 * Navink has a 3-second animation on load
 * @param {WebDriver} driver
 */
async function waitForSplashToDisappear(driver) {
  try {
    const splashSelector = By.css('.splash, [class*="splash"], [class*="Splash"]');
    await driver.wait(
      until.stalenessOf(await driver.findElement(splashSelector)),
      SPLASH_SCREEN_TIMEOUT
    );
  } catch (e) {
    // Splash may not exist, that's okay
    console.log('No splash screen detected or already disappeared');
  }
}

/**
 * Wait for element to be visible
 * @param {WebDriver} driver
 * @param {By} locator
 * @param {number} timeout - milliseconds
 */
async function waitForElementVisible(driver, locator, timeout = DEFAULT_WAIT) {
  await driver.wait(until.elementLocated(locator), timeout);
  const element = await driver.findElement(locator);
  await driver.wait(until.elementIsVisible(element), timeout);
  return element;
}

/**
 * Wait for element and click it
 * @param {WebDriver} driver
 * @param {By} locator
 */
async function waitAndClick(driver, locator) {
  const element = await waitForElementVisible(driver, locator);
  await driver.wait(until.elementIsEnabled(element), DEFAULT_WAIT);
  await element.click();
}

/**
 * Wait for text to appear in element
 * @param {WebDriver} driver
 * @param {By} locator
 * @param {string} text
 */
async function waitForText(driver, locator, text, timeout = DEFAULT_WAIT) {
  await driver.wait(async () => {
    try {
      const element = await driver.findElement(locator);
      const elementText = await element.getText();
      return elementText.includes(text);
    } catch (e) {
      return false;
    }
  }, timeout);
}

/**
 * Wait for URL to change to expected path
 * @param {WebDriver} driver
 * @param {string} expectedPath - e.g., '/dashboard'
 */
async function waitForUrlChange(driver, expectedPath, timeout = DEFAULT_WAIT) {
  await driver.wait(async () => {
    const currentUrl = await driver.getCurrentUrl();
    return currentUrl.includes(expectedPath);
  }, timeout, `Expected URL to contain ${expectedPath}`);
}

/**
 * Wait for element count to match
 * @param {WebDriver} driver
 * @param {By} locator
 * @param {number} expectedCount
 */
async function waitForElementCount(driver, locator, expectedCount, timeout = DEFAULT_WAIT) {
  await driver.wait(async () => {
    try {
      const elements = await driver.findElements(locator);
      return elements.length === expectedCount;
    } catch (e) {
      return false;
    }
  }, timeout, `Expected ${expectedCount} elements with selector`);
}

/**
 * Accept browser alert
 * @param {WebDriver} driver
 */
async function acceptAlert(driver) {
  const alert = await driver.switchTo().alert();
  await alert.accept();
}

/**
 * Get alert text before accepting
 * @param {WebDriver} driver
 */
async function getAlertText(driver) {
  const alert = await driver.switchTo().alert();
  const text = await alert.getText();
  return text;
}

module.exports = {
  waitForSplashToDisappear,
  waitForElementVisible,
  waitAndClick,
  waitForText,
  waitForUrlChange,
  waitForElementCount,
  acceptAlert,
  getAlertText,
  SPLASH_SCREEN_TIMEOUT,
  DEFAULT_WAIT,
  LONG_WAIT
};
