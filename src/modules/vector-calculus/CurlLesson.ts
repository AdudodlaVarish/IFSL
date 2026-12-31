import { RenderLoop } from '../../engine/core/RenderLoop.js'
import { between, type Point } from '../../engine/math/Vector2.js'
import { lower, track, travel, upper, type Track } from './LineIntegralPath.js'

const derivative = (component: string, direction: string) =>
  `<mfrac><mrow><mo>∂</mo><mi>${component}</mi></mrow><mrow><mo>∂</mo><mi>${direction}</mi></mrow></mfrac>`
const curl = '<mrow><mi mathvariant="normal">curl</mi><mspace width=".24em"/><mi mathvariant="bold">F</mi></mrow>'
const circulation = '<mrow><msub><mo>∮</mo><mi>C</mi></msub><mi mathvariant="bold">F</mi><mo>·</mo><mi>d</mi><mi mathvariant="bold">r</mi></mrow>'
const field = (components: string) =>
  `<mi mathvariant="bold">F</mi><mo>=</mo><mo>(</mo>${components}<mo>)</mo>`
const math = (content: string) => `<math display="block">${content}</math>`
const result = (value: string) => math(`${curl}<mo>=</mo>${value}`)
const q = `<mrow class="curl-cyan">${derivative('Q', 'x')}</mrow>`
const p = `<mrow class="curl-coral">${derivative('P', 'y')}</mrow>`
const areaOfSquare = '<msup><mi>h</mi><mn>2</mn></msup>'
const atSide = (component: string, side: string) => `<msub><mi>${component}</mi><mtext>${side}</mtext></msub>`
const componentColor = (component: 'P' | 'Q', body: string) =>
  `<mrow class="curl-${component === 'P' ? 'coral' : 'cyan'}">${body}</mrow>`
const componentIntegral = (component: 'P' | 'Q') =>
  componentColor(component, `<mi>${component}</mi><mi>d</mi><mi>${component === 'P' ? 'x' : 'y'}</mi>`)
const edgeTerm = (component: 'P' | 'Q', side: string) =>
  componentColor(component, `<mi>h</mi>${atSide(component, side)}`)
const edgeApproximation = (component: 'P' | 'Q', side: string, sign = '') =>
  math(`<msub><mo>∫</mo><mtext>${side}</mtext></msub>${componentIntegral(component)}<mo>≈</mo>${sign}${edgeTerm(component, side)}`)
const edgeDifference = (component: 'P' | 'Q', end: string, start: string) =>
  componentColor(component, `${atSide(component, end)}<mo>−</mo>${atSide(component, start)}`)
