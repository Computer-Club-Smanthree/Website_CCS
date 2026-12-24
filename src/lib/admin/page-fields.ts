import type { DocField } from "@/components/admin/DocumentEditor";
import type { DivisionId } from "@/content/divisions";

import type { DocumentKey } from "./types";

const PENDING = "Menunggu materi resmi CCS — jangan diisi dengan teks karangan.";
const SEO = (group = "SEO"): DocField[] => [
  {
    key: "seo.title",
    label: "Judul SEO",
    group,
    hint: "Kosongkan untuk memakai judul bawaan situs.",
  },
  {
    key: "seo.description",
    label: "Deskripsi SEO",
    group,
    multiline: true,
    hint: "Ringkasan untuk mesin pencari.",
  },
];
const JOIN: DocField[] = [
  { key: "join.eyebrow", label: "Eyebrow CTA", group: "CTA Gabung" },
  { key: "join.heading", label: "Judul CTA", group: "CTA Gabung" },
  { key: "join.description", label: "Deskripsi CTA", group: "CTA Gabung", multiline: true },
  { key: "join.ctaLabel", label: "Label tombol CTA", group: "CTA Gabung" },
];

function divisionFields(): DocField[] {
  const fields: DocField[] = [
    { key: "name", label: "Nama divisi", group: "Profil" },
    { key: "tagline", label: "Tagline", group: "Profil" },
    { key: "intro", label: "Pengantar", group: "Profil", multiline: true },
    { key: "focus.eyebrow", label: "Eyebrow area fokus", group: "Area fokus" },
    { key: "focus.heading", label: "Judul area fokus", group: "Area fokus" },
    {
      key: "focus.description",
      label: "Deskripsi area fokus",
      group: "Area fokus",
      multiline: true,
    },
  ];
  for (let i = 0; i < 3; i += 1) {
    fields.push(
      {
        key: `focus.${i}.title`,
        label: `Area fokus ${i + 1} — judul`,
        group: `Area fokus ${i + 1}`,
        hint: "Judul yang disetujui — pertahankan ejaannya.",
      },
      {
        key: `focus.${i}.description`,
        label: `Area fokus ${i + 1} — penjelasan`,
        group: `Area fokus ${i + 1}`,
        multiline: true,
        hint: PENDING,
      },
      {
        key: `focus.${i}.skills`,
        label: `Area fokus ${i + 1} — contoh keterampilan`,
        group: `Area fokus ${i + 1}`,
        multiline: true,
        hint: PENDING,
      },
    );
  }
  fields.push(
    { key: "tools.eyebrow", label: "Eyebrow tools", group: "Tools & Software" },
    { key: "tools.heading", label: "Judul tools", group: "Tools & Software" },
    {
      key: "tools.description",
      label: "Deskripsi tools",
      group: "Tools & Software",
      multiline: true,
    },
  );
  for (let i = 0; i < 3; i += 1) {
    fields.push(
      {
        key: `tool.${i}.name`,
        label: `Tool ${i + 1} — nama`,
        group: "Tools & Software",
        hint: "Item tampilan yang disetujui, bukan klaim penggunaan rutin.",
      },
      {
        key: `tool.${i}.description`,
        label: `Tool ${i + 1} — deskripsi`,
        group: "Tools & Software",
        hint: PENDING,
      },
    );
  }
  fields.push(
    { key: "activities.eyebrow", label: "Eyebrow kegiatan", group: "Kegiatan & proses belajar" },
    { key: "activities.heading", label: "Judul kegiatan", group: "Kegiatan & proses belajar" },
    {
      key: "activities.description",
      label: "Deskripsi kegiatan",
      group: "Kegiatan & proses belajar",
      multiline: true,
    },
  );
  for (let i = 0; i < 5; i += 1) {
    fields.push({
      key: `activity.${i}`,
      label: `Aktivitas ${i + 1}`,
      group: "Kegiatan & proses belajar",
      hint: "Usulan untuk profil — belum dikonfirmasi sebagai program rutin.",
    });
  }
  fields.push(
    { key: "showcase.eyebrow", label: "Eyebrow showcase", group: "Showcase karya" },
    { key: "showcase.heading", label: "Judul showcase", group: "Showcase karya" },
    {
      key: "showcase.description",
      label: "Deskripsi showcase",
      group: "Showcase karya",
      multiline: true,
    },
    { key: "join.eyebrow", label: "Eyebrow CTA", group: "CTA Gabung" },
    { key: "join.heading", label: "Judul CTA", group: "CTA Gabung" },
    { key: "join.text", label: "Deskripsi CTA", group: "CTA Gabung", multiline: true },
    { key: "join.ctaLabel", label: "Label tombol CTA", group: "CTA Gabung" },
    ...SEO(),
  );
  return fields;
}

