export function startLessonCarousel(section: HTMLElement) {
  const collection = section.querySelector<HTMLElement>('#lesson-options')!
  const controls = section.querySelector<HTMLElement>('.lesson-controls')!
  const position = controls.querySelector<HTMLElement>('.lesson-position')!
  const [previous, next] = controls.querySelectorAll<HTMLButtonElement>('button')
  const slides = Array.from(collection.querySelectorAll('li'))
  if (slides.length < 2) return

  let active = -1
  function sync() {
    const step = slides[1].offsetLeft - slides[0].offsetLeft
    if (step <= 0) return
    const index = Math.max(0, Math.min(slides.length - 1, Math.round(collection.scrollLeft / step)))
    if (index === active) return
    active = index
    previous.setAttribute('aria-disabled', String(active === 0))
    next.setAttribute('aria-disabled', String(active === slides.length - 1))
    position.textContent = `${active + 1} of ${slides.length}`
    slides.forEach((slide, i) => { slide.querySelector('a')!.tabIndex = i === active ? 0 : -1 })
  }

  function move(step: number) {
    const slide = slides[active + step]
    if (slide) collection.scrollTo({ left: slide.offsetLeft })
  }

  previous.addEventListener('click', () => move(-1))
  next.addEventListener('click', () => move(1))
  collection.addEventListener('scroll', sync, { passive: true })
  new ResizeObserver(sync).observe(collection)
  sync()
  controls.hidden = false
}
