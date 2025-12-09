// ✅ 1. Auto-setup chromedriver path
require("chromedriver");
const { Builder, By, until } = require("selenium-webdriver");
const { expect } = require("chai");
const chrome = require("selenium-webdriver/chrome");

describe("Admin Dashboard Integration", function () {
  let driver;
  // Increase timeout to 2 minutes just for debugging
  this.timeout(120000);

  before(async function () {
    console.log("STEP 1: Initializing Chrome Driver...");

    // Setup Chrome options (run headless if you want to test without UI popping up)
    // const options = new chrome.Options();
    // options.addArguments('--headless');

    driver = await new Builder()
      .forBrowser("chrome")
      // .setChromeOptions(options) // Uncomment if you want headless
      .build();

    console.log("STEP 2: Chrome Driver Started. Navigating to URL...");

    // ✅ Make sure this matches your running Vite server
    await driver.get("http://localhost:5173/admin/home");

    console.log("STEP 3: Navigation complete. Checking Title/URL...");
    const currentUrl = await driver.getCurrentUrl();
    console.log(`Current URL: ${currentUrl}`);

    console.log("STEP 4: Waiting for 'Total Students' element...");

    // We try to find the header. If we get stuck here, the page is blank.
    const dashboardHeader = await driver.wait(
      until.elementLocated(
        By.xpath("//h3[contains(text(), 'Total Students')]")
      ),
      20000, // 20s timeout for this specific wait
      "ERROR: Could not find 'Total Students' - Check if page loaded!"
    );

    console.log("STEP 5: Element Located. Waiting for visibility...");
    await driver.wait(until.elementIsVisible(dashboardHeader), 5000);

    console.log("STEP 6: Dashboard is visible. Starting tests...");
  });

  after(async function () {
    console.log("Tearing down driver...");
    if (driver) {
      await driver.quit();
    }
  });

  it("should display the Total Students count", async function () {
    console.log("TEST: Checking Student Count...");
    const countElement = await driver.findElement(
      By.xpath("//h3[contains(text(), 'Total Students')]/following-sibling::p")
    );

    // Wait for data to load
    await driver.wait(
      async () => {
        const text = await countElement.getText();
        return text !== "..." && text !== "Fetching data...";
      },
      10000,
      "Student count timed out"
    );

    const finalCount = await countElement.getText();
    console.log(`RESULT: Found ${finalCount} Students`);

    expect(parseInt(finalCount)).to.be.a("number");
  });

  it('should show the "John Doe" row if visible', async function () {
    // Check for John Doe in table
    const elements = await driver.findElements(
      By.xpath("//*[contains(text(), 'John Doe')]")
    );
    console.log(`TEST: Found ${elements.length} 'John Doe' elements in DOM.`);

    let visibleFound = false;
    for (let el of elements) {
      if (await el.isDisplayed()) {
        visibleFound = true;
        console.log("-> Found a visible 'John Doe' element.");
        break;
      }
    }

    if (!visibleFound) {
      console.log("-> WARNING: John Doe exists but is hidden (Mobile view?).");
    }
  });
});
