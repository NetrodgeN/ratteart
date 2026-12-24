import { auth, expect, test, type APIRequestContext } from "./fixtures";

// Тесты меняют один global «Оператор»: по очереди и в одном проекте
test.describe.configure({ mode: "serial" });
test.beforeEach(({ isMobile }) => test.skip(isMobile, "достаточно одного прогона"));

type Operator = { fullName?: string | null; inn?: string | null; email?: string | null };

const EMPTY: Operator = { fullName: "", inn: "", email: "" };
// Выдуманные значения: настоящие данные оператора в репозиторий не попадают
const FAKE = {
  fullName: "E2E Тестова Анна Примеровна",
  inn: "000000000000",
  email: "e2e-operator@example.test",
};

const saveOperator = async (request: APIRequestContext, data: Operator) => {
  const response = await request.post("/api/globals/operator", { ...auth(), data });
  expect(response.ok()).toBe(true);
};

let original: Operator | undefined;

test.beforeAll(async ({ request, isMobile }) => {
  if (isMobile) return;
  const response = await request.get("/api/globals/operator", auth());
  // Не прочитали — не трогаем: afterAll записал бы пустое поверх данных разработчика
  expect(response.ok()).toBe(true);
  const saved = await response.json();
  original = { fullName: saved.fullName ?? "", inn: saved.inn ?? "", email: saved.email ?? "" };
});

test.afterAll(async ({ request, isMobile }) => {
  // afterAll идёт и после упавшего beforeAll: не прочитали — не пишем
  if (!isMobile && original) await saveOperator(request, original);
});

test("с пустым глобалом политика читается без заглушек, в подвале только Telegram", async ({
  page,
  request,
}) => {
  await saveOperator(request, EMPTY);

  await page.goto("/privacy");
  const policy = page.locator("article");
  await expect(policy).toContainText("Сроки хранения");
  const text = await policy.innerText();
  // Ни [заглушек], ни следов от пустых полей: «()», «ИНН» без номера, двойное тире, пробел перед знаком
  expect(text).not.toMatch(/\[|\]|\(\s*\)|«\s*»|ИНН(?!\s*\d)|—\s*[—,.;]|\s[,.;:](\s|$)/);
  await expect(policy).toContainText("@Sopunka");

  // Согласие — тоже без заглушек: имя заменяет «оператору Сайта», контакт — Telegram
  await page.goto("/consent");
  const consent = page.locator("article");
  await expect(consent).toContainText("предоставляю оператору Сайта (далее — Оператор)");
  expect(await consent.innerText()).not.toMatch(
    /\[|\]|\(\s*\)|«\s*»|ИНН|Оператор:|—\s*[—,.;]|\s[,.;:](\s|$)/,
  );
  await expect(consent.getByRole("link", { name: "Telegram @Sopunka" }).first()).toBeVisible();

  for (const path of ["/privacy", "/нет-такой-страницы"]) {
    await page.goto(path);
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("link", { name: "Telegram @Sopunka" })).toBeVisible();
    await expect(footer.locator('a[href^="mailto:"]')).toHaveCount(0);
  }
});

test("данные из глобала выводятся в политике и в подвале, в том числе на 404", async ({
  page,
  request,
}) => {
  await saveOperator(request, FAKE);

  await page.goto("/privacy");
  const policy = page.locator("article");
  await expect(policy).toContainText(FAKE.fullName);
  await expect(policy).toContainText(`ИНН ${FAKE.inn}`);
  await expect(policy.getByRole("link", { name: FAKE.email }).first()).toHaveAttribute(
    "href",
    `mailto:${FAKE.email}`,
  );

  await page.goto("/consent");
  const consent = page.locator("article");
  await expect(consent).toContainText(`предоставляю ${FAKE.fullName} (далее — Оператор)`);
  await expect(consent).toContainText(`ИНН: ${FAKE.inn}`);
  await expect(consent.getByRole("link", { name: FAKE.email }).first()).toHaveAttribute(
    "href",
    `mailto:${FAKE.email}`,
  );

  for (const path of ["/", "/нет-такой-страницы"]) {
    await page.goto(path);
    const footer = page.getByRole("contentinfo");
    await expect(footer.getByRole("link", { name: FAKE.email })).toHaveAttribute(
      "href",
      `mailto:${FAKE.email}`,
    );
    await expect(footer.getByRole("link", { name: "Telegram @Sopunka" })).toBeVisible();
  }
});

test("политика называет сроки хранения", async ({ page }) => {
  await page.goto("/privacy");
  const policy = page.locator("article");
  await expect(policy).toContainText("1 год после отправки заказа");
  await expect(policy).toContainText("1 год с отправки заявки");
  await expect(policy).toContainText("30 дней");
});

test("посетитель не может изменить данные оператора, а в админке они есть", async ({
  page,
  request,
}) => {
  const denied = await request.post("/api/globals/operator", { data: { email: FAKE.email } });
  expect(denied.status()).toBe(403);

  await page.goto("/");
  await page
    .context()
    .addCookies([
      { name: "payload-token", value: process.env.TEST_ADMIN_TOKEN ?? "", url: page.url() },
    ]);
  await page.goto("/admin/globals/operator");
  await expect(page.getByLabel("ФИО")).toBeVisible();
  await expect(page.getByLabel("ИНН")).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
});
