import test from 'node:test'
import assert from 'node:assert/strict'
import { validMessage, receiver, maxPacket } from '../src/social/protocol.mjs'

test('the two-player protocol accepts controls only from their assigned side', () => {
  const host = [
    { type: 'play', hero: 'E', mode: 'dino', enabled: false },
    { type: 'mix', list: Array(20).fill(-1), night: false, elapsed: 0 },
    { type: 'walkers', actors: [[0, 0.27, -4, 0.43, 1.57, 2, 0.33, 1, 0]] },
  ]
  const guest = [
    { type: 'clear' },
    { type: 'shuffle' },
    { type: 'toggle', i: 18 },
    { type: 'ready' },
  ]
  // RunInput and owned commands are the only path for shared board controls.
  for (const previous of [
    { type: 'arcade', kind: 'input', data: [-1, 0.35, 1, 0] },
    { type: 'arcade', kind: 'action', data: 'jump' },
    { type: 'arcade', kind: 'action', data: 'dive' },
    { type: 'arcade', kind: 'point', data: [0, 2, 4, 0, 0, -1, 1] },
    { type: 'arcade', kind: 'up', data: 0 },
  ]) {
    assert.equal(validMessage(previous, 'guest'), false)
    assert.equal(validMessage(previous, 'host'), false)
  }
  for (const m of host.concat(guest)) {
    assert.equal(validMessage(m, 'host'), host.includes(m))
    assert.equal(validMessage(m, 'guest'), guest.includes(m))
  }
  for (const side of ['host', 'guest']) {
    for (const m of [
      { type: 'menu' },
      { type: 'leave' },
      { type: 'take', i: 21, handoff: true },
      { type: 'release', i: 21 },
      { type: 'drop', i: 2, slot: 4, p: [0, 1, -4, 0.93], v: [0, 1, 0] },
      { type: 'motion', i: 0, p: [0, 0.5, 0, 1] },
    ])
      assert.ok(validMessage(m, side))
  }
})
test('the phase switch roams in daylight and plays at night, with either phase allowed in the tray', () => {
  for (const side of ['host', 'guest'])
    assert.ok(validMessage({ type: 'drop', i: 19, slot: -2, p: [0, 0, -4, 1] }, side))
  for (const night of [false, true])
    for (const slot of [-2, -1, 0]) {
      const list = [...Array(19).fill(-1), slot]
      assert.equal(
        validMessage({ type: 'mix', list, night, elapsed: 0 }, 'host'),
        slot === -1 || slot === (night ? 0 : -2),
      )
    }
})
test('meadow gestures are bounded host-only numbers with a normalised clock', () => {
  const message = (...extra) => ({
    type: 'walkers',
    actors: [[3, 0, -4, 0, 0.68, 2, 0, 0, 0, ...extra]],
  })
  for (const id of [0, 1, 2, 3, 4]) {
    assert.ok(validMessage(message(id, 0.45), 'host'))
    assert.ok(!validMessage(message(id, 0.45), 'guest'))
  }
  for (const args of [[0], ['wave', 1], [-1, 0], [1.5, 1], [5, 0], [0, 1.1], [2, -0.1], [1, 1, 0]])
    assert.ok(!validMessage(message(...args), 'host'))
})
test('no chat, unknown fields, invalid values or unbounded stage data', () => {
  for (const m of [
    null,
    false,
    {},
    [],
    { type: 'chat', text: 'hi' },
    { type: 'menu', extra: 'hi' },
    { type: 'arcade', kind: 'action', data: 'hello' },
    { type: 'arcade', kind: 'input', data: [0, 0, 4, 0] },
    { type: 'play', hero: 'A', mode: 'hop', enabled: false },
    { type: 'take', i: 23, handoff: false },
    { type: 'motion', i: 1, p: [0, NaN, 0, 1] },
    { type: 'release', i: -1 },
    { type: 'drop', i: 2, p: [0, 0, 0, 1], slot: 7 },
    { type: 'drop', i: 19, p: [0, 0, 0, 1], slot: -3 },
    { type: 'mix', list: Array(20).fill(1), night: false, elapsed: 0 },
    {
      type: 'walkers',
      actors: [
        [1, 0, -4, 0, 0, 0, 0, 0, 0],
        [1, 0, -4, 0, 0, 0, 0, 0, 0],
      ],
    },
    { type: 'walkers', actors: [[-1, 0, -4, 0, 0, 0, 0, 0, 0]] },
    { type: 'arcade', kind: 'frame', data: Array(196).fill(0) },
    { type: 'arcade', kind: 'frame', data: Array(113).fill(123) },
  ]) {
    for (const role of ['host', 'guest']) assert.equal(validMessage(m, role), false)
  }
})
test('bad packets are dropped and a repeat offence or excessive traffic closes only that connection', () => {
  let now = 0
  const errors = []
  const next = () => receiver('guest', () => now, message => errors.push(message))
  const read = next()
  const valid = JSON.stringify({ type: 'ready' })
  assert.equal(read('invalid'), undefined)
  now += 11000
  assert.equal(read('{}'), undefined)
  assert.deepEqual(read(valid), { type: 'ready' })
  assert.equal(read('{}'), undefined)
  assert.equal(read('{}'), null)
  assert.equal(read(valid), null)
  assert.equal(next()(new Uint8Array(3)), null)
  assert.equal(next()(' '.repeat(maxPacket + 1)), null)
  const taps = next()
  for (let i = 0; i < 32; i++) assert.ok(taps(valid))
  assert.equal(taps(valid), null)
  const aim = JSON.stringify({ type: 'motion', i: 0, p: [1, 0, 1, 1] })
  const stream = next()
  for (let i = 0; i < 2400; i++) {
    now += 1000 / 120
    assert.ok(stream(aim))
  }
  const burst = next()
  for (let i = 0; i < 300; i++) assert.ok(burst(aim))
  assert.equal(burst(aim), null)
  assert.deepEqual(errors, ['Invalid messages', 'Invalid packet', 'Invalid packet',
    'Action rate limit', 'Packet rate limit'])
  assert.ok(next()(valid))
})

