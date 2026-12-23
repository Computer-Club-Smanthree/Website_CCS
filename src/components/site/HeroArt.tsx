import { useId } from "react";

import { cn } from "@/lib/utils";

/** One code row: indent step, then [width, fill class] bars laid out left to right. */
type CodeRow = { indent: number; bars: Array<[number, string]> };

const SOFT = "fill-ink-foreground/70";
const FAINT = "fill-ink-foreground/35";

// Rows 4-7 stay short on purpose: the design artboard rests over the empty lower-right of the window.
const CODE_ROWS: CodeRow[] = [
  {
    indent: 0,
    bars: [
      [46, "fill-gold"],
      [118, SOFT],
    ],
  },
  {
    indent: 1,
    bars: [
      [78, "fill-primary-glow"],
      [62, FAINT],
      [40, SOFT],
    ],
  },
  {
    indent: 1,
    bars: [
      [132, SOFT],
      [34, "fill-gold"],
    ],
  },
  {
    indent: 2,
    bars: [
      [58, "fill-primary-glow"],
      [44, FAINT],
    ],
  },
  { indent: 1, bars: [[96, SOFT]] },
  {
    indent: 0,
    bars: [
      [52, "fill-gold"],
      [64, "fill-primary-glow"],
    ],
  },
  { indent: 0, bars: [[84, FAINT]] },
];

const ROW_START_Y = 86;
const ROW_GAP = 31;
const CODE_X = 62;
const INDENT = 28;
const BAR_H = 11;
const BAR_GAP = 10;

/**
 * Hero illustration: a code window (Coding) and a design artboard (Graphic Design) drawn as a
 * single scalable scene, so proportions and layering stay identical at every screen size.
 */
export function HeroArt({ className }: { className?: string }) {
  const uid = useId();
  const windowClip = `${uid}-window`;
  const boardClip = `${uid}-board`;

  return (
    <svg
      viewBox="-6 -6 576 452"
      aria-hidden="true"
      focusable="false"
      className={cn("h-auto w-full overflow-visible", className)}
    >
      <defs>
        <clipPath id={windowClip}>
          <rect x="0" y="0" width="450" height="322" rx="22" />
        </clipPath>
        <clipPath id={boardClip}>
          <rect x="262" y="190" width="290" height="240" rx="26" />
        </clipPath>
      </defs>

      {/* Code window */}
      <g className="drop-shadow-[0_24px_36px_color-mix(in_oklab,var(--primary)_45%,transparent)]">
        <g clipPath={`url(#${windowClip})`}>
          <rect x="0" y="0" width="450" height="322" className="fill-ink" />
          <rect x="0" y="0" width="450" height="50" className="fill-ink-raised" />
          <rect x="0" y="50" width="450" height="1" className="fill-ink-foreground/15" />
          <circle cx="28" cy="25" r="6" className="fill-gold" />
          <circle cx="48" cy="25" r="6" className="fill-ink-foreground/40" />
          <circle cx="68" cy="25" r="6" className="fill-ink-foreground/40" />
          <text x="94" y="29.5" fontSize="12.5" className="fill-ink-muted font-mono">
            coding.division
          </text>
          {CODE_ROWS.map((row, i) => {
            const y = ROW_START_Y + i * ROW_GAP;
            let x = CODE_X + row.indent * INDENT;
            return (
              <g key={i}>
                <text
                  x="26"
                  y={y + 4}
                  fontSize="11"
                  textAnchor="middle"
                  className="fill-ink-muted/70 font-mono"
                >
                  {i + 1}
                </text>
                {row.bars.map(([width, fill], j) => {
                  const barX = x;
                  x += width + BAR_GAP;
                  return (
                    <rect
                      key={j}
                      x={barX}
                      y={y - BAR_H / 2}
                      width={width}
                      height={BAR_H}
                      rx={BAR_H / 2}
                      className={fill}
                    />
                  );
                })}
              </g>
            );
          })}
        </g>
        <rect
          x="0.75"
          y="0.75"
          width="448.5"
          height="320.5"
          rx="21.25"
          fill="none"
          strokeWidth="1.5"
          className="stroke-ink-foreground/20"
        />
      </g>

      {/* Colour palette chip: bridges the code window and the design artboard */}
      <g className="drop-shadow-[0_10px_16px_color-mix(in_oklab,var(--ink)_70%,transparent)]">
        <rect x="388" y="96" width="136" height="46" rx="23" className="fill-ink-raised" />
        <rect
          x="388.75"
          y="96.75"
          width="134.5"
          height="44.5"
          rx="22.25"
          fill="none"
          strokeWidth="1.5"
          className="stroke-ink-foreground/20"
        />
        <circle cx="418" cy="119" r="11" className="fill-gold" />
        <circle cx="456" cy="119" r="11" className="fill-primary-glow" />
        <circle cx="494" cy="119" r="11" className="fill-ink-foreground" />
      </g>

      {/* Design artboard: tilted slightly, with an ink outline so it sits cleanly above the window */}
      <g
        transform="rotate(3 407 310)"
        className="drop-shadow-[0_22px_30px_color-mix(in_oklab,var(--ink)_85%,transparent)]"
      >
        <rect x="256" y="184" width="302" height="252" rx="32" className="fill-ink" />
        <g clipPath={`url(#${boardClip})`}>
          <rect x="262" y="190" width="290" height="240" className="fill-gold-soft" />
          <circle cx="296" cy="214" r="92" className="fill-gold" />
          <circle cx="552" cy="430" r="104" className="fill-primary" />
          <text
            x="414"
            y="296"
            fontSize="88"
            className="fill-foreground font-display font-bold tracking-tight"
          >
            Aa
          </text>
          <rect x="418" y="312" width="64" height="7" rx="3.5" className="fill-foreground" />
          <rect
            x="300"
            y="338"
            width="56"
            height="56"
            rx="12"
            fill="none"
            strokeWidth="7"
            transform="rotate(-10 328 366)"
            className="stroke-foreground"
          />
        </g>
      </g>
    </svg>
  );
}
