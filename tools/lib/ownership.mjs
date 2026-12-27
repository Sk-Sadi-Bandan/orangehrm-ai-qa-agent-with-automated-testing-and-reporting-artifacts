/** One owner at a time. Pure state changes. */
export function assertOwner(state, by) {
  if (!by) throw new Error('by is required');
  if (state.owner !== by) throw new Error(state.owner ? `feature owned by ${state.owner}` : 'feature has no owner; run claim first');
}
export function claimFeature(state, by, now, force = false) {
  if (!by) throw new Error('by is required');
  if (state.owner && state.owner !== by && !force) throw new Error(`feature owned by ${state.owner}`);
  return { ...state, owner: by, lastActor: by, updatedAt: now };
}
export function handoffFeature(state, by, now) {
  assertOwner(state, by);
  return { ...state, owner: null, lastActor: by, updatedAt: now };
}
