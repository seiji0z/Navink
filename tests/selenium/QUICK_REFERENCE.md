# Selenium Test Suite - Quick Reference

## Run Tests

| Command | What It Does |
|---------|--------------|
| `npm run test:selenium` | Run all 18 tests (headless) |
| `npm run test:selenium:headed` | Run all tests in visible Chrome |
| `npm run test:selenium:dashboard` | Run 5 dashboard tests only |
| `npm run test:selenium:requests` | Run 8 approval workflow tests |
| `npm run test:selenium:storage` | Run 5 file/storage tests |

## Setup Checklist

- ✅ Dev server running (`npm run dev`)
- ✅ `tests/selenium/` directory created with all files
- ✅ `package.json` updated with test scripts
- ✅ `.mocharc.json` created for Mocha config
- ✅ Utilities created: driverManager, waitHandlers, supabaseHelper
- ✅ 3 test suites implemented (18 tests total)
- ✅ Global hooks and configuration ready
- ✅ Documentation complete

## Files Created

```
tests/selenium/
├── README.md                        # Full documentation
├── SETUP_SUMMARY.md                 # What was built
├── QUICK_REFERENCE.md               # This file
├── hooks.cjs                        # Global Mocha hooks
├── utils/
│   ├── driverManager.cjs            # WebDriver setup
│   ├── waitHandlers.cjs             # Wait utilities
│   └── supabaseHelper.cjs           # Database helpers
└── specs/
    ├── dashboard-sanity.cjs         # 5 tests
    ├── print-requests.cjs           # 8 tests
    └── storage-assets.cjs           # 5 tests
```

## Common Wait Patterns

```javascript
// Wait for splash screen to finish (specific to Navink)
await waitForSplashToDisappear(driver);

// Wait for element to be visible
const element = await waitForElementVisible(driver, By.id('token-balance'));

// Wait and click
await waitAndClick(driver, By.xpath('//button[contains(., "Approve")]'));

// Wait for text to appear
await waitForText(driver, By.id('status'), 'Approved');

// Wait for URL change
await waitForUrlChange(driver, '/queue');

// Handle browser alert
const text = await getAlertText(driver);
await acceptAlert(driver);
```

## Test Selection Tips

| Need | Use This |
|------|----------|
| Quick sanity check | `test:selenium:dashboard` |
| Test approval flow | `test:selenium:requests` |
| Check file handling | `test:selenium:storage` |
| Full end-to-end | `test:selenium` |
| Debugging/CI-safe | `test:selenium:headed` |

## Selectors Used in Tests

| Element | Selector |
|---------|----------|
| Page headings | `//h2[contains(text(), "Dashboard")]` |
| Buttons | `//button[contains(text(), "Approve")]` |
| Links | `//a[contains(., "History")]` |
| Table rows | `//tr[contains(., "Pending")]` |
| Text elements | `//p[contains(text(), "/")]` |
| Tokens display | `//*[contains(text(), "Available Tokens")]` |

## Timeout Configuration

| Situation | Timeout |
|-----------|---------|
| Splash screen disappear | 4 seconds |
| Normal element wait | 10 seconds |
| Database operations | 30 seconds |
| Entire test | 90 seconds |

## Environment Variables

```bash
# See browser while tests run
HEADLESS=false npm run test:selenium

# Custom dev server URL
VITE_BASE_URL=http://localhost:3000 npm run test:selenium

# Both
HEADLESS=false VITE_BASE_URL=http://localhost:3000 npm run test:selenium
```

## Test Output Legend

```
✓ Test passed
❌ Test failed  
⚠ Warning/partial success
(console logs show diagnostic info)
```

## Typical Execution Time

- Full suite (18 tests): 30-40 seconds
- Dashboard tests (5): 8-12 seconds  
- Request tests (8): 15-20 seconds
- Storage tests (5): 8-12 seconds

## Debugging Checklist

- [ ] Dev server running on `http://localhost:5173`?
- [ ] Correct user logged in with print requests?
- [ ] Recent Chrome installed (matches chromedriver)?
- [ ] `.env` file has Supabase credentials?
- [ ] Run in headed mode to see what's happening?

## One-Liners

```bash
# See tests run in real-time
HEADLESS=false npm run test:selenium

# Just dashboard connectivity
npm run test:selenium:dashboard

# Full suite, stop on first failure
npx mocha 'tests/selenium/specs/**/*.cjs' --bail

# Watch for changes and re-run
npx mocha 'tests/selenium/specs/**/*.cjs' --watch
```

## Common Issues

| Problem | Solution |
|---------|----------|
| Tests hang | Make sure `npm run dev` is running |
| Element not found | Run in headed mode (`HEADLESS=false`) |
| Alert not handled | Check alert exists before calling handler |
| URL change timeout | Verify React Router is working in browser |
| Token count wrong | Check you're logged in with right user |

---

**📚 Full docs:** See [README.md](./README.md)  
**📋 Setup details:** See [SETUP_SUMMARY.md](./SETUP_SUMMARY.md)
