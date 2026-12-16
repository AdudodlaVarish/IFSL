import type { OrbitCamera } from '../camera/OrbitCamera.js'

export function gestures(canvas: HTMLCanvasElement, camera: OrbitCamera, request: () => void, drag: { begin(e: PointerEvent): boolean, move(e: PointerEvent): void, end(): void, hover(e: PointerEvent): void }) {
  let dragging = false
  const active: PointerEvent[] = []
  function index(e: PointerEvent) {
    for (let i = 0; i < active.length; i++) if (active[i].pointerId === e.pointerId) return i
    return -1
  }
  canvas.onpointerdown = e => {
    if (active.length >= 2) return
    canvas.setPointerCapture(e.pointerId)
    if (dragging) drag.end()
    dragging = !active.length && e.button === 0 && drag.begin(e)
    active.push(e)
  }
  canvas.onpointermove = e => {
    const i = index(e)
    if (i < 0) {
      if (!active.length) drag.hover(e)
      return
    }
    const last = active[i]
    const dx = e.clientX - last.clientX, dy = e.clientY - last.clientY
    const other = active[1-i]
    if (dragging) {
      if (dx || dy) drag.move(e)
    } else if (other) {
      const x = last.clientX - other.clientX, y = last.clientY - other.clientY
      const before = Math.hypot(x,y), after = Math.hypot(x+dx,y+dy)
      if (Math.min(before,after) > 4) camera.zoom(Math.log(after/before))
      camera.pan(dx/2,dy/2)
    } else if (e.buttons === 2) camera.pan(dx,dy)
    else camera.orbit(dx,dy)
    active[i] = e
    request()
  }
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = e => {
    const i = index(e)
    if (i >= 0) {
      if (dragging) drag.end()
      dragging = false
      active.splice(i,1)
    }
  }
  canvas.oncontextmenu = e => e.preventDefault()
  canvas.addEventListener('wheel', e => {
    e.preventDefault()
    camera.zoom(-e.deltaY * (e.deltaMode === 0 ? 0.0015 : 0.04))
    request()
  }, { passive: false })
}

