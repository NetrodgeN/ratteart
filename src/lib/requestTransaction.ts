import type { PostgresAdapter } from "@payloadcms/db-postgres";
import type { PayloadRequest } from "payload";

export async function requestTransaction(req: PayloadRequest) {
  const adapter = req.payload.db as unknown as PostgresAdapter;
  return req.transactionID ? adapter.sessions[await req.transactionID]?.db : undefined;
}
