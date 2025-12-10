import { test, expect } from "@playwright/test";

test.describe("Student History Page (/history)", () => {
  
  test.beforeEach(async ({ page }) => {
    
    // 1. Inject Auth Session (Using your project key)
    await page.addInitScript(() => {
      const key = 'sb-zurrcusmznjskfpnujjd-auth-token'; 
      const session = {
        access_token: "fake-jwt-token",
        token_type: "bearer",
        expires_in: 3600,
        expires_at: 1765361864,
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

    // 2. Mock Auth User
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

    // 3. Mock Print Transactions (History Data)
    await page.route('**/rest/v1/print_transaction*', async (route) => {
      console.log("Mocking: Print Transactions");
      await route.fulfill({
        status: 200,
        json: [
          {
            transaction_id: "TRX-101",
            status: "Printed", // Mapped to "Complete" in component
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
            status: "Pending", // Mapped to "Pending"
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
            status: "Declined", // Mapped to "Declined"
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

    // Navigate to history page (assuming route is /history)
    // If your sidebar link is distinct, ensure URL matches.
    await page.goto("http://localhost:5173/history");
    
    // Wait for data to load
    await expect(page.getByText("Loading print history...")).not.toBeVisible();
  });

  test("loads and displays all print records", async ({ page }) => {
    // Check Header
    await expect(page.getByRole("heading", { name: "History" })).toBeVisible();

    // Check File Names
    await expect(page.getByText("Thesis_Final.pdf")).toBeVisible();
    await expect(page.getByText("Draft_Essay.docx")).toBeVisible();
    await expect(page.getByText("Personal_Photo.jpg")).toBeVisible();

    // Check Status Badges
    // FIX: Scope to the table to avoid matching hidden dropdown options
    const table = page.locator("table");
    
    await expect(table.getByText("Complete")).toBeVisible();
    await expect(table.getByText("Pending")).toBeVisible();
    await expect(table.getByText("Declined")).toBeVisible();
  });

  test("searches by file name", async ({ page }) => {
    const searchInput = page.getByPlaceholder("Search by File Name or File ID");
    
    // Search for "Thesis"
    await searchInput.fill("Thesis");
    
    // Expect Thesis to remain
    await expect(page.getByText("Thesis_Final.pdf")).toBeVisible();
    
    // Expect others to disappear
    await expect(page.getByText("Draft_Essay.docx")).not.toBeVisible();
    await expect(page.getByText("Personal_Photo.jpg")).not.toBeVisible();

    // Verify record count footer
    await expect(page.getByText("Showing 1 of 3 records")).toBeVisible();
  });

  test("filters by status (Pending)", async ({ page }) => {
    // Select "Pending" from dropdown
    await page.getByRole('combobox').selectOption('Pending');
    
    // Expect Pending file
    await expect(page.getByText("Draft_Essay.docx")).toBeVisible();
    
    // Expect others to be hidden
    await expect(page.getByText("Thesis_Final.pdf")).not.toBeVisible();
    await expect(page.getByText("Personal_Photo.jpg")).not.toBeVisible();
  });

  test("filters by status (Declined)", async ({ page }) => {
    // Select "Declined" from dropdown
    await page.getByRole('combobox').selectOption('Declined');
    
    // Expect Declined file
    await expect(page.getByText("Personal_Photo.jpg")).toBeVisible();
    
    // Expect others to be hidden
    await expect(page.getByText("Thesis_Final.pdf")).not.toBeVisible();
  });

  test("shows empty state when no results found", async ({ page }) => {
    const searchInput = page.getByPlaceholder("Search by File Name or File ID");
    
    // Search for non-existent file
    await searchInput.fill("NonExistentFile.pdf");
    
    // Expect empty message
    await expect(page.getByText("No print records found.")).toBeVisible();
  });

});