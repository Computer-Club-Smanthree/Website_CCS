/**
 * Division content. Focus-area titles, tools and proposed activities are the items
 * approved by the Product Owner. Descriptions and skill examples are still pending
 * official CCS material, so none are written here.
 */
export type DivisionId = "coding" | "graphic-design";

export interface Division {
  id: DivisionId;
  name: string;
  shortName: string;
  to: "/divisions/coding" | "/divisions/graphic-design";
  /** One neutral line identifying the division. Not official copy. */
  tagline: string;
  intro: string;
  /** Approved focus-area titles: keep the exact wording. */
  focusAreas: readonly string[];
  /** Approved tools for display. Not a claim of routine use. */
  tools: readonly { name: string; monogram: string }[];
  /** Proposed profile activities. Not confirmed as regular running programs. */
  activities: readonly string[];
}

export const DIVISIONS: Record<DivisionId, Division> = {
  coding: {
    id: "coding",
    name: "Coding Division",
    shortName: "Coding",
    to: "/divisions/coding",
    tagline: "Logika, kode, dan teknologi.",
    intro:
      "Coding Division adalah divisi CCS yang berfokus pada pemrograman dan teknologi — mulai dari dasar pemrograman dan algoritma, data science dan AI, hingga robotika dan IoT.",
    focusAreas: ["Programming Fundamentals & Algorithms", "Data Science & AI", "Robotics & IoT"],
    tools: [
      { name: "Python", monogram: "Py" },
      { name: "Visual Studio Code", monogram: "VS" },
      { name: "Git & GitHub", monogram: "Git" },
    ],
    activities: [
      "Coding challenge atau mini competition",
      "Kolaborasi coding bersama anggota lain",
      "Belajar terbimbing bersama mentor",
      "Pembelajaran berbasis proyek",
      "Eksplorasi dan eksperimen AI, Data Science, Robotika, dan IoT",
    ],
  },
  "graphic-design": {
    id: "graphic-design",
    name: "Graphic Design Division",
    shortName: "Graphic Design",
    to: "/divisions/graphic-design",
    tagline: "Bentuk, warna, dan pesan visual.",
    intro:
      "Graphic Design Division adalah divisi CCS yang berfokus pada desain visual — mulai dari dasar desain, desain poster dan media sosial, hingga tipografi dan tata letak.",
    focusAreas: ["Design Fundamentals", "Poster & Social Media Design", "Typography & Layout"],
    tools: [{ name: "Canva", monogram: "Ca" }],
    activities: [
      "Belajar desain terbimbing bersama mentor",
      "Review desain, kritik, dan umpan balik karya",
      "Eksplorasi gaya visual, tipografi, dan tata letak menggunakan Canva",
      "Design challenge atau mini competition",
      "Pembelajaran berbasis proyek melalui proyek desain",
    ],
  },
};

export const DIVISION_LIST: readonly Division[] = [DIVISIONS.coding, DIVISIONS["graphic-design"]];
