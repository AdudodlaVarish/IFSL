import { animatedBeats, blend, challengeStart, continueFrom, duration, sample, square, tilted, type Continuation, type Shape } from './Walkthrough.js'

const beats = [
  { scene: 'flip', title: 'Flatten it. Flip it.',
    prompt: 'Follow coral through the horizontal axis.', start: square },
  { scene: 'shear', title: 'Same area, new slant',
    prompt: 'Follow coral along the dashed line.', start: square },
  { scene: 'height', title: 'Tilt the base',
    prompt: 'Watch the height as cyan tilts.', start: tilted },
  { scene: 'formula', title: 'Where ad − bc comes from',
    prompt: 'Compare the rectangle and the tile.', start: tilted },
  { scene: 'challenge', title: 'Keep it at 1',
    prompt: 'Move coral and keep the determinant at 1.',
    start: challengeStart },
  { scene: 'volume', title: 'From area to volume',
    prompt: 'A third vector gives the shape depth.', start: challengeStart },
] as const

export type Scene = typeof beats[number]['scene'] | 'explore'
type Checkpoint = { shape: Shape, elapsed: number, proofElapsed: number, reveal: number, continuation?: Continuation }
const turnDuration = 1100
const slideStart = 1850
const rectangleStart = 3500
const returnStart = 6050
const proofDuration = 7500
const equationTimes = [[1500, 3200], [900, 3450], [1100, 3500]] as const

function ease(fraction: number) {
  return fraction * fraction * (3 - 2 * fraction)
}

const heightNote = 'The cyan arrow u gives the base length. The dashed segment h measures perpendicular height. It is positive on the counterclockwise side of cyan.'

function compact(value: number) {
  const rounded = Number(value.toFixed(2))
  const display = rounded === 0 && value !== 0 ? value.toExponential(1) : String(rounded)
  return display.replaceAll('-', '−')
}

function hasRounding(value: number) {
  return Math.abs(value - Number(value.toFixed(2))) > 4 * Number.EPSILON * Math.max(1, Math.abs(value))
}

function write(element: Element, value: string) {
  if (element.textContent !== value) element.textContent = value
}

