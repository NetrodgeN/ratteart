import type {FullConfig} from "@playwright/test";
import {cleanupTestData} from "./cleanup";

/** После прогона (в том числе с упавшими тестами): убрать то, что тесты не успели удалить сами */
export default async function globalTeardown(config: FullConfig) {
    const token = process.env.TEST_ADMIN_TOKEN;
    if (!token) return; // global-setup не дошёл до входа — тесты ничего не создавали
    await cleanupTestData(config.projects[0].use.baseURL!, token);
}
