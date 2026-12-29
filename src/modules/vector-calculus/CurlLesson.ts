import { RenderLoop } from '../../engine/core/RenderLoop.js'

const derivative = (component: string, direction: string) =>
  `<mfrac><mrow><mo>∂</mo><mi>${component}</mi></mrow><mrow><mo>∂</mo><mi>${direction}</mi></mrow></mfrac>`
const curl = '<mrow><mi mathvariant="normal">curl</mi><mspace width=".24em"/><mi mathvariant="bold">F</mi></mrow>'
const field = (components: string) =>
  `<mi mathvariant="bold">F</mi><mo>=</mo><mo>(</mo>${components}<mo>)</mo>`
const math = (content: string) => `<math display="block">${content}</math>`
const result = (value: string) => math(`${curl}<mo>=</mo>${value}`)
const q = `<mrow class="curl-cyan">${derivative('Q', 'x')}</mrow>`
const p = `<mrow class="curl-coral">${derivative('P', 'y')}</mrow>`
const deltaQ = '<mrow class="curl-cyan"><mo>Δ</mo><mi>Q</mi></mrow>'
const deltaP = '<mrow class="curl-coral"><mo>Δ</mo><mi>P</mi></mrow>'
const atSide = (component: string, side: string) => `<msub><mi>${component}</mi><mtext>${side}</mtext></msub>`
const derivation = [
  {
    at: 0,
    title: 'Start with the side paddles',
    note: '<p>Along the side edges, only the vertical arrows count. Up on the right and down on the left both favor a counterclockwise turn.</p>' +
      math(field('<mi class="curl-coral">P</mi><mo>,</mo><mi class="curl-cyan">Q</mi>')) +
      '<p><em>P</em> is horizontal velocity. <em>Q</em> is vertical velocity.</p>',
  },
  {
    at: 4.5,
    title: 'Right minus left',
    note: math(deltaQ + '<mo>=</mo>' + atSide('Q', 'right') + '<mo>−</mo>' + atSide('Q', 'left') + '<mo>=</mo><mn>2</mn>') +
      '<p>For a counterclockwise lap, you go up on the right and down on the left. So count upward velocity on the right and subtract upward velocity on the left.</p>',
  },
  {
    at: 11.5,
    title: 'Bottom minus top',
    note: math('<mo>−</mo>' + deltaP + '<mo>=</mo>' + atSide('P', 'bottom') + '<mo>−</mo>' + atSide('P', 'top') + '<mo>=</mo><mo>−</mo><mn>2</mn>') +
      '<p>Counterclockwise means right along the bottom and left along the top. We measure Δ<em>P</em> from bottom to top, so the lap counts −Δ<em>P</em>. Here the coral arrows favor a clockwise turn.</p>',
  },
  {
    at: 19.5,
    title: 'Measure the turn around the square',
    note: math(`<mfrac><mrow><mi>h</mi>${deltaQ}<mo>−</mo><mi>h</mi>${deltaP}</mrow><msup><mi>h</mi><mn>2</mn></msup></mfrac>`) +
      '<p>Use each midpoint arrow to estimate flow along its edge. Multiply by the edge length <em>h</em>, add the signed contributions around the gold loop, and divide by the area <em>h</em>².</p>',
  },
  {
    at: 28.5,
    title: 'Zoom in on the axle',
    note: math(`<mfrac>${deltaQ}<mi>h</mi></mfrac><mo>−</mo><mfrac>${deltaP}<mi>h</mi></mfrac>`) +
      '<p>Cancel one factor of <em>h</em>. Now each fraction is a change in velocity per grid unit. Bring the samples together to measure those rates right at the axle.</p>',
  },
  {
    at: 37,
    title: 'Read off the two partial derivatives',
    note: result(q + '<mo>−</mo>' + p) +
      '<p>As the square shrinks to the point, the sideways rate of <em>Q</em> and the upward rate of <em>P</em> become partial derivatives.</p>' +
      '<p>Here <em>Q = x</em> and <em>P = y</em>, so the two rates cancel.</p>',
  },
] as const
const shrinkAt = derivation[4].at
const formulaAt = derivation[5].at

