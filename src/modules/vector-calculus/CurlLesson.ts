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
      [1, math(field('<mn>0</mn><mo>,</mo><mi>x</mi>')) + '<p>Each grid step right adds 1 to the vertical velocity. Negative values mean downward flow.</p>'],
      [2, result('<mn>1</mn>')],
    ],
    reveals: [3.5, 7.5],
  },
  {
    id: 'pairs',
    title: 'Read the arrows in pairs',
    prompt: 'The two colored pairs pull the wheel in opposite directions. See what happens when their pulls match.',
    duration: 24,
    flow: [0, 1, 1, 0],
    notes: [
      [0, math(field('<mi class="curl-coral">P</mi><mo>,</mo><mi class="curl-cyan">Q</mi>')) +
        '<p>Horizontal velocity <em>P = y</em>. Vertical velocity <em>Q = x</em>.</p>'],
      [1, math(q + '<mo>=</mo><mn>1</mn>') +
        '<p>Vertical velocity increases to the right, turning the wheel counterclockwise.</p>'],
      [2, math(p + '<mo>=</mo><mn>1</mn>') +
        '<p>Horizontal velocity increases toward the top, turning it clockwise. Subtract this term.</p>'],
      [3, result(q + '<mo>−</mo>' + p + '<mo>=</mo><mn>1</mn><mo>−</mo><mn>1</mn><mo>=</mo><mn>0</mn>') +
        '<p>The two turns cancel.</p>'],
    ],
    reveals: [3, 8.5, 15.5],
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

  function drawProbe() {
    const [x, y] = center()
    probe.setAttribute('transform', `translate(${width / 2 + unit * x} ${height / 2 - unit * y})`)
    rim.setAttribute('r', String(radius * unit))
    const r = radius * unit
    const pairScale = scene().id === 'explore' ? Math.min(unit * .58, 36) : Math.min(unit, 75)
    vertical.setAttribute('d', arrow(-r, 0, 0, -velocity(x - radius, y)[1] * pairScale) +
      arrow(r, 0, 0, -velocity(x + radius, y)[1] * pairScale))
    horizontal.setAttribute('d', arrow(0, -r, velocity(x, y + radius)[0] * pairScale, 0) +
      arrow(0, r, velocity(x, y - radius)[0] * pairScale, 0))

    const curlHere = spin(x)
    value.textContent = number(curlHere)
    direction.textContent = curlHere > 0 ? 'Counterclockwise' : curlHere < 0 ? 'Clockwise' : 'No spin'
    reading.dataset.sign = curlHere > 0 ? 'positive' : curlHere < 0 ? 'negative' : 'zero'
    probe.setAttribute('aria-label', `Paddle wheel at (${number(x)}, ${number(y)}). Curl ${number(curlHere)}. ${direction.textContent}.`)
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
    const stage = reduced.matches || showEquations ? cues.length : cues.filter(time => time <= elapsed).length
    const hideReveal = playing || stage >= cues.length
    if (reveal.hidden !== hideReveal) reveal.hidden = hideReveal
    if (stage === shown) return
    shown = stage
    root.dataset.cue = String(stage)
    reading.hidden = stage < cues.length
    for (const note of equations.querySelectorAll<HTMLElement>('[data-cue]')) {
      note.hidden = Number(note.dataset.cue) > stage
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
    wheel.setAttribute('transform', `rotate(${(state().angle * 180 / Math.PI + 16).toFixed(2)}) scale(${clamp(unit / 60, 1, 1.23)})`)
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
