import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { joint } from '../cel'
import { Sculpt, porcelain } from '../sculpt'
import { computerFrame } from './choreography.mjs'

// Model the desk and monitor in millimetres, using the same proportions in
// both phases. The neck stays inside the tilting case throughout the beat.
export const monitorHeight = 532
export function computerHousing(body: Sculpt, face: Sculpt, night: boolean) {
  const caseColor = night ? '#595c61' : '#babebf'
  body.box(night ? '#593000' : '#804400', 0, 344, 0, 352, 52, 236)
  for (const s of [-1, 1]) {
    for (const z of [-86, 86]) body.box(night ? '#402200' : '#653600', 128 * s, 160, z, 33, 320, 33)
  }
  const cable = new T.CatmullRomCurve3([
    new T.Vector3(38, 323, -70),
    new T.Vector3(46, 218, -74),
    new T.Vector3(-11, 93, -54),
    new T.Vector3(-14, 10, -12),
  ])
  body.solid('#08080c', new T.TubeGeometry(cable, 18, 10, 8))
  body.solid(
    caseColor,
    new T.CylinderGeometry(115, 138, 32, 4, 1, false, Math.PI / 4)
      .scale(1, 1, 0.72)
      .translate(0, 383, 0),
  )
  body.box(night ? '#454747' : '#a1a5a6', 0, 425, 0, 40, 58, 46)
  face.solid(caseColor, new RoundedBoxGeometry(232, 210, 172, 4, 38))
  for (let i = 0; i < 5; i++) face.box('#272933', 0, 42 - i * 16, -86, 137, 6, 4)
}

// The display has its own opaque, cut-out material so it survives baking
// into a crowd figure. Its corners leave the rounded grey casing visible.
function monitorDisplay(parent: T.Group) {
  const canvas = document.createElement('canvas')
  canvas.width = 350
  canvas.height = 320
  const ctx = canvas.getContext('2d')!
  ctx.beginPath()
  ctx.roundRect(0, 0, 350, 320, 65)
  ctx.clip()
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  const mesh = new T.Mesh(
    new T.PlaneGeometry(190, 174),
    new T.MeshBasicMaterial({ map: texture, alphaTest: 0.5 }),
  )
  mesh.position.z = 89
  parent.add(mesh)
  return { ctx, texture }
}

// Only the screen area of the supplied idle costume is painted onto the
// 3D monitor. Load it on demand and share it between night performers.
let nightArt: HTMLImageElement | undefined
export function nightComputerArt() {
  if (!nightArt) {
    nightArt = new Image()
    nightArt.src = './phase2/15-0.svg'
  }
  return nightArt
}

export function nightDisplay(head: T.Group) {
  const { ctx, texture } = monitorDisplay(head)
  let last = -1
  return (time: number) => {
    const idle = time < 0 ? nightComputerArt() : null
    const frame = idle
      ? idle.complete && idle.naturalWidth
        ? 8
        : 0
      : Math.floor((time * 140) / 120) % 8
    if (frame === last) return
    last = frame
    ctx.fillStyle = 'black'
    ctx.fillRect(0, 0, 350, 320)
    if (idle && frame === 8) {
      // The source SVG's display starts at (37, 80) in its 144-wide viewBox.
      ctx.drawImage(idle, 37, 80, 70, 63, 0, 0, 350, 320)
    } else if (frame === 0 || frame === 3 || frame === 6) {
      ctx.strokeStyle = '#b2afb3'
      ctx.lineWidth = 6
      ctx.beginPath()
      ctx.moveTo(21, 160)
      ctx.quadraticCurveTo(175, -26, 329, 160)
      ctx.quadraticCurveTo(175, 346, 21, 160)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(frame === 0 ? 175 : frame === 3 ? 116 : 234, 160, 68, 0, Math.PI * 2)
      ctx.stroke()
    } else {
      ctx.font = frame === 7 ? '146px serif' : '70px serif'
      ctx.fillStyle = frame === 7 ? '#d10000' : '#b2afb3'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(['', 'something', 'is wrong', '', 'they', 'are all', '', 'RUN'][frame], 175, 160, 326)
    }
    texture.needsUpdate = true
  }
}

function happyFace(ctx: CanvasRenderingContext2D, frame: number) {
  ctx.strokeStyle = 'white'
  ctx.lineCap = 'round'
  ctx.lineWidth = 7
  if (frame) {
    ctx.beginPath()
    ctx.arc(175, 160, 131, 0, Math.PI * 2)
    ctx.stroke()
  }
  for (const side of [-1, 1]) {
    const x = 175 + side * (frame ? 73 : 89)
    ctx.beginPath()
    if (frame === 12) {
      ctx.arc(x, 136, 29, Math.PI, Math.PI * 2)
      ctx.stroke()
    } else {
      ctx.arc(x, 114, frame ? 18 : 26.5, 0, Math.PI * 2)
      ctx.fill()
    }
    if (!frame) {
      ctx.lineWidth = 3.5
      ctx.beginPath()
      const edge = 175 + side * 125
      ctx.moveTo(edge - 22, 163)
      for (let i = 0; i < 3; i++) {
        ctx.lineTo(edge - 8 + i * 15, 181)
        if (i < 2) ctx.lineTo(edge - 7 + i * 15, 157)
      }
      ctx.stroke()
    }
  }
  ctx.beginPath()
  ctx.moveTo(107, 177)
  ctx.lineTo(243, 177)
  ctx.lineTo(175, frame ? 273 : 298)
  ctx.fill()
}

