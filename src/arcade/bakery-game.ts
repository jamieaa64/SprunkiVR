import { Group } from 'three'
import { buildBakery } from './bakery'
import { prepare } from './idle-work'
import type { Game, Parts } from './common'

// The standalone counter uses the same input, camera and recipes as the shop.
// It has no city inventory or till. Back returns to its own title screen.
export async function prepareBakery({ sound, band }: Omit<Parts, 'pack'>, current: () => boolean) {
  const world = new Group()
  const steps = buildBakery(
    world,
    sound,
    () => band.say('helloOnly', 1),
    () => band.crunch(),
    () => {},
  )
  const counter = await prepare(steps, current)
  if (counter) return { world, counter }
}

export type BakeryStart = NonNullable<Awaited<ReturnType<typeof prepareBakery>>>

export function bakeryGame({ pack }: Parts, { world, counter }: BakeryStart): Game {
  const start = () => counter.start(pack, 0, world)
  start()
  return {
    world,
    sky: '#ffe2c4',
    title: 'Bakery',
    help: 'Choose a cupcake or biscuit. Drag a cutter onto dough, draw with icing and add toppings. Press the arrow to serve.',
    station: counter,
    bakeryOpen: true,
    camera: counter.camera,
    update: counter.update,
    release: counter.release,
    controls: () => [],
    status: () => counter.status,
    action() {},
    recast() {
      if (!counter.active) start()
    },
    point(ray, down) {
      counter.point(ray, down)
      if (!counter.active) document.getElementById('games')!.click()
    },
  }
}
