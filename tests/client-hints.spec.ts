import { expect, test } from "./fixtures";

/* Critical-CH заставляет Chrome при первом визите запросить страницу второй раз. Тему браузера
   так узнаёт админка, публичному сайту это только задержка (next.config.ts) */

test("публичная страница не просит тему браузера, админка просит", async ({ request }) => {
  const site = (await request.get("/portfolio")).headers();
  expect(site["critical-ch"]).toBeUndefined();
  expect(site["accept-ch"]).toBeUndefined();

  for (const path of ["/admin", "/admin/login"]) {
    const admin = (await request.get(path, { maxRedirects: 0 })).headers();
    expect(admin["critical-ch"], path).toBe("Sec-CH-Prefers-Color-Scheme");
  }
});
