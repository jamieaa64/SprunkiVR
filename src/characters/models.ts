import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { shape, groupShapes } from '../shape'
import { computerFrame } from './choreography.mjs'

const cone = new T.ConeGeometry(1, 1, 16)
const cylinder = new T.CylinderGeometry(1, 1, 1, 32)
const box = new RoundedBoxGeometry(1, 1, 1, 2, 0.13)
const gold = '#ffc633',
  ink = '#151323',
  cyan = '#4df6ff'

function screen(parent: T.Group) {
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 288
  const ctx = canvas.getContext('2d')!
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  const mesh = new T.Mesh(new T.PlaneGeometry(0.26, 0.195), new T.MeshBasicMaterial({ map: texture }))
  mesh.position.z = 0.11
  parent.add(mesh)
  let last = -1
  function print(word: string, y: number, size: number) {
    ctx.font = '700 ' + size + 'px sans-serif'
    ctx.fillText(word, 192, y, 353)
  }
  return (t: number) => {
    const frame = computerFrame(t)
    if (frame === last) return
    last = frame
    ctx.fillStyle = '#0d1019'
    ctx.fillRect(0, 0, 384, 288)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#fff'
    if (frame === 0) print('◕ ▾ ◕', 146, 100)
    else if (frame <= 2) print('Hello!', 146, frame === 1 ? 128 : 112)
    else if (frame <= 7) {
      print(frame === 3 ? 'Would' : 'Would you', 95, 62)
      if (frame >= 5) print(['like', 'like to', 'like to have…'][frame - 5], 178, 53)
    } else if (frame === 11 || frame === 12) {
      print(frame === 11 ? '● ▾ ●' : '⌒ ▾ ⌒', 145, 105)
    } else if (frame === 13 || frame === 14) print(frame === 13 ? 'Come' : 'Come on!', 146, 98)
    else if (frame === 15 || frame === 16) print(frame === 15 ? '♪ ♫' : '♫ ♪', 148, 149)
    else {
      if (frame <= 10) print('some', 46, 58)
      if (frame === 18) print('time', 239, 66)
      if (frame !== 8) {
        ctx.font = '900 156px sans-serif'
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = ['#ff3a16', '#ff9e1a', '#ffe900'][i]
          ctx.fillText('FUN'[i], 81 + i * 111, frame <= 10 ? 170 : 124, 109)
        }
      }
    }
    texture.needsUpdate = true
  }
}

