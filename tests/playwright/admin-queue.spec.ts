import { test, expect } from "@playwright/test";

test.describe("Admin Print Queue", () => {
  test.beforeEach(async ({ page }) => {
    // 1. MOCK QUEUE DATA
    await page.route("**/rest/v1/rpc/get_approved_queue", async (route) => {
      await route.fulfill({
        status: 200,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify([
          {
            queue_id: 1,
            queue_position: 1,
            file_name: "Thesis_Final.pdf",
            printer_name: "Library_HP",
            queue_status: "Printing",
            student_name: "John Doe",
            datetime_added: new Date().toISOString(),
          },
          {
            queue_id: 2,
            queue_position: 2,
            file_name: "Lab_Report.pdf",
            printer_name: "Lab_Printer_01",
            queue_status: "Waiting",
            student_name: "Jane Smith",
            datetime_added: new Date().toISOString(),
          },
          {
            queue_id: 3,
            queue_position: 3,
            file_name: "History_Essay.pdf",
            printer_name: "Library_HP",
            queue_status: "Completed",
            student_name: "Alice Johnson",
            datetime_added: new Date().toISOString(),
          },
        ]),
      });
    });

    // 2. MOCK UPDATE & PREFLIGHT
    await page.route("**/rest/v1/*", async (route) => {
      const method = route.request().method();
      if (["POST", "PATCH", "OPTIONS"].includes(method)) {
        await route.fulfill({
          status: 200,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "POST, PATCH, OPTIONS",
            "Access-Control-Allow-Headers": "*",
            "Content-Type": "application/json",
          },
          body: "{}",
        });
      } else {
        await route.continue();
      }
    });

    // 3. NAVIGATE
    await page.goto("http://localhost:5173/admin/queue");
    await expect(
      page.getByText("Thesis_Final.pdf").locator("visible=true")
    ).toBeVisible();
  });

  // --- TESTS ---

  test("Stats Cards display correct counts", async ({ page }) => {
    const printingLabel = page.locator("p", { hasText: /^Printing$/ });
    const printingCount = printingLabel.locator("xpath=preceding-sibling::p");
    await expect(printingCount).toHaveText("1");

    const waitingLabel = page.locator("p", { hasText: /^Waiting$/ });
    const waitingCount = waitingLabel.locator("xpath=preceding-sibling::p");
    await expect(waitingCount).toHaveText("1");
  });

  test("Queue Table renders correct badges and buttons", async ({ page }) => {
    const row1 = page.getByRole("row", { name: "Thesis_Final.pdf" });
    await expect(row1.locator("visible=true")).toContainText("Printing");
    await expect(row1.getByRole("button", { name: "Start" })).not.toBeVisible();

    const row2 = page.getByRole("row", { name: "Lab_Report.pdf" });
    await expect(row2.locator("visible=true")).toContainText("Waiting");
    await expect(row2.getByRole("button", { name: "Start" })).toBeVisible();
  });

  test("Filter inputs work correctly", async ({ page }) => {
    const searchInput = page.getByPlaceholder("Search Job ID or Student Name");
    await searchInput.fill("Jane");

    await expect(page.getByText("John Doe").first()).not.toBeVisible();
    await expect(
      page.getByText("Jane Smith").locator("visible=true")
    ).toBeVisible();
  });

  test("Clicking Start triggers status update", async ({ page }) => {
    // ✅ FIX: Listen for the confirm dialog and ACCEPT it
    page.on("dialog", async (dialog) => {
      console.log(`Dialog message: ${dialog.message()}`);
      await dialog.accept(); // Clicks "OK"
    });

    const row = page.getByRole("row", { name: "Lab_Report.pdf" });

    // Setup Spy
    const requestPromise = page.waitForRequest(
      (req) =>
        req.url().includes("rest/v1") &&
        (req.method() === "POST" || req.method() === "PATCH")
    );

    // Click Start
    await row.getByRole("button", { name: "Start" }).click();

    // Verify Request
    const request = await requestPromise;
    console.log(`✅ Request sent to: ${request.url()}`);
  });

  test("Mobile view renders card layout", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await expect(
      page.getByRole("columnheader", { name: "Document" })
    ).not.toBeVisible();

    const mobileCard = page.getByText("Lab_Report.pdf").locator("visible=true");
    await expect(mobileCard).toBeVisible();
  });
});
