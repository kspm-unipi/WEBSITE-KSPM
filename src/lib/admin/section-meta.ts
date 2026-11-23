export type SectionFieldType =
  | "text"
  | "textarea"
  | "image"
  | "list"
  | "boolean"
  | "number"
  | "select";

export interface SectionFieldOption {
  value: string;
  label: string;
}

export interface SectionField {
  name: string;
  label: string;
  type: SectionFieldType;
  placeholder?: string;
  help?: string;
  options?: readonly SectionFieldOption[];
  min?: number;
  max?: number;
  step?: number;
  /** Tampilkan field hanya bila field lain bernilai tertentu. */
  showWhen?: { field: string; equals: unknown };
  /** Field pendamping yang menyimpan public_id media terpilih. */
  publicIdField?: string;
  /** Pengelompokan visual di panel konten. */
  group?: string;
}

export interface SectionMeta {
  type: string;
  label: string;
  description: string;
  fields: SectionField[];
  defaults: Record<string, unknown>;
}

const introFields: SectionField[] = [
  { name: "eyebrow", label: "Eyebrow", type: "text", placeholder: "Label kecil di atas judul" },
  { name: "title", label: "Judul", type: "text" },
  { name: "highlight", label: "Kata kunci sorotan", type: "text" },
  { name: "description", label: "Deskripsi", type: "textarea" },
];

function introDefaults(title: string, eyebrow: string) {
  return {
    eyebrow,
    title,
    highlight: "",
    description: "Deskripsi seksi baru yang dapat diubah kapan saja dari dashboard.",
  };
}

const leadershipHomeFields: SectionField[] = [
  { group: "Konten", name: "eyebrow", label: "Label seksi", type: "text" },
  { group: "Konten", name: "title", label: "Judul", type: "text" },
  { group: "Konten", name: "highlight", label: "Kata kunci sorotan", type: "text" },
  { group: "Konten", name: "subtitle", label: "Subjudul", type: "text" },
  { group: "Konten", name: "description", label: "Deskripsi", type: "textarea" },
  {
    group: "Periode aktif",
    name: "badgeLabel",
    label: "Label badge periode aktif",
    type: "text",
    placeholder: "PERIODE AKTIF",
  },
  {
    group: "Periode aktif",
    name: "previewCount",
    label: "Jumlah kartu pengurus di Beranda",
    type: "number",
    min: 1,
    max: 12,
    step: 1,
    help: "Nama periode dan data pengurus diambil otomatis dari periode aktif. Tidak perlu ditulis manual.",
  },
  {
    group: "Tombol",
    name: "buttonLabel",
    label: "Teks tombol",
    type: "text",
    placeholder: "Lihat Semua Pengurus",
  },
  {
    group: "Tombol",
    name: "buttonHref",
    label: "Tautan tombol",
    type: "text",
    placeholder: "/pengurus",
  },
];

const heroBackgroundPositionOptions: SectionFieldOption[] = [
  { value: "center", label: "Tengah" },
  { value: "top", label: "Atas" },
  { value: "bottom", label: "Bawah" },
  { value: "left", label: "Kiri" },
  { value: "right", label: "Kanan" },
];

