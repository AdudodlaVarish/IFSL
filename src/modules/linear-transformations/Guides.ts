import type { Scene } from './Lesson.js'
import type { Point } from './Walkthrough.js'

type Plot = (x: number, y: number) => string

export function createGuides(plot: SVGSVGElement, onPlot: Plot) {
  const group = plot.querySelector('.det-guides')!
  const track = group.querySelector('.det-guide-track')!
  const base = group.querySelector('.det-guide-base')!
  const height = group.querySelector('.det-guide-height')!
  const right = group.querySelector('.det-guide-right')!
  const normal = group.querySelector('.det-guide-normal')!
  const turn = group.querySelector('.det-guide-turn')!
  const projection = group.querySelector('.det-guide-projection')!
  const rectangle = group.querySelector('.det-proof-rectangle')!
  const projectionDot = group.querySelector('.det-proof-foot')!
  const lengthMarks = group.querySelector('.det-proof-length-marks')!
  const baseLabel = group.querySelector('.det-proof-base-label')!
  const hLabel = group.querySelector('.det-height-label')!
  const nLabel = group.querySelector('.det-normal-label')!

  function line(path: Element, start: Point, end: Point) {
    path.setAttribute('d', `M${onPlot(start.x, start.y)}L${onPlot(end.x, end.y)}`)
  }

  function across(path: Element, center: Point, u: Point, reach: number) {
    line(path, { x: center.x - reach * u.x, y: center.y - reach * u.y },
      { x: center.x + reach * u.x, y: center.y + reach * u.y })
  }

  function label(element: Element, x: number, y: number) {
    element.setAttribute('transform', `translate(${onPlot(x, y)})`)
  }

  function rightAngle(at: Point, u: Point, n: Point, side: number, rise: number, size: number) {
    const x = u.x * side * size, y = u.y * side * size
    const nx = n.x * rise * size, ny = n.y * rise * size
    right.setAttribute('d', size > 0 ? `M${onPlot(at.x + x, at.y + y)}L${onPlot(at.x + x + nx, at.y + y + ny)}L${onPlot(at.x + nx, at.y + ny)}` : '')
  }

  return (scene: Scene, cyan: Point, coral: Point, value: number, length: number, unit: number, reach: number, quarterTurn: number) => {
    if (scene === 'flip' || scene === 'explore') return
    group.toggleAttribute('data-zero-base', length === 0)
    if (!length) return

    const origin = { x: 0, y: 0 }
    const u = { x: cyan.x / length, y: cyan.y / length }
    const n = { x: -u.y, y: u.x }
    const h = value / length
    const along = u.x * coral.x + u.y * coral.y
    const baseFoot = { x: along * u.x, y: along * u.y }
    const normalFoot = { x: h * n.x, y: h * n.y }
    const rightSize = Math.min(9 / unit, Math.abs(h) * .45)

    if (scene === 'challenge') {
      across(track, { x: n.x / length, y: n.y / length }, u, reach)
      return
    }
    if (scene === 'shear') across(track, { x: 0, y: 1 }, u, reach)
    if (scene === 'height') across(base, origin, u, reach)

    if (scene === 'formula') {
      const angle = quarterTurn * Math.PI / 2
      const cos = Math.cos(angle), sin = Math.sin(angle)
      const tip = quarterTurn === 1 ? { x: -cyan.y, y: cyan.x } :
        { x: cyan.x * cos - cyan.y * sin, y: cyan.x * sin + cyan.y * cos }
      line(normal, origin, tip)
      const radius = Math.min(27, length * unit * .45)
      const r = radius / unit
      turn.setAttribute('d', quarterTurn > 0 ?
        `M${onPlot(u.x * r, u.y * r)}A${radius},${radius} 0 0 0 ${onPlot(tip.x * r / length, tip.y * r / length)}` : '')
      if (quarterTurn < 1) return

      // The slide to the projection is parallel to the base, so the height stays fixed.
      rectangle.setAttribute('points', [onPlot(0, 0), onPlot(cyan.x, cyan.y),
        onPlot(cyan.x + normalFoot.x, cyan.y + normalFoot.y), onPlot(normalFoot.x, normalFoot.y)].join(' '))
      rectangle.toggleAttribute('data-flat', h === 0)
      label(projectionDot, normalFoot.x, normalFoot.y)
      projectionDot.toggleAttribute('data-flat', h === 0)
      const outside = (h < 0 ? 15 : -15) / unit
      label(baseLabel, cyan.x / 2 + n.x * outside, cyan.y / 2 + n.y * outside)
      baseLabel.toggleAttribute('data-short', length * unit < 45)
      const tick = 6 / unit
      const mark = length * .73
      lengthMarks.setAttribute('d', length * unit < 45 ? '' :
        `M${onPlot(u.x * mark - n.x * tick, u.y * mark - n.y * tick)}L${onPlot(u.x * mark + n.x * tick, u.y * mark + n.y * tick)}` +
        `M${onPlot(n.x * mark - u.x * tick, n.y * mark - u.y * tick)}L${onPlot(n.x * mark + u.x * tick, n.y * mark + u.y * tick)}`)
      if (Math.abs(along) * unit > 8) {
        line(height, origin, normalFoot)
        line(projection, coral, normalFoot)
        rightAngle(normalFoot, u, n, Math.sign(along), -Math.sign(h), Math.min(rightSize, Math.abs(along) * .45))
      } else {
        // Offset the height dimension so it stays visible beside the coral side of the rectangle.
        const offset = { x: -u.x * 7 / unit, y: -u.y * 7 / unit }
        line(height, offset, { x: normalFoot.x + offset.x, y: normalFoot.y + offset.y })
        projection.removeAttribute('d')
        rightAngle(origin, u, n, 1, Math.sign(h), rightSize)
      }
      label(nLabel, -cyan.y - 11 / unit, cyan.x + 5 / unit)
    } else {
      line(height, baseFoot, coral)
      rightAngle(baseFoot, u, n, along < 0 ? 1 : -1, Math.sign(h), rightSize)
    }

    const offset = scene === 'formula' ? origin : baseFoot
    const labelOffset = (scene === 'formula' && Math.abs(along) * unit <= 8 ? 17 : 11) / unit
    const labelSide = scene === 'formula' ? -1 : 1
    const symbol = scene === 'shear' ? 'y' : 'h'
    if (hLabel.textContent !== symbol) hLabel.textContent = symbol
    label(hLabel, offset.x + normalFoot.x / 2 + labelSide * u.x * labelOffset,
      offset.y + normalFoot.y / 2 + labelSide * u.y * labelOffset)
    hLabel.toggleAttribute('data-short', Math.abs(h) * unit < 22)
  }
}
