import {defineConfig, devices} from "@playwright/test";

// 127.0.0.1, а не localhost: Node резолвит localhost в ::1, а dev-сервер слушает только IPv4
const baseURL = "http://127.0.0.1:8443";

export default defineConfig({
    testDir: "./tests",
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    reporter: [["list"], ["html", {open: "never"}]],
    use: {
        baseURL,
        trace: "on-first-retry",
        screenshot: "only-on-failure",
    },
    projects: [
        {name: "desktop", use: {...devices["Desktop Chrome"]}},
        {name: "mobile", use: {...devices["Pixel 7"]}},
    ],
    // Если dev-сервер уже запущен (pnpm dev) — тесты используют его
    webServer: {
        command: "pnpm dev",
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
    },
});