test('Rail accepts only host-owned stock and balances and bounded guest requests', () => {
  const play = { type: 'play', mode: 'rail', hero: 'J', pack: 'mixed', enabled: false }
  const pose = [3.95, -1.55, -1, 'walk', false]
  const service = [0, 0, 0, 0, 'waiting', 0, 0, -1, false, 0, 0, 0, 0]
  const data = [true, 0, pose, pose, 5, 1, true, 1, service, [1, 2, 3]]
  const frame = { type: 'rail', kind: 'frame', data }
  const input = { type: 'rail', kind: 'input', data: [false, 0, 0, 1, -1] }
  const tap = { type: 'rail', kind: 'action', data: [false, 0, 'waiting', 'doors'] }
  for (const role of ['host', 'guest']) {
    const jump = { type: 'rail', kind: 'jump', data: [false, 0] }
    assert.ok(validMessage(jump, role))
    assert.ok(!validMessage({ ...jump, data: [false, 0, 5] }, role))
    assert.ok(!validMessage({ ...jump, data: [false, -1] }, role))
  }
  const shift = { type: 'rail', kind: 'shift', data: ['distance', 7, 10, 'running', 'serve0', 0, 37] }
  assert.ok(validMessage(shift, 'guest'))
  assert.ok(!validMessage(shift, 'host'))
  for (const data of [shift.data.with(4, 'stamp6'), shift.data.with(4, 'pay'), shift.data.with(1, -1),
    shift.data.with(5, Infinity), shift.data.with(6, 90), [...shift.data, 5]]) assert.ok(!validMessage({ ...shift, data }, 'guest'))
  const jobs = { ...frame, clock: [0], jobs: [1, 2, 11, 12] }
  assert.ok(validMessage(jobs, 'host'))
  assert.ok(!validMessage(jobs, 'guest'))
  for (const bad of [[0, 0, 0, 0], [1, 0, 0, -1], [4096, 0, -1, -1], [0, 16, -1, -1],
    [0, 0, 13, -1], [0, 0, -1, -1, 50]]) assert.ok(!validMessage({ ...jobs, jobs: bad }, 'host'))
  for (const action of ['basket', 'serve3', 'carry11', 'stow0', 'putDown']) {
    const job = { ...tap, data: tap.data.with(3, action) }
    assert.ok(validMessage(job, 'guest'))
    assert.ok(!validMessage({ ...job, amount: 50 }, 'guest'))
  }
  for (const action of ['serve4', 'carry12', 'stow-1', 'earn']) assert.ok(!validMessage({ ...tap, data: tap.data.with(3, action) }, 'guest'))
  const coast = { ...tap, data: tap.data.with(3, 'coast') }
  const pier = [84, 18.1, 0, 'walk', false]
  const coastFrame = data.with(0, 'seaside').with(2, pier).with(4, 12)
  const onPier = coastFrame.with(8, service.with(1, 4))
  assert.ok(validMessage({ ...frame, data: onPier }, 'host'))
  assert.ok(validMessage({ ...frame, data: coastFrame.with(8, [...service.with(8, true), 4]) }, 'host'))
  for (const invalid of [coastFrame, onPier.with(0, 'metro'), onPier.with(2, pier.with(0, 86)),
    onPier.with(2, pier.with(1, 14)), onPier.with(2, pier.with(3, 'drive'))])
    assert.ok(!validMessage({ ...frame, data: invalid }, 'host'))
  const metro = { ...frame, data: data.with(0, 'metro').with(4, 7) }
  const skyrail = { ...frame, data: data.with(0, 'skyrail').with(4, 4).with(8, service.with(2, 417)) }
  const commuter = { ...frame, data: data.with(0, false).with(4, 8).with(9, [8, 258, 3]) }
  const waiting = { ...frame, data: [...data.with(8, [...service.with(8, true), 4]), true] }
  const timed = { ...frame, clock: [5000, [0, 11, 1000]] }
  const arrival = { ...timed, arrival: 4500 }
  assert.ok(validMessage({ ...arrival, ack: 27 }, 'host'))
  assert.ok(!validMessage({ ...tap, ack: 27 }, 'guest'))
  for (const ack of [-1, 1.5, '1', 2147483648]) assert.ok(!validMessage({ ...timed, ack }, 'host'))
  assert.ok(validMessage(arrival, 'host'))
  assert.ok(!validMessage(arrival, 'guest'))
  for (const ms of [-1, 0, 4501, 2.2, '20']) assert.ok(!validMessage({ ...arrival, arrival: ms }, 'host'))
  for (const bad of [service.with(4, 'boarding'), service.with(8, true), service.with(5, 1), service.with(3, 4)])
    assert.ok(!validMessage({ ...arrival, data: data.with(8, bad) }, 'host'))
  assert.ok(validMessage({ ...commuter, data: commuter.data.with(4, 9).with(9, [9, 514, 3]) }, 'host'))
  assert.ok(validMessage({ ...commuter, data: commuter.data.with(4, 15).with(9, [15, 32770, 3]) }, 'host'))
  assert.ok(!validMessage({ ...commuter, data: commuter.data.with(4, 16).with(9, [16, 65538, 3]) }, 'host'))
  const relief = { ...timed, pilot: 18, data: data.with(8, service.with(8, true)) }
  assert.ok(validMessage(relief, 'host'))
  assert.ok(!validMessage(relief, 'guest'))
  assert.ok(!validMessage({ ...timed, pilot: 3 }, 'host'))
  for (const pilot of [-1, 19, 1.5, '0', null]) assert.ok(!validMessage({ ...relief, pilot }, 'host'))
  const duty = { ...timed, duty: [2, 1, 1, 0, 5] }
  assert.ok(validMessage(duty, 'host'))
  for (const state of [[2, 0, 9, 0, 1, 8, 0, -1, 0], [1, 0, 9, 0, 1, 8, -1, 0, 23]])
    assert.ok(validMessage({ ...duty, duty: state }, 'host'))
  for (const state of [[2, 0, 9, 0, 1, 8, 3, -1, 0], [2, 0, 1, 0, 1, 0, 0, 0, 2], [0, 0, 0, 0, 0, 0, 1, -1, 0]])
    assert.ok(!validMessage({ ...duty, duty: state }, 'host'))
  assert.ok(!validMessage(duty, 'guest'))
  for (const bad of [[3, 0, 0, 0, 0], [1, 4096, 0, 0, 0], [1, 0, 0, 4, 0], [1, 0, 0, 0, -1], [2, 0, 0, 0, 0, 10]])
    assert.ok(!validMessage({ ...duty, duty: bad }, 'host'))
  for (const key of ['takeKit', 'returnKit', 'check0', 'check11', 'give11', 'catch0'])
    assert.ok(validMessage({ ...tap, data: tap.data.with(3, key) }, 'guest'))
  for (const key of ['give12', 'catch-1', 'check12', 'fine', 'credit', 'check-1'])
    assert.ok(!validMessage({ ...tap, data: tap.data.with(3, key) }, 'guest'))
  const concourse = { ...timed, passage: 1, data: data.with(8, service.with(1, 1)) }
  assert.ok(validMessage(concourse, 'host'))
  assert.ok(!validMessage(concourse, 'guest'))
  assert.ok(!validMessage({ ...concourse, ride: 0 }, 'host'))
  assert.ok(!validMessage({ ...timed, passage: 0 }, 'host'))
  for (const passage of [-1, 0, 2, 5, 1.5, '1', null])
    assert.ok(!validMessage({ ...concourse, passage }, 'host'))
  assert.ok(validMessage({ ...timed, ride: 0 }, 'host'))
  assert.ok(!validMessage({ ...timed, ride: 0 }, 'guest'))
  assert.ok(validMessage({ ...timed, ride: 0, requested: true }, 'host'))
  assert.ok(!validMessage({ ...timed, ride: 0, requested: true }, 'guest'))
  assert.ok(!validMessage({ ...timed, ride: 0, requested: 1 }, 'host'))
  assert.ok(!validMessage({ ...timed, requested: true }, 'host'))
  for (const ride of [-1, 1.5, 16, Infinity, '3', null])
    assert.ok(!validMessage({ ...timed, ride }, 'host'))
  assert.ok(!validMessage({ ...metro, clock: [5000], ride: 8 }, 'host'))
  assert.ok(!validMessage({ ...timed, ride: 0, extra: true }, 'host'))
  assert.ok(validMessage(timed, 'host'))
  assert.equal(validMessage(timed, 'guest'), false)
  assert.equal(validMessage({ ...input, clock: [5000] }, 'guest'), false)
  assert.equal(validMessage({ ...timed, clock: [5000, [3, 20, 0]] }, 'host'), false)
  assert.ok(validMessage(waiting, 'host'))
  assert.equal(validMessage(waiting, 'guest'), false)
  assert.equal(validMessage({ ...frame, data: waiting.data.with(10, 1) }, 'host'), false)
  assert.equal(validMessage({ ...frame, data: data.with(8, [...service, 4]) }, 'host'), false)
  assert.equal(validMessage({ ...frame, data: data.with(8, [...service.with(8, true), 5]) }, 'host'), false)
  assert.ok(validMessage({ ...tap, data: tap.data.with(3, 'metro4') }, 'guest'))
  assert.ok(validMessage({ ...tap, data: tap.data.with(3, 'seat5') }, 'guest'))
  assert.ok(!validMessage({ ...tap, data: tap.data.with(3, 'seat16') }, 'guest'))
  for (const sender of ['host', 'guest']) {
    for (const packet of [frame, play, metro, skyrail, commuter]) assert.equal(validMessage(packet, sender), sender === 'host')
    assert.equal(validMessage(input, sender), false)
    for (const packet of [tap, coast, { ...tap, data: tap.data.with(3, 'skyrail4') }]) assert.equal(validMessage(packet, sender), sender === 'guest')
    for (const packet of [
      { ...play, pack: 'unknown' }, { ...play, enabled: true },
      { ...frame, data: data.slice(0, 9) },
      { ...metro, data: metro.data.with(8, service.with(2, 396)) },
      { ...metro, data: metro.data.with(8, service.with(1, 5)) },
      { ...metro, data: metro.data.with(0, true) },
      { ...metro, data: metro.data.with(0, 'unknown') },
      { ...skyrail, data: skyrail.data.with(8, service.with(2, 436)) },
      { ...skyrail, data: skyrail.data.with(4, 1) },
      { ...skyrail, data: skyrail.data.with(8, service.with(1, 5)) },
      { ...tap, data: tap.data.with(3, 'skyrail5') },
      { ...tap, data: tap.data.with(3, 'metro5') },
      { ...frame, data: data.with(0, false) }, // Free loan on the surface
      { ...frame, data: data.with(8, service.with(12, -1)) },
      { ...frame, data: data.with(8, service.with(12, 0.5)) },
      { ...frame, data: data.with(8, service.with(12, 1000000)) },
      { ...commuter, data: commuter.data.with(9, [8, 2, 3]) },
      { ...commuter, data: commuter.data.with(4, 9) },
      ...[[1, 65538, 3], [1, 256, 3], [1, 2, 64], [2, 2, 3], [1, 2, 1], [0, 1, 3], [1, 2, 2], [1, 2, 3, 4]]
        .map(stock => ({ ...frame, data: data.with(9, stock) })),
      { ...tap, data: tap.data.with(3, 'apply') },
      { ...frame, money: 50 }, { ...frame, data: data.with(3, pose.with(0, Infinity)) },
      { ...frame, data: data.with(4, 8) }, { ...frame, data: data.with(5, -1) },
      { ...frame, data: data.with(8, service.with(1, 5)) },
      { ...frame, data: data.with(8, service.with(2, 500)) },
      { ...frame, data: data.with(8, service.with(4, 'unknown')) },
      { ...input, data: input.data.with(4, -2) }, { ...input, data: input.data.with(1, NaN) },
      { ...tap, data: tap.data.with(3, 'reset') }, { ...tap, data: tap.data.with(3, 'unlock') },
      { ...tap, data: tap.data.with(3, 'chat') }, { ...tap, data: [...tap.data, 99] },
    ]) assert.equal(validMessage(packet, sender), false)
    const read = receiver(sender, () => 0)
    if (sender === 'host') {
      for (let i = 0; i < 60; i++) assert.ok(read(JSON.stringify(frame)))
    } else {
      for (let i = 0; i < 32; i++) assert.ok(read(JSON.stringify(tap)))
      assert.equal(read(JSON.stringify(tap)), null)
    }
  }
})

