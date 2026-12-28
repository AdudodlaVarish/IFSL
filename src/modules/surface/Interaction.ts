import { surface } from './Surface.js'
import { Viewport } from '../../engine/core/Viewport.js'
import { RenderLoop } from '../../engine/core/RenderLoop.js'

export function startSurface() {
  const canvas = document.querySelector<HTMLCanvasElement>('#wave')!
  const play = document.querySelector<HTMLButtonElement>('#play')!
  const slider = document.querySelector<HTMLInputElement>('#amplitude')!
  const value = document.querySelector<HTMLOutputElement>('#aValue')!
  const view = new Viewport(canvas, true)
  view.cap = 1.5
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  let draw = surface(view.gl)
  let yaw = .56, pitch = .43, scale = 1, phase = 0
  let azimuth = yaw, elevation = pitch, zoom = scale
  let active = false, open = false, playing = !reduce.matches
  let amplitude = 1.55, elapsed = 0, offset = 0
  function waveHeight() {
    return 1.55 + .38*Math.sin(phase)
  }
  const loop = new RenderLoop(ms => {
    if (!active || view.gl.isContextLost() || document.hidden) return false
    const dt = Math.min(ms || 16,50)
    const ease = 1-Math.exp(-dt/55)
    yaw += (azimuth-yaw)*ease
    pitch += (elevation-pitch)*ease
    scale += (zoom-scale)*ease
    if (playing) {
      phase += dt*.00064
      offset *= Math.exp(-dt/420)
      amplitude = Math.min(2, waveHeight() + offset)
      elapsed += dt
      if (open && elapsed > 100) sync()
    }
    draw(yaw,pitch,amplitude,scale)
    return playing || Math.abs(azimuth-yaw)+Math.abs(elevation-pitch)+Math.abs(zoom-scale)>.0001
  })
  function sync() {
    elapsed = 0
    slider.value = amplitude.toFixed(2)
    value.value = slider.valueAsNumber.toFixed(2)
  }
  function motion(on: boolean) {
    offset = amplitude - waveHeight()
    playing = on
    play.setAttribute('aria-label',on ? 'Pause motion' : 'Play motion')
    play.querySelector('path')!.setAttribute('d',on ? 'M9 6v12m6-12v12' : 'M7 5l11 7-11 7Z')
    sync()
    loop.request()
  }
  play.onclick = () => motion(!playing)
  reduce.onchange = () => motion(!reduce.matches)
  slider.oninput = () => {
    amplitude = slider.valueAsNumber
    motion(false)
  }
  document.getElementById('restore')!.onclick = () => {
    azimuth=.56
    elevation=.43
    zoom=1
    phase=0
    amplitude=1.55
    motion(!reduce.matches)
  }
  function orbit(dx: number,dy: number) {
    azimuth -= dx*.008
    elevation = Math.min(1.55,Math.max(-1.55,elevation+dy*.007))
    loop.request()
  }
  function magnify(factor:number) {
    zoom = Math.max(.5,Math.min(3,zoom*factor))
    loop.request()
  }
  const touches = new Map<number,PointerEvent>()
  canvas.onpointerdown = e => {
    if (touches.size>=2) return
    canvas.setPointerCapture(e.pointerId)
    touches.set(e.pointerId,e)
  }
  canvas.onpointermove = e => {
    const last = touches.get(e.pointerId)
    if (!last) return
    if (touches.size===1) orbit(e.clientX-last.clientX,e.clientY-last.clientY)
    else if (open) touches.forEach(other => {
      if (other===last) return
      const d = Math.hypot(other.clientX-last.clientX,other.clientY-last.clientY)
      if (d>2) magnify(Math.hypot(other.clientX-e.clientX,other.clientY-e.clientY)/d)
    })
    touches.set(e.pointerId,e)
  }
  canvas.onlostpointercapture = canvas.onpointercancel = canvas.onpointerup = e => {
    touches.delete(e.pointerId)
  }
  canvas.onwheel = e => {
    if (!open) return
    e.preventDefault()
    magnify(Math.exp(-e.deltaY*.001))
  }
  canvas.onkeydown = e => {
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    orbit(e.key==='ArrowLeft'?-12:e.key==='ArrowRight'?12:0,e.key==='ArrowUp'?12:e.key==='ArrowDown'?-12:0)
  }
  function resize() {
    if (!canvas.clientWidth) return
    view.resize()
    loop.request()
  }
  new ResizeObserver(resize).observe(canvas)
  new IntersectionObserver(entries=>{
    active = entries[0].isIntersecting
    if (active) loop.request()
  }).observe(canvas)
  document.addEventListener('visibilitychange',loop.request)
  canvas.addEventListener('webglcontextlost', e => e.preventDefault())
  canvas.addEventListener('webglcontextrestored',()=>{
    draw = surface(view.gl)
    resize()
  })
  motion(playing)
  return (expanded:boolean) => {
    open = expanded
    sync()
    resize()
  }
}
