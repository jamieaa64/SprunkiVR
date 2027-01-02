import { elevation as railLevel } from './rail-shore.mjs'
import * as T from 'three'
import { clamp, vec } from './common'
import { fly, orbit, type explorer } from './rail-explore'
import { depotScale } from './rail-car'
import { branchX, skyX, outingX, type service } from './valley.mjs'
import { depth, footplatePose, level, rear, saloonZ, spacing, seats, type startWalk } from './rail-walk.mjs'
import type { passengerService } from './rail-timetable.mjs'
import type { blinkers } from './train-comfort'

export const views = ['Seat', 'Window', 'Chase', 'Orbit', 'Aerial', 'Trackside', 'Platform', 'Fly', 'Rear']
const up = vec(0, 1, 0)

type View = {
  aspect: number; vr: boolean; yaw: number; pitch: number; explore: ReturnType<typeof explorer>['state']; view: number
  mode: 'walk' | 'drive' | 'seat'; walker: ReturnType<typeof startWalk>; seat: number; paired: boolean
  trip: ReturnType<typeof service>; ride?: ReturnType<typeof passengerService>
  vehicles: T.Group[]; count: number; coach: number; mainline: boolean; detailed: boolean; locomotive: boolean
  corridor: boolean; reserved: boolean; hall: boolean; sky: boolean; underground: boolean
  forward: (distance: number) => number; headingAt: (distance: number) => number
  comfort: boolean; frame: number; display: T.Object3D
}

