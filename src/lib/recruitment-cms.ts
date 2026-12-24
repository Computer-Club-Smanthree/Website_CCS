import { JOIN_BENEFITS } from "@/content/site";
import type { AdminDocument, PublishState } from "@/lib/admin/types";

/**
 * Isolated frontend contract for the Recruitment CMS page document.
 *
 * Kept separate from `PAGE_DOCUMENT_KEYS` / `DocumentKey` so the backend
 * (`src/routes/api.admin.documents.$key.ts` and `src/server/cms.ts`) remains
 * untouched until Freebuff implements server support for `recruitment`.
 */
export const RECRUITMENT_DOC_KEY = "recruitment" as const;

export interface RecruitmentBenefitItem {
  id: string;
  title: string;
  text: string;
}

export interface RecruitmentStepItem {
  id: string;
  title: string;
  description: string;
}

export interface RecruitmentFaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface RecruitmentDocumentEnvelope {
  key: typeof RECRUITMENT_DOC_KEY;
  data: AdminDocument;
  status: PublishState;
  updatedAt: string;
  publishedAt: string | null;
}

export type RecruitmentFieldType =
  | "text"
  | "textarea"
  | "benefits"
  | "steps"
  | "faq";

export interface RecruitmentDocField {
  key: string;
  label: string;
  group: string;
  type?: RecruitmentFieldType;
  hint?: string;
}

export const DEFAULT_RECRUITMENT_BENEFITS: readonly RecruitmentBenefitItem[] = JOIN_BENEFITS.map(
  (b, index) => ({
    id: `benefit-${index + 1}`,
    title: b.title,
    text: b.text,
  }),
);

export const DEFAULT_RECRUITMENT_FAQ: readonly RecruitmentFaqItem[] = [
  {
    id: "faq-1",
    question: "Kapan pendaftaran dibuka?",
    answer: "Pendaftaran CCS selalu terbuka.",
  },
  {
    id: "faq-2",
    question: "Apakah saya harus memilih satu divisi?",
    answer:
      "Tidak. Di CCS, setiap anggota belajar dan berkarya di Coding Division dan Graphic Design Division. Pertanyaan minat di formulir hanya membantu kami memahami bidang yang paling ingin kamu dalami.",
  },
  {
    id: "faq-3",
    question: "Kamu lebih cocok yang mana? Apakah itu menentukan?",
    answer:
      "Pertanyaan itu hanya tentang minat utama. Jawabanmu tidak membatasi keanggotaan atau kegiatanmu di CCS.",
  },
  {
    id: "faq-4",
    question: "Apakah hasil kuis minat menentukan divisi saya?",
    answer:
      "Tidak. Kuis hanya membantu mengenali minat. Kamu tetap bisa mengubah atau mengosongkan pilihan minat di formulir.",
  },
  {
    id: "faq-5",
    question: "Apa saja syarat untuk mendaftar?",
    answer: "",
  },
  {
    id: "faq-6",
    question: "Apa yang terjadi setelah saya mengirim formulir?",
    answer: "",
  },
];

