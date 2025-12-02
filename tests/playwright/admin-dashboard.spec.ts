import { test, expect } from "@playwright/test";

test.describe("Admin Dashboard", () => {
  test.beforeEach(async ({ page }) => {
    // --- 1. ROBUST MOCKING WITH CORS HEADERS ---

    // A. Mock "Total Students" (TotalUsersCard.jsx)
    await page.route("**/rest/v1/student*", async (route) => {
      const method = route.request().method();

      // Handle HEAD (Count) or GET requests
      if (method === "HEAD" || method === "GET") {
        await route.fulfill({
          status: 200,
          headers: {
            // CRITICAL FIX: Allow client to see the range header
            "Access-Control-Expose-Headers": "Content-Range, X-Total-Count",
            "Content-Range": "*/120", // Total = 120
            "Content-Length": "0",
          },
          // Only send body if it's NOT a HEAD request
          body: method === "HEAD" ? undefined : JSON.stringify([]),
        });
      } else {
        await route.continue();
      }
    });

    // B. Mock "Pending Requests" (PendingRequestsCard.jsx)
    await page.route("**/rest/v1/print_transaction*", async (route) => {
      const url = route.request().url();
      const method = route.request().method();

      // 1. Handle Count (HEAD)
      if (method === "HEAD" || url.includes("count=exact")) {
        await route.fulfill({
          status: 200,
          headers: {
            "Access-Control-Expose-Headers": "Content-Range",
            "Content-Range": "*/5", // Total = 5
            "Content-Length": "0",
          },
        });
        return;
      }

      // 2. Handle Table Data (GET with select)
      if (url.includes("select=")) {
        await route.fulfill({
          status: 200,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify([
            {
              transaction_id: 101,
              status: "Pending",
              datetime_approved: null,
              request: {
                request_id: 501,
                file_name: "Thesis_Final.pdf",
                datetime_requested: new Date().toISOString(),
                student: { full_name: "John Doe", email: "john@school.edu" },
              },
            },
          ]),
        });
        return;
      }

      await route.continue();
    });

    // C. Mock "Active Printers"
    await page.route("**/rest/v1/printer?select=status", async (route) => {
      await route.fulfill({
        status: 200,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify([
          { status: "Online" },
          { status: "Online" },
          { status: "Offline" },
        ]),
      });
    });

    // D. Mock "Print Queue" RPC
    await page.route("**/rest/v1/rpc/get_approved_queue", async (route) => {
      await route.fulfill({
        status: 200,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify([
          {
            queue_id: 1,
            file_name: "History_Essay.pdf",
            printer_name: "Library_HP",
            queue_status: "Printing",
            queue_position: 1,
          },
        ]),
      });
    });

    // --- 2. LOAD PAGE ---
    // Ensure this matches your local URL (e.g. 5173 for Vite, 3000 for CRA)
    await page.goto("http://localhost:5173/admin/home");

    // --- 3. WAIT FOR DASHBOARD ---
    // Wait for splash to disappear and "Total Students" header to appear
    await expect(
      page.getByText("Total Students", { exact: false })
    ).toBeVisible({ timeout: 10000 });
  });

  test("Dashboard loads all stats correctly", async ({ page }) => {
    // 1. Verify Student Count
    const studentCountText = page
      .locator("h3", { hasText: "Total Students" })
      .locator("xpath=following-sibling::p")
      .first();
    await expect(studentCountText).toHaveText("120", { timeout: 10000 });

    // 2. Verify Active Printers
    const printerCard = page
      .locator("div")
      .filter({ hasText: "Active Printers" })
      .last();
    await expect(printerCard).toContainText("67% Online");

    // 3. Verify Pending Requests Count
    const pendingCountText = page
      .locator("h3", { hasText: "Pending Requests" })
      .locator("xpath=following-sibling::p")
      .first();
    await expect(pendingCountText).toHaveText("5");

    // 4. Verify Table Data (John Doe)
    await expect(
      page.getByText("John Doe").locator("visible=true")
    ).toBeVisible();

    // Do the same for the file name
    await expect(
      page.getByText("Thesis_Final.pdf").locator("visible=true")
    ).toBeVisible();
  });
});
