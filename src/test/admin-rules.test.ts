import { describe, expect, it } from "vitest";

import {
  creationProblem,
  featureCompanions,
  filterApplicants,
  mainProjectCompanions,
  memberProblem,
  newsMainCompanions,
  newsProblem,
  overviewCounts,
  showcasePreview,
  structureNodeProblem,
} from "@/lib/admin/rules";
import type {
  Applicant,
  CreationRecord,
  MemberRecord,
  NewsRecord,
  StructureNodeRecord,
} from "@/lib/admin/types";

const work = (id: string, over: Partial<CreationRecord> = {}): CreationRecord => ({
  id,
  demo: true,
  updatedAt: "",
  title: id,
  division: "coding",
  description: "",
  media: "",
  completed: true,
  completedAt: "2000-01-01",
  featured: false,
  publish: "published",
  ...over,
});

const member = (over: Partial<MemberRecord> = {}): MemberRecord => ({
  id: "m",
  demo: true,
  updatedAt: "",
  name: "Slot",
  role: "",
  period: "",
  group: "member",
  division: "",
  permissionConfirmed: false,
  publish: "draft",
  ...over,
});

const applicant = (id: string, over: Partial<Applicant> = {}): Applicant => ({
  id,
  demo: true,
  updatedAt: "",
  name: id,
  kelas: "",
  phone: "",
  divisions: ["coding", "graphic-design"],
  focusPreference: null,
  reason: "",
  receivedAt: "",
  consentAt: "",
  status: "new",
  notes: [],
  ...over,
});

describe("Featured Project selection", () => {
  it("refuses to feature a work that is not completed", () => {
    expect(creationProblem(work("a", { featured: true, completed: false }))).not.toBeNull();
    expect(creationProblem(work("a", { featured: true }))).toBeNull();
  });

  it("un-features the previous pick of the same division only", () => {
    const all = [
      work("old", { featured: true }),
      work("gd", { featured: true, division: "graphic-design" }),
    ];
    const changes = featureCompanions(all, work("new", { featured: true }));
    expect(changes.map((w) => [w.id, w.featured])).toEqual([["old", false]]);
  });
});

describe("Proyek Utama selection", () => {
  it("requires a published work and releases the previous main project", () => {
    expect(creationProblem(work("a", { mainProject: true, publish: "draft" }))).not.toBeNull();
    expect(creationProblem(work("a", { mainProject: true }))).toBeNull();
    const all = [
      work("old", { mainProject: true }),
      work("gd", { mainProject: true, division: "graphic-design" }),
    ];
    const changes = mainProjectCompanions(all, work("new", { mainProject: true }));
    expect(changes.map((w) => [w.id, w.mainProject])).toEqual([
      ["old", false],
      ["gd", false],
    ]);
  });
});

describe("Main news selection", () => {
  const news = (id: string, over: Partial<NewsRecord> = {}): NewsRecord => ({
    id,
    demo: true,
    updatedAt: "",
    title: id,
    category: "",
    summary: "",
    body: "",
    publishedDate: "2026-01-01",
    author: "",
    coverMediaId: "",
    publish: "published",
    ...over,
  });

  it("requires a published article and releases the previous main news", () => {
    expect(newsProblem(news("a", { isFeatured: true, publish: "draft" }))).not.toBeNull();
    expect(newsProblem(news("a", { isFeatured: true }))).toBeNull();
    const all = [news("old", { isFeatured: true }), news("other")];
    const changes = newsMainCompanions(all, news("new", { isFeatured: true }));
    expect(changes.map((n) => [n.id, n.isFeatured])).toEqual([["old", false]]);
  });
});

describe("Division showcase preview", () => {
  it("shows completed, published works only: featured pick, then newest without it", () => {
    const all = [
      work("featured", { featured: true, completedAt: "2000-01-01" }),
      work("newest", { completedAt: "2000-01-09" }),
      work("older", { completedAt: "2000-01-02" }),
      work("unfinished", { completed: false, completedAt: "" }),
      work("draft", { publish: "draft", completedAt: "2000-01-20" }),
    ];
    const { featured, supporting } = showcasePreview(all, "coding");
    expect(featured?.id).toBe("featured");
    expect(supporting.map((w) => w.id)).toEqual(["newest", "older"]);
  });
});

describe("Organization structure node publication", () => {
  const node = (over: Partial<StructureNodeRecord> = {}): StructureNodeRecord => ({
    id: "n",
    demo: false,
    updatedAt: "",
    position: "Ketua",
    name: "",
    unit: "",
    division: "",
    period: "",
    sortOrder: 0,
    parentId: "",
    permissionConfirmed: false,
    publish: "draft",
    ...over,
  });

  it("requires a position and confirmed permission before publishing", () => {
    expect(structureNodeProblem(node({ position: "" }))).not.toBeNull();
    expect(structureNodeProblem(node({ publish: "published" }))).not.toBeNull();
    expect(
      structureNodeProblem(node({ publish: "published", permissionConfirmed: true })),
    ).toBeNull();
  });
});

describe("Member profile publication", () => {
  it("blocks publishing until permission is confirmed", () => {
    expect(memberProblem(member({ publish: "published" }))).not.toBeNull();
    expect(memberProblem(member({ publish: "published", permissionConfirmed: true }))).toBeNull();
    expect(memberProblem(member())).toBeNull();
  });
});

describe("Recruitment list", () => {
  const list = [
    applicant("Demo Satu"),
    applicant("Demo Dua", { status: "contacted", divisions: ["graphic-design"] }),
    applicant("Demo Tiga", { status: "in-review", divisions: ["coding", "graphic-design"] }),
  ];

  it("filters by search text, status and division together", () => {
    expect(filterApplicants(list, { q: "dua" }).map((a) => a.id)).toEqual(["Demo Dua"]);
    expect(filterApplicants(list, { status: "in-review" }).map((a) => a.id)).toEqual(["Demo Tiga"]);
    expect(filterApplicants(list, { divisi: "graphic-design" }).map((a) => a.id)).toEqual([
      "Demo Satu",
      "Demo Dua",
      "Demo Tiga",
    ]);
    expect(filterApplicants(list, { divisi: "coding", status: "contacted" })).toEqual([]);
  });

  it("counts new applications and those in review for the overview", () => {
    const counts = overviewCounts({
      applicants: list,
      programs: [],
      creations: [work("d", { publish: "draft" })],
      news: [],
      gallery: [],
      members: [member()],
    });
    expect(counts.newApplicants).toBe(1);
    expect(counts.followUp).toBe(1);
    expect(counts.unpublishedTotal).toBe(2);
  });
});
