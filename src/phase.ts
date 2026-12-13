import * as T from 'three'

// Build a two-sided relief from the silhouette of each supplied costume. Depth
// grows towards the inside, so antennae remain narrow and heads have volume.
const cache = new Map<string, Promise<T.Mesh>>()
function costume(index: number, pose: number) {
  const url = './phase2/' + index + '-' + pose + '.svg'
  let pending = cache.get(url)
  if (!pending) {
    pending = load(url)
    cache.set(url, pending)
  }
  return pending
}
async function load(url: string) {
  const image = new Image()
  image.src = url
  await image.decode()
  const canvas = document.createElement('canvas')
  const n = 48,
    stride = n + 1,
    count = stride ** 2
  const size = (canvas.width = canvas.height = 384)
  const c = canvas.getContext('2d')!
  const scale = (size - 16) / Math.max(image.width, image.height)
  const w = image.width * scale,
    h = image.height * scale
  c.drawImage(image, (size - w) / 2, size - 8 - h, w, h)
  const data = c.getImageData(0, 0, size, size).data
  const depth = new Float32Array(count)
  for (let y = 1; y < n; y++)
    for (let x = 1; x < n; x++) {
      const pixel = 8 * x + 8 * y * size
      if (data[4 * pixel + 3] > 100) depth[x + y * stride] = n
    }
  // Two distance-transform passes starting at transparent pixels.
  for (const sign of [1, -1])
    for (let j = 0; j < count; j++) {
      const i = sign === 1 ? j : count - 1 - j
      if (depth[i])
        depth[i] = Math.min(
          depth[i],
          depth[i - sign] + 1,
          depth[i - sign * stride] + 1,
          depth[i - sign * (stride + 1)] + 1.414,
          depth[i - sign * n] + 1.414,
        )
    }
  const geo = new T.BufferGeometry()
  const positions: number[] = [],
    uv: number[] = [],
    faces: number[] = [],
    colors: number[] = []
  for (const side of [1, -1])
    for (let i = 0; i < count; i++) {
      const u = (i % stride) / n,
        v = Math.floor(i / stride) / n
      const d = Math.sqrt(depth[i] / n)
      positions.push(0.84 * (u - 0.5), 0.84 * (1 - v) - 0.017, side * d * 0.275)
      uv.push(u, 1 - v)
      const light = side === 1 ? 1.13 + d * 1.3 : 0.55
      colors.push(light, light, light)
      if (u === 1 || v === 1) continue
      const a = i + (side === 1 ? 0 : count),
        b = a + stride
      if (side === 1) faces.push(a, b, a + 1, a + 1, b, b + 1)
      else faces.push(a, a + 1, b, a + 1, b + 1, b)
    }
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(faces)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ map, alphaTest: 0.4, vertexColors: true, fog: false }),
  )
}

export function nightFigure(index: number, animated = true) {
  const root = new T.Group()
  const frames: T.Mesh[] = []
  for (const i of animated ? [0, 1, 2] : [0]) {
    void costume(index, i)
      .then((model) => {
        const mesh = model.clone()
        mesh.visible = i === 0
        frames[i] = mesh
        root.add(mesh)
      })
      .catch(() => console.warn('Phase 2 pose could not load', index, i))
  }
  function animate(seconds: number, energy: number) {
    const pick = seconds < 0 || energy < 0.06 ? 0 : 1 + (Math.floor(seconds * 5 + index) % 2)
    const frame = frames[pick] ?? frames[0]
    frames.forEach((m) => (m.visible = m === frame))
    root.rotation.z = Math.sin(seconds * 3 + index) * energy * 0.13
    root.position.y = energy * 0.048
    return !!frame
  }
  return { root, animate }
}
