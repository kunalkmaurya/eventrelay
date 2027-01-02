import { readFile } from "node:fs/promises";
import { db } from "./config/db.js";

try {
  const sql = await readFile(new URL("../migrations/001_auth.sql", import.meta.url), "utf8");
  await db.query(sql);
  console.log("Auth migration applied");
} finally {
  await db.end();
}