const rightMinusLeft = edgeDifference('Q', 'right', 'left')
const topMinusBottom = edgeDifference('P', 'top', 'bottom')
const derivation = [
  {
    at: 0,
    title: 'Split the line integral',
    note: math(`${circulation}<mo>=</mo><msub><mo>∮</mo><mi>C</mi></msub><mo>(</mo>${componentIntegral('P')}<mo>+</mo>${componentIntegral('Q')}<mo>)</mo>`) +
      '<p>Each edge has length <em>h</em>. On a horizontal edge only the coral component <em>P</em> contributes. On a vertical edge only the cyan component <em>Q</em> contributes.</p>',
  },
  {
    at: 4.5,
    title: 'Bottom and top',
    note: edgeApproximation('P', 'bottom') + edgeApproximation('P', 'top', '<mo>−</mo>') +
      '<p>Use the midpoint value of <em>P</em>. The bottom edge goes right, so the step in <em>x</em> is <em>h</em>. The top goes left, so the step is −<em>h</em>.</p>',
  },
  {
    at: 11.5,
    title: 'Right and left',
    note: edgeApproximation('Q', 'right') + edgeApproximation('Q', 'left', '<mo>−</mo>') +
      '<p>Now use the midpoint value of <em>Q</em>. The lap goes up on the right and down on the left, giving steps of <em>h</em> and −<em>h</em> in <em>y</em>.</p>',
  },
  {
    at: 19.5,
    title: 'Add the four edges',
    note: math(`<mtable columnalign="right center left" columnspacing=".3em" rowspacing=".2em">
      <mtr><mtd>${circulation}</mtd><mtd><mo>≈</mo></mtd><mtd>${edgeTerm('P', 'bottom')}<mo>+</mo>${edgeTerm('Q', 'right')}</mtd></mtr>
      <mtr><mtd></mtd><mtd></mtd><mtd><mo>−</mo>${edgeTerm('P', 'top')}<mo>−</mo>${edgeTerm('Q', 'left')}</mtd></mtr>
      <mtr><mtd></mtd><mtd><mo>=</mo></mtd><mtd><mi>h</mi><mo>(</mo>${rightMinusLeft}<mo>)</mo></mtd></mtr>
      <mtr><mtd></mtd><mtd></mtd><mtd><mo>+</mo><mi>h</mi><mo>(</mo>${edgeDifference('P', 'bottom', 'top')}<mo>)</mo></mtd></mtr>
    </mtable>`) +
      '<p>Add the bottom, right, top, and left terms in lap order. Then group by color to see each pair become a difference.</p>',
  },
  {
    at: 28.5,
    title: 'Divide by area and shrink',
    note: math(`<mfrac>${circulation}${areaOfSquare}</mfrac><mo>≈</mo><mfrac>${rightMinusLeft}<mi>h</mi></mfrac><mo>−</mo><mfrac>${topMinusBottom}<mi>h</mi></mfrac>`) +
      '<p>Dividing by <em>h</em>² leaves one <em>h</em> under each change. Writing the coral change from bottom to top puts a minus sign in front. Now shrink the square.</p>',
  },
  {
    at: 37,
    title: 'Read off the two partial derivatives',
    note: result(q + '<mo>−</mo>' + p) +
      '<p>In the limit, the sideways rate of <em>Q</em> and the upward rate of <em>P</em> become partial derivatives. Their signed difference is the circulation density at the axle.</p>' +
      '<p>Here <em>Q = x</em> and <em>P = y</em>, so the two rates cancel.</p>',
  },
] as const
const shrinkAt = derivation[4].at
const formulaAt = derivation[5].at
const lapStarts = 1
const lapEnds = 9
const loopShrinkStarts = 3.5
const loopHalvedAt = 10.5
const referenceLap = [...lower, upper[1], lower[0]]
const referenceArea = (lower[2][0] - lower[0][0]) * (lower[2][1] - lower[0][1])

