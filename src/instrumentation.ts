/* Next вызывает register при запуске сервера и не отвечает на запросы, пока он не закончится.
   Нужен потому, что сам Payload инициализируется только на первом запросе */
export async function register() {
  // Только production-сервер: в dev и в e2e на dev-сервере проверок нет
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NODE_ENV === "production") {
    const { default: startProduction } = await import("./instrumentation-node");
    await startProduction();
  }
}
