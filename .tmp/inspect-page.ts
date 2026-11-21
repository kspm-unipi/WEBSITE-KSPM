import mongoose from "mongoose";
import { loadLocalEnv } from "../scripts/load-env.ts";
loadLocalEnv();

async function main() {
  const { PageModel } = await import("../src/models/Page.ts");
  await mongoose.connect(process.env.MONGODB_URI!);
  const pages = await PageModel.find({ deletedAt: null }).lean();
  for (const p of pages) {
    console.log("SLUG", p.slug, "keys", Object.keys((p.content ?? {}) as object), "seo", JSON.stringify(p.seo));
  }
  console.log(JSON.stringify(pages.find((p) => p.slug === "tentang")?.content, null, 1).slice(0, 1200));
  await mongoose.disconnect();
}
main();
