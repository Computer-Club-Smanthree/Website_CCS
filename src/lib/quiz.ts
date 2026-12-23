import type { DivisionId } from "@/content/divisions";
import type { QuizQuestion } from "@/content/quiz.config";
import type { FocusPreference } from "@/lib/recruitment";

export type Recommendation = DivisionId | "both";

export interface QuizResult {
  coding: number;
  design: number;
  codingPercent: number;
  designPercent: number;
  recommendation: Recommendation;
}

/** answers[i] is the chosen option id for questions[i]. */
export function scoreQuiz(
  questions: readonly QuizQuestion[],
  answers: readonly (string | undefined)[],
): QuizResult {
  let coding = 0;
  let design = 0;
  questions.forEach((q, i) => {
    const chosen = q.options.find((o) => o.id === answers[i]);
    if (!chosen) return;
    coding += Math.min(1, chosen.points.coding);
    design += Math.min(1, chosen.points.design);
  });
  const max = questions.length || 1;
  return {
    coding,
    design,
    codingPercent: (coding / max) * 100,
    designPercent: (design / max) * 100,
    recommendation: coding > design ? "coding" : design > coding ? "graphic-design" : "both",
  };
}

/** A clear recommendation may prefill the optional focus preference; a tie leaves it unset. */
export function focusPreferenceFor(
  result: Pick<QuizResult, "recommendation">,
): FocusPreference | null {
  return result.recommendation === "both" ? null : result.recommendation;
}

/** 0 → "0%", 33.33… → "33,3%", 100 → "100%" (Indonesian decimal comma). */
export function formatPercent(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace(".", ",");
  return `${text}%`;
}
