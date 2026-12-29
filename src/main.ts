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
import { startLessonCarousel } from './ui/LessonCarousel.js'
import { startDeterminantPreview } from './ui/DeterminantPreview.js'
import { Viewport } from './engine/core/Viewport.js'
import { RenderLoop } from './engine/core/RenderLoop.js'
import { startPlayground } from './modules/linear-transformations/Playground.js'
import { startCurlLesson } from './modules/vector-calculus/CurlLesson.js'
import { startLineIntegralLesson } from './modules/vector-calculus/LineIntegralLesson.js'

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
const playground = document.getElementById('determinant')!
const determinant = document.getElementById('determinant-3d')!
const surface = document.getElementById('surface')!
const wave = document.getElementById('wave')!
const curl = document.getElementById('curl')!
const lineIntegrals = document.getElementById('line-integrals')!
let ready = false
let playgroundReady = false
let surfaceReady = false
let wakeCurl: (() => void) | undefined
let wakeLineIntegrals: (() => void) | undefined
function route() {
  const section = location.hash.slice(1)
  const flat = section === 'determinant'
  const lab = section === 'determinant-3d'
  const showSurface = section === 'surface'
  const showCurl = section === 'curl'
  const showLineIntegrals = section === 'line-integrals'
  home.hidden = lab || flat || showSurface || showCurl || showLineIntegrals
  playground.hidden = !flat
  determinant.hidden = !lab
  surface.hidden = !showSurface
  curl.hidden = !showCurl
  lineIntegrals.hidden = !showLineIntegrals
  document.title = flat ? 'Determinant | IFSL' : lab ? '3D determinant | IFSL' :
    showSurface ? 'Sine surface | IFSL' : showCurl ? 'Curl | IFSL' :
    showLineIntegrals ? 'Line Integrals | IFSL' : 'Intuition First, Solve Later'
  if (showLineIntegrals) {
    wakeLineIntegrals ??= startLineIntegralLesson(lineIntegrals)
    wakeLineIntegrals()
    return
  }
  if (showCurl) {
    wakeCurl ??= startCurlLesson(curl)
    wakeCurl()
    return
  }
  if (flat) {
    if (!playgroundReady) startPlayground(playground)
    playgroundReady = true
    return
  }
  if (lab) {
    if (!ready) startDeterminant()
    ready = true
    return
  }
  if (showSurface) {
    if (!surfaceReady) startSurface()
    surfaceReady = true
    wave.focus({preventScroll:true})
  } else if (section) document.getElementById(section)?.scrollIntoView()
}
window.addEventListener('hashchange',route)
window.addEventListener('keydown',e=>{
  if (e.key==='Escape' && ['#surface', '#determinant', '#determinant-3d', '#curl', '#line-integrals'].includes(location.hash)) location.hash='home'
})
startLessonCarousel(document.getElementById('visualizations')!)
startDeterminantPreview(document.getElementById('det-preview')!)
route()
