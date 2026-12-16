export class Picking {
  axis = -1
  column = -1
  private x = new Float64Array(3)
  private y = new Float64Array(3)
  private start = new Float64Array(3)
  private px = 0
  private py = 0

  hit(e: PointerEvent, m: Float32Array, w: number, h: number, b: Float64Array) {
    let radius = e.pointerType === 'touch' ? 32 : 23
    let best = -1
    for (let j=0; j<3; j++) {
      this.x[j] = m[4*j]*w/2
      this.y[j] = -m[4*j+1]*h/2
    }
    for (let i=0; i<9; i+=3) {
      let x = (1+m[12])*w/2, y = (1-m[13])*h/2
      for(let j=0; j<3; j++) {
        x += this.x[j]*b[i+j]
        y += this.y[j]*b[i+j]
      }
      const distance = Math.hypot(e.clientX-x,e.clientY-y)
      if (distance < radius) {
        best = i
        radius = distance
      }
    }
    return best
  }

  begin(e: PointerEvent, column: number, b: Float64Array) {
    this.column = column
    this.px = e.clientX
    this.py = e.clientY
    for (let j=0; j<3; j++) this.start[j] = b[column+j]
  }

  move(e: PointerEvent, b: Float64Array) {
    const dx = e.clientX-this.px, dy = e.clientY-this.py
    const x = this.x, y = this.y
    const scale2 = x[0]*x[0]+x[1]*x[1]+x[2]*x[2]
    for (let j=0; j<3; j++) {
      if (this.axis >= 0 && j !== this.axis) continue
      const divisor = this.axis < 0 ? scale2 : x[j]*x[j]+y[j]*y[j]
      if (divisor > 1) b[this.column+j] = this.start[j] + (dx*x[j]+dy*y[j])/divisor
    }
  }
}
