import { createFileRoute } from "@tanstack/react-router";

import { DivisionDetail } from "@/components/site/DivisionDetail";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/divisions/graphic-design")({
  head: () =>
    pageHead(
      "Graphic Design Division",
      "Graphic Design Division CCS: Design Fundamentals, Poster & Social Media Design, serta Typography & Layout.",
    ),
  component: () => <DivisionDetail id="graphic-design" />,
});
