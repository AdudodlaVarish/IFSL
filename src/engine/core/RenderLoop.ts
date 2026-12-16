export class RenderLoop {
  private pending = 0
  private last = 0
  constructor(private draw: (milliseconds: number) => boolean) {}

  request = () => {
    if (!this.pending) this.pending = requestAnimationFrame(this.frame)
  }

  private frame = (now: number) => {
    this.pending = 0
    const elapsed = this.last ? now - this.last : 0
    this.last = now
    if (this.draw(elapsed)) this.request()
    else this.last = 0
  }
}
