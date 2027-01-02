/* Next вызывает register при запуске сервера и не отвечает на запросы, пока он не закончится.
   Нужен потому, что сам Payload инициализируется только на первом запросе */
export async function register() {
  // В разработке очередь запускается только при явном включении.
  if (
    process.env.NEXT_RUNTIME === "nodejs"
    && process.env.NODE_ENV === "development"
    && process.env.TELEGRAM_NOTIFICATIONS_ENABLED === "true"
  ) {
    const { startNotifications } = await import("./lib/telegramWorker");
    const { getPayload } = await import("payload");
    const { default: config } = await import("@payload-config");
    startNotifications(await getPayload({ config }));
  }
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NODE_ENV === "production") {
    const { default: startProduction } = await import("./instrumentation-node");
    await startProduction();
  }
}
