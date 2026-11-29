import assert from "node:assert/strict";
import process from "node:process";

process.env.E2E_PMS_DATABASE_PATH = ":memory:";

const { getAuth } = await import("./auth.ts");
const { db } = await import("./database.ts");
const { demoCredentials } = await import("./demo-credentials.ts");
const { getTasks } = await import("./tasks.ts");
const [auth, sameAuth] = await Promise.all([getAuth(), getAuth()]);
assert.equal(auth, sameAuth);
assert.equal(getTasks().length, 6);
assert.equal(
  db.prepare("SELECT count(*) AS count FROM suppliers").get().count,
  360,
);

assert.equal(await auth.api.getSession({ headers: new Headers() }), null);
await assert.rejects(
  auth.api.signInUsername({
    body: { ...demoCredentials, password: "wrong-password" },
    headers: new Headers(),
  }),
  (error) => error.status === "UNAUTHORIZED",
);

const response = await auth.api.signInUsername({
  body: demoCredentials,
  headers: new Headers(),
  asResponse: true,
});
assert.equal(response.status, 200);
const cookie = response.headers.getSetCookie()[0].split(";")[0];
const headers = new Headers({ cookie });
assert.equal(
  (await auth.api.getSession({ headers })).user.username,
  demoCredentials.username,
);
assert.equal(
  db.prepare("SELECT count(*) AS count FROM session").get().count,
  1,
);

await auth.api.signOut({ headers });
assert.equal(await auth.api.getSession({ headers }), null);
