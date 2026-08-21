import { expect, test } from "@playwright/test";

const viewports = [
  { name: "mobile-320", width: 320, height: 568 },
  { name: "mobile-360", width: 360, height: 640 },
  { name: "mobile-375", width: 375, height: 667 },
  { name: "mobile-390", width: 390, height: 844 },
  { name: "mobile-412", width: 412, height: 915 },
  { name: "mobile-430", width: 430, height: 932 },
  { name: "tablet-600", width: 600, height: 800 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "tablet-820", width: 820, height: 1180 },
  { name: "tablet-1024", width: 1024, height: 1366 },
  { name: "desktop-1280", width: 1280, height: 720 },
  { name: "desktop-1366", width: 1366, height: 768 },
  { name: "desktop-1440", width: 1440, height: 900 },
  { name: "desktop-1536", width: 1536, height: 864 },
  { name: "desktop-1920", width: 1920, height: 1080 },
];

const representativePages = [
  "/",
  "/login",
  "/register",
  "/jobs",
  "/internships",
  "/companies",
  "/recruiter",
];

const documentOverflow = async (page) =>
  page.evaluate(() => ({
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
    bodyScrollWidth: document.body?.scrollWidth || 0,
    offenders: [...document.querySelectorAll("body *")]
      .map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          tag: element.tagName.toLowerCase(),
          className: String(element.className || "").slice(0, 180),
          left: Math.round(rect.left),
          right: Math.round(rect.right),
          width: Math.round(rect.width),
        };
      })
      .filter((item) => item.left < -1 || item.right > document.documentElement.clientWidth + 1)
      .slice(0, 8),
  }));

for (const viewport of viewports) {
  test.describe(viewport.name, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test("representative pages do not create horizontal document overflow", async ({ page }) => {
      for (const path of representativePages) {
        await page.goto(path, { waitUntil: "domcontentloaded" });
        await expect(page.locator("body")).toBeVisible();

        const dimensions = await documentOverflow(page);
        expect(
          dimensions.scrollWidth,
          `${path} document overflowed at ${viewport.width}px: ${JSON.stringify(dimensions)}`
        ).toBeLessThanOrEqual(dimensions.clientWidth + 1);
        expect(
          dimensions.bodyScrollWidth,
          `${path} body overflowed at ${viewport.width}px: ${JSON.stringify(dimensions)}`
        ).toBeLessThanOrEqual(dimensions.clientWidth + 1);
      }
    });

    test("login controls remain inside the viewport", async ({ page }) => {
      await page.goto("/login");
      const controls = [
        page.getByRole("textbox", { name: "Email", exact: true }),
        page.getByLabel("Password", { exact: true }),
        page.getByRole("button", { name: "Continue", exact: true }),
      ];

      for (const control of controls) {
        await expect(control).toBeVisible();
        const box = await control.boundingBox();
        expect(box).not.toBeNull();
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width + 1);
      }
    });

    if (viewport.width < 768) {
      test("mobile navigation opens, remains usable, and closes", async ({ page }) => {
        const clientErrors = [];
        page.on("pageerror", (error) => clientErrors.push(error.message));
        page.on("requestfailed", (request) =>
          clientErrors.push(`${request.url()}: ${request.failure()?.errorText || "failed"}`)
        );
        await page.goto("/");
        await page.waitForLoadState("networkidle");
        expect(clientErrors).toEqual([]);
        const trigger = page.getByRole("button", { name: "Open navigation menu" });
        await expect(trigger).toBeVisible();
        await trigger.click();
        const dialog = page.locator('[role="dialog"][aria-label="Navigation menu"]');
        await expect(dialog).toHaveAttribute("aria-hidden", "false");
        await expect(dialog).toBeVisible();
        await expect(dialog.getByRole("button", { name: "Close navigation menu" })).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
        await expect(trigger).toBeFocused();
      });
    }
  });
}
