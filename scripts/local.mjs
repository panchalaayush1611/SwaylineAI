import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import app from "../dist/server/index.js";
const db = new DatabaseSync("workspace.sqlite");
if (!db.prepare("select name from sqlite_master where name='workspaces'").get())
  db.exec(readFileSync("drizzle/0000_workspace.sql", "utf8"));
for (const sql of readFileSync("drizzle/0001_integrations.sql", "utf8").split(
  "--> statement-breakpoint",
))
  db.exec(sql.replace("CREATE TABLE ", "CREATE TABLE IF NOT EXISTS "));
const DB = {
  prepare(sql) {
    let p = db.prepare(sql);
    return {
      bind(...params) {
        return {
          first: () => p.get(...params),
          all: () => ({ results: p.all(...params) }),
          run: () => ({ meta: p.run(...params) }),
        };
      },
    };
  },
};
const port = 4178;
import { apple } from "./apple.mjs";
const askApple = apple();
createServer(async (req, res) => {
  try {
    if (
      !["localhost:" + port, "127.0.0.1:" + port].includes(req.headers.host)
    ) {
      res.writeHead(403).end();
      return;
    }
    const chunks = [];
    let n = 0;
    for await (const b of req) {
      if ((n += b.length) > 500000) throw Error();
      chunks.push(b);
    }
    const headers = new Headers(req.headers);
    headers.set("oai-authenticated-user-id", "local");
    const r = await app.fetch(
      new Request("http://" + req.headers.host + req.url, {
        method: req.method,
        headers,
        body: n ? Buffer.concat(chunks) : undefined,
      }),
      {
        ...process.env,
        DB,
        askApple,
        localPreview: true,
        SUPABASE_URL: null,
        SUPABASE_SERVICE_ROLE_KEY: null,
        APP_ORIGIN: null,
      },
    );
    res.writeHead(r.status, Object.fromEntries(r.headers));
    res.end(Buffer.from(await r.arrayBuffer()));
  } catch {
    res.writeHead(400).end();
  }
}).listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
