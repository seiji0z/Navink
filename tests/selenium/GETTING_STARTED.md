# 🚀 Getting Started with Selenium Tests

## Step 1: Prerequisites ✅
- [x] Node.js installed
- [x] Chrome browser installed
- [x] Dependencies installed (`npm install` already done)
- [x] `.env` file has `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`

## Step 2: Start Your Dev Server
```bash
npm run dev
```
- Server starts on `http://localhost:5173`
- Keep this terminal open while running tests

## Step 3: Run Tests (New Terminal Tab)

### Option A: Quick Test (Headless - Fastest)
```bash
npm run test:selenium
```
- All 18 tests run in the background
- Results display in terminal
- Takes ~30-40 seconds

### Option B: Visual Test (See the Browser)
```bash
npm run test:selenium:headed
```
- Chrome opens and runs tests visibly
- Good for debugging or understanding what tests do
- Slower but great for learning

### Option C: Test One Suite
```bash
# Just dashboard tests
npm run test:selenium:dashboard

# Just approval flow tests
npm run test:selenium:requests

# Just file/storage tests
npm run test:selenium:storage
```

## Step 4: Interpret Results

### Success (All Green ✓)
```
Dashboard Sanity Tests
  ✓ should display numeric token balance from Supabase
  ✓ should display "Available Tokens" heading
  ...
  
18 passing (35s)
```

### Failure (Red ✗)
```
✓ should display numeric token balance from Supabase
❌ should display "Available Tokens" heading
   Error: Element not found...
```

**Solution:** Run in headed mode to see what's happening:
```bash
HEADLESS=false npm run test:selenium
```

## Step 5: Common Scenarios

### "Tests timeout waiting for element"
**Cause:** Dev server not running or slow database
**Fix:** 
1. Make sure `npm run dev` is running in another terminal
2. Check your internet/Supabase connection

### "Element not found"
**Cause:** Page content is different than expected
**Fix:**
1. Run `HEADLESS=false npm run test:selenium:headed`
2. Watch the browser and inspect elements
3. Update selector in test file if needed

### "All tests pass locally but fail in CI"
**Cause:** Different environment or timing issues
**Fix:**
1. Increase timeouts in `waitHandlers.cjs`
2. Make sure CI has Supabase env vars
3. Use headless mode (default, already configured)

## Step 6: Next Steps

### To understand what's being tested:
```bash
# Read this
cat tests/selenium/README.md

# Or this quick reference
cat tests/selenium/QUICK_REFERENCE.md
```

### To add your own test:
1. Copy `tests/selenium/specs/dashboard-sanity.cjs`
2. Modify the test cases
3. Add to `package.json` scripts (optional)
4. Run: `npx mocha 'tests/selenium/specs/my-test.cjs'`

### To integrate with GitHub Actions:
```yaml
# .github/workflows/test.yml
name: Tests
on: [push, pull_request]

jobs:
  selenium:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - run: npm install
      - run: npm run build
      - run: npm run dev &
      - run: sleep 5
      - run: npm run test:selenium
```

## File Structure Quick Reference

```
tests/selenium/
├── 📖 README.md                    ← Full documentation
├── 📋 QUICK_REFERENCE.md          ← Cheat sheet
├── 🚀 SETUP_SUMMARY.md            ← What was built
├── 📝 GETTING_STARTED.md          ← This file
├── hooks.cjs                      ← Global test setup
├── utils/
│   ├── driverManager.cjs          ← Create/configure Chrome
│   ├── waitHandlers.cjs           ← Wait for elements/text/URLs
│   └── supabaseHelper.cjs         ← Query database
└── specs/                         ← Test files
    ├── dashboard-sanity.cjs       ← 5 tests: dashboard basics
    ├── print-requests.cjs         ← 8 tests: approval workflow
    └── storage-assets.cjs         ← 5 tests: files & downloads
```

## Commands Quick Lookup

| Want to... | Run this |
|-----------|----------|
| Run all tests | `npm run test:selenium` |
| See browser while testing | `npm run test:selenium:headed` |
| Test just dashboard | `npm run test:selenium:dashboard` |
| Test approval flow | `npm run test:selenium:requests` |
| Test file handling | `npm run test:selenium:storage` |

## Troubleshooting: The Flow Chart

```
Tests fail?
├─ Did dev server start? (npm run dev)
│  ├─ No → Start it
│  └─ Yes → Continue
├─ Run in headed mode? (HEADLESS=false npm run test:selenium)
│  ├─ Opens Chrome? → Watch what fails
│  └─ Doesn't open? → Check Chrome installation
├─ Does test describe the issue? (check console output)
│  ├─ If "Element not found" → Inspect element in headed mode
│  ├─ If "Timeout" → Increase timeout or check server
│  └─ If "Alert not handled" → Check if alert actually appears
└─ Still stuck? Check README.md for full troubleshooting
```

## Success Criteria

You'll know everything works when:

✅ `npm run test:selenium` completes with "18 passing"
✅ `npm run test:selenium:headed` opens Chrome and runs tests
✅ Each test description matches what happens in the browser
✅ Token balance updates when request is approved
✅ All navigation links work

## That's It! 🎉

You now have:
- ✅ Full end-to-end test suite
- ✅ 18 integration tests
- ✅ Headless & visible modes
- ✅ Clear documentation
- ✅ Ready for CI/CD integration

### Next: Run Your First Test
```bash
# Terminal 1
npm run dev

# Terminal 2 (wait for server to start)
npm run test:selenium
```

Watch the magic happen! 🚀

---

**Questions?** Check [README.md](./README.md)
**Need help?** See [QUICK_REFERENCE.md](./QUICK_REFERENCE.md)
**Want details?** Read [SETUP_SUMMARY.md](./SETUP_SUMMARY.md)