function notes(ctx: CanvasRenderingContext2D, frame: number) {
  for (const side of [-1, 0, 1]) {
    ctx.save()
    ctx.translate(159 + side * 103, (side === 0 ? 221 : 170) + (frame === 15 ? 1 : -1) * (side * 38 + 8))
    ctx.scale(side ? 0.62 : 1, side ? 0.62 : 1)
    ctx.beginPath()
    ctx.ellipse(0, 0, 42, 26, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillRect(28, -139, 14, 139)
    ctx.beginPath()
    ctx.moveTo(28, -139)
    ctx.quadraticCurveTo(72, -113, 102, -146)
    ctx.quadraticCurveTo(87, -96, 28, -112)
    ctx.fill()
    ctx.restore()
  }
}

// Draw on the costume's 70 by 64 display at 5x resolution. Keep the
// face and music notes independent of the device's installed symbol fonts.
function drawScreen(ctx: CanvasRenderingContext2D, frame: number) {
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, 350, 320)
  ctx.fillStyle = 'white'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  function print(word: string, y: number, size: number, x = 175, width = 326) {
    ctx.font = 'bold ' + size + 'px serif'
    ctx.fillText(word, x, y, width)
  }
  if (frame === 0 || frame === 11 || frame === 12) happyFace(ctx, frame)
  else if (frame <= 2) print('Hello!', 165, frame === 1 ? 128 : 112)
  else if (frame <= 7) {
    ctx.textAlign = 'left'
    print(frame === 3 ? 'Would' : 'Would you', 80, 55, 20, 310)
    if (frame >= 5) print(['like', 'like to', 'like to have…'][frame - 5], 148, 55, 20, 310)
  } else if (frame === 13 || frame === 14) {
    ctx.textAlign = 'left'
    print(frame === 13 ? 'Come' : 'Come on!', 165, 84, 12)
  } else if (frame === 15 || frame === 16) notes(ctx, frame)
  else {
    if (frame <= 10) print('some', 55, 44)
    if (frame === 18) print('time', 243, 72)
    if (frame !== 8) {
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = ['#ff1800', '#ff9400', '#ffe900'][i]
        print('FUN'[i], frame <= 10 ? 183 : 117, frame === 9 ? 175 : 156, 66 + i * 109, 108)
      }
    }
  }
}

function cap(face: Sculpt, head: T.Group) {
  const colors = ['#fc0000', '#fce600', '#0b00ff']
  for (let i = 0; i < 6; i++) {
    const panel = new T.SphereGeometry(1, 8, 10, (i * Math.PI) / 3, Math.PI / 3, 0, Math.PI / 2)
    face.solid(colors[i % 3], panel.scale(93, 98, 86).translate(8, 99, 0))
  }
  // Bend the bill across the forehead and sweep it to the left.
  const bill = new T.BoxGeometry(154, 10, 104, 12, 1, 4)
  const v = bill.attributes.position
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      t = (v.getZ(i) + 52) / 104
    v.setXYZ(i, x - 10 - 66 * t, v.getY(i) + 118 - 30 * t - 15 * (x / 77) ** 2, 21 + 104 * t)
  }
  bill.computeVertexNormals()
  face.solid('#00ff15', bill)
  face.branch('#fc0000', [8, 190, 0], [8, 239, 0], 8)
  const spinner = joint(head, 8, 220, 0)
  const blades = new Sculpt()
  for (const s of [-1, 1]) blades.branch('#0b00ff', [0, 0, 0], [s * 61, 0, 0], 4, 10, 12)
  blades.finish(spinner, porcelain)
  return spinner
}

export function dayComputer(body: T.Group, head: T.Group) {
  const desk = new Sculpt(),
    face = new Sculpt()
  computerHousing(desk, face, false)
  desk.finish(body, porcelain).scale.setScalar(0.001)
  head.position.y = monitorHeight * 0.001
  const monitor = joint(head)
  monitor.scale.setScalar(0.001)
  const spinner = cap(face, monitor)
  face.finish(monitor, porcelain)
  const { ctx, texture } = monitorDisplay(monitor)
  let last = -1
  return (time: number, amplitude: number) => {
    const frame = computerFrame(time)
    if (frame !== last) {
      drawScreen(ctx, frame)
      texture.needsUpdate = true
      last = frame
    }
    spinner.rotation.y = time < 0 ? 0 : time * 8
    head.rotation.z = time < 0 ? 0 : Math.sin((time * Math.PI) / 0.3) * amplitude * 0.095
  }
}
