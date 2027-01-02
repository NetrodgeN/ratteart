import type { Endpoint } from "payload";
import { fakeTelegram, sendTelegram, telegramSettings } from "./telegram";
import { deliverNext, deliveryInfo } from "./telegramOutbox";

const denied = () => new Response(null, { status: 403 });
export const telegramEndpoints: Endpoint[] = [
  {
    path: "/telegram/mode",
    method: "get",
    handler: (req) => {
      if (req.user?.role !== "admin") return denied();
      return Response.json({ live: telegramSettings().enabled && !fakeTelegram() });
    },
  },
  {
    path: "/telegram/check",
    method: "post",
    handler: async (req) => {
      if (req.user?.role !== "admin" || !telegramSettings().enabled) return denied();
      const result = await sendTelegram("✅ RatteArt — Уведомления о заказах подключены.");
      return Response.json(result, { status: result.ok ? 200 : 502 });
    },
  },
  {
    path: "/telegram/retry",
    method: "post",
    handler: async (req) => {
      if (!req.user || !telegramSettings().enabled) return denied();
      const body = await req.json?.();
      if (!Number.isSafeInteger(body?.id) || !Number.isSafeInteger(body?.attempts))
        return new Response(null, { status: 400 });
      const { id, attempts } = body;
      if (!(await deliverNext(req.payload, sendTelegram, { id, attempts })))
        return new Response(null, { status: 409 });
      const info = await deliveryInfo(req.payload, id);
      return Response.json(info, { status: info?.state === "sent" ? 200 : 502 });
    },
  },
];
