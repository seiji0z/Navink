# Selenium Test Suite for Navink

Complete end-to-end testing framework for the Navink print management system using Selenium WebDriver.

## Quick Start

### Prerequisites
- Node.js (v14+)
- Chrome browser (matched with chromedriver)
- Development server running on `http://localhost:5173`

### Installation

All dependencies are already in `package.json`. Install with:
```bash
npm install
```

### Running Tests

```bash
# Run all Selenium tests (headless mode)
npm run test:selenium

# Run all tests in headed/visible mode (useful for debugging)
npm run test:selenium:headed

# Run specific test suite
npm run test:selenium:dashboard      # Dashboard connectivity tests
npm run test:selenium:requests       # Print request approval flow
npm run test:selenium:storage        # PDF preview & downloads
```

## Test Structure

```
tests/selenium/
├── utils/
│   ├── driverManager.cjs      # WebDriver initialization & configuration
│   ├── waitHandlers.cjs       # Reusable wait & interaction utilities
│   └── supabaseHelper.cjs     # (Coming) Database verification helpers
├── specs/
│   ├── dashboard-sanity.cjs   # Dashboard connectivity & real-time data
│   ├── print-requests.cjs     # Approve workflow & cross-page verification
│   └── storage-assets.cjs     # PDF preview & download integrity
└── hooks.cjs                  # Global Mocha setup/teardown
```

## Test Suites

### 1. Dashboard Sanity Tests
**File:** `tests/selenium/specs/dashboard-sanity.cjs`

Tests fundamental dashboard functionality:
- ✅ Token balance displays numeric value from Supabase
- ✅ UI heading "Available Tokens" renders correctly
- ✅ Sidebar navigation links are clickable and functional
- ✅ Dashboard cards (Tokens, Queues, Notifications, Policies, History) render
- ✅ Page routing through React Router works in real browser

**What it validates:**
- Supabase connection is live
- Real-time data fetching works
- React Router navigation is functional
- UI renders without errors

---

### 2. Print Request Integration Tests
**File:** `tests/selenium/specs/print-requests.cjs`

Tests the complete approval workflow:
- ✅ Navigate to Requests page via sidebar
- ✅ Locate a pending request in table
- ✅ Click "View Details" and enter review page
- ✅ Click "Approve" button and handle alert dialog
- ✅ Verify status changed to "Approved" in UI
- ✅ Navigate to Print Queue and verify job appears
- ✅ Return to Dashboard and confirm token balance decreased

**What it validates:**
- End-to-end approval workflow
- Browser alert handling works
- Cross-page data consistency
- Token deduction logic functions correctly
- Database updates reflect in UI immediately

---

### 3. Storage & Asset Integration Tests
**File:** `tests/selenium/specs/storage-assets.cjs`

Tests file storage and document handling:
- ✅ Navigate to History page via sidebar
- ✅ Print history table displays with file records
- ✅ PDF file preview loads from Supabase bucket
- ✅ Download links render without 404/403 errors
- ✅ File metadata (name, status, date) displays correctly

**What it validates:**
- Supabase file bucket connection
- PDF viewer initialization
- Download link generation
- No missing asset errors (404/403)

---

## Key Utilities

### Driver Manager (`utils/driverManager.cjs`)

```javascript
// Create a Chrome WebDriver instance
const driver = await createDriver();

// Navigate to a route
await navigateTo(driver, '/requests');

// Get base URL
const url = getBaseURL();
```

**Features:**
- Automatic chromedriver management
- Headless mode toggle via `HEADLESS` environment variable
- Chrome options pre-configured for reliability
- Maximized window for consistent selectors

### Wait Handlers (`utils/waitHandlers.cjs`)

All Selenium tests use intelligent wait handlers (not hard sleeps):

```javascript
// Wait for splash screen animation to finish (critical for Navink)
await waitForSplashToDisappear(driver);

// Wait for element to be visible
const element = await waitForElementVisible(driver, By.css('.some-class'));

// Wait and click in one call
await waitAndClick(driver, By.xpath('//button[contains(., "Approve")]'));

// Wait for text to appear
await waitForText(driver, By.id('status'), 'Approved');

// Wait for URL change
await waitForUrlChange(driver, '/queue');

// Handle browser alert dialogs
await acceptAlert(driver);
const alertMsg = await getAlertText(driver);
```

**Timeouts:**
- `SPLASH_SCREEN_TIMEOUT` = 4 seconds (handles 3s animation + buffer)
- `DEFAULT_WAIT` = 10 seconds (most element waits)
- `LONG_WAIT` = 30 seconds (database operations)

---

## Environment Configuration

### Environment Variables

Create a `.env` file in root (if not already present):

```env
# Vite loads these automatically
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key

# Selenium-specific (optional)
HEADLESS=true              # Set to 'false' for visible browser during tests
VITE_BASE_URL=http://localhost:5173  # Dev server URL
```

### Running with Environment Override

```bash
# Run tests in headed/visible mode (useful for debugging)
HEADLESS=false npm run test:selenium

# Run on different base URL
VITE_BASE_URL=http://localhost:3000 npm run test:selenium
```

---

## Debugging Failed Tests

