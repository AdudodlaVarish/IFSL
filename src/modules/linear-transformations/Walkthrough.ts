export type Point = { x: number, y: number }
export type Shape = { cyan: Point, coral: Point }
export type Continuation = { from: Shape, to: Shape, start: number, end: number }
type Frame = readonly [milliseconds: number, shape: Shape]

function shape(cyanX: number, cyanY: number, coralX: number, coralY: number): Shape {
  return { cyan: { x: cyanX, y: cyanY }, coral: { x: coralX, y: coralY } }
}

export const square = shape(1, 0, 0, 1)
export const tilted = shape(1, .5, .5, 1)
export const challengeStart = shape(1, .5, 0, 1)

const flat = shape(1, 0, .35, 0)
const reflected = shape(1, 0, 0, -1)
const sheared = shape(1, 0, .5, 1)
const raised = shape(1, 0, .5, 1.3)
const steepBase = shape(.85, .75, .5, 1)

// Each beat starts with the pose at the end of the previous one.
const tracks: readonly (readonly Frame[])[] = [
  [[0, square], [1500, square], [3200, flat], [4000, flat], [5500, reflected],
    [7000, reflected], [8700, square]],
  [[0, square], [900, square], [2500, sheared], [3450, sheared],
    [4700, raised], [5450, raised], [6400, sheared]],
  [[0, sheared], [1100, sheared], [3500, steepBase], [5450, steepBase], [7600, tilted], [9000, tilted]],
  [[0, tilted], [2800, tilted], [4550, challengeStart], [6500, challengeStart]],
]

export const animatedBeats = tracks.length

export function duration(beat: number) {
  return tracks[beat].at(-1)![0]
}

export function blend(result: Shape, from: Shape, to: Shape, fraction: number) {
  const t = fraction * fraction * (3 - 2 * fraction)
  result.cyan.x = from.cyan.x + (to.cyan.x - from.cyan.x) * t
  result.cyan.y = from.cyan.y + (to.cyan.y - from.cyan.y) * t
  result.coral.x = from.coral.x + (to.coral.x - from.coral.x) * t
  result.coral.y = from.coral.y + (to.coral.y - from.coral.y) * t
}

export function sample(result: Shape, beat: number, elapsed: number) {
  const track = tracks[beat]
  const next = track.findIndex(([time]) => time >= elapsed && time > 0)
  const [start, from] = track[next - 1]
  const [end, to] = track[next]
  blend(result, from, to, (elapsed - start) / (end - start))
}

function matches(a: Shape, b: Shape) {
  return a.cyan.x === b.cyan.x && a.cyan.y === b.cyan.y &&
    a.coral.x === b.coral.x && a.coral.y === b.coral.y
}

export function continueFrom(beat: number, elapsed: number, from: Shape): Continuation | undefined {
  const authored = shape(0, 0, 0, 0)
  sample(authored, beat, elapsed)
  if (matches(from, authored)) return

  // Skip keyframes that would bring the displayed shape back to the old pose.
  const track = tracks[beat]
  const [end, to] = track.find(([time, pose]) => time > elapsed && !matches(pose, authored)) ?? track.at(-1)!
  return { from, to, start: elapsed, end }
}