export const DEFAULT_RECRUITMENT_TEXT = {
  "hero.eyebrow": "Rekrutmen · Always Open",
  "hero.title": "Gabung CCS kapan saja",
  "hero.description":
    "Pendaftaran selalu terbuka untuk siswa SMAN 3 Kotabumi. Di CCS, kamu belajar dan berkarya di Coding Division serta Graphic Design Division.",
  "hero.ctaLabel": "Isi formulir",

  "intro.text": "",

  "benefits.eyebrow": "Why Join CCS",
  "benefits.heading": "Kenapa bergabung?",

  "membership.eyebrow": "Dua divisi, satu komunitas",
  "membership.heading": "Belajar di dua bidang utama",
  "membership.description":
    "Setiap anggota CCS menjelajahi Coding dan Graphic Design. Kamu tidak perlu memilih salah satu untuk bergabung.",
  "membership.cardTitle": "Keanggotaan CCS",
  "membership.cardDescription":
    "Setiap anggota terdaftar di Coding Division dan Graphic Design Division. Kamu tidak perlu memilih salah satu.",
  "requirements.eyebrow": "Requirements & Eligibility",
  "requirements.heading": "Syarat dan ketentuan",
  "requirements.pendingText":
    "Syarat dan ketentuan pendaftaran resmi belum ditetapkan oleh CCS. Bagian ini akan diisi setelah dikonfirmasi.",

  "process.eyebrow": "Alur Pendaftaran",
  "process.heading": "Tahapan bergabung",
  "process.description": "",

  "form.eyebrow": "Registration Form",
  "form.heading": "Formulir pendaftaran",
  "form.description":
    "Isi data di bawah. Pertanyaan minat bersifat pilihan dan tidak membatasi keanggotaanmu.",
  "form.nameLabel": "Nama lengkap",
  "form.kelasLabel": "Kelas",
  "form.phoneLabel": "Nomor HP/WhatsApp aktif",
  "form.phonePlaceholder": "08xxxxxxxxxx",
  "form.phoneHint": "Gunakan format nomor Indonesia aktif, contoh: 08xxxxxxxxxx.",
  "form.focusLegend": "Kamu lebih cocok yang mana?",
  "form.focusHint": "Pilihan minat belajar. Boleh dilewati dan tidak memengaruhi keanggotaanmu.",
  "form.reasonLabel": "Alasan ingin bergabung",
  "form.consentHeading": "Persetujuan penggunaan data",
  "form.consentNotice":
    "Data pendaftaran dan nomor kontakmu disimpan oleh pengurus CCS hanya untuk administrasi serta tindak lanjut pendaftaran.",
  "form.consentCheckboxLabel":
    "Saya menyetujui penyimpanan dan penggunaan data serta nomor kontak saya untuk administrasi serta tindak lanjut pendaftaran CCS.",
  "form.submitLabel": "Kirim pendaftaran",
  "form.submitDisabledLabel": "Kirim",

  "confirmation.title": "Pendaftaran terkirim",
  "confirmation.description":
    "Data pendaftaranmu sudah tercatat. Pengurus CCS akan menghubungi lewat kontak yang tersedia.",
  "confirmation.previewTitle": "Formulir terisi lengkap",
  "confirmation.previewDescription":
    "Ini pratinjau halaman konfirmasi. Belum ada pendaftaran yang benar-benar tercatat — tidak ada data yang dikirim atau disimpan.",
  "confirmation.whatsappHeading": "Langkah berikutnya: konfirmasi WhatsApp",
  "confirmation.whatsappDescription":
    "Jika WhatsApp tidak terbuka otomatis, tekan tombol di bawah untuk membuka chat Admin Pendaftaran CCS. Kamu tetap harus menekan tombol Kirim di WhatsApp agar konfirmasi terkirim.",
  "confirmation.whatsappMissingDescription":
    "Tautan WhatsApp Admin Pendaftaran belum tersedia saat ini. Kamu tetap dapat menghubungi pengurus CCS secara langsung.",
  "confirmation.whatsappButtonLabel": "Konfirmasi via WhatsApp",

  "faq.eyebrow": "FAQ",
  "faq.heading": "Pertanyaan yang sering muncul",

  "seo.title": "Rekrutmen — CCS SMAN 3 Kotabumi",
  "seo.description":
    "Pendaftaran CCS selalu terbuka untuk siswa SMAN 3 Kotabumi. Kenali minatmu dan mulai belajar di Coding serta Graphic Design.",
} as const;

