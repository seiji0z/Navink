import { test, expect } from "@playwright/test";

test.describe("Admin Print Request Management", () => {
  // --- MOCK DATA ---
  const mockPendingRequests = [
    {
      transaction_id: 101,
      request_id: "req-123",
      status: "Pending",
      tokens_deducted: 5,
      print_request: {
        request_id: "req-123",
        file_name: "Thesis_Final.pdf",
        datetime_requested: "2023-10-27T10:00:00Z",
        paper_size: "A4",
        num_pages: 10,
        num_copies: 1,
        print_type: "Grayscale",
        student: {
          user_id: "student-001",
          full_name: "John Doe",
          profile_photo: null,
          email: "john.doe@university.edu"
        }
      }
    },
    {
      transaction_id: 102,
      request_id: "req-456",
      status: "Pending",
      tokens_deducted: 10,
      print_request: {
        request_id: "req-456",
        file_name: "Lab_Report.pdf",
        datetime_requested: "2023-10-28T14:30:00Z",
        paper_size: "Letter",
        num_pages: 5,
        num_copies: 2,
        print_type: "Color",
        student: {
          user_id: "student-002",
          full_name: "Jane Smith",
          profile_photo: null,
          email: "jane.smith@university.edu"
        }
      }
    }
  ];

  test.beforeEach(async ({ page }) => {
    // 1. MOCK AUTH ENDPOINT
    await page.route("**/auth/v1/user", async (route) => {
      await route.fulfill({
        status: 200,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: "admin-user-123",
          aud: "authenticated",
          role: "authenticated",
          email: "admin@test.com",
          app_metadata: { provider: "email" },
          user_metadata: {},
          created_at: new Date().toISOString(),
        }),
      });
    });

    // 2. MOCK DATA ENDPOINT
    await page.route("**/rest/v1/print_transaction*", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 200,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(mockPendingRequests),
        });
      } else {
        await route.continue();
      }
    });

    // 3. SETUP NETWORK SNIFFER
    // Catches the project ID from requests, useful if it changes.
    const projectSniffer = page.waitForRequest(
      (req) => req.url().includes("/rest/v1/"),
      { timeout: 5000 }
    ).catch(() => null);

    // 4. NAVIGATE
    try {
      await page.goto("http://localhost:5173/admin/requests");
    } catch (error) {
      throw new Error("❌ Connection Refused. Is your local server running? (npm run dev)");
    }

    // 5. INJECT AUTH SESSION
    const fakeSession = {
      access_token: "fake-jwt-token",
      refresh_token: "fake-refresh-token",
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      user: { id: "admin-user-123", email: "admin@test.com" }
    };

    // ✅ FIX: Use your known Project ID as the fallback instead of 'localhost'
    // This fixes Firefox failures where network sniffing times out
    let detectedId = "zurrcusmznjskfpnujjd"; 
    
    const request = await projectSniffer;
    if (request) {
      try {
        const url = new URL(request.url());
        detectedId = url.hostname.split('.')[0];
        console.log(`[Test Setup] Detected Supabase Project ID: ${detectedId}`);
      } catch (e) {
        console.log("[Test Setup] Could not parse Project ID, using default.");
      }
    } else {
      console.log(`[Test Setup] No request detected. Using hardcoded ID: ${detectedId}`);
    }

    // Inject session into the correct key for your project
    await page.evaluate(({ key, session }) => {
      localStorage.setItem(key, JSON.stringify(session));
    }, { key: `sb-${detectedId}-auth-token`, session: fakeSession });

    await page.reload();
  });

  // --- TESTS ---

  test("loads and displays the list of pending requests", async ({ page }) => {
    const desktopTable = page.locator("div.hidden.md\\:block");
    await expect(page.getByText("Manage Print Request")).toBeVisible();

    const row1 = desktopTable.getByRole("row", { name: "John Doe" });
    await expect(row1).toBeVisible();
    await expect(row1.getByText("Thesis_Final.pdf")).toBeVisible();
  });

  test("handles empty state correctly", async ({ page }) => {
    await page.route("**/rest/v1/print_transaction*", async (route) => {
      await route.fulfill({
        status: 200,
        body: JSON.stringify([]),
      });
    });

    await page.reload();
    await expect(page.getByText("No pending requests found")).toBeVisible();
    await expect(page.locator("table")).toBeHidden();
  });

  test("approving a request calls the RPC and removes item", async ({ page }) => {
    await page.route("**/rest/v1/rpc/approve_print_request", async (route) => {
      await route.fulfill({
        status: 200,
        body: JSON.stringify({ success: true }),
      });
    });

    const desktopTable = page.locator("div.hidden.md\\:block");
    const johnRow = desktopTable.getByRole("row", { name: "John Doe" });
    
    await johnRow.getByRole("button", { name: "Approve" }).click();

    const rpcRequest = await page.waitForRequest(
      (req) => req.url().includes("approve_print_request") && req.method() === "POST"
    );
    
    const postData = JSON.parse(rpcRequest.postData() || "{}");
    expect(postData.p_request_id).toBe("req-123");
    expect(postData.p_admin_id).toBe("admin-user-123"); 

    await expect(johnRow).toBeHidden();
  });

  test("declining a request updates transaction status and removes item", async ({ page }) => {
    page.once("dialog", async (dialog) => {
      expect(dialog.message()).toContain("Are you sure you want to decline");
      await dialog.accept();
    });

    await page.route("**/rest/v1/print_transaction?transaction_id=eq.101", async (route) => {
      if (route.request().method() === "PATCH") {
        await route.fulfill({
          status: 200,
          body: JSON.stringify({ success: true }),
        });
      } else {
        await route.continue();
      }
    });

    const desktopTable = page.locator("div.hidden.md\\:block");
    const johnRow = desktopTable.getByRole("row", { name: "John Doe" });

    await johnRow.getByRole("button", { name: "Decline" }).click();

    const patchRequest = await page.waitForRequest(
      (req) => req.url().includes("transaction_id=eq.101") && req.method() === "PATCH"
    );
    
    const patchData = JSON.parse(patchRequest.postData() || "{}");
    expect(patchData.status).toBe("Declined");
    expect(patchData.issued_by).toBe("admin-user-123"); 

    await expect(johnRow).toBeHidden();
  });

  test("renders card layout on mobile devices", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });

    await expect(page.locator("table")).toBeHidden();
    
    const mobileContainer = page.locator("div.md\\:hidden").last();
    const johnCard = mobileContainer.locator("div.rounded-xl", { hasText: "John Doe" });
    
    await expect(johnCard).toBeVisible();
    await expect(johnCard.getByText("Thesis_Final.pdf")).toBeVisible();
    await expect(johnCard.getByRole("button", { name: "Approve" })).toBeVisible();
  });
});