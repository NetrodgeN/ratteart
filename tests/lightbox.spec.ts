import type { CDPSession, Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";

/* Просмотр фото пальцами. Касания настоящие (CDP Input.dispatchTouchEvent): браузер сам превращает их
   в pointer-события, как на телефоне */

type Point = { x: number; y: number };

const fingers = (points: Point[]) => points.map((point, id) => ({ ...point, id }));

async function touch(cdp: CDPSession, type: "touchStart" | "touchMove", points: Point[]) {
  await cdp.send("Input.dispatchTouchEvent", { type, touchPoints: fingers(points) });
}

const release = (cdp: CDPSession) =>
  cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });

/** Провести пальцами от from до to за несколько шагов */
async function drag(cdp: CDPSession, from: Point[], to: Point[]) {
  await touch(cdp, "touchStart", from);
  const steps = 5;
  for (let step = 1; step <= steps; step++) {
    const points = from.map((point, i) => ({
      x: point.x + ((to[i].x - point.x) * step) / steps,
      y: point.y + ((to[i].y - point.y) * step) / steps,
    }));
    await touch(cdp, "touchMove", points);
  }
  await release(cdp);
}

/** Масштаб и сдвиг картинки из её transform */
async function viewOf(stage: Locator) {
  const transform = await stage
    .locator(".zoomable-layer")
    .evaluate((layer) => (layer as HTMLElement).style.transform);
  const [x, y, scale] = transform.match(/-?[\d.]+/g)!.map(Number);
  return { x, y, scale };
}

async function openViewer(page: Page) {
  await page.goto("/portfolio");
  await page.locator(".portfolio-card").first().click();
  const stage = page.getByRole("dialog").locator(".lightbox-stage");
  await expect(stage).toBeVisible();
  const box = (await stage.boundingBox())!;
  const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const cdp = await page.context().newCDPSession(page);
  return { stage, center, cdp };
}

test.describe("просмотр фото на телефоне", () => {
  test.skip(({ isMobile }) => !isMobile, "жесты пальцами — на телефоне");

  test("касание приближает, палец ведёт картинку в свою сторону, касание отдаляет", async ({
    page,
  }) => {
    const { stage, center, cdp } = await openViewer(page);

    await touch(cdp, "touchStart", [center]);
    await release(cdp);
    await expect(stage).toHaveClass(/is-zoomed/);

    const before = await viewOf(stage);
    await drag(cdp, [center], [{ x: center.x + 40, y: center.y + 30 }]);
    const after = await viewOf(stage);
    expect(after.x - before.x).toBeCloseTo(40, 0);
    expect(after.y - before.y).toBeCloseTo(30, 0);

    await touch(cdp, "touchStart", [center]);
    await release(cdp);
    await expect(stage).not.toHaveClass(/is-zoomed/);
  });

  test("щипок приближает и отдаляет", async ({ page }) => {
    const { stage, center, cdp } = await openViewer(page);
    const pair = (offset: number) => [
      { x: center.x - offset, y: center.y },
      { x: center.x + offset, y: center.y },
    ];

    await drag(cdp, pair(20), pair(60));
    expect((await viewOf(stage)).scale).toBeCloseTo(3, 1);

    await drag(cdp, pair(60), pair(20));
    await expect(stage).not.toHaveClass(/is-zoomed/);
  });

  test("свайп листает работы, пока фото не приближено", async ({ page }) => {
    const { center, cdp } = await openViewer(page);
    const counter = page.getByRole("dialog").locator(".lightbox-title span");
    test.skip(!/1 \/ \d/.test((await counter.textContent()) ?? ""), "в портфолио одна работа");

    await drag(cdp, [{ x: center.x + 80, y: center.y }], [{ x: center.x - 80, y: center.y }]);
    await expect(counter).toContainText("2 /");

    await drag(cdp, [{ x: center.x - 80, y: center.y }], [{ x: center.x + 80, y: center.y }]);
    await expect(counter).toContainText("1 /");
  });
});
