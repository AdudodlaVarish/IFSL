import { RenderLoop } from '../../engine/core/RenderLoop.js'
import { between, dot, type Point } from '../../engine/math/Vector2.js'

const math = (body: string) => `<math display="block">${body}</math>`
const uVector = '<mi class="dot-cyan" mathvariant="bold">u</mi>'
const vVector = '<mi class="dot-coral" mathvariant="bold">v</mi>'
const projection = '<mi class="dot-gold">p</mi>'
const length = (vector: string) => `<mrow><mo>‖</mo>${vector}<mo>‖</mo></mrow>`
const cosine = '<mi>cos</mi><mo>⁡</mo><mi>θ</mi>'
const product = `${uVector}<mo>·</mo>${vVector}`
const component = (vector: string, axis: string) => `<msub>${vector}<mi>${axis}</mi></msub>`
const componentFormula = math(`${product}<mo>=</mo>${component(uVector, 'x')}${component(vVector, 'x')}
  <mo>+</mo>${component(uVector, 'y')}${component(vVector, 'y')}`)

type Scene = {
  id: string
  title: string
  prompt: string
  duration: number
  notes: ReadonlyArray<readonly [number, string]>
}

const scenes: Scene[] = [
  {
    id: 'project',
    title: 'Drop the coral tip to the line',
    prompt: 'The cyan arrow sets the direction. Where will the coral tip land if you drop it straight down?',
    duration: 8200,
    notes: [
      [0, '<p>Both arrows start at the same point. One grid square is one unit.</p>'],
      [.72, '<p>The gold arrow reaches two squares in the cyan direction. Its signed length is the <strong>scalar projection</strong>.</p>'],
      [.79, math(`${projection}<mo>=</mo>${length(vVector)}${cosine}`) +
        '<p>The gold arrow is the adjacent side of the right triangle. The angle is θ.</p>'],
    ],
  },
  {
    id: 'turn',
    title: 'Turn through a right angle',
    prompt: 'The coral arrow keeps its length. Predict when the gold projection will switch sides.',
    duration: 10600,
    notes: [
      [0, math(`${product}<mo>=</mo><mn>1</mn><mo>×</mo>${projection}`) +
        '<p>The cyan arrow is one unit long, so the dot product equals the signed projection here.</p>'],
      [.39, math(`${product}<mo>=</mo><mn>1</mn><mo>×</mo>${projection}`) +
        '<p>At 90° the projection collapses to the origin. Beyond 90° it points backward, so the dot product is negative.</p>'],
    ],
  },
  {
    id: 'stretch',
    title: 'Make the cyan arrow longer',
    prompt: 'Keep the two directions fixed. Will the gold projection grow when the cyan arrow does?',
    duration: 9400,
    notes: [
      [0, '<p>The gold projection stays at two units. It depends on the coral arrow and the direction of the cyan arrow.</p>'],
      [.35, math(`${product}<mo>=</mo>${length(uVector)}<mo>×</mo>${projection}`) +
        '<p>Multiply that signed length by the cyan arrow’s length. At three units, the product is six.</p>'],
      [.64, math(`${product}<mo>=</mo>${length(uVector)}${length(vVector)}${cosine}`) +
        '<p>Replace the projection with the length of the coral arrow times cos θ.</p>'],
    ],
  },
  {
    id: 'components',
    title: 'Multiply matching components',
    prompt: 'Follow both arrows across the grid, then up or down. Which pair gives a negative product?',
    duration: 13300,
    notes: [
      [0, '<p>Tilt the cyan arrow down one square. The dashed paths trace each arrow’s horizontal and vertical steps.</p>'],
      [.42, math('<mrow class="dot-cyan"><mn>3</mn></mrow><mo>×</mo><mrow class="dot-coral"><mn>2</mn></mrow><mo>=</mo><mn>6</mn>') +
        '<p>Both horizontal steps point right, giving a positive contribution.</p>'],
      [.65, math('<mrow class="dot-cyan"><mo>(</mo><mo>−</mo><mn>1</mn><mo>)</mo></mrow><mo>×</mo><mn class="dot-coral">2</mn><mo>=</mo><mo>−</mo><mn>2</mn>') +
        '<p>The vertical steps point in opposite directions, giving a negative contribution.</p>'],
      [.78, math('<mn>6</mn><mo>−</mo><mn>2</mn><mo>=</mo><mn>4</mn>') + componentFormula +
        '<p>Add the two contributions. Four is the same dot product we get by projecting.</p>'],
    ],
  },
  {
    id: 'challenge',
    title: 'Make the dot product zero',
    prompt: 'Drag the coral tip or use the Angle slider. Can you make the product zero while both arrows keep their length?',
    duration: 0,
    notes: [[0, math(`${product}<mo>=</mo>${length(uVector)}<mo>×</mo>${projection}`) +
      '<p>Watch where the gold projection lands as you turn the coral arrow.</p>']],
  },
]