export const RECRUITMENT_EDITOR_FIELDS: readonly RecruitmentDocField[] = [
  { key: "hero.eyebrow", label: "Eyebrow hero", group: "Hero" },
  { key: "hero.title", label: "Judul utama", group: "Hero" },
  { key: "hero.description", label: "Deskripsi hero", group: "Hero", type: "textarea" },
  { key: "hero.ctaLabel", label: "Label tombol ajakan hero", group: "Hero" },

  {
    key: "intro.text",
    label: "Teks pengantar halaman",
    group: "Introduction",
    type: "textarea",
    hint: "Opsional. Ditampilkan sebagai pengantar sebelum bagian manfaat bergabung.",
  },

  { key: "benefits.eyebrow", label: "Eyebrow manfaat", group: "Benefits" },
  { key: "benefits.heading", label: "Judul bagian manfaat", group: "Benefits" },
  {
    key: "benefits.items",
    label: "Daftar manfaat bergabung",
    group: "Benefits",
    type: "benefits",
    hint: "Setiap item memiliki ID stabil agar urutan dan perubahan tidak bergantung pada posisi array.",
  },

  {
    key: "membership.eyebrow",
    label: "Eyebrow informasi keanggotaan",
    group: "Membership Information",
  },
  {
    key: "membership.heading",
    label: "Judul informasi keanggotaan",
    group: "Membership Information",
  },
  {
    key: "membership.description",
    label: "Deskripsi keanggotaan dua divisi",
    group: "Membership Information",
    type: "textarea",
    hint: "Catatan kebijakan: keanggotaan CCS tetap wajib mencakup Coding dan Graphic Design.",
  },
  {
    key: "membership.cardTitle",
    label: "Judul ringkasan keanggotaan di formulir",
    group: "Membership Information",
  },
  {
    key: "membership.cardDescription",
    label: "Penjelasan ringkasan keanggotaan di formulir",
    group: "Membership Information",
    type: "textarea",
  },
  {
    key: "requirements.eyebrow",
    label: "Eyebrow syarat & ketentuan",
    group: "Membership Information",
  },
  {
    key: "requirements.heading",
    label: "Judul syarat & ketentuan",
    group: "Membership Information",
  },
  {
    key: "requirements.pendingText",
    label: "Isi syarat & ketentuan",
    group: "Membership Information",
    type: "textarea",
    hint: "Kosongkan untuk tetap menampilkan penanda menunggu ketetapan resmi CCS.",
  },

  { key: "process.eyebrow", label: "Eyebrow tahapan pendaftaran", group: "Registration Process" },
  { key: "process.heading", label: "Judul tahapan pendaftaran", group: "Registration Process" },
  {
    key: "process.description",
    label: "Pengantar tahapan pendaftaran",
    group: "Registration Process",
    type: "textarea",
  },
  {
    key: "process.steps",
    label: "Daftar tahapan pendaftaran",
    group: "Registration Process",
    type: "steps",
    hint: "Jika dikosongkan, bagian tahapan pendaftaran tidak ditampilkan di halaman publik.",
  },

  { key: "form.eyebrow", label: "Eyebrow formulir", group: "Form Content" },
  { key: "form.heading", label: "Judul formulir", group: "Form Content" },
  { key: "form.description", label: "Deskripsi formulir", group: "Form Content", type: "textarea" },
  { key: "form.nameLabel", label: "Label nama lengkap", group: "Form Content" },
  { key: "form.kelasLabel", label: "Label kelas", group: "Form Content" },
  {
    key: "form.phoneLabel",
    label: "Label nomor HP/WhatsApp",
    group: "Form Content",
    hint: "Kolom tetap wajib dan bersifat privat (tidak ditampilkan publik).",
  },
  { key: "form.phonePlaceholder", label: "Contoh format nomor HP", group: "Form Content" },
  {
    key: "form.phoneHint",
    label: "Petunjuk pengisian nomor HP",
    group: "Form Content",
    type: "textarea",
  },
  { key: "form.focusLegend", label: "Judul pertanyaan minat divisi", group: "Form Content" },
  {
    key: "form.focusHint",
    label: "Penjelasan pertanyaan minat divisi",
    group: "Form Content",
    type: "textarea",
  },
  { key: "form.reasonLabel", label: "Label alasan ingin bergabung", group: "Form Content" },
  { key: "form.consentHeading", label: "Judul pemberitahuan persetujuan", group: "Form Content" },
  {
    key: "form.consentNotice",
    label: "Teks pemberitahuan penggunaan data",
    group: "Form Content",
    type: "textarea",
  },
  {
    key: "form.consentCheckboxLabel",
    label: "Label checkbox persetujuan wajib",
    group: "Form Content",
    type: "textarea",
    hint: "Checkbox persetujuan tetap wajib dicentang sebelum formulir dapat dikirim.",
  },
  { key: "form.submitLabel", label: "Label tombol kirim (saat aktif)", group: "Form Content" },
  {
    key: "form.submitDisabledLabel",
    label: "Label tombol kirim (saat pratinjau)",
    group: "Form Content",
  },

  { key: "confirmation.title", label: "Judul konfirmasi terkirim", group: "Confirmation" },
  {
    key: "confirmation.description",
    label: "Teks konfirmasi terkirim",
    group: "Confirmation",
    type: "textarea",
  },
  {
    key: "confirmation.previewTitle",
    label: "Judul konfirmasi (mode pratinjau)",
    group: "Confirmation",
  },
  {
    key: "confirmation.previewDescription",
    label: "Teks konfirmasi (mode pratinjau)",
    group: "Confirmation",
    type: "textarea",
  },
  {
    key: "confirmation.whatsappHeading",
    label: "Judul langkah WhatsApp",
    group: "Confirmation",
  },
  {
    key: "confirmation.whatsappDescription",
    label: "Petunjuk konfirmasi WhatsApp",
    group: "Confirmation",
    type: "textarea",
    hint: "Jelaskan bahwa pendaftar tetap harus menekan tombol Kirim di WhatsApp.",
  },
  {
    key: "confirmation.whatsappMissingDescription",
    label: "Pesan saat tautan WhatsApp belum tersedia",
    group: "Confirmation",
    type: "textarea",
  },
  {
    key: "confirmation.whatsappButtonLabel",
    label: "Label tombol buka WhatsApp",
    group: "Confirmation",
  },

  { key: "faq.eyebrow", label: "Eyebrow FAQ", group: "FAQ" },
  { key: "faq.heading", label: "Judul bagian FAQ", group: "FAQ" },
  {
    key: "faq.items",
    label: "Daftar pertanyaan dan jawaban",
    group: "FAQ",
    type: "faq",
    hint: "Kosongkan jawaban jika pertanyaan masih menunggu jawaban resmi CCS.",
  },

  {
    key: "seo.title",
    label: "Meta title",
    group: "SEO",
    hint: "Kosongkan untuk memakai judul bawaan halaman.",
  },
  {
    key: "seo.description",
    label: "Meta description",
    group: "SEO",
    type: "textarea",
    hint: "Ringkasan untuk mesin pencari.",
  },
];

