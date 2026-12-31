import { RenderLoop } from '../../engine/core/RenderLoop.js'
import { between, dot, subtract, type Point } from '../../engine/math/Vector2.js'
import {
  curve, finish, lower, shear, start, track, travel, upper, wind, type Track,
} from './LineIntegralPath.js'

const math = (body: string) => `<math display="block">${body}</math>`
const force = '<mi mathvariant="bold" class="li-cyan">F</mi>'
const position = '<mi mathvariant="bold">r</mi>'
const step = '<mrow class="li-gold"><mo>Δ</mo><mi mathvariant="bold">r</mi></mrow>'
const along = '<msub class="li-coral"><mi>F</mi><mo>∥</mo></msub>'
const pathIntegral = `<msub><mo>∫</mo><mi>C</mi></msub>${force}<mo>·</mo><mi>d</mi>${position}`
const circulation = `<msub><mo>∮</mo><mi>C</mi></msub>${force}<mo>·</mo><mi>d</mi>${position}`
const scenes = [
  {
    id: 'wind',
    duration: 17,
    title: 'Does the wind help?',
    prompt: 'The gold cart follows the track. Every blue arrow is the same push to the right.',
    notes: [
      [0, 'With the push', '<p>The cart moves right and the wind pushes right. The wind does <strong>positive work</strong>.</p>'],
      [5, 'Across the push', '<p>Now the cart moves up. The wind still pushes right, so it does <strong>zero work</strong> along this leg.</p>'],
      [9, 'Against the push', '<p>The cart moves left into the wind. The wind does <strong>negative work</strong>, and the running total falls.</p>'],
      [13, 'Add the three legs', math('<mn>8</mn><mo>+</mo><mn>0</mn><mo>−</mo><mn>8</mn><mo>=</mo><mn>0</mn>') +
        '<p>The cart ends somewhere new, but the wind’s help and resistance cancel.</p>'],
    ],
  },
  {
    id: 'project',
    duration: 15,
    title: 'Keep the push along the track',
    prompt: 'The wind points right, but the cart is moving diagonally. How much of that push helps it move?',
    notes: [
      [0, 'Force meets direction', '<p>The blue arrow is the force. The gold arrow marks a one-unit step along the track.</p>'],
      [3, 'Project the force onto the step', '<p>The dashed guide drops the blue force onto the direction of travel. The <strong class="li-coral">coral arrow</strong> is the push along the step.</p>'],
      [7, 'The projection gives work per unit', math(`<mi>W</mi><mo>=</mo>${force}<mo>·</mo>${step}<mo>=</mo>${along}<mo>×</mo><mrow class="li-gold"><mo>‖</mo>${step}<mo>‖</mo></mrow>`) +
        '<p>The <strong class="li-coral">signed length of the coral arrow</strong> is the work for this one-unit step. For any step, multiply that signed length by the step’s length. A projection pointing against the step gives negative work.</p>'],
    ],
  },
  {
    id: 'sum',
    duration: 24,
    title: 'Add up the little pushes',
    prompt: 'The track bends and the force changes from place to place. Start with a few straight pieces that follow the track.',
    notes: [
      [0, 'Sample each piece', '<p>Use the force at the midpoint of a piece and the step from its start to its end.</p>'],
      [2, 'Keep a running sum', math(`<mi>W</mi><mo>≈</mo><msub><mo>∑</mo><mi>i</mi></msub><msub>${force}<mi>i</mi></msub><mo>·</mo><msub>${step}<mi>i</mi></msub>`) +
        '<p>Add each dot product to the total. Cyan pieces add work, coral pieces subtract it.</p>'],
      [11, 'Make the pieces shorter', '<p>With more pieces, the straight steps follow the curve more closely and the total settles.</p>'],
      [17, 'Take the limit', math(`<mi>W</mi><mo>=</mo>${pathIntegral}`) +
        '<p>The line integral is the limit of those sums. The little steps along the curve <em>C</em> become <em>d</em><strong>r</strong>.</p>'],
    ],
  },
  {
    id: 'routes',
    duration: 21,
    title: 'Same endpoints, different work',
    prompt: 'The force is vertical. It points down on the left and up on the right. Try two routes between the same dots.',
    notes: [
      [0, 'Cross first, then go up', math(`${force}<mo>=</mo><mo>(</mo><mn>0</mn><mo>,</mo><mi>x</mi><mo>)</mo>`) +
        '<p>Crossing sideways adds zero work. At <em>x = 2</em>, an upward force of 2 helps for 2 units of travel.</p>'],
      [9, 'Go up first, then cross', '<p>At <em>x = −2</em>, the vertical force is −2 while the cart goes up 2 units. Crossing sideways still adds zero.</p>'],
      [16, 'The route matters here', '<p>The cart gained <strong class="li-cyan">+4</strong> from the force on the lower route and <strong class="li-coral">−4</strong> on the upper route. Both trips start and end at the same points.</p>'],
    ],
  },
  {
    id: 'lap',
    duration: 17,
    title: 'Close the route into a loop',
    prompt: 'Take the lower route out and the upper route back. Resize the loop with the coral corner or reverse the lap.',
    notes: [
      [0, 'What happens on the way back?', '<p>Reversing a route reverses the sign of its work. On a counterclockwise lap the force helps on both vertical sides.</p>'],
      [7, 'This total is circulation', math(circulation) +
        '<p>The circle on the integral sign means the path closes into a loop. The same loop has opposite circulation when you reverse direction.</p>'],
    ],
  },
] as const

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))
const span = (elapsed: number, begin: number, end: number) => clamp((elapsed - begin) / (end - begin))
const display = (value: number) => String(+value.toFixed(2)).replace('-', '−')
const signed = (value: number) => (value >= .005 ? '+' : '') + display(value)
const pieceCounts = [4, 8, 16, 32]