// Each rig owns only the parts that move independently of its head.
export function costumeParts(body: T.Group, head: T.Group, n: number, color: string) {
  const crown = new T.Group()
  head.add(crown)
  const cylinderAt = (group: T.Group, c: string, y: number, r: number, h: number) =>
    shape(group, c, 0, y, 0, r, h, r, cylinder)
  if (n === 2) {
    for (let i = -2; i <= 2; i++) {
      const a = i * 0.51
      shape(
        crown,
        '#b30000',
        Math.sin(a) * 0.187,
        Math.cos(a) * 0.187,
        0,
        0.05,
        Math.abs(i) === 2 ? 0.195 : 0.119,
        0.05,
        cone,
      ).rotation.z = -a
    }
  } else if (n === 3) {
    cylinderAt(crown, color, 0.155, 0.217, 0.019)
    shape(crown, color, 0, 0.166, 0, 0.213, 0.032, 0.211)
    cylinderAt(crown, '#83888d', 0.221, 0.015, 0.09)
    shape(crown, color, 0, 0.267, 0, 0.039, 0.017, 0.022)
  } else if (n === 4 || n === 8) {
    shape(head, gold, 0, 0, 0.12, 0.41, 0.208, 0.172, box)
    shape(head, ink, 0, 0, 0.15, 0.375, 0.166, 0.13, box)
    const light = shape(head, cyan, 0, 0, 0.218, 0.33, 0.14, 0.006, box)
    const eyes = new T.Group()
    head.add(eyes)
    light.visible = n === 8
    if (n === 4) {
      for (const side of [-1, 1]) {
        shape(eyes, cyan, side * 0.079, 0, 0.22, 0.022, 0.06, 0.01)
        shape(head, gold, side * 0.184, 0.174, 0, 0.011, 0.19, 0.011, cylinder)
        shape(head, gold, side * 0.184, 0.274, 0, 0.048)
      }
      cylinderAt(body, gold, 0.18, 0.109, 0.135)
    }
    const mouth = shape(head, ink, 0, -0.124, 0.146, 0.082, 0.038, 0.021)
    const dot = shape(head, cyan, 0, -0.125, 0.164, 0.023, 0.023, 0.01)
    dot.visible = n === 4
    return (t: number, a: number) => {
      eyes.scale.y = 0.72 + a * 0.54
      const pulse = t < 0 ? 0 : Math.abs(4 - (Math.floor(t / 0.15) % 8))
      light.scale.x = 0.33 * (1 - 0.19 * pulse)
      light.visible = n === 8 && t >= 0
      mouth.scale.y = 0.017 + a * 0.025
      dot.scale.x = 0.013 + a * 0.035
      head.position.y = 0.423 + a * 0.024
      head.rotation.z = t < 0 ? 0 : (n === 4 ? 0.12 : -0.07) * Math.sin((t * Math.PI) / 0.3) * a
    }
  } else if (n === 5) {
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6
      const x = Math.sin(a) * 0.195,
        z = Math.cos(a) * 0.19
      if (j === 0 || j === 1 || j === 11) continue
      shape(crown, j % 2 ? '#00b30f' : '#006609', x, -0.012, z, 0.057, 0.207, 0.052).rotation.z = x * 0.8
    }
    for (let j = -2; j <= 2; j++) {
      shape(
        crown,
        j % 2 ? '#00e613' : '#00cc11',
        j * 0.073,
        0.155 - Math.abs(j) * 0.024,
        0.108,
        0.063,
        0.097,
        0.082,
      ).rotation.z = j * 0.42
      if (j % 2 === 0)
        for (let k = 0; k <= 5; k++) {
          const a = (k * 2 * Math.PI) / 5
          shape(
            crown,
            k === 5 ? '#ffe900' : '#ff80ee',
            j * 0.074 + (k < 5 ? 0.028 * Math.cos(a) : 0),
            0.184 - Math.abs(j) * 0.032 + (k < 5 ? 0.028 * Math.sin(a) : 0),
            k === 5 ? 0.195 : 0.189,
            0.017,
          )
        }
    }
    shape(crown, '#006609', 0.095, 0.231, 0, 0.027, 0.102, 0.029).rotation.z = 0.34
    shape(crown, '#00800b', 0.06, 0.325, 0, 0.029, 0.084, 0.029, cone).rotation.z = -0.45
  } else if (n === 7) {
    crown.position.set(0.041, 0.195, 0)
    cylinderAt(crown, '#808080', 0.046, 0.126, 0.224)
    cylinderAt(crown, '#45464b', 0.163, 0.122, 0.012)
    cylinderAt(crown, '#606064', -0.067, 0.144, 0.02)
  } else if (n === 9) {
    for (let j = -2; j < 3; j++) {
      const a = j * 0.53
      shape(
        crown,
        color,
        0.19 * Math.sin(a),
        0.185 * Math.cos(a),
        0,
        0.095,
        j === 0 ? 0.27 : 0.191,
        0.095,
        cone,
      ).rotation.z = -a - 0.31
    }
  } else if (n === 10) {
    for (const side of [-1, 1]) {
      shape(head, cyan, side * 0.157, 0.144, 0, 0.077, 0.08, 0.042)
      shape(head, '#ccfcff', side * 0.157, 0.144, 0.024, 0.059, 0.06, 0.028)
    }
    shape(crown, cyan, 0.014, 0.197, 0, 0.026, 0.1, 0.026, cone).rotation.z = -0.46
  } else if (n === 11 || n === 13) {
    if (n === 11) {
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4
        shape(
          crown,
          '#ff6f00',
          0.191 * Math.sin(a),
          0.191 * Math.cos(a),
          0,
          0.078,
          0.18,
          0.07,
          cone,
        ).rotation.z = -a
      }
    } else {
      cylinderAt(body, color, 0.205, 0.106, 0.4)
      shape(crown, '#00800b', 0, 0.068, 0, 0.239, 0.128, 0.213)
      shape(crown, '#00cc11', 0, 0.113, 0, 0.245, 0.142, 0.22)
      shape(crown, '#00ff15', -0.048, 0.171, 0.075, 0.159, 0.091, 0.136)
      head.position.y = 0.386
    }
    groupShapes(crown)
    const face = new T.Group()
    head.add(face)
    face.position.set(0, n === 11 ? 0 : -0.12, n === 11 ? 0.175 : 0.106)
    for (const side of [-1, 1])
      shape(face, ink, side * (n === 11 ? 0.073 : 0.05), 0.012, 0, n === 11 ? 0.032 : 0.024)
    const smile = shape(
      face,
      ink,
      0,
      -0.062,
      0.008,
      n === 11 ? 0.092 : 0.036,
      0.055,
      0.024,
      new T.SphereGeometry(1, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    )
    return (t: number, a: number) => {
      const wave = t < 0 ? 0 : Math.sin((t * Math.PI) / 0.6)
      if (n === 11) {
        head.position.y = 0.394 + 0.05 * wave
        head.rotation.z = wave * 0.32
        crown.rotation.z = t < 0 ? 0 : t * 0.65
      } else crown.rotation.z = wave * 0.075
      smile.scale.y = 0.018 + a * 0.065
    }
  } else if (n === 12) {
    for (const s of [-1, 1]) {
      shape(crown, '#7d00b3', s * 0.101, 0.202, 0, 0.042, 0.207, 0.046, cone).rotation.z = -s * 0.15
      shape(crown, '#7d00b3', s * 0.2, 0.012, 0, 0.052, 0.111, 0.039).rotation.z = s * 0.24
    }
  } else if (n === 15) {
    cylinderAt(crown, '#804400', 0.101, 0.244, 0.022)
    cylinderAt(crown, '#804400', 0.166, 0.17, 0.126)
    shape(crown, '#804400', 0, 0.228, 0, 0.17, 0.038, 0.17)
    for (const s of [-1, 1])
      shape(head, '#b3946b', s * 0.149, -0.073, -0.034, 0.051, 0.163, 0.086).rotation.z = -s * 0.12
  } else if (n === 16) {
    shape(body, '#804400', 0, 0.259, 0, 0.398, 0.048, 0.235, box)
    for (const s of [-1, 1]) shape(body, '#653600', s * 0.139, 0.126, 0, 0.04, 0.252, 0.14, box)
    shape(body, ink, 0, 0.155, -0.055, 0.013, 0.306, 0.013, cylinder)
    shape(head, color, 0, 0, 0, 0.343, 0.286, 0.199, box)
    shape(head, ink, 0, 0, 0.08, 0.296, 0.23, 0.055, box)
    for (let i = 0; i < 4; i++) {
      shape(
        head,
        ['#fc0000', '#ffe900', '#0b00ff', '#00ff15'][i],
        0,
        0.138,
        0,
        0.122,
        0.108,
        0.123,
        new T.SphereGeometry(1, 10, 8, (i * Math.PI) / 2, Math.PI / 2, 0, Math.PI / 2),
      )
    }
    cylinderAt(head, '#00cc11', 0.145, 0.145, 0.013)
    cylinderAt(head, ink, 0.261, 0.008, 0.057)
    const fan = shape(head, '#b100ff', 0, 0.29, 0, 0.123, 0.012, 0.025)
    const text = screen(head)
    return (t: number, a: number) => {
      text(t)
      fan.rotation.y = t < 0 ? 0 : t * 8
      head.rotation.z = t < 0 ? 0 : Math.sin((t * Math.PI) / 0.3) * a * 0.095
    }
  } else if (n === 17) {
    for (const s of [-1, 1]) {
      shape(head, color, s * 0.138, 0.133, 0, 0.073, 0.231, 0.066, cone).rotation.z = -s * 0.39
      for (let i = 0; i < 2; i++)
        shape(head, color, s * 0.17, -0.064 - i * 0.064, 0, 0.051, 0.119, 0.04, cone).rotation.z =
          -s * (1.7 + i * 0.39)
    }
  } else if (n === 18) {
    for (const s of [-1, 1]) {
      shape(crown, color, s * 0.107, 0.219, 0, 0.064, 0.16, 0.047).rotation.z = -s * 0.31
      shape(crown, '#ff00dd', s * 0.046, 0.148, 0.126, 0.055, 0.035, 0.036).rotation.z = s * 0.31
    }
    shape(crown, '#f800cb', 0, 0.15, 0.147, 0.032)
  } else if (n === 19) {
    shape(body, '#060080', 0, 0.211, -0.033, 0.15, 0.246, 0.147, cylinder)
    shape(head, '#050066', 0, 0.025, -0.067, 0.247, 0.248, 0.208)
    shape(head, '#060080', 0, 0.021, -0.011, 0.224, 0.23, 0.176)
  }
  groupShapes(crown)
  return (t: number, a: number) => {
    const swing = t < 0 ? 0 : Math.sin((t * Math.PI) / 0.6)
    switch (n) {
      case 2:
        head.rotation.x += a * 0.31
        head.position.y -= a * 0.04
        break
      case 3:
        crown.rotation.z = a * 0.34 * Math.sign(swing)
        crown.rotation.x = a * 0.17
        break
      case 5:
        crown.rotation.z = swing * 0.14
        head.rotation.z = swing * 0.095
        break
      case 7:
        crown.rotation.z = -0.39 + a * 0.27
        head.rotation.y = swing * 0.15
        break
      case 9:
        head.rotation.z = a * 0.17 * Math.sign(swing)
        head.position.x = a * 0.015 * Math.sin(t * 45)
        break
      case 10:
        head.position.y += a * 0.041
        head.rotation.z = -swing * 0.14
        break
      case 12:
        head.rotation.y = swing * a * 0.38
        head.rotation.x -= a * 0.18
        break
      case 15:
        crown.rotation.z = -0.082 + swing * 0.085
        head.rotation.y = -a * 0.23
        break
      case 17:
        head.rotation.z = swing * 0.16
        head.position.y += a * 0.023
        break
      case 18:
        crown.rotation.z = swing * 0.17
        head.rotation.x -= a * 0.11
        break
      case 19:
        head.rotation.x += a * 0.16
        head.rotation.y = swing * 0.18
        break
    }
  }
}
