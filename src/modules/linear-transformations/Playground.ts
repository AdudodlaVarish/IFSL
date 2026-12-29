import { RenderLoop } from '../../engine/core/RenderLoop.js'
import { createGuides } from './Guides.js'
import { startLesson } from './Lesson.js'
import type { Point } from './Walkthrough.js'

function format(value: number) {
  const display = value !== 0 && Math.abs(value) < .005 ? value.toExponential(1) : value.toFixed(2)
  return display.replaceAll('-', '−')
}

export function startPlayground(root: HTMLElement) {
  const plot = root.querySelector<SVGSVGElement>('.det-plot')!
  const playfield = root.querySelector<HTMLElement>('.det-playfield')!
  const grid = plot.querySelector<SVGPatternElement>('#det-grid')!
  const gridLines = grid.querySelector('path')!
  const axes = plot.querySelector('.det-axes')!
  const xLabel = plot.querySelector('.det-axis-x')!
  const yLabel = plot.querySelector('.det-axis-y')!
  const reference = plot.querySelector('.det-reference')!
  const shape = plot.querySelector('.det-shape')!
  const corner = plot.querySelector('.det-corner')!
  const origin = plot.querySelector('.det-origin')!
  const determinant = root.querySelector('#det-value')!
  const area = root.querySelector('#det-area')!
  const orientation = root.querySelector('#det-orientation')!
  const zoomOut = root.querySelector<HTMLButtonElement>('[aria-label="Zoom out"]')!
  const zoomIn = root.querySelector<HTMLButtonElement>('[aria-label="Zoom in"]')!

  const cyan: Point = { x: 1, y: 0 }
  const coral: Point = { x: 0, y: 1 }
  let width = 0, height = 0, unit = 1
  let centerX = 0, centerY = 0, limitX = 0, limitY = 0
  let roomX = 1, roomY = 1, baseUnit = 1, zoom = 1
  let onScreen = false
  const loop = new RenderLoop(draw)
  const requestDraw = loop.request

  function onPlot(x: number, y: number) {
    return `${centerX + x * unit},${centerY - y * unit}`
  }

  const drawGuides = createGuides(plot, onPlot)

  function position(element: Element, x: number, y: number) {
    element.setAttribute('x', String(x))
    element.setAttribute('y', String(y))
  }

  function handle(color: string, point: Point) {
    const knob = plot.querySelector<SVGGElement>(`.det-handle.det-${color}`)!
    const arrow = plot.querySelector<SVGPathElement>(`.det-arrow.det-${color}`)!
    let drag: { id: number, clientX: number, clientY: number, start: Point } | undefined

    function locked() { return color === 'cyan' && lesson.locked() }

    function cancel() {
      if (!drag) return
      const id = drag.id
      drag = undefined
      knob.removeAttribute('data-dragging')
      if (knob.hasPointerCapture(id)) knob.releasePointerCapture(id)
    }

    function setPoint(x: number, y: number, snap: boolean) {
      function bounded(value: number, limit: number) {
        const nearest = Math.round(value)
        const target = snap && Math.abs(nearest - value) * unit < 4 ? nearest : value
        return Math.max(-limit, Math.min(limit, Math.round(target * 1e7) / 1e7))
      }
      let nextX = bounded(x, limitX)
      let nextY = bounded(y, limitY)
      if (lesson.scene() === 'challenge') {
        // Project nearby points onto the line det(cyan, coral) = 1.
        const lengthSquared = cyan.x * cyan.x + cyan.y * cyan.y
        const correction = (1 - cyan.x * nextY + cyan.y * nextX) / lengthSquared
        const guidedX = nextX - cyan.y * correction
        const guidedY = nextY + cyan.x * correction
        if (Math.abs(correction) * Math.sqrt(lengthSquared) * unit < 6 &&
          Math.abs(guidedX) <= limitX && Math.abs(guidedY) <= limitY) {
          nextX = guidedX
          nextY = guidedY
        }
      }
      if (nextX === point.x && nextY === point.y) return
      point.x = nextX
      point.y = nextY
      lesson.edited()
      requestDraw()
    }

    knob.onpointerdown = event => {
      if (event.button !== 0 || drag || locked()) return
      lesson.grab()
      drag = { id: event.pointerId, clientX: event.clientX, clientY: event.clientY, start: { ...point } }
      knob.setPointerCapture(event.pointerId)
      knob.setAttribute('data-dragging', '')
    }
    knob.onpointermove = event => {
      if (event.pointerId !== drag?.id) return
      setPoint(drag.start.x + (event.clientX - drag.clientX) / unit,
        drag.start.y - (event.clientY - drag.clientY) / unit, true)
    }
    knob.onpointerup = knob.onpointercancel = knob.onlostpointercapture = event => {
      if (event.pointerId !== drag?.id) return
      cancel()
    }
    knob.onkeydown = event => {
      if (locked()) return
      const step = event.shiftKey ? .25 : .1
      const x = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0
      const y = event.key === 'ArrowDown' ? -step : event.key === 'ArrowUp' ? step : 0
      if (!x && !y) return
      event.preventDefault()
      lesson.grab()
      setPoint(point.x + x, point.y + y, false)
    }

    function paint(shown = point) {
      knob.setAttribute('transform', `translate(${onPlot(shown.x, shown.y)})`)
      const length = Math.hypot(shown.x, shown.y) * unit - 20
      if (length <= 8) {
        arrow.removeAttribute('d')
        return
      }
      const angle = Math.atan2(-shown.y, shown.x) * 180 / Math.PI
      const tip = Math.min(11, length / 2)
      arrow.setAttribute('transform', `translate(${onPlot(0, 0)}) rotate(${angle})`)
      arrow.setAttribute('d', `M0 -2.5H${length - tip}V-6L${length} 0 ${length - tip} 6V2.5H0Z`)
    }
    return { paint, cancel }
  }

  const cyanHandle = handle('cyan', cyan)
  const coralHandle = handle('coral', coral)
  const lesson = startLesson(root, { cyan, coral }, () => {
    cyanHandle.cancel()
    coralHandle.cancel()
    requestDraw()
  })

  function draw(milliseconds: number) {
    if (root.hidden || document.hidden) return false
    const animate = lesson.tick(onScreen ? Math.min(milliseconds, 50) : 0)
    const shownCoral = lesson.displayedCoral()
    const availableZoom = maximumZoom(shownCoral)
    const nextUnit = baseUnit * Math.min(zoom, availableZoom)
    if (unit !== nextUnit) scaleGrid(nextUnit)
    if (zoomIn.disabled !== (zoom >= availableZoom - .001)) zoomIn.disabled = zoom >= availableZoom - .001
    if (zoomOut.disabled !== (zoom <= minimumZoom)) zoomOut.disabled = zoom <= minimumZoom
    const x = cyan.x + shownCoral.x
    const y = cyan.y + shownCoral.y
    shape.setAttribute('points', [onPlot(0, 0), onPlot(cyan.x, cyan.y), onPlot(x, y), onPlot(shownCoral.x, shownCoral.y)].join(' '))
    corner.setAttribute('points', [onPlot(x, y), onPlot(x - .28 * cyan.x, y - .28 * cyan.y),
      onPlot(x - .28 * shownCoral.x, y - .28 * shownCoral.y)].join(' '))
    cyanHandle.paint()
    coralHandle.paint(shownCoral)

    // The demonstration moves coral parallel to cyan, preserving this value.
    const forward = cyan.x * coral.y
    const backward = cyan.y * coral.x
    const difference = forward - backward
    const value = Math.abs(difference) <= 2 * Number.EPSILON * (Math.abs(forward) + Math.abs(backward)) ? 0 : difference
    const state = value > 0 ? 'preserved' : value < 0 ? 'reversed' : 'collapsed'
    const signed = format(value)
    const unsigned = format(Math.abs(value))
    if (determinant.textContent !== signed) determinant.textContent = signed
    if (area.textContent !== unsigned) area.textContent = unsigned
    if (root.dataset.orientation !== state) {
      root.dataset.orientation = state
      orientation.textContent = state === 'collapsed' ? 'Zero area' : `Orientation ${state}`
    }
    const length = Math.hypot(cyan.x, cyan.y)
    drawGuides(lesson.scene(), cyan, shownCoral, value, length, unit, Math.hypot(width, height) / unit, lesson.turn())
    lesson.paint(value, length)
    return animate && onScreen
  }

  const minimumZoom = .5

  function maximumZoom(shown = lesson.displayedCoral()) {
    // Keep the handles in reach, including the position the demo is returning to.
    return Math.min(2.5, roomX / (baseUnit * Math.max(1, Math.abs(cyan.x), Math.abs(coral.x), Math.abs(shown.x))),
      roomY / (baseUnit * Math.max(1, Math.abs(cyan.y), Math.abs(coral.y), Math.abs(shown.y))))
  }

  function scaleGrid(nextUnit: number) {
    unit = nextUnit
    limitX = roomX / unit
    limitY = roomY / unit
    const step = unit / (unit < 52 ? 2 : 4)
    grid.setAttribute('width', String(step))
    grid.setAttribute('height', String(step))
    gridLines.setAttribute('d', `M0 0H${step}M0 0V${step}`)
    position(reference, centerX, centerY - unit)
    reference.setAttribute('width', String(unit))
    reference.setAttribute('height', String(unit))
  }

  function zoomBy(factor: number) {
    const limit = maximumZoom()
    const next = Math.max(minimumZoom, Math.min(limit, Math.min(zoom, limit) * factor))
    if (Math.abs(zoom - next) < .001) return
    cyanHandle.cancel()
    coralHandle.cancel()
    zoom = next
    requestDraw()
  }

  zoomOut.onclick = () => zoomBy(1 / 1.2)
  zoomIn.onclick = () => zoomBy(1.2)
  plot.addEventListener('wheel', event => {
    if (lesson.scene() === 'volume' || event.ctrlKey || event.metaKey || !event.deltaY) return
    event.preventDefault()
    const step = event.deltaMode === 0 ? event.deltaY / 160 : Math.sign(event.deltaY)
    zoomBy(Math.exp(-Math.max(-1, Math.min(1, step)) * .18))
  }, { passive: false })

  function resize() {
    const bounds = plot.getBoundingClientRect()
    const field = playfield.getBoundingClientRect()
    if (!bounds.width || !bounds.height || !field.width || !field.height) return
    width = bounds.width
    height = bounds.height
    roomX = Math.max(1, field.width / 2 - 26)
    roomY = Math.max(1, field.height / 2 - 26)
    baseUnit = Math.min(field.width / 4, field.height / 3.75,
      roomX / Math.max(1, Math.abs(cyan.x), Math.abs(coral.x)),
      roomY / Math.max(1, Math.abs(cyan.y), Math.abs(coral.y)))
    zoom = Math.max(minimumZoom, Math.min(zoom, maximumZoom()))
    const x = centerX = field.left - bounds.left + field.width / 2
    const y = centerY = field.top - bounds.top + field.height / 2
    const right = field.right - bounds.left - 9
    const top = field.top - bounds.top + 9
    plot.setAttribute('viewBox', `0 0 ${width} ${height}`)
    position(grid, x, y)
    axes.setAttribute('d', `M0 ${y}H${right}m-5 -4l5 4-5 4 M${x} ${height}V${top}m-4 5l4 -5 4 5`)
    position(xLabel, right - 3, y - 8)
    position(yLabel, x + 8, top + 9)
    origin.setAttribute('cx', String(x))
    origin.setAttribute('cy', String(y))
    scaleGrid(baseUnit * zoom)
    requestDraw()
  }

  const observer = new ResizeObserver(resize)
  observer.observe(plot)
  observer.observe(playfield)
  new IntersectionObserver(([entry]) => {
    onScreen = entry.intersectionRatio >= .2
    if (onScreen) requestDraw()
  }, { threshold: .2 }).observe(plot)
  document.addEventListener('visibilitychange', requestDraw)
  resize()
}