test('chess rooms restrict invitations, requests, committed moves and rematches', () => {
  const invite = { type: 'play', mode: 'chess', enabled: false, hero: 'J' }
  assert.ok(validMessage(invite, 'host'))
  assert.ok(!validMessage({ ...invite, enabled: true }, 'host'))
  assert.ok(!validMessage(invite, 'guest'))
  const m = { type: 'chess', turn: 3, kind: 'request', from: 'a2', to: 'a1', promotion: 'q' }
  assert.ok(validMessage(m, 'guest'))
  assert.ok(!validMessage(m, 'host'))
  assert.ok(validMessage({ ...m, kind: 'move', elapsed: 14652 }, 'host'))
  assert.ok(!validMessage({ ...m, kind: 'move', elapsed: -1 }, 'host'))
  assert.ok(!validMessage({ ...m, elapsed: 10 }, 'guest'))
  for (const extra of [{ turn: -1 }, { from: 'b9' }, { to: ['f3'] }, { promotion: 'k' }, { kind: 'move' }, { text: '' }])
    assert.ok(!validMessage({ ...m, ...extra }, 'guest'))
  const restart = { type: 'chess', turn: 4, kind: 'restart' }
  assert.ok(validMessage(restart, 'host'))
  assert.ok(!validMessage(restart, 'guest'))
})

test('shared walking paths and throw velocities are host-only and bounded', () => {
  const actor = [0, 0.27, -4, 0.43, 1.57, 2, 0.33, 1, 0]
  const path = (values) => ({ type: 'walkers', actors: [[...actor, ...values]] })
  const valid = path([2, -4, 1, 3, 0])
  assert.ok(validMessage(valid, 'host'))
  assert.ok(!validMessage(valid, 'guest'))
  assert.ok(!validMessage(path([0, -4, 1, Infinity, 0]), 'host'))
  assert.ok(!validMessage(path([10, -4, 1, 1, 0]), 'host'))
  assert.ok(!validMessage(path([1, -4, 1, 1, 0, 0]), 'host'))
})
