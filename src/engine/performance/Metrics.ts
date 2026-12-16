export class Metrics {
  private frames = 0
  private total = 0
  private peak = 0
  fps = 0
  ms = 0
  worst = 0
  record(dt: number) {
    if (!dt || dt > 500) {
      this.frames = this.total = this.peak = 0
      return false
    }
    this.total += dt
    this.frames++
    this.peak = Math.max(this.peak, dt)
    if (this.total < 250) return false
    this.ms = this.total / this.frames
    this.fps = 1000 / this.ms
    this.worst = this.peak
    this.frames = this.total = this.peak = 0
    return true
  }
}
