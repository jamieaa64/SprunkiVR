import test from 'node:test'
import assert from 'node:assert/strict'
import { relief } from '../src/arcade/rail-light.mjs'

test('station and enamel maps are deterministic and pack the correct material channels', () => {
  const stone = relief(true)
  const paint = relief(false)
  assert.deepEqual(paint.normalMap.image.data, relief(false).normalMap.image.data)
  assert.notDeepEqual(stone.normalMap.image.data, paint.normalMap.image.data)
  for (const { aoMap, roughnessMap, normalMap } of [stone, paint]) {
    assert.equal(aoMap, roughnessMap)
    assert.equal(normalMap.colorSpace, '')
    assert.equal(roughnessMap.colorSpace, '')
    const normal = normalMap.image.data, finish = roughnessMap.image.data
    let minimum = 255, maximum = 0, cavities = 0
    for (let i = 0; i < normal.length; i += 4) {
      const length = Math.hypot(normal[i] - 127.5, normal[i + 1] - 127.5, normal[i + 2] - 127.5)
      assert.ok(Math.abs(length / 127.5 - 1) < .008 && normal[i + 2] > 127)
      if (finish[i] < 225) cavities++
      minimum = Math.min(minimum, finish[i + 1])
      maximum = Math.max(maximum, finish[i + 1])
    }
    assert.ok(cavities > 0 && maximum - minimum > 64)
  }
})
