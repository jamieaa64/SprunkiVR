import { box, disk } from './common'
import { hull, ink, lamp, pane, sides, sill, stripe, vault, windowPane, type Body } from './rail-body'

// A small flat-fronted railcar with a plain rolled roof. Keep the same
// floor, door opening and aisle as the longer trains for through boarding.
export function valleyLocal(b: Body) {
  const { shell, glass, paint, lights, lead } = b
  const cream = '#fff2cd', roof = '#637789', rubber = '#27384b'
  hull(shell, ink, [-3.94, 0.92, 0.1, 0.35], [3.94, 0.92, 0.1, 0.35])
  vault(shell, roof, -4.08, 4.08, 1.075, 2.14, 0.23)
  box(shell, cream, 0, 2.093, 0, 2.08, 0.157, 8.04)
  sill(b, cream, 0.35, 1.03)
  stripe(paint, cream, 1.009, 0.572, 0.42)
  for (const s of sides) {
    for (const end of sides) {
      for (let i = 0; i < 3; i++) {
        const z = end * (1.218 + i * 1.108)
        const x = s * 0.982
        box(shell, cream, x, 1.525, z - end * 0.513, 0.112, 1.01, 0.115)
        for (const edge of sides) {
          box(shell, rubber, x, 1.525, z + edge * 0.46, 0.097, 1.01, 0.046)
          box(shell, rubber, x, 1.525 + edge * 0.479, z, 0.097, 0.053, 0.874)
        }
        const window = windowPane(glass, pane, s * 1.012, 1.525, z, 0.91, 0.94)
        window.rotation.y = s * Math.PI / 2
      }
      box(shell, cream, s * 0.977, 1.515, end * 3.947, 0.124, 1.02, 0.132)
    }
    box(shell, rubber, s * 1.003, 0.304, 0, 0.206, 0.106, 1.36)
    box(shell, roof, s * 0.67, 0.041, 0, 0.44, 0.31, 2.81)
  }
  if (!lead) return
  box(shell, cream, 0, 0.713, -3.982, 2.024, 0.721, 0.133)
  box(paint, cream, 0, 0.572, -4.059, 2.026, 0.42, 0.04)
  box(shell, rubber, 0, 0.243, -4.048, 2.045, 0.166, 0.213)
  box(shell, ink, 0, 0.176, -4.192, 0.38, 0.202, 0.21)
  // A wide, continuous windscreen gives a clear view of the stopping guide.
  windowPane(glass, pane, 0, 1.54, -4.009, 1.9, 0.99).rotation.y = Math.PI
  for (const s of sides) {
    box(shell, cream, s * 0.965, 1.54, -3.991, 0.115, 1.035, 0.139)
    box(shell, rubber, s * 0.886, 1.54, -4.016, 0.052, 1, 0.085)
    box(shell, rubber, 0, 1.54 + s * 0.47, -4.029, 1.8, 0.067, 0.073)
    disk(shell, ink, s * 0.678, 0.764, -4.072, 0.176, 0.1).rotation.x = Math.PI / 2
    disk(shell, roof, s * 0.678, 0.764, -4.13, 0.133, 0.025).rotation.x = Math.PI / 2
    disk(lights, lamp, s * 0.678, 0.764, -4.152, 0.114, 0.024).rotation.x = Math.PI / 2
  }
  for (let i = 0; i < 3; i++) box(shell, rubber, 0, 0.55 + i * 0.076, -4.092, 0.64, 0.039, 0.026)
}
