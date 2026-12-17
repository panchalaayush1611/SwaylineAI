import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import app from "../worker/index.js";
const db = new DatabaseSync(":memory:");
for (const f of ["0000_workspace.sql", "0001_integrations.sql"])
  db.exec(readFileSync("drizzle/" + f, "utf8"));
const DB = {
  prepare(sql) {
    const p = db.prepare(sql);
    return {
      first: () => p.get(),
      all: () => ({ results: p.all() }),
      bind(...v) {
        return { first: () => p.get(...v), run: () => ({ meta: p.run(...v) }) };
      },
    };
  },
};
const call = async (x, founder = false) => {
  const r = await app.fetch(
    new Request("https://site.test/api", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-swayline": "1",
        "oai-authenticated-user-id": "test",
      },
      body: JSON.stringify(x),
    }),
    { DB, standalone: true, founder },
  );
  return { status: r.status, ...(await r.json()) };
};
test("repeat support requests and pilot for one address reach the founder only", async () => {
  for (const support of [false, true, true])
    assert.equal(
      (
        await call({
          op: "request",
          email: "example@example.org",
          consent: true,
          company: "test",
          support,
        })
      ).status,
      200,
    );
  assert.equal((await call({ op: "founder" }, true)).leads.length, 3);
  assert.equal((await call({ op: "founder" })).status, 404);
});
test("account and provider settings stay out of anonymous responses", async () => {
  for (const path of [
    "/admin",
    "/.env",
    "/server/schema.sql",
    "/.git/config",
  ]) {
    const r = await app.fetch(new Request("https://site.test" + path), { DB });
    assert.equal(r.status, 404);
  }
});
