/**
 * ============================================================================
 *  DEMO / TEMPORARY QUIZ CONTENT — NOT APPROVED
 * ============================================================================
 * The three question texts, their four options and the answer-to-score mapping
 * below are sample data so the quiz interaction can be reviewed. They are not
 * official CCS content and say nothing about aptitude or eligibility.
 *
 * To install the approved quiz: replace the QUESTIONS array and set
 * QUIZ_IS_DEMO to false. Nothing else needs to change.
 *
 * Rules the data must keep (checked by src/test/quiz.test.ts):
 *  - exactly 3 questions, 4 options each
 *  - each option awards 0 or 1 point to Coding and 0 or 1 point to Graphic Design
 */
import {
  Bot,
  Eye,
  FlaskConical,
  Gamepad2,
  Globe,
  Image,
  ListChecks,
  type LucideIcon,
  Megaphone,
  PenTool,
  Sparkles,
  Table2,
  Palette,
} from "lucide-react";

export interface QuizOption {
  id: string;
  label: string;
  icon: LucideIcon;
  /** 0 or 1 point per division. */
  points: { coding: 0 | 1; design: 0 | 1 };
}

export interface QuizQuestion {
  id: string;
  /** What the question explores (fixed by the product spec). */
  theme: string;
  text: string;
  options: readonly QuizOption[];
}

export const QUIZ_IS_DEMO = true;

export const QUESTIONS: readonly QuizQuestion[] = [
  {
    id: "q1",
    theme: "Aktivitas yang disukai",
    text: "Kelasmu sedang menyiapkan acara sekolah. Bagian mana yang paling ingin kamu kerjakan?",
    options: [
      {
        id: "q1a",
        label: "Membuat poster dan dekorasi acara",
        icon: Palette,
        points: { coding: 0, design: 1 },
      },
      {
        id: "q1b",
        label: "Membuat penghitung skor atau daftar hadir otomatis",
        icon: Table2,
        points: { coding: 1, design: 0 },
      },
      {
        id: "q1c",
        label: "Menyiapkan konten untuk mengumumkan acara",
        icon: Megaphone,
        points: { coding: 0, design: 1 },
      },
      {
        id: "q1d",
        label: "Mencoba semuanya, dari tampilan sampai cara kerjanya",
        icon: Sparkles,
        points: { coding: 1, design: 1 },
      },
    ],
  },
  {
    id: "q2",
    theme: "Hasil yang ingin dibuat",
    text: "Untuk tugas kelompok yang bebas bentuknya, hasil apa yang paling ingin kamu buat?",
    options: [
      {
        id: "q2a",
        label: "Game atau aplikasi sederhana",
        icon: Gamepad2,
        points: { coding: 1, design: 0 },
      },
      { id: "q2b", label: "Poster atau infografis", icon: Image, points: { coding: 0, design: 1 } },
      {
        id: "q2c",
        label: "Website dengan tampilan yang menarik",
        icon: Globe,
        points: { coding: 1, design: 1 },
      },
      {
        id: "q2d",
        label: "Alat sederhana yang bisa bergerak atau merespons",
        icon: Bot,
        points: { coding: 1, design: 0 },
      },
    ],
  },
  {
    id: "q3",
    theme: "Cara menghadapi tantangan",
    text: "Saat tugas sekolah terasa sulit, cara mana yang paling kamu sukai?",
    options: [
      {
        id: "q3a",
        label: "Memecahnya menjadi langkah-langkah kecil",
        icon: ListChecks,
        points: { coding: 1, design: 0 },
      },
      {
        id: "q3b",
        label: "Mencoret-coret sketsa untuk mencari ide",
        icon: PenTool,
        points: { coding: 0, design: 1 },
      },
      {
        id: "q3c",
        label: "Mencoba berbagai cara sampai berhasil",
        icon: FlaskConical,
        points: { coding: 1, design: 1 },
      },
      {
        id: "q3d",
        label: "Mencari contoh visual sebagai inspirasi",
        icon: Eye,
        points: { coding: 0, design: 1 },
      },
    ],
  },
];
