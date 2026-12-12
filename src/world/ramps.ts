// Shared by collision, the snow mesh, route hints and the rider's preload.
export const ramps = [
  { distance: 92, lane: 0, runUp: 9, height: 1.2 },
  { distance: 218, lane: -3, runUp: 22, height: 2.55 },
  { distance: 386, lane: 4, runUp: 8, height: 1.05 },
  { distance: 653, lane: 0, runUp: 25, height: 2.9 },
  { distance: 921, lane: -4, runUp: 10, height: 1.4 },
  { distance: 1176, lane: 2, runUp: 23, height: 2.7 },
]
export const runOut = 6
export const halfWidth = 3.1
export function lipHeight(offset: number, lateral: number, ramp: typeof ramps[number]) {
  if (offset <= -ramp.runUp || offset >= runOut || Math.abs(lateral) >= halfWidth) return 0
  const u = offset <= 0 ? 1 + offset / ramp.runUp : 1 - offset / runOut
  const edge = Math.max(0, Math.min(1, (halfWidth - Math.abs(lateral)) / .85))
  return ramp.height * u * u * (3 - 2 * u) * edge
}
