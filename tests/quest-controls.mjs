import { Vector3, Quaternion } from 'three'
import { readFileSync } from 'node:fs'

export const questRuntime =
  readFileSync('node_modules/iwer/build/iwer.min.js', 'utf8') +
  `
    window.quest=new IWER.XRDevice(IWER.metaQuest3)
    quest.installRuntime({forceInstall:true})
    const request=navigator.xr.requestSession.bind(navigator.xr)
    navigator.xr.requestSession=async(...args)=>window.session=await request(...args)
`
export function questControls(page) {
  const wait = (ms) => page.waitForTimeout(ms)
  const aim = async (x, y, z, device = 'controllers', side = 'right') => {
    const q = new Quaternion().setFromUnitVectors(
      new Vector3(0, 0, -1),
      new Vector3(x, y - 2.83, z - 0.53).normalize(),
    )
    await page.evaluate(
      ([rot, device, side]) => {
        const source = quest[device][side]
        source.position.copy(quest.position)
        source.quaternion.set(...rot)
      },
      [q.toArray(), device, side],
    )
    await wait(220)
  }
  const press = async (x, y, z) => {
    await aim(x, y, z)
    for (const value of [1, 0]) {
      await page.evaluate((v) => quest.controllers.right.updateButtonValue('trigger', v), value)
      await wait(270)
    }
  }
  // Aim at the tilted library in its own 1200 x 900 canvas coordinates.
  const menuTap = (x, y) => {
    const dy = (0.5 - y / 900) * 1.598
    return press((x / 1200 - 0.5) * 2.13, 2.1 + dy * Math.cos(0.32), -1.48 - dy * Math.sin(0.32))
  }
  // Use the same card order as the picker when a new game changes its spacing.
  const arcadeCard = async id => {
    const ids = await page.locator('#choices.collection button:has(img)').evaluateAll(nodes => nodes.map(n => n.id))
    if (!ids.includes(id)) throw Error('Missing arcade card ' + id)
    await menuTap(6 + (ids.indexOf(id) + 0.5) * 1188 / ids.length, 460)
  }
  return { aim, press, menuTap, arcadeCard }
}
