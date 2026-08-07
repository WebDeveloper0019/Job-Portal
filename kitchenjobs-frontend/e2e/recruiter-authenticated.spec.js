import { expect, test } from "@playwright/test";

const recruiterEmail = process.env.E2E_RECRUITER_EMAIL || "";
const recruiterPassword = process.env.E2E_RECRUITER_PASSWORD || "";

test.describe("authenticated recruiter reliability", () => {
  test.skip(
    !recruiterEmail || !recruiterPassword,
    "Set E2E_RECRUITER_EMAIL and E2E_RECRUITER_PASSWORD for authenticated recruiter tests."
  );

  test.beforeEach(async ({ request }) => {
    const csrfResponse = await request.get("/api/proxy/auth/csrf");
    expect(csrfResponse.ok()).toBeTruthy();
    const csrfResult = await csrfResponse.json();
    const csrfToken = csrfResult.data?.csrfToken;
    expect(csrfToken).toBeTruthy();

    const loginResponse = await request.post("/api/proxy/auth/login", {
      headers: { "X-CSRF-Token": csrfToken },
      data: { email: recruiterEmail, password: recruiterPassword },
    });
    expect(loginResponse.ok()).toBeTruthy();
  });

  test("completed recruiter can open the dashboard and protected workspace", async ({ page }) => {
    await page.goto("/recruiter/dashboard");
    await expect(page).toHaveURL(/\/recruiter\/(dashboard|onboarding)/);
    await expect(page.getByRole("navigation")).toBeVisible();
  });

  test("buy now skips the old cart page and opens combined checkout", async ({ page }) => {
    await page.goto("/recruiter/billing");
    const buyButtons = page.getByRole("button", { name: "Buy now", exact: true });
    const count = await buyButtons.count();
    expect(count).toBeGreaterThan(0);
    await buyButtons.first().click();
    await expect(page).toHaveURL(/\/recruiter\/checkout$/);
    await expect(page.getByRole("heading", { name: "Review and pay" })).toBeVisible();
  });

  test("refresh cookie restores the recruiter after the access cookie is removed", async ({ context, page }) => {
    const cookies = await context.cookies();
    const restorableCookies = cookies.filter((cookie) => cookie.name !== "kj_access_token");
    expect(restorableCookies.some((cookie) => cookie.name === "kj_refresh_token")).toBeTruthy();
    await context.clearCookies();
    await context.addCookies(restorableCookies);

    await page.goto("/");
    await expect(page).toHaveURL(/\/recruiter\/(dashboard|onboarding)/);
  });
});
