export class Viewport {
  readonly gl: WebGL2RenderingContext
  cap = 2
  constructor(readonly canvas: HTMLCanvasElement, transparent = false) {
    const gl = canvas.getContext('webgl2', { alpha: transparent, antialias: false })
    if (!gl) {
      canvas.replaceWith('IFSL requires WebGL 2. Check browser graphics acceleration.')
      throw Error('Missing WebGL 2')
    }
    this.gl = gl
    if (transparent) gl.clearColor(0, 0, 0, 0)
    else gl.clearColor(11/255, 19/255, 32/255, 1)
  }

  resize() {
    const { canvas, gl } = this
    const ratio = Math.min(devicePixelRatio, this.cap)
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio))
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio))
    gl.viewport(0, 0, canvas.width, canvas.height)
  }
}
