import pg from "pg";
import { readFileSync } from "node:fs";
export function poolFor(env) {
  if (!env.DATABASE_URL) throw Error("DATABASE_URL is required");
  if (/[?&](sslmode|sslcert|sslkey|sslrootcert)=/i.test(env.DATABASE_URL))
    throw Error("Configure verified TLS with DB_CA_FILE instead of URL flags");
  return new pg.Pool({
    connectionString: env.DATABASE_URL,
    max: 4,
    connectionTimeoutMillis: 6000,
    statement_timeout: 12000,
    ssl: {
      rejectUnauthorized: true,
      ...(env.DB_CA_FILE ? { ca: readFileSync(env.DB_CA_FILE, "utf8") } : {}),
    },
  });
}
export function adapter(pool) {
  return {
    prepare(q) {
      let i = 0,
        sql = q.replaceAll("?", () => "$" + ++i);
      if (sql.startsWith("INSERT OR IGNORE"))
        sql = sql.replace(" OR IGNORE", "") + " ON CONFLICT DO NOTHING";
      return {
        all: () => pool.query(sql).then((v) => ({ results: v.rows })),
        first: () => pool.query(sql).then((v) => v.rows[0]),
        bind(...values) {
          const run = () => pool.query(sql, values);
          return {
            all: async () => ({ results: (await run()).rows }),
            first: async () => (await run()).rows[0],
            run: async () => {
              const r = await run();
              return { meta: { changes: r.rowCount ?? r.affectedRows } };
            },
          };
        },
      };
    },
  };
}
