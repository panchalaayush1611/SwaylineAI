import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import app from "../worker/index.js";
import { areas, analyze, brief } from "../src/logic.js";
const db = new DatabaseSync(":memory:");
db.exec(readFileSync("./drizzle/0000_workspace.sql", "utf8"));
const env = {
  DB: {
    prepare(q) {
      const stmt = db.prepare(q);
      return {
        bind(...v) {
          return {
            first: () => stmt.get(...v),
            run: () => ({ meta: stmt.run(...v) }),
          };
        },
      };
    },
  },
};
const post = async (
  body,
  user = "a",
  path = "/api",
  origin = "https://test",
) => {
  const r = await app.fetch(
    new Request("https://test" + path, {
      method: "POST",
      headers: {
        origin,
        "content-type": "application/json",
        "oai-authenticated-user-id": user,
        "x-swayline": "1",
      },
      body: JSON.stringify(body),
    }),
    env,
  );
  return { code: r.status, ...(await r.json()) };
};
const row = {
  title: "Unit test",
  area: "Finance",
  contact: "Test",
  due: "2026-01-01",
  values: { Total: "100.10", Paid: "0.11", "Invoice ID": "T-1" },
};
test("auth and origin gates", async () => {
  assert.equal((await post({ op: "load" }, "")).code, 401);
  assert.equal((await post({}, "x", "/api", "https://other")).code, 403);
});
test("all nine checks return explanations", () => {
  for (const area of areas)
    assert.ok(analyze({ ...row, area }, "2026-04-01").reason);
});
test("money, holds, settlements and missing values", () => {
  const check = (r) => analyze(r, "2026-02-01");
  assert.match(check(row).reason, /99.99/);
  assert.equal(check(row).flag, "Overdue");
  assert.equal(check({ ...row, notes: "disputed" }).draft, "");
  assert.equal(
    check({ ...row, values: { Total: 1, Paid: 1 } }).flag,
    "Matched",
  );
  assert.equal(check({ ...row, values: { Total: 1 } }).flag, "Check inputs");
  assert.equal(
    check({ ...row, values: { Total: 1, Paid: 2 } }).flag,
    "Check credit",
  );
});
test("validated atomic imports and duplicates", async () => {
  assert.equal(
    (
      await post({
        op: "add",
        version: 0,
        rows: [row, { ...row, due: "2026-02-30" }],
      })
    ).code,
    400,
  );
  const x = await post({ op: "add", version: 0, rows: [row, row] });
  assert.equal(x.records.length, 1);
  assert.equal((await post({ op: "add", version: 1, rows: [row] })).code, 409);
  assert.equal((await post({ op: "load" }, "b")).records.length, 0);
  assert.equal(
    (await post({ op: "close", id: x.records[0].id, version: 0 }, "b")).code,
    404,
  );
  const a = await post({ op: "close", id: x.records[0].id, version: 1 });
  assert.equal(brief(a.records, "2026-03-01").open, 0);
});
test("concurrent changes cannot overwrite one another", async () => {
  const results = await Promise.all(
    ["X", "Y"].map((text) => post({ op: "context", version: 0, text }, "c")),
  );
  assert.deepEqual(results.map((x) => x.code).sort(), [200, 409]);
});
test("MCP discovery, proposal, search, isolation and summary", async () => {
  const call = (name, args = {}, user = "agent") =>
    post(
      { id: 1, method: "tools/call", params: { name, arguments: args } },
      user,
      "/mcp",
    );
  assert.equal(
    (await post({ method: "tools/list" }, "", "/mcp")).result.tools.length,
    3,
  );
  assert.equal((await call("propose_task", row)).result.isError, false);
  assert.match(
    (await call("find_records", { query: "Unit" })).result.content[0].text,
    /Unit/,
  );
  assert.equal(
    (await call("find_records", {}, "other")).result.content[0].text,
    "[]",
  );
  assert.equal(
    JSON.parse((await call("daily_brief")).result.content[0].text).open,
    1,
  );
});
test("missing integrations fail closed", async () => {
  for (const op of ["ask", "web", "catalog"])
    assert.equal((await post({ op, version: 0 }, "empty")).code, 503);
});
test("simulated provider requires approval and blocks replay", async (t) => {
  env.COMPOSIO_API_KEY = "unit-test";
  let count = 0;
  t.mock.method(globalThis, "fetch", async (url) => {
    if (url.endsWith("/execute")) {
      count++;
      return Response.json({ data: { ok: true } });
    }
    return Response.json(
      url.endsWith("/session")
        ? { session_id: "session" }
        : { slug: "TEST_ACTION", input_parameters: { required: ["text"] } },
    );
  });
  const proposal = {
    op: "propose",
    tool: "TEST_ACTION",
    args: { text: "unit" },
    version: 0,
  };
  const j = (await post(proposal, "test")).jobs[0];
  assert.equal(count, 0);
  const run = { op: "execute", version: 1, id: j.id, confirm: j.tool };
  assert.equal((await post({ ...run, confirm: "wrong" }, "test")).code, 409);
  const results = await Promise.all([post(run, "test"), post(run, "test")]);
  assert.ok(results.some((d) => d.jobs?.[0]?.status === "Returned"));
  assert.equal(count, 1);
  assert.equal((await post({ ...run, version: 3 }, "test")).code, 409);
  assert.equal(count, 1);
  delete env.COMPOSIO_API_KEY;
});
