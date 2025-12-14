import { test, expect } from '@playwright/test';

// Regex patterns to match Supabase requests reliably
const SUPABASE_URL_PATTERN = '**/rest/v1/**';
const RPC_PATTERN = '**/rpc/**';
// Use double asterisk to ensure we catch deeply nested storage paths
const STORAGE_PATTERN = '**/storage/v1/**';

test.describe('Student Printing Workflow', () => {

  test.beforeEach(async ({ page }) => {
    
    // --- 0. Debug Console Logs ---
    page.on('console', msg => {
        // Filter out irrelevant warnings to keep logs clean
        const text = msg.text();
        if (msg.type() === 'error' || text.includes('Submission')) {
            console.log(`BROWSER LOG: ${text}`);
        }
    });

    // --- 1. BLOCK EXTERNAL SCRIPTS (Fixes PDF Worker CORS Errors) ---
    // This stops the app from trying to download PDF.js from unpkg.com, which was failing
    await page.route('https://unpkg.com/**', async (route) => {
      await route.fulfill({ status: 200, body: '', contentType: 'application/javascript' });
    });

    // --- 2. INJECT PRECISE AUTH SESSION ---
    await page.addInitScript(() => {
      const key = 'sb-zurrcusmznjskfpnujjd-auth-token';
      const session = {
        access_token: "fake-jwt-token",
        token_type: "bearer",
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        refresh_token: "fake-refresh-token",
        user: {
          id: "3a57d2fd-87f9-4d96-8286-f2753a9cd534",
          aud: "authenticated",
          role: "authenticated",
          email: "2240853@slu.edu.ph",
          app_metadata: { provider: "google" },
          user_metadata: { full_name: "ALYSON GABRIEL FLORES" },
          created_at: "2025-10-31T09:53:18.251753Z"
        }
      };
      window.localStorage.setItem(key, JSON.stringify(session));
    });

    // --- 3. MOCK NETWORK REQUESTS ---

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

    // Student Balance
    await page.route(`**/rest/v1/student*`, async (route) => {
      await route.fulfill({
        status: 200,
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

    // --- FIX: ROBUST STORAGE MOCKS ---
    // Use '**' to catch any nested folder structure (e.g., print-files/uid/file.png)
    await page.route(`${STORAGE_PATTERN}object/print-files/**`, async (route) => {
        await route.fulfill({ 
            status: 200, 
            json: { Key: 'print-files/test.png' } 
        });
    });

    // Catch signed URL generation
    await page.route(`${STORAGE_PATTERN}object/sign/print-files/**`, async (route) => {
        await route.fulfill({ 
            status: 200, 
            json: { signedUrl: 'https://fake-url.com/file.png' } 
        });
    });

    // Final catch-all for any other storage request to prevent leaks
    await page.route(`${STORAGE_PATTERN}**`, async (route) => {
        if (route.request().method() === 'POST') {
            await route.fulfill({ status: 200, json: { Key: 'mocked-upload' } });
        } else {
            await route.fulfill({ status: 200, body: 'mock-content' });
        }
    });

    // Submit Request RPC
    await page.route(`${RPC_PATTERN}submit_print_request`, async (route) => {
      await route.fulfill({ status: 200, json: null });
    });
  });

  test('successfully submits a print request', async ({ page }) => {
    await page.goto('/print-files');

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
    
    // Use regex to be flexible (matches "490", "490.00", "490.00 Tokens")
    await expect(page.getByText(/490(\.00)?/)).toBeVisible();
    
    await page.getByRole('button', { name: 'Confirm & Submit Print Request' }).click();

    // --- STEP 5: Agreement ---
    await expect(page.getByText('Printing Agreement & Confirmation')).toBeVisible();
    await page.locator('input[type="checkbox"]').check(); 
    
    // This click triggers the storage upload + RPC
    await page.getByRole('button', { name: 'Submit Request' }).click();
    
    // Expect successful redirection back to start
    await expect(page.getByText('Upload and Preview File')).toBeVisible();
  });

  test('shows error when balance is insufficient', async ({ page }) => {
    // Override Mocks for this test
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

    await page.route(`${RPC_PATTERN}calculate_print_tokens`, async (route) => {
      await route.fulfill({ status: 200, json: 100 });
    });

    await page.goto('/print-files');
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

    await expect(page.getByText('100 tokens')).toBeVisible();

    // Matches "Insufficient", "Insufficient Balance", or negative number
    await expect(
        page.getByText(/Insufficient/i).or(page.getByText('-95'))
    ).toBeVisible();

    await expect(page.getByRole('button', { name: 'Confirm & Submit Print Request' })).toBeDisabled();
  });
});