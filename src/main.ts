import { vectors } from './engine/primitives/Vector.js'
import { grid } from './engine/primitives/Grid.js'
import { gestures } from './engine/input/Gestures.js'
import { OrbitCamera } from './engine/camera/OrbitCamera.js'
import { Metrics } from './engine/performance/Metrics.js'
import { PerformanceOverlay } from './ui/PerformanceOverlay.js'
import { Viewport } from './engine/core/Viewport.js'
import { RenderLoop } from './engine/core/RenderLoop.js'

const view = new Viewport(document.querySelector('canvas')!)
const gl = view.gl
const metrics = new Metrics()
const overlay = new PerformanceOverlay()
const camera = new OrbitCamera()
let width = 1, height = 1
const drawGrid = grid(gl)
const drawVectors = vectors(gl)
const loop = new RenderLoop(dt => {
  if (metrics.record(dt)) overlay.show(metrics)
  gl.clear(gl.COLOR_BUFFER_BIT)
  const moving = camera.update(dt, width, height)
  drawGrid(camera.matrix)
  drawVectors(camera.matrix, width, height)
  return moving
})
new ResizeObserver(() => {
  width = Math.max(1, view.canvas.clientWidth)
  height = Math.max(1, view.canvas.clientHeight)
  view.resize()
  loop.request()
}).observe(view.canvas)



gestures(view.canvas, camera, loop.request)


