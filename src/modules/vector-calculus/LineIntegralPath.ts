export type Point = readonly [number, number]
export type Force = (point: Point) => Point

export const wind: Force = () => [2, 0]
export const shear: Force = ([x]) => [0, x]
export const dot = ([x, y]: Point, [u, v]: Point) => x * u + y * v
export const subtract = ([x, y]: Point, [u, v]: Point): Point => [x - u, y - v]
export const between = ([x, y]: Point, [u, v]: Point, fraction: number): Point =>
  [x + (u - x) * fraction, y + (v - y) * fraction]

export const start: Point = [-2, -1]
export const finish: Point = [2, 1]
export const lower = [start, [2, -1], finish] as const
export const upper = [start, [-2, 1], finish] as const
export const curve = (t: number): Point => [4 * t - 2, 2 * t - 1 + 1.25 * Math.sin(Math.PI * t)]

export function track(points: readonly Point[], field: Force) {
  let total = 0
  const segments = points.slice(1).map((end, i) => {
    const start = points[i]
    const step = subtract(end, start)
    const sample = between(start, end, .5)
    const force = field(sample)
    const work = dot(force, step)
    const previous = total
    total += work
    return { start, end, step, sample, force, work, previous }
  })
  return { points, segments, total }
}

export type Track = ReturnType<typeof track>

export function travel(path: Track, progress: number) {
  const scaled = progress * path.segments.length
  const index = Math.min(path.segments.length - 1, Math.floor(scaled))
  const segment = path.segments[index]
  const fraction = scaled - index
  return {
    point: between(segment.start, segment.end, fraction),
    total: segment.previous + fraction * segment.work,
    segment,
  }
}
