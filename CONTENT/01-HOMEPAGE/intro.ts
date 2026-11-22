/**
 * OPENING INTRO ANIMATION
 *
 * Tampilan pembuka singkat saat website pertama kali dibuka.
 * Intro hanya berupa lapisan (overlay) di atas homepage, tidak mengubah
 * tata letak, ukuran, atau posisi konten apa pun di halaman.
 *
 * Logo:
 * - Lambang asli KSPM UNIPI tanpa latar putih:
 *   public/images/logo/kspm-unipi-original.png
 * - fallbackLogo hanya dipakai bila file tersebut gagal dimuat.
 */
export interface IntroConfig {
  /** false = intro tidak pernah tampil. */
  enabled: boolean;
  /** Total durasi tampil intro (milidetik). */
  duration: number;
  /** Path logo resmi KSPM UNIPI. */
  logo: string;
  /** Dipakai otomatis bila file logo resmi belum tersedia. */
  fallbackLogo: string;
  logoAlt: string;
  eyebrow: string;
  title: string;
  /** Potongan judul yang diberi warna emas. */
  highlight: string;
  tagline: string;
  signature: string;
  skipLabel: string;
  /** True = intro tampil di setiap reload halaman. */
  playOnEveryLoad: boolean;
}

export const intro: IntroConfig = {
  enabled: true,
  duration: 8000,
  logo: "/images/logo/kspm-unipi-original.png",
  fallbackLogo:
    "https://res.cloudinary.com/xcn40inl/image/upload/v1795336030/tentang/logo-kspm-hd-mwrkpumrqxkf.jpg",
  logoAlt: "Logo resmi KSPM UNIPI",
  eyebrow: "Kelompok Studi Pasar Modal",
  title: "KSPM UNIPI",
  highlight: "UNIPI",
  tagline: "Berani Investasi, Berani Sukses.",
  signature: "Universitas Insan Pembangunan Indonesia",
  skipLabel: "Lewati Intro",
  playOnEveryLoad: false,
};
