import { test, expect } from "@playwright/test";

test.describe("Student Dashboard (/home)", () => {
  
  test.beforeEach(async ({ page }) => {

    // 0. Debug Console
    page.on('console', msg => {
      const text = msg.text();
      // Filter out noise
      if (!text.includes('React Router') && !text.includes('HMR') && !text.includes('GoTrueClient')) {
        console.log(`[Browser]: ${text}`);
      }
    });

    // 1. INJECT AUTH SESSION
    await page.addInitScript(() => {
      const key = 'sb-zurrcusmznjskfpnujjd-auth-token'; 
      const session = {
        access_token: "fake-jwt-token",
        token_type: "bearer",
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600, // Valid for 1 hr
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

    // B. Mock Token Refresh (CRITICAL FIX)
    // This stops the "Refresh token is not valid" error that was logging the user out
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

    // C. Mock Student Balance
    // Return Object { token_balance: ... }
    await page.route('**/rest/v1/student*', async (route) => {
      console.log("Mocking: Student Balance");
      await route.fulfill({
        status: 200,
        json: { token_balance: 382 } 
      });
    });

    // D. Mock Print Requests (Queues & History)
    await page.route('**/rest/v1/print_request*', async (route) => {
      const url = route.request().url();
      
      // CASE 1: Current Queues Component
      if (url.includes("print_queue")) {
        console.log("Mocking: Current Queues");
        await route.fulfill({
          status: 200,
          json: [
            {
              request_id: "q1",
              file_name: "Presentation_Slides.pdf",
              paper_size: "A4",
              num_copies: 1,
              print_type: "Color",
              datetime_requested: new Date().toISOString(),
              student_id: "3a57d2fd-87f9-4d96-8286-f2753a9cd534",
              print_queue: [{ queue_id: 1, queue_position: 1, queue_status: "Printing" }],
              print_transaction: [{ tokens_deducted: 480 }]
            },
            {
              request_id: "q2",
              file_name: "Handout.pdf",
              paper_size: "Letter",
              num_copies: 1,
              print_type: "Grayscale",
              datetime_requested: new Date().toISOString(),
              student_id: "3a57d2fd-87f9-4d96-8286-f2753a9cd534",
              print_queue: [{ queue_id: 2, queue_position: 3, queue_status: "Waiting" }],
              print_transaction: [{ tokens_deducted: 12 }]
            }
          ]
        });
        return;
      }

      // CASE 2: Print History Component
      console.log("Mocking: Print History");
      await route.fulfill({
        status: 200,
        json: [
          {
            request_id: "h1",
            file_name: "Thesis_Chapter1.pdf",
            num_pages: 24,
            student_id: "3a57d2fd-87f9-4d96-8286-f2753a9cd534",
            print_transaction: [{ status: "Printed", tokens_deducted: 24 }]
          },
          {
            request_id: "h2",
            file_name: "Lab_Report_Color.pdf",
            num_pages: 12,
            student_id: "3a57d2fd-87f9-4d96-8286-f2753a9cd534",
            print_transaction: [{ status: "Collected", tokens_deducted: 120 }]
          },
          {
            request_id: "h3",
            file_name: "Notes_Week5.pdf",
            num_pages: 8,
            student_id: "3a57d2fd-87f9-4d96-8286-f2753a9cd534",
            print_transaction: [{ status: "Pending", tokens_deducted: 0 }]
          }
        ]
      });
    });

    // E. Mock Notifications
    await page.route('**/rest/v1/print_transaction*', async (route) => {
      console.log("Mocking: Notifications");
      await route.fulfill({
        status: 200,
        json: [
          {
            transaction_id: 101,
            status: "Printed",
            datetime_printed: new Date().toISOString(),
            print_request: { 
              file_name: "Thesis_Chapter1.pdf", 
              student_id: "3a57d2fd-87f9-4d96-8286-f2753a9cd534" 
            }
          },
          {
            transaction_id: 102,
            status: "Approved",
            datetime_approved: new Date().toISOString(),
            print_request: { 
              file_name: "Presentation_Slides.pdf", 
              student_id: "3a57d2fd-87f9-4d96-8286-f2753a9cd534" 
            }
          }
        ]
      });
    });

    await page.goto("http://localhost:5173/home");
    // Ensure loading finishes and auth worked
    await expect(page.getByText("Loading token balance...")).not.toBeVisible({ timeout: 10000 });
  });

  // --- TESTS ---

  test("displays correct token balance 382 / 500", async ({ page }) => {
    // Specifically target the tokens card
    const tokenCard = page.locator('.col-span-1', { hasText: 'Available Tokens' }).first();
    await expect(tokenCard.getByText("382")).toBeVisible();
    await expect(tokenCard.getByText("/ 500")).toBeVisible();
  });

  test("shows print history with 3 items", async ({ page }) => {
    const historyCard = page.locator('.col-span-1', { hasText: 'Print History' }).first();
    
    // Check header
    await expect(historyCard.getByText("3", { exact: true })).toBeVisible();
    
    // Check for a specific file using a selector that won't confuse it with other cards
    await expect(historyCard.getByText("Thesis_Chapter1.pdf").first()).toBeVisible();
    await expect(historyCard.getByText("Lab_Report_Color.pdf").first()).toBeVisible();
  });

  test("current queues shows printing and waiting jobs", async ({ page }) => {
    const queueCard = page.locator('.col-span-1', { hasText: 'Current Queues' }).first();
    
    await expect(queueCard.getByText("Presentation_Slides.pdf")).toBeVisible();
    await expect(queueCard.getByText("480 Tokens")).toBeVisible();
    await expect(queueCard.getByText("1st in line")).toBeVisible();
    await expect(queueCard.getByText("Printing")).toBeVisible();
  });

  test("notifications show correct messages", async ({ page }) => {
    const notifCard = page.locator('.bg-white', { hasText: 'Notifications' }).first();
    
    await expect(notifCard.getByText("Thesis_Chapter1.pdf")).toBeVisible();
    await expect(notifCard.getByText("Your document has been printed.")).toBeVisible();
  });

  test("loads dashboard and shows floating Print button", async ({ page }) => {
    await expect(page.getByTitle("Print Files")).toBeVisible();
  });

  test("policies card is visible", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Printing Policies & Guidelines" })).toBeVisible();
  });

  test("clicking Print button navigates correctly", async ({ page }) => {
    await page.getByTitle("Print Files").click();
    await expect(page).toHaveURL(/.*print-files/);
  });

});