const origin: Point = [0, 0]
const originalV: Point = [2, 2]
const tiltedU: Point = [3, -1]
const vLength = Math.hypot(...originalV)
const toRadians = Math.PI / 180
const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))
function ease(progress: number, begin: number, end: number) {
  const t = clamp((progress - begin) / (end - begin))
  return t * t * (3 - 2 * t)
}
const polar = (radius: number, angle: number): Point => [radius * Math.cos(angle), radius * Math.sin(angle)]
const display = (value: number) => (Math.abs(value) < .005 ? 0 : value).toFixed(2).replace('-', '−')

export function startDotProductLesson(root: HTMLElement) {
  const find = <T extends Element = HTMLElement>(selector: string) => root.querySelector<T>(selector)!
  const plot = find<SVGSVGElement>('.dot-plot')
  const grid = find<SVGPatternElement>('#dot-grid')
  const axes = find('.dot-axes')
  const sweep = find('.dot-sweep')
  const angleArc = find('.dot-angle')
  const uParts = find('.dot-u-components')
  const vParts = find('.dot-v-components')
  const guide = find('.dot-guide')
  const rightAngle = find('.dot-right-angle')
  const cyan = find('.dot-u')
  const coral = find('.dot-v')
  const gold = find('.dot-projection')
  const centerDot = find('.dot-origin')
  const footDot = find('.dot-foot')
  const theta = find('.dot-theta')
  const uLabel = find('.dot-u-label')
  const vLabel = find('.dot-v-label')
  const handle = find<SVGCircleElement>('.dot-handle')
  const handleRing = find('.dot-handle-ring')

  const title = find('h2')
  const prompt = find('.dot-prompt')
  const count = find('.lesson-count')
  const notes = find('.dot-notes')
  const projectionRow = find('[data-dot-projection-row]')
  const resultRow = find('[data-dot-result-row]')
  const angleOutput = find('[data-dot-angle]')
  const projectionOutput = find('[data-dot-projection]')
  const resultOutput = find('[data-dot-result]')
  const projectionKey = find('.dot-key')
  const feedback = find('.dot-feedback')
  const continueLink = find('.dot-continue')
  const range = find<HTMLInputElement>('.dot-range')
  const rangeLabel = find('.dot-range-label')
  const back = find<HTMLButtonElement>('.dot-back')
  const next = find<HTMLButtonElement>('.dot-next')
  const play = find<HTMLButtonElement>('.lesson-play')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const saved = scenes.map(() => 0)

  let index = 0
  let playing = !reduced.matches
  let angleSetting = 60
  let cue = -1
  let lastFrame = -1
  let dragPointer: number | undefined
  let unit = 0
  let center: Point = origin
  const scene = () => scenes[index]
  const challenge = () => scene().id === 'challenge'
  const pixel = ([x, y]: Point): Point => [center[0] + x * unit, center[1] - y * unit]
  const pair = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`
  const line = (from: Point, to: Point) => `M${pair(pixel(from))}L${pair(pixel(to))}`

  function circlePosition(element: Element, point: Point) {
    const [x, y] = pixel(point)
    element.setAttribute('cx', x.toFixed(1))
    element.setAttribute('cy', y.toFixed(1))
  }
  function labelPosition(element: Element, point: Point, dx: number, dy: number) {
    const [x, y] = pixel(point)
    element.setAttribute('x', (x + dx).toFixed(1))
    element.setAttribute('y', (y + dy).toFixed(1))
  }
  function arc(radius: number, from: number, to: number) {
    if (to - from < .001) return ''
    return `M${pair(pixel(polar(radius, from)))}A${(radius * unit).toFixed(1)} ${(radius * unit).toFixed(1)} 0 0 0 ${pair(pixel(polar(radius, to)))}`
  }
  function componentPath([x, y]: Point, progress: number, offset: number) {
    const horizontal = ease(progress, .27, .43)
    const vertical = ease(progress, .46, .65)
    if (!horizontal) return ''
    const [endX, endY] = pixel([x * horizontal, y * vertical])
    const baseline = center[1] + offset
    return `M${center[0]} ${baseline}H${endX.toFixed(1)}V${(vertical ? endY : baseline).toFixed(1)}`
  }
  function read(element: HTMLElement, value: string) {
    if (element.textContent !== value) element.textContent = value
  }

  function draw() {
    const current = scene()
    const progress = saved[index]
    const frame = challenge() ? angleSetting : progress
    if (!unit || frame === lastFrame) return
    lastFrame = frame

    let u: Point = [1, 0]
    let v = originalV
    if (current.id === 'turn') {
      const turn = ease(progress, .08, .43) + ease(progress, .57, .92)
      v = polar(vLength, (45 + 45 * turn) * toRadians)
    }
    if (current.id === 'stretch') u = [1 + 2 * ease(progress, .15, .59), 0]
    if (current.id === 'components') u = [3, -ease(progress, .07, .26)]
    if (challenge()) {
      u = tiltedU
      v = polar(vLength, Math.atan2(u[1], u[0]) + angleSetting * toRadians)
    }

    const uLength = Math.hypot(...u)
    const productValue = dot(u, v)
    const signedProjection = productValue / uLength
    const from = Math.atan2(u[1], u[0])
    const angle = Math.acos(clamp(signedProjection / vLength, -1, 1))
    const foot: Point = [signedProjection * u[0] / uLength, signedProjection * u[1] / uLength]
    const drop = current.id === 'project' ? ease(progress, .14, .56) : 1
    const reach = current.id === 'project' ? ease(progress, .53, .72) : 1
    const shownFoot = between(v, foot, drop)
    const showProjection = reach > 0
    const showParts = current.id === 'components'
    const showRightAngle = drop === 1 && angle > .13 && angle < Math.PI - .13

    angleArc.setAttribute('d', arc(.57, from, from + angle))
    theta.toggleAttribute('hidden', angle < .31)
    labelPosition(theta, polar(.85, from + angle / 2), 0, 0)
    sweep.setAttribute('d', challenge() ? arc(vLength, from, from + Math.PI) : '')
    uParts.setAttribute('d', showParts ? componentPath(u, progress, 5) : '')
    vParts.setAttribute('d', showParts ? componentPath(v, progress, -5) : '')
    cyan.setAttribute('d', line(origin, u))
    coral.setAttribute('d', line(origin, v))
    guide.setAttribute('d', drop ? line(v, shownFoot) : '')
    gold.setAttribute('d', Math.abs(signedProjection * reach * unit) > 9 ? line(origin, between(origin, foot, reach)) : '')
    footDot.toggleAttribute('hidden', !showProjection)
    circlePosition(footDot, between(origin, foot, reach))
    const corner = 10 / unit
    const alongCorner = polar(corner, from)
    const upCorner = polar(corner, from + Math.PI / 2)
    const side: Point = [foot[0] + alongCorner[0], foot[1] + alongCorner[1]]
    const top: Point = [foot[0] + upCorner[0], foot[1] + upCorner[1]]
    rightAngle.setAttribute('d', showRightAngle ?
      `M${pair(pixel(top))}L${pair(pixel([top[0] + alongCorner[0], top[1] + alongCorner[1]]))}L${pair(pixel(side))}` : '')
    labelPosition(uLabel, u, 6, 19)
    labelPosition(vLabel, v, v[0] < 0 ? -17 : 7, -12)
    if (challenge()) {
      circlePosition(handle, v)
      circlePosition(handleRing, v)
    }

    projectionKey.hidden = projectionRow.hidden = current.id === 'project' && progress < .72
    resultRow.hidden = current.id === 'project'
    read(angleOutput, `${(angle / toRadians).toFixed(1)}°`)
    read(projectionOutput, display(signedProjection))
    read(resultOutput, display(productValue))
    if (challenge()) {
      range.value = String(angleSetting)
      range.setAttribute('aria-valuetext', `${angleSetting} degrees`)
      const solved = angleSetting === 90
      feedback.hidden = !solved
      read(feedback, solved ? 'Exactly. At 90°, the projection and dot product are both zero.' : '')
    } else {
      range.value = String(Math.round(progress * 1000))
    }
    let nextCue = current.notes.length - 1
    while (current.notes[nextCue][0] > progress) nextCue--
    if (cue !== nextCue) {
      cue = nextCue
      notes.innerHTML = current.notes[cue][1]
    }
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = plot
    if (!width || !height) return
    center = [width / 2, height * .66]
    unit = Math.min(width / 7.5, height / 5.3, 110)
    grid.setAttribute('width', String(unit))
    grid.setAttribute('height', String(unit))
    grid.setAttribute('x', String(center[0]))
    grid.setAttribute('y', String(center[1]))
    grid.querySelector('path')!.setAttribute('d', `M0 ${unit}V0H${unit}`)
    axes.setAttribute('d', `M0 ${center[1]}H${width}M${center[0]} 0V${height}`)
    labelPosition(find('.dot-axis-x'), origin, width / 2 - 20, -9)
    labelPosition(find('.dot-axis-y'), origin, 10, 21 - center[1])
    circlePosition(centerDot, origin)
    lastFrame = -1
    loop.request()
  }

  function updatePlay() {
    play.disabled = challenge()
    const label = playing ? 'Pause' : saved[index] === 1 ? 'Replay' : 'Play'
    play.textContent = label
  }

  function show(step: number) {
    index = step
    cue = -1
    lastFrame = -1
    if (challenge()) playing = false
    root.dataset.scene = scene().id
    title.textContent = scene().title
    prompt.textContent = scene().prompt
    count.textContent = `${index + 1} of ${scenes.length}`
    back.disabled = index === 0
    next.disabled = challenge()
    range.max = challenge() ? '180' : '1000'
    rangeLabel.textContent = challenge() ? 'Angle' : 'Timeline'
    range.removeAttribute('aria-valuetext')
    sweep.toggleAttribute('hidden', !challenge())
    handle.toggleAttribute('hidden', !challenge())
    handleRing.toggleAttribute('hidden', !challenge())
    continueLink.hidden = !challenge()
    feedback.hidden = true
    updatePlay()
    draw()
  }

  const loop = new RenderLoop(milliseconds => {
    if (root.hidden || document.hidden || !unit) return false
    if (playing) {
      saved[index] = Math.min(1, saved[index] + Math.min(milliseconds, 50) / scene().duration)
      if (saved[index] === 1) {
        draw()
        if (saved[index + 1] === 1) saved[index + 1] = 0
        show(index + 1)
      }
    }
    draw()
    return playing
  })

  function navigate(step: number) {
    if (playing && saved[step] === 1) saved[step] = 0
    show(step)
    title.focus({ preventScroll: true })
    loop.request()
  }
  function pause() {
    playing = false
    updatePlay()
    loop.request()
  }

  play.addEventListener('click', () => {
    if (playing) {
      pause()
      return
    }
    if (saved[index] === 1) saved[index] = 0
    playing = true
    updatePlay()
    loop.request()
  })
  back.addEventListener('click', () => navigate(index - 1))
  next.addEventListener('click', () => navigate(index + 1))
  range.addEventListener('input', () => {
    if (challenge()) angleSetting = range.valueAsNumber
    else saved[index] = range.valueAsNumber / 1000
    pause()
  })
  find('.lesson-restart').addEventListener('click', () => {
    saved.fill(0)
    angleSetting = 60
    playing = !reduced.matches
    navigate(0)
  })

  handle.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return
    dragPointer = event.pointerId
    handle.setPointerCapture(event.pointerId)
  })
  // Preserve page scrolling outside the handle, including elsewhere on the grid.
  handle.addEventListener('touchstart', event => event.preventDefault(), { passive: false })
  handle.addEventListener('pointermove', event => {
    if (event.pointerId !== dragPointer || !challenge()) return
    const bounds = plot.getBoundingClientRect()
    const dx = event.clientX - bounds.left - center[0]
    const dy = center[1] + bounds.top - event.clientY
    if (Math.hypot(dx, dy) < 4) return
    const [ux, uy] = tiltedU
    const along = dx * ux + dy * uy
    const across = dy * ux - dx * uy
    angleSetting = Math.round(Math.atan2(Math.max(0, across), along) / toRadians)
    loop.request()
  })
  handle.addEventListener('lostpointercapture', () => { dragPointer = undefined })
  reduced.addEventListener('change', () => { if (reduced.matches) pause() })
  document.addEventListener('visibilitychange', loop.request)
  new ResizeObserver(resize).observe(plot)
  resize()
  show(0)
  return loop.request
}
