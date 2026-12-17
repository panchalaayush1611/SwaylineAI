import { readFileSync } from "node:fs";
import { poolFor } from "./db.mjs";
const env = process.env;
const keys = readFileSync("server/keys.example", "utf8")
  .split("\n")
  .filter((i) => /^[A-Z_]+=/.test(i))
  .map((i) => i.split("=")[0]);
for (const key of keys) console.log(key, env[key] ? "present" : "unset");
const report = (k, ok) => {
  console.log(k, ok ? "PASS" : "CHECK");
  if (!ok) process.exitCode = 1;
};
report(
  "encryption key length",
  Buffer.from(env.TOKEN_KEY || "", "base64").length === 32,
);
report(
  "production origin",
  !!env.APP_ORIGIN &&
    /^https:\/\//.test(env.APP_ORIGIN) &&
    !env.APP_ORIGIN.includes("example.com"),
);
report("owner configured", /^[0-9a-f-]{36}$/i.test(env.FOUNDER_USER_ID || ""));
report("model credentials", !!(env.GEMINI_API_KEY || env.GROQ_API_KEY));
for (const name of ["GOOGLE", "SLACK", "HUBSPOT"])
  report(
    name + " OAuth",
    !!(env[name + "_CLIENT_ID"] && env[name + "_CLIENT_SECRET"]),
  );
report(
  "auth configuration",
  !!(env.SUPABASE_PUBLISHABLE_KEY && env.SUPABASE_URL),
);
if (env.DATABASE_URL) {
  let pool;
  try {
    pool = poolFor(env);
    const d = await pool.query(
      "select count(*) as n from pg_tables where schemaname='public' and tablename in ('workspaces','vault','handshakes','requests','support','sessions','limits') and rowsecurity",
    );
    report("tables with row security", Number(d.rows[0].n) === 7);
  } catch {
    report("database connection", false);
  } finally {
    await pool?.end();
  }
} else report("database credentials", false);
