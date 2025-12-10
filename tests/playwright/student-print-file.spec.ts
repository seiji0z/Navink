import { test, expect } from '@playwright/test';

// Regex patterns to match Supabase requests reliably
const SUPABASE_URL_PATTERN = '**/rest/v1/**';
const RPC_PATTERN = '**/rpc/**';
const STORAGE_PATTERN = '**/storage/v1/**';

test.describe('Student Printing Workflow', () => {

  test.beforeEach(async ({ page }) => {
    
    // --- 0. Debug Console Logs (Helps us see what the app is complaining about) ---
    page.on('console', msg => console.log(`BROWSER LOG: ${msg.text()}`));

    // --- 1. INJECT PRECISE AUTH SESSION ---
    await page.addInitScript(() => {
      const key = 'sb-zurrcusmznjskfpnujjd-auth-token';
      
      // Exact structure based on your raw data
      const session = {
        access_token: "eyJhbGciOiJIUzI1NiIsImtpZCI6IkN5dURTVSt2d0FkbnFqN3UiLCJ0eXAiOiJKV1QifQ.eyJpc3MiOiJodHRwczovL3p1cnJjdXNtem5qc2tmcG51ampkLnN1cGFiYXNlLmNvL2F1dGgvdjEiLCJzdWIiOiIzYTU3ZDJmZC04N2Y5LTRkOTYtODI4Ni1mMjc1M2E5Y2Q1MzQiLCJhdWQiOiJhdXRoZW50aWNhdGVkIiwiZXhwIjoxNzY1MzYxODY0LCJpYXQiOjE3NjUzNTgyNjQsImVtYWlsIjoiMjI0MDg1M0BzbHUuZWR1LnBoIiwicGhvbmUiOiIiLCJhcHBfbWV0YWRhdGEiOnsicHJvdmlkZXIiOiJnb29nbGUiLCJwcm92aWRlcnMiOlsiZ29vZ2xlIl19LCJ1c2VyX21ldGFkYXRhIjp7ImF2YXRhcl91cmwiOiJodHRwczovL2xoMy5nb29nbGV1c2VyY29udGVudC5jb20vYS9BQ2c4b2NKQW1jNTlwRlNmODZTeEd5cW9ieUdoWFcxWEh1R1JfOVMxVTRGYUJlNklRSmVUaE9FPXM5Ni1jIiwiY3VzdG9tX2NsYWltcyI6eyJoZCI6InNsdS5lZHUucGgifSwiZW1haWwiOiIyMjQwODUzQHNsdS5lZHUucGgiLCJlbWFpbF92ZXJpZmllZCI6dHJ1ZSwiZnVsbF9uYW1lIjoiQUxZU09OIEdBQlJJRUwgRkxPUkVTIiwiaXNzIjoiaHR0cHM6Ly9hY2NvdW50cy5nb29nbGUuY29tIiwibmFtZSI6IkFMWVNPTiBHQUJSSUVMIEZMT1JFUyIsInBob25lX3ZlcmlmaWVkIjpmYWxzZSwicGljdHVyZSI6Imh0dHBzOi8vbGgzLmdvb2dsZXVzZXJjb250ZW50LmNvbS9hL0FDZzhvY0pBbWM1OXBGU2Y4NlN4R3lxb2J5R2hYVzFYSHVHUl85UzFVNEZhQmU2SVFKZVRoT0U9czk2LWMiLCJwcm92aWRlcl9pZCI6IjExMjE4MTkzODQ3MzY1NjE1NDEwNCIsInN1YiI6IjExMjE4MTkzODQ3MzY1NjE1NDEwNCJ9LCJyb2xlIjoiYXV0aGVudGljYXRlZCIsImFhbCI6ImFhbDEiLCJhbXIiOlt7Im1ldGhvZCI6Im9hdXRoIiwidGltZXN0YW1wIjoxNzY1MzU4MjY0fV0sInNlc3Npb25faWQiOiIxZmU0ODBmMi01ZmEyLTRlM2QtOTQyYi1iOGM5YzY3YzYyODIiLCJpc19hbm9ueW1vdXMiOmZhbHNlfQ.ZFHRVH89CUDwa1jNDYv4iug6-5CfxJMlVdaKWxM-tKA",
        token_type: "bearer",
        expires_in: 3600,
        expires_at: 1765361864,
        refresh_token: "iace5daopusg", // Included refresh token
        user: {
          id: "3a57d2fd-87f9-4d96-8286-f2753a9cd534",
          aud: "authenticated",
          role: "authenticated",
          email: "2240853@slu.edu.ph",
          phone: "",
          app_metadata: { provider: "google", providers: ["google"] },
          user_metadata: {},
          created_at: "2025-10-31T09:53:18.251753Z",
          updated_at: "2025-12-10T09:17:44.858921Z"
        }
      };
      
      window.localStorage.setItem(key, JSON.stringify(session));
    });

    // --- 2. MOCK NETWORK REQUESTS ---

    // Auth User
    await page.route('**/auth/v1/user', async (route) => {
      await route.fulfill({
        status: 200,
        json: { 
          id: '3a57d2fd-87f9-4d96-8286-f2753a9cd534', 
          aud: 'authenticated', 
          role: 'authenticated', 
          email: '2240853@slu.edu.ph' 
        },
      });
    });

    // Student Balance - BROADER URL MATCHING (**/rest/v1/student*)
    await page.route(`**/rest/v1/student*`, async (route) => {
      console.log('Intercepted Student Request:', route.request().url());
      await route.fulfill({
        status: 200,
        // Return array as Supabase expects for select queries
        json: [{ 
          user_id: '3a57d2fd-87f9-4d96-8286-f2753a9cd534', 
          full_name: 'ALYSON GABRIEL FLORES', 
          token_balance: 500 
        }],
      });
    });

    // Printers
    await page.route(`${SUPABASE_URL_PATTERN}printer?*`, async (route) => {
      await route.fulfill({
        status: 200,
        json: [
          { printer_id: 1, printer_name: 'Library HP', location: 'Library', status: 'Online' },
          { printer_id: 2, printer_name: 'Lab Canon', location: 'Comp Lab 1', status: 'Online' }
        ],
      });
    });

    // Cost Calculation
    await page.route(`${RPC_PATTERN}calculate_print_tokens`, async (route) => {
      await route.fulfill({ status: 200, json: 10 });
    });

    // File Upload
    await page.route(`${STORAGE_PATTERN}object/print-files/*`, async (route) => {
      await route.fulfill({ status: 200, json: { Key: 'print-files/test.png' } });
    });

    // Signed URL
    await page.route(`${STORAGE_PATTERN}object/sign/print-files/*`, async (route) => {
      await route.fulfill({ status: 200, json: { signedUrl: 'https://fake-url.com/file.png' } });
    });

    // Submit Request
    await page.route(`${RPC_PATTERN}submit_print_request`, async (route) => {
      await route.fulfill({ status: 200, json: null });
    });
  });

  test('successfully submits a print request', async ({ page }) => {
    // 1. Navigate
    await page.goto('http://localhost:5173/print-files');

    // 2. Wait for Auth/Student to actually load before starting
    // This checks if the sidebar or header picked up the User ID, preventing early-click failure.
    // Assuming the "Loading..." text disappears when student data loads.
    await expect(page.getByText('Loading...')).not.toBeVisible({ timeout: 10000 });

    page.on('dialog', async dialog => await dialog.accept());

    // --- STEP 1: Upload ---
    await expect(page.getByText('Upload and Preview File')).toBeVisible();
    
    const buffer = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+P+/HgAFhAJ/wlseKgAAAABJRU5ErkJggg==', 'base64');
    await page.setInputFiles('input[type="file"]', {
      name: 'test-image.png',
      mimeType: 'image/png',
      buffer: buffer
    });

    await page.getByRole('button', { name: 'Continue →' }).click();

    // --- STEP 2: Configure ---
    await expect(page.getByText('Configure Print Settings')).toBeVisible();
    await page.locator('input[type="number"]').fill('2');
    await page.locator('select').nth(1).selectOption('Colored');
    await expect(page.getByText('10 tokens')).toBeVisible();
    await page.getByRole('button', { name: 'Review & Confirm →' }).click();

    // --- STEP 3: Choose Printer ---
    await expect(page.getByRole('heading', { name: 'Choose Printer' })).toBeVisible();
    await page.getByText('Library HP').click();
    await page.getByRole('button', { name: 'Continue →' }).click();

    // --- STEP 4: Review ---
    await expect(page.getByText('Review & Confirm Print Request')).toBeVisible();
    
    // Check if the balance is loaded
    // 500 (Balance) - 10 (Cost) = 490.00
    await expect(page.getByText('490.00')).toBeVisible();
    
    await page.getByRole('button', { name: 'Confirm & Submit Print Request' }).click();

    // --- STEP 5: Agreement ---
    await expect(page.getByText('Printing Agreement & Confirmation')).toBeVisible();
    await page.locator('input[type="checkbox"]').check(); 
    await page.getByRole('button', { name: 'Submit Request' }).click();
    
    await expect(page.getByText('Upload and Preview File')).toBeVisible();
  });

  test('shows error when balance is insufficient', async ({ page }) => {
    // Override Balance (Low funds)
    await page.route(`**/rest/v1/student*`, async (route) => {
      await route.fulfill({
        status: 200,
        json: [{ 
          user_id: '3a57d2fd-87f9-4d96-8286-f2753a9cd534', 
          full_name: 'ALYSON GABRIEL FLORES', 
          token_balance: 5 
        }],
      });
    });

    // Override Cost (High cost)
    await page.route(`${RPC_PATTERN}calculate_print_tokens`, async (route) => {
      await route.fulfill({ status: 200, json: 100 });
    });

    await page.goto('http://localhost:5173/print-files');
    // Wait for student data load
    await expect(page.getByText('Loading...')).not.toBeVisible({ timeout: 10000 });

    const buffer = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+P+/HgAFhAJ/wlseKgAAAABJRU5ErkJggg==', 'base64');
    await page.setInputFiles('input[type="file"]', { name: 'test.png', mimeType: 'image/png', buffer });
    await page.getByRole('button', { name: 'Continue →' }).click();
    await page.getByRole('button', { name: 'Review & Confirm →' }).click();
    
    await page.getByRole('heading', { name: 'Choose Printer' }).waitFor();
    await page.getByText('Library HP').click();
    await page.getByRole('button', { name: 'Continue →' }).click();

    // --- Review Step ---
    await expect(page.getByText('Review & Confirm Print Request')).toBeVisible();

    // Ensure calculation logic has run by waiting for the cost
    await expect(page.getByText('100 tokens')).toBeVisible();

    // Expect Insufficient Warning
    await expect(page.getByText('Insufficient')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Confirm & Submit Print Request' })).toBeDisabled();
  });
});