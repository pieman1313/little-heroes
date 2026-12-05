/**
 * When a downloaded update may be applied: only while the home screen is showing, and never
 * while a grown-up is typing in the parent gate. Never during a game or in the parent area.
 */
export function canApplyUpdate(state: {
  route: string;
  waiting: boolean;
  gateOpen: boolean;
}): boolean {
  return state.waiting && state.route === 'home' && !state.gateOpen;
}

/** How long the home screen must be showing before an update is applied, in ms. */
export const UPDATE_DELAY_MS = 1500;
