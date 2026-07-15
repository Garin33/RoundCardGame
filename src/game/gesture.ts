export const MIN_SWIPE_DISTANCE = 24;

export function calculateSwipePower(distance: number, viewportSize: number) {
  const fullPowerDistance = Math.max(viewportSize * 0.55, 120);
  const normalized = Math.max(0, Math.min(distance / fullPowerDistance, 1));
  return 0.35 + normalized * 0.65;
}
