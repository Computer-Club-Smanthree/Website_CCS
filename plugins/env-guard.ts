import { getEnv } from "../src/server/env";

// Nitro runs server plugins once at startup, before serving requests.
// This makes production misconfiguration (for example an empty session secret) fail fast.
export default function envGuard() {
  getEnv();
}
