import mongoose from "mongoose";
import { loadLocalEnv } from "../scripts/load-env.ts";
loadLocalEnv();

async function main() {
  const { ProgramModel } = await import("../src/models/Program.ts");
  await mongoose.connect(process.env.MONGODB_URI!);
  const docs = await ProgramModel.find({ deletedAt: null }).lean();
  for (const d of docs) console.log(d.status, "|", d.title, "|", d.slug);
  await mongoose.disconnect();
}
main();