const heroFields: SectionField[] = [
  /* Konten utama */
  { group: "Konten utama", name: "eyebrow", label: "Eyebrow", type: "text" },
  { group: "Konten utama", name: "title", label: "Judul utama", type: "text" },
  { group: "Konten utama", name: "highlight", label: "Kata kunci sorotan", type: "text" },
  { group: "Konten utama", name: "description", label: "Deskripsi", type: "textarea" },
  {
    group: "Konten utama",
    name: "label",
    label: "Label organisasi di kartu gambar",
    type: "text",
    placeholder: "Kosongkan untuk memakai nama organisasi",
  },

  /* Tombol aksi */
  { group: "Tombol CTA", name: "primaryCta.label", label: "Tombol utama — label", type: "text" },
  { group: "Tombol CTA", name: "primaryCta.href", label: "Tombol utama — tautan", type: "text" },
  {
    group: "Tombol CTA",
    name: "secondaryCta.label",
    label: "Tombol kedua — label",
    type: "text",
  },
  { group: "Tombol CTA", name: "secondaryCta.href", label: "Tombol kedua — tautan", type: "text" },

  /* Label & badge */
  {
    group: "Label & badge",
    name: "badgeText",
    label: "Teks badge periode",
    type: "text",
    placeholder: "Kosongkan untuk memakai periode organisasi",
  },

  /* Gambar */
  { group: "Gambar & latar", name: "background", label: "Gambar latar", type: "image" },
  {
    group: "Gambar & latar",
    name: "image",
    label: "Gambar utama",
    type: "image",
    publicIdField: "imagePublicId",
  },
  { group: "Gambar & latar", name: "imageAlt", label: "Alt gambar utama", type: "text" },
  {
    group: "Gambar & latar",
    name: "backgroundPosition",
    label: "Fokus gambar latar",
    type: "select",
    options: heroBackgroundPositionOptions,
  },
  {
    group: "Gambar & latar",
    name: "backgroundOverlay",
    label: "Kegelapan latar (%)",
    type: "number",
    min: 0,
    max: 90,
    step: 5,
  },
  {
    group: "Gambar & latar",
    name: "imageOverlay",
    label: "Kegelapan gambar utama (%)",
    type: "number",
    min: 0,
    max: 90,
    step: 5,
  },
  {
    group: "Gambar & latar",
    name: "mediaLabel",
    label: "Label pada kartu gambar",
    type: "text",
    placeholder: "Kosongkan untuk memakai nama organisasi",
  },
  {
    group: "Gambar & latar",
    name: "mediaTitle",
    label: "Judul pada kartu gambar",
    type: "text",
    placeholder: "Kosongkan untuk memakai tagline",
  },

  /* Statistik */
  {
    group: "Statistik",
    name: "stats",
    label: "Statistik anggota aktif (satu per baris)",
    type: "list",
    placeholder: "120|+|Anggota Aktif\n12||Program Kerja",
    help: 'Format: "nilai|sufiks|label". Sufiks boleh dikosongkan, mis. "12||Program Kerja".',
  },

  /* Kartu portofolio */
  {
    group: "Kartu portofolio",
    name: "portfolioLabel",
    label: "Judul kartu portofolio",
    type: "text",
    placeholder: "Simulasi Portofolio",
  },
  {
    group: "Kartu portofolio",
    name: "portfolioRows",
    label: "Baris kartu portofolio (satu per baris)",
    type: "list",
    placeholder: "BBCA|+2,4%\nIHSG|+0,8%",
    help: 'Format: "TICKER|nilai".',
  },

  /* Kartu kelas */
  {
    group: "Kartu kelas & workshop",
    name: "workshopEyebrow",
    label: "Label kartu kelas",
    type: "text",
    placeholder: "Kelas & Workshop",
  },
  {
    group: "Kartu kelas & workshop",
    name: "workshopTitle",
    label: "Judul kartu kelas",
    type: "text",
    placeholder: "Rutin tiap semester",
  },

  /* Badge tahun */
  {
    group: "Badge tahun",
    name: "yearBadgeText",
    label: "Teks badge tahun",
    type: "text",
    placeholder: "Sejak 2025",
  },

  /* Visibilitas elemen */
  { group: "Visibilitas elemen", name: "showEyebrow", label: "Tampilkan eyebrow", type: "boolean" },
  {
    group: "Visibilitas elemen",
    name: "showBadgeDot",
    label: "Tampilkan titik animasi",
    type: "boolean",
  },
  {
    group: "Visibilitas elemen",
    name: "showBadge",
    label: "Tampilkan badge periode",
    type: "boolean",
  },
  { group: "Visibilitas elemen", name: "showTitle", label: "Tampilkan judul", type: "boolean" },
  {
    group: "Visibilitas elemen",
    name: "showDescription",
    label: "Tampilkan deskripsi",
    type: "boolean",
  },
  {
    group: "Visibilitas elemen",
    name: "showPrimaryCta",
    label: "Tampilkan tombol utama",
    type: "boolean",
  },
  {
    group: "Visibilitas elemen",
    name: "showSecondaryCta",
    label: "Tampilkan tombol kedua",
    type: "boolean",
  },
  { group: "Visibilitas elemen", name: "showStats", label: "Tampilkan statistik", type: "boolean" },
  {
    group: "Visibilitas elemen",
    name: "showPortfolioCard",
    label: "Tampilkan kartu portofolio",
    type: "boolean",
  },
  {
    group: "Visibilitas elemen",
    name: "showWorkshopCard",
    label: "Tampilkan kartu kelas",
    type: "boolean",
  },
  {
    group: "Visibilitas elemen",
    name: "showYearBadge",
    label: "Tampilkan badge tahun",
    type: "boolean",
  },
  {
    group: "Visibilitas elemen",
    name: "showMediaLabel",
    label: "Tampilkan label pada gambar",
    type: "boolean",
  },
  {
    group: "Visibilitas elemen",
    name: "showMediaIcon",
    label: "Tampilkan ikon pada gambar",
    type: "boolean",
  },
  { group: "Elemen dekoratif", name: "showGrid", label: "Tampilkan pola grid", type: "boolean" },
  {
    group: "Elemen dekoratif",
    name: "showGlows",
    label: "Tampilkan cahaya dekoratif",
    type: "boolean",
  },
];

