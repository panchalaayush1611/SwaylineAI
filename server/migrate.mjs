import { poolFor } from "./db.mjs";
import { readFileSync } from "node:fs";
const db = poolFor(process.env);
try {
  await db.query(
    "BEGIN;" + readFileSync("server/schema.sql", "utf8") + "COMMIT;",
  );
  console.log("Schema applied");
} finally {
  await db.end();
}
