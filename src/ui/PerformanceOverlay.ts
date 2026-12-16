import type { Metrics } from '../engine/performance/Metrics.js'

export class PerformanceOverlay {
  private button = document.querySelector<HTMLButtonElement>('#fps')!
  constructor() {
    this.button.onclick = () => {
      const open = this.button.getAttribute('aria-pressed') !== 'true'
      this.button.setAttribute('aria-pressed', String(open))
      this.button.textContent = open ? 'Move camera to sample' : 'FPS'
    }
  }
  show(m: Metrics) {
    if (this.button.getAttribute('aria-pressed') === 'true') {
      this.button.textContent = m.fps.toFixed(0) + ' fps · ' + m.ms.toFixed(1) +
        ' ms · peak ' + m.worst.toFixed(1) + ' ms'
    }
  }
}
