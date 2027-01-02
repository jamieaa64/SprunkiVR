// Common model and texture helpers adapted from the supplied HTML study.
import * as T from 'three'
const PI = Math.PI,
  TAU = 2 * PI,
  maxAniso = 4
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v),
  lerp = (a, b, t) => a + (b - a) * t,
  sst = (a, b, x) => {
    x = clamp((x - a) / (b - a), 0, 1)
    return x * x * (3 - 2 * x)
  }
const hash = (a, b = 0, c = 0) => {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
const rng = (s) => () => {
  s = (s + 0x6d2b79f5) | 0
  let t = Math.imul(s ^ (s >>> 15), 1 | s)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const noise = (x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    v = y - j,
    a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v)
  return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b)
}
const fbm = (x, y, o = 4) => {
  let s = 0,
    a = 0.5
  for (let k = 0; k < o; k++) {
    s += a * noise(x + k * 17.3, y + k * 9.1)
    x *= 2.03
    y *= 2.03
    a *= 0.5
  }
  return s / (1 - Math.pow(0.5, o))
}
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)

function tex(w, h, draw, { rep, srgb = true } = {}) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  if (srgb) t.colorSpace = T.SRGBColorSpace
  t.anisotropy = maxAniso
  if (rep) {
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.repeat.set(rep[0], rep[1])
  }
  return t
}
function merge(list) {
  let n = 0
  for (const g of list) n += g.attributes.position.count
  const p = new Float32Array(n * 3),
    nn = new Float32Array(n * 3),
    u = new Float32Array(n * 2),
    c = new Float32Array(n * 3).fill(1)
  let o = 0
  for (const g of list) {
    p.set(g.attributes.position.array, o * 3)
    nn.set(g.attributes.normal.array, o * 3)
    if (g.attributes.uv) u.set(g.attributes.uv.array, o * 2)
    if (g.attributes.color) c.set(g.attributes.color.array, o * 3)
    o += g.attributes.position.count
  }
  const r = new T.BufferGeometry()
  r.setAttribute('position', new T.BufferAttribute(p, 3))
  r.setAttribute('normal', new T.BufferAttribute(nn, 3))
  r.setAttribute('uv', new T.BufferAttribute(u, 2))
  r.setAttribute('color', new T.BufferAttribute(c, 3))
  return r
}
const box = (x, y, z) => new T.BoxGeometry(x, y, z),
  cyl = (a, b, h, s = 20, open = false) => new T.CylinderGeometry(a, b, h, s, 1, open),
  sph = (r, a = 16, b = 12) => new T.SphereGeometry(r, a, b),
  tor = (r, t, a = 8, b = 32, arc = TAU) => new T.TorusGeometry(r, t, a, b, arc)
export { PI, TAU, lerp, clamp, sst, rng, noise, hash, fbm, V, tex, merge, box, cyl, sph, tor }
