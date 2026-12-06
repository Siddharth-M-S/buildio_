import { Client } from "pg";

import type { ServerProbeConfig } from "../probe";
import { ConnectorToolError } from "./contract";

export async function withToolPostgres<T>(
  config: ServerProbeConfig,
  run: (client: Client) => Promise<T>,
  signal: AbortSignal,
): Promise<T> {
  if (signal.aborted)
    throw new ConnectorToolError("timed_out", "The database tool timed out.");
  const client = new Client({
    host: config.host,
    port: config.port,
    database: config.database,
    user: config.username,
    password: config.password,
    connectionTimeoutMillis: 3000,
  });
  const close = () => void client.end().catch(() => undefined);
  signal.addEventListener("abort", close, { once: true });
  try {
    await client.connect();
    await client.query("BEGIN READ ONLY");
    await client.query(`
      SET LOCAL search_path TO pg_catalog;
      SET LOCAL statement_timeout = '5s';
      SET LOCAL lock_timeout = '1s';
      SET LOCAL idle_in_transaction_session_timeout = '5s';
      SET LOCAL TIME ZONE 'UTC';
    `);
    const result = await run(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    if (!signal.aborted) await client.query("ROLLBACK").catch(() => undefined);
    if (error instanceof ConnectorToolError) throw error;
    const code = (error as { code?: string } | null)?.code;
    if (signal.aborted || code === "57014" || code === "55P03") {
      throw new ConnectorToolError("timed_out", "The database tool timed out.");
    }
    throw new ConnectorToolError(
      "execution_failed",
      "The approved database query could not run.",
    );
  } finally {
    signal.removeEventListener("abort", close);
    await client.end().catch(() => undefined);
  }
}
