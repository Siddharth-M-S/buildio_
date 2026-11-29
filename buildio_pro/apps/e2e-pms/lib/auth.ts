import { type Auth, betterAuth, type BetterAuthOptions } from "better-auth";
import { hashPassword } from "better-auth/crypto";
import { getMigrations } from "better-auth/db/migration";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins/username";

import { db } from "./database.ts";
import { demoCredentials } from "./demo-credentials.ts";

type AuthOptions = Pick<
  BetterAuthOptions,
  "appName" | "baseURL" | "database" | "emailAndPassword" | "secret" | "session"
> & {
  plugins: [ReturnType<typeof username>, ReturnType<typeof nextCookies>];
};

const options: AuthOptions = {
  appName: "E2E PMS",
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:3026",
  database: db,
  emailAndPassword: { enabled: true, disableSignUp: true },
  plugins: [username(), nextCookies()],
};

function authInitialized() {
  return db
    .prepare("SELECT 1 FROM sqlite_schema WHERE name = 'pms_auth_settings'")
    .get();
}

async function initializeAuth(): Promise<Auth<AuthOptions>> {
  if (!authInitialized()) {
    const [migrations, password] = await Promise.all([
      getMigrations(options),
      hashPassword(demoCredentials.password),
    ]);
    const sql = await migrations.compileMigrations();
    const now = new Date().toISOString();

    db.exec("BEGIN IMMEDIATE;");
    try {
      if (!authInitialized()) {
        db.exec(sql);
        db.exec(`
          CREATE TABLE pms_auth_settings (secret TEXT NOT NULL);
          INSERT INTO pms_auth_settings VALUES (lower(hex(randomblob(32))));
        `);
        db.prepare(
          `
          INSERT INTO "user" (id, name, email, emailVerified, username, displayUsername, createdAt, updatedAt)
          VALUES ('demo', 'Demo User', 'demo@example.invalid', 0, ?, ?, ?, ?)
        `,
        ).run(demoCredentials.username, demoCredentials.username, now, now);
        db.prepare(
          `
          INSERT INTO account (id, accountId, userId, providerId, password, createdAt, updatedAt)
          VALUES ('demo-credential', 'demo', 'demo', 'credential', ?, ?, ?)
        `,
        ).run(password, now, now);
      }
      db.exec("COMMIT;");
    } catch (error) {
      db.exec("ROLLBACK;");
      throw error;
    }
  }

  const { secret } = db
    .prepare("SELECT secret FROM pms_auth_settings")
    .get() as { secret: string };
  const sharedSecret = process.env.BETTER_AUTH_SECRET;
  const expiresIn = 60 * 60;
  return betterAuth<AuthOptions>({
    ...options,
    secret: sharedSecret ?? secret,
    // Each serverless instance has its own SQLite database.
    session:
      sharedSecret && process.env.E2E_PMS_DATABASE_PATH === ":memory:"
        ? {
            expiresIn,
            disableSessionRefresh: true,
            cookieCache: { enabled: true, maxAge: expiresIn, strategy: "jwe" },
          }
        : undefined,
  });
}

let ready: Promise<Auth<AuthOptions>> | undefined;

export function getAuth(): Promise<Auth<AuthOptions>> {
  ready ??= initializeAuth().catch((error: unknown) => {
    ready = undefined;
    throw error;
  });
  return ready;
}