const scenes = [
  {
    id: 'lap',
    title: 'Follow the same lap',
    prompt: 'Pick up where Line Integrals left off. Follow the gold dot counterclockwise around the same loop.',
    duration: 14,
    flow: [0, 1, 0],
    notes: [
      [0, '<p>The side arrows show the flow projected along the route. The running total adds up those signed contributions.</p>'],
      [1, '<p>Both vertical legs go with the flow. The horizontal legs contribute zero.</p>'],
      [2, math(`${circulation}<mo>=</mo><mn>8</mn>`) + '<p>One full lap gives 8 units of circulation around an area of 8.</p>'],
    ],
    reveals: [3, lapEnds],
  },
  {
    id: 'density',
    title: 'Smaller loop, same density',
    prompt: 'Shrink the loop around the axle. Compare the circulation you lose with the area you lose.',
    duration: 19,
    flow: [0, 1, 0],
    notes: [
      [0, '<p>Divide circulation by area to get <strong>circulation density</strong>, the circulation per square unit inside the loop.</p>' +
        math(`<mfrac>${circulation}<mi>A</mi></mfrac>`)],
      [1, math('<mfrac><mn>8</mn><mn>8</mn></mfrac><mo>=</mo><mfrac><mn>2</mn><mn>2</mn></mfrac><mo>=</mo><mn>1</mn>') +
        '<p>Halving both sides cuts circulation and area to one quarter. The density stays at 1.</p>'],
      [2, result(`<munder><mi>lim</mi><mrow><mi>A</mi><mo>→</mo><mn>0</mn></mrow></munder><mfrac>${circulation}<mi>A</mi></mfrac>`) +
        '<p>Keep the lap counterclockwise and shrink it onto the axle. The limit of its circulation density is curl at that point.</p>'],
    ],
    reveals: [loopHalvedAt, 13.5],
  },
  {
    id: 'turn',
    title: 'Spin has a sign',
    prompt: 'Keep the gold lap counterclockwise. Reverse the flow to see what happens to the circulation and the wheel.',
    duration: 13,
    flow: [-1, 1, 0],
    notes: [
      [0, '<p>When flow helps the gold lap, circulation is positive. When it pushes against the lap, circulation is negative.</p>'],
      [1, '<p>With the same area, reversing circulation reverses the density. Positive curl turns the wheel counterclockwise, and negative curl turns it clockwise.</p>'],
    ],
    reveals: [2],
  },
  {
    id: 'pairs',
    title: 'Build the curl formula',
    prompt: 'Use the four sides of a square to write circulation density in terms of the field’s components.',
    duration: 48,
    flow: [1, 1, 0],
    notes: derivation.map(({ title, note }, index) => [index, `<h3>${title}</h3>${note}`] as const),
    reveals: derivation.slice(1).map(({ at }) => at),
  },
  {
    id: 'explore',
    title: 'Find where spin reverses',
    prompt: 'Drag the wheel across the grid. Where does it stop? What happens if you move only up or down?',
    duration: Infinity,
    flow: [0, 0, 1],
    notes: [
      [0, math(field('<mn>0</mn><mo>,</mo><mfrac><msup><mi>x</mi><mn>2</mn></msup><mn>2</mn></mfrac>')) +
        '<p>Water goes up faster farther from the middle. Move the axle to see how the local circulation density changes.</p>' +
        result(q + '<mo>−</mo><mn>0</mn><mo>=</mo><mi>x</mi>')],
    ],
    reveals: [],
  },
] as const

const tau = 2 * Math.PI
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
const number = (value: number) => String(+value.toFixed(2)).replace('-', '−')

function arrow(x: number, y: number, dx: number, dy: number) {
  const length = Math.hypot(dx, dy)
  if (length < 3) return `M${x} ${y}h.1`
  const head = Math.min(7, length * .45) / length
  return `M${x} ${y}l${dx} ${dy}m${(-dx + dy * .6) * head} ${(-dy - dx * .6) * head}` +
    `L${x + dx} ${y + dy}l${(-dx - dy * .6) * head} ${(-dy + dx * .6) * head}`
}

