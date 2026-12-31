import { startLessonCarousel } from './ui/LessonCarousel.js'
import { startDeterminantPreview } from './ui/DeterminantPreview.js'
import { startDotProductLesson } from './modules/linear-transformations/DotProductLesson.js'
import { startPlayground } from './modules/linear-transformations/Playground.js'
import { startCurlLesson } from './modules/vector-calculus/CurlLesson.js'
import { startLineIntegralLesson } from './modules/vector-calculus/LineIntegralLesson.js'

const home = document.getElementById('home')!
const dotProduct = document.getElementById('dot-product')!
const playground = document.getElementById('determinant')!
const curl = document.getElementById('curl')!
const lineIntegrals = document.getElementById('line-integrals')!
let playgroundReady = false
let wakeDotProduct: (() => void) | undefined
let wakeCurl: (() => void) | undefined
let wakeLineIntegrals: (() => void) | undefined
function route() {
  const hash = location.hash.slice(1)
  let section = hash
  if (hash === 'determinant-3d') section = 'determinant'
  if (hash === 'surface') section = 'visualizations'
  if (section !== hash) history.replaceState(history.state, '', `#${section}`)
  const flat = section === 'determinant'
  const showDotProduct = section === 'dot-product'
  const showCurl = section === 'curl'
  const showLineIntegrals = section === 'line-integrals'
  home.hidden = flat || showDotProduct || showCurl || showLineIntegrals
  dotProduct.hidden = !showDotProduct
  playground.hidden = !flat
  curl.hidden = !showCurl
  lineIntegrals.hidden = !showLineIntegrals
  document.title = showDotProduct ? 'Dot Product | IFSL' : flat ? 'Determinant | IFSL' :
    showCurl ? 'Curl | IFSL' :
    showLineIntegrals ? 'Line Integrals | IFSL' : 'Intuition First, Solve Later'
  if (showDotProduct) {
    wakeDotProduct ??= startDotProductLesson(dotProduct)
    wakeDotProduct()
    return
  }
  if (showLineIntegrals) {
    wakeLineIntegrals ??= startLineIntegralLesson(lineIntegrals)
    wakeLineIntegrals()
    return
  }
  if (showCurl) {
    wakeCurl ??= startCurlLesson(curl)
    wakeCurl()
    return
  }
  if (flat) {
    if (!playgroundReady) startPlayground(playground)
    playgroundReady = true
    return
  }
  if (section) document.getElementById(section)?.scrollIntoView()
}
window.addEventListener('hashchange',route)
window.addEventListener('keydown',e=>{
  if (e.key==='Escape' && ['#dot-product', '#determinant', '#curl', '#line-integrals'].includes(location.hash)) location.hash='home'
})
startLessonCarousel(document.getElementById('visualizations')!)
startDeterminantPreview(document.getElementById('det-preview')!)
route()
