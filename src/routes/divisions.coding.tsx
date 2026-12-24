import { createFileRoute } from "@tanstack/react-router";

import { DivisionDetail } from "@/components/site/DivisionDetail";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/divisions/coding")({
  head: () =>
    pageHead(
      "Coding Division",
      "Coding Division CCS: Programming Fundamentals & Algorithms, Data Science & AI, serta Robotics & IoT.",
    ),
  component: () => <DivisionDetail id="coding" />,
});
