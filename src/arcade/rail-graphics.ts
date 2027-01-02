import type { Button } from './common'

// Device preferences stay local, including when a guest joins another player's train.
const prefix = (__ITCH__ ? 'sprunkivr.itch.' + __GAME__ + '.' : '') + 'sprunkivr.rail.graphics.'
function quality(display: 'screen' | 'vr') {
  const key = prefix + display
  let low = display === 'vr'
  try {
    const value = localStorage.getItem(key)
    if (value === 'low' || value === 'high') low = value === 'low'
  } catch { /* Private browsing can disable device storage. */ }
  return {
    get low() { return low },
    set(value: boolean) {
      low = value
      try { localStorage.setItem(key, low ? 'low' : 'high') } catch { /* Keep it for this visit. */ }
    },
  }
}

export function railGraphics() {
  const screen = quality('screen'), vr = quality('vr')
  return {
    low(immersive: boolean) { return (immersive ? vr : screen).low },
    controls(): Button[] {
      return [
        ['screenHigh', 'Screen High', !screen.low], ['screenLow', 'Screen Low', screen.low],
        ['vrHigh', 'VR High', !vr.low], ['vrLow', 'VR Low', vr.low],
      ]
    },
    choose(key: string) {
      if (key === 'screenHigh' || key === 'screenLow') screen.set(key === 'screenLow')
      if (key === 'vrHigh' || key === 'vrLow') vr.set(key === 'vrLow')
    },
  }
}