export function createStableItemId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function parseBenefits(
  raw: unknown,
  fallback: readonly RecruitmentBenefitItem[] = DEFAULT_RECRUITMENT_BENEFITS,
): RecruitmentBenefitItem[] {
  if (!Array.isArray(raw)) return [...fallback];
  const parsed = raw
    .map((item, idx) => {
      const o = (item ?? {}) as Record<string, unknown>;
      const title = asString(o.title ?? o.name).trim();
      const text = asString(o.text ?? o.description).trim();
      if (!title && !text) return null;
      const id = asString(o.id).trim() || `benefit-${idx + 1}`;
      return { id, title, text };
    })
    .filter((item): item is RecruitmentBenefitItem => item !== null);
  return parsed.length > 0 ? parsed : [...fallback];
}

export function parseSteps(raw: unknown): RecruitmentStepItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item, idx) => {
      const o = (item ?? {}) as Record<string, unknown>;
      const title = asString(o.title ?? o.name).trim();
      const description = asString(o.description ?? o.text).trim();
      if (!title && !description) return null;
      const id = asString(o.id).trim() || `step-${idx + 1}`;
      return { id, title, description };
    })
    .filter((item): item is RecruitmentStepItem => item !== null);
}

export function parseFaq(
  raw: unknown,
  fallback: readonly RecruitmentFaqItem[] = DEFAULT_RECRUITMENT_FAQ,
): RecruitmentFaqItem[] {
  if (!Array.isArray(raw)) return [...fallback];
  const parsed = raw
    .map((item, idx) => {
      const o = (item ?? {}) as Record<string, unknown>;
      const question = asString(o.question ?? o.q).trim();
      const answer = asString(o.answer ?? o.a).trim();
      if (!question) return null;
      const id = asString(o.id).trim() || `faq-${idx + 1}`;
      return { id, question, answer };
    })
    .filter((item): item is RecruitmentFaqItem => item !== null);
  return parsed.length > 0 ? parsed : [...fallback];
}

/**
 * Safely extracts the published Recruitment document from `/api/public/content`.
 * Never returns draft or archived data.
 */
export function getPublishedRecruitmentDoc(payload: {
  documents?: { recruitment?: AdminDocument };
  documentStatus?: Partial<Record<string, PublishState>>;
} | null | undefined): AdminDocument | undefined {
  const status = payload?.documentStatus?.[RECRUITMENT_DOC_KEY];
  if (status !== undefined && status !== "published") return undefined;
  return payload?.documents?.recruitment;
}
