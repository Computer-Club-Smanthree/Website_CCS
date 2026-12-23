import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { Button, type ButtonProps } from "@/components/ui/button";
import type { JoinChoice } from "@/lib/recruitment";

/**
 * Opens the recruitment form. Membership always includes both divisions; the choice
 * only prefills the optional focus preference ("Kamu lebih cocok yang mana?").
 */
export function JoinButton({
  choice,
  children,
  variant = "gold",
  size = "lg",
  className,
}: {
  choice?: JoinChoice;
  children: ReactNode;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
}) {
  return (
    <Button asChild variant={variant} size={size} className={className}>
      <Link
        to="/recruitment"
        search={choice && choice !== "both" ? { fokus: choice } : {}}
        hash="formulir"
      >
        {children}
      </Link>
    </Button>
  );
}
