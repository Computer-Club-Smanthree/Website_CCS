import { Outlet, createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { Toaster } from "@/components/ui/sonner";
import { ScenarioContext, type Scenario } from "@/lib/admin/scenario";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow" }] }),
  component: AdminLayout,
});

function AdminLayout() {
  const [scenario, setScenario] = useState<Scenario>("demo");
  const value = useMemo(() => ({ scenario, setScenario }), [scenario]);
  return (
    <ScenarioContext.Provider value={value}>
      <Outlet />
      <Toaster position="top-right" />
    </ScenarioContext.Provider>
  );
}