function arrow([x, y]: Point, [dx, dy]: Point) {
  const length = Math.hypot(dx, dy)
  if (length < 2) return `M${x} ${y}h.1`
  const tip = Math.min(7, length * .45) / length
  return `M${x} ${y}l${dx} ${dy}m${(-dx + dy * .6) * tip} ${(-dy - dx * .6) * tip}` +
    `L${x + dx} ${y + dy}l${(-dx - dy * .6) * tip} ${(-dy + dx * .6) * tip}`
}

export function startLineIntegralLesson(root: HTMLElement) {
  const find = <T extends Element = HTMLElement>(selector: string) => root.querySelector<T>(selector)!
  const plot = find<SVGSVGElement>('.li-plot')
  const grid = find<SVGPatternElement>('#li-grid')
  const cart = find('.li-cart')
  const boxCorner = find<SVGGElement>('.li-corner')
  const path = find('.li-route')
  const otherPath = find('.li-other-route')
  const curvePath = find('.li-curve')
  const area = find('.li-area')
  const piece = find('.li-piece')
  const nodes = find('.li-nodes')
  const arrows = find('.li-arrows')
  const traveled = [find('.li-negative'), find('.li-neutral'), find('.li-positive')]
  const from = find('.li-start')
  const to = find('.li-end')
  const forceArrow = find('.li-force')
  const stepArrow = find('.li-step')
  const projection = find('.li-component')
  const projectionKey = find('.li-projection-key')
  const guide = find('.li-offset')
  const sampleDot = find('.li-sample')
  const title = find('#line-beat')
  const notes = find('.li-notes')
  const timeline = find<HTMLInputElement>('.li-time')
  const reading = find<HTMLOutputElement>('.li-work output')
  const workLabel = find('.li-work-label')
  const signLabel = find('.li-sign')
  const detail = find('.li-board-detail')
  const play = find<HTMLButtonElement>('.li-play')
  const back = find<HTMLButtonElement>('.li-back')
  const next = find<HTMLButtonElement>('.li-next')
  const reverse = find<HTMLButtonElement>('.li-reverse')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const saved = scenes.map(() => 0)
  const curveSamples = Array.from({ length: 65 }, (_, i) => curve(i / 64))
  const curves = pieceCounts.map(count => track(Array.from({ length: count + 1 }, (_, i) => curve(i / count)), shear))
  const lowerTrack = track(lower, shear)
  const upperTrack = track(upper, shear)
  const initialTracks = [track([...lower, [-2, 1]], wind), track([start, finish], wind), curves[0], lowerTrack]
  let playing = !reduced.matches
  let index = 0
  let cue = -1
  let activePath = initialTracks[0]
  let reversed = false
  let size: Point = [2, 1]
  let width = 0, height = 0, unit = 1
  let drag: { id: number, offset: Point } | undefined

  const scene = () => scenes[index]
  const isLap = () => scene().id === 'lap'
  const pixel = ([x, y]: Point): Point => [width / 2 + x * unit, height / 2 - y * unit]
  const line = (a: Point, b: Point) => `M${pixel(a).join(' ')}L${pixel(b).join(' ')}`
  const polyline = (points: readonly Point[]) => 'M' + points.map(point => pixel(point).join(' ')).join('L')
  const transform = (node: Element, point: Point) => node.setAttribute('transform', `translate(${pixel(point).join(' ')})`)

  function lapTrack() {
    const [x, y] = size
    const a: Point = [-x, -y], b: Point = [x, -y], c: Point = [x, y], d: Point = [-x, y]
    return track(reversed ? [a, d, c, b, a] : [a, b, c, d, a], shear)
  }

  function drawField() {
    const field = index < 2 ? wind : shear
    const xLimit = Math.ceil(width / (2 * unit))
    const yLimit = Math.ceil(height / (2 * unit))
    const scale = .61 * unit / (index < 2 ? 2 : xLimit)
    let fieldPath = ''
    for (let y = -yLimit; y <= yLimit; y++) {
      for (let x = -xLimit; x <= xLimit; x++) {
        const [u, v] = field([x, y])
        fieldPath += arrow(pixel([x, y]), [scale * u, -scale * v])
      }
    }
    find('.li-field').setAttribute('d', fieldPath)
  }

  function drawTrack() {
    const secondary = scene().id === 'routes'
    path.setAttribute('d', polyline(activePath.points))
    otherPath.setAttribute('d', secondary ? polyline(upper) : '')
    curvePath.setAttribute('d', scene().id === 'sum' ? polyline(curveSamples) : '')
    nodes.setAttribute('d', scene().id === 'sum' ? activePath.points.map(point => `M${pixel(point).join(' ')}h.1`).join('') : '')
    let directions = ''
    for (const route of secondary ? [lowerTrack, upperTrack] : [activePath]) {
      for (const leg of route.segments) {
        if (scene().id === 'sum' || scene().id === 'project') break
        const [dx, dy] = leg.step
        const scale = Math.min(.23, 17 / (unit * Math.hypot(dx, dy)))
        directions += arrow(pixel(between(leg.start, leg.end, .68)), [dx * unit * scale, -dy * unit * scale])
      }
    }
    arrows.setAttribute('d', directions)
    transform(from, activePath.points[0])
    transform(to, activePath.points.at(-1)!)
    area.setAttribute('d', isLap() ? polyline(activePath.points) + 'Z' : '')
    if (scene().id === 'sum') detail.textContent = `${activePath.segments.length} pieces`
    if (isLap()) {
      const lapArea = 4 * size[0] * size[1]
      detail.textContent = `Area ${display(lapArea)} · ${reversed ? 'Clockwise' : 'Counterclockwise'}`
      boxCorner.setAttribute('transform', `translate(${pixel(size).join(' ')})`)
      boxCorner.setAttribute('aria-label', `Resize loop. Width ${display(2 * size[0])}, height ${display(2 * size[1])}. Use arrow keys.`)
    }
  }

  function resize() {
    const box = plot.getBoundingClientRect()
    if (!box.width || !box.height) return
    width = box.width
    height = box.height
    unit = Math.min(width / 6.45, height / 4.45, 104)
    grid.setAttribute('width', String(unit))
    grid.setAttribute('height', String(unit))
    grid.setAttribute('x', String(width / 2))
    grid.setAttribute('y', String(height / 2))
    grid.querySelector('path')!.setAttribute('d', `M0 ${unit}V0H${unit}`)
    find('.li-axes').setAttribute('d', `M0 ${height / 2}H${width}M${width / 2} 0V${height}`)
    find('.li-axis-x').setAttribute('x', String(width - 20))
    find('.li-axis-x').setAttribute('y', String(height / 2 - 8))
    find('.li-axis-y').setAttribute('x', String(width / 2 + 9))
    find('.li-axis-y').setAttribute('y', '22')
    drawField()
    drawTrack()
    loop.request()
  }

  function drawTrace(first: number, second: number) {
    const paths = ['', '', '']
    function add(route: Track, progress: number) {
      const distance = progress * route.segments.length
      for (const [i, leg] of route.segments.entries()) {
        const fraction = clamp(distance - i)
        if (!fraction) break
        paths[1 + Math.sign(leg.work)] += line(leg.start, between(leg.start, leg.end, fraction))
      }
    }
    add(activePath, first)
    if (second > 0) add(upperTrack, second)
    traveled.forEach((stroke, i) => stroke.setAttribute('d', paths[i]))
  }

  function drawVectors(snapshot: ReturnType<typeof travel>, elapsed: number) {
    const { point, segment } = snapshot
    const sample = scene().id === 'sum'
    const project = scene().id === 'project'
    const source = sample ? segment.sample : point
    const [x, y] = pixel(source)
    const [fx, fy] = sample ? segment.force : (index < 2 ? wind(point) : shear(point))
    const [dx, dy] = segment.step
    const length = Math.hypot(dx, dy)
    const direction: Point = [dx / length, dy / length]
    const forceScale = unit * .53
    forceArrow.setAttribute('d', arrow([x, y], [fx * forceScale, -fy * forceScale]))
    const stepLength = (project ? 1 : .49) * unit
    const separation = project ? 13 : 0
    const stepOrigin: Point = [x - direction[1] * separation, y - direction[0] * separation]
    stepArrow.setAttribute('d', sample ? '' : arrow(stepOrigin, [direction[0] * stepLength, -direction[1] * stepLength]))
    sampleDot.setAttribute('cx', String(x))
    sampleDot.setAttribute('cy', String(y))
    piece.setAttribute('d', sample && elapsed < 11 ? line(segment.start, segment.end) : '')

    const showProjection = project && elapsed >= 3
    if (projectionKey.hidden === showProjection) projectionKey.hidden = !showProjection
    if (showProjection) {
      const parallel = dot([fx, fy], direction) * forceScale
      const offset: Point = [direction[0] * parallel, -direction[1] * parallel]
      projection.setAttribute('d', arrow([x, y], offset))
      guide.setAttribute('d', `M${x + fx * forceScale} ${y - fy * forceScale}L${x + offset[0]} ${y + offset[1]}`)
    } else {
      projection.setAttribute('d', '')
      guide.setAttribute('d', '')
    }
  }

  function render(elapsed: number) {
    let first = 0, second = 0
    let useUpper = false
    switch (scene().id) {
      case 'wind': first = span(elapsed, 1, 13); break
      case 'project': first = span(elapsed, 1.2, 13); break
      case 'sum': {
        const quality = Number(elapsed >= 11) + Number(elapsed >= 13.2) + Number(elapsed >= 15.4)
        if (activePath !== curves[quality]) {
          activePath = curves[quality]
          drawTrack()
        }
        first = span(elapsed, 2, 10)
        break
      }
      case 'routes':
        first = span(elapsed, 1, 8)
        second = span(elapsed, 9.5, 16)
        useUpper = elapsed >= 9
        break
      case 'lap': first = span(elapsed, 1, 13); break
    }
    const snapshot = travel(useUpper ? upperTrack : activePath, useUpper ? second : first)
    const [dx, dy] = snapshot.segment.step
    const orientation = scene().id === 'wind'
      ? `scale(${dx < 0 ? -1 : 1} 1)`
      : `rotate(${Math.atan2(-dy, dx) * 180 / Math.PI})`
    // The cart follows the prescribed track. The force only determines the work readout.
    cart.setAttribute('transform', `translate(${pixel(snapshot.point).join(' ')}) ${orientation}`)
    drawTrace(first, second)
    drawVectors(snapshot, elapsed)
    const sign = Math.sign(snapshot.segment.work)
    root.dataset.push = String(sign)
    let totalText = signed(snapshot.total)
    let status = sign > 0 ? 'Helps here' : sign < 0 ? 'Opposes here' : 'Perpendicular here'
    if (scene().id === 'routes' && elapsed >= 16) {
      totalText = `${signed(lowerTrack.total)} / ${signed(upperTrack.total)}`
      status = 'Lower / upper'
    }
    if (isLap() && first === 1) status = 'Lap complete'
    if (reading.value !== totalText) reading.value = totalText
    if (signLabel.textContent !== status) signLabel.textContent = status
    const newCue = scene().notes.filter(([at]) => elapsed >= at).length - 1
    if (cue !== newCue) {
      cue = newCue
      const [, heading, note] = scene().notes[cue]
      notes.innerHTML = `<h3>${heading}</h3>${note}`
      timeline.setAttribute('aria-valuetext', heading)
    }
    timeline.value = String(Math.round(elapsed / scene().duration * 1000))
  }

  function updatePlay() {
    const replay = isLap() && saved[index] >= scene().duration
    play.textContent = playing ? 'Ⅱ Pause' : replay ? '↻ Replay' : '▶ Play'
    play.setAttribute('aria-label', playing ? 'Pause' : replay ? 'Replay' : 'Play')
  }

  function show(step: number) {
    index = step
    cue = -1
    root.dataset.scene = scene().id
    title.textContent = scene().title
    find('.li-prompt').textContent = scene().prompt
    find('.li-count').textContent = `${index + 1} of ${scenes.length}`
    reverse.hidden = !isLap()
    find('.li-continue').hidden = !isLap()
    boxCorner.toggleAttribute('hidden', !isLap())
    boxCorner.setAttribute('tabindex', isLap() ? '0' : '-1')
    from.toggleAttribute('hidden', isLap())
    to.toggleAttribute('hidden', isLap())
    back.disabled = index === 0
    next.disabled = isLap()
    detail.textContent = ''
    workLabel.textContent = scene().id === 'sum' ? 'Approx. work' : isLap() ? 'Work this lap' : 'Work so far'
    activePath = isLap() ? lapTrack() : initialTracks[index]
    updatePlay()
    resize()
    if (width && height) render(saved[index])
  }

  const loop = new RenderLoop(milliseconds => {
    if (root.hidden || document.hidden || !width || !height) return false
    if (playing) {
      saved[index] = Math.min(scene().duration, saved[index] + Math.min(milliseconds / 1000, .05))
      if (saved[index] >= scene().duration) {
        if (isLap()) {
          playing = false
          updatePlay()
        } else {
          show(index + 1)
          return playing
        }
      }
    }
    render(saved[index])
    return playing
  })

  function navigate(step: number) {
    if (playing && saved[step] >= scenes[step].duration) saved[step] = 0
    show(step)
    title.focus({ preventScroll: true })
  }

  function seek(elapsed: number) {
    saved[index] = elapsed
    playing = false
    updatePlay()
    loop.request()
  }

  play.addEventListener('click', () => {
    if (saved[index] >= scene().duration) saved[index] = 0
    playing = !playing
    updatePlay()
    loop.request()
  })
  back.addEventListener('click', () => navigate(index - 1))
  next.addEventListener('click', () => navigate(index + 1))
  timeline.addEventListener('input', () => seek(scene().duration * timeline.valueAsNumber / 1000))
  reverse.addEventListener('click', () => {
    reversed = !reversed
    reverse.setAttribute('aria-pressed', String(reversed))
    // Show the new lap from the start, or compare completed totals if the cart is parked.
    if (playing || saved[index] < 13) saved[index] = 0
    activePath = lapTrack()
    drawTrack()
    loop.request()
  })
  find('.li-restart').addEventListener('click', () => {
    saved.fill(0)
    reversed = false
    size = [2, 1]
    reverse.setAttribute('aria-pressed', 'false')
    navigate(0)
  })

  function resizeLap(x: number, y: number) {
    size = [clamp(Math.round(x * 4) / 4, .5, 2.5), clamp(Math.round(y * 4) / 4, .5, 1.75)]
    activePath = lapTrack()
    drawTrack()
    loop.request()
  }
  function pointer(event: PointerEvent): Point {
    const box = plot.getBoundingClientRect()
    return [(event.clientX - box.left - width / 2) / unit, (box.top + height / 2 - event.clientY) / unit]
  }
  boxCorner.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || !isLap()) return
    drag = { id: event.pointerId, offset: subtract(size, pointer(event)) }
    seek(saved[index])
    boxCorner.setPointerCapture(event.pointerId)
    boxCorner.focus({ preventScroll: true })
  })
  boxCorner.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id || !isLap()) return
    const [x, y] = pointer(event)
    resizeLap(x + drag.offset[0], y + drag.offset[1])
  })
  boxCorner.addEventListener('lostpointercapture', () => { drag = undefined })
  boxCorner.addEventListener('keydown', event => {
    const [x, y] = size
    switch (event.key) {
      case 'ArrowLeft': resizeLap(x - .25, y); break
      case 'ArrowRight': resizeLap(x + .25, y); break
      case 'ArrowDown': resizeLap(x, y - .25); break
      case 'ArrowUp': resizeLap(x, y + .25); break
      default: return
    }
    seek(saved[index])
    event.preventDefault()
  })

  new ResizeObserver(resize).observe(plot)
  document.addEventListener('visibilitychange', loop.request)
  reduced.addEventListener('change', () => { if (reduced.matches) seek(saved[index]) })
  show(0)
  return loop.request
}
