import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { adapter } from "../server/db.mjs";
import { auth } from "../server/auth.mjs";
import { readFileSync } from "node:fs";
import app from "../worker/index.js";
import { seal, callback } from "../worker/providers.js";
import { throttle } from "../worker/security.js";
const pg = new PGlite();
await pg.exec(readFileSync("server/schema.sql", "utf8"));
const env = {
  standalone: true,
  DB: adapter(pg),
  TOKEN_KEY: Buffer.alloc(32, 1).toString("base64"),
  APP_ORIGIN: "https://pilot.test",
  FOUNDER_USER_ID: "owner",
};
const headers = {
  "content-type": "application/json",
  "x-swayline": "1",
  origin: env.APP_ORIGIN,
};
const request = (p, b, h = {}) =>
  new Request(env.APP_ORIGIN + p, {
    method: "POST",
    headers: { ...headers, ...h },
    body: JSON.stringify(b),
  });
async function call(body, user = "tester", opts = {}) {
  const r = await app.fetch(
    request("/api", body, { "oai-authenticated-user-id": user }),
    { ...env, ...opts },
  );
  return { code: r.status, ...(await r.json()) };
}
test("founder endpoint denied even with role in JSON", async () => {
  assert.equal(
    (await call({ op: "founder", founder: true }, "owner")).code,
    404,
  );
  assert.equal(
    (await app.fetch(new Request(env.APP_ORIGIN + "/admin"), env)).status,
    404,
  );
  const v = await call(
    { op: "request", company: "QA", email: "qa@example.org", consent: true },
    "",
  );
  assert.equal(v.code, 200);
  assert.equal(
    (await call({ op: "founder" }, "owner", { founder: true })).leads.length,
    1,
  );
});
test("real PostgreSQL storage and lifecycle, onboarding deduplication", async () => {
  let d = await call({
    op: "add",
    rows: [{ area: "Sales", title: "Pilot", email: "qa@example.org" }],
    version: 0,
  });
  assert.equal(d.code, 200);
  const id = d.records[0].id;
  d = await call({ op: "stage", version: 1, id, stage: "Won" });
  assert.ok(d.records[0].due);
  for (const version of [2, 3])
    assert.equal(
      (await call({ op: "onboard", id, version })).records.length,
      6,
    );
  assert.equal((await call({ op: "load" }, "other")).records.length, 0);
  assert.equal(
    (await call({ op: "stage", id, stage: "Opted out", version: 4 })).code,
    200,
  );
  assert.equal(
    (await call({ op: "stage", id, stage: "New", version: 5 })).code,
    400,
  );
});
test("rate limits across SQL clients", async () => {
  await throttle(env.DB, "qa", "user", 1);
  await assert.rejects(throttle(adapter(pg), "qa", "user", 1), { status: 429 });
});
test("ciphertext bound to account and provider", async () => {
  const secret = await seal(env.TOKEN_KEY, "a:google", { token: "private" });
  assert.ok(!secret.includes("private"));
  await assert.rejects(seal(env.TOKEN_KEY, "b:google", secret, true));
});
test("Supabase session simulation blocks unverified founder and injected headers", async () => {
  const user = {
    id: "owner",
    email_confirmed_at: "now",
    factors: [{ id: "otp", factor_type: "totp", status: "verified" }],
  };
  const mock = () => ({
    getUser: async () => ({ data: { user } }),
    verifyOtp: async () => ({
      data: {
        session: {
          user,
          expires_at: Date.now() / 1000 + 600,
          access_token:
            "a." + Buffer.from('{"aal":"aal1"}').toString("base64url") + ".b",
        },
      },
    }),
  });
  const r = await auth(
    request("/auth/verify", { email: "a@b.co", code: "123456" }),
    env,
    "local",
    mock,
  );
  const cookie = r.headers.get("set-cookie");
  assert.match(cookie, /HttpOnly; Secure/);
  assert.ok(!cookie.includes("owner"));
  assert.equal(
    (await auth(request("/api", {}, { cookie }), env, "local", mock)).status,
    401,
  );
  assert.deepEqual(
    await auth(
      request("/api", {}, { "oai-authenticated-user-id": "owner" }),
      env,
      "local",
      mock,
    ),
    {},
  );
});
test("mock OAuth callbacks and approved calls for all direct services", async (t) => {
  const opts = {};
  for (const p of ["GOOGLE", "SLACK", "HUBSPOT"]) {
    opts[p + "_CLIENT_ID"] = "id";
    opts[p + "_CLIENT_SECRET"] = "secret";
  }
  let writes = 0;
  t.mock.method(globalThis, "fetch", async (url, init) => {
    if (url.includes("token") || url.endsWith("oauth.v2.access"))
      return Response.json({ access_token: "test-secret", expires_in: 3600 });
    if (init.method === "POST") {
      writes++;
      return Response.json({ ok: true, id: "receipt" });
    }
    if (url.includes("conversations.list"))
      return Response.json({ channels: [] });
    if (url.includes("contacts")) return Response.json({ results: [] });
    return Response.json({ items: [], messages: [] });
  });
  for (const provider of ["google", "slack", "hubspot"]) {
    let v = await call(
      { op: "linkNative", provider, version: 0 },
      provider,
      opts,
    );
    assert.equal(v.code, 200);
    const nonce = new URL(v.url).searchParams.get("state");
    const cb = (who) =>
      callback(
        new Request(
          env.APP_ORIGIN + "/oauth/" + provider + "?code=dummy&state=" + nonce,
          { headers: { "oai-authenticated-user-id": who } },
        ),
        { ...env, ...opts },
      );
    await assert.rejects(cb("other"), { status: 403 });
    assert.equal((await cb(provider)).status, 303);
    await assert.rejects(cb(provider), { status: 403 });
    assert.equal(
      (await call({ op: "readNative", provider, version: 0 }, provider, opts))
        .code,
      200,
    );
    let version = 0;
    const jobs =
      provider === "google"
        ? ["gmailDraft", "calendarEvent"]
        : provider === "slack"
          ? ["slackPost"]
          : ["hubspotContact"];
    for (const tool of jobs) {
      const args = {
        channel: "C123",
        email: "sample@example.org",
        company: "QA",
        title: "Meeting",
        start: new Date(Date.now() + 86400000).toISOString(),
        subject: "Subject",
        text: "Body",
      };
      v = await call(
        { op: "proposeNative", provider, tool, args, version },
        provider,
        opts,
      );
      assert.equal(v.code, 200);
      assert.ok(!JSON.stringify(v).includes("test-secret"));
      let run = {
        op: "execute",
        id: v.jobs[0].id,
        confirm: tool,
        version: v.version,
      };
      const result = await call(run, provider, opts);
      assert.equal(result.jobs[0].status, "Confirmed");
      version = result.version;
      assert.equal((await call({ ...run, version }, provider, opts)).code, 409);
    }
  }
  assert.equal(writes, 4);
});
test("AI provider wire formats with synthetic responses", async (t) => {
  t.mock.method(globalThis, "fetch", async (url) =>
    Response.json(
      url.includes("groq.com")
        ? { choices: [{ message: { content: "Groq" } }] }
        : { candidates: [{ content: { parts: [{ text: "Gemini" }] } }] },
    ),
  );
  for (const name of ["Gemini", "Groq"])
    assert.equal(
      (
        await call({ op: "ask", version: 0, text: "Test" }, "model", {
          [name.toUpperCase() + "_API_KEY"]: "fake",
        })
      ).answer,
      name,
    );
});
test.after(async () => pg.close());
