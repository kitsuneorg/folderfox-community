// Run from worker/. Only allow known IDs from the two validated catalogs.
import { readFileSync } from "node:fs";
for (const [kind, file, key] of [["theme","../index.json","themes"], ["icon","../icons/index.json","packs"]]) {
  for (const { id } of JSON.parse(readFileSync(file, "utf8"))[key]) {
    if (!/^[a-zA-Z0-9_-]{1,64}$/.test(id)) throw Error("Invalid catalog ID");
    console.log("INSERT OR IGNORE INTO likes(kind,id,count) VALUES ('" + kind + "','" + id + "',0);");
  }
}
