import { createContext, useContext } from "react";

/** Review aid: lets a reviewer see the empty, loading and error screens of every admin module. */
export type Scenario = "demo" | "empty" | "loading" | "error";

export const SCENARIOS: readonly { value: Scenario; label: string }[] = [
  { value: "demo", label: "Data demo" },
  { value: "empty", label: "Kosong" },
  { value: "loading", label: "Memuat" },
  { value: "error", label: "Galat" },
];

export const ScenarioContext = createContext<{
  scenario: Scenario;
  setScenario: (s: Scenario) => void;
}>({
  scenario: "demo",
  setScenario: () => {},
});

export const useScenario = () => useContext(ScenarioContext);
