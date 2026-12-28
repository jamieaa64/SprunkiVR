import * as T from 'three'
import { bake, box, disk, group, vec } from './common'
import { ticketPress } from './rail-kit'
import type { inspection } from './rail-inspection.mjs'

export function ticketPaper() {
  const paper = new T.Group()
  box(paper, '#fff1cd', 0, 0, 0, 0.32, 0.165, 0.009)
  box(paper, '#087568', 0, 0.055, 0.005, 0.32, 0.037, 0.003)
  for (let i = 0; i < 5; i++) box(paper, '#87562c', 0.032, i * 0.03 - 0.062, 0.006, 0.004, 0.016, 0.003)
  for (let i = 0; i < 13; i++) box(paper, '#28274a', i * 0.011 - 0.136, -0.045, 0.006, i % 3 ? 0.004 : 0.008, 0.04, 0.003)
  for (const x of [-0.1, -0.028]) disk(paper, '#eb753d', x, 0.008, 0.006, 0.017, 0.005).rotation.x = Math.PI / 2
  box(paper, '#eb753d', -0.066, 0.008, 0.006, 0.07, 0.006, 0.004)
  return bake(paper)
}

export function ticketDesk(parent: T.Group, locate: (seat: number, p: T.Vector3) => boolean) {
  const root = group(parent), machine = group(root)
  ticketPress(machine)
  bake(machine)
  const ticket = ticketPaper()
  root.add(ticket)
  const tick = group(ticket, 0.096, -0.016, 0.01), cross = group(ticket, 0.096, -0.016, 0.01)
  box(tick, '#00825a', 0.012, 0, 0, 0.016, 0.079, 0.005).rotation.z = -0.69
  box(tick, '#00825a', -0.021, -0.015, 0, 0.016, 0.04, 0.005).rotation.z = 0.73
  for (const side of [-1, 1]) box(cross, '#d83242', 0, 0, 0, 0.017, 0.086, 0.005).rotation.z = side * 0.79
  const coins = [0, 1, 2].map(() => disk(root, '#ffc127', 0, 0, 0, 0.042, 0.012))
  const up = vec(0, 1), passenger = vec(), matrix = new T.Matrix4()
  const target = new T.Sphere(ticket.position, 0.15)
  let picked = -1, given = -1, start = 0, end = -10
  return {
    root,
    hit: (ray: T.Ray) => root.visible && ticket.visible && picked >= 0 && ray.intersectsSphere(target),
    finish(seat: number, time: number) { given = seat; end = time },
    place(duty: ReturnType<typeof inspection>, eye: T.Vector3, look: T.Vector3, fov: number,
      aspect: number, vr: boolean, time: number, reduced: boolean) {
      root.visible = true
      const h = vr ? 0.37 : 0.43 * Math.tan(fov * Math.PI / 360), w = vr ? 0.36 : h * aspect
      const size = Math.min(1, h * 1.22, w * 1.36)
      machine.position.set(w * 0.54, -h * 0.55, -0.43).applyMatrix4(matrix.lookAt(eye, look, up)).add(eye)
      machine.quaternion.setFromRotationMatrix(matrix)
      machine.rotateY(-0.36)
      machine.rotateX(-0.3)
      machine.scale.setScalar(size)
      if (picked !== duty.held) { picked = duty.held; start = time }
      const seat = picked >= 0 ? picked : given
      const age = time - end
      const visible = seat >= 0 && (picked >= 0 || age < 1.1) && locate(seat, passenger)
      const valid = duty.kind(seat) === 'valid'
      ticket.visible = visible && duty.kind(seat) !== 'missing' && (picked >= 0 || age < 0.35)
      if (ticket.visible) {
        const t = reduced ? Number(picked >= 0) : picked >= 0 ?
          T.MathUtils.smoothstep(time - start, 0, 0.31) : 1 - T.MathUtils.smoothstep(age, 0, 0.35)
        const scale = Math.min(1, w * 3.45, h * 3.5)
        ticket.scale.setScalar(1 + (scale - 1) * t)
        target.radius = 0.155 * ticket.scale.x
        ticket.position.set(0, -0.075 * h, -0.41).applyMatrix4(matrix).add(eye).lerp(passenger, 1 - t)
        ticket.quaternion.setFromRotationMatrix(matrix)
        ticket.rotateZ(-0.07)
        tick.visible = valid
        cross.visible = !valid
      }
      for (const [i, coin] of coins.entries()) {
        const t = (age - 0.14 - i * 0.12) / 0.64
        coin.visible = visible && picked < 0 && valid && t >= 0 && t < 1 && !reduced
        if (coin.visible) {
          coin.position.lerpVectors(machine.position, passenger, t)
          coin.position.y += Math.sin(t * Math.PI) * 0.29
          coin.rotation.set(Math.PI / 2, 0, t * 9)
        }
      }
    },
  }
}
