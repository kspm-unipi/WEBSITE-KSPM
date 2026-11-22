export type FieldType =
  | "text"
  | "textarea"
  | "markdown"
  | "number"
  | "date"
  | "boolean"
  | "select"
  | "image"
  | "tags"
  | "repeater"
  | "nav"
  | "json";

export interface RepeaterFieldDef {
  name: string;
  label: string;
  type: "text" | "textarea" | "image" | "number" | "boolean";
  placeholder?: string;
  required?: boolean;
}

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  help?: string;
  placeholder?: string;
  options?: { value: string; label: string }[];
  datalist?: string[];
  min?: number;
  max?: number;
  rows?: number;
  slugFrom?: string;
  repeater?: {
    fields: RepeaterFieldDef[];
    addLabel?: string;
    emptyText?: string;
  };
  span?: 1 | 2;
  readOnly?: boolean;
  hidden?: boolean;
  imageFit?: "cover" | "contain";
  publicIdField?: string;
}

export interface ContentModuleMeta {
  key: string;
  label: string;
  singular: string;
  description: string;
  entityType: string;
  listHref: string;
  titleField: string;
  slugField?: string;
  hasSeo: boolean;
  categoryField?: string;
  fields: FieldDef[];
  createDefaults: Record<string, unknown>;
  publicPath?: (doc: Record<string, unknown>) => string;
  listHint?: string;
}

const today = () => new Date().toISOString().slice(0, 10);

const seoFields: FieldDef[] = [
  {
    name: "seo.title",
    label: "Judul SEO",
    type: "text",
    help: "Kosongkan untuk memakai judul konten. Idealnya 50–60 karakter.",
    span: 2,
  },
  {
    name: "seo.description",
    label: "Meta description",
    type: "textarea",
    rows: 3,
    help: "Ringkasan untuk hasil pencarian. Idealnya 120–160 karakter.",
    span: 2,
  },
  { name: "seo.image", label: "Gambar berbagi (OG)", type: "image", span: 2 },
  {
    name: "seo.noIndex",
    label: "Sembunyikan dari mesin pencari",
    type: "boolean",
    help: "Aktifkan hanya untuk konten internal. Halaman draft otomatis tidak diindeks.",
  },
];

const articleCategories = ["Edukasi", "Strategi", "Syariah", "Analisis", "Opini"];
const eventCategories = ["Edukasi", "Kompetisi", "Rekrutmen", "Seminar", "Workshop"];
const programCategories = ["Edukasi", "Kompetisi", "Kunjungan", "Seminar", "Internal"];
const divisions = [
  "Inti",
  "Edukasi & Riset",
  "Hubungan Eksternal",
  "Media & Informasi",
  "Pengembangan Anggota",
];
const albums = ["Edukasi", "Internal", "Kompetisi", "Kunjungan", "Seminar"];
const partnerCategories = [
  { value: "kolaborasi", label: "Kolaborasi" },
  { value: "sponsorship", label: "Sponsorship" },
  { value: "mitra-institusi", label: "Mitra Institusi" },
];

