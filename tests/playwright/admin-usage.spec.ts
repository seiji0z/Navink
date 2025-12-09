import { test, expect } from '@playwright/test';

// === MOCK DATA ===
const MOCK_REPORTS = [
  {
    id: '1',
    name: 'Daily Summary - 2023-10-01',
    type: 'Daily Summary',
    date_range: '2023-10-01',
    generated_by: 'Admin',
    file_path: 'reports/daily-2023-10-01.pdf',
    created_at: '2023-10-01T10:00:00Z'
  },
  {
    id: '2',
    name: 'Monthly Overview - October',
    type: 'Monthly Overview',
    date_range: 'October',
    generated_by: 'Admin',
    file_path: 'reports/october.pdf',
    created_at: '2023-10-02T10:00:00Z'
  }
];

const MOCK_PRINT_REQUESTS = [
  {
    request_id: 'req-1',
    num_pages: 10,
    num_copies: 1,
    print_type: 'Color',
    datetime_requested: '2023-10-15T10:00:00',
    status: 'Completed',
    student: { full_name: 'John Doe' },
    printer: { printer_name: 'HP Admin' },
    print_transaction: {
      tokens_deducted: 50,
      datetime_approved: '2023-10-15T10:05:00',
      staff: { full_name: 'Admin Staff' },
      feedback: [{ rating: 5 }]
    },
    feedback: [{ rating: 5 }]
  },
  {
    request_id: 'req-2',
    num_pages: 5,
    num_copies: 2,
    print_type: 'Grayscale',
    datetime_requested: '2023-10-15T14:00:00',
    status: 'Pending',
    student: { full_name: 'Jane Smith' },
    printer: { printer_name: 'Canon Library' },
    print_transaction: {
      tokens_deducted: 10,
      datetime_approved: null,
      staff: null
    },
    feedback: []
  }
];

test.describe('Usage & Reports Page', () => {

  test.beforeEach(async ({ page }) => {
    // Intercept initial reports fetch
    await page.route('**/rest/v1/report*', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({ status: 200, body: JSON.stringify(MOCK_REPORTS) });
      } else {
        await route.continue();
      }
    });

    await page.goto('/admin/usage'); 
  });

  test('should load and display the list of generated reports', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Usage & Activity' })).toBeVisible();

    // Target the Desktop table specifically
    const desktopTable = page.locator('div.hidden.md\\:block table');
    
    await expect(desktopTable.getByText('Daily Summary - 2023-10-01')).toBeVisible();
    await expect(desktopTable.locator('tbody tr')).toHaveCount(2);
  });

  test('should generate a report preview when form is submitted', async ({ page }) => {
    // 1. Intercept Analytics Query
    await page.route('**/rest/v1/print_request*', async (route) => {
      if (route.request().url().includes('select')) {
        await route.fulfill({ 
          status: 200, 
          contentType: 'application/json',
          body: JSON.stringify(MOCK_PRINT_REQUESTS) 
        });
      } else {
        await route.continue();
      }
    });

    // 2. Intercept Queue Status
    await page.route('**/rest/v1/print_queue*', async (route) => {
      await route.fulfill({ 
        status: 200, 
        contentType: 'application/json',
        body: JSON.stringify([{ queue_status: 'Printing' }]) 
      });
    });

    // 3. Fill Form
    await page.locator('select').first().selectOption('Daily Summary');
    await page.locator('input[type="date"]').fill('2023-10-15');

    // Setup listener before clicking
    const responsePromise = page.waitForResponse(response => 
      response.url().includes('print_request') && response.status() === 200
    );

    // Click Generate
    await page.getByRole('button', { name: 'Generate Report' }).click();

    // Wait for the API to return data
    await responsePromise;

    // 4. Verify Preview Modal Title
    const modalTitle = 'Daily Summary - 2023-10-15';
    await expect(page.locator('h2').filter({ hasText: modalTitle })).toBeVisible();

    // 5. Verify Stats (Calculated from MOCK_PRINT_REQUESTS)
    await expect(page.getByText('Requests: 2')).toBeVisible();
    await expect(page.getByText('Pages: 20')).toBeVisible(); 
    
    // FIX: Changed 'Tokens: 60' to 'Tokens Used: 60' to match UI
    await expect(page.getByText('Tokens Used: 60')).toBeVisible();
  });

  test('should handle deletion of a report', async ({ page }) => {
    let deleteCalled = false;

    // Route for DB deletion
    await page.route('**/rest/v1/report?id=eq.1', async (route) => {
      if (route.request().method() === 'DELETE') {
        deleteCalled = true;
        await route.fulfill({ status: 204 }); 
      } else {
        await route.continue();
      }
    });

    // Route for Storage deletion
    await page.route('**/storage/v1/object/reports/*', async (route) => {
       await route.fulfill({ status: 200, body: JSON.stringify({ message: "Deleted" }) });
    });

    // Handle the browser "Are you sure?" dialog
    page.on('dialog', async (dialog) => {
      await dialog.accept();
    });

    // Click delete on the first row of the desktop table
    const desktopTableBody = page.locator('div.hidden.md\\:block table tbody');
    const deleteBtn = desktopTableBody.locator('tr').first().locator('button:has(img[alt="Delete"])');
    
    await deleteBtn.click();

    // Verify the delete endpoint was hit
    await expect.poll(() => deleteCalled).toBe(true);
  });
});