import { expect, prepareAnalytics, test } from "./fixtures";

/* Подвал стоит у низа страницы, даже если содержимого меньше, чем на экран */

const gapBelowFooter = () => {
  const footer = document.querySelector(".site-footer")!.getBoundingClientRect();
  const gap = document.documentElement.scrollHeight - (footer.bottom + window.scrollY);
  return Math.abs(Math.round(gap));
};

for (const path of ["/", "/order", "/faq", "/prices", "/net-takoy-stranitsy"]) {
  test(`подвал у низа страницы: ${path}`, async ({ page }) => {
    // Экран выше содержимого короткой страницы
    await page.setViewportSize({ width: page.viewportSize()!.width, height: 1800 });
    await page.goto(path);
    await expect.poll(() => page.evaluate(gapBelowFooter)).toBe(0);
  });
}

test("баннер согласия на короткой странице не закрывает подвал", async ({ browser, isMobile }) => {
  const context = await browser.newContext({
    viewport: { width: isMobile ? 412 : 1280, height: 1800 },
  });
  await prepareAnalytics(context, null);
  const page = await context.newPage();
  await page.goto("/net-takoy-stranitsy");
  const banner = page.locator(".consent");
  await expect(banner).toBeVisible();
  const footer = (await page.locator(".site-footer").boundingBox())!;
  const box = (await banner.boundingBox())!;
  expect(footer.y + footer.height).toBeLessThanOrEqual(box.y + 1);
  expect(box.y + box.height).toBeLessThanOrEqual(1800);
  await context.close();
});
