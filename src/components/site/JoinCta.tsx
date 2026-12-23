import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

import { JoinButton } from "./JoinButton";
import { Container } from "./Section";

/**
 * The recurring recruitment call-to-action band.
 * Default copy is used by code-managed pages such as /recruitment; included pages
 * pass copy from their published CMS document.
 */
export function JoinCta({
  eyebrow = "Rekrutmen · Always Open",
  title = "Pendaftaran CCS selalu terbuka",
  text = "Tertarik menjelajahi teknologi dan desain? Isi formulir pendaftaran, lalu pengurus CCS akan membantu langkah berikutnya.",
  buttonLabel = "Gabung CCS",
}: {
  eyebrow?: string;
  title?: string;
  text?: string;
  buttonLabel?: ReactNode;
}) {
  return (
    <section className="py-16 sm:py-20" aria-labelledby="join-cta-title">
      <Container>
        <div className="relative overflow-hidden rounded-3xl bg-primary px-6 py-12 text-primary-foreground shadow-lift sm:px-12 sm:py-14">
          <div className="bg-grid absolute inset-0 opacity-70" aria-hidden="true" />
          <div
            className="absolute -bottom-16 -right-10 size-56 rounded-full bg-gold"
            aria-hidden="true"
          />
          <div className="relative max-w-xl [--ring:var(--gold)]">
            <p className="mb-3 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-gold">
              {eyebrow}
            </p>
            <h2 id="join-cta-title" className="text-3xl font-bold text-balance sm:text-4xl">
              {title}
            </h2>
            <p className="mt-4 text-base leading-relaxed text-primary-foreground/85">{text}</p>
            <div className="mt-7">
              <JoinButton className="h-auto min-h-11 max-w-full whitespace-normal py-2 text-left">
                {buttonLabel} <ArrowRight aria-hidden="true" />
              </JoinButton>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
