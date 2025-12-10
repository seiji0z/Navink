import { test, expect } from "@playwright/test";

test.describe("Student History Page (/history)", () => {
  
  test.beforeEach(async ({ page }) => {

    // 0. Debug Console (Check for 400/500 errors)
    page.on('console', msg => {
      const text = msg.text();
      if (!text.includes('React Router') && !text.includes('HMR') && !text.includes('GoTrueClient')) {
        console.log(`[Browser]: ${text}`);
      }
    });
    
    // 1. Inject Auth Session
    await page.addInitScript(() => {
      const key = 'sb-zurrcusmznjskfpnujjd-auth-token'; 
      const session = {
        access_token: "fake-jwt-token",
        token_type: "bearer",
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600, // Expires in 1 hour
        refresh_token: "fake-refresh-token",
        user: {
          id: "3a57d2fd-87f9-4d96-8286-f2753a9cd534",
          aud: "authenticated",
          role: "authenticated",
          email: "2240853@slu.edu.ph",
          app_metadata: { provider: "google" },
          user_metadata: {},
          created_at: "2023-01-01T00:00:00Z"
        }
      };
      window.localStorage.setItem(key, JSON.stringify(session));
    });

    // 2. MOCK NETWORK REQUESTS

    // A. Mock Auth User
    await page.route('**/auth/v1/user', async (route) => {
      await route.fulfill({
        status: 200,
        json: { 
          id: "3a57d2fd-87f9-4d96-8286-f2753a9cd534", 
          aud: "authenticated", 
          role: "authenticated",
          email: "2240853@slu.edu.ph"
        }
      });
    });

    // B. Mock Token Refresh (Prevents AuthApiError)
    await page.route('**/auth/v1/token?grant_type=refresh_token*', async (route) => {
      await route.fulfill({
        status: 200,
        json: {
          access_token: "new-fake-jwt-token",
          token_type: "bearer",
          expires_in: 3600,
          refresh_token: "new-fake-refresh-token",
          user: {
            id: "3a57d2fd-87f9-4d96-8286-f2753a9cd534",
            aud: "authenticated",
            role: "authenticated",
            email: "2240853@slu.edu.ph"
          }
        }
      });
    });

    // C. Mock Student Profile (Required for Sidebar!)
    await page.route('**/rest/v1/student*', async (route) => {
      console.log("Mocking: Student Profile");
      await route.fulfill({
        status: 200,
        json: [{ 
          user_id: "3a57d2fd-87f9-4d96-8286-f2753a9cd534",
          full_name: "Test Student",
          token_balance: 500
        }] 
      });
    });

    // D. Mock Print Transactions (History Data)
    await page.route(/\/rest\/v1\/print_transaction/, async (route) => {
      console.log("Mocking: Print Transactions");
      await route.fulfill({
        status: 200,
        json: [
          {
            transaction_id: "TRX-101",
            status: "Printed", 
            tokens_deducted: 24,
            datetime_approved: "2025-12-10T10:00:00Z",
            print_request: {
              file_name: "Thesis_Final.pdf",
              num_pages: 24,
              num_copies: 1,
              paper_size: "A4",
              datetime_requested: "2025-12-09T09:00:00Z",
              student_id: "3a57d2fd-87f9-4d96-8286-f2753a9cd534"
            }
          },
          {
            transaction_id: "TRX-102",
            status: "Pending", 
            tokens_deducted: 0,
            datetime_approved: null,
            print_request: {
              file_name: "Draft_Essay.docx",
              num_pages: 5,
              num_copies: 1,
              paper_size: "Letter",
              datetime_requested: "2025-12-11T08:30:00Z",
              student_id: "3a57d2fd-87f9-4d96-8286-f2753a9cd534"
            }
          },
          {
            transaction_id: "TRX-103",
            status: "Declined", 
            tokens_deducted: 0,
            datetime_approved: null,
            print_request: {
              file_name: "Personal_Photo.jpg",
              num_pages: 1,
              num_copies: 1,
              paper_size: "4x6",
              datetime_requested: "2025-12-08T14:15:00Z",
              student_id: "3a57d2fd-87f9-4d96-8286-f2753a9cd534"
            }
          }
        ]
      });
    });

    // Navigate - Use 'domcontentloaded' to avoid waiting for hanging requests
    await page.goto("http://localhost:5173/history", { waitUntil: 'domcontentloaded' });
    
    // Explicitly wait for the loading state to finish
    await expect(page.getByText("Loading print history...")).not.toBeVisible({ timeout: 10000 });
  });

  test("loads and displays all print records", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "History" })).toBeVisible();

    await expect(page.getByText("Thesis_Final.pdf")).toBeVisible();
    await expect(page.getByText("Draft_Essay.docx")).toBeVisible();
    await expect(page.getByText("Personal_Photo.jpg")).toBeVisible();

    const table = page.locator("table");
    await expect(table.getByText("Complete")).toBeVisible();
    await expect(table.getByText("Pending")).toBeVisible();
    await expect(table.getByText("Declined")).toBeVisible();
  });

  test("searches by file name", async ({ page }) => {
    const searchInput = page.getByPlaceholder("Search by File Name or File ID");
    await searchInput.fill("Thesis");
    
    await expect(page.getByText("Thesis_Final.pdf")).toBeVisible();
    await expect(page.getByText("Draft_Essay.docx")).not.toBeVisible();
    await expect(page.getByText("Showing 1 of 3 records")).toBeVisible();
  });

  test("filters by status (Pending)", async ({ page }) => {
    await page.getByRole('combobox').selectOption('Pending');
    await expect(page.getByText("Draft_Essay.docx")).toBeVisible();
    await expect(page.getByText("Thesis_Final.pdf")).not.toBeVisible();
  });

  test("filters by status (Declined)", async ({ page }) => {
    await page.getByRole('combobox').selectOption('Declined');
    await expect(page.getByText("Personal_Photo.jpg")).toBeVisible();
    await expect(page.getByText("Thesis_Final.pdf")).not.toBeVisible();
  });

  test("shows empty state when no results found", async ({ page }) => {
    const searchInput = page.getByPlaceholder("Search by File Name or File ID");
    await searchInput.fill("NonExistentFile.pdf");
    await expect(page.getByText("No print records found.")).toBeVisible();
  });

});