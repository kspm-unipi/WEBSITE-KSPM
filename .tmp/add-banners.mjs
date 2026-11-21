import { readFileSync, writeFileSync } from "node:fs";
const pages = ["tentang","program-kerja","pengurus","galeri","artikel","kegiatan","kontak","bergabung"];
for (const slug of pages) {
  const file = `src/app/${slug}/page.tsx`;
  let src = readFileSync(file, "utf8");
  if (!src.includes("components/banners/BannerSlot")) {
    src = src.replace(
      'import { PageHero } from "@/components/ui/PageHero";',
      'import { PageHero } from "@/components/ui/PageHero";\nimport { BannerSlot } from "@/components/banners/BannerSlot";',
    );
  }
  const tag = `      <BannerSlot placement="page" pageSlug="${slug}" />`;
  if (!src.includes(tag.trim())) {
    if (src.includes("</PageHero>")) {
      src = src.replace("      </PageHero>", `      </PageHero>\n${tag}`);
    } else {
      src = src.replace(/(\n      <PageHero[^\n]*\/>)/, `$1\n${tag}`);
    }
  }
  writeFileSync(file, src);
  console.log("OK", slug);
}
