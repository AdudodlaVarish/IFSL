import { RenderLoop } from '../../engine/core/RenderLoop.js'
import { between, dot, type Point } from '../../engine/math/Vector2.js'

const math = (body: string) => `<math display="block">${body}</math>`
const uVector = '<mi class="dot-cyan" mathvariant="bold">u</mi>'
const vVector = '<mi class="dot-coral" mathvariant="bold">v</mi>'
const projection = '<mi class="dot-gold">p</mi>'
const length = (vector: string) => `<mrow><mo>‖</mo>${vector}<mo>‖</mo></mrow>`
const cosine = '<mi>cos</mi><mo>⁡</mo><mi>θ</mi>'
const product = `${uVector}<mo>·</mo>${vVector}`
const vectorProjection = `<mrow class="dot-gold"><msub><mi mathvariant="normal">proj</mi>${uVector}</msub>${vVector}</mrow>`
const uLengthMath = length(uVector)
const vLengthMath = length(vVector)
const cosineProjection = math(`${projection}<mo>=</mo>${vLengthMath}${cosine}`)
const unitU = `<mover accent="true">${uVector}<mo>^</mo></mover>`
const fraction = (numerator: string, denominator: string) => `<mfrac><mrow>${numerator}</mrow><mrow>${denominator}</mrow></mfrac>`
const scaledProjection = math(`${product}<mo>=</mo>${uLengthMath}<mo>×</mo>${projection}`)
const component = (vector: string, axis: string) => `<msub>${vector}<mi>${axis}</mi></msub>`
const componentFormula = math(`${product}<mo>=</mo>${component(uVector, 'x')}${component(vVector, 'x')}
  <mo>+</mo>${component(uVector, 'y')}${component(vVector, 'y')}`)
