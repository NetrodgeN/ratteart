/* Настройки, без которых production не стартует. Сообщение называет переменные */

type Env = Record<string, string | undefined>;

function read<Name extends string>(env: Env, names: readonly Name[], problem: string) {
  const missing = names.filter((name) => !env[name]?.trim());
  if (missing.length > 0) throw new Error(`${problem}: ${missing.join(", ")}`);
  return Object.fromEntries(names.map((name) => [name, env[name]])) as Record<Name, string>;
}

export function requireSettings(env: Env) {
  const { SITE_URL } = read(
    env,
    ["DATABASE_URL", "PAYLOAD_SECRET", "SITE_URL"],
    "Не заданы переменные окружения",
  );
  // Без схемы адрес не разобрать: все страницы отвечали бы 500, а /api/health — 200
  if (!/^https?:\/\//.test(SITE_URL.trim()))
    throw new Error("SITE_URL должен начинаться с http:// или https://");
  if (!URL.canParse(SITE_URL.trim())) throw new Error("SITE_URL — не адрес сайта");
}

/** Первый администратор для базы без пользователей */
export function initialAdmin(env: Env) {
  const values = read(
    env,
    ["INITIAL_ADMIN_EMAIL", "INITIAL_ADMIN_PASSWORD"],
    "В базе нет пользователей, а переменные первого администратора не заданы",
  );
  return { email: values.INITIAL_ADMIN_EMAIL, password: values.INITIAL_ADMIN_PASSWORD };
}