const heroDefaults: Record<string, unknown> = {
  eyebrow: "KSPM UNIPI",
  title: "Seksi hero baru",
  highlight: "",
  description: "Deskripsi hero baru yang dapat diubah dari dashboard.",
  label: "KSPM UNIPI",
  background: "/images/banners/hero-bg.jpg",
  image: "/images/banners/hero-students.jpg",
  imagePublicId: "",
  imageAlt: "Mahasiswa KSPM UNIPI",
  primaryCta: { label: "Pelajari", href: "/tentang" },
  secondaryCta: { label: "Bergabung", href: "/bergabung" },
  badgeText: "",
  backgroundPosition: "center",
  backgroundOverlay: 0,
  imageOverlay: 0,
  mediaLabel: "",
  mediaTitle: "",
  stats: ["120|+|Anggota Aktif", "12||Program Kerja", "8||Tahun Berdiri"],
  portfolioLabel: "Simulasi Portofolio",
  portfolioRows: ["BBCA|+2,4%", "IHSG|+0,8%", "TLKM|+1,3%"],
  workshopEyebrow: "Kelas & Workshop",
  workshopTitle: "Rutin tiap semester",
  yearBadgeText: "Sejak 2025",
  showEyebrow: true,
  showBadge: true,
  showBadgeDot: true,
  showTitle: true,
  showDescription: true,
  showPrimaryCta: true,
  showSecondaryCta: true,
  showStats: true,
  showPortfolioCard: true,
  showWorkshopCard: true,
  showYearBadge: true,
  showMediaLabel: true,
  showMediaIcon: true,
  showGrid: true,
  showGlows: true,
};

const sectionMetaList: SectionMeta[] = [
  {
    type: "hero",
    label: "Hero",
    description:
      "Bagian pembuka: gambar latar, gambar utama, judul, tombol CTA, statistik, kartu mengambang, dan badge tahun.",
    fields: heroFields,
    defaults: heroDefaults,
  },
  {
    type: "ticker",
    label: "Ticker",
    description: "Baris berjalan berisi daftar informasi singkat.",
    fields: [
      { name: "label", label: "Label ticker", type: "text" },
      {
        name: "items",
        label: "Item (satu per baris)",
        type: "list",
        placeholder: "Pasar modal naik\nIHSG menguat",
      },
    ],
    defaults: { label: "Info", items: ["Item pertama"] },
  },
  {
    type: "about",
    label: "Tentang",
    description: "Pengantar seksi tentang organisasi.",
    fields: introFields,
    defaults: introDefaults("Tentang seksi", "Tentang"),
  },
  {
    type: "programs",
    label: "Program kerja",
    description: "Pengantar seksi program kerja.",
    fields: introFields,
    defaults: introDefaults("Program kerja seksi", "Program"),
  },
  {
    type: "leadership",
    label: "Pengurus",
    description:
      "Pengantar seksi pengurus. Daftar dan jumlah kartu mengikuti periode aktif yang diatur di menu Periode Kepengurusan.",
    fields: leadershipHomeFields,
    defaults: {
      eyebrow: "KEPENGURUSAN KSPM UNIPI",
      title: "Orang-orang di balik KSPM UNIPI.",
      highlight: "KSPM UNIPI",
      subtitle: "",
      description:
        "Tim yang berdedikasi untuk menghadirkan program edukasi pasar modal yang relevan, inklusif, dan berdampak bagi mahasiswa.",
      badgeLabel: "PERIODE AKTIF",
      previewCount: 4,
      buttonLabel: "Lihat Semua Pengurus",
      buttonHref: "/pengurus",
    },
  },
  {
    type: "events",
    label: "Kegiatan",
    description: "Pengantar seksi kegiatan.",
    fields: introFields,
    defaults: introDefaults("Kegiatan seksi", "Kegiatan"),
  },
  {
    type: "gallery",
    label: "Galeri",
    description: "Pengantar seksi galeri.",
    fields: introFields,
    defaults: introDefaults("Galeri seksi", "Galeri"),
  },
  {
    type: "articles",
    label: "Artikel",
    description: "Pengantar seksi artikel.",
    fields: introFields,
    defaults: introDefaults("Artikel seksi", "Artikel"),
  },
  {
    type: "testimonials",
    label: "Testimoni",
    description: "Pengantar seksi testimoni.",
    fields: introFields,
    defaults: introDefaults("Testimoni seksi", "Testimoni"),
  },
  {
    type: "cta",
    label: "Ajakan bergabung",
    description: "Bagian ajakan dengan tautan WhatsApp.",
    fields: [
      { name: "eyebrow", label: "Eyebrow", type: "text" },
      { name: "title", label: "Judul", type: "text" },
      { name: "highlight", label: "Kata kunci sorotan", type: "text" },
      { name: "description", label: "Deskripsi", type: "textarea" },
      { name: "whatsappMessage", label: "Pesan WhatsApp", type: "textarea" },
    ],
    defaults: {
      eyebrow: "Bergabung",
      title: "Bergabung bersama kami",
      highlight: "",
      description: "Deskripsi ajakan bergabung yang dapat diubah dari dashboard.",
      whatsappMessage: "Halo KSPM UNIPI, saya ingin bertanya tentang keanggotaan.",
    },
  },
];

export function getSectionMeta(type: string): SectionMeta | undefined {
  return sectionMetaList.find((meta) => meta.type === type);
}

export function getSectionLabel(type: string): string {
  return getSectionMeta(type)?.label ?? type;
}

export function sectionTypeOptions(): { value: string; label: string }[] {
  return sectionMetaList.map((meta) => ({ value: meta.type, label: meta.label }));
}
