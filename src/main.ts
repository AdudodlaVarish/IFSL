import { Viewport } from './engine/core/Viewport.js'
import { RenderLoop } from './engine/core/RenderLoop.js'

const view = new Viewport(document.querySelector('canvas')!)
const gl = view.gl
const loop = new RenderLoop(() => {
  gl.clear(gl.COLOR_BUFFER_BIT)
  return false
})
new ResizeObserver(() => {
  view.resize()
  loop.request()
}).observe(view.canvas)
