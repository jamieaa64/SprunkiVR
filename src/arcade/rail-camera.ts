import { elevation as railLevel } from './rail-shore.mjs'
import * as T from 'three'
import { clamp, vec } from './common'
import { aerial, chase, cinematic, fly, inside, cinematicSpeed, orbit, startingElevation, type explorer } from './rail-explore'
import { depotScale } from './rail-car'
import { branchX, skyX, outingX, type service } from './valley.mjs'
import { depth, teakPose, footplatePose, level, rear, saloonZ, spacing, seatLayout, seatYaw, type startWalk } from './rail-walk.mjs'
import type { passengerService } from './rail-timetable.mjs'
import type { blinkers } from './train-comfort'

export const views = ['Seat', 'Side window', 'Chase', 'Orbit', 'Aerial', 'Cinematic', 'Platform', 'Fly', 'Inside']
const up = vec(0, 1, 0), right = vec(1, 0, 0)

type View = {
  aspect: number; vr: boolean; yaw: number; pitch: number; explore: ReturnType<typeof explorer>['state']; view: number
  mode: 'walk' | 'drive' | 'seat'; walker: ReturnType<typeof startWalk>; seat: number; paired: boolean
  trip: Pick<ReturnType<typeof service>, 'distance' | 'speed' | 'line' | 'leg'> & { detached?: boolean }
  // Imported routes curve and climb in world space. Supply a frame at an
  // offset from the locomotive for the aisle.
  routeFrame?: (behind: number) => T.Matrix4
  ride?: ReturnType<typeof passengerService>
  vehicles: T.Group[]; count: number; coach: number; mainline: boolean; detailed: boolean; locomotive: boolean
  corridor: boolean; reserved: boolean; hall: boolean; sky: boolean; underground: boolean
  forward: (distance: number) => number; headingAt: (distance: number) => number
  comfort: boolean; frame: number; display?: T.Object3D
}

