import { createServer, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, test } from "vitest";
import waitForRelease from "./waitForRelease";

let server: Server | undefined;

/** Локальный сайт: на каждый следующий запрос отвечает следующим из answers, затем повторяет последний */
async function site(...answers: ((response: ServerResponse) => void)[]) {
  const paths: string[] = [];
  server = createServer((request, response) => {
    paths.push(request.url ?? "");
    (answers.length > 1 ? answers.shift() : answers[0])?.(response);
  });
  await new Promise<void>((resolve) => server?.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  return { url: `http://127.0.0.1:${port}`, paths };
}

const health =
  (sha: string, status = 200) =>
  (response: ServerResponse) => {
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ sha }));
  };

const fast = { timeout: 300, interval: 10 };

afterEach(() => {
  server?.closeAllConnections();
  server?.close();
});

describe("waitForRelease", () => {
  test("ждёт, пока /api/health не назовёт нужный SHA", async () => {
    const { url, paths } = await site(health("old"), health("old"), health("new"));
    expect(await waitForRelease(url, "new", fast)).toEqual({ released: true });
    expect(paths).toEqual(["/api/health", "/api/health", "/api/health"]);
  });

  test("не дождавшись, говорит, что сайт отвечал в последний раз", async () => {
    const { url } = await site(health("old"));
    expect(await waitForRelease(url, "new", fast)).toEqual({
      released: false,
      last: "200, SHA old",
    });
  });

  test("переживает ответы без JSON и оборванные соединения, пока сервер переключается", async () => {
    const { url } = await site(
      (response) => response.destroy(),
      (response) => response.writeHead(502).end("<html>Bad Gateway</html>"),
      health("new"),
    );
    expect(await waitForRelease(url, "new", fast)).toEqual({ released: true });
  });

  test("нужный SHA с ответом 503 (база недоступна) релизом не считается", async () => {
    const { url } = await site(health("new", 503));
    expect(await waitForRelease(url, "new", fast)).toEqual({
      released: false,
      last: "503, SHA new",
    });
  });

  test("у ответа без JSON называет хотя бы код", async () => {
    const { url } = await site((response) => response.writeHead(502).end("Bad Gateway"));
    expect(await waitForRelease(url, "new", fast)).toEqual({ released: false, last: "502" });
  });

  test("зависший запрос не держит ожидание дольше отведённого времени", async () => {
    const { url } = await site(() => {});
    const started = Date.now();
    const result = await waitForRelease(url, "new", fast);
    expect(result.released).toBe(false);
    expect(Date.now() - started).toBeLessThan(1500);
  });
});
