import { test, expect } from "@playwright/test";

test.describe("Admin Print Queue", () => {
  // Mock Data: Matches the shape inferred from your React code + DB Schema
  const mockQueueData = [
    {
      queue_id: 1,
      queue_position: 1,
      file_name: "Thesis_Final.pdf",
      printer_name: "Library_HP",
      queue_status: "Printing",
      student_name: "John Doe",
      student_id: "123e4567-e89b-12d3-a456-426614174000", // UUID format per schema
      datetime_added: new Date().toISOString(),
      num_copies: 1,
      print_type: "Grayscale",
      paper_size: "A4"
    },
    {
      queue_id: 2,
      queue_position: 2,
      file_name: "Lab_Report.pdf",
      printer_name: "Lab_Printer_01",
      queue_status: "Waiting",
      student_name: "Jane Smith",
      student_id: "987fcdeb-51a2-43c1-z567-987654321000",
      datetime_added: new Date().toISOString(),
      num_copies: 3,
      print_type: "Color",
      paper_size: "Letter",
      page_range: "1-5"
    }
  ];

  test.beforeEach(async ({ page }) => {
    // 1. Mock Queue Data (GET)
    await page.route("**/rest/v1/rpc/get_approved_queue", async (route) => {
      await route.fulfill({
        status: 200,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mockQueueData),
      });
    });

    // 2. Mock Status Update (POST)
    await page.route("**/rest/v1/rpc/update_queue_status", async (route) => {
      await route.fulfill({ 
        status: 200, 
        body: JSON.stringify({ success: true }) 
      });
    });

    // 3. Mock Supabase Storage (Signed URL)
    // FIX: Added "/object/sign/" to match Supabase API v1 structure
    await page.route("**/storage/v1/object/sign/print-files/**", async (route) => {
      await route.fulfill({
        status: 200,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signedUrl: "http://mock-url.com/file.pdf" }),
      });
    });

    await page.goto("http://localhost:5173/admin/queue");
  });

  // --- TESTS ---

  test("Stats Cards display correct counts", async ({ page }) => {
    // FIX: Using .filter({ has: ... }) works better than regex for cards containing multiple lines of text
    const statsCardBase = page.locator("div.bg-white.border.rounded-2xl");

    const printingCard = statsCardBase.filter({ has: page.getByText("Printing", { exact: true }) });
    await expect(printingCard.getByText("1", { exact: true })).toBeVisible();

    const waitingCard = statsCardBase.filter({ has: page.getByText("Waiting", { exact: true }) });
    await expect(waitingCard.getByText("1", { exact: true })).toBeVisible();
  });

  test("Queue Table renders correct badges and buttons", async ({ page }) => {
    // Target Desktop only to avoid strict mode errors with mobile duplicates
    const desktopContainer = page.locator("div.hidden.md\\:block");
    
    // Check Printing Row
    const row1 = desktopContainer.getByRole("row", { name: "Thesis_Final.pdf" });
    await expect(row1.getByText("Printing")).toBeVisible();
    await expect(row1.getByRole("button", { name: "Start" })).toBeHidden();

    // Check Waiting Row
    const row2 = desktopContainer.getByRole("row", { name: "Lab_Report.pdf" });
    await expect(row2.getByText("Waiting")).toBeVisible();
    await expect(row2.getByRole("button", { name: "Start" })).toBeVisible();
  });

  test("Filter inputs work correctly", async ({ page }) => {
    const desktopContainer = page.locator("div.hidden.md\\:block");
    const searchInput = page.getByPlaceholder("Search Job ID or Student Name");
    
    await searchInput.fill("Jane");

    // FIX: Use toBeHidden() to gracefully handle React unmounting elements
    await expect(desktopContainer.getByText("John Doe")).toBeHidden();
    await expect(desktopContainer.getByText("Jane Smith")).toBeVisible();
  });

  test("Clicking Start opens modal, shows job details, and prints", async ({ page }) => {
    // Mock window.open to prevent popup blocking/crashing
    await page.addInitScript(() => {
      window.open = () => ({ focus: () => {}, close: () => {}, closed: false } as any);
    });

    const desktopContainer = page.locator("div.hidden.md\\:block");
    const row = desktopContainer.getByRole("row", { name: "Lab_Report.pdf" });
    
    // 1. Click Start
    await row.getByRole("button", { name: "Start" }).click();

    // 2. Verify Modal (Look for unique header text)
    const modalHeader = page.getByRole("heading", { name: "🖨️ Print Job Instructions" });
    await expect(modalHeader).toBeVisible();
    
    const modalContent = page.locator("div.fixed.inset-0", { has: modalHeader });
    await expect(modalContent.getByText("Lab_Report.pdf")).toBeVisible();
    await expect(modalContent.getByText("Color Mode")).toBeVisible();

    // 3. Prepare for Queue Refresh (Change status to Printing)
    await page.route("**/rest/v1/rpc/get_approved_queue", async (route) => {
      const updatedData = mockQueueData.map(j => 
        j.queue_id === 2 ? { ...j, queue_status: "Printing" } : j
      );
      await route.fulfill({ status: 200, body: JSON.stringify(updatedData) });
    });

    // 4. Wait for the 'update_queue_status' call
    const updateRequest = page.waitForRequest(req => 
      req.url().includes("update_queue_status") && req.method() === "POST"
    );
    
    // 5. Click Action Button
    await modalContent.getByRole("button", { name: "Open File & Print" }).click();
    
    // 6. Assertions
    await updateRequest; // Ensure network call happened
    await expect(modalHeader).toBeHidden(); // Modal should close
    
    // Check Table for status update
    await expect(
      desktopContainer.getByRole("row", { name: "Lab_Report.pdf" }).getByText("Printing")
    ).toBeVisible();
  });

  test("Mobile view renders card layout", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });

    // Ensure desktop table is hidden
    await expect(page.getByRole("columnheader", { name: "Queue ID" })).toBeHidden();

    // FIX: Simplified Mobile Selector
    // 1. Find the mobile container (md:hidden)
    // 2. Look for a DIV inside it that contains the text "Lab_Report.pdf"
    const mobileContainer = page.locator("div.md\\:hidden"); 
    const mobileCard = mobileContainer.locator("> div").filter({ hasText: "Lab_Report.pdf" });
    
    await expect(mobileCard).toBeVisible();
    
    // Check for button inside that specific card
    await expect(mobileCard.getByRole("button", { name: "Start" })).toBeVisible();
  });
});