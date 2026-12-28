import * as T from 'three'
import { bake, box, group } from './common'

// Open on the camera side so the phone view can pull right back.
// The shed stays still while the table and the train rotate together.
function buildShed(parent: T.Group) {
  const shed = group(parent)
  const steel = '#2a4967', trim = '#466d89', light = '#d7feff', yellow = '#ffbc51'
  box(shed, '#6689a0', 0, -0.86, 0, 104, 0.24, 104)
  for (const angle of [0, Math.PI / 2]) {
    const wall = group(shed)
    wall.rotation.y = -angle
    box(wall, steel, 0, 10, 13, 90, 22, 0.4)
    box(wall, trim, 0, 0.7, 12.72, 90, 2.9, 0.22)
    box(wall, yellow, 0, 1.84, 12.58, 90, 0.13, 0.1)
    for (let x = -40; x <= 40; x += 5) {
      box(wall, trim, x, 6.4, 12.38, 0.38, 14.3, 0.36)
      box(wall, '#18334d', x, 0.24, 12.32, 0.64, 1.94, 0.76)
      box(wall, yellow, x, 1, 12.32, 0.67, 0.22, 0.78)
      for (let r = 0; r < 3; r++) for (let j = 0; j < 3; j++)
        box(wall, ['#78c7e4', '#9ce5fa', light][r], x + 1 + j * 1.5, 3.3 + r * 1.5, 12.68, 1.36, 1.34, 0.12)
      box(wall, trim, x + 2.5, 7.78, 12.14, 5, 0.3, 1.36)
      box(wall, light, x + 2.5, 7.58, 11.74, 3.6, 0.12, 0.42)
    }
  }
  for (let i = 0; i < 48; i++) {
    const mark = group(shed)
    mark.rotation.y = i * Math.PI / 24
    box(mark, yellow, 0, -0.72, 5.95, 0.49, 0.02, 0.18)
    if (i % 6) continue
    for (const x of [-0.75, 0.75]) box(mark, steel, x, -0.685, 9.33, 0.14, 0.1, 6.24)
    for (let n = 0; n < 8; n++) box(mark, '#445b73', 0, -0.71, 6.4 + n * 0.8, 2.1, 0.04, 0.24)
  }
  return bake(shed)
}

export function engineShed(parent: T.Group, lead: T.Group) {
  let hall: T.Group | undefined
  // The preview borrows the selected model's geometry. The original materials
  // stay live for cab lamps, steam and the monitor, even behind the silhouette.
  const outline = group(parent)
  const shadow = new T.MeshBasicMaterial({ color: '#11243f', side: T.DoubleSide })
  let hidden = ''
  return {
    update(open: boolean, locked: string) {
      if (open) hall ??= buildShed(parent)
      if (hall) hall.visible = open
      outline.visible = !!locked
      if (locked !== hidden) {
        hidden = locked
        outline.clear()
        if (!locked) return
        lead.updateWorldMatrix(true, true)
        const inverse = lead.matrixWorld.clone().invert()
        lead.traverseVisible(mesh => {
          if (!(mesh instanceof T.Mesh)) return
          const part = new T.Mesh(mesh.geometry, shadow)
          part.matrixAutoUpdate = false
          part.matrix.multiplyMatrices(inverse, mesh.matrixWorld)
          outline.add(part)
        })
      }
      if (locked) {
        lead.visible = false
        outline.position.copy(lead.position)
        outline.quaternion.copy(lead.quaternion)
      }
    },
    close() {
      outline.clear()
      shadow.dispose()
    },
  }
}