export const contentModules: ContentModuleMeta[] = [
  {
    key: "artikel",
    label: "Artikel",
    singular: "Artikel",
    description: "Tulisan, analisis, dan kabar terbaru KSPM UNIPI.",
    entityType: "article",
    listHref: "/admin/artikel",
    titleField: "title",
    slugField: "slug",
    hasSeo: true,
    categoryField: "category",
    publicPath: (doc) => `/artikel/${String(doc.slug ?? "")}`,
    createDefaults: {
      title: "",
      slug: "",
      category: "Edukasi",
      thumbnail: "",
      date: today(),
      excerpt: "",
      author: "",
      authorRole: "",
      readMinutes: 5,
      content: "",
      tags: [],
      featured: false,
      seo: { title: "", description: "", image: "", noIndex: false },
    },
    fields: [
      { name: "title", label: "Judul artikel", type: "text", required: true, span: 2 },
      { name: "slug", label: "Slug URL", type: "text", required: true, slugFrom: "title", help: "Alamat publik: /artikel/<slug>" },
      { name: "category", label: "Kategori", type: "text", required: true, datalist: articleCategories },
      { name: "tags", label: "Tag", type: "tags", span: 2, help: "Satu tag per baris. Daftar tag juga dapat dikelola di menu Tag." },
      { name: "date", label: "Tanggal terbit", type: "date", required: true },
      { name: "thumbnail", label: "Thumbnail", type: "image", required: true, span: 2 },
      { name: "excerpt", label: "Ringkasan", type: "textarea", required: true, rows: 3, span: 2 },
      { name: "author", label: "Penulis", type: "text", required: true },
      { name: "authorRole", label: "Jabatan penulis", type: "text" },
      { name: "readMinutes", label: "Estimasi baca (menit)", type: "number", required: true, min: 1, max: 120 },
      { name: "featured", label: "Tampilkan sebagai unggulan", type: "boolean" },
      { name: "content", label: "Isi artikel (Markdown)", type: "markdown", required: true, span: 2, rows: 18 },
      ...seoFields,
    ],
  },
  {
    key: "kategori",
    label: "Kategori",
    singular: "Kategori",
    description: "Kategori artikel yang tampil sebagai filter di halaman publik.",
    entityType: "category",
    listHref: "/admin/kategori",
    titleField: "name",
    slugField: "slug",
    hasSeo: false,
    publicPath: () => "/artikel",
    createDefaults: {
      name: "",
      slug: "",
      description: "",
      order: 0,
    },
    fields: [
      { name: "name", label: "Nama kategori", type: "text", required: true, span: 2 },
      { name: "slug", label: "Slug", type: "text", required: true, slugFrom: "name" },
      { name: "order", label: "Urutan tampil", type: "number", min: 0 },
      { name: "description", label: "Deskripsi", type: "textarea", rows: 3, span: 2 },
    ],
  },
  {
    key: "tag",
    label: "Tag",
    singular: "Tag",
    description: "Label topik untuk artikel dan filter pencarian publik.",
    entityType: "tag",
    listHref: "/admin/tag",
    titleField: "name",
    slugField: "slug",
    hasSeo: false,
    publicPath: () => "/artikel",
    createDefaults: {
      name: "",
      slug: "",
      description: "",
      order: 0,
    },
    fields: [
      { name: "name", label: "Nama tag", type: "text", required: true, span: 2 },
      { name: "slug", label: "Slug", type: "text", required: true, slugFrom: "name" },
      { name: "order", label: "Urutan tampil", type: "number", min: 0 },
      { name: "description", label: "Deskripsi", type: "textarea", rows: 3, span: 2 },
    ],
  },
  {
    key: "kegiatan",
    label: "Kegiatan",
    singular: "Kegiatan",
    description: "Agenda, seminar, dan dokumentasi kegiatan organisasi.",
    entityType: "event",
    listHref: "/admin/kegiatan",
    titleField: "title",
    slugField: "slug",
    hasSeo: true,
    categoryField: "category",
    publicPath: (doc) => `/kegiatan/${String(doc.slug ?? "")}`,
    createDefaults: {
      title: "",
      slug: "",
      category: "Edukasi",
      description: "",
      content: [],
      poster: "",
      date: today(),
      time: "",
      location: "",
      registrationStatus: "open",
      statusLabel: "Pendaftaran dibuka",
      registrationNote: "",
      quota: "",
      agenda: [],
      featured: false,
      order: 0,
      seo: { title: "", description: "", image: "", noIndex: false },
    },
    fields: [
      { name: "title", label: "Nama kegiatan", type: "text", required: true, span: 2 },
      { name: "slug", label: "Slug URL", type: "text", required: true, slugFrom: "title", help: "Alamat publik: /kegiatan/<slug>" },
      { name: "category", label: "Kategori", type: "text", required: true, datalist: eventCategories },
      { name: "date", label: "Tanggal", type: "date", required: true },
      { name: "time", label: "Waktu", type: "text", required: true, placeholder: "08.00 – 12.00 WIB" },
      { name: "location", label: "Lokasi", type: "text", required: true, span: 2 },
      { name: "poster", label: "Poster kegiatan", type: "image", required: true, span: 2 },
      { name: "description", label: "Ringkasan", type: "textarea", required: true, rows: 3, span: 2 },
      { name: "content", label: "Paragraf deskripsi", type: "tags", help: "Satu paragraf per baris.", span: 2 },
      {
        name: "registrationStatus",
        label: "Status pendaftaran",
        type: "select",
        required: true,
        options: [
          { value: "open", label: "Dibuka" },
          { value: "closing-soon", label: "Segera ditutup" },
          { value: "closed", label: "Ditutup" },
          { value: "completed", label: "Selesai" },
        ],
      },
      { name: "statusLabel", label: "Label status", type: "text", required: true, placeholder: "Pendaftaran dibuka" },
      { name: "quota", label: "Kuota", type: "text", placeholder: "50 peserta" },
      { name: "whatsapp", label: "WhatsApp narahubung", type: "text", placeholder: "62812xxxxxxx" },
      { name: "registrationNote", label: "Catatan pendaftaran", type: "textarea", rows: 2, span: 2 },
      {
        name: "agenda",
        label: "Susunan acara",
        type: "repeater",
        span: 2,
        repeater: {
          fields: [
            { name: "time", label: "Waktu", type: "text", placeholder: "08.00" },
            { name: "title", label: "Kegiatan", type: "text" },
          ],
          addLabel: "Tambah agenda",
          emptyText: "Belum ada susunan acara.",
        },
      },
      { name: "featured", label: "Tampilkan sebagai unggulan", type: "boolean" },
      { name: "order", label: "Urutan", type: "number", min: 0 },
      ...seoFields,
    ],
  },
  {
    key: "program-kerja",
    label: "Program kerja",
    singular: "Program kerja",
    description: "Program unggulan dan agenda kerja pengurus.",
    entityType: "program",
    listHref: "/admin/program-kerja",
    titleField: "title",
    slugField: "slug",
    hasSeo: true,
    categoryField: "category",
    publicPath: () => "/program-kerja",
    createDefaults: {
      title: "",
      slug: "",
      description: "",
      longDescription: "",
      image: "",
      category: "Edukasi",
      visible: true,
      order: 0,
      highlights: [],
      schedule: "",
      seo: { title: "", description: "", image: "", noIndex: false },
    },
    fields: [
      { name: "title", label: "Nama program", type: "text", required: true, span: 2 },
      { name: "slug", label: "Slug", type: "text", required: true, slugFrom: "title" },
      { name: "category", label: "Kategori", type: "text", required: true, datalist: programCategories },
      { name: "description", label: "Ringkasan", type: "textarea", required: true, rows: 3, span: 2 },
      { name: "longDescription", label: "Deskripsi lengkap", type: "markdown", required: true, rows: 10, span: 2 },
      { name: "image", label: "Gambar program", type: "image", required: true, span: 2 },
      { name: "schedule", label: "Jadwal", type: "text", required: true, placeholder: "Setiap Sabtu" },
      { name: "order", label: "Urutan", type: "number", min: 0 },
      { name: "highlights", label: "Poin unggulan", type: "tags", span: 2, help: "Satu poin per baris." },
      { name: "visible", label: "Tampilkan di halaman publik", type: "boolean" },
      ...seoFields,
    ],
  },
  {
    key: "pengurus",
    label: "Pengurus",
    singular: "Pengurus",
    description: "Struktur kepengurusan dan profil anggota.",
    entityType: "leadership",
    listHref: "/admin/pengurus",
    titleField: "name",
    slugField: "slug",
    hasSeo: true,
    categoryField: "division",
    publicPath: () => "/pengurus",
    createDefaults: {
      name: "",
      slug: "",
      role: "",
      division: "Inti",
      photo: "",
      period: "",
      order: 0,
      bio: "",
      instagram: "",
      seo: { title: "", description: "", image: "", noIndex: false },
    },
    fields: [
      { name: "name", label: "Nama lengkap", type: "text", required: true, span: 2 },
      { name: "slug", label: "Slug", type: "text", required: true, slugFrom: "name" },
      { name: "role", label: "Jabatan", type: "text", required: true },
      { name: "division", label: "Divisi", type: "text", required: true, datalist: divisions },
      { name: "period", label: "Periode", type: "select", required: true, help: "Daftar periode dikelola melalui menu Periode Kepengurusan." },
      { name: "order", label: "Urutan tampil", type: "number", min: 0 },
      { name: "photo", label: "Foto profil", type: "image", required: true, span: 2 },
      { name: "instagram", label: "Instagram", type: "text", placeholder: "https://instagram.com/..." },
      { name: "bio", label: "Biografi singkat", type: "textarea", required: true, rows: 4, span: 2 },
      ...seoFields,
    ],
  },
  {
    key: "galeri",
    label: "Galeri",
    singular: "Album galeri",
    description: "Album dokumentasi kegiatan dalam bentuk galeri foto.",
    entityType: "gallery",
    listHref: "/admin/galeri",
    titleField: "title",
    slugField: "slug",
    hasSeo: true,
    categoryField: "album",
    publicPath: () => "/galeri",
    createDefaults: {
      title: "",
      slug: "",
      album: "Edukasi",
      date: today(),
      cover: "",
      description: "",
      images: [],
      order: 0,
      seo: { title: "", description: "", image: "", noIndex: false },
    },
    fields: [
      { name: "title", label: "Judul album", type: "text", required: true, span: 2 },
      { name: "slug", label: "Slug", type: "text", required: true, slugFrom: "title" },
      { name: "album", label: "Album", type: "text", required: true, datalist: albums },
      { name: "date", label: "Tanggal", type: "date", required: true },
      { name: "order", label: "Urutan", type: "number", min: 0 },
      { name: "cover", label: "Foto sampul", type: "image", required: true, span: 2 },
      { name: "description", label: "Deskripsi", type: "textarea", required: true, rows: 3, span: 2 },
      {
        name: "images",
        label: "Foto dalam album",
        type: "repeater",
        span: 2,
        repeater: {
          fields: [
            { name: "src", label: "Gambar", type: "image", required: true },
            { name: "alt", label: "Teks alternatif", type: "text", required: true },
            { name: "caption", label: "Keterangan", type: "text" },
          ],
          addLabel: "Tambah foto",
          emptyText: "Belum ada foto. Tambahkan minimal satu foto.",
        },
      },
      ...seoFields,
    ],
  },
  {
    key: "testimoni",
    label: "Testimoni",
    singular: "Testimoni",
    description: "Kesan dan pengalaman anggota serta mitra.",
    entityType: "testimonial",
    listHref: "/admin/testimoni",
    titleField: "name",
    slugField: "slug",
    hasSeo: true,
    publicPath: () => "/",
    createDefaults: {
      quote: "",
      name: "",
      slug: "",
      role: "",
      year: "",
      order: 0,
      seo: { title: "", description: "", image: "", noIndex: false },
    },
    fields: [
      { name: "name", label: "Nama", type: "text", required: true, span: 2 },
      { name: "slug", label: "Slug", type: "text", required: true, slugFrom: "name" },
      { name: "role", label: "Jabatan / asal", type: "text", required: true },
      { name: "year", label: "Tahun", type: "text" },
      { name: "order", label: "Urutan", type: "number", min: 0 },
      { name: "quote", label: "Kutipan testimoni", type: "textarea", required: true, rows: 5, span: 2 },
      ...seoFields,
    ],
  },
  {
    key: "mitra",
    label: "Kolaborasi & Mitra",
    singular: "Mitra",
    description: "Logo dan profil kolaborasi, sponsorship, serta mitra institusi KSPM UNIPI.",
    entityType: "partner",
    listHref: "/admin/mitra",
    titleField: "name",
    slugField: "slug",
    hasSeo: false,
    categoryField: "category",
    publicPath: () => "/",
    createDefaults: {
      name: "",
      slug: "",
      description: "",
      websiteUrl: "",
      category: "kolaborasi",
      logo: "",
      logoPublicId: "",
      order: 0,
      active: true,
    },
    fields: [
      { name: "name", label: "Nama organisasi / perusahaan", type: "text", required: true, span: 2 },
      {
        name: "slug",
        label: "Slug internal",
        type: "text",
        required: true,
        slugFrom: "name",
        help: "Dipakai untuk identitas data, bukan alamat halaman.",
      },
      {
        name: "category",
        label: "Kategori",
        type: "select",
        required: true,
        options: partnerCategories,
      },
      {
        name: "websiteUrl",
        label: "Website resmi",
        type: "text",
        span: 2,
        placeholder: "https://contoh.com",
        help: "Opsional. Jika diisi, klik kartu mitra membuka website ini di tab baru.",
      },
      {
        name: "logo",
        label: "Logo mitra",
        type: "image",
        span: 2,
        imageFit: "contain",
        publicIdField: "logoPublicId",
        help: "PNG, JPG, SVG, atau WebP. Pratinjau tampil sebelum disimpan. Tanpa logo, nama mitra tetap ditampilkan.",
      },
      {
        name: "description",
        label: "Deskripsi singkat",
        type: "textarea",
        rows: 3,
        span: 2,
        help: "Opsional, maksimal 400 karakter.",
      },
      { name: "order", label: "Urutan tampil", type: "number", min: 0 },
      {
        name: "active",
        label: "Aktif",
        type: "boolean",
        help: "Hanya mitra aktif dan berstatus terbit yang tampil di website publik.",
      },
      { name: "logoPublicId", label: "Public ID logo", type: "text", hidden: true },
    ],
  },
  {
    key: "banner",
    label: "Banner",
    singular: "Banner",
    description: "Banner promosi untuk hero, homepage, atau halaman tertentu.",
    entityType: "banner",
    listHref: "/admin/banner",
    titleField: "title",
    hasSeo: true,
    publicPath: () => "/",
    createDefaults: {
      title: "",
      image: "",
      mobileImage: "",
      link: "",
      placement: "homepage",
      pageSlug: "",
      startDate: "",
      endDate: "",
      order: 0,
      active: true,
      seo: { title: "", description: "", image: "", noIndex: false },
    },
    fields: [
      { name: "title", label: "Judul banner", type: "text", required: true, span: 2 },
      {
        name: "placement",
        label: "Penempatan",
        type: "select",
        required: true,
        options: [
          { value: "hero", label: "Hero" },
          { value: "homepage", label: "Homepage" },
          { value: "global", label: "Global" },
          { value: "page", label: "Halaman tertentu" },
        ],
      },
      { name: "pageSlug", label: "Slug halaman", type: "text", placeholder: "tentang" },
      { name: "image", label: "Gambar banner", type: "image", required: true, span: 2 },
      { name: "mobileImage", label: "Gambar versi mobile", type: "image", span: 2 },
      { name: "link", label: "Tautan", type: "text", placeholder: "/bergabung" },
      { name: "order", label: "Urutan", type: "number", min: 0 },
      { name: "startDate", label: "Mulai tayang", type: "date" },
      { name: "endDate", label: "Selesai tayang", type: "date" },
      {
        name: "active",
        label: "Aktif",
        type: "boolean",
        help: "Banner hanya tampil jika aktif, berstatus terbit, dan dalam rentang tanggal.",
      },
      ...seoFields,
    ],
  },
  {
    key: "halaman",
    label: "Halaman",
    singular: "Halaman",
    description: "Halaman publik situs dan metadata SEO-nya.",
    entityType: "page",
    listHref: "/admin/halaman",
    titleField: "title",
    slugField: "slug",
    hasSeo: true,
    publicPath: (doc) => String(doc.route ?? "/"),
    createDefaults: {
      title: "",
      slug: "",
      route: "/",
      description: "",
      content: {},
      order: 0,
      seo: { title: "", description: "", image: "", noIndex: false },
    },
    fields: [
      { name: "title", label: "Judul halaman", type: "text", required: true, span: 2 },
      { name: "slug", label: "Slug internal", type: "text", required: true, slugFrom: "title" },
      { name: "route", label: "Rute publik", type: "text", required: true, placeholder: "/tentang" },
      { name: "order", label: "Urutan menu", type: "number", min: 0 },
      { name: "description", label: "Deskripsi singkat", type: "textarea", rows: 3, span: 2 },
      {
        name: "content",
        label: "Konten halaman (JSON)",
        type: "json",
        span: 2,
        rows: 14,
        help: "Struktur konten terdaftar per slug. Editor konten visual tersedia di menu Halaman.",
      },
      ...seoFields,
    ],
  },
  {
    key: "navigasi",
    label: "Navigasi",
    singular: "Navigasi",
    description: "Menu utama dan tombol ajakan pada navbar situs.",
    entityType: "navigation",
    listHref: "/admin/navigasi",
    titleField: "key",
    hasSeo: false,
    createDefaults: {
      items: [
        { label: "Beranda", href: "/", visible: true, children: [] },
        { label: "Tentang", href: "/tentang", visible: true, children: [] },
        { label: "Pengurus", href: "/pengurus", visible: true, children: [] },
        { label: "Program", href: "/program-kerja", visible: true, children: [] },
        { label: "Kegiatan", href: "/kegiatan", visible: true, children: [] },
        { label: "Artikel", href: "/artikel", visible: true, children: [] },
        { label: "Galeri", href: "/galeri", visible: true, children: [] },
        { label: "Kontak", href: "/kontak", visible: true, children: [] },
      ],
      cta: { label: "Bergabung", href: "/bergabung", visible: true },
    },
    fields: [
      {
        name: "items",
        label: "Menu navigasi",
        type: "nav",
        span: 2,
        help: "Susun urutan menu dengan tombol panah. Menu induk dapat memiliki submenu.",
      },
      { name: "cta.label", label: "Label tombol", type: "text", required: true },
      { name: "cta.href", label: "Tautan tombol", type: "text", required: true },
      { name: "cta.visible", label: "Tampilkan tombol", type: "boolean" },
    ],
  },
];

export function getModuleMeta(key: string): ContentModuleMeta | undefined {
  return contentModules.find((module) => module.key === key);
}