// Reuse the same eye and target for rendering and picking. XR applies the
// player's head pose on top of this base transform.
export function railCamera(tablet: T.Object3D, shade: ReturnType<typeof blinkers>) {
  const eye = vec(), look = vec(), offset = vec(), direction = vec()
  const state = { trackside: 0, cut: true, aspect: 1, fov: 76 }
  let previousYaw = 0
  return {
    eye, look, state,
    depot(aspect: number, vr: boolean, design: string, spin: number, interior?: T.Group, zoom = 1) {
      // The same carriage is placed on the turntable, without moving the service.
      if (interior) {
        eye.set(0, 1.45, -0.15).applyAxisAngle(up, spin).add(interior.position)
        look.set(0, vr ? 1.45 : 1.1, 2.2).applyAxisAngle(up, spin).add(interior.position)
        return { eye, look, fov: aspect < 1 ? 95 : 69, ride: true, train: true }
      }
      const short = !vr && innerHeight < 500
      const distance = (vr ? 10 : Math.max(short ? 18 : 14.4, 14.6 / aspect) * zoom) * depotScale(design)
      const elevation = vr ? 0.21 : 0.29
      look.set(0, vr ? 1.1 : short ? 0.12 : 0.32, 0)
      eye.setFromSphericalCoords(distance, Math.PI / 2 - elevation, design === 'electric' ? 2.49 : 2.18).add(look)
      if (vr) look.y = eye.y
      return { eye, look, fov: 47, ride: true, train: true }
    },
    place(options: View) {
      const { aspect, vr, yaw: angle, pitch, explore, view, mode, walker, seat, paired, trip, ride,
        vehicles, count, coach, locomotive, corridor, reserved, hall, sky, underground, forward,
        headingAt, comfort, frame, display } = options
      const tilt = vr ? 0 : pitch
      const long = options.detailed && count > 3
      let fov = 76
      const anchor = vehicles[Math.min(count - 1, view === fly ? 0 : view === 8 ? count - 1 : view >= 2 && view <= 4 ? 1 : coach)]
      let rotation = view === 5 || (vr && view >= 2) ? (ride ? Math.PI : 0) : anchor.rotation.y
      offset.copy(anchor.position)
      if (corridor) {
        rotation = 0
        offset.set(0, 0, 0)
        eye.set(walker.x, 1.55, walker.z)
        look.copy(eye).add(direction.set(Math.sin(angle), -Math.tan(tilt), -Math.cos(angle)))
        fov = aspect < 1 ? 96 : 77
      } else if (reserved) {
        // Clear the queue and look along the incoming track. The viewpoint
        // stays fixed while the train approaches, including in WebXR.
        rotation = 0
        offset.set(0, 0, 0)
        eye.set((sky ? -3.8 : -3) - 2.13, 1.53, rear + 4.68)
        look.copy(eye).add(direction.set(0.38, vr ? 0 : -0.13, -1))
        fov = aspect < 1 ? 93 : 74
      } else if (!view || view === 1) {
        let dir = angle, down = tilt
        if (view === 1 && mode === 'drive' && options.detailed) {
          // Lean out beside the spectacle plate to see along the boiler.
          eye.set(-1.27, 1.87, -1.88)
          dir += 0.04
          down += 0.16
          fov = 77
        } else if (view === 1) {
          eye.set(0.73, 1.34, -0.47)
          dir += 2.21
          down += 0.22
        } else if (mode === 'walk') {
          // Follow the continuous centreline through the flexible gangways.
          if (ride) {
            const s = ride.platform.distance - rear + walker.z
            const track = (n: number) => sky ? skyX(n) : ride!.platform.split ? branchX(n, -1) : outingX(trip.line, n)
            offset.set(track(s) - (sky ? 3.8 : 3), railLevel(ride.platform, s), rear - walker.z)
            rotation = Math.PI - Math.atan2(track(s + 1) - track(s - 1), 2)
          } else {
            const localZ = options.detailed && walker.x <= 0.73 ? Math.max(-0.39, walker.z) : walker.z
            const z = long ? saloonZ(localZ) : localZ
            const s = (trip.detached ? 0 : trip.distance) - z
            offset.set(forward(s), railLevel(trip, s), z)
            rotation = headingAt(s)
          }
          const rise = hall ? depth * (Number(underground) - level(walker.z)) : 0
          if (options.detailed && walker.z < 5 && walker.x <= 0.73) {
            const at = footplatePose(walker.x, walker.z)
            eye.set(at.x, 1.42 + at.rise, 0)
          } else eye.set(walker.x, 1.42 + rise, 0)
          fov = clamp(2 * Math.atan(0.59 / aspect) * 180 / Math.PI, 76, 111)
        } else if (mode === 'drive') {
          if (options.detailed) {
            eye.set(-0.64, 1.74, -0.48)
            dir += 0.34
            down += 0.14
            fov = clamp(2 * Math.atan(0.91 / aspect) * 180 / Math.PI, 73, 108)
          } else if (options.mainline) {
            eye.set(-0.43, 2.04, -2.55)
            dir += 0.08
            down += 0.50
            fov = clamp(2 * Math.atan(0.87 / aspect) * 180 / Math.PI, 91, 121)
          } else {
            const raised = locomotive
            eye.set(raised ? -0.12 : 0, raised ? 1.62 : 1.45, -2.57)
            down += raised ? 0.37 : 0.25
            fov = clamp(2 * Math.atan((raised ? 0.8 : 0.73) / aspect) * 180 / Math.PI, 75, 121)
          }
        } else {
          eye.set(seats[seat].x, 1.23, seats[seat].z * anchor.scale.z)
          dir += (seat ? -1 : 1) * (paired ? 1.93 : 2.5)
          if (paired && !vr) down += 0.15
          fov = 85
        }
        look.set(Math.sin(dir), -Math.tan(down), -Math.cos(dir)).add(eye)
      } else if (view === fly) {
        eye.copy(explore.position)
        look.copy(eye).add(direction.set(Math.sin(angle), -Math.tan(tilt), -Math.cos(angle)))
        fov = aspect < 1 ? 94 : 72
      } else {
        look.set(0, 1.03, 0)
        if (view === 2) {
          eye.set(3.2, 5.6, 19)
          if (count > 3) {
            // Sit just beyond the tender, keeping the locomotive in view.
            eye.set(4.4, 4.7, 6)
            look.z = -11
          }
        } else if (view === 4) eye.set(11, 23, 13)
        else if (view === 6) {
          const portrait = clamp((1.35 - aspect) / 0.9, 0, 1)
          look.set(1.65, 0.93, 0.46)
          eye.set(5.9, 3.24 + 3.2 * portrait, -2.91 - portrait)
          fov = 68 + 33 * portrait
        } else if (view === 8) {
          eye.set(3.2, 7.1, 15)
          look.z = -10
        } else if (view === orbit) {
          const { along, radius, height } = explore
          const index = clamp(Math.floor(along / spacing), 0, count - 1)
          const car = vehicles[index], next = vehicles[index + 1]
          // Interpolate the two moving cars, including the short tender
          // before the first full-length coach. Extrapolate over each end.
          offset.copy(car.position)
          let heading = car.rotation.y
          if (along >= 0 && index < count - 1) {
            const t = along / spacing - index
            const fraction = long && !index ? saloonZ(along) / saloonZ(spacing) : t
            offset.lerp(next.position, fraction)
            heading += fraction * Math.atan2(Math.sin(next.rotation.y - heading), Math.cos(next.rotation.y - heading))
          } else {
            offset.add(direction.set(0, 0, (along - index * spacing) * car.scale.z).applyAxisAngle(up, heading))
          }
          if (!vr) rotation = heading
          const portrait = clamp((1.35 - aspect) / 0.9, 0, 1)
          look.y = height
          eye.set((ride ? 1 : -1) * (0.77 - 0.39 * portrait), 0.39 + 0.11 * portrait, -0.64 - 0.27 * portrait)
          if (options.detailed) eye.set(-0.51, 0.116, -0.85)
          eye.setLength(radius * (options.detailed ? 0.89 + portrait * 0.56 : 1)).add(look)
          if (options.detailed) fov = 39 + 35 * portrait
          // Widen the lens for close work in the cab and under the buffers.
          fov += (82 - fov) * (1 - T.MathUtils.smoothstep(radius, 0.55, 4))
        } else {
          if (ride) {
            const travel = ride.train.travel
            if (travel - state.trackside > 14 || state.trackside - travel > 22) state.trackside = travel + 22
            eye.set(4.2, 1.63, travel - state.trackside)
          } else {
            if (trip.distance - state.trackside - anchor.position.z > 14) state.trackside = trip.distance + 22
            eye.set(forward(state.trackside) + 4.2 - anchor.position.x, 1.63 + railLevel(trip, state.trackside) - anchor.position.y, trip.distance - state.trackside - anchor.position.z)
          }
        }
        direction.copy(eye).sub(look)
        const bearing = Math.atan2(direction.x, direction.z) + angle
        const elevation = clamp(Math.asin(direction.y / direction.length()) + tilt, view === orbit ? -1.42 : 0.02, 1.52)
        eye.setFromSphericalCoords(direction.length(), Math.PI / 2 - elevation, bearing).add(look)
        if (view === orbit) eye.y = Math.max(-0.12, eye.y)
      }
      eye.applyAxisAngle(up, rotation).add(offset)
      look.applyAxisAngle(up, rotation).add(offset)
      const bearing = Math.atan2(look.x - eye.x, eye.z - look.z)
      if (tablet.visible) {
        // Anchor beside the train, independent of head motion, above the XR action strip.
        tablet.rotation.y = -bearing - 0.38
        tablet.position.set(0.5, -0.26, -1.02).applyAxisAngle(up, -bearing).add(eye)
        tablet.updateMatrix()
      }
      if (display.visible) {
        display.rotation.y = -bearing
        display.position.set(Math.sin(bearing), -0.14, -Math.cos(bearing)).add(eye)
      }
      const delta = Math.abs(Math.sin(bearing - previousYaw))
      shade(vr && comfort && !state.cut ? Math.min(0.91, 0.62 * delta / Math.max(frame, 0.001)) : 0, frame)
      previousYaw = bearing
      state.cut = false
      state.aspect = aspect
      state.fov = fov
      return { eye, look, fov, ride: true, train: true }
    },
  }
}
