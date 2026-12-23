/** Site-wide content. Everything marked PENDING must be replaced with official CCS data. */
export const SITE = {
  shortName: "CCS",
  fullName: "Computer Club SMAN 3 Kotabumi",
  school: "SMAN 3 Kotabumi",
  tagline: "Technology & Creativity",
} as const;

export const NAV = [
  { to: "/", label: "Beranda" },
  { to: "/about", label: "Tentang" },
  { to: "/divisions", label: "Divisi" },
  { to: "/programs", label: "Program" },
  { to: "/creations", label: "Karya" },
  { to: "/news", label: "Berita" },
  { to: "/gallery", label: "Galeri" },
  { to: "/members", label: "Struktur Organisasi" },
] as const;

/** PENDING: no social links, contact details or address have been supplied. Keep null until official. */
export const PENDING_CONTACT = {
  socials: [
    { label: "Media sosial 1", url: null },
    { label: "Media sosial 2", url: null },
    { label: "Media sosial 3", url: null },
  ],
  email: null,
  whatsapp: null,
  address: null,
} as const;

/** Approved benefit themes for joining CCS. */
export const JOIN_BENEFITS = [
  {
    title: "Kembangkan skill teknologi",
    text: "Asah kemampuan teknologi selangkah demi selangkah bersama teman-teman klub.",
  },
  {
    title: "Bangun portofolio",
    text: "Kumpulkan karya yang bisa kamu tunjukkan dan banggakan.",
  },
  {
    title: "Berkolaborasi",
    text: "Kerjakan ide bersama anggota lain, lintas minat dan kemampuan.",
  },
  {
    title: "Jelajahi Coding & Graphic Design",
    text: "Kenali dua bidang utama CCS dan temukan minat yang paling cocok untukmu.",
  },
] as const;

/** Approved activity categories. Event names, dates and photos are pending. */
export const ACTIVITY_CATEGORIES = [
  { id: "latihan", label: "Latihan & pembelajaran divisi" },
  { id: "kolaborasi", label: "Proyek kolaborasi" },
  { id: "showcase", label: "Showcase karya" },
  { id: "eksternal", label: "Kunjungan & kegiatan eksternal" },
] as const;