const scenes = [
  {
    id: 'drift',
    title: 'Flow without spin',
    prompt: 'White specks move with the water. Watch the gold paddle wheel on its fixed axle.',
    duration: 8,
    flow: [1.5, 0, 0, 0],
    notes: [
      [0, '<p>Each blue arrow shows the water’s velocity at one spot. All the arrows are equal, so the water pushes equally on both sides of the wheel.</p>'],
      [1, result('<mn>0</mn>') + '<p>Curl measures the tendency to spin at a point.</p>'],
    ],
    reveals: [2.6],
  },
  {
    id: 'turn',
    title: 'Spin has a sign',
    prompt: 'Follow the arrows around the wheel. One side goes up while the other goes down.',
    duration: 10,
    flow: [0, -1, 1, 0],
    notes: [
      [0, '<p>A little wheel turns with the flow around its axle. Reverse the flow to try the other direction.</p>'],
      [1, '<p><strong class="curl-cyan">+</strong> Counterclockwise<br><strong class="curl-coral">−</strong> Clockwise</p>'],
    ],
    reveals: [2],
  },
  {
    id: 'shear',
    title: 'Straight flow can spin',
    prompt: 'Look at the cyan arrows. Water lifts the right side of the wheel and pulls the left side down.',
    duration: 12,
    flow: [0, 0, 1, 0],
    notes: [
      [0, '<p>The paths are straight. The difference across the wheel is what turns it.</p>'],
      [1, math(field('<mn>0</mn><mo>,</mo><mi>x</mi>')) + '<p>Move one grid unit right and the vertical velocity increases by 1. That increase across the wheel is what makes it turn.</p>'],
      [2, result('<mn>1</mn>')],
    ],
    reveals: [3.5, 7.5],
  },
  {
    id: 'pairs',
    title: 'Build the curl formula',
    prompt: 'Compare the flow on opposite edges of a square. Then shrink it to find the spin at the axle.',
    duration: 48,
    flow: [0, 1, 1, 0],
    notes: derivation.map(({ title, note }, index) => [index, `<h3>${title}</h3>${note}`] as const),
    reveals: derivation.slice(1).map(({ at }) => at),
  },
  {
    id: 'explore',
    title: 'Find where spin reverses',
    prompt: 'Drag the wheel across the grid. Where does it stop? What happens if you move only up or down?',
    duration: Infinity,
    flow: [0, 0, 0, 1],
    notes: [
      [0, math(field('<mn>0</mn><mo>,</mo><mfrac><msup><mi>x</mi><mn>2</mn></msup><mn>2</mn></mfrac>')) +
        '<p>Water goes up faster farther from the middle. Compare the two sides wherever you put the wheel.</p>' +
        result(q + '<mo>−</mo><mn>0</mn><mo>=</mo><mi>x</mi>')],
    ],
    reveals: [],
  },
] as const

type Point = readonly [number, number]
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
  const derivationControl = find('.curl-derivation-control')
  const derivationStep = find<HTMLInputElement>('.curl-derivation-step')
  derivationStep.max = String(derivation.length - 1)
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
  let shown = -1
  const scene = () => scenes[index]
  const state = () => checkpoints[index]
  const center = (): Point => scene().id === 'explore' ? position : [0, 0]
  const spin = (x: number) => {
    const [, py, qx, qxx] = scene().flow
    return (qx + qxx * x - py) * (scene().id === 'turn' ? sign : 1)
  }

  function velocity(x: number, y: number): Point {
    const [drift, py, qx, qxx] = scene().flow
    const s = scene().id === 'turn' ? sign : 1
    return [s * (drift + py * y), s * (qx * x + qxx * x * x / 2)]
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
    if (scene().id !== 'pairs') {
      const scale = scene().id === 'explore' ? Math.min(unit * .58, 36) : Math.min(unit, 75)
      drawSampleArrows(x, y, radius, scale)
    }

    const curlHere = spin(x)
    value.textContent = number(curlHere)
    direction.textContent = curlHere > 0 ? 'Counterclockwise' : curlHere < 0 ? 'Clockwise' : 'No spin'
    reading.dataset.sign = curlHere > 0 ? 'positive' : curlHere < 0 ? 'negative' : 'zero'
    probe.setAttribute('aria-label', `Paddle wheel at (${number(x)}, ${number(y)}). Curl ${number(curlHere)}. ${direction.textContent}.`)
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
    const showAll = !deriving && (reduced.matches || showEquations)
    const stage = showAll ? cues.length : cues.filter(time => time <= elapsed).length
    const hideReveal = deriving || playing || stage >= cues.length
    if (reveal.hidden !== hideReveal) reveal.hidden = hideReveal
    if (stage === shown) return
    shown = stage
    root.dataset.cue = String(stage)
    reading.hidden = stage < cues.length
    if (deriving) {
      derivationStep.value = String(stage)
      derivationStep.setAttribute('aria-valuetext', derivation[stage].title)
    }
    for (const note of equations.querySelectorAll<HTMLElement>('[data-cue]')) {
      note.hidden = deriving ? Number(note.dataset.cue) !== stage : Number(note.dataset.cue) > stage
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
        case 'drift': u += 1.5 * t; break
        case 'turn': {
          const angle = -state().angle
          u = x * Math.cos(angle) - y * Math.sin(angle)
          v = y * Math.cos(angle) + x * Math.sin(angle)
          break
        }
        case 'shear': v += x * t; break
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
  back.addEventListener('click', () => navigate(index - 1))
  next.addEventListener('click', () => navigate(index + 1))
  reverse.addEventListener('click', () => {
    sign = -sign
    reverse.setAttribute('aria-pressed', String(sign < 0))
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
