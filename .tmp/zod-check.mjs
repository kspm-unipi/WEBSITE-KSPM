import { z } from "zod";
const s = z.object({ content: z.record(z.string(), z.unknown()).default({}), seo: z.object({noIndex: z.boolean().optional()}).optional() }).partial();
console.log(JSON.stringify(s.parse({ seo: { noIndex: true } })));
