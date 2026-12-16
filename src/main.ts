import { Viewport } from './engine/core/Viewport.js'

const view = new Viewport(document.querySelector('canvas')!)
new ResizeObserver(() => {
  view.resize()
  view.gl.clear(view.gl.COLOR_BUFFER_BIT)
}).observe(view.canvas)
