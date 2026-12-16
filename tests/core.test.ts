import { expect, test } from 'vitest'
import { OrbitCamera } from '../src/engine/camera/OrbitCamera'
import { AdaptiveQuality } from '../src/engine/performance/AdaptiveQuality'
import { Metrics } from '../src/engine/performance/Metrics'

test('orbit and zoom settle and reset to the original projection', () => {
  const camera = new OrbitCamera()
  function settle() {
    for (let i = 0; i < 120; i++) if (!camera.update(16, 390, 740)) return
    throw Error('camera still moving')
  }
  settle()
  const initial = camera.matrix.slice()
  camera.orbit(70, 20)
  camera.pan(20, 30)
  camera.zoom(1)
  settle()
  expect(camera.matrix).not.toEqual(initial)
  camera.reset()
  settle()
  expect(camera.matrix).toEqual(initial)
})

test('one slow sample does not reduce resolution', () => {
  const q = new AdaptiveQuality()
  expect(q.sample(25,2)).toBe(2)
  expect(q.sample(25,2)).toBe(1.5)
  for (let i=0; i<11; i++) expect(q.sample(16,1.5)).toBe(1.5)
  expect(q.sample(16,1.5)).toBe(2)
})

test('exclude idle time from frame timing', () => {
  const m = new Metrics()
  m.record(1000)
  for (let i=0; i<25; i++) m.record(10)
  expect(m.fps).toBe(100)
  expect(m.worst).toBe(10)
})