### 1. Run in Headed Mode (see the browser)
```bash
npm run test:selenium:headed
```

This opens a visible Chrome window so you can watch what's happening.

### 2. Check Logs
Mocha outputs clear test names and results:
```
✓ should navigate to Requests page
✓ should locate a Pending request in table
❌ should click Approve button and handle alert
```

### 3. Add Console Logs
Tests include strategic `console.log()` statements. Example output:
```
✓ Token balance verified: 380 / 500
✓ Found 4 sidebar navigation links
✓ Navigated successfully: http://localhost:5173/
```

### 4. Inspect Selectors
If a test fails due to element not found, check:
- Open DevTools in the headed mode run
- Inspect the element and verify selector used in test
- Common selectors in tests:
  - `By.xpath('//h2[contains(text(), "Dashboard")]')` - Page headings
  - `By.xpath('//button[contains(text(), "Approve")]')` - Buttons
  - `By.xpath('//tr[contains(., "Pending")]')` - Table rows

---

## Mocha Configuration

### File: `.mocharc.json`

```json
{
  "require": ["./tests/selenium/hooks.cjs"],
  "timeout": 90000,
  "reporter": "spec",
  "ui": "bdd",
  "bail": false
}
```

**Settings:**
- `require`: Load global hooks before tests
- `timeout`: 90 seconds per test (increased for async operations)
- `reporter`: "spec" shows detailed test tree
- `bail`: false = continue testing even if one fails
- `ui`: "bdd" = `describe()`, `it()`, `before()`, `after()`

### Global Hooks (`tests/selenium/hooks.cjs`)

Runs before/after all tests:
- Displays test suite header with mode info
- Logs failed test names
- Displays completion banner

---

## Common Issues & Solutions

### Issue: Tests timeout waiting for element

**Cause:** Splash screen didn't disappear, or page didn't load

**Solution:**
1. Ensure dev server is running (`npm run dev`)
2. Check if splash animation exists (should complete in 3 seconds)
3. Increase wait timeout in test: `waitForElementVisible(driver, selector, 20000)`

### Issue: "Element not found" errors

**Cause:** Selector doesn't match element

**Solution:**
1. Run in headed mode to visually inspect: `npm run test:selenium:headed`
2. Open DevTools in the visible browser
3. Find the actual element and update selector
4. Common issue: Text changed or element is inside an iframe

### Issue: Alert dialog not being handled

**Cause:** No alert dialog appeared or test moved too fast

**Solution:**
```javascript
try {
  const alertText = await getAlertText(driver);
  console.log('Alert text:', alertText);
  await acceptAlert(driver);
} catch (e) {
  console.log('No alert found (may be optional)');
}
```

### Issue: "HEADLESS is not defined"

**Cause:** Using `npm run` on Windows without environment variable support

**Solution:**
```bash
# Windows PowerShell
$env:HEADLESS = "false"; npm run test:selenium

# Or use cross-env package (optional)
npm install --save-dev cross-env
# Then: cross-env HEADLESS=false npm run test:selenium
```

---

## Advanced: Adding New Tests

### Example: Create a new test suite

```javascript
// tests/selenium/specs/my-feature.cjs
const { expect } = require('chai');
const { By } = require('selenium-webdriver');
const { createDriver, navigateTo } = require('../utils/driverManager.cjs');
const { waitForSplashToDisappear, waitForElementVisible } = require('../utils/waitHandlers.cjs');

describe('My Feature Tests', function() {
  this.timeout(60000);
  
  let driver;

  before(async function() {
    driver = await createDriver();
    await navigateTo(driver, '/');
    await waitForSplashToDisappear(driver);
  });

  after(async function() {
    if (driver) await driver.quit();
  });

  it('should do something', async function() {
    const element = await waitForElementVisible(driver, By.id('my-element'));
    expect(element).to.exist;
  });
});
```

Then add to `package.json`:
```json
"test:selenium:myfeature": "mocha 'tests/selenium/specs/my-feature.cjs'"
```

### Useful Selenium References

- [Selenium WebDriver JS API](https://www.selenium.dev/selenium/docs/api/javascript/)
- [Chai Assertions](https://www.chaijs.com/api/bdd/)
- [Mocha Documentation](https://mochajs.org/#usage)

---

## CI/CD Integration

To run these tests in a CI pipeline (GitHub Actions, GitLab CI, etc.):

```yaml
# Example GitHub Actions
- name: Start dev server
  run: npm run dev &
  
- name: Wait for server
  run: sleep 5

- name: Run Selenium tests
  run: npm run test:selenium
```

The tests automatically use headless mode by default, making them perfect for CI.

---

## Performance Notes

- **First run:** ~15-20 seconds (chromedriver initialization)
- **Subsequent runs:** ~5-10 seconds per test
- **All three suites:** ~30-40 seconds total

Times vary based on:
- Supabase response time
- Database record availability
- Browser/system performance

---

## Next Steps

1. **Run tests:** `npm run test:selenium`
2. **Debug failures:** Use `npm run test:selenium:headed` and inspect elements
3. **Add specific test:** Create new `.cjs` file in `tests/selenium/specs/`
4. **Integrate with CI/CD:** Use test scripts in your deployment pipeline

Happy testing! 🚀
