import { readFileSync, writeFileSync } from "node:fs";
const files = [
  "src/lib/admin/content-service.ts",
  "src/lib/admin/media-service.ts",
  "src/lib/admin/page-service.ts",
  "src/lib/admin/settings-service.ts",
  "src/lib/admin/theme-service.ts",
];
for (const file of files) {
  const src = readFileSync(file, "utf8");
  const next = src
    .replaceAll("{ upsert: true, new: true }", '{ upsert: true, returnDocument: "after" }')
    .replaceAll("{ new: true }", '{ returnDocument: "after" }');
  if (next !== src) {
    writeFileSync(file, next);
    console.log("OK", file);
  }
}
