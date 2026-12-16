import { startSurface } from './modules/surface/Interaction.js'
import { controls } from './modules/linear-transformations/Controls.js'
import { Picking } from './engine/input/Picking.js'
import { cube } from './modules/linear-transformations/Cube.js'
import { Transform, presets } from './modules/linear-transformations/Transform.js'
import { vectors } from './engine/primitives/Vector.js'
import { grid } from './engine/primitives/Grid.js'
import { gestures } from './engine/input/Gestures.js'
import { OrbitCamera } from './engine/camera/OrbitCamera.js'
import { Metrics } from './engine/performance/Metrics.js'
import { AdaptiveQuality } from './engine/performance/AdaptiveQuality.js'
import { PerformanceOverlay } from './ui/PerformanceOverlay.js'
import { Viewport } from './engine/core/Viewport.js'
import { RenderLoop } from './engine/core/RenderLoop.js'

function startDeterminant() {
  const view = new Viewport(document.querySelector<HTMLCanvasElement>('#basis')!)
  const gl = view.gl
  const metrics = new Metrics()
  const quality = new AdaptiveQuality()
  const overlay = new PerformanceOverlay()
  const camera = new OrbitCamera()
  let width = 1, height = 1
  const model = new Transform()
  let drawCube = cube(gl)
  let drawGrid = grid(gl)
  let drawVectors = vectors(gl)

  const loop = new RenderLoop(dt => {
    if (gl.isContextLost()) return false
    if (metrics.record(dt)) {
      overlay.show(metrics)
      const cap = quality.sample(metrics.ms, view.cap)
      if (cap !== view.cap) {
        const old = view.cap
        view.cap = cap
        if (devicePixelRatio > Math.min(old, cap)) view.resize()
      }
    }
    const moving = camera.update(dt, width, height)
    const scrubbing = ui.tick(dt)
    drawGrid(camera.matrix)
    drawCube(camera.matrix, model.gpu)
    drawVectors(camera.matrix, width, height, model.gpu)
    return moving || scrubbing
  })

  function resize() {
    width = Math.max(1, view.canvas.clientWidth)
    height = Math.max(1, view.canvas.clientHeight)
    view.resize()
    loop.request()
  }

  new ResizeObserver(resize).observe(view.canvas)
  view.canvas.addEventListener('webglcontextlost', event => event.preventDefault())
  view.canvas.addEventListener('webglcontextrestored', () => {
    drawCube = cube(gl)
    drawGrid = grid(gl)
    drawVectors = vectors(gl)
    resize()
  })
  const pick = new Picking()
  const ui = controls(model, presets, pick, loop.request, () => camera.reset())
  function hit(e: PointerEvent) {
    return pick.hit(e, camera.matrix, width, height, model.visible)
  }
  gestures(view.canvas, camera, loop.request, {
    begin(e) {
      const i = hit(e)
      if (i < 0) return false
      camera.stop()
      pick.begin(e,i,model.visible)
      view.canvas.style.cursor = 'grabbing'
      return true
    },
    move(e) {
      model.adopt()
      pick.move(e,model.target)
      model.scrub(1)
      ui.changed()
    },
    end() { view.canvas.style.cursor = '' },
    hover(e) { view.canvas.style.cursor = hit(e) < 0 ? 'grab' : 'pointer' }
  })
}

const home = document.getElementById('home')!
const determinant = document.getElementById('determinant')!
const stage = document.getElementById('stage')!
const wave = document.getElementById('wave')!
let ready = false
let showSurface: ReturnType<typeof startSurface> | undefined
function route() {
  const section = location.hash.slice(1)
  const lab = section === 'determinant'
  const expanded = section === 'surface'
  const animate = home.hidden === false && !!showSurface && !lab &&
    stage.classList.contains('open') !== expanded && !matchMedia('(prefers-reduced-motion: reduce)').matches
  const before = wave.getBoundingClientRect()
  home.hidden = lab
  determinant.hidden = !lab
  stage.classList.toggle('open',expanded)
  home.querySelectorAll<HTMLElement>('.intro,.mast,#visualizations,#about').forEach(el => {
    el.inert = expanded
  })
  document.title = lab ? 'Determinant | IFSL' : expanded ? 'Sine surface | IFSL' : 'Intuition First, Solve Later'
  if (lab) {
    if (!ready) startDeterminant()
    ready = true
    return
  }
  if (!showSurface) showSurface = startSurface()
  showSurface(expanded)
  if (expanded) wave.focus({preventScroll:true})
  else if (section) document.getElementById(section)?.scrollIntoView()
  if (animate && before.width) {
    const after = wave.getBoundingClientRect()
    const x = before.left-after.left+(before.width-after.width)/2
    const y = before.top-after.top+(before.height-after.height)/2
    const scale = Math.min(before.width/after.width,before.height/after.height)
    wave.animate([{transform:'translate('+x+'px,'+y+'px) scale('+scale+')'},{transform:'none'}],
      {duration:360,easing:'cubic-bezier(.2,.75,.25,1)'})
  }
}
window.addEventListener('hashchange',route)
window.addEventListener('keydown',e=>{
  if (e.key==='Escape' && (location.hash==='#surface'||location.hash==='#determinant')) location.hash='home'
})
route()
