type State = { failures: number[]; openUntil: number };

const states = new Map<string, State>();

const WINDOW_MS = 5 * 60 * 1000;
const OPEN_MS = 10 * 60 * 1000;
const FAILURE_THRESHOLD = 5;

export function circuitOpen(providerId: string, now = Date.now()) {
  const state = states.get(providerId);
  if (!state) return false;
  if (state.openUntil > now) return true;
  return false;
}

export function recordSmsFailure(providerId: string, now = Date.now()) {
  const state = states.get(providerId) ?? { failures: [], openUntil: 0 };
  state.failures = state.failures.filter((t) => now - t < WINDOW_MS);
  state.failures.push(now);
  if (state.failures.length >= FAILURE_THRESHOLD) {
    state.openUntil = now + OPEN_MS;
    state.failures = [];
  }
  states.set(providerId, state);
}

export function recordSmsSuccess(providerId: string) {
  states.delete(providerId);
}

export function resetCircuitState() {
  states.clear();
}