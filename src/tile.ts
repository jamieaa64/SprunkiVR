import * as T from 'three'
import { shape } from './meadow'

// A thick, bevelled tile with rounded corners that can be viewed from any angle.
const outline = new T.Shape()
outline.moveTo(-0.16, -0.25)
outline.lineTo(0.16, -0.25)
outline.quadraticCurveTo(0.25, -0.25, 0.25, -0.16)
outline.lineTo(0.25, 0.16)
outline.quadraticCurveTo(0.25, 0.25, 0.16, 0.25)
outline.lineTo(-0.16, 0.25)
outline.quadraticCurveTo(-0.25, 0.25, -0.25, 0.16)
outline.lineTo(-0.25, -0.16)
outline.quadraticCurveTo(-0.25, -0.25, -0.16, -0.25)
const shell = new T.ExtrudeGeometry(outline, {
  depth: 0.08,
  bevelThickness: 0.015,
  bevelSize: 0.012,
  bevelSegments: 4,
  curveSegments: 8,
}).center()
const front = new T.PlaneGeometry(0.5, 0.5)

function icon(index: number, variant: string, local: boolean) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')!
  // The standalone synth bank has instrument symbols even without a Scratch extraction.
  ctx.font = 'bold 285px sans-serif'
  ctx.fillStyle = variant === 'c' ? '#879394' : '#23223a'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(['♩', '♫', '♪'][index], 256, 270)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  if (local) {
    const image = new Image()
    image.onload = () => {
      ctx.clearRect(0, 0, 512, 512)
      ctx.drawImage(image, 0, 0, 512, 512)
      texture.needsUpdate = true
    }
    image.src = './band/' + index + '-' + variant + '.svg'
  }
  return new T.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false })
}

export function makeTile(root: T.Group, bench: T.Group, index: number, local: boolean, color: string) {
  const ready = icon(index, 'a', local)
  const held = icon(index, 'b', local)
  function block(parent: T.Group, paint: string, material: T.Material) {
    const group = new T.Group()
    parent.add(group)
    shape(group, '#262438', 0, -0.012, -0.022, 1.055, 1.055, 1, shell)
    shape(group, paint, 0, 0, 0, 1, 1, 1, shell)
    const face = new T.Mesh(front, material)
    face.position.z = 0.056
    group.add(face)
    return { group, face }
  }
  const { group, face } = block(root, color, ready)
  // A quiet copy stays on the pad while the corresponding voice is in use.
  const spent = block(bench, '#e0eae2', icon(index, 'c', local)).group
  spent.rotation.x = -0.78
  spent.position.y = 0.18
  spent.scale.setScalar(0.69)
  spent.visible = false

  function update(active: boolean, dragging: boolean, focus: boolean, progress: number) {
    spent.visible = active
    group.visible = !active || progress < 0.36
    if (!group.visible) return
    face.material = dragging ? held : ready
    const lift = dragging ? 0 : focus ? 0.038 : 0
    group.position.y = 0.28 + lift
    group.rotation.x = dragging ? -0.22 : -0.33
    group.rotation.z = dragging ? -0.095 : 0
    const size = active ? Math.max(0, 1 - progress / 0.36) : 1 + 0.19 * (1 - progress)
    group.scale.setScalar(size * (dragging ? 0.86 : focus ? 1.045 : 1))
  }
  return update
}
