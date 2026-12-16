export class AdaptiveQuality {
  private slow = 0
  private fast = 0

  // Evaluate quarter-second windows. Require sustained headroom before raising resolution.
  sample(ms: number, cap: number) {
    this.slow = ms > 18 ? this.slow + 1 : 0
    this.fast = ms < 17 ? this.fast + 1 : 0
    if (this.slow >= 2) {
      this.slow = 0
      return Math.max(1, cap - 0.5)
    }
    if (this.fast >= 12) {
      this.fast = 0
      return Math.min(2, cap + 0.5)
    }
    return cap
  }
}
