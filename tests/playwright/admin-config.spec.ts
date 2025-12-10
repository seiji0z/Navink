// tests/playwright/admin-config.spec.ts

import { test, expect } from '@playwright/test';

const PROJECT_ID = 'zurrcusmznjskfpnujjd';

test.describe('System Configuration - Admin Panel', () => {

  test.beforeEach(async ({ page }) => {
    // Mock auth
    await page.route('**/auth/v1/user', route =>
      route.fulfill({
        status: 200,
        body: JSON.stringify({ id: 'staff-123', email: 'admin@system.com' }),
      })
    );

    await page.route('**/rest/v1/staff**', route =>
      route.fulfill({
        status: 200,
        body: JSON.stringify([{ user_id: 'staff-123', full_name: 'Admin', email: 'admin@system.com' }]),
      })
    );

    // Mock data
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

    await page.route('**/rest/v1/printer**', route => {
      if (route.request().method() === 'GET') {
        return route.fulfill({
          status: 200,
          body: JSON.stringify([
            { printer_id: 1, printer_name: 'Library HP', location: 'Main Library', status: 'Online', ink_level: 80 },
            { printer_id: 2, printer_name: 'Office Canon', location: 'Admin Office', status: 'Offline', ink_level: 15 },
          ]),
        });
      }
      return route.continue();
    });

    await page.route('**/rest/v1/audit_log**', route => route.continue());

    // Inject session BEFORE navigation
    await page.addInitScript(() => {
      localStorage.setItem(
        'sb-zurrcusmznjskfpnujjd-auth-token',
        JSON.stringify({
          access_token: 'fake-jwt',
          refresh_token: 'fake-refresh',
          expires_at: Math.floor(Date.now() / 1000) + 3600,
          user: { id: 'staff-123', email: 'admin@system.com' },
        })
      );
    });

    await page.goto('/admin/config');
  });

  test('should load and display System Configuration page', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'System Configuration' })).toBeVisible();
  });

  test('should load default print settings', async ({ page }) => {
    // Use placeholder or direct select locator — more reliable than label
    const paperSize = page.locator('select').first();
    await expect(paperSize).toHaveValue('A4');

    const copies = page.getByPlaceholder('Default Copies', { exact: true });
    await expect(copies).toHaveValue('1');

    // Duplex toggle
    const duplexLabel = page.locator('label', { hasText: 'Default Duplex Printing' });
    await expect(duplexLabel).toContainText('Enabled');

    // Color mode radio
    await expect(page.getByLabel('Black & White')).toBeChecked();
  });

  test('should add a new printer', async ({ page }) => {
    await page.getByRole('button', { name: '+ Add New Printer' }).click();

    await page.getByPlaceholder('Printer Name (e.g. HP LaserJet 400)').fill('E2E Test Printer');
    await page.getByPlaceholder('Location (e.g. Library 2nd Floor)').fill('Test Room');
    await page.getByPlaceholder('Ink Level %').fill('95');

    // MOCK INSERT AND AUDIT
    await page.route('**/rest/v1/printer', route => {
      if (route.request().method() === 'POST') {
        return route.fulfill({ status: 201, body: JSON.stringify({ printer_id: 999 }) });
      }
      return route.continue();
    });

    await page.route('**/rest/v1/audit_log', route => route.fulfill({ status: 201 }));

    await page.getByRole('button', { name: 'Add Printer' }).click();

    await expect(page.getByText('E2E Test Printer')).toBeVisible({ timeout: 10000 });
  });

  test('should toggle printer status', async ({ page }) => {
    // Wait for printer card to load
    await expect(page.getByText('Library HP')).toBeVisible();

    // Find the Online button in the first printer card
    const firstPrinterCard = page.locator('div.bg-white.rounded-lg.border').first();
    const onlineButton = firstPrinterCard.getByRole('button', { name: 'Online' });

    // Mock PATCH
    await page.route('**/rest/v1/printer**', route => {
      if (route.request().method() === 'PATCH') {
        return route.fulfill({ status: 200 });
      }
      return route.continue();
    });

    await onlineButton.click();

    const offlineButton = firstPrinterCard.getByRole('button', { name: 'Offline' });
    await expect(offlineButton).toBeVisible();
  });

  test('audit log displays formatted entries', async ({ page }) => {
    const mockLogs = [
      {
        datetime_created: new Date().toISOString(),
        action: 'Update Printer Status',
        details: {
          printer_name: 'Library HP',
          location: 'Main Library',
          old_value: 'Online',
          new_value: 'Offline',
        },
        staff: { email: 'admin@system.com' },
      },
    ];

    await page.route('**/rest/v1/audit_log**', route =>
      route.fulfill({ status: 200, body: JSON.stringify(mockLogs) })
    );

    await page.reload();

    await expect(page.getByText('Library HP (Main Library) → Online to Offline')).toBeVisible();
  });
});