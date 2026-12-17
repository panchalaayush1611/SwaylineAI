import { createServer } from "node:http";
import { poolFor, adapter } from "./db.mjs";
import { auth } from "./auth.mjs";
import { throttle } from "../worker/security.js";
import app from "../dist/server/index.js";
const env = process.env;
for (const k of [
  "APP_ORIGIN",
  "SUPABASE_URL",
  "SUPABASE_PUBLISHABLE_KEY",
  "TOKEN_KEY",
  "DATABASE_URL",
])
  if (!env[k]) throw Error("Missing " + k);
const url = new URL(env.APP_ORIGIN);
if (
  url.protocol !== "https:" ||
  url.origin !== env.APP_ORIGIN ||
  !env.SUPABASE_URL.startsWith("https://") ||
  Buffer.from(env.TOKEN_KEY, "base64").length !== 32
)
  throw Error("Check the HTTPS origins and encryption key");
const pool = poolFor(env),
  DB = adapter(pool);
pool.on("error", () => console.error("Database connection lost"));
import { streams } from "./events.mjs";
const connect = streams(pool);
const server = createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Strict-Transport-Security", "max-age=31536000");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Cache-Control", "no-store");
  try {
    if (
      req.headers.host !== url.host ||
      !req.url.startsWith("/") ||
      req.url.startsWith("//")
    )
      return res.writeHead(400).end();
    const route = new URL(req.url, url);
    if (route.origin !== url.origin) return res.writeHead(400).end();
    if (route.pathname === "/healthz") {
      await pool.query("SELECT 1");
      return res.writeHead(200).end("ok");
    }
    const headers = new Headers(req.headers);
    for (const key of [...headers.keys()])
      if (
        key.startsWith("oai-") ||
        key.startsWith("x-forwarded") ||
        key === "authorization"
      )
        headers.delete(key);
    const ip =
      env.TRUST_PROXY === "loopback" && req.socket.remoteAddress === "127.0.0.1"
        ? req.headers["x-real-ip"] || "local"
        : req.socket.remoteAddress;
    const bytes = [];
    let n = 0;
    for await (const b of req) {
      if ((n += b.length) > 420000) return res.writeHead(413).end();
      bytes.push(b);
    }
    let response,
      actor = {};
    if (/^\/(api|mcp|auth|oauth|events)(\/|$)/.test(route.pathname)) {
      await throttle(DB, "ip", ip, 150);
      const r = await auth(
        new Request(route, {
          headers,
          method: req.method,
          body: n ? Buffer.concat(bytes) : undefined,
        }),
        { ...env, DB },
        ip,
      );
      if (r instanceof Response) response = r;
      else {
        actor = r;
        if (r.owner) headers.set("oai-authenticated-user-id", r.owner);
      }
    }
    if (!response && route.pathname === "/events" && req.method === "GET")
      return connect(actor.owner, res);
    if (!response)
      response = await app.fetch(
        new Request(route, {
          headers,
          method: req.method,
          body: n ? Buffer.concat(bytes) : undefined,
        }),
        {
          ...env,
          DB,
          SUPABASE_URL: null,
          SUPABASE_SERVICE_ROLE_KEY: null,
          standalone: true,
          visitorIp: ip,
          founder: actor.founder === true,
          COMPOSIO_API_KEY: null,
          limit: true,
        },
      );
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (e) {
    res
      .writeHead(e.status === 429 ? 429 : 503, {
        "content-type": "application/json",
      })
      .end(
        JSON.stringify({
          error:
            e.status === 429
              ? "Rate limit reached. Try again later."
              : "Service unavailable.",
        }),
      );
  }
});
server.requestTimeout = 35000;
server.listen(Number(env.PORT || 4301), "127.0.0.1");
process.on("SIGTERM", () => server.close(() => pool.end()));
