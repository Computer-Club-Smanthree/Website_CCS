import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { DIVISIONS, DIVISION_LIST, type DivisionId } from "@/content/divisions";
import { QUESTIONS } from "@/content/quiz.config";
import { formatPercent, scoreQuiz } from "@/lib/quiz";
import { cn } from "@/lib/utils";

import { JoinButton } from "./JoinButton";

type Answers = (string | undefined)[];
const emptyAnswers = (): Answers => QUESTIONS.map(() => undefined);

export function Quiz() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>(emptyAnswers);
  const [showError, setShowError] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const total = QUESTIONS.length;
  const done = step >= total;

  // Move focus to the new question / result after Next, Back or Retake (not on first load).
  useEffect(() => {
    if (moved.current) headingRef.current?.focus();
  }, [step]);

  const go = (next: number) => {
    moved.current = true;
    setShowError(false);
    setStep(next);
  };

  const next = () => {
    if (!answers[step]) {
      setShowError(true);
      return;
    }
    go(step + 1);
  };

  const retake = () => {
    setAnswers(emptyAnswers());
    go(0);
  };

  const question = QUESTIONS[step];

  return (
    <div className="rounded-3xl border border-border bg-card p-5 shadow-lift sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <ol aria-label="Langkah kuis" className="flex items-center gap-2">
          {QUESTIONS.map((q, i) => {
            const state = i < step ? "done" : i === step ? "current" : "todo";
            return (
              <li
                key={q.id}
                className="flex items-center gap-2"
                aria-current={state === "current" ? "step" : undefined}
              >
                <span
                  className={cn(
                    "flex size-9 items-center justify-center rounded-full border-2 font-mono text-sm font-semibold",
                    state === "done" && "border-primary bg-primary text-primary-foreground",
                    state === "current" && "border-primary bg-gold text-gold-foreground",
                    state === "todo" && "border-border text-muted-foreground",
                  )}
                >
                  {state === "done" ? <Check className="size-4" aria-hidden="true" /> : i + 1}
                  <span className="sr-only">
                    {state === "done"
                      ? `Pertanyaan ${i + 1}, selesai`
                      : state === "current"
                        ? ", sedang dijawab"
                        : ", belum dijawab"}
                  </span>
                </span>
                {i < total - 1 ? (
                  <span
                    className={cn("h-0.5 w-6 sm:w-10", i < step ? "bg-primary" : "bg-border")}
                    aria-hidden="true"
                  />
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>

      {!done && question ? (
        <div className="mt-7">
          <fieldset>
            <legend className="w-full">
              <span className="font-mono text-xs uppercase tracking-wider text-primary">
                Pertanyaan {step + 1} dari {total} · {question.theme}
              </span>
              <h3
                ref={headingRef}
                tabIndex={-1}
                className="mt-2 text-xl font-bold text-balance outline-hidden sm:text-2xl"
              >
                {question.text}
              </h3>
            </legend>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {question.options.map((o) => {
                const Icon = o.icon;
                const checked = answers[step] === o.id;
                return (
                  <label key={o.id} className="relative block cursor-pointer">
                    <input
                      type="radio"
                      name={question.id}
                      value={o.id}
                      checked={checked}
                      onChange={() => {
                        setShowError(false);
                        setAnswers((prev) => prev.map((a, i) => (i === step ? o.id : a)));
                      }}
                      className="peer sr-only"
                    />
                    <span
                      className={cn(
                        "flex h-full items-center gap-4 rounded-2xl border-2 p-4 transition-colors peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring",
                        checked
                          ? "border-primary bg-accent"
                          : "border-border bg-background hover:border-primary/50",
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-12 shrink-0 items-center justify-center rounded-xl",
                          checked
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary text-primary",
                        )}
                      >
                        <Icon className="size-6" aria-hidden="true" />
                      </span>
                      <span className="text-sm font-medium sm:text-base">{o.label}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
          <p
            role="alert"
            className={cn("mt-4 text-sm font-medium text-destructive", !showError && "sr-only")}
          >
            {showError ? "Pilih satu jawaban dulu untuk melanjutkan." : ""}
          </p>
          <div className="mt-6 flex items-center justify-between gap-3">
            <Button variant="outline" size="lg" onClick={() => go(step - 1)} disabled={step === 0}>
              <ArrowLeft aria-hidden="true" /> Kembali
            </Button>
            <Button size="lg" onClick={next}>
              {step === total - 1 ? "Lihat hasil" : "Lanjut"} <ArrowRight aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : (
        <QuizResultView answers={answers} headingRef={headingRef} onRetake={retake} />
      )}
    </div>
  );
}

function QuizResultView({
  answers,
  headingRef,
  onRetake,
}: {
  answers: Answers;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onRetake: () => void;
}) {
  const result = scoreQuiz(QUESTIONS, answers);
  const tie = result.recommendation === "both";
  const percents: Record<DivisionId, number> = {
    coding: result.codingPercent,
    "graphic-design": result.designPercent,
  };
  const recommended = DIVISION_LIST.filter((d) => tie || d.id === result.recommendation);

  return (
    <div className="mt-7" data-testid="quiz-result">
      <p className="font-mono text-xs uppercase tracking-wider text-primary">Hasil kuis minat</p>
      <h3
        ref={headingRef}
        tabIndex={-1}
        className="mt-2 text-2xl font-bold text-balance outline-hidden sm:text-3xl"
      >
        {tie
          ? "Minatmu seimbang — Coding dan Graphic Design sama-sama cocok dijelajahi"
          : `Minatmu lebih condong ke ${DIVISIONS[result.recommendation as DivisionId].name}`}
      </h3>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        Kuis ini hanya membantu mengenali minat belajar, bukan tes kemampuan atau syarat masuk. Di
        CCS, setiap anggota belajar dan berkarya di Coding maupun Graphic Design.
      </p>

      <div className="mt-6 space-y-4">
        {DIVISION_LIST.map((d) => {
          const pct = percents[d.id];
          const highlighted = tie || d.id === result.recommendation;
          return (
            <div
              key={d.id}
              className={cn(
                "rounded-2xl border-2 p-4",
                highlighted ? "border-primary bg-accent" : "border-border",
              )}
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-semibold">
                  {d.name}
                  {highlighted ? (
                    <span className="ml-2 text-xs font-medium text-primary">· Sesuai minat</span>
                  ) : null}
                </span>
                <span className="font-mono text-lg font-semibold" data-testid={`quiz-pct-${d.id}`}>
                  {formatPercent(pct)}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label={`Kecocokan minat ${d.name}`}
                aria-valuenow={Math.round(pct)}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-3 h-3 overflow-hidden rounded-full bg-secondary"
              >
                <div
                  className={cn(
                    "h-full rounded-full transition-[width] duration-700",
                    d.id === "coding" ? "bg-primary" : "bg-gold",
                  )}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-7 flex flex-wrap gap-3">
        {recommended.map((d) => (
          <Button key={d.id} asChild variant="outline" size="lg">
            <Link to={d.to}>Jelajahi {d.shortName}</Link>
          </Button>
        ))}
        <JoinButton choice={result.recommendation} variant="default">
          {tie
            ? "Gabung CCS"
            : `Gabung CCS · minat ${DIVISIONS[result.recommendation as DivisionId].shortName}`}
          <ArrowRight aria-hidden="true" />
        </JoinButton>
      </div>
      <p className="mt-4 text-sm text-muted-foreground">
        {tie
          ? "Kamu bisa memilih minat utama di formulir, atau membiarkannya kosong."
          : "Minat ini akan terisi otomatis di formulir dan tetap bisa kamu ubah."}
      </p>
      <div className="mt-5 border-t border-border pt-5">
        <Button variant="ghost" className="min-h-11" onClick={onRetake}>
          <RotateCcw aria-hidden="true" /> Ulangi kuis
        </Button>
      </div>
    </div>
  );
}
