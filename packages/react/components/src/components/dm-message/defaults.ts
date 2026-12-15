import { message } from "../message";

let initialized = false;

export function ensureDmMessageConfig() {
  message.config({ duration: 3, maxCount: 3 });
}

// Keep the side effect in both public entry points so bundlers can discard
// unused shared chunks. Loading the second entry must preserve user overrides.
export function initializeDmMessage() {
  if (initialized) return;
  initialized = true;
  ensureDmMessageConfig();
}
