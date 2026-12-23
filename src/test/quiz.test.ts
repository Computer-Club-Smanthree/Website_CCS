import { describe, expect, it } from "vitest";

import { QUESTIONS, type QuizQuestion } from "@/content/quiz.config";
import { formatPercent, scoreQuiz } from "@/lib/quiz";
import { Circle } from "lucide-react";

const opt = (id: string, coding: 0 | 1, design: 0 | 1) => ({
  id,
  label: id,
  icon: Circle,
  points: { coding, design },
});
const questions: QuizQuestion[] = ["1", "2", "3"].map((n) => ({
  id: n,
  theme: "",
  text: "",
  options: [opt(`${n}c`, 1, 0), opt(`${n}d`, 0, 1), opt(`${n}b`, 1, 1), opt(`${n}n`, 0, 0)],
}));

describe("quiz scoring", () => {
  it("gives each division score / 3 x 100", () => {
    const r = scoreQuiz(questions, ["1c", "2c", "3d"]);
    expect([r.coding, r.design]).toEqual([2, 1]);
    expect(formatPercent(r.codingPercent)).toBe("66,7%");
    expect(formatPercent(r.designPercent)).toBe("33,3%");
    expect(r.recommendation).toBe("coding");
  });

  it("caps each division at 3 points and 100%", () => {
    const r = scoreQuiz(questions, ["1b", "2b", "3b"]);
    expect([r.coding, r.design]).toEqual([3, 3]);
    expect(formatPercent(r.codingPercent)).toBe("100%");
  });

  it("recommends the higher-scoring division", () => {
    expect(scoreQuiz(questions, ["1d", "2d", "3c"]).recommendation).toBe("graphic-design");
  });

  it("recommends both divisions on a tie, including 0–0", () => {
    expect(scoreQuiz(questions, ["1c", "2d", "3n"]).recommendation).toBe("both");
    const zero = scoreQuiz(questions, ["1n", "2n", "3n"]);
    expect(zero.recommendation).toBe("both");
    expect(formatPercent(zero.codingPercent)).toBe("0%");
  });

  it("configured quiz has 3 questions of 4 options, max 1 point per division", () => {
    expect(QUESTIONS).toHaveLength(3);
    for (const q of QUESTIONS) {
      expect(q.options).toHaveLength(4);
      for (const o of q.options) {
        expect([0, 1]).toContain(o.points.coding);
        expect([0, 1]).toContain(o.points.design);
      }
    }
  });
});