export function startCurlLesson(root: HTMLElement) {
  const find = <T extends Element = HTMLElement>(selector: string) => root.querySelector<T>(selector)!
  const plot = find<SVGSVGElement>('.curl-plot')
  const grid = find<SVGPatternElement>('#curl-grid')
  const axes = find('.curl-axes')
  const arrows = find('.curl-field')
  const tracers = find('.curl-tracers')
  const probe = find<SVGGElement>('.curl-probe')
  const wheel = find('.curl-wheel')
  const rim = find('.curl-rim')
  const vertical = find('.curl-q')
  const horizontal = find('.curl-p')
  const derivationStep = find<HTMLInputElement>('.curl-derivation-step')
  const derivationControl = derivationStep.parentElement!
  derivationStep.max = String(derivation.length - 1)
  const loopSizeInput = find<HTMLInputElement>('.curl-size')
  const loopSizeControl = find('.curl-size-control')
  const loopStats = find('.curl-lap-stats')
  const loopBox = find('.curl-lap-box')
  const loopReference = find('.curl-lap-reference')
  const loopDirections = find('.curl-lap-directions')
  const positiveFlow = find('.curl-along-lap')
  const negativeFlow = find('.curl-against-lap')
  const lapMarker = find('.curl-lap-marker')
  const circulationValue = find('[data-circulation]')
  const areaValue = find('[data-loop-area]')
  const densityValue = find('[data-density]')
  const referenceSquare = find('.curl-reference-square')
  const sampleSquare = find('.curl-sample-square')
  const qEdges = find('.curl-q-edges')
  const pEdges = find('.curl-p-edges')
  const lap = find('.curl-lap')
  const sampleSize = find('.curl-sample-size path')
  const sampleWidthLabel = find('.curl-sample-size text')
  const sampleHeightLabel = find('.curl-side-length')
  const [leftLabel, rightLabel] = root.querySelectorAll('.curl-q-labels text')
  const [topLabel, bottomLabel] = root.querySelectorAll('.curl-p-labels text')
  const count = find('.curl-progress span')
  const progress = find<HTMLProgressElement>('progress')
  const title = find('#curl-beat')
  const prompt = find('.curl-intro p')
  const equations = find('.curl-equations')
  const reading = find('.curl-reading')
  const value = find('.curl-value')
  const direction = find('.curl-direction')
  const dragHint = find('#curl-drag')
  const play = find<HTMLButtonElement>('.curl-play')
  const back = find<HTMLButtonElement>('.curl-prev')
  const next = find<HTMLButtonElement>('.curl-next')
  const reverse = find<HTMLButtonElement>('.curl-reverse')
  const reveal = find<HTMLButtonElement>('.curl-reveal')

  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const checkpoints = scenes.map(() => ({ elapsed: 0, angle: 0, showEquations: false }))
  const particles = Array.from({length: 42}, (_, i) => ({
    x: ((i * .618034 + .11) % 1 - .5) * 1.35,
    y: ((i * .414214 + .21) % 1 - .5) * 1.35,
    phase: (i * .732051) % 1,
  }))
  let playing = !reduced.matches
  let index = 0
  let sign = 1
  let position: Point = [1.5, 0]
  let drag: { id: number, offset: Point } | undefined
  let width = 0, height = 0, unit = 1, radius = 1
  let sampleRadius = 0
  let manualScale: number | undefined
  let measuredScale = 0
  let measuredLoop: Track | undefined
  let shown = -1
  const scene = () => scenes[index]
  const state = () => checkpoints[index]
  const hasLap = () => scene().id === 'lap' || scene().id === 'density' || scene().id === 'turn'
  const center = (): Point => scene().id === 'explore' ? position : [0, 0]
  const spin = (x: number) => {
    const [py, qx, qxx] = scene().flow
    return (qx + qxx * x - py) * (scene().id === 'turn' ? sign : 1)
  }

  function velocity(x: number, y: number): Point {
    const [py, qx, qxx] = scene().flow
    const s = scene().id === 'turn' ? sign : 1
    return [s * py * y, s * (qx * x + qxx * x * x / 2)]
  }

  function drawField() {
    const extentX = Math.ceil(width / (2 * unit))
    const extentY = Math.ceil(height / (2 * unit))
    const [vx, vy] = velocity(extentX, extentY)
    const scale = unit * .82 / (Math.hypot(vx, vy) || 1)
    const [px, py] = center()
    let path = ''
    for (let y = -extentY; y <= extentY; y++) {
      for (let x = -extentX; x <= extentX; x++) {
        // Leave room for the larger, component-by-component arrows at the wheel.
        if (Math.hypot(x - px, y - py) < 1.24) continue
        const [u, v] = velocity(x, y)
        path += arrow(width / 2 + unit * x, height / 2 - unit * y, u * scale, -v * scale)
      }
    }
    arrows.setAttribute('d', path)
  }

  function drawSampleArrows(x: number, y: number, distance: number, scale: number) {
    const r = distance * unit
    vertical.setAttribute('d', arrow(-r, 0, 0, -velocity(x - distance, y)[1] * scale) +
      arrow(r, 0, 0, -velocity(x + distance, y)[1] * scale))
    horizontal.setAttribute('d', arrow(0, -r, velocity(x, y + distance)[0] * scale, 0) +
      arrow(0, r, velocity(x, y - distance)[0] * scale, 0))
  }

  function drawProbe() {
    const [x, y] = center()
    probe.setAttribute('transform', `translate(${width / 2 + unit * x} ${height / 2 - unit * y})`)
    rim.setAttribute('r', String(radius * unit))
    if (scene().id === 'explore') drawSampleArrows(x, y, radius, Math.min(unit * .58, 36))

    const curlHere = spin(x)
    value.textContent = number(curlHere)
    direction.textContent = curlHere > 0 ? 'Counterclockwise' : curlHere < 0 ? 'Clockwise' : 'No spin'
    reading.dataset.sign = curlHere > 0 ? 'positive' : curlHere < 0 ? 'negative' : 'zero'
    probe.setAttribute('aria-label', `Paddle wheel at (${number(x)}, ${number(y)}). Curl ${number(curlHere)}. ${direction.textContent}.`)
  }

  function drawCirculation(elapsed: number) {
    const id = scene().id
    const shrinking = clamp((elapsed - loopShrinkStarts) / (loopHalvedAt - loopShrinkStarts), 0, 1)
    const eased = shrinking * shrinking * (3 - 2 * shrinking)
    const scale = id === 'lap' ? 1 : id === 'turn' ? .5 : manualScale ?? (1 - eased / 2)
    const area = referenceArea * scale * scale
    if (!measuredLoop || measuredScale !== scale) {
      measuredScale = scale
      measuredLoop = track(referenceLap.map(([x, y]): Point => [x * scale, y * scale]), ([x, y]) => velocity(x, y))
      for (const [box, size] of [[loopReference, 1], [loopBox, scale]] as const) {
        box.setAttribute('x', String(-2 * unit * size))
        box.setAttribute('y', String(-unit * size))
        box.setAttribute('width', String(4 * unit * size))
        box.setAttribute('height', String(2 * unit * size))
      }
      loopReference.toggleAttribute('hidden', id !== 'density' || scale > .99)
      let lapArrows = '', withLap = '', againstLap = ''
      for (const edge of measuredLoop.segments) {
        const [dx, dy] = edge.step
        const length = Math.hypot(dx, dy)
        const [x, y] = between(edge.start, edge.end, .62)
        const alongX = dx / length, alongY = -dy / length
        lapArrows += arrow(x * unit - alongY * 9, -y * unit + alongX * 9,
          alongX * 15, alongY * 15)
        // Signed midpoint projection is exact on these edges for the linear fields shown.
        const projection = edge.work / length * unit * .44
        const projectedArrow = arrow(edge.sample[0] * unit, -edge.sample[1] * unit,
          projection * alongX, projection * alongY)
        if (edge.work > 0) withLap += projectedArrow
        if (edge.work < 0) againstLap += projectedArrow
      }
      loopDirections.setAttribute('d', lapArrows)
      positiveFlow.setAttribute('d', withLap)
      negativeFlow.setAttribute('d', againstLap)
      const areaLabel = id === 'density' ? area.toFixed(2) : number(area)
      if (areaValue.textContent !== areaLabel) areaValue.textContent = areaLabel
      const densityLabel = number(measuredLoop.total / area)
      if (densityValue.textContent !== densityLabel) densityValue.textContent = densityLabel
      loopStats.dataset.sign = measuredLoop.total < 0 ? 'negative' : 'positive'
      if (id === 'density') {
        const percent = Math.round(scale * 100)
        loopSizeInput.value = String(percent)
        loopSizeInput.setAttribute('aria-valuetext', `${percent}% of starting size`)
      }
    }
    let total = measuredLoop.total
    if (id === 'lap') {
      const preview = reduced.matches && elapsed === 0 && !playing
      const fraction = preview ? 1 : clamp((elapsed - lapStarts) / (lapEnds - lapStarts), 0, 1)
      const snapshot = travel(measuredLoop, fraction)
      lapMarker.setAttribute('cx', String(snapshot.point[0] * unit))
      lapMarker.setAttribute('cy', String(-snapshot.point[1] * unit))
      total = snapshot.total
    }
    const label = id === 'lap' || id === 'density' ? total.toFixed(2) : number(total)
    if (circulationValue.textContent !== label) circulationValue.textContent = label
    return scale
  }

  function drawDerivation(elapsed: number) {
    const shrink = reduced.matches ? Number(elapsed >= shrinkAt) : clamp((elapsed - shrinkAt) / 6, 0, 1)
    const eased = shrink * shrink * (3 - 2 * shrink)
    const halfSide = 1 - .67 * eased
    const r = halfSide * unit
    if (r === sampleRadius) return
    sampleRadius = r
    drawSampleArrows(0, 0, halfSide, unit * .64)
    for (const [square, halfWidth] of [[referenceSquare, unit], [sampleSquare, r]] as const) {
      square.setAttribute('x', String(-halfWidth))
      square.setAttribute('y', String(-halfWidth))
      square.setAttribute('width', String(2 * halfWidth))
      square.setAttribute('height', String(2 * halfWidth))
    }
    qEdges.setAttribute('d', `M${-r} ${-r}v${2 * r}M${r} ${-r}v${2 * r}`)
    pEdges.setAttribute('d', `M${-r} ${-r}h${2 * r}M${-r} ${r}h${2 * r}`)
    const start = r * .75
    const length = r * .5
    const edge = r + 8
    lap.setAttribute('d', arrow(start, -edge, -length, 0) + arrow(-edge, -start, 0, length) +
      arrow(-start, edge, length, 0) + arrow(edge, start, 0, -length))

    const bracket = r + 21
    sampleSize.setAttribute('d', `M${-r} ${bracket - 4}v8m0-4h${2 * r}m0-4v8` +
      `M${bracket - 4} ${-r}h8m-4 0v${2 * r}m-4 0h8`)
    sampleWidthLabel.setAttribute('y', String(bracket + 16))
    sampleWidthLabel.textContent = `h = ${number(2 * halfSide)}`
    sampleHeightLabel.setAttribute('x', String(bracket + 7))
    sampleHeightLabel.setAttribute('y', '5')
    sampleHeightLabel.textContent = 'h'
    leftLabel.setAttribute('x', String(-r - 10))
    leftLabel.setAttribute('y', '-8')
    rightLabel.setAttribute('x', String(r + 10))
    rightLabel.setAttribute('y', '15')
    topLabel.setAttribute('y', String(-r - 12))
    bottomLabel.setAttribute('y', String(r + 19))
    if (!shrink) {
      leftLabel.textContent = `Q left = ${number(velocity(-halfSide, 0)[1])}`
      rightLabel.textContent = `Q right = ${number(velocity(halfSide, 0)[1])}`
      topLabel.textContent = `P top = ${number(velocity(0, halfSide)[0])}`
      bottomLabel.textContent = `P bottom = ${number(velocity(0, -halfSide)[0])}`
    }
  }

  function move(x: number, y: number) {
    const xLimit = Math.max(0, Math.min(2.5, Math.floor((width / 2 - 57) / unit * 4) / 4))
    const yLimit = Math.max(0, Math.min(2, Math.floor((height / 2 - 52) / unit * 4) / 4))
    position = [clamp(Math.round(x * 4) / 4, -xLimit, xLimit), clamp(Math.round(y * 4) / 4, -yLimit, yLimit)]
    drawProbe()
    drawField()
  }

  function resize() {
    const box = plot.getBoundingClientRect()
    if (!box.width || !box.height) return
    width = box.width
    height = box.height
    unit = clamp(Math.min(width / 7, height / 4.5), 36, 74)
    radius = Math.max(.68, 42 / unit)
    sampleRadius = 0
    measuredLoop = undefined
    grid.setAttribute('width', String(unit))
    grid.setAttribute('height', String(unit))
    grid.setAttribute('x', String(width / 2))
    grid.setAttribute('y', String(height / 2))
    grid.querySelector('path')!.setAttribute('d', `M0 ${unit}V0H${unit}`)
    axes.setAttribute('d', `M0 ${height / 2}H${width}M${width / 2} 0V${height}`)
    find('.curl-axis-x').setAttribute('x', String(width - 21))
    find('.curl-axis-x').setAttribute('y', String(height / 2 - 8))
    find('.curl-axis-y').setAttribute('x', String(width / 2 + 10))
    find('.curl-axis-y').setAttribute('y', '23')
    if (scene().id === 'explore') move(...position)
    else {
      drawField()
      drawProbe()
    }
    loop.request()
  }

  function updateNotes() {
    const { elapsed, showEquations } = state()
    const cues = scene().reveals
    const deriving = scene().id === 'pairs'
    const comparing = scene().id === 'density'
    const showAll = !deriving && (showEquations || (reduced.matches && !comparing))
    const stage = showAll ? cues.length : cues.filter(time => time <= elapsed).length
    const hideReveal = deriving || playing || stage >= cues.length
    if (reveal.hidden !== hideReveal) reveal.hidden = hideReveal
    if (stage === shown) return
    shown = stage
    root.dataset.cue = String(stage)
    reading.hidden = hasLap() || stage < cues.length
    if (deriving) {
      derivationStep.value = String(stage)
      derivationStep.setAttribute('aria-valuetext', derivation[stage].title)
    }
    for (const note of equations.querySelectorAll<HTMLElement>('[data-cue]')) {
      note.hidden = deriving || comparing ? Number(note.dataset.cue) !== stage : Number(note.dataset.cue) > stage
    }
  }

  function updatePlay() {
    play.textContent = playing ? 'Ⅱ Pause' : '▶ Play'
    play.setAttribute('aria-label', playing ? 'Pause' : 'Play')
    updateNotes()
    loop.request()
  }

  function show(step: number) {
    index = step
    shown = -1
    root.dataset.scene = scene().id
    title.textContent = scene().title
    prompt.textContent = scene().prompt
    count.textContent = `${index + 1} of ${scenes.length}`
    back.disabled = index === 0
    next.disabled = index === scenes.length - 1
    reverse.hidden = scene().id !== 'turn'
    derivationControl.hidden = scene().id !== 'pairs'
    loopSizeControl.hidden = scene().id !== 'density'
    loopStats.hidden = !hasLap()
    find('.curl-prerequisite').hidden = scene().id !== 'lap'
    dragHint.hidden = scene().id !== 'explore'
    probe.setAttribute('tabindex', dragHint.hidden ? '-1' : '0')
    equations.innerHTML = scene().notes.map(([cue, note]) => `<div class="curl-note" data-cue="${cue}">${note}</div>`).join('')
    updateNotes()
    resize()
  }

  function drawParticles(seconds: number) {
    let path = ''
    for (const particle of particles) {
      const phase = (seconds * .29 + particle.phase) % 1
      const t = phase * 1.65
      const x = particle.x * width / unit
      const y = particle.y * height / unit
      let u = x, v = y
      switch (scene().id) {
        case 'lap':
        case 'density': v += x * t; break
        case 'turn': {
          const angle = -state().angle
          u = x * Math.cos(angle) - y * Math.sin(angle)
          v = y * Math.cos(angle) + x * Math.sin(angle)
          break
        }
        case 'pairs':
          u = x * Math.cosh(t) + y * Math.sinh(t)
          v = y * Math.cosh(t) + x * Math.sinh(t)
          break
        case 'explore': v += x * x * t / 2; break
      }
      const px = width / 2 + u * unit
      const py = height / 2 - v * unit
      if (px < 0 || px > width || py < 0 || py > height) continue
      // Grow and shrink the trail ends so particles enter and leave their lanes smoothly.
      const fade = Math.min(1, phase * 9, (1 - phase) * 9)
      const [dx, dy] = velocity(u, v)
      if (fade > .03) path += `M${px.toFixed(1)} ${py.toFixed(1)}l${(dx * fade * 2 + .1).toFixed(1)} ${(-dy * fade * 2).toFixed(1)}`
    }
    tracers.setAttribute('d', path)
  }

  const loop = new RenderLoop(milliseconds => {
    if (root.hidden || document.hidden || !width || !height) return false
    if (playing) {
      const seconds = Math.min(milliseconds / 1000, .05)
      state().elapsed += seconds
      // For a symmetric infinitesimal probe, local angular velocity is half the planar curl.
      state().angle = (state().angle - spin(center()[0]) * seconds / 2) % tau
      if (state().elapsed >= scene().duration) show(index + 1)
    }
    updateNotes()
    progress.value = (index + Math.min(1, state().elapsed / scene().duration)) / (scenes.length - 1)
    let wheelScale = clamp(unit / 60, 1, 1.23)
    if (hasLap()) wheelScale = Math.min(.96, drawCirculation(state().elapsed) * unit / 34)
    if (scene().id === 'pairs') {
      drawDerivation(state().elapsed)
      wheelScale = Math.min(.94, sampleRadius / 36)
    }
    wheel.setAttribute('transform', `rotate(${(state().angle * 180 / Math.PI + 16).toFixed(2)}) scale(${wheelScale})`)
    drawParticles(state().elapsed)
    return playing
  })

  function navigate(step: number) {
    const checkpoint = checkpoints[step]
    if (checkpoint.elapsed >= scenes[step].duration) {
      checkpoint.elapsed = 0
      checkpoint.angle = 0
    }
    show(step)
    title.focus({preventScroll: true})
  }

  play.addEventListener('click', () => {
    playing = !playing
    updatePlay()
  })
  derivationStep.addEventListener('input', () => {
    const step = derivationStep.valueAsNumber
    state().elapsed = step === 4 ? (shrinkAt + formulaAt) / 2 : derivation[step].at
    playing = false
    updatePlay()
  })
  loopSizeInput.addEventListener('input', () => {
    manualScale = loopSizeInput.valueAsNumber / 100
    if (manualScale <= .5) state().elapsed = Math.max(state().elapsed, loopHalvedAt)
    playing = false
    updatePlay()
  })
  back.addEventListener('click', () => navigate(index - 1))
  next.addEventListener('click', () => navigate(index + 1))
  reverse.addEventListener('click', () => {
    sign = -sign
    reverse.setAttribute('aria-pressed', String(sign < 0))
    measuredLoop = undefined
    drawField()
    drawProbe()
    loop.request()
  })
  reveal.addEventListener('click', () => {
    state().showEquations = true
    updateNotes()
    title.focus({preventScroll: true})
  })
  find('.curl-restart').addEventListener('click', () => {
    for (const checkpoint of checkpoints) Object.assign(checkpoint, { elapsed: 0, angle: 0, showEquations: false })
    position = [1.5, 0]
    sign = 1
    manualScale = undefined
    reverse.setAttribute('aria-pressed', 'false')
    navigate(0)
  })

  function point(event: PointerEvent): Point {
    const box = plot.getBoundingClientRect()
    return [(event.clientX - box.left - width / 2) / unit, (box.top + height / 2 - event.clientY) / unit]
  }
  probe.addEventListener('pointerdown', event => {
    if (scene().id !== 'explore' || !event.isPrimary || event.button !== 0) return
    const [x, y] = point(event)
    drag = { id: event.pointerId, offset: [position[0] - x, position[1] - y] }
    probe.setPointerCapture(event.pointerId)
    probe.dataset.dragging = ''
    probe.focus({preventScroll: true})
  })
  probe.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id || scene().id !== 'explore') return
    const [x, y] = point(event)
    move(x + drag.offset[0], y + drag.offset[1])
  })
  probe.addEventListener('lostpointercapture', () => {
    drag = undefined
    delete probe.dataset.dragging
  })
  probe.addEventListener('keydown', event => {
    if (scene().id !== 'explore') return
    const [x, y] = position
    const step = event.shiftKey ? 1 : .25
    switch (event.key) {
      case 'ArrowLeft': move(x - step, y); break
      case 'ArrowRight': move(x + step, y); break
      case 'ArrowDown': move(x, y - step); break
      case 'ArrowUp': move(x, y + step); break
      default: return
    }
    event.preventDefault()
  })

  new ResizeObserver(resize).observe(plot)
  document.addEventListener('visibilitychange', loop.request)
  reduced.addEventListener('change', () => {
    if (reduced.matches) playing = false
    updatePlay()
  })
  show(0)
  updatePlay()
  return loop.request
}
