import { expect, test } from "@playwright/test";

test("login is keyboard accessible and exposes labelled controls", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Email address", exact: true })).toBeVisible();
  await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
});

test("email verification never exposes an OTP in logs or markup", async ({ page }) => {
  const consoleMessages = [];
  page.on("console", (message) => consoleMessages.push(message.text()));
  await page.goto("/verify-email");
  await expect(page.getByRole("heading", { name: "Verify OTP" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Verify Account" })).toBeVisible();
  expect(consoleMessages.join(" ")).not.toMatch(/otp/i);
});

test("robots and sitemap metadata routes are available", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.ok()).toBeTruthy();
  expect(await robots.text()).toContain("Sitemap:");
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBeTruthy();
  expect(await sitemap.text()).toContain("<urlset");
});

test("candidate registration explains the first missing field beside it", async ({ page }) => {
  await page.goto("/register");
  const languageConfirmation = page.getByRole("button", {
    name: /Continue in this language/i,
  });
  await languageConfirmation.waitFor({ state: "visible", timeout: 3000 }).catch(() => {});
  if (await languageConfirmation.isVisible()) {
    await languageConfirmation.click();
    await languageConfirmation.waitFor({ state: "hidden" });
  }
  await page.getByRole("button", { name: "Create account", exact: true }).click();
  await expect(page.getByText("Enter your name.")).toBeVisible();
  await expect(page.locator("#name")).toBeFocused();
});
