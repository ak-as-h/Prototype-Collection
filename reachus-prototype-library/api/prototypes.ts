import type { IncomingMessage, ServerResponse } from "node:http";
import { loadPrototypesFromSheet } from "../server/sheets.ts";

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse & {
    status?: (code: number) => typeof res;
    json?: (data: unknown) => void;
  }
) {
  if (req.method && req.method !== "GET") {
    res.statusCode = 405;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "Method not allowed" }));
    return;
  }

  try {
    const data = await loadPrototypesFromSheet();
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "s-maxage=60, stale-while-revalidate=300");
    res.end(JSON.stringify(data));
  } catch (err) {
    res.statusCode = 502;
    res.setHeader("Content-Type", "application/json");
    res.end(
      JSON.stringify({
        error: err instanceof Error ? err.message : "Failed to load prototypes.",
      })
    );
  }
}
