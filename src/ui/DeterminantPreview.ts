import { RenderLoop } from '../engine/core/RenderLoop.js'
import { duration, sample, square } from '../modules/linear-transformations/Walkthrough.js'

export function startDeterminantPreview(preview: HTMLElement) {
  const play = preview.querySelector<HTMLButtonElement>('.preview-play')!
  const shape = preview.querySelector('.preview-shape')!
  const corner = preview.querySelector('.preview-corner')!
  const vectors = preview.querySelectorAll('.preview-vector')
  const dots = preview.querySelectorAll('.preview-dot')
  const signed = preview.querySelector('[data-preview-signed]')!
  const area = preview.querySelector('[data-preview-area]')!
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const pose = { cyan: { ...square.cyan }, coral: { ...square.coral } }
  const cycle = duration(0)
  const origin = { x: 192, y: 136 }
  let playing = !motion.matches
  let visible = false
  let elapsed = 0
  let lastShape = ''

  const loop = new RenderLoop(ms => {
    if (!playing || !visible || document.hidden) return false
    elapsed = (elapsed + Math.min(ms, 100)) % cycle
    sample(pose, 0, elapsed)
    const offsets = [pose.cyan, pose.coral].map(({x, y}) => ({x: x * 96, y: -y * 96}))
    const [u, v] = offsets
    const vertex = (x: number, y: number) => `${origin.x + x},${origin.y + y}`
    const outline = [vertex(0, 0), vertex(u.x, u.y), vertex(u.x + v.x, u.y + v.y), vertex(v.x, v.y)].join(' ')
    if (outline === lastShape) return true
    lastShape = outline
    shape.setAttribute('points', outline)
    corner.setAttribute('points', [
      vertex(u.x + v.x, u.y + v.y),
      vertex(u.x * .83 + v.x, u.y * .83 + v.y),
      vertex(u.x + v.x * .83, u.y + v.y * .83),
    ].join(' '))
    offsets.forEach(({x, y}, i) => {
      vectors[i].setAttribute('d', `M${vertex(0, 0)}L${vertex(x, y)}`)
      dots[i].setAttribute('cx', String(origin.x + x))
      dots[i].setAttribute('cy', String(origin.y + y))
    })
    const determinant = pose.cyan.x * pose.coral.y - pose.cyan.y * pose.coral.x
    const value = Math.abs(determinant) < .005 ? 0 : determinant
    signed.textContent = value.toFixed(2).replace('-', '−')
    area.textContent = Math.abs(value).toFixed(2)
    preview.dataset.orientation = value < 0 ? 'reversed' : value === 0 ? 'collapsed' : 'preserved'
    return true
  })

  function setPlaying(on: boolean) {
    playing = on
    play.textContent = on ? 'Pause' : 'Play'
    play.setAttribute('aria-label', `${play.textContent} determinant animation`)
    if (playing) loop.request()
  }

  play.addEventListener('click', () => setPlaying(!playing))
  motion.addEventListener('change', () => setPlaying(!motion.matches))
  document.addEventListener('visibilitychange', loop.request)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) loop.request()
  }).observe(preview)
  setPlaying(playing)
  play.hidden = false
}
