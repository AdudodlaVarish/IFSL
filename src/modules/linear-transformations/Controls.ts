import type { Transform } from './Transform.js'
import type { Picking } from '../../engine/input/Picking.js'

export function controls(model: Transform, presets: Record<string, number[]>, pick: Picking,
  request: () => void, reset: () => void) {
  const el = (id: string) => document.getElementById(id)!
  const slider = el('amount') as HTMLInputElement
  const menu = el('presets') as HTMLSelectElement
  const inputs: HTMLInputElement[] = []
  for (const name of Object.keys(presets)) menu.add(new Option(name,name))
  const custom = new Option('Custom','Custom')
  custom.disabled = true
  menu.add(custom)
  function number(n: number) {
    if (!n) return '0.00'
    return Math.abs(n)<.005 || Math.abs(n)>=10000 ? n.toExponential(2) : n.toFixed(2)
  }
  let goal = model.t
  let lastReadout = 0
  function readout() {
    const d = model.determinant
    el('det').textContent = number(d)
    el('vol').textContent = number(Math.abs(d))
    el('orientation').textContent = d === 0 ? 'Singular · zero volume' :
      d < 0 ? 'Orientation reversed' : 'Orientation preserved'
    el('orientation').style.color = d === 0 ? 'var(--gold)' : d < 0 ? 'var(--coral)' : 'var(--cyan)'
  }
  function progress() {
    slider.style.setProperty('--progress', slider.value+'%')
    el('pct').textContent = slider.value+'%'
    request()
  }
  function refresh() {
    goal = model.t
    readout()
    slider.value = String(Math.round(goal*100))
    progress()
  }
  function sync() {
    for (let i=0; i<9; i++) inputs[i].value = String(+model.target[i].toPrecision(6))
    refresh()
  }
  for (let row=0; row<3; row++) for (let col=0; col<3; col++) {
    const input = document.createElement('input')
    const i = col*3+row
    input.type = 'number'
    input.step = 'any'
    input.setAttribute('aria-label', 'Row '+(row+1)+' column '+(col+1))
    input.oninput = () => {
      const value = input.valueAsNumber
      if (!Number.isFinite(value) || Math.abs(value)>1e10) return
      model.target[i] = value
      menu.value = 'Custom'
      model.scrub(model.t)
      refresh()
    }
    input.onblur = sync
    inputs[i] = input
    el('cells').append(input)
  }
  function preset() {
    model.target.set(presets[menu.value])
    model.scrub(1)
    sync()
  }
  menu.onchange = preset
  slider.oninput = () => {
    goal = slider.valueAsNumber/100
    progress()
  }
  el('reset').onclick = () => {
    menu.value = 'Identity'
    preset()
    reset()
    lock(-1)
  }
  const locks = el('locks').querySelectorAll('button')
  function lock(axis: number) {
    pick.axis = axis
    el('matrix').lastChild!.textContent = axis < 0 ? 'Matrix' : 'Matrix · ' + 'XYZ'[axis]
    locks.forEach((b,i) => b.setAttribute('aria-pressed',String(i===axis+1)))
  }
  locks.forEach((b,i) => b.onclick = () => lock(i-1))
  function edit(open: boolean) {
    if (open) sync()
    el('editor').hidden = !open
    el('hint').hidden = open
    el('matrix').setAttribute('aria-expanded',String(open))
  }
  el('matrix').onclick = () => edit(!!el('editor').hidden)
  el('close').onclick = () => edit(false)
  el('toggle').onclick = () => {
    edit(false)
    const body = el('dockbody')
    body.hidden = !body.hidden
    el('hint').hidden = body.hidden
    el('toggle').setAttribute('aria-expanded',String(!body.hidden))
  }
  el('full').hidden = !document.fullscreenEnabled
  el('full').onclick = () => document.fullscreenElement ?
    document.exitFullscreen() : document.documentElement.requestFullscreen()
  sync()
  return {
    changed() {
      menu.value = 'Custom'
      if (el('editor').hidden) refresh()
      else sync()
    },
    tick(dt: number) {
      if (model.t === goal) return false
      const residual = (model.t-goal)*Math.exp(-(dt || 8)/26)
      model.scrub(Math.abs(residual)<0.001 ? goal : goal+residual)
      lastReadout += dt
      if (lastReadout >= 50 || model.t === goal) {
        readout()
        lastReadout = 0
      }
      return model.t !== goal
    }
  }
}