const firstProjectionCue = 7600
const dotProductCue = 13100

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
    title: 'How much of the pull goes forward?',
    prompt: 'The cart rolls along the rail. If you pull diagonally, how much of your pull acts along the rail?',
    duration: 20500,
    notes: [
      [0, '<p><strong class="dot-coral">Coral</strong> is the pull. <strong class="dot-cyan">Cyan</strong> points forward. Where would the coral tip land if you dropped it straight to the line?</p>'],
      [firstProjectionCue, '<p>Follow the dashed line to the right-angle mark. The <strong class="dot-gold">gold arrow</strong> reaches two squares forward. That is the part of the pull along the rail.</p>'],
      [14500, '<p>The gold arrow is the <strong>vector projection</strong>. The <strong>scalar projection</strong> is its signed length. Here it’s +2 because gold points with cyan.</p>'],
    ],
  },
  {
    id: 'turn',
    title: 'When does the projection change sign?',
    prompt: 'The pull stays just as strong as it turns. Scrub to find where the gold arrow disappears.',
    duration: 21000,
    notes: [
      [0, '<p>Gold starts on the forward side, so the signed projection is positive. Follow its tip as the dashed line moves.</p>'],
      [7900, '<p>At 90°, the tip lands at the origin. A pull straight across the rail has zero forward component.</p>'],
      [14800, '<p>Beyond 90°, the tip lands behind the cart. The gold arrow points backward and the signed projection is negative.</p>'],
    ],
  },
  {
    id: 'cosine',
    title: 'Measure the gold arrow',
    prompt: 'What can the right triangle tell you about the part of the coral arrow that lies along cyan?',
    duration: 24800,
    notes: [
      [0, '<p>Start with the forward pull again. The coral arrow is the hypotenuse. The gold arrow is the side next to the angle θ.</p>'],
      [5200, math(`${cosine}<mo>=</mo>${fraction(projection, vLengthMath)}`) +
        '<p>At this angle, cosine is the adjacent length divided by the hypotenuse.</p>'],
      [11100, cosineProjection +
        '<p>Multiply by the coral length to recover the signed number <em>p</em>. Cosine becomes negative when the arrows make an obtuse angle.</p>'],
      [17700, cosineProjection + math(`${vectorProjection}<mo>=</mo>${projection}${unitU}`) +
        '<p>Turn that number into an arrow by multiplying a one-unit cyan arrow by <em>p</em>. Here, two copies reach the gold tip.</p>'],
    ],
  },
  {
    id: 'stretch',
    title: 'Why multiply by the distance?',
    prompt: 'Cyan now marks the cart’s displacement. With the same pull, how does the work change if the cart goes three times as far?',
    duration: 23800,
    notes: [
      [0, '<p>Watch the cyan arrow stretch along the rail. Its direction stays the same. What happens to the gold projection?</p>'],
      [6400, '<p>Gold stays at +2. A forward pull of 2 newtons does 2 joules of work per metre, so three metres gives 6 joules.</p>'],
      [dotProductCue, scaledProjection +
        '<p>That multiplication is the <strong>dot product</strong>. Take the signed projection of coral along cyan, then multiply by the length of cyan.</p>'],
      [17600, math(`${product}<mo>=</mo>${uLengthMath}${vLengthMath}${cosine}`) +
        '<p>Substitute the cosine formula for <em>p</em>. Both lengths matter, and the angle sets the sign.</p>'],
    ],
  },
  {
    id: 'components',
    title: 'Multiply matching components',
    prompt: 'Suppose you know the coordinates but haven’t measured the angle. Can you get the dot product from the grid?',
    duration: 24700,
    notes: [
      [0, '<p>Tilt the cyan arrow down one square. The dashed paths trace each arrow’s horizontal and vertical steps.</p>'],
      [7900, math('<mrow class="dot-cyan"><mn>3</mn></mrow><mo>×</mo><mrow class="dot-coral"><mn>2</mn></mrow><mo>=</mo><mn>6</mn>') +
        '<p>Both horizontal steps point right, giving a positive contribution.</p>'],
      [14500, math('<mrow class="dot-cyan"><mo>(</mo><mo>−</mo><mn>1</mn><mo>)</mo></mrow><mo>×</mo><mn class="dot-coral">2</mn><mo>=</mo><mo>−</mo><mn>2</mn>') +
        '<p>The vertical steps point in opposite directions, giving a negative contribution.</p>'],
      [19500, math('<mn>6</mn><mo>−</mo><mn>2</mn><mo>=</mo><mn>4</mn>') + componentFormula +
        '<p>Add the two contributions. The horizontal and vertical calculation gives the same dot product as the projection method.</p>'],
    ],
  },
  {
    id: 'recover',
    title: 'Get the projection back',
    prompt: 'You found a dot product of 4. Can you use that number to draw the gold arrow on the tilted line?',
    duration: 24500,
    notes: [
      [0, scaledProjection + '<p>The 4 included the length of the cyan arrow. What operation would undo that multiplication?</p>'],
      [6300, math(`${projection}<mo>=</mo>${fraction(product, uLengthMath)}<mo>=</mo>${fraction('<mn>4</mn>', '<msqrt><mn>10</mn></msqrt>')}`) +
        '<p>Divide by the cyan length to get the signed projection. It’s about 1.26 units along cyan.</p>'],
      [12900, math(`${vectorProjection}<mo>=</mo>${projection}${unitU}`) +
        '<p>To draw the vector, move 1.26 units in the cyan direction. Watch a copy of cyan shrink down to that length.</p>'],
      [18200, math(`${vectorProjection}<mo>=</mo>${fraction(product, `<msup>${uLengthMath}<mn>2</mn></msup>`)}${uVector}`) +
        '<p>One factor of the length gives the signed projection. The other makes cyan a unit arrow. Here, scale cyan by 4/10 to reach gold.</p>'],
    ],
  },
  {
    id: 'challenge',
    title: 'Make the dot product zero',
    prompt: 'Drag the coral tip or use Angle. First make the gold arrow point backward. Then find where both numbers reach zero.',
    duration: 0,
    notes: [[0, scaledProjection + '<p>The cyan length stays fixed. Watch what happens to both numbers as the gold tip crosses the origin.</p>']],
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
  const cart = find('.dot-cart')
  const rail = find('.dot-rail')
  const sweep = find('.dot-sweep')
  const angleArc = find('.dot-angle')
  const uParts = find('.dot-u-components')
  const vParts = find('.dot-v-components')
  const guide = find('.dot-guide')
  const rightAngle = find('.dot-right-angle')
  const [firstCopy, secondCopy] = plot.querySelectorAll('.dot-copy')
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
  const readings = find('.dot-readings')
  const angleRow = find('[data-dot-angle-row]')
  const lengthRow = find('[data-dot-length-row]')
  const projectionRow = find('[data-dot-projection-row]')
  const resultRow = find('[data-dot-result-row]')
  const angleOutput = find('[data-dot-angle]')
  const lengthOutput = find('[data-dot-length]')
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
  let playback: 'playing' | 'paused' | 'finished' = reduced.matches ? 'paused' : 'playing'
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
    const horizontal = ease(progress, .21, .32)
    const vertical = ease(progress, .40, .58)
    if (!horizontal) return ''
    const [endX, endY] = pixel([x * horizontal, y * vertical])
    const baseline = center[1] + offset
    return `M${center[0]} ${baseline}H${endX.toFixed(1)}V${(vertical ? endY : baseline).toFixed(1)}`
  }
  function copyPath(from: number, to: number, angle: number) {
    if ((to - from) * unit < 12) return ''
    const [dx, dy] = polar(15 / unit, angle - Math.PI / 2)
    const [x1, y1] = polar(from, angle)
    const [x2, y2] = polar(to, angle)
    return line([x1 + dx, y1 + dy], [x2 + dx, y2 + dy])
  }
  function read(element: HTMLElement, value: string) {
    if (element.textContent !== value) element.textContent = value
  }

  function draw() {
    const current = scene()
    const progress = saved[index]
    const elapsed = progress * current.duration
    const frame = challenge() ? angleSetting : progress
    if (!unit || frame === lastFrame) return
    lastFrame = frame

    let u: Point = [1, 0]
    let v = originalV
    if (current.id === 'turn') {
      const turn = ease(progress, .13, .37) + ease(progress, .62, .80)
      v = polar(vLength, (45 + 45 * turn) * toRadians)
    }
    if (current.id === 'stretch') u = [1 + 2 * ease(progress, .23, .55), 0]
    if (current.id === 'components') u = [3, -ease(progress, .07, .26)]
    if (current.id === 'recover') u = tiltedU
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
    const isIntroduction = current.id === 'project'
    const drop = isIntroduction ? ease(progress, .13, .30) : 1
    const reach = isIntroduction ? ease(progress, .30, .37) : 1
    const shownFoot = between(v, foot, drop)
    const showProjection = reach > 0
    const showParts = current.id === 'components'
    const showRightAngle = drop === 1 && angle > .13 && angle < Math.PI - .13

    angleArc.setAttribute('d', isIntroduction ? '' : arc(.57, from, from + angle))
    theta.toggleAttribute('hidden', isIntroduction || angle < .31)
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
    let firstCopyPath = ''
    let secondCopyPath = ''
    if (current.id === 'cosine') {
      firstCopyPath = copyPath(0, ease(progress, .59, .65), from)
      secondCopyPath = copyPath(1, 1 + ease(progress, .65, .71), from)
    }
    if (current.id === 'recover' && elapsed >= 12900) {
      const scale = ease(progress, .54, .72)
      firstCopyPath = copyPath(0, uLength + (signedProjection - uLength) * scale, from)
    }
    firstCopy.setAttribute('d', firstCopyPath)
    secondCopy.setAttribute('d', secondCopyPath)
    labelPosition(uLabel, u, 6, 19)
    labelPosition(vLabel, v, v[0] < 0 ? -17 : 7, -12)
    if (challenge()) {
      circlePosition(handle, v)
      circlePosition(handleRing, v)
    }

    projectionKey.hidden = projectionRow.hidden = isIntroduction && elapsed < firstProjectionCue
    readings.hidden = isIntroduction && projectionRow.hidden
    angleRow.hidden = isIntroduction
    lengthRow.hidden = current.id !== 'stretch' && current.id !== 'recover'
    resultRow.hidden = isIntroduction || current.id === 'turn' || current.id === 'cosine' ||
      (current.id === 'stretch' && elapsed < dotProductCue)
    read(angleOutput, `${(angle / toRadians).toFixed(1)}°`)
    read(lengthOutput, display(uLength))
    read(projectionOutput, display(signedProjection))
    read(resultOutput, display(productValue))
    if (challenge()) {
      range.value = String(angleSetting)
      range.setAttribute('aria-valuetext', `${angleSetting} degrees`)
      const message = angleSetting === 90 ? 'Exactly. At 90°, the projection and dot product are both zero.' :
        angleSetting > 90 ? 'Gold points backward. Both the signed projection and the dot product are negative.' : ''
      feedback.hidden = !message
      read(feedback, message)
    } else {
      range.value = String(Math.round(progress * 1000))
    }
    let nextCue = current.notes.length - 1
    while (current.notes[nextCue][0] > elapsed) nextCue--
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
    cart.setAttribute('transform', `translate(${pair(center)})`)
    rail.setAttribute('d', `M${-width / 2} 28H${width / 2}`)
    labelPosition(find('.dot-axis-x'), origin, width / 2 - 20, -9)
    labelPosition(find('.dot-axis-y'), origin, 10, 21 - center[1])
    circlePosition(centerDot, origin)
    lastFrame = -1
    loop.request()
  }

  function updatePlay() {
    play.disabled = challenge()
    const label = playback === 'playing' ? 'Pause' : saved[index] === 1 ? 'Replay' : 'Play'
    play.textContent = label
  }

  function show(step: number) {
    index = step
    cue = -1
    lastFrame = -1
    if (challenge()) playback = 'paused'
    root.dataset.scene = scene().id
    title.textContent = scene().title
    prompt.textContent = scene().prompt
    count.textContent = `${index + 1} of ${scenes.length}`
    back.disabled = index === 0
    next.disabled = challenge()
    range.max = challenge() ? '180' : '1000'
    rangeLabel.textContent = challenge() ? 'Angle' : 'Timeline'
    range.removeAttribute('aria-valuetext')
    cart.toggleAttribute('hidden', !['project', 'turn', 'stretch'].includes(scene().id))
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
    if (playback === 'playing') {
      saved[index] = Math.min(1, saved[index] + Math.min(milliseconds, 50) / scene().duration)
      if (saved[index] === 1) {
        playback = 'finished'
        updatePlay()
      }
    }
    draw()
    return playback === 'playing'
  })

  function navigate(step: number) {
    if (playback === 'finished') playback = step > index && !reduced.matches ? 'playing' : 'paused'
    if (playback === 'playing' && saved[step] === 1) saved[step] = 0
    show(step)
    title.focus({ preventScroll: true })
    loop.request()
  }
  function pause() {
    playback = 'paused'
    updatePlay()
    loop.request()
  }

  play.addEventListener('click', () => {
    if (playback === 'playing') {
      pause()
      return
    }
    if (saved[index] === 1) saved[index] = 0
    playback = 'playing'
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
    playback = reduced.matches ? 'paused' : 'playing'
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