export interface PageEditorConfig {
  title: string;
  description: string;
  fields: readonly DocField[];
}

export const PAGE_EDITORS: Partial<Record<DocumentKey, PageEditorConfig>> = {
  "page-home": {
    title: "Beranda",
    description:
      "Salinan halaman Beranda. Hero illustration tetap diatur kode; yang diedit hanya teksnya.",
    fields: [
      { key: "hero.eyebrow", label: "Hero — eyebrow", group: "Hero" },
      { key: "hero.title", label: "Hero — judul utama", group: "Hero" },
      {
        key: "hero.titleAccent1",
        label: "Hero — kata aksen 1",
        group: "Hero",
        hint: "Kata berwarna emas pertama (default: kode).",
      },
      {
        key: "hero.titleConjunction",
        label: "Hero — kata penghubung",
        group: "Hero",
        hint: "Default: dan.",
      },
      {
        key: "hero.titleAccent2",
        label: "Hero — kata aksen 2",
        group: "Hero",
        hint: "Kata berwarna emas kedua (default: karya visual).",
      },
      { key: "hero.description", label: "Hero — deskripsi", group: "Hero", multiline: true },
      { key: "hero.ctaPrimary", label: "Hero — label tombol utama", group: "Hero" },
      { key: "hero.ctaSecondary", label: "Hero — label tombol kedua", group: "Hero" },
      { key: "divisions.eyebrow", label: "Eyebrow divisi", group: "Divisi" },
      { key: "divisions.heading", label: "Judul divisi", group: "Divisi" },
      { key: "divisions.description", label: "Deskripsi divisi", group: "Divisi", multiline: true },
      {
        key: "divisions.card.coding.text",
        label: "Kartu Coding — pengantar",
        group: "Divisi",
        multiline: true,
      },
      {
        key: "divisions.card.coding.ctaLabel",
        label: "Kartu Coding — label tombol",
        group: "Divisi",
      },
      {
        key: "divisions.card.graphic-design.text",
        label: "Kartu Graphic Design — pengantar",
        group: "Divisi",
        multiline: true,
      },
      {
        key: "divisions.card.graphic-design.ctaLabel",
        label: "Kartu Graphic Design — label tombol",
        group: "Divisi",
      },
      {
        key: "featuredCreations.eyebrow",
        label: "Eyebrow karya unggulan",
        group: "Karya unggulan",
      },
      { key: "featuredCreations.heading", label: "Judul karya unggulan", group: "Karya unggulan" },
      {
        key: "featuredCreations.description",
        label: "Deskripsi karya unggulan",
        group: "Karya unggulan",
        multiline: true,
      },
      {
        key: "featuredCreations.featuredId",
        label: "ID karya unggulan global",
        group: "Karya unggulan",
        hint: "Salin ID dari modul Karya & Proyek. Harus sudah diterbitkan.",
      },
      {
        key: "featuredCreations.supportingIds",
        label: "ID karya pendukung",
        group: "Karya unggulan",
        multiline: true,
        hint: "Satu ID per baris, urut sesuai tampilan.",
      },
      { key: "activities.eyebrow", label: "Eyebrow kegiatan", group: "Kegiatan" },
      { key: "activities.heading", label: "Judul kegiatan", group: "Kegiatan" },
      {
        key: "activities.description",
        label: "Deskripsi kegiatan",
        group: "Kegiatan",
        multiline: true,
      },
      { key: "about.eyebrow", label: "Eyebrow tentang", group: "Tentang CCS" },
      { key: "about.heading", label: "Judul tentang", group: "Tentang CCS" },
      {
        key: "about.description",
        label: "Deskripsi tentang",
        group: "Tentang CCS",
        multiline: true,
      },
      { key: "about.ctaLabel", label: "Label tombol tentang", group: "Tentang CCS" },
      { key: "join.eyebrow", label: "Eyebrow CTA", group: "Gabung CCS" },
      { key: "join.heading", label: "Judul CTA", group: "Gabung CCS" },
      { key: "join.description", label: "Deskripsi CTA", group: "Gabung CCS", multiline: true },
      { key: "join.ctaLabel", label: "Label tombol daftar", group: "Gabung CCS" },
      { key: "join.quizCtaLabel", label: "Label tombol kuis", group: "Gabung CCS" },
      {
        key: "join.benefits",
        label: "Manfaat bergabung",
        group: "Gabung CCS",
        type: "items",
        hint: "Berlaku untuk halaman Beranda saja; halaman Rekrutmen memakai teks kode sendiri.",
      },
      ...SEO(),
    ],
  },
  about: {
    title: "Tentang CCS",
    description: "Konten halaman Tentang CCS. Tidak ada bagian Sejarah.",
    fields: [
      { key: "hero.eyebrow", label: "Hero — eyebrow", group: "Hero" },
      { key: "hero.title", label: "Hero — judul", group: "Hero" },
      { key: "hero.description", label: "Hero — deskripsi", group: "Hero", multiline: true },
      { key: "identity.eyebrow", label: "Eyebrow identitas", group: "Identitas" },
      { key: "identity.heading", label: "Judul identitas", group: "Identitas" },
      {
        key: "identity",
        label: "Pengantar organisasi",
        group: "Identitas",
        multiline: true,
        hint: PENDING,
      },
      { key: "background.eyebrow", label: "Eyebrow latar belakang", group: "Latar belakang" },
      { key: "background.heading", label: "Judul latar belakang", group: "Latar belakang" },
      {
        key: "background",
        label: "Latar belakang",
        group: "Latar belakang",
        multiline: true,
        hint: PENDING,
      },
      { key: "visionMission.eyebrow", label: "Eyebrow visi & misi", group: "Visi & Misi" },
      { key: "visionMission.heading", label: "Judul visi & misi", group: "Visi & Misi" },
      { key: "vision", label: "Visi", group: "Visi & Misi", multiline: true, hint: PENDING },
      { key: "mission", label: "Misi", group: "Visi & Misi", multiline: true, hint: PENDING },
      { key: "values.eyebrow", label: "Eyebrow nilai inti", group: "Nilai inti" },
      { key: "values.heading", label: "Judul nilai inti", group: "Nilai inti" },
      {
        key: "values.items",
        label: "Daftar nilai inti",
        group: "Nilai inti",
        type: "items",
        hint: "Tambah, hapus, dan urutkan item nilai. Kosongkan sampai materi resmi ada.",
      },
      { key: "goal.heading", label: "Judul tujuan utama", group: "Tujuan & Sasaran" },
      {
        key: "goal",
        label: "Tujuan utama",
        group: "Tujuan & Sasaran",
        multiline: true,
        hint: PENDING,
      },
      { key: "objectives.eyebrow", label: "Eyebrow sasaran", group: "Tujuan & Sasaran" },
      { key: "objectives.heading", label: "Judul sasaran", group: "Tujuan & Sasaran" },
      { key: "objectives.subtitle", label: "Subjudul sasaran", group: "Tujuan & Sasaran" },
      {
        key: "objectives.items",
        label: "Daftar sasaran",
        group: "Tujuan & Sasaran",
        type: "items",
      },
      ...JOIN,
      ...SEO(),
    ],
  },
  "page-divisions": {
    title: "Ringkasan Divisi",
    description:
      "Konten halaman Divisions Overview. Profil detail tiap divisi dikelola di dokumen divisi.",
    fields: [
      { key: "hero.eyebrow", label: "Hero — eyebrow", group: "Hero" },
      { key: "hero.title", label: "Hero — judul", group: "Hero" },
      { key: "hero.description", label: "Hero — deskripsi", group: "Hero", multiline: true },
      { key: "hero.ctaQuiz", label: "Hero — label tombol kuis", group: "Hero" },
      { key: "hero.ctaJoin", label: "Hero — label tombol daftar", group: "Hero" },
      { key: "cards.eyebrow", label: "Eyebrow kartu divisi", group: "Kartu divisi" },
      { key: "cards.heading", label: "Judul kartu divisi", group: "Kartu divisi" },
      {
        key: "cards.description",
        label: "Deskripsi kartu divisi",
        group: "Kartu divisi",
        multiline: true,
      },
      {
        key: "cards.coding.intro",
        label: "Kartu Coding — pengantar",
        group: "Kartu divisi",
        multiline: true,
      },
      { key: "cards.coding.ctaLabel", label: "Kartu Coding — label tombol", group: "Kartu divisi" },
      {
        key: "cards.graphic-design.intro",
        label: "Kartu Graphic Design — pengantar",
        group: "Kartu divisi",
        multiline: true,
      },
      {
        key: "cards.graphic-design.ctaLabel",
        label: "Kartu Graphic Design — label tombol",
        group: "Kartu divisi",
      },
      { key: "skills.eyebrow", label: "Eyebrow sorotan fokus", group: "Sorotan fokus" },
      { key: "skills.heading", label: "Judul sorotan fokus", group: "Sorotan fokus" },
      {
        key: "skills.description",
        label: "Deskripsi sorotan fokus",
        group: "Sorotan fokus",
        multiline: true,
      },
      { key: "workPreview.eyebrow", label: "Eyebrow pratinjau karya", group: "Pratinjau karya" },
      { key: "workPreview.heading", label: "Judul pratinjau karya", group: "Pratinjau karya" },
      {
        key: "workPreview.description",
        label: "Deskripsi pratinjau karya",
        group: "Pratinjau karya",
        multiline: true,
      },
      {
        key: "quiz.eyebrow",
        label: "Eyebrow kuis",
        group: "Kuis minat",
        hint: "Redaksi teks kuis; skor dan pemetaan jawaban dilindungi sistem.",
      },
      { key: "quiz.heading", label: "Judul kuis", group: "Kuis minat" },
      { key: "quiz.intro", label: "Pengantar kuis", group: "Kuis minat", multiline: true },
      { key: "join.eyebrow", label: "Eyebrow gabung", group: "Gabung" },
      { key: "join.heading", label: "Judul gabung", group: "Gabung" },
      { key: "join.description", label: "Deskripsi gabung", group: "Gabung", multiline: true },
      ...SEO(),
    ],
  },
  "division-coding": {
    title: "Coding Division",
    description: "Profil Coding Division.",
    fields: divisionFields(),
  },
  "division-graphic-design": {
    title: "Graphic Design Division",
    description: "Profil Graphic Design Division.",
    fields: divisionFields(),
  },
  "page-programs": {
    title: "Program & Kegiatan",
    description:
      "Salinan halaman Program & Kegiatan. Data kegiatan dikelola dari modul Program & Kegiatan.",
    fields: [
      { key: "hero.eyebrow", label: "Hero — eyebrow", group: "Hero" },
      { key: "hero.title", label: "Hero — judul", group: "Hero" },
      { key: "hero.description", label: "Hero — deskripsi", group: "Hero", multiline: true },
      { key: "categories.eyebrow", label: "Eyebrow kategori", group: "Kategori" },
      { key: "categories.heading", label: "Judul kategori", group: "Kategori" },
      {
        key: "category.latihan.description",
        label: "Deskripsi kategori latihan",
        group: "Kategori",
        multiline: true,
        hint: PENDING,
      },
      {
        key: "category.kolaborasi.description",
        label: "Deskripsi kategori kolaborasi",
        group: "Kategori",
        multiline: true,
        hint: PENDING,
      },
      {
        key: "category.showcase.description",
        label: "Deskripsi kategori showcase",
        group: "Kategori",
        multiline: true,
        hint: PENDING,
      },
      {
        key: "category.eksternal.description",
        label: "Deskripsi kategori eksternal",
        group: "Kategori",
        multiline: true,
        hint: PENDING,
      },
      { key: "upcoming.eyebrow", label: "Eyebrow kegiatan mendatang", group: "Daftar kegiatan" },
      { key: "upcoming.heading", label: "Judul kegiatan mendatang", group: "Daftar kegiatan" },
      { key: "past.eyebrow", label: "Eyebrow kegiatan selesai", group: "Daftar kegiatan" },
      { key: "past.heading", label: "Judul kegiatan selesai", group: "Daftar kegiatan" },
      {
        key: "past.description",
        label: "Deskripsi kegiatan selesai",
        group: "Daftar kegiatan",
        multiline: true,
      },
      ...JOIN,
      ...SEO(),
    ],
  },
  "page-creations": {
    title: "Karya & Proyek",
    description: "Salinan halaman Karya & Proyek. Data karya dikelola dari modul Karya & Proyek.",
    fields: [
      { key: "hero.eyebrow", label: "Hero — eyebrow", group: "Hero" },
      { key: "hero.title", label: "Hero — judul", group: "Hero" },
      { key: "hero.description", label: "Hero — deskripsi", group: "Hero", multiline: true },
      { key: "featured.eyebrow", label: "Eyebrow karya unggulan", group: "Karya unggulan" },
      { key: "featured.heading", label: "Judul karya unggulan", group: "Karya unggulan" },
      {
        key: "featured.description",
        label: "Deskripsi karya unggulan",
        group: "Karya unggulan",
        multiline: true,
      },
      {
        key: "featuredId",
        label: "ID karya unggulan halaman",
        group: "Karya unggulan",
        hint: "ID karya yang sudah diterbitkan. Aturan completed-only tidak berlaku di halaman ini.",
      },
      { key: "collection.eyebrow", label: "Eyebrow koleksi", group: "Koleksi" },
      { key: "collection.heading", label: "Judul koleksi", group: "Koleksi" },
      {
        key: "collection.description",
        label: "Deskripsi koleksi",
        group: "Koleksi",
        multiline: true,
      },
      ...JOIN,
      ...SEO(),
    ],
  },
  "page-news": {
    title: "Berita & Informasi",
    description:
      "Salinan halaman Berita & Informasi. Artikel dan kategori dikelola dari modul Berita.",
    fields: [
      { key: "hero.eyebrow", label: "Hero — eyebrow", group: "Hero" },
      { key: "hero.title", label: "Hero — judul", group: "Hero" },
      { key: "hero.description", label: "Hero — deskripsi", group: "Hero", multiline: true },
      { key: "featured.eyebrow", label: "Eyebrow berita utama", group: "Daftar berita" },
      { key: "featured.heading", label: "Judul berita utama", group: "Daftar berita" },
      { key: "list.eyebrow", label: "Eyebrow daftar berita", group: "Daftar berita" },
      { key: "list.heading", label: "Judul daftar berita", group: "Daftar berita" },
      ...JOIN,
      ...SEO(),
    ],
  },
  "page-gallery": {
    title: "Galeri",
    description: "Salinan halaman Galeri. Item dan kategori dikelola dari modul Galeri.",
    fields: [
      { key: "hero.eyebrow", label: "Hero — eyebrow", group: "Hero" },
      { key: "hero.title", label: "Hero — judul", group: "Hero" },
      { key: "hero.description", label: "Hero — deskripsi", group: "Hero", multiline: true },
      { key: "collection.eyebrow", label: "Eyebrow koleksi", group: "Koleksi" },
      { key: "collection.heading", label: "Judul koleksi", group: "Koleksi" },
      {
        key: "collection.description",
        label: "Deskripsi koleksi",
        group: "Koleksi",
        multiline: true,
      },
      { key: "photos.heading", label: "Judul bagian foto", group: "Koleksi" },
      { key: "videos.heading", label: "Judul bagian video", group: "Koleksi" },
      ...JOIN,
      ...SEO(),
    ],
  },
  "page-members": {
    title: "Struktur Organisasi",
    description:
      "Salinan halaman Struktur Organisasi. Node jabatan dikelola dari modul Struktur Organisasi.",
    fields: [
      { key: "hero.eyebrow", label: "Hero — eyebrow", group: "Hero" },
      { key: "hero.title", label: "Hero — judul", group: "Hero" },
      { key: "hero.description", label: "Hero — deskripsi", group: "Hero", multiline: true },
      { key: "structure.eyebrow", label: "Eyebrow struktur", group: "Struktur" },
      { key: "structure.heading", label: "Judul struktur", group: "Struktur" },
      { key: "structure.intro", label: "Pengantar struktur", group: "Struktur", multiline: true },
      ...JOIN,
      ...SEO(),
    ],
  },
  settings: {
    title: "Pengaturan Situs",
    description: "Konten bersama: identitas, navigasi, kontak, media sosial, lokasi, dan footer.",
    fields: [
      { key: "shortName", label: "Nama singkat", group: "Identitas & branding" },
      { key: "fullName", label: "Nama lengkap organisasi", group: "Identitas & branding" },
      { key: "school", label: "Sekolah", group: "Identitas & branding" },
      { key: "tagline", label: "Tagline", group: "Identitas & branding" },
      {
        key: "logo",
        label: "Referensi logo",
        group: "Identitas & branding",
        hint: "Label aset di Pustaka Media.",
      },
      {
        key: "nav.home",
        label: "Label navigasi Beranda",
        group: "Label navigasi",
        hint: "Rute tujuan tetap dilindungi.",
      },
      { key: "nav.about", label: "Label navigasi Tentang", group: "Label navigasi" },
      { key: "nav.divisions", label: "Label navigasi Divisi", group: "Label navigasi" },
      { key: "nav.programs", label: "Label navigasi Program", group: "Label navigasi" },
      { key: "nav.creations", label: "Label navigasi Karya", group: "Label navigasi" },
      { key: "nav.news", label: "Label navigasi Berita", group: "Label navigasi" },
      { key: "nav.gallery", label: "Label navigasi Galeri", group: "Label navigasi" },
      { key: "nav.members", label: "Label navigasi Struktur Organisasi", group: "Label navigasi" },
      {
        key: "social.1.label",
        label: "Media sosial 1 — nama",
        group: "Media sosial",
        hint: "Biarkan kosong sampai CCS memberikannya.",
      },
      {
        key: "social.1.url",
        label: "Media sosial 1 — tautan",
        group: "Media sosial",
        format: "url",
      },
      { key: "social.2.label", label: "Media sosial 2 — nama", group: "Media sosial" },
      {
        key: "social.2.url",
        label: "Media sosial 2 — tautan",
        group: "Media sosial",
        format: "url",
      },
      { key: "social.3.label", label: "Media sosial 3 — nama", group: "Media sosial" },
      {
        key: "social.3.url",
        label: "Media sosial 3 — tautan",
        group: "Media sosial",
        format: "url",
      },
      {
        key: "email",
        label: "Email",
        group: "Kontak & lokasi",
        format: "email",
        hint: "Biarkan kosong sampai CCS memberikannya.",
      },
      { key: "whatsapp", label: "Nomor WhatsApp resmi", group: "Kontak & lokasi" },
      {
        key: "recruitmentWhatsapp",
        label: "Nomor WhatsApp Admin Pendaftaran",
        group: "Kontak & Pendaftaran",
        hint: "Format Indonesia, contoh 08xxxxxxxxxx atau 62xxxxxxxxxx. Terpisah dari nomor WhatsApp umum.",
      },
      { key: "address", label: "Alamat / lokasi", group: "Kontak & lokasi", multiline: true },
      { key: "footerNote", label: "Catatan footer", group: "Footer", multiline: true },
    ],
  },
};

export const DIVISION_DOC_KEYS: Record<DivisionId, DocumentKey> = {
  coding: "division-coding",
  "graphic-design": "division-graphic-design",
};