export function startLesson(root: HTMLElement, shape: Shape, changed: () => void) {
  const heading = root.querySelector<HTMLElement>('#det-beat')!
  const prompt = root.querySelector('#det-prompt')!
  const progress = root.querySelector('.det-progress-count')!
  const timeline = root.querySelector<HTMLProgressElement>('.det-timeline')!
  timeline.max = beats.length - 1
  const playback = root.querySelector<HTMLButtonElement>('.det-playback')!
  const playbackLabel = playback.querySelector('span')!
  const playbackIcon = playback.querySelector('path')!
  const mode = root.querySelector<HTMLButtonElement>('.det-mode')!
  const back = root.querySelector<HTMLButtonElement>('.det-prev')!
  const next = root.querySelector<HTMLButtonElement>('.det-next')!
  const nextLabel = next.querySelector('span')!
  const plot = root.querySelector('.det-plot')!
  const cyanDot = root.querySelector('.det-handle.det-cyan')!
  const explanation = root.querySelector('.det-lesson-math')!
  const panels = root.querySelectorAll<HTMLElement>('[data-math]')
  const flipNote = root.querySelector('#det-flip-note')!
  const shearOperator = root.querySelector('#det-shear-value mo')!
  const shearValue = root.querySelector('#det-shear-value mn')!
  const matrix = root.querySelector<HTMLElement>('.det-lesson-matrix')!
  const entries = matrix.querySelectorAll('.det-live-matrix mn')
  const relation = matrix.querySelector('#det-matrix-relation')!
  const heightEquation = root.querySelector('#det-height-equation')!
  const zeroEquation = root.querySelector('#det-zero-equation')!
  const height = root.querySelector('#det-height-note')!
  const proof = root.querySelector<HTMLElement>('#det-area-proof')!
  const zeroProof = root.querySelector<HTMLElement>('#det-zero-proof')!
  const guide = root.querySelector<HTMLButtonElement>('.det-guide-button')!
  const challenge = root.querySelector('.det-challenge-status')!
  const saved = new Map<Scene, Checkpoint>()

  let step = 0
  let exploring = false
  let guideVisible = false
  let solved = false
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let playing = !reducedMotion.matches
  let elapsed = 0
  let continuation: Continuation | undefined
  let proofElapsed = proofDuration
  let demonstrating = false
  let reveal = playing ? 0 : 2

  function scene(): Scene {
    return exploring ? 'explore' : beats[step].scene
  }

  function locked() {
    const current = scene()
    return current === 'flip' || current === 'shear' || current === 'challenge' || current === 'volume'
  }

  function showPlayback() {
    const active = playing || demonstrating
    playbackLabel.textContent = active ? 'Pause' : step >= animatedBeats ? 'Replay' : 'Play'
    playbackIcon.setAttribute('d', active ? 'M9 5v14m6-14v14' : 'M8 5l11 7-11 7Z')
    timeline.value = step < animatedBeats ? step + elapsed / duration(step) : step
  }

  function pause() {
    if (!playing && !demonstrating) return
    demonstrating = false
    playing = false
    showPlayback()
  }

  function revealEquations(level: number) {
    reveal = level
    if (root.dataset.equations !== String(level)) root.dataset.equations = String(level)
  }

  function updateProof() {
    const phase = proofElapsed < turnDuration ? 'turn' : proofElapsed < rectangleStart ? 'slide' :
      proofElapsed < returnStart ? 'rectangle' : 'algebra'
    if (root.dataset.proofPhase === phase) return
    root.dataset.proofPhase = phase
    root.toggleAttribute('data-normal-turn', phase === 'turn')
    explanation.scrollTop = 0
    write(prompt, phase === 'turn' ? 'Watch a copy of cyan turn 90°.' : phase === 'slide' ?
      'Follow coral toward the gold dot.' : phase === 'rectangle' ? 'The area stayed the same.' : beats[step].prompt)
  }

  function finishProof() {
    demonstrating = false
    proofElapsed = proofDuration
    updateProof()
    showPlayback()
  }

  function displayedCoral() {
    if (proofElapsed <= slideStart || proofElapsed >= proofDuration) return shape.coral
    const { cyan, coral } = shape
    const lengthSquared = cyan.x * cyan.x + cyan.y * cyan.y
    if (!lengthSquared) return coral
    const slide = proofElapsed < rectangleStart ? ease((proofElapsed - slideStart) / (rectangleStart - slideStart)) :
      proofElapsed < returnStart ? 1 : 1 - ease((proofElapsed - returnStart) / (proofDuration - returnStart))
    const along = (cyan.x * coral.x + cyan.y * coral.y) / lengthSquared * slide
    return { x: coral.x - along * cyan.x, y: coral.y - along * cyan.y }
  }

  function show(checkpoint?: Checkpoint) {
    const current = scene()
    if (current !== root.dataset.scene) {
      explanation.scrollTop = 0
      const canDemonstrate = current === 'formula' && !reducedMotion.matches && (shape.cyan.x !== 0 || shape.cyan.y !== 0)
      proofElapsed = canDemonstrate ? checkpoint?.proofElapsed ?? 0 : proofDuration
      demonstrating = canDemonstrate && checkpoint === undefined
      reveal = checkpoint?.reveal ?? (playing && step < equationTimes.length ? 0 : 2)
      delete root.dataset.proofPhase
    }
    root.dataset.scene = current
    root.toggleAttribute('data-guide', current === 'challenge' && guideVisible)
    heading.textContent = beats[step].title
    if (current !== 'formula') write(prompt, beats[step].prompt)
    progress.textContent = `${step + 1} of ${beats.length}`
    mode.textContent = exploring ? 'Lesson' : 'Free play'
    back.disabled = step === 0
    nextLabel.textContent = step === beats.length - 1 ? 'Free play' : 'Next'
    plot.setAttribute('aria-hidden', String(current === 'volume'))
    cyanDot.setAttribute('aria-disabled', String(locked()))
    cyanDot.setAttribute('tabindex', locked() ? '-1' : '0')
    panels.forEach(panel => { panel.hidden = panel.dataset.math !== current })
    matrix.hidden = current !== 'height' && current !== 'formula'
    guide.setAttribute('aria-pressed', String(guideVisible))
    revealEquations(reveal)
    updateProof()
    showPlayback()
  }

  function copy(): Shape {
    return { cyan: { ...shape.cyan }, coral: { ...shape.coral } }
  }

  function load(target: Shape) {
    Object.assign(shape.cyan, target.cyan)
    Object.assign(shape.coral, target.coral)
  }

  function remember(): Shape {
    const currentShape = copy()
    saved.set(scene(), { shape: currentShape, elapsed, proofElapsed, reveal, continuation })
    return currentShape
  }

  function restore(fallback: Shape) {
    const checkpoint = saved.get(scene())
    elapsed = checkpoint?.elapsed ?? 0
    continuation = checkpoint?.continuation
    load(checkpoint?.shape ?? fallback)
    return checkpoint
  }

  function go(to: number) {
    pause()
    remember()
    step = to
    const previousShape = scene() === 'formula' ? saved.get('height')?.shape : undefined
    show(restore(previousShape ?? beats[step].start))
    changed()
    heading.focus({ preventScroll: true })
  }

  function toggleMode() {
    pause()
    const visibleCoral = { ...displayedCoral() }
    const currentShape = remember()
    exploring = !exploring
    show(restore({ cyan: currentShape.cyan, coral: visibleCoral }))
    changed()
    mode.focus({ preventScroll: true })
  }

  playback.onclick = () => {
    if (playing || demonstrating) {
      pause()
    } else {
      if (step >= animatedBeats) {
        step = 0
        elapsed = 0
        solved = false
        saved.clear()
        load(square)
        continuation = undefined
      }
      continuation ??= continueFrom(step, elapsed, copy())
      playing = true
      demonstrating = proofElapsed < proofDuration
      if (step < equationTimes.length && elapsed === 0) reveal = 0
      show()
    }
    changed()
  }
  reducedMotion.addEventListener('change', event => {
    if (event.matches) {
      pause()
      finishProof()
      revealEquations(2)
      changed()
    }
  })

  mode.onclick = toggleMode
  back.onclick = () => go(step - 1)
  next.onclick = () => {
    if (step === beats.length - 1) toggleMode()
    else go(step + 1)
  }
  guide.onclick = () => {
    guideVisible = !guideVisible
    root.toggleAttribute('data-guide', guideVisible)
    guide.setAttribute('aria-pressed', String(guideVisible))
    changed()
  }
  root.querySelector<HTMLButtonElement>('.det-reset')!.onclick = () => {
    pause()
    finishProof()
    revealEquations(2)
    elapsed = 0
    continuation = undefined
    load(exploring ? square : beats[step].start)
    if (scene() === 'challenge') solved = false
    showPlayback()
    changed()
  }

  show()
  return {
    scene,
    locked,
    grab() {
      pause()
      revealEquations(2)
      if (proofElapsed < proofDuration) {
        Object.assign(shape.coral, displayedCoral())
        continuation = undefined
        finishProof()
        changed()
      }
    },
    edited() { continuation = undefined },
    displayedCoral,
    turn() {
      return ease(Math.min(1, proofElapsed / turnDuration))
    },
    tick(milliseconds: number) {
      if (demonstrating) {
        proofElapsed = Math.min(proofDuration, proofElapsed + milliseconds)
        updateProof()
        if (proofElapsed === proofDuration) finishProof()
        return playing || demonstrating
      }
      if (!playing || exploring) return false
      const end = duration(step)
      elapsed = Math.min(end, elapsed + milliseconds)
      if (continuation && elapsed <= continuation.end) {
        const { from, to, start, end } = continuation
        blend(shape, from, to, end === start ? 1 : (elapsed - start) / (end - start))
      } else {
        continuation = undefined
        sample(shape, step, elapsed)
      }
      const cues = equationTimes[step]
      if (cues) revealEquations(elapsed >= cues[1] ? 2 : elapsed >= cues[0] ? 1 : 0)
      if (elapsed === end) {
        step++
        elapsed = 0
        if (step === animatedBeats) {
          playing = false
          solved = false
          continuation = undefined
        } else {
          continuation = continueFrom(step, elapsed, copy())
        }
        show()
      } else {
        timeline.value = step + elapsed / end
      }
      return playing || demonstrating
    },
    paint(value: number, baseLength: number) {
      const current = scene()
      if (current === 'flip') {
        write(flipNote, value === 0 ? 'The arrows line up. The shape collapses and both values reach zero.' :
          value < 0 ? 'The corner flips over. The determinant is negative, and the area is its absolute value.' :
          'Area measures size. The determinant also tracks which way the arrows turn.')
      }
      if (current === 'shear') {
        write(shearOperator, hasRounding(value) ? '≈' : '=')
        write(shearValue, compact(value))
      }
      if (current === 'height' || current === 'formula') {
        const { cyan } = shape
        const coral = displayedCoral()
        const coordinates = [cyan.x, coral.x, cyan.y, coral.y]
        entries.forEach((entry, i) => write(entry, compact(coordinates[i])))
        write(relation, coordinates.some(hasRounding) ? '≈' : '=')
        heightEquation.toggleAttribute('hidden', baseLength === 0)
        zeroEquation.toggleAttribute('hidden', baseLength !== 0)
        write(height, baseLength ? heightNote : 'The cyan arrow has zero length, so the shape has zero area.')
        proof.hidden = baseLength === 0
        zeroProof.hidden = baseLength !== 0
      }
      if (current === 'challenge') {
        solved ||= Math.abs(value - 1) < .005 && Math.hypot(shape.coral.x, shape.coral.y - 1) > .2
        const feedback = solved ? 'Same determinant at a new spot. Sliding parallel to cyan keeps the signed height fixed.' : ''
        write(challenge, feedback)
      }
    },
  }
}
