// Column-major throughout, including the shader upload.
export const presets: Record<string, number[]> = {
  Identity: [1,0,0, 0,1,0, 0,0,1],
  Stretch: [1.6,0,0, 0,1,0, 0,0,1],
  Shear: [1,0,0, 0.8,1,0, 0,0,1],
  Rotation: [0,1,0, -1,0,0, 0,0,1],
  Reflection: [-1,0,0, 0,1,0, 0,0,1],
  Singular: [1,0,0, 0,1,0, 0.4,0.5,0]
}

export class Transform {
  readonly target = new Float64Array(presets.Identity)
  readonly visible = this.target.slice()
  readonly gpu = new Float32Array(this.target)
  t = 1

  scrub(t: number) {
    this.t = t
    for (let i = 0; i < 9; i++) {
      this.gpu[i] = this.visible[i] = (1-t)*presets.Identity[i] + t*this.target[i]
    }
  }

  // Only call on actual movement. A tap must preserve the old endpoint.
  adopt() {
    this.target.set(this.visible)
    this.t = 1
  }

  get determinant() {
    const m = this.visible
    return m[0]*(m[4]*m[8]-m[5]*m[7]) - m[3]*(m[1]*m[8]-m[2]*m[7])
      + m[6]*(m[1]*m[5]-m[2]*m[4])
  }
}
