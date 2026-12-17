// Use the live costumes, decorations and poses for all three game picker covers.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { writeFile } from 'node:fs/promises'
const server = await createServer({ server: { host: '127.0.0.1', port: 5195 } })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  await page.route('**/covers.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'covers.html')
  const images = await page.evaluate(async () => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { createPerformer } = await import('/src/characters/actions/index.ts')
    const { ball, disk, group, bake } = await import('/src/arcade/common.ts')
    const { commands } = await import('/src/arcade/commands.mjs')
    // A second game needs only a parent group and a clock. Repeated frames
    // must not retrigger voice cues or let them continue into the next action.
    let starts = 0,
      stops = 0,
      taunts = 0,
      washes = 0,
      tapsOff = 0
    const visitor = createPerformer(new T.Group(), 'oren', {
      sound() {},
      water(flush) {
        if (flush) throw Error('Pick nose must not trigger a toilet flush')
        washes++
        return () => tapsOff++
      },
      tease() {
        taunts++
        return () => stops++
      },
      greet() {
        starts++
        return () => stops++
      },
    })
    for (const t of [0, 0.6, 0.67, 0.74]) visitor.sample('speak', t)
    visitor.sample('look', 0)
    visitor.stop()
    if (starts !== 1 || stops !== 1)
      throw Error('Interrupted greeting did not play and stop exactly once')
    for (const t of [0, 0.65, 0.73, 0.73, 1.4, 2.3]) visitor.sample('tongue', t)
    visitor.sample('butt', 0)
    if (taunts !== 1 || stops !== 2) throw Error('The three syllables should play and stop as one line')
    for (const t of [0, 1.9, 3.6, 4.5, 5.2]) visitor.sample('pick nose', t)
    if (washes) throw Error('Water started before the sink was ready')
    for (const t of [5.3, 5.3, 5.6]) visitor.sample('pick nose', t)
    visitor.sample('fight', 0)
    visitor.stop()
    if (washes !== 1 || tapsOff !== 1) throw Error('Interrupted hand wash must run and stop once')
    const { toyVoice } = await import('/src/characters/actions/greeting.ts')
    const { quakeLeap } = await import('/src/characters/actions/clips.mjs')
    const context = new OfflineAudioContext(1, 22050, 22050)
    for (const id of ['oren', 'pinki', 'simon']) {
      let roars = 0,
        sighs = 0,
        silenced = 0
      const actor = createPerformer(new T.Group(), id, {
        sound() {},
        sigh(pitch) {
          const samples = toyVoice(context, 'aaah', pitch).getChannelData(0)
          if (samples.some((n) => !Number.isFinite(n)) || !samples.some((n) => Math.abs(n) > 0.1))
            throw Error(id + ' invalid ramen voice')
          sighs++
          return () => silenced++
        },
        roar() {
          roars++
          return () => silenced++
        },
      })
      const meshes = () => {
        const visible = new Set()
        actor.anchor.traverseVisible((node) => {
          if (node.isMesh) visible.add(node)
        })
        return visible
      }
      actor.stop()
      const idle = meshes()
      actor.sample('t-rex', 2.7)
      if (roars || meshes().size <= idle.size) throw Error(id + ' missing costume or premature roar')
      for (const t of [3.8, 3.8, 4.1]) actor.sample('t-rex', t)
      actor.stop()
      const restored = meshes()
      if (roars !== 1 || silenced !== 1) throw Error(id + ' must roar once and stop on interruption')
      if (idle.size !== restored.size || [...idle].some((mesh) => !restored.has(mesh)))
        throw Error(id + ' failed to put away the T-rex costume and companion')
      // The new actions attach pieces to more than one joint. Changing
      // commands must retire the stage effects and face props together.
      // Include the hidden mouth shapes shared by both expressions.
      const builtIn = new Set()
      actor.anchor.traverse((node) => builtIn.add(node))
      const props = () => [...meshes()].filter((part) => !builtIn.has(part))
      // During the split only scenery and the floor shadow should remain.
      // Check the leap, then rewind into the gap and cancel the move there.
      const visibleBody = () => [...meshes()].filter((mesh) => idle.has(mesh)).length > 1
      actor.sample('Earthquake', quakeLeap - 0.1)
      if (visibleBody() || !props().length) throw Error(id + ' did not fall into the crack')
      actor.sample('Earthquake', quakeLeap + 0.5)
      if (!visibleBody()) throw Error(id + ' did not jump out again')
      actor.sample('Earthquake', quakeLeap - 0.1)
      if (visibleBody()) throw Error(id + ' failed to rewind the earthquake')
      actor.stop()
      if (!visibleBody() || props().length) throw Error(id + ' stayed underground after cancellation')
      for (const t of [0, 1.9, 3.71]) actor.sample('Ramen', t)
      if (sighs) throw Error(id + ' sighed before finishing the noodles')
      for (const t of [3.83, 3.83, 4.2]) actor.sample('Ramen', t)
      actor.stop()
      if (sighs !== 1 || silenced !== 2) throw Error(id + ' failed to stop the ramen voice')
      actor.sample('energetic', 5)
      const dizzy = props()
      actor.sample('love', 4.57)
      const love = props()
      if (!dizzy.length || !love.length || dizzy.some((part) => love.includes(part)))
        throw Error(id + ' failed to swap dizzy effects for the beating heart')
      actor.stop()
      const bare = meshes()
      if (bare.size !== idle.size || [...idle].some((mesh) => !bare.has(mesh)))
        throw Error(id + ' kept the heart after the command was cancelled')
      // Scrub the action verbs backwards and interrupt each one. Every scene
      // should reuse its own props, then put them all away on cancellation.
      for (const { name, duration } of commands.slice(101)) {
        actor.sample(name, duration * 0.55)
        const parts = props()
        if (!parts.length) throw Error(id + ' missing props for ' + name)
        actor.sample(name, duration * 0.22)
        actor.stop()
        if (props().length) throw Error(id + ' kept props after ' + name)
        actor.sample(name, duration * 0.55)
        const replay = meshes()
        if (parts.some((part) => !replay.has(part))) throw Error(id + ' rebuilt ' + name)
        actor.stop()
      }
      for (const { name, duration } of commands) {
        for (let tick = 0; tick <= 20; tick++) {
          const p = tick / 20
          if (actor.sample(name, duration * p, 1 + p) !== tick < 20)
            throw Error(name + ' duration mismatch')
          actor.anchor.updateMatrixWorld(true)
          const bounds = new T.Box3()
          actor.anchor.traverseVisible((m) => {
            if (!m.isMesh) return
            if (m.isInstancedMesh) m.computeBoundingBox()
            bounds.expandByObject(m)
          })
          const { min, max } = bounds
          if (!(
            min.x > -0.86 &&
            max.x < 0.86 &&
            min.y > -0.21 &&
            max.y < 1.57 &&
            min.z > -0.83 &&
            max.z < 0.83
          ))
            throw Error([id, name, p, 'off stage', min.toArray(), max.toArray()].join(' '))
          if (tick === 20 && max.y < 0.65) throw Error(name + ' failed to reassemble')
        }
      }
    }
    const renderer = new T.WebGLRenderer({ antialias: true })
    const scene = new T.Scene()
    const camera = new T.OrthographicCamera(-0.62, 0.62, 1.04, -0.2, 0.01, 9)
    camera.position.set(0, 0.36, 3)
    camera.lookAt(0, 0, 0)
    const light = new T.DirectionalLight('#fff7d8', 2.08)
    light.position.set(-3, 6, 4)
    const fill = new T.HemisphereLight('#fff', '#ffebe5', 1.95)
    const result = {}
    for (const id of ['simon', 'oren', 'pinki']) {
      scene.clear()
      scene.add(light, fill)
      const trio = id === 'simon'
      const w = trio ? 0.58 : 0.62
      renderer.setSize(640, trio ? 736 : 640)
      camera.left = -w
      camera.right = w
      camera.top = trio ? 1.11 : 1.04
      camera.bottom = trio ? -0.224 : -0.2
      camera.updateProjectionMatrix()
      scene.background = new T.Color(trio ? '#9a72ff' : id === 'oren' ? '#ffcb69' : '#ffafde')
      const props = group(scene)
      for (let i = 0; i < 42; i++) {
        const a = i * 2.4,
          rad = 0.412 + (i % 7) * 0.047
        ball(
          props,
          ['#fff7b9', '#60f0d4', '#ff6287'][i % 3],
          Math.sin(a) * rad,
          0.48 + Math.cos(a) * rad,
          -0.91,
          i % 2 ? 0.015 : 0.031,
          0.045,
          0.024,
        ).rotation.z = a
      }
      disk(props, '#442f83', 0, -0.12, 0, 0.82, 0.203)
      disk(props, '#fff2d6', 0, -0.02, 0, 0.827, 0.04)
      bake(props)
      const actor = createPerformer(scene, id)
      actor.pose(0.55, trio ? 'cheer' : 'wave', trio ? 0.52 : 0.43, false, trio ? 0 : -0.22)
      if (trio) {
        actor.anchor.position.set(0, 0.152, -0.29)
        for (const s of [-1, 1]) {
          const friend = createPerformer(scene, s < 0 ? 'oren' : 'pinki')
          friend.anchor.position.set(s * 0.32, 0, 0.31)
          friend.anchor.scale.setScalar(0.77)
          friend.pose(0.23, '', 0, true, -s * 0.4)
        }
      }
      renderer.render(scene, camera)
      result[id] = renderer.domElement.toDataURL('image/webp', 0.95).split(',')[1]
    }
    renderer.dispose()
    return result
  })
  console.log('All three performers stayed on stage and reassembled after every command')
  if (!process.argv.includes('--check'))
    for (const [id, data] of Object.entries(images))
      await writeFile('public/covers/' + id + '.webp', Buffer.from(data, 'base64'))
} finally {
  await browser.close()
  await server.close()
}
