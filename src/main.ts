import { startSurface } from './modules/surface/Interaction.js'
import { startLessonCarousel } from './ui/LessonCarousel.js'
import { startDeterminantPreview } from './ui/DeterminantPreview.js'
import { startPlayground } from './modules/linear-transformations/Playground.js'
import { startCurlLesson } from './modules/vector-calculus/CurlLesson.js'
import { startLineIntegralLesson } from './modules/vector-calculus/LineIntegralLesson.js'

const home = document.getElementById('home')!
const playground = document.getElementById('determinant')!
const surface = document.getElementById('surface')!
const wave = document.getElementById('wave')!
const curl = document.getElementById('curl')!
const lineIntegrals = document.getElementById('line-integrals')!
let playgroundReady = false
let surfaceReady = false
let wakeCurl: (() => void) | undefined
let wakeLineIntegrals: (() => void) | undefined
function route() {
  let section = location.hash.slice(1)
  if (section === 'determinant-3d') {
    section = 'determinant'
    history.replaceState(history.state, '', '#determinant')
  }
  const flat = section === 'determinant'
  const showSurface = section === 'surface'
  const showCurl = section === 'curl'
  const showLineIntegrals = section === 'line-integrals'
  home.hidden = flat || showSurface || showCurl || showLineIntegrals
  playground.hidden = !flat
  surface.hidden = !showSurface
  curl.hidden = !showCurl
  lineIntegrals.hidden = !showLineIntegrals
  document.title = flat ? 'Determinant | IFSL' :
    showSurface ? 'Sine surface | IFSL' : showCurl ? 'Curl | IFSL' :
    showLineIntegrals ? 'Line Integrals | IFSL' : 'Intuition First, Solve Later'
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
  if (showSurface) {
    if (!surfaceReady) startSurface()
    surfaceReady = true
    wave.focus({preventScroll:true})
  } else if (section) document.getElementById(section)?.scrollIntoView()
}
window.addEventListener('hashchange',route)
window.addEventListener('keydown',e=>{
  if (e.key==='Escape' && ['#surface', '#determinant', '#curl', '#line-integrals'].includes(location.hash)) location.hash='home'
})
startLessonCarousel(document.getElementById('visualizations')!)
startDeterminantPreview(document.getElementById('det-preview')!)
route()
