import * as T from 'three'

// Draw once per eye with that eye's asymmetric projection. No render target,
// camera parenting or head-pose smoothing. The control strip renders on top.
export function blinkers(world: T.Group) {
  const amount = { value: 0 }
  const mask = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { amount },
      vertexShader: `
      varying vec2 direction;
      void main() {
        direction = (position.xy + projectionMatrix[2].xy) /
          vec2(projectionMatrix[0].x, projectionMatrix[1].y);
        gl_Position = vec4(position.xy, 0., 1.);
      }`,
      fragmentShader: `
      varying vec2 direction;
      uniform float amount;
      void main() {
        float edge = smoothstep(0.46, 1.06, length(direction));
        gl_FragColor = vec4(0.025, 0.04, 0.07, edge * amount);
      }`,
      transparent: true,
      depthWrite: false,
      depthTest: false,
    }),
  )
  mask.frustumCulled = false
  mask.renderOrder = 900
  mask.visible = false
  mask.name = 'Train turn comfort'
  world.add(mask)
  return (target: number, dt: number) => {
    amount.value = dt ? T.MathUtils.damp(amount.value, target, target ? 12 : 5, dt) : 0
    mask.visible = amount.value > 0.01
  }
}

export function trainPerformance(xr?: T.WebXRManager) {
  let frames = 0, since = 0, fps = 0
  let session: XRSession | null = null
  let previousRate = 0,
    previousDetail = 0,
    reduced = false,
    slowFrames = 0
  function reset() {
    if (session) xr?.setFoveation(previousDetail)
    if (session && session === xr?.getSession()) {
      if (previousRate && previousRate !== 90 && session.supportedFrameRates?.includes(90))
        session.updateTargetFrameRate?.(previousRate).catch(() => {})
    }
    session = null
    slowFrames = frames = fps = since = 0
  }
  function check(showFPS: boolean, train?: { slow: boolean }, low = false) {
    const active = xr?.getSession() ?? null
    if (active !== session) {
      if (session) xr?.setFoveation(previousDetail)
      session = active
      reduced = false
      // VR may start while the player is already driving on the flat screen.
      if (session && train) train.slow = true
      since = frames = fps = slowFrames = 0
      previousRate = session?.frameRate ?? 0
      previousDetail = xr?.getFoveation() ?? 0.25
      if (session?.supportedFrameRates?.includes(90) && previousRate !== 90)
        session.updateTargetFrameRate?.(90).catch(() => {})
    }
    if (session && reduced !== low) {
      reduced = low
      slowFrames = frames = since = 0
      xr?.setFoveation(low ? Math.max(previousDetail, 0.5) : previousDetail)
    }
    if (!showFPS && !session) return
    const now = performance.now()
    if (!since) since = now
    else frames++
    if (now - since < 1000) return
    fps = Math.round((1000 * frames) / (now - since))
    since = now
    frames = 0
    // Allow a further reduction in peripheral shading after sustained missed frames.
    if (!session || !xr || !session.frameRate) return
    slowFrames = fps < session.frameRate * 0.9 ? slowFrames + 1 : 0
    if (slowFrames === 2) xr.setFoveation(Math.max(previousDetail, reduced ? 0.7 : 0.55))
  }
  return {
    check, reset,
    restart() { since = frames = fps = 0 },
    get label() {
      return ' · ' + (fps || '…') + ' fps' + (session?.frameRate ? ' / ' + session.frameRate + ' Hz' : '')
    },
  }
}
