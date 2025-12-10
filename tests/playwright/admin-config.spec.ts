// tests/playwright/admin-config.spec.ts
import { test, expect } from '@playwright/test';

test.describe('System Configuration - Admin Panel', () => {

  // Store mock data in a variable so we can mutate it during tests
  let printers = [
    { printer_id: 1, printer_name: 'Library HP', location: 'Main Library', status: 'Online', ink_level: 80 },
    { printer_id: 2, printer_name: 'Office Canon', location: 'Admin Office', status: 'Offline', ink_level: 15 },
  ];

  test.beforeEach(async ({ page }) => {
    // Reset printers for each test
    printers = [
      { printer_id: 1, printer_name: 'Library HP', location: 'Main Library', status: 'Online', ink_level: 80 },
      { printer_id: 2, printer_name: 'Office Canon', location: 'Admin Office', status: 'Offline', ink_level: 15 },
    ];

    // Mock Auth
    await page.route('**/auth/v1/user', route =>
      route.fulfill({ status: 200, body: JSON.stringify({ id: 'staff-123', email: 'admin@system.com' }) })
    );

    await page.route('**/rest/v1/staff**', route =>
      route.fulfill({ status: 200, body: JSON.stringify([{ user_id: 'staff-123', full_name: 'Admin', email: 'admin@system.com' }]) })
    );

    // Mock Settings
    await page.route('**/rest/v1/settings**', route => {
      if (route.request().method() === 'GET') {
        return route.fulfill({
          status: 200,
          body: JSON.stringify([
            { setting_key: 'default_paper_size', setting_value: 'A4' },
            { setting_key: 'default_copies', setting_value: '1' },
            { setting_key: 'default_duplex', setting_value: 'true' },
            { setting_key: 'default_color_mode', setting_value: 'grayscale' },
          ]),
        });
      }
      return route.continue();
    });

    // Mock Printers (Dynamic)
    await page.route('**/rest/v1/printer**', async route => {
      const method = route.request().method();
      
      if (method === 'GET') {
        return route.fulfill({ status: 200, body: JSON.stringify(printers) });
      }
      
      if (method === 'POST') {
        const postData = route.request().postDataJSON();
        // Simulate DB Insert
        const newPrinter = { ...postData, printer_id: Math.floor(Math.random() * 1000) };
        printers.push(newPrinter);
        return route.fulfill({ status: 201, body: JSON.stringify(newPrinter) });
      }

      if (method === 'PATCH') {
        // Simulate DB Update
        // Extract ID from URL query ?printer_id=eq.1
        const url = route.request().url();
        const idMatch = url.match(/printer_id=eq\.(\d+)/);
        if (idMatch) {
          const id = parseInt(idMatch[1]);
          const patchData = route.request().postDataJSON();
          printers = printers.map(p => (p.printer_id === id ? { ...p, ...patchData } : p));
        }
        return route.fulfill({ status: 200 });
      }

      return route.continue();
    });

    await page.route('**/rest/v1/audit_log**', route => route.fulfill({ status: 200, body: '[]' }));

    // Inject Session
    await page.addInitScript(() => {
      localStorage.setItem('sb-zurrcusmznjskfpnujjd-auth-token', JSON.stringify({
        access_token: 'fake-jwt',
        refresh_token: 'fake-refresh',
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        user: { id: 'staff-123', email: 'admin@system.com' },
      }));
    });

    await page.goto('/admin/config');
  });

  test('should load default print settings', async ({ page }) => {
    // Use a robust selector for the number input if placeholder fails
    // This finds the input that has value "1" inside the settings container
    const copiesInput = page.locator('input[type="number"]').first(); 
    await expect(copiesInput).toHaveValue('1');
  });

  test('should add a new printer', async ({ page }) => {
    await page.getByRole('button', { name: '+ Add New Printer' }).click();

    await page.getByPlaceholder('Printer Name (e.g. HP LaserJet 400)').fill('E2E Test Printer');
    await page.getByPlaceholder('Location (e.g. Library 2nd Floor)').fill('Test Room');
    await page.getByPlaceholder('Ink Level %').fill('95');

    await page.getByRole('button', { name: 'Add Printer' }).click();

    // Now it should be visible because our mock handler pushed it to the `printers` array
    await expect(page.getByText('E2E Test Printer')).toBeVisible();
  });

  test('should toggle printer status', async ({ page }) => {
    // Target the first printer ("Library HP" which is Online)
    const printerCard = page.locator('div.bg-white.rounded-lg.border', { hasText: 'Library HP' });
    const toggleButton = printerCard.getByRole('button', { name: 'Online' }); // Currently Online

    await toggleButton.click();

    // After click, our PATCH mock updates status to Offline, and React re-renders
    // We expect the button text to change to "Offline"
    await expect(printerCard.getByRole('button', { name: 'Offline' })).toBeVisible();
  });
});