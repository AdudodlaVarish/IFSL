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
const loop = new RenderLoop(dt => {
  if (metrics.record(dt)) overlay.show(metrics)
  gl.clear(gl.COLOR_BUFFER_BIT)
  return camera.update(dt, view.canvas.width, view.canvas.height)
})
new ResizeObserver(() => {
  view.resize()
  loop.request()
}).observe(view.canvas)


