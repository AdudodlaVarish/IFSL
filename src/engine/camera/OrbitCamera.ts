// Azimuth, elevation, logarithmic scale, horizontal and vertical screen offsets.
export class OrbitCamera {
  readonly matrix = new Float32Array(16)
  private target = new Float64Array([2.28, 0.53, 0, 0, 0])
  private current = this.target.slice()

  stop() { this.target.set(this.current) }

  reset() {
    this.target.fill(0)
    this.target[0] = 2.28
    this.target[1] = 0.53
  }

  orbit(dx: number, dy: number) {
    this.target[0] -= dx * 0.008
    this.target[1] = Math.max(-1.57, Math.min(1.57, this.target[1] + dy * 0.008))
  }

  pan(dx: number, dy: number) {
    this.target[3] += dx
    this.target[4] += dy
  }

  zoom(logRatio: number) {
    this.target[2] = Math.min(2, Math.max(-2, this.target[2] + logRatio))
  }

  update(ms: number, width: number, height: number) {
    const v = this.current
    const follow = -Math.expm1(-(ms || 8) / 48)
    let moving = false
    for (let i = 0; i < v.length; i++) {
      const delta = this.target[i] - v[i]
      if (Math.abs(delta) < (i < 3 ? 0.00001 : 0.01)) v[i] = this.target[i]
      else {
        v[i] += delta * follow
        moving = true
      }
    }
    const scale = Math.min(width * (width < height ? 0.74 : 0.50), height * 0.50) * Math.exp(v[2])
    const x = scale / width, y = scale / height
    const c = Math.cos(v[0]), s = Math.sin(v[0])
    const u = Math.cos(v[1]), t = Math.sin(v[1])
    const m = this.matrix
    m[0] = c*x
    m[1] = -s*t*y
    m[2] = -s*u/100
    m[4] = s*x
    m[5] = c*t*y
    m[6] = c*u/100
    m[9] = u*y
    m[10] = -t/100
    m[12] = 2*v[3]/width
    m[13] = -2*v[4]/height
    m[15] = 1
    return moving
  }
}