// Reuse the same eye and target for rendering and picking. XR applies the
// player's head pose on top of this base transform.
export function railCamera(tablet: T.Object3D, shade: ReturnType<typeof blinkers>) {
  const eye = vec(), look = vec(), offset = vec(), direction = vec()
  const state = { shotTime: 0, cut: true, aspect: 1, fov: 76 }
  const localRotation = new T.Quaternion(), localRotationMatrix = new T.Matrix4()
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
      const index = view === fly || view === cinematic ? 0
        : view === aerial ? Math.floor((count - 1) / 2)
        : view === chase ? count - 1 : view === orbit ? 1 : coach
      const anchor = vehicles[Math.min(count - 1, index)]
      let rotation = vr && view >= 2 ? (ride ? Math.PI : 0) : anchor.rotation.y
      offset.copy(anchor.position)
      let local: T.Matrix4 | undefined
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
          const position = options.detailed && walker.x <= .73 ? teakPose(walker.x, Math.max(-.39, walker.z), count) : walker
          if (options.routeFrame) local = options.routeFrame(position.z)
          else if (ride) {
            const s = ride.platform.distance - rear + walker.z
            const track = (n: number) => sky ? skyX(n) : ride!.platform.split ? branchX(n, -1) : outingX(trip.line, n, ride!.platform.leg)
            offset.set(track(s) - (sky ? 3.8 : 3), railLevel(ride.platform, s), rear - walker.z)
            rotation = Math.PI - Math.atan2(track(s + 1) - track(s - 1), 2)
          } else {
            const localZ = position.z
            const z = long ? saloonZ(localZ) : localZ
            const s = (trip.detached ? 0 : trip.distance) - z
            offset.set(forward(s), railLevel(trip, s), z)
            rotation = headingAt(s)
          }
          const rise = hall ? depth * (Number(underground) - level(walker.z)) : 0
          if (options.detailed && walker.z < 5 && walker.x <= 0.73) {
            const at = footplatePose(walker.x, walker.z)
            eye.set(at.x, 1.42 + at.rise, 0)
          } else eye.set(position.x, 1.42 + rise, 0)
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
            // Fit both switch banks on a portrait phone with the wider desk.
            fov = clamp(2 * Math.atan((raised ? 1.04 : .98) / aspect) * 180 / Math.PI, 75, 131)
          }
        } else {
          const { style, dining } = anchor.userData
          const chair = seatLayout(style, dining, anchor.userData.coachIndex)[seat] ?? seatLayout(style, dining, anchor.userData.coachIndex)[seat % 2]
          eye.set(chair.x, 1.23, chair.z * (options.routeFrame ? 1 : anchor.scale.z))
          dir += Math.PI - seatYaw(style, chair, dining)
          if (paired && !vr) down += 0.15
          if (options.routeFrame && !vr && aspect < 1) dir += (seat ? -1 : 1) * .35
          fov = 85
        }
        if (options.routeFrame && (mode !== 'walk' || view === 1)) local = anchor.matrix
        look.set(Math.sin(dir), -Math.tan(down), -Math.cos(dir)).add(eye)
      } else if (view === inside) {
        // Look through the vestibule from above the seats. Keep both doors
        // in frame and inherit the coach slope on the coastal gradients.
        eye.set(0, 1.84, -2.2 * anchor.scale.z)
        look.set(-Math.sin(angle), -Math.tan(tilt + (vr ? 0 : .18)), Math.cos(angle)).add(eye)
        if (!vr) {
          eye.applyAxisAngle(right, anchor.rotation.x)
          look.applyAxisAngle(right, anchor.rotation.x)
        }
        fov = clamp(2 * Math.atan(.92 / aspect) * 180 / Math.PI, 67, 111)
      } else if (view === fly) {
        eye.copy(explore.position)
        look.copy(eye).add(direction.set(Math.sin(angle), -Math.tan(tilt), -Math.cos(angle)))
        fov = aspect < 1 ? 94 : 72
      } else {
        look.set(0, 1.03, 0)
        if (view === chase || view === aerial) {
          const scale = view === chase ? 1 : (count > 3 ? 2.05 : 1) * (aspect < 1 ? 1.15 : 1)
          eye.setFromSphericalCoords(explore.radius * scale, Math.PI / 2 - startingElevation(view), view === chase ? .33 : .23).add(look)
          fov = view === chase ? 59 : 65
        } else if (view === 6) {
          const portrait = clamp((1.35 - aspect) / 0.9, 0, 1)
          look.set(1.65, 0.93, 0.46)
          eye.set(5.9, 3.24 + 3.2 * portrait, -2.91 - portrait)
          fov = 68 + 33 * portrait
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
          // A low lineside pass, followed by a wider return above the
          // train. One continuous loop keeps velocity smooth across shots.
          const phase = state.shotTime * Math.PI / 2
          const pass = -Math.cos(phase)
          const lift = .5 - .5 * Math.sin(phase)
          const speed = cinematicSpeed((ride?.train ?? trip).speed)
          const length = vehicles[count - 1].position.distanceTo(anchor.position)
          const nose = options.detailed ? -5 : -2
          const portrait = clamp(1.3 - aspect, 0, 1)
          if (underground) {
            eye.set(-.92, 1.65 + lift, nose - 6 - 5 * lift - speed * 4)
            look.z = nose
            fov = 68
          } else {
            const wide = lift * (.5 + .5 * speed)
            look.z = nose + 2 + Math.min(length, 48) * (.16 * (1 + pass) + .16 * lift)
            eye.set(-7 - 12 * speed - wide * (14 + length * .26),
              1.8 + speed * 10 + lift * (10 + length * .15 + 5 * speed),
              look.z + pass * (14 + 16 * speed + .27 * length))
            fov = 44 + 11 * speed + 7 * lift
          }
          fov += 26 * portrait
        }
        direction.copy(eye).sub(look)
        const bearing = Math.atan2(direction.x, direction.z) + angle
        const elevation = clamp(Math.asin(direction.y / direction.length()) + tilt, view === orbit ? -1.42 : 0.02, 1.52)
        eye.setFromSphericalCoords(direction.length(), Math.PI / 2 - elevation, bearing).add(look)
        if (view === orbit) eye.y = Math.max(-0.12, eye.y)
      }
      if (local) {
        direction.subVectors(look, eye).applyQuaternion(localRotation.setFromRotationMatrix(localRotationMatrix.extractRotation(local)))
        eye.applyMatrix4(local)
        look.copy(eye).add(direction)
      } else {
        eye.applyAxisAngle(up, rotation).add(offset)
        look.applyAxisAngle(up, rotation).add(offset)
      }
      const bearing = Math.atan2(look.x - eye.x, eye.z - look.z)
      if (tablet.visible) {
        // Anchor beside the train, independent of head motion, above the XR action strip.
        tablet.rotation.y = -bearing - 0.38
        tablet.position.set(0.5, -0.26, -1.02).applyAxisAngle(up, -bearing).add(eye)
        tablet.updateMatrix()
      }
      if (display?.visible) {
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
