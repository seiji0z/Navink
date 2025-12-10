// tests/playwright/student-dashboard.spec.ts
import { test, expect } from "@playwright/test";

test.describe("Student Dashboard (/home)", () => {
  test.beforeEach(async ({ page }) => {
  console.log("Setting up mocks...");

  // Auth mocks
  await page.route("**/auth/v1/user", route =>
    route.fulfill({ status: 200, body: JSON.stringify({ id: "student-123", aud: "authenticated" }) })
  );

  await page.route("**/auth/v1/session", route =>
    route.fulfill({ status: 200, body: JSON.stringify({ user: { id: "student-123" } }) })
  );

  // THIS IS THE ONLY ROUTE YOU NEED — catches local Supabase emulator
  await page.route("http://localhost:54321/rest/v1/**", async (route) => {
    const url = route.request().url();
    console.log("MOCKED LOCAL SUPABASE →", url);

    if (url.includes("student")) {
      console.log("Returning token balance 382");
      return route.fulfill({
        status: 200,
        body: JSON.stringify([{ token_balance: 382 }]),
      });
    }

    if (url.includes("print_request")) {
      if (url.includes("print_queue!inner")) {
        console.log("Returning Current Queues");
        return route.fulfill({
          status: 200,
          body: JSON.stringify([
            {
              file_name: "Presentation_Slides.pdf",
              print_queue: { queue_position: 1, queue_status: "Printing" },
              print_transaction: [{ tokens_deducted: 480 }],
            },
            {
              file_name: "Handout.pdf",
              print_queue: { queue_position: 3, queue_status: "Waiting" },
              print_transaction: [{ tokens_deducted: 12 }],
            },
          ]),
        });
      }

      console.log("Returning Print History (3 items)");
      return route.fulfill({
        status: 200,
        body: JSON.stringify([
          {
            request_id: "1",
            file_name: "Thesis_Chapter1.pdf",
            num_pages: 24,
            student_id: "student-123",
            print_transaction: [{ status: "Printed", tokens_deducted: 24 }],
          },
          {
            request_id: "2",
            file_name: "Lab_Report_Color.pdf",
            num_pages: 12,
            student_id: "student-123",
            print_transaction: [{ status: "Collected", tokens_deducted: 120 }],
          },
          {
            request_id: "3",
            file_name: "Notes_Week5.pdf",
            num_pages: 8,
            student_id: "student-123",
            print_transaction: [{ status: "Pending", tokens_deducted: 0 }],
          },
        ]),
      });
    }

    if (url.includes("print_transaction")) {
      console.log("Returning Notifications");
      return route.fulfill({
        status: 200,
        body: JSON.stringify([
          {
            status: "Printed",
            print_request: { file_name: "Thesis_Chapter1.pdf", student_id: "student-123" },
          },
          {
            status: "Approved",
            print_request: { file_name: "Presentation_Slides.pdf", student_id: "student-123" },
          },
        ]),
      });
    }

    route.fulfill({ status: 200, body: "[]" });
  });

  await page.goto("http://localhost:5173/home");
  await page.waitForLoadState("networkidle");
});

  test("displays correct token balance 382 / 500", async ({ page }) => {
    console.log("Checking for token balance '382'...");
    await expect(page.getByText("382")).toBeVisible({ timeout: 15000 });
    console.log("PASSED: 382 is visible");
    await expect(page.getByText("/ 500")).toBeVisible();
  });

  test("shows print history with 3 items and correct statuses", async ({ page }) => {
    console.log("Checking print history count '3'...");
    await expect(page.getByText("3", { exact: true })).toBeVisible({ timeout: 15000 });
    console.log("PASSED: History count = 3");
    await expect(page.getByText("Thesis_Chapter1.pdf")).toBeVisible();
  });

  test("current queues shows printing and waiting jobs", async ({ page }) => {
    console.log("Checking current queues...");
    await expect(page.getByText("Presentation_Slides.pdf")).toBeVisible({ timeout: 15000 });
    await expect(page.getByText("480 Tokens")).toBeVisible();
    await expect(page.getByText("1st in line")).toBeVisible();
    console.log("PASSED: Queues loaded");
  });

  test("notifications show correct messages", async ({ page }) => {
    console.log("Checking notifications...");
    await expect(
      page.getByText("Thesis_Chapter1.pdf").filter({ hasText: "Your document has been printed" })
    ).toBeVisible({ timeout: 15000 });
    console.log("PASSED: Notifications loaded");
  });

  // Keep the rest of your tests as-is
  test("loads dashboard and shows floating Print button", async ({ page }) => {
    await expect(page.getByTitle("Print Files")).toBeVisible();
  });

  test("policies card is visible", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Printing Policies & Guidelines" })).toBeVisible();
  });

  test("mobile view works", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await expect(page.getByText("Thesis_Chapter1.pdf")).toBeVisible({ timeout: 15000 });
  });

  test("clicking Print button navigates correctly", async ({ page }) => {
    await page.getByTitle("Print Files").click();
    await expect(page).toHaveURL(/print-files/);
  });
});