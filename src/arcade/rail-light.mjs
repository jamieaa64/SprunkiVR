import * as T from 'three'
import { rng } from './rail-study.mjs'

// A repeating height field feeds three matching maps. The hollows are
// duller than the high spots. Both textures use linear (data) channels.
export function relief(stone) {
  const size = 256
  const random = rng(stone ? 491 : 821)
  const heights = new Float32Array(size * size)
  const index = (x, y) => ((x + size) % size) + size * ((y + size) % size)
  for (let width = 4; width <= size; width *= 2) {
    const rows = stone ? width : Math.min(size, width * 4)
    const values = Float32Array.from({ length: width * rows }, () => random() - .5)
    const sample = (i, j) => values[i % width + width * (j % rows)]
    const gain = .34 * (4 / width) ** (stone ? .24 : .35)
    for (let y = 0; y < size; y++) {
      const v = y * rows / size, j = Math.floor(v), b = v - j
      for (let x = 0; x < size; x++) {
        const u = x * width / size, i = Math.floor(u), a = u - i
        const top = sample(i, j) * (1 - a) + sample(i + 1, j) * a
        const bottom = sample(i, j + 1) * (1 - a) + sample(i + 1, j + 1) * a
        heights[index(x, y)] += gain * (top + (bottom - top) * b)
      }
    }
  }
  const normals = new Uint8Array(size * size * 4)
  const finish = new Uint8Array(normals.length)
  const byte = v => Math.round(255 * Math.max(0, Math.min(1, v)))
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = index(x, y), h = heights[i]
    const left = heights[index(x - 1, y)], right = heights[index(x + 1, y)]
    const up = heights[index(x, y - 1)], down = heights[index(x, y + 1)]
    const dx = (left - right) * 3, dy = (up - down) * 3
    const length = Math.sqrt(1 + dx * dx + dy * dy)
    normals[4 * i] = byte(.5 + .5 * dx / length)
    normals[4 * i + 1] = byte(.5 + .5 * dy / length)
    normals[4 * i + 2] = byte(.5 + .5 / length)
    const cavity = Math.max(0, (left + right + up + down) * .25 - h)
    finish[4 * i] = byte(1 - cavity * 4 + Math.min(0, h) * .29)
    finish[4 * i + 1] = byte(.78 - h * .74 + cavity)
    normals[4 * i + 3] = finish[4 * i + 3] = 255
  }
  function map(data) {
    const texture = new T.DataTexture(data, size, size)
    texture.wrapS = texture.wrapT = T.RepeatWrapping
    texture.anisotropy = 4
    texture.generateMipmaps = true
    texture.minFilter = T.LinearMipmapLinearFilter
    texture.magFilter = T.LinearFilter
    texture.needsUpdate = true
    return texture
  }
  const combined = map(finish)
  return { normalMap: map(normals), roughnessMap: combined, aoMap: combined }
}

// Local contrast in linear light. A cool fill retains shadow detail, with
// a warmer shoulder for sunlit highlights. Leave signs, HUD and lamps alone.
export const grade = `
  float railLuma=dot(outgoingLight,vec3(.2126,.7152,.0722));
  vec3 railTone=mix(vec3(.88,.94,1.02),vec3(1.065,1.01,.93),smoothstep(.045,.62,railLuma));
  outgoingLight=max(vec3(0.),mix(vec3(railLuma),outgoingLight,1.055)*railTone+vec3(.002,.003,.006));
  vec3 peak=max(outgoingLight-.72,0.);
  outgoingLight-=peak*peak/(peak+.42)*.66;
`
