export type Point = readonly [number, number]

export const dot = ([x, y]: Point, [u, v]: Point) => x * u + y * v
export const subtract = ([x, y]: Point, [u, v]: Point): Point => [x - u, y - v]
export const between = ([x, y]: Point, [u, v]: Point, fraction: number): Point =>
  [x + (u - x) * fraction, y + (v - y) * fraction]
