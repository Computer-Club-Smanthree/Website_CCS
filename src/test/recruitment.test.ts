import { describe, expect, it } from "vitest";

import type { WorkItem } from "@/content/placeholders";
import { focusPreferenceFor } from "@/lib/quiz";
import {
  focusFromChoice,
  isCompleteMembership,
  joinPrefill,
  membershipForChoice,
} from "@/lib/recruitment";
import { selectShowcase } from "@/lib/showcase";

describe("mandatory dual membership", () => {
  it("always includes both divisions for every join path", () => {
    for (const choice of ["coding", "graphic-design", "both", undefined, "lainnya"]) {
      expect(membershipForChoice(choice)).toEqual(["coding", "graphic-design"]);
    }
  });

  it("maps a join path only to the optional focus preference", () => {
    expect(focusFromChoice("coding")).toBe("coding");
    expect(focusFromChoice("graphic-design")).toBe("graphic-design");
    expect(focusFromChoice("both")).toBeNull();
    expect(focusFromChoice(undefined)).toBeNull();
  });

  it("builds a prefill with both divisions and a separate focus preference", () => {
    expect(joinPrefill("coding")).toEqual({
      divisions: ["coding", "graphic-design"],
      focusPreference: "coding",
    });
    expect(joinPrefill("both")).toEqual({
      divisions: ["coding", "graphic-design"],
      focusPreference: null,
    });
  });

  it("accepts only a membership containing exactly both divisions", () => {
    expect(isCompleteMembership(["coding", "graphic-design"])).toBe(true);
    expect(isCompleteMembership(["coding"])).toBe(false);
    expect(isCompleteMembership(["graphic-design"])).toBe(false);
    expect(isCompleteMembership([])).toBe(false);
  });

  it("recommends a focus preference for a clear quiz result and none on a tie", () => {
    expect(focusPreferenceFor({ recommendation: "coding" })).toBe("coding");
    expect(focusPreferenceFor({ recommendation: "graphic-design" })).toBe("graphic-design");
    expect(focusPreferenceFor({ recommendation: "both" })).toBeNull();
  });
});

describe("division showcase", () => {
  const w = (id: string, o: Partial<WorkItem>): WorkItem => ({
    id,
    division: "coding",
    title: id,
    description: "",
    completed: true,
    featured: false,
    completedAt: null,
    ...o,
  });
  const works = [
    w("old", { completedAt: "2025-01-01" }),
    w("pick", { featured: true, completedAt: "2025-02-01" }),
    w("wip", { completed: false }),
    w("new", { completedAt: "2025-06-01" }),
    w("mid", { completedAt: "2025-03-01" }),
    w("design", { division: "graphic-design", completedAt: "2025-09-01" }),
  ];

  it("shows the manual pick as featured and the newest completed works as supporting", () => {
    const { featured, supporting } = selectShowcase(works, "coding", 2);
    expect(featured?.id).toBe("pick");
    expect(supporting.map((s) => s.id)).toEqual(["new", "mid"]);
  });

  it("never shows unfinished works", () => {
    const { featured, supporting } = selectShowcase(works, "coding", 10);
    expect([featured?.id, ...supporting.map((s) => s.id)]).not.toContain("wip");
  });
});
