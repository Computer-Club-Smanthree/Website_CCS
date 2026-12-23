import type { DivisionId } from "@/content/divisions";

/** Every CCS member belongs to both divisions. */
export const MEMBERSHIP_DIVISIONS: readonly DivisionId[] = ["coding", "graphic-design"];

/** Preferred learning focus only. Never controls membership. */
export type FocusPreference = "coding" | "graphic-design";

/**
 * Value of the `fokus` URL parameter on /recruitment and of Join CTA choices.
 * "both" means no single preference (e.g. a quiz tie) — the applicant chooses.
 */
export type JoinChoice = DivisionId | "both";

/** Maps a Join CTA / quiz result to an optional focus preference prefill. */
export function focusFromChoice(choice: string | undefined): FocusPreference | null {
  if (choice === "coding") return "coding";
  if (choice === "graphic-design") return "graphic-design";
  return null;
}

/** Membership payload for every registration path: always both divisions. */
export function membershipForChoice(_choice?: string): DivisionId[] {
  return [...MEMBERSHIP_DIVISIONS];
}

/** Prefill data for the recruitment form. Membership never changes. */
export function joinPrefill(choice: string | undefined): {
  divisions: DivisionId[];
  focusPreference: FocusPreference | null;
} {
  return { divisions: membershipForChoice(choice), focusPreference: focusFromChoice(choice) };
}

/** True when a registration contains exactly both divisions. */
export function isCompleteMembership(divisions: readonly string[]): boolean {
  return divisions.length === 2 && MEMBERSHIP_DIVISIONS.every((d) => divisions.includes(d));
}
