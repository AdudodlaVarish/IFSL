export function startLessonCarousel(section: HTMLElement) {
  const collection = section.querySelector<HTMLElement>('#lesson-options')!
  const slider = section.querySelector<HTMLInputElement>('.lesson-scroll')!
  const position = section.querySelector<HTMLElement>('.lesson-position')!
  const links = Array.from(collection.querySelectorAll<HTMLAnchorElement>('li a'))
  const last = links.length - 1
  if (last < 1) return
  slider.max = String(last)

  let active = -1
  const maxScroll = () => collection.scrollWidth - collection.clientWidth
  const offset = (index: number) => (index / last) * maxScroll()

  function sync() {
    const distance = maxScroll()
    if (distance <= 0) return
    const progress = Math.max(0, Math.min(last, last * collection.scrollLeft / distance))
    if (!collection.hasAttribute('data-scrubbing')) slider.value = String(progress)
    const index = Math.round(progress)
    if (index === active) return
    active = index
    position.textContent = `${active + 1} of ${links.length}`
    slider.setAttribute('aria-valuetext', `${links[active].querySelector('h3')!.textContent}, ${position.textContent}`)
    links.forEach((link, i) => { link.tabIndex = i === active ? 0 : -1 })
  }

  function goTo(index: number) {
    collection.scrollTo({ left: offset(Math.max(0, Math.min(last, index))) })
  }

  slider.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.button === 0) collection.dataset.scrubbing = ''
  })
  slider.addEventListener('input', () => {
    if (collection.hasAttribute('data-scrubbing')) {
      collection.scrollTo({ left: offset(slider.valueAsNumber), behavior: 'instant' })
    } else goTo(Math.round(slider.valueAsNumber))
  })
  function endScrub(event: PointerEvent) {
    if (!event.isPrimary || !collection.hasAttribute('data-scrubbing')) return
    delete collection.dataset.scrubbing
    goTo(Math.round(slider.valueAsNumber))
  }
  window.addEventListener('pointerup', endScrub)
  window.addEventListener('pointercancel', endScrub)
  slider.addEventListener('keydown', event => {
    let index: number
    switch (event.key) {
      case 'ArrowRight': case 'ArrowUp': index = active + 1; break
      case 'ArrowLeft': case 'ArrowDown': index = active - 1; break
      case 'Home': index = 0; break
      case 'End': index = last; break
      default: return
    }
    event.preventDefault()
    goTo(index)
  })
  collection.addEventListener('scroll', sync, { passive: true })
  new ResizeObserver(sync).observe(collection)
  sync()
  slider.hidden = false
}
